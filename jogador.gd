# jogador.gd
# O Vigia de Oakhaven + sistema partilhado de personagens 2.5D (HD-2D) de A Cinza de Oakhaven (1349).
# Folhas PNG com transparência em res://sprites/: grade 4 x 2 (hframes = 4, vframes = 2) com as
# 8 direções reais: linha 0 = S, SO, O, NO; linha 1 = N, NE, L, SE.
# Um único ShaderMaterial por folha (partilhado); por Sprite3D só mudam "instance uniforms":
# quadro, inclinação, escala, rotação, pivô, flash e dissolução. O shader faz billboard em Y.
# Estados de animação: idle, move, run, attack, hurt, dead. Espadas são Sprite3D filhos.
extends CharacterBody3D

signal golpe
signal passo(pedra:bool)
signal caiu

const SHADER_SPRITE = """shader_type spatial;
render_mode cull_disabled, depth_draw_opaque, diffuse_lambert_wrap, specular_disabled;

uniform sampler2D folha : source_color, filter_linear_mipmap, repeat_disable;
uniform vec3 tinta : source_color = vec3(0.96, 0.94, 0.92);
uniform float luz_minima = 0.24;
instance uniform vec4 quadro_uv = vec4(0.0, 0.0, 1.0, 1.0);
instance uniform float vento = 0.3;
instance uniform float flash = 0.0;
instance uniform float inclinacao = 0.0;
instance uniform vec2 escala_anim = vec2(1.0, 1.0);
instance uniform float rotacao = 0.0;
instance uniform vec2 pivo = vec2(0.0, -0.9);
instance uniform float dissolver = 0.0;

varying float semente;

float ruido(vec2 p) {
	return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void vertex() {
	// Deformação no plano do quad com pivô (pés ou punho da espada): escala, inclinação e rotação.
	vec2 p = VERTEX.xy - pivo;
	p *= escala_anim;
	p.x += p.y * inclinacao;
	float c = cos(rotacao);
	float s = sin(rotacao);
	p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
	VERTEX.xy = p + pivo;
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
	vec2 tamanho = quadro_uv.zw - quadro_uv.xy;
	vec2 local = (UV - quadro_uv.xy) / tamanho;
	float veste = smoothstep(0.5, 1.0, local.y);
	local.x += sin(TIME * 2.6 + local.y * 18.0 + semente) * 0.004 * vento * veste;
	local = clamp(local, vec2(0.002), vec2(0.998));
	vec4 c = texture(folha, quadro_uv.xy + local * tamanho);
	if (c.a < 0.5) {
		discard;
	}
	if (dissolver > 0.0 && ruido(floor(local * 64.0)) < dissolver) {
		discard;
	}
	vec3 cor = c.rgb * tinta;
	ALBEDO = mix(cor, vec3(0.9, 0.1, 0.07), flash * 0.75);
	// Luz mínima própria: nunca vira silhueta preta; o flash vermelho brilha ao receber dano.
	EMISSION = cor * luz_minima + vec3(0.8, 0.06, 0.04) * flash * 0.7;
	ROUGHNESS = 0.95;
}"""

# Ordem das 8 direções na grade 4 x 2 (índice = hframe + 4 * vframe).
const GRADE = Vector2i(4,2)
const NOMES_DIRECAO = ["S","SO","O","NO","N","NE","L","SE"]
# Fração da célula ocupada pela figura (topo da cabeça aos pés) e folga sob os pés.
const OCUPACAO = 0.93
const FOLGA_PES = 0.04
const LADO_MAXIMO_PADRAO = 640

