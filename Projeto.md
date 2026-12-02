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
- `res://sprites/` -> `personagens_dark_fantasy.jpeg` (4 níveis de armadura do Vigia, linhas 0–3), `npcs_dark_fantasy.jpeg`, `inimigos_peste.jpeg`, `chefe_arcebispo.jpeg` (Dia 13 - Lua de Sangue, escala 2.0x), `chefe_carcereiro.jpeg` (escala 2.2x) e `chefe_teresa.jpeg` (escala 1.8x, Arena Secreta). Fundo cinza neutro removido por shader.
- `res://vfx/` -> `efeitos_combate_dark.jpeg` (opcional; grade 4x4 de rastros de espada, esporos, fumaça e círculos rúnicos).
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
