class_name VfxSingularidade
extends VfxPoder
## Um buraco negro dobra a paisagem, arranca pedras do chão, fecha-se e rebenta.

@export var cor := Color(0.5, 0.16, 1.0)
@export var cor_quente := Color(0.98, 0.78, 1.0)
@export var pedras := 26

const FECHA := 4.1
const REBENTA := 4.45
var _olho: MeshInstance3D
var _fitas: Array[MeshInstance3D] = []
var _poco: MeshInstance3D
var _casca: MeshInstance3D
var _onda: MeshInstance3D
var _suga: GPUParticles3D
var _jorro: GPUParticles3D
var _fumo: GPUParticles3D
var _mm: MultiMeshInstance3D
var _luz: OmniLight3D
var _orb: Array[Dictionary] = []


func _monta() -> void:
	var centro := Vector3(0, 2.9, 0)
	var escuro := Color(cor.r * 0.4, cor.g * 0.3, cor.b * 0.6)
	_poco = VfxForja.peca(self, null, VfxForja.mat("vfx_marca", {"cor": Color(0.03, 0.01, 0.06)}))
	for i in 6: # braços que caem para dentro
		var m := VfxForja.energia(escuro, cor, cor_quente, {"escala": Vector2(1.6, 0.35), "corre": Vector2(-1.4, 0.0), "afina_x": true, "base_dura": 0.4, "ponta_mole": 0.4, "fios": 0.6, "forca": 0.55, "semente": i * 0.31})
		var f := VfxForja.peca(self, VfxForja.espiral(raio * (0.62 + 0.14 * (i % 3)), 0.8, 0.8 + 0.25 * (i % 2), 0.0), m, centro)
		f.rotation = Vector3(0.35 * sin(i * 2.1), TAU * i / 6.0, 0.35 * cos(i * 1.7))
		_fitas.append(f)
	_olho = VfxForja.peca(self, QuadMesh.new(), VfxForja.mat("vfx_singular", {"cor": cor, "cor_quente": cor_quente}), centro)
	_olho.sorting_offset = -2.0
	var bola := SphereMesh.new()
	bola.radial_segments = 32
	bola.rings = 16
	_casca = VfxForja.peca(self, bola, VfxForja.energia(escuro, cor, cor_quente, {"fresnel": 0.85, "escala": Vector2(3, 1.5), "corre": Vector2(0.2, 0.4), "ponta_mole": 0.05}), centro)
	var q := PlaneMesh.new()
	q.size = Vector2.ONE * raio * 5.0
	_onda = VfxForja.peca(self, q, VfxForja.mat("vfx_onda", {"cor": cor, "forca": 1.5}), Vector3(0, 0.8, 0))
	_suga = VfxForja.faiscas(self, 150, 1.1, cor, Vector2(0.1, 0.5), {"raio": raio * 1.1, "anel": true, "gravidade": 0.0, "radial": -8.0, "orbita": 7.0, "explosao": 0.0, "sempre": true, "longo": 0.4, "largo": 0.03})
	_suga.position = centro
	_jorro = VfxForja.faiscas(self, 200, 1.3, cor, Vector2(8, 18), {"raio": 0.3, "espalha": 180.0, "gravidade": -4.0, "trava": 5.0})
	_jorro.position = centro
	_fumo = VfxForja.fumo(self, 22, 1.8, Color(0.07, 0.03, 0.12), Vector2(2.0, 4.5), {"raio": 1.0, "gravidade": 0.2, "vel": Vector2(3, 7), "trava": 5.0, "espalha": 180.0})
	_fumo.position = centro
	_mm = MultiMeshInstance3D.new()
	_mm.multimesh = MultiMesh.new()
	_mm.multimesh.transform_format = MultiMesh.TRANSFORM_3D
	_mm.multimesh.mesh = FormasMundo.rocha(5)
	_mm.multimesh.instance_count = pedras
	_mm.material_override = preload("res://mundo_vfx/dados/rocha.tres")
	add_child(_mm)
	_luz = VfxForja.luz(self, cor, raio * 4.5, 2.9)


