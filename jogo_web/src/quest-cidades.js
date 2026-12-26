// quest-cidades.js — as cinco cidades a defender depois da Portagem, pela ordem do mapa: noites, vagas, patrulhas, senhor, quem manda em cada uma e o que se diz. O lugar de cada uma está em `SITIOS` (core-mapa.js).
/** Vagas: [segundos, [[besta, coluna, quantas]]]. */
export const CIDADES = [
  {
    sub: 'O farol da serra', hoste: 'a Hoste da Ferrugem', Hoste: 'A Hoste', senhor: 'marechal', dona: 'Aldonça', cargo: 'a castelã', capa: 0x2f4a62, guarda: 'Guarda de Penhalta',
    pede: 'Se vocês pararam o mar, talvez parem isto. Nos Cumes Brancos há uma fortaleza com três buracos na muralha e um exército de ferro velho a subir o vale. Marcham todas as noites.',
    ola: 'Três entradas e um farol. Se o farol se apagar, ninguém mais acha o passo. Há madeira espalhada pelo campo, vai buscá-la enquanto há luz.', paz: 'A neve tapou o ferro. O passo está aberto e o farol arde por ti.',
    chega: ['No alto dos Cumes Brancos há um passo, e no passo um farol. Quem se perde na neve anda até ele.', 'A Hoste da Ferrugem foi um exército que ninguém enterrou. O ferro lembrou-se do caminho.'], cena: ['ferrugento', 'ferrugento', 'tambor', 'arpoeiro', 'ferrugento', 'carneiro', 'ferrugento'],
    fim: ['O Marechal caiu com a cara no chão, e o ferro voltou a ser só ferro.', 'De manhã, a neve do campo tinha marcas de rodas. Gente a voltar a casa pelo passo.'],
    patrulhas: [['ferrugento', 'escalador', 'escalador'], ['ferrugento', 'arpoeiro'], ['tambor', 'ferrugento', 'ferrugento'], ['carneiro', 'escalador']],
    noites: [
      { nome: 'A vanguarda', diz: 'Alabardeiros pelo portão, trepadores pela pedra.', ceu: 'marcaNoite', v: [[0, [['ferrugento', 1, 2]]], [24, [['escalador', 0, 2], ['ferrugento', 2, 1]]], [50, [['lanceiro', 1, 3]]], [76, [['ferrugento', 0, 2], ['escalador', 2, 2]]], [106, [['ferrugento', 1, 3], ['escalador', 1, 2]]]] },
      { nome: 'Os que cavam', diz: 'A terra mexe-se. Olha para os barris à porta.', ceu: 'marcaNoite', v: [[0, [['sapador', 0, 1], ['ferrugento', 1, 2]]], [26, [['sapador', 2, 1], ['escalador', 2, 2]]], [54, [['tambor', 1, 1], ['ferrugento', 1, 3]]], [86, [['sapador', 1, 2], ['escalador', 0, 2]]], [116, [['tambor', 2, 1], ['ferrugento', 2, 2], ['sapador', 0, 1]]]] },
      { nome: 'Ferro e corda', diz: 'Trazem carneiros para as portas e arpões para a muralha. E alguma coisa muito alta.', ceu: 'marcaNoite', v: [[0, [['arpoeiro', 1, 2], ['ferrugento', 0, 1]]], [26, [['carneiro', 1, 1], ['escalador', 2, 2]]], [56, [['carneiro', 0, 1], ['arpoeiro', 2, 2]]], [88, [['portatorre', 1, 1]]], [118, [['ferrugento', 2, 2], ['arpoeiro', 0, 1]]]] },
      { nome: 'Chuva de pedra', diz: 'Os trabucos ficam no cimo do campo. Alguém tem de lá ir.', ceu: 'marcaFerro', v: [[0, [['trabuco', 0, 1], ['ferrugento', 1, 2]]], [28, [['tambor', 1, 1], ['escalador', 2, 3]]], [60, [['trabuco', 2, 1], ['arpoeiro', 1, 2]]], [92, [['carneiro', 2, 1], ['sapador', 0, 2], ['ferrugento', 1, 1]]], [126, [['carneiro', 0, 1], ['tambor', 1, 1], ['ferrugento', 2, 2]]]] },
      { nome: 'O Marechal', diz: 'O Marechal da Ferrugem vem buscar o farol em pessoa.', ceu: 'marcaFim', v: [[0, [['ferrugento', 0, 2], ['ferrugento', 2, 2]]], [28, [['carneiro', 1, 1], ['arpoeiro', 1, 1], ['escalador', 0, 2]]], [60, [['marechal', 1, 1]]]] },
    ],
  },
  {
    sub: 'A cidade dos lagares', hoste: 'a Legião das Papoilas', Hoste: 'A Legião', senhor: 'legada', dona: 'Teodora', cargo: 'a lagareira', capa: 0x8a6a2a, guarda: 'Guarda de Rubral',
    pede: 'A Legião das Papoilas marchou sobre Rubral, a oeste. Vêm em fileiras, com escudo e lança, e só param quando a Legada mandar.',
    ola: 'Isto era um lagar, não um castelo. Mas as paredes são grossas. Eles vêm em linha: parte-lhes os escudos com um golpe pesado e a linha desfaz-se.', paz: 'Este ano o vinho é nosso. Bebe antes de partires.',
    chega: ['Rubral pisa uvas onde outros pisaram homens. As papoilas crescem melhor aqui do que em qualquer lado.', 'A Legião nunca recebeu ordem de parar. Marcha há trezentos anos, e hoje a estrada passa por esta porta.'], cena: ['lanceiro', 'escudeiro', 'lanceiro', 'alferes', 'lanceiro', 'escudeiro', 'lanceiro'],
    fim: ['A Legada olhou para a mão vazia, como quem procura uma ordem que perdeu.', 'As lanças ficaram espetadas no campo. À tarde já havia papoilas a subir por elas.'],
    patrulhas: [['lanceiro', 'lanceiro', 'arqueiro'], ['escudeiro', 'lanceiro'], ['alferes', 'lanceiro', 'arqueiro'], ['carneiro', 'escudeiro']],
    noites: [
      { nome: 'As fileiras', diz: 'Escudos à frente, lanças atrás. Um golpe pesado abre-lhes a guarda.', ceu: 'marcaNoite', v: [[0, [['escudeiro', 1, 2], ['lanceiro', 1, 1]]], [26, [['lanceiro', 0, 3]]], [52, [['arqueiro', 2, 2], ['escudeiro', 2, 1]]], [80, [['alferes', 1, 1], ['lanceiro', 1, 3]]], [110, [['escudeiro', 0, 2], ['escudeiro', 2, 2]]]] },
      { nome: 'O estandarte', diz: 'O alferes dá força a quem o rodeia. Derruba-o primeiro.', ceu: 'marcaFerro', v: [[0, [['alferes', 0, 1], ['lanceiro', 0, 2]]], [28, [['carneiro', 1, 1], ['escudeiro', 1, 2]]], [58, [['alferes', 2, 1], ['arqueiro', 2, 3]]], [90, [['trabuco', 0, 1], ['lanceiro', 1, 3]]], [122, [['carneiro', 2, 1], ['escudeiro', 0, 2]]]] },
      { nome: 'A Legada', diz: 'A Legada Sem Ordens vem render a guarda.', ceu: 'marcaFim', v: [[0, [['escudeiro', 0, 2], ['escudeiro', 2, 2]]], [30, [['alferes', 1, 1], ['lanceiro', 1, 3]]], [62, [['legada', 1, 1]]]] },
    ],
  },
  {
    sub: 'A cidade dos vidreiros', hoste: 'os Adormecidos', Hoste: 'A floresta', senhor: 'sonhador', dona: 'Ília', cargo: 'a mestra vidreira', capa: 0x2f7a80, guarda: 'Guarda de Vidral',
    pede: 'Em Vidral, no meio da Floresta Azul, quem adormece já não acorda igual. A mestra vidreira diz que as árvores aprenderam a andar.',
    ola: 'O farol é o único fogo que a floresta não consegue apagar com um sopro. Cuidado com as teias e com o que não tem sombra.', paz: 'Já se dorme outra vez em Vidral. Fiz-te um vidro com a luz daquela noite.',
    chega: ['Em Vidral fazem-se janelas para igrejas que ninguém viu. A floresta gosta de se ver nelas.', 'Houve uma noite em que todos sonharam o mesmo. De manhã faltavam doze, e havia doze árvores novas.'], cena: ['vulto', 'tecedeira', 'ramudo', 'vulto', 'semeador', 'tecedeira', 'vulto'],
    fim: ['O que sonhava de pé fechou os olhos, e a floresta inteira suspirou.', 'As doze árvores novas perderam a folha nessa manhã. À porta de Vidral estavam doze pessoas, com frio.'],
    patrulhas: [['tecedeira', 'tecedeira', 'vulto'], ['semeador', 'vulto'], ['ramudo', 'vulto', 'tecedeira'], ['ramudo', 'semeador']],
    noites: [
      { nome: 'Teias no campo', diz: 'As tecedeiras prendem e envenenam. Não fiques parado.', ceu: 'marcaNoite', v: [[0, [['tecedeira', 0, 2]]], [24, [['vulto', 1, 2], ['tecedeira', 2, 1]]], [52, [['semeador', 1, 2], ['tecedeira', 1, 1]]], [82, [['ramudo', 1, 1], ['vulto', 0, 2]]], [112, [['tecedeira', 2, 3], ['vulto', 1, 1]]]] },
      { nome: 'As árvores andam', diz: 'Os ramudos não têm pressa. O fogo tem.', ceu: 'marcaNoite', v: [[0, [['ramudo', 0, 1], ['vulto', 0, 1]]], [28, [['ramudo', 2, 1], ['semeador', 2, 2]]], [58, [['carpideira', 1, 2], ['vulto', 1, 2]]], [90, [['ramudo', 1, 2]]], [122, [['tecedeira', 0, 2], ['tecedeira', 2, 2]]]] },
      { nome: 'O que sonha', diz: 'Hoje a floresta traz quem a sonhou.', ceu: 'marcaFerro', v: [[0, [['vulto', 0, 2], ['vulto', 2, 2]]], [30, [['ramudo', 1, 1], ['tecedeira', 1, 2]]], [62, [['sonhador', 1, 1]]]] },
    ],
  },
  {
    sub: 'A cidade que nunca amanhece', hoste: 'a Matilha', Hoste: 'A Matilha', senhor: 'minguante', dona: 'Selene', cargo: 'a sineira', capa: 0x3a3f7a, guarda: 'Guarda de Altalua',
    pede: 'Altalua fica nas colinas onde nunca amanhece. As pedras dos telhados desceram à rua e os lobos já não têm medo do fogo.',
    ola: 'Aqui só sabemos que é dia porque eu toco o sino. As gárgulas voltam a ser pedra se lhes virares as costas a tempo. Não vires.', paz: 'Ontem houve uma risca de luz no horizonte. Dizem que é assim que começa.',
    chega: ['Nas Colinas da Lua o dia é uma coisa que os velhos contam.', 'Quando a lua mingua, alguém desce por ela. Traz os lobos pela trela e as estátuas pelo nome.'], cena: ['lobo', 'gargula', 'lobo', 'lobo', 'vulto', 'gargula', 'lobo'],
    fim: ['A Dama desfez-se em pó de prata, e os lobos ficaram a olhar para as próprias patas.', 'Selene tocou o sino da manhã. Pela primeira vez, houve manhã para o ouvir.'],
    patrulhas: [['lobo', 'lobo', 'lobo'], ['gargula', 'lobo'], ['gargula', 'vulto', 'lobo'], ['gelado', 'gargula']],
    noites: [
      { nome: 'A matilha', diz: 'Os lobos rodeiam antes de morder. Encosta-te à muralha.', ceu: 'marcaNoite', v: [[0, [['lobo', 0, 3]]], [22, [['lobo', 2, 3]]], [48, [['gargula', 1, 1], ['lobo', 1, 2]]], [78, [['gelado', 1, 3]]], [108, [['lobo', 0, 2], ['lobo', 2, 2], ['gargula', 1, 1]]]] },
      { nome: 'Pedra que desce', diz: 'As gárgulas só andam depressa quando não olhas para elas.', ceu: 'marcaNoite', v: [[0, [['gargula', 0, 2]]], [28, [['lobo', 1, 4]]], [56, [['gargula', 2, 2], ['gelado', 1, 1]]], [88, [['trabuco', 0, 1], ['lobo', 2, 3]]], [120, [['gargula', 1, 2], ['vulto', 0, 2]]]] },
      { nome: 'Lua baixa', diz: 'Vêm de todos os lados. Guarda tábuas para as brechas.', ceu: 'marcaFerro', v: [[0, [['gelado', 0, 2], ['lobo', 2, 2]]], [28, [['carneiro', 1, 1], ['gargula', 1, 1]]], [58, [['vulto', 0, 2], ['vulto', 2, 2]]], [90, [['portatorre', 1, 1]]], [122, [['lobo', 0, 3], ['gargula', 2, 1]]]] },
      { nome: 'A Dama do Minguante', diz: 'A lua desceu ao campo.', ceu: 'marcaFim', v: [[0, [['lobo', 0, 3], ['lobo', 2, 2]]], [30, [['gargula', 1, 2], ['gelado', 1, 1]]], [62, [['minguante', 1, 1]]]] },
    ],
  },
  {
    sub: 'A última porta', hoste: 'as hostes todas', Hoste: 'A Hoste', senhor: 'enxertado', dona: 'Urraca', cargo: 'a guarda-mor', capa: 0x9a6a1e, guarda: 'Guarda de Carvalhosa',
    pede: 'Carvalhosa é a última. O que fugiu das outras cinco cidades juntou-se nas Terras do Carvalho-Rei, atrás de um rei que se enxertou numa árvore.',
    ola: 'Tudo o que venceste até aqui vem por aquele campo. Se Carvalhosa cair, as outras caem atrás dela.', paz: 'Seis portas de pé. Nunca pensei escrever isto no livro da guarda.',
    chega: ['Carvalhosa guarda a última estrada. Depois dela há só floresta, e depois da floresta ninguém voltou para dizer.', 'O Rei Enxertado juntou o ferro, a legião, os lobos e a pedra. Prometeu a cada um uma cidade.'], cena: ['ferrugento', 'ramudo', 'escudeiro', 'lobo', 'casco', 'alferes', 'gargula'],
    fim: ['O rei abriu-se ao meio como lenha seca. Por dentro só havia casca.', 'Seis cidades acenderam o farol na mesma noite. De longe, parecia uma estrada.'],
    patrulhas: [['ramudo', 'lobo', 'lobo'], ['escudeiro', 'arqueiro'], ['tambor', 'ferrugento', 'gargula'], ['casco', 'escalador']],
    noites: [
      { nome: 'Os que sobraram', diz: 'Ferro e lobos na mesma noite.', ceu: 'marcaNoite', v: [[0, [['ferrugento', 1, 2], ['lobo', 0, 2]]], [26, [['escalador', 2, 3]]], [54, [['ramudo', 1, 1], ['lanceiro', 0, 2]]], [84, [['sapador', 2, 2], ['lobo', 1, 2]]], [114, [['tambor', 1, 1], ['ferrugento', 0, 2], ['ferrugento', 2, 1]]]] },
      { nome: 'Folha e pedra', diz: 'Trazem trabucos entre as árvores.', ceu: 'marcaNoite', v: [[0, [['trabuco', 2, 1], ['ramudo', 0, 1]]], [28, [['gargula', 1, 2], ['escalador', 0, 2]]], [60, [['carneiro', 1, 1], ['escudeiro', 1, 2]]], [92, [['trabuco', 0, 1], ['vulto', 2, 2]]], [124, [['ramudo', 1, 2], ['arpoeiro', 2, 1]]]] },
      { nome: 'As duas torres', diz: 'Alguma coisa alta em cada lado do campo.', ceu: 'marcaFerro', v: [[0, [['alferes', 1, 1], ['lanceiro', 1, 3]]], [30, [['portatorre', 0, 1]]], [66, [['sapador', 1, 2], ['tecedeira', 2, 2]]], [100, [['portatorre', 2, 1]]]] },
      { nome: 'O Marechal levanta-se', diz: 'O ferro não esquece quem o venceu.', ceu: 'marcaFerro', v: [[0, [['ferrugento', 0, 2], ['escudeiro', 2, 2]]], [30, [['carneiro', 1, 1], ['arpoeiro', 0, 2]]], [64, [['marechal', 1, 1]]]] },
      { nome: 'O Rei Enxertado', diz: 'A última noite. O que ele tocar cria raiz.', ceu: 'marcaFim', v: [[0, [['ramudo', 0, 1], ['ramudo', 2, 1], ['lobo', 1, 2]]], [32, [['gargula', 1, 1], ['escudeiro', 1, 2], ['escalador', 0, 2]]], [66, [['enxertado', 1, 1]]]] },
    ],
  },
];
/** A noite `n` da cidade `k`. Depois da última cidade, as vigias não têm fim e trazem de tudo. */
export const noiteDe = (k, n) => {
  const N = CIDADES[k].noites; if (n < N.length) return N[n]; const q = n - N.length, l = ['ferrugento', 'escalador', 'sapador', 'arpoeiro', 'escudeiro', 'lobo', 'gargula', 'tambor', 'carneiro', 'trabuco', 'ramudo'], r = (i) => l[(n * 7 + i * 5 + i * i) % l.length], v = Array.from({ length: 6 }, (_, i) => [i * 24, [[r(i), i % 3, r(i) === 'trabuco' ? 1 : 2 + ((q / 3) | 0)], [r(i + 9) === 'trabuco' ? 'ferrugento' : r(i + 9), (i + 1) % 3, 1 + (q > 1 ? 1 : 0)]]]);
  if (n % 3 === 1) v.push([140, [['portatorre', 1, 1]]]); if (n % 3 === 0) v.push([140, [[CIDADES[(q / 3 | 0) % 5].senhor, 1, 1]]]); return { nome: `Vigia ${n + 1}`, diz: 'A Hoste não desiste. Tu também não.', ceu: ['marcaNoite', 'marcaFerro', 'marcaFim'][n % 3], v };
};
export const SENHORES = CIDADES.map((c) => c.senhor);
