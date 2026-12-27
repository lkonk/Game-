class_name MundoConfig
extends Resource
## Todos os números do mundo num só sítio. Mude aqui, no Inspetor, e carregue em "Refazer".

@export var semente := 1313
## Lado do mapa, em metros.
@export_range(120.0, 400.0, 10.0) var tamanho := 260.0
## Metros entre vértices do terreno. Maior = mais leve.
@export_range(1.0, 4.0, 0.25) var malha := 1.5
@export_range(0.0, 14.0) var colinas := 6.5
@export_range(0.0, 90.0) var altura_serras := 52.0
@export_range(0.0, 30.0) var altura_castelo := 12.0

@export_group("Vegetação")
@export_range(0, 60000, 500) var relva := 26000
@export_range(0, 1500, 10) var pinheiros := 420
@export_range(0, 400, 5) var arvores_mortas := 70
@export_range(0, 1500, 10) var rochas := 320
## A relva some a partir desta distância da câmara.
@export_range(20.0, 160.0) var alcance_relva := 75.0
