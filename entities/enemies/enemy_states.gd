## Estados dos inimigos (StateMachine + State). Cada estado só executa o que o Diretor de IA decidiu:
## o diretor escolhe alvo e ponto de cerco em lote; aqui há movimento local, golpes e reações.
## Contrato com quem simula (Ator.ctx, o game_manager): terra, jogador, mover(), atacar_ator(),
## golpe_inimigo(), dano_vigia(), dano_guarda(), dano_portao(), dano_inimigo(), infeccao_inimigo(),
## velocidade_inimigo(), vigia_exposto(), livre_para_inimigo(), arena_centro().
extends RefCounted

const StateScript = preload("res://systems/state_machine/state.gd")
const StateMachineScript = preload("res://systems/state_machine/state_machine.gd")
const AtorScript = preload("res://entities/ator.gd")

const ALCANCE_PERSEGUICAO:float = 8.0
const ATRASO_GOLPE_PORTAO:float = 0.32
const DURACAO_ATAQUE_PORTAO:float = 0.9
const RAIO_ARENA:float = 15.0

## Cria a máquina de um inimigo. O estado inicial depende do arquétipo.
static func criar_maquina(ator:Object) -> StateMachineScript:
	var m:StateMachineScript = StateMachineScript.new(ator)
	m.adicionar(&"avancar",Avancar.new())
	m.adicionar(&"atacar_portao",AtacarPortao.new())
	m.adicionar(&"preparar",Preparar.new())
	m.adicionar(&"atordoado",Atordoado.new())
	m.adicionar(&"flanquear",Flanquear.new())
	m.adicionar(&"arena",Arena.new())
	m.adicionar(&"morrer",Morrer.new())
	m.iniciar(ator.estado_base)
	return m

# ---------------------------------------------------------------------------
# Avançar: segue a rota até ao ponto de cerco, persegue o Vigia se for o alvo e golpeia quem
# estiver ao alcance. Ao chegar ao ponto de cerco passa a atacar o portão.
# ---------------------------------------------------------------------------
class Avancar extends StateScript:
	func physics_update(dt:float) -> void:
		var a = dono
		var ctx = a.ctx
		var jogador = ctx.jogador
		var distancia_vigia:float = a.distancia_plana(jogador.position)
		var alcance:float = a.arq.attack_range
		if a.cd <= 0.0:
			if a.alvo_tipo == AtorScript.Alvo.JOGADOR and distancia_vigia < alcance and ctx.vigia_exposto(a) and not jogador.morto:
				transicionar(&"preparar")
				return
			if a.alvo_tipo == AtorScript.Alvo.DEFENSOR and a.alvo_ator != null:
				var defensor = a.alvo_ator
				if defensor.vivo() and a.distancia_plana(defensor.p) < alcance+0.6:
					transicionar(&"preparar")
					return
		var nova:Vector3 = a.p
		if a.alvo_tipo == AtorScript.Alvo.JOGADOR and distancia_vigia < ALCANCE_PERSEGUICAO and distancia_vigia > 1.2 and ctx.vigia_exposto(a):
			var q:Vector3 = ctx.terra.pe(a.p.move_toward(jogador.position,ctx.velocidade_inimigo(a)*1.2*dt))
			if ctx.livre_para_inimigo(q):
				nova = q
				a.rota = PackedVector2Array()
		elif a.passo < a.rota.size():
			var ponto:Vector2 = a.rota[a.passo]
			var destino:Vector3 = ctx.terra.pe(Vector3(ponto.x,0,ponto.y))
			nova = ctx.terra.pe(a.p.move_toward(destino,ctx.velocidade_inimigo(a)*dt))
			if Vector2(nova.x,nova.z).distance_to(ponto) < 0.08:
				a.passo += 1
		elif a.alvo_tipo == AtorScript.Alvo.PORTAO and a.slot >= 0 and a.cd <= 0.0:
			if a.distancia_plana(a.alvo_pos) < 1.8:
				transicionar(&"atacar_portao")
				return
		ctx.mover(a,nova,dt)

# ---------------------------------------------------------------------------
# Atacar o portão: gesto de golpe e dano ao portão no instante do impacto.
# ---------------------------------------------------------------------------
class AtacarPortao extends StateScript:
	func enter(_anterior:StringName) -> void:
		var a = dono
		a.preparo = ATRASO_GOLPE_PORTAO
		var portao = a.ctx.portao_estado(a.gate_id)
		if portao != null:
			a.ctx.atacar_ator(a,DURACAO_ATAQUE_PORTAO,portao.d.p)

	func physics_update(dt:float) -> void:
		var a = dono
		a.preparo -= dt
		a.ctx.mover(a,a.p,dt)
		if a.preparo <= 0.0:
			a.ctx.dano_portao(a)
			a.cd = a.arq.attack_interval*1.1
			transicionar(a.estado_base)

	func exit(_proximo:StringName) -> void:
		dono.preparo = 0.0

