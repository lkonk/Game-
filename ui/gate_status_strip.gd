## GateStatusStrip: faixa compacta com a vida de cada um dos 4 portões do anel ativo, em barras
## segmentadas, com clarão ao levar dano, estado crítico (< 25%) a pulsar e aviso contextual de
## reparação quando o Vigia está junto de um portão. Só reage a EventBus
## (gates_reset, ring_changed, gate_*, gate_focus_changed); não consulta o jogo.
## Árvore: GateStatusStrip (Control) > Células (4 x GateCell, desenhadas) + Aviso (Label)
class_name GateStatusStrip
extends Control

const NOMES_FACE:Array[String] = ["N","L","S","O"]
const SEGMENTOS:int = 8
const COR_INTEGRO:Color = Color("#8c9a6a")
const COR_DANIFICADO:Color = Color("#d9a441")
const COR_CRITICO:Color = Color("#c0302a")
const COR_CINZA:Color = Color("#6b5a7a")
const LARGURA_CELULA:float = 54.0
const MELHORIAS:Array[String] = ["B","E","T","F"]

## Uma célula desenhada à mão (nome, barra de segmentos, cinza e melhorias).
class GateCell extends Control:
	var nome:String = ""
	var hp:int = 1
	var hp_max:int = 1
	var cinza:float = 0.0
	var barricada:int = 0
	var bits_melhorias:int = 0
	var destruido:bool = false
	var foco:bool = false
	var clarao:float = 0.0
	var pulso:float = 0.0
	var fonte:Font

	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		custom_minimum_size = Vector2(LARGURA_CELULA,38)
		size = Vector2(LARGURA_CELULA,38)

	func fracao() -> float:
		return float(hp)/maxf(float(hp_max),1.0)

	func _draw() -> void:
		var f:float = fracao()
		var cor:Color = COR_INTEGRO
		if f < 0.25:
			cor = COR_CRITICO.lerp(Color("#ff6a58"),pulso)
		elif f <= 0.6:
			cor = COR_DANIFICADO
		if destruido:
			cor = Color("#3a3432")
		draw_rect(Rect2(0,0,size.x,size.y),Color(0.02,0.018,0.015,0.78))
		var borda:Color = Color(0.55,0.45,0.28,0.7)
		if foco:
			borda = Color("#e2c27a")
		draw_rect(Rect2(0,0,size.x,size.y),borda,false,1.0)
		if fonte != null:
			draw_string(fonte,Vector2(5,13),nome,HORIZONTAL_ALIGNMENT_LEFT,-1,12,Color("#d6ccb4"))
			var texto_hp:String = "%d" % hp
			if destruido:
				texto_hp = "X"
			var largura:float = fonte.get_string_size(texto_hp,HORIZONTAL_ALIGNMENT_LEFT,-1,10).x
			draw_string(fonte,Vector2(size.x-largura-5,13),texto_hp,HORIZONTAL_ALIGNMENT_LEFT,-1,10,Color("#8f8775"))
		var largura_total:float = size.x-10.0
		var largura_seg:float = (largura_total-float(SEGMENTOS-1)*2.0)/float(SEGMENTOS)
		var cheios:float = f*float(SEGMENTOS)
		for i in SEGMENTOS:
			var x:float = 5.0+float(i)*(largura_seg+2.0)
			draw_rect(Rect2(x,19,largura_seg,6),Color(0.09,0.08,0.07,0.95))
			var parte:float = clampf(cheios-float(i),0.0,1.0)
			if parte > 0.0 and not destruido:
				draw_rect(Rect2(x,19,largura_seg*parte,6),cor)
		# Cinza corrompida: fio violeta por baixo da barra.
		if cinza > 0.01:
			draw_rect(Rect2(5,27,largura_total*cinza,2),COR_CINZA)
		# Melhorias instaladas: pontinhos B (barricada), E (estacas), T (trave), F (braseiro).
		var px:float = 5.0
		for i in MELHORIAS.size():
			var ativa:bool = (bits_melhorias & (1 << i)) != 0
			if i == 0:
				ativa = barricada > 0
			if ativa:
				draw_rect(Rect2(px,31,5,4),Color("#e2c27a"))
				px += 8.0
		if clarao > 0.0:
			draw_rect(Rect2(0,0,size.x,size.y),Color(1.0,0.15,0.1,0.45*clarao))

var celulas:Array[GateCell] = []
var aviso:Label
var anel:int = 0
var foco_id:int = -1
## Estado dos 12 portões vindo de EventBus: [hp, hp_max, corrupcao, barricada, bits].
var estados:Array = []
var _pulso:float = 0.0
var _tween_pulso:Tween

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	custom_minimum_size = Vector2(LARGURA_CELULA*4.0+18.0,58)
	size = custom_minimum_size

