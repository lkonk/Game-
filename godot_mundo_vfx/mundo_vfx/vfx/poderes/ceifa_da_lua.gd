class_name VfxCeifaDaLua
extends VfxPoder
## Três cortes à volta do herói e uma meia-lua que corre pelo chão e o abre.

@export var cor_borda := Color(0.45, 0.0, 0.05)
@export var cor_meio := Color(1.0, 0.08, 0.1)
@export var cor_centro := Color(1.0, 0.7, 0.62)
@export var alcance := 12.0

const CORTES: Array[float] = [0.25, 0.55, 0.85]
const PARTE := 1.3
const VOA := 0.62
var _arcos: Array[MeshInstance3D] = []
var _lua: Node3D
var _fenda: MeshInstance3D
var _marca: MeshInstance3D
var _rasto: GPUParticles3D
var _petalas: GPUParticles3D
var _po: GPUParticles3D
var _onda: MeshInstance3D
var _luz: OmniLight3D
var _dir := Vector3.FORWARD


func _monta() -> void:
	for i in 3:
		var a := VfxForja.peca(self, VfxForja.crescente(2.7 + i * 0.25, 1.15, 3.6), _tinta(0.8, i))
		_arcos.append(a)
	_lua = Node3D.new()
	add_child(_lua)
	for i in 3: # lâmina, halo e eco
		var c := VfxForja.peca(_lua, VfxForja.crescente(2.7 - i * 0.35, 1.5 - i * 0.2, 2.9), _tinta([0.85, 0.5, 0.3][i], i + 3), Vector3(0, 0, 2.2 + i * 0.75))
		c.rotation.z = PI * 0.5
	_fenda = VfxForja.peca(self, null, VfxForja.energia(cor_borda, cor_meio, cor_centro, {"escala": Vector2(2.2, 0.35), "corre": Vector2(-0.12, 0.0), "base_dura": 0.45, "ponta_mole": 0.45, "revela_em_x": true, "fios": 0.75, "corte": 0.3, "forca": 0.75}))
	_marca = VfxForja.peca(self, null, VfxForja.mat("vfx_marca", {"cor": Color(0.06, 0.02, 0.03)}))
	_rasto = VfxForja.faiscas(_lua, 130, 0.7, cor_meio, Vector2(2, 6), {"raio": 0.5, "espalha": 60.0, "gravidade": -6.0, "explosao": 0.0, "sempre": true})
	_rasto.local_coords = false
	_petalas = VfxForja.faiscas(self, 80, 2.4, cor_meio, Vector2(1.5, 5), {"raio": 1.4, "espalha": 80.0, "gravidade": -1.6, "trava": 1.5, "largo": 0.1, "longo": 0.13})
	_po = VfxForja.fumo(self, 20, 1.9, Color(0.14, 0.05, 0.06), Vector2(1.6, 3.4), {"raio": 1.6, "vel": Vector2(1.5, 4), "gravidade": 0.4, "trava": 2.5, "espalha": 85.0})
	var q := PlaneMesh.new()
	q.size = Vector2.ONE * raio * 3.0
	_onda = VfxForja.peca(self, q, VfxForja.mat("vfx_onda", {"cor": cor_meio}), Vector3(0, 0.5, 0))
	_luz = VfxForja.luz(self, cor_meio, raio * 3.5, 1.6)


func _tinta(forca: float, i: int) -> ShaderMaterial:
	return VfxForja.energia(cor_borda, cor_meio, cor_centro, {"escala": Vector2(1.4, 0.45), "corre": Vector2(1.6, 0.2), "base_dura": 0.02, "ponta_mole": 0.98, "afina_x": true, "corte": 0.12, "fios": 0.3, "forca": forca, "revela_em_x": true, "semente": i * 0.23})


