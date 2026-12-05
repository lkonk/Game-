# rig_3d.gd
# Rig partilhado dos personagens 3D de A Cinza de Oakhaven (renderizador Mobile, Godot 4).
# Cada personagem é um .glb de res://personagens/ (gerado em ferramentas/modelos/personagens.py) com
# esqueleto e seis animações: idle, move, run, attack, hurt, dead. Este módulo mantém a mesma API do
# antigo rig 2.5D, por isso jogador.gd e game_manager.gd só dão ordens e ouvem eventos:
#   criar_rig / reiniciar_rig / novo_estado / iniciar_acao / animar / coletar_eventos / em_acao
# Eventos: "hit_window_opened", "animation_finished:<estado>" e "died".
# Simulação (vida, dano, alvos) fica fora daqui; aqui só há apresentação: animação com velocidade
# medida pela passada, viragem suave, pelve que desce para o pé mais baixo (IK simples pelo terreno),
# física secundária da capa (mola amortecida nos ossos capa1..3), clarão de dano e morte que arde.
# O AnimationPlayer avança à mão (modo MANUAL) dentro de animar(): personagens fora de vista não
# gastam CPU. Sem ternários de uma linha.
class_name Rig3D
extends RefCounted

const PASTA = "res://personagens/%s.glb"
const VELOCIDADE_GIRO = 10.0
const MISTURA = 0.12
# Passada de referência a 1,8 m de altura (m/s a que a animação corre à velocidade 1).
const PASSADA_ANDAR = 1.55
const PASSADA_CORRER = 3.7
const ALTURA_REFERENCIA = 1.8

# Modelos por tipo de personagem; a variante escolhe o modelo (módulo do tamanho da lista).
const MODELOS = {
	"Vigia": ["vigia"],
	"Guarda": ["guarda","capitao"],
	"Aldeão": ["aldeao_homem","aldeao_menina","aldeao_mulher","aldeao_jovem","aldeao_homem_b","aldeao_mulher_b","aldeao_mulher","aldeao_menina"],
	"Rastejador": ["espectro","carnical"],
	"Xamã": ["bruxa","medico_peste"],
	"Bruto": ["bruto"],
	"Elite": ["elite"],
	"Lobisomem": ["lobisomem"],
	"Vampiro": ["vampiro"],
}
const CICLICAS = ["idle","move","run"]

const SHADER_CLARAO = """shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_back, shadows_disabled;
instance uniform float golpe = 0.0;
instance uniform float queimar = 0.0;
void fragment() {
	float borda = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0);
	ALBEDO = vec3(1.0, 0.32, 0.22) * golpe * 0.55 + vec3(1.0, 0.42, 0.12) * queimar * (0.5 + borda * 1.5);
}
"""
const SHADER_SOMBRA = """shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
instance uniform float forca = 0.5;
void fragment() {
	float d = length(UV - vec2(0.5)) * 2.0;
	ALBEDO = vec3(0.0);
	ALPHA = smoothstep(1.0, 0.25, d) * forca;
}
"""

static var cenas = {}
static var alturas = {}
static var recursos = {}

# ---------------------------------------------------------------------------
# Recursos partilhados
# ---------------------------------------------------------------------------

static func recurso(nome:String):
	if recursos.has(nome):
		return recursos[nome]
	var r = null
	match nome:
		"material_clarao":
			var s = Shader.new()
			s.code = SHADER_CLARAO
			r = ShaderMaterial.new()
			r.shader = s
		"material_sombra":
			var s = Shader.new()
			s.code = SHADER_SOMBRA
			r = ShaderMaterial.new()
			r.shader = s
		"malha_sombra":
			r = PlaneMesh.new()
			r.size = Vector2.ONE
	recursos[nome] = r
	return r

static func nome_modelo(tipo:String,variante:int)->String:
	var lista:Array = MODELOS.get(tipo,["aldeao_homem"])
	return lista[posmod(variante,lista.size())]

# Compatibilidade com o rig 2.5D: o nome do recurso de um tipo/variante e a sua libertação.
static func nome_folha(tipo:String,variante:int)->String:
	return nome_modelo(tipo,variante)

