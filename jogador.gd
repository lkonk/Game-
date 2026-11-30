extends CharacterBody3D

signal golpe(origem: Vector3, frente: Vector3)
signal defesa_solicitada(acao: StringName)

@export var velocidade := 5.4
var vigia: Sprite3D
var orbita := 0.0
var direcao_golpe := Vector3.BACK
static var atlas: Dictionary = {}
const Relevo := preload("res://scripts/terreno_voxel.gd")
var terreno: Relevo
var base: Control
var alavanca: Polygon2D
var botao: Control
var corte := MeshInstance3D.new()
var indicador := MeshInstance3D.new()
const LIVRE := -1
const MOUSE := -2
var dedo := LIVRE
var dedo_ataque := LIVRE
var eixo := Vector2.ZERO
var recarga := 0.0
var animacao := 0.0
var passada := 0.0
var ativo := false

func _ready() -> void:
	# O terreno e a interface são ligados pelo gerenciador depois do ready dos filhos.
	for antigo in find_children("*","MeshInstance3D",true,false):
		antigo.hide()
	var tem_forma := false
	for filho in get_children():
		if filho is CollisionShape3D and filho.shape and not filho.disabled:
			tem_forma = true
	if not tem_forma:
		var forma := CollisionShape3D.new()
		var capsula := CapsuleShape3D.new()
		capsula.radius = 0.32
		capsula.height = 1.76
		forma.shape = capsula
		forma.position.y = 0.88
		add_child(forma)
	var lanterna := find_child("Lanterna",true,false) as OmniLight3D
	if not lanterna:
		var luzes := find_children("*","OmniLight3D",true,false)
		if luzes.size()>0:
			lanterna = luzes[0]
		else:
			lanterna = OmniLight3D.new()
			lanterna.name = "Lanterna"
			lanterna.position = Vector3(-0.4,1.0,0.13)
			add_child(lanterna)
	for tipo in ["Vigia","VigiaGolpe","Aldeao","Errante","Ceifador","Matriarca"]:
		var normal := _imagem(tipo)
		if tipo!="VigiaGolpe" and not atlas.has(tipo+"Passo"):
			var fonte:=normal.get_image()
			var passo:=fonte.duplicate() as Image
			passo.fill_rect(Rect2i(0,25,24,7),Color.TRANSPARENT)
			passo.blit_rect(fonte,Rect2i(0,25,12,7),Vector2i(1,24))
			passo.blit_rect(fonte,Rect2i(12,25,12,7),Vector2i(11,26))
			atlas[tipo+"Passo"]=ImageTexture.create_from_image(passo)
		if tipo in ["Errante","Ceifador","Matriarca"] and not atlas.has(tipo+"Luz"):
			var img := normal.get_image()
			for y in img.get_height():
				for x in img.get_width():
					if img.get_pixel(x,y).a > 0.0:
						img.set_pixel(x,y,Color.WHITE)
			atlas[tipo+"Luz"] = ImageTexture.create_from_image(img)
	if lanterna:
		lanterna.omni_range = 4.5
		lanterna.shadow_enabled = false
		lanterna.light_color = Color("#ffaa33")
	_criar_efeitos()
	vigia = criar_sprite("Vigia")
	add_child(vigia)

