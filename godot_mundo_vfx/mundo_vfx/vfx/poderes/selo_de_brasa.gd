class_name VfxSeloDeBrasa
extends VfxPoder
## Um selo desenha-se no chão, cala-se e rebenta numa coluna de fogo.

@export var cor_borda := Color(0.62, 0.07, 0.01)
@export var cor_meio := Color(1.0, 0.33, 0.05)
@export var cor_centro := Color(1.0, 0.86, 0.55)

const REBENTA := 1.25
var _selo: MeshInstance3D
var _marca: MeshInstance3D
var _onda: MeshInstance3D
var _fogo: Array[MeshInstance3D] = []
var _lingua: Node3D
var _suga: GPUParticles3D
var _jorro: GPUParticles3D
var _brasas: GPUParticles3D
var _fumo: GPUParticles3D
var _pedras: GPUParticles3D
var _luz: OmniLight3D


func _monta() -> void:
	_marca = VfxForja.peca(self, null, VfxForja.mat("vfx_marca"))
	_selo = VfxForja.peca(self, null, VfxForja.mat("vfx_selo", {"cor": cor_meio, "cor_quente": cor_centro}))
	var q := PlaneMesh.new()
	q.size = Vector2.ONE * raio * 4.0
	_onda = VfxForja.peca(self, q, VfxForja.mat("vfx_onda", {"cor": cor_meio}), Vector3(0, 0.5, 0))
	# três véus: de fora para dentro, cada um mais claro e mais rápido
	for i in 3:
		var r: float = [raio * 0.72, raio * 0.5, raio * 0.24][i]
		var h: float = [6.5, 8.5, 10.0][i]
		var m := VfxForja.tubo(func(v: float) -> float: return r * (0.62 + 0.5 * sin(minf(v * 2.6, PI * 0.5)) - 0.75 * v * v), h, 36, 18)
		var f := VfxForja.energia(cor_borda, cor_meio, cor_centro, {"escala": Vector2(3.0 - i * 0.7, 0.75), "corre": Vector2(0.08 - i * 0.1, 0.95 + i * 0.35), "ponta_mole": 0.85, "torce": 1.6 - i * 0.4, "fios": 0.35 + 0.2 * i, "forca": [0.5, 0.42, 0.5][i], "semente": i * 0.37})
		_fogo.append(VfxForja.peca(self, m, f))
	_lingua = Node3D.new() # línguas que se abrem para fora
	add_child(_lingua)
	var l := VfxForja.superficie(4, 14, func(u: float, v: float) -> Vector3:
		return Vector3((u - 0.5) * 1.5 * sin(PI * minf(v + 0.12, 1.0)), sin(v * 2.2) * 2.7, 0.8 + v * raio * 0.95))
	var ml := VfxForja.energia(cor_borda, cor_meio, cor_centro, {"escala": Vector2(0.5, 0.5), "corre": Vector2(0.0, 1.3), "ponta_mole": 0.7, "torce": 0.5, "afina_x": true, "forca": 0.7})
	for i in 9:
		VfxForja.peca(_lingua, l, ml).rotation.y = TAU * i / 9.0
	_suga = VfxForja.faiscas(self, 70, 0.9, cor_meio, Vector2(0.2, 0.6), {"raio": raio, "anel": true, "gravidade": 1.5, "radial": -9.0, "orbita": 5.0, "explosao": 0.1, "longo": 0.3})
	_jorro = VfxForja.faiscas(self, 170, 1.5, cor_meio, Vector2(7, 17), {"raio": 0.8, "espalha": 48.0, "gravidade": -11.0, "trava": 1.5})
	_brasas = VfxForja.faiscas(self, 90, 2.6, cor_meio, Vector2(1, 3.5), {"raio": raio * 0.7, "gravidade": 0.8, "espalha": 35.0, "explosao": 0.15, "largo": 0.05, "longo": 0.09})
	_fumo = VfxForja.fumo(self, 26, 3.4, Color(0.09, 0.065, 0.06), Vector2(2.6, 5.0), {"raio": raio * 0.55, "gravidade": 0.9, "vel": Vector2(1.0, 3.0), "explosao": 0.5, "trava": 0.4})
	_pedras = VfxForja.destrocos(self, 34, 1.7, {"raio": raio * 0.4, "espalha": 40.0, "gravidade": -14.0})
	_luz = VfxForja.luz(self, Color(1.0, 0.56, 0.24), raio * 4.5, 2.6)


func _comeca() -> void:
	_selo.mesh = VfxForja.disco(raio, chao, alvo)
	_marca.mesh = VfxForja.disco(raio * 1.15, chao, alvo, 0.04)
	_suga.restart()


func _quadro(_d: float) -> void:
	var silencio := 1.0 - 0.75 * suave(REBENTA - 0.22, REBENTA - 0.05) * (1.0 - entre(REBENTA, REBENTA + 0.03))
	var vive := suave(REBENTA, REBENTA + 0.22) # a coluna sobe
	var morre := suave(3.0, 4.0)
	var s: ShaderMaterial = _selo.material_override
	s.set_shader_parameter("desenha", suave(0.0, 0.95))
	s.set_shader_parameter("brasa", suave(REBENTA, REBENTA + 0.25))
	s.set_shader_parameter("apaga", suave(3.8, duracao))
	s.set_shader_parameter("forca", (1.2 + 0.7 * sin(t * 9.0) * entre(0.6, 1.0)) * silencio)
	_marca.visible = t > REBENTA
	(_marca.material_override as ShaderMaterial).set_shader_parameter("quanto", 1.0 - suave(4.4, duracao))
	for i in 3:
		var f := _fogo[i]
		f.visible = vive > 0.0 and morre < 1.0
		var k := vive * (1.0 + 0.12 * sin(t * 13.0 + i))
		f.scale = Vector3(1.0 + 0.35 * morre - 0.3 * (1.0 - vive), k, 1.0 + 0.35 * morre - 0.3 * (1.0 - vive))
		f.rotation.y = t * (0.7 - i * 1.1)
		(f.material_override as ShaderMaterial).set_shader_parameter("corte", lerpf([0.34, 0.3, 0.24][i], 0.95, morre))
	var li := entre(REBENTA, REBENTA + 0.75)
	_lingua.visible = li > 0.0 and li < 1.0
	_lingua.scale = Vector3.ONE * lerpf(0.35, 1.25, 1.0 - pow(1.0 - li, 3.0))
	((_lingua.get_child(0) as MeshInstance3D).material_override as ShaderMaterial).set_shader_parameter("corte", lerpf(0.1, 0.95, li * li))
	var o := entre(REBENTA, REBENTA + 0.75)
	_onda.visible = o > 0.0 and o < 1.0
	(_onda.material_override as ShaderMaterial).set_shader_parameter("k", o)
	_luz.light_energy = 1.2 * suave(0.0, 1.0) * silencio + 6.5 * vive * (1.0 - morre) * (0.85 + 0.15 * sin(t * 23.0)) + 1.5 * suave(REBENTA, 1.4) * (1.0 - suave(3.6, duracao))
	if uma_vez("bum", REBENTA):
		_jorro.restart()
		_brasas.restart()
		_fumo.restart()
		_pedras.restart()
		impacto.emit(alvo, raio)
		abalo.emit(1.0)
