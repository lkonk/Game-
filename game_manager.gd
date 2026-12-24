# game_manager.gd
# A Cinza de Oakhaven - campanha de 13 dias, interface móvel, estruturas interativas,
# chefes, pós-processamento gótico e áudio procedural.
# Renderizador Mobile (Godot 4 / Xogot). Sem ternários de uma linha.
extends Node3D

const Mundo = preload("res://terreno_voxel.gd")
const Heroi = preload("res://jogador.gd")
const Rig = preload("res://rig_3d.gd")
const Interface = preload("res://ui/interface_gotica.gd")
const AtorScript = preload("res://entities/ator.gd")
const CombateAtorScript = preload("res://systems/combat/combate_ator.gd")
const EnemyStates = preload("res://entities/enemies/enemy_states.gd")
const EnemyAIDirectorScript = preload("res://ai/enemy_ai_director.gd")
const WaveSpawnerScript = preload("res://systems/wave_spawner.gd")
const ObjectPoolScript = preload("res://systems/object_pool.gd")
const PortaoEstadoScript = preload("res://base/portao_estado.gd")
const GateConfigScript = preload("res://data/gate_config.gd")
const GameStateScript = preload("res://core/game_state.gd")
const DayNightCycleScript = preload("res://core/day_night_cycle.gd")
const SAVE = "user://savegame.cfg"
const DISTRITOS = ["Vila Baixa","Praça Central","Cidadela"]
const CUSTO_NIVEL = [8,16,28]
const MAX_AGUA = 5
const VENTO_HZ = 22050.0

# Moradores da Vila Baixa: um modelo por morador (variante = índice em VISUAIS["Aldeão"]).
const NUMERO_MORADORES = 8
const ALTURA_MORADORES = [1.74,1.2,1.68,1.78,1.76,1.72,1.66,1.3]
const RECUO_GOLPE = 1.6
## Raio da hurtbox do Vigia (vigia_combate.tscn).
const RAIO_VIGIA:float = 0.35
## Rotação da câmara pelo analógico direito: equivale a arrastar o dedo a esta velocidade (px/s).
const CAMARA_ANALOGICO:float = 320.0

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
# Vida do Vigia: vive no HealthComponent dele; isto é só um atalho para menus, save e regras.
var vida:float:
	get:
		return jogador.combate.saude.hp
	set(valor):
		jogador.combate.saude.definir(valor)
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
var pool:ObjectPoolScript
var diretor:EnemyAIDirectorScript
var spawner:WaveSpawnerScript
var gate_cfg:GateConfigScript
var portoes_estado:Array = []
var inimigos = []
var chefes = []
var moradores = []
var guardas = []
var cadaveres = []
var brasas = []
var espinhos = {}
var braseiros = {}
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
	jogador.combate.atingido.connect(_ao_vigia_atingido)
	jogador.combate.saude.mudou.connect(_ao_mudar_vida)
	jogador.passo.connect(passada)
	terra.trava.connect(notificar.bind("Portão trancado: inimigos próximos!"))
	terra.som.connect(tocar)
	terra.zona.connect(mudar_zona)
	jogador.died.connect(func(): finalizar("O Vigia tombou. Oakhaven foi consumida pela peste."))
	pool = ObjectPoolScript.new(self)
	gate_cfg = load("res://data/gate_config.tres")
	diretor = EnemyAIDirectorScript.new(self)
	spawner = WaveSpawnerScript.new(criar_inimigo)
	ciclo_dn = DayNightCycleScript.new(estado_jogo)
	ciclo_dn.dusk_started.connect(_ao_comecar_crepusculo)
	ciclo_dn.night_started.connect(_ao_comecar_noite)
	ciclo_dn.night_ended.connect(_ao_fim_da_noite)
	EventBus.phase_changed.connect(_ao_mudar_fase)
	for i in 12:
		portoes_estado.append(PortaoEstadoScript.new(i,gate_cfg,terra.portoes[i]))
	preparar_audio()
	preparar_pos_processo()
	interface_jogo()
	for i in NUMERO_MORADORES:
		var casa:Vector3 = terra.casas[0][i%terra.casas[0].size()]
		var p = terra.pe(casa+Vector3(0,0,2+i%2))
		var a = ator("Aldeão",p,ALTURA_MORADORES[i],3,i,1.6)
		var trabalho = p
		if i<terra.pontos_npc[0].size():
			trabalho = terra.pontos_npc[0][i]
		a.casa = casa
		a.trabalho = trabalho
		a.pausa = randf()*2.0
		moradores.append(a)
	clima()
	menu = "titulo"
	ui.mostrar_titulo()
	orbitar_menu()

# ---------------------------------------------------------------------------
# Atores 2.5D
# ---------------------------------------------------------------------------

# Cria um personagem com o rig 2.5D partilhado (sombra + corpo deformável + espada opcional)
# e estado de animação próprio. A variante escolhe o modelo (e a espada, nos defensores).
# "s" é a raiz do rig, assente nos pés.
func ator(tipo:String,p:Vector3,h:float,pv:int,variante:=-1,vel_ref:=2.6) -> AtorScript:
	var v:int = variante
	if v < 0:
		v = randi()%8
	var chave:StringName = StringName("rig:%s:%d:%.2f" % [tipo,v,h])
	var rig:Node3D = pool.obter(chave,func(): return Rig.criar_rig(tipo,h,v))
	Rig.reiniciar_rig(rig)
	rig.position = p
	var a = AtorScript.new()
	a.tipo = tipo
	a.variante = v
	a.chave_pool = chave
	a.s = rig
	a.p = p
	a.h = h
	a.pv = pv
	a.pv_max = pv
	a.est = Rig.novo_estado(h,randf()*TAU,vel_ref)
	a.ctx = self
	return a

# Devolve o rig ao pool (ou liberta-o, no caso dos chefes, para largar o modelo em cache).
func liberar_ator(a) -> void:
	if a.s == null:
		return
	soltar_combate(a)
	var eh_chefe:bool = a.arq != null and a.arq.is_boss
	if eh_chefe:
		a.s.queue_free()
		Rig.liberar_folha(Rig.nome_folha(a.tipo,a.variante))
	else:
		pool.devolver(a.chave_pool,a.s)
	a.liberar()

