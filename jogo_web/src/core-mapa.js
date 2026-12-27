// core-mapa.js — a terra toda em números: relevo, estradas, lugares, ruas e bosque. A simulação e o desenho leem os mesmos valores.
import { prende } from './core.js';
import { terrainHeight, guardaChao, patamar } from './terrainHeight.js';
import { leito, reabre, noRio, aguaRio, travessias, fazPonte, tabuleiro } from './core-rios.js';
import { BOCAS_FIXAS } from './core-recantos-fixos.js';

/** Quadrado de 2048 m. +z é o norte; no ecrã do mapa o leste fica em -x. `celas` é a grelha de 32 m do que já se explorou. */
export const MAPA = { x0: -1024, z0: -150, lado: 2048, passo: 4, n: 513, celas: 64, borda: 992, norte: 1864 };
/** Debaixo da terra: tudo o que está para lá de `x` é a cripta, com chão próprio. `alt` é trocado por quem a constrói. */
export const CAVE = { x: 7400, ox: 8000, oz: 200, alt: () => 0 };
/** O mundo inteiro: 6144 m de lado, 6 por 6 quilómetros. A folha de cima é o miolo; o resto é gerado por setores de 128 m (ver core-longe.js). */
export const MUNDO = { x0: -3072, z0: -662, lado: 6144, setor: 128, borda: 3034, norte: 5444 };
/** Quem responde pelas terras de fora da folha do miolo. core-longe.js preenche-o ao carregar. */
export const FORA = { alt: () => 0, estrada: () => 99, vala: () => 0, regiao: () => 'arcos', bosque: () => 0 };
/** O ponto está na folha do miolo? */
export const noMiolo = (x, z) => x >= -1024 && x <= 1024 && z >= -150 && z <= 1898;
/** As cidades a defender depois da Portagem, pela ordem em que pedem ajuda. Cada uma fica numa terra do mapa, num vale escavado à cota 0: `x, z` é o meio da muralha, o norte é o campo. `via` liga o portão do sul à estrada mais próxima. */
export const SITIOS = [
  { id: 'penhalta', nome: 'Penhalta', terra: 'neve', abre: ['neve'], x: 320, z: 696, via: [[254, 587], [272, 606], [300, 622], [318, 640]] },
  { id: 'rubral', nome: 'Rubral', terra: 'papoila', abre: ['reis', 'papoila'], x: -880, z: 570, via: [[-819, 470], [-838, 482], [-866, 494], [-880, 512]] },
  { id: 'vidral', nome: 'Vidral', terra: 'azul', abre: ['brasa', 'azul'], x: -510, z: 1210, via: [[-512, 1103], [-514, 1122], [-511, 1144]] },
  { id: 'altalua', nome: 'Altalua', terra: 'lua', abre: ['lua'], x: -110, z: 1240, via: [[-111, 1126], [-114, 1150], [-111, 1176]] },
  { id: 'carvalhosa', nome: 'Carvalhosa', terra: 'outono', abre: ['outono'], x: 430, z: 1360, via: [[430, 1250], [434, 1272], [431, 1296]] },
];
/** O sítio que está em jogo: a fortaleza, as vagas e a Hoste medem tudo a partir daqui. */
export const PENHA = { x: SITIOS[0].x, z: SITIOS[0].z };
/** Caminho de cada coluna inimiga dentro de um sítio, do cimo do campo até à sua porta. */
export const COLUNAS = [[[-20, 112], [-26, 82], [-23, 48], [-16, 20], [-15, 6]], [[0, 114], [3, 82], [-3, 50], [2, 22], [0, 6]], [[20, 112], [27, 82], [22, 48], [16, 20], [15, 6]]];
/** Sítio que contém o ponto, com `m` metros de folga, ou nulo. */
export const sitio = (x, z, m = 0) => { for (const s of SITIOS) if (Math.abs(x - s.x) < 46 + m && z > s.z - 38 - m && z < s.z + 120 + m) return s; return null; };
export const naCave = (x) => x > CAVE.x;
export const CIDADE = { x: 60, z0: -121, z1: 0 };
export const suave = (a, b, v) => { const t = prende((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mist = (a, b, t) => a + (b - a) * t;
const pica = (x, y) => { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const ruido = (x, y) => { const i = Math.floor(x), k = Math.floor(y); let u = x - i, v = y - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mist(mist(pica(i, k), pica(i + 1, k), u), mist(pica(i, k + 1), pica(i + 1, k + 1), u), v); };
/** Sorteio com semente: o mundo é sempre o mesmo. */
export const semente = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Lugares da terra. `sobe` ergue o sítio acima do que o rodeia, `y` fixa-lhe a altura, `fogo` é a fogueira de vigia. */
export const LUGARES = [
  { id: 'cruz', nome: 'Cruz dos Enforcados', x: 0, z: 124, r: 13, y: 5, fogo: [6, 5] },
  { id: 'moinho', nome: 'Moinho do Cego', x: 74, z: 178, r: 17, sobe: 3, fogo: [-8, -9] },
  { id: 'areal', nome: 'Areal queimado', x: -122, z: 154, r: 33, fogo: [3, 3] },
  { id: 'valas', nome: 'Valas da Peste', x: -226, z: 166, r: 21, fogo: [13, -10] },
  { id: 'breu', nome: 'Clareira do Breu', x: 176, z: 246, r: 21, fogo: [-14, -10] },
  { id: 'carvao', nome: 'Carvoaria', x: 92, z: 292, r: 14, fogo: [-6, -6] },
  { id: 'lancas', nome: 'Campo das Lanças', x: -190, z: 296, r: 38, fogo: [22, -14] },
  { id: 'abadia', nome: 'Abadia de Santa Cinza', x: 14, z: 338, r: 34, sobe: 8, fogo: [-11, -28] },
  { id: 'torre', nome: 'Torre do Alcaide', x: 200, z: 398, r: 26, sobe: 10, fogo: [-3, -25] },
  { id: 'dentes', nome: 'Círculo dos Dentes', x: -76, z: 412, r: 19, sobe: 4, fogo: [12, -12] },
  { id: 'nau', nome: 'Nau Santa Bárbara', x: 104, z: 52, r: 15, y: -0.45, fogo: [-9, 9] },
  { id: 'ermida', nome: 'Ermida do Paul', x: -96, z: 40, r: 12, y: 0.4, fogo: [5, -7] },
  { id: 'estalagem', nome: 'Estalagem Vazia', x: 250, z: 134, r: 15, fogo: [-9, 6] },
  { id: 'farol', nome: 'Farol Cego', x: 420, z: 112, r: 14, sobe: 4, fogo: [-8, 6] },
  { id: 'lumes', nome: 'Cova dos Lumes', x: 384, z: 322, r: 25, fogo: [-15, -12] },
  { id: 'mina', nome: 'Mina da Fome', x: 418, z: 486, r: 20, sobe: 3, fogo: [-11, -9] },
  { id: 'colosso', nome: 'Colosso Caído', x: 254, z: 592, r: 27, fogo: [-17, -13] },
  { id: 'convento', nome: 'Convento da Neve', x: 176, z: 742, r: 32, sobe: 9, fogo: [-9, -27] },
  { id: 'corvos', nome: 'Passo dos Corvos', x: 12, z: 694, r: 16, sobe: 5, fogo: [8, -8] },
  { id: 'aldeia', nome: 'Aldeia Afundada', x: 40, z: 542, r: 30, y: -1.12, fogo: [-24, -13], fy: 1 },
  { id: 'gigante', nome: 'Ossos do Gigante', x: -134, z: 642, r: 28, fogo: [18, -12] },
  { id: 'brasal', nome: 'Vila de Brasal', x: -326, z: 498, r: 36, fogo: [17, -19] },
  { id: 'fornalha', nome: 'Fornalha dos Mortos', x: -404, z: 652, r: 32, sobe: 6, fogo: [13, -23] },
  { id: 'reis', nome: 'Necrópole dos Reis', x: -406, z: 270, r: 40, fogo: [27, -15] },
  { id: 'urzes', nome: 'Aldeia das Urzes', x: 626, z: 468, r: 30, sobe: 2, fogo: [-20, -8] },
  { id: 'castelo', nome: 'Castelo de Urzal', x: 828, z: 640, r: 44, sobe: 25, fogo: [-10, -36] },
  { id: 'covil', nome: 'Covil da Serpe', x: 884, z: 424, r: 34, sobe: 6, fogo: [-24, 12] },
  { id: 'corrente', nome: 'Torre da Corrente', x: 668, z: 742, r: 22, sobe: 9, fogo: [12, -12] },
  { id: 'legiao', nome: 'Acampamento da Legião', x: -640, z: 292, r: 30, fogo: [16, 12] },
  { id: 'arco', nome: 'Arco-Mãe', x: -808, z: 420, r: 48, sobe: 6, fogo: [30, -26] },
  { id: 'cerco', nome: 'Trincheiras do Cerco', x: -716, z: 622, r: 40, fogo: [20, 20] },
  { id: 'cabana', nome: 'Casa do Mago', x: -548, z: 1098, r: 24, sobe: 2, fogo: [-14, -10] },
  { id: 'espelho', nome: 'Espelho sem Fundo', x: -786, z: 1262, r: 36, y: -1.15, fogo: [26, -18], fy: 1 },
  { id: 'nome', nome: 'Pedra do Nome', x: -620, z: 1470, r: 30, sobe: 8, fogo: [14, -20] },
  { id: 'velas', nome: 'Moinhos da Lua', x: -70, z: 1130, r: 28, sobe: 5, fogo: [-16, -14] },
  { id: 'estrela', nome: 'Castelo da Estrela', x: 84, z: 1390, r: 38, sobe: 20, fogo: [-8, -31] },
  { id: 'lobos', nome: 'Cerca dos Lobos', x: 206, z: 1150, r: 24, fogo: [-13, 9] },
  { id: 'folhas', nome: 'Vila das Folhas', x: 560, z: 1210, r: 30, sobe: 2, fogo: [-20, 6] },
  { id: 'carvalho', nome: 'Carvalho-Rei', x: 744, z: 1462, r: 46, sobe: 12, fogo: [-28, -26] },
  { id: 'escada', nome: 'Escada dos Penitentes', x: 872, z: 1184, r: 30, sobe: 22, fogo: [-18, -14] },
];
export const LUGAR = Object.fromEntries(LUGARES.map((l) => [l.id, l]));
/** Estradas que saem do miolo. O último ponto de cada uma fica na borda e continua lá fora. */
export const SAIDAS = [
  [[420, 112], [500, 64], [640, 30], [800, 10], [920, 0], [1024, 0]], [[884, 424], [940, 430], [1024, 440]], [[872, 1184], [940, 1192], [1024, 1190]], [[744, 1462], [774, 1600], [750, 1760], [760, 1898]],
  [[84, 1390], [58, 1540], [84, 1720], [60, 1898]], [[-620, 1470], [-656, 1620], [-632, 1770], [-640, 1898]], [[-706, 1202], [-800, 1176], [-900, 1200], [-1024, 1230]], [[-808, 420], [-900, 432], [-1024, 450]], [[-226, 166], [-330, 118], [-440, 70], [-560, 50], [-700, 30], [-860, 10], [-1024, 0]],
];
export const TRILHOS = [
  [[0, 74], [2, 98], [0, 124]], [[0, 124], [30, 146], [52, 170], [74, 178], [112, 204], [148, 222], [176, 246]], [[176, 246], [196, 300], [206, 350], [200, 398]],
  [[0, 124], [-44, 126], [-86, 140], [-122, 154], [-174, 158], [-226, 166]], [[-122, 154], [-150, 214], [-190, 296]], [[0, 124], [-16, 176], [10, 232], [-8, 284], [14, 338]],
  [[14, 338], [-30, 372], [-76, 412]], [[-76, 412], [-128, 356], [-190, 296]], [[10, 232], [50, 262], [92, 292], [136, 338], [200, 398]],
  [[74, 178], [130, 164], [190, 140], [250, 134], [330, 132], [420, 112]], [[250, 134], [306, 190], [352, 260], [384, 322], [410, 400], [418, 486]], [[200, 398], [290, 420], [360, 456], [418, 486]],
  [[200, 398], [222, 470], [236, 530], [254, 592], [226, 668], [176, 742]], [[-76, 412], [-70, 470], [-44, 516], [-2, 530], [40, 542]], [[-44, 516], [-52, 590], [-24, 644], [12, 694], [90, 706], [176, 742]],
  [[-52, 590], [-94, 612], [-134, 642], [-210, 610], [-268, 548], [-326, 498]], [[-226, 166], [-300, 190], [-356, 232], [-406, 270], [-400, 350], [-366, 430], [-326, 498], [-360, 580], [-404, 652]], [[-190, 296], [-236, 370], [-290, 436], [-326, 498]],
  // Para lá das serras. Onde a estrada fura a serra fica uma garganta.
  [[418, 486], [466, 500], [512, 496], [562, 478], [626, 468]], [[626, 468], [690, 500], [742, 540], [764, 588], [790, 608], [828, 640]], [[690, 500], [760, 466], [820, 436], [884, 424]], [[742, 540], [700, 600], [664, 660], [668, 742]],
  [[-406, 270], [-452, 262], [-508, 270], [-566, 286], [-640, 292]], [[-640, 292], [-690, 340], [-744, 372], [-808, 420]], [[-690, 340], [-676, 420], [-668, 500], [-690, 566], [-716, 622]], [[-808, 420], [-820, 500], [-776, 572], [-716, 622]],
  [[12, 694], [22, 760], [10, 826], [18, 884], [-20, 960], [-58, 1040], [-70, 1130]], [[-70, 1130], [-20, 1210], [38, 1280], [70, 1334], [84, 1390]], [[-70, 1130], [30, 1110], [120, 1128], [206, 1150]], [[-70, 1130], [-160, 1120], [-250, 1092], [-334, 1100], [-430, 1112], [-548, 1098]],
  [[-404, 652], [-426, 740], [-448, 816], [-452, 884], [-480, 980], [-548, 1098]], [[-548, 1098], [-630, 1150], [-706, 1202], [-786, 1262]], [[-630, 1150], [-610, 1260], [-596, 1370], [-620, 1470]],
  [[84, 1390], [180, 1372], [262, 1330], [334, 1300], [430, 1250], [560, 1210]], [[206, 1150], [270, 1160], [334, 1186], [440, 1196], [560, 1210]], [[560, 1210], [620, 1290], [690, 1370], [744, 1462]], [[560, 1210], [660, 1190], [760, 1168], [872, 1184]], [[668, 742], [690, 830], [700, 900], [704, 966], [720, 1060], [760, 1168]],
  // Ramais até ao portão do sul de cada cidade a defender.
  ...SITIOS.map((s) => [...s.via, [s.x, s.z - 39]]),
  // Portas do miolo: gargantas que furam a serra em volta e a estrada da costa, que não passa por terra fechada.
  ...SAIDAS,
];
/** Fundura das trincheiras, por número de estrada: o caminho corre abaixo do campo, entre taludes. */
const VALA = { 3: 2.4, 4: 3, 6: 2.6, 7: 3, 11: 2.4, 13: 2.6, 15: 2.4, 17: 3, 19: 2.8, 23: 3.2, 24: 3.6, 25: 3.4, 28: 2.6, 31: 2.8, 34: 2.6, 36: 2.6 };
/** Serras entre as terras, em segmentos `[x0, z0, x1, z1]`. */
const SERRAS = [[506, 96, 506, 900], [-506, 60, -506, 860], [-506, 868, 1100, 868], [-1100, 868, -506, 868], [-330, 868, -330, 1900], [330, 868, 330, 1900], [506, 944, 1100, 944], [506, 116, 1100, 116], [-1100, 116, -506, 116]];
/** Entorta as serras e as fronteiras, para nenhuma correr a direito. */
const torto = (x, z) => { const u = (ruido(z / 128 + 4, 1.7) - 0.5) * 78 + (ruido(z / 34, 8.2) - 0.5) * 20, v = (ruido(x / 132 + 2, 5.1) - 0.5) * 84 + (ruido(x / 36, 2.2) - 0.5) * 22; return [z > 884 && Math.abs(x) < 470 ? x + u : x - Math.sign(x) * (18 + u * 0.72), z - 18 - v * 0.8]; };
export const muralha = (x, z) => { if (Math.abs(x) < 380 && z < 760) return 0; [x, z] = torto(x, z); let m = 0; for (const [a, b, c, d] of SERRAS) { const e = Math.hypot(x - prende(x, Math.min(a, c), Math.max(a, c)), z - prende(z, Math.min(b, d), Math.max(b, d))); if (e < 58) m = Math.max(m, 1 - suave(4, 58, e)); } return m; };
const ILHAS = [[-18, 22, 7], [19, 14, 6.5], [-20, 43, 8], [20, 51, 8], [-33, 31, 9], [35, 34, 10], [-18, 65, 7], [38, 63, 12], [-42, 59, 12], [-66, 22, 13], [68, 18, 14], [-130, 30, 16], [140, 34, 15]];

const elipse = (x, z, cx, cz, rx, rz, a = 0.78, b = 1.14) => 1 - suave(a, b, Math.hypot((x - cx) / rx, (z - cz) / rz) + (ruido(x / 24 + cx, z / 24) - 0.5) * 0.34);
/** Peso de cada região larga, 0 a 1: neve no norte, terra ardida a noroeste, cogumelos a leste, campos dos reis a oeste, lagoa ao centro. */
export const PESO = {
  neve: (x, z) => (z < 540 || z > 960 || x > 600 ? 0 : suave(596, 672, z - 62 * suave(-30, -100, x) + (ruido(x / 40 + 3, z / 40) - 0.5) * 70) * suave(-232, -150, x + (ruido(z / 30, 4.2) - 0.5) * 40) * (1 - PESO.lua(x, z) - PESO.roxo(x, z) - PESO.outono(x, z) - PESO.azul(x, z))),
  brasa: (x, z) => elipse(x, z, -372, 566, 150, 178), lumes: (x, z) => elipse(x, z, 384, 326, 96, 104), reis: (x, z) => elipse(x, z, -408, 272, 92, 92),
  roxo: (x, z) => { if (x < 470) return 0; [x, z] = torto(x, z); return suave(494, 518, x) * (1 - suave(932, 956, z)) * suave(100, 124, z); }, papoila: (x, z) => { if (x > -470) return 0; [x, z] = torto(x, z); return suave(-494, -518, x) * (1 - suave(856, 880, z)) * suave(100, 124, z); },
  azul: (x, z) => { if (z < 820 || x > -260) return 0; [x, z] = torto(x, z); return suave(856, 880, z) * suave(-318, -342, x); }, lua: (x, z) => { if (z < 820 || Math.abs(x) > 420) return 0; [x, z] = torto(x, z); return suave(856, 880, z) * suave(-342, -318, x) * suave(342, 318, x); },
  outono: (x, z) => { if (z < 820 || x < 240) return 0; [x, z] = torto(x, z); const k = 76 * suave(480, 520, x); return suave(318, 342, x) * suave(856 + k, 880 + k, z); },
  lagoa: (x, z) => 1 - suave(0.62, 1.2, Math.hypot((x - 44) / 92, (z - 546) / 58) + (ruido(x / 18, z / 18) - 0.5) * 0.2),
};
/** Quanto se subiu a serra que fecha o miolo: cresce até à crista e desce do lado de fora. */
export const orla = (x, z) => { const e = Math.max(Math.abs(x) - 938 + (ruido(z / 170 + 3, x > 0 ? 2.5 : 9.5) - 0.5) * 70, z - 1810 + (ruido(x / 170, 4.5) - 0.5) * 70, 0); if (e <= 0) return 0; const k = 0.24 + 0.76 * suave(0.42, 0.62, ruido(x / 260 + 5, z / 260 + 11)); return (e < 92 ? e : Math.max(0, 92 - (e - 92) * 0.42)) * k; };
/** Linha da costa: a sul dela é mar. Fora do vale da Portagem recorta-se em cabos e enseadas. */
export const costaEm = (x) => { const ax = Math.abs(x); return 84 - Math.max(0, Math.min(ax, 2300) - 120) * 0.22 + (ruido(x / 38 + 7, 3.1) - 0.5) * 30 * Math.min(1, ax / 30) - suave(560, 900, ax) * (150 * suave(0.35, 0.75, ruido(x / 210 + 2, 6.4)) - 10); };
export function bruto(x, z, serra = true) {
  const ax = Math.abs(x), costa = costaEm(x), t = suave(costa - 12, costa + 26, z);
  let a = -1.28 + Math.max(0, ruido(x / 17, z / 17) - 0.62) * 3; for (const [i, k, r] of ILHAS) { const d = Math.hypot(x - i, z - k) / r; if (d < 1.4) a = Math.max(a, 0.7 - d * d * 1.5); }
  a -= suave(0, 80, Math.hypot(x / 1.7, z - 10) - 108) * 5; if (ax > 470) a = Math.min(a, -3);
  const e = serra ? orla(x, z) : 0, fora = ax > 470 || z > 830, lon = suave(100, 230, z); let b = 0.7; if (!fora || ax < 600) { const v = ruido(x / 128 + 31, z / 128 + 3) * 3.2, q = Math.floor(v), es = q + suave(0.56, 0.82, v - q) - 1; b += Math.max(0, ruido(x / 95 + 3, z / 95 + 9) * 24 + ruido(x / 34, z / 34) * 6 + ruido(x / 11, z / 11) * 1.1 - 5 + es * 6.5 * lon) * (0.22 + 0.78 * suave(95, 190, z)); } b = regioes(x, z, b); if (e > 0) b += (e / 54) ** 1.4 * 60 * (0.5 + ruido(x / 26, z / 26)); if (serra) { const m = muralha(x, z); if (m > 0) b += m * (46 + 38 * ruido(x / 34, z / 34) + 12 * ruido(x / 9, z / 9)) * suave(60, 130, z); } const h0 = mist(a, b, t); let h = h0;
  const dx = Math.max(0, ax - CIDADE.x - 4), dz = Math.max(0, CIDADE.z0 - 3 - z, z + 2); h = mist(h, 0, 1 - suave(0, 6, Math.hypot(dx, dz)));
  if (z > -4 && z < 98) h = mist(h, -0.14, (1 - suave(4, 8.2, ax)) * (1 - suave(80, 98, z))); return h;
}
/** Feitio da rocha em cada terra: [ondas, cristas, esporões, degraus]. A charneca ondula, a neve encrista, os campos são lisos, as Terras do Carvalho sobem em socalcos. */
export const GEOS = { '': [0.95, 0.3, 0.2, 0.25], neve: [1, 1, 0.35, 0.2], brasa: [0.6, 0.1, 0.4, 0.1], lumes: [0.5, 0, 0, 0], reis: [0.3, 0, 0, 0], roxo: [0.75, 0.3, 0.1, 0.05], papoila: [0.35, 0, 0, 0], azul: [0.5, 0, 0, 0], lua: [0.22, 0, 0, 0], outono: [0.4, 0.1, 0.12, 0.35], lagoa: [0.4, 0, 0, 0] };
/** Mistura do último ponto calculado; quem chama `bruto` lê-a logo a seguir. */
export const GEO = [1, 1, 1, 1];
const puxa = (id, w) => { const g = GEOS[id]; for (let i = 0; i < 4; i++) GEO[i] += (g[i] - GEO[i]) * w; };
/** Cone de cinza da Terra Ardida: encosta lisa, boca aberta e fundo em brasa. */
export const VULCAO = { x: -447, z: 566, r: 60, boca: 15, alto: 46 };
function regioes(x, z, b) {
  const n = PESO.neve(x, z), f = PESO.brasa(x, z), l = PESO.lumes(x, z), r = PESO.reis(x, z), g = PESO.lagoa(x, z); for (let i = 0; i < 4; i++) GEO[i] = GEOS[''][i];
  if (n > 0) { puxa('neve', n); const c = 1 - Math.abs(2 * ruido(x / 64 + 11, z / 64) - 1), d = 1 - Math.abs(2 * ruido(x / 23, z / 23 + 5) - 1); b += n * (7 + c * c * 27 + d * 4.5); }
  // Terra Ardida: escoadas de lava em línguas largas e lisas, e o cone.
  if (f > 0) { puxa('brasa', f); const v = ruido(x / 74 + 2, z / 52) * 3, q = Math.floor(v), s = v - q; b = mist(b, 3 + (q + suave(0.8, 1, s)) * 3.2 + ruido(x / 9, z / 9) * 0.8, f); }
  // Baixa dos Lumes: uma cova larga, de fundo macio. Campos dos Reis: planície com mamoas em fila.
  if (l > 0) { puxa('lumes', l); b = mist(b, 2.2 + ruido(x / 14, z / 14) * 2.4 + 7 * Math.hypot((x - 384) / 96, (z - 326) / 104) ** 3, l * 0.92); }
  if (r > 0) { puxa('reis', r); const u = Math.floor(x / 38), w = Math.floor(z / 38), k = pica(u * 7 + 3, w * 5 + 1), d = Math.hypot(x - (u + 0.5) * 38, z - (w + 0.5) * 38) / (8 + k * 5); b = mist(b, 3.6 + ruido(x / 60, z / 60) * 1.2 + (k > 0.38 && d < 1.3 ? (2.6 + k * 2.6) * (1 - suave(0.25, 1.3, d)) : 0), r * 0.94); }
  if (x > 480 || x < -480 || z > 850) {
    const P = PESO, rx = P.roxo(x, z), pp = P.papoila(x, z), az = P.azul(x, z), lu = P.lua(x, z), ou = P.outono(x, z);
    // Vale Roxo: charneca de urze, largas lombas que descem para o rio.
    if (rx > 0) { puxa('roxo', rx); b = mist(b, 9 + ruido(x / 170 + 2, z / 150 + 7) * 21 + ruido(x / 52, z / 52) * 6 + ruido(x / 12, z / 12) * 0.7, rx); }
    // Campos de Papoila: ondas longas e baixas, quase planície.
    if (pp > 0) { puxa('papoila', pp); b = mist(b, 7 + ruido(x / 190 + 9, z / 120) * 13 + ruido(x / 60, z / 60) * 3, pp); }
    // Floresta Azul: chão baixo e alagado, cômoros e charcos ao nível do mar.
    if (az > 0) { puxa('azul', az); const p = ruido(x / 46 + 5, z / 46 + 2); b = mist(b, 2.6 + ruido(x / 100, z / 100 + 4) * 9 + ruido(x / 19, z / 19) * 1.8 - 14 * suave(0.6, 0.8, p) * (1 - suave(0.5, 0.75, ruido(x / 100, z / 100 + 4))), az); b = mist(b, Math.max(b, -1.5), az); const d = Math.hypot(x + 786, z - 1286) / 52; if (d < 1.5) b = mist(b, -3.4, 1 - suave(0.45, 1, d)); }
    // Colinas da Lua: outeiros redondos, todos deitados para o mesmo lado.
    if (lu > 0) { puxa('lua', lu); const u = x * 0.87 + z * 0.5, w = z * 0.87 - x * 0.5, q = ruido(u / 62 + 1, w / 104 + 8); b = mist(b, 6 + suave(0.22, 0.86, q) * 23 + ruido(x / 200, z / 200) * 8, lu); }
    // Terras do Carvalho-Rei: socalcos largos, cada um com a sua mata.
    if (ou > 0) { puxa('outono', ou); const v = ruido(x / 130 + 14, z / 130) * 4.4, q = Math.floor(v), s = v - q; b = mist(b, 5 + (q + suave(0.7, 0.96, s)) * 7.5 + ruido(x / 46, z / 46) * 3, ou); }
  }
  if (g > 0) { puxa('lagoa', g); b = mist(b, -1.5 + (ruido(x / 13, z / 13) - 0.55) * 1.7, g); }
  const V = VULCAO, dv = Math.hypot(x - V.x, z - V.z); if (dv < V.r * 1.35) { const t = Math.max(0, 1 - Math.max(0, dv - V.boca) / (V.r * 1.2 - V.boca)); b = Math.max(b, mist(b, 6 + V.alto * t ** 1.45 + (ruido(Math.atan2(z - V.z, x - V.x) * 3, dv / 30) - 0.5) * 5 * t * (1 - t) * 4, suave(V.r * 1.35, V.r, dv))); if (dv < V.boca) b -= 13 * (1 - (dv / V.boca) ** 2); } return b;
}
for (const l of LUGARES) l.y ??= Math.max(1, bruto(l.x, l.z)) + (l.sobe ?? 0);
export const aLinha = (x, z, l) => { let d = 1e9; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], [bx, bz] = l[i], dx = bx - ax, dz = bz - az, t = prende(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
/** Vale de uma cidade a defender, em medidas do sítio: pátio liso, fosso raso, campo que sobe para norte, ombros de pedra dos lados e descida suave a sul. `h` é a altura que a terra teria. */
function vale(x, z, h) {
  const ax = Math.abs(x), n = ruido(z / 17 + (x > 0 ? 3 : 41), x > 0 ? 1.3 : 7.7) - 0.5, larg = mist(31, 46 + n * 8, suave(4, 20, z)), dl = Math.max(0, ax - larg), ds = Math.max(0, -41 - z), dn = Math.max(0, z - 124); if (dl > 96 || ds > 78 || dn > 60) return h;
  let v = -0.5 * suave(4, 16, z) * (1 - suave(18, 36, z)) + 10 * suave(30, 124, z); if (ax < 60 && z > 6 && z < 150) v += ((ruido(x / 13, z / 13) - 0.5) * 3.2 + (ruido(x / 5 + 8, z / 5) - 0.5) * 0.7) * suave(3.4, 12, Math.min(...COLUNAS.map((l) => aLinha(x, z, l)))) * suave(7, 24, z);
  v = Math.max(v, -0.6); const om = (15 + 13 * ruido(x / 21 + 9, z / 21) + 5 * ruido(x / 8, z / 8 + 3)) * (1 - suave(34, 92, dl)) * suave(-70, -34, z) * (1 - suave(118, 170, z)), cerca = 1 - suave(5, 24, z), w = 1 - (1 - suave(0, mist(21, 10, cerca * suave(-60, -44, z)), dl)) * (1 - suave(0, 76, ds)) * (1 - suave(0, 56, dn));
  // Serra que fecha o vale a norte: atrás do campo há sempre rocha, nunca o vazio.
  const serra = (38 + 14 * ruido(x / 24 + 3, z / 30) + 6 * ruido(x / 7, z / 9 + 5)) * suave(126, 152, z) * (1 - suave(164, 184, z)) * (1 - suave(58, 82, ax));
  return mist(v, Math.max(h, om, serra), w);
}
function comLugares(x, z, serra = true) { let h = bruto(x, z, serra); for (const s of SITIOS) if (Math.abs(x - s.x) < 142 && z > s.z - 120 && z < s.z + 185) h = vale(x - s.x, z - s.z, h); for (const l of LUGARES) { const k = l.sobe > 14 ? 2.5 : l.sobe > 5 ? 2.1 : 1.8; if (Math.abs(x - l.x) > l.r * k || Math.abs(z - l.z) > l.r * k) continue; const d = Math.hypot(x - l.x, z - l.z); if (d < l.r * k) h = mist(h, l.y, 1 - suave(l.r, l.r * k, d)); } return h; }

/** Acerta a estrada às travessias (vau ou ponte) e regista as pontes. `sobe` é o que ela pode subir de um ponto ao outro à volta delas. */
export function poePontes(v, cruz, sobe) {
  const n = v.length; for (let i = 0; i < n; i++) if (cruz[i]) { let j = i; while (cruz[j + 1]) j++; for (let k = i; k <= j; k++) { v[k][2] = cruz[k].y; v[k][3] = 0; } for (const [a, s] of [[i, -1], [j, 1]]) { const y = v[a][2], livre = cruz[a].ponte ? 1 : 0; for (let k = 1; k < 60; k++) { const o = a + s * k; if (o < 0 || o >= n || cruz[o]) break; const g = Math.max(0, k - livre - 0.45) * sobe, u = prende(v[o][2], y - g, y + g); if (Math.abs(u - v[o][2]) < 0.01 && k > 2) break; v[o][2] = u; v[o][3] = 0; } }
    if (cruz[i].ponte) { let a = Math.max(0, i - 1), b = Math.min(n - 1, j + 1); /* A ponta tem de assentar em terra firme, fora do leito. */ for (let k = 0; k < 3; k++) { if (a > 0 && noRio(v[a][0], v[a][1], 4.6)) a--; if (b < n - 1 && noRio(v[b][0], v[b][1], 4.6)) b++; } for (let k = i; k <= j; k++) v[k][4] = 1; if (b > a) fazPonte(v.slice(a, b + 1)); } i = j; } return v;
}
/** Estradas em pontos de ~4 m, com a altura já alisada ao longo do caminho. */
export const ESTRADAS = []; TRILHOS.forEach((p, nr) => {
  const q = [], c = (i) => p[prende(i, 0, p.length - 1)]; for (let i = 0; i < p.length - 1; i++) { const [a, b, d, e] = [c(i - 1), c(i), c(i + 1), c(i + 2)], n = Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]) / 4); for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t ** 3); q.push([f(0), f(1)]); } } q.push(p.at(-1));
  const cruz = travessias(q), h = q.map(([x, z], i) => (z < 86 && Math.abs(x) < 9 ? -0.05 : cruz[i] ? cruz[i].y : Math.max(-0.42, leito(x, z, comLugares(x, z, false))))), R = nr > 8 ? 8 : 4; const v = q.map(([x, z], i) => { let s = 0, n = 0; for (let k = -R; k <= R; k++) if (h[i + k] !== undefined) { s += h[i + k]; n++; } s /= n; for (const c of SITIOS) if (Math.abs(x - c.x) < 34 && z > c.z - 140 && z < c.z) s = Math.min(s, 0.36 * Math.max(0, c.z - 47 - z));
    // Vala: só longe dos lugares e com o chão bem acima da água.
    let f = VALA[nr] ?? 0; if (f) { f *= suave(0, 9, i - 2) * suave(0, 9, q.length - 3 - i) * suave(0.34, 0.5, ruido(i / 13 + nr, 6.3)) * suave(3, 6, s); for (const l of LUGARES) f *= suave(l.r + 4, l.r + 26, Math.hypot(x - l.x, z - l.z)); } return [x, z, s - f, f]; });
  // Entroncamento: onde uma estrada nasce ou morre noutra, chega à altura dela, sem degrau.
  for (const [o, d] of [[0, 1], [v.length - 1, -1]]) { let m = 3.2, y = null; for (const e of ESTRADAS) for (const b of e) { const t = Math.hypot(b[0] - v[o][0], b[1] - v[o][1]); if (t < m) { m = t; y = b[2]; } } if (y !== null) { const u = y - v[o][2], n = Math.min(v.length, 8 + Math.ceil(Math.abs(u) * 2)); for (let k = 0; k < n; k++) v[o + d * k][2] += u * (1 - k / n) ** 1.5; } }
  ESTRADAS.push(poePontes(v, cruz, 1.15));
});
/** Chão das Pedras Cantoras: cada uma abre a sua clareira. */
export const PEDRAS_CANTORAS = { vendaval: [21, 231], coro: [35, 62], corvos: [162, 270], lancas: [-231, 321], mare: [448, 69], sino: [-27, 389], cometa: [-96, 446], aurora: [-28, 566] };
for (const k in PEDRAS_CANTORAS) guardaChao(...PEDRAS_CANTORAS[k], 9);
/** Folga dos lugares e das cidades: 0 dentro deles, 1 em campo aberto. A geologia não lhes toca. */
const folgaDe = (x, z) => { if (z < 84 && Math.abs(x) < 170) return 0; let m = z < 130 && Math.abs(x) < 200 ? suave(84, 130, z) : 1; for (const s of SITIOS) { const d = Math.max(Math.abs(x - s.x) - 142, s.z - 120 - z, z - s.z - 185); if (d < 24) m *= suave(0, 24, d); } for (const l of LUGARES) { const k = l.r * (l.sobe > 14 ? 2.5 : l.sobe > 5 ? 2.1 : 1.8), d = Math.hypot(x - l.x, z - l.z); if (d < k + 16) m *= suave(l.r * 1.1, k + 16, d); } return m; };
const { x0: X0, z0: ZZ, passo: PS, n: NN } = MAPA, PONTOS = ESTRADAS.flat();
export const ALT = new Float32Array(NN * NN), VIA = new Float32Array(NN * NN).fill(99), FUNDA = new Float32Array(NN * NN);
{ // Cada ponto de estrada só mexe nos nós à sua volta: a 50 m já não interessa quem está mais perto.
  const Y = new Float32Array(NN * NN), R = 12, NP = new Uint8Array(NN * NN); for (const [px, pz, py, pf, po] of PONTOS) { const ci = Math.round((px - X0) / PS), ck = Math.round((pz - ZZ) / PS); for (let k = Math.max(0, ck - R); k <= Math.min(NN - 1, ck + R); k++) for (let i = Math.max(0, ci - R); i <= Math.min(NN - 1, ci + R); i++) { const d = Math.hypot(X0 + i * PS - px, ZZ + k * PS - pz), o = k * NN + i; if (d < VIA[o]) { VIA[o] = d; Y[o] = py; FUNDA[o] = pf; NP[o] = po ? 1 : 0; } } }
  for (let k = 0; k < NN; k++) for (let i = 0; i < NN; i++) { const x = X0 + i * PS, z = ZZ + k * PS, o = k * NN + i; const b0 = comLugares(x, z); let h = patamar(x, z, terrainHeight(x, z, b0, VIA[o], folgaDe(x, z), GEO), comLugares); h = leito(x, z, h); if (NP[o]) { h = Math.min(h, Y[o] - 0.3 + Math.max(0, VIA[o] - 3.6) * 0.8); VIA[o] = Math.max(VIA[o], 4.8); } const f = FUNDA[o], m = VIA[o] < 24 ? Math.max(muralha(x, z), suave(0, 40, orla(x, z))) : 0, larga = 11 + m * 12; if (!NP[o] && (z > 72 || Math.abs(x) > 400) && VIA[o] < larga) { h = mist(f > 0.3 ? h + 0.9 * f / 3 * (1 - suave(7, 15, VIA[o])) : h, Y[o], 1 - (f > 0.3 ? suave(3.2, 7.6 + m * 9, VIA[o]) : suave(3 + m * 2, larga, VIA[o]))); if (h > Y[o] - 9 && noRio(x, z) && Math.abs(Y[o] + 0.28 - aguaRio(x, z)) > 0.5) h = reabre(x, z, h); } if (VIA[o] > 9) FUNDA[o] = 0; ALT[o] = h; }
}
const le = (A, x, z) => { const u = prende((x - X0) / PS, 0, NN - 1.001), v = prende((z - ZZ) / PS, 0, NN - 1.001), i = u | 0, k = v | 0, f = u - i, g = v - k, o = k * NN + i, a = A[o], b = A[o + 1], c = A[o + NN], d = A[o + NN + 1]; return f + g <= 1 ? a + f * (b - a) + g * (c - a) : d + (1 - f) * (c - d) + (1 - g) * (b - d); };
/** Altura da água neste ponto: a do rio, ou a do mar e dos pauis. */
export const aguaEm = (x, z) => aguaRio(x, z) ?? AGUA;
/** Altura do terreno, exatamente sobre os triângulos que se veem, sem contar com as pontes. */
export const terreno = (x, z) => (x > CAVE.x ? CAVE.alt(x, z) : noMiolo(x, z) ? le(ALT, x, z) : FORA.alt(x, z));
/** Chão que se pisa: o terreno ou, em cima de uma ponte, o tabuleiro. */
export const alt = (x, z) => tabuleiro(x, z) ?? terreno(x, z);
/** Distância à estrada mais próxima. */
export const aEstrada = (x, z) => (x > CAVE.x ? 99 : noMiolo(x, z) ? le(VIA, x, z) : FORA.estrada(x, z));
/** Fundura da vala neste ponto, 0 fora delas. */
export const aVala = (x, z) => (x > CAVE.x || !noMiolo(x, z) ? 0 : le(FUNDA, x, z));
/** Terras que começam fechadas. `ZONA` guarda por nó da grelha o número da terra (0 = aberta). */
export const FECHAVEIS = ['neve', 'brasa', 'lumes', 'reis', 'roxo', 'papoila', 'azul', 'lua', 'outono'], ZONA = new Uint8Array(NN * NN);
for (let k = 0; k < NN; k++) for (let i = 0; i < NN; i++) { const x = X0 + i * PS, z = ZZ + k * PS; let b = 0.5; for (let q = 0; q < 9; q++) { const w = PESO[FECHAVEIS[q]](x, z); if (w > b) { b = w; ZONA[k * NN + i] = q + 1; } } }
/** Nome da terra fechável em que o ponto cai, ou nulo. */
export const zona = (x, z) => { if (x > CAVE.x) return null; const i = Math.round((x - X0) / PS), k = Math.round((z - ZZ) / PS); return i < 0 || k < 0 || i >= NN || k >= NN ? null : FECHAVEIS[ZONA[k * NN + i] - 1] ?? null; };
/** Onde cada estrada entra numa terra fechada: ponto, rumo de quem entra e as duas terras. */
export const PASSOS = ESTRADAS.flatMap((e) => { const l = []; let a = zona(e[0][0], e[0][1]); for (let i = 1; i < e.length; i++) { const b = zona(e[i][0], e[i][1]); if (b !== a) { const u = e[Math.max(0, i - 2)], v = e[Math.min(e.length - 1, i + 1)]; l.push({ x: (e[i][0] + e[i - 1][0]) / 2, z: (e[i][1] + e[i - 1][1]) / 2, ry: Math.atan2(v[0] - u[0], v[1] - u[1]), de: a, para: b }); a = b; } } return l; });
export const AGUA = -0.75, FUNDO = -1.75;

