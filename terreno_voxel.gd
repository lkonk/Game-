extends Node3D
## Terreno de Oakhaven. Mantenha este nó na origem e com escala unitária.
## Uma célula mede um metro. A semente controla relevo, cores e vegetação.
@export var semente: int = 1349

const LADO := 54
const MEIO := 27.0
const DEGRAU := 0.25
const FUNDO := -1.4
const CABANAS := [Vector2(-14,8),Vector2(14,8),Vector2(-13,-7),Vector2(13,-7),Vector2(-7,14),Vector2(7,14),Vector2(-7,-14),Vector2(7,-14),Vector2(-7,-7),Vector2(7,-7)]
const TOCHAS := [Vector2(-3,15),Vector2(3,8)]
const RAIOS := [17.5,10.5,4.5]
const NOMES := ["Externa","Praça","Cidadela"]
const FRENTES := [Vector3.FORWARD,Vector3.RIGHT,Vector3.BACK,Vector3.LEFT]
const PEDREIRAS := [Vector2(-5.5,22.5),Vector2(5.5,-19.5),Vector2(19.5,5.5),Vector2(-19.5,-5.5)]
var setor := 0
var integridade := PackedInt32Array([110,145,185])
var maxima := PackedInt32Array([110,145,185])
var reforcos := PackedInt32Array([0,0,0])
var portoes: Array[Dictionary] = []
var pedreiras: Dictionary = {}
var ruas := AStarGrid2D.new()
const SEM_CELULA := Vector2i(-1,-1)
var arvores: Dictionary = {}
var multis: Dictionary = {}
var pecas_do_grupo: Array = []
var registrando := false
var nevoa := ShaderMaterial.new()

var niveis := PackedInt32Array()
var bloqueio := PackedByteArray()
var ruido := FastNoiseLite.new()
var sorte := RandomNumberGenerator.new()
var corpo := StaticBody3D.new()
var malhas: Dictionary = {}
var lotes: Dictionary = {}
var texturas: Dictionary = {}
var luzes: Array[OmniLight3D] = []

func _ready() -> void:
	sorte.seed = semente
	ruido.seed = semente
	ruido.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	ruido.frequency = 0.092
	ruido.fractal_octaves = 3
	niveis.resize(LADO * LADO)
	bloqueio.resize(LADO * LADO)
	corpo.name = "ColisaoDoTerreno"
	add_child(corpo)
	_preparar_malhas()
	for z in LADO:
		for x in LADO:
			_gerar_celula(Vector2i(x,z))
	_criar_tochas()
	_criar_casas()
	_decorar_distritos()
	_colisao()
	_erguer_muros()
	_enviar_lotes()
	for g in portoes:
		for ref in g.barricada:
			_esconder(ref)
		for ref in g.cintas:
			_esconder(ref)
	_iniciar_ruas()
	_nevoa_da_mata()

func _material(cor: Color, cores_por_instancia := true) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = cor
	mat.vertex_color_use_as_albedo = cores_por_instancia
	mat.roughness = 0.91
	return mat

func _preparar_malhas() -> void:
	# A cor varia por instância. Cada tipo reutiliza a mesma malha e material.
	var cubo := BoxMesh.new()
	cubo.material = _material(Color.WHITE)
	malhas["cubo"] = cubo
	for tipo in ["grama", "pedra", "madeira", "agua", "tecido"]:
		texturas[tipo] = _textura(tipo)
	for tipo in ["grama", "pedra", "madeira", "tecido"]:
		var bloco := BoxMesh.new()
		var mat := _material(Color.WHITE)
		mat.albedo_texture = texturas[tipo]
		mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		bloco.material = mat
		malhas[tipo] = bloco
	var cone := CylinderMesh.new()
	cone.radial_segments = 7
	cone.rings = 1
	cone.top_radius = 0.0
	cone.bottom_radius = 0.5
	cone.height = 1.0
	cone.material = cubo.material
	malhas["cone"] = cone
	var pedra := SphereMesh.new()
	pedra.radial_segments = 6
	pedra.rings = 2
	pedra.radius = 0.5
	pedra.height = 1.0
	pedra.material = cubo.material
	malhas["rocha"] = pedra
	# Água só na superfície: o fundo desenhado sob ela continua visível.
	var agua := PlaneMesh.new()
	agua.size = Vector2.ONE
	var reflexo := _material(Color("#1d6f5fd9"), false)
	reflexo.albedo_texture = texturas["agua"]
	reflexo.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	reflexo.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	reflexo.roughness = 0.19
	reflexo.metallic_specular = 0.88
	agua.material = reflexo
	malhas["agua"] = agua
	var vidro := BoxMesh.new()
	var ambar := _material(Color("#ffaa33"), false)
	ambar.emission_enabled = true
	ambar.emission = Color("#ffaa33")
	ambar.emission_energy_multiplier = 1.15
	vidro.material = ambar
	malhas["vidro"] = vidro

