extends Node3D
## Terreno de Oakhaven. Mantenha este nó na origem e com escala unitária.
## Uma célula mede um metro. A semente controla relevo, cores e vegetação.
@export var semente: int = 1349

const LADO := 720
const MEIO := 360.0
const CABANAS := [Vector2(-12,96),Vector2(12,96),Vector2(-85,-46),Vector2(85,-46),Vector2(-46,91),Vector2(46,91),Vector2(-46,-91),Vector2(46,-91),Vector2(-48,-48),Vector2(48,-48),Vector2(-48,47),Vector2(48,47),Vector2(-16,15),Vector2(16,15),Vector2(-16,-15),Vector2(16,-15),Vector2(-24,96),Vector2(24,96),Vector2(-12,86),Vector2(12,86),Vector2(-88,52),Vector2(88,52),Vector2(-80,60),Vector2(80,60),Vector2(40,-48),Vector2(-40,-48)]
const TOCHAS := [Vector2(-5,104),Vector2(5,58)]
const RAIOS := [113.75,68.25,29.25]
const NOMES := ["Externa","Praça","Cidadela"]
const FRENTES := [Vector3.FORWARD,Vector3.RIGHT,Vector3.BACK,Vector3.LEFT]
const PEDREIRAS := [Vector2(-14,126),Vector2(14,-126),Vector2(126,14),Vector2(-126,-14)]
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
const CHUNK := 30
const PASSO := 3
const BORDA := 450
const AMOSTRAS := 301
var alturas := PackedFloat32Array()
var categoria := 0 # 0: ornamento; 1: volume principal; 2: silhueta distante.
var grupos: Dictionary = {}
var ativos: Dictionary = {}
var bosques: Dictionary = {}
var derrubadas: Dictionary = {}
var corrente := Vector2i.ZERO
var fila_chunks:Array[Vector2i]=[]
var camera_stream:Camera3D
var em_bosque := false
var folhas_abertas: Dictionary = {}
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
	bloqueio.resize(LADO*LADO)
	add_child(corpo)
	_preparar_malhas()
	_montanha()
	_criar_tochas()
	_criar_casas()
	_decorar_distritos()
	_escadas()
	_erguer_muros()
	_enviar_lotes()
	for g in portoes:
		for ref in g.barricada:
			_esconder(ref)
		for ref in g.cintas:
			_esconder(ref)
	_iniciar_ruas()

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
	var chave_chunk := Vector2i(floori(pos.x/CHUNK),floori(pos.z/CHUNK))
	if em_bosque:
		chave_chunk=corrente
	var chave := "%d_%d_%d_%s_%d" % [chave_chunk.x,chave_chunk.y,categoria,tipo,int(em_bosque)]
	if not lotes.has(chave):
		lotes[chave] = {"chunk":chave_chunk,"lod":categoria,"tipo":tipo, "poses":[], "cores":[]}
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
		if lote.lod == 2 or lote.tipo == "agua":
			grupo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(grupo)
		if lote.lod<2:
			grupo.hide()
		if not grupos.has(lote.chunk):
			grupos[lote.chunk]=[]
		grupos[lote.chunk].append([grupo,lote.lod,chave,lote.tipo])
	lotes.clear()

func _indice(c: Vector2i) -> int:
	return c.y * LADO + c.x

func _dentro(c: Vector2i) -> bool:
	return c.x >= 0 and c.x < LADO and c.y >= 0 and c.y < LADO

func celula(p: Vector3) -> Vector2i:
	return Vector2i(floori(p.x+MEIO), floori(p.z+MEIO))

func _xz(c: Vector2i) -> Vector2:
	return Vector2(c) + Vector2.ONE * (0.5-MEIO)

