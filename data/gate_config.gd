## Valores dos portões: vida, limiares de estado, custos de reparação e de melhorias, cinza.
class_name GateConfig
extends Resource

## Vida de cada portão por anel (Vila Baixa, Praça Central, Cidadela).
@export var hp_por_setor:PackedInt32Array = PackedInt32Array([110,145,185])
## Acima de 60% o portão está íntegro; entre 25% e 60% danificado; abaixo de 25% crítico.
@export var limiar_danificado:float = 0.6
@export var limiar_critico:float = 0.25
@export var reparo_hp:int = 30
@export var reparo_madeira:int = 2
@export var reforco_hp:int = 25
@export var reforco_madeira:int = 4
@export var reforco_pedra:int = 3
@export var barricada_hp:int = 24
@export var barricada_madeira:int = 3
@export var barricada_pedra:int = 1
@export var espinhos_madeira:int = 3
@export var espinhos_pedra:int = 2
@export var espinhos_dano:int = 3
@export var defensor_madeira:int = 5
@export var defensor_pedra:int = 3
@export var max_defensores:int = 4
## Braseiro protetor: queima inimigos junto ao portão e afasta a peste.
@export var braseiro_madeira:int = 3
@export var braseiro_cinzas:int = 2
@export var braseiro_dano:int = 1
@export var braseiro_intervalo:float = 1.5
@export var braseiro_raio:float = 4.5
## Trave reforçada: o portão sofre menos dano de cada golpe.
@export var trave_madeira:int = 6
@export var trave_pedra:int = 4
@export var trave_reducao_dano:float = 0.3
## Cinza corrompida: acumula com os ataques e reduz a eficácia da reparação até ser purificada de dia.
@export var corrupcao_max:float = 100.0
@export var corrupcao_eficacia_min:float = 0.5
@export var purificar_agua:int = 1
@export var purificar_reducao:float = 60.0
## Pontos de cerco ao longo do perímetro de cada portão.
@export var slots_por_portao:int = 6
@export var slot_espaco:float = 1.7
@export var slot_distancia:float = 1.9

## Colheita de risco: fora das muralhas o rendimento sobe; na floresta profunda sobe mais e há ervas raras.
@export var colheita_mult_fora:float = 2.0
@export var colheita_mult_funda:float = 3.0
@export var floresta_funda_distancia:float = 30.0
@export var erva_chance_fora:float = 0.15
@export var erva_chance_funda:float = 0.5
## Emboscada: se o Vigia estiver fora das muralhas quando a noite cai, nascem inimigos junto dele.
@export var emboscada_inimigos:int = 3
@export var emboscada_arquetipo:String = "rastejador"
@export var emboscada_distancia:float = 12.0
## Ervas no tratamento: a erva reforça a cura e rende um segundo antídoto.
@export var erva_cura_extra:int = 25
