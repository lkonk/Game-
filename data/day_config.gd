## Configuração de um dia da campanha (1..12 e a 13.ª noite, Lua de Sangue).
class_name DayConfig
extends Resource

const WaveEntryScript = preload("res://data/wave_entry.gd")

@export var day_number:int = 1
## Segundos de luz do dia (os últimos dusk_duration são o crepúsculo).
@export var day_duration:float = 75.0
@export var dusk_duration:float = 20.0
@export var night_duration:float = 45.0
@export var resource_yield_mult:float = 1.0
@export var wave_entries:Array[WaveEntryScript] = []
@export var wave_interval:float = 4.0
@export var max_alive:int = 8
@export var ambient_color:Color = Color("#5d6266")
@export var is_blood_moon:bool = false
## Multiplicadores de dificuldade deste dia sobre os arquétipos.
@export var hp_mult:float = 1.0
@export var damage_mult:float = 1.0
@export var speed_mult:float = 1.0
@export var infection_mult:float = 1.0