func _instancia(tipo: String, pos: Vector3, tamanho: Vector3, cor: Color, giro := 0.0, inclinacao := 0.0) -> void:
	# Quatro setores permitem descartar grupos fora da câmera isométrica.
	var chave := "%s_%d_%d" % [tipo, int(pos.x >= 0), int(pos.z >= 0)]
	if not lotes.has(chave):
		lotes[chave] = {"tipo":tipo, "poses":[], "cores":[]}
	var base := Basis(Vector3.UP, giro) * Basis(Vector3.RIGHT, inclinacao) * Basis.from_scale(tamanho)
	if registrando:
		pecas_do_grupo.append([chave, lotes[chave].poses.size(), Transform3D(base,pos)])
	lotes[chave].poses.append(Transform3D(base,pos))
	lotes[chave].cores.append(cor)

func _enviar_lotes() -> void:
	for chave in lotes:
		var lote: Dictionary = lotes[chave]
		var multi := MultiMesh.new()
		multi.transform_format = MultiMesh.TRANSFORM_3D
		multi.use_colors = true
		multi.mesh = malhas[lote.tipo]
		multi.instance_count = lote.poses.size()
		for i in multi.instance_count:
			multi.set_instance_transform(i,lote.poses[i])
			multi.set_instance_color(i,lote.cores[i])
		var grupo := MultiMeshInstance3D.new()
		grupo.name = chave
		grupo.multimesh = multi
		multis[chave] = multi
		if lote.tipo == "agua":
			grupo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(grupo)
	lotes.clear()

func _indice(c: Vector2i) -> int:
	return c.y * LADO + c.x

func _dentro(c: Vector2i) -> bool:
	return c.x >= 0 and c.x < LADO and c.y >= 0 and c.y < LADO

func celula(p: Vector3) -> Vector2i:
	return Vector2i(floori(p.x+MEIO), floori(p.z+MEIO))

func _xz(c: Vector2i) -> Vector2:
	return Vector2(c) + Vector2.ONE * (0.5-MEIO)

func _gerar_celula(c: Vector2i) -> void:
	var p := _xz(c)
	var borda := maxf(absf(p.x),absf(p.y))
	var n := ruido.get_noise_2d(p.x,p.y)
	var nivel := 2
	var rua := minf(absf(p.x),absf(p.y)) <= 2.5
	var ponte := p.y > 18.0 and p.y < 22.0 and absf(p.x)<2.0
	var rio := p.y > 18.0 and p.y < 22.0 and absf(p.x)<13.0
	if borda < 7.5:
		nivel += clampi(roundi(7.5-borda),0,5)
	elif borda > 18.5 and not rua:
		nivel = clampi(roundi(3+n*4),1,6)
	if rio and not ponte:
		nivel = -1
	var i := _indice(c)
	niveis[i] = nivel
	var y := nivel*DEGRAU
	var cor := Color("#405642").lerp(Color("#667050"),clampf(0.4+n,0,1))
	var superficie := "grama"
	if borda < 5.0 or (borda<18.5 and rua) or (borda<10 and p.y>5 and absf(p.x)<6):
		superficie = "pedra"
		cor = Color("#888479")
	if ponte:
		superficie = "madeira"
		cor = Color("#957453")
	if rio:
		_instancia("agua",Vector3(p.x,0.06,p.y),Vector3.ONE,Color.WHITE)
	if nivel < 0:
		bloqueio[i] = 1
		cor = Color("#3c5149")
	if c.x == 0 or c.y == 0 or c.x == LADO-1 or c.y == LADO-1:
		bloqueio[i] = 1
	var altura := y-FUNDO
	if not ponte:
		_instancia(superficie,Vector3(p.x,FUNDO+altura*0.5,p.y),Vector3(1,altura,1),cor.darkened(sorte.randf_range(0,0.09)))
	else:
		_instancia("madeira",Vector3(p.x,y-0.10,p.y),Vector3(1,0.2,0.97),cor)
	for casa: Vector2 in CABANAS:
		if absf(p.x-casa.x)<=1.75 and absf(p.y-casa.y)<=1.3:
			bloqueio[i]=1
	if borda > 18 and not rua and not rio and bloqueio[i]==0:
		for mina: Vector2 in PEDREIRAS:
			if p.distance_squared_to(mina) < 5:
				return
		var v := Vector3(p.x,y,p.y)
		var escolha := sorte.randf()
		if escolha < 0.15:
			_pinheiro(v)
			bloqueio[i] = 1
		elif escolha < 0.21:
			_instancia("rocha",v+Vector3.UP*0.15,Vector3(0.62,0.44,0.48),Color("#788075"))
		elif escolha < 0.56:
			_instancia("cone",v+Vector3.UP*0.15,Vector3(0.22,0.30,0.22),Color("#657546"))

