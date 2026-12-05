# game_manager.gd
# A Cinza de Oakhaven - campanha de 13 dias, interface móvel, estruturas interativas,
# chefes, pós-processamento gótico e áudio procedural.
# Renderizador Mobile (Godot 4 / Xogot). Sem ternários de uma linha.
extends Node3D

const Mundo = preload("res://terreno_voxel.gd")
const Heroi = preload("res://jogador.gd")
const Rig = preload("res://rig_2_5d.gd")
const Interface = preload("res://interface_gotica.gd")
const GameStateScript = preload("res://core/game_state.gd")
const DayNightCycleScript = preload("res://core/day_night_cycle.gd")
const SAVE = "user://savegame.cfg"
const TIPOS = ["Rastejador","Bruto","Xamã","Colosso"]
const DISTRITOS = ["Vila Baixa","Praça Central","Cidadela"]
const CUSTO_NIVEL = [8,16,28]
const MAX_AGUA = 5
const VENTO_HZ = 22050.0

# Balanceamento por classe: Rastejador, Bruto, Xamã, Colosso (Lobisomem Negro do Dia 13).
# Os valores base são das Noites 1-4; fator_dificuldade() faz a curva subir com os dias.
const VIDA_BASE = [2,6,3,34]
const DANO_BASE = [3.0,6.0,2.0,12.0]
const INFECCAO_BASE = [1.0,0.0,4.0,3.0]
const VELOCIDADE_BASE = [3.6,2.6,3.0,2.8]
const ALCANCE_ATAQUE = [1.45,1.7,7.0,2.8]
const RECARGA_ATAQUE = [2.2,2.6,3.0,2.4]
const DANO_MURALHA = [2,6,2,12]
const PREPARO_ATAQUE = 0.45
# Moradores da Vila Baixa: uma folha por morador (variante = índice em VISUAIS["Aldeão"]).
const NUMERO_MORADORES = 8
const ALTURA_MORADORES = [1.74,1.2,1.68,1.78,1.76,1.72,1.66,1.3]
const RECUO_GOLPE = 1.6

const SHADER_POS = """shader_type canvas_item;
uniform sampler2D tela : hint_screen_texture, filter_linear;
uniform float vinheta = 0.55;
uniform float dessaturacao = 0.22;
uniform float contraste = 1.12;
uniform float gama = 1.08;
uniform float grao = 0.04;
uniform float blood_moon_factor = 0.0;
uniform vec3 tom_frio : source_color = vec3(0.9, 0.95, 1.0);

float ruido(vec2 p) {
	return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void fragment() {
	vec3 c = texture(tela, SCREEN_UV).rgb;
	float lum = dot(c, vec3(0.299, 0.587, 0.114));
	// Dessaturação fria cadavérica sem lavar: contraste em torno do meio-tom escuro e gama > 1.
	c = mix(c, vec3(lum), dessaturacao);
	c = clamp((c - vec3(0.32)) * contraste + vec3(0.32), vec3(0.0), vec3(1.0));
	c = pow(c, vec3(gama));
	c *= tom_frio;
	vec3 sangue = vec3(lum * 1.15, lum * 0.22, lum * 0.2);
	c = mix(c, sangue, blood_moon_factor * 0.5);
	float raio = length(SCREEN_UV - vec2(0.5)) * 1.35;
	float centro = 1.0 - smoothstep(0.25, 0.9, raio);
	c *= mix(1.0 - vinheta, 1.0, centro);
	c = mix(c, c * vec3(1.0, 0.3, 0.26), blood_moon_factor * (1.0 - centro) * 0.6);
	// Grão multiplicativo: não acinzenta os pretos.
	float g = ruido(floor(FRAGCOORD.xy * 0.5) + floor(TIME * 24.0) * vec2(17.0, 31.0)) - 0.5;
	c *= 1.0 + g * grao * 2.0;
	// Cinzas escuras a cair.
	vec2 celula = floor((SCREEN_UV + vec2(TIME * 0.006, -TIME * 0.03)) * vec2(90.0, 50.0));
	float floco = step(0.997, ruido(celula));
	c = mix(c, vec3(0.07, 0.065, 0.06), floco * 0.55);
	COLOR = vec4(c, 1.0);
}"""

static var sons_partilhados = {}
static var malha_espinho: CylinderMesh
static var malha_brasa: SphereMesh

var terra:Mundo
var jogador:Heroi
var cam:Camera3D
var sol:DirectionalLight3D
var ambiente:Environment
# Núcleo (core/): fases e dia vivem em GameState, o tempo em DayNightCycle; tudo o que muda
# avisa a interface por EventBus (a interface não sonda o jogo).
var estado_jogo:GameStateScript = GameStateScript.new()
var ciclo_dn:DayNightCycleScript
var dia:int:
	get:
		return estado_jogo.day
	set(valor):
		estado_jogo.set_day(valor)
var noite:bool:
	get:
		return estado_jogo.is_night()
var tempo:float:
	get:
		return ciclo_dn.restante
var estado = "menu"
var madeira:int = 10:
	set(valor):
		var antes:int = madeira
		madeira = valor
		if antes != valor:
			EventBus.resource_changed.emit(&"madeira",valor,valor-antes)
var pedra:int = 6:
	set(valor):
		var antes:int = pedra
		pedra = valor
		if antes != valor:
			EventBus.resource_changed.emit(&"pedra",valor,valor-antes)
var ervas:int = 0:
	set(valor):
		var antes:int = ervas
		ervas = valor
		if antes != valor:
			EventBus.resource_changed.emit(&"ervas",valor,valor-antes)
var cinzas:int = 0:
	set(valor):
		var antes:int = cinzas
		cinzas = valor
		if antes != valor:
			EventBus.resource_changed.emit(&"cinzas",valor,valor-antes)
var antidotos:int = 0:
	set(valor):
		var antes:int = antidotos
		antidotos = valor
		if antes != valor:
			EventBus.resource_changed.emit(&"antidotos",valor,valor-antes)
var agua:int = 0:
	set(valor):
		var antes:int = agua
		agua = valor
		if antes != valor:
			EventBus.resource_changed.emit(&"agua",valor,valor-antes)
var vida:float = 100.0:
	set(valor):
		vida = valor
		if is_instance_valid(jogador):
			EventBus.player_hp_changed.emit(vida,vida_maxima())
var peste:float = 0.0:
	set(valor):
		var antes:float = peste
		peste = valor
		if absf(antes-valor) >= 0.5 or valor <= 0.0 and antes > 0.0:
			EventBus.plague_changed.emit(peste)
var teresa_derrotada = false
var carcereiro_dia = -1
var ciclo = 0.0
var tick = 0.0
var onda = 0
var proxima = 0.0
var inimigos = []
var chefes = []
var moradores = []
var guardas = []
var cadaveres = []
var brasas = []
var espinhos = {}
var foco = Vector3.ZERO
var dedo = -1
var giro = -1
# Interface gótica (interface_gotica.gd); os campos abaixo apontam para os seus controlos.
var ui
var hud: Control
var analogico: Control
var acoes: Control
var contexto: Button
var pular: Button
var sensibilidade = 1.0
var brilho = 1.0
var menu = ""
var zona_atual = {}
var acao_contexto = ""
var gate = -1
var som_cache = {}
var canais = []
var voz = 0
var trilha = AudioStreamPlayer.new()
var vento_audio = AudioStreamPlayer.new()
var vento_reprodutor: AudioStreamGeneratorPlayback
var vento_filtro = 0.0
var vento_filtro2 = 0.0
var vento_fase = 0.0
var forca_vento = 0.3
var particulas = CPUParticles3D.new()
var pos_material = ShaderMaterial.new()
var fator_sangue = 0.0
var mistura_noite = 0.0
var paleta_clara = {}
var paleta_escura = {}
var mapa: Control

class Mapa extends Control:
	var jogo
	var tamanho = 110.0

	func _draw():
		draw_rect(Rect2(0,0,tamanho,tamanho),Color(0.03,0.028,0.024,0.86))
		draw_rect(Rect2(1,1,tamanho-2,tamanho-2),Color(0.55,0.45,0.28,0.9),false,1.5)
		draw_rect(Rect2(4,4,tamanho-8,tamanho-8),Color(0.55,0.45,0.28,0.35),false,1.0)
		var p:Vector3 = jogo.jogador.position
		var centro = Vector2(tamanho*0.5,tamanho*0.5)
		var s = (tamanho*0.445)/(Mundo.R[0]+maxf(absf(p.x),absf(p.z))+3)
		var origem = centro-Vector2(p.x,p.z)*s
		for i in 3:
			var r:float = Mundo.R[i]*s
			var cor = Color(0.8,0.68,0.45,0.85)
			if i<jogo.terra.setor:
				cor = Color(0.6,0.16,0.12,0.9)
			draw_rect(Rect2(origem-Vector2.ONE*r,Vector2.ONE*r*2),cor,false)
		for tipo in ["teleporte","altar_cinzas"]:
			for item in jogo.terra.interativos.get(tipo,[]):
				var q:Vector3 = item.p
				var cor_ponto = Color("#d2141e")
				if tipo=="altar_cinzas":
					cor_ponto = Color("#ff9a3a")
				draw_circle(origem+Vector2(q.x,q.z)*s,1.8,cor_ponto)
		for a in jogo.moradores:
			if a.pv>0:
				draw_circle(origem+Vector2(a.p.x,a.p.z)*s,1.5,Color.AQUAMARINE)
		for e in jogo.inimigos:
			draw_circle(origem+Vector2(e.p.x,e.p.z)*s,2,Color.TOMATO)
		for e in jogo.chefes:
			draw_circle(origem+Vector2(e.p.x,e.p.z)*s,3,Color.MEDIUM_PURPLE)
		for e in jogo.guardas:
			if not e.morto:
				draw_circle(origem+Vector2(e.p.x,e.p.z)*s,1.8,Color.CORNFLOWER_BLUE)
		draw_line(centro,centro+Vector2(-sin(jogo.jogador.orbita),-cos(jogo.jogador.orbita))*9,Color.GOLD,2)
		draw_circle(centro,2,Color.WHITE)

