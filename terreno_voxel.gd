# terreno_voxel.gd
# A Cinza de Oakhaven (1349) - terreno contínuo de Dark Fantasy (relva queimada, lama, pedra
# gótica e rocha cinzenta nas encostas), construções .glb, zonas de interação, vegetação com
# vento e arena secreta. O nome do ficheiro mantém-se por compatibilidade com a cena.
# Alvo: renderizador Mobile (Godot 4 / Xogot), 60 FPS no iPhone 12 e Android.
# Regras: sem ternários de uma linha, sem create_trimesh_collision() nos .glb (BoxShape3D pela AABB).
extends Node3D

signal zona(tipo: String, indice: int, dentro: bool)
signal som(tipo: String)
signal trava

const R = [113.75, 68.25, 29.25]
const N = [Vector3.FORWARD, Vector3.RIGHT, Vector3.BACK, Vector3.LEFT]
# Teleportes rúnicos (um por setor). O índice 3 é a saída da Arena Secreta (evento do Dia 13: vampiro alado).
const ALTARES = [Vector3(8.5,0,101), Vector3(14,6,55), Vector3(-8.5,13,19)]
const ARENA = Vector3(0,48,-250)
const ARENA_SAIDA = Vector3(0,48,-238)
const ARENA_CHEFE = Vector3(0,48,-258)
const ALTARES_CINZAS = [Vector3(-8.5,0,104), Vector3(-8.5,6,46), Vector3(-10,13,12)]
const FORJA = Vector3(-12,6,54)
const POSTO_MEDICO = Vector3(-18,6,38)
const POCO_VILA = Vector3(-9,0,88)
const LAMPIAO = Vector3(-7.5,6,62)
const CASTELAO = Vector3(0,13,-6)
const CAPELA = Vector3(19,13,-8)
const ROCHA = [Vector3(12,0,126), Vector3(-12,0,-126), Vector3(126,0,-12), Vector3(-126,0,12)]

# Terreno contínuo: grade de 2 m na área habitada e de 6 m na floresta distante.
const ESPACO_INTERNO = 2.0
const LIMITE_INTERNO = 132.0
const N_INTERNO = 133
const ESPACO_EXTERNO = 6.0
const LIMITE_EXTERNO = 450.0
const N_EXTERNO = 151
const ALCANCE_TERRENO_INTERNO = 170.0
const ALCANCE_TERRENO_EXTERNO = 230.0
const ALCANCE_TERRENO_MAXIMO = 260.0
const ALCANCE_RELVA = 45.0
const LADO_MAXIMO_TEXTURA = 1024

const COR_MATERIAL_GLB = Color(0.55, 0.53, 0.56)
const COR_PEDRA_GOTICA = Color("#3a383c")
const TIPOS_PECA = ["bloco","telha","mata","pedra","rocha"]
const ALCANCE_VISIBILIDADE = 95.0
const COR_FORJA = Color("#ff5a14")
const COR_TELEPORTE = Color("#d2141e")
const COR_BRASA = Color("#ff7a2a")

# Catálogo dos modelos exclusivos em res://modelos/.
# "largura" é a maior dimensão horizontal desejada em metros (escala relativa a um módulo de 8 m).
const CATALOGO = {
	"castelao": {"largura": 24.0, "colisao": true, "sombra": true, "alcance": 230.0},
	"capela": {"largura": 12.8, "colisao": true, "sombra": true},
	"forja": {"largura": 8.0, "colisao": true, "sombra": true},
	"posto_medico": {"largura": 8.0, "colisao": true, "sombra": true},
	"portao_fortaleza": {"largura": 13.0, "colisao": false, "sombra": true},
	"muralha": {"largura": 14.0, "colisao": false, "sombra": true},
	"torre_vigia": {"largura": 5.5, "colisao": true, "sombra": true},
	"casa_enxaimel": {"largura": 7.0, "colisao": true, "sombra": true},
	"poco_vila": {"largura": 3.2, "colisao": true, "sombra": true},
	"teleporte": {"largura": 3.6, "colisao": false, "sombra": false},
	"altar_cinzas": {"largura": 2.6, "colisao": true, "sombra": false},
	"pinheiro_morto": {"largura": 5.5, "colisao": false, "sombra": false},
}

# Nomes originais dos uploads aceites como alternativa aos nomes do projeto.
const ALIAS_MODELOS = {
	"castelao": ["20261202050327_eead7411-optimized"],
	"casa_enxaimel": ["20261202043947_980e725b-compressed"],
	"forja": ["20261202070006_2e5bfb49-optimized"],
	"poco_vila": ["20261202072350_91231aa7-compressed"],
}
const ALIAS_TEXTURAS = {
	"chao_grama_floresta": ["IMG_2474"],
	"chao_cidadela_gotica": ["IMG_2475"],
	"chao_lama_pedra": ["IMG_2476"],
}

# Cache estática: sobrevive a reload_current_scene() e evita recarregar/duplicar recursos.
static var recursos = {}
static var cenas = {}
static var materiais_ajustados = {}
static var texturas_cache = {}

var hp = [110,145,185]
var max_hp = [110,145,185]
var setor = 0
var portoes = []
var casas = [[],[],[]]
var pontos_npc = [[],[],[]]
var lotes: Array[Rect2] = []
var luzes = []
var luzes_extra = []
var luzes_pulsantes = []
var clima: ShaderMaterial
var relva_material: ShaderMaterial
var ruido = FastNoiseLite.new()
var alturas_interno = PackedFloat32Array()
var alturas_externo = PackedFloat32Array()
var nav = AStarGrid2D.new()
var lotacao = {}
var grupos = {}
var ativos = {}
var florestas = {}
var fila: Array[Vector2i] = []
var arvores = {}
var cortadas = {}
var formas = {}
var modelos_usados = {}
var interativos = {}
var escadas = []
var camera_stream: Camera3D

func _ready():
	ruido.seed = 1349
	ruido.frequency = 0.014
	ruido.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	ruido.fractal_octaves = 3
	nav.region = Rect2i(-155,-155,310,310)
	nav.cell_size = Vector2.ONE
	nav.offset = Vector2.ONE * 0.5
	nav.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_NEVER
	nav.update()
	preparar_arte()
	gerar_terreno()
	construir()
	enviar()
	gerar_relva()
	set_process(false)

# ---------------------------------------------------------------------------
# Arte procedural de apoio (árvores billboard, blocos de construção)
# ---------------------------------------------------------------------------

func preparar_arte():
	# Recursos partilhados ficam em cache estática: reiniciar a cena não os recria nem duplica.
	if recursos.is_empty():
		criar_recursos_partilhados()
	clima = recursos.clima
	relva_material = recursos.relva
	formas = recursos.formas