static func liberar_folha(nome:String):
	cenas.erase(nome)
	alturas.erase(nome)

static func cena(nome:String)->PackedScene:
	if cenas.has(nome):
		return cenas[nome]
	var caminho = PASTA % nome
	var c:PackedScene = null
	if ResourceLoader.exists(caminho):
		c = load(caminho)
	cenas[nome] = c
	return c

# Altura do modelo em repouso (para escalar à altura pedida pelo jogo) e animações cíclicas em loop.
static func preparar_modelo(nome:String,modelo:Node3D,anim:AnimationPlayer)->float:
	if alturas.has(nome):
		return alturas[nome]
	var altura = ALTURA_REFERENCIA
	for m in modelo.find_children("*","MeshInstance3D",true,false):
		var mi:MeshInstance3D = m
		if mi.mesh:
			altura = maxf(mi.mesh.get_aabb().end.y,0.5)
	if anim:
		for nome_anim in CICLICAS:
			if anim.has_animation(nome_anim):
				anim.get_animation(nome_anim).loop_mode = Animation.LOOP_LINEAR
	alturas[nome] = altura
	return altura

# ---------------------------------------------------------------------------
# Criação
# ---------------------------------------------------------------------------

static func criar_rig(tipo:String,h:float,variante:=0)->Node3D:
	var raiz = Node3D.new()
	raiz.name = "Rig"
	var nome = nome_modelo(tipo,variante)
	var c = cena(nome)
	var modelo:Node3D = null
	if c:
		modelo = c.instantiate()
	else:
		# Reserva sem modelo: cápsula simples, para nunca faltar um corpo.
		modelo = Node3D.new()
		var cap = MeshInstance3D.new()
		cap.mesh = CapsuleMesh.new()
		cap.mesh.radius = 0.25
		cap.mesh.height = ALTURA_REFERENCIA
		cap.position.y = ALTURA_REFERENCIA*0.5
		modelo.add_child(cap)
	modelo.name = "Modelo"
	raiz.add_child(modelo)
	var anim:AnimationPlayer = modelo.find_child("AnimationPlayer",true,false) as AnimationPlayer
	var altura_modelo = preparar_modelo(nome,modelo,anim)
	var escala = h/altura_modelo
	modelo.scale = Vector3.ONE*escala
	var malhas:Array = []
	var sombra_propria = tipo=="Vigia"
	for m in modelo.find_children("*","MeshInstance3D",true,false):
		var mi:MeshInstance3D = m
		malhas.append(mi)
		mi.lod_bias = 0.8
		if sombra_propria:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		else:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if anim:
		anim.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		anim.playback_default_blend_time = MISTURA
		if anim.has_animation("idle"):
			anim.play("idle")
			anim.seek(randf()*anim.get_animation("idle").length,true)
	var esqueleto:Skeleton3D = null
	var achados = modelo.find_children("*","Skeleton3D",true,false)
	if not achados.is_empty():
		esqueleto = achados[0]
	# Ossos da capa e eixo lateral (X do personagem) no espaço local de cada osso.
	var capa:Array = []
	if esqueleto:
		for nome_osso in ["capa1","capa2","capa3"]:
			var i = esqueleto.find_bone(nome_osso)
			if i>=0:
				var eixo:Vector3 = esqueleto.get_bone_global_rest(i).basis.inverse()*Vector3.RIGHT
				capa.append([i,eixo.normalized()])
	# Sombra de contacto (ancora o personagem ao chão mesmo sem sombras projetadas).
	var sombra = MeshInstance3D.new()
	sombra.name = "Sombra"
	sombra.mesh = recurso("malha_sombra")
	sombra.material_override = recurso("material_sombra")
	sombra.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var largura_sombra = h*0.42
	if tipo=="Vampiro":
		largura_sombra = h*0.7
	sombra.scale = Vector3(largura_sombra,1.0,largura_sombra*0.8)
	sombra.position = Vector3(0,0.04,0)
	sombra.set_instance_shader_parameter("forca",0.5)
	raiz.add_child(sombra)
	raiz.set_meta("tipo",tipo)
	raiz.set_meta("folha",nome)
	raiz.set_meta("altura",h)
	raiz.set_meta("escala",escala)
	raiz.set_meta("modelo",modelo)
	raiz.set_meta("anim",anim)
	raiz.set_meta("esqueleto",esqueleto)
	raiz.set_meta("capa",capa)
	raiz.set_meta("malhas",malhas)
	raiz.set_meta("sombra",sombra)
	raiz.set_meta("sombra_escala",sombra.scale)
	raiz.set_meta("clarao",false)
	if malhas.size()>0:
		raiz.set_meta("corpo",malhas[0])
	return raiz

