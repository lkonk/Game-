# Estado: A Calçada dos Afogados (jogo web)

Atualizado em 2026-12-25, Build 4. Jogável do princípio ao fim. Jogo original: não usa modelos, código, nomes nem história do jogo Godot deste repositório, que ficou intacto (`.gdignore` faz o Godot ignorar esta pasta). Todo o 3D e todo o som são gerados em código.

Esta versão usa dois vídeos indicados pelo William só como referência de nível visual (luz de fim de tarde, figuras detalhadas, cavalo, escolha de personagem). Só foi possível ver o título, a capa e três imagens de cada um: o YouTube exige início de sessão para o resto. Não há cenário, missões, armas nem nomes de faroeste.

## Correr
    cd jogo_web && python3 -m http.server 8000
Abrir `http://localhost:8000`. Sem build nem backend. O Three.js 0.180.0 vem do CDN jsDelivr.

## O jogo
Mundo aberto de 1024 × 1024 m em volta da Portagem, uma cidade murada à beira de um paul: floresta, serra, neve, terra ardida, vale de cogumelos, campos dos reis, lagoa e costa. São cinco dias e cinco noites (cerca de uma hora). O objetivo é chegar à última manhã com 18 pessoas; devolver os três badalos da Sé dá o melhor final.

0. **Sentinela:** Brites (recupera o fôlego depressa; Varrimento), Fernão (bate mais forte, é lento; Abalo), Mécia (corre mais, é frágil; Estocada) e Frei Gaspar (a lanterna trava os afogados, leva mais turfa; Clarão).
1. **Guia do primeiro dia:** dez passos no terreiro, com o estafermo. O relógio espera até 210 s. Pode saltar-se, e desliga-se nas definições.
2. **Dia (420 s):** explorar a pé ou a cavalo. 24 lugares com guardas, arcas, ferro, ervas e gente perdida.
3. **Estrada:** cinco a sete acontecimentos por dia, em sítios novos: carroça atacada, mercador, duelo com o Cavaleiro sem Senhor, altar com bênçãos, terra remexida, procissão dos mortos e alguém ferido.
4. **Fogueiras de vigia:** acendem-se com turfa. Mostram o mapa à volta, são o sítio onde se acorda depois de cair e permitem viajar.
5. **Cripta da Sé:** três andares sorteados a cada descida, uma vez por dia, com o relógio parado. Velas para abrir a descida, espigões, arcas e o Bispo Emparedado.
6. **Senhores:** Abade Sem Rosto, Mãe do Breu e Alcaide Afogado guardam os badalos; a Viúva Branca, o Fundidor e o Rei Debaixo são opcionais e mais fortes. Cada um larga uma relíquia só dele.
7. **Cidade:** cerca de 50 casas, praça, Sé, Paço e cemitério. Ferreira, boticária, deão, taberneiro e mercador.
8. **Entardecer (55 s):** voltar e acender os fogos da calçada. Guarda-se aqui: perder a noite não custa o dia.
9. **Noite (200 s):** os afogados só sobem à calçada onde está escuro. Até três caravanas para observar, chamar ou recusar. Grade, porteiro e porta do abrigo.
10. **Livro da manhã:** consequências e uma melhoria à escolha.
11. **Fim:** vitória com 18 ou mais pessoas, com ou sem os três sinos. Derrota se a Sentinela cair de noite, se o abrigo ficar vazio ou se restarem menos de 18.

Cair de dia não acaba a partida: acorda-se na última fogueira, com menos tempo.

## Combate
- **Série de três golpes**, golpe no ar (2,2 vezes mais) e **golpe carregado** (manter Golpe).
- **Defender** gasta fôlego; no último instante **apara** e abre a besta ao contragolpe. As ondas no chão não se defendem: saltam-se.
- **Mira presa** numa besta, esquiva, empurrão e habilidade própria.
- **Fogo, gelo e veneno:** enchem uma medida até pegarem, na besta ou na Sentinela. Vêm de runas, gravadas na arma pela ferreira.
- **20 criaturas**, com arqueiros, escudos, quem rebenta, quem chama os mortos e poderes próprios dos senhores.
- **Dificuldades:** Peregrino, Sentinela e Mártir. Mudam vida e dano das bestas e a experiência; podem trocar-se a meio.

