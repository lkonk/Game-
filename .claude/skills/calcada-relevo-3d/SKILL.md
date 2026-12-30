---
name: calcada-relevo-3d
description: Usar ao mexer no terreno, rio, estradas, pontes, construções, luz ou carregamento do mapa (Godot).
---

# Relevo e mundo

O jogo em Godot vive em `lkonk/oakhaven-mundo-vfx`, pasta `calcada/`. Só Godot 4 (GDScript tipado, renderizador Mobile): nada de código web.

- A altura vem de uma só função: `MapaCalcada.altura(x, z)`. Malha, colisão, inimigos, HUD e mapa usam essa.
- Mapa de 1024 m em blocos de 64 m, três detalhes, malhas feitas fora do fio principal, colisão só perto do herói.
- Norte é -Z, o mar é +Z, a água está em -3,4.
- Estrada nova: pontos em `ESTRADAS`. A subida é limitada por `RAMPA`; junto ao rio desce à ponte. A ponte tem 27 m: os pontos da estrada têm de passar das duas pontas antes de virar.
- Construção: peça de `pecas.gd` com pivô no chão ao centro, posta em `lugares.gd`. Nunca a flutuar nem em cima de uma estrada. Cada lugar tem estrada até ele e relevo por trás.
- Peças `.glb` futuras entram na mesma função e com o mesmo pivô.
- Luz contida: nada estourado, sem ar de desenho animado, névoa só muito ao longe.

Depois de mexer: percorrer todas as estradas a pé e conferir que inimigos, arcas e colheitas não ficaram debaixo de água; refazer `dados/mapa.png` se o traçado mudou.
