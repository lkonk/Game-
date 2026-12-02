# jogador.gd
# O Vigia de Oakhaven + o RIG 2.5D partilhado por todos os personagens de A Cinza de Oakhaven (1349).
#
# Estrutura do rig (o mesmo modelo para Vigia, defensores, moradores, inimigos e chefes):
#   Rig (Node3D na posição dos PÉS, assente no chão)
#    ├─ Sombra  : camada de chão (sombra de contacto que ancora a figura ao terreno)
#    ├─ Corpo   : malha deformável partilhada (quad subdividido 3 x 11 vértices) com "ossos" por
#    │            pesos de altura: pés, joelhos, pelve, peito, coluna/ombros, cabeça e bainha da roupa
#    └─ Espada  : camada de equipamento separada (folha de 8 direções própria), presa à mão por IK
#                 de 2 ossos (ombro-cotovelo-mão) e com ordem de desenho dinâmica (à frente/atrás)
# Controlador: ângulo de viragem contínuo (falsa paralaxe: cabeça antecipa a volta, tronco segue,
# pernas por último), fase de passo medida pela distância percorrida (sem deslizar), IK dos pés pela
# altura real do chão em cada pé e estados idle/move/run/attack/hurt/dead.
# Folhas PNG com transparência em res://sprites/, grade 4 x 2 (hframes = 4, vframes = 2) com as
# 8 direções reais: linha 0 = S, SO, O, NO; linha 1 = N, NE, L, SE (sem espelhar: flip_h estável).
# Memória: malhas, shaders e materiais (1 por folha) partilhados; por personagem só mudam
# "instance uniforms". Sem ternários de uma linha.
extends CharacterBody3D

signal golpe
signal passo(pedra:bool)
signal caiu

