---
name: calcada-relevo-3d
description: Usar ao mexer no terreno, rio, estradas, pontes, construções, luz ou carregamento do mapa (Godot).
---

# Relevo e mundo

O jogo é este repositório (`lkonk/oakhaven-mundo-vfx`). Só Godot 4 (GDScript tipado, renderizador Mobile): nada de código web.

- A altura vem de um só sítio: `mundo.altura(x, z)` (tabuleiro de ponte ou chão). Malha, colisão, inimigos, HUD e mapa usam essa.
- Mundo de 6144 m (canto em -3072, -662), vindo do jogo web por `ferramentas/web/`. Perguntas à altura, estrada, água e pontes: `MapaMundo.gd`. Desenho por pedaços: `RelevoMundo`, `ObrasMundo`, `FloraMundo`, `RelvaMundo`.
- Norte é -Z, a água está em -0,75. Pontes inclinadas: correr `ferramentas/web/acerta_pontes.gd` depois de refazer as construções.
- Estrada nova: pontos em `ESTRADAS`. A subida é limitada por `RAMPA`; junto ao rio desce à ponte. A ponte tem 27 m: os pontos da estrada têm de passar das duas pontas antes de virar.
- Construção: peça de `world/pecas.gd` com pivô no chão ao centro, posta em `world/regions/lugares.gd`. Nunca a flutuar nem em cima de uma estrada. Cada lugar tem estrada até ele e relevo por trás.
- Chão, rocha, obra, folha e relva têm shaders `*_aventura.gdshader`. Medir o peso com `prova.gd -- peso PERFIL`.
- Estilo aventura e fantasia: cor viva pintada (`shaders/aventura.gdshaderinc`), sombra colorida que nunca é preta, nada estourado.
- Ar em camadas (pedido de 31/12): limpo até uns 30 m, frio e carregado ao longe, névoa clara nas covas e na água. Nunca cinzento lavado; a silhueta das serras e quem ataca têm de se ler. Afina-se em `data/hora_*.tres` e `data/AresTerra.gd`; material novo escreve `FOG = ar(...)`.
- Sem MSAA: no 4.3 Mobile deixa vazia a profundidade que a água, a névoa e os avisos no chão leem. Usa-se FXAA.

Depois de mexer: percorrer as estradas a pé e a cavalo (`prova.gd -- estradas cavalo PARTE 12`) e correr `valida.gd`.