func criar_recursos_partilhados():
	var atlas = Image.create(72,40,false,Image.FORMAT_RGBA8)
	var cores = [Color("#3c4a33"),Color("#5a3a2f"),Color("#3b4630")]
	for tipo in 3:
		var sil = Image.create(24,40,false,Image.FORMAT_RGBA8)
		for y in 38:
			for x in 24:
				var dx = x - 11.5
				var ramo = absf(dx - 2*sin(y*0.21)) < 1.5 and y > 12
				var folha = false
				match tipo:
					0:
						folha = y>2 and y<32 and absf(dx)<y*0.24+2.0-fmod(y,8.0)*0.48
					1:
						ramo = ramo or (y>8 and y<24 and absf(absf(dx)-(24-y)*0.54)<1.2)
						folha = Vector2(dx+5,y-12).length()<5 or Vector2(dx-4,y-9).length()<6
					2:
						folha = Vector2(dx,(y-26)*1.22).length()<10
				if folha:
					sil.set_pixel(x,y,cores[tipo].lightened(float(posmod(x*13+y*7,9))/90.0))
				elif ramo:
					sil.set_pixel(x,y,Color("#35271f"))
		for y in 40:
			for x in 24:
				var c = sil.get_pixel(x,y)
				if c.a == 0:
					for d in [Vector2i.UP,Vector2i.DOWN,Vector2i.LEFT,Vector2i.RIGHT]:
						var q = Vector2i(x,y)+d
						if Rect2i(0,0,24,40).has_point(q) and sil.get_pixelv(q).a>0:
							c = Color("#0e1414")
							break
				atlas.set_pixel(tipo*24+x,y,c)

	var sh = Shader.new()
	sh.code = """shader_type spatial;
render_mode cull_disabled;
uniform sampler2D atlas : source_color, filter_nearest, repeat_disable;
uniform float clima_intensidade;
uniform float geada_fator;
uniform float cinza_sangue_fator;
uniform float forca_vento = 0.3;
varying flat float especie;

void vertex() {
	especie = INSTANCE_CUSTOM.r;
	if (especie > 0.5) {
		vec3 up = vec3(0.0, 1.0, 0.0);
		vec3 right = normalize(cross(up, MAIN_CAM_INV_VIEW_MATRIX[2].xyz));
		mat4 face = mat4(
			vec4(right * length(MODEL_MATRIX[0].xyz), 0.0),
			vec4(up * length(MODEL_MATRIX[1].xyz), 0.0),
			vec4(cross(right, up), 0.0),
			MODEL_MATRIX[3]
		);
		MODELVIEW_MATRIX = VIEW_MATRIX * face;
		MODELVIEW_NORMAL_MATRIX = mat3(VIEW_MATRIX) * mat3(right, up, cross(right, up));
		VERTEX.x += sin(TIME * 1.7 + MODEL_MATRIX[3].x) * (0.025 + forca_vento * 0.05) * (1.0 - UV.y);
	}
}

void fragment() {
	// As cores das peças vêm em sRGB (hex): converter para linear evita telhados esbranquiçados.
	vec3 c = mix(COLOR.rgb / 12.92, pow((COLOR.rgb + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), COLOR.rgb));
	float borda = 1.0 - smoothstep(0.05, 0.52, UV.y);
	if (especie > 0.5) {
		vec2 uv = vec2((clamp(UV.x, 0.022, 0.978) + especie - 1.0) / 3.0, UV.y);
		vec4 tex = texture(atlas, uv);
		if (tex.a < 0.5) { discard; }
		c = tex.rgb;
		borda = (1.0 - smoothstep(0.32, 0.68, UV.y)) * smoothstep(0.12, 0.32, max(c.r,c.g)*2.0);
	}
	c = mix(c, vec3(dot(c, vec3(0.28,0.55,0.17))), clima_intensidade*0.35);
	ALBEDO = mix(c, vec3(0.52,0.57,0.6), borda*geada_fator*0.45);
	EMISSION = vec3(0.42,0.02,0.01) * borda * cinza_sangue_fator;
	ROUGHNESS = 0.95;
}"""
	var mat_clima = ShaderMaterial.new()
	mat_clima.shader = sh
	mat_clima.set_shader_parameter("atlas", ImageTexture.create_from_image(atlas))
	var f = {}
	f["bloco"] = BoxMesh.new()
	f["telha"] = BoxMesh.new()
	f["mata"] = QuadMesh.new()
	f.telha.material = mat_clima
	f.mata.material = mat_clima
	var m = StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	# As cores das peças são hex sRGB: sem isto o Godot trata-as como lineares e ficam esbranquiçadas.
	m.vertex_color_is_srgb = true
	var img = Image.create(16,16,false,Image.FORMAT_RGB8)
	for y in 16:
		for x in 16:
			img.set_pixel(x,y,Color.WHITE.darkened(posmod(x*17+y*7+x*y,13)*0.02))
	m.albedo_texture = ImageTexture.create_from_image(img)
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	m.roughness = 0.94
	m.metallic_specular = 0.12
	f.bloco.material = m
	var madeira = StandardMaterial3D.new()
	madeira.albedo_color = Color("#3b2a1e")
	madeira.roughness = 0.95
	madeira.metallic_specular = 0.1
	f["madeira"] = madeira
	# Pedra gótica escura partilhada por muralhas, pilares do portão e degraus das escadarias.
	var pedra = StandardMaterial3D.new()
	pedra.albedo_color = COR_PEDRA_GOTICA
	pedra.roughness = 0.92
	pedra.metallic_specular = 0.1
	var textura_pedra = carregar_textura("chao_cidadela_gotica")
	if textura_pedra:
		pedra.albedo_texture = textura_pedra
		pedra.albedo_color = Color(0.62,0.6,0.66)
		pedra.uv1_triplanar = true
		pedra.uv1_world_triplanar = true
		pedra.uv1_scale = Vector3.ONE*0.3
		pedra.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	f["material_pedra"] = pedra
	f["pedra"] = BoxMesh.new()
	f.pedra.material = pedra
	f["rocha"] = malha_rocha()
	f.rocha.surface_set_material(0,pedra)
	f["tufo"] = malha_tufo()
	recursos["clima"] = mat_clima
	recursos["formas"] = f
	recursos["relva"] = criar_material_relva()
	recursos["terreno"] = criar_material_terreno()

# ---------------------------------------------------------------------------
# Terreno contínuo (sem aspeto voxel): malha suave por blocos com mistura de texturas
# relva queimada / lama / lajes góticas e rocha cinzenta nas encostas, num só ShaderMaterial.
# ---------------------------------------------------------------------------

func amostra(x:float,z:float)->float:
	var r = maxf(absf(x),absf(z))
	var via = 1.0-smoothstep(6,15,minf(absf(x),absf(z)))
	var h = 6*(1-clampf((r-78)/lerpf(6,18,via),0,1))
	h += 7*(1-clampf((r-39)/lerpf(6,18,via),0,1))
	if r>117:
		h += smoothstep(117,220,r)*(-22+ruido.get_noise_2d(x,z)*17+5*sin(x*.023+z*.017))
	if z>=117 and z<=129 and absf(x)>5 and absf(x)<24:
		h -= 4
	# Irregularidade orgânica leve fora das estradas e do platô.
	var fora_estrada = smoothstep(7.0,12.0,minf(absf(x),absf(z)))
	h += ruido.get_noise_2d(x*3.1+90.0,z*3.1-40.0)*0.35*fora_estrada
	return lerpf(h,-36,smoothstep(360,420,r))

# Interpolação triangular na grade (a mesma diagonal da malha), sem degraus.
func altura_grade(x:float,z:float)->float:
	if absf(x)<=LIMITE_INTERNO and absf(z)<=LIMITE_INTERNO:
		return interpolar(alturas_interno,N_INTERNO,ESPACO_INTERNO,LIMITE_INTERNO,x,z)
	return interpolar(alturas_externo,N_EXTERNO,ESPACO_EXTERNO,LIMITE_EXTERNO,x,z)

func interpolar(dados:PackedFloat32Array,lado:int,espaco:float,limite:float,x:float,z:float)->float:
	var u = clampf((x+limite)/espaco,0.0,lado-1.001)
	var v = clampf((z+limite)/espaco,0.0,lado-1.001)
	var i = floori(u)
	var j = floori(v)
	var a = u-i
	var b = v-j
	var k = j*lado+i
	if a+b<=1.0:
		return dados[k]+a*(dados[k+1]-dados[k])+b*(dados[k+lado]-dados[k])
	return dados[k+lado+1]+(1.0-a)*(dados[k+lado]-dados[k+lado+1])+(1.0-b)*(dados[k+1]-dados[k+lado+1])

func y_superficie(x:float,z:float)->float:
	return altura_grade(x,z)

func obter_altura_terreno(x:float,z:float)->float:
	var h = altura_grade(x,z)
	var r = maxf(absf(x),absf(z))
	if minf(absf(x),absf(z))<=6 and ((r>=39 and r<=57) or (r>=78 and r<=96)):
		h += 0.12
	if absf(x)<=5 and z>=116 and z<=131:
		h = maxf(h,0.09)
	return h

func pe(p:Vector3)->Vector3:
	p.y = obter_altura_terreno(p.x,p.z)
	return p

# Pesos de mistura (r = relva queimada, g = lama/caminho, b = lajes góticas), com ruído orgânico.
func pesos_solo(x:float,z:float)->Color:
	var r = maxf(absf(x),absf(z))
	var ruido_borda = ruido.get_noise_2d(x*2.3,z*2.3)
	var pedra = 1.0-smoothstep(36.0,42.0,r+ruido_borda*3.0)
	var estrada = (1.0-smoothstep(5.0,8.5,minf(absf(x),absf(z))+ruido_borda*1.5))*(1.0-smoothstep(130.0,140.0,r))
	var vila = 1.0-smoothstep(110.0,122.0,r+ruido_borda*6.0)
	var manchas = clampf(ruido.get_noise_2d(x*0.9+300.0,z*0.9)*1.6+0.2,0.0,1.0)
	var lama = maxf(estrada,vila*(1.0-manchas*0.75))*(1.0-pedra)
	var relva = clampf(1.0-lama-pedra,0.0,1.0)
	return Color(relva,lama,pedra,1.0)

func criar_material_terreno()->ShaderMaterial:
	var sh = Shader.new()
	sh.code = """shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
uniform sampler2D tex_relva : source_color, hint_default_white, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_lama : source_color, hint_default_white, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_pedra : source_color, hint_default_white, filter_linear_mipmap, repeat_enable;
uniform vec3 tinta_relva : source_color = vec3(0.62, 0.58, 0.46);
uniform vec3 tinta_lama : source_color = vec3(0.78, 0.72, 0.66);
uniform vec3 tinta_pedra : source_color = vec3(0.7, 0.68, 0.72);
uniform vec3 tinta_rocha : source_color = vec3(0.5, 0.49, 0.5);
uniform float escala = 0.2;
uniform float geada = 0.0;
uniform float sangue = 0.0;
varying vec3 pos_mundo;
varying vec3 normal_mundo;

void vertex() {
	pos_mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	normal_mundo = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	vec2 uv = pos_mundo.xz * escala;
	vec3 relva = texture(tex_relva, uv).rgb * tinta_relva;
	vec3 lama = texture(tex_lama, uv * 0.85 + vec2(0.31, 0.17)).rgb * tinta_lama;
	vec3 pedra = texture(tex_pedra, uv * 1.15).rgb * tinta_pedra;
	vec3 w = max(COLOR.rgb, vec3(0.0));
	vec3 base = (relva * w.r + lama * w.g + pedra * w.b) / max(w.r + w.g + w.b, 0.001);
	float encosta = 1.0 - smoothstep(0.6, 0.86, normal_mundo.y);
	vec2 uv_lado = vec2(pos_mundo.x + pos_mundo.z, pos_mundo.y) * escala * 1.3;
	vec3 rocha = texture(tex_pedra, uv_lado).rgb * tinta_rocha;
	base = mix(base, rocha, encosta);
	float macro = texture(tex_lama, pos_mundo.xz * 0.011).r;
	base *= mix(0.78, 1.12, macro);
	base = mix(base, vec3(dot(base, vec3(0.33))) * vec3(0.92, 0.98, 1.06), geada * 0.4);
	base = mix(base, base * vec3(1.15, 0.7, 0.66), sangue * 0.35);
	ALBEDO = base;
	ROUGHNESS = 0.93;
}"""
	var mat = ShaderMaterial.new()
	mat.shader = sh
	mat.set_shader_parameter("tex_relva",carregar_textura("chao_grama_floresta"))
	mat.set_shader_parameter("tex_lama",carregar_textura("chao_lama_pedra"))
	mat.set_shader_parameter("tex_pedra",carregar_textura("chao_cidadela_gotica"))
	return mat