const SHADER_CORPO = """shader_type spatial;
render_mode cull_disabled, depth_draw_opaque, diffuse_lambert_wrap, specular_disabled;

uniform sampler2D folha : source_color, filter_linear_mipmap, repeat_disable;
uniform vec3 tinta : source_color = vec3(0.96, 0.94, 0.92);
uniform float luz_minima = 0.26;
instance uniform vec4 quadro_uv = vec4(0.0, 0.0, 1.0, 1.0);
instance uniform vec2 tamanho = vec2(1.4, 1.9);
instance uniform float pelve = 0.0;
instance uniform float passada = 0.0;
instance uniform float perfil = 0.0;
instance uniform vec2 pes = vec2(0.0, 0.0);
instance uniform float tronco = 0.0;
instance uniform float respirar = 0.0;
instance uniform vec2 cabeca = vec2(0.0, 0.0);
instance uniform float giro = 0.0;
instance uniform float rotacao = 0.0;
instance uniform float vento = 0.3;
instance uniform float flash = 0.0;
instance uniform float dissolver = 0.0;

float ruido(vec2 q) {
	return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453);
}

void vertex() {
	// Malha 0..1 na vertical (pés -> topo) e -0.5..0.5 na horizontal.
	float t = clamp(VERTEX.y, 0.0, 1.0);
	float u = VERTEX.x;
	float altura = tamanho.y;
	// Pesos dos "ossos" (deformação suave em vez de retângulos rígidos).
	float w_pelve = smoothstep(0.04, 0.46, t);
	float w_tronco = smoothstep(0.44, 0.86, t);
	float w_cabeca = smoothstep(0.80, 0.93, t);
	float w_peito = smoothstep(0.50, 0.64, t) * (1.0 - smoothstep(0.70, 0.84, t));
	float w_joelho = smoothstep(0.06, 0.22, t) * (1.0 - smoothstep(0.28, 0.46, t));
	float w_bainha = 1.0 - smoothstep(0.05, 0.42, t);
	float lado = smoothstep(-0.12, 0.12, u);
	vec2 p = vec2(u * tamanho.x, t * altura);
	// Respiração (peito) e escorço da viragem (a cabeça escorça menos: falsa paralaxe).
	p.x *= 1.0 + respirar * w_peito;
	p.x *= 1.0 - giro * 0.3 * (1.0 - 0.5 * w_cabeca);
	// IK dos pés: cada lado segue a altura do chão; a pelve sobe/desce e as pernas dobram.
	p.y += mix(pes.x, pes.y, lado) * (1.0 - w_pelve);
	p.y += pelve * w_pelve;
	// Passada: o joelho do lado que avança levanta (vistas de frente/costas) e as pernas
	// balançam para a frente/trás nas vistas de perfil.
	float sobe = max(passada * (lado * 2.0 - 1.0), 0.0);
	p.y += sobe * w_joelho * altura * 0.05 * (1.0 - perfil);
	p.x += passada * (1.0 - w_pelve) * altura * 0.07 * perfil;
	// Coluna curva até aos ombros e cabeça/elmo com paralaxe e aceno próprios.
	p.x += tronco * w_tronco * w_tronco;
	p += cabeca * w_cabeca;
	// Bainha da roupa, capa e trapos ao vento.
	float semente = MODEL_MATRIX[3].x * 0.7 + MODEL_MATRIX[3].z * 0.3;
	p.x += sin(TIME * 2.3 + semente + t * 5.0) * vento * 0.015 * altura * w_bainha;
	// Queda (rotação em torno dos pés).
	float c = cos(rotacao);
	float s = sin(rotacao);
	p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
	VERTEX = vec3(p, 0.0);
	// Billboard com eixo Y fixo (equivalente a BILLBOARD_FIXED_Y).
	vec3 cima = vec3(0.0, 1.0, 0.0);
	vec3 eixo_x = normalize(cross(cima, INV_VIEW_MATRIX[2].xyz));
	vec3 eixo_z = normalize(cross(INV_VIEW_MATRIX[0].xyz, cima));
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(vec4(eixo_x, 0.0), vec4(cima, 0.0), vec4(eixo_z, 0.0), MODEL_MATRIX[3]);
	MODELVIEW_NORMAL_MATRIX = mat3(MODELVIEW_MATRIX);
}

void fragment() {
	vec4 c = texture(folha, quadro_uv.xy + UV * (quadro_uv.zw - quadro_uv.xy));
	if (c.a < 0.5) {
		discard;
	}
	if (dissolver > 0.0 && ruido(floor(UV * 64.0)) < dissolver) {
		discard;
	}
	vec3 cor = c.rgb * tinta;
	ALBEDO = mix(cor, vec3(0.9, 0.1, 0.07), flash * 0.75);
	// Luz mínima própria: nunca vira silhueta preta; o flash vermelho brilha ao receber dano.
	EMISSION = cor * luz_minima + vec3(0.8, 0.06, 0.04) * flash * 0.7;
	ROUGHNESS = 0.95;
}"""

const SHADER_ESPADA = """shader_type spatial;
render_mode cull_disabled, depth_draw_opaque, diffuse_lambert_wrap, specular_disabled;

uniform sampler2D folha : source_color, filter_linear_mipmap, repeat_disable;
uniform float luz_minima = 0.3;
instance uniform vec4 quadro_uv = vec4(0.0, 0.0, 1.0, 1.0);
instance uniform vec2 tamanho = vec2(0.6, 1.2);
instance uniform float rotacao = 0.0;
instance uniform float flash = 0.0;
instance uniform float dissolver = 0.0;

void vertex() {
	// Origem da malha no punho: a lâmina roda em torno da mão.
	vec2 p = VERTEX.xy * tamanho;
	float c = cos(rotacao);
	float s = sin(rotacao);
	p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
	VERTEX = vec3(p, 0.0);
	vec3 cima = vec3(0.0, 1.0, 0.0);
	vec3 eixo_x = normalize(cross(cima, INV_VIEW_MATRIX[2].xyz));
	vec3 eixo_z = normalize(cross(INV_VIEW_MATRIX[0].xyz, cima));
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(vec4(eixo_x, 0.0), vec4(cima, 0.0), vec4(eixo_z, 0.0), MODEL_MATRIX[3]);
	MODELVIEW_NORMAL_MATRIX = mat3(MODELVIEW_MATRIX);
}

void fragment() {
	vec4 c = texture(folha, quadro_uv.xy + UV * (quadro_uv.zw - quadro_uv.xy));
	if (c.a < 0.5 || dissolver > 0.5) {
		discard;
	}
	ALBEDO = mix(c.rgb, vec3(0.9, 0.1, 0.07), flash * 0.6);
	EMISSION = c.rgb * luz_minima;
	ROUGHNESS = 0.6;
	METALLIC = 0.3;
}"""

