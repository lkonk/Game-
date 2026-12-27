// quest-livro.js — o Livro Afogado, vinte e quatro folhas espalhadas pelo mundo, e os ecos: a memória que ficou presa em cada terra. Só texto.
import { CORO } from './quest-cantos.js';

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

/** O códice: três camadas da mesma história. `v(P, j)` diz se a página já se pode ler; `como`, o que falta quando não. */
const viu = (id) => (P) => !!P.ermo?.vistos[id], acende = (n) => (P) => Object.keys(P.ermo?.acesos ?? {}).length >= n;
export const CODICE = [
  { nome: 'Crónicas dos Reis', sub: 'Juramentos antigos, pontes e gigantes de pedra.', cor: '#c79a4a', p: [
    { t: 'O juramento da água', v: () => true, x: 'Antes de haver Portagem havia um rio que não deixava passar ninguém. Sete reis juraram-lhe os filhos em troca de uma calçada. O rio aceitou, e desde então conta quem atravessa.' },
    { t: 'Os dois da ponte', v: viu('guardioes'), como: 'Chega aos Guardiões da Ponte', x: 'Eram irmãos e guardavam margens rivais. No dia da paz ninguém lhes disse que já podiam baixar as armas. Quem cruza entre eles ainda sente dois juízos no pescoço.' },
    { t: 'A Prometida', v: viu('prometida'), como: 'Chega à Prometida da Ponte', x: 'Esperou o rei no meio do vão para que nenhum dos reinos a pudesse chamar sua. Quando a pedra lhe subiu aos joelhos, mandou só acender mais uma vela.' },
    { t: 'As três espadas', v: viu('espadas'), como: 'Chega ao Vale das Três Espadas', x: 'Não foram feitas para mãos. Caíram do céu na noite em que os reis faltaram à palavra, uma por cada mentira. A terra fechou-se à volta delas como carne à volta de um espinho.' },
    { t: 'O que os ossos seguram', v: viu('ossada'), como: 'Chega à Ossada-Oásis', x: 'O Leviatã secou à procura do mar que os reis lhe roubaram para fazer campos. A água que ainda pinga das costelas é a única que o deserto não lhe conseguiu tirar.' },
    { t: 'O rei que se deitou', v: viu('deitado'), como: 'Chega ao Rei Deitado', x: 'Foi o sétimo. Pediu uma noite de descanso antes de cumprir a sua parte. A noite ainda não acabou.' },
    { t: 'A que verte', v: viu('vertedora'), como: 'Chega à Vertedora', x: 'Dizem que a taça tem fundo e que falta pouco. Os escribas da Portagem calculam esse pouco em mil anos, todos os anos.' },
    { t: 'Cinco cidades, uma dívida', v: (P) => (P.marca?.feitas?.length ?? 0) > 0, como: 'Salva a primeira das cinco cidades', x: 'Penhalta, Rubral, Vidral, Altalua e Carvalhosa ergueram-se com pedra tirada da calçada. Por isso as marés as conhecem pelo nome.' },
  ] },
  { nome: 'O Selo das Fogueiras', sub: 'Sete noites, três badalos e o que volta.', cor: '#e0692e', p: [
    { t: 'Porque se acende', v: () => true, x: 'Uma fogueira não afasta os mortos. Diz-lhes que alguém ainda está a contar. É por isso que param à beira da luz, como quem espera ouvir o próprio nome.' },
    { t: 'O fio entre dois lumes', v: acende(2), como: 'Acende duas fogueiras', x: 'Quem se senta a uma fogueira pode levantar-se noutra. O corpo não anda: é a noite que se dobra. Convém não olhar para a dobra.' },
    { t: 'Sete noites', v: (P) => P.noite >= 1, como: 'Passa a primeira noite', x: 'Uma por cada rei. A maré sobe na conta deles, não na nossa. Na sétima vem cobrar em pessoa.' },
    { t: 'Os três badalos', v: (P) => (P.ermo?.sinos?.length ?? 0) + (P.ermo?.badalos?.length ?? 0) > 0, como: 'Acha um badalo da Sé', x: 'O sino da Sé foi calado para que os afogados não achassem o caminho. Também nós deixámos de achar o nosso. Três badalos, três toques: vem, fica, vai.' },
    { t: 'Ressonância', v: (P, j) => j.artes.sabidos.length > 0 && !j.isTrainingArea, como: 'Desperta a primeira arte', x: 'Cada terra guarda o som do que lá foi quebrado. Uma arte lançada em casa ouve esse som e responde mais alto, mais depressa.' },
    { t: 'O ciclo da Geada', v: (P) => !!P.artes?.sabe.inverno, como: 'Cumpre o ciclo da Geada', x: 'As muralhas do norte nunca foram tomadas. Foram esquecidas, que demora mais. Acender-lhes os fogos foi dizer: rendida está a neve, não vós.' },
  ] },
  { nome: 'Artes & Encantos', sub: 'O que a escola ensina e o que ela cala.', cor: '#7fa6ff', p: [
    { t: 'As três disciplinas', v: () => true, x: 'Gravidade, barreira e transmutação. A Casa do Fundo ensinava-as por esta ordem: primeiro saber cair, depois saber parar, e só no fim saber mudar.' },
    { t: 'Do feitiço', v: (P) => Object.keys(P.jornada?.sabe ?? {}).length > 0, como: 'Aprende o primeiro feitiço', x: 'Um feitiço é uma frase que o mundo já conhecia. O aluno não a inventa: lembra-lha, com boa pronúncia e a mão firme.' },
    { t: 'Do dom', v: (P) => Object.keys(P.dons?.sabe ?? {}).length > 0, como: 'Bebe de uma fonte escondida', x: 'Um dom não se estuda. Bebe-se. Por isso custa Fulgor: a fonte empresta, e cobra em coragem.' },
    { t: 'Da gravidade', v: (P) => ['singular', 'gravidade', 'galope'].some((k) => P.artes?.sabe[k]), como: 'Desperta a Singularidade, a Gravidade Invertida ou o Salto', x: 'Caderno rasgado: "O peso é um hábito. Pede-se licença ao chão e ele, por distração, deixa. O perigo é o chão reparar."' },
    { t: 'Da barreira', v: (P) => ['aegis', 'inverno', 'sentenca', 'elo'].some((k) => P.artes?.sabe[k]), como: 'Desperta uma arte de barreira', x: 'Nota da mestra: "Toda a muralha é uma promessa. Deixai sempre passar quem prometestes proteger, ou será só uma cela com boa vista."' },
    { t: 'Da transmutação', v: (P) => ['calice', 'leviata'].some((k) => P.artes?.sabe[k]), como: 'Desperta o Cálice ou o Leviatã', x: 'Osso em abrigo, água em fôlego. "Nada se cria", escreveu um aluno na margem, "mas quase tudo aceita ser outra coisa se lhe pedirem com jeito."' },
    { t: 'O que o céu vê', v: viu('milolhos'), como: 'Chega à Torre dos Mil Olhos', x: 'O último caderno está em branco, exceto uma linha: "Não foi o céu que abriu os olhos. Fomos nós que deixámos de fechar os nossos."' },
  ] },
  { nome: 'O Coro dos Afogados', sub: 'Oito pedras, oito notas e o que as marés vêm buscar.', cor: '#54e0b0', p: CORO.map(([t, a, b], i) => ({ t, v: (P) => (P.artes?.canto?.length ?? 0) > i, como: i ? 'Escuta mais uma Pedra Cantora' : 'Escuta uma Pedra Cantora: estão no mapa', x: `${a} ${b}` })) },
];
