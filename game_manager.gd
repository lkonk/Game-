extends Node3D

const Arte := preload("res://scripts/jogador.gd")
const Relevo := preload("res://scripts/terreno_voxel.gd")
const VISTA := Vector3(14, 17, 14)
const SOL := [Color("#ffe0a0"), Color("#a9caff"), Color("#ff967e"), Color("#fb6967")]
const CEU := [Color("#8c9c9e"), Color("#202f47"), Color("#713844"), Color("#551e30")]
const ENERGIA := [1.55, 0.46, 0.92, 0.74]
enum Fase { DIA, NOITE, PREPARO, LUA, FIM }
enum Marcha { APROXIMAR, ROMPER, ATRAVESSAR, PERSEGUIR }

class Invasor extends Node3D:
	var tipo: String
	var hp: int
	var sprite: Sprite3D
	var setor: int
	var lateral: float
	var trecho: Vector3
	var muro: Vector2i
	var marcha := Marcha.APROXIMAR
	var recarga := 0.0
	var animacao := 0.0

@onready var terreno: Relevo = $Terreno
@onready var jogador: Arte = $Jogador
@onready var camera: Camera3D = $Camera3D
@onready var sol: DirectionalLight3D = $Sol
@onready var ambiente: Environment = $WorldEnvironment.environment
@onready var hud: Label = $Interface/HUD/Estado
@onready var tempo: ProgressBar = $Interface/HUD/Tempo
@onready var reiniciar: Button = $Interface/HUD/Reiniciar

var fase := Fase.DIA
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
	sorte.randomize()
	jogador.golpe.connect(_golpe)
	reiniciar.pressed.connect(_reiniciar)
	foco = jogador.position
	_ajustar_camera()
	get_viewport().size_changed.connect(_ajustar_camera)
	_montar_interface()
	_entrar(Fase.DIA)
	_aparencia(1.0)

func _montar_interface() -> void:
	hud.get_parent().add_child(aviso)
	aviso.position = Vector2(30, 74)
	aviso.mouse_filter = Control.MOUSE_FILTER_IGNORE
	aviso.add_theme_constant_override("outline_size",5)
	hud.get_parent().add_child(reparar)
	reparar.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	reparar.offset_left = -163
	reparar.offset_right = -28
	reparar.offset_top = -213
	reparar.offset_bottom = -157
	reparar.text = "Reparar  ·  2"
	reparar.focus_mode = Control.FOCUS_NONE
	reparar.pressed.connect(_reparar)

func _dizer(texto: String, segundos := 3.0) -> void:
	aviso.text = texto
	segundos_aviso = segundos

func _ajustar_camera() -> void:
	var tela := get_viewport().get_visible_rect().size
	camera.size = maxf(15.0, 15.0 * tela.y / maxf(tela.x, 1.0))
	camera.position = foco + VISTA
	camera.look_at(foco, Vector3.UP)

func _entrar(nova: Fase) -> void:
	fase = nova
	onda = 0
	match fase:
		Fase.DIA:
			for monstro in inimigos:
				monstro.queue_free()
			inimigos.clear()
			duracao = 75.0
			vida = mini(100, vida + 15)
			_dizer("Golpeie um pinheiro para recolher madeira.")
		Fase.NOITE:
			duracao = 45.0
			_dizer("A noite cai sobre Oakhaven...", 5.0)
			_criar_onda()
		Fase.PREPARO:
			duracao = 75.0
			for monstro in inimigos:
				monstro.queue_free()
			inimigos.clear()
			_dizer("O sino rachou. Prepare a vila para a Lua de Sangue.", 8.0)
		Fase.LUA:
			duracao = 45.0
			_invocar("Ceifador", 0, 2.5, 9)
			_invocar("Matriarca", 2, 2.5, 8)
			_criar_onda()
			_dizer("Lua de Sangue! Derrube os dois chefes antes do amanhecer.", 7.0)
	var cor_mata := Color("#30495c")
	if dia == 13:
		cor_mata = Color("#6b2639")
	terreno.nevoa.set_shader_parameter("cor", cor_mata)
	restante = duracao
	_atualizar_hud()

func _criar_onda() -> void:
	var quantidade := mini(2 + dia, 12)
	var limite := 20
	ate_onda = 16.0
	if fase == Fase.LUA:
		quantidade = 16
		limite = 30
		ate_onda = 10.0
	for i in mini(quantidade, limite - inimigos.size()):
		var setor := (i + onda + dia - 1) % 4
		var lateral := 2.5
		if (floori(i/4.0) + onda) % 2 == 1:
			lateral = -2.5
		_invocar("Errante", setor, lateral, 2 + floori(dia / 5.0))
	onda += 1

