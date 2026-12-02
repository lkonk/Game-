# jogador.gd
# O Vigia de Oakhaven + sistema compartilhado de sprites 2.5D (HD-2D).
# Folhas .jpeg com fundo cinza neutro: Sprite3D recorta 1 quadro (hframes/vframes ou região) e um
# ShaderMaterial espacial faz billboard em Y, descarta o fundo, espelha conforme câmera/movimento
# e ondula as vestes com o vento. Sem as folhas, cai no gerador procedural antigo.
# Memória: 1 ShaderMaterial por folha (partilhado); quadro, direção, vento e flash são
# "instance uniforms" por Sprite3D. As folhas grandes são reduzidas ao carregar e as dos chefes
# são libertadas quando deixam de ser usadas.
extends CharacterBody3D

signal golpe
signal passo(pedra:bool)

const SHADER_SPRITE = """shader_type spatial;
render_mode cull_disabled, depth_draw_opaque, diffuse_lambert_wrap, specular_disabled;

uniform sampler2D folha : source_color, filter_linear_mipmap, repeat_disable;
uniform vec3 cor_fundo : source_color = vec3(0.78, 0.78, 0.78);
uniform float limiar_fundo = 0.085;
uniform float suavidade_fundo = 0.035;
uniform vec3 tinta : source_color = vec3(0.95, 0.93, 0.9);
uniform float luz_minima = 0.24;
instance uniform vec4 quadro_uv = vec4(0.0, 0.0, 1.0, 1.0);
instance uniform float vento = 0.4;
instance uniform float flash = 0.0;
instance uniform float inclinacao = 0.0;
instance uniform vec2 escala_anim = vec2(1.0, 1.0);
instance uniform float meia_altura = 0.95;

varying float semente;

void vertex() {
	// Animação procedural no espaço do quad, com pivô nos pés: achatamento e inclinação.
	float altura_pe = VERTEX.y + meia_altura;
	VERTEX.x *= escala_anim.x;
	VERTEX.y = altura_pe * escala_anim.y - meia_altura;
	VERTEX.x += altura_pe * inclinacao;
	// Billboard com eixo Y fixo (equivalente a BILLBOARD_FIXED_Y).
	vec3 cima = vec3(0.0, 1.0, 0.0);
	vec3 eixo_x = normalize(cross(cima, INV_VIEW_MATRIX[2].xyz));
	vec3 eixo_z = normalize(cross(INV_VIEW_MATRIX[0].xyz, cima));
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(vec4(eixo_x, 0.0), vec4(cima, 0.0), vec4(eixo_z, 0.0), MODEL_MATRIX[3]);
	MODELVIEW_MATRIX = MODELVIEW_MATRIX * mat4(
		vec4(length(MODEL_MATRIX[0].xyz), 0.0, 0.0, 0.0),
		vec4(0.0, length(MODEL_MATRIX[1].xyz), 0.0, 0.0),
		vec4(0.0, 0.0, length(MODEL_MATRIX[2].xyz), 0.0),
		vec4(0.0, 0.0, 0.0, 1.0));
	MODELVIEW_NORMAL_MATRIX = mat3(MODELVIEW_MATRIX);
	semente = MODEL_MATRIX[3].x * 0.7 + MODEL_MATRIX[3].z * 0.3;
}

void fragment() {
	// O espelhamento vem do flip_h do Sprite3D (UV já invertido dentro do quadro).
	vec2 tamanho = quadro_uv.zw - quadro_uv.xy;
	vec2 local = (UV - quadro_uv.xy) / tamanho;
	float veste = smoothstep(0.45, 1.0, local.y);
	local.x += sin(TIME * 2.6 + local.y * 18.0 + semente) * 0.006 * vento * veste;
	local.x += sin(TIME * 4.1 + local.y * 31.0 + semente * 1.7) * 0.0025 * vento * veste;
	local = clamp(local, vec2(0.002), vec2(0.998));
	vec4 c = texture(folha, quadro_uv.xy + local * tamanho);
	float saturacao = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
	float distancia = distance(c.rgb, cor_fundo) + saturacao * 0.6;
	float alfa = smoothstep(limiar_fundo, limiar_fundo + suavidade_fundo, distancia);
	if (alfa < 0.5) {
		discard;
	}
	vec3 cor = c.rgb * tinta;
	ALBEDO = mix(cor, vec3(0.9, 0.12, 0.08), flash);
	// Luz mínima própria: o sprite nunca vira silhueta preta contra a luz.
	EMISSION = cor * luz_minima + vec3(0.75, 0.08, 0.05) * flash * 0.8;
	ROUGHNESS = 0.95;
}"""

