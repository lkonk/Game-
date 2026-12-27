extends Node3D
## Palco de teste: arraste para girar, dois dedos ou roda para aproximar, botões para lançar.
## Teclas: 1 a 6 lançam, H muda a hora.

@onready var mundo: MundoTeste = $Mundo
@onready var vfx: VfxLancador = $Vfx
@onready var heroi: BonecoTeste = $Heroi
@onready var inimigos: Node3D = $Inimigos
@onready var camara: Camera3D = $Camara
@onready var poderes_ui: HBoxContainer = %Poderes
@onready var horas_ui: HBoxContainer = %Horas

@export var foco := Vector3(0, 1.9, -0.5)
@export var distancia := 13.0
@export var giro := 0.42
@export var inclina := 0.2

var _tremor := 0.0
var _toques := {}
var _t := 0.0


func _ready() -> void:
	vfx.altura_do_chao = mundo.altura
	vfx.impacto.connect(_ao_impacto)
	vfx.abalo.connect(func(f: float) -> void: _tremor = maxf(_tremor, f))
	for i in vfx.poderes.size():
		var estado := vfx.poderes[i].get_state()
		var nome := "Poder %d" % (i + 1)
		for p in estado.get_node_property_count(0):
			if estado.get_node_property_name(0, p) == &"nome":
				nome = estado.get_node_property_value(0, p)
		_botao(poderes_ui, nome, lanca.bind(i))
	var a := mundo.get_node("Atmosfera") as AtmosferaMundo
	for i in a.horas.size():
		_botao(horas_ui, a.horas[i].nome, a.muda.bind(i))
	_pousa(0.0)
	_move_camara()
	vfx.aquece()


func lanca(i: int) -> void:
	heroi.faz("attack")
	vfx.lanca(i, heroi.global_position, $Alvo.global_position)


func _ao_impacto(pos: Vector3, raio: float, _p: VfxPoder) -> void:
	for b: BonecoTeste in inimigos.get_children():
		if b.global_position.distance_to(pos) < raio:
			b.leva(pos)


func _process(delta: float) -> void:
	_t += delta
	_tremor = maxf(_tremor - delta * 1.7, 0.0)
	_pousa(delta)
	_move_camara()


func _pousa(delta: float) -> void:
	for b: BonecoTeste in inimigos.get_children():
		b.pousa(mundo, delta)
	heroi.pousa(mundo, delta)
	$Alvo.position.y = mundo.altura($Alvo.position.x, $Alvo.position.z)


func _move_camara() -> void:
	var c := foco + Vector3(sin(giro) * cos(inclina), sin(inclina), cos(giro) * cos(inclina)) * distancia
	c.y = maxf(c.y, mundo.altura(c.x, c.z) + 0.5)
	camara.look_at_from_position(c, foco)
	var s := _tremor * _tremor # o tremor cresce ao quadrado: fraco quase não se nota
	camara.h_offset = sin(_t * 47.0) * 0.16 * s
	camara.v_offset = sin(_t * 61.0 + 1.0) * 0.16 * s


func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventScreenTouch:
		if e.pressed:
			_toques[e.index] = e.position
		else:
			_toques.erase(e.index)
	elif e is InputEventScreenDrag:
		if _toques.size() >= 2:
			var outro: Vector2 = _toques.values()[0] if _toques.keys()[0] != e.index else _toques.values()[1]
			distancia *= outro.distance_to(e.position - e.relative) / maxf(outro.distance_to(e.position), 1.0)
		else:
			_gira(e.relative)
		_toques[e.index] = e.position
		distancia = clampf(distancia, 4.0, 60.0)
	elif e is InputEventMouseMotion and e.button_mask & MOUSE_BUTTON_MASK_LEFT and _toques.is_empty():
		_gira(e.relative)
	elif e is InputEventMouseButton and e.pressed:
		if e.button_index == MOUSE_BUTTON_WHEEL_UP:
			distancia = maxf(distancia * 0.92, 4.0)
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			distancia = minf(distancia * 1.08, 60.0)
	elif e is InputEventKey and e.pressed and not e.echo:
		if e.keycode >= KEY_1 and e.keycode < KEY_1 + vfx.poderes.size():
			lanca(e.keycode - KEY_1)
		elif e.keycode == KEY_H:
			var a := mundo.get_node("Atmosfera") as AtmosferaMundo
			a.muda(a.atual + 1)


func _gira(d: Vector2) -> void:
	giro -= d.x * 0.006
	inclina = clampf(inclina + d.y * 0.005, 0.02, 1.35)


func _botao(pai: Control, texto: String, faz: Callable) -> void:
	var b := Button.new()
	b.text = texto
	b.custom_minimum_size = Vector2(0, 56)
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.clip_text = false
	b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(faz)
	pai.add_child(b)
