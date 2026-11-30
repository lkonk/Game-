extends Node3D
## Terreno de Oakhaven. Mantenha este nó na origem e com escala unitária.
## Uma célula mede um metro. A semente controla relevo, cores e vegetação.
@export var semente: int = 1349

const LADO := 40
const MEIO := 20.0
const DEGRAU := 0.25
const FUNDO := -1.4
const DIRECOES := [Vector2i.UP, Vector2i.DOWN, Vector2i.LEFT, Vector2i.RIGHT]
const CABANAS := [Vector2(-5.5, 3.5), Vector2(5.5, 4.5), Vector2(-5.5, -4.5), Vector2(5.5, -4.5)]
const TOCHAS := [Vector2(-2.5, 2.5), Vector2(2.5, -2.5)]
const SEM_CELULA := Vector2i(-1, -1)

const MURO_HP := 12
const FRENTES := [Vector3.FORWARD, Vector3.RIGHT, Vector3.BACK, Vector3.LEFT]
var muros: Dictionary = {}
var arvores: Dictionary = {}
var multis: Dictionary = {}
var pecas_do_grupo: Array = []
var registrando := false
var madeira_casa: StandardMaterial3D
var nevoa := ShaderMaterial.new()

var niveis := PackedInt32Array()
var bloqueio := PackedByteArray()
var distancias := PackedInt32Array()
var destino := SEM_CELULA
var ruido := FastNoiseLite.new()
var sorte := RandomNumberGenerator.new()
var corpo := StaticBody3D.new()
var malhas: Dictionary = {}
var lotes: Dictionary = {}
var luzes: Array[OmniLight3D] = []

func _ready() -> void:
	sorte.seed = semente
	ruido.seed = semente
	ruido.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	ruido.frequency = 0.092
	ruido.fractal_octaves = 3
	niveis.resize(LADO * LADO)
	bloqueio.resize(LADO * LADO)
	distancias.resize(LADO * LADO)
	corpo.name = "ColisaoDoTerreno"
	add_child(corpo)
	_preparar_malhas()
	for z in LADO:
		for x in LADO:
			_gerar_celula(Vector2i(x,z))
	_criar_tochas()
	_enviar_lotes()
	_colisao()
	_erguer_muros()
	_texturizar_casas()
	_nevoa_da_mata()
	atualizar_rotas(Vector3.ZERO)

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
	for tipo in ["grama", "pedra", "madeira"]:
		var bloco := BoxMesh.new()
		var mat := _material(Color.WHITE)
		mat.albedo_texture = _textura(tipo)
		mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		bloco.material = mat
		malhas[tipo] = bloco
		if tipo == "madeira":
			madeira_casa = mat.duplicate()
			madeira_casa.vertex_color_use_as_albedo = false
			madeira_casa.albedo_color = Color("#997556")
			madeira_casa.uv1_scale = Vector3(3, 2, 1)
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
	var reflexo := _material(Color(0.055,0.14,0.17,0.77), false)
	reflexo.albedo_texture = _textura("agua")
	reflexo.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	reflexo.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	reflexo.roughness = 0.19
	reflexo.metallic_specular = 0.88
	agua.material = reflexo
	malhas["agua"] = agua

