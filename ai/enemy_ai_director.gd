## EnemyAIDirector: cérebro central dos inimigos. Em cada passo de física decide só para um lote
## pequeno de inimigos (rotação circular), por isso as consultas caras (rotas A*, procura do alvo
## mais próximo, pontos de cerco) ficam espalhadas por vários quadros; os inimigos apenas executam
## o movimento local nos seus estados (entities/enemies/enemy_states.gd).
##
## Pontos de cerco: cada portão expõe slots ao longo do perímetro (PortaoEstado.posicao_slot) e o
## diretor reparte os inimigos por eles em vez de os empilhar num só ponto.
## Contrato com o ctx (game_manager): terra, jogador, inimigos, portao_estado(id),
## guarda_proximo(posicao, raio), vigia_exposto(ator).
class_name EnemyAIDirector
extends RefCounted

const AtorScript = preload("res://entities/ator.gd")
const EnemyArchetypeScript = preload("res://data/enemy_archetype.gd")

## Quantos inimigos o diretor reavalia por passo de física.
const POR_QUADRO:int = 4
const ALCANCE_PERSEGUICAO:float = 8.0
const DISTANCIA_FLANCO:float = 0.8

var ctx:Object
var _cursor:int = 0

func _init(contexto:Object) -> void:
	ctx = contexto

func tick(_dt:float) -> void:
	var lista:Array = ctx.inimigos
	var n:int = lista.size()
	if n == 0:
		return
	var lote:int = mini(POR_QUADRO,n)
	for k in lote:
		var e = lista[_cursor%n]
		_cursor += 1
		if not e.morto:
			decidir(e)

## Escolhe alvo, ponto de cerco e rota de um inimigo (também chamado ao nascer).
func decidir(e) -> void:
	if e.arq.is_flanker:
		_decidir_flanqueador(e)
		return
	var anel:int = ctx.terra.setor
	if e.setor != anel:
		_mudar_de_anel(e,anel)
	var portao = ctx.portao_estado(e.gate_id)
	if portao == null:
		return
	if e.slot < 0:
		_reservar(e,portao)
	var ponto_cerco:Vector3 = e.alvo_pos
	if e.slot >= 0:
		ponto_cerco = portao.posicao_slot(e.slot)
	else:
		ponto_cerco = _ponto_de_espera(e,portao)
	_escolher_alvo(e)
	if e.alvo_tipo == AtorScript.Alvo.PORTAO:
		e.alvo_pos = ponto_cerco
		var sem_rota:bool = e.rota.is_empty() or e.passo >= e.rota.size()
		if sem_rota and e.distancia_plana(ponto_cerco) > 1.8:
			e.rota = ctx.terra.caminho(e.p,ponto_cerco)
			e.passo = 0

func remover(e) -> void:
	var portao = ctx.portao_estado(e.gate_id)
	if portao != null:
		portao.libertar_slot(e.slot,e)
	e.slot = -1
	e.alvo_ator = null

func _mudar_de_anel(e,anel:int) -> void:
	var antigo = ctx.portao_estado(e.gate_id)
	if antigo != null:
		antigo.libertar_slot(e.slot,e)
	e.setor = anel
	e.gate_id = anel*4+e.face
	e.slot = -1
	e.rota = PackedVector2Array()
	e.passo = 0

func _reservar(e,portao) -> void:
	e.slot = portao.reservar_slot(e)

# Sem slot livre o inimigo espera um pouco mais atrás, num ponto do perímetro à sua escolha.
func _ponto_de_espera(e,portao) -> Vector3:
	var n:Vector3 = portao.d.n
	var base:Vector3 = portao.posicao_slot(e.id%portao.slots.size())
	return base+n*2.6

func _escolher_alvo(e) -> void:
	var arq = e.arq
	var jogador = ctx.jogador
	var distancia_vigia:float = e.distancia_plana(jogador.position)
	var vigia_acessivel:bool = ctx.vigia_exposto(e) and not jogador.morto
	var alcance_busca:float = arq.attack_range+3.0
	var jogador_ao_alcance:bool = vigia_acessivel and (distancia_vigia < alcance_busca or e.emboscada)
	if arq.target_priority == EnemyArchetypeScript.Prioridade.JOGADOR and vigia_acessivel and distancia_vigia < ALCANCE_PERSEGUICAO:
		jogador_ao_alcance = true
	var defensor = ctx.guarda_proximo(e.p,alcance_busca)
	var tipo:int = AtorScript.Alvo.PORTAO
	var alvo = null
	match arq.target_priority:
		EnemyArchetypeScript.Prioridade.JOGADOR:
			if jogador_ao_alcance:
				tipo = AtorScript.Alvo.JOGADOR
			elif defensor != null:
				tipo = AtorScript.Alvo.DEFENSOR
		EnemyArchetypeScript.Prioridade.DEFENSOR:
			if defensor != null:
				tipo = AtorScript.Alvo.DEFENSOR
			elif jogador_ao_alcance:
				tipo = AtorScript.Alvo.JOGADOR
		_:
			if jogador_ao_alcance and distancia_vigia < arq.attack_range+1.0:
				tipo = AtorScript.Alvo.JOGADOR
			elif defensor != null and e.distancia_plana(defensor.p) < arq.attack_range+1.0:
				tipo = AtorScript.Alvo.DEFENSOR
	if tipo == AtorScript.Alvo.DEFENSOR:
		alvo = defensor
	if e.emboscada and vigia_acessivel:
		tipo = AtorScript.Alvo.JOGADOR
		alvo = null
	e.alvo_tipo = tipo
	e.alvo_ator = alvo

# Vampiro: nunca vai ao portão. Escolhe o defensor mais próximo (ou o Vigia) e um ponto de flanco.
func _decidir_flanqueador(e) -> void:
	var defensor = ctx.guarda_proximo(e.p,60.0)
	var alvo_pos:Vector3 = ctx.jogador.position
	if defensor != null:
		e.alvo_tipo = AtorScript.Alvo.DEFENSOR
		e.alvo_ator = defensor
		alvo_pos = defensor.p
	elif not ctx.jogador.morto:
		e.alvo_tipo = AtorScript.Alvo.JOGADOR
		e.alvo_ator = null
	else:
		e.alvo_tipo = AtorScript.Alvo.NENHUM
		e.alvo_ator = null
	var para_o_vampiro:Vector3 = Vector3(e.p.x-alvo_pos.x,0,e.p.z-alvo_pos.z)
	if para_o_vampiro.length_squared() < 0.01:
		para_o_vampiro = Vector3.BACK
	var lado:float = 1.0
	if e.id%2 == 0:
		lado = -1.0
	var direcao:Vector3 = para_o_vampiro.normalized().rotated(Vector3.UP,lado*0.9)
	e.alvo_pos = alvo_pos+direcao*(e.arq.attack_range*DISTANCIA_FLANCO)