# Ficheiros originais de res://sprites/ por tipo de personagem (variantes) e espadas.
const VISUAIS = {
	"Vigia": {"folhas": ["IMG_2535"], "espadas": ["IMG_2562"], "lado_maximo": 896},
	"Guarda": {"folhas": ["IMG_2552","IMG_2550"], "espadas": ["IMG_2566","IMG_2565"]},
	"Aldeão": {"folhas": ["IMG_2541","IMG_2540","IMG_2544","IMG_2545","IMG_2548","IMG_2551","IMG_2555","IMG_2556","IMG_2549"]},
	"Rastejador": {"folhas": ["IMG_2536","IMG_2537"]},
	"Xamã": {"folhas": ["IMG_2534","IMG_2538"]},
	"Bruto": {"folhas": ["IMG_2539"]},
	"Elite": {"folhas": ["IMG_2533"]},
	"Lobisomem": {"folhas": ["IMG_2530"], "lado_maximo": 896},
	"Vampiro": {"folhas": ["IMG_2529"], "lado_maximo": 896},
}

# Ataque do Vigia: preparo (35%) -> golpe (25%, dano e impulso) -> recuperação (40%).
const ATAQUE_DURACAO = 0.42
const ATAQUE_RECARGA = 0.52
const DOR_DURACAO = 0.3

static var atlas = {}
static var folhas_cache = {}
static var materiais_folha = {}
static var shader_sprite: Shader

var terreno
var ativo = false
var morto = false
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
var passo_atual = 0
var recarga = 0.0
var dor = 0.0
var vento = 0.3
var sprite = Sprite3D.new()
var espada_sprite: Sprite3D
var estado_anim = {}
var lanterna:OmniLight3D
var poeira = CPUParticles3D.new()
var corte = MeshInstance3D.new()
var seta = MeshInstance3D.new()

# ---------------------------------------------------------------------------
# Folhas e materiais partilhados
# ---------------------------------------------------------------------------

static func shader_compartilhado()->Shader:
	if shader_sprite==null:
		shader_sprite = Shader.new()
		shader_sprite.code = SHADER_SPRITE
	return shader_sprite

# Reduz folhas grandes não comprimidas (1536 x 1024 -> lado_maximo) com mipmaps: ~1/5 da memória.
static func textura_reduzida(caminho:String,lado_maximo:int)->Texture2D:
	var recurso = load(caminho)
	if not recurso is Texture2D:
		return null
	var tex:Texture2D = recurso
	var maior = maxi(tex.get_width(),tex.get_height())
	if maior<=lado_maximo:
		return tex
	var img = tex.get_image()
	if img==null or img.is_compressed():
		return tex
	var fator = float(lado_maximo)/float(maior)
	img.resize(maxi(4,roundi(img.get_width()*fator/4.0)*4),maxi(2,roundi(img.get_height()*fator/2.0)*2),Image.INTERPOLATE_BILINEAR)
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)

static func folha(nome:String,lado_maximo:=LADO_MAXIMO_PADRAO)->Texture2D:
	if folhas_cache.has(nome):
		return folhas_cache[nome]
	var tex:Texture2D = null
	for extensao in [".png",".webp",".jpeg",".jpg"]:
		var caminho = "res://sprites/"+nome+extensao
		if tex==null and ResourceLoader.exists(caminho):
			tex = textura_reduzida(caminho,lado_maximo)
	folhas_cache[nome] = tex
	return tex

static func material_folha(nome:String)->ShaderMaterial:
	if materiais_folha.has(nome):
		return materiais_folha[nome]
	var tex = folha(nome)
	if tex==null:
		return null
	var mat = ShaderMaterial.new()
	mat.shader = shader_compartilhado()
	mat.set_shader_parameter("folha",tex)
	materiais_folha[nome] = mat
	return mat

# Liberta uma folha (ex.: chefe derrotado). Sprites vivos mantêm a referência até serem libertados.
static func liberar_folha(nome:String):
	folhas_cache.erase(nome)
	materiais_folha.erase(nome)

static func nome_folha(tipo:String,variante:int)->String:
	if not VISUAIS.has(tipo):
		return ""
	var lista:Array = VISUAIS[tipo].folhas
	return lista[posmod(variante,lista.size())]

static func nome_espada(tipo:String,variante:int)->String:
	if not VISUAIS.has(tipo) or not VISUAIS[tipo].has("espadas"):
		return ""
	var lista:Array = VISUAIS[tipo].espadas
	return lista[posmod(variante,lista.size())]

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


