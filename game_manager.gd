extends Node3D

const Arte := preload("res://scripts/jogador.gd")
const Relevo := preload("res://scripts/terreno_voxel.gd")
const VISTA := Vector3(0, 4.2, 7.5)
const SOL := [Color("#ffe0a0"), Color("#a9caff"), Color("#ff967e"), Color("#fb6967")]
const CEU := [Color("#8c9c9e"), Color("#0b1d2e"), Color("#713844"), Color("#551e30")]
const ENERGIA := [1.55, 0.46, 0.92, 0.74]
enum Fase { DIA, NOITE, PREPARO, LUA, FIM, MENU }
# Cada portão mantém uma barricada própria. Os quatro portões de cada linha
# compartilham a barra da muralha, inclusive após uma melhoria.
const CUSTOS := {&"reparar":Vector2i(2,1), &"barricada":Vector2i(3,1), &"reforcar":Vector2i(3,4)}
const MORADORES := 6

class Cidadao extends Node3D:
	var sprite: Sprite3D
	var vida := 2
	var protecao := 0.0
	var rota := PackedVector2Array()
	var passo := 0
	var alojado := 0
	var origem: Vector3
	var pos_segura: Vector3
	var casa:Vector3
	var trabalho:Vector3
	var tarefa:="trabalhar"
	var espera:=0.0
	var andando:=0.0
	var nova_tentativa_em := 0.0

class Invasor extends Node3D:
	var tipo: String
	var hp: int
	var sprite: Sprite3D
	var setor: int
	var lateral: float
	var rota := PackedVector2Array()
	var passo := 0
	var objetivo := -1
	var recarga := 0.0
	var animacao := 0.0
	var flash := 0.0

var terreno: Relevo
var jogador: Arte
var camera: Camera3D
var sol: DirectionalLight3D
var mundo: WorldEnvironment
var hud: Label
var tempo: ProgressBar
var reiniciar: Button
var painel: Control
var ambiente: Environment
var ceus: Array[Sky] = []
var reserva: Array[Invasor] = []
var aldeoes: Array[Cidadao] = []
var pedra := 6
var barricada := Button.new()
var reforcar := Button.new()
var barras: Array[ProgressBar] = []
var prioridade_alerta := 0.0
var peste := 0.0
var barra_peste := ProgressBar.new()
var legenda := Label.new()
var pular := Button.new()
var mapa := Mapa.new()
var capa := ColorRect.new()
var titulo := Label.new()
var mensagem := Label.new()
var dedo_camera := -1
var tempo_lod := 0.0
var estabilidade := 0.0
var ate_interface := 0.0
var frente_seguinte := 0
const INTERVALO := 2.5
const MAX_INVASORES := 74 # 18 levas de quatro, mais os dois chefes.
var fase := Fase.MENU
var dia := 1
var vida := 100
var madeira := 10
var restante := 75.0
var duracao := 75.0
var relogio := 0.0
var invulneravel := 0.0
var ate_onda := 0.0
var onda := 0
var foco := Vector3.ZERO
var inimigos: Array[Node3D] = []
var sorte := RandomNumberGenerator.new()
var aviso := Label.new()
var segundos_aviso := 0.0
var reparar := Button.new()

func _ready() -> void:
	var raiz: Node = self
	while raiz.get_parent() and not raiz.get_parent() is Viewport:
		raiz = raiz.get_parent()
	if raiz != self and not raiz.is_node_ready():
		await raiz.ready
	_preparar_cena(raiz)
	Engine.max_fps = 60
	if OS.has_feature("mobile") or OS.get_name() == "iOS":
		get_viewport().scaling_3d_scale = 0.82
	sorte.randomize()
	ambiente = mundo.environment
	if not ambiente:
		ambiente = Environment.new()
		mundo.environment = ambiente
	sol.shadow_enabled = true
	sol.directional_shadow_max_distance = 26.0
	sol.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	_criar_ceus()
	ambiente.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	ambiente.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	ambiente.background_mode = Environment.BG_SKY
	ambiente.fog_enabled = true
	ambiente.fog_sky_affect = 0.09
	jogador.golpe.connect(_golpe)
	jogador.defesa_solicitada.connect(_defender)
	reiniciar.pressed.connect(_acao_tela)
	foco = jogador.position
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	camera.fov = 50.0
	camera.position = foco + VISTA
	camera.rotation_degrees = Vector3(-22,0,0)
	camera.far = 320
	terreno.atualizar_chunks(jogador.position,camera)
	_montar_interface()
	_preparar_personagens()
	_entrar(Fase.DIA)
	_aparencia(1.0)
	fase = Fase.MENU
	_mostrar_tela("A Cinza de Oakhaven","Proteja a Cidadela até a 12ª noite. Cada refugiado abastece a defesa.","Começar")

# Prioriza o nome e valida o tipo. A segunda busca encontra objetos renomeados.
func _buscar(raiz: Node, nome: String, tipo: String) -> Node:
	var exato := raiz.find_child(nome,true,false)
	if exato and exato.is_class(tipo):
		return exato
	var candidatos := raiz.find_children("*",tipo,true,false)
	if not candidatos.is_empty():
		return candidatos[0]
	return null

