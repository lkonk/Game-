## State: estado base reutilizável (Vigia e inimigos). O dono é quem simula (Ator ou o próprio
## CharacterBody3D do Vigia); a máquina é atribuída por StateMachine.adicionar().
## Contrato: enter/exit ao entrar/sair, physics_update a cada passo de física e handle_input
## para eventos de entrada. Para trocar de estado chama-se transicionar().
class_name State
extends RefCounted

var dono:Object
var maquina:RefCounted

func enter(_anterior:StringName) -> void:
	pass

func exit(_proximo:StringName) -> void:
	pass

func physics_update(_dt:float) -> void:
	pass

func handle_input(_evento:InputEvent) -> void:
	pass

func transicionar(nome:StringName) -> void:
	if maquina != null:
		maquina.transicionar(nome)