# Descrição das folhas de sprites (medidas em pixels nas imagens originais).
# "quadros": lista explícita de retângulos (região por quadro).
# "faixa" + "colunas": região da linha subdividida com hframes.
# "grade": hframes x vframes sobre a imagem inteira.
# "alternativos": nomes de ficheiro aceites além do nome principal (ex.: o upload original IMG_*.jpeg).
# "esquerda": o quadro de perfil da folha (ou da linha) olha para a esquerda; o shader espelha ao contrário.
const FOLHAS = {
	"personagens_dark_fantasy": {"pasta": "sprites", "alternativos": ["IMG_2485"], "cor_fundo": Color(0.773,0.769,0.761), "limiar": 0.085,
		"linhas": [
			{"quadros": [Rect2(30,85,330,515), Rect2(400,85,300,515), Rect2(760,85,250,515), Rect2(1170,85,220,300)]},
			{"quadros": [Rect2(20,694,360,525), Rect2(390,694,330,525), Rect2(775,694,160,525), Rect2(1180,694,210,300)]},
			{"quadros": [Rect2(60,1324,430,554), Rect2(500,1324,410,554), Rect2(900,1324,210,554), Rect2(1130,1324,260,300)]},
			{"quadros": [Rect2(100,1971,460,548), Rect2(560,1971,330,548), Rect2(870,1971,220,548), Rect2(1370,1971,280,548)]},
		]},
	"inimigos_peste": {"pasta": "sprites", "alternativos": ["IMG_2484"], "cor_fundo": Color(0.761,0.761,0.761), "limiar": 0.085,
		"linhas": [
			{"quadros": [Rect2(98,85,209,328), Rect2(389,85,239,328), Rect2(685,85,168,328), Rect2(913,85,152,328), Rect2(1119,85,151,328), Rect2(1339,85,171,328), Rect2(1550,85,170,328)]},
			{"quadros": [Rect2(118,514,179,341), Rect2(429,514,177,341), Rect2(690,514,178,341), Rect2(929,514,146,341), Rect2(1137,514,147,341), Rect2(1350,514,178,341), Rect2(1560,514,177,341)]},
			{"quadros": [Rect2(102,968,219,368), Rect2(413,968,215,368), Rect2(672,968,218,368), Rect2(942,968,145,368), Rect2(1153,968,144,368), Rect2(1344,968,202,368), Rect2(1552,968,201,368)]},
			{"quadros": [Rect2(97,1434,279,436), Rect2(402,1434,253,436), Rect2(670,1434,238,436), Rect2(929,1434,177,436), Rect2(1149,1434,150,436), Rect2(1350,1434,171,436), Rect2(1557,1434,169,436)]},
		]},
	"npcs_dark_fantasy": {"pasta": "sprites", "alternativos": ["IMG_2489"], "cor_fundo": Color(0.78,0.78,0.776), "limiar": 0.085,
		"linhas": [
			{"faixa": Rect2(0,14,1792,309), "colunas": 8, "esquerda": true},
			{"faixa": Rect2(0,325,1792,310), "colunas": 8, "esquerda": true},
			{"faixa": Rect2(0,652,1792,359), "colunas": 8, "esquerda": true},
			{"faixa": Rect2(0,1046,1792,325), "colunas": 8, "esquerda": true},
			{"faixa": Rect2(0,1388,1792,331), "colunas": 8},
			{"faixa": Rect2(0,1770,1792,288), "colunas": 8},
			{"faixa": Rect2(0,2069,1792,326), "colunas": 8, "esquerda": true},
		]},
	"chefe_teresa": {"pasta": "sprites", "alternativos": ["IMG_2486"], "cor_fundo": Color(0.757,0.757,0.757), "limiar": 0.05, "esquerda": true,
		"linhas": [
			{"faixa": Rect2(25,49,1767,447), "colunas": 7},
			{"faixa": Rect2(25,559,1767,425), "colunas": 7},
			{"faixa": Rect2(25,1059,1767,438), "colunas": 7},
			{"faixa": Rect2(0,1549,1792,432), "colunas": 5},
			{"faixa": Rect2(0,2028,1792,332), "colunas": 5},
		]},
	"chefe_carcereiro": {"pasta": "sprites", "alternativos": ["IMG_2487"], "cor_fundo": Color(0.796,0.796,0.796), "limiar": 0.085, "esquerda": true,
		"linhas": [
			{"faixa": Rect2(0,32,1792,431), "colunas": 5},
			{"faixa": Rect2(0,479,1792,409), "colunas": 5},
			{"faixa": Rect2(0,922,1792,407), "colunas": 5},
			{"faixa": Rect2(0,1361,1792,571), "colunas": 5},
			{"faixa": Rect2(0,1988,1792,392), "colunas": 5},
		]},
	"chefe_arcebispo": {"pasta": "sprites", "alternativos": ["IMG_2488"], "cor_fundo": Color(0.788,0.788,0.788), "limiar": 0.085, "esquerda": true,
		"linhas": [
			{"faixa": Rect2(0,43,1792,444), "colunas": 4},
			{"faixa": Rect2(0,526,1792,441), "colunas": 4},
			{"faixa": Rect2(0,970,1792,477), "colunas": 4},
			{"faixa": Rect2(0,1508,1792,404), "colunas": 4},
			{"faixa": Rect2(0,1971,1792,414), "colunas": 4},
		]},
	# Folha opcional de efeitos (rastros de espada, esporos, fumaça, círculos rúnicos): grade 4x4.
	"efeitos_combate_dark": {"pasta": "vfx", "alternativos": ["efeitos_combate"], "cor_fundo": Color(0.78,0.78,0.78), "limiar": 0.09,
		"grade": Vector2i(4,4)},
}

