---
name: calcada-audio-sfx
description: Usar ao criar ou mexer em sons, mixagem ou sincronia de áudio de A Calçada dos Afogados, na web (jogo_web/) ou em Godot (calcada/).
---

# Áudio e SFX — A Calçada dos Afogados

**Papel:** SFX procedural/leve, mixagem por barramentos e sincronia com combate e clima.

Código: `jogo_web/src/audio.js`.

## Regras

- Base em Web Audio API + amostras curtas/leves (sem depender de backend ou CDN pesado), com desbloqueio seguro no primeiro toque/input do mobile e respeito a mute/PWA.
- Barramentos separados: `sfx_combate`, `sfx_passos`, `sfx_ambiente`, `sfx_ui` e `voz/narrativa`.
- Anti-estouro: `cooldown` por evento, limite de vozes simultâneas por perfil (5 perfis mobile) e variação sutil de `pitch` e `gain` em golpes, impactos, chuva, vento, assobio da montaria e **Singularidade / Muralha de Inverno / Sentença da Lâmina Cravada**.
- Ligar eventos de animação (`hitstop`, `telegraph`, `hit-flash`, `knockback`) e estados de bioma/noite sem clipar em combates cheios.

## Em Godot (`lkonk/oakhaven-mundo-vfx`)

- Código: `calcada/jogo/sons_calcada.gd`. Sons novos: `ferramentas/sons_calcada.py` gera `calcada/sons/*.ogg`.
- Mesmos princípios: barramentos à parte, descanso por evento, limite de vozes e variação de tom.
- Música por fase: dia, tarde, noite, chefe. Alvo perto de -15 LUFS; toques curtos nunca acima de -10.
- Passo conforme o chão (terra, pedra, água, madeira). Som do poder no quadro do efeito.
