# terreno_voxel.gd
# Campanha, portões, evacuação e save testados na Godot 4.7.2 em modo headless.
# A meta de 60 FPS ainda precisa ser medida no iPhone com o renderizador Mobile.
extends Node3D

signal altar(indice: int)
signal som(tipo: String)
signal trava

const R = [113.75, 68.25, 29.25]
const N = [Vector3.FORWARD, Vector3.RIGHT, Vector3.BACK, Vector3.LEFT]
const ALTARES = [Vector3(6,0,101), Vector3(6,6,55), Vector3(6,13,19)]
const FORJA = Vector3(-12,6,54)
const FOGO = Vector3(-6,6,52)
const ROCHA = [Vector3(12,0,126), Vector3(-12,0,-126), Vector3(126,0,-12), Vector3(-126,0,12)]

var hp = [110,145,185]
var max_hp = [110,145,185]
var setor = 0
var portoes = []
var casas = [[],[],[]]
var lotes: Array[Rect2] = []
var luzes = []
var clima = ShaderMaterial.new()
var ruido = FastNoiseLite.new()
var alturas = PackedFloat32Array()
var nav = AStarGrid2D.new()
var lotacao = {}
var grupos = {}
var ativos = {}
var florestas = {}
var fila: Array[Vector2i] = []
var arvores = {}
var cortadas = {}
var formas = {}
var camera_stream: Camera3D

func _ready():
	ruido.seed = 1349
	ruido.frequency = 0.014
	ruido.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	ruido.fractal_octaves = 3
	nav.region = Rect2i(-155,-155,310,310)
	nav.cell_size = Vector2.ONE
	nav.offset = Vector2.ONE * 0.5
	nav.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_NEVER
	nav.update()
	preparar_arte()
	montanha()
	construir()
	enviar()
	set_process(false)

func preparar_arte():
	var atlas = Image.create(72,40,false,Image.FORMAT_RGBA8)
	var cores = [Color("#59704b"),Color("#825342"),Color("#566643")]
	for tipo in 3:
		var sil = Image.create(24,40,false,Image.FORMAT_RGBA8)
		for y in 38:
			for x in 24:
				var dx = x - 11.5
				var ramo = absf(dx - 2*sin(y*0.21)) < 1.5 and y > 12
				var folha = false
				match tipo:
					0:
						folha = y>2 and y<32 and absf(dx)<y*0.24+2.0-fmod(y,8.0)*0.48
					1:
						ramo = ramo or (y>8 and y<24 and absf(absf(dx)-(24-y)*0.54)<1.2)
						folha = Vector2(dx+5,y-12).length()<5 or Vector2(dx-4,y-9).length()<6
					2:
						folha = Vector2(dx,(y-26)*1.22).length()<10
				if folha:
					sil.set_pixel(x,y,cores[tipo].lightened(float(posmod(x*13+y*7,9))/70.0))
				elif ramo:
					sil.set_pixel(x,y,Color("#543e36"))
		for y in 40:
			for x in 24:
				var c = sil.get_pixel(x,y)
				if c.a == 0:
					for d in [Vector2i.UP,Vector2i.DOWN,Vector2i.LEFT,Vector2i.RIGHT]:
						var q = Vector2i(x,y)+d
						if Rect2i(0,0,24,40).has_point(q) and sil.get_pixelv(q).a>0:
							c = Color("#172527")
							break
				atlas.set_pixel(tipo*24+x,y,c)

	var sh = Shader.new()
	sh.code = """shader_type spatial;
render_mode cull_disabled;
uniform sampler2D atlas : source_color, filter_nearest, repeat_disable;
uniform float clima_intensidade;
uniform float geada_fator;
uniform float cinza_sangue_fator;
varying flat float especie;

void vertex() {
	especie = INSTANCE_CUSTOM.r;
	if (especie > 0.5) {
		vec3 up = vec3(0.0, 1.0, 0.0);
		vec3 right = normalize(cross(up, MAIN_CAM_INV_VIEW_MATRIX[2].xyz));
		mat4 face = mat4(
			vec4(right * length(MODEL_MATRIX[0].xyz), 0.0),
			vec4(up * length(MODEL_MATRIX[1].xyz), 0.0),
			vec4(cross(right, up), 0.0),
			MODEL_MATRIX[3]
		);
		MODELVIEW_MATRIX = VIEW_MATRIX * face;
		MODELVIEW_NORMAL_MATRIX = mat3(VIEW_MATRIX) * mat3(right, up, cross(right, up));
		VERTEX.x += sin(TIME * 1.7 + MODEL_MATRIX[3].x) * 0.025 * (1.0 - UV.y);
	}
}

void fragment() {
	vec3 c = COLOR.rgb;
	float borda = 1.0 - smoothstep(0.05, 0.52, UV.y);
	if (especie > 0.5) {
		vec2 uv = vec2((clamp(UV.x, 0.022, 0.978) + especie - 1.0) / 3.0, UV.y);
		vec4 tex = texture(atlas, uv);
		if (tex.a < 0.5) { discard; }
		c = tex.rgb;
		borda = (1.0 - smoothstep(0.32, 0.68, UV.y)) * smoothstep(0.12, 0.32, max(c.r,c.g)*2.0);
	}
	c = mix(c, vec3(dot(c, vec3(0.28,0.55,0.17))), clima_intensidade*0.42);
	ALBEDO = mix(c, vec3(0.76,0.84,0.86), borda*geada_fator);
	EMISSION = vec3(0.52,0.025,0.012) * borda * cinza_sangue_fator;
}"""
	clima.shader = sh
	clima.set_shader_parameter("atlas", ImageTexture.create_from_image(atlas))
	formas["bloco"] = BoxMesh.new()
	formas["telha"] = BoxMesh.new()
	formas["mata"] = QuadMesh.new()
	formas.telha.material = clima
	formas.mata.material = clima
	var m = StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	var img = Image.create(16,16,false,Image.FORMAT_RGBA8)
	for y in 16:
		for x in 16:
			img.set_pixel(x,y,Color.WHITE.darkened(posmod(x*17+y*7+x*y,13)*0.012))
	m.albedo_texture = ImageTexture.create_from_image(img)
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	formas.bloco.material = m