func definir_clima_terreno(geada:float,sangue:float):
	recursos.terreno.set_shader_parameter("geada",geada)
	recursos.terreno.set_shader_parameter("sangue",sangue)

func gerar_terreno():
	alturas_interno.resize(N_INTERNO*N_INTERNO)
	for j in N_INTERNO:
		for i in N_INTERNO:
			alturas_interno[j*N_INTERNO+i] = amostra(i*ESPACO_INTERNO-LIMITE_INTERNO,j*ESPACO_INTERNO-LIMITE_INTERNO)
	alturas_externo.resize(N_EXTERNO*N_EXTERNO)
	for j in N_EXTERNO:
		for i in N_EXTERNO:
			alturas_externo[j*N_EXTERNO+i] = amostra(i*ESPACO_EXTERNO-LIMITE_EXTERNO,j*ESPACO_EXTERNO-LIMITE_EXTERNO)
	# Blocos interiores: 4 x 4 blocos de 33 células (66 m).
	var celulas_interno = N_INTERNO-1
	var por_bloco = 33
	for bz in int(celulas_interno/por_bloco):
		for bx in int(celulas_interno/por_bloco):
			criar_bloco_terreno(alturas_interno,N_INTERNO,ESPACO_INTERNO,LIMITE_INTERNO,bx*por_bloco,bz*por_bloco,por_bloco,false,ALCANCE_TERRENO_INTERNO)
	# Blocos exteriores: 15 x 15 blocos de 10 células (60 m), saltando o interior e o que fica além do alcance.
	var por_bloco_externo = 10
	for bz in int((N_EXTERNO-1)/por_bloco_externo):
		for bx in int((N_EXTERNO-1)/por_bloco_externo):
			var x0 = bx*por_bloco_externo*ESPACO_EXTERNO-LIMITE_EXTERNO
			var z0 = bz*por_bloco_externo*ESPACO_EXTERNO-LIMITE_EXTERNO
			var tamanho = por_bloco_externo*ESPACO_EXTERNO
			var dentro = x0>=-LIMITE_INTERNO+ESPACO_EXTERNO and x0+tamanho<=LIMITE_INTERNO-ESPACO_EXTERNO and z0>=-LIMITE_INTERNO+ESPACO_EXTERNO and z0+tamanho<=LIMITE_INTERNO-ESPACO_EXTERNO
			var perto = minf(maxf(absf(x0),absf(x0+tamanho)),maxf(absf(z0),absf(z0+tamanho)))
			if dentro or perto>ALCANCE_TERRENO_MAXIMO:
				continue
			criar_bloco_terreno(alturas_externo,N_EXTERNO,ESPACO_EXTERNO,LIMITE_EXTERNO,bx*por_bloco_externo,bz*por_bloco_externo,por_bloco_externo,true,ALCANCE_TERRENO_EXTERNO)
	# Colisão suave: HeightMapShape3D interior (1 m) e exterior (3 m, rebaixado sob o interior).
	var externo = HeightMapShape3D.new()
	externo.map_width = 301
	externo.map_depth = 301
	var dados_externo = PackedFloat32Array()
	dados_externo.resize(301*301)
	for j in 301:
		var z = j*3.0-LIMITE_EXTERNO
		for i in 301:
			var x = i*3.0-LIMITE_EXTERNO
			var h = interpolar(alturas_externo,N_EXTERNO,ESPACO_EXTERNO,LIMITE_EXTERNO,x,z)
			if absf(x)<LIMITE_INTERNO-3 and absf(z)<LIMITE_INTERNO-3:
				h -= 2.0
			dados_externo[j*301+i] = h/3.0
	externo.map_data = dados_externo
	colisao(externo,Vector3.ZERO).scale = Vector3.ONE*3
	var lado_interno = int(LIMITE_INTERNO*2)+1
	var interno = HeightMapShape3D.new()
	interno.map_width = lado_interno
	interno.map_depth = lado_interno
	var dados_interno = PackedFloat32Array()
	dados_interno.resize(lado_interno*lado_interno)
	for j in lado_interno:
		for i in lado_interno:
			dados_interno[j*lado_interno+i] = interpolar(alturas_interno,N_INTERNO,ESPACO_INTERNO,LIMITE_INTERNO,i-LIMITE_INTERNO,j-LIMITE_INTERNO)
	interno.map_data = dados_interno
	colisao(interno,Vector3.ZERO)
	peca(Vector3(0,-36.65,0),Vector3(5000,1,5000),"161b18",2)

# Um bloco de malha contínua com normais suaves e pesos de mistura por vértice.
func criar_bloco_terreno(dados:PackedFloat32Array,lado:int,espaco:float,limite:float,i0:int,j0:int,celulas:int,exterior:bool,alcance:float):
	var st = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var vertices = celulas+1
	for dj in vertices:
		for di in vertices:
			var i = mini(i0+di,lado-1)
			var j = mini(j0+dj,lado-1)
			var x = i*espaco-limite
			var z = j*espaco-limite
			var h = dados[j*lado+i]
			if exterior and absf(x)<=LIMITE_INTERNO and absf(z)<=LIMITE_INTERNO:
				h -= 0.35
			var hx = dados[j*lado+mini(i+1,lado-1)]-dados[j*lado+maxi(i-1,0)]
			var hz = dados[mini(j+1,lado-1)*lado+i]-dados[maxi(j-1,0)*lado+i]
			st.set_normal(Vector3(-hx,2.0*espaco,-hz).normalized())
			st.set_color(pesos_solo(x,z))
			st.set_uv(Vector2(x,z))
			st.add_vertex(Vector3(x,h,z))
	for dj in celulas:
		for di in celulas:
			var cx = (i0+di+0.5)*espaco-limite
			var cz = (j0+dj+0.5)*espaco-limite
			if exterior and absf(cx)<LIMITE_INTERNO-espaco and absf(cz)<LIMITE_INTERNO-espaco:
				continue
			if exterior and maxf(absf(cx),absf(cz))>ALCANCE_TERRENO_MAXIMO:
				continue
			var a = dj*vertices+di
			var b = a+1
			var c = a+vertices
			var d = c+1
			# Mesma diagonal (b-c) da função interpolar(); ordem horária = face para cima.
			st.add_index(a)
			st.add_index(b)
			st.add_index(c)
			st.add_index(b)
			st.add_index(d)
			st.add_index(c)
	var malha = st.commit()
	if malha.get_surface_count()==0:
		return
	var mi = MeshInstance3D.new()
	mi.name = "Terreno_"+str(i0)+"_"+str(j0)
	mi.mesh = malha
	mi.material_override = recursos.terreno
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.visibility_range_end = alcance
	mi.visibility_range_end_margin = 10.0
	add_child(mi)

# Rocha orgânica (esfera achatada de poucos polígonos) em vez de cubos.
func malha_rocha()->ArrayMesh:
	var esfera = SphereMesh.new()
	esfera.radius = 0.5
	esfera.height = 1.0
	esfera.radial_segments = 7
	esfera.rings = 4
	var st = SurfaceTool.new()
	st.create_from(esfera,0)
	var malha = st.commit()
	var arrays = malha.surface_get_arrays(0)
	var vertices:PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	for k in vertices.size():
		var v = vertices[k]
		var deforma = 0.82+0.3*absf(sin(v.x*11.0+v.z*7.0+v.y*5.0))
		vertices[k] = Vector3(v.x*deforma,v.y*0.75*deforma,v.z*deforma)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	var resultado = ArrayMesh.new()
	resultado.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var st2 = SurfaceTool.new()
	st2.create_from(resultado,0)
	st2.generate_normals()
	return st2.commit()

# Procura a textura pelo nome do projeto ou pelos nomes originais do upload (IMG_*.jpeg).
func carregar_textura(nome:String)->Texture2D:
	if texturas_cache.has(nome):
		return texturas_cache[nome]
	var encontrada:Texture2D = null
	var nomes = [nome]
	nomes.append_array(ALIAS_TEXTURAS.get(nome,[]))
	for base in nomes:
		for extensao in [".png",".jpeg",".jpg",".webp"]:
			var caminho = "res://texturas/"+base+extensao
			if encontrada==null and ResourceLoader.exists(caminho):
				encontrada = textura_reduzida(caminho,LADO_MAXIMO_TEXTURA)
	texturas_cache[nome] = encontrada
	return encontrada

