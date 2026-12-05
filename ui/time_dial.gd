## TimeDial: indicador radial do tempo (DAY -> DUSK -> NIGHT). Só reage a EventBus
## (time_progress, day_layout, phase_changed): nunca consulta o jogo. Em BLOOD_MOON_13 o arco
## da noite passa a carmesim e pulsa.
## Árvore: TimeDial (Control, mouse_filter IGNORE, 96 x 96)
class_name TimeDial
extends Control

const COR_DIA:Color = Color("#e2c27a")
const COR_CREPUSCULO:Color = Color("#d9783a")
const COR_NOITE:Color = Color("#6f86b8")
const COR_SANGUE:Color = Color("#c0302a")
const NOMES_FASE:Array[String] = ["", "DIA", "CREPÚSCULO", "NOITE", "LUA DE SANGUE", "", ""]

var progresso:float = 0.0
var fase:int = 1
var dia:int = 1
var restante:float = 0.0
var inicio_crepusculo:float = 0.46
var inicio_noite:float = 0.63
var lua_de_sangue:bool = false
var pulso:float = 0.0
var _fonte:Font
var _tween_pulso:Tween

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	custom_minimum_size = Vector2(96,96)
	size = Vector2(96,96)

func _ready() -> void:
	_fonte = ThemeDB.fallback_font
	var tema_fonte:Font = get_theme_default_font()
	if tema_fonte != null:
		_fonte = tema_fonte
	EventBus.time_progress.connect(_ao_progresso)
	EventBus.day_layout.connect(_ao_layout)
	EventBus.phase_changed.connect(_ao_mudar_fase)

func _ao_progresso(valor:float,nova_fase:int,novo_dia:int,segundos:float) -> void:
	progresso = valor
	fase = nova_fase
	dia = novo_dia
	restante = segundos
	queue_redraw()

func _ao_layout(crepusculo:float,noite:float,sangue:bool) -> void:
	inicio_crepusculo = crepusculo
	inicio_noite = noite
	lua_de_sangue = sangue
	queue_redraw()

func _ao_mudar_fase(nova_fase:int,novo_dia:int) -> void:
	fase = nova_fase
	dia = novo_dia
	# Pulso carmesim só enquanto dura a Lua de Sangue (apresentação pura, tween próprio).
	if _tween_pulso != null:
		_tween_pulso.kill()
		_tween_pulso = null
	if nova_fase == 4:
		_tween_pulso = create_tween().set_loops()
		_tween_pulso.tween_method(_definir_pulso,0.0,1.0,0.7)
		_tween_pulso.tween_method(_definir_pulso,1.0,0.0,0.7)
	else:
		pulso = 0.0
	queue_redraw()

func _definir_pulso(valor:float) -> void:
	pulso = valor
	queue_redraw()

func _arco(centro:Vector2,raio:float,de:float,ate:float,cor:Color,largura:float) -> void:
	if ate <= de:
		return
	var inicio:float = -PI*0.5+de*TAU
	var fim:float = -PI*0.5+ate*TAU
	var passos:int = maxi(4,int((ate-de)*72.0))
	draw_arc(centro,raio,inicio,fim,passos,cor,largura,true)

func _draw() -> void:
	var centro:Vector2 = size*0.5
	var raio:float = minf(size.x,size.y)*0.5-8.0
	draw_circle(centro,raio+6.0,Color(0.02,0.018,0.015,0.82))
	var cor_noite:Color = COR_NOITE
	if lua_de_sangue:
		cor_noite = COR_SANGUE.lerp(Color("#ff5a48"),pulso)
	# Trilho: três segmentos esbatidos (dia, crepúsculo, noite).
	_arco(centro,raio,0.0,inicio_crepusculo,Color(COR_DIA.r,COR_DIA.g,COR_DIA.b,0.22),5.0)
	_arco(centro,raio,inicio_crepusculo,inicio_noite,Color(COR_CREPUSCULO.r,COR_CREPUSCULO.g,COR_CREPUSCULO.b,0.28),5.0)
	_arco(centro,raio,inicio_noite,1.0,Color(cor_noite.r,cor_noite.g,cor_noite.b,0.25),5.0)
	# Progresso: o mesmo arco, aceso até ao instante atual.
	_arco(centro,raio,0.0,minf(progresso,inicio_crepusculo),COR_DIA,5.0)
	if progresso > inicio_crepusculo:
		_arco(centro,raio,inicio_crepusculo,minf(progresso,inicio_noite),COR_CREPUSCULO,5.0)
	if progresso > inicio_noite:
		_arco(centro,raio,inicio_noite,progresso,cor_noite,5.0)
	# Marcador do instante atual.
	var angulo:float = -PI*0.5+progresso*TAU
	var ponta:Vector2 = centro+Vector2(cos(angulo),sin(angulo))*raio
	draw_circle(ponta,4.5,Color(0.95,0.9,0.78))
	draw_arc(centro,raio+6.0,0,TAU,48,Color(0.55,0.45,0.28,0.9),1.0)
	# Texto central: dia, fase e segundos restantes.
	if _fonte == null:
		return
	var texto_dia:String = "DIA %d" % dia
	var largura:float = _fonte.get_string_size(texto_dia,HORIZONTAL_ALIGNMENT_LEFT,-1,15).x
	draw_string(_fonte,centro+Vector2(-largura*0.5,-2.0),texto_dia,HORIZONTAL_ALIGNMENT_LEFT,-1,15,Color("#e2c27a"))
	var nome:String = NOMES_FASE[clampi(fase,0,NOMES_FASE.size()-1)]
	var largura_fase:float = _fonte.get_string_size(nome,HORIZONTAL_ALIGNMENT_LEFT,-1,10).x
	draw_string(_fonte,centro+Vector2(-largura_fase*0.5,12.0),nome,HORIZONTAL_ALIGNMENT_LEFT,-1,10,Color("#bdb39a"))
	var texto_tempo:String = "%d:%02d" % [int(restante/60.0),int(restante)%60]
	var largura_tempo:float = _fonte.get_string_size(texto_tempo,HORIZONTAL_ALIGNMENT_LEFT,-1,11).x
	draw_string(_fonte,centro+Vector2(-largura_tempo*0.5,26.0),texto_tempo,HORIZONTAL_ALIGNMENT_LEFT,-1,11,Color("#8f8775"))
