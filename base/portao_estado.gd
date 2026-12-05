## PortaoEstado: simulação de um portão (vida, estados íntegro/danificado/crítico, melhorias,
## cinza corrompida e pontos de cerco). Não desenha nada: os nós do portão continuam em
## terreno_voxel.gd (dicionário "d": p, n, yaw, folhas, corpo, extra, barricada...) e a interface
## ouve os sinais de EventBus.
class_name PortaoEstado
extends RefCounted

enum Condicao { INTEGRO, DANIFICADO, CRITICO }

const GateConfigScript = preload("res://data/gate_config.gd")

var id:int
var setor:int
var face:int
var cfg:GateConfigScript
## Dicionário do portão em terreno_voxel.gd (só leitura de p/n/yaw e escrita de extra).
var d:Dictionary
var hp:int
var hp_max:int
var espinhos:bool = false
var braseiro:bool = false
var trave:bool = false
## Cinza corrompida deixada pelos ataques; reduz a eficácia da reparação até ser purificada.
var cinza:float = 0.0
## Pontos de cerco ocupados (Ator ou null); preenchido pelo EnemyAIDirector.
var slots:Array = []
var relogio_braseiro:float = 0.0
var _destruido:bool = false

func _init(indice:int,config:GateConfigScript,dados:Dictionary) -> void:
	id = indice
	setor = int(indice/4.0)
	face = indice%4
	cfg = config
	d = dados
	hp_max = cfg.hp_por_setor[mini(setor,cfg.hp_por_setor.size()-1)]
	hp = hp_max
	slots.resize(cfg.slots_por_portao)
	slots.fill(null)

# --- Barricada (guardada no dicionário do terreno, que a desenha) ---
var barricada:int:
	get:
		return int(d.extra)
	set(valor):
		d.extra = maxi(0,valor)

func fracao() -> float:
	return float(hp)/maxf(float(hp_max),1.0)

func condicao() -> Condicao:
	var f:float = fracao()
	if f < cfg.limiar_critico:
		return Condicao.CRITICO
	if f <= cfg.limiar_danificado:
		return Condicao.DANIFICADO
	return Condicao.INTEGRO

func esta_destruido() -> bool:
	return _destruido

## Eficácia da reparação (1.0 sem cinza; desce até corrupcao_eficacia_min com cinza no máximo).
func eficacia_reparo() -> float:
	var t:float = clampf(cinza/cfg.corrupcao_max,0.0,1.0)
	return lerpf(1.0,cfg.corrupcao_eficacia_min,t)

## Recebe um ataque: a barricada absorve primeiro, a trave reduz o resto, a cinza acumula.
## Devolve true se o portão caiu.
func receber_dano(dano:int,poder_cinza:float) -> bool:
	if _destruido:
		return false
	var restante:int = dano
	if barricada > 0:
		var absorvido:int = mini(barricada,restante)
		barricada -= absorvido
		restante -= absorvido
	if trave and restante > 0:
		restante = maxi(1,roundi(float(restante)*(1.0-cfg.trave_reducao_dano)))
	var antes:int = hp
	hp = maxi(0,hp-restante)
	var antes_cinza:float = cinza
	cinza = minf(cfg.corrupcao_max,cinza+poder_cinza)
	EventBus.gate_damaged.emit(id,hp,hp_max,antes-hp)
	if absf(cinza-antes_cinza) > 0.01:
		EventBus.gate_ash_changed.emit(id,cinza/cfg.corrupcao_max)
	if hp <= 0:
		_destruido = true
		EventBus.gate_destroyed.emit(id)
		return true
	return false

## Repara; a cinza corrompida reduz o ganho. Devolve os pontos de vida realmente recuperados.
func reparar() -> int:
	var ganho:int = roundi(float(cfg.reparo_hp)*eficacia_reparo())
	var novo:int = mini(hp_max,hp+ganho)
	var feito:int = novo-hp
	hp = novo
	EventBus.gate_repaired.emit(id,hp,hp_max)
	return feito

func reforcar() -> void:
	hp_max += cfg.reforco_hp
	hp += cfg.reforco_hp
	EventBus.gate_repaired.emit(id,hp,hp_max)
	EventBus.gate_upgraded.emit(id,&"reforco")

func purificar() -> void:
	cinza = maxf(0.0,cinza-cfg.purificar_reducao)
	EventBus.gate_ash_changed.emit(id,cinza/cfg.corrupcao_max)

func instalar_barricada() -> void:
	barricada = cfg.barricada_hp
	EventBus.gate_upgraded.emit(id,&"barricada")

func instalar_espinhos() -> void:
	espinhos = true
	EventBus.gate_upgraded.emit(id,&"espinhos")

func instalar_braseiro() -> void:
	braseiro = true
	EventBus.gate_upgraded.emit(id,&"braseiro")

func instalar_trave() -> void:
	trave = true
	EventBus.gate_upgraded.emit(id,&"trave")

# --- Pontos de cerco ao longo do perímetro ---
func posicao_slot(indice:int) -> Vector3:
	var n:Vector3 = d.n
	var lateral:Vector3 = Vector3(n.z,0,-n.x)
	var coluna:int = indice%3-1
	var fila:int = int(indice/3.0)
	var deslocamento:float = float(coluna)*cfg.slot_espaco
	return d.p+n*(cfg.slot_distancia+float(fila)*1.3)+lateral*deslocamento

func reservar_slot(ator:Object) -> int:
	for i in slots.size():
		if slots[i] == null:
			slots[i] = ator
			return i
	return -1

func libertar_slot(indice:int,ator:Object) -> void:
	if indice >= 0 and indice < slots.size() and slots[indice] == ator:
		slots[indice] = null

func slots_livres() -> int:
	var livres:int = 0
	for s in slots:
		if s == null:
			livres += 1
	return livres

func limpar_slots() -> void:
	slots.fill(null)