func _pinheiro(p: Vector3) -> void:
	categoria=1
	registrando = true
	pecas_do_grupo = []
	var h := sorte.randf_range(3.3,5.2)
	_instancia("madeira",p+Vector3.UP*h*0.28,Vector3(0.38,h*0.56,0.38),Color("#42372c"))
	var giro := sorte.randf()*TAU
	for andar in 3:
		if andar>0:
			categoria=0
		var largura := h*(0.60-andar*0.11)
		var cor := Color("#203a33").lightened(andar*0.043)
		_instancia("cone",p+Vector3.UP*h*(0.49+andar*0.165),Vector3(largura,h*0.65,largura),cor,giro+andar*0.21)

	registrando = false
	bloqueio[_indice(celula(p))]=1
	arvores[celula(p)] = {"pecas": pecas_do_grupo,  "pos": p}

func _criar_tochas() -> void:
	for ponto in TOCHAS:
		var p := Vector3(ponto.x,obter_altura_terreno(ponto.x,ponto.y),ponto.y)
		bloqueio[_indice(celula(p))] = 1
		_instancia("cubo",p+Vector3.UP*0.63,Vector3(0.18,1.26,0.18),Color("#514033"))
		_instancia("rocha",p+Vector3.UP*1.3,Vector3(0.37,0.26,0.37),Color("#363b39"))
		_instancia("vidro",p+Vector3.UP*1.54,Vector3(0.24,0.40,0.24),Color.WHITE)
		_instancia("cone",p+Vector3.UP*1.81,Vector3(0.43,0.22,0.43),Color("#403932"))
		_luz_da_vila(p + Vector3.UP*1.7)

	var centro := Vector3(-9,6,53)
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
	return obter_altura_terreno(p.x,p.z)

func obter_altura_terreno(x: float,z: float) -> float:
	var raio := maxf(absf(x),absf(z))
	var altura := _altura_malha(x,z)
	if minf(absf(x),absf(z)) <= 6.0:
		if (raio >= 39 and raio <= 57) or (raio >= 78 and raio <= 96):
			return altura + 0.12
	if absf(x)<=5 and z>=116 and z<=131:
		return maxf(altura,0.09)
	return altura

func _altura_malha(x: float,z: float) -> float:
	# Mesma diagonal e mesmos vértices usados pela malha e pela física.
	var u:=clampf((x+BORDA)/PASSO,0,AMOSTRAS-1.001)
	var v:=clampf((z+BORDA)/PASSO,0,AMOSTRAS-1.001)
	var i:=floori(v)*AMOSTRAS+floori(u)
	var fx:=u-floorf(u)
	var fz:=v-floorf(v)
	if fx+fz<=1:
		return alturas[i]+fx*(alturas[i+1]-alturas[i])+fz*(alturas[i+AMOSTRAS]-alturas[i])
	return alturas[i+AMOSTRAS+1]+(1-fx)*(alturas[i+AMOSTRAS]-alturas[i+AMOSTRAS+1])+(1-fz)*(alturas[i+1]-alturas[i+AMOSTRAS+1])

func _iniciar_ruas() -> void:
	ruas.region = Rect2i(210,210,300,300)
	ruas.cell_size = Vector2.ONE
	ruas.offset = Vector2.ONE*(0.5-MEIO)
	ruas.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_NEVER
	ruas.update()
	for z in range(210,510):
		for x in range(210,510):
			if bloqueio[z*LADO+x] != 0:
				ruas.set_point_solid(Vector2i(x,z))