# Quadros por direção: Vector2i(coluna, linha relativa à linha base do ator).
# Na folha de NPCs cada linha traz dois moradores (colunas 0-3 e 4-7: frente, 3/4, perfil, costas).
const VISUAIS = {
	"Vigia": {"folha": "personagens_dark_fantasy", "linha": 0,
		"frente": [Vector2i(0,0), Vector2i(1,0)], "lado": [Vector2i(2,0)], "costas": [Vector2i(3,0)],
		"ataque": [Vector2i(0,0)]},
	"Aldeão": {"folha": "npcs_dark_fantasy", "linha": 0,
		"frente": [Vector2i(0,0), Vector2i(1,0)], "lado": [Vector2i(2,0)], "costas": [Vector2i(3,0)]},
	"Guarda": {"folha": "npcs_dark_fantasy", "linha": 6,
		"frente": [Vector2i(0,0), Vector2i(1,0)], "lado": [Vector2i(2,0)], "costas": [Vector2i(3,0)]},
	"Rastejador": {"folha": "inimigos_peste", "linha": 0,
		"frente": [Vector2i(0,0), Vector2i(1,0)], "lado": [Vector2i(3,0), Vector2i(4,0)], "costas": [Vector2i(5,0), Vector2i(6,0)]},
	"Xamã": {"folha": "inimigos_peste", "linha": 1,
		"frente": [Vector2i(0,0), Vector2i(1,0)], "lado": [Vector2i(3,0), Vector2i(4,0)], "costas": [Vector2i(5,0), Vector2i(6,0)]},
	"Bruto": {"folha": "inimigos_peste", "linha": 2,
		"frente": [Vector2i(0,0), Vector2i(1,0)], "lado": [Vector2i(3,0), Vector2i(4,0)], "costas": [Vector2i(5,0), Vector2i(6,0)]},
	"Elite": {"folha": "inimigos_peste", "linha": 3,
		"frente": [Vector2i(0,0), Vector2i(1,0)], "lado": [Vector2i(3,0), Vector2i(4,0)], "costas": [Vector2i(5,0), Vector2i(6,0)]},
	"Carcereiro": {"folha": "chefe_carcereiro", "linha": 0,
		"frente": [Vector2i(0,0), Vector2i(1,0)], "lado": [Vector2i(3,0), Vector2i(3,1)], "costas": [Vector2i(4,0), Vector2i(4,1)],
		"ataque": [Vector2i(0,3), Vector2i(1,3), Vector2i(2,3)]},
	"Arcebispo": {"folha": "chefe_arcebispo", "linha": 0,
		"frente": [Vector2i(0,0), Vector2i(0,1)], "lado": [Vector2i(2,0), Vector2i(2,1)], "costas": [Vector2i(3,0), Vector2i(3,1)],
		"ataque": [Vector2i(0,2), Vector2i(1,2)]},
	"Teresa": {"folha": "chefe_teresa", "linha": 0,
		"frente": [Vector2i(0,0), Vector2i(1,0), Vector2i(2,0)], "lado": [Vector2i(4,0), Vector2i(5,0)], "costas": [Vector2i(6,0)],
		"ataque": [Vector2i(0,3), Vector2i(1,3), Vector2i(2,3), Vector2i(3,3)]},
}