func _pinheiro(p: Vector3) -> void:
	registrando = true
	pecas_do_grupo = []
	var h := sorte.randf_range(3.3,5.2)
	_instancia("madeira",p+Vector3.UP*h*0.28,Vector3(0.38,h*0.56,0.38),Color("#42372c"))
	var giro := sorte.randf()*TAU
	for andar in 3:
		var largura := h*(0.54-andar*0.11)
		var cor := Color("#203a33").lightened(andar*0.043)
		_instancia("cone",p+Vector3.UP*h*(0.49+andar*0.165),Vector3(largura,h*0.47,largura),cor,giro+andar*0.21)

	registrando = false
	var tronco := _barreira(p, Vector3(0.7, 2.5, 0.7))
	arvores[celula(p)] = {"pecas": pecas_do_grupo, "corpo": tronco, "pos": p}

func _criar_tochas() -> void:
	for ponto in TOCHAS:
		var p := Vector3(ponto.x,2*DEGRAU,ponto.y)
		bloqueio[_indice(celula(p))] = 1
		_instancia("cubo",p+Vector3.UP*0.63,Vector3(0.18,1.26,0.18),Color("#514033"))
		_instancia("rocha",p+Vector3.UP*1.3,Vector3(0.37,0.26,0.37),Color("#363b39"))
		_instancia("vidro",p+Vector3.UP*1.54,Vector3(0.24,0.40,0.24),Color.WHITE)
		_instancia("cone",p+Vector3.UP*1.81,Vector3(0.43,0.22,0.43),Color("#403932"))
		_luz_da_vila(p + Vector3.UP*1.7)

	var centro := Vector3(-3, 2*DEGRAU, 7.8)
	for i in 8:
		var a := TAU*i/8
		_instancia("rocha", centro+Vector3(cos(a)*0.49, 0.12, sin(a)*0.49), Vector3(0.35,0.27,0.33), Color("#858177"))
	_instancia("madeira", centro+Vector3.UP*0.12, Vector3(0.79,0.21,0.24), Color("#664632"), 0.52)
	_instancia("cone", centro+Vector3.UP*0.48, Vector3(0.52,0.9,0.52), Color("#ffad47"))
	_luz_da_vila(centro + Vector3.UP*1.05)

func _luz_da_vila(p: Vector3) -> void:
	var luz := OmniLight3D.new()
	luz.position = p
	luz.light_color = Color("#ffaa33")
	luz.omni_range = 4.5
	luz.shadow_enabled = false
	add_child(luz)
	luzes.append(luz)

func iluminar_tochas(t: float, noite: bool) -> void:
	var intensidade := 1.2
	if noite:
		intensidade = 2.8
	for i in luzes.size():
		luzes[i].light_energy = intensidade + 0.14*sin(8.3*t+i) + 0.07*sin(13.7*t)

func _colisao() -> void:
	# HeightMapShape3D conecta os centros dos blocos: a cápsula sobe uma rampa
	# curta debaixo de cada degrau visual, sem precisar saltar.
	var alturas := PackedFloat32Array()
	alturas.resize(LADO*LADO)
	for i in alturas.size():
		alturas[i] = maxf(niveis[i]*DEGRAU,0.0)
	var mapa := HeightMapShape3D.new()
	mapa.map_width = LADO
	mapa.map_depth = LADO
	mapa.map_data = alturas
	var piso := CollisionShape3D.new()
	piso.shape = mapa
	corpo.add_child(piso)