## Itens, níveis e encomendas
- **Movimento:** correr gasta fôlego; saltar passa por cima das raízes, e um golpe a cair bate 2,2 vezes mais. O cavalo galopa e salta.
- **Itens:** 8 armas, 4 armaduras, 6 elmos e 7 amuletos, em quatro raridades (comum, raro, nobre, relíquia). Mudam a figura, o dano, a rapidez, o alcance, a vida e a defesa.
- **De onde vêm:** arcas, bestas com nome (uma por lugar, maiores e com aura), senhores, encomendas e a forja da ferreira. Apanham-se ao passar por cima.
- **Mochila (20 espaços):** compara com o que está equipado, equipa, desmancha em ferro, equipa o melhor. Cheia, desmancha sozinha a pior peça.
- **Ferreira:** forja por 10 de ferro e reforça cada peça até +5.
- **Níveis:** experiência de bestas, lugares, encomendas e manhãs. Dois pontos por nível para força, vigor ou fôlego.
- **Talentos:** três ramos de cinco (Lâmina, Muralha, Chama). Cada nível dá um ponto.
- **Moedas e runas:** o mercador da cidade e o da estrada mudam de peças todos os dias.
- **Encomendas:** 12, dadas pelo taberneiro, pela boticária, pela ferreira e pelo deão. Cada uma faz-se uma só vez.
- **Perigo de 1 a 5** em cada lugar: sobe a vida, o dano e o nível dos itens.

## Guardar e qualidade
- **Salvamento automático:** a cada 5 segundos, logo a seguir a ganhos importantes, ao pausar e quando a página se esconde ou fecha. "Continuar" volta ao mesmo instante: sítio, vida, relógio, fogos, bestas com a vida que tinham, caravana, itens no chão, cavalo e livro da manhã.
- Cair de noite não se salva por cima: volta-se ao começo dessa noite. Ganhar apaga a partida. Começar de novo pede um segundo toque.
- Fica no navegador. No artefacto do claude.ai fica também na conta de quem joga (`data/users/<id>/partida`), para o caso de o navegador esquecer ou de se mudar de aparelho; vale a mais recente.
- Uma build nova abre as partidas antigas: o que faltar ganha o valor inicial, e uma fotografia estragada volta ao começo da fase.
- **Definições:** dificuldade, guia, tamanho dos botões, números de dano, sensibilidade, inverter vertical, tremor, qualidade, contador de imagens e quatro volumes. Ficam guardadas no aparelho.
- Qualidade automática, alta, média ou baixa: muda resolução, efeitos da lente, erva, distância das árvores e sombras.

## Controlos
| Ação | Teclado e rato | Toque | Comando |
|---|---|---|---|
| Mover / câmara | WASD / rato ou setas | lado esquerdo / direito | manípulos |
| Correr, galopar | Shift | puxar o dedo mais longe, ou Correr | RT |
| Saltar | Espaço | Saltar | Y |
| Golpe (série de 3); manter para carregar | botão esquerdo ou J | Golpe | X |
| Defender, aparar | botão direito, V, L ou Ctrl | Defender | LB |
| Prender a mira | T ou botão do meio | alvo | R3 |
| Empurrar para o paul (a cavalo: carga) | K | Empurrar | LT |
| Esquiva (a cavalo: desmontar) | Q | Esquiva | B |
| Habilidade da sentinela | F | botão roxo | RB |
| Beber uma erva | R | Erva | cruz para cima |
| Usar, montar | E | Usar | A |
| Mochila | I ou B | botão | cruz para baixo |
| Grade (perto da porta) | G | Grade | L3, perto da porta |
| Assobiar ao cavalo (longe da porta) | H | Cavalo | L3 |
| Mapa | M ou Tab | botão | Back |
| Chamar / mandar embora | C / X | cartão da caravana | cruz direita / esquerda |
| Pausa | P ou Esc | botão | Start |