# ---------------------------------------------------------------------------
# Preparar: antecipação telegrafada (a.arq.windup) e só fere se o alvo continuar ao alcance.
# ---------------------------------------------------------------------------
class Preparar extends StateScript:
	func enter(_anterior:StringName) -> void:
		var a = dono
		a.preparo = a.arq.windup
		var alvo:Vector3 = a.ctx.jogador.position
		if a.alvo_tipo == AtorScript.Alvo.DEFENSOR and a.alvo_ator != null:
			alvo = a.alvo_ator.p
		a.ctx.atacar_ator(a,a.preparo/0.4,alvo)

	func physics_update(dt:float) -> void:
		var a = dono
		a.preparo -= dt
		a.ctx.mover(a,a.p,dt)
		if a.preparo <= 0.0:
			_resolver(a)
			a.cd = a.arq.attack_interval
			transicionar(a.estado_base)

	func _resolver(a) -> void:
		var ctx = a.ctx
		var alcance:float = a.arq.attack_range
		if a.alvo_tipo == AtorScript.Alvo.DEFENSOR and a.alvo_ator != null:
			var defensor = a.alvo_ator
			if defensor.vivo() and a.distancia_plana(defensor.p) < alcance+0.8:
				ctx.dano_guarda(defensor,ctx.dano_inimigo(a),a.p)
				return
		if a.alvo_tipo == AtorScript.Alvo.JOGADOR and a.combate != null:
			if ctx.vigia_exposto(a) or a.arq.is_flanker:
				ctx.golpe_inimigo(a)
			return
		if a.alvo_tipo == AtorScript.Alvo.JOGADOR:
			if not ctx.jogador.morto and a.distancia_plana(ctx.jogador.position) < alcance+0.5 and (ctx.vigia_exposto(a) or a.arq.is_flanker):
				ctx.dano_vigia(ctx.dano_inimigo(a),ctx.infeccao_inimigo(a),a.p)

	func exit(_proximo:StringName) -> void:
		dono.preparo = 0.0

# ---------------------------------------------------------------------------
# Atordoado: recuo e pausa curta ao ser atingido; interrompe qualquer ataque em curso.
# ---------------------------------------------------------------------------
class Atordoado extends StateScript:
	func enter(_anterior:StringName) -> void:
		dono.atordoado = 0.35
		dono.preparo = 0.0

	func physics_update(dt:float) -> void:
		var a = dono
		a.atordoado = maxf(0.0,a.atordoado-dt)
		a.ctx.mover(a,a.p,dt)
		if a.atordoado <= 0.0:
			transicionar(a.estado_base)

# ---------------------------------------------------------------------------
# Flanquear (vampiro): voa à volta das defesas, ignora o portão e ataca defensores e o Vigia
# a partir de um ponto lateral escolhido pelo diretor.
# ---------------------------------------------------------------------------
class Flanquear extends StateScript:
	func physics_update(dt:float) -> void:
		var a = dono
		var ctx = a.ctx
		var alvo_pos:Vector3 = a.alvo_pos
		var alcance:float = a.arq.attack_range
		var distancia_alvo:float = a.distancia_plana(alvo_pos)
		var alvo_real:Vector3 = alvo_pos
		if a.alvo_tipo == AtorScript.Alvo.JOGADOR:
			alvo_real = ctx.jogador.position
		elif a.alvo_tipo == AtorScript.Alvo.DEFENSOR and a.alvo_ator != null:
			alvo_real = a.alvo_ator.p
		if a.cd <= 0.0 and a.distancia_plana(alvo_real) < alcance+0.4 and a.alvo_tipo != AtorScript.Alvo.NENHUM:
			transicionar(&"preparar")
			return
		var nova:Vector3 = a.p
		if distancia_alvo > 0.6:
			var plano:Vector3 = a.p.move_toward(Vector3(alvo_pos.x,a.p.y,alvo_pos.z),ctx.velocidade_inimigo(a)*dt)
			nova = ctx.terra.pe(plano)
			nova.y += 0.8
		ctx.mover(a,nova,dt)

# ---------------------------------------------------------------------------
# Arena (vampiro da Arena Secreta): persegue o Vigia dentro da plataforma, golpeia de perto e
# solta um guincho em área de tempos a tempos.
# ---------------------------------------------------------------------------
class Arena extends StateScript:
	func physics_update(dt:float) -> void:
		var a = dono
		var ctx = a.ctx
		var centro:Vector3 = ctx.arena_centro()
		var jogador = ctx.jogador
		var alvo:Vector3 = Vector3(jogador.position.x,centro.y,jogador.position.z)
		var distancia:float = a.p.distance_to(alvo)
		a.especial -= dt
		var nova:Vector3 = a.p
		if jogador.position.distance_to(centro) > 30.0 or jogador.morto:
			ctx.mover(a,nova,dt)
			return
		if distancia > 2.2:
			nova = a.p.move_toward(alvo,ctx.velocidade_inimigo(a)*dt)
			nova.x = clampf(nova.x,centro.x-RAIO_ARENA,centro.x+RAIO_ARENA)
			nova.z = clampf(nova.z,centro.z-RAIO_ARENA,centro.z+RAIO_ARENA)
			nova.y = centro.y
		if distancia < 2.8 and a.cd <= 0.0:
			ctx.atacar_ator(a,0.8,alvo)
			ctx.dano_vigia(ctx.dano_inimigo(a),ctx.infeccao_inimigo(a),a.p)
			a.cd = a.arq.attack_interval
			ctx.tocar("fera2")
		elif a.especial <= 0.0:
			a.especial = 7.0
			ctx.atacar_ator(a,1.0,alvo)
			ctx.tocar("portal")
			if distancia < 7.0:
				ctx.dano_vigia(6.0,8.0,a.p)
				ctx.notificar("O guincho do Vampiro Alado rasga a noite!")
		ctx.mover(a,nova,dt)

# ---------------------------------------------------------------------------
# Morrer: o corpo fica a animar a queda (game_manager.cadaveres_tick); aqui só se liberta o cerco.
# ---------------------------------------------------------------------------
class Morrer extends StateScript:
	func enter(_anterior:StringName) -> void:
		var a = dono
		a.ctx.diretor.remover(a)
