## Uma linha da tabela de ondas de um dia: quantos inimigos de que arquétipo, por onde entram.
class_name WaveEntry
extends Resource

@export var archetype_id:StringName = &"rastejador"
@export var count:int = 1
## Face de entrada (0 N, 1 L, 2 S, 3 O); -1 distribui por todas as faces em rotação.
@export var face:int = -1
## true: só aparece uma vez, no início da noite (chefes); false: repete a cada onda.
@export var once_per_night:bool = false