func _instancia(tipo: String, pos: Vector3, tamanho: Vector3, cor: Color, giro := 0.0) -> void:
	# Quatro setores permitem descartar grupos fora da câmera isométrica.
	var chave := "%s_%d_%d" % [tipo, int(pos.x >= 0), int(pos.z >= 0)]
	if not lotes.has(chave):
		lotes[chave] = {"tipo":tipo, "poses":[], "cores":[]}
	var base := Basis(Vector3.UP, giro) * Basis.from_scale(tamanho)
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
	var raio := p.length()
	var borda := maxf(absf(p.x),absf(p.y))
	var n := ruido.get_noise_2d(p.x,p.y)
	var nivel := 2
	if raio >= 10.0:
		var margem := smoothstep(15.0,19.5,borda)
		nivel = roundi(2.0 + n*3.0 + margem*(3.0+2.0*n))
		# Duas bacias garantem água visível mesmo em sementes mais planas.
		var bacia := minf(p.distance_to(Vector2(-12,5)),p.distance_to(Vector2(11,-9)))
		if bacia < 2.7+n:
			nivel = -1
		elif bacia < 3.5+n:
			nivel = mini(nivel,1)
	# Os acessos aos quatro portões e a fundação dos muros ficam nivelados.
	var acesso := minf(absf(p.x), absf(p.y)) <= 3.5 and borda <= 18.5
	var fundacao := borda >= 9.5 and borda <= 11.5
	if acesso or fundacao:
		nivel = 2
	var i := _indice(c)
	niveis[i] = nivel
	var y := nivel*DEGRAU
	var cor := Color("#304e42").lerp(Color("#566347"), clampf(0.5+n,0,1))
	if nivel <= 0:
		bloqueio[i] = 1
		y = -0.48
		cor = Color("#293c3c")
		_instancia("agua",Vector3(p.x,0.02,p.y),Vector3.ONE,Color.WHITE)
	elif raio < 10:
		cor = Color("#7b674d")
		# A rua cruza a clareira e pequenos blocos deixam juntas visíveis.
		if absf(p.x) < 1.6 or absf(p.y) < 1.3:
			cor = Color("#696c65")
			for lado in [-1,1]:
				_instancia("pedra",Vector3(p.x+lado*0.24,y+0.02,p.y),Vector3(0.44,0.045,0.88),Color("#8c9085").darkened(sorte.randf_range(0,0.18)))
	elif borda > 16 or nivel >= 5:
		cor = Color("#5e6460").lerp(Color("#414b48"),sorte.randf())
	# Escarpas e linha externa formam obstáculos tanto para a física como para as rotas.
	if nivel >= 5 or c.x == 0 or c.y == 0 or c.x == LADO-1 or c.y == LADO-1:
		bloqueio[i] = 1
	var altura := y-FUNDO
	var superficie := "grama"
	if nivel <= 0 or borda > 16 or raio < 10:
		superficie = "pedra"
	_instancia(superficie,Vector3(p.x,FUNDO+altura*0.5,p.y),Vector3(1,altura,1),cor.darkened(sorte.randf_range(0,0.07)))
	if raio < 10:
		for casa in CABANAS:
			if absf(p.x-casa.x)<=1.5 and absf(p.y-casa.y)<=1.4:
				bloqueio[i] = 1
	elif nivel > 0 and not fundacao and not acesso and bloqueio[i] == 0:
		var v := Vector3(p.x,y,p.y)
		var escolha := sorte.randf()
		var densidade := 0.13
		if borda > 16:
			densidade = 0.27
		if escolha < densidade:
			_pinheiro(v)
			bloqueio[i] = 1
		elif escolha > 0.91:
			var tam := sorte.randf_range(0.45,0.95)
			_instancia("rocha",v+Vector3.UP*tam*0.24,Vector3(tam,tam*0.66,tam*0.8),Color("#787e74"),sorte.randf()*TAU)
			bloqueio[i] = 1
		elif escolha < 0.38:
			_instancia("rocha",v+Vector3.UP*0.19,Vector3(0.74,0.48,0.62),Color("#3c5644"))
		else:
			for j in 2:
				_instancia("cone",v+Vector3(sorte.randf_range(-0.28,0.28),0.12,sorte.randf_range(-0.28,0.28)),Vector3(0.16,0.26,0.16),Color("#687450"))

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
		_instancia("cone",p+Vector3.UP*1.57,Vector3(0.24,0.46,0.24),Color("#ffb349"))
		var chama := OmniLight3D.new()
		chama.position = p+Vector3.UP*1.7
		chama.light_color = Color("#ff9e51")
		chama.omni_range = 7.5
		chama.shadow_enabled = false
		add_child(chama)
		luzes.append(chama)

	var centro := Vector3(0, 2*DEGRAU, 0)
	for i in 8:
		var a := TAU*i/8
		_instancia("rocha", centro+Vector3(cos(a)*0.49, 0.12, sin(a)*0.49), Vector3(0.35,0.27,0.33), Color("#858177"))
	_instancia("madeira", centro+Vector3.UP*0.12, Vector3(0.79,0.21,0.24), Color("#664632"), 0.52)
	_instancia("cone", centro+Vector3.UP*0.48, Vector3(0.52,0.9,0.52), Color("#ffad47"))
	var fogo := OmniLight3D.new()
	fogo.position = centro + Vector3.UP*1.05
	fogo.light_color = Color("#ff933b")
	fogo.omni_range = 8.0
	add_child(fogo)
	luzes.append(fogo)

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
	# Unir obstáculos adjacentes da mesma linha reduz o número de formas físicas.
	for z in LADO:
		var x := 0
		while x < LADO:
			var inicio := x
			while x < LADO and bloqueio[z*LADO+x] == 1 and not arvores.has(Vector2i(x,z)):
				x += 1
			if x == inicio:
				x += 1
				continue
			var forma := BoxShape3D.new()
			forma.size = Vector3(x-inicio,6.0,1.0)
			var obstaculo := CollisionShape3D.new()
			obstaculo.shape = forma
			obstaculo.position = Vector3((inicio+x)*0.5-MEIO,2.0,z+0.5-MEIO)
			corpo.add_child(obstaculo)