# Água, casas e rochas usam a grade existente, sem corpos físicos adicionais.
func livre(p: Vector3) -> bool:
	var c := celula(p)
	return _dentro(c) and bloqueio[_indice(c)] == 0

func perto_de_luz(p: Vector3) -> bool:
	for luz in luzes:
		var d := Vector2(luz.position.x-p.x, luz.position.z-p.z)
		if d.length_squared() <= 4.5 * 4.5:
			return true
	return false

func altura_em(p: Vector3) -> float:
	# Interpolação entre centros para posicionar os inimigos sobre o relevo.
	var u := clampf(p.x+MEIO-0.5,0,LADO-1.001)
	var v := clampf(p.z+MEIO-0.5,0,LADO-1.001)
	var i := floori(v)*LADO + floori(u)
	return DEGRAU*lerpf(lerpf(niveis[i],niveis[i+1],fposmod(u,1)),lerpf(niveis[i+LADO],niveis[i+LADO+1],fposmod(u,1)),fposmod(v,1))

func _iniciar_ruas() -> void:
	ruas.region = Rect2i(0,0,LADO,LADO)
	ruas.cell_size = Vector2.ONE
	ruas.offset = Vector2.ONE*(0.5-MEIO)
	ruas.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_NEVER
	ruas.update()
	for z in LADO:
		for x in LADO:
			if bloqueio[z*LADO+x] != 0:
				ruas.set_point_solid(Vector2i(x,z))

func _ocupacao(c: Vector2i, fechado: bool) -> void:
	bloqueio[_indice(c)] = int(fechado)
	ruas.set_point_solid(c,fechado)

func caminho(p: Vector3, fim: Vector3) -> PackedVector2Array:
	if not livre(p) or not livre(fim):
		return PackedVector2Array()
	return ruas.get_point_path(celula(p),celula(fim))

func empurrar(origem: Vector3, passo: Vector3) -> Vector3:
	# Passos curtos evitam que o golpe atravesse a quina de um bloco.
	var pos := origem
	for i in 5:
		var tentativa := pos+passo/5.0
		var c := celula(tentativa)
		if not _dentro(c) or bloqueio[_indice(c)] != 0 or absi(niveis[_indice(c)]-niveis[_indice(celula(pos))])>2:
			break
		pos = tentativa
	pos.y = altura_em(pos)
	return pos

# A textura é gerada uma vez por material. O MultiMesh mantém as variações de cor.
func _textura(tipo: String) -> ImageTexture:
	var img := Image.create(16, 16, false, Image.FORMAT_RGBA8)
	for y in 16:
		for x in 16:
			var v := sorte.randf_range(0.79, 1.0)
			match tipo:
				"pedra":
					if y % 8 == 0 or (x + 4 * floori(y / 8.0)) % 8 == 0:
						v *= 0.72
				"madeira":
					if x % 5 == 0 or (x == 8 and y > 5 and y < 12):
						v *= 0.58
				"tecido":
					v = 0.79 + 0.16 * sin(x * 0.75)
					if y % 4 == 0:
						v *= 0.90
				"agua":
					v = 0.78 + 0.17 * sin(y * 1.8 + sin(x * 0.55))
				"grama":
					if (x * 7 + y * 13) % 17 < 2:
						v *= 0.68
			img.set_pixel(x, y, Color(v, v, v))
	return ImageTexture.create_from_image(img)

