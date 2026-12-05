## EventBus (autoload "EventBus"): hub global de sinais. Os sistemas de simulação emitem; a interface
## e a apresentação só ouvem. Nada aqui guarda estado de jogo.
## Registo em project.godot: EventBus="*res://core/event_bus.gd"
class_name EventBusScript
extends Node

# --- Ciclo de dias ---
signal day_changed(dia:int)
signal phase_changed(fase:int,dia:int)
## Progresso contínuo (0..1) pelas fases DAY -> DUSK -> NIGHT, a ~10 Hz, para o TimeDial.
signal time_progress(progresso:float,fase:int,dia:int,segundos_restantes:float)
signal wave_started(dia:int,numero:int,total:int)
signal wave_cleared(dia:int)

# --- Base e portões ---
signal gate_damaged(id:int,hp:int,hp_max:int,dano:int)
signal gate_repaired(id:int,hp:int,hp_max:int)
signal gate_destroyed(id:int)
signal gate_upgraded(id:int,melhoria:StringName)
signal gate_ash_changed(id:int,corrupcao:float)
signal gate_focus_changed(id:int,pode_reparar:bool)

# --- Recursos e jogador ---
signal resource_changed(tipo:StringName,valor:int,delta:int)
signal player_hp_changed(hp:float,hp_max:float)
signal player_vigor_changed(vigor:float)
signal plague_changed(peste:float)
signal armor_level_changed(nivel:int)

# --- Combate e feedback ---
signal enemy_damaged(id:int,posicao:Vector3,hp:int,hp_max:int,dano:int)
signal enemy_died(id:int,posicao:Vector3)
signal floating_text(posicao:Vector3,texto:String,cor:Color)
signal boss_changed(visivel:bool,nome:String,hp:int,hp_max:int)

# --- Mensagens e contexto ---
signal announcement(texto:String,cor:Color,duracao:float)
signal notification(texto:String)
signal interaction_prompt(texto:String,acao:StringName)
signal minimap_updated(dados:Dictionary)