const LADO_MAXIMO_FOLHA = 1200
# Ataque do Vigia: preparo -> golpe (dano e impulso) -> recuperação.
const ATAQUE_DURACAO = 0.38
const ATAQUE_PREPARO = 0.12
const ATAQUE_GOLPE = 0.24
const ATAQUE_RECARGA = 0.5
# Quadros de cada linha (nível de armadura) da folha personagens_dark_fantasy.
const VIGIA_FRENTE = 0
const VIGIA_GUARDA = 1
const VIGIA_LADO = 2
const VIGIA_COSTAS = 3

static var atlas = {}
static var folhas_cache = {}
static var folhas_escala = {}
static var materiais_folha = {}
static var shader_sprite: Shader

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
var nivel = 0
var runa = 0
var golpe_t = 0.0
var golpe_emitido = true
var impulso = Vector3.ZERO
var fase_passo = 0.0
var passo_atual = 0
var fase_idle = 0.0
var recarga = 0.0
var dor = 0.0
var vento = 0.4
var sprite = Sprite3D.new()
var efeito = Sprite3D.new()
var lanterna:OmniLight3D
var poeira = CPUParticles3D.new()
var corte = MeshInstance3D.new()
var seta = MeshInstance3D.new()

# ---------------------------------------------------------------------------
# Sistema de sprites (estático: usado também pelo game_manager para NPCs, inimigos e chefes)
# ---------------------------------------------------------------------------

static func shader_compartilhado()->Shader:
	if shader_sprite==null:
		shader_sprite = Shader.new()
		shader_sprite.code = SHADER_SPRITE
	return shader_sprite

# Carrega uma textura e, se for grande e não estiver comprimida em VRAM, reduz para lado_maximo
# (com mipmaps). Devolve {"textura": Texture2D, "escala": Vector2} ou um dicionário vazio.
static func textura_reduzida(caminho:String,lado_maximo:int)->Dictionary:
	var recurso = load(caminho)
	if not recurso is Texture2D:
		return {}
	var tex:Texture2D = recurso
	var maior = maxi(tex.get_width(),tex.get_height())
	if maior<=lado_maximo:
		return {"textura":tex,"escala":Vector2.ONE}
	var img = tex.get_image()
	if img==null or img.is_compressed():
		return {"textura":tex,"escala":Vector2.ONE}
	var fator = float(lado_maximo)/float(maior)
	var largura = maxi(1,roundi(img.get_width()*fator))
	var altura = maxi(1,roundi(img.get_height()*fator))
	img.resize(largura,altura,Image.INTERPOLATE_BILINEAR)
	img.generate_mipmaps()
	var reduzida = ImageTexture.create_from_image(img)
	return {"textura":reduzida,"escala":Vector2(float(largura)/tex.get_width(),float(altura)/tex.get_height())}

static func folha(nome:String)->Texture2D:
	if folhas_cache.has(nome):
		return folhas_cache[nome]
	var tex:Texture2D = null
	var escala = Vector2.ONE
	if FOLHAS.has(nome):
		var pasta:String = FOLHAS[nome].pasta
		var nomes = [nome]
		nomes.append_array(FOLHAS[nome].get("alternativos",[]))
		for base in nomes:
			for extensao in [".png",".jpeg",".jpg",".webp"]:
				var caminho = "res://"+pasta+"/"+base+extensao
				if tex==null and ResourceLoader.exists(caminho):
					var carregada = textura_reduzida(caminho,LADO_MAXIMO_FOLHA)
					if not carregada.is_empty():
						tex = carregada.textura
						escala = carregada.escala
	folhas_cache[nome] = tex
	folhas_escala[nome] = escala
	return tex

# Um único ShaderMaterial por folha, partilhado por todos os Sprite3D que a usam.
static func material_folha(nome:String)->ShaderMaterial:
	if materiais_folha.has(nome):
		return materiais_folha[nome]
	var tex = folha(nome)
	if tex==null:
		return null
	var desc:Dictionary = FOLHAS[nome]
	var mat = ShaderMaterial.new()
	mat.shader = shader_compartilhado()
	mat.set_shader_parameter("folha",tex)
	mat.set_shader_parameter("cor_fundo",desc.cor_fundo)
	mat.set_shader_parameter("limiar_fundo",desc.limiar)
	materiais_folha[nome] = mat
	return mat