func _ator(raiz: Node, nome: String, tipo: String, script_ator: Script) -> Node3D:
	var exato := raiz.find_child(nome,true,false) as Node3D
	if exato and is_instance_of(exato,script_ator):
		return exato
	for candidato in raiz.find_children("*",tipo,true,false):
		if is_instance_of(candidato,script_ator):
			return candidato
	if exato and exato.is_class(tipo) and not exato.get_script():
		exato.set_script(script_ator)
		# O nó sem script já recebeu ready antes de ganhar seu comportamento.
		exato.call("_ready")
		if script_ator == Arte:
			exato.set_physics_process(true)
			exato.set_process_input(true)
		return exato
	var novo: Node3D = script_ator.new()
	novo.name = nome
	add_child(novo,true)
	return novo

func _preparar_cena(raiz: Node) -> void:
	terreno = _ator(raiz,"Terreno","Node3D",Relevo) as Relevo
	jogador = _ator(raiz,"Jogador","CharacterBody3D",Arte) as Arte
	camera = _buscar(raiz,"Camera3D","Camera3D") as Camera3D
	if not camera:
		camera = Camera3D.new()
		camera.name = "Camera3D"
		add_child(camera,true)
	# Os cálculos de terreno, combate e câmera compartilham o espaço do gerenciador.
	for espacial: Node3D in [terreno,jogador,camera]:
		if espacial.get_parent()!=self and not espacial.is_ancestor_of(self):
			espacial.reparent(self,false)
	camera.make_current()
	sol = _buscar(raiz,"Sol","DirectionalLight3D") as DirectionalLight3D
	if not sol:
		sol = DirectionalLight3D.new()
		sol.name = "Sol"
		sol.rotation_degrees = Vector3(-49,-35,0)
		add_child(sol,true)
	mundo = _buscar(raiz,"WorldEnvironment","WorldEnvironment") as WorldEnvironment
	if not mundo:
		mundo = WorldEnvironment.new()
		mundo.name = "WorldEnvironment"
		add_child(mundo,true)
	var camada := _buscar(raiz,"Interface","CanvasLayer") as CanvasLayer
	var existente := raiz.find_child("HUD",true,false)
	if existente is CanvasLayer:
		camada = existente
	if not camada:
		camada = CanvasLayer.new()
		camada.name = "Interface"
		add_child(camada,true)
	painel = existente as Control
	if not painel:
		for filho in camada.get_children():
			if filho is Control and filho.get_class()=="Control":
				painel = filho
				break
	if not painel:
		painel = Control.new()
		painel.name = "HUD"
		camada.add_child(painel,true)
		painel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	painel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud = painel.find_child("Estado",true,false) as Label
	if not hud:
		for filho in painel.get_children():
			if filho is Label and filho.text=="Oakhaven":
				hud=filho
				break
	if not hud:
		hud = Label.new()
		hud.name = "Estado"
		hud.position = Vector2(28,22)
		hud.add_theme_constant_override("outline_size",4)
		painel.add_child(hud,true)
	tempo = _buscar(painel,"Tempo","ProgressBar") as ProgressBar
	if not tempo:
		tempo = ProgressBar.new()
		tempo.name = "Tempo"
		tempo.position = Vector2(28,57)
		tempo.size = Vector2(238,10)
		tempo.show_percentage = false
		painel.add_child(tempo,true)
	reiniciar = painel.find_child("Reiniciar",true,false) as Button
	if not reiniciar:
		for candidato in painel.find_children("*","Button",true,false):
			if candidato.text=="Jogar novamente":
				reiniciar=candidato
				break
	if not reiniciar:
		reiniciar = Button.new()
		reiniciar.name = "Reiniciar"
		painel.add_child(reiniciar,true)
	elif reiniciar.get_parent()!=painel:
		reiniciar.reparent(painel)
	var base := _controle_toque("Analogico",false)
	var cursor := base.find_child("Alavanca",true,false) as Polygon2D
	if not cursor:
		var discos := base.find_children("*","Polygon2D",true,false)
		if discos.size()==2:
			cursor=discos[1]
	if not cursor:
		cursor = _disco(base,21,Color("#d7bd89"))
		cursor.name = "Alavanca"
	var ataque := _controle_toque("Ataque",true)
	jogador.configurar(terreno,base,cursor,ataque)

func _controle_toque(nome: String, direita: bool) -> Control:
	var controle := painel.find_child(nome,true,false) as Control
	if not controle:
		for item in painel.find_children("*","Control",true,false):
			if item.get_class()!="Control":
				continue
			var formas:=0
			var ataque:=false
			for filho in item.get_children():
				if filho is Polygon2D:
					formas+=1
				if filho is Label and filho.text=="Atacar":
					ataque=true
			if (direita and ataque) or (not direita and formas==2):
				controle=item
				break
	if not controle:
		controle = Control.new()
		controle.name = nome
		painel.add_child(controle,true)
	if controle.size.x < 44 or controle.size.y < 44:
		var esquerda := 36
		var ancora := Control.PRESET_BOTTOM_LEFT
		if direita:
			esquerda = -148
			ancora = Control.PRESET_BOTTOM_RIGHT
		controle.set_anchors_and_offsets_preset(ancora)
		controle.offset_left = esquerda
		controle.offset_right = esquerda+112
		controle.offset_top = -144
		controle.offset_bottom = -32
	controle.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if controle.find_children("*","Polygon2D",true,false).is_empty():
		_disco(controle,49,Color("#443e33db"))
	if direita and controle.find_children("*","Label",true,false).is_empty():
		var texto := Label.new()
		texto.text = "Atacar"
		controle.add_child(texto)
		texto.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		texto.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		texto.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		texto.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return controle

