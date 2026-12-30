---
name: calcada-relevo-3d
description: Usar ao mexer no terreno, rio, estradas, pontes, construções, luz ou carregamento do mapa (Godot).
---

# Relevo e mundo

O jogo é este repositório (`lkonk/oakhaven-mundo-vfx`). Só Godot 4 (GDScript tipado, renderizador Mobile): nada de código web.

- A altura vem de uma só função: `TerrainGenerator.get_terrain_height(x, z)` em `world/TerrainGenerator.gd`. Malha, colisão, inimigos, HUD e mapa usam essa.
- Mapa de 1024 m em blocos de 64 m (`ChunkStreamer.gd`), três detalhes, malhas feitas fora do fio principal, colisão só perto do herói.
- Norte é -Z, o mar é +Z, a água está em -3,4.
- Estrada nova: pontos em `ESTRADAS`. A subida é limitada por `RAMPA`; junto ao rio desce à ponte. A ponte tem 27 m: os pontos da estrada têm de passar das duas pontas antes de virar.
- Construção: peça de `world/pecas.gd` com pivô no chão ao centro, posta em `world/regions/lugares.gd`. Nunca a flutuar nem em cima de uma estrada. Cada lugar tem estrada até ele e relevo por trás.
- Chão em `triplanar_terrain.gdshader`, muros em `dark_fantasy_masonry.gdshader`. Texturas só CC0; `ferramentas/texturas_cc0.py` prepara-as.
- Luz contida em `BiomeAtmosphere.gd` e `data/hora_*.tres`: nada estourado, sem ar de desenho animado, névoa só muito ao longe.
- Sem MSAA: no 4.3 Mobile deixa vazia a profundidade que a água, a névoa e os avisos no chão leem. Usa-se FXAA.

Depois de mexer: `valida.gd` com 0 problemas, `prova.gd -- estradas` em todas, e refazer `ferramentas/mapa.gd` se o traçado mudou.
