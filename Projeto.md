# A Cinza de Oakhaven — Especificação Técnica (Godot 4 / Xogot)

## 1. Visão Geral & Direção de Arte
- **Gênero:** Sobrevivência, Defesa de Base e Action RPG Isométrico 3D (low-poly estilizado).
- **Ambientação:** Ano 1349, Peste Negra, Dark Fantasy e Horror Gótico extremo.
- **Plataforma Alvo:** Mobile (iOS / Xogot e Android) a 60 FPS estáveis.
- **Estilo Gráfico Híbrido (HD-2D):**
  - **Ambiente e Construções:** Modelos 3D reais (`.glb`) com texturas PBR.
  - **Personagens, Inimigos e Chefes:** Sprites 2D em alta definição (`Sprite3D` com `BILLBOARD_FIXED_Y`, `shaded = true`, `alpha_cut = ALPHA_CUT_OPAQUE_PREPASS` e `TEXTURE_FILTER_NEAREST`).

## 2. Hierarquia de Zonas do Mapa
- **Floresta Externa:** Pinheiros mortos e retorcidos, solo de grama seca e musgo.
- **Setor 1 (Vila Baixa):** Casas enxaimel decadentes, solo de lama e paralelepípedos quebrados.
- **Setor 2 (Pátio Intermediário):** Muralhas, portão com torres, Forja do Ferreiro (com luz laranja pulsante), posto médico e igreja.
- **Setor 3 (Epicentro / Topo Elevado da Cidadela):** Platô elevado revestido com lajes góticas nobres, contendo exclusivamente o **Castelão da Cidadela** e a **Capela Gótica**.

## 3. Estrutura de Arquivos (`res://`)
Modelos 3D gerados do zero por código em Blender (`ferramentas/modelos/gerar.py`) com texturas PBR procedurais tileáveis (`ferramentas/modelos/texturas.py`: pedra, pedra escura, reboco, vigas, tábuas, ardósia, telha de madeira, ferro, casca). Uma malha por modelo, materiais `OK_*` (o `terreno_voxel.gd` preserva o PBR, o metal e a emissão destes), texturas 512 px em WebP. Para regenerar:
`python3 ferramentas/modelos/texturas.py /tmp/tex && python3 ferramentas/modelos/gerar.py /tmp/tex modelos` (precisa do módulo `bpy`: `pip install bpy`).

| Modelo | Descrição | Tamanho no jogo | Triângulos |
|---|---|---|---|
| `castelao.glb` | Castelo gótico: torre de menagem, agulha, alas, 4 torres cónicas, portaria | 24 m de largura | ~11,5k |
| `capela.glb` | Capela com torre sineira, abside, contrafortes, rosácea | 12,8 m | ~4k |
| `forja.glb` | Forja aberta: lareira com brasas, chaminé, bigorna, barris | 8 m | ~1,2k |
| `posto_medico.glb` | Enfermaria em enxaimel com alpendre e tabuleta | 8 m | ~2,1k |
| `portao_fortaleza.glb` | Portaria com duas torres, arco ogival, grade levadiça | 13 m | ~4,5k |
| `muralha.glb` | Troço de muralha com ameias, contrafortes, seteiras | 14 m | ~1,8k |
| `torre_vigia.glb` | Torre redonda com mata-cães e braseiro | 5,5 m | ~1,4k |
| `casa_enxaimel.glb` | Casa em enxaimel com piso em balanço e chaminé | 7 m | ~2k |
| `poco_vila.glb` | Poço de pedra com sarilho e telhadinho | 3,2 m | ~2,4k |
| `teleporte.glb` | Portal rúnico com runas carmesim emissivas | 3,6 m | ~0,6k |
| `altar_cinzas.glb` | Altar com braseiro de brasas, velas e cinzas | 2,6 m | ~0,6k |
| `pinheiro_morto.glb` | Pinheiro morto (orla da floresta) | 5,5 m | ~1,3k |
- `res://texturas/` -> `chao_grama_floresta.jpeg`, `chao_lama_pedra.jpeg`, `chao_cidadela_gotica.jpeg` (aceita também `.png`).
- `res://personagens/` -> 17 personagens `.glb` rigados e animados (gerados em `ferramentas/modelos/personagens.py`). Tabela na secção 5.
- `res://modelos/castelao.glb` -> castelo gótico (upload `20261202050327_eead7411-optimized.glb`, descompactado), no cume da Cidadela.
- Scripts na raiz: `terreno_voxel.gd`, `jogador.gd`, `game_manager.gd`, `rig_3d.gd`.
- Arquitetura modular: `core/` (`event_bus.gd` autoload, `game_state.gd`, `day_night_cycle.gd`), `data/` (Resources: `DayConfig`, `EnemyArchetype`, `GateConfig` + `.tres` em `data/dias`, `data/inimigos`), `systems/` (`object_pool.gd`, `wave_spawner.gd`, `state_machine/`), `ai/enemy_ai_director.gd`, `base/portao_estado.gd` (HP, cinza, melhorias e pontos de cerco por portão), `entities/` (estados do jogador e dos inimigos) e `ui/` (componentes reativos). Referências a scripts por `preload`.

