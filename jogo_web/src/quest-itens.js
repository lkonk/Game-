// quest-itens.js — armas, armaduras e amuletos em números: tipos, raridades, sorteio, atributos da Sentinela, experiência e encomendas.
import { LICOES } from './core-colegios.js';
import { BIOMAS } from './core-longe.js';
import { VETERANOS_LONGE, PERIGO_LONGE } from './quest-longe.js';
import { N, escolhe, prende } from './core.js';
import { TALENTOS } from './quest-talentos.js';
import { LINHAGENS, ORDEM_LINHAGENS, escala } from './quest-linhagens.js';
import { pontaDe } from './entities-linhagens.js';
import { FAMILIAS, PRIMEIRA } from './player-armas.js';

export const RARIDADES = [{ nome: 'Comum', cor: '#cfc8b4', ferro: 1 }, { nome: 'Raro', cor: '#86c8f0', ferro: 1 }, { nome: 'Nobre', cor: '#efc255', ferro: 3 }, { nome: 'Relíquia', cor: '#ff9a72', ferro: 6 }];
export const ESPACOS = { arma: 'Arma', seg: 'Segunda arma', elmo: 'Cabeça', peito: 'Corpo', amuleto: 'Amuleto' };
/** `dano` soma ao golpe (1 vale 10 no ecrã), `golpe` é a duração em segundos, `custo` é fôlego, `defesa` é a parte do dano que se evita. */
export const TIPOS = {
  espada: { s: 'arma', nome: 'Espada', dano: 0.22, alcance: 2.7, golpe: 0.38, custo: 8 }, montante: { s: 'arma', nome: 'Montante', dano: 0.8, alcance: 3.2, golpe: 0.62, custo: 16 },
  machado: { s: 'arma', nome: 'Machado', dano: 0.5, alcance: 2.6, golpe: 0.5, custo: 12 }, maca: { s: 'arma', nome: 'Maça', dano: 0.3, alcance: 2.4, golpe: 0.48, custo: 11, recuo: 0.7 },
  foice: { s: 'arma', nome: 'Foice', dano: 0.42, alcance: 3.3, golpe: 0.55, custo: 13 }, adagas: { s: 'arma', nome: 'Adagas', p: 1, dano: -0.18, alcance: 2.1, golpe: 0.27, custo: 5.5, critico: 0.06 }, arco: { s: 'arma', nome: 'Arco', o: 1, dano: 0.18, alcance: 2.2, golpe: 0.56, custo: 8 }, vara: { s: 'arma', nome: 'Cetro', o: 1, dano: 0.05, alcance: 2.3, golpe: 0.46, custo: 7, luz: 0.6, magia: 0.14 },
  alabarda: { s: 'arma', nome: 'Alabarda', dano: 0.15, alcance: 3.1, golpe: 0.5, custo: 12 }, martelo: { s: 'arma', nome: 'Martelo', o: 1, dano: 0.7, alcance: 2.6, golpe: 0.6, custo: 15, recuo: 0.4 }, lanca: { s: 'arma', nome: 'Lança', dano: 0, alcance: 3.4, golpe: 0.4, custo: 8 }, cajado: { s: 'arma', nome: 'Cajado', o: 1, dano: 0, alcance: 2.6, golpe: 0.5, custo: 9, luz: 1 },
  gibao: { s: 'peito', nome: 'Gibão', vida: 8, defesa: 0.05, folego: 8 }, malha: { s: 'peito', nome: 'Cota de malha', vida: 12, defesa: 0.1 }, brigantina: { s: 'peito', nome: 'Brigantina', vida: 18, defesa: 0.11 }, couraca: { s: 'peito', nome: 'Couraça', vida: 20, defesa: 0.16, vel: -0.04 },
  capuz: { s: 'elmo', nome: 'Capuz', vida: 5, defesa: 0.02, folego: 10 }, ferro: { s: 'elmo', nome: 'Chapéu de ferro', vida: 10, defesa: 0.04 }, bacinete: { s: 'elmo', nome: 'Bacinete', vida: 9, defesa: 0.07 }, celada: { s: 'elmo', nome: 'Celada', vida: 12, defesa: 0.06 }, coroa: { s: 'elmo', nome: 'Coroa', vida: 16, defesa: 0.07, unico: true }, chifres: { s: 'elmo', nome: 'Elmo de chifres', vida: 14, defesa: 0.06, unico: true },
  dente: { s: 'amuleto', nome: 'Dente de rastejo', folego: 18, cor: 0xe0dcc4 }, ambar: { s: 'amuleto', nome: 'Conta de âmbar', cura: 0.3, vida: 6, cor: 0xe08a2c }, pedraluz: { s: 'amuleto', nome: 'Pedra-luz', luz: 3.5, cor: 0xb8f0d8 }, espora: { s: 'amuleto', nome: 'Espora de prata', vel: 0.06, cor: 0xc4ccd8 }, osso: { s: 'amuleto', nome: 'Osso de santa', sorve: 3, cor: 0xd8c8a8 }, trevo: { s: 'amuleto', nome: 'Trevo seco', sorte: 0.35, cor: 0x7aa84a }, gato: { s: 'amuleto', nome: 'Olho de gato', critico: 0.1, cor: 0xd8d040 },
};
/** Cada Sentinela luta só com a sua arma. O feitio é o que distingue uma peça da outra: mexe na rapidez, no alcance e no peso. */
export const FEITIOS = { leve: { nome: ['leve', 'leve'], golpe: 0.86, custo: 0.85, dano: -0.12 }, longa: { nome: ['longa', 'longo'], golpe: 1.05, custo: 1, alcance: 0.45 }, pesada: { nome: ['pesada', 'pesado'], golpe: 1.14, custo: 1.2, dano: 0.4, recuo: 0.4 } };
const DE_FORA = { espada: 'leve', maca: 'pesada', montante: 'pesada', machado: 'pesada', alabarda: 'longa', lanca: 'longa', martelo: 'pesada', cajado: 'leve' };
/** Nome do tipo com o feitio: "Alabarda leve", "Martelo longo". */
export const feitioDe = (i) => TIPOS[i.t].nome + (FEITIOS[i.f] ? ` ${FEITIOS[i.f].nome[TIPOS[i.t].o ? 1 : 0]}${TIPOS[i.t].p ? 's' : ''}` : '') + (LINHAGENS[i.l] ? ` ${i.l === 'farpa' && TIPOS[i.t].o ? 'Farpado' : LINHAGENS[i.l].nome}` : '');
/** Refaz uma arma para a mão de quem joga: guarda raridade, nível, reforço, runa e extras. As outras peças ficam como estão. */
export function paraMao(quem, i) {
  const t = INICIAIS[quem]?.[0]; if (!i || i.g || !t || TIPOS[i.t]?.s !== 'arma' || i.t === t) return i; const n = TIPOS[t].nome; return { ...i, t, f: i.f ?? DE_FORA[i.t], n: i.n.replace(/\b(Espada|Montante|Machado|Maça|Alabarda|Martelo|Lança|Cajado)\b/, n) };
}
const POR = { peito: ['gibao', 'malha', 'brigantina', 'couraca'], elmo: ['capuz', 'ferro', 'bacinete', 'celada'], amuleto: ['dente', 'ambar', 'pedraluz', 'espora', 'osso', 'trevo', 'gato'] };
const SOBRENOME = [['da guarnição', 'de campo', 'de mercado', 'de ferro velho'], ['de Areal', 'da Barra', 'dos Salineiros', 'do Moinho'], ['do Alcaide velho', 'de Santa Cinza', 'da Condessa', 'do Mestre de Armas'], []];
const RELIQUIAS = { arma: ['Voto de Sal', 'Quebra-Nevoeiro', 'Última Badalada', 'Lume de Santa Cinza'], peito: ['Pele da Maré', 'Muralha de um Só', 'Mortalha do Bispo'], elmo: ['Olhos do Farol', 'Silêncio da Sé', 'Fronte de Bronze'], amuleto: ['Lágrima da Barca', 'Coração do Paul', 'Unha do Santo'] };
/** Propriedades extra das peças nobres e das relíquias. */
const EXTRAS = { arma: [['critico', 0.08], ['sorve', 2], ['recuo', 0.6], ['dano', 0.4]], peito: [['folego', 14], ['vida', 14], ['vel', 0.03], ['cura', 0.25]], elmo: [['folego', 12], ['critico', 0.05], ['vida', 10], ['sorte', 0.2]], amuleto: [['vida', 14], ['folego', 12], ['critico', 0.06], ['dano', 0.3]] };
/** O que cada senhor do ermo guardava. */
export const TESOUROS = { abade: { t: 'osso', r: 3, n: 'Dedo do Abade', x: [['vida', 25], ['cura', 0.4]] }, mae: { t: 'lanca', r: 3, n: 'Espinho do Breu', x: [['sorve', 4], ['critico', 0.12]] }, alcaide: { t: 'montante', r: 3, n: 'Montante do Alcaide', x: [['dano', 0.5], ['recuo', 0.6]] }, barqueiro: { t: 'coroa', r: 3, n: 'Coroa dos Afogados', x: [['vida', 30], ['critico', 0.1]] },
  viuva: { t: 'capuz', r: 3, n: 'Véu da Viúva', x: [['folego', 22], ['critico', 0.1]] }, fundidor: { t: 'couraca', r: 3, n: 'Peito do Fundidor', x: [['vida', 30], ['recuo', 0.5]] }, rei: { t: 'espada', r: 3, n: 'Espada do Rei Debaixo', x: [['critico', 0.14], ['sorve', 4], ['dano', 0.4]], e: 'gelo' }, bispo: { t: 'pedraluz', r: 3, n: 'Olho do Bispo', x: [['vida', 22], ['critico', 0.08]] }, cavaleiro: { t: 'montante', r: 2, n: 'Montante sem Senhor', x: [['critico', 0.08]] },
  examinador: { t: 'gato', r: 3, n: 'Lente do Examinador', x: [['critico', 0.1], ['folego', 16]] }, ausenda: { t: 'cajado', r: 3, n: 'Badalo de Ausenda', x: [['critico', 0.14], ['vida', 26], ['dano', 0.6]], e: 'gelo' },
  serpe: { t: 'alabarda', r: 3, n: 'Língua de Urrasca', x: [['critico', 0.12], ['sorve', 5], ['dano', 0.5]], e: 'fogo' }, reflexo: { t: 'espada', r: 3, n: 'A Outra Mão', x: [['critico', 0.22], ['dano', 0.4]], e: 'gelo' }, centuriao: { t: 'celada', r: 3, n: 'Elmo das Papoilas', x: [['vida', 26], ['folego', 18]] }, portatorre: { t: 'couraca', r: 3, n: 'Costado da Torre', x: [['vida', 36], ['recuo', 0.6]] }, marechal: { t: 'martelo', r: 3, n: 'Âncora do Marechal', x: [['dano', 0.8], ['critico', 0.12], ['recuo', 0.8]], e: 'fogo' }, lenhador: { t: 'machado', r: 3, n: 'Fome do Lenhador', x: [['sorve', 7], ['recuo', 0.6]], e: 'veneno' },
  // O Nome que Falta e as histórias que vêm com ele.
  fitaLia: { t: 'ambar', r: 3, n: 'Fita de Lia', x: [['vida', 35], ['cura', 0.5]] }, nomeTrocado: { t: 'gato', r: 3, n: 'Nome Trocado', x: [['dano', 0.7], ['sorve', 5]] }, badalo: { t: 'dente', r: 3, n: 'Badalo de Ausenda', x: [['dano', 1], ['critico', 0.1]] },
  apitoCasa: { t: 'ambar', r: 3, n: 'Apito de Tomé', x: [['vida', 28], ['cura', 0.4]] }, apitoVigia: { t: 'gato', r: 3, n: 'Vigia de Tomé', x: [['critico', 0.1], ['folego', 18]] }, lagrima: { t: 'dente', r: 3, n: 'Lágrima do Molde', x: [['dano', 0.6], ['critico', 0.05]] }, nomeMartim: { t: 'osso', r: 3, n: 'Nome de Martim', x: [['vida', 36], ['sorve', 2]] },
  varaPaul: { t: 'trevo', r: 3, n: 'Vara do Paul', x: [['sorte', 0.3], ['critico', 0.08]] }, conta12: { t: 'espora', r: 3, n: 'Décima Segunda Conta', x: [['vel', 0.04], ['folego', 22]] }, nomeDito: { t: 'pedraluz', r: 3, n: 'Nome Dito ao Ouvido', x: [['sorve', 3], ['folego', 20]] }, pedraBranca: { t: 'osso', r: 3, n: 'Pedra em Branco', x: [['vida', 24], ['cura', 0.5]] },
  alianca: { t: 'gato', r: 3, n: 'Aliança de Tadeu', x: [['sorve', 3], ['critico', 0.07]] },
};
/** Runa que cada senhor larga. */
export const RUNA_DE = { viuva: 'gelo', fundidor: 'fogo', bispo: 'veneno', rei: 'fogo', mae: 'veneno', serpe: 'fogo', reflexo: 'gelo', centuriao: 'fogo', lenhador: 'veneno', examinador: 'gelo', ausenda: 'fogo', portatorre: 'gelo', marechal: 'fogo' };
export const INICIAIS = { brites: ['alabarda', 'Alabarda da porta'], fernao: ['martelo', 'Martelo da forja'], mecia: ['lanca', 'Lança do paul'], gaspar: ['cajado', 'Cajado do guardião'] };