func _disco(pai: Control, raio: float, cor: Color) -> Polygon2D:
	var disco := Polygon2D.new()
	var pontos := PackedVector2Array()
	for i in 28:
		pontos.append(Vector2.RIGHT.rotated(i*TAU/28.0)*raio)
	disco.polygon = pontos
	disco.color = cor
	disco.position = pai.size*0.5
	pai.add_child(disco)
	return disco

func _montar_interface() -> void:
	painel.add_child(aviso)
	aviso.position = Vector2(22,140)
	aviso.mouse_filter = Control.MOUSE_FILTER_IGNORE
	aviso.add_theme_constant_override("outline_size",4)
	hud.add_theme_font_size_override("font_size",17)
	_botao_defesa(reparar,"Reparar · 2 M / 1 P",&"reparar",0)
	_botao_defesa(barricada,"Barricada · 3 M / 1 P",&"barricada",1)
	_botao_defesa(reforcar,"Reforçar · 3 M / 4 P",&"reforcar",2)
	for i in 3:
		var barra := ProgressBar.new()
		barra.position=Vector2(28+132*i,120)
		barra.size=Vector2(122,10)
		barra.show_percentage=false
		var cor := StyleBoxFlat.new()
		cor.bg_color=[Color("#b99155"),Color("#85a097"),Color("#abb5d2")][i]
		barra.add_theme_stylebox_override("fill",cor)
		painel.add_child(barra)
		barras.append(barra)
		var nome:=Label.new()
		nome.position=barra.position-Vector2(0,20)
		nome.text=Relevo.NOMES[i]
		nome.add_theme_constant_override("outline_size",3)
		painel.add_child(nome)
	painel.add_child(pular)
	pular.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	pular.offset_left = -160
	pular.offset_right = -14
	pular.offset_top = 10
	pular.offset_bottom = 54
	pular.text = "Pular p/ Noite"
	pular.pressed.connect(_pular)
	painel.add_child(mapa)
	mapa.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	mapa.offset_left = -124
	mapa.offset_right = -14
	mapa.offset_top = 61
	mapa.offset_bottom = 171
	mapa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	mapa.jogo = self
	painel.add_child(legenda)
	legenda.position = Vector2(30,68)
	legenda.add_theme_constant_override("outline_size",3)
	painel.add_child(barra_peste)
	barra_peste.position = Vector2(135,76)
	barra_peste.size = Vector2(130,10)
	barra_peste.show_percentage = false
	var verde := StyleBoxFlat.new()
	verde.bg_color = Color("#9ca85e")
	barra_peste.add_theme_stylebox_override("fill",verde)
	painel.add_child(capa)
	capa.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	capa.color = Color("#08121bd6")
	var centro := CenterContainer.new()
	capa.add_child(centro)
	centro.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var coluna := VBoxContainer.new()
	coluna.add_theme_constant_override("separation",16)
	centro.add_child(coluna)
	coluna.add_child(titulo)
	titulo.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	titulo.add_theme_font_size_override("font_size",34)
	titulo.modulate = Color("#f2d7a6")
	coluna.add_child(mensagem)
	mensagem.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	# O botão original permanece no mesmo caminho da cena. A reserva é só de layout.
	var espaco := Control.new()
	espaco.custom_minimum_size = Vector2(220,50)
	coluna.add_child(espaco)
	painel.move_child(reiniciar,-1)
	espaco.item_rect_changed.connect(_posicionar_acao.bind(espaco))
	_posicionar_acao(espaco)

func _botao_defesa(botao: Button, texto: String, acao: StringName, indice: int) -> void:
	painel.add_child(botao)
	botao.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	botao.offset_left=-225+indice*151
	botao.offset_right=botao.offset_left+148
	botao.offset_top=-66
	botao.offset_bottom=-18
	botao.text=texto
	botao.add_theme_font_size_override("font_size",13)
	botao.focus_mode=Control.FOCUS_NONE
	botao.pressed.connect(_defender.bind(acao))
	botao.hide()

func _posicionar_acao(espaco: Control) -> void:
	reiniciar.global_position = espaco.global_position
	reiniciar.size = espaco.size

func _dizer(texto: String, segundos := 3.0) -> void:
	if prioridade_alerta > 0:
		return
	aviso.text = texto
	segundos_aviso = segundos

func _entrar(nova: Fase) -> void:
	fase = nova
	onda = 0
	match fase:
		Fase.DIA:
			duracao = 75.0
			vida = mini(100, vida + 15)
			_dizer("Golpeie árvores e pedreiras. Use os recursos junto a um portão.")
		Fase.NOITE:
			duracao = 45.0
			_dizer("A noite cai sobre Oakhaven...", 5.0)
			_criar_onda()
		Fase.PREPARO:
			duracao = 75.0
			_dizer("O sino rachou. Prepare a vila para a Lua de Sangue.", 8.0)
		Fase.LUA:
			duracao = 45.0
			_invocar("Ceifador", 0, 0.5, 9)
			_invocar("Matriarca", 2, 0.5, 8)
			_criar_onda()
			_dizer("Lua de Sangue! Derrube os chefes e a horda.", 7.0)
	if fase == Fase.DIA:
		ambiente.sky = ceus[0]
	elif dia == 13:
		ambiente.sky = ceus[2]
	else:
		ambiente.sky = ceus[1]
	pular.visible = fase == Fase.DIA or fase == Fase.PREPARO
	ambiente.fog_height_density=0.08
	ambiente.fog_height=jogador.position.y-3.0
	restante = duracao
	_atualizar_hud()

