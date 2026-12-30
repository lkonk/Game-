---
name: calcada-combate-vfx
description: Usar ao mexer em golpes, inimigos, chefes, câmera, impacto ou poderes em Godot.
---

# Combate e efeitos

O jogo é este repositório (`lkonk/oakhaven-mundo-vfx`). Só Godot 4 (GDScript tipado, renderizador Mobile): nada de código web.

- Estados em `combat/CombatFSM.gd` (`IDLE`, `MOVE`, `ATTACK`, `DODGE`, `PARRY`, `STAGGER`, `CAST`). O comando dado cedo fica guardado e sai a seguir. O laço dá 7% por elo ao alternar arma e feitiço, até 5.
- O inimigo avisa sempre antes de ferir (olho aceso e pose). O mestre deixa atacar poucos de cada vez.
- Pausa de impacto só por `HitstopController.para()`: tempo real, nunca o HUD. Tremor por `abana()`, suave e desligável.
- A mira presa é opcional e a câmera nunca é arrancada da mão do jogador.
- Quem leva: clarão na figura, recuo e som do material, no mesmo quadro.

## Poderes (43)
- Números, textos, custo, onde se aprende e o que faz: `PowersRegistry.LISTA`. A execução está em `magia_calcada.gd`; não escrever dano fora dali.
- Imagem: uma função por poder em `coreografias.gd`, com quatro fases (preparo, aviso, impacto, resto) e três camadas (malha, partículas, luz) tiradas do `PoolManager` por `VfxRig3D`.
- Silhueta própria. Não é um círculo recolorido. Poucas cores claras: a crista brilha, o corpo é escuro. Nada chapado, nada branco.
- Só mudar valores de partículas em jogo: mexer em opções do material recompila o shader e trava.
- Os 12 primeiros são cenas em `mundo_vfx/vfx/` e reservam até meia reserva.

Medir depois: `prova.gd -- poderes` (dano, estados, sobras), `-- orcamento` (reserva por perfil), `-- chefes HEROI`.