export const rpgNovo = (quem = 'brites') => ({ quem, nivel: 1, xp: 0, pontos: 0, forca: 0, vigor: 0, folego: 0, destreza: 0, fe: 0, lin: { farpa: 1, colosso: 1 }, saco: [], eq: { arma: { id: 1, t: INICIAIS[quem][0], r: 0, nv: 1, m: 0, n: INICIAIS[quem][1], x: [] }, seg: { id: 2, t: PRIMEIRA[quem][0], g: 1, r: 0, nv: 1, m: 0, n: PRIMEIRA[quem][1], x: [] }, elmo: null, peito: null, amuleto: null }, seq: 2, enc: {}, feitas: {}, conta: {}, dicas: {}, tal: {}, lume: 0, runas: { fogo: 0, gelo: 0, veneno: 0, sangue: 0 } });
export const SACO = 20, REFORCO = 5;

/** Dureza de cada terra, pela ordem das cidades. As que não estão aqui valem 0, como a Portagem. */
const ETAPA = { neve: 1, lumes: 1, roxo: 1, papoila: 2, reis: 2, azul: 3, brasa: 3, lua: 4, outono: 5 };
export const etapaDe = (terra) => ETAPA[terra] ?? (BIOMAS[terra] ? Math.max(1, BIOMAS[terra].perigo - 2) : 0);
export const ORIGEM = ['da Portagem', 'dos Cumes Brancos', 'de Rubral', 'de Vidral', 'de Altalua', 'de Carvalhosa'];
/** Quantas terras uma arma ou armadura está atrás do sítio onde se luta, e quanto perde por isso: 12 % por terra, 45 % no máximo. */
export const atraso = (R, i) => (!i || TIPOS[i.t].s === 'amuleto' ? 0 : Math.max(0, (R.etapa ?? 0) - (i.o ?? 0)));
export const perda = (R, i) => Math.min(0.45, atraso(R, i) * 0.12);
/** Ferro e moedas para temperar uma peça para a terra onde se está. */
export const custoTempera = (R, i) => { const d = atraso(R, i); return [d * 2 + i.r, d * (20 + 15 * i.r)]; };