# Reduz texturas grandes não comprimidas em VRAM (2048 -> 1024 = 1/4 da memória), com mipmaps.
func textura_reduzida(caminho:String,lado_maximo:int)->Texture2D:
	var recurso = load(caminho)
	if not recurso is Texture2D:
		return null
	var tex:Texture2D = recurso
	if maxi(tex.get_width(),tex.get_height())<=lado_maximo:
		return tex
	var img = tex.get_image()
	if img==null or img.is_compressed():
		return tex
	var fator = float(lado_maximo)/float(maxi(tex.get_width(),tex.get_height()))
	img.resize(maxi(1,roundi(img.get_width()*fator)),maxi(1,roundi(img.get_height()*fator)),Image.INTERPOLATE_BILINEAR)
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)

# ---------------------------------------------------------------------------
# Utilidades de construção procedural (muralhas, portões, peças de apoio)
# ---------------------------------------------------------------------------

func colisao(forma:Shape3D,p:Vector3)->StaticBody3D:
	var corpo = StaticBody3D.new()
	var col = CollisionShape3D.new()
	col.shape = forma
	corpo.add_child(col)
	corpo.position = p
	add_child(corpo)
	return corpo

func caixa(p:Vector3,s:Vector3)->StaticBody3D:
	var f = BoxShape3D.new()
	f.size = s
	return colisao(f,p)

func chave(p:Vector3)->Vector2i:
	return Vector2i(floori(p.x/30),floori(p.z/30))

func cel(p:Vector3)->Vector2i:
	return Vector2i(floori(p.x),floori(p.z))

func peca(p:Vector3,s:Vector3,cor:String,lod:=1,giro:=0.0,tombo:=0.0,tipo:="bloco",variante:=0):
	var ch = chave(p)
	var k = Vector4i(ch.x,ch.y,lod,TIPOS_PECA.find(tipo))
	if not lotacao.has(k):
		lotacao[k] = []
	var b = Basis(Vector3.UP,giro)*Basis(Vector3.RIGHT,tombo)*Basis.from_scale(s)
	lotacao[k].append([Transform3D(b,p),Color(cor),variante])

func enviar():
	for k in lotacao:
		var lista:Array = lotacao[k]
		var m = MultiMesh.new()
		m.transform_format = MultiMesh.TRANSFORM_3D
		m.use_colors = true
		m.use_custom_data = true
		m.mesh = formas[TIPOS_PECA[k.w]]
		m.instance_count = lista.size()
		var mi = MultiMeshInstance3D.new()
		mi.multimesh = m
		for i in lista.size():
			var it:Array = lista[i]
			m.set_instance_transform(i,it[0])
			m.set_instance_color(i,it[1])
			m.set_instance_custom_data(i,Color(it[2],0,0))
			if k.w==2:
				var pos:Vector3 = it[0].origin
				arvores[cel(pos)] = [m,i,pe(pos)]
		var ch = Vector2i(k.x,k.y)
		if not grupos.has(ch):
			grupos[ch] = []
		grupos[ch].append([mi,k.z,k.w])
		mi.visible = k.z==2
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)
	lotacao.clear()

func bloquear(p:Vector3,s:Vector3):
	for z in range(floori(p.z-s.z*.5),ceili(p.z+s.z*.5)):
		for x in range(floori(p.x-s.x*.5),ceili(p.x+s.x*.5)):
			var c = Vector2i(x,z)
			if nav.is_in_boundsv(c):
				nav.set_point_solid(c)

func bloquear_rotacionado(p:Vector3,s:Vector3,giro:float):
	var c = absf(cos(giro))
	var si = absf(sin(giro))
	bloquear(p,Vector3(c*s.x+si*s.z,s.y,si*s.x+c*s.z))

func ocupado(x:float,z:float)->bool:
	for lote in lotes:
		if lote.has_point(Vector2(x,z)):
			return true
	return false

# ---------------------------------------------------------------------------
# Modelos .glb exclusivos (Hunyuan 3D): carga, materiais, colisão por AABB
# ---------------------------------------------------------------------------

func carregar_cena(nome:String)->PackedScene:
	if cenas.has(nome):
		return cenas[nome]
	var cena:PackedScene = null
	var nomes = [nome]
	nomes.append_array(ALIAS_MODELOS.get(nome,[]))
	for base in nomes:
		var caminho = "res://modelos/"+base+".glb"
		if cena==null and ResourceLoader.exists(caminho):
			var recurso = load(caminho)
			if recurso is PackedScene:
				cena = recurso
	cenas[nome] = cena
	return cena

func modelo_disponivel(nome:String)->bool:
	return carregar_cena(nome)!=null

func transform_relativo(no:Node,raiz:Node)->Transform3D:
	var t = Transform3D.IDENTITY
	var atual = no
	while atual and atual!=raiz:
		if atual is Node3D:
			t = (atual as Node3D).transform*t
		atual = atual.get_parent()
	return t

func malhas_do_modelo(modelo:Node)->Array:
	var lista = []
	if modelo is MeshInstance3D:
		lista.append(modelo)
	for filho in modelo.find_children("*","MeshInstance3D",true,false):
		lista.append(filho)
	return lista

func aabb_combinado(modelo:Node3D)->AABB:
	var total = AABB()
	var primeiro = true
	for mi:MeshInstance3D in malhas_do_modelo(modelo):
		if mi.mesh==null:
			continue
		var caixa_local = transform_relativo(mi,modelo)*mi.mesh.get_aabb()
		if primeiro:
			total = caixa_local
			primeiro = false
		else:
			total = total.merge(caixa_local)
	if primeiro:
		total = AABB(Vector3(-0.5,0,-0.5),Vector3.ONE)
	return total

func ajustar_material(mat:Material)->Material:
	# Os .glb do Hunyuan saem com specularColorFactor 2.0: força o acabamento úmido e sombrio.
	if not mat is BaseMaterial3D:
		return mat
	var id = mat.get_instance_id()
	if materiais_ajustados.has(id):
		return materiais_ajustados[id]
	var novo:BaseMaterial3D = mat.duplicate()
	novo.roughness = 0.92
	novo.metallic_specular = 0.08
	novo.metallic = 0.0
	novo.albedo_color = COR_MATERIAL_GLB
	novo.rim_enabled = false
	novo.clearcoat_enabled = false
	novo.set_meta("oakhaven_ajustado",true)
	materiais_ajustados[id] = novo
	materiais_ajustados[novo.get_instance_id()] = novo
	return novo

func preparar_malhas(modelo:Node3D,nome:String):
	var sombra = CATALOGO[nome].sombra
	for mi:MeshInstance3D in malhas_do_modelo(modelo):
		mi.visibility_range_end = float(CATALOGO[nome].get("alcance",ALCANCE_VISIBILIDADE))
		mi.visibility_range_end_margin = 4.0
		mi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_DISABLED
		if sombra:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		else:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.lod_bias = 0.75
		if mi.mesh==null:
			continue
		# O material ajustado vai para a malha partilhada (uma vez por recurso), não para cada instância.
		for s in mi.mesh.get_surface_count():
			var original = mi.mesh.surface_get_material(s)
			if original and not original.has_meta("oakhaven_ajustado"):
				mi.mesh.surface_set_material(s,ajustar_material(original))
			var sobreposto = mi.get_surface_override_material(s)
			if sobreposto and not sobreposto.has_meta("oakhaven_ajustado"):
				mi.set_surface_override_material(s,ajustar_material(sobreposto))

# Instancia um .glb assente na altura exata do terreno (y_superficie) ou numa altura forçada.
# Retorna null se o modelo não existe em res://modelos/ (o chamador usa a peça procedural).
func instanciar_modelo(nome:String,p:Vector3,giro:=0.0,largura:=0.0,altura_forcada:=INF)->Node3D:
	var cena = carregar_cena(nome)
	if cena==null:
		return null
	var instancia = cena.instantiate()
	if not instancia is Node3D:
		instancia.free()
		return null
	var modelo:Node3D = instancia
	var raiz = Node3D.new()
	raiz.name = nome.capitalize().replace(" ","")
	raiz.add_child(modelo)
	var caixa_local = aabb_combinado(modelo)
	var alvo = largura
	if alvo<=0.0:
		alvo = CATALOGO[nome].largura
	var maior = maxf(caixa_local.size.x,caixa_local.size.z)
	if maior<0.001:
		maior = 1.0
	var escala = alvo/maior
	var centro = caixa_local.get_center()
	modelo.scale = Vector3.ONE*escala
	modelo.position = Vector3(-centro.x*escala,-caixa_local.position.y*escala,-centro.z*escala)
	var tamanho = caixa_local.size*escala
	var y = altura_assentamento(p,tamanho,giro)
	if not is_inf(altura_forcada):
		y = altura_forcada
	raiz.position = Vector3(p.x,y,p.z)
	raiz.rotation.y = giro
	add_child(raiz)
	preparar_malhas(modelo,nome)
	raiz.set_meta("tamanho",tamanho)
	if CATALOGO[nome].colisao:
		var corpo = StaticBody3D.new()
		corpo.name = "Colisao"
		var col = CollisionShape3D.new()
		var forma = BoxShape3D.new()
		forma.size = tamanho
		col.shape = forma
		col.position = Vector3(0,tamanho.y*0.5,0)
		corpo.add_child(col)
		raiz.add_child(corpo)
		bloquear_rotacionado(raiz.position,tamanho,giro)
	var c = absf(cos(giro))
	var si = absf(sin(giro))
	var ex = c*tamanho.x+si*tamanho.z
	var ez = si*tamanho.x+c*tamanho.z
	lotes.append(Rect2(Vector2(p.x-ex*0.5,p.z-ez*0.5),Vector2(ex,ez)))
	modelos_usados[nome] = int(modelos_usados.get(nome,0))+1
	return raiz