const SHADER_SOMBRA = """shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_mix, shadows_disabled;
instance uniform float forca = 0.5;

void fragment() {
	float d = length(UV - vec2(0.5)) * 2.0;
	ALBEDO = vec3(0.02, 0.015, 0.012);
	ALPHA = (1.0 - smoothstep(0.3, 1.0, d)) * forca;
}"""

# Ordem das 8 direções na grade 4 x 2 (índice = hframe + 4 * vframe).
const GRADE = Vector2i(4,2)
const NOMES_DIRECAO = ["S","SO","O","NO","N","NE","L","SE"]
# Fração da célula ocupada pela figura e folga sob os pés; proporção da célula (384 x 512).
const OCUPACAO = 0.93
const FOLGA_PES = 0.04
const PROPORCAO_CELULA = 0.75
const LADO_MAXIMO_PADRAO = 640
const VELOCIDADE_GIRO = 12.0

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
static var materiais_corpo = {}
static var materiais_espada = {}
static var recursos_rig = {}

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
var recarga = 0.0
var dor = 0.0
var vento = 0.3
var rig: Node3D
var estado_anim = {}
var pes_alvo = Vector2.ZERO
var lanterna:OmniLight3D
var poeira = CPUParticles3D.new()
var corte = MeshInstance3D.new()
var seta = MeshInstance3D.new()

# ---------------------------------------------------------------------------
# Recursos partilhados do rig (malhas, shaders, materiais)
# ---------------------------------------------------------------------------

static func recurso(nome:String):
	if recursos_rig.is_empty():
		var sh_corpo = Shader.new()
		sh_corpo.code = SHADER_CORPO
		var sh_espada = Shader.new()
		sh_espada.code = SHADER_ESPADA
		var sh_sombra = Shader.new()
		sh_sombra.code = SHADER_SOMBRA
		# Corpo: quad subdividido (3 x 11 vértices) com origem nos pés, para deformar por ossos.
		var corpo = QuadMesh.new()
		corpo.size = Vector2.ONE
		corpo.subdivide_width = 1
		corpo.subdivide_depth = 9
		corpo.center_offset = Vector3(0,0.5,0)
		# Espada: origem no punho (82% da altura da célula a partir do topo).
		var lamina = QuadMesh.new()
		lamina.size = Vector2.ONE
		lamina.center_offset = Vector3(0,0.32,0)
		var chao = PlaneMesh.new()
		chao.size = Vector2.ONE
		var mat_sombra = ShaderMaterial.new()
		mat_sombra.shader = sh_sombra
		recursos_rig["shader_corpo"] = sh_corpo
		recursos_rig["shader_espada"] = sh_espada
		recursos_rig["malha_corpo"] = corpo
		recursos_rig["malha_espada"] = lamina
		recursos_rig["malha_sombra"] = chao
		recursos_rig["material_sombra"] = mat_sombra
	return recursos_rig[nome]

# Reduz folhas grandes não comprimidas (1536 x 1024 -> lado_maximo) com mipmaps: ~1/5 da memória.
static func textura_reduzida(caminho:String,lado_maximo:int)->Texture2D:
	var carregado = load(caminho)
	if not carregado is Texture2D:
		return null
	var tex:Texture2D = carregado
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

static func material_corpo(nome:String,tex:Texture2D)->ShaderMaterial:
	if materiais_corpo.has(nome):
		return materiais_corpo[nome]
	var mat = ShaderMaterial.new()
	mat.shader = recurso("shader_corpo")
	mat.set_shader_parameter("folha",tex)
	materiais_corpo[nome] = mat
	return mat

static func material_espada(nome:String,tex:Texture2D)->ShaderMaterial:
	if materiais_espada.has(nome):
		return materiais_espada[nome]
	var mat = ShaderMaterial.new()
	mat.shader = recurso("shader_espada")
	mat.set_shader_parameter("folha",tex)
	materiais_espada[nome] = mat
	return mat

