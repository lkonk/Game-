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
- `res://modelos/` -> `castelao.glb`, `capela.glb`, `casa_enxaimel.glb`, `forja.glb`, `portao_fortaleza.glb`, `muralha.glb`, `pinheiro_morto.glb`
- `res://texturas/` -> `chao_grama_floresta.png`, `chao_lama_pedra.png`, `chao_cidadela_gotica.png`
- `res://sprites/` -> `personagens_dark_fantasy.png` (4 níveis de evolução do Vigia), `npcs_dark_fantasy.png`, `inimigos_peste.png`, `chefe_arcebispo.png` (Dia 13 - Lua de Sangue, escala 2.0x), `chefe_carcereiro.png` (escala 2.2x) e `chefe_teresa.png` (escala 1.8x)
- `res://vfx/` -> `efeitos_combate_dark.png` (rastros de espada, esporos, fumaça e círculos rúnicos)
- `res://scripts/` -> `terreno_voxel.gd`, `jogador.gd`, `game_manager.gd`

## 4. Regras Obrigatórias de Código (GDScript)
1. **Colisão 3D Física Real:** Usar `create_trimesh_collision()` nas construções `.glb` principais e `CharacterBody3D` nas entidades. Árvores distantes não usam colisão trimesh para preservar 60 FPS.
2. **Sintaxe Segura:** Nunca usar operadores ternários em uma única linha (`a if cond else b`); usar sempre blocos `if / else` explícitos.
3. **Sem Abreviações:** Sempre entregar scripts completos e funcionais, sem omitir trechos com `...`.
4. **Iluminação e Pós-Processamento:** `WorldEnvironment` com Fog escuro (`#141619`), Glow/Bloom suave (`0.45`), Tonemap ACES e `GPUParticles3D` de cinzas negras constantes. No Dia 13, ativar iluminação vermelha da Lua de Sangue.
