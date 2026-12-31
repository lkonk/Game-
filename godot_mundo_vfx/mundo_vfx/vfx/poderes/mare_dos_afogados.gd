class_name VfxMareDosAfogados
extends VfxPoder
## A água rebenta em roda, sobe em parede e abre-se; almas verdes sobem do meio.

@export var cor_agua := Color(0.16, 0.75, 0.68)
@export var cor_alma := Color(0.25, 1.0, 0.72)

const SOBE := 0.9
const CAI := 3.1
var _poca: MeshInstance3D
var _parede: Array[MeshInstance3D] = []
var _almas: Array[MeshInstance3D] = []
var _jorro: GPUParticles3D
var _chuva: GPUParticles3D
var _bruma: GPUParticles3D
var _onda: MeshInstance3D
var _luz: OmniLight3D


func _monta() -> void:
	_poca = VfxForja.peca(self, null, VfxForja.mat("vfx_selo", {"cor": cor_agua, "cor_quente": Color(0.8, 1.0, 0.95), "pontas": 8, "runas": 16, "gira": -0.35, "forca": 0.9}))
	for i in 2:
		var r: float = [raio * 0.8, raio * 0.42][i]
		var h: float = [3.6, 5.6][i]
		# a parede alarga em cima e enrola a crista para fora
		var m := VfxForja.superficie(56, 16, func(u: float, v: float) -> Vector3:
			var g := r * (0.86 + 0.32 * v * v) + 0.45 * pow(v, 5.0)
			var bico := 1.0 + 0.16 * sin(u * TAU * 5.0 + v * 2.2) * v + 0.09 * sin(u * TAU * 11.0) * v
			return Vector3(cos(u * TAU + v * 0.5) * g, sin(minf(v * 1.62, 1.72)) * h * bico, sin(u * TAU + v * 0.5) * g))
		_parede.append(VfxForja.peca(self, m, VfxForja.mat("vfx_agua", {"cor_clara": cor_agua})))
	for i in 5:
		var m := VfxForja.superficie(30, 3, func(u: float, v: float) -> Vector3:
			var a := u * 1.1 * TAU
			var g := raio * 0.42 * (1.0 - u * 0.75)
			return Vector3(cos(a) * g, u * 7.0, sin(a) * g) + Vector3(cos(a), 0.6, sin(a)) * (v - 0.5) * 0.75 * sin(u * PI))
		var a := VfxForja.peca(self, m, VfxForja.energia(Color(0.0, 0.18, 0.14), cor_alma, Color(0.9, 1.0, 0.95), {"escala": Vector2(1.3, 0.4), "corre": Vector2(-1.1, 0.1), "afina_x": true, "base_dura": 0.45, "ponta_mole": 0.45, "revela_em_x": true, "fios": 0.55, "forca": 1.15, "semente": i * 0.19}))
		a.rotation.y = TAU * i / 5.0
		_almas.append(a)
	_jorro = VfxForja.faiscas(self, 170, 1.5, Color(0.55, 0.95, 0.9), Vector2(5, 11), {"raio": raio * 0.75, "anel": true, "espalha": 28.0, "gravidade": -12.0, "largo": 0.06, "longo": 0.3, "explosao": 0.7})
	_chuva = VfxForja.faiscas(self, 170, 1.0, Color(0.5, 0.85, 0.85), Vector2(2, 7), {"raio": raio * 0.95, "anel": true, "espalha": 80.0, "gravidade": -11.0, "largo": 0.05, "longo": 0.25})
	_chuva.position.y = 1.2
	_bruma = VfxForja.fumo(self, 30, 2.8, Color(0.42, 0.62, 0.62), Vector2(2.2, 4.4), {"raio": raio * 0.9, "anel": true, "vel": Vector2(0.8, 2.6), "gravidade": 0.1, "trava": 1.0, "espalha": 80.0, "densidade": 0.34, "explosao": 0.6})
	var q := PlaneMesh.new()
	q.size = Vector2.ONE * raio * 4.0
	_onda = VfxForja.peca(self, q, VfxForja.mat("vfx_onda", {"cor": cor_agua}), Vector3(0, 0.4, 0))
	_luz = VfxForja.luz(self, cor_alma, raio * 4.0, 2.5)


func _comeca() -> void:
	_poca.mesh = VfxForja.disco(raio, chao, alvo)


func _quadro(_d: float) -> void:
	var cai := suave(CAI, CAI + 0.85)
	var s: ShaderMaterial = _poca.material_override
	s.set_shader_parameter("desenha", suave(0.0, 0.8))
	s.set_shader_parameter("brasa", 0.9 * suave(SOBE, SOBE + 0.4))
	s.set_shader_parameter("apaga", suave(4.3, duracao))
	for i in 2:
		var q := SOBE + i * 0.32
		var k := entre(q, q + 0.45)
		var p := _parede[i]
		p.visible = k > 0.0 and cai < 1.0
		var alto := maxf(salta(k), 0.01) * (1.0 + 0.05 * sin(t * 5.0 + i * 2.0)) * (1.0 - cai * 0.75)
		var largo := lerpf(0.5, 1.0, 1.0 - pow(1.0 - k, 3.0)) + 0.55 * cai
		p.scale = Vector3(largo, alto, largo)
		p.rotation.y = t * (0.55 - i * 1.3)
		var m: ShaderMaterial = p.material_override
		m.set_shader_parameter("some", cai)
		m.set_shader_parameter("brilho", 0.75 + 0.9 * exp(-maxf(t - q, 0.0) * 3.0))
	for i in 5:
		var a := _almas[i]
		var q := 1.4 + i * 0.13
		a.visible = t > q and t < q + 2.6
		a.rotation.y += _d * 1.8
		var m: ShaderMaterial = a.material_override
		m.set_shader_parameter("revela", suave(q, q + 0.7))
		m.set_shader_parameter("corte", lerpf(0.12, 0.98, suave(q + 1.5, q + 2.6)))
	var o := entre(SOBE, SOBE + 0.8)
	_onda.visible = o > 0.0 and o < 1.0
	(_onda.material_override as ShaderMaterial).set_shader_parameter("k", o)
	_luz.light_energy = 1.0 * suave(0.0, 0.8) + 5.0 * suave(SOBE, SOBE + 0.2) * (1.0 - suave(3.2, 4.6))
	if t > 4.6:
		_luz.light_energy *= 1.0 - suave(4.6, duracao)
	if uma_vez("sobe", SOBE):
		_jorro.restart()
		_bruma.restart()
		impacto.emit(alvo, raio)
		abalo.emit(0.7)
	if uma_vez("cai", CAI + 0.35):
		_chuva.restart()
		impacto.emit(alvo, raio * 1.3)
		abalo.emit(0.5)
