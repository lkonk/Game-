## Teste dos comandos de gamepad, com eventos simulados e sem ecrã:
##   godot --headless --path . -s testes/teste_gamepad.gd
## Não grava nem lê o save do jogador. Sai com código 1 se algo falhar.
extends SceneTree

var falhas:int = 0

func verificar(nome:String,certo:bool) -> void:
	if certo:
		print("OK     ",nome)
	else:
		falhas += 1
		print("FALHA  ",nome)

func _initialize() -> void:
	change_scene_to_file("res://principal.tscn")
	await create_timer(1.0).timeout
	var jogo:Node = current_scene
	var vigia:Node = jogo.jogador
	var ui:Node = jogo.ui

	await _premir(JOY_BUTTON_A)
	verificar("botão sai do ecrã-título para o menu",jogo.menu == "inicial" and ui.camada_menu.visible)
	verificar("menu tem uma opção com foco",root.gui_get_focus_owner() is Button)
	verificar("gamepad esconde os comandos táteis",not ui.analogico.visible and not ui.acoes.visible)

	# Começar sem iniciar(), que gravaria por cima do save.
	jogo.estado = "jogo"
	jogo.ciclo_dn.iniciar_dia(1)
	jogo.fechar()
	await physics_frame

	var antes:Vector3 = vigia.position
	_eixo(JOY_AXIS_LEFT_Y,-1.0)
	await create_timer(0.5).timeout
	var a_andar:float = antes.distance_to(vigia.position)
	verificar("analógico esquerdo move o Vigia",a_andar > 2.0)
	_botao(JOY_BUTTON_B,true)
	await create_timer(0.2).timeout
	verificar("B segurado corre",vigia.rapido)
	_botao(JOY_BUTTON_B,false)
	_eixo(JOY_AXIS_LEFT_Y,0.0)
	await create_timer(0.1).timeout
	verificar("largar B deixa de correr",not vigia.rapido)

	var orbita:float = vigia.orbita
	_eixo(JOY_AXIS_RIGHT_X,1.0)
	await create_timer(0.3).timeout
	_eixo(JOY_AXIS_RIGHT_X,0.0)
	await process_frame
	verificar("analógico direito roda a câmara para a direita",vigia.orbita < orbita-0.2)

	await _premir(JOY_BUTTON_X)
	verificar("X ataca",vigia.recarga > 0.0)

	jogo.antidotos = 1
	jogo.peste = 50.0
	await _premir(JOY_BUTTON_DPAD_DOWN)
	verificar("direcional para baixo usa o antídoto",jogo.antidotos == 0 and jogo.peste < 20.0)

	jogo.set_physics_process(false)
	jogo.acao_contexto = "forja"
	await _premir(JOY_BUTTON_A)
	verificar("A interage (abre a forja)",jogo.menu != "" and ui.camada_menu.visible)
	await _premir(JOY_BUTTON_B)
	verificar("B fecha o menu da forja",jogo.menu == "" and not ui.camada_menu.visible)

	await _premir(JOY_BUTTON_START)
	verificar("Start abre a pausa",jogo.menu == "pausa")
	var foco:Control = root.gui_get_focus_owner()
	await _premir(JOY_BUTTON_DPAD_RIGHT)
	verificar("direcional muda o foco no menu",root.gui_get_focus_owner() != foco)
	await _premir(JOY_BUTTON_A)
	verificar("A escolhe a opção (Inventário)",ui.titulo_menu.text == "INVENTÁRIO")
	await _premir(JOY_BUTTON_B)
	verificar("B recua para a pausa",jogo.menu == "pausa" and ui.titulo_menu.text == "MENU")
	await _premir(JOY_BUTTON_B)
	verificar("B na pausa volta ao jogo",jogo.menu == "")

	Input.joy_connection_changed.emit(0,false)
	await process_frame
	verificar("desligar o gamepad pausa e devolve o toque",jogo.menu == "pausa" and ui.analogico.visible)

	print("Falhas: ",falhas)
	quit(mini(falhas,1))

func _botao(indice:JoyButton,premido:bool) -> void:
	var e:InputEventJoypadButton = InputEventJoypadButton.new()
	e.button_index = indice
	e.pressed = premido
	if premido:
		e.pressure = 1.0
	Input.parse_input_event(e)

func _eixo(eixo:JoyAxis,valor:float) -> void:
	var e:InputEventJoypadMotion = InputEventJoypadMotion.new()
	e.axis = eixo
	e.axis_value = valor
	Input.parse_input_event(e)

func _premir(indice:JoyButton) -> void:
	_botao(indice,true)
	await process_frame
	await physics_frame
	await process_frame
	_botao(indice,false)
	await process_frame
	await process_frame
	await process_frame
