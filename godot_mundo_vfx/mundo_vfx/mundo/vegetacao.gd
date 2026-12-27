@tool
class_name VegetacaoMundo
extends Node3D
## Espalha relva, pinheiros, árvores mortas e rochas com MultiMesh, em blocos que somem ao longe.

const MAT_RELVA := preload("res://mundo_vfx/dados/relva.tres")
const MAT_FOLHA := preload("res://mundo_vfx/dados/folhagem.tres")
const MAT_TRONCO := preload("res://mundo_vfx/dados/tronco.tres")
const MAT_ROCHA := preload("res://mundo_vfx/dados/rocha.tres")
const ARVORE_MORTA := preload("res://mundo_vfx/modelos/pinheiro_morto.glb")
const BLOCO := 32.0

var _mapa: MapaRelevo
var _rng := RandomNumberGenerator.new()


func constroi(mapa: MapaRelevo) -> void:
	for c in get_children():
		c.queue_free()
	_mapa = mapa
	var cfg := mapa.config
	_rng.seed = cfg.semente
	var tufo := FormasMundo.tufo()
	tufo.surface_set_material(0, MAT_RELVA)
	_planta(tufo, _relva(cfg.relva), cfg.alcance_relva, false)
	for i in 3:
		var p := FormasMundo.pinheiro(i + 3, [8.0, 10.5, 13.0][i])
		p.surface_set_material(0, MAT_TRONCO)
		p.surface_set_material(1, MAT_FOLHA)
		_planta(p, _arvores(cfg.pinheiros / 3, true), 0.0, true)
	var morta := _malha(ARVORE_MORTA)
	if morta:
		_planta(morta, _arvores(cfg.arvores_mortas, false), 0.0, true)
	for i in 3:
		var r := FormasMundo.rocha(i + 11)
		r.surface_set_material(0, MAT_ROCHA)
		_planta(r, _rochas(cfg.rochas / 3), 0.0, true)


func _ponto(alcance: float) -> Vector2:
	return Vector2(_rng.randf_range(-alcance, alcance), _rng.randf_range(-alcance, alcance))


func _livre(x: float, z: float, folga: float) -> bool:
	for b in _mapa.bases:
		if Vector2(x - b.x, z - b.y).length() < b.z * 0.92 + folga:
			return false
	return true


func _relva(n: int) -> Array[Transform3D]:
	var l: Array[Transform3D] = []
	for i in n * 2:
		if l.size() >= n:
			break
		var p := _ponto(88.0)
		var h := _mapa.altura(p.x, p.y)
		if h < MapaRelevo.NIVEL_AGUA + 0.15 or _mapa.estrada(p.x, p.y) > 0.25 or not _livre(p.x, p.y, -1.0):
			continue
		var nor := _mapa.normal(p.x, p.y)
		if nor.y < 0.8:
			continue
		var t := _rng.randf_range(0.7, 1.5) * (1.5 if h < MapaRelevo.NIVEL_AGUA + 1.2 else 1.0)
		var b := Basis(Vector3.UP, _rng.randf() * TAU).scaled(Vector3(t * 1.25, t, t * 1.25))
		l.append(Transform3D(b, Vector3(p.x, h - 0.03, p.y)))
	return l


func _arvores(n: int, vivas: bool) -> Array[Transform3D]:
	var l: Array[Transform3D] = []
	for i in n * 12:
		if l.size() >= n:
			break
		var p := _ponto(_mapa.config.tamanho * 0.47)
		var h := _mapa.altura(p.x, p.y)
		var r := p.length()
		if h < MapaRelevo.NIVEL_AGUA - (0.6 if not vivas else -0.6) or absf(p.x - _mapa.estrada_x(p.y)) < 8.0:
			continue
		if r < 25.0 or not _livre(p.x, p.y, 3.0) or _mapa.normal(p.x, p.y).y < 0.72 or h > 30.0:
			continue
		if vivas and (h < 0.0 or _rng.randf() > smoothstep(24.0, 70.0, r)):
			continue
		if not vivas and p.x < 12.0 and _rng.randf() < 0.75:
			continue
		var t := _rng.randf_range(0.7, 1.25)
		var b := Basis(Vector3.UP, _rng.randf() * TAU).rotated(Vector3.RIGHT, _rng.randf_range(-0.06, 0.06)).scaled(Vector3.ONE * t)
		l.append(Transform3D(b, Vector3(p.x, h - 0.15, p.y)))
	return l


## Rochas só onde fazem sentido: encostas, margens do rio e pé das serras.
func _rochas(n: int) -> Array[Transform3D]:
	var l: Array[Transform3D] = []
	for i in n * 25:
		if l.size() >= n:
			break
		var p := _ponto(_mapa.config.tamanho * 0.45)
		var inclina := 1.0 - _mapa.normal(p.x, p.y).y
		var margem := absf(absf(p.y - _mapa.rio_z(p.x)) - 7.5) < 2.0
		if _mapa.altura(p.x, p.y) > 20.0 or _mapa.estrada(p.x, p.y) > 0.0 or not _livre(p.x, p.y, 1.0) or absf(p.x - _mapa.estrada_x(p.y)) < 8.0:
			continue
		if not margem and inclina < 0.16 and _rng.randf() > 0.03:
			continue
		var t := _rng.randf_range(0.35, 1.0) ** 2.0 * (4.2 if inclina > 0.16 else 2.4)
		var b := Basis.from_euler(Vector3(_rng.randf_range(-0.3, 0.3), _rng.randf() * TAU, _rng.randf_range(-0.3, 0.3)))
		b = b.scaled(Vector3(t * _rng.randf_range(0.8, 1.5), t, t))
		l.append(Transform3D(b, Vector3(p.x, _mapa.altura(p.x, p.y) + t * 0.12, p.y)))
	return l


## Reparte por blocos para a câmara só desenhar o que vê.
func _planta(malha: Mesh, lista: Array[Transform3D], alcance: float, sombra: bool) -> void:
	var blocos := {}
	for t in lista:
		var k := Vector2i((Vector2(t.origin.x, t.origin.z) / BLOCO).floor())
		if not blocos.has(k):
			blocos[k] = []
		blocos[k].append(t)
	for k: Vector2i in blocos:
		var centro := Vector3((k.x + 0.5) * BLOCO, 0, (k.y + 0.5) * BLOCO)
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = malha
		mm.instance_count = blocos[k].size()
		for i in mm.instance_count:
			var t: Transform3D = blocos[k][i]
			t.origin -= centro
			mm.set_instance_transform(i, t)
		var no := MultiMeshInstance3D.new()
		no.multimesh = mm
		no.position = centro
		no.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if sombra else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if alcance > 0.0:
			no.visibility_range_end = alcance
			no.visibility_range_end_margin = 8.0
		add_child(no)


## Tira a malha de dentro de um .glb.
func _malha(cena: PackedScene) -> Mesh:
	var raiz := cena.instantiate()
	var achado: Mesh = null
	for m: MeshInstance3D in raiz.find_children("*", "MeshInstance3D", true, false):
		achado = m.mesh
		break
	raiz.free()
	return achado
