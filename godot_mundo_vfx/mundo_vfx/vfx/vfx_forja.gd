class_name VfxForja
extends RefCounted
## Oficina dos efeitos: malhas, matérias, partículas e luz. Os poderes só juntam estas peças.

const RUIDO := preload("res://mundo_vfx/texturas/ruido.png")
const PASTA := "res://mundo_vfx/shaders/%s.gdshader"

## 1 = tudo; 0.5 = metade das partículas, para celulares fracos. Mude antes de criar o lançador.
static var qualidade := 1.0


static func mat(nome: String, valores := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load(PASTA % nome)
	m.set_shader_parameter("ruido", RUIDO)
	for k: String in valores:
		m.set_shader_parameter(k, valores[k])
	return m


static func energia(borda: Color, meio: Color, centro: Color, valores := {}) -> ShaderMaterial:
	var v := {"cor_borda": borda, "cor_meio": meio, "cor_centro": centro}
	v.merge(valores)
	return mat("vfx_energia", v)


static func peca(pai: Node3D, malha: Mesh, material: Material, pos := Vector3.ZERO) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	m.mesh = malha
	m.material_override = material
	m.position = pos
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pai.add_child(m)
	return m


static func luz(pai: Node3D, cor: Color, alcance: float, altura := 1.5) -> OmniLight3D:
	var l := OmniLight3D.new()
	l.light_color = cor
	l.omni_range = alcance
	l.light_energy = 0.0
	l.position.y = altura
	pai.add_child(l)
	return l


# ---------- Malhas ----------

## Superfície a partir de uma função f(u, v) -> Vector3.
static func superficie(nu: int, nv: int, f: Callable) -> ArrayMesh:
	var p := PackedVector3Array()
	var uv := PackedVector2Array()
	var ind := PackedInt32Array()
	for j in nv + 1:
		for i in nu + 1:
			var u := float(i) / nu
			var v := float(j) / nv
			p.append(f.call(u, v))
			uv.append(Vector2(u, v))
	for j in nv:
		for i in nu:
			var a := j * (nu + 1) + i
			ind.append_array([a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2])
	var n := PackedVector3Array()
	n.resize(p.size())
	for k in range(0, ind.size(), 3):
		var c := (p[ind[k + 2]] - p[ind[k]]).cross(p[ind[k + 1]] - p[ind[k]])
		for q in 3:
			n[ind[k + q]] += c
	for k in n.size():
		n[k] = n[k].normalized()
	return _malha(p, n, uv, PackedColorArray(), ind)


## Tubo de perfil livre: raio(v) e altura.
static func tubo(raio: Callable, alto: float, lados := 32, aneis := 14) -> ArrayMesh:
	return superficie(lados, aneis, func(u: float, v: float) -> Vector3:
		var r: float = raio.call(v)
		return Vector3(cos(u * TAU) * r, v * alto, sin(u * TAU) * r))


## Crescente deitado (plano XZ), aberto para -Z. uv.y = 0 na lâmina de fora.
static func crescente(raio: float, largura: float, abertura := 2.6) -> ArrayMesh:
	return superficie(40, 6, func(u: float, v: float) -> Vector3:
		var a := (u - 0.5) * abertura
		var g := sin(u * PI)
		var r := raio - v * largura * g
		return Vector3(sin(a) * r, sin(v * PI) * 0.06, -cos(a) * r + (1.0 - g) * raio * 0.12))


## Fita em espiral que fecha para o centro.
static func espiral(raio: float, voltas: float, largura: float, altura := 0.0) -> ArrayMesh:
	return superficie(48, 3, func(u: float, v: float) -> Vector3:
		var r := lerpf(raio, raio * 0.36, pow(u, 0.7))
		var a := u * voltas * TAU
		var l := largura * sin(u * PI) * (v - 0.5)
		return Vector3(cos(a) * (r + l), altura * u * u + l * 0.5, sin(a) * (r + l)))


## Cristal de seis lados, base em y = 0 e ponta em y = 1.
static func cristal(semente: int) -> ArrayMesh:
	var rng := RandomNumberGenerator.new()
	rng.seed = semente
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(-1)
	var lados := 6
	var ombro := rng.randf_range(0.6, 0.76)
	var ponta := Vector3(rng.randf_range(-0.06, 0.06), 1.0, rng.randf_range(-0.06, 0.06))
	var a: Array[Vector3] = []
	var b: Array[Vector3] = []
	for i in lados:
		var g := TAU * (i + rng.randf_range(-0.18, 0.18)) / lados
		var d := Vector3(cos(g), 0, sin(g))
		a.append(d * 0.13 + Vector3(0, -0.12, 0))
		b.append(d * rng.randf_range(0.14, 0.19) + Vector3(0, ombro + rng.randf_range(-0.08, 0.08), 0))
	for i in lados:
		var j := (i + 1) % lados
		for p: Vector3 in [a[i], b[i], b[j], a[i], b[j], a[j], b[i], ponta, b[j]]:
			st.add_vertex(p)
	st.generate_normals()
	return st.commit()


## Raio com ramos, de `de` até `ate`, pelo método do ponto médio.
static func raio(de: Vector3, ate: Vector3, rng: RandomNumberGenerator, ramos := 4, desvio := 0.16) -> ArrayMesh:
	var p := PackedVector3Array()
	var n := PackedVector3Array()
	var uv := PackedVector2Array()
	var c := PackedColorArray()
	var ind := PackedInt32Array()
	var tronco := _quebra(de, ate, rng, 6, desvio)
	_fita(tronco, 1.0, 1.0, p, n, uv, c, ind)
	for i in ramos:
		var k := rng.randi_range(8, tronco.size() - 18)
		var dir := (ate - de).normalized() * rng.randf_range(0.5, 1.0) + Vector3(rng.randf_range(-1, 1), 0, rng.randf_range(-1, 1)) * 0.9
		_fita(_quebra(tronco[k], tronco[k] + dir * de.distance_to(ate) * rng.randf_range(0.14, 0.32), rng, 4, 0.2), 0.45, 0.05, p, n, uv, c, ind)
	return _malha(p, n, uv, c, ind)


static func _quebra(de: Vector3, ate: Vector3, rng: RandomNumberGenerator, vezes: int, desvio: float) -> PackedVector3Array:
	var l := PackedVector3Array([de, ate])
	var d := de.distance_to(ate) * desvio
	for v in vezes:
		var m := PackedVector3Array()
		for i in l.size() - 1:
			m.append(l[i])
			m.append((l[i] + l[i + 1]) * 0.5 + Vector3(rng.randf_range(-1, 1), rng.randf_range(-0.4, 0.4), rng.randf_range(-1, 1)) * d)
		m.append(l[l.size() - 1])
		l = m
		d *= 0.5
	return l


static func _fita(l: PackedVector3Array, w0: float, w1: float, p: PackedVector3Array, n: PackedVector3Array, uv: PackedVector2Array, c: PackedColorArray, ind: PackedInt32Array) -> void:
	var b := p.size()
	for i in l.size():
		var dir := (l[mini(i + 1, l.size() - 1)] - l[maxi(i - 1, 0)]).normalized()
		var f := float(i) / (l.size() - 1)
		for s in 2:
			p.append(l[i])
			n.append(dir)
			uv.append(Vector2(s, f))
			c.append(Color(lerpf(w0, w1, f), 0, 0))
		if i > 0:
			var q := b + i * 2
			ind.append_array([q - 2, q - 1, q, q, q - 1, q + 1])


static func _malha(p: PackedVector3Array, n: PackedVector3Array, uv: PackedVector2Array, c: PackedColorArray, ind: PackedInt32Array) -> ArrayMesh:
	var d := []
	d.resize(Mesh.ARRAY_MAX)
	d[Mesh.ARRAY_VERTEX] = p
	d[Mesh.ARRAY_NORMAL] = n
	d[Mesh.ARRAY_TEX_UV] = uv
	if not c.is_empty():
		d[Mesh.ARRAY_COLOR] = c
	d[Mesh.ARRAY_INDEX] = ind
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, d)
	return m