func achar(nome:String,tipo:String,script:Script=null)->Node:
	var n = find_child(nome,true,false)
	if n and not n.is_class(tipo):
		n = null
	if not n:
		for candidato in find_children("*",tipo,true,false):
			if not script or candidato.get_script()==script or tipo=="CharacterBody3D":
				n = candidato
				break
	if not n:
		n = ClassDB.instantiate(tipo)
		n.name = nome
		if script:
			n.set_script(script)
		add_child(n)
	elif script and n.get_script()!=script:
		n.set_script(script)
		n.call("_ready")
	return n

func _ready():
	terra = achar("Terreno","Node3D",Mundo)
	jogador = achar("Jogador","CharacterBody3D",Heroi)
	cam = achar("Camera3D","Camera3D")
	sol = achar("Sol","DirectionalLight3D")
	var mundo = achar("WorldEnvironment","WorldEnvironment")
	if not mundo.environment:
		mundo.environment = Environment.new()
	ambiente = mundo.environment
	for n in find_children("*","Node3D",false,false):
		if str(n.name).begins_with("Cabana") or n.name=="Modelos":
			n.hide()
	var antigo = find_child("HUD",true,false)
	if antigo is Control:
		antigo.hide()
	Engine.max_fps = 60
	if OS.has_feature("mobile"):
		get_viewport().scaling_3d_scale = .82
	cam.current = true
	cam.projection = Camera3D.PROJECTION_PERSPECTIVE
	cam.fov = 50
	cam.far = 270
	sol.shadow_enabled = true
	sol.directional_shadow_max_distance = 32
	jogador.terreno = terra
	jogador.position = terra.pe(Vector3(1.5,0,104))+Vector3.UP*.1
	jogador.golpe.connect(golpear)
	jogador.passo.connect(passada)
	terra.trava.connect(notificar.bind("Portão trancado: inimigos próximos!"))
	terra.som.connect(tocar)
	terra.zona.connect(mudar_zona)
	jogador.died.connect(func(): finalizar("O Vigia tombou. Oakhaven foi consumida pela peste."))
	ciclo_dn = DayNightCycleScript.new(estado_jogo)
	ciclo_dn.dusk_started.connect(_ao_comecar_crepusculo)
	ciclo_dn.night_started.connect(_ao_comecar_noite)
	ciclo_dn.night_ended.connect(_ao_fim_da_noite)
	EventBus.phase_changed.connect(_ao_mudar_fase)
	preparar_audio()
	preparar_pos_processo()
	interface_jogo()
	for i in NUMERO_MORADORES:
		var casa:Vector3 = terra.casas[0][i%terra.casas[0].size()]
		var p = terra.pe(casa+Vector3(0,0,2+i%2))
		var a = ator("Aldeão",p,ALTURA_MORADORES[i],3,i)
		var trabalho = p
		if i<terra.pontos_npc[0].size():
			trabalho = terra.pontos_npc[0][i]
		a.merge({"casa":casa,"trabalho":trabalho,"rota":PackedVector2Array(),
			"alvo":"","espera":0.0,"distrito":0,"vaguear":Vector3.INF,"pausa":randf()*2.0})
		moradores.append(a)
	clima()
	menu = "titulo"
	ui.mostrar_titulo()
	orbitar_menu()

# ---------------------------------------------------------------------------
# Atores 2.5D
# ---------------------------------------------------------------------------

# Cria um personagem com o rig 2.5D partilhado (sombra + corpo deformável + espada opcional)
# e estado de animação próprio. A variante escolhe a folha (e a espada, nos defensores).
# "s" é a raiz do rig, assente nos pés.
func ator(tipo:String,p:Vector3,h:float,pv:int,variante:=-1)->Dictionary:
	var v = variante
	if v<0:
		v = randi()%8
	var s = Rig.criar_rig(tipo,h,v)
	add_child(s)
	s.position = p
	var vel_ref = 2.6
	match tipo:
		"Aldeão":
			vel_ref = 1.6
		"Guarda":
			vel_ref = 2.4
		"Rastejador":
			vel_ref = VELOCIDADE_BASE[0]
		"Bruto","Elite":
			vel_ref = VELOCIDADE_BASE[1]
		"Xamã":
			vel_ref = VELOCIDADE_BASE[2]
		"Lobisomem","Vampiro":
			vel_ref = 3.0
	return {"tipo":tipo,"s":s,"p":p,"h":h,"pv":pv,"pv_max":pv,"variante":v,"cd":0.0,"flash":0.0,
		"rumo":Vector3.BACK,"est":Rig.novo_estado(h,randf()*TAU,vel_ref),"morto":false}

func frente_camera()->Vector3:
	return -cam.global_basis.z

# Move um ator e anima-o (idle/move/run pela velocidade real; attack/hurt/dead pelos eventos).
func mover(a:Dictionary,p:Vector3,dt:float):
	var dx:Vector3 = p-a.p
	a.p = p
	var plano = Vector3(dx.x,0,dx.z)
	if a.get("recuado",false):
		a.recuado = false
		plano = Vector3.ZERO
	if plano.length_squared()>0.000001:
		a.rumo = plano.normalized()
	var est:Dictionary = a.est
	est.rumo = a.rumo
	var velocidade = 0.0
	if dt>0.0:
		velocidade = plano.length()/dt
	est.vel = lerpf(est.vel,velocidade,0.35)
	a.flash = maxf(0,a.flash-dt)
	if a.s.visible:
		# IK dos pés pelo relevo (na arena suspensa o chão é a plataforma plana).
		if a.has("chefe"):
			est.pes_alvo = Vector2.ZERO
		else:
			Rig.pes_no_terreno(est,p,cam.global_basis,terra)
		Rig.animar(a.s,est,p,dt,cam.global_basis,forca_vento)
		Rig.coletar_eventos(est)

func atacar_ator(a:Dictionary,duracao:float,alvo:Vector3):
	var olhar = Vector3(alvo.x-a.p.x,0,alvo.z-a.p.z)
	if olhar.length_squared()>0.0001:
		a.rumo = olhar.normalized()
	Rig.iniciar_acao(a.est,"attack",duracao)

# Derrota com animação (queda e dissolução); os moradores ficam ocultos em vez de libertados.
func matar_ator(a:Dictionary,manter:bool):
	if a.morto:
		return
	a.morto = true
	a.pv = mini(a.pv,0)
	Rig.iniciar_acao(a.est,"dead",1.6)
	a["morte_t"] = 1.6
	a["manter"] = manter
	cadaveres.append(a)

# Brasas de cinza recolhíveis: caem dos inimigos derrotados, flutuam e são atraídas pelo Vigia.
# Ao fim de 20 s voam sozinhas até ele, para nenhuma recompensa se perder.
func soltar_brasas(p:Vector3,valor:int,no_chao:=true):
	if valor<=0:
		return
	if malha_brasa==null:
		malha_brasa = SphereMesh.new()
		malha_brasa.radius = 0.11
		malha_brasa.height = 0.22
		malha_brasa.radial_segments = 6
		malha_brasa.rings = 3
		var mat = StandardMaterial3D.new()
		mat.albedo_color = Color("#ff6a1a")
		mat.emission_enabled = true
		mat.emission = Color("#ff5a14")
		mat.emission_energy_multiplier = 2.2
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		malha_brasa.material = mat
	var quantidade = mini(valor,5)
	var parte = int(valor/quantidade)
	var resto = valor-parte*quantidade
	for i in quantidade:
		var no = MeshInstance3D.new()
		no.mesh = malha_brasa
		no.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(no)
		var angulo = TAU*i/quantidade+randf()*0.6
		var pos = p+Vector3(cos(angulo),0,sin(angulo))*randf_range(0.3,0.9)
		if no_chao:
			pos = terra.pe(pos)
		pos += Vector3.UP*0.3
		no.position = pos
		var valor_brasa = parte
		if i==0:
			valor_brasa += resto
		brasas.append({"n":no,"p":pos,"valor":valor_brasa,"t":0.0,"fase":randf()*TAU})

func brasas_tick(dt:float):
	for b in brasas.duplicate():
		b.t += dt
		var alvo = jogador.position+Vector3.UP*0.9
		var distancia = b.p.distance_to(alvo)
		if distancia<6.0 or b.t>20.0:
			b.p = b.p.move_toward(alvo,(7.0+b.t*0.5)*dt)
		var flutua = sin(b.t*3.0+b.fase)*0.08
		b.n.position = b.p+Vector3.UP*flutua
		if distancia<0.8:
			cinzas += b.valor
			b.n.queue_free()
			brasas.erase(b)
			tocar("pedra")

func cadaveres_tick(dt:float):
	for a in cadaveres.duplicate():
		a.morte_t -= dt
		mover(a,a.p,dt)
		if a.morte_t<=0:
			cadaveres.erase(a)
			if a.manter:
				a.s.hide()
			elif is_instance_valid(a.s):
				a.s.queue_free()
				liberar_folha_se_sem_uso(a.tipo)

# ---------------------------------------------------------------------------
# Pós-processamento e ambiente
# ---------------------------------------------------------------------------

func preparar_pos_processo():
	var camada = CanvasLayer.new()
	camada.layer = -1
	add_child(camada)
	var tela_cheia = ColorRect.new()
	tela_cheia.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	tela_cheia.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sh = Shader.new()
	sh.code = SHADER_POS
	pos_material.shader = sh
	tela_cheia.material = pos_material
	camada.add_child(tela_cheia)

func vida_maxima()->float:
	return 100.0+jogador.armadura*25+jogador.nivel*15

