// quest-livro.js — o Livro Afogado, vinte e quatro folhas espalhadas pelo mundo, e os ecos: a memória que ficou presa em cada terra. Só texto.

/** Quatro cadernos de seis folhas. Lêem-se pela ordem em que Brásia, a arquivista da Casa do Fundo, as escreveu. */
export const CADERNOS = ['A portagem', 'A casa', 'As dez fontes', 'A ferrugem'];
export const FOLHAS = [
  'Antes de haver mar havia uma estrada, e quem nela passava pagava. Não em moeda. Deixava-se um nome dito em voz alta, e a calçada guardava-o. Chamavam-lhe portagem.',
  'O meu avô contou os nomes durante quarenta anos. Dizia que a pedra os repetia de noite, baixinho, como quem reza sem querer acordar a casa.',
  'Uma estrada que guarda nomes fica pesada. Cedeu primeiro um palmo, depois um degrau. A água veio ver o que se passava e não voltou para trás.',
  'Os senhores da terra fizeram uma porta, para o mar saber onde parar. Puseram cinco fogos à frente. O mar respeita o lume, porque é a única coisa que nunca lhe pagou.',
  'Alguém tem de ficar a olhar para os fogos. Escolheram quem já não tinha ninguém à espera. É assim que se faz um vigia: tira-se-lhe tudo menos os olhos.',
  'Hoje perguntei à porta quantos vigias teve. Contou até ao meu nome e calou-se. Não sou vigia. Ainda não.',
  'Fundámos a Casa numa encosta seca, com quinhentas cadeiras. Ausenda ensinava canto. Era a única que punha a turma inteira em silêncio sem levantar a mão.',
  'Aprendemos que um nome guardado na pedra se pode pedir de volta, se for cantado na nota certa. Chamámos a isso feitiço. Foi a primeira mentira que ensinámos.',
  'A filha de Ausenda chamava-se Lia. Tinha nove anos e corrigia os mestres. Foi à calçada ver as luzes numa noite sem lua.',
  'Ausenda não pediu licença. Subiu à torre, tocou o sino grande e cantou o nome da filha até a corda lhe abrir as mãos.',
  'O mar ouviu. Mas a calçada tinha tantos nomes, e tantos parecidos, que ele mandou todos os que tinha. Todos, menos o dela, porque Lia nunca pagara a portagem. Passara a correr.',
  'A água subiu pelas escadas com a turma ainda sentada. Eu estava no arquivo, a fechar uma gaveta. Continuo a fechá-la.',
  'Quando a terra percebeu o que lhe tinham feito, defendeu-se como pôde. Em dez sítios abriu a boca e engoliu a sua água boa, para o mar não lhe chegar.',
  'Cada fonte guarda uma jura: o que aquela terra faria se tivesse mãos. A do gelo ergueria um muro. A do fogo cairia sobre quem a pisa. A dos lumes curava.',
  'Pus guardiões à entrada. Pedi-lhes que não deixassem passar ninguém. Esqueci-me de lhes dizer por quanto tempo.',
  'Os enigmas não são para impedir. São para demorar. Quem tem pressa bebe sem ouvir, e a jura entra-lhe torta.',
  'Vi alguém beber de três fontes num só dia. De manhã falava como a gente. À noite falava como a chuva. Era feliz, creio. Era muita coisa.',
  'Se leres isto e já bebeste das dez, vai ao mar e diz o teu nome em voz baixa. Se ele não te responder, é porque ganhaste.',
  'A norte houve uma fortaleza que não quis fogos. Penhalta confiava no ferro. Pôs três portas, uma atrás da outra, e em nenhuma pôs um nome.',
  'O mar não subiu a Penhalta. Mandou a chuva. Cem anos de chuva sobre armaduras que ninguém despia, porque despir-se era admitir que o cerco tinha acabado.',
  'A Hoste da Ferrugem não está morta como os outros. Está de serviço. Pergunta-lhes a hora e verás que respondem: falta pouco.',
  'O Marechal recebeu a ordem de retirar e não a leu. Guardou-a no peito, dobrada, por baixo do ferro. A folha ainda lá está. Leva a minha letra.',
  'Fui eu que escrevi a ordem. Fui eu que pus os guardiões. Fui eu que ensinei a Ausenda a nota certa. Um arquivo é isto: saber de quem é a culpa e pô-la por ordem.',
  'Fico sem folhas. Se o sino se calar, que alguém vá à calçada correr de um lado ao outro sem pagar, a rir. É assim que a Lia vai saber que já pode voltar.',
];