## Disco que assenta no relevo: chame outra vez a cada lançamento.
static func disco(raio: float, chao: Callable, centro: Vector3, sobe := 0.06, n := 14) -> ArrayMesh:
	var base := centro.y
	return superficie(n, n, func(u: float, v: float) -> Vector3:
		var x := (u - 0.5) * 2.0 * raio
		var z := (v - 0.5) * 2.0 * raio
		return Vector3(x, float(chao.call(centro.x + x, centro.z + z)) - base + sobe, z))


# ---------- Partículas ----------

## Faíscas esticadas pela velocidade.
static func faiscas(pai: Node3D, quantas: int, vida: float, cor: Color, v := Vector2(4, 10), extra := {}) -> GPUParticles3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.vertex_color_use_as_albedo = true
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.disable_fog = true
	m.albedo_texture = _risco()
	m.distance_fade_mode = BaseMaterial3D.DISTANCE_FADE_PIXEL_ALPHA # perto da câmara não tapa a vista
	m.distance_fade_min_distance = 2.0
	m.distance_fade_max_distance = 6.0
	var q := QuadMesh.new()
	q.size = Vector2(float(extra.get("largo", 0.045)) * 1.7, float(extra.get("longo", 0.5)) * 1.25)
	q.material = m
	var g := particulas(pai, q, quantas, vida, extra)
	g.transform_align = GPUParticles3D.TRANSFORM_ALIGN_Z_BILLBOARD_Y_TO_VELOCITY
	var p: ParticleProcessMaterial = g.process_material
	p.initial_velocity_min = v.x
	p.initial_velocity_max = v.y
	p.color_ramp = rampa([Color(1, 1, 1), cor, Color(cor.r * 0.5, cor.g * 0.2, cor.b * 0.3), Color.BLACK], [0.0, 0.18, 0.6, 1.0])
	return g


