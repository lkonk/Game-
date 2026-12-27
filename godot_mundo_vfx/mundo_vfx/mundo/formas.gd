class_name FormasMundo
extends RefCounted
## Malhas feitas por código: rocha, pinheiro, tufo de relva e ponte de arcos.


static func rocha(semente: int) -> ArrayMesh:
	var ruido := FastNoiseLite.new()
	ruido.seed = semente
	ruido.frequency = 0.55
	ruido.fractal_octaves = 3
	var bola := SphereMesh.new()
	bola.radial_segments = 14
	bola.rings = 8
	var d := bola.get_mesh_arrays()
	var v: PackedVector3Array = d[Mesh.ARRAY_VERTEX]
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(-1)
	var cortes: Array[Plane] = []
	var rng := RandomNumberGenerator.new()
	rng.seed = semente
	for i in 9:
		cortes.append(Plane(Vector3(rng.randfn(), rng.randfn() * 0.8, rng.randfn()).normalized(), rng.randf_range(0.3, 0.42)))
	for i in v.size():
		var p := v[i]
		for c in cortes: # facetas: corta a bola por planos
			var sobra := c.distance_to(p)
			if sobra > 0.0:
				p -= c.normal * sobra
		p *= 1.0 + ruido.get_noise_3dv(p * 4.0) * 0.16
		v[i] = p * Vector3(1.0, 0.8, 1.0) * 1.25
	for i: int in d[Mesh.ARRAY_INDEX]:
		st.add_vertex(v[i])
	st.generate_normals()
	return st.commit()


## Pinheiro vivo: tronco e saias de ramos caídos. Cor do vértice: r = quanto o vento o mexe, g = luz.
static func pinheiro(semente: int, alto := 9.0) -> ArrayMesh:
	var rng := RandomNumberGenerator.new()
	rng.seed = semente
	var tronco := SurfaceTool.new()
	tronco.begin(Mesh.PRIMITIVE_TRIANGLES)
	_tubo(tronco, Vector3.ZERO, Vector3(0, alto * 0.92, 0), 0.24, 0.03, 6)
	tronco.generate_normals()
	var m := tronco.commit()
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var andares := 11
	for a in andares:
		var f := float(a) / (andares - 1)
		var y := lerpf(alto * 0.17, alto * 0.95, f)
		var raio := lerpf(alto * 0.27, alto * 0.03, pow(f, 0.85)) * rng.randf_range(0.85, 1.12)
		var ramos := int(lerpf(9.0, 5.0, f))
		var giro := rng.randf() * TAU
		for r in ramos:
			var ang := giro + TAU * (r + rng.randf_range(-0.25, 0.25)) / ramos
			var fora := Vector3(cos(ang), 0, sin(ang))
			var lado := Vector3(-fora.z, 0, fora.x)
			var comp := raio * rng.randf_range(0.75, 1.15)
			var cai := comp * rng.randf_range(0.34, 0.55)
			var largo := comp * 0.36
			var p0 := Vector3(0, y + comp * 0.16, 0)
			var meio := fora * comp * 0.55 + Vector3(0, y - cai * 0.25, 0)
			var ponta := fora * comp + Vector3(0, y - cai, 0)
			var b1 := meio + lado * largo - Vector3(0, largo * 0.55, 0)
			var b2 := meio - lado * largo - Vector3(0, largo * 0.55, 0)
			for t: Array in [[p0, b1, meio], [p0, meio, b2], [meio, b1, ponta], [meio, ponta, b2]]:
				for p: Vector3 in t:
					var borda := Vector2(p.x, p.z).length() / maxf(raio, 0.01)
					st.set_color(Color(borda * 0.6 + f * 0.4, 0.45 + 0.55 * borda, rng.randf()))
					st.set_normal((fora * 0.7 + Vector3(0, 0.75, 0) + (p - Vector3(0, y, 0)).normalized() * 0.35).normalized())
					st.add_vertex(p)
	st.commit(m)
	return m


