// quest-escolas.js — a escola de lume de cada cidade: nome, pedra, mestres e o apuro que lá se ganha. A casa 0 é a do poço da Portagem; as outras seguem a ordem de `SITIOS`.
/** `pedra` = [pedra, clara, escura, bronze]. `tom` = cor da água e das janelas. `mestres` = [nome, primeira fala] por arte. */
export const ESCOLAS = [
  { nome: 'A Casa do Fundo', sub: 'A escola do lume', pedra: [0x68767a, 0x8a9694, 0x46535a, 0x7a6238] },
  { nome: 'A Casa da Neve', sub: 'A escola de Penhalta', pedra: [0x8a929c, 0xc4ccd4, 0x565e6a, 0x5a6068], tom: [1.05, 1.02, 1.35], mestres: {
    brasa: ['Ferrão, mestre da Brasa', 'Aqui em cima o fogo congela se o deixares sozinho. Aprende a não o deixar.'], geada: ['Alvíssima, mestra da Geada', 'Já sabes gelar um repuxo. Agora vais aprender a gelar um homem de ferro.'],
    fundo: ['Poceiro, mestre do Fundo', 'A neve é maré que ainda não decidiu descer. Dá-lhe um motivo.'], luar: ['Vela, mestra do Luar', 'O farol também é uma lua, só que mais teimosa.'] } },
  { nome: 'A Casa do Lagar', sub: 'A escola de Rubral', pedra: [0x7a6248, 0xa88c68, 0x4e3c2c, 0x8a6a34], tom: [4.2, 0.58, 0.28], mestres: {
    brasa: ['Mosto, mestre da Brasa', 'O vinho arde devagar e por dentro. É assim que eu ensino.'], geada: ['Parreira, mestra da Geada', 'Uma geada em abril acaba com a vinha toda. Imagina o que faz a uma legião.'],
    fundo: ['Dorna, mestra do Fundo', 'Pisa o chão como quem pisa uvas. O resto vem atrás.'], luar: ['Papoila, mestra do Luar', 'Os que dormem no campo ainda ouvem. Fala baixo.'] } },
  { nome: 'A Casa do Vidro', sub: 'A escola de Vidral', pedra: [0x3e5a66, 0x7aa4ac, 0x24363f, 0x3a7a80], tom: [0.5, 1.12, 1.5], mestres: {
    brasa: ['Sopro, mestre da Brasa', 'O vidro só é vidro porque teve medo do fogo. Tu não tenhas.'], geada: ['Lâmina, mestra da Geada', 'Gelo e vidro são primos. Ambos cortam quem não olha.'],
    fundo: ['Areal, mestre do Fundo', 'Tudo isto foi areia. Vai voltar a ser, se insistires.'], luar: ['Espelha, mestra do Luar', 'Devolve sempre o que te atiram. É boa educação.'] } },
  { nome: 'A Casa da Lua Nova', sub: 'A escola de Altalua', pedra: [0x5c6078, 0xa0a4bc, 0x34364a, 0x8a90a8], tom: [2.6, 0.6, 1.2], mestres: {
    brasa: ['Candeia, mestre da Brasa', 'Numa terra sem manhã, quem tem fogo manda.'], geada: ['Rima, mestra da Geada', 'O frio daqui não vem do tempo. Vem de cima.'],
    fundo: ['Preia, mestra do Fundo', 'Sem lua não há maré. Então faz-se à mão.'], luar: ['Quarta, mestra do Luar', 'A Dama foi minha aluna. Não acabou o curso.'] } },
  { nome: 'A Casa das Raízes', sub: 'A escola de Carvalhosa', pedra: [0x54483a, 0x86745a, 0x32281e, 0x7a5a24], tom: [3.6, 0.72, 0.18], mestres: {
    brasa: ['Tronco, mestre da Brasa', 'O rei tem medo de uma coisa só. Senta-te, vamos acendê-la.'], geada: ['Bolota, mestra da Geada', 'No inverno até um rei larga a folha.'],
    fundo: ['Seiva, mestra do Fundo', 'A água sobe pelas raízes sem ninguém ver. Sobe tu também.'], luar: ['Clareira, mestra do Luar', 'Onde a copa abre, a lua entra. Só precisas de abrir.'] } },
];
/** Cada apuro soma força aos dois feitiços dessa arte, em qualquer terra. */
export const APURO = 0.16, precoApuro = (casa) => 30 + casa * 30;
const ARTE = { centelha: 'brasa', roda: 'brasa', estilha: 'geada', vidro: 'geada', mare: 'fundo', sorve: 'fundo', veu: 'luar', lua: 'luar' };
export const apuros = (J, feitico) => Object.keys(J?.apuro ?? {}).filter((c) => J.apuro[c]?.[ARTE[feitico]]).length;