func atualizar_pos_processo(dt:float):
	var alvo = 0.0
	if ciclo_dn.config.is_blood_moon:
		alvo = 0.55
		if noite:
			alvo = 1.0
	var critico = 1.0-clampf(vida/(vida_maxima()*0.35),0.0,1.0)
	alvo = maxf(alvo,critico*0.85)
	fator_sangue = lerpf(fator_sangue,alvo,1.0-exp(-2.5*dt))
	pos_material.set_shader_parameter("blood_moon_factor",fator_sangue)
	aplicar_iluminacao(dt)

func atualizar_vento_global():
	var alvo = 0.3
	if noite:
		alvo = 0.55
	if ciclo_dn.config.is_blood_moon:
		alvo = 0.9
	var altitude = clampf(jogador.position.y/13.0,0.0,1.0)
	forca_vento = alvo+altitude*0.25
	terra.definir_vento(forca_vento)
	jogador.vento = forca_vento

# ---------------------------------------------------------------------------
# Interface
# ---------------------------------------------------------------------------

func posicionar(c:Control,a:Vector2,p:Vector2,tam:Vector2):
	c.anchor_left = a.x
	c.anchor_right = a.x
	c.anchor_top = a.y
	c.anchor_bottom = a.y
	c.offset_left = p.x
	c.offset_top = p.y
	c.offset_right = p.x+tam.x
	c.offset_bottom = p.y+tam.y

func botao(pai:Control,texto:String,acao:Callable)->Button:
	var b = Button.new()
	b.text = texto
	b.custom_minimum_size.y = 39
	b.pressed.connect(acao)
	pai.add_child(b)
	return b

func interface_jogo():
	ui = Interface.new()
	add_child(ui)
	ui.construir(self)
	hud = ui.hud
	analogico = ui.analogico
	acoes = ui.acoes
	contexto = ui.contexto
	pular = ui.pular
	mapa = ui.mapa
	contexto.pressed.connect(interagir)
	pular.pressed.connect(anoitecer)
	joystick(Vector2.ZERO)

func criar_mapa(tamanho:float)->Control:
	var m = Mapa.new()
	m.jogo = self
	m.tamanho = tamanho
	m.clip_contents = true
	m.custom_minimum_size = Vector2(tamanho,tamanho)
	return m

# Menu principal (depois do ecrã-título).
func menu_principal():
	tela("inicial","A Cinza de Oakhaven","Anno Domini 1349")
	if FileAccess.file_exists(SAVE):
		opcao("Continuar",continuar,"Retomar o último amanhecer guardado.")
	opcao("Novo jogo",iniciar,"Assumir a vigília de Oakhaven: treze dias até à Lua de Sangue.")
	opcao("Sistema",ui.mostrar_sistema.bind(true),"Volume, sensibilidade da câmara e brilho.")

func tela(id:String,titulo:String,subtitulo:=""):
	menu = id
	jogador.eixo = Vector2.ZERO
	dedo = -1
	giro = -1
	jogador.ativo = false
	ui.abrir_menu(titulo,subtitulo)

func opcao(txt:String,fn:Callable,descricao:=""):
	ui.opcao(txt,fn,descricao)

func fechar():
	menu = ""
	ui.fechar_menu()
	jogador.ativo = true
	joystick(Vector2.ZERO)
	foco = jogador.position
	camera_jogo(1)
	atualizar_hud()

func iniciar():
	estado = "jogo"
	ciclo_dn.iniciar_dia(1)
	# Dois defensores do reino começam no portão sul da Vila Baixa (soldado e capitão).
	recrutar(2,0)
	recrutar(2,1)
	fechar()
	clima()
	salvar()

func joystick(v:Vector2):
	jogador.eixo = v.limit_length()
	ui.joystick(jogador.eixo)

func alternar_corrida():
	jogador.correr = not jogador.correr

func _notification(what):
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT and is_instance_valid(jogador):
		dedo = -1
		giro = -1
		jogador.eixo = Vector2.ZERO
		jogador.correr = false

func _input(e):
	if estado!="jogo" or menu!="":
		return
	if e is InputEventScreenTouch:
		if e.pressed and not e.canceled:
			if analogico.get_global_rect().has_point(e.position):
				dedo = e.index
				joystick((e.position-analogico.get_global_rect().get_center())/38)
			elif giro<0:
				for c in [acoes,contexto,pular,ui.botao_menu,ui.cruz]:
					if c.is_visible_in_tree() and c.get_global_rect().has_point(e.position):
						return
				giro = e.index
		else:
			if e.index==dedo:
				dedo = -1
				joystick(Vector2.ZERO)
			if e.index==giro:
				giro = -1
	elif e is InputEventScreenDrag:
		if e.index==dedo:
			joystick((e.position-analogico.get_global_rect().get_center())/38)
		elif e.index==giro:
			girar(e.relative.x)
	elif e is InputEventMouseMotion and Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
		girar(e.relative.x)

func girar(dx:float):
	jogador.orbita = wrapf(jogador.orbita-dx*.008*sensibilidade,-PI,PI)
	camera_jogo(1)
	terra.camera_stream = cam
	for ch in terra.ativos:
		terra.visao(ch)

func camera_jogo(peso:float):
	foco = foco.lerp(jogador.position,peso)
	cam.position = foco+Vector3(0,4.2,7.5).rotated(Vector3.UP,jogador.orbita)
	cam.rotation = Vector3(deg_to_rad(-22),jogador.orbita,0)

func orbitar_menu():
	cam.position = Vector3(123*sin(ciclo*.065),57,123*cos(ciclo*.065))
	cam.look_at(Vector3(0,9,0))

func notificar(t:String):
	ui.notificar(t)

# ---------------------------------------------------------------------------
# Zonas de interação (teleporte, altar de cinzas, forja, botica, poço)
# ---------------------------------------------------------------------------

func mudar_zona(tipo:String,indice:int,dentro:bool):
	if dentro:
		zona_atual = {"tipo":tipo,"indice":indice}
	elif zona_atual.get("tipo","")==tipo and zona_atual.get("indice",-1)==indice:
		zona_atual = {}
	if estado=="jogo":
		atualizar_hud()

func arena_liberada()->bool:
	return (dia>=13 or jogador.nivel>=3) and not teresa_derrotada

func interagir_teleporte():
	var origem:int = zona_atual.get("indice",0)
	tela("teleporte","Teleporte rúnico")
	for i in 3:
		if i!=origem:
			opcao(DISTRITOS[i],viajar.bind(i))
	if origem<3 and arena_liberada():
		opcao("Arena Secreta: o Vampiro Alado",viajar_arena)
	elif origem<3 and not teresa_derrotada:
		opcao("(Selado até ao Dia 13 ou armadura nível 3)",fechar)
	opcao("Voltar",fechar)

func viajar(i:int):
	sair_arena()
	jogador.velocity = Vector3.ZERO
	jogador.position = terra.pe(Mundo.ALTARES[i])+Vector3(0,.3,2.2)
	tocar("portal")
	fechar()
	terra.atualizar(jogador.position,cam)

func viajar_arena():
	jogador.velocity = Vector3.ZERO
	jogador.position = Mundo.ARENA_SAIDA+Vector3(0,.3,-3.0)
	jogador.orbita = 0.0
	tocar("portal")
	if chefes.is_empty() and not teresa_derrotada:
		var a = ator("Vampiro",Mundo.ARENA_CHEFE,2.9,70,0)
		a.merge({"chefe":true,"especial":5.0})
		chefes.append(a)
		ui.anunciar("VAMPIRO ALADO",Color("#c0302a"),3.0)
	fechar()
	terra.atualizar(jogador.position,cam)

func sair_arena():
	for a in chefes:
		if is_instance_valid(a.s):
			a.s.queue_free()
	var havia_chefe = not chefes.is_empty()
	chefes.clear()
	if havia_chefe:
		Rig.liberar_folha("IMG_2529")

# Liberta a folha de um chefe quando nenhum ator vivo a usa (poupa ~5 MB por folha).
func liberar_folha_se_sem_uso(tipo:String):
	var folhas_chefes = {"Lobisomem":"IMG_2530","Vampiro":"IMG_2529"}
	if not folhas_chefes.has(tipo):
		return
	for e in inimigos:
		if e.tipo==tipo:
			return
	for e in chefes:
		if e.tipo==tipo:
			return
	Rig.liberar_folha(folhas_chefes[tipo])

func interagir_altar_cinzas():
	tela("altar","Altar de Cinzas","Cinzas: %d   ·   Consagração %d/3" % [cinzas,jogador.nivel])
	opcao("Descansar",descansar,"Restaura vida e vigor, alivia a peste e guarda o progresso. De dia gasta algum tempo.")
	if jogador.nivel<3:
		var custo:int = CUSTO_NIVEL[jogador.nivel]
		opcao("Consagrar armadura",evoluir_armadura,"Queimar %d cinzas para subir a consagração ao nível %d: +15 de vida máxima e vigor mais rápido." % [custo,jogador.nivel+1])
	if not noite:
		opcao("Passar o tempo",passar_tempo,"Esperar junto às brasas até ao anoitecer. A noite traz a horda.")
	opcao("Sair",fechar,"Deixar o altar.")

func descansar():
	if noite and not inimigos.is_empty():
		fechar()
		notificar("Não há descanso sob a lua enquanto a peste avança.")
		return
	vida = vida_maxima()
	jogador.vigor = 100.0
	jogador.exausto = false
	peste = maxf(0,peste-10)
	if not noite:
		ciclo_dn.consumir(25.0)
	tocar("sino")
	fechar()
	ui.anunciar("CHAMA RESTAURADA")
	if salvar():
		notificar("Progresso guardado.")

func evoluir_armadura():
	fechar()
	if jogador.nivel>=3:
		notificar("A armadura já é o Avatar da Lua de Sangue.")
		return
	var custo:int = CUSTO_NIVEL[jogador.nivel]
	if cinzas<custo:
		notificar("Faltam cinzas (%d/%d)." % [cinzas,custo])
		return
	cinzas -= custo
	jogador.definir_nivel(jogador.nivel+1)
	vida = vida_maxima()
	tocar("forja")
	notificar("Armadura consagrada: nível %d." % jogador.nivel)
	atualizar_hud()

