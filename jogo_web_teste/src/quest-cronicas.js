// quest-cronicas.js — as histórias de cada terra: quem as conta, os passos, as escolhas e o que mudam na Portagem.
import { comTraje } from './entities-guarda-roupa.js';
import * as T from 'three';
import { longe, sorte, prende } from './core.js';
import { LUGAR, LUGARES, zona, alt, naCave, semente } from './core-mapa.js';
import { Figura } from './entities.js';
import { MAGO, PRINCESA } from './entities-tropa.js';
import { Obra } from './world-oficina.js';
import { gera, tesouro, XP } from './quest-itens.js';
import { CRONICAS_FIO, GENTE_FIO, OBJ_FIO } from './quest-fio.js';
import { finalDoFio, alma } from './core-cenas-fio.js';

export const cronNovas = () => ({ feito: {}, i: {}, n: {}, segue: null });
const L = (id, dx = 0, dz = 0) => ({ id, x: LUGAR[id].x + dx, z: LUGAR[id].z + dz });
const V = (x, z) => ({ id: null, x, z });

/** Quem conta. `quando` diz se já está à vista; recebe o passo em que a história vai (-1 por começar). */
export const GENTE = {
  violante: { nome: 'Violante, a ama', p: L('urzes', -5, 3), forma: () => ({ mulher: true, h: 1.6, pele: 0xd6a684, cabelo: ['longo', 0x9a9488], roupa: 0x5a4668, saia: 0.86, chapeu: ['touca', 0xe0d8c4] }) },
  leonor: { nome: 'Leonor de Urzal', p: L('castelo', 6, 10), forma: PRINCESA, quando: (i) => i >= 3 && i < 7 },
  mago: { nome: 'O homem sem nome', p: L('cabana', -4, 5), forma: MAGO },
  setimo: { nome: 'Sétimo, cabo da Legião', p: L('legiao', 3, 5), alma: true, forma: () => ({ h: 1.86, pele: 0xc8d6da, barba: 0xb8b0a8, roupa: 0x9a4038, roupa2: 0x5a4a44, ombro: 0xb8a070, saia: 0.42, chapeu: ['elmo', 0xb8a070], estilo: 'heroi' }) },
  brizida: { nome: 'Brízida, moleira da lua', p: L('velas', 5, 4), forma: () => ({ mulher: true, h: 1.7, pele: 0xc99a78, cabelo: ['tranca', 0xd8d4c8], roupa: 0x8f9cc0, roupa2: 0x3a4260, saia: 0.7, chapeu: ['touca', 0xf0ecd8] }) },
  regedor: { nome: 'O regedor das Folhas', p: L('folhas', -3, 4), forma: () => ({ h: 1.75, pele: 0x9a7a52, barba: 0xc8742a, barbaL: 1.4, cabelo: ['longo', 0xd88a2e], roupa: 0x6a5a34, roupa2: 0x3a3020, saia: 0.8 }) },
};
for (const k in GENTE) { const f = GENTE[k].forma; GENTE[k].forma = () => comTraje(f(), k === 'leonor' ? 'princesa' : k); }
Object.assign(GENTE, GENTE_FIO);
/**
 * Passos: `fala` (com quem), `usa` (pontos no chão, com `obj` e `acao`; `limpo` exige o lugar sem bestas; `ordem` obriga a seguir a sequência), `limpa` e `vence` (um lugar), `leva` (alguém segue contigo).
 * `texto` e `o` são a conversa. Cada escolha pode dar `da`, `feito` e `xp`.
 */
