# interface_gotica.gd
# Interface de A Cinza de Oakhaven (1349) inspirada na sobriedade dos menus de Elden Ring:
# letras serifadas cor de osso e ouro velho sobre negro, ornamentos finos, barras com "atraso"
# dourado ao perder vida, cruz de equipamento, contador de cinzas, barra de chefe, anúncios ao centro,
# "VOCÊ MORREU", ecrã-título e um menu de pausa com Equipamento, Inventário, Estado, Mapa e Sistema.
# Tudo é desenhado com Controls e _draw (sem texturas novas), num único Theme partilhado.
# Renderizador Mobile (Godot 4 / Xogot). Sem ternários de uma linha.
extends CanvasLayer

const COR_OSSO = Color("#d6ccb4")
const COR_OSSO_ESCURO = Color("#8f8775")
const COR_OURO = Color("#e2c27a")
const COR_OURO_ESCURO = Color("#8a7346")
const COR_SANGUE = Color("#a31c18")
const COR_VIDA = Color("#9e1f1a")
const COR_VIGOR = Color("#4f7a3a")
const COR_PESTE = Color("#8a8f2a")
const COR_FUNDO = Color(0.02,0.018,0.015,0.92)
const OPCOES = "user://opcoes.cfg"
const FONTES_SERIFADAS = ["Cinzel","Trajan Pro","Cormorant Garamond","EB Garamond","Georgia","Times New Roman","Noto Serif","Liberation Serif","serif"]

var jogo
var tema: Theme
var fonte: SystemFont
var hud = Control.new()
var analogico = Panel.new()
var cursor = Label.new()
var acoes = Control.new()
var contexto = Button.new()
var pular = Button.new()
var botao_menu = Button.new()
var cruz = Control.new()
var mapa: Control
var barra_vida: BarraGotica
var barra_vigor: BarraGotica
var barra_peste: BarraGotica
var rotulo_fase = Label.new()
var rotulo_recursos = Label.new()
var rotulo_cinzas = Label.new()
var rotulo_muralha = Label.new()
var slots = {}
var caixa_chefe = VBoxContainer.new()
var nome_chefe = Label.new()
var barra_chefe: BarraGotica
var aviso = Label.new()
var aviso_t = 0.0
var anuncio: Faixa
var anuncio_t = 0.0
var anuncio_duracao = 3.0
var camada_menu = Control.new()
var conteudo_menu = VBoxContainer.new()
var titulo_menu = Label.new()
var subtitulo_menu = Label.new()
var lista_menu = VBoxContainer.new()
var descricao_menu = Label.new()
var ecra_titulo = Control.new()
var convite = Label.new()
var tempo = 0.0
var sensibilidade = 1.0
var brilho = 1.0
var volume = 0.8

# ---------------------------------------------------------------------------
# Peças desenhadas
# ---------------------------------------------------------------------------

# Barra com moldura escura, brilho no topo e "atraso" dourado que esvazia devagar ao perder valor.
class BarraGotica extends Control:
	var cor = Color.RED
	var valor = 1.0
	var exibido = 1.0
	var atraso = 1.0

	func definir(v:float):
		valor = clampf(v,0.0,1.0)

	func _process(dt):
		var antes = exibido+atraso
		exibido = move_toward(exibido,valor,dt*2.5)
		if atraso>exibido:
			atraso = move_toward(atraso,exibido,dt*0.45)
		else:
			atraso = exibido
		if absf(exibido+atraso-antes)>0.0001:
			queue_redraw()

	func _draw():
		var r = Rect2(Vector2.ZERO,size)
		draw_rect(r.grow(3),Color(0,0,0,0.7))
		draw_rect(r,Color(0.07,0.06,0.05,0.92))
		draw_rect(Rect2(0,0,size.x*atraso,size.y),Color(0.86,0.72,0.38,0.85))
		draw_rect(Rect2(0,0,size.x*exibido,size.y),cor)
		draw_rect(Rect2(0,0,size.x*exibido,size.y*0.35),cor.lightened(0.22))
		draw_rect(r.grow(1),Color(0.55,0.45,0.28,0.9),false,1.0)
		draw_line(Vector2(size.x+4,-4),Vector2(size.x+4,size.y+4),Color(0.62,0.5,0.3),2.0)

# Linha fina com losango ao centro (separador dos títulos).
class Ornamento extends Control:
	func _draw():
		var meio = size*0.5
		var cor = Color(0.89,0.76,0.48)
		for lado in [-1.0,1.0]:
			var passos = 24
			for i in passos:
				var a = float(i)/passos
				var b = float(i+1)/passos
				var x0 = meio.x+lado*(10.0+a*(meio.x-10.0))
				var x1 = meio.x+lado*(10.0+b*(meio.x-10.0))
				draw_line(Vector2(x0,meio.y),Vector2(x1,meio.y),Color(cor.r,cor.g,cor.b,0.85*(1.0-a)),1.0)
		var d = 5.0
		draw_colored_polygon(PackedVector2Array([meio+Vector2(0,-d),meio+Vector2(d,0),meio+Vector2(0,d),meio+Vector2(-d,0)]),cor)

