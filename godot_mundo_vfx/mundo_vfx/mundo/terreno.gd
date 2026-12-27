@tool
class_name TerrenoMundo
extends Node3D
## Malha (em blocos) e colisão do terreno. Cor do vértice: r = estrada, g = lama.

const MATERIAL := preload("res://mundo_vfx/dados/terreno.tres")
## Quadrados por lado de cada bloco. Blocos pequenos: a câmara corta mais e cada um recebe as suas 8 luzes.
const BLOCO := 29


func constroi(mapa: MapaRelevo) -> void:
	var passo := mapa.config.malha
	var n := int(mapa.config.tamanho / passo) + 1
	var meio := (n - 1) * passo * 0.5
	var pontos := PackedVector3Array()
	var normais := PackedVector3Array()
	var cores := PackedColorArray()
	var alturas := PackedFloat32Array()
	pontos.resize(n * n)
	normais.resize(n * n)
	cores.resize(n * n)
	alturas.resize(n * n)
	for j in n:
		for i in n:
			var x := i * passo - meio
			var z := j * passo - meio
			var h := mapa.altura(x, z)
			var k := j * n + i
			alturas[k] = h
			pontos[k] = Vector3(x, h, z)
			cores[k] = Color(mapa.estrada(x, z), 1.0 - smoothstep(0.2, 2.6, h - MapaRelevo.NIVEL_AGUA), 0.0)
	for j in n:
		for i in n:
			var e := alturas[j * n + maxi(i - 1, 0)] - alturas[j * n + mini(i + 1, n - 1)]
			var s := alturas[maxi(j - 1, 0) * n + i] - alturas[mini(j + 1, n - 1) * n + i]
			normais[j * n + i] = Vector3(e, 2.0 * passo, s).normalized()
	for c in get_children():
		c.queue_free()
	for bj in range(0, n - 1, BLOCO):
		for bi in range(0, n - 1, BLOCO):
			_bloco(bi, bj, mini(BLOCO, n - 1 - bi), mini(BLOCO, n - 1 - bj), n, pontos, normais, cores)
	_colide(alturas, n, passo)


func _bloco(bi: int, bj: int, li: int, lj: int, n: int, pontos: PackedVector3Array, normais: PackedVector3Array, cores: PackedColorArray) -> void:
	var v := PackedVector3Array()
	var no := PackedVector3Array()
	var co := PackedColorArray()
	for j in lj + 1:
		var k := (bj + j) * n + bi
		v.append_array(pontos.slice(k, k + li + 1))
		no.append_array(normais.slice(k, k + li + 1))
		co.append_array(cores.slice(k, k + li + 1))
	var indices := PackedInt32Array()
	indices.resize(li * lj * 6)
	var q := 0
	var w := li + 1
	for j in lj:
		for i in li:
			var a := j * w + i
			for x: int in [a, a + 1, a + w, a + 1, a + w + 1, a + w]:
				indices[q] = x
				q += 1
	var dados := []
	dados.resize(Mesh.ARRAY_MAX)
	dados[Mesh.ARRAY_VERTEX] = v
	dados[Mesh.ARRAY_NORMAL] = no
	dados[Mesh.ARRAY_COLOR] = co
	dados[Mesh.ARRAY_INDEX] = indices
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, dados)
	var mi := MeshInstance3D.new()
	mi.mesh = m
	mi.material_override = MATERIAL
	add_child(mi)


func _colide(alturas: PackedFloat32Array, n: int, passo: float) -> void:
	var forma := HeightMapShape3D.new()
	forma.map_width = n
	forma.map_depth = n
	var dados := alturas.duplicate()
	for i in dados.size():
		dados[i] /= passo # a forma escala-se por igual, por isso a altura divide-se
	forma.map_data = dados
	var corpo := StaticBody3D.new()
	var col := CollisionShape3D.new()
	col.shape = forma
	col.scale = Vector3.ONE * passo
	corpo.add_child(col)
	add_child(corpo)
