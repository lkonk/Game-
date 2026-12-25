# Estado: A Calçada dos Afogados (jogo web)

Atualizado em 2026-12-25. Jogável do princípio ao fim. Jogo original: não usa modelos, código, nomes nem história do jogo Godot deste repositório, que ficou intacto (`.gdignore` faz o Godot ignorar esta pasta). Todo o 3D e todo o som são gerados em código.

Esta versão usa dois vídeos indicados pelo William só como referência de nível visual (luz de fim de tarde, figuras detalhadas, cavalo, escolha de personagem). Só foi possível ver o título, a capa e três imagens de cada um: o YouTube exige início de sessão para o resto. Não há cenário, missões, armas nem nomes de faroeste.

## Correr
    cd jogo_web && python3 -m http.server 8000
Abrir `http://localhost:8000`. Sem build nem backend. O Three.js 0.180.0 vem do CDN jsDelivr.

## O jogo
Guardas a porta de uma muralha, no fim de uma calçada sobre um paul. São três noites (cerca de 4 minutos cada) e o objetivo é chegar à última manhã com 10 pessoas.

0. **Escolha da sentinela:** Brites (recupera o fôlego depressa), Fernão (bate mais forte, é lento), Mécia (corre mais e chega mais longe, é frágil) e Frei Gaspar (a lanterna trava os afogados, leva mais turfa).
1. **Preparo (42 s):** carregar turfa e acender cinco fogueiras.
2. **Vigia (200 s):** o fogo abre o nevoeiro. Os afogados só sobem à calçada onde está escuro; à luz andam mais devagar e sofrem mais 1 por golpe.
3. **Caravanas (até 3 por noite):** esperam no marco. Observa-as da muralha ou vai falar com elas, e depois chama ou manda embora. Chamadas, atravessam 50 m a pé e precisam de escolta.
4. **Grade:** o porteiro obedece à voz até 24 m. Demora 3 s a subir, cai de repente e esmaga quem estiver por baixo. Se ceder, ele repara-a em 14 s.
5. **Livro da manhã:** consequências das escolhas (febre, roubo, pão, turfa) e uma melhoria à escolha.
6. **Cavalo:** espera junto ao estábulo. Montado, Empurrar passa a carga e atropela; Esquiva desmonta. Quem for ferido cai da sela e o cavalo volta sozinho para casa quando a grade o deixar passar. Contra o Casco e o Barqueiro empina e derruba.
7. **Fim:** vitória com 10 ou mais pessoas. Derrota se a Sentinela cair, se o abrigo ficar vazio ou se restarem menos de 10. Pode repetir-se só a noite perdida ou recomeçar tudo, sem recarregar a página.

A terceira noite traz o Barqueiro. Se ele resistir, a noite estende-se no máximo 60 s e depois amanhece.

## Build 1
- **Guardar e continuar:** a partida fica guardada no navegador no começo de cada noite; o menu mostra "Continuar". A vitória apaga-a.
- **Qualidade** (menu e pausa): automática, alta, média ou baixa. A automática baixa resolução, névoa, erva e sombras se o jogo estiver lento.
- **Contador** de fluidez opcional, no fundo do ecrã.

## Controlos
| Ação | Teclado e rato | Toque | Comando |
|---|---|---|---|
| Mover / câmara | WASD / rato ou setas | lado esquerdo / direito | manípulos |
| Golpe (série de 3) | clique ou J | Golpe | X |
| Empurrar para o paul (a cavalo: carga) | botão direito ou K | Empurrar | Y |
| Esquiva (a cavalo: desmontar) | Espaço | Esquiva | B |
| Usar, montar | E | Usar | A |
| Grade | G | Grade | gatilhos |
| Chamar / mandar embora | C / X | cartão da caravana | RB / LB |
| Pausa | P ou Esc | botão | Start |

## Código
| Ficheiro | Responsabilidade |
|---|---|
| `src/core.js` | números do jogo (`N`), colisão por caixas, entrada |
| `src/world.js` | cenário, água, nevoeiro aberto pelo fogo, chamas, céu e chuva |
| `src/player.js` | as quatro sentinelas, cavalo montado e à solta, interações, câmara |
| `src/entities.js` | figuras articuladas, armas, cavalo, bestas e IA, caravanas, guarnição |
| `src/quest.js` | noites, ondas, grade, caravanas, livro, fins, repetição |
| `src/audio.js` | som procedural (Web Audio) |
| `index.html` | HUD, ecrãs, ciclo de quadros |

## Verificado
Chromium sem GPU, com a mesma versão do Three.js servida localmente (o CDN estava bloqueado no ambiente de teste):
- Zero erros e avisos na consola em todas as execuções: partidas completas, toque, teclado, pausa, livro, derrota e repetição.
- 32 partidas com um jogador automático pouco hábil, que não usa o cavalo: todas terminaram. Vitórias à primeira: Brites 3 em 8, Fernão 5 em 8, Mécia 4 em 8, Frei Gaspar 2 em 8.
- Cavalo: montar, descer, carga, queda, regresso com a grade aberta e fechada, e 170 s de comandos ao acaso sem sair do mapa.
- Trocar de sentinela depois do fim, sem recarregar.
- Quatro repetições seguidas da mesma noite repõem pessoas, turfa e melhorias; o número de objetos na cena estabiliza.

## Por verificar
- Fluidez num telemóvel real: a cena passou a ter cerca de 180 mil triângulos (a resolução baixa sozinha se for preciso).
- O som, ouvido por uma pessoa, e um comando físico.
- Dificuldade com jogadores humanos. Ajusta-se em `N` e em `NOITES`.
