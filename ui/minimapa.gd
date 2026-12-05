## Minimapa: desenha o mapa a partir de instantâneos de EventBus.minimap_updated (posições já
## recolhidas pelo jogo a ~4 Hz); não consulta nenhum nó de jogo. Serve o minimapa do HUD e o
## mapa grande do menu de pausa.
## dados = {"jogador":Vector3,"orbita":float,"setor":int,"raios":Array[float],"moradores":PackedVector2Array,
##          "inimigos":PackedVector2Array,"chefes":PackedVector2Array,"defensores":PackedVector2Array,
##          "teleportes":PackedVector2Array,"altares":PackedVector2Array}
class_name Minimapa
extends Control

var tamanho:float = 110.0
var dados:Dictionary = {}

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func _ready() -> void:
	EventBus.minimap_updated.connect(_ao_atualizar)

func _ao_atualizar(novos:Dictionary) -> void:
	dados = novos
	if is_visible_in_tree():
		queue_redraw()

func _draw() -> void:
	draw_rect(Rect2(0,0,tamanho,tamanho),Color(0.03,0.028,0.024,0.86))
	draw_rect(Rect2(1,1,tamanho-2,tamanho-2),Color(0.55,0.45,0.28,0.9),false,1.5)
	draw_rect(Rect2(4,4,tamanho-8,tamanho-8),Color(0.55,0.45,0.28,0.35),false,1.0)
	if dados.is_empty():
		return
	var p:Vector3 = dados.jogador
	var raios:Array = dados.raios
	var centro:Vector2 = Vector2(tamanho*0.5,tamanho*0.5)
	var escala:float = (tamanho*0.445)/(float(raios[0])+maxf(absf(p.x),absf(p.z))+3.0)
	var origem:Vector2 = centro-Vector2(p.x,p.z)*escala
	var setor:int = int(dados.setor)
	for i in raios.size():
		var r:float = float(raios[i])*escala
		var cor:Color = Color(0.8,0.68,0.45,0.85)
		if i < setor:
			cor = Color(0.6,0.16,0.12,0.9)
		draw_rect(Rect2(origem-Vector2.ONE*r,Vector2.ONE*r*2.0),cor,false)
	_pontos(dados.teleportes,origem,escala,1.8,Color("#d2141e"))
	_pontos(dados.altares,origem,escala,1.8,Color("#ff9a3a"))
	_pontos(dados.moradores,origem,escala,1.5,Color.AQUAMARINE)
	_pontos(dados.defensores,origem,escala,1.8,Color.CORNFLOWER_BLUE)
	_pontos(dados.inimigos,origem,escala,2.0,Color.TOMATO)
	_pontos(dados.chefes,origem,escala,3.0,Color.MEDIUM_PURPLE)
	var orbita:float = float(dados.orbita)
	draw_line(centro,centro+Vector2(-sin(orbita),-cos(orbita))*9.0,Color.GOLD,2.0)
	draw_circle(centro,2.0,Color.WHITE)

func _pontos(lista:PackedVector2Array,origem:Vector2,escala:float,raio:float,cor:Color) -> void:
	for ponto in lista:
		draw_circle(origem+ponto*escala,raio,cor)
