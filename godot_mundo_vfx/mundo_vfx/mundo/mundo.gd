@tool
class_name MundoTeste
extends Node3D
## Junta tudo: relevo, terreno, água, ponte, vegetação e construções.
## Mova as construções dentro de "Construcoes" e carregue em "Refazer": o chão aplana-se debaixo delas.

signal pronto

@export var config: MundoConfig
## Botão no Inspetor.
@export var refazer := false:
	set(v):
		refazer = false
		if v and is_inside_tree():
			constroi()

var mapa: MapaRelevo

@onready var terreno: TerrenoMundo = $Terreno
@onready var vegetacao: VegetacaoMundo = $Vegetacao
@onready var construcoes: Node3D = $Construcoes
@onready var agua: MeshInstance3D = $Agua
@onready var ponte: MeshInstance3D = $Ponte


func _ready() -> void:
	constroi()


func constroi() -> void:
	mapa = MapaRelevo.new(config)
	for c: Node3D in construcoes.get_children():
		mapa.junta_base(c.position.x, c.position.z, c.get_meta("raio", 5.0))
	for c: Node3D in construcoes.get_children():
		c.position.y = mapa.altura(c.position.x, c.position.z) + float(c.get_meta("sobe", 0.0))
	terreno.constroi(mapa)
	vegetacao.constroi(mapa)
	_agua()
	_ponte()
	pronto.emit()


## Altura do chão, para pousar personagens e efeitos.
func altura(x: float, z: float) -> float:
	return mapa.altura(x, z) if mapa else 0.0


func _agua() -> void:
	var p := PlaneMesh.new()
	p.size = Vector2.ONE * config.tamanho
	p.subdivide_width = 40
	p.subdivide_depth = 40
	agua.mesh = p
	agua.position.y = MapaRelevo.NIVEL_AGUA


func _ponte() -> void:
	var z := mapa.rio_z(0.0)
	var a := mapa.altura(0.0, z + 11.0)
	var b := mapa.altura(0.0, z - 11.0)
	ponte.mesh = FormasMundo.ponte(24.0, 5.4, 7.0)
	ponte.position = Vector3(0, (a + b) * 0.5 - 0.05, z)
	ponte.rotation.x = atan2(a - b, -22.0) + PI if absf(a - b) > 0.01 else 0.0
	for c in ponte.get_children():
		c.queue_free()
	ponte.create_trimesh_collision()