func _ocupacao(c: Vector2i, fechado: bool) -> void:
	bloqueio[_indice(c)] = int(fechado)
	if ruas.region.has_point(c):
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
		if not _dentro(c) or bloqueio[_indice(c)] != 0 :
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
		var p := Vector3(pos.x, obter_altura_terreno(pos.x,pos.y), pos.y)
		_ocupar_casa(p)
		categoria=1
		_instancia("madeira",p+Vector3.UP,Vector3(3.45,2,2.5),Color("#b5a083"))
		categoria=0
		for x in [-1.60,0.0,1.60]:
			_instancia("madeira",p+Vector3(x,1.0,1.27),Vector3(0.14,2.0,0.12),Color("#594432"))
		_instancia("madeira",p+Vector3(0,1.85,1.27),Vector3(3.45,0.16,0.13),Color("#594432"))
		for lado: int in [-1,1]:
			_instancia("madeira",p+Vector3(lado*0.8,0.98,1.27),Vector3(0.13,2.17,0.13),Color("#634a37"),PI/2,lado*0.68)
		categoria=1
		for sentido in [-1,1]:
			var tamanho := Vector3(3.95,0.20,1.78)
			var telha := p+Vector3(0,2.36,sentido*0.69)
			_instancia("madeira",telha,tamanho,Color("#514947"),0.0,sentido*0.56)
		categoria=0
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
		var altura := 5.5+anel*1.25
		categoria=2
		for face in 4:
			var n: Vector3 = FRENTES[face]
			var lateral := Vector3(n.z,0,-n.x)
			var centro := n*raio
			centro.y = altura_em(centro)
			var giro := atan2(n.x,n.z)
			for lado: int in [-1,1]:
				categoria=2
				var largura := raio-4.5
				var meio := centro+lateral*lado*(5.0+largura/2.0)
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
				for k in range(5,ceili(raio)):
					var pe := centro + lateral*lado*(k+0.5)
					bloqueio[_indice(celula(pe))]=1
					if k%2 == 0:
						_instancia("pedra",pe+Vector3.UP*(altura+0.32),Vector3(0.72,0.55,0.85),Color("#85877d"),giro)
				var torre := centro+lateral*lado*5.5
				_instancia("pedra",torre+Vector3.UP*(altura*0.57),Vector3(1.30,altura*1.14,1.45),Color("#777c76"),giro)
				categoria=0
				_instancia("tecido",torre+n*0.76+Vector3.UP*(altura*0.72),Vector3(0.52,1.12,0.05),Color("#9e1b1b"),giro)
			categoria=2
			_instancia("pedra",centro+Vector3.UP*(altura+0.35),Vector3(12,0.85,2.0),Color("#909285"),giro)
			categoria=1
			# O Vigia aciona as folhas. Após a queda, a brecha abre a rota dos refugiados.
			registrando=true
			pecas_do_grupo=[]
			for lado: int in [-1,1]:
				var painel := centro+lateral*lado*2.0+Vector3.UP*2.15
				_instancia("madeira",painel,Vector3(4.0,4.3,0.32),Color("#886845"),giro)
			categoria=0
			var folha := pecas_do_grupo
			pecas_do_grupo=[]
			for nivel in 3:
				_instancia("madeira",centro+lateral*5.5+n*0.76+Vector3.UP*(0.64+0.51*nivel),Vector3(1.42,0.18,0.14),Color("#ad8657"),giro)
			var cintas := pecas_do_grupo
			pecas_do_grupo=[]
			for j in 4:
				var estaca := centro+n*0.60+lateral*(j*0.44-0.66)
				_instancia("madeira",estaca+Vector3.UP*0.62,Vector3(0.24,1.45,0.24),Color("#805d39"),giro,0.25)
			_instancia("madeira",centro+n*0.6+Vector3.UP*0.68,Vector3(1.95,0.24,0.21),Color("#a2835c"),giro)
			registrando=false
			var caixa := Vector3(8,4.3,0.36)
			if absf(n.x)>0.5:
				caixa = Vector3(0.36,4.3,8)
			var corpo_folha := _barreira(centro,caixa)
			var celulas: Array[Vector2i]=[]
			for k in range(-4,4):
				celulas.append(celula(centro+lateral*(k+0.5)))
			for c: Vector2i in celulas:
				bloqueio[_indice(c)] = 1
			portoes.append({"angulo":0.0,"anel":anel,"face":face,"pos":centro,"folha":folha,"cintas":cintas,"barricada":pecas_do_grupo,"extra":0,"corpo":corpo_folha,"celulas":celulas})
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
	derrubadas[melhor]=true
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
	for anel in 3:
		for i in 6:
			var xy:=posto_trabalho(anel,i)
			var posto:=Vector3(xy.x+0.8,obter_altura_terreno(xy.x+0.8,xy.y),xy.y)
			for j in 3:
				if i%2==0:
					_instancia("madeira",posto+Vector3(0,0.18,j*0.31),Vector3(1.45,0.31,0.30),Color("#825f42"))
				else:
					_instancia("rocha",posto+Vector3(0,0.18,j*0.30),Vector3(0.85,0.58,0.7),Color("#97998a"))
	for horta: Vector2 in [Vector2(-11,13),Vector2(12,-13)]:
		var p := Vector3(horta.x*6.5,0,horta.y*6.5)
		p.y=altura_em(p)+0.03
		for j in 4:
			var linha := p+Vector3.RIGHT*(j*0.46)
			_instancia("cubo",linha,Vector3(0.37,0.13,2.35),Color("#594430"))
			for k in 5:
				_instancia("rocha",linha+Vector3(0,0.18,k*0.44-0.88),Vector3(0.31,0.29,0.32),Color("#657548"))
	for casa: Vector2 in CABANAS:
		var p := Vector3(casa.x-1.45,obter_altura_terreno(casa.x,casa.y)+0.42,casa.y+1.78)
		_instancia("barril",p,Vector3(0.66,0.80,0.66),Color("#866344"))
		for h in [-0.23,0.23]:
			_instancia("barril",p+Vector3.UP*h,Vector3(0.69,0.07,0.69),Color("#4e5350"))
	for lado: int in [-1,1]:
		for z in [117,120,123,126,129]:
			_instancia("madeira",Vector3(lado*5.2,0.48,z),Vector3(0.2,1.64,0.2),Color("#57402b"))
		_instancia("madeira",Vector3(lado*5.2,1.11,123),Vector3(0.12,0.17,13.0),Color("#8e6c45"))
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
	categoria=2
	var torre := Vector3(0,13,-6)
	_instancia("pedra",torre+Vector3.UP*8,Vector3(9,16,9),Color("#777d7a"))
	_instancia("pedra",torre+Vector3.UP*16,Vector3(10,0.9,10),Color("#92948c"))
	_instancia("cone",torre+Vector3.UP*19,Vector3(14,6,14),Color("#454f57"))
	for x in range(-5,5):
		for z in range(-11,-1):
			bloqueio[_indice(celula(Vector3(x,0,z)))]=1
	categoria=1
	for lado: int in [-1,1]:
		var quartel:=Vector3(lado*36,6,49)
		_instancia("pedra",quartel+Vector3.UP*2,Vector3(12,4,6),Color("#898779"))
		_instancia("madeira",quartel+Vector3.UP*4.3,Vector3(13,0.7,7),Color("#655046"))
		for x in range(-6,6):
			for z in range(-3,3):
				bloqueio[_indice(celula(quartel+Vector3(x,0,z)))]=1
	for i in 16:
		var a:=TAU*i/16
		var bloco:=Vector3(9+1.5*cos(a),6.55,53+1.5*sin(a))
		_instancia("pedra",bloco,Vector3(0.66,1.1,0.5),Color("#8c9186"),-a)
	_instancia("agua",Vector3(9,6.45,53),Vector3(2.7,1,2.7),Color.WHITE)
	_barreira(Vector3(0,-0.10,123.5),Vector3(10,0.19,15))
	for z in range(116,131):
		_instancia("madeira",Vector3(0,0.02,z+0.5),Vector3(10,0.14,0.96),Color("#967455"))
	_instancia("agua",Vector3(0,-1.8,123),Vector3(49,1,12),Color.WHITE)
	categoria=0

