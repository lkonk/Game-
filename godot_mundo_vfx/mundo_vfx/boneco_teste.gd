class_name BonecoTeste
extends Node3D
## Personagem de amostra: pousa no chão, fica em idle, ataca ou leva o golpe.

@export var modelo: PackedScene
var _anim: AnimationPlayer
var _casa: Vector3
var _empurra := Vector3.ZERO


func _ready() -> void:
	var m := modelo.instantiate()
	add_child(m)
	_anim = m.find_child("AnimationPlayer", true, false)
	_casa = position
	_anim.get_animation("idle").loop_mode = Animation.LOOP_LINEAR
	_anim.play("idle")
	_anim.seek(randf() * 1.5)


func faz(nome: String) -> void:
	_anim.play(nome, 0.1)
	_anim.queue("idle")


func leva(de: Vector3, forca := 3.0) -> void:
	faz("hurt")
	_empurra = ((global_position - de) * Vector3(1, 0, 1)).normalized() * forca


func pousa(mundo: MundoTeste, delta := 0.0) -> void:
	_empurra = _empurra.lerp(Vector3.ZERO, 1.0 - exp(-7.0 * delta))
	position += _empurra * delta
	if _empurra.length() < 0.05:
		position = position.lerp(Vector3(_casa.x, position.y, _casa.z), 1.0 - exp(-1.2 * delta))
	position.y = mundo.altura(position.x, position.z)