export const CRONICAS = {
  princesa: { nome: 'A Filha da Corrente', terra: 'roxo', dono: 'violante', passos: [
    { t: 'Fala com Violante, na Aldeia das Urzes', tipo: 'fala', quem: 'violante', texto: 'O rei de Urzal acorrentou um dragão no pátio para lhe guardar as muralhas. Quando o dragão deixou de comer, deu-lhe a filha por companhia. Eu criei essa menina. Traz-ma.', o: [{ t: 'Eu trago-a', sub: 'As correntes foram forjadas na Torre da Corrente.' }] },
    { t: 'Tira a chave mestra da Torre da Corrente', tipo: 'usa', limpo: 'corrente', acao: 'Tirar a chave mestra', obj: 'chave', pontos: [L('corrente', 2, 9)], diz: 'A chave abre os três grampos. Tem escamas agarradas.' },
    { t: 'Procura o covil de onde a trouxeram', tipo: 'usa', limpo: 'covil', acao: 'Levar o ovo frio', obj: 'ovo', pontos: [L('covil', 0, -4)], diz: 'O ovo está frio, mas pesa. Urrasca não guarda um castelo: espera que a soltem.' },
    { t: 'Fala com Leonor, sem acordar a serpe', tipo: 'fala', quem: 'leonor', texto: 'Baixo. Ela dorme com um olho. Não me guarda, sabes? Guardam-nos às duas. Tens a chave: parte as três correntes e ela vai-se embora. Ou mata-a, e o meu pai ganha.', o: [{ t: 'Vou decidir lá fora', sub: 'Parte as três correntes ou vence Urrasca.' }] },
    { t: 'Parte as três correntes ou vence Urrasca', tipo: 'serpe', acao: 'Partir a corrente', obj: 'grampo', pontos: [L('castelo', -14, 10), L('castelo', -10, -14), L('castelo', 10, -12)] },
    { t: 'Leva Leonor à Aldeia das Urzes', tipo: 'leva', quem: 'leonor', p: L('urzes', -3, 1), diz: 'Leonor vai contigo. A cavalo, sobe para a garupa.' },
    { t: 'Fala com Violante', tipo: 'fala', quem: 'violante', texto: (F) => (F.serpe === 'livre' ? 'Vi-a passar por cima do telhado e não tive medo. Leonor diz que quer ver o mar, e que sabe atirar.' : 'Está morta, a serpe? Então o rei já não tem muralha. Leonor diz que não volta, e que sabe atirar.'), o: [{ t: 'Que venha para a Portagem', sub: 'Leonor e quatro das Urzes juntam-se a vocês. De noite atira da muralha.', feito: { princesa: 'viva', grande: 1 }, da: { ouro: 160 }, gente: 5 }] },
  ] },
  mago: { nome: 'O Homem sem Nome', terra: 'azul', dono: 'mago', passos: [
    { t: 'Procura o mago na casa da Floresta Azul', tipo: 'fala', quem: 'mago', texto: 'Não me perguntes o nome. É esse o problema: a minha sombra levou-o e anda por aí a assinar com ele. Sem nome não acendo sequer uma vela.', o: [{ t: 'Como se apanha uma sombra?', sub: 'Com três pedras de lume e muita luz.' }] },
    { t: 'Apanha as três pedras de lume na floresta', tipo: 'usa', acao: 'Arrancar a pedra de lume', obj: 'lume', pontos: [V(-622, 1156), V(-604, 1262), V(-690, 1225)], vem: [['vulto', 2]], diz: 'As três pedras aquecem na mão.' },
    { t: 'Acende as runas da Pedra do Nome pela ordem', tipo: 'usa', ordem: true, acao: ['Acender a runa azul', 'Acender a runa verde', 'Acender a runa vermelha'], obj: 'runa', pontos: [L('nome', 9, -3), L('nome', -10, 4), L('nome', 0, -11)], vem: [['vulto', 2]], dica: 'O nome começa na água, passa pela folha e acaba no sangue.', diz: 'A pedra diz um nome em voz baixa. Do outro lado do lago, alguém responde.' },
    { t: 'Vence o reflexo no Espelho sem Fundo', tipo: 'vence', id: 'espelho' },
    { t: 'Volta à casa do mago com o nome', tipo: 'fala', quem: 'mago', texto: 'Tens. Ouço-o daí. Um nome é uma coisa que se dá ou se guarda, e eu não te posso obrigar.', o: [{ t: 'Devolver-lhe o nome', sub: 'Chama-se Anselmo. De noite atira gelo da muralha.', feito: { mago: 'livre', grande: 1 }, da: { ervas: 4 } }, { t: 'Guardar o nome para ti', sub: '3 pontos de atributo, 2 lumes de talento e uma runa de cada. Ele não te perdoa.', feito: { nome: 1, grande: 1 }, pontos: 3, lume: 2, runas: 1 }] },
  ] },
  legiao: { nome: 'A Guerra que Acabou', terra: 'papoila', dono: 'setimo', passos: [
    { t: 'Fala com o cabo no Acampamento da Legião', tipo: 'fala', quem: 'setimo', texto: 'Alto. Que dia é hoje? Duzentos anos? Então ninguém nos veio render. O centurião diz que só paramos quando os fogos de sinal acenderem. Nunca acenderam.', o: [{ t: 'Eu acendo-os', sub: 'São três, nas trincheiras do cerco.' }] },
    { t: 'Acende os três fogos de sinal nas trincheiras', tipo: 'usa', acao: 'Acender o fogo de sinal', obj: 'sinal', pontos: [L('cerco', -16, 8), L('cerco', 14, -12), L('cerco', 2, 20)], vem: [['lanceiro', 1], ['brasido', 1]], diz: 'Três fogos. Pela primeira vez, a trincheira inteira fica calada.' },
    { t: 'Recolhe o estandarte caído', tipo: 'usa', acao: 'Levantar o estandarte', obj: 'estandarte', pontos: [L('cerco', -3, -4)], vem: [['alferes', 1], ['escudeiro', 1]], diz: 'O pano ainda cheira a chuva. O centurião vai querê-lo de volta.' },
    { t: 'Rende o centurião no Arco-Mãe', tipo: 'vence', id: 'arco' },
    { t: 'Leva a notícia ao cabo Sétimo', tipo: 'fala', quem: 'setimo', texto: 'Está rendido? Então acabou. Fica com os planos das máquinas, a nós já não servem. E agora, o que nos mandas fazer?', o: [{ t: 'Descansem', sub: 'Deixam-te o ferro da Legião: 18 de ferro, 200 moedas e 2 pontos de atributo.', feito: { planos: 1 }, da: { ferro: 18, ouro: 200 }, pontos: 2 }, { t: 'Mais uma guarda, na minha porta', sub: 'Três legionários de sombra guardam a calçada todas as noites.', feito: { planos: 1, legiao: 1 } }] },
  ] },
  moinhos: { nome: 'A Farinha da Lua', terra: 'lua', dono: 'brizida', passos: [
    { t: 'Fala com a moleira dos Moinhos da Lua', tipo: 'fala', quem: 'brizida', texto: 'Moíamos luar. Ria-te, ria-te, mas a farinha brilhava e os lobos não passavam a cerca. Depois os do Castelo da Estrela levaram a lente, para verem mais longe. Viram.', o: [{ t: 'Vou buscá-la', sub: 'Primeiro, os lobos da cerca.' }] },
    { t: 'Limpa a Cerca dos Lobos', tipo: 'limpa', id: 'lobos' },
    { t: 'Tira a lente do Castelo da Estrela', tipo: 'usa', limpo: 'estrela', acao: 'Desmontar a lente', obj: 'lente', pontos: [L('estrela', 5, 5)], diz: 'Do outro lado do vidro, a lua olha para ti.' },
    { t: 'Solta as velas dos moinhos', tipo: 'usa', acao: 'Soltar as velas', obj: 'alavanca', pontos: [L('velas', -9, -6), L('velas', 12, -4), L('velas', 2, 14)], vem: [['lobo', 2]], diz: 'As velas rangem, e depois lembram-se.' },
    { t: 'Leva a lente à moleira', tipo: 'fala', quem: 'brizida', texto: 'Ouves? Estão a andar. A lente é tua tanto como minha: fazes dela um moinho ou uma arma.', o: [{ t: 'Fica no moinho', sub: '30 de pão, 6 ervas e quatro moleiros vão para a Portagem.', feito: { moinho: 1 }, da: { pao: 30, ervas: 6 }, gente: 4 }, { t: 'Vai para a muralha', sub: 'De noite, um raio de luar gela as bestas na calçada.', feito: { lente: 1 } }] },
  ] },
  carvalho: { nome: 'O Rei que Criou Raiz', terra: 'outono', dono: 'regedor', passos: [
    { t: 'Fala com o regedor da Vila das Folhas', tipo: 'fala', quem: 'regedor', texto: 'Não me apertes a mão, que cai. O Carvalho-Rei prometeu que ninguém aqui morria. Cumpriu: viramos madeira. E há um lenhador que descobriu que sabemos bem.', o: [{ t: 'O que quer o Carvalho?', sub: 'Está escrito nas lajes da Escada dos Penitentes.' }] },
    { t: 'Lê as lajes da Escada dos Penitentes', tipo: 'usa', acao: 'Ler a laje', obj: 'laje', pontos: [L('escada', -12, -10), L('escada', 4, 2), L('escada', 10, 14)], vem: [['ramudo', 1]], diz: 'As lajes dizem todas o mesmo: "Pedi que ficassem. Não perguntei como."' },
    { t: 'Vence o Lenhador Oco junto ao Carvalho-Rei', tipo: 'vence', id: 'carvalho' },
    { t: 'Ouve o Carvalho-Rei', tipo: 'usa', acao: 'Encostar a mão ao tronco', obj: 'raiz', pontos: [L('carvalho', -4, -17)], diz: '"Tens o cheiro de quem perde gente. Eu também tinha."' },
    { t: 'Diz ao regedor o que decides', tipo: 'fala', quem: 'regedor', texto: 'Falaste com ele. Vejo-te folhas no ombro. Então: ficamos ou vamos?', o: [{ t: 'Plantar um rebento na Portagem', sub: 'O rebento fica na praça. De noite curas-te sozinho e a guarda aguenta mais.', feito: { carvalho: 1 } }, { t: 'Cortar a raiz e levá-los', sub: 'Nove das Folhas voltam a ser gente e vão contigo. O Carvalho cala-se.', feito: { raiz: 1 }, gente: 9, da: { ouro: 120 } }] },
  ] },
};
Object.assign(CRONICAS, CRONICAS_FIO);
const COR = { azul: 0x5aa8ff, verde: 0x6ae08a, vermelho: 0xff5a4a, ouro: 0xffc86a };
/** Desenho de cada objeto de missão. O último número é a altura do brilho. */
const OBJ = {
  chave: (o) => { o.tubo(0.32, 0.4, 0.9, 0, 0.45, 0, 0x5b5a5e, 1, 8); o.bloco(0.07, 0.5, 0.07, 0, 1.25, 0, 0xc9a24a, 11); o.forma(new T.TorusGeometry(0.15, 0.04, 6, 14).translate(0, 1.6, 0), 0xc9a24a, 11); o.bloco(0.2, 0.07, 0.06, 0.1, 1.05, 0, 0xc9a24a, 11); }, ovo: (o) => { for (let i = 0; i < 12; i++) { const a = i * 0.52; o.forma(new T.CylinderGeometry(0.03, 0.05, 1, 5).rotateZ(1.3).translate(0.45, 0.14 + (i % 3) * 0.07, 0).rotateY(a), 0x5a4030, 4); } o.forma(new T.SphereGeometry(0.34, 16, 12).scale(1, 1.35, 1).translate(0, 0.55, 0), 0x6a4a8a, 0); },
  grampo: (o) => { for (let i = 0; i < 3; i++) o.forma(new T.ConeGeometry(0.07, 0.7, 6).rotateZ(2.7 + i * 0.3).translate((i - 1) * 0.2, 0.3, 0), 0x3a4040, 11); o.forma(new T.BoxGeometry(0.34, 0.4, 0.16).translate(0, 0.62, 0), 0x8a6a35, 11); o.forma(new T.TorusGeometry(0.15, 0.04, 6, 14).translate(0, 0.86, 0), 0x3a4040, 11); }, lume: (o) => { for (let i = 0; i < 5; i++) o.forma(new T.OctahedronGeometry(0.2 + (i === 0 ? 0.18 : 0)).scale(0.6, 1.8, 0.6).rotateZ((i - 2) * 0.24).translate((i - 2) * 0.22, 0.42 + (i === 0 ? 0 : 0.05), (i % 2) * 0.2), 0xffffff, 10, 1, 1); },
  runa: (o) => { o.bloco(0.9, 2.2, 0.42, 0, 1.1, 0, 0x5b5a5e, 1); o.bloco(0.5, 1.3, 0.46, 0, 1.2, 0, 0x4e4d51, 12); o.bloco(1.2, 0.3, 0.7, 0, 0.15, 0, 0x4e4d51, 1); }, sinal: (o) => { for (let i = 0; i < 3; i++) o.forma(new T.CylinderGeometry(0.05, 0.06, 1.7, 6).rotateX(0.3).translate(0, 0.75, -0.25).rotateY(i * 2.09), 0x3a4040, 11); o.forma(new T.CylinderGeometry(0.5, 0.26, 0.4, 12, 1, true).translate(0, 1.5, 0), 0x3a4040, 11); o.forma(new T.IcosahedronGeometry(0.32, 1).translate(0, 1.5, 0), 0x2a1c14, 8); },
  estandarte: (o) => { o.em(0, 0, 0); o.forma(new T.CylinderGeometry(0.05, 0.05, 4.2, 7).rotateZ(1.2).translate(1.5, 0.8, 0), 0x6b4a2e, 4); o.forma(new T.PlaneGeometry(1.6, 1.1, 6, 4).rotateZ(-0.35).rotateX(-0.9).translate(2.4, 0.8, 0.3), 0xa83226); o.forma(new T.PlaneGeometry(1.6, 1.1, 6, 4).rotateY(Math.PI).rotateZ(0.35).rotateX(-0.9).translate(2.4, 0.82, 0.32), 0xa83226); }, lente: (o) => { for (let i = 0; i < 3; i++) o.forma(new T.CylinderGeometry(0.05, 0.05, 1.9, 6).rotateX(0.32).translate(0, 0.85, -0.3).rotateY(i * 2.09), 0x8a6a35, 11); o.forma(new T.CylinderGeometry(0.22, 0.32, 2.2, 14).rotateX(0.9).translate(0, 1.9, 0.2), 0xb8953f, 11); o.forma(new T.CylinderGeometry(0.3, 0.3, 0.06, 18).rotateX(0.9).translate(0, 2.6, 1.05), 0xffffff, 5); },
  alavanca: (o) => { o.bloco(0.5, 0.5, 0.5, 0, 0.25, 0, 0x5b5a5e, 1); o.forma(new T.CylinderGeometry(0.05, 0.06, 1.5, 7).rotateZ(0.5).translate(-0.32, 1, 0), 0x6b4a2e, 4); }, laje: (o) => { o.bloco(1.3, 0.22, 0.9, 0, 0.5, 0, 0x75736b, 12, 0.35); o.bloco(0.5, 0.6, 0.4, 0, 0.2, -0.1, 0x5b5a5e, 1); }, raiz: (o) => { for (let i = 0; i < 6; i++) o.forma(new T.TorusGeometry(0.8 + i * 0.12, 0.12, 6, 14, 2.6).rotateY(i * 0.9).translate(Math.cos(i) * 0.4, 0, Math.sin(i) * 0.4), 0x5a3f28, 4); },
};