# Liga ao inimigo a cena de combate do arquétipo, reutilizada pelo pool.
func ligar_combate(a) -> void:
	var cena:PackedScene = a.arq.combat_scene
	if cena == null:
		push_error("Arquétipo sem combat_scene: %s" % a.arq.archetype_id)
		return
	var combate:CombateAtorScript = pool.obter(StringName(cena.resource_path),_criar_combate.bind(cena))
	combate.position = a.p
	combate.ativar(a,float(a.pv_max))
	combate.hurtbox.definir_corpo(a.arq.body_radius,a.arq.height)
	a.combate = combate

func _criar_combate(cena:PackedScene) -> CombateAtorScript:
	var combate:CombateAtorScript = cena.instantiate()
	add_child(combate)
	combate.atingido.connect(_ao_inimigo_atingido)
	return combate

# Desliga os componentes e devolve-os ao pool; a vida final fica guardada no ator.
func soltar_combate(a) -> void:
	var combate:CombateAtorScript = a.combate
	if combate == null:
		return
	var pv_final:int = a.pv
	a.combate = null
	a.pv = pv_final
	combate.desativar()
	pool.devolver(StringName(a.arq.combat_scene.resource_path),combate)

func frente_camera()->Vector3:
	return -cam.global_basis.z

# Move um ator e anima-o (idle/move/run pela velocidade real; attack/hurt/dead pelos eventos).
# Move um ator e anima-o (idle/move/run pela velocidade real; attack/hurt/dead pelos eventos).
func mover(a,p:Vector3,dt:float):
	var dx:Vector3 = p-a.p
	a.p = p
	if a.combate != null:
		a.combate.position = p
	var plano = Vector3(dx.x,0,dx.z)
	if a.recuado:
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
		if a.arena:
			est.pes_alvo = Vector2.ZERO
		else:
			Rig.pes_no_terreno(est,p,cam.global_basis,terra)
		Rig.animar(a.s,est,p,dt,cam.global_basis,forca_vento)
		Rig.coletar_eventos(est)

func atacar_ator(a,duracao:float,alvo:Vector3):
	var olhar = Vector3(alvo.x-a.p.x,0,alvo.z-a.p.z)
	if olhar.length_squared()>0.0001:
		a.rumo = olhar.normalized()
	Rig.iniciar_acao(a.est,"attack",duracao)

# Derrota com animação (queda e dissolução); os moradores ficam ocultos em vez de libertados.
# Derrota com animação (queda e dissolução); os moradores ficam ocultos em vez de libertados.
func matar_ator(a,manter:bool):
	if a.morto:
		return
	a.morto = true
	a.pv = mini(a.pv,0)
	soltar_combate(a)
	Rig.iniciar_acao(a.est,"dead",1.6)
	a.morte_t = 1.6
	a.manter = manter
	if a.maquina != null:
		a.maquina.transicionar(&"morrer")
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
		var no:MeshInstance3D = pool.obter(&"brasa",criar_brasa)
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

func criar_brasa() -> MeshInstance3D:
	var no = MeshInstance3D.new()
	no.mesh = malha_brasa
	no.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return no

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
			EventBus.floating_text.emit(jogador.position+Vector3.UP*2.2,"+%d" % b.valor,Color("#ff9a3a"))
			pool.devolver(&"brasa",b.n)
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
			else:
				liberar_ator(a)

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
	return jogador.vida_maxima()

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
	contexto.pressed.connect(interagir)
	pular.pressed.connect(anoitecer)
	joystick(Vector2.ZERO)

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
	emitir_estado_ui()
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
	if e.is_action_pressed(&"interagir") and acao_contexto!="":
		get_viewport().set_input_as_handled()
		interagir()
		return
	if e.is_action_pressed(&"antidoto"):
		get_viewport().set_input_as_handled()
		tomar_antidoto()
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
	EventBus.notification.emit(t)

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
		var arq:Resource = WaveSpawnerScript.arquetipo(&"vampiro")
		var a = ator("Vampiro",Mundo.ARENA_CHEFE,arq.height,70,0,arq.speed)
		a.arq = arq
		a.arena = true
		a.recompensa = 30
		a.especial = 5.0
		a.estado_base = &"arena"
		ligar_combate(a)
		a.maquina = EnemyStates.criar_maquina(a)
		chefes.append(a)
		EventBus.announcement.emit("VAMPIRO ALADO",Color("#c0302a"),3.0)
	fechar()
	terra.atualizar(jogador.position,cam)

func sair_arena():
	var havia_chefe = not chefes.is_empty()
	for a in chefes:
		liberar_ator(a)
	chefes.clear()
	if havia_chefe:
		Rig.liberar_folha(Rig.nome_folha("Vampiro",0))

# Liberta o modelo de um chefe quando nenhum ator vivo o usa.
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
	EventBus.announcement.emit("CHAMA RESTAURADA",Color("#e2c27a"),3.0)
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
	var cura:int = 35
	if ervas > 0:
		ervas -= 1
		cura += gate_cfg.erva_cura_extra
	vida = minf(vida_maxima(),vida+cura)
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
	if ervas > 0:
		ervas -= 1
		antidotos += 1
		notificar("Antídoto destilado com erva: dois frascos.")
	else:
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

# Emite as mudanças para o HUD (que só reage a EventBus). Chamado a ~4 Hz e em eventos pontuais.
func atualizar_hud():
	var anterior:int = gate
	gate = perto_portao()
	if gate != anterior:
		EventBus.gate_focus_changed.emit(gate,gate >= 0)
	var texto:String = ""
	var acao:StringName = &""
	acao_contexto = ""
	if gate>=0:
		texto = "◆  Defesas do portão"
		acao_contexto = "portao"
		acao = &"portao"
	var tipo:String = zona_atual.get("tipo","")
	var textos = {"teleporte":"Usar teleporte","altar_cinzas":"Descansar no altar",
		"forja":"Usar forja","posto_medico":"Entrar na enfermaria","poco":"Usar o poço"}
	if textos.has(tipo):
		texto = "◆  "+textos[tipo]
		acao_contexto = tipo
		acao = StringName(tipo)
	if texto != prompt_emitido:
		prompt_emitido = texto
		EventBus.interaction_prompt.emit(texto,acao)
	emitir_chefe()
	EventBus.minimap_updated.emit(instantaneo_mapa())