func amostra(x:float,z:float)->float:
	var r = maxf(absf(x),absf(z))
	var via = 1.0-smoothstep(6,15,minf(absf(x),absf(z)))
	var h = 6*(1-clampf((r-78)/lerpf(6,18,via),0,1))
	h += 7*(1-clampf((r-39)/lerpf(6,18,via),0,1))
	if r>117:
		h += smoothstep(117,220,r)*(-22+ruido.get_noise_2d(x,z)*17+5*sin(x*.023+z*.017))
	if z>=117 and z<=129 and absf(x)>5 and absf(x)<24:
		h -= 4
	return lerpf(h,-36,smoothstep(360,420,r))

func obter_altura_terreno(x:float,z:float)->float:
	var u = clampf((x+450)/3,0,299.999)
	var v = clampf((z+450)/3,0,299.999)
	var k = floori(v)*301+floori(u)
	var a = u-floorf(u)
	var b = v-floorf(v)
	var h:float
	if a+b<=1:
		h = alturas[k]+a*(alturas[k+1]-alturas[k])+b*(alturas[k+301]-alturas[k])
	else:
		h = alturas[k+302]+(1-a)*(alturas[k+301]-alturas[k+302])+(1-b)*(alturas[k+1]-alturas[k+302])
	var r = maxf(absf(x),absf(z))
	if minf(absf(x),absf(z))<=6 and ((r>=39 and r<=57) or (r>=78 and r<=96)):
		h += 0.12
	if absf(x)<=5 and z>=116 and z<=131:
		h = maxf(h,0.09)
	return h

func pe(p:Vector3)->Vector3:
	p.y = obter_altura_terreno(p.x,p.z)
	return p

func colisao(forma:Shape3D,p:Vector3)->StaticBody3D:
	var corpo = StaticBody3D.new()
	var col = CollisionShape3D.new()
	col.shape = forma
	corpo.add_child(col)
	corpo.position = p
	add_child(corpo)
	return corpo

func caixa(p:Vector3,s:Vector3)->StaticBody3D:
	var f = BoxShape3D.new()
	f.size = s
	return colisao(f,p)