func configurar(mapa: Relevo, analogico: Control, cursor: Polygon2D, ataque: Control) -> void:
	terreno = mapa
	base = analogico
	alavanca = cursor
	botao = ataque
	position = Vector3(1.5,0,104)
	position.y = terreno.altura_em(position)+0.08
	limpar_entrada()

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
	elif evento is InputEventKey and evento.pressed and not evento.echo:
		match evento.physical_keycode:
			KEY_SPACE:
				atacar()
			KEY_R:
				defesa_solicitada.emit(&"reparar")
			KEY_B:
				defesa_solicitada.emit(&"barricada")
			KEY_F:
				defesa_solicitada.emit(&"reforcar")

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
	var raio := maxf(base.size.x * 0.34,1.0)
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
	var direcao := Vector3(entrada.x, 0, entrada.y).rotated(Vector3.UP,orbita)
	velocity.x = direcao.x * velocidade
	velocity.z = direcao.z * velocidade
	# A grade bloqueia água, casas e escarpas. As duas componentes deslizam nas quinas.
	var borda_x := Vector3(signf(velocity.x)*0.26,0,0)
	var borda_z := Vector3(0,0,signf(velocity.z)*0.26)
	if not terreno.livre_vigia(position + Vector3(velocity.x*delta,0,0) + borda_x):
		velocity.x = 0.0
	if not terreno.livre_vigia(position + Vector3(velocity.x*delta,0,velocity.z*delta) + borda_z + borda_x*0.5):
		velocity.z = 0.0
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
		vigia.texture = atlas["VigiaGolpe"]
	elif entrada.length_squared()>0.01 and sin(passada)>0:
		vigia.texture=atlas["VigiaPasso"]
	else:
		vigia.texture = atlas["Vigia"]
	corte.visible = animacao > 0.09
	if corte.visible:
		corte.rotation.y = atan2(direcao_golpe.x,direcao_golpe.z) + (animacao/0.3-0.55)*1.45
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
	sprite.texture = atlas[tipo]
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
	elif tipo == "Aldeao":
		_poligono(img,"383334",[6,12,15,12,19,25,5,25])
		_poligono(img,"967955",[7,13,14,13,15,22,9,24,5,21])
		_ret(img,8,23,3,7,"433a36")
		_ret(img,13,23,3,7,"504239")
		_ret(img,7,29,4,2,"27292c")
		_ret(img,13,29,5,2,"27292c")
		_ret(img,9,6,7,7,"bb8965")
		_ret(img,14,8,1,1,"45342f")
		_ret(img,8,4,7,3,"635446")
		_ret(img,6,7,12,1,"796548")
		_ret(img,7,15,2,6,"ba9b73")
		_ret(img,10,20,6,2,"655343")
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


# Fita de corte e ponteiro usam malhas residentes. Só mudam pose e visibilidade.
func _malha_plana(pontos: PackedVector3Array, cores: PackedColorArray) -> ArrayMesh:
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	material.vertex_color_use_as_albedo = true
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = pontos
	arrays[Mesh.ARRAY_COLOR] = cores
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	mesh.surface_set_material(0,material)
	return mesh

func _criar_efeitos() -> void:
	var pts := PackedVector3Array()
	var cores := PackedColorArray()
	for i in 12:
		var a := lerpf(-1.1,1.1,i/12.0)
		var b := lerpf(-1.1,1.1,(i+1)/12.0)
		var va := Vector3(sin(a),0,cos(a))
		var vb := Vector3(sin(b),0,cos(b))
		var ra := 1.7-0.22*sin(PI*i/12.0)
		var rb := 1.7-0.22*sin(PI*(i+1)/12.0)
		for p: Vector3 in [va*ra,va*1.73,vb*1.73,va*ra,vb*1.73,vb*rb]:
			pts.append(p)
			cores.append(Color("#ffdf99"))
	corte.mesh = _malha_plana(pts,cores)
	corte.position.y = 0.92
	corte.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	corte.hide()
	add_child(corte)
	var ponta := Vector3(0,0,1.47)
	var cauda := Vector3(0,0,1.01)
	var le := Vector3(-0.22,0,0.86)
	var ld := Vector3(0.22,0,0.86)
	pts = PackedVector3Array([le,ponta,cauda,cauda,ponta,ld])
	cores = PackedColorArray([Color.ORANGE_RED,Color("#ffe4a0"),Color.ORANGE_RED,Color.DARK_RED,Color("#ffbb46"),Color.DARK_RED])
	indicador.mesh = _malha_plana(pts,cores)
	indicador.position.y = 0.20
	indicador.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	indicador.hide()
	add_child(indicador)

func apontar_para(alvo: Node3D) -> void:
	indicador.visible = is_instance_valid(alvo)
	if indicador.visible:
		var rumo := alvo.position - position
		indicador.rotation.y = atan2(rumo.x,rumo.z)