# Ícones vetoriais simples a ouro velho (sem fontes de símbolos, que falham no mobile).
class Icone extends Control:
	var nome = ""
	var cor = Color(0.89,0.76,0.48)

	func _draw():
		var c = size*0.5
		var s = minf(size.x,size.y)*0.42
		match nome:
			"espada":
				draw_line(c+Vector2(-s*0.8,s*0.8),c+Vector2(s*0.8,-s*0.8),cor,2.5)
				draw_line(c+Vector2(-s*0.75,s*0.15),c+Vector2(-s*0.15,s*0.75),cor,2.5)
				draw_circle(c+Vector2(-s*0.85,s*0.85),2.5,cor)
			"armadura":
				var pts = PackedVector2Array([c+Vector2(-s*0.7,-s*0.8),c+Vector2(s*0.7,-s*0.8),c+Vector2(s*0.6,s*0.2),c+Vector2(0,s*0.9),c+Vector2(-s*0.6,s*0.2),c+Vector2(-s*0.7,-s*0.8)])
				draw_polyline(pts,cor,2.0)
				draw_line(c+Vector2(0,-s*0.8),c+Vector2(0,s*0.8),cor,1.5)
			"lanterna":
				draw_rect(Rect2(c+Vector2(-s*0.4,-s*0.45),Vector2(s*0.8,s*1.1)),cor,false,2.0)
				draw_line(c+Vector2(-s*0.25,-s*0.65),c+Vector2(s*0.25,-s*0.65),cor,2.0)
				draw_circle(c+Vector2(0,s*0.1),s*0.22,Color(1.0,0.62,0.25))
			"frasco":
				draw_arc(c+Vector2(0,s*0.25),s*0.55,0,TAU,20,cor,2.0)
				draw_rect(Rect2(c+Vector2(-s*0.18,-s*0.85),Vector2(s*0.36,s*0.6)),cor,false,2.0)
				draw_circle(c+Vector2(0,s*0.3),s*0.35,Color(0.5,0.75,0.35,0.8))
			"brasa":
				draw_circle(c,s*0.95,Color(1.0,0.35,0.08,0.18))
				draw_circle(c,s*0.6,Color(1.0,0.45,0.1,0.45))
				draw_circle(c,s*0.32,Color(1.0,0.82,0.45))
			"caveira":
				draw_arc(c+Vector2(0,-s*0.1),s*0.6,0,TAU,20,cor,2.0)
				draw_circle(c+Vector2(-s*0.22,-s*0.12),s*0.13,cor)
				draw_circle(c+Vector2(s*0.22,-s*0.12),s*0.13,cor)
				draw_line(c+Vector2(-s*0.3,s*0.55),c+Vector2(s*0.3,s*0.55),cor,2.0)
			"pergaminho":
				draw_rect(Rect2(c+Vector2(-s*0.55,-s*0.7),Vector2(s*1.1,s*1.4)),cor,false,2.0)
				for k in 3:
					var y = -s*0.35+k*s*0.35
					draw_line(c+Vector2(-s*0.35,y),c+Vector2(s*0.35,y),cor,1.2)
			"olho":
				draw_arc(c,s*0.8,PI*1.15,PI*1.85,16,cor,2.0)
				draw_arc(c,s*0.8,PI*0.15,PI*0.85,16,cor,2.0)
				draw_circle(c,s*0.28,cor)
			"mapa":
				var pts = PackedVector2Array([c+Vector2(-s*0.8,-s*0.6),c+Vector2(-s*0.25,-s*0.8),c+Vector2(s*0.25,-s*0.6),c+Vector2(s*0.8,-s*0.8),c+Vector2(s*0.8,s*0.6),c+Vector2(s*0.25,s*0.8),c+Vector2(-s*0.25,s*0.6),c+Vector2(-s*0.8,s*0.8),c+Vector2(-s*0.8,-s*0.6)])
				draw_polyline(pts,cor,2.0)
				draw_line(c+Vector2(-s*0.25,-s*0.8),c+Vector2(-s*0.25,s*0.6),cor,1.2)
				draw_line(c+Vector2(s*0.25,-s*0.6),c+Vector2(s*0.25,s*0.8),cor,1.2)
			"engrenagem":
				draw_arc(c,s*0.5,0,TAU,20,cor,2.0)
				for k in 8:
					var a = TAU*k/8
					draw_line(c+Vector2(cos(a),sin(a))*s*0.55,c+Vector2(cos(a),sin(a))*s*0.85,cor,2.5)
			"voltar":
				draw_arc(c,s*0.6,PI*0.9,PI*2.3,20,cor,2.0)
				draw_line(c+Vector2(-s*0.75,-s*0.05),c+Vector2(-s*0.6,s*0.3),cor,2.0)
				draw_line(c+Vector2(-s*0.6,-s*0.1),c+Vector2(-s*0.25,s*0.05),cor,2.0)
			"menu":
				for k in 3:
					var y = -s*0.5+k*s*0.5
					draw_line(c+Vector2(-s*0.7,y),c+Vector2(s*0.7,y),cor,2.0)
			_:
				draw_circle(c,s*0.3,cor)

# Faixa de anúncio ao centro: banda negra que esvanece nas pontas e texto serifado grande.
class Faixa extends Control:
	var texto = ""
	var cor = Color(0.89,0.76,0.48)
	var alfa = 0.0
	var fonte_faixa: Font

	func _draw():
		if alfa<=0.01:
			return
		var meio = size.y*0.5
		var altura = 70.0
		var passos = 30
		for i in passos:
			var a = float(i)/passos
			var largura = size.x/passos
			var dist = absf(a-0.5)*2.0
			draw_rect(Rect2(a*size.x,meio-altura*0.5,largura+1.0,altura),Color(0,0,0,0.72*alfa*(1.0-dist*dist)))
		if fonte_faixa:
			var tamanho = 38
			var largura_texto = fonte_faixa.get_string_size(texto,HORIZONTAL_ALIGNMENT_LEFT,-1,tamanho).x
			var pos = Vector2((size.x-largura_texto)*0.5,meio+tamanho*0.35)
			draw_string(fonte_faixa,pos+Vector2(2,2),texto,HORIZONTAL_ALIGNMENT_LEFT,-1,tamanho,Color(0,0,0,0.8*alfa))
			draw_string(fonte_faixa,pos,texto,HORIZONTAL_ALIGNMENT_LEFT,-1,tamanho,Color(cor.r,cor.g,cor.b,alfa))

# ---------------------------------------------------------------------------
# Construção
# ---------------------------------------------------------------------------

func construir(j):
	jogo = j
	layer = 2
	carregar_opcoes()
	criar_tema()
	hud.theme = tema
	hud.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(hud)
	criar_barras()
	criar_canto_superior_direito()
	criar_controlos()
	criar_cruz()
	criar_chefe()
	aviso.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	aviso.add_theme_color_override("font_color",COR_OSSO)
	aviso.add_theme_constant_override("outline_size",6)
	aviso.add_theme_color_override("font_outline_color",Color(0,0,0,0.85))
	aviso.mouse_filter = Control.MOUSE_FILTER_IGNORE
	posicionar(aviso,Vector2(0.5,0),Vector2(-230,58),Vector2(460,48))
	aviso.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hud.add_child(aviso)
	anuncio = Faixa.new()
	anuncio.fonte_faixa = fonte
	anuncio.mouse_filter = Control.MOUSE_FILTER_IGNORE
	anuncio.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(anuncio)
	criar_camada_menu()
	criar_ecra_titulo()

