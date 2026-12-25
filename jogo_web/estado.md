# Estado: Vigia de Oakhaven (jogo web)

Atualizado em 2026-12-25. Jogável do princípio ao fim. O jogo Godot do repositório não foi alterado; esta pasta tem `.gdignore`, por isso o Godot ignora-a.

## Correr
Sem build nem backend, mas os módulos ES precisam de um servidor de ficheiros:

    cd jogo_web && python3 -m http.server 8000

Abrir `http://localhost:8000`. O Three.js 0.180.0 vem do CDN jsDelivr.

## Ciclo
1. **Preparo (45 s):** apanhar lenha e acender os quatro braseiros.
2. **Vigia (6 horas de 50 s):** em cada hora chega um grupo ao portão e uma vaga de inimigos. São 4 grupos honestos e 2 falsos, em ordem sorteada; o primeiro é sempre honesto.
3. **Decisão:** observar da muralha (o sinal só se vê com um braseiro do portão aceso), abrir no cabrestante ou mandar embora. Quem espera lá fora pode ser morto. Um grupo falso que entre custa 45 de Chama e solta 5 carniçais.
4. **Fim:** vitória na aurora com 6 ou mais almas. Derrota se o Vigia cair, se a Chama se apagar ou se a aurora chegar com menos de 6 almas.
5. **Reinício:** `Vigilia.comecar()` repõe tudo sem recarregar a página.

Braseiro apagado: os carniçais escalam nesse ponto. Espectros sobem para apagar os acesos. Verter brasas gasta 45 de combustível e queima quem está em baixo.

## Controlos
| Ação | Teclado e rato | Toque | Comando |
|---|---|---|---|
| Mover / câmara | WASD / rato ou setas | lado esquerdo / direito | manípulos |
| Golpe | clique ou J | Golpe | X |
| Esquiva | Espaço | Esquiva | B |
| Usar | E | Usar ou a etiqueta | A |
| Verter brasas | F | Brasas | Y |
| Mandar embora | R | Mandar embora | LB |
| Pausa | P ou Esc | botão | Start |

## Código
| Ficheiro | Responsabilidade |
|---|---|
| `src/core.js` | `CFG` (todos os números), `EventBus`, `Vida`, estados, colisão, entrada |
| `src/world.js` | cenário, luz, névoa, partículas, braseiros, portão, Chama |
| `src/player.js` | Vigia, interações, câmara |
| `src/entities.js` | rig animado, inimigos (pool e diretor central), viajantes |
| `src/quest.js` | fases, horas, ondas, decisões, vitória e derrota |
| `src/audio.js` | som procedural (Web Audio) |
| `index.html` | HUD, ecrãs, ciclo de quadros |

Do projeto Godot vieram a arquitetura (EventBus, vida por componente, janela de golpe a 35 %, diretor por lotes, pool) e os modelos `.glb` de `modelos/` e `personagens/`.

## Verificado
Em Chromium sem GPU, com o mesmo Three.js 0.180.0 servido localmente (o CDN estava bloqueado no ambiente de teste):
- Zero erros e avisos na consola em noites completas, reinícios, toque, teclado, pausa e fim.
- Noites inteiras jogadas por um jogador automático. Todas terminaram. Nas últimas 5 de cada estilo: a decidir bem ganhou 2, a abrir a todos ganhou 1. A recusar todos não ganhou nenhuma (em 6, antes do último ajuste da Chama).
- Quatro reinícios seguidos na mesma página: o número de objetos na cena estabiliza.

## Por verificar
- Fluidez num telemóvel real. A resolução baixa sozinha se os quadros caírem.
- Som ouvido por uma pessoa: só se confirmou que o contexto de áudio arranca sem erros.
- Comando físico.

## Ideias seguintes
- Dificuldade à escolha; várias noites com a lenha e as almas a transitar.
