## Estatísticas e comportamento base de um tipo de inimigo. Sem números mágicos nos scripts.
class_name EnemyArchetype
extends Resource

enum Prioridade { PORTAO, DEFENSOR, JOGADOR }

@export var archetype_id:StringName = &"rastejador"
## Tipo de personagem em rig_3d.gd (MODELOS) e altura em metros.
@export var visual:String = "Rastejador"
@export var height:float = 1.75
@export var max_hp:int = 2
@export var speed:float = 3.6
@export var damage:float = 3.0
@export var attack_interval:float = 2.2
@export var attack_range:float = 1.45
@export var windup:float = 0.45
## Cena de combate por componentes (CombateAtor). Obrigatória: sem ela o inimigo não luta.
@export var combat_scene:PackedScene
## Raio da hurtbox em metros (os chefes são mais largos).
@export var body_radius:float = 0.4
@export var infection:float = 1.0
@export var gate_damage:int = 2
## Quem prefere atacar quando há mais de um alvo ao alcance.
@export var target_priority:Prioridade = Prioridade.PORTAO
## Cinza não purificada que cada ataque ao portão deixa nele (reduz a eficácia da reparação).
@export var ash_corruption_power:float = 1.0
## Cinzas largadas ao morrer.
@export var reward:int = 1
@export var is_boss:bool = false
## O vampiro voa à volta das defesas em vez de ir ao portão.
@export var is_flanker:bool = false
@export var rosnar:StringName = &"fera0"