const breu = (x, z) => 1 - suave(0.8, 1.12, Math.hypot((x - 172) / 88, (z - 262) / 108) + (ruido(x / 22, z / 22) - 0.5) * 0.35);
export const naCidade = (x, z) => Math.abs(x) < CIDADE.x && z < CIDADE.z1 && z > CIDADE.z0;
export const REGIOES = { marca: 'Penhalta', escola: 'Casa do Fundo', coro: 'Coro Submerso', portagem: 'Portagem', paul: 'Paul dos Afogados', breu: 'Mata do Breu', lancas: 'Campo das Lanças', cinza: 'Santa Cinza', serra: 'Serra Calva', ermo: 'Terras de Cinza', neve: 'Cumes Brancos', brasa: 'Terra Ardida', lumes: 'Baixa dos Lumes', reis: 'Campos dos Reis', lagoa: 'Lagoa Negra', costa: 'Costa do Farol', cripta: 'Cripta da Sé', roxo: 'Vale Roxo', papoila: 'Campos de Papoila', azul: 'Floresta Azul', lua: 'Colinas da Lua', outono: 'Terras do Carvalho-Rei',
  arcos: 'Costa dos Arcos', ossario: 'Ossário das Dunas', olhos: 'Planície dos Olhos', penedia: 'Penedia Vermelha', sorvedouro: 'Terras do Sorvedouro', laminas: 'Vale das Lâminas', cascatas: 'Vale das Cascatas', fontes: 'Jardins da Vertedora', pontes: 'Desfiladeiro das Pontes', prumo: 'Planalto Suspenso', geada: 'Muralhas da Geada', ilhas: 'Arquipélago do Céu', bruma: 'Esporões da Bruma' };