func criar_tema():
	fonte = SystemFont.new()
	fonte.font_names = PackedStringArray(FONTES_SERIFADAS)
	fonte.font_weight = 500
	tema = Theme.new()
	tema.default_font = fonte
	tema.default_font_size = 16
	tema.set_color("font_color","Label",COR_OSSO)
	tema.set_color("font_color","Button",COR_OSSO)
	tema.set_color("font_hover_color","Button",COR_OURO)
	tema.set_color("font_focus_color","Button",COR_OURO)
	tema.set_color("font_pressed_color","Button",Color.WHITE)
	tema.set_color("font_disabled_color","Button",COR_OSSO_ESCURO)
	var normal = StyleBoxFlat.new()
	normal.bg_color = Color(0,0,0,0.0)
	normal.content_margin_left = 18
	normal.content_margin_right = 18
	normal.content_margin_top = 6
	normal.content_margin_bottom = 6
	var realce = StyleBoxFlat.new()
	realce.bg_color = Color(0.6,0.46,0.2,0.16)
	realce.border_color = Color(0.89,0.76,0.48,0.75)
	realce.border_width_bottom = 1
	realce.border_width_top = 1
	realce.content_margin_left = 18
	realce.content_margin_right = 18
	realce.content_margin_top = 6
	realce.content_margin_bottom = 6
	tema.set_stylebox("normal","Button",normal)
	tema.set_stylebox("hover","Button",realce)
	tema.set_stylebox("focus","Button",realce)
	tema.set_stylebox("pressed","Button",realce)
	tema.set_stylebox("disabled","Button",normal)
	var painel = StyleBoxFlat.new()
	painel.bg_color = COR_FUNDO
	painel.border_color = Color(0.55,0.45,0.28,0.55)
	painel.set_border_width_all(1)
	painel.content_margin_left = 16
	painel.content_margin_right = 16
	painel.content_margin_top = 12
	painel.content_margin_bottom = 12
	tema.set_stylebox("panel","PanelContainer",painel)
	tema.set_stylebox("panel","Panel",painel)
	tema.set_color("default_color","RichTextLabel",COR_OSSO)
	tema.set_font("normal_font","RichTextLabel",fonte)
	tema.set_font_size("normal_font_size","RichTextLabel",15)

func posicionar(c:Control,ancora:Vector2,pos:Vector2,tam:Vector2):
	c.anchor_left = ancora.x
	c.anchor_right = ancora.x
	c.anchor_top = ancora.y
	c.anchor_bottom = ancora.y
	c.offset_left = pos.x
	c.offset_top = pos.y
	c.offset_right = pos.x+tam.x
	c.offset_bottom = pos.y+tam.y

func rotulo_pequeno(r:Label,tamanho:int,cor:Color):
	r.add_theme_font_size_override("font_size",tamanho)
	r.add_theme_color_override("font_color",cor)
	r.add_theme_constant_override("outline_size",5)
	r.add_theme_color_override("font_outline_color",Color(0,0,0,0.85))
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE

# Canto superior esquerdo: vida, vigor e peste (a peste enche à medida que contamina).
func criar_barras():
	barra_vida = BarraGotica.new()
	barra_vida.cor = COR_VIDA
	barra_vigor = BarraGotica.new()
	barra_vigor.cor = COR_VIGOR
	barra_peste = BarraGotica.new()
	barra_peste.cor = COR_PESTE
	barra_peste.valor = 0.0
	barra_peste.exibido = 0.0
	barra_peste.atraso = 0.0
	var y = 18.0
	for barra in [barra_vida,barra_vigor,barra_peste]:
		barra.mouse_filter = Control.MOUSE_FILTER_IGNORE
		posicionar(barra,Vector2.ZERO,Vector2(40,y),Vector2(200,9))
		hud.add_child(barra)
		y += 17.0
	var caveira = Icone.new()
	caveira.nome = "caveira"
	caveira.mouse_filter = Control.MOUSE_FILTER_IGNORE
	posicionar(caveira,Vector2.ZERO,Vector2(14,47),Vector2(20,20))
	hud.add_child(caveira)
	var coracao = Icone.new()
	coracao.nome = "brasa"
	coracao.cor = COR_VIDA
	coracao.mouse_filter = Control.MOUSE_FILTER_IGNORE
	posicionar(coracao,Vector2.ZERO,Vector2(14,12),Vector2(20,20))
	hud.add_child(coracao)
	rotulo_pequeno(rotulo_fase,15,COR_OURO)
	posicionar(rotulo_fase,Vector2.ZERO,Vector2(16,72),Vector2(360,22))
	hud.add_child(rotulo_fase)
	rotulo_pequeno(rotulo_recursos,13,COR_OSSO)
	posicionar(rotulo_recursos,Vector2.ZERO,Vector2(16,92),Vector2(360,20))
	hud.add_child(rotulo_recursos)

# Canto superior direito: minimapa com moldura, botão do menu, muralha e "Pular p/ Noite".
func criar_canto_superior_direito():
	mapa = jogo.criar_mapa(110.0)
	mapa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	posicionar(mapa,Vector2(1,0),Vector2(-122,12),Vector2(110,110))
	hud.add_child(mapa)
	botao_menu.flat = true
	botao_menu.focus_mode = Control.FOCUS_NONE
	posicionar(botao_menu,Vector2(1,0),Vector2(-170,12),Vector2(40,40))
	var icone = Icone.new()
	icone.nome = "menu"
	icone.mouse_filter = Control.MOUSE_FILTER_IGNORE
	icone.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	botao_menu.add_child(icone)
	botao_menu.pressed.connect(abrir_pausa)
	hud.add_child(botao_menu)
	rotulo_pequeno(rotulo_muralha,13,COR_OSSO)
	rotulo_muralha.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	posicionar(rotulo_muralha,Vector2(1,0),Vector2(-232,124),Vector2(220,20))
	hud.add_child(rotulo_muralha)
	pular.text = "Pular para a noite"
	pular.add_theme_font_size_override("font_size",14)
	pular.focus_mode = Control.FOCUS_NONE
	posicionar(pular,Vector2(1,0),Vector2(-182,146),Vector2(170,32))
	hud.add_child(pular)

