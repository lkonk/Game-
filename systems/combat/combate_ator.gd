## CombateAtor: raiz das cenas de combate (vigia_combate.tscn e inimigo_combate.tscn). Junta os três
## componentes de um personagem e identifica o dono, para que a cena possa viver no ObjectPool.
class_name CombateAtor
extends Node3D

## Repete HurtboxComponent.atingido com o dono atual.
signal atingido(dono:Object,golpe:Golpe,dano:float)

@onready var saude:HealthComponent = $HealthComponent
@onready var hurtbox:HurtboxComponent = $HurtboxComponent
@onready var hitbox:HitboxComponent = $HitboxComponent

var dono:Object

func _ready() -> void:
	hurtbox.atingido.connect(_ao_ser_atingido)

func ativar(novo_dono:Object,hp_max:float) -> void:
	dono = novo_dono
	saude.reiniciar(hp_max)
	hurtbox.definir_ativo(true)

func desativar() -> void:
	hurtbox.definir_ativo(false)
	dono = null

func _ao_ser_atingido(golpe:Golpe,dano:float) -> void:
	atingido.emit(dono,golpe,dano)
