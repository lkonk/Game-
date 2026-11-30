extends CharacterBody3D

signal golpe(origem: Vector3, frente: Vector3)

@export var velocidade := 5.4
@onready var modelo: Node3D = $Corpo
var vigia: Sprite3D
var direcao_golpe := Vector3.BACK
static var atlas: Dictionary = {}
@onready var base: Control = $"../Interface/HUD/Analogico"
@onready var alavanca: Polygon2D = $"../Interface/HUD/Analogico/Alavanca"
@onready var botao: Control = $"../Interface/HUD/Ataque"

const LIVRE := -1
const MOUSE := -2
var dedo := LIVRE
var dedo_ataque := LIVRE
var eixo := Vector2.ZERO
var recarga := 0.0
var animacao := 0.0
var passada := 0.0
var ativo := true

func _ready() -> void:
	# Conserva a cápsula de colisão e a lanterna da cena anterior.
	for antigo in modelo.find_children("*", "MeshInstance3D", true, false):
		antigo.hide()
	vigia = criar_sprite("Vigia")
	add_child(vigia)

func _input(evento: InputEvent) -> void:
	if not ativo or not is_node_ready():
		return
	if evento is InputEventScreenTouch:
		_contato(evento.index, evento.position, evento.pressed and not evento.canceled)
	elif evento is InputEventScreenDrag and dedo == evento.index:
		_mover_analogico(evento.position)
	elif evento is InputEventMouseButton and evento.button_index == MOUSE_BUTTON_LEFT:
		_contato(MOUSE, evento.position, evento.pressed)
	elif evento is InputEventMouseMotion and dedo == MOUSE:
		_mover_analogico(evento.position)
	elif evento is InputEventKey and evento.physical_keycode == KEY_SPACE and evento.pressed and not evento.echo:
		atacar()

func _contato(id: int, ponto: Vector2, pressionado: bool) -> void:
	if pressionado:
		if dedo == LIVRE and base.get_global_rect().has_point(ponto):
			dedo = id
			_mover_analogico(ponto)
		elif dedo_ataque == LIVRE and botao.get_global_rect().has_point(ponto):
			dedo_ataque = id
			atacar()
	else:
		if id == dedo:
			dedo = LIVRE
			_mover_analogico(base.get_global_rect().get_center())
		if id == dedo_ataque:
			dedo_ataque = LIVRE

func _mover_analogico(ponto: Vector2) -> void:
	var raio := base.size.x * 0.34
	eixo = ((ponto - base.get_global_rect().get_center()) / raio).limit_length()
	alavanca.position = base.size * 0.5 + eixo * raio

func _physics_process(delta: float) -> void:
	if not ativo:
		return
	recarga = maxf(0.0, recarga - delta)
	animacao = maxf(0.0, animacao - delta)
	var direita := Input.is_physical_key_pressed(KEY_D) or Input.is_physical_key_pressed(KEY_RIGHT)
	var esquerda := Input.is_physical_key_pressed(KEY_A) or Input.is_physical_key_pressed(KEY_LEFT)
	var baixo := Input.is_physical_key_pressed(KEY_S) or Input.is_physical_key_pressed(KEY_DOWN)
	var cima := Input.is_physical_key_pressed(KEY_W) or Input.is_physical_key_pressed(KEY_UP)
	var entrada := (Vector2(int(direita)-int(esquerda), int(baixo)-int(cima)) + eixo).limit_length()
	var direcao := Vector3(entrada.x + entrada.y, 0, entrada.y - entrada.x) / sqrt(2.0)
	velocity.x = direcao.x * velocidade
	velocity.z = direcao.z * velocidade
	if is_on_floor():
		velocity.y = -0.6
	else:
		velocity.y -= 18.0 * delta
	move_and_slide()
	if direcao.length_squared() > 0.015:
		direcao_golpe = direcao.normalized()
		if absf(entrada.x) > 0.05:
			vigia.flip_h = entrada.x < 0.0
	passada += delta * entrada.length() * 11.0
	vigia.position.y = 16.0 * vigia.pixel_size + absf(sin(passada)) * entrada.length() * 0.09
	if animacao > 0.08:
		vigia.texture = _imagem("VigiaGolpe")
	else:
		vigia.texture = _imagem("Vigia")
	if dedo_ataque != LIVRE or Input.is_physical_key_pressed(KEY_SPACE):
		atacar()

func atacar() -> void:
	if not ativo or recarga > 0.0:
		return
	recarga = 0.46
	animacao = 0.3
	golpe.emit(global_position, direcao_golpe)