func botao_redondo(texto:String,diametro:float)->Button:
	var b = Button.new()
	b.text = texto
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(diametro,diametro)
	b.size = Vector2(diametro,diametro)
	for estado_botao in ["normal","hover","pressed","focus"]:
		var caixa = StyleBoxFlat.new()
		caixa.bg_color = Color(0.04,0.035,0.03,0.78)
		if estado_botao=="pressed":
			caixa.bg_color = Color(0.35,0.12,0.06,0.85)
		caixa.border_color = Color(0.7,0.58,0.34,0.9)
		caixa.set_border_width_all(2)
		caixa.set_corner_radius_all(int(diametro*0.5))
		b.add_theme_stylebox_override(estado_botao,caixa)
	b.add_theme_font_size_override("font_size",13)
	return b

# Comandos táteis: analógico (esquerda), golpe/corrida (direita) e o pedido de interação ao centro.
func criar_controlos():
	var fundo = StyleBoxFlat.new()
	fundo.bg_color = Color(0.03,0.03,0.03,0.45)
	fundo.border_color = Color(0.6,0.5,0.3,0.6)
	fundo.set_border_width_all(2)
	fundo.set_corner_radius_all(50)
	analogico.add_theme_stylebox_override("panel",fundo)
	analogico.mouse_filter = Control.MOUSE_FILTER_IGNORE
	posicionar(analogico,Vector2(0,1),Vector2(16,-116),Vector2(100,100))
	hud.add_child(analogico)
	cursor.text = "●"
	cursor.add_theme_color_override("font_color",COR_OURO)
	cursor.add_theme_font_size_override("font_size",22)
	cursor.mouse_filter = Control.MOUSE_FILTER_IGNORE
	analogico.add_child(cursor)
	posicionar(acoes,Vector2.ONE,Vector2(-170,-150),Vector2(160,140))
	acoes.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud.add_child(acoes)
	var golpe = botao_redondo("Golpe",78)
	golpe.position = Vector2(76,56)
	golpe.pressed.connect(jogo.jogador.atacar)
	acoes.add_child(golpe)
	var corrida = botao_redondo("Correr",54)
	corrida.position = Vector2(8,80)
	corrida.pressed.connect(jogo.alternar_corrida)
	acoes.add_child(corrida)
	var brasa = Icone.new()
	brasa.nome = "brasa"
	brasa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	posicionar(brasa,Vector2.ONE,Vector2(-150,-182),Vector2(26,26))
	hud.add_child(brasa)
	rotulo_pequeno(rotulo_cinzas,20,COR_OSSO)
	posicionar(rotulo_cinzas,Vector2.ONE,Vector2(-122,-184),Vector2(110,28))
	hud.add_child(rotulo_cinzas)
	posicionar(contexto,Vector2(0.5,1),Vector2(-130,-60),Vector2(260,42))
	contexto.focus_mode = Control.FOCUS_NONE
	var prompt = StyleBoxFlat.new()
	prompt.bg_color = Color(0.02,0.02,0.02,0.72)
	prompt.border_color = Color(0.89,0.76,0.48,0.6)
	prompt.border_width_top = 1
	prompt.border_width_bottom = 1
	for estado_botao in ["normal","hover","pressed","focus"]:
		contexto.add_theme_stylebox_override(estado_botao,prompt)
	hud.add_child(contexto)

# Cruz de equipamento (como os atalhos de Elden Ring): lanterna em cima, armadura à esquerda,
# espada à direita e antídotos em baixo (tocar usa um antídoto).
func criar_cruz():
	posicionar(cruz,Vector2(0,1),Vector2(126,-150),Vector2(132,132))
	cruz.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud.add_child(cruz)
	var disposicao = {"lanterna":Vector2(44,0),"armadura":Vector2(0,44),"espada":Vector2(88,44),"frasco":Vector2(44,88)}
	for nome in disposicao:
		var b = Button.new()
		b.focus_mode = Control.FOCUS_NONE
		b.position = disposicao[nome]
		b.size = Vector2(44,44)
		var caixa = StyleBoxFlat.new()
		caixa.bg_color = Color(0.03,0.03,0.03,0.7)
		caixa.border_color = Color(0.6,0.5,0.3,0.75)
		caixa.set_border_width_all(1)
		for estado_botao in ["normal","hover","pressed","focus"]:
			b.add_theme_stylebox_override(estado_botao,caixa)
		var icone = Icone.new()
		icone.nome = nome
		icone.mouse_filter = Control.MOUSE_FILTER_IGNORE
		icone.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		b.add_child(icone)
		var numero = Label.new()
		rotulo_pequeno(numero,12,COR_OSSO)
		numero.position = Vector2(26,26)
		numero.size = Vector2(18,16)
		b.add_child(numero)
		if nome=="frasco":
			b.pressed.connect(jogo.tomar_antidoto)
		cruz.add_child(b)
		slots[nome] = numero

func criar_chefe():
	caixa_chefe.mouse_filter = Control.MOUSE_FILTER_IGNORE
	posicionar(caixa_chefe,Vector2(0.5,1),Vector2(-230,-118),Vector2(460,44))
	rotulo_pequeno(nome_chefe,16,COR_OSSO)
	caixa_chefe.add_child(nome_chefe)
	barra_chefe = BarraGotica.new()
	barra_chefe.cor = COR_SANGUE
	barra_chefe.custom_minimum_size = Vector2(460,8)
	barra_chefe.mouse_filter = Control.MOUSE_FILTER_IGNORE
	caixa_chefe.add_child(barra_chefe)
	caixa_chefe.hide()
	hud.add_child(caixa_chefe)