# Repõe um rig reutilizado (vindo do ObjectPool) ao estado de repouso.
static func reiniciar_rig(rig:Node3D) -> void:
	var modelo:Node3D = rig.get_meta("modelo")
	modelo.position = Vector3.ZERO
	modelo.rotation = Vector3.ZERO
	rig.position = Vector3.ZERO
	rig.rotation = Vector3.ZERO
	definir_clarao(rig,0.0,0.0)
	var anim:AnimationPlayer = rig.get_meta("anim")
	if anim and anim.has_animation("idle"):
		anim.speed_scale = 1.0
		anim.play("idle",0.0)
		anim.seek(0.0,true)
	var sombra:MeshInstance3D = rig.get_meta("sombra")
	sombra.scale = rig.get_meta("sombra_escala",Vector3.ONE)
	sombra.set_instance_shader_parameter("forca",0.5)

# O rig 3D não tem camada de espada separada (a lâmina faz parte da malha).
static func espada_de(_rig:Node3D)->MeshInstance3D:
	return null

# Brasa progressiva na armadura do Vigia (nível 0 a 3): cada instância recebe cópias dos materiais
# metálicos com um brilho de brasa crescente.
static func definir_brilho(rig:Node3D,nivel:int) -> void:
	for m in rig.get_meta("malhas",[]):
		var mi:MeshInstance3D = m
		if mi.mesh == null:
			continue
		for s in mi.mesh.get_surface_count():
			var base = mi.mesh.surface_get_material(s)
			if not base is BaseMaterial3D or not str(base.resource_name).contains("metal"):
				continue
			var mat:BaseMaterial3D = mi.get_surface_override_material(s)
			if mat == null:
				mat = base.duplicate()
				mi.set_surface_override_material(s,mat)
			mat.emission_enabled = nivel>0
			mat.emission = Color("#ff6a20")
			mat.emission_energy_multiplier = 0.12*nivel

# Clarão de dano e brasa da morte: o material de sobreposição só existe enquanto é preciso
# (sem custo de desenho extra no resto do tempo).
static func definir_clarao(rig:Node3D,golpe:float,queimar:float) -> void:
	var ativo = golpe>0.01 or queimar>0.01
	var estava:bool = rig.get_meta("clarao",false)
	if not ativo and not estava:
		return
	for m in rig.get_meta("malhas",[]):
		var mi:MeshInstance3D = m
		if ativo:
			if not estava:
				mi.material_overlay = recurso("material_clarao")
			mi.set_instance_shader_parameter("golpe",golpe)
			mi.set_instance_shader_parameter("queimar",queimar)
		else:
			mi.material_overlay = null
	rig.set_meta("clarao",ativo)

# ---------------------------------------------------------------------------
# Controlador de animação partilhado
# ---------------------------------------------------------------------------

static func novo_estado(h:float,semente:float,vel_ref:float)->Dictionary:
	return {"h":h,"giro":0.0,"fase":0.0,"t":0.0,"acao":"idle","t_acao":0.0,"dur":0.0,
		"rumo":Vector3.BACK,"vel":0.0,"vel_ref":vel_ref,"semente":semente,"passos":0,
		"pes":Vector2.ZERO,"pes_alvo":Vector2.ZERO,"capa":0.0,"capa_v":0.0,"vel_ant":0.0,
		"kick":0.0,"anim":"","pos_ant":0.0,"eventos":[],"janela":false,"morreu":false,"iniciado":false}

