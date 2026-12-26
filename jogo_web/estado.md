# Estado: A Calçada dos Afogados (jogo web)

Atualizado em 2026-12-25. Jogável do princípio ao fim. Jogo original: não usa modelos, código, nomes nem história do jogo Godot deste repositório, que ficou intacto (`.gdignore` faz o Godot ignorar esta pasta). Todo o 3D e todo o som são gerados em código.

Esta versão usa dois vídeos indicados pelo William só como referência de nível visual (luz de fim de tarde, figuras detalhadas, cavalo, escolha de personagem). Só foi possível ver o título, a capa e três imagens de cada um: o YouTube exige início de sessão para o resto. Não há cenário, missões, armas nem nomes de faroeste.

## Correr
    cd jogo_web && python3 -m http.server 8000
Abrir `http://localhost:8000`. Sem build nem backend. O Three.js 0.180.0 vem do CDN jsDelivr.

## O jogo
Mundo aberto de 640 × 640 m em volta da Portagem, uma cidade murada à beira de um paul. São cinco dias e cinco noites (cerca de 45 minutos). O objetivo é chegar à última manhã com 18 pessoas; devolver os três badalos da Sé dá o melhor final.

0. **Sentinela:** Brites (recupera o fôlego depressa; Varrimento), Fernão (bate mais forte, é lento; Abalo), Mécia (corre mais, é frágil; Estocada) e Frei Gaspar (a lanterna trava os afogados, leva mais turfa; Clarão).
1. **Dia (270 s):** explorar a pé ou a cavalo. Doze lugares com guardas, arcas, ferro, ervas e gente perdida. Os guardas voltam cada manhã, menos os três senhores.
2. **Fogueiras de vigia:** acendem-se com turfa. Cada uma mostra o mapa à volta, é o sítio onde se acorda depois de cair e permite viajar para outra fogueira ou para a Portagem. De noite só se viaja para a Portagem.
3. **Três senhores, três sinos:** o Abade Sem Rosto (chama afogados), a Mãe do Breu (abre raízes) e o Alcaide Afogado (investe). Cada badalo entregue ao deão abranda os afogados, espaça as ondas e tira 22 % de vida ao Barqueiro. Cada senhor larga uma relíquia só dele.
4. **Cidade:** cerca de 50 casas, praça, Sé, Paço, cemitério e vizinhos na rua. A ferreira troca ferro por armas e grade, a boticária ervas por cura, cesto e óleo, o taberneiro dá boatos e deixa descansar até ao entardecer.
5. **Entardecer (55 s):** voltar e acender os fogos da calçada. Guarda-se aqui: perder a noite não custa o dia.
6. **Noite (200 s):** os afogados só sobem à calçada onde está escuro. Até três caravanas para observar, chamar ou recusar. Grade, porteiro e porta do abrigo, que aguenta umas pancadas antes de levarem alguém.
7. **Livro da manhã:** consequências (febre, roubo, pão, turfa) e uma melhoria à escolha.
8. **Fim:** vitória com 18 ou mais pessoas, com ou sem os três sinos. Derrota se a Sentinela cair de noite, se o abrigo ficar vazio ou se restarem menos de 18. Repete-se só a noite ou recomeça-se tudo.

Cair de dia não acaba a partida: acorda-se na última fogueira, com menos tempo. O Barqueiro, na quinta noite, só a pode atrasar 60 s.

## Itens, níveis e encomendas
- **Movimento:** correr gasta fôlego; saltar passa por cima das raízes, e um golpe a cair bate 2,2 vezes mais. O cavalo galopa e salta.
- **Itens:** 8 armas, 4 armaduras, 6 elmos e 7 amuletos, em quatro raridades (comum, raro, nobre, relíquia). Mudam a figura, o dano, a rapidez, o alcance, a vida e a defesa.
- **De onde vêm:** arcas, bestas com nome (uma por lugar, maiores e com aura), senhores, encomendas e a forja da ferreira. Apanham-se ao passar por cima.
- **Mochila (20 espaços):** compara com o que está equipado, equipa, desmancha em ferro, equipa o melhor. Cheia, desmancha sozinha a pior peça.
- **Ferreira:** forja por 10 de ferro e reforça cada peça até +5.
- **Níveis:** experiência de bestas, lugares, encomendas e manhãs. Dois pontos por nível para força, vigor ou fôlego.
- **Encomendas:** 9, dadas pelo taberneiro, pela boticária, pela ferreira e pelo deão. Cada uma faz-se uma só vez.
- **Perigo de 1 a 4** em cada lugar: sobe a vida, o dano e o nível dos itens.