var prompt_emitido:String = "?"
var chefe_emitido:String = "?"

# Barra de chefe: o chefe vivo mais próximo (a menos de 45 m) ou nenhum.
func emitir_chefe() -> void:
	var chefe = null
	var melhor:float = 45.0*45.0
	var candidatos:Array = chefes.duplicate()
	for e in inimigos:
		if e.arq.is_boss:
			candidatos.append(e)
	for e in candidatos:
		var d:float = e.p.distance_squared_to(jogador.position)
		if d<melhor and not e.morto:
			melhor = d
			chefe = e
	if chefe == null:
		if chefe_emitido != "":
			chefe_emitido = ""
			EventBus.boss_changed.emit(false,"",0,1)
		return
	var nomes = {"Lobisomem":"Lobisomem Negro","Vampiro":"Vampiro Alado"}
	var nome:String = nomes.get(chefe.tipo,chefe.tipo)
	chefe_emitido = nome
	EventBus.boss_changed.emit(true,nome,chefe.pv,chefe.pv_max)

func pontos_de(lista:Array) -> PackedVector2Array:
	var r:PackedVector2Array = PackedVector2Array()
	for a in lista:
		r.append(Vector2(a.p.x,a.p.z))
	return r

# Instantâneo para o Minimapa (posições em 2D, já recolhidas).
func instantaneo_mapa() -> Dictionary:
	var vivos:Array = moradores.filter(func(a): return a.pv>0)
	var defensores:Array = guardas.filter(func(a): return not a.morto)
	var tele:PackedVector2Array = PackedVector2Array()
	for item in terra.interativos.get("teleporte",[]):
		tele.append(Vector2(item.p.x,item.p.z))
	var altares:PackedVector2Array = PackedVector2Array()
	for item in terra.interativos.get("altar_cinzas",[]):
		altares.append(Vector2(item.p.x,item.p.z))
	var raios:Array = []
	for i in 3:
		raios.append(Mundo.R[i])
	return {"jogador":jogador.position,"orbita":jogador.orbita,"setor":terra.setor,"raios":raios,
		"moradores":pontos_de(vivos),"inimigos":pontos_de(inimigos),"chefes":pontos_de(chefes),
		"defensores":pontos_de(defensores),"teleportes":tele,"altares":altares}

# Estado dos portões para a faixa do HUD: [hp, hp_max, corrupção 0..1, barricada, bits de melhorias].
func estados_portoes_ui() -> Array:
	var r:Array = []
	for g in portoes_estado:
		var bits:int = 0
		if g.espinhos:
			bits |= 2
		if g.trave:
			bits |= 4
		if g.braseiro:
			bits |= 8
		r.append([g.hp,g.hp_max,g.cinza/maxf(gate_cfg.corrupcao_max,0.001),g.barricada,bits])
	return r

# Reenvia todo o estado ao HUD (início de jogo, carregamento, reinício de anel).
func emitir_estado_ui() -> void:
	vida = vida
	EventBus.player_vigor_changed.emit(jogador.vigor)
	EventBus.plague_changed.emit(peste)
	EventBus.equipment_changed.emit(&"espada",jogador.espada)
	EventBus.equipment_changed.emit(&"armadura",jogador.armadura)
	EventBus.equipment_changed.emit(&"runa",jogador.runa)
	for par in [[&"madeira",madeira],[&"pedra",pedra],[&"ervas",ervas],[&"cinzas",cinzas],
			[&"antidotos",antidotos],[&"agua",agua]]:
		EventBus.resource_changed.emit(par[0],par[1],0)
	EventBus.gates_reset.emit(estados_portoes_ui())
	EventBus.ring_changed.emit(mini(2,terra.setor))
	EventBus.phase_changed.emit(estado_jogo.phase,dia)
	prompt_emitido = "?"
	chefe_emitido = "?"
	gate = -2
	atualizar_hud()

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
				abrir_menu_portao()

func comprar(item:String,m:int,p:int):
	fechar()
	if madeira<m or pedra<p:
		notificar("Faltam materiais.")
		return
	var chave = {"Espada":"espada","Armadura":"armadura","Lanterna":"runa"}[item]
	if jogador.get(chave)>=3:
		notificar("Melhoria máxima.")
		return
	jogador.set(chave,jogador.get(chave)+1)
	EventBus.equipment_changed.emit(StringName(chave),jogador.get(chave))
	if item=="Armadura":
		vida += 25
	jogador.lanterna.omni_range = 4.5+jogador.runa*1.5
	tocar("forja")
	madeira -= m
	pedra -= p
	atualizar_hud()

# --- Portões: menu de defesas, custos (data/gate_config.tres) e melhorias ---
const ITENS_PORTAO = ["Reparar","Reforçar","Barricada","Espinhos","Trave","Braseiro","Purificar","Defensor"]

func custo_portao(item:String) -> Dictionary:
	match item:
		"Reparar":
			return {"madeira":gate_cfg.reparo_madeira}
		"Reforçar":
			return {"madeira":gate_cfg.reforco_madeira,"pedra":gate_cfg.reforco_pedra}
		"Barricada":
			return {"madeira":gate_cfg.barricada_madeira,"pedra":gate_cfg.barricada_pedra}
		"Espinhos":
			return {"madeira":gate_cfg.espinhos_madeira,"pedra":gate_cfg.espinhos_pedra}
		"Trave":
			return {"madeira":gate_cfg.trave_madeira,"pedra":gate_cfg.trave_pedra}
		"Braseiro":
			return {"madeira":gate_cfg.braseiro_madeira,"cinzas":gate_cfg.braseiro_cinzas}
		"Purificar":
			return {"agua":gate_cfg.purificar_agua}
		"Defensor":
			return {"madeira":gate_cfg.defensor_madeira,"pedra":gate_cfg.defensor_pedra}
	return {}

func texto_custo(custo:Dictionary) -> String:
	var partes:Array = []
	for recurso in custo:
		partes.append("%d %s" % [custo[recurso],recurso])
	return " + ".join(partes)

func pode_pagar(custo:Dictionary) -> bool:
	for recurso in custo:
		if int(get(recurso)) < int(custo[recurso]):
			return false
	return true