static var _textura_risco: GradientTexture2D


## Risco macio: claro no meio, some nas pontas.
static func _risco() -> GradientTexture2D:
	if _textura_risco == null:
		var g := Gradient.new()
		g.offsets = PackedFloat32Array([0.0, 0.35, 1.0])
		g.colors = PackedColorArray([Color.WHITE, Color(0.75, 0.75, 0.75), Color.BLACK])
		_textura_risco = GradientTexture2D.new()
		_textura_risco.gradient = g
		_textura_risco.fill = GradientTexture2D.FILL_RADIAL
		_textura_risco.fill_from = Vector2(0.5, 0.5)
		_textura_risco.fill_to = Vector2(1.0, 0.5)
		_textura_risco.width = 32
		_textura_risco.height = 64
	return _textura_risco


## Fumo, poeira ou bruma que se desfaz onde toca no chão.
static func fumo(pai: Node3D, quantos: int, vida: float, cor: Color, tamanho := Vector2(1.5, 3.0), extra := {}) -> GPUParticles3D:
	var q := QuadMesh.new()
	q.material = mat("nevoa", {"usa_cor_mundo": false, "cor": cor, "densidade": extra.get("densidade", 0.6), "suave": 0.8})
	var g := particulas(pai, q, quantos, vida, extra)
	var p: ParticleProcessMaterial = g.process_material
	p.anim_offset_max = 1.0
	p.scale_min = tamanho.x
	p.scale_max = tamanho.y
	p.scale_curve = curva([0.35, 0.8, 1.0])
	p.color_ramp = rampa([Color(1, 1, 1, 0), Color(1, 1, 1, 1), Color(1, 1, 1, 0.5), Color(1, 1, 1, 0)], [0.0, 0.12, 0.55, 1.0])
	return g


## Destroços de pedra que caem.
static func destrocos(pai: Node3D, quantos: int, vida: float, extra := {}) -> GPUParticles3D:
	var r := FormasMundo.rocha(77)
	r.surface_set_material(0, preload("res://mundo_vfx/dados/rocha.tres"))
	var g := particulas(pai, r, quantos, vida, extra)
	var p: ParticleProcessMaterial = g.process_material
	p.scale_min = 0.05
	p.scale_max = 0.22
	p.initial_velocity_min = 4.0
	p.initial_velocity_max = 9.5
	p.scale_curve = curva([1.0, 1.0, 1.0, 0.0])
	return g


## Base comum. extra: raio, anel, espalha, sobe, gravidade, trava, radial, orbita, explosao, sempre.
static func particulas(pai: Node3D, malha: Mesh, quantas: int, vida: float, extra := {}) -> GPUParticles3D:
	var g := GPUParticles3D.new()
	g.amount = maxi(4, int(quantas * qualidade))
	g.lifetime = vida
	g.one_shot = not extra.get("sempre", false)
	g.explosiveness = extra.get("explosao", 0.95)
	g.emitting = false
	g.draw_pass_1 = malha
	g.visibility_aabb = AABB(Vector3(-14, -4, -14), Vector3(28, 20, 28))
	g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var p := ParticleProcessMaterial.new()
	var raio: float = extra.get("raio", 0.3)
	if extra.get("anel", false):
		p.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
		p.emission_ring_axis = Vector3.UP
		p.emission_ring_height = 0.2
		p.emission_ring_radius = raio
		p.emission_ring_inner_radius = raio * 0.8
	else:
		p.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
		p.emission_sphere_radius = raio
	p.direction = extra.get("direcao", Vector3.UP)
	p.spread = extra.get("espalha", 70.0)
	p.gravity = Vector3(0, extra.get("gravidade", -9.0), 0)
	p.damping_min = extra.get("trava", 0.0)
	p.damping_max = p.damping_min * 1.5
	var v: Vector2 = extra.get("vel", Vector2(0.5, 1.5))
	p.initial_velocity_min = v.x
	p.initial_velocity_max = v.y
	p.radial_accel_min = extra.get("radial", 0.0)
	p.radial_accel_max = p.radial_accel_min * 1.3
	if extra.has("orbita"):
		p.tangential_accel_min = extra.orbita
		p.tangential_accel_max = extra.orbita * 1.4
	g.process_material = p
	pai.add_child(g)
	return g


static func rampa(cores: Array, tempos: Array) -> GradientTexture1D:
	var g := Gradient.new()
	g.offsets = PackedFloat32Array(tempos)
	g.colors = PackedColorArray(cores)
	var t := GradientTexture1D.new()
	t.gradient = g
	t.width = 64
	return t


static func curva(valores: Array) -> CurveTexture:
	var c := Curve.new()
	for i in valores.size():
		c.add_point(Vector2(float(i) / (valores.size() - 1), valores[i]))
	var t := CurveTexture.new()
	t.curve = c
	t.width = 64
	return t