func montanha():
	alturas.resize(301*301)
	for j in 301:
		for i in 301:
			alturas[j*301+i] = amostra(i*3-450,j*3-450)
	var f = HeightMapShape3D.new()
	f.map_width = 301
	f.map_depth = 301
	var dados = alturas.duplicate()
	for k in dados.size():
		dados[k] /= 3
	f.map_data = dados
	colisao(f,Vector3.ZERO).scale = Vector3.ONE*3
	for j in 10:
		for i in 10:
			var st = SurfaceTool.new()
			st.begin(Mesh.PRIMITIVE_TRIANGLES)
			st.set_material(formas.bloco.material)
			for z in 31:
				for x in 31:
					var ix = i*30+x
					var iz = j*30+z
					var k = iz*301+ix
					var p = Vector3(ix*3-450,alturas[k],iz*3-450)
					var nx = alturas[iz*301+maxi(0,ix-1)]-alturas[iz*301+mini(300,ix+1)]
					var nz = alturas[maxi(0,iz-1)*301+ix]-alturas[mini(300,iz+1)*301+ix]
					var cor = Color("#455b49")
					if minf(absf(p.x),absf(p.z))<6 and maxf(absf(p.x),absf(p.z))<114:
						cor = Color("#a2977e")
					elif absf(p.x-14*sin(p.z*.035))<4 or absf(p.z-12*sin(p.x*.029))<4:
						cor = Color("#76684e")
					st.set_color(cor)
					st.set_normal(Vector3(nx,6,nz).normalized())
					st.set_uv(Vector2(p.x,p.z)/3)
					st.add_vertex(p)
					if x<30 and z<30:
						for d in [0,1,31,1,32,31]:
							st.add_index(z*31+x+d)
			var mi = MeshInstance3D.new()
			mi.mesh = st.commit()
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			add_child(mi)
	peca(Vector3(0,-36.65,0),Vector3(5000,1,5000),"405749",2)

func chave(p:Vector3)->Vector2i:
	return Vector2i(floori(p.x/30),floori(p.z/30))

func cel(p:Vector3)->Vector2i:
	return Vector2i(floori(p.x),floori(p.z))

func peca(p:Vector3,s:Vector3,cor:String,lod:=1,giro:=0.0,tombo:=0.0,tipo:="bloco",variante:=0):
	var ch = chave(p)
	var k = Vector4i(ch.x,ch.y,lod,["bloco","telha","mata"].find(tipo))
	if not lotacao.has(k):
		lotacao[k] = []
	var b = Basis(Vector3.UP,giro)*Basis(Vector3.RIGHT,tombo)*Basis.from_scale(s)
	lotacao[k].append([Transform3D(b,p),Color(cor),variante])

func enviar():
	for k in lotacao:
		var lista:Array = lotacao[k]
		var m = MultiMesh.new()
		m.transform_format = MultiMesh.TRANSFORM_3D
		m.use_colors = true
		m.use_custom_data = true
		m.mesh = formas[["bloco","telha","mata"][k.w]]
		m.instance_count = lista.size()
		var mi = MultiMeshInstance3D.new()
		mi.multimesh = m
		for i in lista.size():
			var it:Array = lista[i]
			m.set_instance_transform(i,it[0])
			m.set_instance_color(i,it[1])
			m.set_instance_custom_data(i,Color(it[2],0,0))
			if k.w==2:
				var pos:Vector3 = it[0].origin
				arvores[cel(pos)] = [m,i,pe(pos)]
		var ch = Vector2i(k.x,k.y)
		if not grupos.has(ch):
			grupos[ch] = []
		grupos[ch].append([mi,k.z,k.w])
		mi.visible = k.z==2
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)
	lotacao.clear()

func bloquear(p:Vector3,s:Vector3):
	for z in range(floori(p.z-s.z*.5),ceili(p.z+s.z*.5)):
		for x in range(floori(p.x-s.x*.5),ceili(p.x+s.x*.5)):
			nav.set_point_solid(Vector2i(x,z))

func casa(p:Vector3,anel:int):
	var s = Vector3(5,3.3,6)
	if anel==1:
		s = Vector3(7,4.8,8)
	var lote = Rect2(Vector2(p.x-s.x/2-1,p.z-s.z/2-1),Vector2(s.x+2,s.z+2))
	for outro in lotes:
		if lote.intersects(outro):
			return
	lotes.append(lote)
	var z = s.z/2
	peca(p,Vector3(s.x+2,.14,s.z+2),"827d6d")
	peca(p+Vector3.UP*s.y/2,s,"bcab89")
	caixa(p+Vector3.UP*s.y/2,s)
	bloquear(p,s)
	for lado in [-1,1]:
		var t = .49
		peca(p+Vector3(0,s.y+z*tan(t)/2,lado*z/2),Vector3(s.x+.6,.25,(z+.38)/cos(t)),"694e45",1,0,lado*t,"telha")
		peca(p+Vector3(lado*(s.x/2-.15),s.y/2,z+.02),Vector3(.22,s.y,.16),"533c30",0)
		peca(p+Vector3(lado*s.x*.31,1.7,z+.06),Vector3(.7,.85,.12),"ffaa33",0)
	peca(p+Vector3(0,1.2,z+.08),Vector3(1.25,2.4,.16),"583d31",0)
	peca(p+Vector3(s.x*.29,s.y+1,0),Vector3(.7,2.1,.8),"71655c",1)
	peca(p+Vector3(-s.x*.3,2.65,z+.14),Vector3(.56,.85,.1),"9e1b1b",0)
	casas[anel].append(p+Vector3(0,0,z+.85))