## 4. Regras Obrigatórias de Código (GDScript)
1. **Colisão 3D Leve:** Nunca usar `create_trimesh_collision()` nos `.glb` (~50k triângulos). Cada construção recebe `StaticBody3D` + `CollisionShape3D` com `BoxShape3D` calculado pela AABB do modelo instanciado. `pinheiro_morto.glb` não tem colisão. Todo `MeshInstance3D` de modelo usa `visibility_range_end = 95.0`. Entidades usam `CharacterBody3D`.
2. **Sintaxe Segura:** Nunca usar operadores ternários em uma única linha (`a if cond else b`); usar sempre blocos `if / else` explícitos.
3. **Sem Abreviações:** Sempre entregar scripts completos e funcionais, sem omitir trechos com `...`.
4. **Materiais `.glb`:** os materiais `OK_*` (gerados em `ferramentas/modelos/`) mantêm o PBR próprio; qualquer outro `.glb` recebe `roughness = 0.92`, `metallic_specular = 0.08` e `albedo_color = Color(0.55, 0.53, 0.56)`.
5. **Iluminação e Pós-Processamento:** `WorldEnvironment` com Fog escuro (`#141619`), Glow/Bloom suave (`0.45`), Tonemap ACES e `GPUParticles3D` de cinzas negras constantes. No Dia 13, ativar iluminação vermelha da Lua de Sangue. Pós-processamento em `CanvasLayer` + `ColorRect` (`MOUSE_FILTER_IGNORE`): vinheta, dessaturação fria, grão de cinzas e `blood_moon_factor`.
6. **Terreno:** Relevo voxel escalonado em `MultiMeshInstance3D` (1 draw call por bioma) com textura triplanar (`uv1_triplanar`); construções posicionadas na `y_superficie` do bloco.
7. **Memória (mobile):** recursos partilhados em cache estática (materiais do terreno, shaders, malhas, sons, cenas `.glb`); personagens `.glb` em cache com `AnimationPlayer` em modo manual e efeitos por `instance uniform`; texturas grandes não comprimidas são reduzidas ao carregar (terreno 1024 px); modelos de chefes libertados quando deixam de ser usados; reinício limpo com `queue_free()` antes de `reload_current_scene()`.
8. **Nomes de ficheiros:** os scripts aceitam os nomes do projeto e também os uploads originais (`IMG_2474–2476.jpeg`, `IMG_2484–2489.jpeg`, `2026120204…-compressed.glb`).
9. **Iluminação:** dia nublado legível (sol ~0.85, ambiente ~0.45, névoa aberta) com transição progressiva para a noite; lanterna quente do Vigia e tochas, forja e teleportes guiam o jogador à noite. Personagens têm sombra de contacto própria (nunca flutuam). Muralhas, pilares e degraus usam pedra gótica `#3a383c` (roughness 0.92). Cores das peças em sRGB (`vertex_color_is_srgb`).
10. **Balanceamento:** valores base suaves nas Noites 1–4 (vida, dano, velocidade e nº de inimigos reduzidos) e curva de ~11%/dia depois; ataques inimigos telegrafados (0,45 s) com recarga; golpe do Vigia com flash vermelho, recuo e atordoamento curto.
11. **Animação do Vigia:** modelo `personagens/vigia.glb`; o nível da armadura acende brasa nos materiais de metal (`Rig.definir_brilho`); passada com cadência pela velocidade, golpe com investida e capa com física secundária.
12. **Sem aspeto voxel:** terreno contínuo (malha suave por blocos, colisão `HeightMapShape3D` suave) com mistura de relva queimada, lama, lajes góticas e rocha cinzenta nas encostas num único `ShaderMaterial`; rochas orgânicas em vez de cubos.
13. **Animação:** todos os personagens usam o mesmo pipeline (`idle`, `move`, `run`, `attack`, `hurt`, `dead`) em esqueletos 3D, com viragem suave, mistura entre clipes, clarão de dano e morte a arder. As armas fazem parte da malha e seguem o osso da mão.

