class_name VfxPoder
extends Node3D
## Base de todos os poderes. Só imagem: quem fere é o jogo, ao ouvir `impacto`.
## Cinco tempos: junta, avisa, cala-se, rebenta, arrefece.

## Um golpe do efeito acabou de bater. Ligue aqui o dano.
signal impacto(posicao: Vector3, raio: float)
## Pedido de tremor de câmara, de 0 a 1.
signal abalo(forca: float)
signal terminou

@export var nome := ""
## Duração total, em segundos.
@export var duracao := 5.0
## Raio do dano, em metros.
@export var raio := 4.5

var t := 0.0
var ativo := false
var origem := Vector3.ZERO
var alvo := Vector3.ZERO
## func(x, z) -> float
var chao := func(_x: float, _z: float) -> float: return 0.0

var _montado := false
var _feitos := {}


func _ready() -> void:
	visible = false
	set_process(false)


func lanca(de: Vector3, ate: Vector3, altura_do_chao: Callable = Callable()) -> void:
	if altura_do_chao.is_valid():
		chao = altura_do_chao
	if not _montado:
		_monta()
		_montado = true
	origem = de
	alvo = ate
	t = 0.0
	_feitos.clear()
	global_position = alvo
	ativo = true
	visible = true
	set_process(true)
	_comeca()
	_quadro(0.0)


func para() -> void:
	if not ativo:
		return
	ativo = false
	visible = false
	set_process(false)
	terminou.emit()


func _process(delta: float) -> void:
	t += delta
	_quadro(delta)
	if t >= duracao:
		para()


## Cria as peças, uma vez só.
func _monta() -> void:
	pass


## Repõe as peças a cada lançamento.
func _comeca() -> void:
	pass


## Anima a partir de `t`.
func _quadro(_delta: float) -> void:
	pass


# ---------- Ajudas ----------

## Verdadeiro uma só vez, quando `t` passa de `quando`.
func uma_vez(chave: Variant, quando: float) -> bool:
	if t < quando or _feitos.has(chave):
		return false
	_feitos[chave] = true
	return true


## 0 antes de `a`, 1 depois de `b`.
func entre(a: float, b: float) -> float:
	return clampf((t - a) / maxf(b - a, 0.001), 0.0, 1.0)


func suave(a: float, b: float) -> float:
	return smoothstep(0.0, 1.0, entre(a, b))


## Passa do ponto e volta, para formas que rebentam do chão.
static func salta(k: float) -> float:
	var c := 1.9
	var q := k - 1.0
	return 1.0 + (c + 1.0) * q * q * q + c * q * q


func pos_chao(x: float, z: float) -> Vector3:
	return Vector3(x, chao.call(x, z), z)