func pagar(custo:Dictionary) -> void:
	for recurso in custo:
		set(recurso,int(get(recurso))-int(custo[recurso]))

func descricao_portao(item:String,g) -> String:
	match item:
		"Reparar":
			return "Recupera %d de vida do portão (eficácia %d%% por causa da cinza corrompida)." % [gate_cfg.reparo_hp,roundi(g.eficacia_reparo()*100.0)]
		"Reforçar":
			return "Aumenta em %d a vida máxima e atual do portão." % gate_cfg.reforco_hp
		"Barricada":
			return "Uma barricada de %d pontos absorve os golpes antes do portão." % gate_cfg.barricada_hp
		"Espinhos":
			return "Estacas à frente do portão ferem quem se aproxima."
		"Trave":
			return "Trave de ferro: o portão sofre %d%% menos dano por golpe." % roundi(gate_cfg.trave_reducao_dano*100.0)
		"Braseiro":
			return "Braseiro protetor: queima os inimigos junto ao portão e afasta a peste."
		"Purificar":
			return "Só de dia: lava a cinza corrompida e devolve eficácia à reparação."
		"Defensor":
			return "Recruta um defensor do reino (máximo %d)." % gate_cfg.max_defensores
	return ""

func abrir_menu_portao() -> void:
	var g = portao_estado(gate)
	if g == null:
		return
	var nomes_condicao = ["íntegro","danificado","CRÍTICO"]
	var resumo:String = "%s · Vida %d/%d · Cinza %d%%" % [nomes_condicao[g.condicao()],g.hp,g.hp_max,roundi(g.cinza)]
	tela("defesa","Portão · "+DISTRITOS[g.setor],resumo)
	for item in ITENS_PORTAO:
		var custo:Dictionary = custo_portao(item)
		opcao("%s · %s" % [item,texto_custo(custo)],comprar_portao.bind(item),descricao_portao(item,g))
	opcao("Voltar",fechar)

func comprar_portao(item:String) -> void:
	var id_portao:int = gate
	fechar()
	var g = portao_estado(id_portao)
	if g == null:
		return
	var custo:Dictionary = custo_portao(item)
	match item:
		"Reparar":
			if g.hp >= g.hp_max:
				notificar("O portão está íntegro.")
				return
		"Barricada":
			if g.barricada > 0:
				notificar("Barricada já instalada.")
				return
		"Espinhos":
			if g.espinhos:
				notificar("Estacas já instaladas.")
				return
		"Trave":
			if g.trave:
				notificar("Trave já instalada.")
				return
		"Braseiro":
			if g.braseiro:
				notificar("Braseiro já aceso.")
				return
		"Purificar":
			if noite:
				notificar("A água só purifica à luz do dia.")
				return
			if g.cinza <= 0.5:
				notificar("Este portão não tem cinza corrompida.")
				return
		"Defensor":
			if vivos(guardas) >= gate_cfg.max_defensores:
				notificar("Os %d defensores já estão de guarda." % gate_cfg.max_defensores)
				return
	if not pode_pagar(custo):
		notificar("Faltam materiais.")
		return
	pagar(custo)
	match item:
		"Reparar":
			var feito:int = g.reparar()
			notificar("Portão reparado: +%d de vida." % feito)
		"Reforçar":
			g.reforcar()
		"Barricada":
			g.instalar_barricada()
			g.d.barricada.show()
		"Espinhos":
			g.instalar_espinhos()
			instalar(g.id)
		"Trave":
			g.instalar_trave()
		"Braseiro":
			g.instalar_braseiro()
			instalar_braseiro(g.id)
		"Purificar":
			g.purificar()
			notificar("A água leva parte da cinza corrompida.")
		"Defensor":
			recrutar(g.id)
	atualizar_hud()

# Vida do portão mais fraco do anel (para o resumo da interface).
func hp_setor(setor:int) -> Vector2i:
	var pior = null
	for g in portoes_estado:
		if g.setor == setor and (pior == null or g.fracao() < pior.fracao()):
			pior = g
	if pior == null:
		return Vector2i.ZERO
	return Vector2i(pior.hp,pior.hp_max)

# Braseiro visual: bacia escura com chama e luz, ao lado do portão.
func instalar_braseiro(id:int) -> void:
	var g = terra.portoes[id]
	var lateral:Vector3 = Vector3(g.n.z,0,-g.n.x)
	var base:Vector3 = terra.pe(g.p+g.n*2.2+lateral*3.4)
	var bacia = MeshInstance3D.new()
	var cilindro = CylinderMesh.new()
	cilindro.top_radius = 0.5
	cilindro.bottom_radius = 0.28
	cilindro.height = 0.55
	cilindro.radial_segments = 8
	var mat = StandardMaterial3D.new()
	mat.albedo_color = Color("#1e1a17")
	mat.roughness = 0.9
	cilindro.material = mat
	bacia.mesh = cilindro
	bacia.position = base+Vector3.UP*0.9
	bacia.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(bacia)
	var pe_braseiro = MeshInstance3D.new()
	var haste = CylinderMesh.new()
	haste.top_radius = 0.07
	haste.bottom_radius = 0.1
	haste.height = 0.65
	haste.radial_segments = 5
	haste.material = mat
	pe_braseiro.mesh = haste
	pe_braseiro.position = base+Vector3.UP*0.33
	pe_braseiro.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(pe_braseiro)
	var chama = OmniLight3D.new()
	chama.light_color = Color("#ff7a2a")
	chama.light_energy = 1.4
	chama.omni_range = 7.0
	chama.shadow_enabled = false
	chama.position = base+Vector3.UP*1.4
	add_child(chama)
	braseiros[id] = [bacia,pe_braseiro,chama]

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
	var a = ator("Guarda",posto,1.85,vida_guarda(),v,2.4)
	a.portao = id
	a.lateral = lateral
	a.t = randf()*6.0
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
# Multiplicadores do dia vêm do DayConfig; os valores base, do EnemyArchetype (data/).
func hp_inimigo(arq:Resource) -> int:
	return maxi(1,roundi(float(arq.max_hp)*ciclo_dn.config.hp_mult))