# Camada de menus (substitui o modal antigo): fundo negro, título a ouro, ornamentos e descrição.
func criar_camada_menu():
	camada_menu.theme = tema
	camada_menu.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	camada_menu.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(camada_menu)
	var escuro = ColorRect.new()
	escuro.color = Color(0,0,0,0.74)
	escuro.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	escuro.mouse_filter = Control.MOUSE_FILTER_IGNORE
	camada_menu.add_child(escuro)
	var centro = CenterContainer.new()
	centro.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	centro.mouse_filter = Control.MOUSE_FILTER_IGNORE
	camada_menu.add_child(centro)
	conteudo_menu.custom_minimum_size = Vector2(380,0)
	conteudo_menu.add_theme_constant_override("separation",6)
	centro.add_child(conteudo_menu)
	titulo_menu.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	titulo_menu.add_theme_font_size_override("font_size",28)
	titulo_menu.add_theme_color_override("font_color",COR_OURO)
	subtitulo_menu.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	subtitulo_menu.add_theme_font_size_override("font_size",14)
	subtitulo_menu.add_theme_color_override("font_color",COR_OSSO_ESCURO)
	subtitulo_menu.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	descricao_menu.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	descricao_menu.add_theme_font_size_override("font_size",13)
	descricao_menu.add_theme_color_override("font_color",COR_OSSO_ESCURO)
	descricao_menu.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	descricao_menu.custom_minimum_size = Vector2(380,36)
	lista_menu.add_theme_constant_override("separation",2)
	camada_menu.hide()

func ornamento(largura:float)->Ornamento:
	var o = Ornamento.new()
	o.custom_minimum_size = Vector2(largura,12)
	o.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return o

func limpar(no:Node):
	for filho in no.get_children():
		no.remove_child(filho)
		filho.queue_free()

# Ecrã-título: o mundo continua a orbitar atrás, título serifado, ornamento e "Toque para começar".
func criar_ecra_titulo():
	ecra_titulo.theme = tema
	ecra_titulo.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ecra_titulo.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(ecra_titulo)
	var veu = ColorRect.new()
	veu.color = Color(0,0,0,0.45)
	veu.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	veu.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ecra_titulo.add_child(veu)
	var caixa = VBoxContainer.new()
	caixa.alignment = BoxContainer.ALIGNMENT_CENTER
	caixa.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	caixa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	caixa.add_theme_constant_override("separation",10)
	ecra_titulo.add_child(caixa)
	var titulo = Label.new()
	titulo.text = "A CINZA DE OAKHAVEN"
	titulo.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	titulo.add_theme_font_size_override("font_size",44)
	titulo.add_theme_color_override("font_color",COR_OURO)
	titulo.add_theme_constant_override("outline_size",8)
	titulo.add_theme_color_override("font_outline_color",Color(0,0,0,0.9))
	caixa.add_child(titulo)
	var linha = HBoxContainer.new()
	linha.alignment = BoxContainer.ALIGNMENT_CENTER
	linha.add_child(ornamento(420))
	caixa.add_child(linha)
	var subtitulo = Label.new()
	subtitulo.text = "Anno Domini 1349 · O ano da Peste Negra"
	subtitulo.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	subtitulo.add_theme_font_size_override("font_size",16)
	subtitulo.add_theme_color_override("font_color",COR_OSSO)
	caixa.add_child(subtitulo)
	var espaco = Control.new()
	espaco.custom_minimum_size = Vector2(0,60)
	caixa.add_child(espaco)
	convite.text = "Toque para começar"
	convite.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	convite.add_theme_font_size_override("font_size",18)
	convite.add_theme_color_override("font_color",COR_OSSO)
	caixa.add_child(convite)
	ecra_titulo.hide()

# ---------------------------------------------------------------------------
# Ecrã-título e menus
# ---------------------------------------------------------------------------

func mostrar_titulo():
	hud.hide()
	camada_menu.hide()
	ecra_titulo.show()

func _input(e):
	if ecra_titulo.visible:
		var tocou = false
		if e is InputEventScreenTouch and e.pressed:
			tocou = true
		if e is InputEventMouseButton and e.pressed:
			tocou = true
		if e is InputEventKey and e.pressed and not e.echo:
			tocou = true
		if tocou:
			ecra_titulo.hide()
			get_viewport().set_input_as_handled()
			jogo.menu_principal()
		return
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode==KEY_ESCAPE or e.keycode==KEY_TAB:
			if jogo.estado=="jogo" and jogo.menu=="":
				abrir_pausa()
				get_viewport().set_input_as_handled()
			elif jogo.menu=="pausa":
				jogo.fechar()
				get_viewport().set_input_as_handled()

# Abre um menu com título (e subtítulo opcional); as opções entram com opcao().
func abrir_menu(titulo:String,subtitulo:=""):
	limpar(conteudo_menu)
	limpar(lista_menu)
	conteudo_menu.add_child(titulo_menu)
	titulo_menu.text = titulo.to_upper()
	var linha = CenterContainer.new()
	linha.add_child(ornamento(360))
	conteudo_menu.add_child(linha)
	if subtitulo!="":
		subtitulo_menu.text = subtitulo
		conteudo_menu.add_child(subtitulo_menu)
	conteudo_menu.add_child(lista_menu)
	var linha2 = CenterContainer.new()
	linha2.add_child(ornamento(360))
	conteudo_menu.add_child(linha2)
	descricao_menu.text = ""
	conteudo_menu.add_child(descricao_menu)
	hud.hide()
	ecra_titulo.hide()
	camada_menu.show()

func opcao(texto:String,acao:Callable,descricao:=""):
	var b = Button.new()
	b.text = texto
	b.custom_minimum_size = Vector2(360,38)
	b.alignment = HORIZONTAL_ALIGNMENT_CENTER
	b.add_theme_font_size_override("font_size",17)
	b.pressed.connect(acao)
	var texto_descricao = descricao
	b.focus_entered.connect(func(): descricao_menu.text = texto_descricao)
	b.mouse_entered.connect(func(): descricao_menu.text = texto_descricao)
	lista_menu.add_child(b)
	if lista_menu.get_child_count()==1:
		b.call_deferred("grab_focus")
		descricao_menu.text = descricao
	return b

func fechar_menu():
	camada_menu.hide()
	hud.show()

# ---------------------------------------------------------------------------
# Menu de pausa (Equipamento, Inventário, Estado, Mapa, Sistema)
# ---------------------------------------------------------------------------