func _faixa(alvo: Invasor, raio: float) -> Vector3:
	var normal: Vector3 = Relevo.FRENTES[alvo.setor]
	return normal * raio + Vector3(normal.z, 0, -normal.x) * alvo.lateral

func _invocar(tipo: String, setor: int, lateral: float, hp: int) -> void:
	var alvo := Invasor.new()
	alvo.tipo = tipo
	alvo.hp = hp
	alvo.setor = setor
	alvo.lateral = lateral
	alvo.muro = terreno.celula(_faixa(alvo, 10.5))
	alvo.sprite = Arte.criar_sprite(tipo)
	alvo.add_child(alvo.sprite)
	alvo.position = _faixa(alvo, sorte.randf_range(14.9,18.0))
	alvo.position.y = terreno.altura_em(alvo.position)
	alvo.animacao = sorte.randf() * TAU
	add_child(alvo)
	inimigos.append(alvo)

func _atualizar_hud() -> void:
	var periodo := "Dia"
	if fase == Fase.NOITE:
		periodo = "Noite"
	elif dia == 13:
		periodo = "Lua de Sangue"
	var texto := "%s %d  ·  Vida %d  ·  Madeira %d" % [periodo, dia, vida, madeira]
	if hud.text != texto:
		hud.text = texto
	tempo.value = restante / duracao * 100.0

func _aparencia(peso: float) -> void:
	sol.light_color = sol.light_color.lerp(SOL[fase], peso)
	sol.light_energy = lerpf(sol.light_energy, ENERGIA[fase], peso)
	ambiente.fog_light_color = ambiente.fog_light_color.lerp(CEU[fase], peso)
	ambiente.background_color = ambiente.fog_light_color
	ambiente.ambient_light_color = ambiente.fog_light_color.lightened(0.25)
	var mata := smoothstep(10, 19, Vector2(jogador.position.x,jogador.position.z).length())
	var densidade := lerpf(0.006,0.026,mata)
	if fase == Fase.NOITE or dia == 13:
		densidade = lerpf(0.012,0.041,mata)
	ambiente.fog_density = lerpf(ambiente.fog_density,densidade,peso)

func _andar(alvo: Invasor, destino: Vector3, delta: float) -> bool:
	var vetor := Vector2(destino.x-alvo.position.x, destino.z-alvo.position.z)
	var passo := 1.24 + 0.045 * dia
	if alvo.tipo != "Errante":
		passo = 1.5
	var avanco := vetor.limit_length(passo * delta)
	alvo.position.x += avanco.x
	alvo.position.z += avanco.y
	alvo.position.y = terreno.altura_em(alvo.position)
	var horizontal := vetor.x - vetor.y
	if absf(horizontal) > 0.02:
		alvo.sprite.flip_h = horizontal < 0.0
	alvo.animacao += avanco.length()*6.5
	alvo.sprite.position.y = alvo.sprite.pixel_size*16 + absf(sin(alvo.animacao))*0.075
	return vetor.length() <= passo*delta + 0.005

func _mover_invasor(alvo: Invasor, delta: float) -> void:
	# Os invasores atacam a ombreira do portão. O vão central é transitável.
	alvo.recarga = maxf(0.0, alvo.recarga - delta)
	match alvo.marcha:
		Marcha.APROXIMAR:
			if _andar(alvo, _faixa(alvo,11.5), delta):
				alvo.marcha = Marcha.ROMPER
		Marcha.ROMPER:
			if terreno.muros[alvo.muro].hp == 0:
				alvo.marcha = Marcha.ATRAVESSAR
			elif alvo.recarga <= 0.0:
				var dano := 2
				if alvo.tipo != "Errante":
					dano = 5
				terreno.atingir_muro(alvo.muro,dano)
				alvo.recarga = 1.05
		Marcha.ATRAVESSAR:
			if terreno.muros[alvo.muro].hp > 0:
				var normal: Vector3 = Relevo.FRENTES[alvo.setor]
				if alvo.position.dot(normal) < 10.0:
					alvo.marcha = Marcha.PERSEGUIR
					alvo.trecho = terreno._centro(terreno.celula(alvo.position))
				else:
					alvo.marcha = Marcha.APROXIMAR
			elif _andar(alvo, _faixa(alvo,9.5), delta):
				alvo.marcha = Marcha.PERSEGUIR
				alvo.trecho = alvo.position
		Marcha.PERSEGUIR:
			var alvo_c := terreno.celula(alvo.trecho)
			var atual := terreno.celula(alvo.position)
			if terreno.bloqueio[terreno._indice(alvo_c)] != 0:
				alvo.trecho = terreno._centro(atual)
			var dist := Vector2(alvo.trecho.x-alvo.position.x,alvo.trecho.z-alvo.position.z)
			if dist.length_squared() < 0.001 or atual == terreno.destino:
				alvo.trecho = terreno.proximo_passo(alvo.position,jogador.position)
			if _distancia_jogador(alvo) > 0.82:
				_andar(alvo,alvo.trecho,delta)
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
		if terreno.muros.has(c) and terreno.muros[c].hp > 0:
			return false
	return true

