# Estado: A Calçada dos Afogados (jogo web)

Atualizado em 2026-12-26, Build 9: combate com aprumo, dons por região, masmorras secretas, acasos, tempo vivo, som por matéria e interface nova; depois dela, mais cinco cidades a defender em sequência no mapa, cada uma com a sua escola, e equipamento por terra; por fim o mundo de 6 × 6 km com 33 lugares novos e dez artes. Jogável do princípio ao fim. Jogo original: não usa modelos, código, nomes nem história do jogo Godot deste repositório, que ficou intacto (`.gdignore` faz o Godot ignorar esta pasta). Todo o 3D e todo o som são gerados em código.

Esta versão usa dois vídeos indicados pelo William só como referência de nível visual (luz de fim de tarde, figuras detalhadas, cavalo, escolha de personagem). Só foi possível ver o título, a capa e três imagens de cada um: o YouTube exige início de sessão para o resto. Não há cenário, missões, armas nem nomes de faroeste.

## Correr
    cd jogo_web && python3 -m http.server 8000
Abrir `http://localhost:8000`. Sem build nem backend. O Three.js 0.180.0 vem do CDN jsDelivr.

## O jogo
Mundo aberto de 6 × 6 km em volta da Portagem, uma cidade murada à beira de um paul, com serras, gargantas e estradas em vala. São sete dias e sete noites. O objetivo é chegar à última manhã com 24 pessoas; devolver os três badalos da Sé dá o melhor final.

0. **Sentinela:** Brites (recupera o fôlego depressa; Varrimento), Fernão (bate mais forte, é lento; Abalo), Mécia (corre mais, é frágil; Estocada) e Frei Gaspar (a lanterna trava os afogados, leva mais turfa; Clarão).
1. **Guia do primeiro dia:** dez passos no terreiro, com o estafermo. O relógio espera até 210 s. Pode saltar-se, e desliga-se nas definições.
2. **Dia (480 s):** explorar a pé ou a cavalo. 73 lugares com guardas, arcas, ferro, ervas e gente perdida.
3. **Estrada:** cinco a sete acontecimentos por dia, em sítios novos: carroça atacada, mercador, duelo com o Cavaleiro sem Senhor, altar com bênçãos, terra remexida, procissão dos mortos e alguém ferido.
4. **Fogueiras de vigia:** acendem-se com turfa. Mostram o mapa à volta, são o sítio onde se acorda depois de cair e permitem viajar.
5. **Cripta da Sé:** três andares sorteados a cada descida, uma vez por dia, com o relógio parado. Velas para abrir a descida, espigões, arcas e o Bispo Emparedado.
6. **Senhores:** Abade Sem Rosto, Mãe do Breu e Alcaide Afogado guardam os badalos; a Viúva Branca, o Fundidor e o Rei Debaixo são opcionais e mais fortes. Cada um larga uma relíquia só dele.
7. **Cidade:** cerca de 50 casas, praça, Sé, Paço e cemitério. Ferreira, boticária, deão, taberneiro e mercador.
8. **Entardecer (55 s):** voltar e acender os fogos da calçada. Guarda-se aqui: perder a noite não custa o dia.
9. **Noite (200 s):** os afogados só sobem à calçada onde está escuro. Até três caravanas para observar, chamar ou recusar. Grade, porteiro e porta do abrigo.
10. **Livro da manhã:** consequências e uma melhoria à escolha.
11. **Fim:** vitória com 24 ou mais pessoas, com ou sem os três sinos; depois pode continuar-se a vigília, cada vez mais dura. Derrota se a Sentinela cair de noite, se o abrigo ficar vazio ou se restarem menos de 24.

Cair de dia não acaba a partida: acorda-se na última fogueira, com menos tempo.

## Combate
- **Série de três golpes**, golpe no ar (2,2 vezes mais) e **golpe carregado** (manter Golpe).
- **Defender** gasta fôlego; no último instante **apara** e abre a besta ao contragolpe. As ondas no chão não se defendem: saltam-se.
- **Mira presa** numa besta, esquiva, empurrão e habilidade própria.
- **Fogo, gelo e veneno:** enchem uma medida até pegarem, na besta ou na Sentinela. Vêm de runas, gravadas na arma pela ferreira.
- **19 espécies**, cada uma com uma manha só dela, e 13 chefes com poderes próprios.
- **Cada arma e cada Sentinela** tem mecânica, rasto e som seus.
- **Dificuldades:** Peregrino, Sentinela e Mártir. Mudam vida e dano das bestas e a experiência; podem trocar-se a meio.

## Terras fechadas, histórias e obras (Build 5)
- **Nove terras fechadas** por um véu de bruma. Cada uma pede coisas diferentes: nível, sinos na Sé, uma fogueira acesa, a carta do mago ou uma história acabada. O mapa diz o que falta. Regras em `src/quest-terras.js`.
- **Cinco histórias por região**, com escolhas que ficam: a princesa e a serpe, o mago da floresta azul, a legião das papoilas, os moinhos e o Carvalho-Rei. Vêem-se em Mochila > Histórias.
- **Obras da cidade** com o Mestre Bento: quartel, estacas, catapulta, azeite e enfermaria. De início só a Sentinela defende a porta. Quanto mais forte a cidade, mais bestas vêm (5 % por nível de obra).
- **Aliados:** soldados, legionários e a serpe defendem à noite conforme o que se fez.
- **Mapa** desenhado como pergaminho: construções, perigos, bruma nas terras fechadas.
- **Interface** de livro de horas: velino, couro, cercaduras, ícones e escudos feitos em código.

## A Jornada da Vela (Build 6)
Pedido do William de 26/12, 04:00: juntar escola de magia e jornada épica, só como referência. História, nomes, feitiços e lugares são próprios.
- **Nove capítulos**, do poço da praça ao Coro Submerso (`src/quest-jornada.js`). Seguem-se em Mochila > Histórias, na bússola e no mapa.
- **Casa do Fundo:** escola debaixo do mar, com quatro mestres-fantasma e uma aula jogável por sala (`src/quest-escola.js`, `src/world-escola.js`). Desce-se pelo poço, só de dia; o relógio para lá dentro.
- **Oito feitiços** (`src/entities-feiticos.js`): Centelha, Estilha, Maré e Véu aprendem-se nas aulas; Roda de Brasa, Chão de Vidro, Sorvedouro e Lua Cheia pedem nível e moedas.
- **Companheiros:** Iria, Bastião e Nuno. Dois viajam e lutam com a Sentinela, também de noite; o outro espera junto ao poço (`src/entities-companhia.js`).
- **Exame:** três vagas no salão e o Examinador. **Chefe final:** Ausenda, que a meio da luta só volta a ser vulnerável depois de tocados os três sinos do coro. Vencê-la enfraquece os afogados da noite.
- **Cenas filmadas** com legendas e botão Saltar: abertura, descida, coro e final (`src/core-filme.js`).
- Cair lá dentro é como cair de dia: acorda-se na última fogueira e pode voltar-se.
- **Testado (Chromium sem GPU, zero erros):** jornada completa, gravar e reabrir dentro da escola, partidas das builds 3 a 5, quatro tamanhos de ecrã, três entradas e saídas sem memória acumulada, luta final com um robô nos níveis 4, 8 e 12. Falta a prova num iPhone real.