# ---------------------------------------------------------------------------
# Montagem dos sprites
# ---------------------------------------------------------------------------

static func usa_folha(s:Sprite3D)->bool:
	return str(s.get_meta("folha","")) != ""

# Altura do centro do quad acima dos pés, para uma figura de altura h.
static func centro(h:float)->float:
	var quad = h/OCUPACAO
	return quad*(0.5-FOLGA_PES)

# Prepara um Sprite3D (grade 4 x 2) para o tipo e variante. Devolve o nome da folha usada.
static func vestir(s:Sprite3D,tipo:String,h:float,variante:=0)->String:
	s.set_meta("tipo",tipo)
	s.set_meta("altura",h)
	s.set_meta("direcao",-1)
	s.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	s.flip_h = false
	var nome = nome_folha(tipo,variante)
	var lado = LADO_MAXIMO_PADRAO
	if VISUAIS.has(tipo):
		lado = int(VISUAIS[tipo].get("lado_maximo",LADO_MAXIMO_PADRAO))
	var tex:Texture2D = null
	if nome!="":
		tex = folha(nome,lado)
	if tex==null:
		s.set_meta("folha","")
		s.material_override = null
		s.hframes = 1
		s.vframes = 1
		s.texture = imagem(tipo,0)
		s.shaded = true
		s.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		s.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		s.pixel_size = h/29
		return ""
	s.set_meta("folha",nome)
	s.texture = tex
	s.region_enabled = false
	s.frame = 0
	s.hframes = GRADE.x
	s.vframes = GRADE.y
	s.shaded = true
	s.alpha_cut = SpriteBase3D.ALPHA_CUT_DISABLED
	s.material_override = material_folha(nome)
	var altura_celula = tex.get_height()/float(GRADE.y)
	s.pixel_size = h/(altura_celula*OCUPACAO)
	var quad = h/OCUPACAO
	s.set_instance_shader_parameter("pivo",Vector2(0.0,-quad*0.5+quad*FOLGA_PES))
	s.set_instance_shader_parameter("escala_anim",Vector2.ONE)
	s.set_instance_shader_parameter("inclinacao",0.0)
	s.set_instance_shader_parameter("rotacao",0.0)
	s.set_instance_shader_parameter("flash",0.0)
	s.set_instance_shader_parameter("dissolver",0.0)
	definir_direcao(s,0)
	return nome

# Espada como Sprite3D filho do personagem (mesma grade 4 x 2 de 8 direções).
static func equipar_espada(dono:Sprite3D,tipo:String,variante:int,h:float)->Sprite3D:
	var nome = nome_espada(tipo,variante)
	if nome=="" or not usa_folha(dono):
		return null
	var tex = folha(nome,LADO_MAXIMO_PADRAO)
	if tex==null:
		return null
	var e = Sprite3D.new()
	e.name = "Espada"
	e.set_meta("folha",nome)
	e.texture = tex
	e.hframes = GRADE.x
	e.vframes = GRADE.y
	e.frame = 0
	e.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	e.material_override = material_folha(nome)
	e.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var comprimento = h*0.62
	var altura_celula = tex.get_height()/float(GRADE.y)
	e.pixel_size = comprimento/(altura_celula*0.93)
	var quad = comprimento/0.93
	# Punho a ~82% da altura da célula (lâmina para cima, pomo em baixo).
	var pivo_y = quad*(0.5-0.82)
	e.set_meta("pivo_y",pivo_y)
	e.set_instance_shader_parameter("pivo",Vector2(0.0,pivo_y))
	e.set_instance_shader_parameter("vento",0.0)
	e.set_instance_shader_parameter("flash",0.0)
	e.set_instance_shader_parameter("dissolver",0.0)
	e.set_instance_shader_parameter("escala_anim",Vector2.ONE)
	e.set_instance_shader_parameter("inclinacao",0.0)
	definir_direcao(e,0)
	dono.add_child(e)
	dono.set_meta("espada",e)
	return e