# Liberta uma folha (ex.: chefe derrotado). Rigs vivos mantêm a referência até serem libertados.
static func liberar_folha(nome:String):
	folhas_cache.erase(nome)
	materiais_corpo.erase(nome)
	materiais_espada.erase(nome)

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
# Montagem do rig (modelo partilhado por todas as classes de personagem)
# ---------------------------------------------------------------------------

static func criar_rig(tipo:String,h:float,variante:=0)->Node3D:
	var raiz = Node3D.new()
	raiz.name = "Rig"
	var nome = nome_folha(tipo,variante)
	var lado = LADO_MAXIMO_PADRAO
	if VISUAIS.has(tipo):
		lado = int(VISUAIS[tipo].get("lado_maximo",LADO_MAXIMO_PADRAO))
	var tex:Texture2D = null
	var grade = GRADE
	if nome!="":
		tex = folha(nome,lado)
	if tex==null:
		# Reserva sem folhas: o gerador procedural antigo na mesma malha deformável.
		nome = "procedural_"+tipo
		tex = imagem(tipo,0)
		grade = Vector2i(1,1)
	var altura_quad = h/OCUPACAO
	var largura_quad = altura_quad*PROPORCAO_CELULA
	# Camada de chão: sombra de contacto (ancora a figura ao terreno).
	var sombra = MeshInstance3D.new()
	sombra.name = "Sombra"
	sombra.mesh = recurso("malha_sombra")
	sombra.material_override = recurso("material_sombra")
	sombra.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	sombra.scale = Vector3(largura_quad*0.62,1.0,largura_quad*0.42)
	sombra.position = Vector3(0,0.04,0)
	sombra.set_instance_shader_parameter("forca",0.55)
	raiz.add_child(sombra)
	# Camada do corpo: malha deformável com ossos por pesos.
	var corpo = MeshInstance3D.new()
	corpo.name = "Corpo"
	corpo.mesh = recurso("malha_corpo")
	corpo.material_override = material_corpo(nome,tex)
	corpo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	corpo.position = Vector3(0,-altura_quad*FOLGA_PES,0)
	# A malha é 1 x 1 e o shader dá-lhe o tamanho real: a AABB tem de cobrir a figura e a queda.
	corpo.custom_aabb = AABB(Vector3(-altura_quad,-0.5,-altura_quad),Vector3(altura_quad*2.0,altura_quad+1.0,altura_quad*2.0))
	corpo.set_instance_shader_parameter("tamanho",Vector2(largura_quad,altura_quad))
	raiz.add_child(corpo)
	raiz.set_meta("tipo",tipo)
	raiz.set_meta("folha",nome)
	raiz.set_meta("altura",h)
	raiz.set_meta("grade",grade)
	raiz.set_meta("corpo",corpo)
	raiz.set_meta("sombra",sombra)
	raiz.set_meta("direcao",-1)
	definir_direcao(raiz,0)
	# Camada de equipamento: espada com a sua própria folha de 8 direções.
	var nome_lamina = nome_espada(tipo,variante)
	if nome_lamina!="" and grade==GRADE:
		var tex_lamina = folha(nome_lamina,LADO_MAXIMO_PADRAO)
		if tex_lamina:
			var lamina = MeshInstance3D.new()
			lamina.name = "Espada"
			lamina.mesh = recurso("malha_espada")
			lamina.material_override = material_espada(nome_lamina,tex_lamina)
			lamina.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			var comprimento = h*0.62/0.93
			lamina.custom_aabb = AABB(Vector3(-comprimento,-comprimento,-comprimento),Vector3.ONE*comprimento*2.0)
			lamina.set_instance_shader_parameter("tamanho",Vector2(comprimento*PROPORCAO_CELULA,comprimento))
			raiz.add_child(lamina)
			raiz.set_meta("espada",lamina)
			definir_direcao(raiz,0)
	return raiz

static func definir_direcao(rig:Node3D,indice:int):
	if int(rig.get_meta("direcao",-1))==indice:
		return
	rig.set_meta("direcao",indice)
	var grade:Vector2i = rig.get_meta("grade",GRADE)
	var quadro = Vector4(0,0,1,1)
	if grade==GRADE:
		var u0 = float(indice%GRADE.x)/GRADE.x
		var v0 = float(int(indice/GRADE.x))/GRADE.y
		quadro = Vector4(u0,v0,u0+1.0/GRADE.x,v0+1.0/GRADE.y)
	var corpo:MeshInstance3D = rig.get_meta("corpo")
	corpo.set_instance_shader_parameter("quadro_uv",quadro)
	var lamina = rig.get_meta("espada",null)
	if lamina is MeshInstance3D:
		lamina.set_instance_shader_parameter("quadro_uv",quadro)