## Nível profissional (Build 9)
- **Aprumo:** cada pancada abala a besta (fio dourado por baixo da vida). Cheio o aprumo, ela verga e aceita o golpe de misericórdia. Empurrar ou golpear com força atira ao ar; elementos seguidos reagem entre si. Os senhores resistem mais de cada vez que vergam.
- **Fulgor e dons:** lutar enche três gemas; os dons gastam-nas. São onze, um por terra: Passo de Névoa (Paul), Jardim de Lumes, Juramento dos Reis, Sopro da Serpe, Salto da Fornalha, Toque de Avançar, Muralha de Gelo, Outro de Mim, O Minuto Parado, Raízes do Rei e, ao vencer uma noite em Penhalta, o Raio da Penha.
- **Roda de poderes:** manter o botão das duas setas (ou N) e puxar para o feitiço ou o dom.
- **Fundos:** dez masmorras secretas, uma por região. Lumes baixos puxam para a boca. Cada uma tem enigma (sinos, taças, lajes ou espelhos), espigões, parede falsa, três arcas, guardião próprio e a fonte que dá o dom. Só se desce de dia; o relógio para. Cair lá dentro devolve à cidade.
- **Acasos:** estrela caída, fenda, invasor, fogo-fátuo e ecos do passado, sorteados longe da cidade.
- **Livro Afogado:** 24 folhas em quatro cadernos, espalhadas pelos acasos e fundos (Mochila, Histórias).
- **Tempo:** doze tempos, cada um com efeito nas regras; vento que dobra a relva, trovoada com raio anunciado.
- **Som:** pancadas, passos e metais modelados por matéria (`src/audio-materia.js`), sem ficheiros.
- **Interface:** `src/core-hud.css` por cima da iluminura; em luta recolhe-se o que não serve.
- **Ensaio:** Definições, "Ensaiar poderes e masmorras": nível 12, todos os dons, à porta de um fundo. Não mexe na partida guardada; sai-se pela Pausa.

## Checklist técnica (26/12, 14:17)
Pedido do William, com cinco skills em `.claude/skills/` (`game-vfx`, `sound-effects`, `vulk-design-system`, `vulk-tailwind`, `vulk-gsap`; versões em `skills-lock.json`).
- **Já existia**: passo fixo com `deltaTime` limitado a 0,1 s, fases da partida, ecrã adaptável, entrada única (teclado, rato, toque, comando), simulação separada do desenho, reserva de inimigos e partículas, paragem de impacto, clarão no golpe, sons sintetizados com variação.
- **Novo**: `src/core-anima.js` (GSAP 3.15.1 por CDN: ecrãs, contadores, avisos, botões; sem GSAP ou com movimento reduzido o jogo funciona igual), `src/core-depura.js` (constante `DEBUG`, Definições ou `?debug`: fps, custo, entidades e volumes de acerto), `src/quest-recordes.js` (recorde em `localStorage`, `calcada-recorde`; os ensaios não contam), tremor da câmara no sentido do golpe (`Camara.golpe`), som ligado ou desligado guardado nas definições, margem menor nos choques dos inimigos contra a Sentinela.
- **Tailwind não entra no jogo**: sem etapa de build compilaria o CSS no telemóvel. As regras das skills aplicam-se a `src/core-hud.css`.

## Cidades em sequência (26/12, 15:04 e 15:11)
Ao vencer a sétima noite (`P.livre`) começam as outras cinco cidades, todas no mapa do mundo aberto, dentro da sua região. Vencer a última noite de uma abre as terras seguintes, marca a próxima no mapa e deixa a anterior em paz. Chega-se a pé ou a cavalo pela estrada, pelo portão sul; o estafeta Lopo, na praça da Portagem, e o mapa também levam lá.

| Ordem | Cidade | Região | Hoste | Noites | Chefe |
|---|---|---|---|---|---|
| 1 | Penhalta | Cumes Brancos | Hoste da Ferrugem | 5 | O Marechal da Ferrugem |
| 2 | Rubral | Campos de Papoila | Legião das Papoilas | 3 | A Legada Sem Ordens |
| 3 | Vidral | Floresta Azul | os Adormecidos | 3 | O Que Sonha de Pé |
| 4 | Altalua | Colinas da Lua | a Matilha | 4 | A Dama do Minguante |
| 5 | Carvalhosa | Terras do Carvalho-Rei | todas | 5 | O Rei Enxertado |

- **Assentamento (15:38, pedido dele):** nada fica no ar. `Obra.chao` (`world-oficina.js`) faz descer ao terreno a base de tudo o que assenta numa encosta, nas cidades e nos 40 lugares. As muralhas entram na rocha dos dois lados, com torre no canto, e uma serra fecha cada vale a norte (`vale` em `core-mapa.js`). Árvores não nascem na escarpa. A rocha perdeu as manchas pretas, e as linhas escuras no ecrã eram um erro da oclusão ambiente (`world-lente.js`).
- **Escolas:** o poço de cada cidade desce para a sua escola de lume, com pedra, luz e mestres próprios. Ensinam os feitiços e o "apuro" da casa: mais 16 % de dano e menos 5 % de recarga por arte, para sempre.
- **Equipamento por terra:** cada peça guarda a terra de onde veio. Numa terra mais avançada perde 12 % por terra de diferença, até 45 % (dano nas armas, vida e defesa nas armaduras). Resolve-se com peças da terra nova ou temperando as antigas na cidade, com ferro e moedas. A Mochila mostra a perda em cada peça.
- **Ensaio:** Definições, "Ensaiar uma cidade": qualquer das cinco, sem mexer na partida guardada.
- **Checklist técnico:** Definições, "Checklist técnico": lista com valores lidos do jogo e botão para ver as caixas de acerto.
- **Partidas antigas:** quem já tinha vencido Penhalta passa para Rubral; quem estava a meio continua na mesma noite.

Verificado em Chromium sem GPU, zero erros na consola: caminho a pé da estrada até dentro das cinco cidades e de volta, a noite final de cada uma e o avanço para a seguinte, as cinco escolas, partidas da Build 9 a abrir nesta, mapa, Mochila e Definições a 844 × 390, 772 × 257 e 390 × 844. Corrigido: a noite do chefe acabava no instante em que ele aparecia, se o campo estivesse vazio. Um robô vence Legada, Sonhador e Dama em cerca de 70 s de luta, perde por pouco com o Rei Enxertado e perde com o Marechal.

