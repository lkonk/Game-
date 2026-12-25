// core-mapa.js — a terra toda em números: relevo, estradas, lugares, ruas e bosque. A simulação e o desenho leem os mesmos valores.
import { prende } from './core.js';

/** Quadrado de 640 m. +z é o norte; no ecrã do mapa o leste fica em -x. */
export const MAPA = { x0: -320, z0: -150, lado: 640, passo: 4, n: 161 };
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
];
export const LUGAR = Object.fromEntries(LUGARES.map((l) => [l.id, l]));
const TRILHOS = [
  [[0, 74], [2, 98], [0, 124]], [[0, 124], [30, 146], [52, 170], [74, 178], [112, 204], [148, 222], [176, 246]], [[176, 246], [196, 300], [206, 350], [200, 398]],
  [[0, 124], [-44, 126], [-86, 140], [-122, 154], [-174, 158], [-226, 166]], [[-122, 154], [-150, 214], [-190, 296]], [[0, 124], [-16, 176], [10, 232], [-8, 284], [14, 338]],
  [[14, 338], [-30, 372], [-76, 412]], [[-76, 412], [-128, 356], [-190, 296]], [[10, 232], [50, 262], [92, 292], [136, 338], [200, 398]],
];
const ILHAS = [[-18, 22, 7], [19, 14, 6.5], [-20, 43, 8], [20, 51, 8], [-33, 31, 9], [35, 34, 10], [-18, 65, 7], [38, 63, 12], [-42, 59, 12], [-66, 22, 13], [68, 18, 14], [-130, 30, 16], [140, 34, 15]];

function bruto(x, z) {
  const ax = Math.abs(x), costa = 84 - Math.max(0, ax - 120) * 0.22 + (ruido(x / 38 + 7, 3.1) - 0.5) * 30 * Math.min(1, ax / 30), t = suave(costa - 12, costa + 26, z);
  let a = -1.28 + Math.max(0, ruido(x / 17, z / 17) - 0.62) * 3; for (const [i, k, r] of ILHAS) { const d = Math.hypot(x - i, z - k) / r; if (d < 1.4) a = Math.max(a, 0.7 - d * d * 1.5); }
  a -= suave(0, 80, Math.hypot(x / 1.7, z - 10) - 108) * 5;
  const e = Math.max(ax - 240, z - 436, 0); let b = 0.7 + Math.max(0, ruido(x / 95 + 3, z / 95 + 9) * 20 + ruido(x / 34, z / 34) * 5 + ruido(x / 11, z / 11) * 0.9 - 5) * (0.22 + 0.78 * suave(95, 190, z)) + (e > 0 ? (e / 70) ** 1.4 * 46 * (0.5 + ruido(x / 26, z / 26)) : 0), h = mist(a, b, t);
  const dx = Math.max(0, ax - CIDADE.x - 4), dz = Math.max(0, CIDADE.z0 - 3 - z, z + 2); h = mist(h, 0, 1 - suave(0, 6, Math.hypot(dx, dz)));
  if (z > -4 && z < 98) h = mist(h, -0.14, (1 - suave(4, 8.2, ax)) * (1 - suave(80, 98, z))); return h;
}
for (const l of LUGARES) l.y ??= Math.max(1, bruto(l.x, l.z)) + (l.sobe ?? 0);
function comLugares(x, z) { let h = bruto(x, z); for (const l of LUGARES) { const d = Math.hypot(x - l.x, z - l.z); if (d < l.r * 2.1) h = mist(h, l.y, 1 - suave(l.r, l.r * (l.sobe > 5 ? 2.1 : 1.8), d)); } return h; }

