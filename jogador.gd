# jogador.gd
extends CharacterBody3D

signal golpe
signal passo(pedra:bool)

static var atlas = {}
var terreno
var ativo = false
var eixo = Vector2.ZERO
var orbita = 0.0
var rumo = Vector3.FORWARD
var vigor = 100.0
var correr = false
var exausto = false
var rapido = false
var espada = 0
var armadura = 0
var runa = 0
var golpe_t = 0.0
var recarga = 0.0
var dor = 0.0
var tempo = 0.0
var frame = 0
var respiracao = 0.0
var sprite = Sprite3D.new()
var lanterna:OmniLight3D
var poeira = CPUParticles3D.new()
var corte = MeshInstance3D.new()
var seta = MeshInstance3D.new()

static func imagem(tipo:String,pose:int)->Texture2D:
	var chave = tipo+str(pose)
	if atlas.has(chave):
		return atlas[chave]
	var img = Image.create(24,32,false,Image.FORMAT_RGBA8)
	var cores = {"Vigia":"34465a","Aldeão":"aa805a","Guarda":"4a7262",
		"Rastejador":"66594b","Bruto":"75563d","Xamã":"72577e","Colosso":"654743"}
	var pele = Color("#bf9871")
	var tecido = Color(cores[tipo])
	var monstro = tipo in ["Rastejador","Bruto","Xamã","Colosso"]
	if monstro:
		pele = tecido.lightened(.25)
	var largo = 4
	if tipo in ["Bruto","Colosso"]:
		largo = 7
	var inclina = int(pose in [3,4])
	var perna = int(pose in [1,3])-int(pose in [2,4])
	var escuro = Color("#202930")
	for y in range(3,31):
		var meio = 12
		var largura = largo
		var cor = tecido
		if y<11:
			meio += inclina
			largura = 3+int(y>4)
			cor = pele
			if y<6 or (tipo=="Vigia" and y<9):
				cor = tecido.lightened(.25)
		elif y<24:
			meio += inclina
			largura += int(y>17)
			if y==18:
				cor = Color("#837055")
		else:
			for l in [-1,1]:
				var x = 12+l*3+l*perna*int(y>26)
				var baixo = 29+l*perna
				if y<=baixo:
					img.fill_rect(Rect2i(x-1,y,3,1),escuro)
			continue
		img.fill_rect(Rect2i(meio-largura,y,2*largura+1,1),escuro)
		img.fill_rect(Rect2i(meio-largura+1,y,2*largura-1,1),cor)
	img.set_pixel(14,8,Color("#ffe39c"))
	if tipo=="Guarda":
		for y in range(11,25):
			var x = 17+roundi(3.0*sin(PI*(y-11)/13.0))
			img.set_pixel(x,y,Color("#c89868"))
			img.set_pixel(17,y,Color("#9b967a"))
	elif tipo in ["Vigia","Xamã"]:
		for i in 10:
			var x = 18+floori(i*.22)
			var y = 21-i
			if pose==5:
				x = 14+i
				y = 18-floori(i*.35)
			img.set_pixel(x,y,Color("#d3d9bf"))
	if monstro:
		for i in 5:
			img.set_pixel(8-i,5-i,pele)
			img.set_pixel(15+i,5-i,pele)
	if pose==7:
		var tronco = img.get_region(Rect2i(0,0,24,23))
		img.fill_rect(Rect2i(0,0,24,23),Color.TRANSPARENT)
		img.blit_rect(tronco,Rect2i(0,0,24,23),Vector2i(0,1))
	if pose==6:
		for y in 32:
			for x in 24:
				if img.get_pixel(x,y).a>0:
					img.set_pixel(x,y,Color.WHITE)
	atlas[chave] = ImageTexture.create_from_image(img)
	return atlas[chave]

static func vestir(s:Sprite3D,tipo:String,h:float):
	s.texture = imagem(tipo,0)
	s.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	s.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	s.shaded = true
	s.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	s.pixel_size = h/29