func altura_em(p: Vector3) -> float:
	# Interpolação entre centros para posicionar os inimigos sobre o relevo.
	var u := clampf(p.x+MEIO-0.5,0,LADO-1.001)
	var v := clampf(p.z+MEIO-0.5,0,LADO-1.001)
	var i := floori(v)*LADO + floori(u)
	return DEGRAU*lerpf(lerpf(niveis[i],niveis[i+1],fposmod(u,1)),lerpf(niveis[i+LADO],niveis[i+LADO+1],fposmod(u,1)),fposmod(v,1))

func atualizar_rotas(p: Vector3) -> void:
	# Uma única busca em largura atende a onda inteira. Só refaz o campo
	# quando o jogador muda de célula; água, árvores e escarpas ficam fora.
	var nova := celula(p)
	if nova == destino or not _dentro(nova) or bloqueio[_indice(nova)] != 0:
		return
	destino = nova
	distancias.fill(-1)
	var fila: Array[Vector2i] = [nova]
	distancias[_indice(nova)] = 0
	var cursor := 0
	while cursor < fila.size():
		var atual := fila[cursor]
		cursor += 1
		for d: Vector2i in DIRECOES:
			var vizinha := atual+d
			if not _dentro(vizinha):
				continue
			var j := _indice(vizinha)
			if bloqueio[j] == 0 and distancias[j] < 0 and absi(niveis[j]-niveis[_indice(atual)]) <= 2:
				distancias[j] = distancias[_indice(atual)]+1
				fila.append(vizinha)

func _centro(c: Vector2i) -> Vector3:
	var p := _xz(c)
	return Vector3(p.x,niveis[_indice(c)]*DEGRAU,p.y)

func nascimento(p: Vector3) -> Vector3:
	var melhor := _centro(destino)
	var menor := INF
	for i in distancias.size():
		if distancias[i] < 0:
			continue
		var pos := _centro(Vector2i(i%LADO,floori(float(i)/LADO)))
		var d := Vector2(pos.x-p.x,pos.z-p.z).length_squared()
		if d < menor:
			menor = d
			melhor = pos
	return melhor

func proximo_passo(origem: Vector3, jogador: Vector3) -> Vector3:
	var atual := celula(origem)
	if atual == destino:
		return jogador
	var melhor := _centro(atual)
	var custo := distancias[_indice(atual)]
	for d: Vector2i in DIRECOES:
		var vizinha := atual+d
		if not _dentro(vizinha):
			continue
		var n := distancias[_indice(vizinha)]
		if n >= 0 and n < custo and absi(niveis[_indice(atual)]-niveis[_indice(vizinha)])<=2:
			custo = n
			melhor = _centro(vizinha)
	return melhor

func empurrar(origem: Vector3, passo: Vector3) -> Vector3:
	# Passos curtos evitam que o golpe atravesse a quina de um bloco.
	var pos := origem
	for i in 5:
		var tentativa := pos+passo/5.0
		var c := celula(tentativa)
		if not _dentro(c) or distancias[_indice(c)] < 0 or absi(niveis[_indice(c)]-niveis[_indice(celula(pos))])>2:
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
				"agua":
					v = 0.78 + 0.17 * sin(y * 1.8 + sin(x * 0.55))
				"grama":
					if (x * 7 + y * 13) % 17 < 2:
						v *= 0.68
			img.set_pixel(x, y, Color(v, v, v))
	return ImageTexture.create_from_image(img)

func _texturizar_casas() -> void:
	for casa in get_parent().get_children():
		if not str(casa.name).begins_with("Cabana"):
			continue
		for parte in casa.get_children():
			if parte is MeshInstance3D and parte.name != &"Janela":
				parte.material_override = madeira_casa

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

