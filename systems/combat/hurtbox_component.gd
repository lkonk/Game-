## HurtboxComponent: zona do corpo que pode ser atingida. Aplica a redução de dano, desconta a vida
## no HealthComponent e anuncia o golpe. A camada de colisão define quem a pode atingir
## (camada 3 = Vigia, camada 4 = inimigos). Não vigia sobreposições: só responde a consultas.
class_name HurtboxComponent
extends Area3D

## dano = valor já reduzido, realmente descontado.
signal atingido(golpe:Golpe,dano:float)

@export var saude:HealthComponent
## Dano retirado a cada golpe (armadura).
@export var reducao:float = 0.0
## Um golpe certeiro tira sempre pelo menos isto.
@export var dano_minimo:float = 1.0

var ativo:bool = true
var _camada:int = 0

func _ready() -> void:
	_camada = collision_layer
	monitoring = false

## Ajusta a cápsula ao corpo, com a base nos pés (a forma tem de ser local à cena).
func definir_corpo(raio:float,altura:float) -> void:
	var forma:CollisionShape3D = get_node_or_null("Forma") as CollisionShape3D
	if forma == null:
		return
	var capsula:CapsuleShape3D = forma.shape as CapsuleShape3D
	if capsula == null:
		return
	capsula.radius = raio
	capsula.height = maxf(altura,raio*2.0)
	forma.position.y = capsula.height*0.5

## Desligada sai das consultas de física (morte ou nó parado no ObjectPool).
func definir_ativo(valor:bool) -> void:
	ativo = valor
	if valor:
		collision_layer = _camada
	else:
		collision_layer = 0

## Devolve true se o golpe foi aceite.
func receber(golpe:Golpe) -> bool:
	if not ativo or saude == null or not saude.vivo():
		return false
	var dano:float = maxf(dano_minimo,golpe.dano-reducao)
	saude.ferir(dano)
	atingido.emit(golpe,dano)
	return true
