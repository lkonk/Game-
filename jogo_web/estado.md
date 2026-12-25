# Estado: A Calçada dos Afogados (jogo web)

Atualizado em 2026-12-25. Jogável do princípio ao fim. Jogo original: não usa modelos, código, nomes nem história do jogo Godot deste repositório, que ficou intacto (`.gdignore` faz o Godot ignorar esta pasta). Todo o 3D e todo o som são gerados em código.

## Correr
    cd jogo_web && python3 -m http.server 8000
Abrir `http://localhost:8000`. Sem build nem backend. O Three.js 0.180.0 vem do CDN jsDelivr.

## O jogo
Guardas a porta de uma muralha, no fim de uma calçada sobre um paul. São três noites (cerca de 4 minutos cada) e o objetivo é chegar à última manhã com 10 pessoas.

1. **Preparo (32 s):** carregar turfa e acender cinco fogueiras.
2. **Vigia (200 s):** o fogo abre o nevoeiro. Os afogados só sobem à calçada onde está escuro; à luz andam mais devagar e sofrem mais 1 por golpe.
3. **Caravanas (até 3 por noite):** esperam no marco. Observa-as da muralha ou vai falar com elas, e depois chama ou manda embora. Chamadas, atravessam 50 m a pé e precisam de escolta.
4. **Grade:** o porteiro obedece à voz até 24 m. Demora 3 s a subir, cai de repente e esmaga quem estiver por baixo. Se ceder, ele repara-a em 14 s.
5. **Livro da manhã:** consequências das escolhas (febre, roubo, pão, turfa) e uma melhoria à escolha.
6. **Fim:** vitória com 10 ou mais pessoas. Derrota se a Sentinela cair, se o abrigo ficar vazio ou se restarem menos de 10. Pode repetir-se só a noite perdida ou recomeçar tudo, sem recarregar a página.

A terceira noite traz o Barqueiro. Se ele resistir, a noite estende-se no máximo 60 s e depois amanhece.

## Controlos
| Ação | Teclado e rato | Toque | Comando |
|---|---|---|---|
| Mover / câmara | WASD / rato ou setas | lado esquerdo / direito | manípulos |
| Golpe (série de 3) | clique ou J | Golpe | X |
| Empurrar para o paul | botão direito ou K | Empurrar | Y |
| Esquiva | Espaço | Esquiva | B |
| Usar | E | Usar | A |
| Grade | G | Grade | gatilhos |
| Chamar / mandar embora | C / X | cartão da caravana | RB / LB |
| Pausa | P ou Esc | botão | Start |

## Código
| Ficheiro | Responsabilidade |
|---|---|
| `src/core.js` | números do jogo (`N`), colisão por caixas, entrada |
| `src/world.js` | cenário, água, nevoeiro aberto pelo fogo, chamas, céu e chuva |
| `src/player.js` | Sentinela, interações, câmara |
| `src/entities.js` | figuras articuladas, bestas e IA, caravanas, guarnição |
| `src/quest.js` | noites, ondas, grade, caravanas, livro, fins, repetição |
| `src/audio.js` | som procedural (Web Audio) |
| `index.html` | HUD, ecrãs, ciclo de quadros |

## Verificado
Chromium sem GPU, com a mesma versão do Three.js servida localmente (o CDN estava bloqueado no ambiente de teste):
- Zero erros e avisos na consola em todas as execuções: partidas completas, toque, teclado, pausa, livro, derrota e repetição.
- Partidas inteiras com um jogador automático pouco hábil: todas terminaram, sem repetição infinita de caravanas. Vitórias à primeira: 3 em 6 a escolher quem entra, 2 em 6 a aceitar toda a gente, 0 em 3 a recusar toda a gente.
- Quatro repetições seguidas da mesma noite repõem pessoas, turfa e melhorias; o número de objetos na cena estabiliza.

## Por verificar
- Fluidez num telemóvel real (a resolução baixa sozinha se for preciso).
- O som, ouvido por uma pessoa, e um comando físico.
- Dificuldade com jogadores humanos. Ajusta-se em `N` e em `NOITES`.