static func moradia(anel:int,i:int) -> Vector2:
	if anel==2:
		return CABANAS[12+i%4]
	if anel==1:
		return CABANAS[8+i%4]
	return CABANAS[i]

static func posto_trabalho(anel:int,i:int) -> Vector2:
	var deslocamento:=Vector2(3.5,5.5)
	if i%2==1:
		deslocamento.x=-3.5
	if i>=4:
		deslocamento.y+=2
	return moradia(anel,i)+deslocamento

func _ocupar_casa(p: Vector3) -> void:
	for x in range(-2,2):
		for z in range(-2,2):
			bloqueio[_indice(celula(p+Vector3(x+0.5,0,z+0.5)))]=1

func _amostra(x:float,z:float) -> float:
	var r:=maxf(absf(x),absf(z))
	var avenida:=1.0-smoothstep(6,15,minf(absf(x),absf(z)))
	var h:=6.0*(1.0-clampf((r-78)/lerpf(6,18,avenida),0,1))
	h+=7.0*(1.0-clampf((r-39)/lerpf(6,18,avenida),0,1))
	if r>117:
		var ondulacao:=ruido.get_noise_2d(x,z)
		h+=smoothstep(117,220,r)*(-22+ondulacao*17+5*sin(x*0.023+z*0.017))
	if z>=117 and z<=129 and absf(x)>5 and absf(x)<24:
		h-=4.0
	return lerpf(h,-36,smoothstep(360,420,r))