/** Sorteia uma peça. `nv` é o perigo do sítio (1 a 5), `min` a raridade mínima. */
export function gera(R, nv, { min = 0, s = null, sorte = 0, t = null } = {}) {
  const k = 1 + sorte, a = Math.random(), p3 = 0.007 * nv * k, p2 = p3 + (0.03 + 0.04 * nv) * k, p1 = p2 + (0.17 + 0.05 * nv) * k; const r = Math.max(min, a < p3 ? 3 : a < p2 ? 2 : a < p1 ? 1 : 0), e = s ?? escolhe(['arma', 'arma', 'arma', 'peito', 'peito', 'elmo', 'elmo', 'amuleto']), g = e === 'arma' && (FAMILIAS.includes(t) || (!t && Math.random() < 0.42)) ? { g: 1 } : {}, tipo = g.g ? t ?? escolhe(FAMILIAS) : e === 'arma' ? INICIAIS[R.quem ?? 'brites'][0] : t ?? escolhe(POR[e]), T = TIPOS[tipo], f = e === 'arma' && Math.random() < 0.7 ? { f: escolhe(['leve', 'longa', 'pesada']) } : {}; if (e === 'arma' && Math.random() < [0.25, 0.6, 0.85, 1][r]) f.l = escolhe(ORDEM_LINHAGENS);
  const x = [], q = [...EXTRAS[T.s]]; for (let i = 1; i < r; i++) { const [c, v] = q.splice((Math.random() * q.length) | 0, 1)[0]; x.push([c, Math.round(v * (0.8 + Math.random() * 0.5) * 100) / 100]); } const eR = e === 'arma' && Math.random() < [0, 0.05, 0.22, 0.5][r] ? { e: escolhe(['fogo', 'gelo', 'veneno', 'sangue']) } : {}; return { ...eR, ...f, ...g, o: R.etapa ?? 0, id: ++R.seq, t: tipo, r, nv: prende(Math.round(nv), 1, 6), m: 0, n: r === 3 ? escolhe(RELIQUIAS[T.s]) : `${T.nome} ${escolhe(SOBRENOME[r])}`, x };
}
export const tesouro = (R, quem, nv) => paraMao(R.quem ?? 'brites', { id: ++R.seq, nv, m: 0, o: R.etapa ?? 0, ...(FAMILIAS.includes(TESOUROS[quem].t) ? { g: 1 } : {}), ...structuredClone(TESOUROS[quem]) });
/** Uma segunda arma feita para ser dada: o presente de um colégio ou a que já vinha às costas. */
export const segunda = (R, t, n, o = {}) => ({ id: ++R.seq, t, g: 1, r: 0, nv: 1, m: 0, o: R.etapa ?? 0, n, x: [], ...o });
export const primeiraSegunda = (R) => segunda(R, ...PRIMEIRA[R.quem ?? 'brites']);
/** Em que casa entra uma peça: a que combina com o que está na mão troca com ela; a outra fica às costas. */
export const casaDe = (R, i) => (TIPOS[i.t].s !== 'arma' ? TIPOS[i.t].s : !!i.g === !!R.eq.arma?.g ? 'arma' : 'seg');

