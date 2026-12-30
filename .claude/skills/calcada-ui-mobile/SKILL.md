---
name: calcada-ui-mobile
description: Usar ao mexer no HUD, menus, toque, controle, mapa ou avisos em Godot.
---

# Interface no celular

O jogo é este repositório (`lkonk/oakhaven-mundo-vfx`). Só Godot 4 (GDScript tipado, renderizador Mobile): nada de código web.

- `ui/HudRoot.tscn` junta as peças: `BarrasHud`, `ComandosHud`, `MinimapaHud`, `AvisosHud`, `EtiquetasHud`, `NpcCallChip`. Menus em `painel_calcada.gd`. Desenha-se com `traco.gd`.
- Nada fora de `margem` (`AreaSegura.gd`), que já desconta o entalhe e a barra de baixo. Testar sempre deitado (1266 × 585) e em pé (585 × 1266).
- Um texto de cada vez: avisos vão para `NotificationQueue`; ao anoitecer a fila é limpa. Em luta os títulos sobem e encolhem.
- Barras finas: Vida, Fôlego, Aprumo, gemas de Fulgor e o laço. Minimapa e mapa de pergaminho usam a mesma imagem.
- Toque: metade esquerda anda, direita olha, botões com 44 pontos ou mais.
- Controle: letras por `InputRouter`; perfis Automático, Switch (GameSir Nova Lite), Xbox e PlayStation; zona morta nas Opções. Todos os menus se usam sem tocar na tela.
- Ícone novo: uma linha em `ferramentas/ui_tinta.py` e corrê-lo.
- Os textos para o jogador ficam em português, curtos, e dizem o que fazer.