# Índice de direção a partir de um ângulo no espaço do ecrã (0 = virado para a câmera, +90° = L),
# com histerese para não tremer nas fronteiras entre direções.
static func indice_por_angulo(angulo:float,atual:int)->int:
	if atual>=0:
		var diferenca = wrapf(angulo+atual*PI/4.0,-PI,PI)
		if absf(diferenca)<PI/8.0+0.12:
			return atual
	return posmod(roundi(-angulo/(PI/4.0)),8)

static func angulo_ecra(rumo_mundo:Vector3,base_camera:Basis)->float:
	return atan2(rumo_mundo.dot(base_camera.x),rumo_mundo.dot(base_camera.z))

static func direcao_8(rumo_mundo:Vector3,base_camera:Basis,atual:int)->int:
	return indice_por_angulo(angulo_ecra(rumo_mundo,base_camera),atual)

# ---------------------------------------------------------------------------
# Controlador de animação partilhado
# ---------------------------------------------------------------------------

static func novo_estado(h:float,semente:float,vel_ref:float)->Dictionary:
	return {"h":h,"dir":0,"giro":0.0,"fase":0.0,"t":0.0,"acao":"idle","t_acao":0.0,"dur":0.0,
		"rumo":Vector3.BACK,"vel":0.0,"vel_ref":vel_ref,"semente":semente,"passos":0,
		"pes":Vector2.ZERO,"pes_alvo":Vector2.ZERO}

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

# IK dos pés pelo terreno: altura do chão sob o pé esquerdo e direito do ecrã, relativa aos pés.
static func pes_no_terreno(est:Dictionary,mundo:Vector3,base_camera:Basis,terra):
	var largura = est.h*0.11
	var lado = Vector3(base_camera.x.x,0,base_camera.x.z).normalized()
	var esquerdo = terra.obter_altura_terreno(mundo.x-lado.x*largura,mundo.z-lado.z*largura)-mundo.y
	var direito = terra.obter_altura_terreno(mundo.x+lado.x*largura,mundo.z+lado.z*largura)-mundo.y
	est.pes_alvo = Vector2(clampf(esquerdo,-0.45,0.45),clampf(direito,-0.45,0.45))

# IK analítico de 2 ossos (ombro -> cotovelo -> mão) no plano do ecrã.
# Devolve [cotovelo, mão] relativos ao ombro; o cotovelo dobra para o lado de "polo".
static func ik_dois_ossos(alvo:Vector2,osso1:float,osso2:float,polo:float)->Array:
	var alcance = osso1+osso2-0.001
	var d = alvo.length()
	var direcao = Vector2.DOWN
	if d>0.0001:
		direcao = alvo/d
	d = clampf(d,absf(osso1-osso2)+0.001,alcance)
	var cos_a = clampf((osso1*osso1+d*d-osso2*osso2)/(2.0*osso1*d),-1.0,1.0)
	var a = acos(cos_a)*polo
	var cotovelo = direcao.rotated(a)*osso1
	var mao = direcao*d
	return [cotovelo,mao]