# Altura de assentamento: a mais baixa entre o centro e os quatro cantos da pegada (ligeiramente
# enterrada), para nenhum canto do edifício ficar no ar em terreno irregular.
func altura_assentamento(p:Vector3,tamanho:Vector3,giro:float)->float:
	var menor = y_superficie(p.x,p.z)
	var meio = Vector3(tamanho.x*0.45,0,tamanho.z*0.45)
	for sx in [-1.0,1.0]:
		for sz in [-1.0,1.0]:
			var canto = Vector3(meio.x*sx,0,meio.z*sz).rotated(Vector3.UP,giro)
			menor = minf(menor,y_superficie(p.x+canto.x,p.z+canto.z))
	return menor-0.06

# ---------------------------------------------------------------------------
# Zonas de interação e luzes
# ---------------------------------------------------------------------------

func criar_zona(tipo:String,indice:int,p:Vector3,raio:float):
	var area = Area3D.new()
	area.name = "Zona_"+tipo+"_"+str(indice)
	area.position = p+Vector3.UP*1.4
	area.monitorable = false
	var col = CollisionShape3D.new()
	var cilindro = CylinderShape3D.new()
	cilindro.radius = raio
	cilindro.height = 3.2
	col.shape = cilindro
	area.add_child(col)
	add_child(area)
	area.body_entered.connect(_corpo_na_zona.bind(tipo,indice,true))
	area.body_exited.connect(_corpo_na_zona.bind(tipo,indice,false))
	if not interativos.has(tipo):
		interativos[tipo] = []
	interativos[tipo].append({"p":p,"raio":raio})

func _corpo_na_zona(body:Node,tipo:String,indice:int,dentro:bool):
	if body.is_in_group("vigia"):
		zona.emit(tipo,indice,dentro)

func luz(p:Vector3,cor:Color,alcance:float,energia:float,pulso:float,frequencia:float,tremula:bool,de_fogo:bool)->OmniLight3D:
	var l = OmniLight3D.new()
	l.position = p
	l.light_color = cor
	l.omni_range = alcance
	l.light_energy = energia
	l.shadow_enabled = false
	add_child(l)
	if de_fogo:
		luzes.append(l)
	else:
		luzes_extra.append(l)
	if pulso>0.0:
		luzes_pulsantes.append({"luz":l,"base":energia,"amp":pulso,"freq":frequencia,
			"fase":p.x*0.37+p.z*0.11,"tremula":tremula})
	return l

func pulsar(t:float):
	for item in luzes_pulsantes:
		var l:OmniLight3D = item.luz
		if not l.visible:
			continue
		var onda = sin(t*item.freq+item.fase)
		var tremor = 0.0
		if item.tremula:
			tremor = 0.5*sin(t*17.0+item.fase*3.1)+0.5*sin(t*31.0+item.fase)
		l.light_energy = item.base*(1.0+item.amp*onda+0.12*tremor)

# ---------------------------------------------------------------------------
# Construção do mapa
# ---------------------------------------------------------------------------

func giro_casa(x:float,z:float)->float:
	var giros = [0.0,PI*0.5,PI,-PI*0.5]
	return giros[posmod(int(absf(x)*3.0+absf(z)*7.0),4)]

func casa(p:Vector3,anel:int,giro:=0.0):
	var s = Vector3(5,3.3,6)
	if anel==1:
		s = Vector3(7,4.8,8)
	var lote = Rect2(Vector2(p.x-s.x/2-1,p.z-s.z/2-1),Vector2(s.x+2,s.z+2))
	for outro in lotes:
		if lote.intersects(outro):
			return
	if modelo_disponivel("casa_enxaimel"):
		var largura = 7.0
		if anel==1:
			largura = 9.0
		var modelo = instanciar_modelo("casa_enxaimel",p,giro,largura)
		var tamanho:Vector3 = modelo.get_meta("tamanho")
		var frente = Vector3.BACK.rotated(Vector3.UP,giro)
		casas[anel].append(pe(p+frente*(tamanho.z*0.5+0.85)))
		return
	lotes.append(lote)
	var z = s.z/2
	peca(p,Vector3(s.x+2,.14,s.z+2),"4a463e")
	peca(p+Vector3.UP*s.y/2,s,"5e5546")
	caixa(p+Vector3.UP*s.y/2,s)
	bloquear(p,s)
	for lado in [-1,1]:
		var t = .49
		peca(p+Vector3(0,s.y+z*tan(t)/2,lado*z/2),Vector3(s.x+.6,.25,(z+.38)/cos(t)),"3e2c27",1,0,lado*t,"telha")
		peca(p+Vector3(lado*(s.x/2-.15),s.y/2,z+.02),Vector3(.22,s.y,.16),"2e211b",0)
		peca(p+Vector3(lado*s.x*.31,1.7,z+.06),Vector3(.7,.85,.12),"c97a26",0)
	peca(p+Vector3(0,1.2,z+.08),Vector3(1.25,2.4,.16),"583d31",0)
	peca(p+Vector3(s.x*.29,s.y+1,0),Vector3(.7,2.1,.8),"433b35",1)
	peca(p+Vector3(-s.x*.3,2.65,z+.14),Vector3(.56,.85,.1),"9e1b1b",0)
	casas[anel].append(p+Vector3(0,0,z+.85))

func construir():
	var cidadela_modelada = modelo_disponivel("castelao") or modelo_disponivel("capela")
	for j in 3:
		var r:float = R[j]
		var h = 5.5+j*1.25
		for n:Vector3 in N:
			var p = pe(n*r)
			var l = Vector3(n.z,0,-n.x)
			var yaw = atan2(n.x,n.z)
			for lado in [-1,1]:
				var q = p+l*lado*(r+4)*.5+Vector3.UP*h/2
				var s = Vector3(r-4,h,1)
				peca(q,s,"3a383c",2,yaw,0.0,"pedra")
				if absf(n.x)>.5:
					s = Vector3(1,h,r-4)
				caixa(q,s)
				bloquear(q,s)
				peca(p+l*lado*4.8+Vector3.UP*h*.54,Vector3(1.6,h*1.08,2),"3a383c",2,yaw,0.0,"pedra")
			var folhas = []
			for lado in [-1,1]:
				var pivot = Node3D.new()
				add_child(pivot)
				pivot.position = p+l*lado*4
				pivot.rotation.y = yaw
				var folha = MeshInstance3D.new()
				folha.mesh = formas.bloco
				folha.material_override = formas.madeira
				folha.visibility_range_end = 75.0
				folha.position = Vector3(-lado*2,2.25,0)
				folha.scale = Vector3(4.04,4.5,.38)
				pivot.add_child(folha)
				folhas.append(pivot)
			var barra = Vector3(8,4.6,.55)
			if absf(n.x)>.5:
				barra = Vector3(.55,4.6,8)
			var barreira = MeshInstance3D.new()
			barreira.mesh = formas.bloco
			barreira.material_override = formas.madeira
			barreira.scale = Vector3(7.6,.45,.42)
			barreira.rotation.y = yaw
			barreira.position = p+n*.55+Vector3.UP*1.4
			add_child(barreira)
			barreira.hide()
			var corpo = caixa(p+Vector3.UP*2.3,barra)
			bloquear(p,barra)
			# Tochas presas por suportes de ferro à face exterior dos dois pilares do portão.
			var altura_tocha = h*0.6
			for lado in [-1,1]:
				tocha_parede(p+l*lado*4.8+n*1.0+Vector3.UP*altura_tocha,n,yaw)
			luz(p+n*1.35+Vector3.UP*(altura_tocha+0.55),Color("#ff9a3a"),8.0,1.15,0.2,4.5,true,true)
			portoes.append({"p":p,"n":n,"yaw":yaw,"folhas":folhas,"corpo":corpo,
				"a":0.0,"aberto":false,"trava":false,"extra":0,"barricada":barreira})
		if j==2:
			cidadela(cidadela_modelada)
		for lado in [-1,1]:
			if j==0:
				for v:Vector2 in [Vector2(16,99),Vector2(35,99),Vector2(55,-101),Vector2(86,24)]:
					casa(pe(Vector3(v.x*lado,0,v.y)),j,giro_casa(v.x*lado,v.y))
			elif j==1:
				for z in [-59,59]:
					casa(pe(Vector3(lado*33,0,z)),j,giro_casa(lado*33,z))
			elif not cidadela_modelada:
				for z in [-16,16]:
					casa(pe(Vector3(lado*16,0,z)),j)

	for j in [1,2]:
		escada_muralha(j)
	for horta in [Vector3(-72,0,85),Vector3(78,0,-85)]:
		for x in 4:
			peca(pe(horta)+Vector3(x*.5,.09,0),Vector3(.4,.15,2.4),"3a2c1f",0)
			for z in 4:
				peca(pe(horta)+Vector3(x*.5,.24,z*.56-.8),Vector3(.32,.28,.35),"3f4a2a",0)
	for i in 12:
		var a = TAU*i/12
		peca(Vector3(9+cos(a)*1.2,6.6,49+sin(a)*1.2),Vector3(.7,1.2,.45),"4e4c44",1,-a)
	peca(Vector3(9,6.45,49),Vector3(2,.2,2),"1f3b36")
	for inicio in [39,78]:
		for n:Vector3 in N:
			var yaw = atan2(n.x,n.z)
			for i in 36:
				var p = pe(n*(inicio+(i+.5)*.5))
				peca(p-Vector3.UP*.16,Vector3(12,.26,.5),"3a383c",1,yaw,0.0,"pedra")
			var pts = PackedVector3Array()
			for x in [-6,6]:
				for z in [inicio,inicio+18]:
					var y = obter_altura_terreno(0,z)
					for a in [y,-1.0]:
						pts.append(Vector3(x,a,z).rotated(Vector3.UP,yaw))
			var f = ConvexPolygonShape3D.new()
			f.points = pts
			colisao(f,Vector3.ZERO)
	for z in range(116,131):
		peca(Vector3(0,.025,z+.5),Vector3(10,.13,.98),"4b3628")
	caixa(Vector3(0,-.01,123.5),Vector3(10,.2,15))
	peca(Vector3(0,-1.6,123),Vector3(48,.18,12),"12332c")
	for p:Vector3 in ROCHA:
		peca(pe(p)+Vector3.UP*.4,Vector3(2.8,1.6,2.3),"4a4f48",1,0.0,0.0,"rocha")
	defesas_portao_principal()
	teleportes()
	altares_cinzas()
	forja()
	posto_medico()
	poco_vila()
	pinheiros()
	arena_teresa()
	rochas_dispersas()
	var lamp = pe(LAMPIAO)
	peca(lamp+Vector3.UP*1.4,Vector3(.22,2.8,.22),"2e211b",0)
	peca(lamp+Vector3(.3,2.72,0),Vector3(.7,.1,.1),"1e1a17",0)
	peca(lamp+Vector3(.58,2.45,0),Vector3(.3,.38,.3),"c97a26",0)
	caixa(lamp+Vector3.UP*1.4,Vector3(.3,2.8,.3))
	luz(lamp+Vector3(.58,2.45,0),Color("#ffaa33"),5.0,1.0,0.12,5.0,true,true)