func passar_tempo():
	fechar()
	anoitecer()

func interagir_posto_medico():
	tela("botica","Enfermaria da Peste · Antídotos: %d · Água: %d" % [antidotos,agua])
	opcao("Tratar ferimentos · 2 madeira (+35 vida)",tratar)
	opcao("Destilar antídoto · 1 água + 1 madeira",destilar)
	if antidotos>0:
		opcao("Tomar antídoto (-40 peste)",tomar_antidoto)
	opcao("Voltar",fechar)

func tratar():
	fechar()
	if vida>=vida_maxima():
		notificar("Sem ferimentos a tratar.")
		return
	if madeira<2:
		notificar("Faltam materiais.")
		return
	madeira -= 2
	vida = minf(vida_maxima(),vida+35)
	notificar("Ferimentos cauterizados.")
	atualizar_hud()

func destilar():
	fechar()
	if agua<1 or madeira<1:
		notificar("Precisa de 1 água do poço e 1 madeira.")
		return
	agua -= 1
	madeira -= 1
	antidotos += 1
	notificar("Antídoto destilado.")
	atualizar_hud()

func tomar_antidoto():
	if menu!="":
		fechar()
	if antidotos<=0:
		notificar("Sem antídotos.")
		return
	antidotos -= 1
	peste = maxf(0,peste-40)
	notificar("O antídoto queima a peste nas veias.")
	atualizar_hud()

func interagir_poco():
	tela("poco","Poço da Vila Baixa · Água: %d/%d" % [agua,MAX_AGUA])
	opcao("Coletar água contaminada (+3 peste)",coletar_agua)
	opcao("Purificar com cinzas · 2 cinzas (+1 antídoto)",purificar_agua)
	opcao("Voltar",fechar)

func coletar_agua():
	fechar()
	if agua>=MAX_AGUA:
		notificar("Os odres estão cheios.")
		return
	agua += 1
	peste = minf(100,peste+3)
	tocar("terra")
	notificar("Água turva coletada. Leve-a à enfermaria.")
	atualizar_hud()

func purificar_agua():
	fechar()
	if agua<1 or cinzas<2:
		notificar("Precisa de 1 água e 2 cinzas.")
		return
	agua -= 1
	cinzas -= 2
	antidotos += 1
	notificar("As cinzas sagradas purificam a água.")
	atualizar_hud()

func interagir_forja():
	tela("forja","Forja do Ferreiro")
	for item in ["Espada","Armadura","Lanterna"]:
		opcao("%s · 5 madeira + 3 pedra" % item,comprar.bind(item,5,3))
	opcao("Voltar",fechar)

func perto_portao()->int:
	for i in range(terra.setor*4,12):
		if jogador.position.distance_to(terra.portoes[i].p)<8:
			return i
	return -1

func atualizar_hud():
	var fase = "Dia"
	if noite:
		fase = "Noite"
	if dia==13:
		fase = "Lua de Sangue"
	var setor = mini(2,terra.setor)
	ui.atualizar()
	gate = perto_portao()
	contexto.hide()
	acao_contexto = ""
	if gate>=0:
		contexto.text = "◆  Defesas do portão"
		acao_contexto = "portao"
		contexto.show()
	var tipo:String = zona_atual.get("tipo","")
	var textos = {"teleporte":"Usar teleporte","altar_cinzas":"Descansar no altar",
		"forja":"Usar forja","posto_medico":"Entrar na enfermaria","poco":"Usar o poço"}
	if textos.has(tipo):
		contexto.text = "◆  "+textos[tipo]
		acao_contexto = tipo
		contexto.show()
	mapa.queue_redraw()

func interagir():
	match acao_contexto:
		"teleporte":
			interagir_teleporte()
		"altar_cinzas":
			interagir_altar_cinzas()
		"forja":
			interagir_forja()
		"posto_medico":
			interagir_posto_medico()
		"poco":
			interagir_poco()
		"portao":
			if gate>=0:
				tela("defesa","Guarnição · "+DISTRITOS[floori(gate/4.0)])
				for it in [["Reparar",2,0],["Reforçar",4,3],["Barricada",3,1],["Espinhos",3,2],["Defensor",5,3]]:
					opcao("%s · %d madeira + %d pedra"%it,comprar.bind(it[0],it[1],it[2]))
				opcao("Voltar",fechar)

func comprar(item:String,m:int,p:int):
	fechar()
	if madeira<m or pedra<p:
		notificar("Faltam materiais.")
		return
	if item in ["Espada","Armadura","Lanterna"]:
		var chave = {"Espada":"espada","Armadura":"armadura","Lanterna":"runa"}[item]
		if jogador.get(chave)>=3:
			notificar("Melhoria máxima.")
			return
		jogador.set(chave,jogador.get(chave)+1)
		if item=="Armadura":
			vida += 25
		jogador.lanterna.omni_range = 4.5+jogador.runa*1.5
		tocar("forja")
	else:
		if gate<0:
			return
		var j = floori(gate/4.0)
		var g = terra.portoes[gate]
		match item:
			"Reparar":
				if terra.hp[j]>=terra.max_hp[j]:
					notificar("Muralha íntegra.")
					return
				terra.hp[j] = mini(terra.max_hp[j],terra.hp[j]+30)
			"Reforçar":
				terra.hp[j] += 25
				terra.max_hp[j] += 25
			"Barricada":
				if g.extra>0:
					notificar("Barricada já instalada.")
					return
				g.extra = 24
				g.barricada.show()
			"Espinhos":
				if espinhos.has(gate):
					notificar("Armadilha já instalada.")
					return
				instalar(gate)
			"Defensor":
				if vivos(guardas)>=4:
					notificar("Os quatro defensores já estão de guarda.")
					return
				recrutar(gate)
	madeira -= m
	pedra -= p
	atualizar_hud()

func instalar(id:int):
	var g = terra.portoes[id]
	var p:Vector3 = g.p+g.n*3
	var l = Vector3(g.n.z,0,-g.n.x)
	if malha_espinho==null:
		malha_espinho = CylinderMesh.new()
		malha_espinho.top_radius = 0
		malha_espinho.bottom_radius = .2
		malha_espinho.height = .85
		malha_espinho.radial_segments = 5
		var mat_espinho = StandardMaterial3D.new()
		mat_espinho.albedo_color = Color("#3a332c")
		mat_espinho.roughness = 0.9
		malha_espinho.material = mat_espinho
	var m = MultiMesh.new()
	m.transform_format = MultiMesh.TRANSFORM_3D
	m.mesh = malha_espinho
	m.instance_count = 12
	for i in 12:
		m.set_instance_transform(i,Transform3D(Basis(),l*(i%6-2.5)*.95+g.n*floori(i/6.0)+Vector3.UP*.42))
	var mi = MultiMeshInstance3D.new()
	mi.multimesh = m
	add_child(mi)
	mi.position = p
	espinhos[id] = mi

# Defensor aliado (guarda do reino) com espada, a postos atrás do portão indicado.
func recrutar(id:int,variante:=-1):
	var v = variante
	if v<0:
		v = guardas.size()%2
	var lateral = float((guardas.size()%3)-1)*2.4
	var posto = posto_guarda(id,lateral)
	var a = ator("Guarda",posto,1.85,vida_guarda(),v)
	a.merge({"id":id,"lateral":lateral,"t":randf()*6.0,"golpe_t":-1.0,"alvo":{}})
	guardas.append(a)

func posto_guarda(id:int,lateral:float)->Vector3:
	var g = terra.portoes[id]
	return terra.pe(g.p-g.n*3.0+Vector3(g.n.z,0,-g.n.x)*lateral)

func vida_guarda()->int:
	return 14+dia

func vivos(lista:Array)->int:
	var total = 0
	for a in lista:
		if not a.morto:
			total += 1
	return total

# ---------------------------------------------------------------------------
# Inimigos e chefes
# ---------------------------------------------------------------------------

# Curva de dificuldade: suave nas Noites 1-4 e crescendo ~11% por dia depois.
func fator_dificuldade()->float:
	var fator = 1.0+0.11*(dia-1)
	if dia<=4:
		fator *= 0.8
	return fator

func limite_inimigos()->int:
	if dia<=4:
		return 6+dia*2
	return 28

func intervalo_ondas()->float:
	if dia<=4:
		return 4.0
	return 2.5

func vida_inimigo(classe:int)->int:
	return maxi(1,roundi(VIDA_BASE[classe]*fator_dificuldade()))

func dano_inimigo(classe:int)->float:
	return DANO_BASE[classe]*clampf(0.7+0.07*(dia-1),0.7,1.55)

func infeccao_inimigo(classe:int)->float:
	return INFECCAO_BASE[classe]*clampf(0.7+0.06*(dia-1),0.7,1.4)

func velocidade_inimigo(classe:int)->float:
	return VELOCIDADE_BASE[classe]*minf(1.0+0.035*(dia-1),1.4)

func onda_nova():
	var limite = limite_inimigos()
	if inimigos.size()>=limite:
		return
	tocar("trombeta")
	var total = mini(12,2+dia)
	if dia<=4:
		total = 1+dia
	if dia==13:
		total = 14
	for k in mini(total,limite-inimigos.size()):
		invocar((k+onda+dia)%3,(k+onda)%4)
	onda += 1

func invocar(classe:int,face:int):
	var n:Vector3 = Mundo.N[face]
	var p = terra.pe(n*(135+randf_range(0,8))+Vector3(n.z,0,-n.x)*randf_range(-3,3))
	var visual:String = TIPOS[classe]
	var altura:float = [1.75,2.0,1.85,3.0][classe]
	if classe==1 and dia>=9:
		visual = "Elite"
		altura = 2.1
	if classe==3:
		visual = "Lobisomem"
	var a = ator(visual,p,altura,vida_inimigo(classe),randi()%2)
	a.merge({"classe":classe,"face":face,"setor":-1,"rota":PackedVector2Array(),
		"passo":0,"rosnou":false,"espinho":0.0,"preparo":0.0,"atordoado":0.0,"alvo_guarda":{}})
	inimigos.append(a)

