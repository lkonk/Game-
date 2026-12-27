class_name AmbienteHora
extends Resource
## Uma hora do dia: céu, luz, névoa e ambiente. Duplique um .tres para criar outra.

@export var nome := "Dia"
@export_group("Astro")
@export var direcao_graus := Vector2(-38.0, -145.0)
@export var luz := Color(1.0, 0.95, 0.85)
@export_range(0.0, 4.0) var energia_luz := 1.2
@export var cor_astro := Color(1.0, 0.95, 0.85)
@export_range(0.0, 2.0) var brilho_astro := 1.4
@export_range(0.01, 0.2) var raio_astro := 0.03
@export_group("Céu")
@export var topo := Color(0.2, 0.32, 0.5)
@export var horizonte := Color(0.6, 0.65, 0.68)
@export var nuvem := Color(0.4, 0.43, 0.48)
@export var nuvem_luz := Color(0.9, 0.88, 0.84)
@export_range(0.0, 1.0) var nuvens := 0.5
@export_range(0.0, 1.0) var estrelas := 0.0
@export_group("Ar")
@export var ambiente := Color(0.45, 0.5, 0.6)
@export_range(0.0, 2.0) var energia_ambiente := 0.7
@export var nevoa := Color(0.55, 0.6, 0.65)
@export_range(0.0, 0.03, 0.0005) var densidade_nevoa := 0.005
@export_range(0.0, 1.0) var nevoa_baixa := 0.3
@export_range(0.0, 3.0) var vento := 1.0
@export_range(0.0, 3.0) var fogos := 0.6
