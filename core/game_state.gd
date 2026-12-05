## GameState: máquina de estados autoritativa da campanha. Só conhece fases e o dia; os
## temporizadores vivem em DayNightCycle e a reação às fases em quem ouve EventBus.phase_changed.
class_name GameState
extends RefCounted

enum Phase { MENU, DAY, DUSK, NIGHT, BLOOD_MOON_13, GAME_OVER, VICTORY }

const NOMES_FASE:Dictionary = {
	Phase.MENU: "MENU", Phase.DAY: "DAY", Phase.DUSK: "DUSK", Phase.NIGHT: "NIGHT",
	Phase.BLOOD_MOON_13: "BLOOD_MOON_13", Phase.GAME_OVER: "GAME_OVER", Phase.VICTORY: "VICTORY",
}

## Transições permitidas (qualquer outra é recusada e devolve false).
const TRANSICOES:Dictionary = {
	Phase.MENU: [Phase.DAY],
	Phase.DAY: [Phase.DUSK, Phase.GAME_OVER, Phase.MENU],
	Phase.DUSK: [Phase.NIGHT, Phase.BLOOD_MOON_13, Phase.GAME_OVER, Phase.MENU],
	Phase.NIGHT: [Phase.DAY, Phase.GAME_OVER, Phase.VICTORY, Phase.MENU],
	Phase.BLOOD_MOON_13: [Phase.VICTORY, Phase.GAME_OVER, Phase.MENU],
	Phase.GAME_OVER: [Phase.MENU, Phase.DAY],
	Phase.VICTORY: [Phase.MENU, Phase.DAY],
}

var phase:Phase = Phase.MENU
var day:int = 1

func is_playing() -> bool:
	return phase == Phase.DAY or phase == Phase.DUSK or phase == Phase.NIGHT or phase == Phase.BLOOD_MOON_13

func is_night() -> bool:
	return phase == Phase.NIGHT or phase == Phase.BLOOD_MOON_13

func is_finished() -> bool:
	return phase == Phase.GAME_OVER or phase == Phase.VICTORY

func try_set_phase(nova:Phase) -> bool:
	if nova == phase:
		return false
	var permitidas:Array = TRANSICOES[phase]
	if not permitidas.has(nova):
		return false
	phase = nova
	EventBus.phase_changed.emit(int(phase),day)
	return true

func set_day(novo:int) -> void:
	var limitado:int = clampi(novo,1,13)
	if limitado == day:
		return
	day = limitado
	EventBus.day_changed.emit(day)

## Reinício direto (novo jogo ou carregar save): ignora a tabela de transições.
func reset(novo_dia:int,fase:Phase) -> void:
	day = clampi(novo_dia,1,13)
	phase = fase
	EventBus.day_changed.emit(day)
	EventBus.phase_changed.emit(int(phase),day)
