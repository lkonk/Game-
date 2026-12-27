@tool
class_name BraseiroMundo
extends Node3D
## Taça de ferro com chama e luz que treme. A Atmosfera regula a força pelo grupo "fogos".

@export var alcance := 11.0
var _forca := 1.0
var _t := 0.0
@onready var luz: OmniLight3D = $Luz


func _ready() -> void:
	add_to_group("fogos")
	_t = randf() * 20.0


func acende(forca: float) -> void:
	_forca = forca


func _process(delta: float) -> void:
	_t += delta
	luz.light_energy = _forca * (2.4 + 0.35 * sin(_t * 11.0) + 0.25 * sin(_t * 17.3 + 1.0))
	luz.omni_range = alcance
