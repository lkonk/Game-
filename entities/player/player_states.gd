## Estados do Vigia (StateMachine + State), os mesmos contratos usados pelos inimigos:
## enter / exit / physics_update / handle_input. O dono é o CharacterBody3D de jogador.gd, que
## expõe aplicar_movimento(), atacar_agora(), vigor/recarga e os temporizadores golpe_t e dor.
## Parado e Mover tratam a entrada; Atacar e Ferido abrandam o corpo; Morto só deixa cair.
extends RefCounted

const StateScript = preload("res://systems/state_machine/state.gd")
const StateMachineScript = preload("res://systems/state_machine/state_machine.gd")

const FATOR_ATAQUE:float = 0.45
const FATOR_DOR:float = 0.35

static func criar_maquina(vigia:Object) -> StateMachineScript:
	var m:StateMachineScript = StateMachineScript.new(vigia)
	m.adicionar(&"parado",Parado.new())
	m.adicionar(&"mover",Mover.new())
	m.adicionar(&"atacar",Atacar.new())
	m.adicionar(&"ferido",Ferido.new())
	m.adicionar(&"morto",Morto.new())
	m.iniciar(&"parado")
	return m

# --- Entrada comum: ataque pela tecla Espaço (o botão da interface chama atacar() direto) ---
class EstadoMovel extends StateScript:
	func handle_input(evento:InputEvent) -> void:
		if evento is InputEventKey and evento.pressed and not evento.echo and evento.physical_keycode == KEY_SPACE:
			dono.atacar()

	func _tratar_entrada(dt:float,fator:float) -> bool:
		var vigia = dono
		vigia.recarga = maxf(0.0,vigia.recarga-dt)
		var movendo:bool = vigia.aplicar_movimento(dt,fator)
		if Input.is_physical_key_pressed(KEY_SPACE):
			vigia.atacar()
		return movendo

class Parado extends EstadoMovel:
	func physics_update(dt:float) -> void:
		if dono.morto:
			transicionar(&"morto")
			return
		if _tratar_entrada(dt,1.0):
			transicionar(&"mover")

class Mover extends EstadoMovel:
	func physics_update(dt:float) -> void:
		if dono.morto:
			transicionar(&"morto")
			return
		if not _tratar_entrada(dt,1.0):
			transicionar(&"parado")

# Atacar: o golpe dura ATAQUE_DURACAO; a janela de dano abre no rig (hit_window_opened).
class Atacar extends StateScript:
	func physics_update(dt:float) -> void:
		var vigia = dono
		if vigia.morto:
			transicionar(&"morto")
			return
		vigia.recarga = maxf(0.0,vigia.recarga-dt)
		vigia.aplicar_movimento(dt,FATOR_ATAQUE)
		if vigia.golpe_t <= 0.0:
			transicionar(&"parado")

class Ferido extends StateScript:
	func physics_update(dt:float) -> void:
		var vigia = dono
		if vigia.morto:
			transicionar(&"morto")
			return
		vigia.recarga = maxf(0.0,vigia.recarga-dt)
		vigia.aplicar_movimento(dt,FATOR_DOR)
		if vigia.dor <= 0.0:
			transicionar(&"parado")

class Morto extends StateScript:
	func physics_update(dt:float) -> void:
		var vigia = dono
		vigia.velocity.x = 0.0
		vigia.velocity.z = 0.0
		vigia.velocity.y -= 22.0*dt
		vigia.move_and_slide()
