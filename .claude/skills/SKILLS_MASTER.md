# Skills de A Calçada dos Afogados

| Nº | Skill | Papel |
|----|-------|-------|
| 1 | [calcada-arquiteto](calcada-arquiteto/SKILL.md) | Estrutura, gravação, comandos e ensaio (Godot) |
| 2 | [calcada-relevo-3d](calcada-relevo-3d/SKILL.md) | Terreno, rio, estradas, construções e carregamento (Godot) |
| 3 | [calcada-ui-mobile](calcada-ui-mobile/SKILL.md) | HUD, menus, toque, controle e mapa (Godot) |
| 4 | [calcada-combate-vfx](calcada-combate-vfx/SKILL.md) | Golpes, inimigos, câmera, impacto e poderes (Godot) |
| 5 | [calcada-audio-sfx](calcada-audio-sfx/SKILL.md) | SFX procedural/leve, mixagem por barramentos e sincronia com combate e clima |

As skills 1 a 4 são do jogo em Godot (`lkonk/oakhaven-mundo-vfx`, onde estão as cópias que mandam). Estão resumidas a partir do pacote de 30/12.

## De fora (licença MIT, só texto; sem serviços pagos)

| Skill | Usar ao mexer em |
|-------|------------------|
| [threejs-shaders](threejs-shaders/SKILL.md) | Efeitos em GLSL: magia, água, fogo, distorção |
| [threejs-postprocessing](threejs-postprocessing/SKILL.md) | Brilho, cor, desfoque e a passagem final da imagem |
| [threejs-performance](threejs-performance/SKILL.md) | Peças desenhadas, instâncias, texturas e fluidez no celular |
| [threejs-animation](threejs-animation/SKILL.md) | Poses, mistura de movimentos e movimento procedural |
| [threejs-gameplay-systems](threejs-gameplay-systems/SKILL.md) | Tato do combate, física e regras de jogo |
| [threejs-aaa-graphics-builder](threejs-aaa-graphics-builder/SKILL.md) | Materiais, luz e composição dos lugares |
| [threejs-aaa-vfx-builder](threejs-aaa-vfx-builder/SKILL.md) | Forma, tempo e camadas dos poderes |
| [threejs-debug-profiler](threejs-debug-profiler/SKILL.md) | Procurar erros e medir o que pesa |
| [find-skills](find-skills/SKILL.md) | Procurar novas skills (instalar só com o “sim” do William) |

Origem e versão de cada uma: `skills-lock.json`. O jogo não tem passo de compilação: ignorar nelas o que pedir Vite, npm ou TypeScript. Os guiões e modelos de projeto dessas skills ficaram de fora de propósito.

## Por parte do jogo (27/12; MIT ou Apache-2.0, só texto)

| Parte | Skills |
|---|---|
| Fluidez e carregamento | [gamedev-craft-frame-pacing](gamedev-craft-frame-pacing/SKILL.md), [gamedev-craft-loading](gamedev-craft-loading/SKILL.md) |
| Efeitos e visual | [gamedev-craft-visual-readability](gamedev-craft-visual-readability/SKILL.md) |
| Combate | [gamedev-craft-encounters](gamedev-craft-encounters/SKILL.md), [gamedev-craft-feedback](gamedev-craft-feedback/SKILL.md) |
| Movimento e câmera | [gamedev-craft-movement](gamedev-craft-movement/SKILL.md), [game-camera-systems](game-camera-systems/SKILL.md) |
| Animação | [ik-foot-locking](ik-foot-locking/SKILL.md) |
| Inimigos | [game-ai](game-ai/SKILL.md) |
| Mundo | [gamedev-craft-level-design](gamedev-craft-level-design/SKILL.md), [open-world-streaming](open-world-streaming/SKILL.md), [3d-vegetation-grass-instancing](3d-vegetation-grass-instancing/SKILL.md) |
| História e missões | [quest-graph](quest-graph/SKILL.md), [cutscene-handoff](cutscene-handoff/SKILL.md) |
| RPG e saques | [rpg](rpg/SKILL.md), [gamedev-craft-loot](gamedev-craft-loot/SKILL.md) |
| Interface e controles | [game-ui-ux](game-ui-ux/SKILL.md), [gamedev-craft-controls](gamedev-craft-controls/SKILL.md), [gamedev-craft-onboarding](gamedev-craft-onboarding/SKILL.md) |
| Som | [gamedev-craft-audio](gamedev-craft-audio/SKILL.md) |
| Saves | [save-systems](save-systems/SKILL.md) |
| Testes | [gamedev-craft-audit](gamedev-craft-audit/SKILL.md), [gamedev-craft-playtesting](gamedev-craft-playtesting/SKILL.md) |

As regras do projeto (CLAUDE.md, estado.md) valem mais que as skills. Ignorar nelas o que pedir outro motor, passo de compilação ou guiões que não foram copiados.
