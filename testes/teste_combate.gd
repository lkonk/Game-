## Teste do combate por componentes, sem ecrã:
##   godot --headless --path . -s testes/teste_combate.gd
## Usa a cena principal real, mas nunca toca no save do jogador. Sai com código 1 se algo falhar.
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
	# Congelar a simulação: o teste comanda cada golpe.
	jogo.set_physics_process(false)
	vigia.set_physics_process(false)
	vigia.set_process(false)
	var arq:Resource = load("res://data/inimigos/rastejador.tres")
	vigia.rumo = Vector3.FORWARD
	var p:Vector3 = vigia.position

	# --- Vigia ataca ---
	var frente:Object = _criar(jogo,arq,p+Vector3.FORWARD*1.8,5)
	var costas:Object = _criar(jogo,arq,p+Vector3.BACK*1.8,5)
	var longe:Object = _criar(jogo,arq,p+Vector3.FORWARD*2.8,5)
	await physics_frame
	await physics_frame
	verificar("inimigo recebe componentes",frente.combate != null)
	jogo.golpear()
	verificar("golpe acerta à frente (5 -> 3)",frente.pv == 3)
	verificar("golpe não acerta nas costas",costas.pv == 5)
	verificar("golpe não acerta fora do alcance",longe.pv == 5)
	verificar("inimigo atingido recua e fica atordoado",frente.maquina.nome_atual == &"atordoado")
	jogo.ferir(costas,2)
	verificar("espinhos e braseiros usam a mesma vida",costas.combate.saude.hp == 3.0)
	vigia.espada = 1
	jogo.golpear()
	verificar("espada nv.1 chega mais longe e fere 3",longe.pv == 2)
	vigia.espada = 0

	# --- Morte e ObjectPool ---
	var no_combate:Node = costas.combate
	jogo.ferir(costas,99)
	verificar("morte tira o inimigo da lista",costas.morto and not jogo.inimigos.has(costas))
	verificar("morte desliga a hurtbox",costas.combate == null and no_combate.hurtbox.collision_layer == 0)
	verificar("vida final fica no ator",costas.pv == 0)
	var novo:Object = _criar(jogo,arq,p+Vector3.LEFT*30.0,7)
	verificar("cena de combate é reutilizada com vida nova",novo.combate == no_combate and novo.pv == 7)
	verificar("hurtbox reutilizada volta a estar ativa",no_combate.hurtbox.collision_layer == 8)

	# --- Inimigo ataca ---
	var vida_antes:float = jogo.vida
	var peste_antes:float = jogo.peste
	var perto:Object = _criar(jogo,arq,p+Vector3.RIGHT*1.5,5)
	await physics_frame
	await physics_frame
	var dano:float = jogo.dano_inimigo(perto)
	jogo.golpe_inimigo(perto)
	verificar("Rastejador fere o Vigia",is_equal_approx(jogo.vida,vida_antes-maxf(1.0,dano)))
	verificar("Rastejador transmite peste",jogo.peste > peste_antes)
	vida_antes = jogo.vida
	jogo.golpe_inimigo(novo)
	verificar("Rastejador longe não fere",jogo.vida == vida_antes)
	vigia.armadura = 3
	verificar("armadura sobe a vida máxima",vigia.combate.saude.hp_max == 175.0)
	jogo.dano_vigia(10.0,0.0)
	verificar("armadura reduz o dano (10 -> 4.6)",is_equal_approx(jogo.vida,vida_antes-4.6))
	vida_antes = jogo.vida
	jogo.dano_vigia(1.0,0.0)
	verificar("dano mínimo é 1",is_equal_approx(jogo.vida,vida_antes-1.0))
	jogo.vida = 999.0
	verificar("cura não passa do máximo",jogo.vida == 175.0)
	vigia.morrer()
	jogo.dano_vigia(10.0,0.0)
	verificar("Vigia morto não leva dano",jogo.vida == 175.0)

	# --- Inimigo sem componentes continua a funcionar ---
	var bruto:Object = _criar(jogo,load("res://data/inimigos/bruto.tres"),p+Vector3.FORWARD*1.5,9)
	jogo.golpear()
	verificar("Bruto (sem componentes) ainda leva dano",bruto.combate == null and bruto.pv == 7)

	print("Falhas: ",falhas)
	quit(mini(falhas,1))

func _criar(jogo:Node,arq:Resource,p:Vector3,pv:int) -> Object:
	var a:Object = jogo.criar_inimigo(arq,2)
	jogo.mover(a,p,0.0)
	if a.combate != null:
		a.combate.saude.reiniciar(float(pv))
	a.pv_max = pv
	a.pv = pv
	return a
