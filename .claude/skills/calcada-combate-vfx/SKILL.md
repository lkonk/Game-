---
name: calcada-combate-vfx
description: Usar ao mexer em golpes, inimigos, chefes, câmera, impacto ou poderes em Godot.
---

# Combate e efeitos

O jogo em Godot vive em `lkonk/oakhaven-mundo-vfx`, pasta `calcada/`. Só Godot 4 (GDScript tipado, renderizador Mobile): nada de código web.

- Golpe: preparo, janela de acerto, recuperação. O comando dado cedo fica guardado e sai a seguir.
- O inimigo avisa sempre antes de ferir (olho aceso e pose). O mestre deixa atacar poucos de cada vez.
- Pausa de impacto por `pausa_golpe()`: para o combate, nunca o HUD. Tremor suave e desligável.
- A mira presa é opcional e a câmera nunca é arrancada da mão do jogador.
- Quem leva: clarão na figura, recuo e som do material. Rasto só na lâmina.
- Poder novo: silhueta própria no chão ou no ar, três camadas, começo, impacto e resto. Não é um círculo recolorido. Sai de `VfxLancador`, com `aquece()` feito no carregamento.
- À noite as figuras têm um contorno leve (`figura.recorta`): mantê-lo discreto.
- Som ligado ao mesmo instante do efeito; ver `calcada-audio-sfx`.

Medir depois: uma noite com cada herói e os três chefes, com vida mínima e tempo de luta anotados.
