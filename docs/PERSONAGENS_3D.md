# Personagens 3D: A Cinza de Oakhaven (Godot 4)

Implementação:
- `rig_3d.gd`: rig e apresentação.
- `jogador.gd` e `game_manager.gd`: simulação.
- `ferramentas/modelos/personagens.py`: gerador Blender dos modelos em `res://personagens/*.glb`.

## 1. Modelos

Cada personagem é um `.glb` com:
- **Esqueleto:** raiz, coluna, peito, pescoço, cabeça, braços, antebraços, mãos, coxas, canelas e pés. Os ossos opcionais `capa1..3`, `asa_L/R`, `asa2_L/R` e `cauda1/2` só existem nos modelos que os usam.
- **Uma malha com pele rígida:** cada parte segue um osso, e a capa tem pesos misturados entre os ossos.
- **Seis animações a 30 fps:**

| Animação | Duração | Ciclo |
|---|---|---|
| `idle` | 2,0 s | em loop |
| `move` | 1,0 s | em loop |
| `run` | 0,66 s | em loop |
| `attack` | 0,8 s | única |
| `hurt` | 0,4 s | única |
| `dead` | 1,2 s | única |

O loop das três primeiras é ligado em código.

| Tipo (`MODELOS`) | Variantes |
|---|---|
| Vigia | `vigia` |
| Guarda | `guarda`, `capitao` |
| Aldeão | `aldeao_homem`, `aldeao_menina`, `aldeao_mulher`, `aldeao_jovem`, `aldeao_homem_b`, `aldeao_mulher_b`, `aldeao_mulher`, `aldeao_menina` |
| Rastejador | `espectro`, `carnical` |
| Xamã | `bruxa`, `medico_peste` |
| Bruto / Elite | `bruto` / `elite` |
| Lobisomem / Vampiro | `lobisomem` / `vampiro` (chefes do Dia 13) |

A variante escolhe o modelo pelo módulo do tamanho da lista. Na lista Aldeão, os índices 1 e 7 são as crianças (`ALTURA_MORADORES`).

Para regenerar os modelos:

```
python3 ferramentas/modelos/personagens.py <pasta_texturas> personagens [nomes] [--previa dir]
```

Os materiais têm o prefixo `OK_` e o terreno não os altera.

## 2. Separação simulação / apresentação

- **O rig (`rig_3d.gd`) não conhece vida nem dano.** Recebe `novo_estado()` e `iniciar_acao()`, anima em `animar()` e devolve eventos em `coletar_eventos()`.
- **Os eventos:**
  - `hit_window_opened` abre a 35 % do golpe.
  - `animation_finished:<estado>` dispara quando termina attack ou hurt.
  - `died` dispara uma única vez, quando termina a animação de morte.
- **Os estados:** `idle`, `move` (velocidade > 0,25 m/s), `run` (velocidade > 1,3 × a velocidade de referência), `attack`, `hurt` e `dead`.

## 3. Apresentação

- **Avanço manual:** o `AnimationPlayer` está em modo `MANUAL` e só avança dentro de `animar()`. Personagens que o jogo não atualiza não gastam CPU.
- **Mistura:** 0,12 s entre clipes e 0,06 s ao entrar em golpe ou dano.
- **Sem deslizar:** a velocidade de `move`/`run` é medida pela passada (1,55 m/s e 3,7 m/s a 1,8 m de altura, proporcionais à altura). Os clipes únicos esticam para a duração pedida pelo jogo.
- **Passos:** `animar()` devolve `true` quando a marcha cruza meio ciclo ou ciclo completo, o que dá os sons de passos e a lanterna.
- **Viragem:** o ângulo do corpo persegue o rumo a 10 rad/s e não roda depois de morto.
- **Pés no chão:** `pes_no_terreno()` lê a altura do relevo sob cada pé e a pelve desce para o pé mais baixo. Não há pedestais nem plataformas: o rig assenta nos pés.
- **Física secundária da capa:** uma mola amortecida nos ossos `capa1..3` reage à velocidade, à aceleração e ao vento, e recebe um impulso nos danos.
- **Golpe:** investida curta do corpo entre 35 % e 60 % do ataque.
- **Dano e morte:** o clarão de dano e a brasa da morte vêm de um `material_overlay` aditivo com `instance uniform`, que só existe enquanto está ativo. Na morte, o corpo assenta e afunda enquanto arde.
- **Sombra de contacto:** um quad com gradiente sob os pés. Só o Vigia projeta sombra real, o que poupa custo no Mobile.
- **Armadura do Vigia:** `definir_brilho(rig, nivel)` dá aos materiais de metal um brilho de brasa crescente (nível 0 a 3).
- **Memória:** as cenas `.glb` e as alturas ficam em cache estática. Os rigs comuns voltam ao `ObjectPool` (`reiniciar_rig`). Os chefes são libertados (`liberar_folha(nome_folha(...))`).
