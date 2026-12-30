---
name: calcada-ui-mobile
description: Usar ao mexer no HUD, menus, toque, controle, mapa ou avisos em Godot.
---

# Interface no celular

O jogo em Godot vive em `lkonk/oakhaven-mundo-vfx`, pasta `calcada/`. Só Godot 4 (GDScript tipado, renderizador Mobile): nada de código web.

- Tudo é desenhado em `hud_calcada.gd` (jogo) e `painel_calcada.gd` (menus) com as peças de `traco.gd`.
- Nada fora de `margem`, que já desconta o entalhe e a barra de baixo. Testar sempre deitado (1280 × 590) e em pé (590 × 1278).
- Um texto de cada vez: avisos vão para a fila; ao anoitecer a fila é limpa com `esquece()`. Em luta os títulos sobem e encolhem.
- Barras finas: Vida, Fôlego, Aprumo e gemas de Fulgor. Minimapa e mapa de pergaminho usam a mesma imagem.
- Toque: metade esquerda anda, direita olha, botões têm no mínimo 44 pontos.
- Controle: letreiros por `comandos.letra()`; perfis Automático, Switch (GameSir Nova Lite), Xbox e PlayStation; zona morta redonda nas Opções. Todos os menus se usam sem tocar na tela.
- Os textos para o jogador ficam em português, curtos, e dizem o que fazer.
