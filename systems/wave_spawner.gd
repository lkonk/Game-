## WaveSpawner: lê a tabela de ondas do DayConfig e pede ao jogo (fabrica) que crie os inimigos
## do arquétipo certo. Não sabe como se desenha ou move um inimigo: só quando e quantos.
## Emite EventBus.wave_started / wave_cleared.
class_name WaveSpawner
extends RefCounted

const DayConfigScript = preload("res://data/day_config.gd")
const CAMINHO_ARQUETIPO:String = "res://data/inimigos/%s.tres"

static var _arquetipos:Dictionary = {}

## fabrica: Callable(arquetipo:Resource, face:int) -> ator criado (ou null se não coube).
var fabrica:Callable
var config:DayConfigScript
var numero_onda:int = 0
var _proxima:float = 0.0
var _ids_da_onda:Dictionary = {}
var _ativa:bool = false

static func arquetipo(id:StringName) -> Resource:
	if not _arquetipos.has(id):
		_arquetipos[id] = load(CAMINHO_ARQUETIPO % id)
	return _arquetipos[id]

func _init(fabrica_de_inimigos:Callable) -> void:
	fabrica = fabrica_de_inimigos

## Começa a noite: chefes (entradas "uma vez por noite") e a primeira onda de imediato.
func iniciar_noite(config_do_dia:DayConfigScript,vivos:int) -> void:
	config = config_do_dia
	numero_onda = 0
	_ativa = true
	_ids_da_onda.clear()
	for entrada in config.wave_entries:
		if entrada.once_per_night:
			var arq:Resource = arquetipo(entrada.archetype_id)
			for k in entrada.count:
				var face:int = entrada.face
				if face < 0:
					face = k%4
				fabrica.call(arq,face)
	_proxima = config.wave_interval
	_lancar_onda(vivos)

func parar() -> void:
	_ativa = false

func tick(dt:float,vivos:int) -> void:
	if not _ativa:
		return
	_proxima -= dt
	if _proxima <= 0.0:
		_proxima = config.wave_interval
		_lancar_onda(vivos)

## Um inimigo da onda atual morreu: quando o último cai, a onda está limpa.
func inimigo_morreu(id:int) -> void:
	if _ids_da_onda.has(id):
		_ids_da_onda.erase(id)
		if _ids_da_onda.is_empty():
			EventBus.wave_cleared.emit(config.day_number)

func _lancar_onda(vivos:int) -> void:
	var folga:int = config.max_alive-vivos
	if folga <= 0:
		return
	var total:int = 0
	for entrada in config.wave_entries:
		if not entrada.once_per_night:
			total += entrada.count
	numero_onda += 1
	EventBus.wave_started.emit(config.day_number,numero_onda,mini(total,folga))
	var criados:int = 0
	var rotacao:int = numero_onda
	for entrada in config.wave_entries:
		if entrada.once_per_night:
			continue
		var arq:Resource = arquetipo(entrada.archetype_id)
		for k in entrada.count:
			if criados >= folga:
				return
			var face:int = entrada.face
			if face < 0:
				face = (k+rotacao+criados)%4
			var ator = fabrica.call(arq,face)
			if ator != null:
				_ids_da_onda[ator.id] = true
				criados += 1
