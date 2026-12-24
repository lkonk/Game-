## Ator: dados de simulação de qualquer personagem móvel (inimigo, defensor, morador, chefe).
## Um RefCounted simples (sem nó por ator); o desenho é o rig 3D "s" (rig_3d.gd), obtido do
## ObjectPool e devolvido ao morrer. Os campos antes viviam em dicionários do game_manager.
class_name Ator
extends RefCounted

const CombateAtorScript = preload("res://systems/combat/combate_ator.gd")

enum Alvo { NENHUM, PORTAO, DEFENSOR, JOGADOR }

static var _proximo_id:int = 1

var id:int
var tipo:String = ""
var variante:int = 0
var chave_pool:StringName = &""
## Raiz do rig 2.5D (Node3D nos pés).
var s:Node3D
var p:Vector3 = Vector3.ZERO
var h:float = 1.8
## Componentes de combate (null nos atores que ainda usam dano por distância).
var combate:CombateAtorScript
## Vida: vive no HealthComponent quando há componentes, senão neste campo.
var pv:int = 1:
	get:
		if combate != null:
			return ceili(combate.saude.hp)
		return pv
	set(valor):
		pv = valor
		if combate != null:
			combate.saude.definir(float(valor))
var pv_max:int = 1
var morto:bool = false
var cd:float = 0.0
var flash:float = 0.0
var rumo:Vector3 = Vector3.BACK
## Estado do rig (Rig.novo_estado).
var est:Dictionary = {}
var recuado:bool = false
var morte_t:float = 0.0
var manter:bool = false
## Quem simula este ator (o game_manager): contrato explícito usado pelos estados.
var ctx:Object
var maquina:RefCounted

# --- Inimigos ---
## EnemyArchetype (null em moradores e defensores).
var arq:Resource
var recompensa:int = 1
var chefe:bool = false
var arena:bool = false
var emboscada:bool = false
var face:int = 0
var setor:int = -1
var gate_id:int = -1
var slot:int = -1
var rota:PackedVector2Array = PackedVector2Array()
var passo:int = 0
var rosnou:bool = false
var espinho:float = 0.0
var braseiro:float = 0.0
var preparo:float = 0.0
var atordoado:float = 0.0
var especial:float = 0.0
var alvo_tipo:int = Alvo.NENHUM
var alvo_pos:Vector3 = Vector3.ZERO
var alvo_ator:Object
var estado_base:StringName = &"avancar"

# --- Moradores ---
var casa:Vector3 = Vector3.ZERO
var trabalho:Vector3 = Vector3.ZERO
var tarefa:String = ""
var espera:float = 0.0
var distrito:int = 0
var vaguear:Vector3 = Vector3.INF
var pausa:float = 0.0

# --- Defensores ---
var portao:int = 0
var lateral:float = 0.0
var t:float = 0.0
var golpe_t:float = -1.0
var alvo_inimigo:Object

func _init() -> void:
	id = _proximo_id
	_proximo_id += 1

func vivo() -> bool:
	return not morto and pv > 0

func distancia_plana(outro:Vector3) -> float:
	return Vector2(p.x-outro.x,p.z-outro.z).length()

## Largar referências (máquina de estados, alvos) antes de descartar o ator.
func liberar() -> void:
	if maquina != null:
		maquina.limpar()
		maquina = null
	combate = null
	alvo_ator = null
	alvo_inimigo = null
	ctx = null
	s = null