func recompensa(a:Dictionary)->int:
	if a.has("chefe"):
		return 30
	return [1,2,1,10][a.classe]

func ferir(a:Dictionary,dano:int):
	if a.morto:
		return
	a.pv -= dano
	a.flash = .18
	if a.pv<=0:
		soltar_brasas(a.p,recompensa(a),not a.has("chefe"))
		if a.has("chefe"):
			chefes.erase(a)
			teresa_derrotada = true
			vida = vida_maxima()
			tocar("sino")
			ui.anunciar("INIMIGO ABATIDO")
			notificar("O Vampiro Alado desfaz-se em cinzas. +30 cinzas.")
		else:
			inimigos.erase(a)
			if a.classe==3:
				ui.anunciar("INIMIGO ABATIDO")
				notificar("%s tombou! +10 cinzas." % a.tipo)
		matar_ator(a,false)
	else:
		Rig.iniciar_acao(a.est,"hurt",0.3)

func golpear():
	tocar("corte")
	var atingiu = false
	var alvos = inimigos.duplicate()
	alvos.append_array(chefes)
	for a in alvos:
		var d:Vector3 = a.p-jogador.position
		var alcance = 2.5+.55*jogador.espada
		if a.has("chefe"):
			alcance += 0.8
		if d.length()<alcance and jogador.rumo.dot(d.normalized())>-.2:
			ferir(a,2+jogador.espada)
			if a.pv>0:
				empurrar(a,Vector3(d.x,0,d.z).normalized())
			atingiu = true
	if atingiu:
		tocar("impacto")
	else:
		match terra.colher(jogador.position+jogador.rumo*.7):
			1: madeira += maxi(1,roundi(3.0*ciclo_dn.config.resource_yield_mult))
			2: pedra += maxi(1,roundi(2.0*ciclo_dn.config.resource_yield_mult))

# Recuo claro ao ser atingido: empurra, interrompe o ataque em preparo e atordoa brevemente.
func empurrar(a:Dictionary,direcao:Vector3):
	if direcao.length_squared()<0.001:
		return
	if a.has("preparo"):
		a.preparo = 0.0
	# O recuo não deve virar o personagem de costas nem contar como corrida.
	a["recuado"] = true
	if a.has("chefe"):
		var alvo = a.p+direcao*RECUO_GOLPE*0.4
		alvo.x = clampf(alvo.x,Mundo.ARENA.x-15,Mundo.ARENA.x+15)
		alvo.z = clampf(alvo.z,Mundo.ARENA.z-15,Mundo.ARENA.z+15)
		a.p = alvo
		return
	a.atordoado = 0.35
	var distancia = RECUO_GOLPE
	if a.classe==3:
		distancia = RECUO_GOLPE*0.35
	for tentativa in 3:
		var q = terra.pe(a.p+direcao*distancia)
		var celula = terra.cel(q)
		if terra.livre(q) and terra.nav.is_in_boundsv(celula) and not terra.nav.is_point_solid(celula):
			a.p = q
			a.setor = -1
			return
		distancia *= 0.5

func dano_vigia(d:float,infeccao:float,origem:=Vector3.INF):
	vida -= maxf(1,d-jogador.armadura*1.8)
	peste = minf(100,peste+infeccao)
	var fonte = origem
	if is_inf(fonte.x):
		fonte = jogador.position-jogador.rumo
	jogador.receber_golpe(fonte,4.5)

# Defensor ferido: flash, recuo curto e, sem vida, queda animada.
func dano_guarda(g:Dictionary,dano:float,origem:Vector3):
	if g.morto:
		return
	g.pv -= int(ceil(dano))
	g.flash = .18
	var fuga = Vector3(g.p.x-origem.x,0,g.p.z-origem.z)
	if fuga.length_squared()>0.0001:
		g.p = terra.pe(g.p+fuga.normalized()*0.6)
	if g.pv<=0:
		guardas.erase(g)
		matar_ator(g,false)
		notificar("Um defensor tombou no portão!")
	else:
		Rig.iniciar_acao(g.est,"hurt",0.3)

func guarda_proximo(p:Vector3,raio:float)->Dictionary:
	var melhor = {}
	var limite = raio*raio
	for g in guardas:
		if g.morto:
			continue
		var d = p.distance_squared_to(g.p)
		if d<limite:
			limite = d
			melhor = g
	return melhor

func atualizar_inimigo(a:Dictionary,dt:float):
	var j:int = terra.setor
	var g = terra.portoes[j*4+a.face]
	var destino:Vector3 = g.p+g.n*1.65
	var distancia:float = a.p.distance_to(jogador.position)
	var alcance:float = ALCANCE_ATAQUE[a.classe]
	a.cd = maxf(0,a.cd-dt)
	a.espinho = maxf(0,a.espinho-dt)
	var exposto_jogador = jogador.position.dot(g.n)>Mundo.R[j]+.5
	# Atordoado pelo golpe do Vigia: não anda nem ataca.
	if a.atordoado>0:
		a.atordoado = maxf(0,a.atordoado-dt)
		mover(a,a.p,dt)
		return
	# Ataque telegrafado: prepara por PREPARO_ATAQUE e só fere se o Vigia continuar ao alcance.
	if a.preparo>0:
		a.preparo -= dt
		if a.preparo<=0:
			var guarda_alvo:Dictionary = a.alvo_guarda
			if not guarda_alvo.is_empty() and not guarda_alvo.morto and a.p.distance_to(guarda_alvo.p)<alcance+0.8:
				dano_guarda(guarda_alvo,dano_inimigo(a.classe),a.p)
			elif distancia<alcance+0.5 and exposto_jogador and not jogador.morto:
				dano_vigia(dano_inimigo(a.classe),infeccao_inimigo(a.classe),a.p)
			a.cd = RECARGA_ATAQUE[a.classe]
			a.alvo_guarda = {}
		mover(a,a.p,dt)
		return
	if distancia<12 and not a.rosnou:
		tocar("fera"+str(a.classe))
		a.rosnou = true
	if a.setor!=j:
		a.rota = terra.caminho(a.p,destino)
		a.passo = 0
		a.setor = j
	var nova:Vector3 = a.p
	var exposto = jogador.position.dot(g.n)>Mundo.R[j]+.5
	var guarda_perto = guarda_proximo(a.p,alcance+0.6)
	if distancia<alcance and exposto and a.cd<=0 and not jogador.morto:
		a.preparo = PREPARO_ATAQUE
		a.alvo_guarda = {}
		atacar_ator(a,PREPARO_ATAQUE/0.4,jogador.position)
	elif not guarda_perto.is_empty() and a.cd<=0:
		a.preparo = PREPARO_ATAQUE
		a.alvo_guarda = guarda_perto
		atacar_ator(a,PREPARO_ATAQUE/0.4,guarda_perto.p)
	elif distancia<8 and exposto and a.classe==0 and distancia>1.2:
		var q = terra.pe(a.p.move_toward(jogador.position,velocidade_inimigo(0)*1.2*dt))
		if terra.livre(q) and terra.nav.is_in_boundsv(terra.cel(q)) and not terra.nav.is_point_solid(terra.cel(q)):
			nova = q
			a.setor = -1
	elif a.passo<a.rota.size():
		var q:Vector2 = a.rota[a.passo]
		var vel:float = velocidade_inimigo(a.classe)
		nova = terra.pe(a.p.move_toward(terra.pe(Vector3(q.x,0,q.y)),vel*dt))
		if Vector2(nova.x,nova.z).distance_to(q)<.08:
			a.passo += 1
	elif a.p.distance_to(destino)<2 and a.cd<=0:
		a.cd = 2.4
		atacar_ator(a,0.9,g.p)
		var dano:int = DANO_MURALHA[a.classe]
		var absorvido = mini(g.extra,dano)
		g.extra -= absorvido
		g.barricada.visible = g.extra>0
		var antes:int = terra.hp[j]
		terra.hp[j] = maxi(0,antes-dano+absorvido)
		if jogador.position.distance_to(g.p)<26:
			tocar("batida")
		if antes>terra.max_hp[j]*.25 and terra.hp[j]<=terra.max_hp[j]*.25:
			tocar("trombeta")
		if terra.hp[j]<=0:
			terra.romper()
			if terra.setor==3:
				finalizar("A Cidadela caiu.")
			else:
				notificar("Muralha rompida! Recuem para "+DISTRITOS[terra.setor])
			return
	mover(a,nova,dt)
	var id = j*4+a.face
	if espinhos.has(id) and a.espinho<=0 and nova.distance_to(espinhos[id].position)<4.5:
		a.espinho = 1.3
		ferir(a,3)

# Vampiro Alado (evento do Dia 13): persegue o Vigia na arena, golpeia de perto e guincha em área.
func chefe_tick(a:Dictionary,dt:float):
	var alvo = Vector3(jogador.position.x,Mundo.ARENA.y,jogador.position.z)
	var distancia:float = a.p.distance_to(alvo)
	a.cd = maxf(0,a.cd-dt)
	a.especial -= dt
	var nova:Vector3 = a.p
	if jogador.position.distance_to(Mundo.ARENA)>30 or jogador.morto:
		mover(a,nova,dt)
		return
	if Rig.em_acao(a.est):
		mover(a,nova,dt)
		return
	if distancia>2.2:
		nova = a.p.move_toward(alvo,2.8*dt)
		nova.x = clampf(nova.x,Mundo.ARENA.x-15,Mundo.ARENA.x+15)
		nova.z = clampf(nova.z,Mundo.ARENA.z-15,Mundo.ARENA.z+15)
		nova.y = Mundo.ARENA.y
	if distancia<2.8 and a.cd<=0:
		atacar_ator(a,0.8,alvo)
		dano_vigia(9,4,a.p)
		a.cd = 1.7
		tocar("fera2")
	elif a.especial<=0:
		a.especial = 7.0
		atacar_ator(a,1.0,alvo)
		tocar("portal")
		if distancia<7:
			dano_vigia(6,8,a.p)
			notificar("O guincho do Vampiro Alado rasga a noite!")
	mover(a,nova,dt)