func construir():
	for j in 3:
		var r:float = R[j]
		var h = 5.5+j*1.25
		for n:Vector3 in N:
			var p = pe(n*r)
			var l = Vector3(n.z,0,-n.x)
			var yaw = atan2(n.x,n.z)
			for lado in [-1,1]:
				var q = p+l*lado*(r+4)*.5+Vector3.UP*h/2
				var s = Vector3(r-4,h,1)
				peca(q,s,"737775",2,yaw)
				if absf(n.x)>.5:
					s = Vector3(1,h,r-4)
				caixa(q,s)
				bloquear(q,s)
				peca(p+l*lado*4.8+Vector3.UP*h*.54,Vector3(1.6,h*1.08,2),"827c70",2,yaw)
			var folhas = []
			var mat = StandardMaterial3D.new()
			mat.albedo_color = Color("#78563c")
			for lado in [-1,1]:
				var pivot = Node3D.new()
				add_child(pivot)
				pivot.position = p+l*lado*4
				pivot.rotation.y = yaw
				var folha = MeshInstance3D.new()
				folha.mesh = formas.bloco
				folha.material_override = mat
				folha.position = Vector3(-lado*2,2.25,0)
				folha.scale = Vector3(4.04,4.5,.38)
				pivot.add_child(folha)
				folhas.append(pivot)
			var barra = Vector3(8,4.6,.55)
			if absf(n.x)>.5:
				barra = Vector3(.55,4.6,8)
			var barreira = MeshInstance3D.new()
			barreira.mesh = formas.bloco
			barreira.scale = Vector3(7.6,.45,.42)
			barreira.rotation.y = yaw
			barreira.position = p+n*.55+Vector3.UP*1.4
			add_child(barreira)
			barreira.hide()
			var corpo = caixa(p+Vector3.UP*2.3,barra)
			bloquear(p,barra)
			portoes.append({"p":p,"n":n,"yaw":yaw,"folhas":folhas,"corpo":corpo,
				"a":0.0,"aberto":false,"trava":false,"extra":0,"barricada":barreira})
		for lado in [-1,1]:
			if j==0:
				for v:Vector2 in [Vector2(16,99),Vector2(35,99),Vector2(55,-101),Vector2(86,24)]:
					casa(pe(Vector3(v.x*lado,0,v.y)),j)
			elif j==1:
				for z in [-59,59]:
					casa(pe(Vector3(lado*33,0,z)),j)
			else:
				for z in [-16,16]:
					casa(pe(Vector3(lado*16,0,z)),j)
		var area = Area3D.new()
		area.position = ALTARES[j]
		var col = CollisionShape3D.new()
		var cilindro = CylinderShape3D.new()
		cilindro.radius = 1.5
		cilindro.height = 2.4
		col.shape = cilindro
		area.add_child(col)
		add_child(area)
		area.body_entered.connect(entrada_altar.bind(j))
		peca(area.position,Vector3(3,.25,3),"659598")
		for lado in [-1,1]:
			peca(area.position+Vector3(lado*1.3,.85,0),Vector3(.45,1.7,.55),"73969a")

	for j in [1,2]:
		var r:float = R[j]
		for lado in [-1,1]:
			for i in 6:
				var q = pe(Vector3(10,0,r+lado*(i+.5)*.5))
				var h = (6.5+j)*(1-smoothstep(0,3,(i+.5)*.5))
				peca(q+Vector3.UP*h,Vector3(2.2,.2,.54),"806c52",1)
	for horta in [Vector3(-72,0,85),Vector3(78,0,-85)]:
		for x in 4:
			peca(pe(horta)+Vector3(x*.5,.09,0),Vector3(.4,.15,2.4),"604931",0)
			for z in 4:
				peca(pe(horta)+Vector3(x*.5,.24,z*.56-.8),Vector3(.32,.28,.35),"75834b",0)
	for i in 12:
		var a = TAU*i/12
		peca(Vector3(9+cos(a)*1.2,6.6,49+sin(a)*1.2),Vector3(.7,1.2,.45),"8a8779",1,-a)
	peca(Vector3(9,6.45,49),Vector3(2,.2,2),"386b61")
	for inicio in [39,78]:
		for n:Vector3 in N:
			var yaw = atan2(n.x,n.z)
			for i in 36:
				var p = pe(n*(inicio+(i+.5)*.5))
				peca(p-Vector3.UP*.16,Vector3(12,.26,.5),"999283",1,yaw)
			var pts = PackedVector3Array()
			for x in [-6,6]:
				for z in [inicio,inicio+18]:
					var y = obter_altura_terreno(0,z)
					for a in [y,-1.0]:
						pts.append(Vector3(x,a,z).rotated(Vector3.UP,yaw))
			var f = ConvexPolygonShape3D.new()
			f.points = pts
			colisao(f,Vector3.ZERO)
	for z in range(116,131):
		peca(Vector3(0,.025,z+.5),Vector3(10,.13,.98),"8f674d")
	caixa(Vector3(0,-.01,123.5),Vector3(10,.2,15))
	peca(Vector3(0,-1.6,123),Vector3(48,.18,12),"1d6f5f")
	peca(Vector3(0,21,-6),Vector3(9,16,9),"747b78",2)
	peca(Vector3(0,29,-6),Vector3(10,.9,10),"999789",2)
	caixa(Vector3(0,21,-6),Vector3(9,16,9))
	bloquear(Vector3(0,21,-6),Vector3(9,16,9))
	for p:Vector3 in [FOGO,FORJA,Vector3(-5,0,104),Vector3(5,6,58)]:
		peca(p+Vector3.UP*.5,Vector3(1,1,1),"674d3d",0)
		peca(p+Vector3.UP*1.1,Vector3(.65,.45,.65),"ffaa33",0)
		var luz = OmniLight3D.new()
		luz.position = p+Vector3.UP*1.5
		luz.light_color = Color("#ffaa33")
		luz.omni_range = 4.5
		luz.shadow_enabled = false
		add_child(luz)
		luzes.append(luz)
	for p:Vector3 in ROCHA:
		peca(pe(p)+Vector3.UP*.6,Vector3(2.5,1.2,2),"858c83")
	peca(FORJA+Vector3(1.1,1,0),Vector3(1.6,.45,.7),"444c52")