## Penhalta
- **Regra:** cinco noites contra a Hoste da Ferrugem. Três entradas para defender e o farol no centro. Perde-se se o farol se apagar ou se a Sentinela cair; a noite recomeça ao entardecer, um pouco mais branda por cada queda seguida (até três). Depois da quinta, vigílias sem fim, com chefe de três em três.
- **Dia (170 s):** quatro patrulhas, arcas nas ruínas e madeira no campo. A castelã Aldonça troca tábuas e ferro por balistas, caldeirão de breu, estacas, sino de gelo e guarda (dois níveis cada). As portas reparam-se com tábuas.
- **Noites:** A vanguarda; Os que cavam; Ferro e corda; Chuva de pedra; O Marechal. Ao fim de cada noite o sol queima quem sobrar, por isso nenhuma fica presa.
- **Nível dos inimigos:** `nv` em `quest-marca.js`: cresce com o nível da Sentinela e com a noite.

| Inimigo | Ataque novo | Resposta |
|---|---|---|
| Ferrugento | varre em leque com a alabarda | entrar por dentro ou esquivar para trás |
| Escalador | trepa a muralha e salta de lá | apanhá-lo a trepar |
| Sapador | cava por baixo do campo e deixa um barril aceso à porta | empurrar ou apagar antes do fim do pavio |
| Tambor | o rufo dá casca de ferro aos outros | calar o tambor primeiro |
| Carneiro | carrega a direito e parte portas | desviar no fim; contra pedra fica tonto |
| Trabuco | atira pedras em arco às portas | ir lá acima |
| Arpoeiro | prende e puxa com a corrente | esquivar ou cortar a corrente |
| O Porta-Torre | traz a torre às costas, pisa, varre com o tronco e atira pedras | pela frente trava tudo; dar a volta e bater-lhe nos calcanhares |
| O Marechal da Ferrugem | âncora em roda, íman, chuva de lâminas, três fases | sair do círculo antes de rebentar |

Verificado em Chromium sem GPU, zero erros na consola: as cinco noites simuladas até ao fim, a sexta, a derrota pelo farol, a viagem pelo estafeta, guardar e reabrir de dia e a meio da noite, o ensaio sem tocar na partida, partidas antigas, a campanha da escola, e o HUD a 772 × 257, 844 × 390 e 390 × 844. Peso: cerca de 180 a 210 mil triângulos, como a cidade. Um robô de nível 12 ganha cerca de metade das noites 2 a 4 e todas as que fez com as defesas melhoradas na terceira, mas perdeu sempre com o Marechal; a dificuldade com pessoas está por medir.

## Personagens (Build 7)
Pedido do William (26/12, 04:53): os modelos estavam simples e feios ao lado do resto do jogo; 52 imagens só como referência, nada copiado.
- **Cabeça esculpida por medidas** (`src/entities-rostos.js`): crânio, nariz, lábios, orelhas, barba e pescoço contínuo; olhos, sobrancelhas e lábios pintados no shader. Feições diferentes por pessoa, por sexo e por idade.
- **Alfaiataria e armaria** (`src/entities-trajes.js`): túnicas, saias, tabardos, capelinas, malha, couraças de lâminas, manguitos, grevas, cintos, peles e joias, cortados sobre as medidas de cada corpo. Padrões no shader: malha, bordado, brocado, gravado, losango, escama, pelagem.
- **Elmos, coroas, chapéus e toucados** (`src/entities-chapeus.js`) e **guarda-roupa** de cada um (`src/entities-guarda-roupa.js`: `TRAJES` para gente e companheiros, `HORDA` para inimigos e chefes).
- As armaduras e elmos da mochila mudam mesmo o corpo da Sentinela, com quatro qualidades de cada.
- **Versões ao longe** (`src/entities-molde.js`): cada pano simplifica-se sozinho, por isso uma camada já não fura a de cima.
- Corrigido: normais nulas e potências de números negativos no shader davam pontos pretos com clarão branco em alguns habitantes.
- Medido contra a Build 6: memória viva do JavaScript 69 contra 67 MB; pico do navegador 664 contra 612 MB; entre 159 e 283 mil triângulos por cena, contra 134 a 314 mil. Um corpo novo demora em média 15 ms a preparar neste computador.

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

## Otimização (26/12, depois da Build 5)
- **Mundo gerado ao chegar perto:** cidade e lugares guardam só a planta e as colisões; a pedra é erguida quando a Sentinela se aproxima e desfeita ao longe (`src/world-cidade.js`, `src/world-terras.js`).
- **Terreno, floresta e relva na placa gráfica:** grelhas em instâncias, três versões por árvore, relva por casas (`src/world-terra.js`).
- **Corpos moldados em segundo plano** (Worker, com recurso a fatias de tempo), com três versões por distância (`src/entities-molde.js`, `src/entities-escultor.js`).
- **Qualidade que se ajusta sozinha** à fluidez medida (`src/core-fluidez.js`): no toque, quando os 60 não aguentam, prende em 30 certas, baixa a resolução se for preciso e volta a subir depois.
- **Modo de gravação** (Pausa e Definições, Imagem): metade dos quadros e qualidade leve, para sobrar placa ao gravador de ecrã.
- **Chuva gota a gota** em estéreo (`chuva` em `src/audio-materia.js`): cortina ao longe e gotas de folha, terra e poça. Só é calculada quando chove.
- Memória numa volta pelos cenários, no Chromium: pico de 844–963 MB para 537 MB. Viagens: pior travagem de 920 ms para 44 ms.
- **Recarregar sozinho:** a causa provável é o iPhone fechar a página por memória; não foi possível confirmar num iPhone real. Se a placa gráfica se perder, o jogo salva e reabre.
- **Bestas dentro da pedra:** a carpideira fugia para trás da parede e a sala nunca ficava limpa. Os saltos exigem agora caminho livre e `Cripta.segura` impede qualquer besta de sair do chão. O vulto leva sempre algum dano.