/** Duas figuras por terra e quatro falas. `f` são as formas em GENTE; `q` é quem fala em cada linha. */
export const ECOS = {
  ermo: { nome: 'O último correio', f: ['mercador', 'camponesa'], q: ['Correio', 'Camponesa'], l: [[0, 'Trago carta para a Portagem. Ainda há Portagem?'], [1, 'Há uma luz. Se for ela, há.'], [0, 'Então chego antes da noite.'], [1, 'Isso disse o de ontem.']] },
  paul: { nome: 'Os que ficaram a secar a lama', f: ['camponesa', 'mercador'], q: ['Aldonça', 'Rui'], l: [[0, 'Mais um palmo de dique e temos campo outra vez.'], [1, 'Ontem disseste mais um palmo.'], [0, 'Ontem era outro palmo.'], [1, 'Olha para os teus pés, Aldonça. A água não faz barulho nenhum.']] },
  reis: { nome: 'A coroa que ninguém quis', f: ['monja', 'campones'], q: ['Abadessa', 'Escrivão'], l: [[0, 'Morreram os três filhos. A quem dou isto?'], [1, 'Aos pedreiros. Fizeram o túmulo maior do que a casa.'], [0, 'Um rei precisa de reino.'], [1, 'Então enterre-a com ele, senhora, e finja que foi de propósito.']] },
  papoila: { nome: 'Porque são vermelhas', f: ['camponesa', 'crianca'], q: ['Mãe', 'Filha'], l: [[1, 'O pai está debaixo de qual?'], [0, 'De todas. Assim nunca erras quando lhe falas.'], [1, 'E se eu apanhar uma?'], [0, 'Pões na janela. Ele sempre quis ver a casa de cima.']] },
  lumes: { nome: 'A primeira luz', f: ['monja', 'camponesa'], q: ['Boticária', 'Aprendiza'], l: [[1, 'Mestra, os cogumelos acenderam-se.'], [0, 'Não acenderam. Apagou-se tudo o resto.'], [1, 'Fazem bem ou mal?'], [0, 'Curam. O que é diferente de fazer bem.']] },
  brasa: { nome: 'O turno que não acabou', f: ['mercador', 'campones'], q: ['Mestre', 'Fundidor'], l: [[0, 'Vaza o molde. Agora.'], [1, 'Está lá um homem dentro, mestre.'], [0, 'Está lá um sino dentro. Encomendado e pago.'], [1, 'Então que toque com a voz dele.']] },
  roxo: { nome: 'A trincheira em silêncio', f: ['soldado', 'soldado'], q: ['Alferes', 'Soldado'], l: [[1, 'Há três dias que ninguém dispara do outro lado.'], [0, 'Estão a poupar.'], [1, 'Ou acabou a guerra e ninguém nos veio dizer.'], [0, 'Se acabou, soldado, quem é que somos nós?']] },
  neve: { nome: 'O fogo dividido', f: ['camponesa', 'monja'], q: ['Viúva', 'Irmã'], l: [[0, 'Temos lenha para uma casa. Somos duas.'], [1, 'Então arde a minha primeiro e dormimos na tua.'], [0, 'E amanhã?'], [1, 'Amanhã ainda há de haver uma porta.']] },
  lua: { nome: 'Quem contava as estrelas', f: ['monja', 'crianca'], q: ['Astrónoma', 'Criança'], l: [[1, 'Faltam sete, desde ontem.'], [0, 'Não faltam. Caíram.'], [1, 'E vão para onde?'], [0, 'Para baixo, como toda a gente. Mas chegam acesas.']] },
  azul: { nome: 'A promessa na ponte', f: ['mercador', 'camponesa'], q: ['Barqueiro', 'Noiva'], l: [[1, 'Se eu for contigo, volto?'], [0, 'Voltas diferente.'], [1, 'Toda a gente volta diferente de um casamento.'], [0, 'Então entra. E não olhes para a água, que ela repara.']] },
  outono: { nome: 'A última colheita', f: ['camponesa', 'mercador'], q: ['Ceifeira', 'Moleiro'], l: [[0, 'As folhas deixaram de cair ao chão.'], [1, 'Vão para onde?'], [0, 'Ficam no ar, à espera que alguém lhes diga que acabou o ano.'], [1, 'Não lhes digas. Ainda tenho trigo por moer.']] },
};
/** Quem veio de um ano que já passou para tirar a prova. */
export const INVASORES = ['Sentinela de Outro Ano', 'A Vigia que Não Voltou', 'Quem Apagou o Quarto Fogo', 'O Último da Lista'];