func _ready() -> void:
	var fonte:Font = get_theme_default_font()
	if fonte == null:
		fonte = ThemeDB.fallback_font
	for i in 4:
		var celula:GateCell = GateCell.new()
		celula.nome = NOMES_FACE[i]
		celula.fonte = fonte
		celula.position = Vector2(float(i)*(LARGURA_CELULA+6.0),0)
		add_child(celula)
		celulas.append(celula)
	aviso = Label.new()
	aviso.mouse_filter = Control.MOUSE_FILTER_IGNORE
	aviso.position = Vector2(0,41)
	aviso.size = Vector2(size.x,16)
	aviso.add_theme_font_size_override("font_size",11)
	aviso.add_theme_color_override("font_color",Color("#e2c27a"))
	aviso.add_theme_constant_override("outline_size",4)
	aviso.add_theme_color_override("font_outline_color",Color(0,0,0,0.9))
	aviso.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(aviso)
	EventBus.gates_reset.connect(_ao_reiniciar)
	EventBus.ring_changed.connect(_ao_mudar_anel)
	EventBus.gate_damaged.connect(_ao_dano)
	EventBus.gate_repaired.connect(_ao_reparo)
	EventBus.gate_destroyed.connect(_ao_destruir)
	EventBus.gate_ash_changed.connect(_ao_cinza)
	EventBus.gate_upgraded.connect(_ao_melhoria)
	EventBus.gate_focus_changed.connect(_ao_foco)
	# Pulso do estado crítico: tween em ciclo, só enquanto houver portão crítico visível.
	_tween_pulso = create_tween().set_loops()
	_tween_pulso.tween_method(_definir_pulso,0.0,1.0,0.5)
	_tween_pulso.tween_method(_definir_pulso,1.0,0.0,0.5)

func _definir_pulso(valor:float) -> void:
	_pulso = valor
	for celula in celulas:
		if celula.fracao() < 0.25 and not celula.destruido:
			celula.pulso = valor
			celula.queue_redraw()

func _id_para_celula(id:int) -> int:
	if id < 0 or int(id/4.0) != anel:
		return -1
	return id%4

func _aplicar(indice:int) -> void:
	var id:int = anel*4+indice
	if id >= estados.size():
		return
	var e:Array = estados[id]
	var celula:GateCell = celulas[indice]
	celula.hp = int(e[0])
	celula.hp_max = int(e[1])
	celula.cinza = float(e[2])
	celula.barricada = int(e[3])
	celula.bits_melhorias = int(e[4])
	celula.destruido = int(e[0]) <= 0
	celula.foco = id == foco_id
	celula.queue_redraw()

func _aplicar_todas() -> void:
	for i in 4:
		_aplicar(i)
	_atualizar_aviso()

func _ao_reiniciar(novos:Array) -> void:
	estados = novos.duplicate(true)
	_aplicar_todas()

func _ao_mudar_anel(setor:int) -> void:
	anel = clampi(setor,0,2)
	_aplicar_todas()

func _piscar(indice:int,cor_reparo:bool) -> void:
	var celula:GateCell = celulas[indice]
	celula.clarao = 1.0
	var tween:Tween = create_tween()
	tween.tween_method(func(v:float): _definir_clarao(indice,v),1.0,0.0,0.35)

func _definir_clarao(indice:int,valor:float) -> void:
	celulas[indice].clarao = valor
	celulas[indice].queue_redraw()

func _ao_dano(id:int,hp:int,hp_max:int,dano:int) -> void:
	if id < estados.size():
		estados[id][0] = hp
		estados[id][1] = hp_max
	var indice:int = _id_para_celula(id)
	if indice >= 0:
		_aplicar(indice)
		if dano > 0:
			_piscar(indice,false)
		_atualizar_aviso()

func _ao_reparo(id:int,hp:int,hp_max:int) -> void:
	if id < estados.size():
		estados[id][0] = hp
		estados[id][1] = hp_max
	var indice:int = _id_para_celula(id)
	if indice >= 0:
		_aplicar(indice)
		_atualizar_aviso()

func _ao_destruir(id:int) -> void:
	if id < estados.size():
		estados[id][0] = 0
	var indice:int = _id_para_celula(id)
	if indice >= 0:
		_aplicar(indice)

func _ao_cinza(id:int,corrupcao:float) -> void:
	if id < estados.size():
		estados[id][2] = corrupcao
	var indice:int = _id_para_celula(id)
	if indice >= 0:
		_aplicar(indice)
		_atualizar_aviso()

func _ao_melhoria(id:int,melhoria:StringName) -> void:
	if id >= estados.size():
		return
	var bit:int = 0
	match melhoria:
		&"espinhos":
			bit = 2
		&"trave":
			bit = 4
		&"braseiro":
			bit = 8
		&"barricada":
			estados[id][3] = 1
	estados[id][4] = int(estados[id][4]) | bit
	var indice:int = _id_para_celula(id)
	if indice >= 0:
		_aplicar(indice)

func _ao_foco(id:int,_pode_reparar:bool) -> void:
	foco_id = id
	for i in 4:
		celulas[i].foco = (anel*4+i) == foco_id
		celulas[i].queue_redraw()
	_atualizar_aviso()

# Aviso contextual: o portão junto do Vigia, o seu estado e o que a reparação rende.
func _atualizar_aviso() -> void:
	if foco_id < 0 or int(foco_id/4.0) != anel or foco_id >= estados.size():
		aviso.text = ""
		return
	var e:Array = estados[foco_id]
	var fracao:float = float(e[0])/maxf(float(e[1]),1.0)
	var estado:String = "íntegro"
	if fracao < 0.25:
		estado = "CRÍTICO"
	elif fracao <= 0.6:
		estado = "danificado"
	var eficacia:int = roundi(lerpf(1.0,0.5,clampf(float(e[2]),0.0,1.0))*100.0)
	aviso.text = "Portão %s · %s · reparação %d%%" % [NOMES_FACE[foco_id%4],estado,eficacia]