export function regiao(x, z) {
  if (x > CAVE.x) return x < CAVE.ox + 200 ? 'cripta' : z < 380 ? 'escola' : 'coro'; if (!noMiolo(x, z)) return FORA.regiao(x, z); if (naCidade(x, z)) return 'portagem'; const zo = zona(x, z); if (zo) return zo; if (PESO.lagoa(x, z) > 0.5) return 'lagoa'; if (x > 330 && z < 190) return 'costa'; if (z < 92 && alt(x, z) < 0.9) return 'paul'; if (breu(x, z) > 0.45) return 'breu'; const d = (id) => Math.hypot(x - LUGAR[id].x, z - LUGAR[id].z);
  if (d('lancas') < 72 || d('valas') < 46) return 'lancas'; if (d('abadia') < 66) return 'cinza'; if (d('torre') < 60 || d('dentes') < 52) return 'serra'; return 'ermo';
}
const MATA = { roxo: (x, z) => 0.05 + 0.3 * suave(0.58, 0.76, ruido(x / 50, z / 50)), papoila: (x, z) => 0.012 + 0.34 * suave(0.7, 0.8, ruido(x / 46 + 3, z / 46)), azul: (x, z) => 0.26 + 0.5 * suave(0.35, 0.65, ruido(x / 40, z / 40)), lua: (x, z) => 0.02 + 0.3 * suave(0.66, 0.78, ruido(x / 44, z / 44 + 6)), outono: (x, z) => 0.2 + 0.4 * suave(0.4, 0.66, ruido(x / 48 + 8, z / 48)) };
/** Densidade de árvores, 0 a 1. */
export function bosque(x, z) {
  if (!noMiolo(x, z)) return x > CAVE.x ? 0 : FORA.bosque(x, z); if (alt(x, z) < 0.35 || noRio(x, z, 1.2) || aEstrada(x, z) < 5.5 || naCidade(x, z) || sitio(x, z, 2)) return 0; for (const k in PEDRAS_CANTORAS) if (Math.hypot(x - PEDRAS_CANTORAS[k][0], z - PEDRAS_CANTORAS[k][1]) < 10) return 0; for (const l of LUGARES) if (Math.hypot(x - l.x, z - l.z) < l.r * 1.05) return 0; for (const k in BOCAS) if (Math.abs(x - BOCAS[k].x) < 7 && Math.abs(z - BOCAS[k].z) < 7) return 0;
  const zo = zona(x, z); if (zo && MATA[zo]) return MATA[zo](x, z) * (muralha(x, z) > 0.12 ? 0.3 : 1);
  const b = breu(x, z), m = muralha(x, z) > 0.12 ? 0.2 : 1, n = PESO.neve(x, z), f = PESO.brasa(x, z), l = PESO.lumes(x, z), r = PESO.reis(x, z), w = Math.max(n, f, l, r); if (w > 0.4) return (f === w ? 0.13 + 0.2 * ruido(x / 26, z / 26) : l === w ? 0.42 : r === w ? 0.1 : 0.12 + 0.5 * suave(0.45, 0.7, ruido(x / 44 + 5, z / 44))) * m; return prende(b * 0.95 + suave(0.52, 0.74, ruido(x / 42 + 20, z / 42)) * 0.5 + 0.045, 0, 1) * m;
}
export const eBreu = breu;
/** Bocas dos fundos secretos: um sítio liso e longe de tudo por terra, sempre o mesmo, com espaço à volta. */
export const BOCAS = BOCAS_FIXAS;