func dano_inimigo(a) -> float:
	return a.arq.damage*ciclo_dn.config.damage_mult

func infeccao_inimigo(a) -> float:
	return a.arq.infection*ciclo_dn.config.infection_mult

func velocidade_inimigo(a) -> float:
	return a.arq.speed*ciclo_dn.config.speed_mult

# Cria um inimigo do arquétipo na face dada (chamado pelo WaveSpawner). Devolve o Ator.
func criar_inimigo(arq:Resource,face:int) -> AtorScript:
	var n:Vector3 = Mundo.N[face]
	var p:Vector3 = terra.pe(n*(135+randf_range(0,8))+Vector3(n.z,0,-n.x)*randf_range(-3,3))
	var a = ator(arq.visual,p,arq.height,hp_inimigo(arq),randi()%2,arq.speed*ciclo_dn.config.speed_mult)
	a.arq = arq
	a.face = face
	if arq.is_flanker:
		a.estado_base = &"flanquear"
		a.p = terra.pe(p)+Vector3.UP*0.8
	ligar_combate(a)
	a.maquina = EnemyStates.criar_maquina(a)
	inimigos.append(a)
	diretor.decidir(a)
	return a

# Contrato com os estados dos inimigos e com o diretor de IA ----------------------------------

func portao_estado(id:int):
	if id < 0 or id >= portoes_estado.size():
		return null
	return portoes_estado[id]

# O Vigia está fora das muralhas do anel que o inimigo está a atacar (pode ser golpeado).
func vigia_exposto(_a) -> bool:
	if terra.setor > 2:
		return false
	var jp:Vector3 = jogador.position
	return maxf(absf(jp.x),absf(jp.z)) > Mundo.R[terra.setor]+0.5

func livre_para_inimigo(q:Vector3) -> bool:
	var celula:Vector2i = terra.cel(q)
	return terra.livre(q) and terra.nav.is_in_boundsv(celula) and not terra.nav.is_point_solid(celula)

func arena_centro() -> Vector3:
	return Mundo.ARENA

func guarda_proximo(p:Vector3,raio:float):
	var melhor = null
	var limite:float = raio*raio
	for g in guardas:
		if g.morto:
			continue
		var d:float = p.distance_squared_to(g.p)
		if d < limite:
			limite = d
			melhor = g
	return melhor

# Dano de um inimigo a um portão; devolve true se o portão caiu e o anel foi rompido.
func dano_portao(a) -> void:
	var g = portao_estado(a.gate_id)
	if g == null or g.esta_destruido():
		return
	var estava_critico:bool = g.condicao() == PortaoEstadoScript.Condicao.CRITICO
	var caiu:bool = g.receber_dano(a.arq.gate_damage,a.arq.ash_corruption_power)
	if jogador.position.distance_to(g.d.p) < 26.0:
		tocar("batida")
	if not estava_critico and g.condicao() == PortaoEstadoScript.Condicao.CRITICO:
		tocar("trombeta")
		notificar("O portão está em estado crítico!")
	if caiu:
		romper_anel()

func romper_anel() -> void:
	terra.romper()
	EventBus.ring_changed.emit(mini(2,terra.setor))
	for e in inimigos:
		e.rota = PackedVector2Array()
		e.passo = 0
	if terra.setor == 3:
		finalizar("A Cidadela caiu.")
	else:
		notificar("Muralha rompida! Recuem para "+DISTRITOS[terra.setor])

func aplicar_espinhos(a) -> void:
	if a.espinho > 0.0 or a.arq.is_flanker:
		return
	var g = portao_estado(a.gate_id)
	if g == null or not g.espinhos or not espinhos.has(g.id):
		return
	if a.p.distance_to(espinhos[g.id].position) < 4.5:
		a.espinho = 1.3
		ferir(a,gate_cfg.espinhos_dano)

# Braseiro protetor: queima os inimigos junto ao portão a cada braseiro_intervalo.
func aplicar_braseiros(dt:float) -> void:
	for g in portoes_estado:
		if not g.braseiro or g.setor != terra.setor:
			continue
		g.relogio_braseiro -= dt
		if g.relogio_braseiro > 0.0:
			continue
		g.relogio_braseiro = gate_cfg.braseiro_intervalo
		for e in inimigos.duplicate():
			if e.morto or e.arq.is_flanker:
				continue
			if e.distancia_plana(g.d.p) < gate_cfg.braseiro_raio:
				ferir(e,gate_cfg.braseiro_dano)

func recompensa(a) -> int:
	return a.recompensa

func ferir(a,dano:int):
	if a.morto:
		return
	a.pv -= dano
	reagir_a_dano(a,dano)

# O HurtboxComponent já descontou a vida; aqui ficam só as consequências do golpe do Vigia.
func _ao_inimigo_atingido(a:AtorScript,golpe:Golpe,dano:float) -> void:
	reagir_a_dano(a,roundi(dano))
	if not a.morto:
		var d:Vector3 = a.p-golpe.origem
		empurrar(a,Vector3(d.x,0,d.z).normalized())

# Consequências de um dano já aplicado: aviso à interface, morte, recompensa ou animação de dor.
func reagir_a_dano(a,dano:int) -> void:
	a.flash = .18
	EventBus.enemy_damaged.emit(a.s,a.id,maxi(a.pv,0),a.pv_max,dano)
	if a.pv<=0:
		soltar_brasas(a.p,recompensa(a),not a.arena)
		if a.arena:
			chefes.erase(a)
			teresa_derrotada = true
			vida = vida_maxima()
			tocar("sino")
			EventBus.announcement.emit("INIMIGO ABATIDO",Color("#e2c27a"),3.0)
			notificar("O Vampiro Alado desfaz-se em cinzas. +%d cinzas." % recompensa(a))
		else:
			inimigos.erase(a)
			diretor.remover(a)
			spawner.inimigo_morreu(a.id)
			if a.arq.is_boss:
				EventBus.announcement.emit("INIMIGO ABATIDO",Color("#e2c27a"),3.0)
				notificar("%s tombou! +%d cinzas." % [a.tipo,recompensa(a)])
				if a.arq.is_flanker:
					teresa_derrotada = true
		EventBus.enemy_died.emit(a.id,a.p)
		matar_ator(a,false)
	else:
		Rig.iniciar_acao(a.est,"hurt",0.3)