func _comeca() -> void:
	_poco.mesh = VfxForja.disco(raio * 1.3, chao, alvo, 0.05)
	_suga.restart()
	_orb.clear()
	var rng := RandomNumberGenerator.new()
	rng.seed = 9
	for i in pedras:
		_orb.append({"a": rng.randf() * TAU, "r": rng.randf_range(1.8, raio * 1.15), "e": rng.randf_range(0.08, 0.36), "q": rng.randf_range(0.4, 1.8), "v": rng.randf_range(1.4, 2.6), "y": rng.randf_range(-1.1, 1.3)})


func _quadro(_d: float) -> void:
	var abre := suave(0.1, 1.1)
	var fecha := suave(FECHA, REBENTA - 0.06)
	var vivo := abre * (1.0 - fecha)
	_olho.visible = t < REBENTA
	_olho.scale = Vector3.ONE * raio * 2.5 * lerpf(0.25, 1.0, abre) * lerpf(1.0, 0.35, fecha)
	var o: ShaderMaterial = _olho.material_override
	o.set_shader_parameter("puxa", 1.15 * abre + 0.12 * sin(t * 7.0) * abre + fecha)
	o.set_shader_parameter("nucleo", 0.05 + 0.13 * abre - 0.06 * fecha)
	o.set_shader_parameter("forca", 1.0 + 1.5 * fecha)
	for i in 6:
		var f := _fitas[i]
		f.visible = vivo > 0.01
		f.rotate_object_local(Vector3.UP, _d * (2.6 + i * 0.35 + 9.0 * fecha))
		f.scale = Vector3.ONE * maxf(vivo, 0.01)
		(f.material_override as ShaderMaterial).set_shader_parameter("corte", lerpf(0.9, 0.2, abre))
	(_poco.material_override as ShaderMaterial).set_shader_parameter("quanto", abre * (1.0 - suave(5.0, duracao)))
	for i in _orb.size():
		var p := _orb[i]
		var k := smoothstep(p.q, p.q + 1.2, t)
		var ang: float = p.a + maxf(t - p.q, 0.0) * p.v * (1.0 + fecha * 2.0)
		var r: float = lerpf(p.r, p.r * 0.72, k) * (1.0 - fecha * 0.93)
		var pos := Vector3(cos(ang) * r, 0, sin(ang) * r)
		var c := pos_chao(alvo.x + pos.x, alvo.z + pos.z).y - alvo.y - 0.25
		pos.y = lerpf(c, 2.9 + p.y * (1.0 - fecha), k)
		var e: float = p.e if t < REBENTA else 0.0001
		_mm.multimesh.set_instance_transform(i, Transform3D(Basis.from_euler(Vector3(ang * 1.3, ang, i)).scaled(Vector3.ONE * e), pos))
	var x := entre(REBENTA, REBENTA + 0.55)
	_casca.visible = x > 0.0 and x < 1.0
	_casca.scale = Vector3.ONE * raio * 2.6 * maxf(1.0 - pow(1.0 - x, 3.0), 0.01)
	(_casca.material_override as ShaderMaterial).set_shader_parameter("corte", lerpf(0.05, 0.95, x))
	var q := entre(REBENTA, REBENTA + 0.8)
	_onda.visible = q > 0.0 and q < 1.0
	(_onda.material_override as ShaderMaterial).set_shader_parameter("k", q)
	_luz.light_energy = 3.0 * vivo + 14.0 * exp(-maxf(t - REBENTA, 0.0) * 5.0) * float(t > REBENTA)
	if uma_vez("puxa", 1.0):
		impacto.emit(alvo, raio)
		abalo.emit(0.3)
	if uma_vez("para", FECHA - 0.5):
		_suga.emitting = false
	if uma_vez("bum", REBENTA):
		_jorro.restart()
		_fumo.restart()
		impacto.emit(alvo, raio * 1.4)
		abalo.emit(1.0)