/** Números de uma peça, já com raridade, nível e reforço. */
export function valores(i) {
  const T = TIPOS[i.t], v = {}, som = (k, q) => { v[k] = (v[k] ?? 0) + q; }; if (T.s === 'arma') { v.dano = T.dano + i.r * 0.3 + (i.nv - 1) * 0.1 + i.m * 0.15; const F = FEITIOS[i.f]; if (F?.dano) v.dano += F.dano; if (T.recuo || F?.recuo) v.recuo = (T.recuo ?? 0) + (F?.recuo ?? 0); if (T.luz) v.luz = T.luz * (1 + i.r); for (const k of ['magia', 'critico']) if (T[k]) v[k] = T[k] * (1 + i.r * 0.35); } else if (T.s === 'amuleto') { for (const k of ['folego', 'cura', 'vida', 'luz', 'vel', 'sorve', 'sorte', 'critico']) if (T[k]) v[k] = T[k] * (1 + i.r * 0.35 + i.m * 0.08); } else { v.vida = Math.round(T.vida * (1 + i.r * 0.35) + (i.nv - 1) * 2 + i.m * 3); v.defesa = T.defesa * (1 + i.r * 0.2) + i.m * 0.008; for (const k of ['folego', 'vel']) if (T[k]) v[k] = T[k]; }
  for (const [k, q] of i.x) som(k, q); return v;
}
/** Quantas moedas vale uma peça para quem a compra. */
export const valor = (i) => [5, 12, 32, 85][i.r] + (i.nv - 1) * 3 + i.m * 4 + (i.e ? 15 : 0);
/** Distância da mão à ponta de cada arma. */
const PONTA = { foice: 1.3, adagas: 0.5, arco: 0.7, vara: 0.86, espada: 1.05, montante: 1.7, machado: 0.95, maca: 0.95, alabarda: 1.95, martelo: 1.35, lanca: 2.4, cajado: 1.75 };
const LENTO = { brites: 1, fernao: 1.12, mecia: 0.95, gaspar: 1 };
/** Tudo o que a Sentinela vale com um dado equipamento. É só contas: a mochila usa-a para comparar. */
export function atributos(quem, R, melhorias, eq = R.eq) {
  const s = N.sentinelas[quem], T = TIPOS[eq.arma?.t ?? INICIAIS[quem][0]], F = FEITIOS[eq.arma?.f] ?? {}, L = LINHAGENS[eq.arma?.l], a = { dano: s.dano + escala(R, eq.arma) + (R.nivel - 1) * 0.03 + (melhorias?.has('gume') ? 0.6 : 0), vida: s.hp + R.vigor * 10 + (R.nivel - 1) * 2 + (melhorias?.has('cota') ? 35 : 0), defesa: 0, folego: N.heroi.folego + R.folego * 9, recupera: s.recupera * (1 + R.folego * 0.05), vel: 0, luz: s.luz, alcance: T.alcance + (F.alcance ?? 0), golpe: T.golpe * LENTO[quem] * (F.golpe ?? 1), custo: T.custo * (F.custo ?? 1), sorve: 0, critico: 0.03 + (R.destreza ?? 0) * 0.006, sorte: 0, linha: eq.arma?.l ?? null, sangue: 0, mal: (R.destreza ?? 0) * 0.05, magia: (R.fe ?? 0) * 0.06, firme: false, verga: 0, troco: 0, bebe: 0, cola: 0, recargaF: 1, recargaA: 1, ferve: 0, trovao: false, bebeSangue: false, veia: false, contagio: false, festim: false, cura: 0, recuo: 0,
    apara: N.heroi.apara, bloqueio: T.golpe > 0.55 ? 0.12 : 0, carrega: 1, aberta: 0, brasa: 0, recarga: R.nivel >= 5 ? 0.75 : 1, calor: 1, executa: false, danca: false, contragolpe: false, persiste: false, onda: false, habFogo: false, elem: eq.arma?.e ?? null, ponta: pontaDe(eq.arma?.t, eq.arma?.l) ?? PONTA[eq.arma?.t] ?? 1.5 }; L?.faz(a);
  let fio = 1; for (const e in eq) if (eq[e] && e !== 'seg') { const v = valores(eq[e]), f = 1 - perda(R, eq[e]); if (e === 'arma') fio = f; else for (const k of ['vida', 'defesa']) if (v[k]) v[k] *= f; for (const k in v) a[k] += v[k]; } for (const id in R.tal ?? {}) TALENTOS[id]?.faz(a); for (const k in R.lic ?? {}) LICOES[k]?.faz(a); if (R.bencao === 'forca') a.dano += 0.35; else if (R.bencao === 'pedra') a.defesa += 0.1; else if (R.bencao === 'vento') { a.vel += 0.08; a.folego += 20; } a.dano = Math.max(0, (1 + a.dano) * fio - 1); a.vel = s.vel * (1 + prende(a.vel, -0.15, 0.25)); a.defesa = prende(a.defesa, 0, 0.6); a.vida = Math.round(a.vida); a.folego = Math.round(a.folego); return a;
}
const pc = (v) => `${Math.round(v * 100)} %`, dez = (v) => `${Math.round((1 + v) * 10)}`;
/** Como cada atributo se escreve: rótulo e formato. */
export const ROTULOS = { dano: ['Dano', dez], golpe: ['Rapidez', (v) => (1 / v).toFixed(1).replace('.', ',')], alcance: ['Alcance', (v) => `${v.toFixed(1).replace('.', ',')} m`], vida: ['Vida', (v) => `${v}`], defesa: ['Defesa', pc], folego: ['Fôlego', (v) => `${v}`], vel: ['Velocidade', (v) => `${v.toFixed(1).replace('.', ',')} m/s`], critico: ['Golpe certeiro', pc], sorve: ['Vida por besta', (v) => `+${Math.round(v)}`], cura: ['Cura das ervas', (v) => `+${pc(v)}`], luz: ['Luz que trava', (v) => `${v.toFixed(1).replace('.', ',')} m`], recuo: ['Empurrão', (v) => `+${pc(v)}`], magia: ['Feitiços', (v) => `+${pc(v)}`], sangue: ['Sangue por golpe', pc], mal: ['Males', (v) => `+${pc(v)}`], bloqueio: ['Guarda', (v) => `+${pc(v)}`], bebe: ['Vida por golpe', (v) => `+${dez(v - 1)}`], sorte: ['Sorte', (v) => `+${pc(v)}`] };
/** Diferenças entre dois conjuntos de atributos: [rótulo, valor novo, sinal]. */
export function compara(a, b) { const l = []; for (const k in ROTULOS) { const [n, f] = ROTULOS[k], x = f(a[k]), y = f(b[k]); if (x !== y) l.push([n, x, y, Math.sign((b[k] - a[k]) * (k === 'golpe' ? -1 : 1))]); } return l; }
/** Nota única, para saber se uma peça é melhor do que a que se traz. */
export const nota = (a) => ((1 + a.dano) / a.golpe) * 26 * (1 + a.critico) * (0.7 + a.alcance * 0.1) + a.vida / (1 - a.defesa) * 0.55 + a.folego * 0.12 + a.vel * 5 + a.sorve * 3 + a.luz * 1.5 + a.cura * 12 + a.recuo * 6 + a.sorte * 12 + (a.elem ? 9 : 0) + a.sangue * 40 + a.magia * 14 + a.bebe * 9 + a.verga * 9 + a.troco * 6;
export const melhor = (quem, R, mel, i) => { const s = casaDe(R, i); if (s === 'seg') { const v = R.eq.seg; if (!v) return true; if (v.t !== i.t && v.g) return i.r > v.r; return nota(atributos(quem, R, mel, { ...R.eq, arma: i })) > nota(atributos(quem, R, mel, { ...R.eq, arma: v })) + 0.5; } if (s === 'arma' && i.g && i.t !== R.eq.arma.t) return i.r > R.eq.arma.r; return nota(atributos(quem, R, mel, { ...R.eq, [s]: i })) > nota(atributos(quem, R, mel)) + 0.5; };

