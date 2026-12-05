# A Cinza de Oakhaven — Especificação Técnica (Godot 4 / Xogot)

## 1. Visão Geral & Direção de Arte
- **Gênero:** Sobrevivência, Defesa de Base e Action RPG Isométrico 2.5D (HD-2D).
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
- `res://sprites/` -> folhas PNG com transparência, grade 4 x 2 (`hframes = 4`, `vframes = 2`) com 8 direções reais: linha 0 = S, SO, O, NO; linha 1 = N, NE, L, SE. Mapeamento na secção 5.
- `res://modelos/castelao.glb` -> castelo gótico (upload `20261202050327_eead7411-optimized.glb`, descompactado), no cume da Cidadela.
- Scripts na raiz: `terreno_voxel.gd`, `jogador.gd`, `game_manager.gd`, `rig_2_5d.gd`.
- Arquitetura modular: `core/` (`event_bus.gd` autoload, `game_state.gd`, `day_night_cycle.gd`), `data/` (Resources: `DayConfig`, `EnemyArchetype`, `GateConfig` + `.tres` em `data/dias`, `data/inimigos`), `systems/` (`object_pool.gd`, `wave_spawner.gd`, `state_machine/`), `ai/enemy_ai_director.gd`, `base/portao_estado.gd` (HP, cinza, melhorias e pontos de cerco por portão), `entities/` (estados do jogador e dos inimigos) e `ui/` (componentes reativos). Referências a scripts por `preload`.

## 4. Regras Obrigatórias de Código (GDScript)
1. **Colisão 3D Leve:** Nunca usar `create_trimesh_collision()` nos `.glb` (~50k triângulos). Cada construção recebe `StaticBody3D` + `CollisionShape3D` com `BoxShape3D` calculado pela AABB do modelo instanciado. `pinheiro_morto.glb` não tem colisão. Todo `MeshInstance3D` de modelo usa `visibility_range_end = 95.0`. Entidades usam `CharacterBody3D`.
2. **Sintaxe Segura:** Nunca usar operadores ternários em uma única linha (`a if cond else b`); usar sempre blocos `if / else` explícitos.
3. **Sem Abreviações:** Sempre entregar scripts completos e funcionais, sem omitir trechos com `...`.
4. **Materiais `.glb`:** os materiais `OK_*` (gerados em `ferramentas/modelos/`) mantêm o PBR próprio; qualquer outro `.glb` recebe `roughness = 0.92`, `metallic_specular = 0.08` e `albedo_color = Color(0.55, 0.53, 0.56)`.
5. **Iluminação e Pós-Processamento:** `WorldEnvironment` com Fog escuro (`#141619`), Glow/Bloom suave (`0.45`), Tonemap ACES e `GPUParticles3D` de cinzas negras constantes. No Dia 13, ativar iluminação vermelha da Lua de Sangue. Pós-processamento em `CanvasLayer` + `ColorRect` (`MOUSE_FILTER_IGNORE`): vinheta, dessaturação fria, grão de cinzas e `blood_moon_factor`.
6. **Terreno:** Relevo voxel escalonado em `MultiMeshInstance3D` (1 draw call por bioma) com textura triplanar (`uv1_triplanar`); construções posicionadas na `y_superficie` do bloco.
7. **Memória (mobile):** recursos partilhados em cache estática (materiais do terreno, shaders, malhas, sons, cenas `.glb`); 1 `ShaderMaterial` por folha de sprites com `instance uniform` por `Sprite3D`; texturas grandes não comprimidas são reduzidas ao carregar (terreno 1024 px, folhas 1200 px); folhas de chefes libertadas quando deixam de ser usadas; reinício limpo com `queue_free()` antes de `reload_current_scene()`.
8. **Nomes de ficheiros:** os scripts aceitam os nomes do projeto e também os uploads originais (`IMG_2474–2476.jpeg`, `IMG_2484–2489.jpeg`, `2026120204…-compressed.glb`).
9. **Iluminação:** dia nublado legível (sol ~0.85, ambiente ~0.45, névoa aberta) com transição progressiva para a noite; lanterna quente do Vigia e tochas, forja e teleportes guiam o jogador à noite. Sprites têm luz mínima própria (nunca silhueta). Muralhas, pilares e degraus usam pedra gótica `#3a383c` (roughness 0.92). Cores das peças em sRGB (`vertex_color_is_srgb`).
10. **Balanceamento:** valores base suaves nas Noites 1–4 (vida, dano, velocidade e nº de inimigos reduzidos) e curva de ~11%/dia depois; ataques inimigos telegrafados (0,45 s) com recarga; golpe do Vigia com flash vermelho, recuo e atordoamento curto.
11. **Animação do Vigia:** folha `personagens_dark_fantasy.jpeg` (upload `IMG_2485.jpeg`), linha = nível da armadura; idle com respiração/guarda, passada com cadência pela velocidade, golpe em 3 fases (preparo, estocada com impulso, recuperação) e `flip_h` pelo movimento no ecrã.
12. **Sem aspeto voxel:** terreno contínuo (malha suave por blocos, colisão `HeightMapShape3D` suave) com mistura de relva queimada, lama, lajes góticas e rocha cinzenta nas encostas num único `ShaderMaterial`; rochas orgânicas em vez de cubos.
13. **Animação:** todos os personagens usam o mesmo pipeline (`idle`, `move`, `run`, `attack`, `hurt`, `dead`) com direção de 8 vias com histerese e deformação no shader (respiração, passada, estocada, recuo, queda e dissolução). As espadas são `Sprite3D` filhos que seguem a mão, a direção e o arco do golpe.