func _montanha() -> void:
	ruido.frequency=0.014
	alturas.resize(AMOSTRAS*AMOSTRAS)
	for j in AMOSTRAS:
		for i in AMOSTRAS:
			alturas[j*AMOSTRAS+i]=_amostra(i*PASSO-BORDA,j*PASSO-BORDA)
	var mat:StandardMaterial3D=malhas["grama"].material
	for j in 10:
		for i in 10:
			_setor_malha(i*30,j*30,mat)
	var forma:=HeightMapShape3D.new()
	forma.map_width=AMOSTRAS
	forma.map_depth=AMOSTRAS
	var piso:=CollisionShape3D.new()
	piso.shape=forma
	# Escala uniforme para o HeightMap. Compensa a altura no recurso.
	var reduzidas:=alturas.duplicate()
	for i in reduzidas.size():
		reduzidas[i]/=PASSO
	forma.map_data=reduzidas
	piso.scale=Vector3.ONE*PASSO
	corpo.add_child(piso)
	var horizonte:=MeshInstance3D.new()
	var plano:=PlaneMesh.new()
	plano.size=Vector2(5000,5000)
	plano.material=_material(Color("#425449"),false)
	horizonte.mesh=plano
	horizonte.position.y=-36.1
	horizonte.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(horizonte)

func _setor_malha(ix:int,iz:int,mat:Material) -> void:
	var v:=PackedVector3Array()
	var cores:=PackedColorArray()
	var normais:=PackedVector3Array()
	var uv:=PackedVector2Array()
	var indices:=PackedInt32Array()
	for j in 31:
		for i in 31:
			var k:=(iz+j)*AMOSTRAS+ix+i
			var x:=(ix+i)*PASSO-BORDA
			var z:=(iz+j)*PASSO-BORDA
			var p:=Vector3(x,alturas[k],z)
			v.append(p)
			var nx:=alturas[maxi(k-1,0)]-alturas[mini(k+1,alturas.size()-1)]
			var nz:=alturas[maxi(k-AMOSTRAS,0)]-alturas[mini(k+AMOSTRAS,alturas.size()-1)]
			normais.append(Vector3(nx,2*PASSO,nz).normalized())
			uv.append(Vector2(x,z)/3.0)
			var r:=maxi(absi(x),absi(z))
			var cor:=Color("#52694b")
			if r<=114:
				if mini(absi(x),absi(z))<=6 or r<30 or (z>43 and z<60 and absi(x)<22):
					cor=Color("#9a9583")
				elif absf(nx)+absf(nz)>2.0:
					cor=Color("#787b71")
			elif _trilha(x,z):
				cor=Color("#958268")
			else:
				cor=cor.lerp(Color("#25483e"),smoothstep(130,220,r))
			cores.append(cor)
			if i<30 and j<30:
				var n:=j*31+i
				indices.append_array(PackedInt32Array([n,n+1,n+31,n+1,n+32,n+31]))
	var arrays:=[]
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=v
	arrays[Mesh.ARRAY_NORMAL]=normais
	arrays[Mesh.ARRAY_COLOR]=cores
	arrays[Mesh.ARRAY_TEX_UV]=uv
	arrays[Mesh.ARRAY_INDEX]=indices
	var mesh:=ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	mesh.surface_set_material(0,mat)
	var setor_mesh:=MeshInstance3D.new()
	setor_mesh.mesh=mesh
	setor_mesh.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(setor_mesh)