func _criar_casas() -> void:
	# As cabanas da cena são os pontos de implantação. Os volumes entram em lotes.
	for i in CABANAS.size():
		var antiga := get_node_or_null("../Cabana%d" % (i+1)) as Node3D
		if antiga:
			antiga.hide()
		var pos: Vector2 = CABANAS[i]
		var p := Vector3(pos.x, 2.0*DEGRAU, pos.y)
		_instancia("madeira",p+Vector3.UP,Vector3(3.45,2,2.5),Color("#b5a083"))
		for x in [-1.60,0.0,1.60]:
			_instancia("madeira",p+Vector3(x,1.0,1.27),Vector3(0.14,2.0,0.12),Color("#594432"))
		_instancia("madeira",p+Vector3(0,1.85,1.27),Vector3(3.45,0.16,0.13),Color("#594432"))
		for lado: int in [-1,1]:
			_instancia("madeira",p+Vector3(lado*0.8,0.98,1.27),Vector3(0.13,2.17,0.13),Color("#634a37"),PI/2,lado*0.68)
		for sentido in [-1,1]:
			var tamanho := Vector3(3.95,0.20,1.78)
			var telha := p+Vector3(0,2.36,sentido*0.69)
			_instancia("madeira",telha,tamanho,Color("#514947"),0.0,sentido*0.56)
		_instancia("madeira",p+Vector3(0.3,0.72,1.28),Vector3(0.70,1.44,0.10),Color("#48382d"))
		var janela := p+Vector3(-0.78,1.23,1.30)
		_instancia("vidro",janela,Vector3(0.56,0.47,0.09),Color.WHITE)
		_instancia("madeira",janela+Vector3.BACK*0.06,Vector3(0.05,0.49,0.04),Color("#42362d"))
		_instancia("tecido",p+Vector3(1.18,1.25,1.34),Vector3(0.48,1.08,0.07),Color("#9e1b1b"))
		_instancia("madeira",p+Vector3(1.18,1.82,1.35),Vector3(0.61,0.07,0.08),Color("#a4865a"))
		if i < 2:
			_luz_da_vila(janela+Vector3.BACK*0.4)

func _barreira(pe: Vector3, tamanho: Vector3) -> StaticBody3D:
	var corpo_local := StaticBody3D.new()
	corpo_local.position = pe
	var caixa := BoxShape3D.new()
	caixa.size = tamanho
	var colisao := CollisionShape3D.new()
	colisao.shape = caixa
	colisao.position.y = tamanho.y * 0.5
	corpo_local.add_child(colisao)
	add_child(corpo_local)
	return corpo_local

# As muralhas permanecem de pé nas laterais. As quatro folhas do setor
# compartilham a integridade da linha e abrem brechas quando ela cai.
func _erguer_muros() -> void:
	for anel in RAIOS.size():
		var raio: float = RAIOS[anel]
		var altura := 2.25+anel*0.35
		for face in 4:
			var n: Vector3 = FRENTES[face]
			var lateral := Vector3(n.z,0,-n.x)
			var centro := n*raio
			centro.y = altura_em(centro)
			var giro := atan2(n.x,n.z)
			for lado: int in [-1,1]:
				var largura := raio-1.5
				var meio := centro+lateral*lado*(2.0+largura/2.0)
				var tam := Vector3(largura,altura,0.9)
				# A Vila Baixa tem andaimes de madeira; o bastião usa contrafortes de cantaria.
				if anel==0:
					_instancia("madeira",meio+n*0.53+Vector3.UP*1.38,Vector3(largura,0.21,0.18),Color("#765638"),giro)
				elif anel==2:
					_instancia("pedra",meio+Vector3.UP*0.28,Vector3(largura,0.56,1.26),Color("#5c6369"),giro)
				_instancia("pedra",meio+Vector3.UP*altura/2,tam,Color("#72766f"),giro)
				_instancia("pedra",meio+Vector3.UP*altura,Vector3(largura,0.2,1.08),Color("#949587"),giro)
				var dimensoes := tam
				if absf(n.x)>0.5:
					dimensoes = Vector3(tam.z,tam.y,tam.x)
				_barreira(meio,dimensoes)
				for k in range(2,ceili(raio)):
					var pe := centro + lateral*lado*(k+0.5)
					bloqueio[_indice(celula(pe))]=1
					if k%2 == 0:
						_instancia("pedra",pe+Vector3.UP*(altura+0.32),Vector3(0.72,0.55,0.85),Color("#85877d"),giro)
				var torre := centro+lateral*lado*2.8
				_instancia("pedra",torre+Vector3.UP*(altura*0.57),Vector3(1.30,altura*1.14,1.45),Color("#777c76"),giro)
				_instancia("tecido",torre+n*0.76+Vector3.UP*(altura*0.72),Vector3(0.52,1.12,0.05),Color("#9e1b1b"),giro)
			_instancia("pedra",centro+Vector3.UP*(altura+0.35),Vector3(6,0.65,1.20),Color("#909285"),giro)
			# As portinholas laterais permitem a travessia do Vigia e dos refugiados.
			registrando=true
			pecas_do_grupo=[]
			_instancia("madeira",centro+Vector3.UP*0.95,Vector3(1.90,1.9,0.28),Color("#795738"),giro)
			for h in [0.46,1.40]:
				_instancia("cubo",centro+n*0.16+Vector3.UP*h,Vector3(1.90,0.12,0.07),Color("#494b46"),giro)
			var folha := pecas_do_grupo
			pecas_do_grupo=[]
			for nivel in 3:
				_instancia("madeira",centro+n*0.21+Vector3.UP*(0.34+0.51*nivel),Vector3(1.95,0.18,0.14),Color("#ad8657"),giro)
			var cintas := pecas_do_grupo
			pecas_do_grupo=[]
			for j in 4:
				var estaca := centro+n*0.60+lateral*(j*0.44-0.66)
				_instancia("madeira",estaca+Vector3.UP*0.62,Vector3(0.24,1.45,0.24),Color("#805d39"),giro,0.25)
			_instancia("madeira",centro+n*0.6+Vector3.UP*0.68,Vector3(1.95,0.24,0.21),Color("#a2835c"),giro)
			registrando=false
			var caixa := Vector3(1.94,2,0.36)
			if absf(n.x)>0.5:
				caixa = Vector3(0.36,2,1.94)
			var corpo_folha := _barreira(centro,caixa)
			var celulas := [celula(centro+lateral*0.5),celula(centro-lateral*0.5)]
			for c: Vector2i in celulas:
				bloqueio[_indice(c)] = 1
			portoes.append({"anel":anel,"face":face,"pos":centro,"folha":folha,"cintas":cintas,"barricada":pecas_do_grupo,"extra":0,"corpo":corpo_folha,"celulas":celulas})