# Liberta da memória uma folha (ex.: chefe derrotado). Sprites ainda vivos mantêm a sua referência.
static func liberar_folha(nome:String):
	folhas_cache.erase(nome)
	folhas_escala.erase(nome)
	materiais_folha.erase(nome)

static func imagem(tipo:String,pose:int)->Texture2D:
	var chave = tipo+str(pose)
	if atlas.has(chave):
		return atlas[chave]
	var img = Image.create(24,32,false,Image.FORMAT_RGBA8)
	var cores = {"Vigia":"34465a","Aldeão":"aa805a","Guarda":"4a7262",
		"Rastejador":"66594b","Bruto":"75563d","Xamã":"72577e","Colosso":"654743",
		"Elite":"4b3a3a","Carcereiro":"5d5a3c","Arcebispo":"7a2a26","Teresa":"8c8c94"}
	var pele = Color("#bf9871")
	var tecido = Color(cores.get(tipo,"654743"))
	var monstro = tipo in ["Rastejador","Bruto","Xamã","Colosso","Elite","Carcereiro","Arcebispo","Teresa"]
	if monstro:
		pele = tecido.lightened(.25)
	var largo = 4
	if tipo in ["Bruto","Colosso","Carcereiro","Arcebispo"]:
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

static func usa_folha(s:Sprite3D)->bool:
	return str(s.get_meta("folha","")) != ""

# Prepara um Sprite3D para o tipo dado. "linha" sobrescreve a linha base (ex.: nível do Vigia).
static func vestir(s:Sprite3D,tipo:String,h:float,linha:=-1):
	s.set_meta("tipo",tipo)
	s.set_meta("altura",h)
	s.set_meta("quadro_atual",Vector2i(-99,-99))
	s.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	s.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	var tex:Texture2D = null
	if VISUAIS.has(tipo):
		tex = folha(VISUAIS[tipo].folha)
	if tex==null:
		s.set_meta("folha","")
		s.material_override = null
		s.region_enabled = false
		s.hframes = 1
		s.vframes = 1
		s.frame = 0
		s.texture = imagem(tipo,0)
		s.shaded = true
		s.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		s.pixel_size = h/29
		return
	var visual:Dictionary = VISUAIS[tipo]
	var linha_base:int = visual.linha
	if linha>=0:
		linha_base = linha
	s.set_meta("folha",visual.folha)
	s.set_meta("linha",linha_base)
	s.texture = tex
	s.shaded = true
	s.alpha_cut = SpriteBase3D.ALPHA_CUT_DISABLED
	s.material_override = material_folha(visual.folha)
	s.set_instance_shader_parameter("vento",0.4)
	s.set_instance_shader_parameter("flash",0.0)
	s.set_instance_shader_parameter("inclinacao",0.0)
	s.set_instance_shader_parameter("escala_anim",Vector2.ONE)
	s.set_instance_shader_parameter("meia_altura",h/(2.0*0.94))
	definir_quadro(s,visual.frente[0])

static func definir_linha(s:Sprite3D,linha:int):
	if not usa_folha(s):
		return
	s.set_meta("linha",linha)
	s.set_meta("quadro_atual",Vector2i(-99,-99))