func abrir_pausa():
	if jogo.estado!="jogo":
		return
	jogo.menu = "pausa"
	jogo.jogador.ativo = false
	jogo.jogador.eixo = Vector2.ZERO
	limpar(conteudo_menu)
	limpar(lista_menu)
	conteudo_menu.add_child(titulo_menu)
	titulo_menu.text = "MENU"
	var linha = CenterContainer.new()
	linha.add_child(ornamento(420))
	conteudo_menu.add_child(linha)
	var grelha = GridContainer.new()
	grelha.columns = 3
	grelha.add_theme_constant_override("h_separation",10)
	grelha.add_theme_constant_override("v_separation",10)
	var centro = CenterContainer.new()
	centro.add_child(grelha)
	conteudo_menu.add_child(centro)
	var entradas = [
		["Equipamento","espada","Armas, armadura consagrada e lanterna do Vigia.",mostrar_equipamento],
		["Inventário","pergaminho","Cinzas, materiais, antídotos e água recolhida.",mostrar_inventario],
		["Estado","olho","Atributos do Vigia e situação de Oakhaven.",mostrar_estado],
		["Mapa","mapa","Os três anéis de muralhas, altares, teleportes e ameaças.",mostrar_mapa],
		["Sistema","engrenagem","Volume, sensibilidade da câmara, brilho e regresso ao título.",mostrar_sistema],
		["Voltar","voltar","Regressar à vigília.",jogo.fechar],
	]
	var primeiro = true
	for entrada in entradas:
		var b = Button.new()
		b.custom_minimum_size = Vector2(124,92)
		b.text = entrada[0]
		b.vertical_icon_alignment = VERTICAL_ALIGNMENT_BOTTOM
		b.alignment = HORIZONTAL_ALIGNMENT_CENTER
		var moldura = StyleBoxFlat.new()
		moldura.bg_color = Color(0.04,0.035,0.03,0.85)
		moldura.border_color = Color(0.55,0.45,0.28,0.6)
		moldura.set_border_width_all(1)
		moldura.content_margin_top = 52
		var realce = moldura.duplicate()
		realce.border_color = Color(0.89,0.76,0.48,0.95)
		realce.bg_color = Color(0.16,0.12,0.06,0.9)
		b.add_theme_stylebox_override("normal",moldura)
		b.add_theme_stylebox_override("hover",realce)
		b.add_theme_stylebox_override("focus",realce)
		b.add_theme_stylebox_override("pressed",realce)
		var icone = Icone.new()
		icone.nome = entrada[1]
		icone.mouse_filter = Control.MOUSE_FILTER_IGNORE
		icone.position = Vector2(42,10)
		icone.size = Vector2(40,40)
		b.add_child(icone)
		var texto_descricao:String = entrada[2]
		b.focus_entered.connect(func(): descricao_menu.text = texto_descricao)
		b.mouse_entered.connect(func(): descricao_menu.text = texto_descricao)
		b.pressed.connect(entrada[3])
		grelha.add_child(b)
		if primeiro:
			b.call_deferred("grab_focus")
			primeiro = false
	var linha2 = CenterContainer.new()
	linha2.add_child(ornamento(420))
	conteudo_menu.add_child(linha2)
	descricao_menu.text = entradas[0][2]
	conteudo_menu.add_child(descricao_menu)
	hud.hide()
	camada_menu.show()

# Painel de detalhe: lista de entradas à esquerda e descrição à direita (como os menus de itens).
func painel_detalhe(titulo:String,entradas:Array):
	limpar(conteudo_menu)
	conteudo_menu.add_child(titulo_menu)
	titulo_menu.text = titulo.to_upper()
	var linha = CenterContainer.new()
	linha.add_child(ornamento(520))
	conteudo_menu.add_child(linha)
	var corpo = HBoxContainer.new()
	corpo.add_theme_constant_override("separation",14)
	var coluna = VBoxContainer.new()
	coluna.custom_minimum_size = Vector2(230,0)
	var caixa_texto = PanelContainer.new()
	caixa_texto.custom_minimum_size = Vector2(300,220)
	var texto = RichTextLabel.new()
	texto.bbcode_enabled = true
	texto.fit_content = true
	texto.scroll_active = false
	texto.custom_minimum_size = Vector2(268,190)
	caixa_texto.add_child(texto)
	corpo.add_child(coluna)
	corpo.add_child(caixa_texto)
	conteudo_menu.add_child(corpo)
	var primeiro = true
	for entrada in entradas:
		var b = Button.new()
		b.text = entrada[0]
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.custom_minimum_size = Vector2(230,34)
		var descricao:String = entrada[1]
		b.focus_entered.connect(func(): texto.text = descricao)
		b.mouse_entered.connect(func(): texto.text = descricao)
		if entrada.size()>2:
			b.pressed.connect(entrada[2])
		coluna.add_child(b)
		if primeiro:
			texto.text = descricao
			b.call_deferred("grab_focus")
			primeiro = false
	var voltar = Button.new()
	voltar.text = "Voltar"
	voltar.alignment = HORIZONTAL_ALIGNMENT_LEFT
	voltar.custom_minimum_size = Vector2(230,34)
	voltar.add_theme_color_override("font_color",COR_OSSO_ESCURO)
	voltar.pressed.connect(abrir_pausa)
	coluna.add_child(voltar)
	if entradas.is_empty():
		voltar.call_deferred("grab_focus")

func mostrar_equipamento():
	var j = jogo.jogador
	var custo = "—"
	if j.nivel<3:
		custo = "%d cinzas" % jogo.CUSTO_NIVEL[j.nivel]
	painel_detalhe("Equipamento",[
		["Espada de Veios Rubros  +%d" % j.espada,"[color=#e2c27a]Espada de Veios Rubros[/color]\nLâmina escura com veios vermelhos e uma gema rubra no pomo.\n\nDano por golpe: [b]%d[/b]\nAlcance: [b]%.1f m[/b]\n\n[color=#8f8775]Melhorar na Forja: 5 madeira + 3 pedra (máx. +3).[/color]" % [2+j.espada,2.5+0.55*j.espada]],
		["Armadura Espinhosa  +%d" % j.armadura,"[color=#e2c27a]Armadura Espinhosa[/color]\nPlacas negras com espinhos e manto de pele.\n\nReduz [b]%.1f[/b] de dano por golpe.\nVida máxima: [b]%d[/b]\n\n[color=#8f8775]Reforçar na Forja: 5 madeira + 3 pedra (máx. +3).[/color]" % [j.armadura*1.8,int(jogo.vida_maxima())]],
		["Consagração  %d/3" % j.nivel,"[color=#e2c27a]Consagração das Cinzas[/color]\nCinzas dos caídos queimadas no Altar.\n\n+15 de vida máxima e vigor mais rápido por nível.\nPróximo nível: [b]%s[/b]" % custo],
		["Lanterna do Vigia  +%d" % j.runa,"[color=#e2c27a]Lanterna do Vigia[/color]\nÓleo e vidro presos ao cinto. A luz afasta a peste.\n\nAlcance extra: [b]%.1f m[/b]\nPeste curada por segundo: [b]%.2f[/b]" % [j.runa*1.5,0.45*j.runa]],
	])

