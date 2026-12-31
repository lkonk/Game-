# Mundo e VFX para Godot 4 (teste)

Feito e testado no Godot 4.3, no renderizador **Mobile**. Não mexe no projeto "A Cinza de Oakhaven".

## Ver
1. Abra a pasta `godot_mundo_vfx` no Godot (ou no Xogot) e espere a importação.
2. Carregue em **Executar**. Arraste para girar, dois dedos para aproximar.
3. Botões de cima: hora do dia. Botões de baixo: poderes. No teclado: `1` a `6` e `H`.

## Pôr no seu jogo
1. Copie a pasta `mundo_vfx` para a raiz do seu projeto. O caminho tem de ficar `res://mundo_vfx/`.
2. **Mundo:** arraste `mundo_vfx/mundo/mundo.tscn` para a sua cena.
3. **Poderes:** arraste `mundo_vfx/vfx/vfx_lancador.tscn` para a cena e chame:

```gdscript
@onready var mundo: MundoTeste = $Mundo
@onready var vfx: VfxLancador = $Vfx

func _ready() -> void:
	vfx.altura_do_chao = mundo.altura      # o efeito assenta no relevo
	vfx.impacto.connect(_ao_impacto)       # aqui entra o dano
	vfx.aquece()                           # prepara os shaders antes do combate

func atacar(inimigo: Node3D) -> void:
	vfx.lanca(0, global_position, inimigo.global_position)

func _ao_impacto(pos: Vector3, raio: float, _poder: VfxPoder) -> void:
	pass # fira quem estiver a menos de `raio` de `pos`
```

| Nº | Poder | Imagem |
|---|---|---|
| 0 | Selo de Brasa | selo no chão e coluna de fogo |
| 1 | Muralha de Gelo | cristais que rebentam do chão e se partem |
| 2 | Singularidade | buraco negro que dobra a paisagem |
| 3 | Tempestade do Sineiro | sete raios e um maior |
| 4 | Ceifa da Lua | três cortes e uma meia-lua que abre o chão |
| 5 | Maré dos Afogados | paredes de água e almas |

## Mudar
- **Relevo, relva, árvores, rochas:** `dados/mundo_config.tres`, depois marque **Refazer** no nó `Mundo`.
- **Casas e castelo:** mova-os dentro de `Mundo/Construcoes` e marque **Refazer**. O chão aplana-se debaixo deles (`raio`, nos metadados).
- **Luz, céu e névoa:** `dados/hora_*.tres`. Por código: `$Mundo/Atmosfera.muda(2)` (0 dia, 1 crepúsculo, 2 noite, 3 Lua de Sangue).
- **Cores, raio e duração dos poderes:** abra `vfx/poderes/*.tscn` e use o Inspetor.

## Celular fraco
Baixe `relva` e `pinheiros` em `mundo_config.tres`, suba `malha` para 2.5 e ponha `VfxForja.qualidade = 0.5` antes de lançar.

## Pastas
- `mundo/` relevo, terreno, vegetação, atmosfera
- `vfx/` base, oficina de peças, lançador e os seis poderes
- `shaders/` 16 shaders comentados
- `dados/` materiais e números
- `modelos/`, `personagens/`, `texturas/` os do seu repositório
