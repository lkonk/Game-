---
name: calcada-audio-sfx
description: Usar ao criar ou mexer em sons, mixagem ou sincronia de áudio de A Calçada dos Afogados (jogo_web/).
---

# Áudio e SFX — A Calçada dos Afogados

**Papel:** SFX procedural/leve, mixagem por barramentos e sincronia com combate e clima.

Código: `jogo_web/src/audio.js`.

## Regras

- Base em Web Audio API + amostras curtas/leves (sem depender de backend ou CDN pesado), com desbloqueio seguro no primeiro toque/input do mobile e respeito a mute/PWA.
- Barramentos separados: `sfx_combate`, `sfx_passos`, `sfx_ambiente`, `sfx_ui` e `voz/narrativa`.
- Anti-estouro: `cooldown` por evento, limite de vozes simultâneas por perfil (5 perfis mobile) e variação sutil de `pitch` e `gain` em golpes, impactos, chuva, vento, assobio da montaria e **Singularidade / Muralha de Inverno / Sentença da Lâmina Cravada**.
- Ligar eventos de animação (`hitstop`, `telegraph`, `hit-flash`, `knockback`) e estados de bioma/noite sem clipar em combates cheios.