## 5. Personagens 3D (`res://personagens/`)
| Modelo | Personagem | Uso no jogo |
|---|---|---|
| `vigia.glb` | Cavaleiro de armadura escura com espinhos, capa e espada | Vigia (protagonista) |
| `guarda.glb` / `capitao.glb` | Soldado de cota de malha / capitão de sobreveste vermelha | Defensores (variantes 0 e 1) |
| `aldeao_*.glb` | Homens, mulheres, jovem e menina da vila | Moradores (variantes 0–7) |
| `espectro.glb` / `carnical.glb` | Encapuzado de garras / criatura cadavérica | Rastejador |
| `bruxa.glb` / `medico_peste.glb` | Figura pálida de trapos / máscara de corvo e manto vermelho | Xamã |
| `bruto.glb` | Humanoide ressequido de grande porte | Bruto |
| `elite.glb` | Figura de casaco longo e máscara | Elite |
| `lobisomem.glb` | Lobisomem negro com cauda | Chefe do Dia 13 nas muralhas |
| `vampiro.glb` | Humanoide alado acinzentado | Chefe do Dia 13 na Arena Secreta |

Regenerar: `python3 ferramentas/modelos/texturas.py <tex>` seguido de `python3 ferramentas/modelos/personagens.py <tex> personagens [nomes] [--previa dir]` (Blender via `pip install bpy`).

## 6. Rig 3D partilhado (`rig_3d.gd`)
Especificação completa em `docs/PERSONAGENS_3D.md`. `rig_3d.gd` só trata da apresentação; `jogador.gd` e `game_manager.gd` só têm a simulação e falam com o rig pela mesma API de sempre (`criar_rig`, `novo_estado`, `iniciar_acao`, `animar`, `coletar_eventos`, `em_acao`, `pes_no_terreno`, `reiniciar_rig`).

```
Rig (Node3D nos pés, assente no chão, roda para o rumo)
 ├─ Modelo : instância do .glb (Skeleton3D + malha + AnimationPlayer em modo manual), escalado à altura pedida
 └─ Sombra : sombra de contacto (quad com gradiente, partilhado)
```

- **Sem deslizar:** a velocidade de `move`/`run` segue a velocidade real pela passada (1,55 / 3,7 m/s a 1,8 m de altura); golpes, dano e morte esticam para a duração pedida pelo jogo.
- **Eventos:** `hit_window_opened` (35 % do golpe), `animation_finished:<estado>` e `died`.
- **IK pelo terreno:** altura do chão sob cada pé (relevo); a pelve desce para o pé mais baixo.
- **Física secundária da capa:** mola amortecida nos ossos `capa1..3` (velocidade, aceleração, vento, impulso no dano).
- **Efeitos:** clarão de dano e morte a arder com afundamento por `material_overlay` aditivo que só existe enquanto ativo.
- **Desempenho (Mobile):** o `AnimationPlayer` só avança quando o jogo anima o ator; só o Vigia projeta sombras reais; rigs comuns voltam ao `ObjectPool`.

## 7. Mundo
- Escadarias de pedra transitáveis nas muralhas dos anéis 2 e 3 (x = 10), com patamar e colisão em rampa de ~32°; `floor_max_angle` do Vigia a 50°.
- Tochas presas por suportes de ferro aos pilares dos portões; lampião com poste e braço; luzes de colunas da arena sobre braseiros.
- Altares, teleportes e lampião fora das estradas; edifícios `.glb` assentes pela altura mínima da pegada.
- Brasas de cinza recolhíveis caem dos inimigos e são atraídas pelo Vigia.

