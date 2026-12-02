# Catálogo de assets externos — A Cinza de Oakhaven

Pacotes enviados pelo utilizador para melhorar o jogo. Este ficheiro é a memória do projeto sobre eles:
o que são, licença, se servem no alvo (Godot 4 / Xogot, renderizador Mobile, iPhone e Android) e para que
usar. **No repositório:** `res://addons/proton_scatter/` (sem as demos, mantendo só os 6 ficheiros de que as
predefinições dependem) e `res://addons/curved_lines_2d/`, ambos ativados em `project.godot`. Os outros
pacotes não estão no repositório; para os usar é preciso voltar a enviá-los.

> Atenção à versão: `project.godot` declara a funcionalidade `4.3`. Terrain3D e InkForGodot exigem
> **Godot 4.5 ou mais recente** e são GDExtensions (bibliotecas nativas). Confirmar se a versão do Xogot
> usada carrega GDExtensions antes de depender deles.

## Addons de ferramentas

| Pacote | Versão | Licença | Tipo | Plataformas | Uso previsto no jogo |
|---|---|---|---|---|---|
| **Terrain3D** (Tokisan Games) | 1.1.0 | MIT | GDExtension C++ (`addons/terrain_3d/`) | Godot ≥ 4.5; binários para Windows, Linux, macOS, **iOS** (universal) e **Android** (arm32/arm64), web | Substituir o terreno procedural de `terreno_voxel.gd` por terreno esculpível com até 32 texturas, 10 LOD, buracos, pintura de cor/humidade e *foliage instancing* com LOD. Candidato forte para escadas/encostas mais naturais e para pintar lama, relva queimada e lajes góticas. Risco: suporte a GDExtension no Xogot. |
| **ProtonScatter** (HungryProton) | 4.2.0 | MIT | Addon GDScript puro (`addons/proton_scatter/`) | Todas (sem binários) | Espalhar de forma procedural e não destrutiva pinheiros mortos, rochas, relva seca, cruzes, cadáveres e adereços da peste ao longo de caminhos/áreas (modificadores: grelha, Poisson, aleatório, ao longo de arestas, projetar na geometria, relaxar, agrupar). Funciona no mobile; preferir gerar no editor e guardar o resultado em MultiMesh. |
| **Scalable Vector Shapes 2D** (EZ Curved Lines 2D) | 3.11.0 | MIT | Addon GDScript (`addons/curved_lines_2d/`) | Todas | Desenhar a interface em vetor: molduras góticas do HUD, barras de vida/vigor/peste curvas, minimapa, ícones e importação de SVG. Também cria polígonos de colisão/navegação 2D e formas 3D adaptáveis. |
| **InkForGodot** (SinterDigital) | 1.0.0 | MIT | GDExtension (inkcpp) (`addons/inkforgodot/`) | Godot ≥ 4.5; **só** editor Windows/Linux e exportação Windows, Linux e web | Diálogos ramificados em ink (Inky) para moradores, defensores e narrativa da peste. **Não exporta para iOS nem Android**: não usar enquanto o alvo for mobile, ou só para um build de PC/web. |

## Sprites e arte

| Pacote | Licença | Conteúdo | Estado |
|---|---|---|---|
| **Sprites_8Dir_Basics v1.1** (Munchkin Gaming) | Uso pessoal e comercial; **proibido redistribuir** os sprites | Knight, Villager e Slime em 8 direções (S, SW, W, NW, N, NE, E, SE), folhas 128 px e 64 px, frames soltos, `sprites.json` com frames/fps/loop (Idle, Walk, Run, Wave, Jump, Attack) | Não usado: estilo chibi colorido destoa da arte gótica. Útil como referência de tempos de animação (fps em `sprites.json`). |
| **KnightBasic / KnightAdvCombat / KnightExMovement** (PixelOver) | Sem licença no pacote | Cavaleiro low-poly azul-acinzentado **sem arma**, 8 direções, frames 256 px com `.json` por direção (Idle, Walk, Run, Jump, Attack, Die, Block, Cast, Combo, Spin, Kick, Knock, Impact, Strafe, Crouch, Climb, Draw, PowerUp...) | Não usado (sem espada, estilo diferente). Útil como referência de poses e de quantos frames tem cada animação. |
| **Free Godot Sprite Shaders** (SovDigital) | Código MIT-0; arte de exemplo com licença própria (não redistribuir) | 27 shaders `canvas_item` (hit flash, rampa de dano, dissolve, burn away, freeze shatter, outline, silhueta atrás de paredes, glow pulse, status no corpo, afterimage, wind sway, cloth wave, wet surface, snow cover, lit windows, wade, grass bend...) e scripts; `*_anchors.json` com pontos por frame | **Integrado**: `damage_flash_ramp` e `burn_away` portados para os shaders spatial do rig em `jogador.gd`; a técnica das âncoras deu origem a `ANCORAS_MAO`. Candidatos seguintes: silhueta atrás de paredes, outline de alvo, `status_body` (peste/veneno), `wind_sway`/`cloth_wave` para estandartes e `lit_windows` para as casas à noite. |

## Ideias de aplicação, por prioridade
1. **ProtonScatter** para vegetação e adereços da peste (sem binários, seguro no mobile).
2. **Scalable Vector Shapes 2D** para um HUD gótico vetorial.
3. Mais shaders SovDigital portados para o rig (silhueta atrás de paredes, outline de alvo, status de peste no corpo).
4. **Terrain3D** se o Xogot suportar GDExtension e o projeto subir para Godot 4.5+.
5. **InkForGodot** só para builds de PC/web.