// ---------- Experiência ----------
export const falta = (nivel) => 45 + nivel * 45;
export const XP = { afogado: 5, rastejo: 5, sineiro: 14, casco: 18, enforcado: 8, lanceiro: 12, abade: 160, mae: 170, alcaide: 200, barqueiro: 250, arqueiro: 10, escudeiro: 14, brasido: 9, carpideira: 13, gelado: 12, lobo: 9, tecedeira: 14, vulto: 14, semeador: 15, gargula: 20, ramudo: 20, draco: 18, alferes: 22, serpe: 620, examinador: 200, ausenda: 760, ferrugento: 22, escalador: 18, sapador: 24, tambor: 34, carneiro: 40, trabuco: 42, arpoeiro: 26, portatorre: 420, marechal: 900, reflexo: 560, centuriao: 540, lenhador: 640, cronica: 260, cavaleiro: 120, viuva: 280, fundidor: 320, rei: 420, bispo: 220, evento: 35, lugar: 20, limpo: 25, salvou: 25, noite: 60, fogo: 10, arca: 6 };
/** Habilidade de cada Sentinela: `raio` em metros, `dano` multiplica o golpe. */
export const HABIL = {
  brites: { nome: 'Varrimento', diz: 'Roda a arma e atinge tudo à volta.', dur: 0.62, bate: 0.42, raio: 3.9, dano: 1.8, forca: 10, espera: 12 }, fernao: { nome: 'Abalo', diz: 'Bate no chão e deixa as bestas tontas.', dur: 0.78, bate: 0.52, raio: 5, dano: 1.5, forca: 6, tonta: 1.8, espera: 14 },
  mecia: { nome: 'Estocada', diz: 'Atravessa tudo o que está à frente.', dur: 0.42, bate: 0, raio: 1.8, dano: 2.2, forca: 5, corre: 17, espera: 10 }, gaspar: { nome: 'Clarão', diz: 'A chama cega as bestas e fecha feridas.', dur: 0.8, bate: 0.5, raio: 7, dano: 1, forca: 5, tonta: 2.4, cura: 18, espera: 15 },
};
export const PONTOS = { forca: ['Força', 'Mais dano em cada golpe.'], vigor: ['Vigor', 'Mais 10 de vida.'], folego: ['Fôlego', 'Mais 9 de fôlego e recupera-se mais depressa.'], destreza: ['Destreza', 'Mais golpes certeiros e males que enchem mais depressa.'], fe: ['Fé', 'Feitiços e artes mais fortes.'] };

