# jogador.gd
# O Vigia de Oakhaven: simulação (movimento, vigor, golpe, dano) do protagonista. Toda a animação e
# o desenho vêm do rig 3D partilhado em rig_3d.gd; aqui só se dão ordens ao rig e se ouvem os seus
# eventos. Contratos de sinais:
#   golpe, hit_window_opened : a lâmina entra na janela de dano (o game_manager aplica o golpe)
#   animation_finished(nome) : terminou attack ou hurt
#   died                     : a queda e a dissolução da morte acabaram
#   passo(pedra)             : um pé assentou no chão
extends CharacterBody3D

const Rig = preload("res://rig_3d.gd")
const PlayerStates = preload("res://entities/player/player_states.gd")
const CombateAtorScript = preload("res://systems/combat/combate_ator.gd")
const CENA_COMBATE:PackedScene = preload("res://systems/combat/vigia_combate.tscn")

signal golpe
signal hit_window_opened
signal animation_finished(nome:String)
signal died
signal passo(pedra:bool)

const ATAQUE_DURACAO = 0.42
const ATAQUE_RECARGA = 0.52
const DOR_DURACAO = 0.3
## Alcance da espada até à superfície do corpo do alvo, e ganho por nível.
const ALCANCE_GOLPE:float = 2.1
const ALCANCE_POR_NIVEL:float = 0.55
const DANO_BASE:int = 2
const REDUCAO_POR_ARMADURA:float = 1.8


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
var armadura:int = 0:
	set(valor):
		armadura = valor
		atualizar_defesa()
var nivel:int = 0
var runa = 0
var golpe_t = 0.0
var impulso = Vector3.ZERO
var recarga = 0.0
var dor = 0.0
var vento = 0.3
var combate:CombateAtorScript
var rig: Node3D
var estado_anim = {}
var maquina
var _vigor_emitido:float = 100.0
var pes_alvo = Vector2.ZERO
var lanterna:OmniLight3D
var poeira = CPUParticles3D.new()
var corte = MeshInstance3D.new()
var seta = MeshInstance3D.new()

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
	combate = CENA_COMBATE.instantiate()
	add_child(combate)
	combate.ativar(self,vida_maxima())
	atualizar_defesa()
	rig = Rig.criar_rig("Vigia",1.85,0)
	add_child(rig)
	estado_anim = Rig.novo_estado(1.85,0.0,7.5)
	maquina = PlayerStates.criar_maquina(self)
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
	atualizar_defesa()
	EventBus.armor_level_changed.emit(nivel)
	Rig.definir_brilho(rig,nivel)

func vida_maxima() -> float:
	return 100.0+armadura*25.0+nivel*15.0

# Leva a armadura e a consagração aos componentes (vida máxima e redução de dano).
func atualizar_defesa() -> void:
	if combate == null:
		return
	combate.saude.definir_maximo(vida_maxima())
	combate.hurtbox.reducao = armadura*REDUCAO_POR_ARMADURA

func dano_golpe() -> int:
	return DANO_BASE+espada

# Golpe da espada pelos componentes. Devolve quantos inimigos foram atingidos.
func golpear_alvos() -> int:
	combate.hitbox.definir_alcance(ALCANCE_GOLPE+ALCANCE_POR_NIVEL*espada)
	return combate.hitbox.golpear(Golpe.new(float(dano_golpe()),global_position,rumo))

func apontar(q:Vector3):
	var d = Vector3(q.x-position.x,0,q.z-position.z).normalized()
	seta.position = d*1.35+Vector3.UP*.18
	seta.rotation = Vector3(PI/2,atan2(d.x,d.z),0)
	seta.show()

func atacar():
	if ativo and not morto and recarga<=0 and estado_anim.acao!="hurt":
		golpe_t = ATAQUE_DURACAO
		recarga = ATAQUE_RECARGA
		Rig.iniciar_acao(estado_anim,"attack",ATAQUE_DURACAO)
		maquina.transicionar(&"atacar")

# Dano recebido: recuo para longe da origem, tremor e flash vermelho (estado HURT).
func receber_golpe(origem:Vector3,forca:float):
	if morto:
		return
	dor = DOR_DURACAO
	var fuga = Vector3(position.x-origem.x,0,position.z-origem.z)
	if fuga.length_squared()>0.0001:
		impulso = fuga.normalized()*forca
	if estado_anim.acao!="attack":
		Rig.iniciar_acao(estado_anim,"hurt",DOR_DURACAO)
		maquina.transicionar(&"ferido")

# Derrota (estado DEAD): cai, dissolve e avisa o game_manager.
func morrer():
	if morto:
		return
	morto = true
	ativo = false
	combate.hurtbox.definir_ativo(false)
	velocity = Vector3.ZERO
	Rig.iniciar_acao(estado_anim,"dead",1.6)
	maquina.transicionar(&"morto")

# O rig anuncia o que acontece na animação; o Vigia converte isso em simulação e sinais.
func reagir_a_eventos():
	for evento in Rig.coletar_eventos(estado_anim):
		if evento=="hit_window_opened":
			impulso = rumo*4.2
			hit_window_opened.emit()
			golpe.emit()
		elif evento=="died":
			died.emit()
		elif evento.begins_with("animation_finished:"):
			animation_finished.emit(evento.substr(19))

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
	if not ativo and not morto:
		poeira.emitting = false
		return
	maquina.physics_update(dt)

func _unhandled_input(evento:InputEvent):
	if ativo and maquina != null:
		maquina.handle_input(evento)

# Movimento comum aos estados: entrada, corrida e vigor, colisão e escadas. Devolve true se andou.
# fator = multiplicador de velocidade do estado (atacar e ferido abrandam o corpo).
func aplicar_movimento(dt:float,fator:float) -> bool:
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
	if absf(vigor-_vigor_emitido) >= 1.0:
		_vigor_emitido = vigor
		EventBus.player_vigor_changed.emit(vigor)
	vel *= fator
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
	return d.length_squared()>.01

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
	estado_anim.rumo = rumo
	estado_anim.vel = velocidade_plana
	var vento_capa = vento
	if velocidade_plana>0.3:
		vento_capa += 0.5
	if Rig.animar(rig,estado_anim,Vector3.ZERO,dt,base_camera(),vento_capa):
		passo.emit(maxf(absf(position.x),absf(position.z))<114)
	reagir_a_eventos()
	# A lanterna segue o cinto: lado esquerdo do Vigia, ligeiramente à frente, balançando no passo.
	var esquerda = -Vector3(rumo.x,0,rumo.z).normalized().cross(Vector3.UP)
	lanterna.position = esquerda*0.32+rumo*0.1+Vector3.UP*(1.0+sin(estado_anim.fase)*0.03)
	poeira.emitting = rapido and velocidade_plana>0.35 and is_on_floor()
	var golpeando = golpe_t>0 and decorrido>=ATAQUE_DURACAO*0.35 and decorrido<ATAQUE_DURACAO*0.62
	corte.visible = golpeando
	corte.rotation.y = atan2(-rumo.x,-rumo.z)+(decorrido/ATAQUE_DURACAO-0.48)*-6.0
	corte.scale = Vector3.ONE*(1+espada*.22)