# Tocha de parede: suporte de ferro preso à face, haste de madeira e chama (sem luz própria:
# a OmniLight3D fica no conjunto para poupar luzes no mobile).
func tocha_parede(face:Vector3,normal:Vector3,giro:float):
	peca(face+normal*0.18,Vector3(.1,.1,.36),"1e1a17",1,giro)
	peca(face+normal*0.34+Vector3.UP*0.16,Vector3(.11,.5,.11),"2e211b",1,giro)
	peca(face+normal*0.34+Vector3.UP*0.48,Vector3(.22,.24,.22),"e0761e",1,giro)

# Escadaria de pedra que sobe à muralha e desce do outro lado (x = 10, face sul do anel j):
# degraus de 25 cm com base até ao chão, patamar sobre a muralha e colisão em rampa suave (~32°).
func escada_muralha(j:int):
	var r:float = R[j]
	var x = 10.0
	var largura = 2.2
	var altura_muro = 5.5+j*1.25
	var y0 = obter_altura_terreno(x,r)
	var topo = y0+altura_muro+0.05
	var declive = 1.6
	peca(Vector3(x,topo-0.2,r),Vector3(largura,0.4,1.8),"3a383c",1,0.0,0.0,"pedra")
	caixa(Vector3(x,topo-0.2,r),Vector3(largura,0.4,1.8))
	for lado in [-1,1]:
		var comprimento = altura_muro*declive
		var chao = obter_altura_terreno(x,r+lado*comprimento)
		comprimento = maxf((topo-chao)*declive,2.0)
		chao = obter_altura_terreno(x,r+lado*comprimento)
		comprimento = maxf((topo-chao)*declive,2.0)
		var degraus = maxi(4,ceili((topo-chao)/0.25))
		var piso = (comprimento-0.9)/degraus
		for i in degraus:
			var d = 0.9+(i+0.5)*piso
			var altura_degrau = topo-(i+1)*(topo-chao)/degraus
			var solo = obter_altura_terreno(x,r+lado*d)-0.2
			var alto = maxf(altura_degrau-solo,0.12)
			peca(Vector3(x,solo+alto*0.5,r+lado*d),Vector3(largura,alto,piso+0.02),"3a383c",1,0.0,0.0,"pedra")
		var pts = PackedVector3Array()
		var fundo = minf(chao,y0)-1.5
		for xx in [x-largura*0.5,x+largura*0.5]:
			pts.append(Vector3(xx,topo,r+lado*0.9))
			pts.append(Vector3(xx,chao,r+lado*comprimento))
			pts.append(Vector3(xx,fundo,r+lado*0.9))
			pts.append(Vector3(xx,fundo,r+lado*comprimento))
		var forma = ConvexPolygonShape3D.new()
		forma.points = pts
		colisao(forma,Vector3.ZERO)
		escadas.append({"x":x,"r":r,"lado":lado,"comprimento":comprimento,"topo":topo,"chao":chao,"largura":largura})

# Altura da superfície das escadarias de muralha em (x, z), ou -INF fora delas (usada pelos NPC).
func altura_escada(x:float,z:float)->float:
	var resultado = -INF
	for e in escadas:
		if absf(x-e.x)>e.largura*0.5:
			continue
		var d = (z-e.r)*e.lado
		if absf(z-e.r)<=0.9:
			resultado = maxf(resultado,e.topo)
		elif d>0.9 and d<=e.comprimento:
			resultado = maxf(resultado,lerpf(e.topo,e.chao,(d-0.9)/(e.comprimento-0.9)))
	return resultado

# Setor 3: Castelão e Capela gótica no platô elevado (ou a torre procedural de reserva).
func cidadela(modelada:bool):
	if not modelada:
		peca(Vector3(0,21,-6),Vector3(9,16,9),"3a383c",2,0.0,0.0,"pedra")
		peca(Vector3(0,29,-6),Vector3(10,.9,10),"55544d",2)
		caixa(Vector3(0,21,-6),Vector3(9,16,9))
		bloquear(Vector3(0,21,-6),Vector3(9,16,9))
		lotes.append(Rect2(Vector2(-5,-11),Vector2(10,10)))
		return
	var castelo = instanciar_modelo("castelao",CASTELAO,0.0)
	if castelo:
		var t:Vector3 = castelo.get_meta("tamanho")
		var porta = pe(CASTELAO+Vector3(0,0,t.z*0.5+1.2))
		casas[2].append(porta)
		pontos_npc[2].append(porta+Vector3(2.5,0,0.6))
	else:
		peca(Vector3(0,21,-6),Vector3(9,16,9),"3a383c",2,0.0,0.0,"pedra")
		caixa(Vector3(0,21,-6),Vector3(9,16,9))
		bloquear(Vector3(0,21,-6),Vector3(9,16,9))
		casas[2].append(pe(Vector3(0,0,-0.6)))
	var capela_no = instanciar_modelo("capela",CAPELA,-PI*0.5)
	if capela_no:
		var tc:Vector3 = capela_no.get_meta("tamanho")
		var porta_capela = pe(CAPELA+Vector3(-(tc.z*0.5+1.0),0,0))
		casas[2].append(porta_capela)
		pontos_npc[2].append(porta_capela+Vector3(-1.5,0,2.0))
	else:
		casas[2].append(pe(Vector3(14,0,4)))

# Portão principal de ferro e pedra entre Setor 1 e Setor 2 (face sul do anel 2).
func defesas_portao_principal():
	var n:Vector3 = Vector3.BACK
	var p = pe(n*R[1])
	var l = Vector3(n.z,0,-n.x)
	var yaw = atan2(n.x,n.z)
	instanciar_modelo("portao_fortaleza",p,yaw)
	for lado in [-1,1]:
		instanciar_modelo("muralha",p+l*lado*11.0,yaw)
		var torre = instanciar_modelo("torre_vigia",p+l*lado*18.5,yaw)
		if torre:
			var t:Vector3 = torre.get_meta("tamanho")
			luz(torre.position+Vector3.UP*(t.y*0.85),Color("#ffaa33"),6.0,0.8,0.18,2.3,true,false)

func teleportes():
	var lista = ALTARES.duplicate()
	for i in lista.size():
		var p = pe(lista[i])
		construir_teleporte(p,i,INF)

func construir_teleporte(p:Vector3,indice:int,altura:float):
	var base = p
	if not is_inf(altura):
		base.y = altura
	var modelo = instanciar_modelo("teleporte",base,0.0,0.0,altura)
	var raio = 1.6
	if modelo:
		var t:Vector3 = modelo.get_meta("tamanho")
		raio = maxf(t.x,t.z)*0.5+0.6
	else:
		peca(base,Vector3(3,.25,3),"34474a",2)
		for lado in [-1,1]:
			peca(base+Vector3(lado*1.3,.85,0),Vector3(.45,1.7,.55),"3b5154",2)
		peca(base+Vector3(0,1.85,0),Vector3(3.05,.3,.6),"3d2a2c",2)
		peca(base+Vector3(0,.2,0),Vector3(1.6,.08,1.6),"7a1015",2)
	luz(base+Vector3.UP*1.6,COR_TELEPORTE,5.5,1.6,0.55,2.4,false,false)
	criar_zona("teleporte",indice,base,raio)