## 5. Mapeamento das folhas de `res://sprites/`
| Ficheiro | Personagem | Uso no jogo |
|---|---|---|
| `IMG_2535.png` | Cavaleiro de armadura escura com espinhos e manto de pele | Vigia (protagonista) |
| `IMG_2562.png` | Espada escura com veios vermelhos e gema no pomo | Espada do Vigia |
| `IMG_2552.png` | Soldado com cota de malha cinzenta e ombreira | Defensor aliado (variante 0) |
| `IMG_2550.png` | Capitão loiro com sobreveste vermelha e emblema dourado | Defensor aliado (variante 1) |
| `IMG_2566.png` | Espada de aço envelhecido com entalhes | Espada do soldado |
| `IMG_2565.png` | Espada com guarda curva e punho azul entrançado | Espada do capitão |
| `IMG_2541.png` | Jovem de colete escuro, camisa castanha e medalhão | Morador 0 |
| `IMG_2540.png` | Criança com lenço, vestido escuro e avental claro | Morador 1 |
| `IMG_2544.png` | Mulher de touca clara, vestido castanho e avental bege | Morador 2 |
| `IMG_2545.png` | Homem de manto castanho comprido | Morador 3 |
| `IMG_2548.png` | Homem barbudo de gorro claro e túnica com bolsa | Morador 4 |
| `IMG_2551.png` | Jovem de colete acolchoado e túnica castanha | Morador 5 |
| `IMG_2555.png` | Mulher de trança escura e avental listado | Morador 6 |
| `IMG_2556.png` | Menina de vestido castanho simples | Morador 7 |
| `IMG_2549.png` | Mulher de touca e avental (variante) | Reserva de morador |
| `IMG_2536.png` | Criatura encapuzada escura com garras | Rastejador (variante 0) |
| `IMG_2537.png` | Criatura cadavérica cinzenta com fumo na cabeça | Rastejador (variante 1) |
| `IMG_2534.png` | Figura feminina pálida de trapos com fumo | Xamã (variante 0) |
| `IMG_2538.png` | Encapuzado de máscara de corvo e manto vermelho | Xamã (variante 1) |
| `IMG_2539.png` | Humanoide ressequido com marcas rúnicas e cinto de caveiras | Bruto |
| `IMG_2533.png` | Figura de casaco longo, máscara e garras flutuantes | Elite (Bruto a partir do Dia 9) |
| `IMG_2530.png` | Lobisomem negro | Chefe do Dia 13 nas muralhas |
| `IMG_2529.png` | Humanoide alado acinzentado com garras | Chefe do Dia 13 na Arena Secreta |

## 6. Rig 2.5D partilhado (`rig_2_5d.gd`)
Especificação completa e adaptação ao 3D em `docs/PERSONAGENS_2_5D.md`. Desde esta versão o rig vive em `rig_2_5d.gd` e `jogador.gd` só tem a simulação do Vigia; acrescentam-se física secundária da capa (mola), troca de peso no idle, sombra de contacto reativa, eventos do rig e morte com assentamento.
Todas as classes (Vigia, defensores, moradores, inimigos e chefes) usam o mesmo modelo de rig, criado por `criar_rig()` e animado por `animar()`:

```
Rig (Node3D nos pés, assente no chão)
 ├─ Sombra : sombra de contacto (camada de chão, partilhada)
 ├─ Corpo  : quad subdividido 3 x 11 vértices (malha partilhada) deformado por "ossos" com pesos de altura
 │           pés · joelhos · pelve · peito · coluna/ombros · cabeça · bainha da roupa
 └─ Espada : camada de equipamento com folha própria de 8 direções, presa à mão por IK de 2 ossos
```

- **Deformação com pesos:** a pelve sobe e desce dobrando as pernas (os pés ficam fixos), a coluna curva-se até aos ombros, o peito respira, a cabeça acena e a bainha ondula; nada roda como um retângulo rígido.
- **Falsa paralaxe de viragem:** um ângulo contínuo persegue o rumo (12 rad/s); a folha muda pelo ângulo do controlador com histerese, a cabeça antecipa a volta, o tronco segue a meio e há escorço horizontal durante a viragem.
- **Ordem de desenho dinâmica:** a espada desloca-se em Z local para a frente ou para trás do torso conforme o lado da mão e a fase do golpe.
- **IK:** pés pela altura real do chão em cada lado (raycast no Vigia, relevo nos NPC), com a pelve a descer para o pé mais baixo; braço da espada com IK analítico de 2 ossos (ombro, cotovelo, mão).
- **Sem deslizar:** a fase da passada avança pela distância percorrida (um passo a cada 0,55 h a andar, 0,8 h a correr).
- **Espadas presas à mão:** cada folha armada (`IMG_2535`, `IMG_2552`, `IMG_2550`) tem âncoras da mão direita medidas por direção (`ANCORAS_MAO`, técnica dos `*_anchors.json` do pacote SovDigital); a âncora passa pela mesma deformação do corpo (`ponto_deformado`), por isso a espada segue a pelve, a coluna, a viragem e a queda. Nas vistas O, NO e N a mão fica atrás do corpo.
- **Efeitos portados do Free Godot Sprite Shaders (SovDigital, MIT-0):** rampa de dano branco-quente → laranja → brasa (`damage_flash_ramp`) e morte a arder em cinzas dos pés para cima com frente incandescente (`burn_away`), adaptados de `canvas_item` para `spatial`.
- **Camadas por arte separada:** as folhas atuais são renders de corpo inteiro; pescoço, ombreiras e capa não vêm em camadas próprias, por isso são articulados por pesos dentro do Corpo. Folhas por partes podem ser acrescentadas como novas camadas filhas do Rig.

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
