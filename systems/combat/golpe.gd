## Golpe: dados de um ataque, criados por quem ataca e entregues pelo HitboxComponent ao
## HurtboxComponent. Não conhece nós nem personagens.
class_name Golpe
extends RefCounted

## Dano bruto, antes da redução do alvo.
var dano:float = 0.0
## Peste transmitida ao alvo (só o Vigia a sofre).
var infeccao:float = 0.0
## Ponto de onde vem o golpe: orienta o recuo do alvo.
var origem:Vector3 = Vector3.ZERO
## Rumo de quem ataca, usado para limitar o arco do golpe.
var direcao:Vector3 = Vector3.ZERO

func _init(dano_bruto:float,ponto_origem:Vector3,rumo:Vector3=Vector3.ZERO,peste:float=0.0) -> void:
	dano = dano_bruto
	origem = ponto_origem
	direcao = rumo
	infeccao = peste