## Estilo e correções (26/12, 03:28 e 03:35)
- **Imagem:** sem contorno preto, sem hachura e sem luz em degraus. Nitidez na lente, contraste que guarda a cor, exposição limitada e fogos menos fortes. Pedra, terra e madeira com relevo no sombreado.
- **Mundo:** copas com folhas e agulhas recortadas, retratos planos ao longe, montanhas com luz lateral. A névoa só começa muito longe.
- **Acolhidos:** aquecem-se, andam pelas ruas entre nove sítios, trabalham, conversam e dão um presente pequeno por dia. À noite recolhem-se ao albergue.
- **Ecrã:** o livro da manhã tem sempre uma escolha para continuar; HUD ao alto e deitado.
- **Testado (Chromium sem GPU, zero erros):** cinco dias com a masmorra, duas noites, partidas das builds 3 a 5, seis acontecimentos da estrada, bestas presas à masmorra, quatro tamanhos de ecrã, 240 s de vida dos acolhidos. Pico de memória no teste de viagem: 582 MB.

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
| Habilidade da sentinela | F | botão com a cor da Sentinela | RB |
| Lançar feitiço / trocar de feitiço | Z / N | estrela / setas, depois da primeira aula | cruz esquerda / direita, sem caravana à espera |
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
| `src/core-iluminura.js`, `src/core-iluminura.css` | aspeto da interface: ícones, texturas, cercaduras |
| `src/world.js` | luz, céu, água, fogos, calçada, paletas |
| `src/world-lente.js` | lente HDR: brilho, raios, foco, cor, grão |
| `src/world-clima.js` | nuvens, chuva, neve, trovoada, bruma, cinza |
| `src/world-efeitos.js` | ondas, rastos, marcas no chão, raios |
| `src/world-sinais.js` | o que se vê quando cada coisa acontece |
| `src/world-terra.js` | terreno, erva, árvores, desenho do mapa |
| `src/world-cidade.js`, `src/world-lugares.js` | cidade e construções dos lugares |
| `src/world-terras.js` | construções das terras novas, véus e portais |
| `src/world-carta.js` | desenho do mapa em pergaminho |
| `src/core-rios.js`, `src/core-rios-fixos.js`, `src/world-rios.js` | rios, vaus e pontes |
| `src/core-trilhos.js` | carreiros até às estruturas |
| `src/world-flora.js`, `src/world-soltos.js` | árvores de cada terra; objetos que empurram e partem |
| `src/world-ceu.js`, `src/quest-ceu.js` | Contrapeso, a vila das Ilhas Suspensas |
| `src/world-colegios.js`, `src/core-colegios.js`, `src/world-campos.js`, `src/quest-colegios.js` | escolas das cidades e colégios de campo |
| `src/player-armas.js` | a segunda arma |
| `src/entities-barda.js`, `src/entities-lobo.js`, `src/core-toca.js`, `src/world-toca.js`, `src/quest-loba.js` | bardas, a loba e a toca |
| `src/world-escola.js` | a Casa do Fundo e o Coro Submerso |
| `src/core-filme.js` | cenas filmadas, legendas e abertura |
| `src/world-cripta.js` | planta sorteada e construção da cripta |
| `src/world-oficina.js` | peças e materiais |
| `src/player.js` | sentinelas, combate, cavalo, interações, câmara |
| `src/player-mochila.js`, `src/player-carta.js` | ecrãs da mochila e do mapa |
| `src/entities.js` | figuras, caravanas, vizinhos, guarnição |
| `src/entities-bestas.js`, `src/entities-magia.js` | bestas e IA; projéteis, poderes e estados |
| `src/entities-especies.js`, `src/entities-zonas.js` | a manha de cada espécie; zonas no chão |
| `src/entities-rostos.js`, `src/entities-trajes.js`, `src/entities-chapeus.js`, `src/entities-guarda-roupa.js` | rostos, roupa, armaduras, elmos e quem veste o quê |
| `src/entities-escultor.js`, `src/entities-corpo.js`, `src/entities-feras.js` | malhas de corpos, cabelos e feras |
| `src/entities-acolhidos.js` | vida de quem foi acolhido: tarefas, conversa, recolher à noite |
| `src/entities-feiticos.js`, `src/entities-companhia.js` | feitiços; companheiros de viagem |
| `src/entities-tropa.js` | soldados, catapultas e aliados da noite |
| `src/player-oficio.js` | mecânica própria de cada Sentinela e arma |
| `src/entities-armas.js` | modelos de armas, armaduras, elmos e amuletos |
| `src/player-duelo.js` | aprumo, misericórdia, reações entre elementos, Fulgor |
| `src/quest-dons.js` | os onze dons |
| `src/core-roda.js` | roda de poderes |
| `src/world-fundos.js`, `src/quest-fundos.js` | masmorras secretas: planta e regras |
| `src/quest-acasos.js`, `src/quest-livro.js` | acasos, ecos, invasores e as 24 folhas |
| `src/quest-ares.js` | o que cada tempo muda nas regras |
| `src/world-rastos.js` | marcas que ficam no chão |
| `src/audio-materia.js` | sons por matéria |
| `src/core-hud.css` | interface em jogo e menus |
| `src/quest.js` | dias e noites, ondas, grade, caravanas, livro, fins |
| `src/quest-ermo.js` | mundo aberto: guardas, fogueiras, arcas, ofícios, sinos, viagem |
| `src/quest-terras.js`, `src/quest-obras.js`, `src/quest-cronicas.js` | terras fechadas; obras; histórias |
| `src/quest-caminho.js` | acontecimentos da estrada e lojas |
| `src/quest-cripta.js` | a descida à cripta |
| `src/quest-escola.js`, `src/quest-jornada.js` | mestres, aulas, exame e chefe final; capítulos e cenas |
| `src/quest-marca.js`, `src/entities-hoste.js`, `src/world-marca.js` | Penhalta: regras e defesas; a Hoste da Ferrugem; a fortaleza |
| `src/quest-guia.js` | guia do primeiro dia e estafermo |
| `src/quest-itens.js`, `src/quest-talentos.js` | tabelas e contas de itens, níveis, encomendas, talentos e runas |
| `src/quest-saque.js` | saque no chão, equipar, forja, experiência |
| `src/quest-guardar.js` | salvamento automático |
| `src/audio.js`, `src/audio-musica.js` | som procedural e música que muda com o que se passa |
| `src/world-arcano.js`, `src/entities-gestos.js` | motor de efeitos; poses-chave do combate |
| `src/core-app.js`, `sw.js`, `manifest.json`, `app/` | o jogo como aplicativo |
| `index.html` | HUD, bússola, conversas, ecrãs, ciclo de quadros |

## Verificado (Build 5)
Chromium sem GPU, com a mesma versão do Three.js servida localmente. Zero erros e avisos na consola nas execuções abaixo.
- **Terras:** as nove travam quem chega e os 40 lugares têm caminho a pé quando estão abertas (contas só com o relevo).
- **Histórias:** as cinco jogadas do princípio ao fim, a da princesa e a do mago com as duas escolhas. O teste salta de sítio em sítio, não anda a distância.
- **Noites:** 1, 4, 6 e 7 até ao fim, com e sem guarda, com a Sentinela imortal e parada. Queda com enfermaria, derrota, vitória e vigília livre.
- **Estrada:** os sete acontecimentos.
- **Partidas antigas:** salvas nas builds 3 e 4, abriram e continuaram.
- **Ecrãs** a 772 × 257 com toque e a 1280 × 720.
- **Peso:** 130 a 225 chamadas de desenho e 0,5 a 1,3 milhões de triângulos na qualidade alta; 95 a 125 e 0,2 a 0,7 milhões na baixa.