static func definir_direcao(s:Sprite3D,indice:int):
	if int(s.get_meta("direcao",-1))==indice:
		return
	s.set_meta("direcao",indice)
	if s.hframes!=GRADE.x:
		return
	s.frame = indice
	var col = indice%GRADE.x
	var lin = int(indice/GRADE.x)
	var u0 = float(col)/GRADE.x
	var v0 = float(lin)/GRADE.y
	s.set_instance_shader_parameter("quadro_uv",Vector4(u0,v0,u0+1.0/GRADE.x,v0+1.0/GRADE.y))

# Direção de 8 vias pela orientação relativa à câmera, com histerese (sem tremer em ângulos limite).
static func direcao_8(rumo_mundo:Vector3,base_camera:Basis,atual:int)->int:
	var dx = rumo_mundo.dot(base_camera.x)
	var dz = rumo_mundo.dot(base_camera.z)
	if absf(dx)+absf(dz)<0.001:
		return maxi(atual,0)
	var angulo = atan2(dx,dz)
	if atual>=0:
		var centro_atual = -atual*PI/4.0
		var diferenca = wrapf(angulo-centro_atual,-PI,PI)
		if absf(diferenca)<PI/8.0+0.14:
			return atual
	return posmod(roundi(-angulo/(PI/4.0)),8)

# ---------------------------------------------------------------------------
# Animação partilhada (todos os personagens)
# ---------------------------------------------------------------------------

static func novo_estado(h:float,semente:float,vel_ref:float)->Dictionary:
	return {"h":h,"dir":0,"fase":0.0,"t":0.0,"acao":"idle","t_acao":0.0,"dur":0.0,
		"rumo":Vector3.BACK,"vel":0.0,"vel_ref":vel_ref,"semente":semente,"passos":0}

static func iniciar_acao(est:Dictionary,acao:String,duracao:float):
	if est.acao=="dead":
		return
	est.acao = acao
	est.t_acao = 0.0
	est.dur = duracao

static func em_acao(est:Dictionary)->bool:
	return est.acao=="attack" or est.acao=="hurt" or est.acao=="dead"

static func suavizar(t:float)->float:
	var x = clampf(t,0.0,1.0)
	return x*x*(3.0-2.0*x)