func mostrar_inventario():
	painel_detalhe("Inventário",[
		["Cinzas  ×%d" % jogo.cinzas,"[color=#e2c27a]Cinzas dos Caídos[/color]\nBrasas recolhidas dos inimigos derrotados.\nConsagram a armadura no Altar de Cinzas e purificam a água do poço."],
		["Madeira  ×%d" % jogo.madeira,"[color=#e2c27a]Madeira[/color]\nCortada dos pinheiros mortos e trazida pelos moradores.\nRepara muralhas, ergue barricadas e alimenta a forja."],
		["Pedra  ×%d" % jogo.pedra,"[color=#e2c27a]Pedra[/color]\nArrancada às rochas da floresta.\nReforça muralhas e paga defensores e melhorias."],
		["Antídoto  ×%d" % jogo.antidotos,"[color=#e2c27a]Antídoto[/color]\nDestilado na Enfermaria da Peste.\nReduz a peste em 40.\n\n[color=#8f8775]Toque para usar.[/color]",usar_antidoto_inventario],
		["Água turva  ×%d" % jogo.agua,"[color=#e2c27a]Água do Poço[/color]\nÁgua contaminada da Vila Baixa (máx. 5).\nDestila-se em antídoto na enfermaria ou purifica-se com cinzas."],
	])

func usar_antidoto_inventario():
	if jogo.antidotos<=0:
		return
	jogo.antidotos -= 1
	jogo.peste = maxf(0,jogo.peste-40)
	notificar("O antídoto queima a peste nas veias.")
	mostrar_inventario()

func mostrar_estado():
	var fase = "Dia"
	if jogo.noite:
		fase = "Noite"
	if jogo.dia==13:
		fase = "Lua de Sangue"
	var setor = mini(2,jogo.terra.setor)
	var defensores = jogo.vivos(jogo.guardas)
	var moradores = 0
	for a in jogo.moradores:
		if a.pv>0:
			moradores += 1
	var texto = "[color=#e2c27a]O Vigia[/color]\nVida: [b]%d / %d[/b]\nVigor: [b]%d[/b]\nPeste: [b]%d%%[/b]\nConsagração: [b]%d/3[/b]\n\n[color=#e2c27a]Oakhaven[/color]\n%s %d de 13\nDistrito: [b]%s[/b]\nMuralha: [b]%d / %d[/b]\nDefensores: [b]%d[/b]   Moradores: [b]%d[/b]" % [
		ceili(jogo.vida),ceili(jogo.vida_maxima()),ceili(jogo.jogador.vigor),ceili(jogo.peste),jogo.jogador.nivel,
		fase,jogo.dia,jogo.DISTRITOS[setor],jogo.terra.hp[setor],jogo.terra.max_hp[setor],defensores,moradores]
	painel_detalhe("Estado",[["Atributos",texto]])

func mostrar_mapa():
	limpar(conteudo_menu)
	conteudo_menu.add_child(titulo_menu)
	titulo_menu.text = "MAPA"
	var linha = CenterContainer.new()
	linha.add_child(ornamento(360))
	conteudo_menu.add_child(linha)
	var centro = CenterContainer.new()
	var grande = jogo.criar_mapa(300.0)
	grande.custom_minimum_size = Vector2(300,300)
	centro.add_child(grande)
	conteudo_menu.add_child(centro)
	var legenda = Label.new()
	legenda.text = "Vermelho: inimigos · Azul: defensores · Verde-água: moradores · Laranja: altares · Carmesim: teleportes"
	legenda.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	legenda.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	legenda.custom_minimum_size = Vector2(380,0)
	legenda.add_theme_font_size_override("font_size",12)
	legenda.add_theme_color_override("font_color",COR_OSSO_ESCURO)
	conteudo_menu.add_child(legenda)
	var voltar = Button.new()
	voltar.text = "Voltar"
	voltar.pressed.connect(abrir_pausa)
	conteudo_menu.add_child(voltar)
	voltar.call_deferred("grab_focus")

# Sistema: volume, sensibilidade da câmara e brilho (guardados em user://opcoes.cfg).
func mostrar_sistema(no_titulo:=false):
	limpar(conteudo_menu)
	conteudo_menu.add_child(titulo_menu)
	titulo_menu.text = "SISTEMA"
	var linha = CenterContainer.new()
	linha.add_child(ornamento(360))
	conteudo_menu.add_child(linha)
	var grelha = GridContainer.new()
	grelha.columns = 2
	grelha.add_theme_constant_override("h_separation",16)
	grelha.add_theme_constant_override("v_separation",12)
	var ajustes = [
		["Volume",0.0,1.0,volume,ajustar_volume],
		["Sensibilidade da câmara",0.4,2.0,sensibilidade,ajustar_sensibilidade],
		["Brilho",0.8,1.4,brilho,ajustar_brilho],
	]
	var primeiro = true
	for ajuste in ajustes:
		var nome = Label.new()
		nome.text = ajuste[0]
		grelha.add_child(nome)
		var barra = HSlider.new()
		barra.min_value = ajuste[1]
		barra.max_value = ajuste[2]
		barra.step = 0.05
		barra.value = ajuste[3]
		barra.custom_minimum_size = Vector2(180,24)
		barra.value_changed.connect(ajuste[4])
		grelha.add_child(barra)
		if primeiro:
			barra.call_deferred("grab_focus")
			primeiro = false
	var centro = CenterContainer.new()
	centro.add_child(grelha)
	conteudo_menu.add_child(centro)
	var linha2 = CenterContainer.new()
	linha2.add_child(ornamento(360))
	conteudo_menu.add_child(linha2)
	if no_titulo:
		var voltar_titulo = Button.new()
		voltar_titulo.text = "Voltar"
		voltar_titulo.pressed.connect(sair_sistema_titulo)
		conteudo_menu.add_child(voltar_titulo)
	else:
		var sair = Button.new()
		sair.text = "Regressar ao ecrã-título"
		sair.pressed.connect(regressar_ao_titulo)
		conteudo_menu.add_child(sair)
		var voltar = Button.new()
		voltar.text = "Voltar"
		voltar.pressed.connect(sair_sistema_pausa)
		conteudo_menu.add_child(voltar)
	hud.hide()
	camada_menu.show()

