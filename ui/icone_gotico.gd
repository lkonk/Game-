## IconeGotico: ícones vetoriais a ouro velho desenhados com _draw (sem texturas nem fontes de
## símbolos, que falham no mobile). Partilhado pelo HUD, pelo ResourceDock e pelos menus.
class_name IconeGotico
extends Control

var nome:String = "":
	set(valor):
		nome = valor
		queue_redraw()
var cor:Color = Color(0.89,0.76,0.48):
	set(valor):
		cor = valor
		queue_redraw()

func _draw():
	var c = size*0.5
	var s = minf(size.x,size.y)*0.42
	match nome:
		"espada":
			draw_line(c+Vector2(-s*0.8,s*0.8),c+Vector2(s*0.8,-s*0.8),cor,2.5)
			draw_line(c+Vector2(-s*0.75,s*0.15),c+Vector2(-s*0.15,s*0.75),cor,2.5)
			draw_circle(c+Vector2(-s*0.85,s*0.85),2.5,cor)
		"armadura":
			var pts = PackedVector2Array([c+Vector2(-s*0.7,-s*0.8),c+Vector2(s*0.7,-s*0.8),c+Vector2(s*0.6,s*0.2),c+Vector2(0,s*0.9),c+Vector2(-s*0.6,s*0.2),c+Vector2(-s*0.7,-s*0.8)])
			draw_polyline(pts,cor,2.0)
			draw_line(c+Vector2(0,-s*0.8),c+Vector2(0,s*0.8),cor,1.5)
		"lanterna":
			draw_rect(Rect2(c+Vector2(-s*0.4,-s*0.45),Vector2(s*0.8,s*1.1)),cor,false,2.0)
			draw_line(c+Vector2(-s*0.25,-s*0.65),c+Vector2(s*0.25,-s*0.65),cor,2.0)
			draw_circle(c+Vector2(0,s*0.1),s*0.22,Color(1.0,0.62,0.25))
		"frasco":
			draw_arc(c+Vector2(0,s*0.25),s*0.55,0,TAU,20,cor,2.0)
			draw_rect(Rect2(c+Vector2(-s*0.18,-s*0.85),Vector2(s*0.36,s*0.6)),cor,false,2.0)
			draw_circle(c+Vector2(0,s*0.3),s*0.35,Color(0.5,0.75,0.35,0.8))
		"brasa":
			draw_circle(c,s*0.95,Color(1.0,0.35,0.08,0.18))
			draw_circle(c,s*0.6,Color(1.0,0.45,0.1,0.45))
			draw_circle(c,s*0.32,Color(1.0,0.82,0.45))
		"caveira":
			draw_arc(c+Vector2(0,-s*0.1),s*0.6,0,TAU,20,cor,2.0)
			draw_circle(c+Vector2(-s*0.22,-s*0.12),s*0.13,cor)
			draw_circle(c+Vector2(s*0.22,-s*0.12),s*0.13,cor)
			draw_line(c+Vector2(-s*0.3,s*0.55),c+Vector2(s*0.3,s*0.55),cor,2.0)
		"pergaminho":
			draw_rect(Rect2(c+Vector2(-s*0.55,-s*0.7),Vector2(s*1.1,s*1.4)),cor,false,2.0)
			for k in 3:
				var y = -s*0.35+k*s*0.35
				draw_line(c+Vector2(-s*0.35,y),c+Vector2(s*0.35,y),cor,1.2)
		"olho":
			draw_arc(c,s*0.8,PI*1.15,PI*1.85,16,cor,2.0)
			draw_arc(c,s*0.8,PI*0.15,PI*0.85,16,cor,2.0)
			draw_circle(c,s*0.28,cor)
		"mapa":
			var pts = PackedVector2Array([c+Vector2(-s*0.8,-s*0.6),c+Vector2(-s*0.25,-s*0.8),c+Vector2(s*0.25,-s*0.6),c+Vector2(s*0.8,-s*0.8),c+Vector2(s*0.8,s*0.6),c+Vector2(s*0.25,s*0.8),c+Vector2(-s*0.25,s*0.6),c+Vector2(-s*0.8,s*0.8),c+Vector2(-s*0.8,-s*0.6)])
			draw_polyline(pts,cor,2.0)
			draw_line(c+Vector2(-s*0.25,-s*0.8),c+Vector2(-s*0.25,s*0.6),cor,1.2)
			draw_line(c+Vector2(s*0.25,-s*0.6),c+Vector2(s*0.25,s*0.8),cor,1.2)
		"engrenagem":
			draw_arc(c,s*0.5,0,TAU,20,cor,2.0)
			for k in 8:
				var a = TAU*k/8
				draw_line(c+Vector2(cos(a),sin(a))*s*0.55,c+Vector2(cos(a),sin(a))*s*0.85,cor,2.5)
		"voltar":
			draw_arc(c,s*0.6,PI*0.9,PI*2.3,20,cor,2.0)
			draw_line(c+Vector2(-s*0.75,-s*0.05),c+Vector2(-s*0.6,s*0.3),cor,2.0)
			draw_line(c+Vector2(-s*0.6,-s*0.1),c+Vector2(-s*0.25,s*0.05),cor,2.0)
		"madeira":
			draw_rect(Rect2(c+Vector2(-s*0.85,-s*0.35),Vector2(s*1.7,s*0.7)),cor,false,2.0)
			draw_arc(c+Vector2(s*0.85,0),s*0.35,-PI*0.5,PI*0.5,10,cor,2.0)
			draw_circle(c+Vector2(-s*0.85,0),s*0.35,Color(cor.r,cor.g,cor.b,0.35))
			draw_arc(c+Vector2(-s*0.85,0),s*0.35,0,TAU,12,cor,1.5)
			draw_line(c+Vector2(-s*0.3,-s*0.1),c+Vector2(s*0.4,-s*0.1),cor,1.2)
		"pedra":
			var rocha = PackedVector2Array([c+Vector2(-s*0.85,s*0.5),c+Vector2(-s*0.55,-s*0.35),c+Vector2(-s*0.05,-s*0.75),c+Vector2(s*0.6,-s*0.3),c+Vector2(s*0.85,s*0.5),c+Vector2(-s*0.85,s*0.5)])
			draw_polyline(rocha,cor,2.0)
			draw_line(c+Vector2(-s*0.05,-s*0.75),c+Vector2(-s*0.1,s*0.5),cor,1.2)
		"erva":
			draw_line(c+Vector2(0,s*0.85),c+Vector2(0,-s*0.2),cor,2.0)
			draw_arc(c+Vector2(-s*0.35,-s*0.15),s*0.4,-PI*0.1,PI*0.9,10,cor,2.0)
			draw_arc(c+Vector2(s*0.35,-s*0.15),s*0.4,PI*0.1,PI*1.1,10,cor,2.0)
			draw_circle(c+Vector2(0,-s*0.6),s*0.18,cor)
		"agua":
			var gota = PackedVector2Array([c+Vector2(0,-s*0.9),c+Vector2(s*0.55,s*0.2),c+Vector2(s*0.3,s*0.75),c+Vector2(-s*0.3,s*0.75),c+Vector2(-s*0.55,s*0.2),c+Vector2(0,-s*0.9)])
			draw_polyline(gota,cor,2.0)
			draw_circle(c+Vector2(-s*0.12,s*0.25),s*0.14,Color(cor.r,cor.g,cor.b,0.5))
		"cinza":
			draw_circle(c,s*0.95,Color(1.0,0.35,0.08,0.18))
			draw_circle(c,s*0.6,Color(1.0,0.45,0.1,0.45))
			draw_circle(c,s*0.32,Color(1.0,0.82,0.45))
		"menu":
			for k in 3:
				var y = -s*0.5+k*s*0.5
				draw_line(c+Vector2(-s*0.7,y),c+Vector2(s*0.7,y),cor,2.0)
		_:
			draw_circle(c,s*0.3,cor)

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