func _trilha(x:float,z:float) -> bool:
	return absf(x-14*sin(z*0.035))<4 or absf(z-12*sin(x*0.029))<4

func _escadas() -> void:
	categoria=1
	for inicio: int in [39,78]:
		var alto:=_altura_malha(0,inicio)
		var baixo:=_altura_malha(0,inicio+18)
		for n: Vector3 in FRENTES:
			var giro:=atan2(n.x,n.z)
			for j in 36:
				var p:=n*(inicio+(j+0.5)*0.5)
				p.y=_altura_malha(p.x,p.z)-0.04
				_instancia("pedra",p,Vector3(12,0.26,0.5),Color("#96968b"),giro)
			var pontos:=PackedVector3Array()
			for x in [-6.0,6.0]:
				for v in [Vector3(x,alto+0.12,inicio),Vector3(x,baixo+0.12,inicio+18),Vector3(x,baixo-0.5,inicio),Vector3(x,baixo-0.5,inicio+18)]:
					pontos.append(v.rotated(Vector3.UP,giro))
			var rampa:=ConvexPolygonShape3D.new()
			rampa.points=pontos
			var col:=CollisionShape3D.new()
			col.shape=rampa
			corpo.add_child(col)
	categoria=0

func _bosque(ch:Vector2i) -> void:
	if bosques.has(ch):
		return
	corrente=ch
	em_bosque=true
	bosques[ch]=[]
	var rng:=RandomNumberGenerator.new()
	rng.seed=hash(Vector3i(ch.x,ch.y,semente))
	sorte.seed=rng.seed
	for i in 21:
		var x:=ch.x*CHUNK+rng.randf_range(0.7,29.3)
		var z:=ch.y*CHUNK+rng.randf_range(0.7,29.3)
		var r:=maxf(absf(x),absf(z))
		if r<120 or r>MEIO-1 or _trilha(x,z) or (r<151 and minf(absf(x),absf(z))<8):
			continue
		if ruido.get_noise_2d(x+420,z-190)>0.28:
			continue
		var p:=Vector3(x,obter_altura_terreno(x,z),z)
		var c:=celula(p)
		if derrubadas.has(c) or bloqueio[_indice(c)]!=0:
			continue
		_pinheiro(p)
		if ruas.region.has_point(c):
			ruas.set_point_solid(c,true)
		bosques[ch].append(c)
	em_bosque=false
	_enviar_lotes()

