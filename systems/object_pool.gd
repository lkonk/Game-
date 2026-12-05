## ObjectPool: reutiliza nós (rigs de personagens, brasas, textos flutuantes) em vez de chamar
## instantiate()/queue_free() em cada morte ou onda. Os nós devolvidos ficam ocultos sob o pai.
class_name ObjectPool
extends RefCounted

## Limite de nós parados por chave; o excesso é libertado com queue_free().
const MAXIMO_POR_CHAVE:int = 48

var _pai:Node
var _livres:Dictionary = {}
var _criados:int = 0
var _reutilizados:int = 0

func _init(pai:Node) -> void:
	_pai = pai

## Devolve um nó da chave (reutilizado ou criado por "fabrica"), visível e ligado ao pai.
func obter(chave:StringName,fabrica:Callable) -> Node:
	var lista:Array = _livres.get(chave,[])
	while not lista.is_empty():
		var reaproveitado:Node = lista.pop_back()
		if is_instance_valid(reaproveitado):
			_reutilizados += 1
			if reaproveitado.get_parent() == null:
				_pai.add_child(reaproveitado)
			if reaproveitado is Node3D:
				(reaproveitado as Node3D).show()
			return reaproveitado
	var novo:Node = fabrica.call()
	_criados += 1
	if novo.get_parent() == null:
		_pai.add_child(novo)
	return novo

## Guarda o nó para reutilização (oculto). Se a chave já está cheia, liberta-o.
func devolver(chave:StringName,no:Node) -> void:
	if not is_instance_valid(no):
		return
	if not _livres.has(chave):
		_livres[chave] = []
	var lista:Array = _livres[chave]
	if lista.size() >= MAXIMO_POR_CHAVE:
		no.queue_free()
		return
	if no is Node3D:
		(no as Node3D).hide()
	elif no is CanvasItem:
		(no as CanvasItem).hide()
	lista.append(no)

func esvaziar() -> void:
	for chave in _livres:
		for no in _livres[chave]:
			if is_instance_valid(no):
				no.queue_free()
	_livres.clear()

func estatisticas() -> Dictionary:
	var parados:int = 0
	for chave in _livres:
		parados += (_livres[chave] as Array).size()
	return {"criados":_criados,"reutilizados":_reutilizados,"parados":parados}