# Anima um personagem: escolhe a direção, avança o estado e aplica a deformação e a espada.
# base = posição do sprite sem animação (relativa ao pai). Devolve true quando um passo acontece.
static func animar(s:Sprite3D,est:Dictionary,base:Vector3,dt:float,base_camera:Basis,vento_atual:=0.3)->bool:
	est.t += dt
	var deu_passo = false
	if em_acao(est):
		est.t_acao += dt
		if est.acao!="dead" and est.t_acao>=est.dur:
			est.acao = "idle"
	if not em_acao(est):
		est.acao = "idle"
		if est.vel>0.25:
			est.acao = "move"
			if est.vel>est.vel_ref*1.3:
				est.acao = "run"
	var rumo_plano = Vector3(est.rumo.x,0,est.rumo.z)
	if rumo_plano.length_squared()<0.0001:
		rumo_plano = Vector3.BACK
	rumo_plano = rumo_plano.normalized()
	if est.acao!="dead" and (est.vel>0.25 or est.acao=="attack" or est.dir<0):
		est.dir = direcao_8(rumo_plano,base_camera,est.dir)
	definir_direcao(s,est.dir)
	var direita_camera = base_camera.x
	var sinal = 1.0
	if rumo_plano.dot(direita_camera)<0.0:
		sinal = -1.0
	var h:float = est.h
	var escala_h = h/1.8
	var inclinacao = 0.0
	var escala = Vector2.ONE
	var rotacao = 0.0
	var deslocamento = Vector3.ZERO
	var flash = 0.0
	var dissolver = 0.0
	var avanco_mao = 0.0
	var angulo_espada = 0.0
	var direita_dono = rumo_plano.cross(Vector3.UP)
	var lado_mao = 1.0
	if direita_dono.dot(direita_camera)<0.0:
		lado_mao = -1.0
	if absf(direita_dono.dot(direita_camera))<0.25:
		lado_mao = sinal
	match est.acao:
		"idle":
			var respira = sin(est.t*2.2+est.semente)
			escala = Vector2(1.0-0.008*respira,1.0+0.014*respira)
			inclinacao = 0.012*sin(est.t*1.05+est.semente)
			angulo_espada = -lado_mao*0.3+0.03*respira
		"move","run":
			var intensidade = 1.0
			if est.acao=="run":
				intensidade = 1.5
			var anterior = int(est.fase/PI)
			est.fase += dt*TAU*1.1*clampf(est.vel/maxf(est.vel_ref,0.1),0.35,1.8)
			if int(est.fase/PI)!=anterior:
				est.passos += 1
				deu_passo = true
			var contato = 1.0-absf(sin(est.fase))
			deslocamento.y = absf(sin(est.fase))*0.045*h*intensidade
			escala = Vector2(1.0+0.03*contato*intensidade,1.0-0.04*contato*intensidade)
			inclinacao = sinal*0.045*intensidade+0.012*sin(est.fase)
			angulo_espada = -lado_mao*(0.35+0.1*sin(est.fase))
		"attack":
			var u = est.t_acao/maxf(est.dur,0.01)
			if u<0.35:
				var k = suavizar(u/0.35)
				inclinacao = -sinal*0.13*k
				escala = Vector2(0.97,1.0+0.04*k)
				angulo_espada = lerpf(-lado_mao*0.3,-lado_mao*1.55,k)
			elif u<0.6:
				var k = suavizar((u-0.35)/0.25)
				inclinacao = sinal*lerpf(0.22,0.12,k)
				escala = Vector2(1.08,0.93+0.04*k)
				deslocamento = rumo_plano*0.28*escala_h*(1.0-absf(k*2.0-1.0))
				angulo_espada = lerpf(-lado_mao*1.55,lado_mao*1.75,k)
				avanco_mao = 0.32*escala_h
			else:
				var k = suavizar((u-0.6)/0.4)
				inclinacao = sinal*0.12*(1.0-k)
				escala = Vector2(1.0+0.04*(1.0-k),0.97+0.03*k)
				angulo_espada = lerpf(lado_mao*1.75,-lado_mao*0.3,k)
				avanco_mao = 0.32*escala_h*(1.0-k)
		"hurt":
			var u = est.t_acao/maxf(est.dur,0.01)
			flash = 1.0-u
			deslocamento = direita_camera*sin(est.t_acao*70.0)*0.05*escala_h*(1.0-u)
			inclinacao = -sinal*0.16*(1.0-u)
			escala = Vector2(1.04,0.96)
			angulo_espada = -lado_mao*0.3+sin(est.t_acao*40.0)*0.25*(1.0-u)
		"dead":
			var u = suavizar(est.t_acao/0.55)
			rotacao = -sinal*1.45*u
			escala = Vector2(1.0,1.0-0.1*u)
			if est.t_acao<0.15:
				flash = 1.0
			if est.t_acao>0.8:
				dissolver = clampf((est.t_acao-0.8)/0.8,0.0,1.0)
			angulo_espada = lado_mao*1.57*u
	s.position = base+deslocamento
	s.set_instance_shader_parameter("inclinacao",inclinacao)
	s.set_instance_shader_parameter("escala_anim",escala)
	s.set_instance_shader_parameter("rotacao",rotacao)
	s.set_instance_shader_parameter("flash",flash)
	s.set_instance_shader_parameter("dissolver",dissolver)
	s.set_instance_shader_parameter("vento",vento_atual)
	var e = s.get_meta("espada",null)
	if e is Sprite3D and is_instance_valid(e):
		animar_espada(e,est,rumo_plano,direita_dono,direita_camera,inclinacao,angulo_espada,avanco_mao,flash,dissolver)
	return deu_passo

