## WorldFeedbackPool: apresentação no mundo 3D, sem lógica de jogo. Números flutuantes de dano e
## de colheita (Label3D) e barras de vida de inimigos (visíveis 2,5 s depois de levarem dano),
## todos reutilizados através do ObjectPool. Só reage a EventBus.enemy_damaged, enemy_died e
## floating_text.
## Árvore: WorldFeedbackPool (Node3D, filho da raiz do jogo)
class_name WorldFeedbackPool
extends Node3D

const ObjectPoolScript = preload("res://systems/object_pool.gd")

const DURACAO_BARRA:float = 2.5
const SHADER_BARRA = """shader_type spatial;
render_mode unshaded, depth_test_disabled, cull_disabled, shadows_disabled, blend_mix;
instance uniform float fracao = 1.0;

void vertex() {
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1], INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}

void fragment() {
	float cheio = step(UV.x, fracao);
	vec3 cor = mix(vec3(0.07, 0.055, 0.045), vec3(0.64, 0.11, 0.09), cheio);
	float borda = clamp(step(UV.x, 0.02) + step(0.98, UV.x) + step(UV.y, 0.14) + step(0.86, UV.y), 0.0, 1.0);
	cor = mix(cor, vec3(0.55, 0.44, 0.27), borda);
	ALBEDO = cor;
	ALPHA = 0.92;
}"""

var _pool:ObjectPoolScript
var _material_barra:ShaderMaterial
var _malha_barra:QuadMesh
## id do inimigo -> {"barra": MeshInstance3D, "ficha": int}
var _barras:Dictionary = {}
var _ficha:int = 0

func _ready() -> void:
	_pool = ObjectPoolScript.new(self)
	var shader:Shader = Shader.new()
	shader.code = SHADER_BARRA
	_material_barra = ShaderMaterial.new()
	_material_barra.shader = shader
	_material_barra.render_priority = 10
	_malha_barra = QuadMesh.new()
	_malha_barra.size = Vector2(1.1,0.13)
	EventBus.enemy_damaged.connect(_ao_dano)
	EventBus.enemy_died.connect(_ao_morrer)
	EventBus.floating_text.connect(_ao_texto)

func _ao_dano(alvo:Node3D,id:int,hp:int,hp_max:int,dano:int) -> void:
	if not is_instance_valid(alvo):
		return
	var altura:float = float(alvo.get_meta("altura",1.8))*1.08+0.3
	_mostrar_numero(alvo.global_position+Vector3(0,altura,0),str(dano),Color("#f0d9a0"))
	_mostrar_barra(alvo,id,float(hp)/maxf(float(hp_max),1.0),altura)

func _ao_morrer(id:int,_posicao:Vector3) -> void:
	_esconder_barra(id)

func _ao_texto(posicao:Vector3,texto:String,cor:Color) -> void:
	_mostrar_numero(posicao,texto,cor)

func _mostrar_numero(posicao:Vector3,texto:String,cor:Color) -> void:
	var rotulo:Label3D = _pool.obter(&"numero",_criar_numero)
	rotulo.text = texto
	rotulo.modulate = cor
	rotulo.global_position = posicao
	var tween:Tween = create_tween().set_parallel(true)
	tween.tween_property(rotulo,"global_position",posicao+Vector3(0,1.1,0),0.8)
	tween.tween_property(rotulo,"modulate:a",0.0,0.8)
	tween.chain().tween_callback(_devolver_numero.bind(rotulo))

func _criar_numero() -> Label3D:
	var rotulo:Label3D = Label3D.new()
	rotulo.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	rotulo.no_depth_test = true
	rotulo.fixed_size = false
	rotulo.pixel_size = 0.009
	rotulo.font_size = 56
	rotulo.outline_size = 16
	rotulo.outline_modulate = Color(0,0,0,0.9)
	rotulo.shaded = false
	return rotulo

func _devolver_numero(rotulo:Label3D) -> void:
	_pool.devolver(&"numero",rotulo)

func _mostrar_barra(alvo:Node3D,id:int,fracao:float,altura:float) -> void:
	var entrada:Dictionary = _barras.get(id,{})
	var barra:MeshInstance3D = entrada.get("barra",null)
	if barra == null or not is_instance_valid(barra):
		barra = _pool.obter(&"barra",_criar_barra)
		barra.reparent(alvo,false)
		barra.position = Vector3(0,altura,0)
		barra.show()
	_ficha += 1
	_barras[id] = {"barra":barra,"ficha":_ficha}
	barra.set_instance_shader_parameter("fracao",clampf(fracao,0.0,1.0))
	var ficha:int = _ficha
	get_tree().create_timer(DURACAO_BARRA).timeout.connect(_expirar_barra.bind(id,ficha))

func _expirar_barra(id:int,ficha:int) -> void:
	var entrada:Dictionary = _barras.get(id,{})
	if entrada.is_empty() or int(entrada.ficha) != ficha:
		return
	_esconder_barra(id)

func _esconder_barra(id:int) -> void:
	var entrada:Dictionary = _barras.get(id,{})
	if entrada.is_empty():
		return
	_barras.erase(id)
	var barra:MeshInstance3D = entrada.barra
	if is_instance_valid(barra):
		if barra.get_parent() != self:
			barra.reparent(self,false)
		_pool.devolver(&"barra",barra)

func _criar_barra() -> MeshInstance3D:
	var barra:MeshInstance3D = MeshInstance3D.new()
	barra.mesh = _malha_barra
	barra.material_override = _material_barra
	barra.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return barra