func _esconder(ref: Array) -> void:
	var invisivel := Transform3D(Basis.from_scale(Vector3.ONE * 0.001), Vector3(0,-32,0))
	multis[ref[0]].set_instance_transform(ref[1], invisivel)

func cortar_arvore(origem: Vector3, frente: Vector3) -> bool:
	var melhor := SEM_CELULA
	var alcance := 2.35
	var centro := celula(origem)
	for z in range(-3,4):
		for x in range(-3,4):
			var c := centro + Vector2i(x,z)
			if not arvores.has(c):
				continue
			var rumo: Vector3 = arvores[c].pos - origem
			rumo.y = 0
			if rumo.length() < alcance and rumo.normalized().dot(frente) >= 0.15:
				melhor = c
				alcance = rumo.length()
	if melhor == SEM_CELULA:
		return false
	for ref in arvores[melhor].pecas:
		_esconder(ref)
	arvores[melhor].corpo.queue_free()
	arvores.erase(melhor)
	_ocupacao(melhor,false)
	return true

func portao_proximo(p: Vector3) -> int:
	var menor := 3.5*3.5
	var id := -1
	for i in range(setor*4,portoes.size()):
		var d: float = p.distance_squared_to(portoes[i].pos)
		if d < menor:
			id = i
			menor = d
	return id

func atingir_portao(face: int, dano: int) -> bool:
	if setor >= 3:
		return false
	var g: Dictionary = portoes[setor*4+face]
	var absorvido := mini(g.extra,dano)
	if absorvido > 0:
		g.extra -= absorvido
		if g.extra == 0:
			for ref in g.barricada:
				_esconder(ref)
	integridade[setor] = maxi(0,integridade[setor]-(dano-absorvido))
	if integridade[setor] > 0:
		return false
	for i in range(setor*4,setor*4+4):
		var portao: Dictionary = portoes[i]
		portao.extra=0
		portao.corpo.collision_layer=0
		for ref in portao.folha:
			_esconder(ref)
		for ref in portao.cintas:
			_esconder(ref)
		for ref in portao.barricada:
			_esconder(ref)
		for c: Vector2i in portao.celulas:
			_ocupacao(c,false)
	setor += 1
	return true

func fortalecer(anel: int) -> void:
	var nivel := reforcos[anel]
	for face in 4:
		var ref: Array = portoes[anel*4+face].cintas[nivel]
		multis[ref[0]].set_instance_transform(ref[1],ref[2])
	reforcos[anel]+=1
	maxima[anel]+=30
	integridade[anel]+=30

func instalar_barricada(id: int) -> void:
	var g: Dictionary = portoes[id]
	g.extra = 24
	for ref in g.barricada:
		multis[ref[0]].set_instance_transform(ref[1],ref[2])