## Verificado (Build 9)
Zero erros na consola em todas as execuções.
- Os dez fundos vencidos pelas próprias sugestões do jogo: enigma, parede, arcas, guardião, fonte, saída, gravar e reabrir lá dentro, cair lá dentro. O teste salta de peça em peça e mata as bestas com um comando.
- Onze dons, cinco acasos, oito tempos, roda e golpe carregado com toque simulado.
- Escola completa, ciclo de Penhalta com gravação, partidas da Build 3 em quatro fases.
- Peso: 137 a 180 mil triângulos nos cinco fundos medidos, 165 a 289 mil no mundo; quatro entradas seguidas em Penhalta sem crescer.
- Robô sem batota contra Ausenda: vence 7 de 8, em cerca de 40 s, com companheiros. Contra o Marechal perde ainda, com 36 % de vida por tirar.

## Efeitos e combate novos (26/12, 16:15)
Pedido: efeitos refeitos do zero e animações de combate melhores, com Hogwarts Legacy e Elden Ring só como referência.
- **Motor de efeitos** (`src/world-arcano.js`): uma malha de quadros com onze desenhos próprios (chama, jorro, selo com runas, vórtice, raio, coluna, nuvem...), fitas atrás de tudo o que voa, rasto largo das lâminas, paredes de choque, cristais e ar a tremer (desligado com movimento reduzido). Tudo criado no arranque. A luz é dobrada antes de sair, para não estourar.
- **Feitiços:** a luz junta-se na mão, abre-se um selo no chão e outro à frente, e cada arte tem o seu gesto. Os oito têm coreografia nova.
- **Esgrima** (`src/entities-gestos.js`): poses-chave com preparação, descarga, seguimento e recomposição. Golpes por família de arma (leve, pesada, de haste, cajado), pulso articulado, golpe carregado, golpe final e esquiva em cambalhota (0,48 s, 0,38 s sem dano, a mesma distância).
- **Bestas com ferro na mão:** cinco golpes que variam (quatro nos chefes), com a pancada no mesmo instante de antes e rasto da arma.
- **Verificado** (Chromium sem GPU, zero erros do jogo na consola): os oito feitiços, os onze dons, seis armas, golpe final, esquiva, a escola completa, Ausenda e o Marechal vencidos 4 em 4 pelo robô, uma noite de Rubral simulada até ao fim (o robô cai, com meia vida por tirar ao chefe), partidas antigas, ensaio, HUD a 772 × 257 e 844 × 390. 57 a 148 chamadas de desenho nas cenas medidas.

## Aplicativo (26/12, 16:25)
Pedido: jogar fora do Claude, em tela cheia, como um aplicativo.
- **Aplicativo web instalável:** `manifest.json`, ícones em `app/`, `sw.js` (o jogo inteiro guardado no aparelho, abre sem internet) e `src/core-app.js` (botão Instalar com os passos de cada aparelho, tela cheia ao começar onde o navegador deixa, tela que não se apaga, botão "Atualizar o jogo" quando há versão nova). Nada disto corre dentro do artefacto do Claude.
- **Depois de mudar qualquer peça do jogo:** `python3 app/selar.py`, senão quem instalou fica na versão antiga. `--ver` confirma.
- **Partida:** a do Claude não passa sozinha. Definições, "Levar a partida para outro aparelho": copiar o código num lado e trazer no outro.
- **Casa:** GitHub Pages do próprio repositório (ligado pelo dono em Settings, Pages, neste ramo; publicado às 16:37). Endereço: https://lkonk.github.io/Game-/jogo_web/
- **Verificado** (Chromium, toque simulado): guarda 86 peças, abre e joga sem rede, anuncia e aplica versão nova, código de partida entre dois navegadores, 772 × 257, 844 × 390 e 390 × 844, zero erros. **Por verificar:** no iPhone e no endereço verdadeiro.

## Armas fixas, cavalo e telemóveis (26/12, noite)
Pedido: uma arma fixa e um jogo próprio por personagem, o cavaleiro preso à sela, e desempenho afinado do telemóvel mais fraco ao mais potente.
- **Arma fixa:** Brites alabarda, Fernão martelo, Mécia lança, Frei Gaspar cajado (`INICIAIS`, `paraMao`, `FEITIOS` em `quest-itens.js`). O saque sai sempre da arma de quem joga, em feitio leve, longo ou pesado. As armas de partidas antigas são refeitas para a mão certa, com o mesmo nível, raridade e reforço, e há um aviso.
- **Jogo próprio** (`player-oficio.js`): Brites guarda distância, marca e devolve a estocada ao aparar. Fernão não é interrompido enquanto bate, abre escudos ao terceiro golpe e avança com o ombro. Mécia acelera a cada golpe seguido, esquiva-se duas vezes, arremessa a lança e mergulha do ar. Gaspar atira chamas guiadas de longe e abre um círculo que queima as bestas e o cura.
- **Cavalo:** a anca do cavaleiro segue a matriz verdadeira da sela (`Montada.senta`). Laços e garras desmontam primeiro; antes separavam os dois. O passageiro usa a mesma conta.
- **Aparelhos** (`core-aparelho.js`): cinco classes pela placa gráfica e pela memória, cada uma com início, teto e cadência. Qualidade nova "mínima". O degrau que resultou fica guardado. Ecrãs de 90, 120 e 144 Hz tratados. Se o sistema fechar a página a meio do jogo, volta um degrau abaixo e não passa daí durante três dias.

| Classe | Exemplos | Começa |
|---|---|---|
| muito simples | PowerVR GE8320, Adreno 506 | mínima, 30 quadros |
| de entrada | Moto G06 e G15 (Mali-G52), Adreno 610 | mínima, 30 quadros |
| intermédio | Galaxy A07, A16 e A17 (Mali-G57), Adreno 619 | baixa, 30 quadros |
| forte | iPhone 12, Adreno 650 e 720, Mali-G615 | média, 60 quadros |
| topo | Adreno 750 e 830, Immortalis, Xclipse 940 | média nítida, 60 quadros, pode subir à alta |

- **Verificado** (Chromium, sem telemóvel): desvio da anca à sela 0,000 m parado, a trote, a galope, em curva, a golpear, a saltar e a empinar; golpes, carregado, esquiva e aparo dos quatro heróis; 300 saques por herói; partida antiga convertida; 23 placas; ecrãs de 30 a 144 Hz; recuperação depois de uma queda; menu em nove tamanhos; zero erros. **Por verificar:** em Androids verdadeiros, o equilíbrio entre os quatro heróis com pessoas, e o passageiro na garupa.

## Mundo de 6 × 6 km e dez artes (26/12, 17:31)
Pedido do William: "Especificação Mestre Completa", numa só entrega. As 33 imagens de lugares são só referência livre.

