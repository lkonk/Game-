## DayNightCycle: conta o dia (1..12 mais a 13.ª noite), avança as fases DAY -> DUSK -> NIGHT
## (ou BLOOD_MOON_13) e avisa quem precisa por sinais. Só tempo e fases: lógica de ondas,
## iluminação e interface reagem aos sinais, não vivem aqui.
class_name DayNightCycle
extends RefCounted

const GameStateScript = preload("res://core/game_state.gd")
const DayConfigScript = preload("res://data/day_config.gd")

## O crepúsculo começou (últimos segundos de luz).
signal dusk_started(dia:int)
## A noite começou (blood_moon = true na 13.ª).
signal night_started(dia:int,blood_moon:bool)
## O tempo da noite acabou e já não há inimigos vivos: o dia seguinte pode começar.
signal night_ended(dia:int)

const CAMINHO_DIA:String = "res://data/dias/dia_%02d.tres"
const INTERVALO_SINAL:float = 0.1

var estado:GameStateScript
var config:DayConfigScript
## Segundos que faltam ao dia (luz) ou à noite, conforme a fase.
var restante:float = 75.0
var _configs:Dictionary = {}
var _acumulado:float = 0.0

func _init(estado_jogo:GameStateScript) -> void:
	estado = estado_jogo
	config = config_do_dia(1)
	restante = config.day_duration

func config_do_dia(dia:int) -> DayConfigScript:
	var d:int = clampi(dia,1,13)
	if not _configs.has(d):
		var carregado:Resource = load(CAMINHO_DIA % d)
		if carregado is DayConfigScript:
			_configs[d] = carregado
		else:
			_configs[d] = DayConfigScript.new()
	return _configs[d]

## Começa um dia de luz do zero (novo jogo, amanhecer).
func iniciar_dia(dia:int) -> void:
	config = config_do_dia(dia)
	estado.set_day(dia)
	restante = config.day_duration
	if estado.phase != GameStateScript.Phase.DAY:
		if not estado.try_set_phase(GameStateScript.Phase.DAY):
			estado.reset(dia,GameStateScript.Phase.DAY)
	_emitir_layout()
	_emitir_progresso()

## Restaura o ciclo a partir de um save (dia e segundos restantes, de dia).
func restaurar(dia:int,segundos:float) -> void:
	config = config_do_dia(dia)
	restante = clampf(segundos,1.0,config.day_duration)
	var fase:GameStateScript.Phase = GameStateScript.Phase.DAY
	if restante <= config.dusk_duration:
		fase = GameStateScript.Phase.DUSK
	estado.reset(dia,fase)
	_emitir_layout()
	_emitir_progresso()

func is_night() -> bool:
	return estado.is_night()

func tick(dt:float,inimigos_vivos:int) -> void:
	match estado.phase:
		GameStateScript.Phase.DAY:
			restante -= dt
			if restante <= config.dusk_duration:
				if estado.try_set_phase(GameStateScript.Phase.DUSK):
					dusk_started.emit(estado.day)
		GameStateScript.Phase.DUSK:
			restante -= dt
			if restante <= 0.0:
				_iniciar_noite()
		GameStateScript.Phase.NIGHT, GameStateScript.Phase.BLOOD_MOON_13:
			restante = maxf(0.0,restante-dt)
			if restante <= 0.0 and inimigos_vivos == 0:
				night_ended.emit(estado.day)
		_:
			return
	_acumulado += dt
	if _acumulado >= INTERVALO_SINAL:
		_acumulado = 0.0
		_emitir_progresso()

## Salta o que falta do dia e entra na noite (botão "Pular para a noite" e Altar).
func forcar_noite() -> void:
	if estado.phase == GameStateScript.Phase.DAY:
		if estado.try_set_phase(GameStateScript.Phase.DUSK):
			dusk_started.emit(estado.day)
	if estado.phase == GameStateScript.Phase.DUSK:
		_iniciar_noite()

## Gasta tempo de luz (descansar no Altar), sem passar do último segundo do dia.
func consumir(segundos:float) -> void:
	if estado.phase == GameStateScript.Phase.DAY or estado.phase == GameStateScript.Phase.DUSK:
		restante = maxf(1.0,restante-segundos)

func progresso() -> float:
	var total:float = config.day_duration+config.night_duration
	if total <= 0.0:
		return 0.0
	match estado.phase:
		GameStateScript.Phase.DAY, GameStateScript.Phase.DUSK:
			return clampf((config.day_duration-restante)/total,0.0,1.0)
		GameStateScript.Phase.NIGHT, GameStateScript.Phase.BLOOD_MOON_13:
			return clampf((config.day_duration+config.night_duration-restante)/total,0.0,1.0)
	return 0.0

func _iniciar_noite() -> void:
	restante = config.night_duration
	var alvo:GameStateScript.Phase = GameStateScript.Phase.NIGHT
	if config.is_blood_moon:
		alvo = GameStateScript.Phase.BLOOD_MOON_13
	if estado.try_set_phase(alvo):
		night_started.emit(estado.day,config.is_blood_moon)

func _emitir_layout() -> void:
	var total:float = config.day_duration+config.night_duration
	if total <= 0.0:
		return
	var crepusculo:float = (config.day_duration-config.dusk_duration)/total
	var noite:float = config.day_duration/total
	EventBus.day_layout.emit(crepusculo,noite,config.is_blood_moon)

func _emitir_progresso() -> void:
	EventBus.time_progress.emit(progresso(),int(estado.phase),estado.day,restante)
