class_name MapaRelevo
extends RefCounted
## Matemática pura do relevo: dá a altura e o tipo de chão em qualquer ponto.
## Terreno, vegetação, construções e VFX perguntam todos aqui, por isso nunca discordam.

const NIVEL_AGUA := -3.4

var config: MundoConfig
## Bases planas sob as construções: Vector4(x, z, raio, altura).
var bases: Array[Vector4] = []

var _suave := FastNoiseLite.new()
var _crista := FastNoiseLite.new()


func _init(cfg: MundoConfig) -> void:
	config = cfg
	_suave.seed = cfg.semente
	_suave.frequency = 0.018
	_suave.fractal_octaves = 4
	_crista.seed = cfg.semente + 7
	_crista.frequency = 0.011
	_crista.fractal_type = FastNoiseLite.FRACTAL_RIDGED
	_crista.fractal_octaves = 5


## Aplana o terreno num círculo, à altura que ele já tem no centro.
func junta_base(x: float, z: float, raio: float) -> void:
	bases.append(Vector4(x, z, raio, _natural(x, z)))


## Linha central do rio: devolve o z do rio para cada x.
func rio_z(x: float) -> float:
	return -27.0 + 6.0 * sin(x * 0.043) + 2.5 * sin(x * 0.11 + 1.3)


## Linha central da estrada: devolve o x da estrada para cada z.
func estrada_x(z: float) -> float:
	return 5.0 * sin(z * 0.045) * smoothstep(8.0, 40.0, absf(z + 27.0))


func altura(x: float, z: float) -> float:
	var h := _natural(x, z)
	for b in bases:
		var d := Vector2(x - b.x, z - b.y).length()
		if d < b.z * 1.7:
			h = lerpf(b.w, h, smoothstep(b.z, b.z * 1.7, d))
	return h


func normal(x: float, z: float) -> Vector3:
	var e := 0.6
	return Vector3(altura(x - e, z) - altura(x + e, z), 2.0 * e, altura(x, z - e) - altura(x, z + e)).normalized()


## 0 = fora da estrada, 1 = no meio dela.
func estrada(x: float, z: float) -> float:
	if z < -66.0:
		return 0.0
	var d := absf(x - estrada_x(z))
	var praca := 1.0 - smoothstep(9.0, 13.5, Vector2(x, z).length() + _suave.get_noise_2d(x * 5.0, z * 5.0) * 3.0)
	return maxf(1.0 - smoothstep(2.0, 3.6, d + _suave.get_noise_2d(x * 6.0, z * 6.0) * 1.5), praca)


## 0 = seco, 1 = lama ou margem.
func humidade(x: float, z: float) -> float:
	return 1.0 - smoothstep(0.2, 2.6, altura(x, z) - NIVEL_AGUA)


func _natural(x: float, z: float) -> float:
	var r := Vector2(x, z).length()
	# colinas, mais calmas perto da vila
	var h := _suave.get_noise_2d(x, z) * lerpf(1.2, config.colinas, smoothstep(18.0, 70.0, r))
	# pântano a leste, com poças
	var p := smoothstep(26.0, 52.0, x) * smoothstep(-16.0, 4.0, z) * (1.0 - smoothstep(70.0, 95.0, z))
	h = lerpf(h, -3.3 + _suave.get_noise_2d(x * 3.2 + 90.0, z * 3.2) * 2.2, p * 0.92)
	# colina do castelo
	var c := Vector2(x, (z + 80.0) * 1.1).length()
	h = lerpf(h, config.altura_castelo, 1.0 - smoothstep(29.0, 47.0, c + _suave.get_noise_2d(x * 2.0, z * 2.0) * 5.0))
	# serras à volta de tudo
	var s := smoothstep(config.tamanho * 0.36, config.tamanho * 0.56, maxf(r, absf(x) * 1.08))
	h += s * (10.0 + (_crista.get_noise_2d(x, z) * 0.5 + 0.5) * config.altura_serras)
	# estrada: perfil suave por cima das colinas
	var ex := absf(x - estrada_x(z))
	if z > -66.0:
		var alvo := _suave.get_noise_2d(estrada_x(z), z) * 0.8 + config.altura_castelo * smoothstep(-36.0, -60.0, z)
		h = lerpf(alvo, h, smoothstep(3.5, 10.0, ex))
	# rio num desfiladeiro
	var d := absf(z - rio_z(x))
	var fundo := NIVEL_AGUA - 2.4 + _suave.get_noise_2d(x * 4.0, z * 4.0) * 0.8
	var largo := 6.5 + 2.0 * _suave.get_noise_2d(x * 1.7, 40.0)
	h = lerpf(fundo, h, smoothstep(largo * 0.72, largo * 1.45, d))
	return h