/** Ruas da Portagem: nós e ligações por onde a gente anda. */
export const RUAS = (() => {
  const n = [], l = [], no = (x, z) => (n.push({ x, z }), n.length - 1), liga = (a, b) => { l.push([a, b]); };
  const zs = [-12, -28, -46, -62, -82], col = {}; for (const x of [-44, -24, 24, 44]) { col[x] = zs.map((z) => no(x, z)); for (let i = 1; i < 5; i++) liga(col[x][i - 1], col[x][i]); }
  const a = no(-9, -28), b = no(9, -28), c = no(0, -28), d = no(0, -45), e = no(-11, -52), f = no(11, -52), g = no(-11, -68), h = no(11, -68), i = no(0, -80), k = no(-9, -12), m = no(9, -13);
  for (const [s, u, v] of [[-1, a, k], [1, b, m]]) { liga(col[24 * s][1], u); liga(u, v); liga(col[24 * s][1], col[44 * s][1]); liga(col[24 * s][3], col[44 * s][3]); liga(col[24 * s][4], col[44 * s][4]); liga(col[24 * s][4], i); }
  liga(a, c); liga(c, b); liga(c, d); liga(d, e); liga(d, f); liga(e, g); liga(f, h); liga(g, i); liga(h, i); liga(e, col[-24][3]); liga(f, col[24][3]); const viz = n.map(() => []); for (const [x, y] of l) { viz[x].push(y); viz[y].push(x); } return { n, viz };
})();
/** Onde se passou a noite de cada um: a encenação usa os mesmos pontos. */
export const LUGARES_FIO = { PAUL: [-78, 104], VALA: [LUGAR.valas.x - 9, LUGAR.valas.z + 6], FORJA: [LUGAR.brasal.x + 7, LUGAR.brasal.z + 9] };