func entrada_altar(body:Node,indice:int):
	if body.is_in_group("vigia"):
		altar.emit(indice)

func floresta(ch:Vector2i):
	florestas[ch] = true
	var rng = RandomNumberGenerator.new()
	rng.seed = hash(Vector3i(ch.x,ch.y,1349))
	var usados = {}
	for i in 37:
		var p = Vector3(ch.x*30+rng.randf_range(.5,29.5),0,ch.y*30+rng.randf_range(.5,29.5))
		var r = maxf(absf(p.x),absf(p.z))
		if r<121 or r>357 or minf(absf(p.x),absf(p.z))<7 or ruido.get_noise_2d(p.x+420,p.z-190)>.28:
			continue
		var tipo = rng.randi_range(1,3)
		var h = rng.randf_range(5,8.4)
		if tipo==3:
			h = 2.1
		var c = cel(p)
		if cortadas.has(c) or usados.has(c):
			continue
		usados[c] = true
		p = pe(Vector3(c.x+.5,0,c.y+.5))
		peca(p+Vector3.UP*h/2,Vector3(h*.65,h,1),"ffffff",1,0,0,"mata",tipo)
	enviar()

func atualizar(p:Vector3,cam:Camera3D):
	camera_stream = cam
	var atual = chave(p)
	ativos.clear()
	fila.clear()
	for z in range(-3,4):
		for x in range(-3,4):
			var ch = atual+Vector2i(x,z)
			var d = (Vector2(ch*30)+Vector2(15,15)-Vector2(p.x,p.z)).abs()-Vector2(15,15)
			var dist = d.max(Vector2.ZERO).length()
			if dist<=75:
				ativos[ch] = int(dist>32)
				if not florestas.has(ch):
					fila.append(ch)
	for ch:Vector2i in florestas.keys():
		if (ch-atual).abs().length_squared()>36:
			florestas.erase(ch)
			for item in grupos.get(ch,[]).duplicate():
				if item[2]==2:
					var m:MultiMesh = item[0].multimesh
					for i in m.instance_count:
						arvores.erase(cel(m.get_instance_transform(i).origin))
					item[0].queue_free()
					grupos[ch].erase(item)
			if grupos.get(ch,[]).is_empty():
				grupos.erase(ch)
	for ch in grupos:
		visao(ch)
	for luz in luzes:
		luz.visible = luz.position.distance_squared_to(p)<=1024
	for i in range(setor*4,12):
		var g = portoes[i]
		var perto = g.p.distance_squared_to(p)<=75*75
		g.barricada.visible = perto and g.extra>0
		for folha in g.folhas:
			folha.visible = perto
	set_process(not fila.is_empty())

