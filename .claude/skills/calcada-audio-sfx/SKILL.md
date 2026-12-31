---
name: calcada-audio-sfx
description: Usar ao criar ou mexer em sons, mixagem ou sincronia de áudio de A Calçada dos Afogados, na web (jogo_web/) ou em Godot.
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

- Tudo toca por `AudioBusManager.toca(nome, onde, dB, tom)`. Barramentos: `combate`, `passos`, `ambiente`, `ui`, `narrativa`, ligados aos volumes das Opções.
- Cada som tem descanso próprio (ms), há um teto de vozes por barramento conforme o perfil, e o tom e o volume variam um pouco. Som novo repetido: dar-lhe descanso.
- Poder: `p_<escola>` ao lançar, `aviso` onde vai cair, `i_<escola>` ao acertar, no quadro do efeito.
- Sons novos em `ferramentas/sons_calcada.py`, que escreve `assets/sons/*.ogg`. Pico até 0,8.
- Música por fase: dia, tarde, noite, chefe. Alvo perto de -15 LUFS.
- Passo conforme o chão (terra, pedra, água, madeira).
- Medir não é ouvir: dizer sempre que falta o ouvido de uma pessoa.