func _comeca() -> void:
	_dir = (alvo - origem) * Vector3(1, 0, 1)
	_dir = _dir.normalized() if _dir.length() > 0.1 else Vector3.FORWARD
	var giro := atan2(-_dir.x, -_dir.z)
	var de := origem - alvo
	for i in 3:
		_arcos[i].position = de + Vector3(0, [1.25, 1.1, 1.35][i], 0)
		_arcos[i].basis = Basis(Vector3.UP, giro) * Basis(Vector3.FORWARD, [0.45, -0.5, 0.05][i]) * Basis(Vector3.RIGHT, 0.08)
		if i == 1:
			_arcos[i].basis = _arcos[i].basis * Basis.from_scale(Vector3(-1, 1, 1))
	_lua.basis = Basis(Vector3.UP, giro)
	var lado := Vector3(-_dir.z, 0, _dir.x)
	var f := func(largo: float, sobe: float) -> Mesh:
		return VfxForja.superficie(44, 2, func(u: float, v: float) -> Vector3:
			var q := origem + _dir * (1.4 + u * alcance) + lado * ((v - 0.5) * largo * (0.55 + 0.45 * sin(u * 19.0)) + 0.22 * sin(u * 31.0))
			q.y = chao.call(q.x, q.z) + sobe
			return q - alvo)
	_fenda.mesh = f.call(1.1, 0.09)
	_marca.mesh = VfxForja.disco(raio * 0.6, chao, alvo, 0.05)
	_rasto.emitting = false


func _quadro(_d: float) -> void:
	for i in 3:
		var a := CORTES[i]
		var m: ShaderMaterial = _arcos[i].material_override
		_arcos[i].visible = t > a and t < a + 0.5
		m.set_shader_parameter("revela", 1.0 - pow(1.0 - entre(a, a + 0.14), 2.0))
		m.set_shader_parameter("corte", lerpf(0.2, 0.95, suave(a + 0.12, a + 0.48)))
		_arcos[i].scale = Vector3.ONE * (1.0 + 0.16 * entre(a, a + 0.5))
		if uma_vez(i, a):
			abalo.emit(0.15)
			impacto.emit(origem, 3.0)
	var k := entre(PARTE, PARTE + VOA)
	var p := origem + _dir * (1.0 + k * alcance)
	p.y = chao.call(p.x, p.z) + 1.7
	_lua.global_position = p
	_lua.visible = t > PARTE - 0.12 and t < PARTE + VOA + 0.7 # espera pelas faíscas do rasto
	for i in 3:
		var c: MeshInstance3D = _lua.get_child(i)
		c.visible = k < 1.0
		c.scale = Vector3.ONE * (0.3 + 0.9 * suave(PARTE - 0.12, PARTE + 0.18))
		(c.material_override as ShaderMaterial).set_shader_parameter("corte", 0.2 + 0.75 * suave(PARTE + VOA - 0.12, PARTE + VOA))
	_rasto.emitting = k > 0.0 and k < 1.0
	var fm: ShaderMaterial = _fenda.material_override
	fm.set_shader_parameter("revela", k)
	fm.set_shader_parameter("corte", lerpf(0.34, 1.0, suave(PARTE + 1.0, duracao)))
	var chega := PARTE + VOA * clampf((origem.distance_to(alvo) - 1.0) / alcance, 0.1, 1.0)
	_marca.visible = t > chega
	(_marca.material_override as ShaderMaterial).set_shader_parameter("quanto", 1.0 - suave(duracao - 0.8, duracao))
	var o := entre(chega, chega + 0.6)
	_onda.visible = o > 0.0 and o < 1.0
	(_onda.material_override as ShaderMaterial).set_shader_parameter("k", o)
	_luz.position = (p - alvo) if k < 1.0 and t > PARTE else (Vector3(0, 1.2, 0) if t > PARTE else origem - alvo + Vector3(0, 1.4, 0))
	var corte := 0.0
	for a in CORTES:
		corte = maxf(corte, exp(-absf(t - a - 0.05) * 9.0))
	_luz.light_energy = 3.5 * corte + 5.0 * float(t > PARTE) * exp(-maxf(t - chega, 0.0) * 1.8)
	if uma_vez("chega", chega):
		_petalas.restart()
		_po.restart()
		impacto.emit(alvo, raio)
		abalo.emit(0.8)
