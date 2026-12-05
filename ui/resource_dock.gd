## ResourceDock: Madeira, Pedra, Ervas, Cinzas (e Água) com ícone, contagem, animação de "pop" e
## indicadores flutuantes de variação (+10 / -15). Só reage a EventBus.resource_changed.
## Árvore: ResourceDock (VBoxContainer, mouse_filter IGNORE) > Linha (HBox: IconeGotico + Label) x 5
class_name ResourceDock
extends VBoxContainer

const ObjectPoolScript = preload("res://systems/object_pool.gd")
const IconeGoticoScript = preload("res://ui/icone_gotico.gd")

## tipo -> [nome do ícone, cor]
const RECURSOS:Dictionary = {
	&"madeira": ["madeira",Color("#c9a26a")],
	&"pedra": ["pedra",Color("#a8a39a")],
	&"ervas": ["erva",Color("#8fb36a")],
	&"cinzas": ["cinza",Color("#ff9a3a")],
	&"agua": ["agua",Color("#7fa8c9")],
}

var contagens:Dictionary = {}
var _rotulos:Dictionary = {}
var _linhas:Dictionary = {}
var _pool:ObjectPoolScript

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_theme_constant_override("separation",3)

func _ready() -> void:
	_pool = ObjectPoolScript.new(self)
	for tipo in RECURSOS:
		var info:Array = RECURSOS[tipo]
		var linha:HBoxContainer = HBoxContainer.new()
		linha.mouse_filter = Control.MOUSE_FILTER_IGNORE
		linha.add_theme_constant_override("separation",6)
		linha.custom_minimum_size = Vector2(96,22)
		var icone:Control = IconeGoticoScript.new()
		icone.nome = info[0]
		icone.cor = info[1]
		icone.custom_minimum_size = Vector2(22,22)
		linha.add_child(icone)
		var rotulo:Label = Label.new()
		rotulo.mouse_filter = Control.MOUSE_FILTER_IGNORE
		rotulo.text = "0"
		rotulo.add_theme_font_size_override("font_size",16)
		rotulo.add_theme_color_override("font_color",Color("#d6ccb4"))
		rotulo.add_theme_constant_override("outline_size",5)
		rotulo.add_theme_color_override("font_outline_color",Color(0,0,0,0.9))
		linha.add_child(rotulo)
		add_child(linha)
		_rotulos[tipo] = rotulo
		_linhas[tipo] = linha
		contagens[tipo] = 0
	EventBus.resource_changed.connect(_ao_mudar)

func _ao_mudar(tipo:StringName,valor:int,delta:int) -> void:
	if not _rotulos.has(tipo):
		return
	contagens[tipo] = valor
	var rotulo:Label = _rotulos[tipo]
	rotulo.text = str(valor)
	if delta == 0:
		return
	_pop(_linhas[tipo])
	_flutuar(_linhas[tipo],delta)

# Pequeno "pop": a linha cresce e volta, a partir do centro do ícone.
func _pop(linha:Control) -> void:
	linha.pivot_offset = Vector2(12,11)
	var tween:Tween = create_tween()
	tween.tween_property(linha,"scale",Vector2(1.18,1.18),0.08)
	tween.tween_property(linha,"scale",Vector2.ONE,0.14)

# Valor da variação a subir e esbater ao lado da contagem (labels vindos do pool).
func _flutuar(linha:Control,delta:int) -> void:
	var texto:String = "%d" % delta
	var cor:Color = Color("#d9604a")
	if delta > 0:
		texto = "+%d" % delta
		cor = Color("#9cd17a")
	var rotulo:Label = _pool.obter(&"delta",_criar_rotulo_delta)
	rotulo.text = texto
	rotulo.add_theme_color_override("font_color",cor)
	rotulo.modulate.a = 1.0
	rotulo.top_level = false
	var origem:Vector2 = linha.position+Vector2(70,0)
	rotulo.position = origem
	rotulo.show()
	var tween:Tween = create_tween().set_parallel(true)
	tween.tween_property(rotulo,"position",origem+Vector2(10,-16),0.7)
	tween.tween_property(rotulo,"modulate:a",0.0,0.7)
	tween.chain().tween_callback(_devolver_rotulo.bind(rotulo))

func _criar_rotulo_delta() -> Label:
	var rotulo:Label = Label.new()
	rotulo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	rotulo.add_theme_font_size_override("font_size",14)
	rotulo.add_theme_constant_override("outline_size",5)
	rotulo.add_theme_color_override("font_outline_color",Color(0,0,0,0.9))
	return rotulo

func _devolver_rotulo(rotulo:Label) -> void:
	_pool.devolver(&"delta",rotulo)