static func iniciar_acao(est:Dictionary,acao:String,duracao:float):
	if est.acao=="dead":
		return
	est.acao = acao
	est.t_acao = 0.0
	est.dur = duracao
	est.janela = false
	est.anim = ""
	if acao=="hurt":
		est.kick = 1.0

static func adicionar_evento(est:Dictionary,nome:String):
	var lista:Array = est.eventos
	if lista.size()<16:
		lista.append(nome)

static func coletar_eventos(est:Dictionary)->Array:
	var copia:Array = est.eventos.duplicate()
	est.eventos.clear()
	return copia

static func em_acao(est:Dictionary)->bool:
	return est.acao=="attack" or est.acao=="hurt" or est.acao=="dead"

static func suavizar(t:float)->float:
	var x = clampf(t,0.0,1.0)
	return x*x*(3.0-2.0*x)

# IK simples pelo terreno: altura do chão sob o pé esquerdo e direito, relativa aos pés.
static func pes_no_terreno(est:Dictionary,mundo:Vector3,_base_camera:Basis,terra):
	var largura = est.h*0.06
	var rumo:Vector3 = est.rumo
	var lado = Vector3(rumo.z,0,-rumo.x).normalized()
	var esquerdo = terra.obter_altura_terreno(mundo.x+lado.x*largura,mundo.z+lado.z*largura)-mundo.y
	var direito = terra.obter_altura_terreno(mundo.x-lado.x*largura,mundo.z-lado.z*largura)-mundo.y
	est.pes_alvo = Vector2(clampf(esquerdo,-0.45,0.45),clampf(direito,-0.45,0.45))