static func definir_quadro(s:Sprite3D,quadro:Vector2i):
	var nome:String = s.get_meta("folha","")
	if nome=="":
		return
	var desc:Dictionary = FOLHAS[nome]
	var tex:Texture2D = s.texture
	var tamanho_tex = Vector2(tex.get_width(),tex.get_height())
	var escala:Vector2 = folhas_escala.get(nome,Vector2.ONE)
	var rect = Rect2()
	s.frame = 0
	if desc.has("grade"):
		var grade:Vector2i = desc.grade
		s.region_enabled = false
		s.hframes = grade.x
		s.vframes = grade.y
		var col = clampi(quadro.x,0,grade.x-1)
		var lin = clampi(int(s.get_meta("linha",0))+quadro.y,0,grade.y-1)
		s.frame = lin*grade.x+col
		var celula = tamanho_tex/Vector2(grade.x,grade.y)
		rect = Rect2(Vector2(col,lin)*celula,celula)
	else:
		var linhas:Array = desc.linhas
		var lin = clampi(int(s.get_meta("linha",0))+quadro.y,0,linhas.size()-1)
		var info:Dictionary = linhas[lin]
		s.set_meta("lado_esquerda",bool(info.get("esquerda",desc.get("esquerda",false))))
		s.region_enabled = true
		if info.has("quadros"):
			var lista:Array = info.quadros
			var original:Rect2 = lista[clampi(quadro.x,0,lista.size()-1)]
			rect = Rect2(original.position*escala,original.size*escala)
			s.region_rect = rect
			s.hframes = 1
			s.vframes = 1
		else:
			var faixa_original:Rect2 = info.faixa
			var faixa = Rect2(faixa_original.position*escala,faixa_original.size*escala)
			var colunas:int = info.colunas
			var col = clampi(quadro.x,0,colunas-1)
			s.region_rect = faixa
			s.hframes = colunas
			s.vframes = 1
			s.frame = col
			var largura = faixa.size.x/colunas
			rect = Rect2(faixa.position.x+largura*col,faixa.position.y,largura,faixa.size.y)
	var h:float = s.get_meta("altura",1.8)
	s.pixel_size = h/(rect.size.y*0.94)
	s.set_instance_shader_parameter("quadro_uv",Vector4(rect.position.x/tamanho_tex.x,rect.position.y/tamanho_tex.y,
		rect.end.x/tamanho_tex.x,rect.end.y/tamanho_tex.y))
	s.set_meta("quadro_atual",quadro)

# Escolhe o quadro pela direção do movimento relativa à câmera.
# acao: "parado", "andar", "ataque" ou "dor". pose_reserva serve ao gerador procedural.
static func animar(s:Sprite3D,rumo_mundo:Vector3,frente_camera:Vector3,andando:bool,anim:float,acao:String,pose_reserva:int,vento_atual:=0.4):
	var tipo:String = s.get_meta("tipo","Aldeão")
	var f = Vector3(frente_camera.x,0,frente_camera.z)
	if f.length_squared()<0.0001:
		f = Vector3.FORWARD
	f = f.normalized()
	var d = Vector3(rumo_mundo.x,0,rumo_mundo.z)
	if d.length_squared()<0.0001:
		d = -f
	d = d.normalized()
	if not usa_folha(s):
		s.texture = imagem(tipo,pose_reserva)
		s.shaded = acao!="dor"
		var direita = f.cross(Vector3.UP)
		if absf(d.dot(direita))>0.05:
			s.flip_h = d.dot(direita)<0
		return
	var visual:Dictionary = VISUAIS[tipo]
	var lista:Array = escolher_lista(visual,d,f,acao)
	var indice = 0
	if andando or acao=="ataque":
		indice = posmod(int(anim),lista.size())
	var quadro:Vector2i = lista[indice]
	if quadro!=s.get_meta("quadro_atual",Vector2i(-99,-99)):
		definir_quadro(s,quadro)
	aplicar_espelho(s,d,f)
	var balanco = 0.0
	if andando:
		balanco = sin(anim*PI)*0.035
	s.set_instance_shader_parameter("inclinacao",balanco)
	s.set_instance_shader_parameter("vento",vento_atual)
	var brilho = 0.0
	if acao=="dor":
		brilho = 0.85
	s.set_instance_shader_parameter("flash",brilho)

# Frente, perfil ou costas conforme o ângulo entre o movimento e a câmera.
static func escolher_lista(visual:Dictionary,d:Vector3,f:Vector3,acao:String)->Array:
	if acao=="ataque" and visual.has("ataque"):
		return visual.ataque
	var alinhamento = d.dot(f)
	if alinhamento>0.55:
		return visual.costas
	if alinhamento<-0.55:
		return visual.frente
	return visual.lado

# flip_h pelo movimento no ecrã: os quadros de perfil olham para a direita (ou esquerda, conforme a folha).
static func aplicar_espelho(s:Sprite3D,d:Vector3,f:Vector3):
	var direita_ecra = f.cross(Vector3.UP)
	var lado_ecra = d.dot(direita_ecra)
	if absf(lado_ecra)<0.08:
		return
	var espelhar = lado_ecra<0.0
	if bool(s.get_meta("lado_esquerda",false)):
		espelhar = not espelhar
	s.flip_h = espelhar