func extrair_pedra(p: Vector3, frente: Vector3) -> bool:
	for c in pedreiras:
		var mina: Dictionary = pedreiras[c]
		var rumo: Vector3 = mina.pos-p
		rumo.y=0
		if rumo.length_squared()>5.6 or rumo.normalized().dot(frente)<0.1:
			continue
		mina.cargas-=1
		if mina.cargas==0:
			for ref in mina.pecas:
				_esconder(ref)
			_ocupacao(c,false)
			pedreiras.erase(c)
		return true
	return false

func _decorar_distritos() -> void:
	# Hortas em leiras, barris com aros e uma ponte acima da água.
	var barril := CylinderMesh.new()
	barril.height=1.0
	barril.top_radius=0.48
	barril.bottom_radius=0.48
	barril.radial_segments=8
	barril.rings=0
	barril.material=malhas["madeira"].material
	malhas["barril"]=barril
	for horta: Vector2 in [Vector2(-11,13),Vector2(12,-13)]:
		var p := Vector3(horta.x,0.53,horta.y)
		for j in 4:
			var linha := p+Vector3.RIGHT*(j*0.46)
			_instancia("cubo",linha,Vector3(0.37,0.13,2.35),Color("#594430"))
			for k in 5:
				_instancia("rocha",linha+Vector3(0,0.18,k*0.44-0.88),Vector3(0.31,0.29,0.32),Color("#657548"))
	for casa: Vector2 in CABANAS:
		var p := Vector3(casa.x-1.45,0.92,casa.y+1.78)
		_instancia("barril",p,Vector3(0.66,0.80,0.66),Color("#866344"))
		for h in [-0.23,0.23]:
			_instancia("barril",p+Vector3.UP*h,Vector3(0.69,0.07,0.69),Color("#4e5350"))
	for lado: int in [-1,1]:
		for z in [18.2,20.0,21.8]:
			_instancia("madeira",Vector3(lado*1.93,0.48,z),Vector3(0.2,1.64,0.2),Color("#57402b"))
		_instancia("madeira",Vector3(lado*1.93,1.11,20),Vector3(0.12,0.17,4.15),Color("#8e6c45"))
	for lugar: Vector2 in PEDREIRAS:
		var p := Vector3(lugar.x,0,lugar.y)
		p.y=altura_em(p)
		registrando=true
		pecas_do_grupo=[]
		for j in 3:
			_instancia("rocha",p+Vector3(j*0.28-0.27,0.31+j*0.10,0),Vector3(0.88,0.74,0.86),Color("#a2a8a3"),j*0.7)
		registrando=false
		var c:=celula(p)
		bloqueio[_indice(c)]=1
		pedreiras[c]={"pos":p,"cargas":6,"pecas":pecas_do_grupo}
	var torre := Vector3(0,1.75,-1.0)
	_instancia("pedra",torre+Vector3.UP*2.45,Vector3(2.8,4.9,2.6),Color("#777d7a"))
	_instancia("pedra",torre+Vector3.UP*4.85,Vector3(3.2,0.46,3.0),Color("#92948c"))
	_instancia("cone",torre+Vector3.UP*5.9,Vector3(4.2,2.2,4.0),Color("#454f57"))
	_instancia("tecido",torre+Vector3(0.78,3.7,1.34),Vector3(0.62,1.6,0.08),Color("#9e1b1b"))
	_instancia("vidro",torre+Vector3(-0.65,3.5,1.34),Vector3(0.26,0.78,0.08),Color.WHITE)
	for x in [-0.5,0.5]:
		for z in [-1.5,-0.5]:
			bloqueio[_indice(celula(Vector3(x,0,z)))]=1

# Véus concêntricos só na floresta. A transparência cresce junto ao chão.
func _nevoa_da_mata() -> void:
	var shader := Shader.new()
	shader.code = """shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, fog_disabled;
uniform vec4 cor : source_color = vec4(0.14,0.22,0.30,1.0);
void fragment() {
	float altura = smoothstep(0.05, 0.90, UV.y);
	ALBEDO = cor.rgb;
	ALPHA = altura * 0.092;
}"""
	nevoa.shader = shader
	for raio in [22.0, 25.0, 27.0]:
		var cilindro := CylinderMesh.new()
		cilindro.top_radius = raio
		cilindro.bottom_radius = raio
		cilindro.height = 4.8
		cilindro.cap_top = false
		cilindro.cap_bottom = false
		cilindro.radial_segments = 40
		cilindro.rings = 0
		var veu := MeshInstance3D.new()
		veu.mesh = cilindro
		veu.material_override = nevoa
		veu.position.y = 2.3
		veu.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(veu)