func visao(ch:Vector2i):
	var cam = camera_stream
	var v = Vector2(ch*30)+Vector2(15,15)-Vector2(cam.position.x,cam.position.z)
	var frente = Vector2(-cam.global_basis.z.x,-cam.global_basis.z.z).normalized()
	var mostra = v.length()<22 or frente.dot(v.normalized())>=-.25
	var lod = ativos.get(ch,2)
	for item in grupos.get(ch,[]):
		var mi:MultiMeshInstance3D = item[0]
		mi.visible = item[1]==2 or (lod<2 and item[1]>=lod and mostra)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if lod==0 and mostra:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON

func _process(_delta):
	var inicio = Time.get_ticks_usec()
	while not fila.is_empty() and Time.get_ticks_usec()-inicio<1500:
		var ch = fila.pop_back()
		floresta(ch)
		visao(ch)
	set_process(not fila.is_empty())

func colher(p:Vector3)->int:
	for z in range(-2,3):
		for x in range(-2,3):
			var c = cel(p)+Vector2i(x,z)
			if arvores.has(c) and arvores[c][2].distance_to(p)<2.5:
				var a:Array = arvores[c]
				a[0].set_instance_transform(a[1],Transform3D(Basis.from_scale(Vector3.ONE*.001),a[2]-Vector3.UP*60))
				cortadas[c] = true
				arvores.erase(c)
				return 1
	for q:Vector3 in ROCHA:
		if pe(q).distance_to(p)<3:
			return 2
	return 0

func livre(p:Vector3)->bool:
	return maxf(absf(p.x),absf(p.z))<359 and not arvores.has(cel(p))

func caminho(p:Vector3,q:Vector3)->PackedVector2Array:
	if nav.is_in_boundsv(cel(p)) and nav.is_in_boundsv(cel(q)):
		return nav.get_point_path(cel(p),cel(q))
	return PackedVector2Array()

func romper():
	for i in range(setor*4,setor*4+4):
		var g = portoes[i]
		g.corpo.collision_layer = 0
		g.barricada.hide()
		g.extra = 0
		for f in g.folhas:
			f.hide()
		var l = Vector3(g.n.z,0,-g.n.x)
		for x in range(-4,4):
			for z in [-.56,0,.56]:
				nav.set_point_solid(cel(g.p+l*(x+.5)+g.n*z),false)
	setor += 1

func mover_portoes(p:Vector3,inimigos:Array,dt:float):
	for i in range(setor*4,12):
		var g = portoes[i]
		var perto = p.distance_squared_to(g.p)<64
		var perigo = false
		if perto:
			for e in inimigos:
				if e.pv>0 and e.p.distance_squared_to(g.p)<42.25:
					perigo = true
					break
		if perigo and not g.trava:
			trava.emit()
		g.trava = perigo
		var abrir = perto and not perigo
		if g.aberto!=abrir:
			g.aberto = abrir
			som.emit("rangido")
		var alvo = 0.0
		if abrir:
			alvo = PI*.5
		if g.a==alvo:
			continue
		g.a = lerp_angle(g.a,alvo,1-exp(-8*dt))
		if absf(g.a-alvo)<.008:
			g.a = alvo
			if not abrir and p.distance_to(g.p)<16:
				som.emit("batida")
		for k in 2:
			g.folhas[k].rotation.y = g.yaw+(2*k-1)*g.a
		g.corpo.collision_layer = int(g.a<1.35 or perigo)