func atualizar_chunks(p:Vector3,cam:Camera3D) -> void:
	var atual:=Vector2i(floori(p.x/CHUNK),floori(p.z/CHUNK))
	var proximos:Dictionary={}
	camera_stream=cam
	fila_chunks.clear()
	for j in range(-3,4):
		for i in range(-3,4):
			var ch:=atual+Vector2i(i,j)
			var centro:=Vector2(ch*CHUNK)+Vector2.ONE*15
			var d:=(Vector2(p.x,p.z)-centro).abs()-Vector2.ONE*15
			var distancia:=Vector2(maxf(0,d.x),maxf(0,d.y)).length()
			if distancia>75:
				continue
			var lod:=1
			if distancia<=32:
				lod=0
			proximos[ch]=lod
			if not bosques.has(ch):
				fila_chunks.append(ch)
	for ch in ativos:
		if not proximos.has(ch):
			_mostrar_chunk(ch,2,false)
	ativos=proximos
	_bosque(atual)
	set_process(not fila_chunks.is_empty())
	atualizar_visao(cam)
	# Histerese de dois chunks evita realocar na fronteira. A coleta sobrevive à descarga.
	for ch: Vector2i in bosques.keys():
		if (ch-atual).abs().x<=5 and (ch-atual).abs().y<=5:
			continue
		for c in bosques[ch]:
			if arvores.erase(c):
				_ocupacao(c,false)
		bosques.erase(ch)
		var itens:Array=grupos.get(ch,[])
		for i in range(itens.size()-1,-1,-1):
			var item:Array=itens[i]
			if str(item[2]).ends_with("_1"):
				multis.erase(item[2])
				item[0].queue_free()
				itens.remove_at(i)
		if itens.is_empty():
			grupos.erase(ch)
	for luz in luzes:
		luz.visible=luz.position.distance_squared_to(p)<=32*32

func _process(_delta:float) -> void:
	var inicio:=Time.get_ticks_usec()
	while not fila_chunks.is_empty() and Time.get_ticks_usec()-inicio<1600:
		var ch:Vector2i=fila_chunks.pop_back()
		_bosque(ch)
		if ativos.has(ch):
			_visao_chunk(ch,camera_stream)
	set_process(not fila_chunks.is_empty())

func atualizar_visao(cam:Camera3D) -> void:
	for ch:Vector2i in ativos:
		_visao_chunk(ch,cam)

func _visao_chunk(ch:Vector2i,cam:Camera3D) -> void:
	var frente:=Vector2(-cam.global_basis.z.x,-cam.global_basis.z.z).normalized()
	var camera_xz:=Vector2(cam.global_position.x,cam.global_position.z)
	var rumo:=Vector2(ch*CHUNK)+Vector2.ONE*15-camera_xz
	var visivel:=rumo.length_squared()<22*22 or frente.dot(rumo.normalized())>=-0.25
	_mostrar_chunk(ch,ativos[ch],visivel)

func _mostrar_chunk(ch:Vector2i,lod:int,visivel:bool) -> void:
	for item in grupos.get(ch,[]):
		var grupo:MultiMeshInstance3D=item[0]
		grupo.visible=item[1]==2 or (visivel and item[1]>=lod)
		if lod==0 and visivel and item[3]!="agua":
			grupo.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		else:
			grupo.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func animar_portoes(p:Vector3,delta:float) -> void:
	for g in portoes:
		if g.anel<setor:
			continue
		var perto:bool=p.distance_squared_to(g.pos)<8*8
		var alvo:=0.0
		if perto:
			alvo=PI*0.5
		var anterior:float=g.angulo
		if absf(anterior-alvo)<0.001:
			continue
		var a:=lerp_angle(anterior,alvo,1-exp(-7*delta))
		if absf(a-alvo)<0.001:
			a=alvo
		g.angulo=a
		var n:Vector3=FRENTES[g.face]
		var lateral:=Vector3(n.z,0,-n.x)
		for i in 2:
			var lado:=2*i-1
			var ref:Array=g.folha[i]
			var pose:Transform3D=ref[2]
			var eixo:Vector3=g.pos+lateral*lado*4
			var rot:=Basis(Vector3.UP,lado*a)
			pose.origin=eixo+rot*(pose.origin-eixo)
			pose.basis=rot*pose.basis
			multis[ref[0]].set_instance_transform(ref[1],pose)
		g.corpo.collision_layer=0
		if a<1.25:
			g.corpo.collision_layer=1
		for c in g.celulas:
			if a>=1.25:
				folhas_abertas[c]=true
			else:
				folhas_abertas.erase(c)

func livre_vigia(p:Vector3) -> bool:
	return livre(p) or folhas_abertas.has(celula(p))