# Anima um rig: viragem com falsa paralaxe, passada medida pela distância, IK dos pés e do braço,
# ordem de desenho dinâmica da espada e os estados idle/move/run/attack/hurt/dead.
# base = posição dos pés relativa ao pai. Devolve true quando um passo assenta no chão.
static func animar(rig:Node3D,est:Dictionary,base:Vector3,dt:float,base_camera:Basis,vento_atual:=0.3)->bool:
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
	var h:float = est.h
	var altura_quad = h/OCUPACAO
	# Controlador de viragem: um ângulo contínuo persegue o rumo; a folha usa o ângulo do controlador.
	var alvo_angulo = angulo_ecra(rumo_plano,base_camera)
	if est.acao=="dead":
		alvo_angulo = est.giro
	var falta = wrapf(alvo_angulo-est.giro,-PI,PI)
	est.giro = wrapf(est.giro+clampf(falta,-VELOCIDADE_GIRO*dt,VELOCIDADE_GIRO*dt),-PI,PI)
	falta = wrapf(alvo_angulo-est.giro,-PI,PI)
	est.dir = indice_por_angulo(est.giro,est.dir)
	definir_direcao(rig,est.dir)
	var escorco = clampf(absf(falta)/(PI*0.5),0.0,1.0)
	var antecipa = clampf(falta/(PI*0.25),-1.0,1.0)
	var perfil = absf(sin(est.giro))
	var direita_camera = base_camera.x
	var sinal = 1.0
	if rumo_plano.dot(direita_camera)<0.0:
		sinal = -1.0
	var direita_dono = rumo_plano.cross(Vector3.UP)
	var lado_mao = 1.0
	if direita_dono.dot(direita_camera)<0.0:
		lado_mao = -1.0
	if absf(direita_dono.dot(direita_camera))<0.25:
		lado_mao = sinal
	# Valores dos ossos (metros, no plano do ecrã).
	var pelve = 0.0
	var passada = 0.0
	var tronco = 0.0
	var respirar = 0.0
	var cabeca = Vector2.ZERO
	var rotacao = 0.0
	var deslocamento = Vector3.ZERO
	var flash = 0.0
	var dissolver = 0.0
	var forca_sombra = 0.55
	# Alvo da mão (relativo ao ombro) e ângulo da lâmina.
	var mao_alvo = Vector2(lado_mao*0.04*h,-0.3*h)
	var angulo_espada = -lado_mao*0.3
	var espada_frente = direita_dono.dot(base_camera.z)>-0.15
	match est.acao:
		"idle":
			var respira = sin(est.t*2.2+est.semente)
			respirar = 0.012*respira
			pelve = -0.004*h*(respira+1.0)
			cabeca = Vector2(0.006*h*sin(est.t*0.6+est.semente),0.004*h*respira)
			angulo_espada += 0.03*respira
		"move","run":
			var intensidade = 1.0
			var passo_comprimento = 0.55*h
			if est.acao=="run":
				intensidade = 1.5
				passo_comprimento = 0.8*h
			# Fase medida pela distância percorrida: cada passo assenta onde o pé toca (sem deslizar).
			var anterior = int(est.fase/PI)
			est.fase += est.vel*dt/passo_comprimento*PI
			if int(est.fase/PI)!=anterior:
				est.passos += 1
				deu_passo = true
			var balanco = absf(sin(est.fase))
			pelve = (balanco-0.55)*0.06*h*intensidade
			passada = sin(est.fase)*intensidade
			tronco = sinal*0.035*h*intensidade
			cabeca = Vector2(0.0,-pelve*0.35)
			forca_sombra = 0.55-balanco*0.12
			mao_alvo = Vector2(lado_mao*0.05*h+sinal*sin(est.fase)*0.05*h,-0.29*h)
			angulo_espada = -lado_mao*(0.35+0.1*sin(est.fase))
		"attack":
			var u = est.t_acao/maxf(est.dur,0.01)
			if u<0.35:
				# Antecipação: agacha, a coluna recua, a mão sobe atrás do ombro.
				var k = suavizar(u/0.35)
				pelve = -0.05*h*k
				tronco = -sinal*0.06*h*k
				cabeca = Vector2(-sinal*0.02*h*k,0.0)
				mao_alvo = Vector2(lado_mao*0.04*h,-0.3*h).lerp(Vector2(-sinal*0.12*h,0.06*h),k)
				angulo_espada = lerpf(-lado_mao*0.3,-lado_mao*1.55,k)
				espada_frente = false
			elif u<0.6:
				# Golpe: estocada com a pelve a avançar, a espada passa à frente do corpo.
				var k = suavizar((u-0.35)/0.25)
				pelve = lerpf(-0.05,-0.02,k)*h
				tronco = sinal*lerpf(0.02,0.08,k)*h
				cabeca = Vector2(sinal*0.03*h*k,0.0)
				deslocamento = rumo_plano*0.28*(h/1.8)*(1.0-absf(k*2.0-1.0))
				mao_alvo = Vector2(-sinal*0.12*h,0.06*h).lerp(Vector2(sinal*0.36*h,-0.12*h),k)
				angulo_espada = lerpf(-lado_mao*1.55,lado_mao*1.75,k)
				espada_frente = true
			else:
				# Recuperação: volta à guarda.
				var k = suavizar((u-0.6)/0.4)
				pelve = lerpf(-0.02,0.0,k)*h
				tronco = sinal*0.08*h*(1.0-k)
				mao_alvo = Vector2(sinal*0.36*h,-0.12*h).lerp(Vector2(lado_mao*0.04*h,-0.3*h),k)
				angulo_espada = lerpf(lado_mao*1.75,-lado_mao*0.3,k)
				espada_frente = k<0.5
		"hurt":
			var u = est.t_acao/maxf(est.dur,0.01)
			flash = 1.0-u
			tronco = -sinal*0.07*h*(1.0-u)
			cabeca = Vector2(-sinal*0.05*h*(1.0-u),0.0)
			pelve = -0.03*h*(1.0-u)
			deslocamento = direita_camera*sin(est.t_acao*70.0)*0.05*(h/1.8)*(1.0-u)
			angulo_espada = -lado_mao*0.3+sin(est.t_acao*40.0)*0.25*(1.0-u)
		"dead":
			var u = suavizar(est.t_acao/0.55)
			rotacao = -sinal*1.45*u
			pelve = -0.1*h*u
			tronco = -sinal*0.05*h*u
			if est.t_acao<0.15:
				flash = 1.0
			if est.t_acao>0.8:
				dissolver = clampf((est.t_acao-0.8)/0.8,0.0,1.0)
			forca_sombra = 0.55*(1.0-dissolver)
			mao_alvo = Vector2(lado_mao*0.1*h,-0.2*h)
			angulo_espada = lado_mao*1.57*u
	# Falsa paralaxe na viragem: a cabeça antecipa, o tronco segue a meio, as pernas por último.
	cabeca.x += antecipa*0.05*h
	tronco += antecipa*0.02*h
	# IK dos pés: cada lado acompanha o chão; a pelve desce para o pé mais baixo.
	est.pes = est.pes.lerp(est.pes_alvo,clampf(dt*12.0,0.0,1.0))
	var pes:Vector2 = est.pes
	if est.acao=="dead":
		pes = Vector2.ZERO
	pelve += minf(minf(pes.x,pes.y),0.0)
	rig.position = base+deslocamento
	var corpo:MeshInstance3D = rig.get_meta("corpo")
	corpo.set_instance_shader_parameter("pelve",pelve)
	corpo.set_instance_shader_parameter("passada",passada)
	corpo.set_instance_shader_parameter("perfil",perfil)
	corpo.set_instance_shader_parameter("pes",pes)
	corpo.set_instance_shader_parameter("tronco",tronco)
	corpo.set_instance_shader_parameter("respirar",respirar)
	corpo.set_instance_shader_parameter("cabeca",cabeca)
	corpo.set_instance_shader_parameter("giro",escorco)
	corpo.set_instance_shader_parameter("rotacao",rotacao)
	corpo.set_instance_shader_parameter("vento",vento_atual)
	corpo.set_instance_shader_parameter("flash",flash)
	corpo.set_instance_shader_parameter("dissolver",dissolver)
	var sombra:MeshInstance3D = rig.get_meta("sombra")
	sombra.set_instance_shader_parameter("forca",forca_sombra)
	var lamina = rig.get_meta("espada",null)
	if lamina is MeshInstance3D:
		# IK do braço: o ombro do lado da mão (encurtado pela orientação) e o alvo da animação.
		var ombro = Vector2(direita_dono.dot(direita_camera)*0.17*h,0.78*h+pelve*0.8)
		ombro.x += tronco
		var cadeia = ik_dois_ossos(mao_alvo,0.2*h,0.18*h,-lado_mao)
		var mao:Vector2 = ombro+cadeia[1]
		# Ordem de desenho dinâmica: deslocamento local em Z (para a câmera ou para trás do torso).
		var profundidade = -0.14*(h/1.8)
		if espada_frente:
			profundidade = 0.14*(h/1.8)
		var plano_camera = Vector3(base_camera.z.x,0,base_camera.z.z).normalized()
		lamina.position = direita_camera*mao.x+Vector3.UP*mao.y+plano_camera*profundidade
		lamina.set_instance_shader_parameter("rotacao",angulo_espada)
		lamina.set_instance_shader_parameter("flash",flash)
		lamina.set_instance_shader_parameter("dissolver",dissolver)
	return deu_passo