func _physics_process(delta: float) -> void:
	if fase == Fase.FIM:
		return
	relogio += delta
	terreno.atualizar_rotas(jogador.position)
	terreno.iluminar_tochas(relogio,fase != Fase.DIA)
	foco = foco.lerp(jogador.position,1.0-exp(-7.0*delta))
	camera.position = foco + VISTA
	_aparencia(1.0-exp(-1.4*delta))
	$Jogador/Corpo/Lanterna.light_energy = 1.35 + sin(relogio*9.0)*0.12
	invulneravel = maxf(0.0, invulneravel-delta)
	segundos_aviso -= delta
	if segundos_aviso <= 0.0:
		aviso.text = ""
	for alvo: Invasor in inimigos:
		_mover_invasor(alvo,delta)
		if vida <= 0:
			_terminar("O Vigia caiu")
			return
	restante = maxf(0.0,restante-delta)
	if restante <= 0.001:
		_avancar()
	elif fase == Fase.NOITE or fase == Fase.LUA:
		ate_onda -= delta
		if ate_onda <= 0.0:
			_criar_onda()
	if fase != Fase.FIM:
		_atualizar_hud()

func _avancar() -> void:
	match fase:
		Fase.DIA:
			_entrar(Fase.NOITE)
		Fase.NOITE:
			if dia < 12:
				dia += 1
				_entrar(Fase.DIA)
			elif sorte.randf() < 0.40:
				dia = 13
				_entrar(Fase.PREPARO)
			else:
				_terminar("Oakhaven resistiu às doze noites")
		Fase.PREPARO:
			_entrar(Fase.LUA)
		Fase.LUA:
			_terminar("A peste tomou a vila")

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
		alvo.position = terreno.empurrar(alvo.position, rumo.normalized()*0.48)
		alvo.trecho = terreno._centro(terreno.celula(alvo.position))
		if alvo.marcha == Marcha.ROMPER:
			alvo.marcha = Marcha.APROXIMAR
		if alvo.hp <= 0:
			inimigos.remove_at(i)
			alvo.queue_free()
	if not acertou and terreno.cortar_arvore(origem, frente):
		madeira += 3
		_dizer("Pinheiro derrubado  ·  +3 madeira",1.8)
	if fase == Fase.LUA:
		for alvo: Invasor in inimigos:
			if alvo.tipo != "Errante":
				return
		_terminar("Oakhaven foi purificada")

func _reparar() -> void:
	if fase == Fase.FIM:
		return
	if madeira < 2:
		_dizer("O reparo custa 2 madeiras.")
	elif terreno.reparar_perto(jogador.position,inimigos):
		madeira -= 2
		_dizer("Paliçada restaurada  ·  −2 madeira")
		_atualizar_hud()
	else:
		_dizer("Aproxime-se de um trecho danificado e livre.")

func _terminar(mensagem: String) -> void:
	fase = Fase.FIM
	jogador.ativo = false
	jogador.limpar_entrada()
	hud.text = mensagem
	aviso.hide()
	tempo.hide()
	reparar.hide()
	$Interface/HUD/Ataque.hide()
	$Interface/HUD/Analogico.hide()
	reiniciar.show()

func _reiniciar() -> void:
	get_tree().reload_current_scene()

func _input(evento: InputEvent) -> void:
	if not is_node_ready():
		return
	if evento is InputEventKey and evento.pressed and not evento.echo and evento.physical_keycode == KEY_R:
		_reparar()
	elif evento is InputEventScreenTouch and evento.pressed:
		if fase == Fase.FIM and reiniciar.get_global_rect().has_point(evento.position):
			get_viewport().set_input_as_handled()
			_reiniciar()
		elif fase != Fase.FIM and reparar.get_global_rect().has_point(evento.position):
			get_viewport().set_input_as_handled()
			_reparar()