func moradores_tick(dt:float):
	for i in moradores.size():
		var a = moradores[i]
		if a.pv<=0 or a.morto:
			continue
		# Reação a ameaças: com um inimigo a menos de 7 m, corre para a porta mais próxima.
		if a.alvo!="fuga" and a.alvo!="casa" and a.s.visible:
			for e in inimigos:
				if not e.morto and a.p.distance_squared_to(e.p)<49.0:
					a.alvo = "entrega"
					a.rota = PackedVector2Array()
					break
		var j:int = terra.setor
		if a.distrito!=j:
			a.distrito = j
			var casa:Vector3 = terra.casas[j][i%terra.casas[j].size()]
			a.trabalho = terra.pe(casa+Vector3(0,0,2.5))
			if i<terra.pontos_npc[j].size():
				a.trabalho = terra.pontos_npc[j][i]
			a.alvo = "fuga"
			a.s.show()
			var r:float = Mundo.R[j]
			a.rota = terra.caminho(a.p,terra.pe(Vector3(10,0,r+3)))
			a.rota.append(Vector2(10,r-3))
			a.rota.append_array(terra.caminho(terra.pe(Vector3(10,0,r-3)),a.trabalho))
		if a.rota.is_empty() and a.alvo=="fuga":
			a.alvo = ""
		if a.alvo!="fuga":
			var tarefa = "trabalho"
			if noite or a.alvo=="entrega":
				tarefa = "casa"
			if not noite and a.alvo=="casa" and a.s.visible:
				tarefa = "casa"
			if tarefa!=a.alvo:
				a.s.show()
				var fim:Vector3 = a.trabalho
				if tarefa=="casa":
					var melhor = INF
					for porta:Vector3 in terra.casas[j]:
						var d:float = a.p.distance_squared_to(porta)
						if d<melhor:
							melhor = d
							a.casa = porta
					fim = a.casa
				a.rota = terra.caminho(a.p,fim)
				a.alvo = tarefa
		if not a.rota.is_empty():
			var q:Vector2 = a.rota[0]
			var p = terra.pe(Vector3(q.x,0,q.y))
			var vel = 1.7
			if a.alvo=="fuga":
				vel = 5.2
			elif a.alvo=="entrega" or noite:
				vel = 3.4
			var t:Vector3 = a.p.move_toward(p,vel*dt)
			var r:float = Mundo.R[j]
			if a.alvo=="fuga" and absf(t.x-10)<1.2 and absf(t.z-r)<16:
				var v = Vector2(a.p.x,a.p.z).move_toward(q,vel*dt)
				t = terra.pe(Vector3(v.x,0,v.y))
			# Sobre as escadarias de muralha os moradores pisam os degraus.
			var degrau = terra.altura_escada(t.x,t.z)
			if degrau>t.y:
				t.y = degrau
			mover(a,t,dt)
			if Vector2(t.x,t.z).distance_to(q)<.09:
				a.rota.remove_at(0)
		elif a.alvo=="casa" and a.p.distance_to(a.casa)<1.4:
			if noite:
				a.s.hide()
			else:
				if i%2==0:
					madeira += maxi(1,roundi(ciclo_dn.config.resource_yield_mult))
				else:
					pedra += maxi(1,roundi(ciclo_dn.config.resource_yield_mult))
				a.alvo = ""
		elif a.alvo=="trabalho":
			a.espera += dt
			vida_de_morador(a,dt)
			if a.espera>=6:
				a.espera = 0
				a.alvo = "entrega"
		elif a.s.visible:
			mover(a,a.p,dt)
		a.cd = maxf(0,a.cd-dt)
		if a.s.visible and a.cd<=0:
			for e in inimigos:
				if a.p.distance_squared_to(e.p)<2.25:
					a.pv -= 1
					a.cd = 2
					a.flash = .18
					if a.pv<=0:
						matar_ator(a,true)
					else:
						Rig.iniciar_acao(a.est,"hurt",0.3)
					break

# Vida no local de trabalho: pequenas voltas com pausas, respiração e olhar para o Vigia por perto.
func vida_de_morador(a:Dictionary,dt:float):
	a.pausa -= dt
	var nova:Vector3 = a.p
	if a.pausa<=0.0:
		if is_inf(a.vaguear.x):
			var angulo = randf()*TAU
			a.vaguear = terra.pe(a.trabalho+Vector3(cos(angulo),0,sin(angulo))*randf_range(0.4,1.6))
		nova = terra.pe(a.p.move_toward(a.vaguear,0.9*dt))
		if nova.distance_to(a.vaguear)<0.08:
			a.vaguear = Vector3.INF
			a.pausa = randf_range(1.2,3.0)
	mover(a,nova,dt)
	if nova==a.p and jogador.position.distance_to(a.p)<3.0:
		var olhar = Vector3(jogador.position.x-a.p.x,0,jogador.position.z-a.p.z)
		if olhar.length_squared()>0.01:
			a.rumo = olhar.normalized()
			a.est.rumo = a.rumo

# Defensores aliados: patrulham atrás do portão do setor atual, enfrentam inimigos ao alcance
# com a espada (preparo, golpe e recuo) e recuam para o posto quando não há ameaça.
func defesa_tick(dt:float):
	for a in guardas:
		if a.morto:
			continue
		var id = maxi(terra.setor*4+a.id%4,a.id)
		var g = terra.portoes[mini(id,11)]
		var posto = posto_guarda(mini(id,11),a.lateral)
		a.t += dt
		a.cd = maxf(0,a.cd-dt)
		if a.golpe_t>=0:
			a.golpe_t -= dt
			if a.golpe_t<0:
				var alvo_golpe:Dictionary = a.alvo
				if not alvo_golpe.is_empty() and not alvo_golpe.morto and a.p.distance_to(alvo_golpe.p)<2.6:
					tocar("corte")
					ferir(alvo_golpe,2+floori(dia/5.0))
					if not alvo_golpe.morto:
						empurrar(alvo_golpe,Vector3(alvo_golpe.p.x-a.p.x,0,alvo_golpe.p.z-a.p.z).normalized())
		if Rig.em_acao(a.est):
			mover(a,a.p,dt)
			continue
		var alvo = {}
		var limite = 49.0
		for e in inimigos:
			if e.morto:
				continue
			var d = a.p.distance_squared_to(e.p)
			if d<limite and e.p.distance_to(posto)<10.0:
				limite = d
				alvo = e
		var nova:Vector3 = a.p
		if not alvo.is_empty():
			var distancia = a.p.distance_to(alvo.p)
			if distancia>1.8:
				var passo = a.p.move_toward(alvo.p,3.2*dt)
				if passo.distance_to(posto)<4.5:
					nova = terra.pe(passo)
			elif a.cd<=0:
				a.cd = 1.15
				a.alvo = alvo
				a.golpe_t = 0.6*0.35
				atacar_ator(a,0.6,alvo.p)
		else:
			var ronda = posto+Vector3(g.n.z,0,-g.n.x)*sin(a.t*0.33)*2.2
			if a.p.distance_to(ronda)>0.3:
				nova = terra.pe(a.p.move_toward(ronda,1.1*dt))
		mover(a,nova,dt)
		if nova==a.p and alvo.is_empty() and a.p.distance_to(posto)<2.6:
			a.rumo = g.n

func proximo(p:Vector3,dist:float)->Dictionary:
	var alvo = {}
	var limite = dist*dist
	for a in inimigos:
		var d = p.distance_squared_to(a.p)
		if d<limite:
			limite = d
			alvo = a
	return alvo

# ---------------------------------------------------------------------------
# Ciclo de dia e noite
# ---------------------------------------------------------------------------

# Pedido manual de noite (botão "Pular para a noite" e Altar de Cinzas).
func anoitecer():
	if noite or estado!="jogo":
		return
	ciclo_dn.forcar_noite()

func _ao_mudar_fase(_fase:int,_dia:int):
	if is_instance_valid(terra) and is_instance_valid(sol):
		clima()

func _ao_comecar_crepusculo(_dia_atual:int):
	ui.anunciar("O CREPÚSCULO CHEGA",Color("#c9b98f"),2.5)
	notificar("Volte para as muralhas antes que anoiteça.")

func _ao_comecar_noite(_dia_atual:int,lua_de_sangue:bool):
	onda = 0
	proxima = intervalo_ondas()
	tocar("sino")
	ui.anunciar("A NOITE CAI",Color("#c9b98f"))
	if lua_de_sangue:
		ui.anunciar("LUA DE SANGUE",Color("#c0302a"),3.5)
		invocar(3,0)
		notificar("Lua de Sangue: o Lobisomem Negro uiva às portas! O Vampiro Alado aguarda na Arena Secreta.")
	onda_nova()

func _ao_fim_da_noite(_dia_atual:int):
	if dia==13 or (dia==12 and randf()>=.4):
		finalizar("Oakhaven resistiu.")
		return
	for a in moradores:
		if a.pv>0 and not a.s.visible:
			madeira += 2
			pedra += 1
	vida = minf(vida_maxima(),vida+10)
	ciclo_dn.iniciar_dia(dia+1)
	ui.anunciar("AMANHECER  ·  DIA %d" % dia)
	if salvar():
		notificar("Progresso guardado.")

