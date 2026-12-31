class_name VfxTempestadeDoSineiro
extends VfxPoder
## Nuvens rodam por cima, marcas avisam no chão e os raios caem um a um; o último é o maior.

@export var raios := 7
@export var intervalo := 0.24
@export var cor := Color(0.32, 0.52, 1.0)
@export var altura_nuvem := 11.0

const COMECA := 1.0
var _nuvem: GPUParticles3D
var _roda: MeshInstance3D
var _avisos: Array[MeshInstance3D] = []
var _fitas: Array[MeshInstance3D] = []
var _pontos: Array[Vector3] = []
var _onda: MeshInstance3D
var _marca: MeshInstance3D
var _faisca: Array[GPUParticles3D] = []
var _luz: OmniLight3D
var _clarao: OmniLight3D
var _vida := PackedFloat32Array()
var _treme := 0.0
var _rng := RandomNumberGenerator.new()


func _monta() -> void:
	_nuvem = VfxForja.fumo(self, 34, 4.6, Color(0.05, 0.06, 0.1), Vector2(6.0, 9.5), {"raio": raio * 1.1, "gravidade": 0.0, "vel": Vector2(0.2, 0.6), "espalha": 180.0, "orbita": 0.6, "explosao": 0.85, "densidade": 0.85})
	_nuvem.position.y = altura_nuvem
	_nuvem.visibility_aabb = AABB(Vector3(-20, -8, -20), Vector3(40, 16, 40))
	var m := VfxForja.energia(Color(0.05, 0.1, 0.35), cor, Color(0.9, 0.95, 1.0), {"escala": Vector2(4, 0.7), "corre": Vector2(0.25, 0.1), "fios": 0.95, "corte": 0.55, "ponta_mole": 0.5, "base_dura": 0.4, "forca": 0.9})
	_roda = VfxForja.peca(self, VfxForja.superficie(48, 6, func(u: float, v: float) -> Vector3:
		var r := lerpf(raio * 0.25, raio * 1.5, v)
		return Vector3(cos(u * TAU) * r, -0.9 + v * v * 0.8, sin(u * TAU) * r)), m, Vector3(0, altura_nuvem - 0.8, 0))
	for i in raios + 1:
		_avisos.append(VfxForja.peca(self, null, VfxForja.mat("vfx_selo", {"cor": cor, "cor_quente": Color(0.9, 0.95, 1.0), "pontas": 4, "runas": 8, "gira": 0.8})))
		var g := i == raios
		_fitas.append(VfxForja.peca(self, null, VfxForja.mat("vfx_fita", {"cor": cor, "largura": 1.5 if g else 0.7, "forca": 1.9})))
		_fitas[i].extra_cull_margin = 4.0
		_faisca.append(VfxForja.faiscas(self, 90 if g else 36, 0.8, cor, Vector2(5, 14) if g else Vector2(3, 8), {"raio": 0.2, "espalha": 80.0, "gravidade": -14.0, "largo": 0.035, "longo": 0.35}))
	_marca = VfxForja.peca(self, null, VfxForja.mat("vfx_marca"))
	var q := PlaneMesh.new()
	q.size = Vector2.ONE * raio * 3.6
	_onda = VfxForja.peca(self, q, VfxForja.mat("vfx_onda", {"cor": cor, "forca": 1.2}), Vector3(0, 0.5, 0))
	_luz = VfxForja.luz(self, Color(0.6, 0.75, 1.0), raio * 5.0, 2.0)
	_clarao = VfxForja.luz(self, Color(0.5, 0.65, 1.0), raio * 3.5, altura_nuvem - 2.0)


func _comeca() -> void:
	_rng.randomize()
	_pontos.clear()
	_vida.resize(raios + 1)
	_vida.fill(-1.0)
	for i in raios + 1:
		var a := TAU * i * 0.382 + _rng.randf() * 0.5
		var r := 0.0 if i == raios else raio * _rng.randf_range(0.35, 0.95)
		var p := pos_chao(alvo.x + cos(a) * r, alvo.z + sin(a) * r)
		_pontos.append(p)
		_avisos[i].position = p - alvo
		_avisos[i].mesh = VfxForja.disco(2.4 if i == raios else 1.0, chao, p, 0.07, 6)
		_fitas[i].visible = false
		_faisca[i].position = p - alvo + Vector3(0, 0.1, 0)
	_marca.mesh = VfxForja.disco(raio * 0.7, chao, alvo, 0.04)
	_nuvem.restart()


func _quando(i: int) -> float:
	return COMECA + i * intervalo + (0.45 if i == raios else 0.0)


func _quadro(d: float) -> void:
	var fim := _quando(raios)
	_roda.rotation.y = t * 0.8
	(_roda.material_override as ShaderMaterial).set_shader_parameter("corte", lerpf(1.0, 0.5, suave(0.3, 1.2)) + 0.5 * suave(fim + 0.3, fim + 1.2))
	_treme -= d
	var refaz := _treme <= 0.0
	if refaz:
		_treme = 0.045
	for i in raios + 1:
		var q := _quando(i)
		var s: ShaderMaterial = _avisos[i].material_override
		s.set_shader_parameter("desenha", suave(q - 0.75, q - 0.1))
		s.set_shader_parameter("apaga", suave(q, q + 0.5))
		if uma_vez(i, q):
			_vida[i] = 0.0
			_faisca[i].restart()
			_luz.position = _pontos[i] - alvo + Vector3(0, 1.6, 0)
			impacto.emit(_pontos[i], 2.4 if i == raios else 1.2)
			abalo.emit(1.0 if i == raios else 0.35)
			_desenha(i)
		if _vida[i] >= 0.0:
			_vida[i] += d
			var dura := 0.55 if i == raios else 0.26
			var k := _vida[i] / dura
			_fitas[i].visible = k < 1.0
			(_fitas[i].material_override as ShaderMaterial).set_shader_parameter("some", clampf(k * k, 0.0, 1.0))
			if k < 0.7 and refaz:
				_desenha(i)
			if k >= 1.0:
				_vida[i] = -1.0
	var forte := 0.0
	for i in raios + 1:
		if _vida[i] >= 0.0:
			forte = maxf(forte, exp(-_vida[i] * 9.0) * (2.0 if i == raios else 1.0))
	_luz.light_energy = 8.0 * forte
	_clarao.light_energy = 5.0 * forte + 0.8 * suave(0.2, 1.0) * (1.0 - suave(fim, fim + 1.0)) * (0.6 + 0.4 * sin(t * 31.0) * sin(t * 13.0))
	_marca.visible = t > fim
	(_marca.material_override as ShaderMaterial).set_shader_parameter("quanto", 1.0 - suave(duracao - 0.8, duracao))
	var o := entre(fim, fim + 0.7)
	_onda.visible = o > 0.0 and o < 1.0
	(_onda.material_override as ShaderMaterial).set_shader_parameter("k", o)


func _desenha(i: int) -> void:
	var p := _pontos[i] - alvo
	var alto := Vector3(p.x * 0.6 + _rng.randf_range(-0.6, 0.6), altura_nuvem - 0.5, p.z * 0.6 + _rng.randf_range(-0.6, 0.6))
	_fitas[i].mesh = VfxForja.raio(alto, p, _rng, 7 if i == raios else 4, 0.12)
