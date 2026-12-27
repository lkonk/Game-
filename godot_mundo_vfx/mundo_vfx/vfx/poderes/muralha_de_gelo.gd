class_name VfxMuralhaDeGelo
extends VfxPoder
## A geada alastra e uma muralha de cristais rebenta do chão, do meio para as pontas.

@export var cristais := 34
@export var cor_clara := Color(0.62, 0.88, 1.0)

const NASCE := 0.55
var _geada: MeshInstance3D
var _mms: Array[MultiMeshInstance3D] = []
var _lista: Array[Dictionary] = []
var _mat: ShaderMaterial
var _bruma: GPUParticles3D
var _cacos: GPUParticles3D
var _po: GPUParticles3D
var _luz: OmniLight3D


func _monta() -> void:
	_geada = VfxForja.peca(self, null, VfxForja.mat("vfx_selo", {"cor": Color(0.25, 0.6, 1.0), "cor_quente": Color(0.85, 0.97, 1.0), "pontas": 6, "runas": 12, "gira": 0.0, "forca": 0.9}))
	_mat = VfxForja.mat("vfx_gelo", {"cor_clara": cor_clara})
	for i in 3:
		var m := MultiMeshInstance3D.new()
		m.multimesh = MultiMesh.new()
		m.multimesh.transform_format = MultiMesh.TRANSFORM_3D
		m.multimesh.mesh = VfxForja.cristal(i + 2)
		m.material_override = _mat
		add_child(m)
		_mms.append(m)
	_bruma = VfxForja.fumo(self, 26, 3.2, Color(0.5, 0.72, 0.9), Vector2(2.0, 4.0), {"raio": raio * 0.9, "gravidade": 0.05, "vel": Vector2(0.4, 1.4), "espalha": 88.0, "explosao": 0.7, "densidade": 0.55, "trava": 0.4})
	_po = VfxForja.faiscas(self, 110, 1.3, cor_clara, Vector2(3, 9), {"raio": raio * 0.7, "espalha": 40.0, "gravidade": -7.0, "largo": 0.035, "longo": 0.22})
	_cacos = VfxForja.faiscas(self, 160, 1.5, cor_clara, Vector2(1.5, 6.0), {"raio": raio * 0.8, "espalha": 85.0, "gravidade": -8.0, "largo": 0.07, "longo": 0.2})
	_cacos.position.y = 1.4
	_luz = VfxForja.luz(self, Color(0.4, 0.7, 1.0), raio * 4.0, 2.2)


func _comeca() -> void:
	_geada.mesh = VfxForja.disco(raio * 1.1, chao, alvo)
	_lista.clear()
	var frente := (alvo - origem) * Vector3(1, 0, 1)
	frente = frente.normalized() if frente.length() > 0.1 else Vector3.FORWARD
	var lado := Vector3(-frente.z, 0, frente.x)
	var rng := RandomNumberGenerator.new()
	rng.seed = 21
	for i in cristais:
		var u := (float(i) + rng.randf_range(-0.3, 0.3)) / (cristais - 1) * 2.0 - 1.0
		var fila := i % 3
		var p := alvo + lado * u * raio * 1.15 + frente * (-u * u * raio * 0.55 + (fila - 1) * 0.75 + rng.randf_range(-0.25, 0.25))
		p.y = chao.call(p.x, p.z)
		var alto: float = lerpf(4.6, 1.7, pow(absf(u), 1.3)) * [0.55, 1.0, 0.62][fila] * rng.randf_range(0.8, 1.2)
		var tomba := lado * u * 0.42 + frente * (fila - 1) * 0.34 + Vector3(rng.randf_range(-0.12, 0.12), 0, rng.randf_range(-0.12, 0.12))
		var cima := (Vector3.UP + tomba).normalized()
		var x := cima.cross(Vector3.FORWARD.rotated(Vector3.UP, rng.randf() * TAU)).normalized()
		_lista.append({"p": p - alvo, "b": Basis(x, cima, x.cross(cima)), "h": alto, "g": alto * rng.randf_range(0.5, 0.75) + 0.5, "q": NASCE + absf(u) * 0.42 + rng.randf() * 0.07})
	for i in 3:
		_mms[i].multimesh.instance_count = _lista.size() / 3 + (1 if i < _lista.size() % 3 else 0)
	_mat.set_shader_parameter("some", 0.0)


func _quadro(_d: float) -> void:
	var some := suave(4.0, 4.9)
	var g: ShaderMaterial = _geada.material_override
	g.set_shader_parameter("desenha", suave(0.0, 0.5))
	g.set_shader_parameter("brasa", 0.8 * suave(0.5, 1.0))
	g.set_shader_parameter("apaga", suave(4.2, duracao))
	if t < 1.6 or uma_vez("fim", 1.6):
		for i in _lista.size():
			var c := _lista[i]
			var k := clampf((t - c.q) / 0.26, 0.0, 1.0)
			var e := maxf(salta(k), 0.001) if k > 0.0 else 0.001
			var b: Basis = c.b
			_mms[i % 3].multimesh.set_instance_transform(i / 3, Transform3D(b * Basis.from_scale(Vector3(c.g * minf(e, 1.1), c.h * e, c.g * minf(e, 1.1))), c.p))
	_mat.set_shader_parameter("some", some)
	_mat.set_shader_parameter("brilho", 0.7 + 1.3 * exp(-maxf(t - NASCE - 0.2, 0.0) * 4.0))
	_luz.light_energy = 1.0 * suave(0.0, 0.5) + 6.0 * exp(-maxf(t - NASCE, 0.0) * 2.2) * entre(NASCE, NASCE + 0.05) - 1.0 * some
	if uma_vez("nasce", NASCE):
		_po.restart()
		_bruma.restart()
		impacto.emit(alvo, raio)
		abalo.emit(0.6)
	if uma_vez("quebra", 4.05):
		_cacos.restart()
		abalo.emit(0.25)