# ---------------------------------------------------------------------------
# Vigia
# ---------------------------------------------------------------------------

func _ready():
	add_to_group("vigia")
	# Escadas e rampas: inclinação máxima e "snap" ao chão generosos para não ficar preso.
	floor_max_angle = deg_to_rad(50.0)
	floor_snap_length = 0.7
	floor_stop_on_slope = true
	floor_constant_speed = true
	floor_block_on_wall = false
	for m in find_children("*","MeshInstance3D",true,false):
		m.hide()
	if find_children("*","CollisionShape3D",true,false).is_empty():
		var col = CollisionShape3D.new()
		col.shape = CapsuleShape3D.new()
		col.shape.radius = .32
		col.shape.height = 1.8
		col.position.y = .9
		add_child(col)
	rig = criar_rig("Vigia",1.85,0)
	add_child(rig)
	estado_anim = novo_estado(1.85,0.0,7.5)
	lanterna = find_child("Lanterna",true,false) as OmniLight3D
	if not lanterna:
		lanterna = OmniLight3D.new()
		add_child(lanterna)
	# Lanterna quente presa ao cinto do Vigia (à altura da anca, do lado esquerdo).
	lanterna.position = Vector3(-0.32,1.0,0.12)
	lanterna.shadow_enabled = false
	lanterna.light_color = Color("#ffb45a")
	lanterna.omni_range = 5.0
	lanterna.omni_attenuation = 1.2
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