/** Estradas em pontos de ~4 m, com a altura já alisada ao longo do caminho. */
export const ESTRADAS = TRILHOS.map((p) => {
  const q = [], c = (i) => p[prende(i, 0, p.length - 1)]; for (let i = 0; i < p.length - 1; i++) { const [a, b, d, e] = [c(i - 1), c(i), c(i + 1), c(i + 2)], n = Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]) / 4); for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t ** 3); q.push([f(0), f(1)]); } } q.push(p.at(-1));
  const h = q.map(([x, z]) => (z < 86 && Math.abs(x) < 9 ? -0.05 : comLugares(x, z))); return q.map(([x, z], i) => { let s = 0, n = 0; for (let k = -3; k <= 3; k++) if (h[i + k] !== undefined) { s += h[i + k]; n++; } return [x, z, s / n]; });
});
const { x0: X0, z0: ZZ, passo: PS, n: NN } = MAPA, PONTOS = ESTRADAS.flat();
export const ALT = new Float32Array(NN * NN), VIA = new Float32Array(NN * NN);
for (let k = 0; k < NN; k++) for (let i = 0; i < NN; i++) {
  const x = X0 + i * PS, z = ZZ + k * PS; let h = comLugares(x, z), m = 1e9, y = 0; for (const p of PONTOS) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < m) { m = d; y = p[2]; } } m = Math.sqrt(m); if (z > 72) h = mist(h, y, 1 - suave(3, 11, m)); ALT[k * NN + i] = h; VIA[k * NN + i] = m;
}
const le = (A, x, z) => { const u = prende((x - X0) / PS, 0, NN - 1.001), v = prende((z - ZZ) / PS, 0, NN - 1.001), i = u | 0, k = v | 0, f = u - i, g = v - k, o = k * NN + i, a = A[o], b = A[o + 1], c = A[o + NN], d = A[o + NN + 1]; return f + g <= 1 ? a + f * (b - a) + g * (c - a) : d + (1 - f) * (c - d) + (1 - g) * (b - d); };
/** Altura do terreno, exatamente sobre os triângulos que se veem. */
export const alt = (x, z) => le(ALT, x, z);
/** Distância à estrada mais próxima. */
export const aEstrada = (x, z) => le(VIA, x, z);
export const AGUA = -0.75, FUNDO = -1.75;

const breu = (x, z) => 1 - suave(0.8, 1.12, Math.hypot((x - 172) / 88, (z - 262) / 108) + (ruido(x / 22, z / 22) - 0.5) * 0.35);
export const naCidade = (x, z) => Math.abs(x) < CIDADE.x && z < CIDADE.z1 && z > CIDADE.z0;
export const REGIOES = { portagem: 'Portagem', paul: 'Paul dos Afogados', breu: 'Mata do Breu', lancas: 'Campo das Lanças', cinza: 'Santa Cinza', serra: 'Serra Calva', ermo: 'Terras de Cinza' };
export function regiao(x, z) {
  if (naCidade(x, z)) return 'portagem'; if (z < 92 && alt(x, z) < 0.9) return 'paul'; if (breu(x, z) > 0.45) return 'breu'; const d = (id) => Math.hypot(x - LUGAR[id].x, z - LUGAR[id].z);
  if (d('lancas') < 72 || d('valas') < 46) return 'lancas'; if (d('abadia') < 66) return 'cinza'; if (d('torre') < 60 || d('dentes') < 52) return 'serra'; return 'ermo';
}
/** Densidade de árvores, 0 a 1. */
export function bosque(x, z) {
  if (alt(x, z) < 0.35 || aEstrada(x, z) < 5.5 || naCidade(x, z)) return 0; for (const l of LUGARES) if (Math.hypot(x - l.x, z - l.z) < l.r * 1.05) return 0;
  const b = breu(x, z), m = Math.max(Math.abs(x) - 262, z - 455, 0) > 0 ? 0.2 : 1; return prende(b * 0.95 + suave(0.52, 0.74, ruido(x / 42 + 20, z / 42)) * 0.5 + 0.045, 0, 1) * m;
}
export const eBreu = breu;

/** Ruas da Portagem: nós e ligações por onde a gente anda. */
export const RUAS = (() => {
  const n = [], l = [], no = (x, z) => (n.push({ x, z }), n.length - 1), liga = (a, b) => { l.push([a, b]); };
  const zs = [-12, -28, -46, -62, -82], col = {}; for (const x of [-44, -24, 24, 44]) { col[x] = zs.map((z) => no(x, z)); for (let i = 1; i < 5; i++) liga(col[x][i - 1], col[x][i]); }
  const a = no(-9, -28), b = no(9, -28), c = no(0, -28), d = no(0, -45), e = no(-11, -52), f = no(11, -52), g = no(-11, -68), h = no(11, -68), i = no(0, -80), k = no(-9, -12), m = no(9, -13);
  for (const [s, u, v] of [[-1, a, k], [1, b, m]]) { liga(col[24 * s][1], u); liga(u, v); liga(col[24 * s][1], col[44 * s][1]); liga(col[24 * s][3], col[44 * s][3]); liga(col[24 * s][4], col[44 * s][4]); liga(col[24 * s][4], i); }
  liga(a, c); liga(c, b); liga(c, d); liga(d, e); liga(d, f); liga(e, g); liga(f, h); liga(g, i); liga(h, i); liga(e, col[-24][3]); liga(f, col[24][3]); const viz = n.map(() => []); for (const [x, y] of l) { viz[x].push(y); viz[y].push(x); } return { n, viz };
})();