## 8. Interface (`ui/interface_gotica.gd`)
O HUD é reativo: nunca consulta o jogo em `_process`, só reage a sinais do `EventBus`. Componentes em `ui/`: `TimeDial` (relógio radial DIA/CREPÚSCULO/NOITE, carmesim na Lua de Sangue), `GateStatusStrip` (4 portões do anel: >60% íntegro, 25–60% danificado, <25% crítico a pulsar, cinza e melhorias), `ResourceDock` (madeira, pedra, ervas, cinzas, água com +/- flutuantes), `WorldFeedbackPool` (números de dano/colheita e barras de vida dos inimigos em Label3D/quad, em pool) e `Minimapa` (instantâneos de `minimap_updated`).
Interface sóbria inspirada em Elden Ring, desenhada só com Controls e `_draw` (sem texturas), letras serifadas do sistema cor de osso e ouro velho:
- **Ecrã-título** ("A CINZA DE OAKHAVEN", "Toque para começar") e **menu principal** (Continuar, Novo jogo, Sistema) com descrição de cada opção.
- **HUD:** barras de vida, vigor e peste com atraso dourado ao perder valor; fase do dia e relógio; recursos; minimapa com moldura; muralha do distrito; contador de cinzas; cruz de equipamento (lanterna, armadura, espada, antídotos — tocar usa um antídoto); botões redondos de golpe e corrida; pedido de interação "◆" ao centro; barra de chefe (Lobisomem Negro, Vampiro Alado).
- **Anúncios ao centro:** A NOITE CAI, LUA DE SANGUE, AMANHECER · DIA N, CHAMA RESTAURADA, INIMIGO ABATIDO, VOCÊ MORREU, OAKHAVEN RESISTIU.
- **Menu de pausa** (botão ☰ ou Esc/Tab): Equipamento, Inventário (usar antídoto), Estado, Mapa grande, Sistema (volume, sensibilidade, brilho, regressar ao título; guardado em `user://opcoes.cfg`).
- O Altar de Cinzas funciona como um "local de graça": Descansar, Consagrar armadura, Passar o tempo.



## 9. Mecânicas de risco-recompensa
- **Colheita:** dentro das muralhas 1x; fora 2x; na floresta profunda (`floresta_funda_distancia`) 3x e ervas raras (`GateConfig`). Se o Vigia estiver fora ao cair a noite, nasce uma emboscada junto dele (`emboscada_*`).
- **Ervas:** reforçam o tratamento (+cura) e rendem um segundo antídoto ao destilar.
- **Portões:** reparar, reforçar, barricada, espinhos, braseiro, trave reforçada, purificar cinza (de dia) e defensores; a cinza corrompida reduz a eficácia da reparação seguinte.
- **13ª noite (Lua de Sangue):** atmosfera carmesim, Lobisomem Negro (quebra-portões) e Vampiro Alado (flanqueador).

## 10. Combate por componentes (`systems/combat/`)
```
Combate (Node3D, combate_ator.gd)
 ├─ HealthComponent (Node)         : vida, sinais mudou e morreu
 ├─ HurtboxComponent (Area3D)      : recebe o Golpe, aplica a redução, sinal atingido
 │   └─ Forma (CollisionShape3D)
 └─ HitboxComponent (ShapeCast3D)  : consultado só no instante do impacto
```
- `vigia_combate.tscn` (camada 3) e `inimigo_combate.tscn` (camada 4, reutilizada pelo `ObjectPool`).
- O Vigia e todos os inimigos usam componentes. Cada arquétipo define `combat_scene` e `body_radius` no `.tres`. Defensores, moradores e portões ainda não.
- Teste: `godot --headless --path . -s testes/teste_combate.gd`.

## 11. Comandos (InputMap em `project.godot`)
| Ação | Teclado | Gamepad |
|---|---|---|
| `mover_*` | WASD / setas | Analógico esquerdo |
| `camera_*` | Rato (botão direito) | Analógico direito |
| `atacar` | Espaço | X / RB |
| `correr` (segurar) | Shift | B / LB |
| `interagir` | E | A |
| `antidoto` | F | Direcional para baixo |
| `pausa` | Esc / Tab | Start |
| Menus (`ui_*`) | Setas, Enter, Esc | Direcional, A escolhe, B recua |

O toque continua igual; os comandos táteis escondem-se enquanto se usa um gamepad. Teste: `godot --headless --path . -s testes/teste_gamepad.gd`.