# Fim de partida: faixa central ("VOCÊ MORREU" a vermelho ou vitória a ouro) e depois as opções.
func finalizar(t:String):
	estado = "fim"
	menu = "fim"
	jogador.ativo = false
	hud.hide()
	var vitoria = t.begins_with("Oakhaven resistiu")
	if vitoria:
		estado_jogo.try_set_phase(GameStateScript.Phase.VICTORY)
	else:
		estado_jogo.try_set_phase(GameStateScript.Phase.GAME_OVER)
	var titulo = "VOCÊ MORREU"
	var cor = Color("#a31c18")
	if vitoria:
		titulo = "OAKHAVEN RESISTIU"
		cor = Color("#e2c27a")
	elif t.begins_with("A Cidadela caiu"):
		titulo = "A CIDADELA CAIU"
	ui.anunciar(titulo,cor,3.2)
	get_tree().create_timer(2.6).timeout.connect(opcoes_fim.bind(t))

func opcoes_fim(t:String):
	tela("fim",t)
	opcao("Novo jogo",reiniciar,"Recomeçar a vigília desde o primeiro dia.")

# Reinício limpo: liberta atores, cadáveres, chefes e áudio antes de recarregar a cena.
func reiniciar():
	limpar_estado()
	get_tree().call_deferred("reload_current_scene")

func limpar_estado():
	set_physics_process(false)
	set_process(false)
	sair_arena()
	for lista_atores in [inimigos,guardas,moradores,cadaveres]:
		for a in lista_atores:
			if is_instance_valid(a.s):
				a.s.queue_free()
		lista_atores.clear()
	for id in espinhos:
		if is_instance_valid(espinhos[id]):
			espinhos[id].queue_free()
	espinhos.clear()
	for b in brasas:
		if is_instance_valid(b.n):
			b.n.queue_free()
	brasas.clear()
	for nome in ["IMG_2529","IMG_2530"]:
		Rig.liberar_folha(nome)
	parar_audio()

# Paletas Dark Fantasy (1349): dia nublado/crepuscular legível, noite escura guiada por luzes quentes.
# Devolve as cores e energias de uma fase (estação do clima + dia ou noite).
func paleta(est:int,de_noite:bool)->Dictionary:
	var p = {"ceu":Color("#5d6266"),"nevoa":Color("#565b5d"),"ambiente":Color("#8c908d"),
		"energia_ambiente":0.45,"densidade":0.0065,"sol_cor":Color("#e6d9bf"),"sol_energia":0.85}
	if est==1:
		p.ceu = Color("#4f5a4b")
		p.nevoa = Color("#4a5444")
		p.ambiente = Color("#858f7d")
		p.densidade = 0.009
		p.sol_cor = Color("#d6d2a8")
		p.sol_energia = 0.8
	if est==2:
		p.ceu = Color("#5a6670")
		p.nevoa = Color("#525e67")
		p.ambiente = Color("#8a97a2")
		p.densidade = 0.008
		p.sol_cor = Color("#cfd9e4")
		p.sol_energia = 0.82
	if est==3:
		p.ceu = Color("#4a2326")
		p.nevoa = Color("#4d2225")
		p.ambiente = Color("#7a4a4a")
		p.energia_ambiente = 0.42
		p.densidade = 0.009
		p.sol_cor = Color("#d0705a")
		p.sol_energia = 0.78
	if de_noite:
		p.ceu = Color("#0b0d10")
		p.nevoa = Color("#141619")
		p.ambiente = Color("#2c3648")
		p.energia_ambiente = 0.36
		p.densidade = 0.009
		p.sol_cor = Color("#7b90b4")
		p.sol_energia = 0.28
		if est==3:
			p.ceu = Color("#1a0507")
			p.nevoa = Color("#3b0c10")
			p.ambiente = Color("#4a1a1c")
			p.energia_ambiente = 0.32
			p.sol_cor = Color("#c22a1e")
			p.sol_energia = 0.5
	return p

func estacao()->int:
	return mini(3,floori((dia-1)/4.0))

# Mistura dia -> noite de forma progressiva (crepúsculo nos últimos 20 s do dia) e regula a lanterna.
func aplicar_iluminacao(dt:float):
	var alvo = 0.0
	if noite:
		alvo = 1.0
	elif estado=="jogo" and ciclo_dn.config.dusk_duration>0.0:
		alvo = clampf((ciclo_dn.config.dusk_duration-tempo)/ciclo_dn.config.dusk_duration,0.0,1.0)*0.55
	if dt<=0.0:
		mistura_noite = alvo
	else:
		mistura_noite = move_toward(mistura_noite,alvo,dt*0.3)
	if paleta_clara.is_empty():
		paleta_clara = paleta(estacao(),false)
		paleta_escura = paleta(estacao(),true)
	var claro = paleta_clara
	var escuro = paleta_escura
	var m = mistura_noite
	ambiente.background_color = claro.ceu.lerp(escuro.ceu,m)
	ambiente.fog_light_color = claro.nevoa.lerp(escuro.nevoa,m)
	ambiente.fog_density = lerpf(claro.densidade,escuro.densidade,m)
	ambiente.ambient_light_color = claro.ambiente.lerp(escuro.ambiente,m)
	ambiente.ambient_light_energy = lerpf(claro.energia_ambiente,escuro.energia_ambiente,m)
	sol.light_color = claro.sol_cor.lerp(escuro.sol_cor,m)
	sol.light_energy = lerpf(claro.sol_energia,escuro.sol_energia,m)
	if is_instance_valid(jogador.lanterna):
		jogador.lanterna.light_energy = lerpf(0.4,1.8,m)
		jogador.lanterna.omni_range = lerpf(4.5,8.0,m)+jogador.runa*1.5
		jogador.lanterna.light_color = Color("#ffb45a")
	pos_material.set_shader_parameter("dessaturacao",lerpf(0.16,0.3,m))
	pos_material.set_shader_parameter("gama",lerpf(1.0,1.06,m))
	pos_material.set_shader_parameter("vinheta",lerpf(0.38,0.55,m))
	pos_material.set_shader_parameter("contraste",lerpf(1.06,1.12,m))

func clima():
	var est = estacao()
	terra.clima.set_shader_parameter("clima_intensidade",float(est>0))
	terra.clima.set_shader_parameter("geada_fator",float(est==2))
	terra.clima.set_shader_parameter("cinza_sangue_fator",float(est==3))
	terra.definir_clima_terreno(float(est==2),float(est==3))
	paleta_clara = paleta(est,false)
	paleta_clara.ceu = ciclo_dn.config.ambient_color
	paleta_escura = paleta(est,true)
	sol.shadow_opacity = 0.7
	ambiente.background_mode = Environment.BG_COLOR
	ambiente.fog_enabled = true
	ambiente.fog_light_energy = 0.8
	ambiente.fog_sun_scatter = 0.0
	ambiente.fog_height_density = 0.015
	ambiente.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	ambiente.tonemap_mode = Environment.TONE_MAPPER_ACES
	ambiente.tonemap_exposure = 1.1*brilho
	ambiente.glow_enabled = true
	ambiente.glow_intensity = 0.45
	ambiente.glow_bloom = 0.0
	ambiente.glow_hdr_threshold = 1.0
	ambiente.adjustment_enabled = false
	aplicar_iluminacao(0.016)
	particulas.emitting = true
	particulas.color = Color("#1c1a18")
	if est==1:
		particulas.color = Color("#59603f")
	if est==3:
		particulas.color = Color("#a8452c")
	atualizar_vento_global()
	var faixa = ""
	if noite:
		faixa = "grilos"
	if est>=2:
		faixa = "uivo"
	if DisplayServer.get_name()!="headless":
		if faixa=="":
			trilha.stop()
		else:
			trilha.stream = som_cache[faixa]
			trilha.play()

func _process(dt):
	alimentar_vento()
	atualizar_pos_processo(dt)

func _physics_process(dt):
	ciclo += dt
	tick -= dt
	terra.pulsar(ciclo)
	if estado=="menu":
		orbitar_menu()
		if tick<=0:
			tick = .25
			terra.atualizar(cam.position,cam)
		return
	if estado=="morrendo":
		camera_jogo(1-exp(-6*dt))
		cadaveres_tick(dt)
		for a in inimigos:
			mover(a,a.p,dt)
		return
	if estado!="jogo" or menu!="":
		return
	camera_jogo(1-exp(-13*dt))
	terra.mover_portoes(jogador.position,inimigos,dt)
	for a in inimigos.duplicate():
		atualizar_inimigo(a,dt)
		if estado=="fim":
			return
	for a in chefes.duplicate():
		chefe_tick(a,dt)
	defesa_tick(dt)
	moradores_tick(dt)
	cadaveres_tick(dt)
	brasas_tick(dt)
	var seguro = maxf(absf(jogador.position.x),absf(jogador.position.z))<Mundo.R[terra.setor]
	var perto = false
	for l in terra.luzes:
		if l.position.distance_to(jogador.position)<4.5+jogador.runa:
			perto = true
	if perto or jogador.runa>0:
		peste = maxf(0,peste-(2.2*int(perto)+.45*jogador.runa)*dt)
	if noite and not seguro and not perto:
		peste = minf(100,peste+1.2*dt)
	if jogador.position.y<-30:
		vida = 0
	if vida<=0 or peste>=100:
		# Estado DEAD do Vigia: cai e dissolve; o fim de jogo chega pelo sinal died.
		estado = "morrendo"
		hud.hide()
		jogador.morrer()
		return
	if moradores.all(func(a): return a.pv<=0):
		finalizar("Oakhaven foi consumida pela peste.")
		return
	ciclo_dn.tick(dt,inimigos.size())
	if noite and ciclo_dn.restante>0.0:
		proxima -= dt
		if proxima<=0:
			proxima = intervalo_ondas()
			onda_nova()
	particulas.position = jogador.position+Vector3.UP*3
	if tick<=0:
		tick = .25
		terra.atualizar(jogador.position,cam)
		ambiente.fog_height = jogador.position.y-3
		atualizar_vento_global()
		var a = proximo(jogador.position,999)
		if not chefes.is_empty():
			a = chefes[0]
		if a.is_empty():
			jogador.seta.hide()
		else:
			jogador.apontar(a.p)
		atualizar_hud()

# ---------------------------------------------------------------------------
# Áudio
# ---------------------------------------------------------------------------