/** Encomendas da gente da Portagem. `conta` diz o que se mede; as que olham para o mundo contam o que já se fez. */
export const ENCOMENDAS = {
  estrada: { de: 'taberneiro', t: 'Notícias da estrada', d: 'Descobre 4 lugares.', conta: 'vistos', n: 4, ganha: { pao: 4 }, xp: 50, item: { min: 1, s: 'peito' } },
  cabecas: { de: 'taberneiro', t: 'Cabeças a prémio', d: 'Abate 3 bestas com nome.', conta: 'elite', n: 3, ganha: { ferro: 4 }, xp: 110, item: { min: 2, s: 'arma' } },
  serra: { de: 'taberneiro', t: 'Lume na serra', d: 'Acende 5 fogueiras de vigia.', conta: 'acesos', n: 5, ganha: { turfa: 12 }, xp: 70, item: { min: 1, s: 'elmo' } },
  flores: { de: 'boticaria', t: 'Flores da beira do caminho', d: 'Colhe 5 ervas claras.', conta: 'erva', n: 5, ganha: { ferro: 2 }, xp: 40, item: { min: 1, s: 'amuleto' } },
  cordas: { de: 'boticaria', t: 'Sossegar os enforcados', d: 'Abate 6 enforcados.', conta: 'enforcado', n: 6, ganha: { ervas: 4 }, xp: 70, item: { min: 2, s: 'amuleto' } },
  pontas: { de: 'ferreira', t: 'Ferro da guarda velha', d: 'Abate 4 lanceiros.', conta: 'lanceiro', n: 4, ganha: { ferro: 6 }, xp: 80, item: { min: 1, s: 'arma' } },
  cascos: { de: 'ferreira', t: 'Tábuas e cravos', d: 'Abate 3 cascos.', conta: 'casco', n: 3, ganha: { ferro: 5 }, xp: 80, item: { min: 2, s: 'peito' } },
  perdidos: { de: 'deao', t: 'Os que ficaram lá fora', d: 'Manda para a Portagem 3 grupos de gente perdida.', conta: 'salvos', n: 3, ganha: { pao: 6 }, xp: 90, item: { min: 2, s: 'elmo' } },
  guarda: { de: 'ferreira', t: 'Aço contra aço', d: 'Apara 8 golpes.', conta: 'aparou', n: 8, ganha: { ferro: 4, ouro: 30 }, xp: 80, item: { min: 2, s: 'arma' } },
  caminho: { de: 'taberneiro', t: 'Coisas da estrada', d: 'Resolve 3 acontecimentos no caminho.', conta: 'evento', n: 3, ganha: { ouro: 60, pao: 3 }, xp: 90, item: { min: 1, s: 'amuleto' } },
  cripta: { de: 'deao', t: 'O que está debaixo da Sé', d: 'Desce à cripta e vence o Bispo Emparedado.', conta: 'bispo', n: 1, ganha: { ouro: 120 }, xp: 180, item: { min: 2, s: 'elmo' } },
  terra: { de: 'deao', t: 'Terra limpa', d: 'Limpa 6 lugares.', conta: 'limpou', n: 6, ganha: { ervas: 3 }, xp: 110, item: { min: 2, s: null } },
};
/** Bestas com nome: a mais forte de cada lugar sem senhor. */
export const VETERANOS = { cruz: 'O Enforcado Velho', moinho: 'O Moleiro Afogado', areal: 'O Pai de Areal', valas: 'O Coveiro', carvao: 'O Carvoeiro Negro', lancas: 'O Alferes', dentes: 'O Rei da Corda', nau: 'O Contramestre', ermida: 'O Ermitão de Quatro Patas',
  estalagem: 'O Estalajadeiro', farol: 'O Faroleiro', lumes: 'A Colhedora', mina: 'O Capataz', colosso: 'O Último Canteiro', corvos: 'O Dono dos Corvos', aldeia: 'O Regedor Afogado', gigante: 'O Roedor de Ossos', brasal: 'O Vidreiro',
  urzes: 'A Loba das Urzes', covil: 'A Ninhada Velha', corrente: 'O Mestre das Correntes', legiao: 'O Porta-Estandarte', cerco: 'O Sapador', cabana: 'A Sombra do Mago', nome: 'O Sem-Nome', velas: 'O Lobo Moleiro', estrela: 'A Guarda da Estrela', lobos: 'O Pai da Alcateia', folhas: 'O Primeiro Folheado', escada: 'O Penitente de Pedra', ...VETERANOS_LONGE };
/** Perigo de cada lugar, de 1 a 7. */
export const PERIGO = { cruz: 1, moinho: 1, ermida: 1, valas: 1, areal: 2, carvao: 2, nau: 2, dentes: 3, lancas: 3, breu: 3, abadia: 3, torre: 4, estalagem: 2, farol: 2, lumes: 3, aldeia: 3, mina: 3, corvos: 4, colosso: 4, gigante: 4, brasal: 4, convento: 5, fornalha: 5, reis: 5, urzes: 4, corrente: 5, covil: 5, castelo: 6, legiao: 5, cerco: 5, arco: 6, cabana: 5, nome: 6, espelho: 6, lobos: 6, velas: 6, estrela: 7, folhas: 6, escada: 7, carvalho: 7, ...PERIGO_LONGE };