func golpear():
	tocar("corte")
	var atingiu:bool = jogador.golpear_alvos()>0
	if atingiu:
		tocar("impacto")
	else:
		match terra.colher(jogador.position+jogador.rumo*.7):
			1:
				var ganho_madeira:int = maxi(1,roundi(3.0*ciclo_dn.config.resource_yield_mult*multiplicador_colheita()))
				madeira += ganho_madeira
				EventBus.floating_text.emit(jogador.position+Vector3.UP*2.2,"+%d" % ganho_madeira,Color("#c9a26a"))
				procurar_erva()
			2:
				var ganho_pedra:int = maxi(1,roundi(2.0*ciclo_dn.config.resource_yield_mult*multiplicador_colheita()))
				pedra += ganho_pedra
				EventBus.floating_text.emit(jogador.position+Vector3.UP*2.2,"+%d" % ganho_pedra,Color("#a8a39a"))

# Distância do Vigia à muralha do anel ativo (negativa dentro das muralhas).
func distancia_fora_das_muralhas() -> float:
	if terra.setor > 2:
		return -1.0
	var jp:Vector3 = jogador.position
	return maxf(absf(jp.x),absf(jp.z))-Mundo.R[terra.setor]

# Risco-recompensa: 1x dentro, 2x fora das muralhas, 3x na floresta profunda.
func multiplicador_colheita() -> float:
	var d:float = distancia_fora_das_muralhas()
	if d > gate_cfg.floresta_funda_distancia:
		return gate_cfg.colheita_mult_funda
	if d > 0.0:
		return gate_cfg.colheita_mult_fora
	return 1.0

# Ervas raras só crescem fora das muralhas.
func procurar_erva() -> void:
	var d:float = distancia_fora_das_muralhas()
	var chance:float = 0.0
	if d > gate_cfg.floresta_funda_distancia:
		chance = gate_cfg.erva_chance_funda
	elif d > 0.0:
		chance = gate_cfg.erva_chance_fora
	if chance > 0.0 and randf() < chance:
		ervas += 1
		EventBus.floating_text.emit(jogador.position+Vector3.UP*2.8,"+1 erva",Color("#8fb36a"))

# Recuo claro ao ser atingido: empurra, interrompe o ataque em preparo e atordoa brevemente.
func empurrar(a,direcao:Vector3):
	if direcao.length_squared()<0.001:
		return
	# O recuo não deve virar o personagem de costas nem contar como corrida.
	a.recuado = true
	if a.arena:
		var alvo = a.p+direcao*RECUO_GOLPE*0.4
		alvo.x = clampf(alvo.x,Mundo.ARENA.x-15,Mundo.ARENA.x+15)
		alvo.z = clampf(alvo.z,Mundo.ARENA.z-15,Mundo.ARENA.z+15)
		a.p = alvo
		return
	if a.maquina != null:
		a.maquina.transicionar(&"atordoado")
	var distancia = RECUO_GOLPE
	if a.arq.is_boss:
		distancia = RECUO_GOLPE*0.35
	for tentativa in 3:
		var q = terra.pe(a.p+direcao*distancia)
		if a.arq.is_flanker or livre_para_inimigo(q):
			if a.arq.is_flanker:
				q.y += 0.8
			a.p = q
			a.rota = PackedVector2Array()
			a.passo = 0
			return
		distancia *= 0.5

# Golpe de um inimigo com componentes: o HitboxComponent decide se o Vigia está ao alcance.
func golpe_inimigo(a) -> int:
	return golpe_em_alcance(a,a.arq.attack_range+0.5,dano_inimigo(a),infeccao_inimigo(a))

# O alcance é de centro a centro; o cilindro desconta o raio do corpo do Vigia.
func golpe_em_alcance(a,alcance:float,dano:float,infeccao:float) -> int:
	if a.combate == null:
		return 0
	a.combate.hitbox.definir_alcance(alcance-RAIO_VIGIA)
	return a.combate.hitbox.golpear(Golpe.new(dano,a.p,a.rumo,infeccao))

func _ao_vigia_atingido(_vigia:Object,golpe:Golpe,_dano:float) -> void:
	peste = minf(100,peste+golpe.infeccao)
	jogador.receber_golpe(golpe.origem,4.5)

func _ao_mudar_vida(hp:float,hp_max:float) -> void:
	EventBus.player_hp_changed.emit(hp,hp_max)

# Defensor ferido: flash, recuo curto e, sem vida, queda animada.
func dano_guarda(g,dano:float,origem:Vector3):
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

# Passo de simulação de todos os inimigos: o diretor decide em lote, cada estado executa.
func inimigos_tick(dt:float):
	diretor.tick(dt)
	var jp:Vector3 = jogador.position
	for a in inimigos.duplicate():
		if a.morto:
			continue
		a.cd = maxf(0,a.cd-dt)
		a.espinho = maxf(0,a.espinho-dt)
		if not a.rosnou and a.distancia_plana(jp) < 12.0:
			tocar(String(a.arq.rosnar))
			a.rosnou = true
		a.maquina.physics_update(dt)
		if estado=="fim":
			return
		aplicar_espinhos(a)
	for a in chefes.duplicate():
		if a.morto:
			continue
		a.cd = maxf(0,a.cd-dt)
		a.maquina.physics_update(dt)
	aplicar_braseiros(dt)

