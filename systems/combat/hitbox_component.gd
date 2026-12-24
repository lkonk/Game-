## HitboxComponent: alcance de um ataque. É um ShapeCast3D desligado, consultado uma única vez no
## instante do impacto, por isso não tem custo por quadro. A máscara define quem pode atingir.
class_name HitboxComponent
extends ShapeCast3D

signal acertou(alvo:HurtboxComponent,golpe:Golpe)

## Cosseno mínimo entre o rumo do golpe e a direção do alvo: -1 = toda a volta, 0 = meio círculo.
@export_range(-1.0,1.0) var arco_minimo:float = -1.0

func _ready() -> void:
	enabled = false

## Raio do cilindro de alcance (a forma é local a cada instância da cena).
func definir_alcance(raio:float) -> void:
	var cilindro:CylinderShape3D = shape as CylinderShape3D
	if cilindro != null and not is_equal_approx(cilindro.radius,raio):
		cilindro.radius = maxf(0.05,raio)

## Atinge todas as hurtboxes ao alcance e dentro do arco. Devolve quantas aceitaram o golpe.
func golpear(golpe:Golpe) -> int:
	force_shapecast_update()
	# Copiar primeiro: as reações ao golpe podem desligar ou devolver alvos ao pool.
	var alvos:Array[HurtboxComponent] = []
	for i in get_collision_count():
		var alvo:HurtboxComponent = get_collider(i) as HurtboxComponent
		if alvo != null and not alvos.has(alvo) and _no_arco(alvo,golpe.direcao):
			alvos.append(alvo)
	var total:int = 0
	for alvo in alvos:
		if alvo.receber(golpe):
			total += 1
			acertou.emit(alvo,golpe)
	return total

func _no_arco(alvo:HurtboxComponent,rumo:Vector3) -> bool:
	if arco_minimo <= -1.0 or rumo.is_zero_approx():
		return true
	var d:Vector3 = alvo.global_position-global_position
	d.y = 0.0
	if d.is_zero_approx():
		return true
	return rumo.normalized().dot(d.normalized()) > arco_minimo