func _criar_onda() -> void:
	# A primeira leva cerca a vila. As demais alternam as frentes e crescem por ato.
	var quantidade := 1 + floori((dia-1)/4.0)
	if onda == 0 or fase == Fase.LUA:
		quantidade = 4
	for i in quantidade:
		var setor := frente_seguinte % 4
		frente_seguinte += 1
		var lateral := 0.5
		if floori(frente_seguinte/4.0) % 2 == 1:
			lateral = -0.5
		_invocar("Errante",setor,lateral,2+floori(dia/6.0))
	onda += 1
	ate_onda = INTERVALO

func _faixa(alvo: Invasor, raio: float) -> Vector3:
	var normal: Vector3 = Relevo.FRENTES[alvo.setor]
	return normal * raio + Vector3(normal.z, 0, -normal.x) * alvo.lateral

func _invocar(tipo: String, setor: int, lateral: float, hp: int) -> void:
	if reserva.is_empty():
		return
	var alvo: Invasor = reserva.pop_back()
	alvo.objetivo = -1
	alvo.recarga = 0.0
	alvo.flash = 0.0
	alvo.tipo = tipo
	alvo.hp = hp
	alvo.setor = setor
	alvo.lateral = lateral
	alvo.rota.clear()
	alvo.passo=0
	alvo.sprite.texture = Arte.atlas[tipo]
	alvo.sprite.pixel_size = 0.0625
	if tipo != "Errante":
		alvo.sprite.pixel_size = 0.096
	alvo.sprite.offset.y = 16.0 - 1.0/alvo.sprite.pixel_size
	alvo.sprite.position.y = 1.0
	alvo.sprite.shaded = true
	alvo.position = _faixa(alvo, sorte.randf_range(131.0,139.0))
	alvo.position.y = terreno.altura_em(alvo.position)
	alvo.animacao = sorte.randf() * TAU
	alvo.show()
	inimigos.append(alvo)

func _atualizar_hud() -> void:
	var periodo := "Dia"
	if fase == Fase.NOITE:
		periodo = "Noite"
	elif dia == 13:
		periodo = "Lua de Sangue"
	var vivos := 0
	for a in aldeoes:
		if a.vida>0:
			vivos+=1
	var texto := "%s %d  ·  Vida %d  ·  Madeira %d  ·  Pedra %d  ·  Aldeões %d" % [periodo,dia,vida,madeira,pedra,vivos]
	if hud.text != texto:
		hud.text = texto
	tempo.value = restante / duracao * 100.0
	barra_peste.value = peste
	legenda.text = "Peste  %d%%" % ceili(peste)
	for i in barras.size():
		barras[i].max_value=terreno.maxima[i]
		barras[i].value=terreno.integridade[i]
	var id := terreno.portao_proximo(jogador.position)
	reparar.visible = id >= 0
	barricada.visible = id >= 0
	reforcar.visible = id >= 0
	if id >= 0:
		var g: Dictionary = terreno.portoes[id]
		var anel: int = g.anel
		reparar.disabled = not _pode_defender(&"reparar",id)
		barricada.disabled = not _pode_defender(&"barricada",id)
		reforcar.disabled = not _pode_defender(&"reforcar",id)
		barras[anel].tooltip_text="%d / %d" % [terreno.integridade[anel],terreno.maxima[anel]]
		if g.extra>0:
			barricada.text="Barricada · %d HP" % g.extra
		else:
			barricada.text="Barricada · 3 M / 1 P"
	mapa.queue_redraw()

func _aparencia(peso: float) -> void:
	sol.light_color = sol.light_color.lerp(SOL[fase], peso)
	sol.light_energy = lerpf(sol.light_energy, ENERGIA[fase], peso)
	ambiente.fog_light_color = ambiente.fog_light_color.lerp(CEU[fase], peso)
	ambiente.background_color = ambiente.fog_light_color
	ambiente.ambient_light_color = ambiente.fog_light_color.lightened(0.25)
	var mata := smoothstep(115, 245, Vector2(jogador.position.x,jogador.position.z).length())
	var densidade := lerpf(0.014,0.026,mata)
	if fase == Fase.NOITE or dia == 13:
		densidade = lerpf(0.012,0.041,mata)
	ambiente.fog_height=lerpf(ambiente.fog_height,jogador.position.y-3.0,peso)
	densidade+=0.007*(1.0-smoothstep(-35,13,jogador.position.y))
	ambiente.fog_density = lerpf(ambiente.fog_density,densidade,peso)