func moradores_tick(dt:float):
	for i in moradores.size():
		var a = moradores[i]
		if a.pv<=0 or a.morto:
			continue
		# Reação a ameaças: com um inimigo a menos de 7 m, corre para a porta mais próxima.
		if a.tarefa!="fuga" and a.tarefa!="casa" and a.s.visible:
			for e in inimigos:
				if not e.morto and a.p.distance_squared_to(e.p)<49.0:
					a.tarefa = "entrega"
					a.rota = PackedVector2Array()
					break
		var j:int = terra.setor
		if a.distrito!=j:
			a.distrito = j
			var casa:Vector3 = terra.casas[j][i%terra.casas[j].size()]
			a.trabalho = terra.pe(casa+Vector3(0,0,2.5))
			if i<terra.pontos_npc[j].size():
				a.trabalho = terra.pontos_npc[j][i]
			a.tarefa = "fuga"
			a.s.show()
			var r:float = Mundo.R[j]
			a.rota = terra.caminho(a.p,terra.pe(Vector3(10,0,r+3)))
			a.rota.append(Vector2(10,r-3))
			a.rota.append_array(terra.caminho(terra.pe(Vector3(10,0,r-3)),a.trabalho))
		if a.rota.is_empty() and a.tarefa=="fuga":
			a.tarefa = ""
		if a.tarefa!="fuga":
			var tarefa = "trabalho"
			if noite or a.tarefa=="entrega":
				tarefa = "casa"
			if not noite and a.tarefa=="casa" and a.s.visible:
				tarefa = "casa"
			if tarefa!=a.tarefa:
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
				a.tarefa = tarefa
		if not a.rota.is_empty():
			var q:Vector2 = a.rota[0]
			var p = terra.pe(Vector3(q.x,0,q.y))
			var vel = 1.7
			if a.tarefa=="fuga":
				vel = 5.2
			elif a.tarefa=="entrega" or noite:
				vel = 3.4
			var t:Vector3 = a.p.move_toward(p,vel*dt)
			var r:float = Mundo.R[j]
			if a.tarefa=="fuga" and absf(t.x-10)<1.2 and absf(t.z-r)<16:
				var v = Vector2(a.p.x,a.p.z).move_toward(q,vel*dt)
				t = terra.pe(Vector3(v.x,0,v.y))
			# Sobre as escadarias de muralha os moradores pisam os degraus.
			var degrau = terra.altura_escada(t.x,t.z)
			if degrau>t.y:
				t.y = degrau
			mover(a,t,dt)
			if Vector2(t.x,t.z).distance_to(q)<.09:
				a.rota.remove_at(0)
		elif a.tarefa=="casa" and a.p.distance_to(a.casa)<1.4:
			if noite:
				a.s.hide()
			else:
				if i%2==0:
					madeira += maxi(1,roundi(ciclo_dn.config.resource_yield_mult))
				else:
					pedra += maxi(1,roundi(ciclo_dn.config.resource_yield_mult))
				a.tarefa = ""
		elif a.tarefa=="trabalho":
			a.espera += dt
			vida_de_morador(a,dt)
			if a.espera>=6:
				a.espera = 0
				a.tarefa = "entrega"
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
func vida_de_morador(a,dt:float):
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
# Defensores aliados: patrulham atrás do portão do setor atual, enfrentam inimigos ao alcance
# com a espada (preparo, golpe e recuo) e recuam para o posto quando não há ameaça.
func defesa_tick(dt:float):
	for a in guardas:
		if a.morto:
			continue
		var id:int = mini(maxi(terra.setor*4+a.portao%4,a.portao),11)
		var g = terra.portoes[id]
		var posto = posto_guarda(id,a.lateral)
		a.t += dt
		a.cd = maxf(0,a.cd-dt)
		if a.golpe_t>=0:
			a.golpe_t -= dt
			if a.golpe_t<0:
				var alvo_golpe = a.alvo_inimigo
				if alvo_golpe != null and not alvo_golpe.morto and a.p.distance_to(alvo_golpe.p)<2.6:
					tocar("corte")
					ferir(alvo_golpe,2+floori(dia/5.0))
					if not alvo_golpe.morto:
						empurrar(alvo_golpe,Vector3(alvo_golpe.p.x-a.p.x,0,alvo_golpe.p.z-a.p.z).normalized())
		if Rig.em_acao(a.est):
			mover(a,a.p,dt)
			continue
		var alvo = null
		var limite = 49.0
		for e in inimigos:
			if e.morto:
				continue
			var d = a.p.distance_squared_to(e.p)
			if d<limite and e.p.distance_to(posto)<10.0:
				limite = d
				alvo = e
		var nova:Vector3 = a.p
		if alvo != null:
			var distancia = a.p.distance_to(alvo.p)
			if distancia>1.8:
				var passo = a.p.move_toward(alvo.p,3.2*dt)
				if passo.distance_to(posto)<4.5:
					nova = terra.pe(passo)
			elif a.cd<=0:
				a.cd = 1.15
				a.alvo_inimigo = alvo
				a.golpe_t = 0.6*0.35
				atacar_ator(a,0.6,alvo.p)
		else:
			var ronda = posto+Vector3(g.n.z,0,-g.n.x)*sin(a.t*0.33)*2.2
			if a.p.distance_to(ronda)>0.3:
				nova = terra.pe(a.p.move_toward(ronda,1.1*dt))
		mover(a,nova,dt)
		if nova==a.p and alvo == null and a.p.distance_to(posto)<2.6:
			a.rumo = g.n

func proximo(p:Vector3,dist:float):
	var alvo = null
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
	EventBus.announcement.emit("O CREPÚSCULO CHEGA",Color("#c9b98f"),2.5)
	notificar("Volte para as muralhas antes que anoiteça.")

func _ao_comecar_noite(_dia_atual:int,lua_de_sangue:bool):
	tocar("sino")
	EventBus.announcement.emit("A NOITE CAI",Color("#c9b98f"),3.0)
	if lua_de_sangue:
		EventBus.announcement.emit("LUA DE SANGUE",Color("#c0302a"),3.5)
		notificar("Lua de Sangue: o Lobisomem Negro uiva às portas e o Vampiro Alado voa à volta das defesas!")
	tocar("trombeta")
	spawner.iniciar_noite(ciclo_dn.config,inimigos.size())
	if distancia_fora_das_muralhas() > 0.0:
		emboscar_vigia()