# ---------------------------------------------------------------------------
# Vigia
# ---------------------------------------------------------------------------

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
	vestir(sprite,"Vigia",1.8,nivel)
	sprite.position.y = .91
	add_child(efeito)
	efeito.hide()
	if folha("efeitos_combate_dark"):
		efeito.set_meta("tipo","")
		efeito.set_meta("altura",2.4)
		efeito.set_meta("folha","efeitos_combate_dark")
		efeito.set_meta("linha",0)
		efeito.texture = folha("efeitos_combate_dark")
		efeito.material_override = material_folha("efeitos_combate_dark")
		efeito.set_instance_shader_parameter("vento",0.0)
		efeito.set_instance_shader_parameter("flash",0.0)
		efeito.set_instance_shader_parameter("meia_altura",1.2)
		efeito.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		definir_quadro(efeito,Vector2i(0,0))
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
	var mat_poeira = StandardMaterial3D.new()
	mat_poeira.albedo_color = Color("#927f69")
	poeira.mesh.material = mat_poeira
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
	var mat = StandardMaterial3D.new()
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

# Nível da armadura do Vigia (linhas 0 a 3 da folha personagens_dark_fantasy).
func definir_nivel(n:int):
	nivel = clampi(n,0,3)
	definir_linha(sprite,nivel)

func apontar(q:Vector3):
	var d = Vector3(q.x-position.x,0,q.z-position.z).normalized()
	seta.position = d*1.35+Vector3.UP*.18
	seta.rotation = Vector3(PI/2,atan2(d.x,d.z),0)
	seta.show()

func atacar():
	if ativo and recarga<=0:
		golpe_t = ATAQUE_DURACAO
		recarga = ATAQUE_RECARGA
		golpe_emitido = false

func frente_camera()->Vector3:
	return Vector3.FORWARD.rotated(Vector3.UP,orbita)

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
		vigor = minf(100,vigor+(17+nivel*3)*dt)
		if vigor>=25:
			exausto = false
	if golpe_t>0:
		vel *= 0.45
	velocity.x = d.x*vel+impulso.x
	velocity.z = d.z*vel+impulso.z
	impulso = impulso.move_toward(Vector3.ZERO,28.0*dt)
	if not terreno.livre(position+Vector3(velocity.x*dt+signf(velocity.x)*.26,0,0)):
		velocity.x = 0
	if not terreno.livre(position+Vector3(velocity.x*dt,0,velocity.z*dt+signf(velocity.z)*.26)):
		velocity.z = 0
	velocity.y -= 22*dt
	move_and_slide()
	if d.length_squared()>.01:
		rumo = d.normalized()
	if Input.is_physical_key_pressed(KEY_SPACE):
		atacar()

func _process(dt):
	if not ativo:
		return
	var real_vel = get_real_velocity()
	var velocidade_plana = Vector2(real_vel.x,real_vel.z).length()
	var anda = velocidade_plana>.35 and golpe_t<=0
	golpe_t = maxf(0,golpe_t-dt)
	dor = maxf(0,dor-dt)
	var decorrido = ATAQUE_DURACAO-golpe_t
	if golpe_t>0 and not golpe_emitido and decorrido>=ATAQUE_PREPARO:
		golpe_emitido = true
		impulso = rumo*4.2
		golpe.emit()
	# Cadência dos passos proporcional à velocidade (corrida = passos mais rápidos).
	if anda:
		fase_passo += dt*TAU*(velocidade_plana/7.5)
		var passo_novo = int(fase_passo/PI)
		if passo_novo!=passo_atual:
			passo_atual = passo_novo
			passo.emit(maxf(absf(position.x),absf(position.z))<114)
	else:
		fase_passo = 0.0
		passo_atual = 0
	fase_idle = fmod(fase_idle+dt,TAU*10.0)
	var vento_capa = vento
	if anda:
		vento_capa += 0.6
	if rapido:
		vento_capa += 0.6
	if usa_folha(sprite):
		animar_vigia(anda,velocidade_plana,decorrido,vento_capa)
	else:
		animar_reserva(anda)
	poeira.emitting = rapido and anda and is_on_floor()
	corte.visible = golpe_t>0 and decorrido>=ATAQUE_PREPARO and decorrido<ATAQUE_GOLPE+0.06 and not efeito.has_meta("folha")
	corte.rotation.y = atan2(-rumo.x,-rumo.z)+(decorrido-ATAQUE_PREPARO-0.06)*-7.0
	corte.scale = Vector3.ONE*(1+espada*.22)
	if efeito.has_meta("folha"):
		efeito.visible = golpe_t>0 and decorrido>=ATAQUE_PREPARO
		if efeito.visible:
			var etapa = clampi(int((decorrido-ATAQUE_PREPARO)/(ATAQUE_DURACAO-ATAQUE_PREPARO)*4.0),0,3)
			definir_quadro(efeito,Vector2i(etapa,0))
			efeito.position = rumo*0.9+Vector3.UP*1.0
			efeito.scale = Vector3.ONE*(1+espada*.18)