func _andar(alvo: Invasor, destino: Vector3, delta: float) -> bool:
	var vetor := Vector2(destino.x-alvo.position.x, destino.z-alvo.position.z)
	var passo := 3.0 + 0.045 * dia
	if alvo.tipo != "Errante":
		passo = 3.6
	var avanco := vetor.limit_length(passo * delta)
	var seguinte := alvo.position + Vector3(avanco.x,0,avanco.y)
	if not terreno.livre(seguinte):
		alvo.objetivo=-1
		return false
	alvo.position=seguinte
	alvo.position.y = terreno.altura_em(alvo.position)
	var horizontal := vetor.dot(Vector2(cos(jogador.orbita),-sin(jogador.orbita)))
	if absf(horizontal) > 0.02:
		alvo.sprite.flip_h = horizontal < 0.0
	alvo.animacao += avanco.length()*6.5
	if alvo.flash<=0:
		if sin(alvo.animacao)>0 and avanco.length_squared()>0.00001:
			alvo.sprite.texture=Arte.atlas[alvo.tipo+"Passo"]
		else:
			alvo.sprite.texture=Arte.atlas[alvo.tipo]
	alvo.sprite.position.y = 1.0 + absf(sin(alvo.animacao))*0.075
	return vetor.length() <= passo*delta + 0.005

func _mover_invasor(alvo: Invasor, delta: float) -> void:
	# Os invasores atacam a ombreira do portão. O vão central é transitável.
	if alvo.flash > 0.0:
		alvo.flash -= delta
		if alvo.flash <= 0.0:
			alvo.sprite.texture = Arte.atlas[alvo.tipo]
			alvo.sprite.shaded = true
	alvo.recarga = maxf(0.0, alvo.recarga - delta)
	var anel := terreno.setor
	var n: Vector3 = Relevo.FRENTES[alvo.setor]
	var lateral := Vector3(n.z,0,-n.x)
	var ataque: Vector3 = terreno.portoes[anel*4+alvo.setor].pos+n*1.0+lateral*alvo.lateral
	# Os campos de rota só mudam quando muda o objetivo ou um golpe empurra a unidade.
	if alvo.objetivo != anel:
		alvo.objetivo=anel
		alvo.rota=terreno.caminho(alvo.position,ataque)
		alvo.passo=0
	var contato := _distancia_jogador(alvo)
	if contato < 2.6 and contato > 0.9 and jogador.position.dot(n) > Relevo.RAIOS[anel]+0.58 and _linha_livre(alvo.position,jogador.position):
		_andar(alvo,jogador.position,delta)
		alvo.objetivo=-1
	elif alvo.passo < alvo.rota.size():
		var ponto := alvo.rota[alvo.passo]
		if _andar(alvo,Vector3(ponto.x,0,ponto.y),delta):
			alvo.passo+=1
	elif Vector2(ataque.x-alvo.position.x,ataque.z-alvo.position.z).length_squared() < 1.8:
		if alvo.recarga <= 0.0:
			var dano := 2
			if alvo.tipo!="Errante":
				dano=5
			alvo.recarga=1.9
			if terreno.atingir_portao(alvo.setor,dano):
				_queda_da_muralha(anel)
				return
	if invulneravel <= 0.0 and _distancia_jogador(alvo) < 1.38 and _linha_livre(alvo.position, jogador.position):
		var dano := 6
		if alvo.tipo != "Errante":
			dano = 12
		vida = maxi(0,vida-dano)
		invulneravel = 1.0

func _distancia_jogador(alvo: Invasor) -> float:
	return Vector2(jogador.position.x-alvo.position.x,jogador.position.z-alvo.position.z).length()

func _linha_livre(a: Vector3, b: Vector3) -> bool:
	for i in range(1, 7):
		var c := terreno.celula(a.lerp(b,float(i)/7.0))
		if not terreno._dentro(c) or terreno.bloqueio[terreno._indice(c)] != 0:
			return false
	return true

func _physics_process(delta: float) -> void:
	if fase == Fase.FIM or fase == Fase.MENU:
		return
	relogio += delta
	prioridade_alerta=maxf(0,prioridade_alerta-delta)
	foco = foco.lerp(jogador.position,1.0-exp(-12.0*delta))
	estabilidade = maxf(0,estabilidade-delta)
	camera.rotation_degrees=Vector3(-22,rad_to_deg(jogador.orbita),0)
	camera.position = foco + VISTA.rotated(Vector3.UP,jogador.orbita) + Vector3(sin(relogio*97),sin(relogio*77)*0.5,0)*estabilidade*0.48
	tempo_lod-=delta
	if tempo_lod<=0:
		tempo_lod=0.25
		terreno.atualizar_chunks(jogador.position,camera)
	terreno.animar_portoes(jogador.position,delta)
	invulneravel = maxf(0.0,invulneravel-delta)
	segundos_aviso -= delta
	if segundos_aviso <= 0.0 and not aviso.text.is_empty():
		aviso.text = ""
	var proximo: Invasor
	var menor := INF
	for alvo: Invasor in inimigos:
		_mover_invasor(alvo,delta)
		if fase == Fase.FIM:
			return
		var d := alvo.position.distance_squared_to(jogador.position)
		if d < menor:
			menor = d
			proximo = alvo
	jogador.apontar_para(proximo)
	_atualizar_aldeoes(delta)
	if terreno.perto_de_luz(jogador.position):
		peste = maxf(0,peste-4.0*delta)
	elif maxf(absf(jogador.position.x),absf(jogador.position.z)) > 115.0:
		var taxa := 0.45
		if fase == Fase.NOITE or fase == Fase.LUA:
			taxa = 2.6
		peste = minf(100,peste+taxa*delta)
	if vida <= 0 or peste >= 100:
		var motivo := "O Vigia caiu defendendo a vila."
		if peste >= 100:
			motivo = "O Vigia sucumbiu à peste."
		_terminar(motivo,false)
		return
	restante = maxf(0.0,restante-delta)
	if restante < 0.001:
		restante = 0.0
		if fase == Fase.DIA or fase == Fase.PREPARO or inimigos.is_empty():
			_avancar()
		elif segundos_aviso <= 0.0:
			_dizer("A última leva chegou. Restam %d inimigos." % inimigos.size(),2.0)
	elif fase == Fase.NOITE or fase == Fase.LUA:
		ate_onda -= delta
		if ate_onda <= 0.001 and onda < 18:
			_criar_onda()
	ate_interface -= delta
	if ate_interface <= 0.0 and fase != Fase.FIM:
		ate_interface = 0.12
		terreno.iluminar_tochas(relogio,fase != Fase.DIA)
		_aparencia(0.22)
		_atualizar_hud()