- **Mundo:** os 2 km do meio não mudaram; à volta há 13 terras novas (`core-longe.js`) e 33 lugares, LOC_041 a LOC_073, em quatro camadas (`world-longe.js`). De longe são silhuetas; o detalhe entra por setores ao chegar. `jogo.artes.catalogo()` devolve cada lugar com todos os campos pedidos. O que é da partida (`p.ermo`, `p.artes`) está separado do que é geometria.
- **Sítios fechados:** criptas, masmorras, escola e coro passaram para x > 7400. `muda()` em `quest-guardar.js` converte partidas antigas; as novas levam `w: 6`.
- **Artes (`quest-artes.js`):** Singularidade, Olhar, Gravidade, Sentença, Leviatã, Juramento da Ponte, Cálice, Aegis, Muralha de Inverno e Salto do Arquipélago (a cavalo, Galope Fantasma). Ganham-se por guardião (3), altar purificado (3), relíquias (3) ou ciclo da Geada (1). Na terra de origem ressoam: mais 30 % de força, menos 30 % de recarga. As barreiras só travam bestas e tiros. Peças em reserva fixa (`Reserva`).
- **Mapa (`player-carta.js`):** cursor fixo ao centro, encaixe na fogueira mais próxima (58 px), cartão com Teleportar e Cancelar; não confirma durante o arraste. `jogo.viajar` fecha a cortina, espera chão e colisão do destino e só depois devolve câmara e combate.
- **Área de ensaio:** `jogo.isTrainingArea`. Tudo aberto pelo contexto, nada escrito na partida.
- **Avisos (`core-avisos.js`):** uma fila só, por prioridade, um de cada vez.
- **Tetos (`core-fluidez.js`):** partículas por quadro, bestas com sombra e bestas por lugar baixam aos poucos quando falta velocidade.
- **Códice:** Crónicas dos Reis, Selo das Fogueiras, Artes & Encantos, em Mochila, Histórias.

Verificado, sem erros na consola: teletransporte 10 em 10 no toque, no rato e no comando; os dez gatilhos na história; ensaio com os 29 poderes e a partida guardada igual (só muda a hora); travessia de 4,8 km a cavalo e viagens nos perfis baixa, média e alta; 5 minutos simulados com lâmina, muralha e singularidade, a pé e a cavalo, sem ninguém preso; partidas antigas abertas no mundo, na cripta, na masmorra e na escola; as cinco cidades; uma noite inteira; ecrãs 772×257, 844×390, 390×844 e 360×800 sem botões sobrepostos. Tudo num navegador sem placa gráfica: a fluidez no telemóvel verdadeiro falta ver.

## Mundo e gráficos novos (26/12, 19:26)
Pedido: usar "Forsaken Realms: Vahrin's Call" como base para a construção do mundo e os gráficos, sem cópia exata. Nada de nomes, símbolos, criaturas ou lugares desse jogo.

- **Luz (`world.js`, `world-clima.js`):** sol dourado mais alto e sombra azulada (`cena.solar`, 0 a 1). O primeiro dia nasce limpo. Nuvens altas e novelos refeitos, sem riscos.
- **Chão:** `CALCETA` em `world-oficina.js` dá pedra irregular com corpo, musgo e poças; usa-se na cidade, em troços das estradas e, pelo material 19, na calçada de fora.
- **Casas (`world-casas.js`):** andares em balanço, taipa ocre, madeira grossa, telhado cedido, floreiras, tabuletas, lanternas, hera e tralha à porta. Materiais 17 (hera) e 18 (reboco).
- **Mato (`world-terra.js`):** tapetes de fetos e folhas largas, mais flores e árvores de copa. As plantas encolhem quando ficam coladas à câmara.
- **Recantos (`core-recantos.js` contas, `world-recantos.js` peças):** 420 postos ao longo das estradas, dezasseis peças (aqueduto, arcada, carvalho oco, torre, casa, campas, queda de água, fogo verde...). 60 têm arca. As arcas ficam no fim da lista, para as partidas antigas não trocarem de arca.
- **Regra:** cada peça gasta os mesmos sorteios quando é só casca (`o.oca`) e quando é verdadeira.

Verificado, sem erros na consola: as 60 arcas ao alcance a pé; saída pela porta ou frente de 94 recantos; travessia de 4,8 km a cavalo na qualidade baixa; duas cidades; uma noite; 772×257, 844×390, 390×844 e 360×800; partidas da versão anterior a abrir. Peso na qualidade baixa: mais 15 a 40 % de triângulos no campo e na praça, e mais nas ruas com muita gente à vista; o carregamento ficou igual (12,8 s contra 12,5 s, sem placa gráfica).

## Chuva presa ao mundo (26/12, 20:17)
Pedido, com gravação do iPhone: a chuva no chão seguia o personagem, "tipo um PNG no chão". Causa: os anéis eram sorteados à volta do herói e andavam com ele.

- Cada gota bate num ponto fixo do mundo e faz uma pequena coroa de água (`#salpicos` em `world-clima.js`). Os anéis só aparecem dentro das poças e do paul (`ONDAS` em `world-oficina.js`).
- Fios de chuva, neve, cinza e pó somam o caminho andado quadro a quadro: mudar o vento já não os arrasta.
- Com chuva, o sol não faz brilho branco nas poças e o cavalo levanta água em vez de pó.
- Verificado: com o herói 1,3 m ao lado e o tempo parado, 97 % dos pontos da chuva ficam no mesmo sítio (o resto é a orla).

## Cavalo, vento e Pedras Cantoras (26/12, 20:31)
Pedido: cavalo com a física e o movimento de Shadow of the Colossus misturados com as mecânicas de Elden Ring (só referência), modelo novo, atmosfera, vento com coisas no ar, desfoque leve a alta velocidade, mais história, feitiços e efeitos.

- **Modelo (`entities-cavalo.js`):** esculpido de raiz; quatro andamentos com os cascos presos ao chão, crina, cauda e rédeas com mola.
- **Vontade (`player-cavalo.js`):** quem monta dá rumo e esporas; o cavalo tem inércia, inclina-se nas curvas, derrapa ao travar, segue a estrada sozinho, desvia-se das árvores e recusa precipícios. Passo 1,9 m/s, trote 4,6, cânter 6,8, galope 12 a 14,5. Salto duplo no ar, corte para cada lado e, mantendo Golpe, a arma arrastada.
- **Vento (`world-vento.js`):** folhas, pétalas, cinza ou neve conforme a terra, fitas nas rajadas, névoa só pelos tornozelos, bandos que levantam voo, borboletas, morcegos e lebres. `brisa.forca` também mexe a câmara.
- **Desfoque (`world-lente.js`):** radial, só nas beiras, a partir de 8,5 m/s; desliga com "Menos movimento".
- **Pedras Cantoras (`quest-cantos.js`):** oito harpas de pedra, sítios em `PEDRAS_CANTORAS` (`core-mapa.js`, que também lhes abre a clareira). Cada uma ensina um canto; os capítulos de "O Coro dos Afogados" correm pela ordem em que se ouvem (`p.artes.canto`). Com os oito, os cantos voltam 25 % mais depressa e os mortos param 1,5 s a ouvir.
- **Cantos:** são artes com `canto: true` e `via: 'pedra'`. As peças estão em `PECAS_CANTO` e usam a mesma `Reserva`.
- **Círculos no chão (`world-arcano.js`, `#assenta`):** deitam-se pela encosta e ficam um nada à frente do terreno, para o relevo não os cortar.
- **Corrigido:** a arma desaparecia a cavalo (juntas com dois valores em falta davam NaN: usar sempre `f.põe`); o tempo parava para leste de x = 1400.

