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
Modelos 3D exclusivos gerados no Hunyuan 3D (`hy3d.tencent.ai`, ~37k–50k triângulos, PBR embutido) a partir das artes conceituais. O pacote *Medieval Village* foi descartado.
- `res://modelos/` -> catálogo esperado: `castelao.glb`, `capela.glb` (Setor 3); `forja.glb`, `posto_medico.glb`, `portao_fortaleza.glb`, `muralha.glb`, `torre_vigia.glb` (Setor 2); `casa_enxaimel.glb`, `poco_vila.glb` (Setor 1); `teleporte.glb`, `altar_cinzas.glb`, `pinheiro_morto.glb` (sistemas especiais / floresta).
  - **Presentes no repositório:** `casa_enxaimel.glb`, `forja.glb`, `poco_vila.glb` (descompactados de `EXT_meshopt_compression` para importar no Godot sem extensão extra).
  - Modelos ausentes são substituídos automaticamente por peças voxel procedurais em `terreno_voxel.gd`; basta soltar o `.glb` com o nome do catálogo em `res://modelos/`.
- `res://texturas/` -> `chao_grama_floresta.jpeg`, `chao_lama_pedra.jpeg`, `chao_cidadela_gotica.jpeg` (aceita também `.png`).
- `res://sprites/` -> folhas PNG com transparência, grade 4 x 2 (`hframes = 4`, `vframes = 2`) com 8 direções reais: linha 0 = S, SO, O, NO; linha 1 = N, NE, L, SE. Mapeamento na secção 5.
- `res://modelos/castelao.glb` -> castelo gótico (upload `20261202050327_eead7411-optimized.glb`, descompactado), no cume da Cidadela.
- Scripts na raiz: `terreno_voxel.gd`, `jogador.gd`, `game_manager.gd`.

## 4. Regras Obrigatórias de Código (GDScript)
1. **Colisão 3D Leve:** Nunca usar `create_trimesh_collision()` nos `.glb` (~50k triângulos). Cada construção recebe `StaticBody3D` + `CollisionShape3D` com `BoxShape3D` calculado pela AABB do modelo instanciado. `pinheiro_morto.glb` não tem colisão. Todo `MeshInstance3D` de modelo usa `visibility_range_end = 95.0`. Entidades usam `CharacterBody3D`.
2. **Sintaxe Segura:** Nunca usar operadores ternários em uma única linha (`a if cond else b`); usar sempre blocos `if / else` explícitos.
3. **Sem Abreviações:** Sempre entregar scripts completos e funcionais, sem omitir trechos com `...`.
4. **Materiais `.glb`:** Ao instanciar, forçar `roughness = 0.92`, `metallic_specular = 0.08` e `albedo_color = Color(0.55, 0.53, 0.56)` (o Hunyuan exporta `specularColorFactor = 2.0`).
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