# A espada segue a mão: lado direito do personagem (fica atrás do corpo quando a mão está oculta),
# acompanha a inclinação, a direção (mesmo quadro) e o arco do golpe.
static func animar_espada(e:Sprite3D,est:Dictionary,rumo_plano:Vector3,direita_dono:Vector3,direita_camera:Vector3,inclinacao:float,angulo:float,avanco:float,flash:float,dissolver:float):
	var h:float = est.h
	var escala_h = h/1.8
	definir_direcao(e,est.dir)
	var altura_mao = 0.5*h-centro(h)
	var mao = direita_dono*0.24*escala_h+rumo_plano*(0.12*escala_h+avanco)+Vector3.UP*altura_mao
	mao += direita_camera*inclinacao*0.5*h
	var pivo_y:float = e.get_meta("pivo_y",0.0)
	e.position = mao-Vector3.UP*pivo_y
	e.set_instance_shader_parameter("rotacao",angulo)
	e.set_instance_shader_parameter("flash",flash)
	e.set_instance_shader_parameter("dissolver",dissolver)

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
	vestir(sprite,"Vigia",1.85,0)
	sprite.position.y = centro(1.85)
	espada_sprite = equipar_espada(sprite,"Vigia",0,1.85)
	estado_anim = novo_estado(1.85,0.0,7.5)
	lanterna = find_child("Lanterna",true,false) as OmniLight3D
	if not lanterna:
		lanterna = OmniLight3D.new()
		lanterna.position = Vector3(.3,1,0)
		add_child(lanterna)
	lanterna.shadow_enabled = false
	lanterna.light_color = Color("#ffb45a")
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
	mat_poeira.albedo_color = Color("#4a4036")
	poeira.mesh.material = mat_poeira
	poeira.emitting = false
	add_child(poeira)
	var fita = ImmediateMesh.new()
	fita.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 12:
		for v in [Vector2(i,1.5),Vector2(i,1.7),Vector2(i+1,1.7),
				Vector2(i,1.5),Vector2(i+1,1.7),Vector2(i+1,1.5)]:
			var a = v.x*.16-.96
			fita.surface_add_vertex(Vector3(sin(a)*v.y,.95,-cos(a)*v.y))
	fita.surface_end()
	var mat = StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = Color(0.85,0.12,0.08,0.55)
	corte.mesh = fita
	corte.material_override = mat
	corte.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(corte)
	corte.hide()
	var ponta = PrismMesh.new()
	ponta.size = Vector3(.45,.75,.09)
	seta.mesh = ponta
	var mat_seta = StandardMaterial3D.new()
	mat_seta.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat_seta.albedo_color = Color("#d9a441")
	seta.material_override = mat_seta
	add_child(seta)
	seta.hide()

# Nível da armadura (nv.0 a nv.3): bónus de vida/vigor; a folha nova tem um só visual do Vigia.
func definir_nivel(n:int):
	nivel = clampi(n,0,3)
	var tons = [Color(0.96,0.94,0.92),Color(0.98,0.93,0.9),Color(1.0,0.9,0.86),Color(1.0,0.84,0.8)]
	var mat = sprite.material_override as ShaderMaterial
	if mat:
		mat.set_shader_parameter("tinta",tons[nivel])

func apontar(q:Vector3):
	var d = Vector3(q.x-position.x,0,q.z-position.z).normalized()
	seta.position = d*1.35+Vector3.UP*.18
	seta.rotation = Vector3(PI/2,atan2(d.x,d.z),0)
	seta.show()

func atacar():
	if ativo and not morto and recarga<=0 and estado_anim.acao!="hurt":
		golpe_t = ATAQUE_DURACAO
		recarga = ATAQUE_RECARGA
		golpe_emitido = false
		iniciar_acao(estado_anim,"attack",ATAQUE_DURACAO)

# Dano recebido: recuo para longe da origem, tremor e flash vermelho (estado HURT).
func receber_golpe(origem:Vector3,forca:float):
	if morto:
		return
	dor = DOR_DURACAO
	var fuga = Vector3(position.x-origem.x,0,position.z-origem.z)
	if fuga.length_squared()>0.0001:
		impulso = fuga.normalized()*forca
	if estado_anim.acao!="attack":
		iniciar_acao(estado_anim,"hurt",DOR_DURACAO)