# Animação por quadros + deformação leve (respiração, passada, golpe) na folha do Vigia.
# A linha da folha é o nível da armadura (nv.0 a nv.3), como frame_coords.y.
func animar_vigia(anda:bool,velocidade_plana:float,decorrido:float,vento_capa:float):
	var f = frente_camera()
	var d = Vector3(rumo.x,0,rumo.z).normalized()
	var alinhamento = d.dot(f)
	var lado_ecra = d.dot(f.cross(Vector3.UP))
	var sinal = 1.0
	if lado_ecra<0.0:
		sinal = -1.0
	var direcao = "lado"
	if alinhamento>0.55:
		direcao = "costas"
	elif alinhamento<-0.55:
		direcao = "frente"
	var coluna = VIGIA_LADO
	if direcao=="costas":
		coluna = VIGIA_COSTAS
	elif direcao=="frente":
		coluna = VIGIA_FRENTE
	var inclinacao = 0.0
	var escala = Vector2.ONE
	var salto = 0.0
	if golpe_t>0:
		if decorrido<ATAQUE_PREPARO:
			# Preparo: recua o peso e ergue a espada.
			var t = decorrido/ATAQUE_PREPARO
			if direcao=="frente":
				coluna = VIGIA_GUARDA
			inclinacao = -sinal*0.14*t
			escala = Vector2(0.97,1.0+0.04*t)
		elif decorrido<ATAQUE_GOLPE:
			# Golpe: estocada para a frente com achatamento de impacto.
			var t = (decorrido-ATAQUE_PREPARO)/(ATAQUE_GOLPE-ATAQUE_PREPARO)
			inclinacao = sinal*lerpf(0.22,0.12,t)
			escala = Vector2(1.08,0.93+0.04*t)
		else:
			# Recuperação: volta à guarda.
			var t = (decorrido-ATAQUE_GOLPE)/(ATAQUE_DURACAO-ATAQUE_GOLPE)
			inclinacao = sinal*0.12*(1.0-t)
			escala = Vector2(1.0+0.04*(1.0-t),0.97+0.03*t)
	elif anda:
		# Passada: alterna os dois quadros de frente a cada passo, balança e quica.
		var intensidade = 1.0
		if rapido:
			intensidade = 1.5
		if direcao=="frente" and passo_atual%2==1:
			coluna = VIGIA_GUARDA
		var contato = 1.0-absf(sin(fase_passo))
		salto = absf(sin(fase_passo))*0.06*intensidade
		inclinacao = sinal*0.05*intensidade*clampf(velocidade_plana/7.5,0.0,1.6)
		inclinacao += sin(fase_passo)*0.015
		escala = Vector2(1.0+0.035*contato*intensidade,1.0-0.045*contato*intensidade)
	else:
		# Respiração/guarda: sobe e desce devagar e, de tempos a tempos, troca para a pose de guarda.
		var respira = sin(fase_idle*2.2)
		escala = Vector2(1.0-0.008*respira,1.0+0.016*respira)
		if direcao=="frente" and fmod(fase_idle,4.2)>3.4:
			coluna = VIGIA_GUARDA
	var quadro = Vector2i(coluna,0)
	if quadro!=sprite.get_meta("quadro_atual",Vector2i(-99,-99)):
		definir_quadro(sprite,quadro)
	aplicar_espelho(sprite,d,f)
	sprite.position.y = .91+salto
	sprite.set_instance_shader_parameter("inclinacao",inclinacao)
	sprite.set_instance_shader_parameter("escala_anim",escala)
	sprite.set_instance_shader_parameter("vento",vento_capa)
	var brilho = 0.0
	if dor>0:
		brilho = 0.85
	sprite.set_instance_shader_parameter("flash",brilho)

# Sem a folha de sprites: poses do gerador procedural antigo.
func animar_reserva(anda:bool):
	var pose = 0
	var acao = "parado"
	if fmod(fase_idle,2.8)>1.5:
		pose = 7
	if anda:
		pose = 1+passo_atual%2
		acao = "andar"
		if rapido:
			pose += 2
	if golpe_t>0:
		pose = 5
		acao = "ataque"
	if dor>0:
		pose = 6
		acao = "dor"
	animar(sprite,rumo,frente_camera(),anda,float(passo_atual),acao,pose,vento)
