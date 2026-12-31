class_name VfxLancador
extends Node3D
## Lança poderes e reaproveita-os (sem instanciar no meio do combate).
##   $Vfx.lanca(0, heroi.global_position, inimigo.global_position)

signal impacto(posicao: Vector3, raio: float, poder: VfxPoder)
signal abalo(forca: float)

@export var poderes: Array[PackedScene] = []
## Opcional: função func(x, z) -> float com a altura do chão. Sem ela, o chão é y = altura do alvo.
var altura_do_chao: Callable

var _livres := {}


func lanca(indice: int, de: Vector3, ate: Vector3) -> VfxPoder:
	var p := _tira(indice)
	var chao := altura_do_chao
	if not chao.is_valid():
		var y := ate.y
		chao = func(_x: float, _z: float) -> float: return y
	p.lanca(de, ate, chao)
	return p


## Desenha cada poder uma vez, longe da vista, para os shaders compilarem antes do combate.
func aquece() -> void:
	var c := get_viewport().get_camera_3d()
	if c == null:
		return
	for i in poderes.size():
		var em := c.global_position - c.global_basis.z * 60.0 - c.global_basis.y * 80.0
		var p := lanca(i, em, em)
		await get_tree().process_frame
		await get_tree().process_frame
		p.para()


func _tira(indice: int) -> VfxPoder:
	var l: Array = _livres.get_or_add(indice, [])
	for p: VfxPoder in l:
		if not p.ativo:
			return p
	var novo: VfxPoder = poderes[indice].instantiate()
	add_child(novo)
	novo.impacto.connect(func(pos: Vector3, r: float) -> void: impacto.emit(pos, r, novo))
	novo.abalo.connect(func(f: float) -> void: abalo.emit(f))
	l.append(novo)
	return novo