func _avancar() -> void:
	match fase:
		Fase.DIA:
			_entrar(Fase.NOITE)
		Fase.NOITE:
			if dia < 12:
				dia += 1
				_entrar(Fase.DIA)
				_abastecer()
			elif sorte.randf() < 0.40:
				dia = 13
				_entrar(Fase.PREPARO)
				_abastecer()
			else:
				_terminar("Oakhaven resistiu às doze noites.",true)
		Fase.PREPARO:
			_entrar(Fase.LUA)
		Fase.LUA:
			_terminar("Oakhaven foi purificada sob a Lua de Sangue.",true)

func _golpe(origem: Vector3, frente: Vector3) -> void:
	var acertou := false
	for i in range(inimigos.size()-1,-1,-1):
		var alvo: Invasor = inimigos[i]
		var rumo := alvo.position - origem
		rumo.y = 0.0
		if rumo.length() > 2.65 or rumo.normalized().dot(frente) < -0.1 or not _linha_livre(origem,alvo.position):
			continue
		acertou = true
		alvo.hp -= 1
		alvo.flash = 0.095
		alvo.sprite.texture = Arte.atlas[alvo.tipo+"Luz"]
		alvo.sprite.shaded = false
		estabilidade = 0.13
		alvo.position = terreno.empurrar(alvo.position, rumo.normalized()*0.48)
		alvo.objetivo=-1
		if alvo.hp <= 0:
			inimigos.remove_at(i)
			alvo.hide()
			reserva.append(alvo)
	if not acertou and terreno.cortar_arvore(origem, frente):
		madeira += 3
		_dizer("Pinheiro derrubado  ·  +3 madeira",1.8)

	elif not acertou and terreno.extrair_pedra(origem,frente):
		pedra+=2
		_dizer("Pedreira · +2 pedra",1.8)

func _pode_defender(acao: StringName, id: int) -> bool:
	if id<0 or not CUSTOS.has(acao):
		return false
	var custo: Vector2i=CUSTOS[acao]
	var g: Dictionary=terreno.portoes[id]
	var i: int=g.anel
	if madeira<custo.x or pedra<custo.y or i<terreno.setor:
		return false
	match acao:
		&"reparar":
			return terreno.integridade[i]<terreno.maxima[i]
		&"barricada":
			return g.extra==0
		&"reforcar":
			return terreno.reforcos[i]<3
	return false

func _defender(acao: StringName) -> void:
	if fase in [Fase.MENU,Fase.FIM]:
		return
	var id:=terreno.portao_proximo(jogador.position)
	if not _pode_defender(acao,id):
		return
	var anel:int=terreno.portoes[id].anel
	var custo:Vector2i=CUSTOS[acao]
	madeira-=custo.x
	pedra-=custo.y
	match acao:
		&"reparar":
			terreno.integridade[anel]=mini(terreno.maxima[anel],terreno.integridade[anel]+24)
			_dizer("Reparo concluído na muralha %s." % Relevo.NOMES[anel])
		&"barricada":
			terreno.instalar_barricada(id)
			_dizer("Barricada erguida. O portão ganhou 24 HP de proteção.")
		&"reforcar":
			terreno.fortalecer(anel)
			_dizer("Muralha reforçada · +30 de integridade máxima.")
	_atualizar_hud()

func _mostrar_tela(t: String, corpo: String, acao: String) -> void:
	jogador.ativo = false
	jogador.limpar_entrada()
	jogador.apontar_para(null)
	jogador.corte.hide()
	titulo.text = t
	mensagem.text = corpo
	reiniciar.text = acao
	for item in painel.get_children():
		if item is Control:
			item.visible = item == capa or item == reiniciar

func _terminar(texto: String, vitoria: bool) -> void:
	fase = Fase.FIM
	var nome := "Derrota"
	if vitoria:
		nome = "Vitória"
	_mostrar_tela(nome,texto,"Jogar novamente")

func _acao_tela() -> void:
	if fase == Fase.FIM:
		get_tree().reload_current_scene()
	elif fase == Fase.MENU:
		for item in painel.get_children():
			if item is Control:
				item.visible = item != capa and item != reiniciar
		jogador.ativo = true
		_entrar(Fase.DIA)

func _pular() -> void:
	if fase == Fase.DIA or fase == Fase.PREPARO:
		_avancar()