func limpar_entrada() -> void:
	dedo = LIVRE
	dedo_ataque = LIVRE
	eixo = Vector2.ZERO
	if is_instance_valid(alavanca):
		alavanca.position = base.size * 0.5

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		limpar_entrada()

# Os desenhos usam coordenadas de pixel. Cada tipo compartilha a mesma textura.
static func criar_sprite(tipo: String) -> Sprite3D:
	var sprite := Sprite3D.new()
	sprite.texture = _imagem(tipo)
	sprite.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	sprite.shaded = true
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sprite.pixel_size = 0.073
	if tipo == "Matriarca" or tipo == "Ceifador":
		sprite.pixel_size = 0.115
	sprite.position.y = 16.0 * sprite.pixel_size
	return sprite

static func _poligono(img: Image, cor: String, coords: Array) -> void:
	var vertices := PackedVector2Array()
	for i in range(0, coords.size(), 2):
		vertices.append(Vector2(coords[i], coords[i+1]))
	for y in 32:
		for x in 24:
			if Geometry2D.is_point_in_polygon(Vector2(x+0.5,y+0.5), vertices):
				img.set_pixel(x,y,Color(cor))

static func _ret(img: Image, x: int, y: int, w: int, h: int, cor: String) -> void:
	img.fill_rect(Rect2i(x,y,w,h),Color(cor))

static func _imagem(tipo: String) -> ImageTexture:
	if atlas.has(tipo):
		return atlas[tipo]
	var img := Image.create(24, 32, false, Image.FORMAT_RGBA8)
	img.fill(Color.TRANSPARENT)
	if tipo.begins_with("Vigia"):
		# Capa em três planos, botas, fivela de latão e viseira recortada.
		_poligono(img,"17212a",[8,9,15,9,18,15,20,27,14,26,12,28,8,26,2,27,5,15])
		_poligono(img,"37464b",[7,13,11,11,10,20,6,25,4,25])
		_poligono(img,"45535b",[13,11,16,12,17,19,13,22,10,19])
		_ret(img,8,24,3,6,"293239")
		_ret(img,13,23,3,7,"313a40")
		_ret(img,7,29,4,2,"161c22")
		_ret(img,13,29,5,2,"161c22")
		_poligono(img,"737f80",[7,5,10,2,14,2,17,5,16,10,14,12,8,11])
		_ret(img,9,4,6,1,"b8c5b8")
		_ret(img,8,7,9,2,"1a272c")
		_ret(img,13,7,2,1,"dfa963")
		_ret(img,13,9,2,2,"505c60")
		_ret(img,8,18,8,2,"72523b")
		_ret(img,12,18,2,2,"cea86c")
		_ret(img,3,19,3,4,"9b683e")
		_ret(img,4,20,1,2,"ffe498")
		if tipo == "VigiaGolpe":
			_poligono(img,"e7eed9",[15,16,24,11,23,14,16,18])
			_ret(img,15,15,1,5,"d6ab6b")
			_ret(img,13,17,3,2,"977557")
		else:
			_poligono(img,"c5d7d3",[17,19,21,8,22,7,21,14,18,21])
			_ret(img,16,18,4,1,"dcba78")
			_ret(img,15,20,3,2,"987459")
	else:
		var casco := "475545"
		var luz := "7e8060"
		var olho := "eeda86"
		if tipo == "Matriarca":
			casco = "6f384f"
			luz = "b87688"
			olho = "ffc377"
			_poligono(img,"59384f",[9,6,6,0,11,4,14,4,19,0,16,8])
			_poligono(img,casco,[8,12,15,11,23,28,17,25,15,30,6,29,1,26])
		elif tipo == "Ceifador":
			casco = "685037"
			luz = "baa277"
			_poligono(img,luz,[8,9,4,6,2,0,5,4,7,4,6,0,10,5,14,5,20,0,18,5,22,3,19,8,15,10])
		_poligono(img,"212b2b",[6,12,10,7,16,9,17,13,21,17,23,24,19,21,16,17,16,24,18,30,14,32,11,24,8,31,4,30,7,22,7,16,2,22,0,21])
		_poligono(img,casco,[5,14,10,10,15,11,18,15,15,17,14,24,8,23,9,17])
		_poligono(img,luz,[8,8,11,5,15,5,17,8,15,13,10,14,8,11])
		_ret(img,10,9,6,2,"252d30")
		_ret(img,11,9,1,1,olho)
		_ret(img,15,9,1,1,olho)
		_ret(img,12,12,2,1,"393937")
		_ret(img,10,16,1,5,luz)
		_ret(img,12,17,2,1,luz)
		_ret(img,6,27,2,3,casco)
	var textura := ImageTexture.create_from_image(img)
	atlas[tipo] = textura
	return textura