## Guardar e qualidade
- **Salvamento automático:** a cada 5 segundos, logo a seguir a ganhos importantes, ao pausar e quando a página se esconde ou fecha. "Continuar" volta ao mesmo instante: sítio, vida, relógio, fogos, bestas com a vida que tinham, caravana, itens no chão, cavalo e livro da manhã.
- Cair de noite não se salva por cima: volta-se ao começo dessa noite. Ganhar apaga a partida. Começar de novo pede um segundo toque.
- Fica no navegador. No artefacto do claude.ai fica também na conta de quem joga (`data/users/<id>/partida`), para o caso de o navegador esquecer ou de se mudar de aparelho; vale a mais recente.
- Uma build nova abre as partidas antigas: o que faltar ganha o valor inicial, e uma fotografia estragada volta ao começo da fase.
- Qualidade automática, alta, média ou baixa: muda resolução, névoa, erva, distância das árvores e sombras.

## Controlos
| Ação | Teclado e rato | Toque | Comando |
|---|---|---|---|
| Mover / câmara | WASD / rato ou setas | lado esquerdo / direito | manípulos |
| Correr, galopar | Shift | puxar o dedo mais longe, ou Correr | RT |
| Saltar | Espaço | Saltar | Y |
| Golpe (série de 3) | clique ou J | Golpe | X |
| Empurrar para o paul (a cavalo: carga) | botão direito ou K | Empurrar | LB |
| Esquiva (a cavalo: desmontar) | Q | Esquiva | B |
| Habilidade da sentinela | F | botão roxo | RB |
| Beber uma erva | R | Erva | cruz para cima |
| Usar, montar | E | Usar | A |
| Mochila | I ou B | botão | cruz para baixo ou R3 |
| Grade (perto da porta) | G | Grade | LT |
| Assobiar ao cavalo (longe da porta) | H | Cavalo | L3 |
| Mapa | M ou Tab | botão | Back |
| Chamar / mandar embora | C / X | cartão da caravana | cruz direita / esquerda |
| Pausa | P ou Esc | botão | Start |

## Código
| Ficheiro | Responsabilidade |
|---|---|
| `src/core.js` | números do jogo (`N`), colisão, entrada |
| `src/core-mapa.js` | relevo, estradas, lugares, regiões e ruas (só contas, sem gráficos) |
| `src/world.js` | luz, céu, nevoeiro, água, fogos, calçada |
| `src/world-terra.js` | terreno, erva, árvores, pedras, desenho do mapa |
| `src/world-cidade.js` | cidade e construções dos doze lugares |
| `src/world-oficina.js` | peças e materiais para construir tudo em código |
| `src/player.js` | sentinelas, cavalo, interações, câmara |
| `src/entities.js` | figuras, bestas e IA, caravanas, vizinhos, guarnição |
| `src/entities-armas.js` | modelos de armas, armaduras, elmos e amuletos |
| `src/player-mochila.js` | ecrã da mochila, níveis e encomendas, miniaturas |
| `src/quest-itens.js` | tabelas e contas: raridades, sorteio, atributos, níveis, encomendas |
| `src/quest-guardar.js` | salvamento automático: fotografia da partida, navegador e conta |
| `src/quest-saque.js` | saque no chão, equipar, desmanchar, forja, experiência |
| `src/quest.js` | dias e noites, ondas, grade, caravanas, livro, fins |
| `src/quest-ermo.js` | mundo aberto: guardas, fogueiras, arcas, lojas, sinos, viagem |
| `src/audio.js` | som procedural (Web Audio) |
| `index.html` | HUD, bússola, mapa, conversas, ciclo de quadros |

## Verificado
Chromium sem GPU, com a mesma versão do Three.js servida localmente (o CDN estava bloqueado no ambiente de teste). Zero erros e avisos na consola em todas as execuções:
- **Mundo:** um percurso automático chegou aos 12 lugares, abriu todas as arcas, salvou toda a gente perdida, venceu os três senhores e entregou os badalos.
- **Partidas inteiras** com jogador automático (cinco dias, cerca de 35 minutos de jogo cada): as últimas 12, três por sentinela, acabaram todas em vitória. O jogador automático reage sem falhar, por isso não mede a dificuldade para uma pessoa.
- **Salvamento:** onze momentos fechados e reabertos (cidade, luta, cavalo, senhor ferido, noite, caravana a meio, muralha, Barqueiro, livro) voltaram iguais. Quatro partidas inteiras, interrompidas a cada 40 segundos de jogo, acabaram em vitória. A conta foi testada com uma imitação: vazia, lenta, ausente, recusada e a falhar.
- **Correr e saltar:** milhares de passos ao acaso junto de casas, muralhas e pedras, sem ficar preso.
- **Toque a 772 × 257:** andar, correr, saltar, habilidade, erva, equipar, mochila, guardar, recarregar e abrir uma partida antiga.
- Imagens em telemóvel deitado, telemóvel em pé e computador.

## Por verificar
- O salvamento na conta dentro do claude.ai verdadeiro, no iPhone.
- Fluidez num telemóvel real: a cena tem até cerca de 260 mil triângulos e 200 chamadas de desenho na cidade.
- O som, ouvido por uma pessoa, e um comando físico.
- Dificuldade com jogadores humanos. Ajusta-se em `N` (`src/core.js`), em `NOITES` e em `src/quest-itens.js`.