func _input(evento: InputEvent) -> void:
	if not is_node_ready():
		return
	if evento is InputEventScreenTouch and evento.pressed and not evento.canceled:
		# A emulação de mouse está desligada para permitir movimento e ação com dois dedos.
		for botao: Button in [reiniciar,pular,reparar,barricada,reforcar]:
			if botao.is_visible_in_tree() and not botao.disabled and botao.get_global_rect().has_point(evento.position):
				get_viewport().set_input_as_handled()
				botao.pressed.emit()
				return

		if jogador.ativo and evento.index!=jogador.dedo and not jogador.base.get_global_rect().has_point(evento.position) and not jogador.botao.get_global_rect().has_point(evento.position) and dedo_camera==-1:
			dedo_camera=evento.index
	elif evento is InputEventScreenTouch and evento.index==dedo_camera:
		dedo_camera=-1
	elif evento is InputEventScreenDrag and evento.index==dedo_camera and jogador.ativo:
		_girar_camera(evento.relative.x)
	elif evento is InputEventMouseMotion and (evento.button_mask & MOUSE_BUTTON_MASK_RIGHT)!=0 and jogador.ativo:
		_girar_camera(evento.relative.x)

func _girar_camera(dx:float) -> void:
	jogador.orbita=wrapf(jogador.orbita-dx*0.009,-PI,PI)
	camera.rotation_degrees=Vector3(-22,rad_to_deg(jogador.orbita),0)
	camera.position=foco+VISTA.rotated(Vector3.UP,jogador.orbita)
	terreno.atualizar_visao(camera)
	mapa.queue_redraw()

func _notification(notificacao:int) -> void:
	if notificacao==NOTIFICATION_APPLICATION_FOCUS_OUT:
		dedo_camera=-1

func _preparar_personagens() -> void:
	for i in MAX_INVASORES:
		var alvo := Invasor.new()
		alvo.sprite = Arte.criar_sprite("Errante")
		alvo.add_child(alvo.sprite)
		alvo.hide()
		add_child(alvo)
		reserva.append(alvo)
	for i in MORADORES:
		var a:=Cidadao.new()
		a.sprite=Arte.criar_sprite("Aldeao")
		a.add_child(a.sprite)
		add_child(a)
		a.origem=_posto(0,i)
		a.pos_segura=a.origem
		a.position=a.origem
		_destinos(a,0,i)
		aldeoes.append(a)

func _destinos(a:Cidadao,anel:int,i:int) -> void:
	var casa:=Relevo.moradia(anel,i)
	a.casa=Vector3(casa.x+0.5,0,casa.y+2.5)
	a.casa.y=terreno.altura_em(a.casa)
	a.trabalho=_posto(anel,i)
	a.tarefa=""
	a.espera=0.0

func _posto(anel: int, i: int) -> Vector3:
	var p:=Relevo.posto_trabalho(anel,i)
	var lugar:=Vector3(p.x,0,p.y)
	lugar.y=terreno.altura_em(lugar)
	return lugar

func _queda_da_muralha(anel: int) -> void:
	if anel==2:
		_terminar("O portão da Cidadela caiu. A Torre Principal foi tomada.",false)
		return
	var alerta := "A MURALHA EXTERNA CAIU! Recuem para o Setor 2!"
	if anel==1:
		alerta="A PRAÇA CAIU! Recuem para a Cidadela!"
	prioridade_alerta=0
	_dizer(alerta,6)
	prioridade_alerta=6.0
	for i in aldeoes.size():
		var a:=aldeoes[i]
		if a.vida<=0:
			continue
		a.show()
		_destinos(a,anel+1,i)
		a.pos_segura=_posto(anel+1,i)
		a.rota=terreno.caminho(a.position,a.pos_segura)
		a.passo=0
		a.alojado=-1
	_atualizar_hud()

func _seguro(a: Cidadao) -> bool:
	return a.vida>0 and maxf(absf(a.position.x),absf(a.position.z)) < Relevo.RAIOS[terreno.setor]-0.5

func _abastecer() -> void:
	var seguros:=0
	for a in aldeoes:
		if _seguro(a):
			seguros+=1
	madeira+=seguros*2
	pedra+=seguros
	var inicio := "Amanhecer"
	if dia==13:
		inicio="O sino rachou · Lua de Sangue"
	_dizer("%s · %d aldeões seguros · +%d madeira e +%d pedra" % [inicio,seguros,seguros*2,seguros],5)
	_atualizar_hud()