# Nível da armadura (nv.0 a nv.3): bónus de vida/vigor e brasa progressiva na armadura.
func definir_nivel(n:int):
	nivel = clampi(n,0,3)
	var tons = [Color(0.96,0.94,0.92),Color(0.98,0.93,0.9),Color(1.0,0.9,0.86),Color(1.0,0.84,0.8)]
	var corpo:MeshInstance3D = rig.get_meta("corpo")
	var mat = corpo.material_override as ShaderMaterial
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

# IK dos pés do Vigia por raycast (acerta degraus, rampas e terreno real, não só o relevo).
func medir_pes():
	var espaco = get_world_3d().direct_space_state
	var lado = base_camera().x
	lado = Vector3(lado.x,0,lado.z).normalized()*0.2
	var alturas = Vector2.ZERO
	var k = 0
	for deslocamento in [-lado,lado]:
		var origem = global_position+deslocamento+Vector3.UP*0.8
		var consulta = PhysicsRayQueryParameters3D.create(origem,origem+Vector3.DOWN*1.8)
		consulta.exclude = [get_rid()]
		var acerto = espaco.intersect_ray(consulta)
		var valor = 0.0
		if not acerto.is_empty():
			valor = clampf(acerto.position.y-global_position.y,-0.45,0.45)
		alturas[k] = valor
		k += 1
	estado_anim.pes_alvo = alturas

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
	if is_on_floor():
		velocity.y = maxf(velocity.y,-1.0)
	velocity.y -= 22*dt
	move_and_slide()
	medir_pes()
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
	if animar(rig,estado_anim,Vector3.ZERO,dt,base_camera(),vento_capa):
		passo.emit(maxf(absf(position.x),absf(position.z))<114)
	# A lanterna segue o cinto: lado esquerdo do Vigia, ligeiramente à frente, balançando no passo.
	var esquerda = -Vector3(rumo.x,0,rumo.z).normalized().cross(Vector3.UP)
	lanterna.position = esquerda*0.32+rumo*0.1+Vector3.UP*(1.0+sin(estado_anim.fase)*0.03)
	poeira.emitting = rapido and velocidade_plana>0.35 and is_on_floor()
	var golpeando = golpe_t>0 and decorrido>=ATAQUE_DURACAO*0.35 and decorrido<ATAQUE_DURACAO*0.62
	corte.visible = golpeando
	corte.rotation.y = atan2(-rumo.x,-rumo.z)+(decorrido/ATAQUE_DURACAO-0.48)*-6.0
	corte.scale = Vector3.ONE*(1+espada*.22)