# Derrota (estado DEAD): cai, dissolve e avisa o game_manager.
func morrer():
	if morto:
		return
	morto = true
	ativo = false
	velocity = Vector3.ZERO
	iniciar_acao(estado_anim,"dead",1.6)
	get_tree().create_timer(1.6).timeout.connect(func(): caiu.emit())

func frente_camera()->Vector3:
	return Vector3.FORWARD.rotated(Vector3.UP,orbita)

func base_camera()->Basis:
	var cam = get_viewport().get_camera_3d()
	if cam:
		return cam.global_basis
	return Basis(Vector3.UP,orbita)

func _physics_process(dt):
	if not ativo:
		poeira.emitting = false
		if morto:
			velocity.x = 0
			velocity.z = 0
			velocity.y -= 22*dt
			move_and_slide()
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
	if dor>0:
		vel *= 0.35
	velocity.x = d.x*vel+impulso.x
	velocity.z = d.z*vel+impulso.z
	impulso = impulso.move_toward(Vector3.ZERO,26.0*dt)
	if not terreno.livre(position+Vector3(velocity.x*dt+signf(velocity.x)*.26,0,0)):
		velocity.x = 0
	if not terreno.livre(position+Vector3(velocity.x*dt,0,velocity.z*dt+signf(velocity.z)*.26)):
		velocity.z = 0
	velocity.y -= 22*dt
	move_and_slide()
	if d.length_squared()>.01 and golpe_t<=0:
		rumo = d.normalized()
	if Input.is_physical_key_pressed(KEY_SPACE):
		atacar()

func _process(dt):
	if not ativo and not morto:
		return
	var real_vel = get_real_velocity()
	var velocidade_plana = Vector2(real_vel.x,real_vel.z).length()
	if impulso.length()>0.5 or golpe_t>0:
		velocidade_plana = 0.0
	golpe_t = maxf(0,golpe_t-dt)
	dor = maxf(0,dor-dt)
	var decorrido = ATAQUE_DURACAO-golpe_t
	if golpe_t>0 and not golpe_emitido and decorrido>=ATAQUE_DURACAO*0.35:
		golpe_emitido = true
		impulso = rumo*4.2
		golpe.emit()
	estado_anim.rumo = rumo
	estado_anim.vel = velocidade_plana
	var vento_capa = vento
	if velocidade_plana>0.3:
		vento_capa += 0.5
	if usa_folha(sprite):
		if animar(sprite,estado_anim,Vector3(0,centro(1.85),0),dt,base_camera(),vento_capa):
			passo.emit(maxf(absf(position.x),absf(position.z))<114)
	else:
		animar_reserva(velocidade_plana>0.35,dt)
	poeira.emitting = rapido and velocidade_plana>0.35 and is_on_floor()
	var golpeando = golpe_t>0 and decorrido>=ATAQUE_DURACAO*0.35 and decorrido<ATAQUE_DURACAO*0.62
	corte.visible = golpeando
	corte.rotation.y = atan2(-rumo.x,-rumo.z)+(decorrido/ATAQUE_DURACAO-0.48)*-6.0
	corte.scale = Vector3.ONE*(1+espada*.22)

# Sem as folhas: poses do gerador procedural antigo.
func animar_reserva(anda:bool,dt:float):
	estado_anim.t += dt
	var pose = 0
	if fmod(estado_anim.t,2.8)>1.5:
		pose = 7
	if anda:
		estado_anim.fase += dt*8.0
		pose = 1+int(estado_anim.fase)%2
		if rapido:
			pose += 2
	if golpe_t>0:
		pose = 5
	if dor>0:
		pose = 6
	sprite.texture = imagem("Vigia",pose)
	var direita = frente_camera().cross(Vector3.UP)
	if absf(rumo.dot(direita))>0.1:
		sprite.flip_h = rumo.dot(direita)<0