func _atualizar_aldeoes(delta: float) -> void:
	for i in aldeoes.size():
		var a:=aldeoes[i]
		if a.vida<=0:
			continue
		a.protecao=maxf(0,a.protecao-delta)
		var noite:=fase==Fase.NOITE or fase==Fase.LUA
		var tarefa:="trabalhar"
		var destino:=a.trabalho
		if a.alojado==-1:
			tarefa="evacuar"
			destino=a.pos_segura
		elif noite:
			tarefa="dormir"
			destino=a.casa
		elif a.tarefa=="entregar":
			tarefa="entregar"
			destino=a.casa
		if tarefa!=a.tarefa:
			a.show()
			a.tarefa=tarefa
			a.rota=terreno.caminho(a.position,destino)
			a.passo=0
			a.espera=0
		if a.passo<a.rota.size():
			var atual:=Vector2(a.position.x,a.position.z)
			var fim:=a.rota[a.passo]
			var velocidade:=2.6
			if a.alojado==-1:
				velocidade=5.0
			var nova:=atual.move_toward(fim,velocidade*delta)
			var movimento:=nova-atual
			a.position=Vector3(nova.x,terreno.obter_altura_terreno(nova.x,nova.y),nova.y)
			a.andando+=movimento.length()*5
			a.sprite.flip_h=movimento.dot(Vector2(cos(jogador.orbita),-sin(jogador.orbita)))<0
			if sin(a.andando)>0:
				a.sprite.texture=Arte.atlas["AldeaoPasso"]
			else:
				a.sprite.texture=Arte.atlas["Aldeao"]
			if nova.is_equal_approx(fim):
				a.passo+=1
		elif a.position.distance_squared_to(destino)<2.5:
			a.sprite.texture=Arte.atlas["Aldeao"]
			match tarefa:
				"evacuar":
					a.alojado=terreno.setor
					a.tarefa=""
				"dormir":
					a.hide()
				"trabalhar":
					a.espera+=delta
					if a.espera>=2.5:
						a.tarefa="entregar"
						a.rota=terreno.caminho(a.position,a.casa)
						a.passo=0
				"entregar":
					if i%2==0:
						madeira+=1
					else:
						pedra+=1
					a.tarefa=""
		else:
			a.nova_tentativa_em-=delta
			if a.nova_tentativa_em<=0:
				a.tarefa=""
				a.nova_tentativa_em=1
		if a.protecao<=0 and not _seguro(a):
			for inimigo in inimigos:
				if inimigo.position.distance_squared_to(a.position)<1.65 and _linha_livre(inimigo.position,a.position):
					a.vida-=1
					a.protecao=1.0
					if a.vida==0:
						a.hide()
					break

func _criar_ceus() -> void:
	# Panoramas estáticos: nenhuma atualização de radiância durante o movimento.
	var rng := RandomNumberGenerator.new()
	rng.seed = 9184
	var estrelas := PackedVector2Array()
	for i in 950:
		estrelas.append(Vector2(rng.randi_range(0,1023),rng.randi_range(15,255)))
	for fase_ceu in [Fase.DIA,Fase.NOITE,Fase.LUA]:
		var imagem := Image.create(1024,512,false,Image.FORMAT_RGB8)
		var base: Color = CEU[fase_ceu]
		for y in 512:
			var alto := 1.0-clampf(float(y)/256.0,0.0,1.0)
			imagem.fill_rect(Rect2i(0,y,1024,1),base.darkened(alto*0.46))
		if fase_ceu != Fase.DIA:
			for i in estrelas.size():
				var pos := Vector2i(estrelas[i])
				imagem.set_pixelv(pos,base.lerp(Color("#e4ddc1"),0.34+(i%5)*0.09))
		var panorama := PanoramaSkyMaterial.new()
		panorama.panorama = ImageTexture.create_from_image(imagem)
		var ceu := Sky.new()
		ceu.radiance_size = Sky.RADIANCE_SIZE_32
		ceu.process_mode = Sky.PROCESS_MODE_QUALITY
		ceu.sky_material = panorama
		ceus.append(ceu)

class Mapa extends Control:
	var jogo: Node3D

	func _ponto(p: Vector2, origem: Vector2, escala: float) -> Vector2:
		return Vector2(55,55) + (p-origem)*escala

	func _draw() -> void:
		if not jogo:
			return
		draw_rect(Rect2(0,0,110,110),Color("#101c24eb"))
		draw_rect(Rect2(1,1,108,108),Color("#a48759"),false,2)
		draw_rect(Rect2(4,4,102,102),Color("#4a4a40"),false)
		var origem := Vector2(jogo.jogador.position.x,jogo.jogador.position.z)
		var escala := 48.0/(Relevo.RAIOS[0]+maxf(absf(origem.x),absf(origem.y))+6.0)
		for lugar: Vector2 in Relevo.CABANAS:
			draw_rect(Rect2(_ponto(lugar-Vector2(1.7,1.25),origem,escala),Vector2(3.4,2.5)*escala),Color("#8f8170"))
		for i in 3:
			var raio:float=Relevo.RAIOS[i]
			var cor:=Color("#a4ae99")
			if i<jogo.terreno.setor:
				cor=Color("#a54c47")
			elif i==jogo.terreno.setor:
				cor=Color("#ebbd68")
			var inicio:=_ponto(Vector2(-raio,-raio),origem,escala)
			draw_rect(Rect2(inicio,Vector2.ONE*raio*2*escala),cor,false,1.4)
		for g: Dictionary in jogo.terreno.portoes:
			if g.extra>0:
				var portao: Vector3=g.pos
				draw_circle(_ponto(Vector2(portao.x,portao.z),origem,escala),2.1,Color("#efb570"))
		for a: Cidadao in jogo.aldeoes:
			if a.vida>0:
				var cor:=Color("#76e6c5")
				if a.alojado==-1:
					cor=Color("#ffb751")
				draw_circle(_ponto(Vector2(a.position.x,a.position.z),origem,escala),1.5,cor)
		for alvo: Node3D in jogo.inimigos:
			draw_circle(_ponto(Vector2(alvo.position.x,alvo.position.z),origem,escala),1.8,Color("#ff6354"))
		var norte:=Vector2(-sin(jogo.jogador.orbita),-cos(jogo.jogador.orbita))
		draw_line(Vector2(55,55),Vector2(55,55)+norte*9,Color("#f5cc74"),2)
		draw_circle(Vector2(55,55),2.6,Color("#ffe1a0"))
