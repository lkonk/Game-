## HealthComponent: única fonte de verdade da vida de um personagem. Não sabe de onde vem o dano
## nem como se mostra; quem precisar ouve os sinais.
class_name HealthComponent
extends Node

signal mudou(hp:float,hp_max:float)
## Emitido uma vez, quando a vida chega a zero. Volta a poder ser emitido depois de recuperar vida.
signal morreu

@export var hp_max:float = 100.0

var hp:float = 100.0

func _ready() -> void:
	hp = hp_max

func vivo() -> bool:
	return hp > 0.0

## Vida cheia com um novo máximo (nascimento ou reutilização pelo ObjectPool).
func reiniciar(maximo:float) -> void:
	hp_max = maxf(1.0,maximo)
	definir(hp_max)

## Muda o máximo sem curar; a vida atual nunca fica acima dele.
func definir_maximo(maximo:float) -> void:
	hp_max = maxf(1.0,maximo)
	if hp > hp_max:
		definir(hp_max)

func definir(valor:float) -> void:
	var estava_vivo:bool = hp > 0.0
	hp = clampf(valor,0.0,hp_max)
	mudou.emit(hp,hp_max)
	if estava_vivo and hp <= 0.0:
		morreu.emit()

func ferir(dano:float) -> void:
	if dano > 0.0 and vivo():
		definir(hp-dano)

func curar(valor:float) -> void:
	if valor > 0.0:
		definir(hp+valor)