Verificado, sem erros na consola: os oito cantos contra bestas; as oito pedras ao alcance, com cena, mapa, roda e códice; travessia de 4,8 km a cavalo; um minuto a cavalo com barreiras sem ninguém preso; uma noite; duas cidades; partidas da versão anterior abertas no mundo, na cripta e na escola; ecrãs 772×257, 844×390 e 390×844. Peso na qualidade baixa: 155 a 230 mil triângulos (antes 153 a 284 mil).

## Plano Mestre (26/12, 22:08)
Só o que faltava; mapa, teleporte, cidades, heróis, poderes e saves ficaram como estavam.
- **Relevo** (`terrainHeight.js`): fBm, cristas, esporões e terraços, função pura. Máscaras: estradas, água, cidades, lugares, recantos e Pedras Cantoras. Achados e bocas de masmorra têm as posições antigas gravadas em `core-recantos-fixos.js`: não os recalcular.
- **Pedra** (`world-geologia.js`): falésia, esporão, laje, pedregulho e arco. Peças fechadas (`fuste`), nunca folhas soltas. Pivô: base ao centro, ao nível do chão, +y para cima, +z para fora, 1 = 1 m; é o contrato para trocar por .glb.
- **Encosta a pique na diagonal** (`Solidos.limita`): o corpo e o cavalo deslizam pela curva de nível em vez de colar.
- **Chão**: lama, erva, cascalho, pedra em camadas, cinza e neve por inclinação, altitude e região, com sombra de contacto.
- **Luz**: névoa por altura e distância, menos clarão, curva de contraste, contraluz por região (`RIM`).
- **Impacto** (`core-impacto.js`): na paragem o mundo anda a 4 %, câmara e HUD no tempo real. Tremor por ruído contínuo. Comandos guardados 0,36 s durante um gesto. Mira: Livre (de origem), Segue o alvo, Só marca. O corpo estica ao saltar e achata ao pousar.
- **Aprumo do herói**: barra nova; enquanto há, as pancadas empurram menos; ao acabar, verga 0,42 s e volta cheio.
- **HUD**: barras finas, anel de recarga à volta do nível, minimapa (`player-minimapa.js`, 10 vezes por segundo, meia folha em memória), chamada da caravana compacta (só os dois círculos e o texto recebem toque), conversa em página escura.
- **Comando** (`core-comando.js`): Automático, Switch / GameSir, Xbox, PlayStation; zona morta redonda, trocar A com B, vibração, menus pela cruz, símbolos no HUD, guia e mapa.
- **Gestos**: sem zoom, lupa, menu de premir nem seleção; só as caixas de texto os guardam.

QA (Chromium sem placa gráfica): 60 s simulados a pé e a cavalo sem ficar preso; 4,8 km a cavalo sem cair do mundo; uma noite inteira; cidade em ensaio; partida antiga abre; ensaio não toca na partida; 844×390, 772×257 e 390×844 sem botões tapados; comando simulado; 0 erros na consola. Triângulos: até 257 mil na baixa. Por medir em aparelho verdadeiro: imagens por segundo, memória e um GameSir de verdade.

## Artes Maiores (26/12, 23:31)
Seis poderes a partir dos vídeos de referência dele (só o ritmo e a escala, nada copiado): `src/quest-apices.js`.
- Engrenagens do Afogado (nível 2), Selo de Brasa (3), Asas da Maré (4), Sol Enterrado (5), Serpes do Breu (6), O Olho do Fundo (8). Partidas antigas recebem-nos ao abrir, um aviso de cada vez, sem trocar o poder escolhido.
- Véu e clarão dos poderes: `cena.veu` (lente), apaga-se sozinho. Com movimento reduzido não há clarão nem tremor.
- Peças novas entram na reserva das artes (uma de cada). Sem a lente (aparelho muito fraco) não há véu.
- Testar depressa: Definições, ensaio de poderes, botão Poderes.
- Verificado em Chromium sem GPU, ensaio: os seis lançam, 0 erros; roda com 24 artes cabe em 772×257. Por medir: fluidez no iPhone durante o rebentamento.

## Salto: movimento, combate e armas (27/12, 00:00)
- **Passada** (`player-passada.js`): arranque, travagem, meia-volta e inclinação com inércia; o comando responde no mesmo quadro. Constantes em `P`.
- **Golpes**: preparo, impacto e recomposição por peso da arma (`ritmo`), janela em que não se desiste do golpe (`preso`), avanço que fecha a distância (`avanca`), esquiva com impulso.
- **Contra-golpe**: bater logo depois de defender ou aparar. **Laço**: alternar arma e feitiço soma 7 % por elo.
- **Seis linhagens** (`quest-linhagens.js`): Farpada (sangramento), Colossal, Vendaval, Eco, Baluarte, Sede. Cada uma muda a mecânica e a escala. Cabeças de arma em `entities-linhagens.js` (28). Descobrem-se nas peças que caem; reforja-se na mochila (5 ferro, 40 moedas; de graça no ensaio).
- **Sangramento**: medida por baixo da barra da besta; cheia, hemorragia. Senhores resistem (`N.estados.sangue`).
- **Atributos novos** Destreza e Fé; ramos de talento Sangue e Verbo. Partidas antigas abrem com zero nos dois e nada perdem.
- Verificado (Chromium sem GPU): as seis linhagens em Brites e Fernão, partida da versão anterior abre e continua, lutas de nível 1, 3 e 5, 0 erros. Por fazer: tato com pessoas.