# O Vigia ficou fora das muralhas ao cair a noite: inimigos nascem em círculo à sua volta.
func emboscar_vigia() -> void:
	var arq:Resource = WaveSpawnerScript.arquetipo(StringName(gate_cfg.emboscada_arquetipo))
	if arq == null:
		return
	notificar("Emboscada! Corra para as muralhas!")
	for i in gate_cfg.emboscada_inimigos:
		var angulo:float = TAU*float(i)/float(gate_cfg.emboscada_inimigos)+randf()*0.5
		var q:Vector3 = jogador.position+Vector3(cos(angulo),0,sin(angulo))*gate_cfg.emboscada_distancia
		var a = criar_inimigo(arq,randi()%4)
		a.emboscada = true
		mover(a,terra.pe(q),0.0)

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
	EventBus.announcement.emit("AMANHECER  ·  DIA %d" % dia,Color("#e2c27a"),3.0)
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
	EventBus.announcement.emit(titulo,cor,3.2)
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
			if a.s != null and is_instance_valid(a.s):
				a.s.queue_free()
			a.liberar()
		lista_atores.clear()
	for id in espinhos:
		if is_instance_valid(espinhos[id]):
			espinhos[id].queue_free()
	espinhos.clear()
	for id in braseiros:
		for no in braseiros[id]:
			if is_instance_valid(no):
				no.queue_free()
	braseiros.clear()
	for b in brasas:
		if is_instance_valid(b.n):
			b.n.queue_free()
	brasas.clear()
	pool.esvaziar()
	for g in portoes_estado:
		g.limpar_slots()
	for nome in Rig.MODELOS.get("Vampiro",[]):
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
	var olhar:float = Input.get_axis(&"camera_esquerda",&"camera_direita")
	if olhar!=0.0:
		girar(olhar*CAMARA_ANALOGICO*dt)
	camera_jogo(1-exp(-13*dt))
	terra.mover_portoes(jogador.position,inimigos,dt)
	inimigos_tick(dt)
	if estado=="fim":
		return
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
		spawner.tick(dt,inimigos.size())
	particulas.position = jogador.position+Vector3.UP*3
	if tick<=0:
		tick = .25
		terra.atualizar(jogador.position,cam)
		ambiente.fog_height = jogador.position.y-3
		atualizar_vento_global()
		var a = proximo(jogador.position,999)
		if not chefes.is_empty():
			a = chefes[0]
		if a == null:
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
		"dia":dia,"madeira":madeira,"pedra":pedra,"ervas":ervas,"vida":vida,"peste":peste,
		"p":posicao,"vigor":jogador.vigor,"espada":jogador.espada,
		"armadura":jogador.armadura,"runa":jogador.runa,"setor":terra.setor,
		"cortes":terra.cortadas.keys(),"guardas":[],"moradores":[],"gates":[],
		"nivel":jogador.nivel,"cinzas":cinzas,"antidotos":antidotos,"agua":agua,
		"teresa":teresa_derrotada}
	for a in guardas:
		if not a.morto:
			dados.guardas.append(a.portao)
	for a in moradores:
		dados.moradores.append([a.p,a.pv,a.distrito,a.trabalho,a.casa,a.s.visible,a.tarefa,a.rota])
	for g in portoes_estado:
		dados.gates.append([g.hp,g.hp_max,g.barricada,g.espinhos,g.braseiro,g.trave,g.cinza])
	c.set_value("campanha","amanhecer",dados)
	if c.save(SAVE+".tmp")!=OK:
		notificar("Falha ao gravar o progresso.")
		return false
	var err = DirAccess.rename_absolute(ProjectSettings.globalize_path(SAVE+".tmp"),ProjectSettings.globalize_path(SAVE))
	if err!=OK:
		notificar("Falha ao gravar o progresso.")
	return err==OK

# Restaura um portão a partir do save novo (lista) ou do formato antigo (vida por anel).
func restaurar_portoes(d:Dictionary):
	if d.has("gates") and d.gates.size() == 12:
		for i in 12:
			var info:Array = d.gates[i]
			var g = portoes_estado[i]
			g.hp = int(info[0])
			g.hp_max = int(info[1])
			g.barricada = int(info[2])
			g.espinhos = bool(info[3])
			g.braseiro = bool(info[4])
			g.trave = bool(info[5])
			g.cinza = float(info[6])
	elif d.has("hp") and d.has("max"):
		for i in 12:
			var anel:int = int(i/4.0)
			if anel < d.hp.size():
				portoes_estado[i].hp = int(d.hp[anel])
				portoes_estado[i].hp_max = int(d.max[anel])
		if d.has("extras"):
			for i in mini(12,d.extras.size()):
				portoes_estado[i].barricada = int(d.extras[i])
		if d.has("armadilhas"):
			for id in d.armadilhas:
				portoes_estado[int(id)].espinhos = true
	for i in 12:
		var g = portoes_estado[i]
		g.d.barricada.visible = g.barricada > 0
		if g.espinhos:
			instalar(i)
		if g.braseiro:
			instalar_braseiro(i)

func continuar():
	var c = ConfigFile.new()
	if c.load(SAVE)!=OK:
		tela("inicial","Não foi possível ler o save")
		opcao("Jogar",iniciar)
		return
	var d = c.get_value("campanha","amanhecer",{})
	var campos = ["dia","setor","moradores","p","guardas","cortes","madeira","pedra","vida","peste",
		"espada","runa","armadura","vigor"]
	if not d is Dictionary or not d.has_all(campos) or not (d.has("gates") or d.has("hp")):
		tela("inicial","Save incompatível")
		opcao("Jogar",iniciar)
		return
	ciclo_dn.iniciar_dia(d.dia)
	madeira = d.madeira
	pedra = d.pedra
	ervas = d.get("ervas",0)
	peste = d.peste
	cinzas = d.get("cinzas",0)
	antidotos = d.get("antidotos",0)
	agua = d.get("agua",0)
	teresa_derrotada = d.get("teresa",false)
	for k in ["espada","armadura","runa","vigor"]:
		jogador.set(k,d[k])
	jogador.definir_nivel(d.get("nivel",0))
	# Depois da armadura e da consagração, que definem a vida máxima.
	vida = d.vida
	jogador.lanterna.omni_range = 4.5+jogador.runa*1.5
	jogador.position = d.p
	for i in d.setor:
		terra.romper()
	restaurar_portoes(d)
	for k in d.cortes:
		terra.cortadas[k] = true
		if terra.arvores.has(k):
			var arv = terra.arvores[k]
			arv[0].set_instance_transform(arv[1],Transform3D(Basis.from_scale(Vector3.ONE*.001),arv[2]-Vector3.UP*60))
			terra.arvores.erase(k)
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
		a.tarefa = info[6]
		a.rota = info[7]
	estado = "jogo"
	clima()
	aplicar_iluminacao(0.0)
	fechar()
	emitir_estado_ui()