func passada(piso:bool):
	if piso:
		tocar("pedra")
	else:
		tocar("terra")

func preparar_audio():
	var rng = RandomNumberGenerator.new()
	rng.seed = 731
	# Os sons sintetizados ficam em cache estática: reiniciar a partida não os volta a gerar.
	if sons_partilhados.is_empty():
		for nome in ["grilos","uivo","pedra","terra","rangido","batida","corte","impacto","portal","forja","sino","trombeta","fera0","fera1","fera2","fera3"]:
			sons_partilhados[nome] = sintetizar(nome,rng)
	som_cache = sons_partilhados
	add_child(trilha)
	trilha.volume_db = -21
	var gerador = AudioStreamGenerator.new()
	gerador.mix_rate = VENTO_HZ
	gerador.buffer_length = 0.3
	vento_audio.stream = gerador
	vento_audio.volume_db = -12
	add_child(vento_audio)
	if DisplayServer.get_name()!="headless":
		vento_audio.play()
		vento_reprodutor = vento_audio.get_stream_playback() as AudioStreamGeneratorPlayback
	for i in 10:
		var s = AudioStreamPlayer.new()
		add_child(s)
		s.volume_db = -12
		canais.append(s)
	particulas.amount = 26
	particulas.lifetime = 2.7
	particulas.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	particulas.emission_box_extents = Vector3(5,2,5)
	particulas.gravity = Vector3(.35,-.28,.1)
	particulas.mesh = BoxMesh.new()
	particulas.mesh.size = Vector3.ONE*.06
	var mat = StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	particulas.mesh.material = mat
	add_child(particulas)

# Vento procedural contínuo: ruído filtrado com rajadas; mais forte e brilhante no topo da Cidadela.
func alimentar_vento():
	if vento_reprodutor==null:
		return
	var quantidade = vento_reprodutor.get_frames_available()
	if quantidade<=0:
		return
	var altura = cam.position.y/57.0
	if estado!="menu":
		altura = jogador.position.y/13.0
	altura = clampf(altura,0.0,1.3)
	var intensidade = 0.3+altura*0.55
	if noite:
		intensidade += 0.15
	if dia==13:
		intensidade += 0.3
	var corte = lerpf(0.018,0.085,clampf(altura,0.0,1.0))+intensidade*0.015
	var bloco = PackedVector2Array()
	bloco.resize(quantidade)
	for i in quantidade:
		vento_fase += 1.0/VENTO_HZ
		var rajada = 0.62+0.38*sin(vento_fase*0.7)*sin(vento_fase*0.23+1.3)
		vento_filtro = lerpf(vento_filtro,randf()*2.0-1.0,corte)
		vento_filtro2 = lerpf(vento_filtro2,vento_filtro,corte*1.6)
		var amostra = vento_filtro2*intensidade*rajada*3.2
		bloco[i] = Vector2(amostra,amostra*0.94)
	vento_reprodutor.push_buffer(bloco)

func sintetizar(nome:String,rng:RandomNumberGenerator)->AudioStreamWAV:
	const HZ = 11025
	var loop = nome in ["vento","grilos","uivo"]
	var dur = .38
	if loop:
		dur = 3
	elif nome in ["sino","portal","trombeta","rangido"]:
		dur = .96
	var num = roundi(HZ*dur)
	var bytes = PackedByteArray()
	bytes.resize(num*2)
	var filtrado = 0.0
	for i in num:
		var t = float(i)/HZ
		var w = TAU*t
		var n = rng.randf_range(-1,1)
		filtrado = lerpf(filtrado,n,.065)
		var v = 0.0
		match nome:
			"vento","uivo","grilos":
				v = filtrado*(.6+.3*sin(w/dur))
				if nome=="uivo":
					v += .19*sin(w*150+4*sin(w/dur))
				if nome=="grilos":
					v += .16*sin(w*2600)*pow(maxf(0,sin(w*8)),4)*maxf(0,sin(w*2))
			"sino","forja","portal":
				var f = 136.0
				if nome=="forja":
					f = 590
				if nome=="portal":
					f = 360+t*130
				v = (sin(w*f)+.42*sin(w*f*2.71)+.24*sin(w*f*4.13))*.48*exp(-4*t)
			"trombeta":
				v = .45*sin(w*(196+int(t>.4)*50))+.18*sin(w*392)
			"rangido":
				v = .34*sin(w*80+5*sin(w*23))+.35*filtrado
			"corte":
				v = n*.5*sin(PI*t/dur)+.13*sin(w*(890-t*800))
			"pedra","terra","impacto","batida":
				var f = 110.0
				if nome=="batida":
					f = 52
				if nome=="pedra":
					f = 242
				v = (.6*sin(w*f)+.6*n)*exp(-t*19)
			_:
				var id = nome.right(1).to_int()
				v = .42*sin(w*(54+id*19)+3*sin(w*(13+id*4)))+.23*n
		var env = minf(1,t*70)*minf(1,(dur-t)*13)
		bytes.encode_s16(i*2,clampi(roundi(v*env*27000),-32767,32767))
	var s = AudioStreamWAV.new()
	s.format = AudioStreamWAV.FORMAT_16_BITS
	s.mix_rate = HZ
	s.data = bytes
	if loop:
		s.loop_mode = AudioStreamWAV.LOOP_FORWARD
		s.loop_end = num
	return s

func tocar(nome:String):
	if DisplayServer.get_name()=="headless":
		return
	var canal:AudioStreamPlayer = canais[voz]
	voz = (voz+1)%canais.size()
	canal.stream = som_cache[nome]
	canal.play()

func _exit_tree():
	parar_audio()

func parar_audio():
	for canal in canais:
		if is_instance_valid(canal):
			canal.stop()
			canal.stream = null
	if is_instance_valid(trilha):
		trilha.stop()
		trilha.stream = null
	if is_instance_valid(vento_audio):
		vento_audio.stop()
	vento_reprodutor = null

# ---------------------------------------------------------------------------
# Salvamento
# ---------------------------------------------------------------------------

func salvar()->bool:
	var c = ConfigFile.new()
	var posicao = jogador.position
	if posicao.distance_to(Mundo.ARENA)<40:
		posicao = terra.pe(Mundo.ALTARES[2])+Vector3(0,.3,2.2)
	var dados = {
		"dia":dia,"madeira":madeira,"pedra":pedra,"vida":vida,"peste":peste,
		"p":posicao,"vigor":jogador.vigor,"espada":jogador.espada,
		"armadura":jogador.armadura,"runa":jogador.runa,"setor":terra.setor,
		"hp":terra.hp,"max":terra.max_hp,"cortes":terra.cortadas.keys(),
		"armadilhas":espinhos.keys(),"guardas":[],"moradores":[],"extras":[],
		"nivel":jogador.nivel,"cinzas":cinzas,"antidotos":antidotos,"agua":agua,
		"teresa":teresa_derrotada,"carcereiro":carcereiro_dia}
	for a in guardas:
		if not a.morto:
			dados.guardas.append(a.id)
	for a in moradores:
		dados.moradores.append([a.p,a.pv,a.distrito,a.trabalho,a.casa,a.s.visible,a.alvo,a.rota])
	for g in terra.portoes:
		dados.extras.append(g.extra)
	c.set_value("campanha","amanhecer",dados)
	if c.save(SAVE+".tmp")!=OK:
		notificar("Falha ao gravar o progresso.")
		return false
	var err = DirAccess.rename_absolute(ProjectSettings.globalize_path(SAVE+".tmp"),ProjectSettings.globalize_path(SAVE))
	if err!=OK:
		notificar("Falha ao gravar o progresso.")
	return err==OK

func continuar():
	var c = ConfigFile.new()
	if c.load(SAVE)!=OK:
		tela("inicial","Não foi possível ler o save")
		opcao("Jogar",iniciar)
		return
	var d = c.get_value("campanha","amanhecer",{})
	var campos = ["dia","setor","hp","max","moradores","p","extras","guardas","armadilhas",
		"cortes","madeira","pedra","vida","peste","espada","runa","armadura","vigor"]
	if not d is Dictionary or not d.has_all(campos):
		tela("inicial","Save incompatível")
		opcao("Jogar",iniciar)
		return
	ciclo_dn.iniciar_dia(d.dia)
	madeira = d.madeira
	pedra = d.pedra
	vida = d.vida
	peste = d.peste
	cinzas = d.get("cinzas",0)
	antidotos = d.get("antidotos",0)
	agua = d.get("agua",0)
	teresa_derrotada = d.get("teresa",false)
	carcereiro_dia = d.get("carcereiro",-1)
	for k in ["espada","armadura","runa","vigor"]:
		jogador.set(k,d[k])
	jogador.definir_nivel(d.get("nivel",0))
	jogador.lanterna.omni_range = 4.5+jogador.runa*1.5
	jogador.position = d.p
	for i in d.setor:
		terra.romper()
	terra.hp = d.hp
	terra.max_hp = d.max
	for i in 12:
		terra.portoes[i].extra = d.extras[i]
		terra.portoes[i].barricada.visible = d.extras[i]>0
	for k in d.cortes:
		terra.cortadas[k] = true
		if terra.arvores.has(k):
			var arv = terra.arvores[k]
			arv[0].set_instance_transform(arv[1],Transform3D(Basis.from_scale(Vector3.ONE*.001),arv[2]-Vector3.UP*60))
			terra.arvores.erase(k)
	for id in d.armadilhas:
		instalar(id)
	for id in d.guardas:
		recrutar(id)
	for i in mini(moradores.size(),d.moradores.size()):
		var a = moradores[i]
		var info = d.moradores[i]
		mover(a,info[0],0)
		a.pv = info[1]
		a.distrito = info[2]
		a.trabalho = info[3]
		a.casa = info[4]
		a.s.visible = info[5] and a.pv>0
		if a.pv<=0:
			a.morto = true
		a.alvo = info[6]
		a.rota = info[7]
	estado = "jogo"
	clima()
	aplicar_iluminacao(0.0)
	fechar()