func _ready():
	add_to_group("vigia")
	for m in find_children("*","MeshInstance3D",true,false):
		m.hide()
	if find_children("*","CollisionShape3D",true,false).is_empty():
		var col = CollisionShape3D.new()
		col.shape = CapsuleShape3D.new()
		col.shape.radius = .32
		col.shape.height = 1.8
		col.position.y = .9
		add_child(col)
	add_child(sprite)
	vestir(sprite,"Vigia",1.8)
	sprite.position.y = .91
	lanterna = find_child("Lanterna",true,false) as OmniLight3D
	if not lanterna:
		lanterna = OmniLight3D.new()
		lanterna.position = Vector3(.3,1,0)
		add_child(lanterna)
	lanterna.shadow_enabled = false
	lanterna.light_color = Color("#ffaa33")
	lanterna.omni_range = 4.5
	poeira.amount = 10
	poeira.lifetime = .35
	poeira.direction = Vector3.UP
	poeira.initial_velocity_min = .3
	poeira.initial_velocity_max = 1
	poeira.gravity = Vector3(0,-1,0)
	poeira.mesh = BoxMesh.new()
	poeira.mesh.size = Vector3.ONE*.075
	var mat = StandardMaterial3D.new()
	mat.albedo_color = Color("#927f69")
	poeira.mesh.material = mat
	poeira.emitting = false
	add_child(poeira)
	var fita = ImmediateMesh.new()
	fita.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 12:
		for v in [Vector2(i,1.5),Vector2(i,1.7),Vector2(i+1,1.7),
				Vector2(i,1.5),Vector2(i+1,1.7),Vector2(i+1,1.5)]:
			var a = v.x*.16-.96
			fita.surface_add_vertex(Vector3(sin(a)*v.y,.9,-cos(a)*v.y))
	fita.surface_end()
	mat = StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.albedo_color = Color("#ffd78e")
	corte.mesh = fita
	corte.material_override = mat
	add_child(corte)
	corte.hide()
	var ponta = PrismMesh.new()
	ponta.size = Vector3(.45,.75,.09)
	seta.mesh = ponta
	seta.material_override = mat
	add_child(seta)
	seta.hide()

func apontar(q:Vector3):
	var d = Vector3(q.x-position.x,0,q.z-position.z).normalized()
	seta.position = d*1.35+Vector3.UP*.18
	seta.rotation = Vector3(PI/2,atan2(d.x,d.z),0)
	seta.show()

func atacar():
	if ativo and recarga<=0:
		golpe_t = .25
		recarga = .46
		golpe.emit()

func _physics_process(dt):
	if not ativo:
		poeira.emitting = false
		return
	recarga = maxf(0,recarga-dt)
	var teclado = Vector2(Input.get_axis("ui_left","ui_right"),Input.get_axis("ui_up","ui_down"))
	teclado.x += int(Input.is_physical_key_pressed(KEY_D))-int(Input.is_physical_key_pressed(KEY_A))
	teclado.y += int(Input.is_physical_key_pressed(KEY_S))-int(Input.is_physical_key_pressed(KEY_W))
	var entrada = (eixo+teclado).limit_length()
	var d = Vector3(entrada.x,0,entrada.y).rotated(Vector3.UP,orbita)
	rapido = (correr or Input.is_physical_key_pressed(KEY_SHIFT)) and not exausto and d.length_squared()>.01
	var vel = 7.5
	if rapido:
		vel = 12
		vigor = maxf(0,vigor-24*dt)
		if vigor<=0:
			exausto = true
	else:
		vigor = minf(100,vigor+17*dt)
		if vigor>=25:
			exausto = false
	velocity.x = d.x*vel
	velocity.z = d.z*vel
	if not terreno.livre(position+Vector3(velocity.x*dt+signf(velocity.x)*.26,0,0)):
		velocity.x = 0
	if not terreno.livre(position+Vector3(velocity.x*dt,0,velocity.z*dt+signf(velocity.z)*.26)):
		velocity.z = 0
	velocity.y -= 22*dt
	move_and_slide()
	if d.length_squared()>.01:
		rumo = d.normalized()
		if absf(entrada.x)>.05:
			sprite.flip_h = entrada.x<0
	if Input.is_physical_key_pressed(KEY_SPACE):
		atacar()

func _process(dt):
	if not ativo:
		return
	var real_vel = get_real_velocity()
	var anda = Vector2(real_vel.x,real_vel.z).length()>.35
	var intervalo = .14
	if rapido:
		intervalo = .09
	tempo += dt
	if anda and tempo>=intervalo:
		tempo = fmod(tempo,intervalo)
		frame = 1-frame
		passo.emit(maxf(absf(position.x),absf(position.z))<114)
	respiracao = fmod(respiracao+dt,2.8)
	var pose = 0
	if respiracao>1.5:
		pose = 7
	if anda:
		pose = 1+frame
		if rapido:
			pose += 2
	golpe_t = maxf(0,golpe_t-dt)
	dor = maxf(0,dor-dt)
	if golpe_t>0:
		pose = 5
	if dor>0:
		pose = 6
	sprite.texture = imagem("Vigia",pose)
	sprite.shaded = dor<=0
	poeira.emitting = rapido and anda and is_on_floor()
	corte.visible = golpe_t>0
	corte.rotation.y = atan2(-rumo.x,-rumo.z)+(golpe_t-.12)*4
	corte.scale = Vector3.ONE*(1+espada*.22)