Object.assign(OBJ, OBJ_FIO);

export class Cronicas {
  constructor(jogo) { this.j = jogo; this.fig = {}; this.t = 0; this.objs = []; this.fuga = null; this.alvo = {}; this.livre = {}; const m = new T.MeshBasicMaterial({ color: COR.ouro, transparent: true, opacity: 0.8, depthWrite: false }), g = new T.RingGeometry(0.85, 1, 34).rotateX(-Math.PI / 2); this.aneis = Array.from({ length: 3 }, () => { const a = new T.Mesh(g, m); a.visible = false; jogo.cena.s.add(a); return a; }); this.sinal = Array.from({ length: 3 }, (_, i) => jogo.cena.poeBrasa(0, -90, 0, COR.ouro, 22, 9, () => (this.objs[i]?.on ? 0.8 : 0))); }
  get C() { return this.j.p.cron; }
  /** Em que passo vai: -1 por começar, o número de passos quando acabou. */
  passoDe(k) { return this.C.i[k] ?? -1; }
  acabou(k) { return this.passoDe(k) >= CRONICAS[k].passos.length; }
  atual(k) { return CRONICAS[k].passos[Math.max(0, this.passoDe(k))] ?? null; }
  /** Ponto livre junto do que está escrito: nenhum objeto fica dentro de uma parede. */
  #chao(p) { const k = `${p.x}|${p.z}`; return (this.livre[k] ??= (() => { const q = { x: p.x, y: alt(p.x, p.z), z: p.z, raio: 1 }; q.y = this.j.cena.sol.chao({ ...q, y: q.y + 0.5 }); this.j.cena.sol.afasta(q); return { x: q.x, y: alt(q.x, q.z), z: q.z }; })()); }
  /** Se esta história já se pode viver: a terra aberta, quem joga e o momento. */
  aberta(k) { const c = CRONICAS[k], P = this.j.p; return c.terra ? !!P.ermo.abertas[c.terra] : (!c.heroi || c.heroi === this.j.heroi.quem) && (c.quando?.(P) ?? true) && !this.j.vigilia.ensaio; }
  /** Se o passo de agora está em cena. As histórias soltas começam por um objeto, sem ninguém a pedi-las. */
  vive(k) { return !this.acabou(k) && (this.passoDe(k) > 0 || (!!CRONICAS[k].solta && this.aberta(k))) && !this.falta(k); }
  falta(k) { return this.atual(k)?.falta?.(this.j.p) ?? null; }
  /** O texto do passo, ou o que ainda o impede. */
  texto(k) { const s = this.atual(k); return this.falta(k) ?? (this.j.lances?.diz(k, s) ?? s.t); }
  segura() { return false; }
  novoDia() { this.#recolhe(); this.j.lances?.limpa(); }
  retoma() { this.#recolhe(); this.t = 0; this.fita = null; this.j.lances?.limpa(); }
  #recolhe() { for (const k in this.fig) this.fig[k].p = null; }
  /** O que falta ver em cada história, para o diário e o mapa. */
  lista() { const l = [this.j.jornada.linha()]; for (const k in CRONICAS) { const c = CRONICAS[k], i = this.passoDe(k), z = this.aberta(k); if ((i < 0 && !z) || (c.heroi && !z)) continue; l.push({ k, cor: c.cor, nome: c.nome, i, n: c.passos.length, fim: this.acabou(k), t: this.acabou(k) ? 'Contada.' : this.texto(k), segue: this.C.segue === k }); } return l; }
  segue(k) { this.C.segue = this.C.segue === k ? null : k; }
  onde(k) { const s = this.atual(k); if (!s) return null; if (s.onde) return s.onde; if (s.via || s.tipo === 'cerco' || s.tipo === 'chefe' || s.tipo === 'corre' || s.tipo === 'diz') return this.j.lances.onde(k, s); if (s.tipo === 'fala') return this.#chao(this.#casa(s.quem)); if (s.tipo === 'limpa' || s.tipo === 'vence') return LUGAR[s.id]; if (s.tipo === 'leva') return s.p; const n = this.C.n[k] ?? 0, h = this.j.heroi.p; if (s.limpo && !this.j.p.ermo.limpos[s.limpo]) return LUGAR[s.limpo]; const l = s.pontos.filter((_, i) => !(n & (1 << i))).map((q) => this.#chao(q)); if (s.ordem) return l[0]; return l.sort((a, b) => longe(a, h) - longe(b, h))[0] ?? null; }
  rumo() { const k = this.C?.segue; if (k === 'jornada') return this.j.jornada.rumo(); if (!k || this.acabou(k)) return null; if (!this.aberta(k) && this.passoDe(k) < 1) return null; const o = this.onde(k), s = this.atual(k); if (!o) return null; const f = s.pontos?.length > 1 ? ` (${this.#conta(k)} de ${s.pontos.length})` : ''; return { t: s.limpo && !this.j.p.ermo.limpos[s.limpo] ? `Limpa: ${LUGAR[s.limpo].nome}` : this.falta(k) ? this.falta(k) : this.texto(k) + f, x: o.x, z: o.z }; }
  marcas() { const l = this.j.jornada.marcas(); if (!this.C) return l; for (const k in CRONICAS) if (this.aberta(k) && !this.acabou(k)) { const o = this.onde(k); if (o) l.push({ k, nome: CRONICAS[k].nome, t: this.texto(k), x: o.x, z: o.z, nova: this.passoDe(k) < 0 }); } return l; }
  #conta(k) { let n = this.C.n[k] ?? 0, c = 0; while (n) { c += n & 1; n >>= 1; } return c; }
  #casa(q) { if (q === 'leonor' && this.passoDe('princesa') === 6) return L('urzes', -3, 1); const g = GENTE[q]; return typeof g.p === 'function' ? g.p(this.passoDe(g.k), this.C.feito) : g.p; }

  // ---------- Avançar ----------
  avanca(k) {
    const c = CRONICAS[k], s = this.atual(k); if (s?.filme) this.fita = { planos: s.filme }; this.C.i[k] = Math.max(0, this.passoDe(k)) + 1; this.C.n[k] = 0; if (this.C.i[k] === 1) this.C.segue = k; this.t = 0; if (s?.diz && s.tipo !== 'leva') this.j.vigilia.avisa(s.diz); const S = this.j.saque;
    if (this.acabou(k)) { if (this.C.segue === k) this.C.segue = (this.j.jornada.cap < 9 ? 'jornada' : Object.keys(CRONICAS).find((q) => this.passoDe(q) > 0 && !this.acabou(q))) ?? null; S.xp(XP.cronica); S.guarda(gera(this.j.p.rpg, 6, { min: 2, sorte: 0.8 })); this.j.diz('cronicaFim', { nome: c.nome }); } else { S.xp(45); const n = this.atual(k); if (n.tipo === 'leva') this.j.vigilia.avisa(n.diz); this.j.diz('cronica', { nome: c.nome, t: this.texto(k), novo: this.C.i[k] === 1 }); } S.revê?.();
  }
  #premio(e) { const P = this.j.p; if (e.feito) Object.assign(this.C.feito, e.feito); if (e.da) this.j.ermo.ganha(e.da); if (e.gente) { P.gente += e.gente; P.entraram += e.gente; this.j.diz('ganho', { texto: `+${e.gente} pessoas` }); } if (e.pontos) { P.rpg.pontos += e.pontos; this.j.diz('ganho', { texto: `+${e.pontos} pontos` }); } if (e.lume) P.rpg.lume += e.lume; if (e.xp) this.j.saque.xp(e.xp); if (e.reliquia) this.j.saque.guarda(tesouro(P.rpg, e.reliquia, Math.max(4, P.rpg.nivel * 0.5))); if (e.fim) this.fita = { planos: () => finalDoFio(this.j, e.fim, this.C.feito) }; if (e.runas) for (const r in P.rpg.runas) P.rpg.runas[r] += e.runas; if (e.feito?.legiao || e.feito?.carvalho) this.j.tropa.forma(); }
  fala(q) {
    const g = GENTE[q], k = Object.keys(CRONICAS).find((c) => !this.acabou(c) && this.atual(c)?.tipo === 'fala' && this.atual(c).quem === q); if (!k || (g.k && this.passoDe(k) < 1 && !this.aberta(k))) return { nome: g.nome, texto: this.#sobra(q), o: [] }; return this.#conversa(k, g.nome, this.atual(k));
  }
  /** Uma conversa com escolhas. `vai` abre outra pergunta, `erra` não avança e pode trazer bestas, `resp` é a última palavra de quem ouviu. */
  #conversa(k, nome, s) {
    const F = this.C.feito, tx = typeof s.texto === 'function' ? s.texto(F) : s.texto; return { nome, texto: tx, o: s.o.filter((e) => !e.se || e.se(F)).map((e) => ({ t: e.t, sub: e.sub, cor: e.cor, ok: true, f: () => { if (e.vai) return this.#conversa(k, nome, e.vai); if (e.erra) { if (e.vem) this.#vem(e, this.j.heroi.p); return { nome, texto: e.erra, o: [] }; } this.#premio(e); this.avanca(k); return e.resp ? { nome, texto: e.resp, o: [] } : null; } })) };
  }
  #sobra(q) { const F = this.C.feito, g = GENTE[q]; if (g.k) return (typeof g.sobra === 'function' ? g.sobra(F) : g.sobra) ?? 'Vai. Eu espero.'; const o = Object.values(CRONICAS).find((c) => c.dono === q), k = Object.keys(CRONICAS).find((c) => CRONICAS[c] === o), s = k && !this.acabou(k) ? this.atual(k).t : null; if (s) return `${s}. Eu espero aqui.`; return { violante: 'Vai com cuidado. E diz-lhe que coma.', leonor: 'Já vou.', mago: F.mago ? 'Anselmo. Digo-o todas as manhãs, só para ter a certeza.' : 'Não olhes para mim. Não tenho nada a dizer a quem me lê o nome.', setimo: F.legiao ? 'Guarda montada, Sentinela.' : 'Silêncio na linha. Que bom.', brizida: 'Leva um pão para o caminho. Cuidado, que ilumina.', regedor: F.carvalho ? 'Ele pergunta pelo rebento. Rega-o.' : 'Olha: cinco dedos. Já nem me lembrava da conta.' }[q] ?? ''; }
  /** Uma ação num ponto. As que pedem ordem recomeçam quando se falha. */
  #usa(k, i) {
    const s = this.atual(k), q = this.#chao(s.pontos[i]), n = this.C.n[k] ?? 0; if (s.ordem && i !== this.#conta(k)) { this.C.n[k] = 0; this.j.diz('runaErrada', { p: q }); this.j.vigilia.avisa(s.dica, true); this.#vem(s, q); return; } this.C.n[k] = n | (1 << i); this.j.diz('objeto', { p: q, obj: s.obj }); const c = this.#conta(k); if (s.pistas) this.j.diz('fala', { nome: `Pista ${c} de ${s.pontos.length}`, texto: s.pistas[i], o: [] });
    if (s.tipo === 'serpe') { const b = this.j.bestas.vivas.find((x) => x.t === 'serpe'); if (c === s.pontos.length) { this.#solta(b); return; } if (b) { b.m.dorme = 0; b.zanga = 60; b.alvo = 'heroi'; } this.j.vigilia.avisa(c === 1 ? 'Partiste a primeira. Urrasca acordou.' : 'Mais uma. Ela já não sabe a quem atacar.', true); return; }
    if (c >= s.pontos.length) this.avanca(k); else if (s.vem) this.#vem(s, q);
  }
  #vem(s, q) { const nv = this.j.saque.perigo('urzes'); for (const [t, n] of s.vem ?? []) for (let i = 0; i < n; i++) { const a = sorte(0, 6.28), d = sorte(6, 9), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (Math.abs(alt(x, z) - q.y) > 3) continue; const b = this.j.bestas.nasce(t, x, z, true, { id: 'cron', x: q.x, z: q.z, r: 9, nv }); if (b) b.zanga = 20; } }
  #solta(b) { const j = this.j, B = j.bestas, E = j.p.ermo, p = b ? { ...b.p } : L('castelo'); if (b) { const i = B.l.indexOf(b); B.tira(i); const g = j.ermo.grupos.castelo; if (g) j.ermo.grupos.castelo = g.filter((x) => x !== b); } j.ermo.chefe = null; E.limpos.castelo = 1; for (const x of j.ermo.grupos.castelo ?? []) if (x.hp > 0) B.fere(x, 99, x.p, 1); this.C.feito.serpe = 'livre'; this.fuga = { t: 0, x: p.x, y: p.y ?? alt(p.x, p.z), z: p.z, r: b?.rumo ?? 0 }; j.diz('serpeLivre', { p: { x: p.x, y: this.fuga.y, z: p.z } }); j.vigilia.avisa('A última corrente caiu. Urrasca abre as asas.'); j.saque.xp(XP.serpe); this.avanca('princesa'); }

  passo(dt) {
    const j = this.j, P = j.p, C = this.C; if (P.fase === 'menu' || !C) return; if (this.fita && !j.filme.corre && !j.parado) { const f = this.fita; this.fita = null; if (!j.manual || j.verFilme) return j.filme.toca(f.planos(), f.fim ?? null); } if ((this.t -= dt) > 0) return; this.t = 0.3; const E = P.ermo, h = j.heroi.p; if (naCave(h.x)) return;
    for (const k in CRONICAS) { const i = this.passoDe(k); if (i < 1 || this.acabou(k)) continue; const s = this.atual(k); if (s.tipo === 'espera') { if (s.feitoSe(P)) this.avanca(k); continue; } if ((s.tipo === 'limpa' || s.tipo === 'vence') && E.limpos[s.id]) this.avanca(k); else if (s.tipo === 'serpe' && E.limpos.castelo) { C.feito.serpe ??= 'morta'; this.avanca(k); } else if (s.tipo === 'leva') { const f = this.fig[s.quem]; if (f?.p && longe(f.p, s.p) < 14 && longe(h, s.p) < 16) { this.avanca(k); f.p = null; } } }
  }
  sugere(h, poe, l) {
    const C = this.C; if (!C) return; const j = this.j, E = j.p.ermo, bravo = j.bestas.vivas.some((b) => b.alvo === 'heroi' && longe(b.p, h.p) < 13);
    for (const q in this.fig) { const f = this.fig[q]; if (!f.on || this.#acompanha(q)) continue; const n = l.length; poe({ ...f.p }, 2.8, bravo ? 'Há bestas demasiado perto' : `Falar: ${GENTE[q].nome}`, () => j.diz('fala', this.fala(q)), !bravo); if (l.length > n) l.at(-1).antes = 1; }
    for (const k in CRONICAS_FIO) if (this.vive(k)) { const s = this.atual(k); if (s.tipo === 'escolta' || s.tipo === 'cerco' || s.tipo === 'chefe' || s.tipo === 'corre') j.lances.sugere(h, poe, l, k, s); else if (s.tipo === 'diz') { const p = this.#chao(s.p), n = l.length; if (longe(p, h.p) < 6) { poe(p, 3, s.acao, () => j.diz('fala', this.#conversa(k, s.nome, s)), !bravo); if (l.length > n) l.at(-1).antes = 1; } } }
    for (const o of this.objs) if (o.on) { const s = this.atual(o.k), limpo = !s.limpo || E.limpos[s.limpo], n = l.length; poe(o.p, 2.6, limpo ? (Array.isArray(s.acao) ? s.acao[o.i] : s.acao) : 'Limpa primeiro o lugar', () => this.#usa(o.k, o.i), limpo); if (l.length > n) l.at(-1).antes = 1; }
  }
  #acompanha(q) { return q === 'leonor' && this.passoDe('princesa') >= 1 && this.atual('princesa')?.tipo === 'leva'; }

  // ---------- Desenho ----------
  anima(dt) {
    const j = this.j, P = j.p, C = this.C, h = j.heroi; if (!C) return; const menu = P.fase === 'menu', t = j.cena.t;
    for (const q in GENTE) {
      const g = GENTE[q], k = g.k ?? Object.keys(CRONICAS).find((c) => CRONICAS[c].dono === q) ?? 'princesa', i = this.passoDe(k), casa = this.#casa(q), pode = !menu && (!g.k || (this.aberta(k) && !j.filme?.corre && !naCave(h.p.x))) && (!g.quando || g.quando(i, C.feito)); let f = this.fig[q]; const vai = this.#acompanha(q), d = f?.p ? longe(f.p, h.p) : longe(casa, h.p); if (!f) { if (!pode || d > 70) continue; if (g.k && this.fez === t) continue; this.fez = t; f = this.fig[q] = { f: new Figura(g.forma()), p: null, v: 0, r: 0 }; if (g.k) { if (typeof g.alma === 'function' ? g.alma(C.feito) : g.alma) alma(f.f, 0.72); } else if (g.alma) { f.f.mat.transparent = true; f.f.mat.opacity = 0.66; } j.cena.s.add(f.f.no); }
      if (g.k && f.p && f.cx !== casa.x) f.p = null; if (!f.p) { f.cx = casa.x; f.p = { ...this.#chao(casa) }; if (vai) f.p = { x: h.p.x - 1, y: h.p.y, z: h.p.z - 1 }; f.f.rumo = null; } const on = (f.on = pode && longe(f.p, h.p) < (vai ? 300 : 75)); f.f.no.visible = on; if (!on) continue;
      if (vai) { const dist = longe(f.p, h.p); if (h.sela) { const r = j.cavalo.rumo; f.p.x = j.cavalo.p.x - Math.sin(r) * 0.5; f.p.z = j.cavalo.p.z - Math.cos(r) * 0.5; f.p.y = j.cavalo.p.y; f.f.anda(dt, 0); f.f.age('monta', 0); f.f.põe({ q: [0, 0, 0], pD: [-0.95, 0, -0.62], cD: [1.15], pE: [-0.95, 0, 0.62], cE: [1.15] }); f.f.rumo = r; f.f.montada = true; f.f.anima(dt, f.p, r); j.cavalo.senta(f.f, -0.46); continue; } if (f.f.montada) { f.f.montada = false; f.f.no.rotation.set(0, f.r ?? 0, 0); } if (dist > 28) { f.p.x = h.p.x - Math.sin(h.rumo) * 3; f.p.z = h.p.z - Math.cos(h.rumo) * 3; } f.v += ((dist > 2.6 ? prende(dist * 1.5, 2.4, 8.5) : 0) - f.v) * Math.min(1, dt * 6); if (f.v > 0.2) { f.r = Math.atan2(h.p.x - f.p.x, h.p.z - f.p.z); f.p.x += Math.sin(f.r) * f.v * dt; f.p.z += Math.cos(f.r) * f.v * dt; f.p.raio = 0.35; j.cena.sol.afasta(f.p); } f.p.y = j.cena.sol.chao({ ...f.p, y: f.p.y + 0.4 }); f.f.anda(dt, f.v); f.f.anima(dt, f.p, f.r); continue; }
      f.f.anda(dt, 0); f.f.anima(dt, f.p, d < 9 ? Math.atan2(h.p.x - f.p.x, h.p.z - f.p.z) : 0.6);
    }
    this.#objetos(t, menu); this.#foge(dt);
  }
  /** Só há três objetos à vista de cada vez: os do passo mais perto. */
  #objetos(t, menu) {
    const h = this.j.heroi.p, l = []; if (!menu) for (const k in CRONICAS) { const s = this.passoDe(k) > 0 || CRONICAS[k].solta ? (this.vive(k) ? this.atual(k) : null) : null; if (!s?.pontos || (s.tipo === 'serpe' && this.C.feito.serpe)) continue; s.pontos.forEach((p, i) => { const q = this.#chao(p); if (longe(q, h) < 90) l.push({ k, i, s, p: q, feito: !!((this.C.n[k] ?? 0) & (1 << i)) }); }); } l.sort((a, b) => longe(a.p, h) - longe(b.p, h));
    for (let i = 0; i < 3; i++) { const q = l[i], o = (this.objs[i] ??= { on: false }), a = this.aneis[i], id = q ? `${q.k}${q.s.obj}${q.i}` : null; if (o.id !== id) { if (o.m) o.m.visible = false; o.id = id; if (q) { this.moldes ??= {}; const c = `${q.s.obj}${i}`; o.m = this.moldes[c] ??= (() => { const O = new Obra(semente(5)); OBJ[q.s.obj](O); const m = O.fim(this.j.cena); m.matrixAutoUpdate = true; return m; })(); o.m.visible = true; o.m.position.set(q.p.x, q.p.y - 0.04, q.p.z); o.m.rotation.y = q.i * 2.1; } } o.on = !!q && !q.feito; if (q) Object.assign(o, { k: q.k, i: q.i, p: q.p }); a.visible = o.on; if (o.on) { a.position.set(q.p.x, q.p.y + 0.09, q.p.z); a.scale.setScalar(1.25 + Math.sin(t * 3) * 0.1); const S = this.sinal[i]; S.x = q.p.x; S.y = q.p.y + 1.6; S.z = q.p.z; S.c = q.s.obj === 'runa' ? [COR.azul, COR.verde, COR.vermelho][q.i] : q.s.obj === 'lume' ? COR.azul : COR.ouro; if (Math.random() < 0.16) this.j.cena.solta(q.p.x + sorte(-0.4, 0.4), q.p.y + 0.5, q.p.z + sorte(-0.4, 0.4), 1, q.s.obj === 'runa' ? [[0.4, 1.1, 2.4], [0.5, 2, 0.7], [2.4, 0.5, 0.35]][q.i] : q.s.obj === 'lume' ? [0.5, 1.2, 2.4] : [2, 1.4, 0.5], { f: 0.2, tam: 0.1, sobe: 1.4, g: -0.2, vida: 1.3 }); } if (q?.feito && (q.s.obj === 'sinal' || q.s.obj === 'runa') && Math.random() < 0.6) this.j.cena.solta(q.p.x, q.p.y + (q.s.obj === 'sinal' ? 1.7 : 2.4), q.p.z, 1, q.s.obj === 'sinal' ? [2.4, 0.9, 0.22] : [[0.4, 1.1, 2.4], [0.5, 2, 0.7], [2.4, 0.5, 0.35]][q.i], { f: 0.4, tam: 0.34, sobe: 2.2, g: -0.5, vida: 0.7, forma: 2 }); }
  }
  #foge(dt) { const q = this.fuga; if (!q) return; q.t += dt; const f = (this.dragao ??= this.j.bestas.molde('serpe')), k = q.t, sobe = Math.max(0, k - 1.2); f.no.visible = k < 14; if (k >= 14) { this.fuga = null; return; } q.r += dt * 0.32; q.x += Math.sin(q.r) * Math.min(sobe * 5, 17) * dt; q.z += Math.cos(q.r) * Math.min(sobe * 5, 17) * dt; f.voo = 1; f.anda(dt, 0); f.age(k < 1.2 ? 'carrega' : 'voa', Math.min(1, k)); f.anima(dt, { x: q.x, y: q.y + sobe * sobe * 0.55, z: q.z }, q.r); }
}