func _erguer_muros() -> void:
	var tora := CylinderMesh.new()
	tora.radial_segments = 7
	tora.rings = 0
	tora.height = 1.0
	tora.top_radius = 0.19
	tora.bottom_radius = 0.19
	tora.material = madeira_casa
	var ponta := CylinderMesh.new()
	ponta.radial_segments = 7
	ponta.rings = 0
	ponta.top_radius = 0
	ponta.bottom_radius = 0.19
	ponta.height = 1.0
	ponta.material = madeira_casa
	malhas["tora"] = tora
	malhas["ponta"] = ponta
	# Cada célula tem um colisor e HP. As toras de todas as células compartilham lotes.
	for z in LADO:
		for x in LADO:
			var c := Vector2i(x,z)
			var p := _centro(c)
			if maxf(absf(p.x), absf(p.z)) != 10.5 or minf(absf(p.x), absf(p.z)) < 2.0:
				continue
			var eixo := Vector3.RIGHT
			var largura := Vector3(1.0, 1.9, 0.50)
			if absf(p.x) == 10.5:
				eixo = Vector3.BACK
				largura = Vector3(0.5, 1.9, 1.0)
			var obstaculo := _barreira(p, largura)
			registrando = true
			pecas_do_grupo = []
			# Liga os dois braços da quina por um pequeno trecho perpendicular.
			if absf(p.x) == 10.5 and absf(p.z) == 10.5:
				(obstaculo.get_child(0).shape as BoxShape3D).size = Vector3(1,1.9,1)
				_instancia("tora", p - Vector3.RIGHT*signf(p.x)*0.33 + Vector3.UP*0.84, Vector3(1,1.68,1), Color.WHITE)
				_instancia("ponta", p - Vector3.RIGHT*signf(p.x)*0.33 + Vector3.UP*1.82, Vector3(1,0.28,1), Color.WHITE)
			for i in 3:
				var base := p + eixo * ((i-1)/3.0)
				var h := sorte.randf_range(1.53,1.83)
				_instancia("tora",base+Vector3.UP*h*0.5,Vector3(1,h,1),Color.WHITE)
				_instancia("ponta",base+Vector3.UP*(h+0.14),Vector3(1,0.28,1),Color.WHITE)
			registrando = false
			muros[c] = {"hp": MURO_HP, "corpo": obstaculo, "pecas": pecas_do_grupo}
			bloqueio[_indice(c)] = 1
	_enviar_lotes()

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
	bloqueio[_indice(melhor)] = 0
	destino = SEM_CELULA
	return true

func atingir_muro(c: Vector2i, dano: int) -> void:
	var m: Dictionary = muros[c]
	if m.hp <= 0:
		return
	m.hp = maxi(0, m.hp - dano)
	if m.hp == 0:
		m.corpo.collision_layer = 0
		bloqueio[_indice(c)] = 0
		destino = SEM_CELULA
		for ref in m.pecas:
			_esconder(ref)
	else:
		# A altura das toras denuncia o dano antes da abertura da brecha.
		_posar_muro(m)

func _posar_muro(m: Dictionary) -> void:
	var afundar := (1.0 - float(m.hp)/MURO_HP) * 0.75
	for ref: Array in m.pecas:
		var pose: Transform3D = ref[2]
		pose.origin.y -= afundar
		multis[ref[0]].set_instance_transform(ref[1], pose)

func reparar_perto(p: Vector3, inimigos: Array[Node3D]) -> bool:
	var melhor := SEM_CELULA
	var alcance := 2.45
	for c in muros:
		var m: Dictionary = muros[c]
		if m.hp == MURO_HP:
			continue
		var centro := _centro(c)
		var d := Vector2(p.x-centro.x, p.z-centro.z).length()
		if d >= alcance:
			continue
		if m.hp == 0:
			var ocupado := d < 1.1
			for monstro in inimigos:
				var deslocamento := monstro.position - centro
				if Vector2(deslocamento.x,deslocamento.z).length() < 0.9:
					ocupado = true
					break
			if ocupado:
				continue
		melhor = c
		alcance = d
	if melhor == SEM_CELULA:
		return false
	var alvo: Dictionary = muros[melhor]
	alvo.hp = MURO_HP
	alvo.corpo.collision_layer = 1
	bloqueio[_indice(melhor)] = 1
	destino = SEM_CELULA
	_posar_muro(alvo)
	return true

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
	for raio in [15.0, 17.0, 19.0]:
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
