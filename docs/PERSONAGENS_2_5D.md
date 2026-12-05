# Especificação de Personagens 2.5D — A Cinza de Oakhaven (Godot 4)

Padrão de animação de todos os personagens (Vigia, defensores, moradores, inimigos e chefes do Dia 13).
Implementação: `rig_2_5d.gd` (rig e animação) e `jogador.gd` / `game_manager.gd` (simulação).

## Adaptação ao 3D
A especificação original descreve `CharacterBody2D`, `Skeleton2D` e `AnimationPlayer`. O mundo do jogo é 3D
(`CharacterBody3D`, câmera em perspetiva), por isso os mesmos princípios foram aplicados a um rig de malha
deformável no shader (sem `SubViewport` por personagem, que é caro no telemóvel):

| Especificação | Implementação |
|---|---|
| `groundY` e pés sem deslizar | IK dos pés pela altura do terreno em cada pé (`pes_no_terreno`, raycast no Vigia); fase da passada medida pela distância percorrida |
| Sombra de contacto sob os pés | Camada `Sombra`: encolhe e suaviza quando o corpo sobe, alarga ao agachar, cair e deitado |
| Pelve como centro de massa | Osso `pelve` com peso de altura; a coluna, o peito e a cabeça pivotam em torno dele |
| `Skeleton2D` com pesos | Malha subdividida (3 x 11 vértices) com pesos por osso no shader do corpo |
| `WeaponPivot` | Camada `Espada` presa à mão desenhada por âncoras por direção (`ANCORAS_MAO`), deformadas como o corpo; ordem de desenho dinâmica |
| Física secundária (capa, trapos) | Mola amortecida (inércia, vento, impulsos do golpe e do dano) que desloca a capa e a bainha com atraso e oscilação |
| `AnimationPlayer` / `AnimationTree` | Máquina de estados em `Rig.animar()` |
| Sinais `animation_finished`, `hit_window_opened`, `died` | Eventos do rig (`coletar_eventos`) convertidos em sinais do Vigia |

## Estados
1. **idle:** respiração, troca lenta de peso entre os pés (ombros contrabalançam), micro-balanço da capa.
2. **move / run:** contacto, descida e passagem; balanço oposto; a bacia sobe e desce com a passada; a capa atrasa-se.
3. **attack:** antecipação (agacha e recua), golpe (estocada com transferência de peso, abre `hit_window_opened`) e recuperação sem estalo.
4. **hurt:** recuo, compressão, flash de dano, chicotada da capa e regresso ao estado anterior.
5. **dead:** perda de postura, queda por gravidade até ao chão, ressalto amortecido, assentamento final sem tremer nem atravessar o chão; só depois arde em cinzas.

## Contratos
- Simulação (`CharacterBody3D` + script): velocidade, colisão, estados, vida, dano. Sinais do Vigia: `golpe`, `hit_window_opened`, `animation_finished(nome)`, `died`, `passo(pedra)`.
- Rig (`rig_2_5d.gd`): não conhece vida nem dano; recebe `novo_estado()` e `iniciar_acao()` e devolve eventos.
- Nada de plataformas, bases ou pedestais sob os personagens.

## Limitação conhecida
As folhas são renders de corpo inteiro numa só imagem. O braço e a perna do lado afastado não podem ser escurecidos e postos atrás do torso como camadas separadas; a profundidade vem da ordem de desenho da espada e da sombra. Folhas por partes (braço, capa, cabeça) podem ser acrescentadas como novas camadas filhas do `Rig`.