## Tufo com várias folhas curvas. uv.y = 0 na raiz e 1 na ponta.
static func tufo(folhas := 7) -> ArrayMesh:
	var rng := RandomNumberGenerator.new()
	rng.seed = 5
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in folhas:
		var ang := rng.randf() * TAU
		var dir := Vector3(cos(ang), 0, sin(ang))
		var lado := Vector3(-dir.z, 0, dir.x) * 0.022
		var raiz := Vector3(rng.randf_range(-0.2, 0.2), 0, rng.randf_range(-0.2, 0.2))
		var alto := rng.randf_range(0.3, 0.62)
		var curva := rng.randf_range(0.08, 0.3)
		var meio := raiz + dir * curva * 0.3 + Vector3(0, alto * 0.6, 0)
		var ponta := raiz + dir * curva + Vector3(0, alto, 0)
		for t: Array in [[raiz - lado, 0.0, raiz + lado, 0.0, meio + lado * 0.8, 0.6], [raiz - lado, 0.0, meio + lado * 0.8, 0.6, meio - lado * 0.8, 0.6], [meio - lado * 0.8, 0.6, meio + lado * 0.8, 0.6, ponta, 1.0]]:
			for k in 3:
				st.set_uv(Vector2(0.5, t[k * 2 + 1]))
				st.set_normal(Vector3.UP)
				st.add_vertex(t[k * 2])
	return st.commit()


## Ponte de pedra com arcos, ao longo de -Z a +Z, tabuleiro em y = 0.
static func ponte(comprimento: float, largura: float, fundo: float) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(-1)
	var meia := comprimento * 0.5
	var arcos := 3
	var vao := comprimento / arcos
	var passos := 14
	var lx := largura * 0.5
	for a in arcos:
		var z0 := -meia + a * vao
		for i in passos:
			var u0 := float(i) / passos
			var u1 := float(i + 1) / passos
			var za := z0 + u0 * vao
			var zb := z0 + u1 * vao
			var ya := _arco(u0, fundo)
			var yb := _arco(u1, fundo)
			var ta := _lomba(za / meia)
			var tb := _lomba(zb / meia)
			_quad(st, Vector3(lx, ta, za), Vector3(lx, ya, za), Vector3(lx, yb, zb), Vector3(lx, tb, zb))
			_quad(st, Vector3(-lx, tb, zb), Vector3(-lx, yb, zb), Vector3(-lx, ya, za), Vector3(-lx, ta, za))
			_quad(st, Vector3(-lx, yb, zb), Vector3(-lx, ya, za), Vector3(lx, ya, za), Vector3(lx, yb, zb))
			_quad(st, Vector3(-lx, ta, za), Vector3(-lx, tb, zb), Vector3(lx, tb, zb), Vector3(lx, ta, za))
			for s: float in [-1.0, 1.0]: # parapeito, com falhas
				if (i + a * 5) % 9 == 4:
					continue
				var x := s * (lx - 0.18)
				var alto := 0.95 if i % 7 else 1.5
				_caixa(st, Vector3(x, (ta + tb) * 0.5 + alto * 0.5 - 0.1, (za + zb) * 0.5), Vector3(0.42, alto, vao / passos * 0.98))
	st.generate_normals()
	return st.commit()


static func _lomba(u: float) -> float:
	return 0.9 * (1.0 - u * u)


static func _arco(u: float, fundo: float) -> float:
	var c := (u - 0.5) / 0.43
	if absf(c) >= 1.0:
		return -fundo
	return -fundo + (fundo - 0.75) * sqrt(1.0 - c * c)


static func _quad(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
	for p: Vector3 in [a, c, b, a, d, c]:
		st.add_vertex(p)


static func _caixa(st: SurfaceTool, c: Vector3, t: Vector3) -> void:
	var h := t * 0.5
	for eixo in 3:
		for s: float in [-1.0, 1.0]:
			var n := Vector3.ZERO
			n[eixo] = s
			var u := Vector3.ZERO
			u[(eixo + 1) % 3] = 1.0
			var v := n.cross(u)
			var o := c + n * h
			_quad(st, o - u * h - v * h, o - u * h + v * h, o + u * h + v * h, o + u * h - v * h)


static func _tubo(st: SurfaceTool, a: Vector3, b: Vector3, ra: float, rb: float, lados: int) -> void:
	for i in lados:
		var p := Vector3(cos(TAU * i / lados), 0, sin(TAU * i / lados))
		var q := Vector3(cos(TAU * (i + 1) / lados), 0, sin(TAU * (i + 1) / lados))
		_quad(st, a + p * ra, b + p * rb, b + q * rb, a + q * ra)