# Fogueira com espada cravada: descanso, salvamento e evolução da armadura do Vigia.
func altares_cinzas():
	for i in ALTARES_CINZAS.size():
		var p = pe(ALTARES_CINZAS[i])
		var modelo = instanciar_modelo("altar_cinzas",p,0.0)
		var raio = 2.2
		if modelo:
			var t:Vector3 = modelo.get_meta("tamanho")
			raio = maxf(t.x,t.z)*0.5+1.6
		else:
			peca(p+Vector3.UP*.25,Vector3(1.4,.5,1.4),"3a3330",0)
			peca(p+Vector3.UP*.62,Vector3(.75,.3,.75),"ff6a1a",0)
			peca(p+Vector3(0,1.25,0),Vector3(.12,1.4,.08),"b9b6ad",0,0.0,0.12)
			peca(p+Vector3(0,1.55,0),Vector3(.5,.08,.1),"6b5a3c",0,0.0,0.12)
			caixa(p+Vector3.UP*.4,Vector3(1.4,.8,1.4))
			bloquear(p,Vector3(1.4,1,1.4))
		luz(p+Vector3.UP*1.4,COR_BRASA,4.8,1.2,0.22,5.0,true,true)
		criar_zona("altar_cinzas",i,p,raio)

func forja():
	var p = pe(FORJA)
	var modelo = instanciar_modelo("forja",p,PI*0.5)
	var raio = 4.0
	if modelo:
		var t:Vector3 = modelo.get_meta("tamanho")
		raio = maxf(t.x,t.z)*0.5+2.2
	else:
		peca(p+Vector3.UP*.5,Vector3(1,1,1),"3d2c22",0)
		peca(p+Vector3.UP*1.1,Vector3(.65,.45,.65),"c97a26",0)
		peca(p+Vector3(1.1,1,0),Vector3(1.6,.45,.7),"444c52")
	luz(p+Vector3(0,2.2,0),COR_FORJA,7.0,1.8,0.35,3.2,true,true)
	criar_zona("forja",0,p,raio)

# Botica / Enfermaria da Peste: cura e antídotos.
func posto_medico():
	var p = pe(POSTO_MEDICO)
	var modelo = instanciar_modelo("posto_medico",p,PI*0.5)
	var raio = 3.6
	var frente = Vector3.BACK.rotated(Vector3.UP,PI*0.5)
	var distancia = 3.2
	if modelo:
		var t:Vector3 = modelo.get_meta("tamanho")
		raio = maxf(t.x,t.z)*0.5+2.2
		distancia = t.z*0.5+1.0
	else:
		var s = Vector3(4.5,3,4)
		peca(p+Vector3.UP*s.y/2,s,"463d36")
		peca(p+Vector3(0,s.y+.2,0),Vector3(5.1,.4,4.6),"3f332d")
		peca(p+Vector3(2.29,1.9,0),Vector3(.1,.9,.25),"b31212",0)
		peca(p+Vector3(2.29,1.9,0),Vector3(.1,.25,.9),"b31212",0)
		caixa(p+Vector3.UP*s.y/2,s)
		bloquear(p,s)
		lotes.append(Rect2(Vector2(p.x-s.x/2,p.z-s.z/2),Vector2(s.x,s.z)))
	luz(p+frente*distancia+Vector3.UP*2.0,Color("#c9d18a"),4.0,0.7,0.1,1.3,false,true)
	criar_zona("posto_medico",0,p,raio)
	pontos_npc[1].append(pe(p+frente*(distancia+0.6)))

# Poço de pedra contaminado no centro da Vila Baixa.
func poco_vila():
	var p = pe(POCO_VILA)
	var modelo = instanciar_modelo("poco_vila",p,0.0)
	var raio = 2.4
	if modelo:
		var t:Vector3 = modelo.get_meta("tamanho")
		raio = maxf(t.x,t.z)*0.5+1.6
	else:
		for i in 10:
			var a = TAU*i/10
			peca(p+Vector3(cos(a)*1.1,.45,sin(a)*1.1),Vector3(.55,.9,.4),"494a45",0,-a)
		peca(p+Vector3.UP*.3,Vector3(1.6,.1,1.6),"2f4a2c",0)
		for lado in [-1,1]:
			peca(p+Vector3(lado*1.15,1.3,0),Vector3(.18,2.6,.18),"5a4330",0)
		peca(p+Vector3(0,2.65,0),Vector3(2.8,.15,1.6),"3f3021",0,0.0,0.0,"telha")
		caixa(p+Vector3.UP*.5,Vector3(2.6,1,2.6))
		bloquear(p,Vector3(2.6,1,2.6))
		lotes.append(Rect2(Vector2(p.x-1.3,p.z-1.3),Vector2(2.6,2.6)))
	criar_zona("poco",0,p,raio)
	pontos_npc[0].append(pe(p+Vector3(1.8,0,1.8)))
	pontos_npc[0].append(pe(p+Vector3(-1.8,0,1.6)))

# Rochas orgânicas espalhadas na orla da floresta e nas encostas (visuais, agrupadas por bloco).
func rochas_dispersas():
	var rng = RandomNumberGenerator.new()
	rng.seed = 4413
	var colocadas = 0
	var tentativas = 0
	while colocadas<60 and tentativas<500:
		tentativas += 1
		var x = rng.randf_range(-200.0,200.0)
		var z = rng.randf_range(-200.0,200.0)
		var r = maxf(absf(x),absf(z))
		var tamanho = rng.randf_range(0.8,2.6)
		var giro = rng.randf_range(-PI,PI)
		if r<45.0 or minf(absf(x),absf(z))<9.0:
			continue
		if r<117.0 and rng.randf()>0.25:
			continue
		if ocupado(x,z):
			continue
		var p = pe(Vector3(x,0,z))
		peca(p+Vector3.UP*tamanho*0.22,Vector3(tamanho,tamanho*0.7,tamanho*0.85),"4a4f48",1,giro,0.0,"rocha")
		colocadas += 1

# Pinheiros mortos (apenas visuais, sem colisão) na orla da floresta externa.
func pinheiros():
	if not modelo_disponivel("pinheiro_morto"):
		return
	var rng = RandomNumberGenerator.new()
	rng.seed = 1349
	var colocados = 0
	var tentativas = 0
	while colocados<28 and tentativas<400:
		tentativas += 1
		var a = rng.randf_range(-PI,PI)
		var raio = rng.randf_range(124,165)
		var p = Vector3(cos(a)*raio,0,sin(a)*raio)
		if minf(absf(p.x),absf(p.z))<11:
			continue
		var c = cel(p)
		cortadas[c] = true
		var largura = rng.randf_range(4.2,6.8)
		instanciar_modelo("pinheiro_morto",p,rng.randf_range(-PI,PI),largura)
		colocados += 1

# Arena Secreta (evento do Dia 13: vampiro alado): plataforma suspensa acessível só pelos teleportes.
func arena_teresa():
	var lado = 34.0
	peca(ARENA-Vector3.UP*.5,Vector3(lado,1,lado),"3b3540",2)
	caixa(ARENA-Vector3.UP*.5,Vector3(lado,1,lado))
	for i in 4:
		var n:Vector3 = N[i]
		var l = Vector3(n.z,0,-n.x)
		var centro = ARENA+n*(lado*0.5)
		var s = Vector3(lado,4,1)
		if absf(n.x)>.5:
			s = Vector3(1,4,lado)
		peca(centro+Vector3.UP*.6,Vector3(s.x,1.2,s.z),"2a2630",2)
		caixa(centro+Vector3.UP*2,s)
		for k in [-1,1]:
			var coluna = centro+l*k*(lado*0.32)
			peca(coluna+Vector3.UP*2.5,Vector3(1,5,1),"2f2a33",2)
			peca(coluna+Vector3.UP*5.12,Vector3(.7,.24,.7),"1e1a17",2)
			peca(coluna+Vector3.UP*5.36,Vector3(.36,.3,.36),"5b74c9",2)
			luz(coluna+Vector3.UP*5.5,Color("#7a8fd6"),7.0,1.1,0.3,1.1,true,false)
	for i in 16:
		var a = TAU*i/16
		peca(ARENA+Vector3(cos(a)*9,.06,sin(a)*9),Vector3(1.8,.12,.5),"6b1018",2,-a)
	construir_teleporte(ARENA_SAIDA,3,ARENA_SAIDA.y)

# ---------------------------------------------------------------------------
# Relva seca com vento procedural (MultiMesh por bloco de 40 m, sem colisão)
# ---------------------------------------------------------------------------

func malha_tufo()->ArrayMesh:
	var st = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for giro in [0.0,PI*0.5]:
		var u = Vector3(cos(giro),0,sin(giro))*0.45
		var a = -u
		var b = u
		var c = u+Vector3.UP*0.7
		var d = -u+Vector3.UP*0.7
		for q in [[a,Vector2(0,1)],[c,Vector2(1,0)],[b,Vector2(1,1)],[a,Vector2(0,1)],[d,Vector2(0,0)],[c,Vector2(1,0)]]:
			st.set_normal(Vector3.UP)
			st.set_uv(q[1])
			st.add_vertex(q[0])
	return st.commit()

