## StateMachine: guarda os estados nomeados de um dono e encaminha physics_update/handle_input
## para o estado atual. Chamar limpar() quando o dono é libertado (State.dono e
## StateMachine.estados formam um ciclo de referências que o RefCounted não desfaz sozinho).
class_name StateMachine
extends RefCounted

signal estado_mudou(de:StringName,para:StringName)

var dono:Object
var estados:Dictionary = {}
var atual:State
var nome_atual:StringName = &""

func _init(dono_da_maquina:Object) -> void:
	dono = dono_da_maquina

func adicionar(nome:StringName,estado:State) -> void:
	estado.dono = dono
	estado.maquina = self
	estados[nome] = estado

func iniciar(nome:StringName) -> void:
	if not estados.has(nome):
		push_error("StateMachine: estado inexistente: %s" % nome)
		return
	nome_atual = nome
	atual = estados[nome]
	atual.enter(&"")

func transicionar(nome:StringName) -> void:
	if not estados.has(nome) or nome == nome_atual:
		return
	var anterior:StringName = nome_atual
	if atual != null:
		atual.exit(nome)
	nome_atual = nome
	atual = estados[nome]
	atual.enter(anterior)
	estado_mudou.emit(anterior,nome)

func physics_update(dt:float) -> void:
	if atual != null:
		atual.physics_update(dt)

func handle_input(evento:InputEvent) -> void:
	if atual != null:
		atual.handle_input(evento)

func limpar() -> void:
	for nome in estados:
		var estado:State = estados[nome]
		estado.dono = null
		estado.maquina = null
	estados.clear()
	atual = null
	dono = null