## Salto: poderes no mundo, cenas e história (27/12, 01:20)
- **Poderes mexem no mundo**: queimam, abrem fenda, gelam, molham e puxam o que está à volta (`cena.campo.marca`). A singularidade distorce a imagem.
- **Cenas dos poderes** (`core-cena-arte.js`): um a três segundos, salta-se com um toque; em Definições: Completas, Curtas ou Desligadas. Todas as artes maiores vistas em Chromium, 0 erros.
- **O Nome que Falta** (`quest-fio.js`, `core-cenas-fio.js`): Ausenda e a filha, Lia, são o fio do jogo. Uma lembrança por cidade salva, a verdade de Brásia (três escolhas), a corrida na calçada e três finais (`volta`, `lista`, `sino`). O final muda o fecho da partida e o que corre na calçada à noite.
- **Passado de cada herói**: A Hora do Fecho (Brites), o irmão no molde (Fernão), os doze do paul (Mécia), a cova sem nome (Gaspar). Só aparece a do herói escolhido.
- **Missões da cidade**: Quem Abriu a Porta (investigação, pode-se acusar a pessoa errada) e O Comboio do Sal (escolta e cerco).
- **Passos novos** (`quest-lances.js`): escolta, cerco, seguir uma luz, senhor com história, corrida. Quem se escolta pode cair; a história continua com quem sobrou.
- O estado vive em `p.cron` (`i`, `n`, `feito`, `segue`); partidas antigas não precisam de conversão.
- **Corrigido**: a câmara ficava sem posição (tela preta) ao começar uma partida sem passar pelo ensaio, na versão das 00:40. Causa: `CenaArte.sai` sem valor inicial. Testar sempre também pelo botão Começar, e não só pelo ensaio.
- Verificado (Chromium sem GPU): as sete histórias do primeiro ao último passo, partida da versão anterior abre e continua, 0 erros. Por fazer: dificuldade das escoltas com pessoas.

## Mundo novo: geografia, montarias e armas (27/12, 02:22)
Pedido dele: "Pode fazer tudo, tanto o que falta e as coisas novas" (lista de pendências mais 23 imagens, só como referência).
- **Relevo por região** (`core-longe.js`, `terrainHeight.js`): cada bioma tem a sua forma (dunas, mesas e desfiladeiros, colinas, socalcos, colunas, planície gelada). `geo` e `h` de cada um mandam.
- **Rios** (`core-rios.js`, `core-rios-fixos.js`, `world-rios.js`): traçado gravado; o leito escava-se no terreno (`leito`), com praia, margem e vale. Estradas passam por vau (rio estreito) ou ponte (largo ou lava). Aparecem no mapa e no minimapa e têm som próprio (`audio-materia.js`, `ribeira`).
- **Pontes**: 36. A ponta assenta fora do leito (`poePontes`), a margem abre-se à face do tabuleiro e o tabuleiro acaba na ponta. `PASSA.y` é a altura de quem anda: **tem de ser atualizada também a cavalo**, senão atravessa-se a ponte e cai-se.
- **Entroncamentos**: a estrada que nasce noutra começa à altura dela. `Solidos.limita` sobe sozinho um degrau até 0,55 m se o chão a seguir for manso (`lancil`).
- **Trilhos** (`core-trilhos.js`): cada estrutura isolada tem um carreiro até à estrada mais próxima; evita rios, paredes e pontes. Pedra, árvore e mato respeitam `trilhoEm`.
- **Pedra e flora por bioma** (`world-geologia.js`, `world-flora.js`): a rocha só nasce no pé ou na crista de uma parede, nunca numa estrada ou trilho; a erva some em encosta a pique.
- **Objetos soltos** (`world-soltos.js`): pipas, caixotes, sacos, potes e barris de breu empurram-se, rolam e partem-se; o breu arde.
- **O Contrapeso** (`quest-ceu.js`, `world-ceu.js`): história e missão das Ilhas Suspensas, a vila que subiu quando a outra se afundou; sobe-se na barca de pedra do Cais do Céu.
- **Escolas** (`world-colegios.js`): as cinco cidades com interior próprio. **Colégios de campo** (`core-colegios.js`, `world-campos.js`, `quest-colegios.js`): treze, um por bioma, cada um com planta, mestre, prova, lição e arma.
- **Segunda arma** (`player-armas.js`): espada, montante, machado, foice, adagas, arco e vara; troca-se com O ou 1. A arma do ofício continua fixa.
- **Montarias** (`entities-barda.js`, `entities-lobo.js`, `quest-loba.js`): barda de couro, malha ou placas; Geada, a loba, amansa-se numa toca a nascente de Penhalta. Escolhe-se na Mochila, separador Montada. Estado em `p.mont`.
- **Verificado** (Chromium sem GPU, 0 erros): quatro heróis pelo botão Começar; partida da versão anterior aberta no campo, na escola e na cripta; 36 pontes nos dois sentidos, a pé e a cavalo; 394 trilhos a pé; 26 mil rochas, nenhuma no caminho; 60 baús ao alcance; as 13 provas; as aulas das cinco cidades; as missões das Ilhas e da loba; guardar com montada. Triângulos e chamadas iguais ou abaixo da versão anterior.
- **Por medir**: iPhone 12 verdadeiro (fluidez, memória), som ouvido por uma pessoa, dificuldade das provas.

## Poderes refeitos (27/12, 12:41)
Pedido dele: "Refaça cada poderes e mande um vídeos de showcase". Os 43 poderes (8 feitiços, 11 dons, 8 cantos, 10 artes, 6 artes maiores) têm imagem nova; dano, alcance, custo e duração não mudaram.
- **A forja** (`world-magia.js`, `cena.mag`): formas 3D (pétala, tubo, esfera, crescente, anel, onda, jato, asa, cristal, hélice, lâmina), matérias (energia, fogo, água, gelo, sombra, raio, ouro, vento, casca, luz), fios, faíscas, destroços, fumo aceso e marcas no chão. Uma malha por espécie, feita à partida; o movimento corre na placa gráfica. `mag.ato(k, X)` lança uma coreografia.
- **As coreografias** (`world-poderes.js`, `ATOS`): cada poder em cinco tempos (junta, avisa, cala-se, rebenta, arrefece), com silhueta e cor próprias. Só imagem: quem fere é quem lança.
- **De noite** a lente abre-se; `abre()` desconta essa abertura para a cor não queimar. Junto da câmara as formas desfazem-se (`Pe`).
- **Regra**: vários passos podem correr entre dois desenhos. O que se sobe para a placa junta-se (`Molho.passo`), nunca se apaga antes de ser desenhado; apagar escondia metade das formas.
- **Aparelhos fracos**: `qualidade(n)` corta grãos e fumo; as formas grandes ficam. `prefers-reduced-motion` tira os clarões.
- **Verificado** (Chromium sem GPU, 0 erros): os 43 de noite e de dia; os 43 pela partida verdadeira (botão Começar), seguidos, sem limpar; cinco a cavalo; qualidade mais baixa; partida antiga. Pico de 187 chamadas de desenho com tudo empilhado.
- **Por medir**: iPhone 12 verdadeiro.

## Por verificar
- Fluidez num telemóvel real, com e sem gravação de ecrã (a gravação só foi simulada: 30 quadros por segundo certos ao fim de poucos segundos). A qualidade automática baixa sozinha se faltar velocidade.
- O salvamento na conta dentro do claude.ai verdadeiro, no iPhone.
- O som ouvido por uma pessoa, e um comando físico.
- Dificuldade com jogadores humanos, e uma partida inteira de sete dias sem ajudas. Ajusta-se em `N` (`src/core.js`), em `NOITES` e em `src/quest-itens.js`.