func criar_material_relva()->ShaderMaterial:
	var sh = Shader.new()
	sh.code = """shader_type spatial;
render_mode cull_disabled, diffuse_lambert, specular_disabled;
uniform float forca_vento = 0.35;
uniform float velocidade_vento = 1.6;
uniform vec3 cor_base : source_color = vec3(0.07, 0.065, 0.045);
uniform vec3 cor_ponta : source_color = vec3(0.34, 0.29, 0.18);
uniform float laminas = 5.0;

void vertex() {
	float alt = 1.0 - UV.y;
	vec3 mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float onda = sin(TIME * velocidade_vento + mundo.x * 0.35 + mundo.z * 0.21);
	onda += 0.45 * sin(TIME * velocidade_vento * 2.3 + mundo.x * 1.3 + mundo.z * 0.7);
	vec3 desloca = vec3(onda, 0.0, onda * 0.45) * forca_vento * alt * alt * 0.4;
	mat3 m = mat3(MODEL_MATRIX);
	float escala2 = max(dot(m[0], m[0]), 0.0001);
	VERTEX += (transpose(m) * desloca) / escala2;
}

void fragment() {
	float coluna = abs(fract(UV.x * laminas) - 0.5);
	if (coluna > 0.5 * UV.y) {
		discard;
	}
	ALBEDO = mix(cor_ponta, cor_base, UV.y) * COLOR.rgb;
	ROUGHNESS = 1.0;
}"""
	var mat = ShaderMaterial.new()
	mat.shader = sh
	return mat

# Tufos de relva seca: dados direto no buffer do MultiMesh, só perto da área jogável.
func gerar_relva():
	var tufo:ArrayMesh = recursos.formas.tufo
	var rng = RandomNumberGenerator.new()
	rng.seed = 7349
	var tamanho_bloco = 40.0
	var alcance = 140.0
	var blocos = int(alcance*2/tamanho_bloco)
	for bz in blocos:
		for bx in blocos:
			var origem = Vector2(-alcance+bx*tamanho_bloco,-alcance+bz*tamanho_bloco)
			var dados = PackedFloat32Array()
			for i in 70:
				var x = origem.x+rng.randf()*tamanho_bloco
				var z = origem.y+rng.randf()*tamanho_bloco
				var r = maxf(absf(x),absf(z))
				var giro = rng.randf_range(-PI,PI)
				var escala = rng.randf_range(0.7,1.45)
				var alto = escala*rng.randf_range(0.8,1.3)
				var tom = rng.randf_range(0.75,1.05)
				var verde = rng.randf_range(0.92,1.02)
				var descartar = rng.randf()
				if r<45.0:
					continue
				if minf(absf(x),absf(z))<7.5 and r<135.0:
					continue
				if r<117.0 and descartar>0.35:
					continue
				if ocupado(x,z):
					continue
				var topo = y_superficie(x,z)
				if topo<-30.0:
					continue
				var c = cos(giro)*escala
				var si = sin(giro)*escala
				dados.append_array([c,0.0,si,x, 0.0,alto,0.0,topo, -si,0.0,c,z, tom,tom*verde,tom*0.9,1.0])
			if dados.is_empty():
				continue
			var mm = MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.use_colors = true
			mm.mesh = tufo
			mm.instance_count = int(dados.size()/16)
			mm.buffer = dados
			var mmi = MultiMeshInstance3D.new()
			mmi.multimesh = mm
			mmi.material_override = relva_material
			mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			mmi.visibility_range_end = ALCANCE_RELVA
			mmi.visibility_range_end_margin = 5.0
			add_child(mmi)

func definir_vento(forca:float):
	relva_material.set_shader_parameter("forca_vento",forca)
	relva_material.set_shader_parameter("velocidade_vento",1.2+forca*1.6)
	clima.set_shader_parameter("forca_vento",forca)

# ---------------------------------------------------------------------------
# Floresta procedural (árvores billboard que podem ser cortadas)
# ---------------------------------------------------------------------------

func floresta(ch:Vector2i):
	florestas[ch] = true
	var rng = RandomNumberGenerator.new()
	rng.seed = hash(Vector3i(ch.x,ch.y,1349))
	var usados = {}
	for i in 37:
		var p = Vector3(ch.x*30+rng.randf_range(.5,29.5),0,ch.y*30+rng.randf_range(.5,29.5))
		var r = maxf(absf(p.x),absf(p.z))
		if r<121 or r>357 or minf(absf(p.x),absf(p.z))<7 or ruido.get_noise_2d(p.x+420,p.z-190)>.28:
			continue
		var tipo = rng.randi_range(1,3)
		var h = rng.randf_range(5,8.4)
		if tipo==3:
			h = 2.1
		var c = cel(p)
		if cortadas.has(c) or usados.has(c):
			continue
		usados[c] = true
		p = pe(Vector3(c.x+.5,0,c.y+.5))
		peca(p+Vector3.UP*h/2,Vector3(h*.65,h,1),"ffffff",1,0,0,"mata",tipo)
	enviar()

func atualizar(p:Vector3,cam:Camera3D):
	camera_stream = cam
	var atual = chave(p)
	ativos.clear()
	fila.clear()
	for z in range(-3,4):
		for x in range(-3,4):
			var ch = atual+Vector2i(x,z)
			var d = (Vector2(ch*30)+Vector2(15,15)-Vector2(p.x,p.z)).abs()-Vector2(15,15)
			var dist = d.max(Vector2.ZERO).length()
			if dist<=75:
				ativos[ch] = int(dist>32)
				if not florestas.has(ch):
					fila.append(ch)
	for ch:Vector2i in florestas.keys():
		if (ch-atual).abs().length_squared()>36:
			florestas.erase(ch)
			for item in grupos.get(ch,[]).duplicate():
				if item[2]==2:
					var m:MultiMesh = item[0].multimesh
					for i in m.instance_count:
						arvores.erase(cel(m.get_instance_transform(i).origin))
					item[0].queue_free()
					grupos[ch].erase(item)
			if grupos.get(ch,[]).is_empty():
				grupos.erase(ch)
	for ch in grupos:
		visao(ch)
	for l in luzes:
		l.visible = l.position.distance_squared_to(p)<=1024
	for l in luzes_extra:
		l.visible = l.position.distance_squared_to(p)<=1600
	for i in range(setor*4,12):
		var g = portoes[i]
		var perto = g.p.distance_squared_to(p)<=75*75
		g.barricada.visible = perto and g.extra>0
		for folha in g.folhas:
			folha.visible = perto
	set_process(not fila.is_empty())

func visao(ch:Vector2i):
	var cam = camera_stream
	var v = Vector2(ch*30)+Vector2(15,15)-Vector2(cam.position.x,cam.position.z)
	var frente = Vector2(-cam.global_basis.z.x,-cam.global_basis.z.z).normalized()
	var mostra = v.length()<22 or frente.dot(v.normalized())>=-.25
	var lod = ativos.get(ch,2)
	for item in grupos.get(ch,[]):
		var mi:MultiMeshInstance3D = item[0]
		mi.visible = item[1]==2 or (lod<2 and item[1]>=lod and mostra)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if lod==0 and mostra:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON

func _process(_delta):
	var inicio = Time.get_ticks_usec()
	while not fila.is_empty() and Time.get_ticks_usec()-inicio<1500:
		var ch = fila.pop_back()
		floresta(ch)
		visao(ch)
	set_process(not fila.is_empty())

func colher(p:Vector3)->int:
	for z in range(-2,3):
		for x in range(-2,3):
			var c = cel(p)+Vector2i(x,z)
			if arvores.has(c) and arvores[c][2].distance_to(p)<2.5:
				var a:Array = arvores[c]
				a[0].set_instance_transform(a[1],Transform3D(Basis.from_scale(Vector3.ONE*.001),a[2]-Vector3.UP*60))
				cortadas[c] = true
				arvores.erase(c)
				return 1
	for q:Vector3 in ROCHA:
		if pe(q).distance_to(p)<3:
			return 2
	return 0

func livre(p:Vector3)->bool:
	return maxf(absf(p.x),absf(p.z))<359 and not arvores.has(cel(p))

func caminho(p:Vector3,q:Vector3)->PackedVector2Array:
	if nav.is_in_boundsv(cel(p)) and nav.is_in_boundsv(cel(q)):
		return nav.get_point_path(cel(p),cel(q))
	return PackedVector2Array()

func romper():
	for i in range(setor*4,setor*4+4):
		var g = portoes[i]
		g.corpo.collision_layer = 0
		g.barricada.hide()
		g.extra = 0
		for f in g.folhas:
			f.hide()
		var l = Vector3(g.n.z,0,-g.n.x)
		for x in range(-4,4):
			for z in [-.56,0,.56]:
				nav.set_point_solid(cel(g.p+l*(x+.5)+g.n*z),false)
	setor += 1

func mover_portoes(p:Vector3,inimigos:Array,dt:float):
	for i in range(setor*4,12):
		var g = portoes[i]
		var perto = p.distance_squared_to(g.p)<64
		var perigo = false
		if perto:
			for e in inimigos:
				if e.pv>0 and e.p.distance_squared_to(g.p)<42.25:
					perigo = true
					break
		if perigo and not g.trava:
			trava.emit()
		g.trava = perigo
		var abrir = perto and not perigo
		if g.aberto!=abrir:
			g.aberto = abrir
			som.emit("rangido")
		var alvo = 0.0
		if abrir:
			alvo = PI*.5
		if g.a==alvo:
			continue
		g.a = lerp_angle(g.a,alvo,1-exp(-8*dt))
		if absf(g.a-alvo)<.008:
			g.a = alvo
			if not abrir and p.distance_to(g.p)<16:
				som.emit("batida")
		for k in 2:
			g.folhas[k].rotation.y = g.yaw+(2*k-1)*g.a
		g.corpo.collision_layer = int(g.a<1.35 or perigo)