func ajustar_volume(v:float):
	volume = v
	aplicar_opcoes()

func ajustar_sensibilidade(v:float):
	sensibilidade = v
	aplicar_opcoes()

func ajustar_brilho(v:float):
	brilho = v
	aplicar_opcoes()

func sair_sistema_titulo():
	guardar_opcoes()
	jogo.menu_principal()

func sair_sistema_pausa():
	guardar_opcoes()
	abrir_pausa()

func regressar_ao_titulo():
	guardar_opcoes()
	jogo.salvar()
	jogo.reiniciar()

func carregar_opcoes():
	var c = ConfigFile.new()
	if c.load(OPCOES)==OK:
		volume = float(c.get_value("opcoes","volume",volume))
		sensibilidade = float(c.get_value("opcoes","sensibilidade",sensibilidade))
		brilho = float(c.get_value("opcoes","brilho",brilho))
	aplicar_opcoes()

func guardar_opcoes():
	var c = ConfigFile.new()
	c.set_value("opcoes","volume",volume)
	c.set_value("opcoes","sensibilidade",sensibilidade)
	c.set_value("opcoes","brilho",brilho)
	c.save(OPCOES)

func aplicar_opcoes():
	AudioServer.set_bus_volume_db(0,linear_to_db(maxf(volume,0.001)))
	AudioServer.set_bus_mute(0,volume<=0.001)
	if jogo:
		jogo.sensibilidade = sensibilidade
		jogo.brilho = brilho
		if jogo.ambiente:
			jogo.ambiente.tonemap_exposure = 1.1*brilho

# ---------------------------------------------------------------------------
# HUD em jogo
# ---------------------------------------------------------------------------

func atualizar():
	var j = jogo
	barra_vida.custom_minimum_size = Vector2.ZERO
	var largura = 160.0+j.vida_maxima()*0.6
	barra_vida.offset_right = barra_vida.offset_left+largura
	barra_vida.definir(j.vida/maxf(j.vida_maxima(),1.0))
	barra_vigor.offset_right = barra_vigor.offset_left+150.0+j.jogador.nivel*15.0
	barra_vigor.definir(j.jogador.vigor/100.0)
	barra_peste.definir(j.peste/100.0)
	var fase = "Dia"
	if j.noite:
		fase = "Noite"
	if j.dia==13:
		fase = "Lua de Sangue"
	var segundos = ceili(j.tempo)
	rotulo_fase.text = "%s %d  ·  %d:%02d" % [fase,j.dia,int(segundos/60),segundos%60]
	rotulo_recursos.text = "Madeira %d   Pedra %d   Água %d" % [j.madeira,j.pedra,j.agua]
	rotulo_cinzas.text = str(j.cinzas)
	var setor = mini(2,j.terra.setor)
	rotulo_muralha.text = "%s · Muralha %d/%d" % [j.DISTRITOS[setor],j.terra.hp[setor],j.terra.max_hp[setor]]
	slots["espada"].text = "+%d" % j.jogador.espada
	slots["armadura"].text = "+%d" % j.jogador.armadura
	slots["lanterna"].text = "+%d" % j.jogador.runa
	slots["frasco"].text = str(j.antidotos)
	pular.visible = not j.noite
	mapa.queue_redraw()
	atualizar_chefe()

# Barra de chefe: o chefe vivo mais próximo a menos de 45 m (lobisomem às portas ou vampiro na arena).
func atualizar_chefe():
	var chefe = {}
	var melhor = 45.0*45.0
	var candidatos = jogo.chefes.duplicate()
	for e in jogo.inimigos:
		if e.classe==3:
			candidatos.append(e)
	for e in candidatos:
		var d = e.p.distance_squared_to(jogo.jogador.position)
		if d<melhor and not e.morto:
			melhor = d
			chefe = e
	if chefe.is_empty():
		caixa_chefe.hide()
		return
	var nomes = {"Lobisomem":"Lobisomem Negro","Vampiro":"Vampiro Alado"}
	nome_chefe.text = nomes.get(chefe.tipo,chefe.tipo)
	barra_chefe.definir(float(chefe.pv)/maxf(float(chefe.get("pv_max",chefe.pv)),1.0))
	caixa_chefe.show()

func notificar(texto:String):
	aviso.text = texto
	aviso_t = 3.2
	aviso.modulate.a = 1.0

func anunciar(texto:String,cor:=COR_OURO,duracao:=3.0):
	anuncio.texto = texto
	anuncio.cor = cor
	anuncio_t = duracao
	anuncio_duracao = duracao
	anuncio.alfa = 0.0

func joystick(eixo:Vector2):
	cursor.position = Vector2(40,30)+eixo*32

func _process(dt):
	tempo += dt
	if ecra_titulo.visible:
		convite.modulate.a = 0.45+0.55*absf(sin(tempo*1.6))
	if aviso_t>0.0:
		aviso_t -= dt
		aviso.modulate.a = clampf(aviso_t/0.6,0.0,1.0)
	if anuncio_t>0.0:
		anuncio_t -= dt
		var entrada = clampf((anuncio_duracao-anuncio_t)/0.5,0.0,1.0)
		var saida = clampf(anuncio_t/0.8,0.0,1.0)
		anuncio.alfa = minf(entrada,saida)
		anuncio.queue_redraw()
	elif anuncio.alfa>0.0:
		anuncio.alfa = 0.0
		anuncio.queue_redraw()