# Anima um rig: estados idle/move/run/attack/hurt/dead, viragem, passada, pelve, capa e brasa.
# base = posição dos pés relativa ao pai. Devolve true quando um pé assenta no chão.
static func animar(rig:Node3D,est:Dictionary,base:Vector3,dt:float,_base_camera:Basis,vento_atual:=0.3)->bool:
	est.t += dt
	var deu_passo = false
	if em_acao(est):
		est.t_acao += dt
		if est.acao=="dead":
			if est.t_acao>=est.dur and not est.morreu:
				est.morreu = true
				adicionar_evento(est,"died")
		elif est.t_acao>=est.dur:
			adicionar_evento(est,"animation_finished:"+est.acao)
			est.acao = "idle"
		if est.acao=="attack" and not est.janela and est.t_acao>=est.dur*0.35:
			est.janela = true
			adicionar_evento(est,"hit_window_opened")
	if not em_acao(est):
		est.acao = "idle"
		if est.vel>0.25:
			est.acao = "move"
			if est.vel>est.vel_ref*1.3:
				est.acao = "run"
	var h:float = est.h
	var proporcao = h/ALTURA_REFERENCIA
	var anim:AnimationPlayer = rig.get_meta("anim")
	# Viragem: o ângulo do corpo persegue o rumo (sem rodar depois de morto).
	var rumo_plano = Vector3(est.rumo.x,0,est.rumo.z)
	if rumo_plano.length_squared()<0.0001:
		rumo_plano = Vector3.BACK
	rumo_plano = rumo_plano.normalized()
	if est.acao!="dead":
		var alvo_giro = atan2(rumo_plano.x,rumo_plano.z)
		if not est.iniciado:
			est.giro = alvo_giro
		var falta = wrapf(alvo_giro-est.giro,-PI,PI)
		est.giro = wrapf(est.giro+clampf(falta,-VELOCIDADE_GIRO*dt,VELOCIDADE_GIRO*dt),-PI,PI)
	est.iniciado = true
	rig.rotation.y = est.giro
	# Animação: escolhe o clipe e ajusta a velocidade (passada medida ou duração pedida).
	if anim:
		var clipe:String = est.acao
		if not anim.has_animation(clipe):
			clipe = "idle"
		var velocidade = 1.0
		match est.acao:
			"move":
				velocidade = clampf(est.vel/(PASSADA_ANDAR*proporcao),0.4,2.2)
			"run":
				velocidade = clampf(est.vel/(PASSADA_CORRER*proporcao),0.5,2.0)
			"attack","hurt","dead":
				if anim.has_animation(clipe):
					velocidade = anim.get_animation(clipe).length/maxf(est.dur,0.05)
		if est.acao=="dead":
			velocidade = minf(velocidade,1.0)
		if est.anim!=clipe:
			var mistura = MISTURA
			if est.acao=="attack" or est.acao=="hurt":
				mistura = 0.06
			anim.play(clipe,mistura)
			if not clipe in CICLICAS:
				anim.seek(0.0,true)
			est.anim = clipe
			est.pos_ant = 0.0
		anim.speed_scale = velocidade
		anim.advance(dt)
		# Passos: o pé assenta a meio e no fim de cada ciclo de marcha.
		if clipe=="move" or clipe=="run":
			var comprimento = maxf(anim.current_animation_length,0.01)
			var fracao = fmod(anim.current_animation_position/comprimento,1.0)
			var antes = fmod(est.pos_ant,1.0)
			if (antes<0.5 and fracao>=0.5) or fracao<antes:
				est.passos += 1
				deu_passo = true
			est.pos_ant = fracao
			est.fase = fracao*TAU
	# Física secundária da capa: mola amortecida que levanta com a velocidade e a aceleração,
	# ondula com o vento e recebe um impulso nos golpes e danos.
	var capa:Array = rig.get_meta("capa",[])
	if not capa.is_empty():
		var dt_mola = minf(dt,0.05)
		var vel = est.vel
		if est.acao=="dead":
			vel = 0.0
		var aceleracao = clampf((vel-est.vel_ant)/maxf(dt_mola,0.001),-30.0,30.0)
		est.vel_ant = vel
		var alvo = vel*0.07+maxf(aceleracao,0.0)*0.01+sin(est.t*1.9+est.semente)*vento_atual*0.12
		if est.kick>0.0:
			est.capa_v += est.kick*4.0
			est.kick = 0.0
		var forca = (alvo-est.capa)*60.0-est.capa_v*7.0
		est.capa_v += forca*dt_mola
		est.capa = clampf(est.capa+est.capa_v*dt_mola,-0.3,0.9)
		var esqueleto:Skeleton3D = rig.get_meta("esqueleto")
		for k in capa.size():
			var par:Array = capa[k]
			var i:int = par[0]
			var eixo:Vector3 = par[1]
			var extra = Quaternion(eixo,est.capa*(0.55+0.25*k))
			esqueleto.set_bone_pose_rotation(i,esqueleto.get_bone_pose_rotation(i)*extra)
	# Pelve: desce para o pé mais baixo; investida curta no golpe; morte assenta e arde.
	est.pes = est.pes.lerp(est.pes_alvo,clampf(dt*12.0,0.0,1.0))
	var pes:Vector2 = est.pes
	var descida = minf(minf(pes.x,pes.y),0.0)
	var deslocamento = Vector3.ZERO
	var golpe = 0.0
	var queimar = 0.0
	var forca_sombra = 0.5
	match est.acao:
		"attack":
			var u = est.t_acao/maxf(est.dur,0.01)
			if u>0.35 and u<0.6:
				var k = (u-0.35)/0.25
				deslocamento = rumo_plano*0.25*proporcao*(1.0-absf(k*2.0-1.0))
		"hurt":
			var u = est.t_acao/maxf(est.dur,0.01)
			golpe = clampf(1.0-u,0.0,1.0)
		"dead":
			descida = 0.0
			if est.t_acao<0.3:
				golpe = 1.0-est.t_acao/0.3
			queimar = clampf((est.t_acao-0.95)/0.6,0.0,1.0)
			deslocamento = Vector3.DOWN*queimar*0.25*proporcao
			forca_sombra = 0.5*(1.0-queimar)
	rig.position = base+deslocamento+Vector3.UP*descida
	definir_clarao(rig,golpe,queimar)
	var sombra:MeshInstance3D = rig.get_meta("sombra")
	sombra.position.y = 0.04-descida-deslocamento.y
	sombra.set_instance_shader_parameter("forca",forca_sombra)
	return deu_passo