## Código
| Ficheiro | Responsabilidade |
|---|---|
| `src/core.js` | números do jogo (`N`), colisão, entrada |
| `src/core-mapa.js` | relevo, estradas, lugares, regiões e ruas (só contas) |
| `src/core-opcoes.js` | definições e o seu ecrã |
| `src/world.js` | luz, céu, água, fogos, calçada, paletas |
| `src/world-lente.js` | lente HDR: brilho, raios, foco, cor, grão |
| `src/world-clima.js` | nuvens, chuva, neve, trovoada, bruma, cinza |
| `src/world-efeitos.js` | ondas, rastos, marcas no chão, raios |
| `src/world-sinais.js` | o que se vê quando cada coisa acontece |
| `src/world-terra.js` | terreno, erva, árvores, desenho do mapa |
| `src/world-cidade.js`, `src/world-lugares.js` | cidade e construções dos 24 lugares |
| `src/world-cripta.js` | planta sorteada e construção da cripta |
| `src/world-oficina.js` | peças e materiais |
| `src/player.js` | sentinelas, combate, cavalo, interações, câmara |
| `src/player-mochila.js`, `src/player-carta.js` | ecrãs da mochila e do mapa |
| `src/entities.js` | figuras, caravanas, vizinhos, guarnição |
| `src/entities-bestas.js`, `src/entities-magia.js` | bestas e IA; projéteis, poderes e estados |
| `src/entities-armas.js` | modelos de armas, armaduras, elmos e amuletos |
| `src/quest.js` | dias e noites, ondas, grade, caravanas, livro, fins |
| `src/quest-ermo.js` | mundo aberto: guardas, fogueiras, arcas, ofícios, sinos, viagem |
| `src/quest-caminho.js` | acontecimentos da estrada e lojas |
| `src/quest-cripta.js` | a descida à cripta |
| `src/quest-guia.js` | guia do primeiro dia e estafermo |
| `src/quest-itens.js`, `src/quest-talentos.js` | tabelas e contas de itens, níveis, encomendas, talentos e runas |
| `src/quest-saque.js` | saque no chão, equipar, forja, experiência |
| `src/quest-guardar.js` | salvamento automático |
| `src/audio.js`, `src/audio-musica.js` | som procedural e música que muda com o que se passa |
| `index.html` | HUD, bússola, conversas, ecrãs, ciclo de quadros |

## Verificado
Chromium sem GPU, com a mesma versão do Three.js servida localmente. Zero erros e avisos na consola em todas as execuções da Build 4. Os testes estão em `jogo-web-testes/`, nos ficheiros do projeto.
- **Cinco dias seguidos** até à vitória, com o relógio acelerado, a porta mantida e o número de pessoas posto em 18 pelo teste. Prova que os dias, as noites e o fim se encadeiam; não prova que uma pessoa ganhe.
- **Estrada:** os sete acontecimentos jogados até ao fim, com loja, bênção, duelo e procissão cumprida e falhada. Nem todas as escolhas das conversas foram experimentadas.
- **Cripta:** os três andares, o Bispo e a saída, com a página fechada e reaberta a meio dos andares 1 e 2.
- **Partidas antigas:** quatro momentos salvos na build 3 (dia, noite, livro, campo) abriram e continuaram.
- **Guia:** os dez passos com os botões do ecrã. **Toque a 772 × 257:** todos os ecrãs, ida e volta, no ciclo verdadeiro do jogo.
- **Combate:** as 20 criaturas durante 70 s cada. Um jogador automático razoável ganha as lutas dos níveis 1 a 6 quase sempre e tem dificuldade com o Alcaide, o Fundidor e o Rei.
- **Peso:** 165 a 280 chamadas de desenho e 250 a 480 mil triângulos na qualidade alta; menos de metade na baixa.
- **Som:** 50 s gravados: volume médio de -15 LUFS e pico de -0,5 dB, sem cortes.

## Por verificar
- Fluidez num telemóvel real. A qualidade automática baixa sozinha se faltar velocidade.
- O salvamento na conta dentro do claude.ai verdadeiro, no iPhone.
- O som ouvido por uma pessoa, e um comando físico.
- Dificuldade com jogadores humanos. Ajusta-se em `N` (`src/core.js`), em `NOITES` e em `src/quest-itens.js`.
- Partidas inteiras com jogador automático sem ajudas: feitas na build 3, ainda não na Build 4.
