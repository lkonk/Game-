@tool
class_name AtmosferaMundo
extends Node3D
## Troca a hora do dia com transição. Para ligar ao seu jogo:
##   EventBus.phase_changed.connect(func(fase): $Atmosfera.muda(2 if fase == NIGHT else 0))

signal hora_mudou(nome: String)

@export var horas: Array[AmbienteHora] = []
@export var hora_inicial := 1:
	set(v):
		hora_inicial = v
		if is_node_ready() and v < horas.size():
			_aplica(horas[v])

## Materiais que seguem o vento, o céu e a névoa.
const AGUA := preload("res://mundo_vfx/dados/agua.tres")
const NEVOA := preload("res://mundo_vfx/dados/nevoa.tres")
const RELVA := preload("res://mundo_vfx/dados/relva.tres")
const FOLHAGEM := preload("res://mundo_vfx/dados/folhagem.tres")

var atual := 0
var _agora: AmbienteHora
var _tween: Tween

@onready var luz: DirectionalLight3D = $Astro
@onready var ambiente: WorldEnvironment = $Ambiente


func _ready() -> void:
	if horas.is_empty():
		return
	atual = clampi(hora_inicial, 0, horas.size() - 1)
	_aplica(horas[atual])


func muda(indice: int, segundos := 3.0) -> void:
	atual = posmod(indice, horas.size())
	var de := _agora
	var para := horas[atual]
	hora_mudou.emit(para.nome)
	if _tween:
		_tween.kill()
	if segundos <= 0.0:
		_aplica(para)
		return
	_tween = create_tween().set_trans(Tween.TRANS_SINE)
	_tween.tween_method(func(k: float) -> void: _aplica(_mistura(de, para, k)), 0.0, 1.0, segundos)


func _mistura(a: AmbienteHora, b: AmbienteHora, k: float) -> AmbienteHora:
	var r := AmbienteHora.new()
	for p in a.get_script().get_script_property_list():
		var n: StringName = p.name
		if p.type in [TYPE_FLOAT, TYPE_COLOR, TYPE_VECTOR2]:
			r.set(n, lerp(a.get(n), b.get(n), k))
	return r


func _aplica(h: AmbienteHora) -> void:
	_agora = h
	luz.rotation_degrees = Vector3(h.direcao_graus.x, h.direcao_graus.y, 0)
	luz.light_color = h.luz
	luz.light_energy = h.energia_luz
	var e := ambiente.environment
	e.ambient_light_color = h.ambiente
	e.ambient_light_energy = h.energia_ambiente
	e.fog_light_color = h.nevoa
	e.fog_density = h.densidade_nevoa
	e.fog_height_density = h.nevoa_baixa * 0.12
	var ceu: ShaderMaterial = e.sky.sky_material
	ceu.set_shader_parameter("cor_topo", h.topo)
	ceu.set_shader_parameter("cor_horizonte", h.horizonte)
	ceu.set_shader_parameter("cor_nuvem", h.nuvem)
	ceu.set_shader_parameter("cor_nuvem_luz", h.nuvem_luz)
	ceu.set_shader_parameter("cor_astro", h.cor_astro)
	ceu.set_shader_parameter("brilho_astro", h.brilho_astro)
	ceu.set_shader_parameter("raio_astro", h.raio_astro)
	ceu.set_shader_parameter("nuvens", h.nuvens)
	ceu.set_shader_parameter("estrelas", h.estrelas)
	var refl := h.horizonte.lerp(h.topo, 0.45).srgb_to_linear()
	AGUA.set_shader_parameter("mundo_ceu", Vector4(refl.r, refl.g, refl.b, 1.0))
	var n := h.nevoa.srgb_to_linear()
	NEVOA.set_shader_parameter("mundo_nevoa", Vector4(n.r, n.g, n.b, 1.0))
	var v := Vector4(0.9, 0.0, 0.42, h.vento)
	RELVA.set_shader_parameter("mundo_vento", v)
	FOLHAGEM.set_shader_parameter("mundo_vento", v)
	if is_inside_tree():
		get_tree().call_group("fogos", "acende", h.fogos)
