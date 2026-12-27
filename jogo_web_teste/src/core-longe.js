// core-longe.js — as terras de fora do miolo: treze biomas, estradas, lugares LOC_041+ e a janela de alturas que anda com quem joga. Só números; o desenho está em world-terra.js e world-longe.js.
import { prende } from './core.js';
import { MAPA, MUNDO, FORA, LUGARES, LUGAR, SAIDAS, ALT, VIA, ESTRADAS, noMiolo, bruto, orla, suave, ruido, GEO, costaEm, poePontes } from './core-mapa.js';
import { terrainHeight, patamar } from './terrainHeight.js';
import { COLEGIOS } from './core-colegios.js';
import { leito, reabre, noRio, aguaRio, travessias, fazPonte } from './core-rios.js';

const { x0: X0, z0: Z0, passo: PS, n: NN } = MAPA, mist = (a, b, t) => a + (b - a) * t, crista = (u, v) => 1 - Math.abs(2 * ruido(u, v) - 1);
const degrau = (v, a = 0.62, b = 0.9) => { const q = Math.floor(v); return q + suave(a, b, v - q); };

const pique = (x, y) => { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Mar de dunas: sobem devagar do lado do vento e caem a pique do outro, com chãos lisos entre elas. */
const dunas = (x, z) => { const u = x * 0.83 + z * 0.56 + (ruido(x / 160, z / 160) - 0.5) * 110, v = z * 0.83 - x * 0.56, e = u / 92 + ruido(v / 130, u / 420) * 1.6, f = e - Math.floor(e), p = f < 0.7 ? (f / 0.7) ** 1.35 : 1 - suave(0.7, 1, f), a = 3 + 15 * suave(0.25, 0.8, ruido(x / 240 + 4, z / 240)); return 7 + ruido(x / 320, z / 320) * 8 + p * a + crista(u / 13, v / 46) * 0.4; };

/** Biomas: centros, perigo e relevo próprio `h(x, z)`. `mata` é a densidade de árvores; `arv` diz quais (principal, outra, mato, quanto pesa a principal). */
export const BIOMAS = {
  arcos: { c: [[1900, 60], [-1900, 0]], perigo: 3, geo: [0.35, 0.05, 0.12, 0.15], h: (x, z) => { const c = costaEm(x), d = z - c, alto = suave(0.36, 0.52, ruido(x / 230 + 8, 3.3)); return 4 + alto * 17 * suave(2, 16, d) + (1 - alto) * 9 * suave(20, 170, d) + ruido(x / 190 + 3, z / 190) * 11 + ruido(x / 40, z / 40) * 2.4; }, mata: (x, z) => 0.03 + 0.3 * suave(0.6, 0.78, ruido(x / 60, z / 60)), arv: ['seca', 'pinheiro', 'silva', 0.5] },
  ossario: { c: [[2150, 950]], perigo: 4, geo: [0, 0, 0.1, 0], h: dunas, mata: (x, z) => 0.012 + 0.05 * suave(0.7, 0.8, ruido(x / 50, z / 50)), arv: ['seca', 'seca', 'rocha', 1] },
  olhos: { c: [[-2150, 900]], perigo: 4, geo: [0.22, 0, 0, 0], h: (x, z) => { const u = Math.floor(x / 150), v = Math.floor(z / 150), k = pique(u, v), cx = (u + 0.32 + pique(u + 9, v) * 0.36) * 150, cz = (v + 0.32 + pique(u, v + 9) * 0.36) * 150, d = Math.hypot(x - cx, z - cz) / (20 + k * 30); return 9 + ruido(x / 260, z / 260) * 7 + ruido(x / 14, z / 14) * 0.6 + (k > 0.42 && d < 1.7 ? -7 * (1 - suave(0.3, 1, d)) + 3.4 * Math.max(0, 1 - Math.abs(d - 1.08) * 2.1) ** 1.3 : 0); }, mata: (x, z) => 0.03 + 0.16 * suave(0.6, 0.8, ruido(x / 44, z / 44)), arv: ['ardida', 'seca', 'rocha', 0.7] },
  penedia: { c: [[2200, 2150]], perigo: 4, geo: [0.3, 0, 0, 0], h: (x, z) => { const n = ruido(x / 168 + 1, z / 168) * 0.74 + ruido(x / 50, z / 50) * 0.26, k = ruido(x / 420 + 3, z / 420); return 10 + ruido(x / 110, z / 110) * 7 + 7 * suave(0.45, 0.545, n) + (20 + 30 * k) * suave(0.55, 0.59, n) + (10 + 18 * k) * suave(0.655, 0.69, n) + ruido(x / 11, z / 11) * 0.8; }, mata: (x, z) => 0.03 + 0.22 * suave(0.58, 0.78, ruido(x / 48 + 4, z / 48)), arv: ['outono', 'cipreste', 'rocha', 0.6] },
  sorvedouro: { c: [[-2200, 2150]], perigo: 5, geo: [0.15, 0, 0, 0], h: (x, z) => { const a = x + 2200, b = z - 2150, d = Math.hypot(a, b), g = Math.atan2(b, a), e = d / 62 - g / 6.2832, q = Math.floor(e), s = e - q; return 3 + 46 * suave(40, 640, (q + suave(0.62, 0.98, s) + g / 6.2832) * 62) + ruido(x / 24, z / 24) * 1.4 + 9 * suave(640, 900, d) * ruido(x / 120, z / 120); }, mata: (x, z) => 0.03 + 0.12 * suave(0.6, 0.8, ruido(x / 44, z / 44)), arv: ['ardida', 'seca', 'rocha', 0.5] },
  laminas: { c: [[1250, 2700]], perigo: 5, geo: [0.35, 0, 0, 0], h: (x, z) => { const u = (x * 0.92 - z * 0.39 + (ruido(x / 170, z / 170) - 0.5) * 70) / 156, w = x * 0.39 + z * 0.92, c = Math.floor(u), d = Math.abs(u - c - 0.5) * 156, k = suave(0.36, 0.52, ruido(w / 120 + c * 7.7, c + 0.5)); return 7 + ruido(x / 150, z / 150) * 6 + ruido(x / 24, z / 24) * 1.6 + k * (30 + 34 * ruido(w / 60 + c * 3.1, 4.4)) * Math.max(0, 1 - d / (22 + 12 * k)) ** 1.25; }, mata: (x, z) => 0.05 + 0.28 * suave(0.55, 0.75, ruido(x / 50, z / 50)), arv: ['pinheiro', 'seca', 'silva', 0.7] },
  cascatas: { c: [[0, 2550]], perigo: 4, geo: [0.45, 0, 0, 0], h: (x, z) => { const d = Math.abs(x + 60 * Math.sin(z / 250) + (ruido(x / 120, z / 120) - 0.5) * 120), v = d / 105 + ruido(x / 150 + 5, z / 150 + 2) * 1.4 + Math.max(0, z - 2500) / 420; return 1.6 + Math.min(6, degrau(v, 0.76, 0.95)) * 11.5 + ruido(x / 44, z / 44) * 4 + ruido(x / 12, z / 12) * 0.8; }, mata: (x, z) => 0.16 + 0.5 * suave(0.42, 0.66, ruido(x / 46, z / 46)), arv: ['verde', 'agulha', 'silva', 0.6] },
  fontes: { c: [[-1150, 2800]], perigo: 4, geo: [0.2, 0, 0, 0], h: (x, z) => 7 + ruido(x / 230, z / 230) * 15 + ruido(x / 80, z / 80) * 4 + 2.4 * degrau(ruido(x / 120 + 4, z / 120) * 5, 0.8, 0.95), mata: (x, z) => 0.04 + 0.3 * suave(0.6, 0.76, ruido(x / 52, z / 52)), arv: ['cipreste', 'lilas', 'urze', 0.55] },
  pontes: { c: [[260, 3650]], perigo: 5, geo: [0.4, 0.05, 0, 0.1], h: (x, z) => { const a = x * 0.8 + z * 0.6, b = z * 0.8 - x * 0.6, v = Math.abs(2 * ruido(a / 310 + 7 + (ruido(x / 90, z / 90) - 0.5) * 0.3, b / 230 + (ruido(x / 90 + 7, z / 90) - 0.5) * 0.3) - 1), w = 1; return 40 + ruido(x / 110, z / 110) * 9 - 37 * (1 - suave(0.05, 0.13, v)) - 16 * (1 - suave(0.02, 0.08, w)) * suave(0.13, 0.2, v) + ruido(x / 14, z / 14) * 1.2; }, mata: (x, z) => 0.05 + 0.3 * suave(0.56, 0.76, ruido(x / 50 + 9, z / 50)), arv: ['pinheiro', 'agulha', 'rocha', 0.7] },
  prumo: { c: [[-2250, 3500]], perigo: 5, geo: [0.08, 0, 0, 0], h: (x, z) => { const S = 17, a = Math.round(z / (S * 0.866)), o = (a & 1) * 0.5; let m = 1e9, cx = 0, cz = 0; for (let k = a - 1; k <= a + 1; k++) { const q = (k & 1) * 0.5, i = Math.round(x / S - q), X = (i + q) * S, Z = k * S * 0.866, d = (x - X) ** 2 + (z - Z) ** 2; if (d < m) { m = d; cx = X; cz = Z; } } const c = suave(0.53, 0.8, ruido(cx / 150 + 2, cz / 150 + 3)); return 22 + ruido(x / 260, z / 260) * 5 + c * 46 + (c > 0.02 ? pique(Math.round(cx), Math.round(cz)) * 7 : 0); }, mata: (x, z) => 0.03 + 0.2 * suave(0.6, 0.8, ruido(x / 46, z / 46)), arv: ['agulha', 'seca', 'rocha', 0.5] },
  geada: { c: [[80, 4750]], perigo: 6, neve: 1, geo: [0.35, 0.35, 0, 0], h: (x, z) => { const d = crista((x * 0.8 + z * 0.6) / 220 + 4, (z * 0.8 - x * 0.6) / 190 + (ruido(x / 70, z / 70) - 0.5) * 0.3), gl = 1 - suave(0.3, 0.5, d), fe = crista(x / 62 + z / 190, z / 74); return 18 + d ** 3 * 66 + (1 - gl) * crista(x / 48, z / 48) * 9 + ruido(x / 70, z / 70) * 5 - gl * 11 * suave(0.93, 0.985, fe); }, mata: (x, z) => 0.05 + 0.4 * suave(0.5, 0.74, ruido(x / 50, z / 50)), arv: ['nevado', 'seca', 'rocha', 0.88] },
  ilhas: { c: [[1900, 4700]], perigo: 5, geo: [0.3, 0, 0, 0], h: (x, z) => { const u = Math.floor(x / 130), v = Math.floor(z / 130), k = ruido(u * 2.3 + 0.5, v * 3.3 + 0.5), d = Math.hypot(x - (u + 0.3 + pique(u, v) * 0.4) * 130, z - (v + 0.7 - pique(v, u) * 0.4) * 130) / (15 + k * 20); return 5 + ruido(x / 150, z / 150) * 10 + ruido(x / 30, z / 30) * 2 + (k > 0.4 ? (30 + k * 62) * (1 - suave(0.72, 1.12, d + (ruido(x / 11, z / 11) - 0.5) * 0.35)) : 0); }, mata: (x, z) => 0.1 + 0.4 * suave(0.46, 0.7, ruido(x / 48, z / 48)), arv: ['azulada', 'agulha', 'silva', 0.5] },
  bruma: { c: [[2350, 3350], [-1700, 4700]], perigo: 5, geo: [0.7, 0.35, 0.1, 0], h: (x, z) => { const u = (x * 0.6 + z * 0.8 + (ruido(x / 330, z / 330) - 0.5) * 260) / 270, d = 0.5 - 0.5 * Math.cos(u * 6.2832); return 9 + d * (34 + 30 * ruido(x / 240 + 9, z / 240)) + ruido(x / 58, z / 58) * 7 * d + ruido(x / 14, z / 14); }, mata: (x, z) => 0.1 + 0.44 * suave(0.46, 0.7, ruido(x / 50, z / 50 + 4)), arv: ['pinheiro', 'agulha', 'rocha', 0.8] },
};
export const BIDS = Object.keys(BIOMAS);
const CENTROS = BIDS.flatMap((id, n) => BIOMAS[id].c.map(([x, z]) => [x, z, n]));
/** Bioma do ponto: o mais perto, o segundo e a diferença de distâncias, em metros. O mesmo objeto é reaproveitado. */
const Bq = { a: 0, b: 0, d: 0 };
export const bioma = (x, z) => {
  const u = x + (ruido(x / 210 + 3, z / 210) - 0.5) * 300 + (ruido(x / 40, z / 40) - 0.5) * 34, v = z + (ruido(x / 210, z / 210 + 7) - 0.5) * 300 + (ruido(x / 40 + 5, z / 40) - 0.5) * 34; let d0 = 1e9, d1 = 1e9, a = 0, b = 0;
  for (const [cx, cz, n] of CENTROS) { const d = Math.hypot(u - cx, v - cz); if (d < d0) { if (n !== a) { d1 = d0; b = a; } d0 = d; a = n; } else if (d < d1 && n !== a) { d1 = d; b = n; } } Bq.a = a; Bq.b = b; Bq.d = d1 - d0; return Bq;
};

/** Catálogo LOC_041+: um só registo por marco, já sem as repetições das imagens de referência. `tipo` escolhe a peça de kitbash, `camada` a família; `poder` é a arte presa ao altar. */
const L = (n, id, nome, bio, x, z, r, tipo, camada, o) => ({ loc: `LOC_${String(n).padStart(3, '0')}`, id, nome, bioma: bio, x, z, r, tipo, camada, perigo: BIOMAS[bio].perigo, fogo: [-r * 0.5, -r * 0.42], altar: [r * 0.42, -r * 0.3], fora: true, ...o });
export const LONGES = [
  L(41, 'milolhos', 'Torre dos Mil Olhos', 'olhos', -2150, 980, 42, 'olho', 'abissal', { sobe: 6, poder: 'olhar' }),
  L(42, 'sorvo', 'Ruína do Sorvedouro', 'sorvedouro', -2200, 2150, 46, 'vortice', 'abissal', { sobe: 2, poder: 'singular' }),
  L(43, 'monolito', 'Monólito Suspenso', 'prumo', -2250, 3500, 44, 'monolito', 'abissal', { sobe: 5, poder: 'gravidade' }),
  L(44, 'ossada', 'Ossada-Oásis', 'ossario', 2150, 950, 52, 'ossada', 'titanica', { sobe: 1, poder: 'leviata' }),
  L(45, 'deitado', 'Rei Deitado', 'ossario', 1650, 1150, 40, 'deitado', 'titanica', { sobe: 2 }),
  L(46, 'espadas', 'Vale das Três Espadas', 'laminas', 1250, 2650, 46, 'espadas', 'titanica', { y: 9, poder: 'sentenca' }),
  L(47, 'trespassada', 'Serpe Trespassada', 'laminas', 1000, 3050, 44, 'serpe', 'titanica', {}),
  L(48, 'montante', 'Montante sobre a Cidade', 'laminas', 1650, 2950, 48, 'montante', 'titanica', { sobe: 3 }),
  L(49, 'prometida', 'A Prometida da Ponte', 'pontes', 150, 3500, 40, 'prometida', 'titanica', { sobe: 5 }),
  L(50, 'guardioes', 'Guardiões da Ponte', 'pontes', 420, 3900, 44, 'guardioes', 'titanica', { sobe: 4, poder: 'elo' }),
  L(51, 'vertedora', 'A Vertedora', 'fontes', -1150, 2800, 40, 'vertedora', 'titanica', { sobe: 3, poder: 'calice' }),
  L(52, 'santo', 'Santo das Cascatas', 'cascatas', 0, 2600, 42, 'santo', 'titanica', { y: 1.2, poder: 'aegis' }),
  L(53, 'dragoes', 'Estreito dos Dragões', 'cascatas', -260, 2260, 34, 'dragoes', 'passagens', { sobe: 2 }),
  L(54, 'anjo', 'Anjo Afogado', 'cascatas', 380, 2250, 36, 'anjo', 'titanica', { y: -1.15, fy: 1 }),
  L(55, 'vermelha', 'Cidade da Penedia', 'penedia', 2250, 2200, 46, 'penhasco', 'fortalezas', { sobe: 4 }),
  L(56, 'crista', 'Castelo da Crista', 'penedia', 2650, 1750, 42, 'castelo', 'fortalezas', { sobe: 24 }),
  L(57, 'barbas', 'Barbas de Pedra', 'bruma', 2350, 3300, 38, 'barbas', 'titanica', { sobe: 3 }),
  L(58, 'escarpa', 'Ermida da Escarpa', 'bruma', -1700, 4650, 34, 'ermida', 'fortalezas', { sobe: 16 }),
  L(59, 'bandeiras', 'Torre das Bandeiras', 'arcos', 2550, 150, 32, 'bandeiras', 'fortalezas', { sobe: 14 }),
  L(60, 'esporao', 'Casa do Esporão', 'bruma', 2700, 3650, 36, 'esporao', 'fortalezas', { sobe: 22 }),
  L(61, 'lago', 'Torre do Lago', 'arcos', 1480, 330, 42, 'lago', 'fortalezas', { y: -1.15, fy: 1 }),
  L(62, 'pendentes', 'Torres Pendentes', 'sorvedouro', -1650, 1900, 38, 'pendentes', 'fortalezas', { sobe: 3 }),
  L(63, 'arcosmar', 'Arcos do Mar', 'arcos', 1750, -170, 44, 'arcosmar', 'passagens', { y: 1.4 }),
  L(64, 'abobada', 'Abóbada do Rio', 'arcos', -1700, 150, 40, 'abobada', 'passagens', { y: 1.4 }),
  L(65, 'porta', 'Porta sob a Rocha', 'arcos', -2350, 260, 36, 'porta', 'passagens', { sobe: 3 }),
  L(66, 'boca', 'Boca de Pedra', 'penedia', 1650, 1850, 36, 'boca', 'passagens', { sobe: 3 }),
  L(67, 'muralhas', 'Muralhas da Geada', 'geada', 100, 4750, 50, 'muralhas', 'passagens', { sobe: 8, poder: 'inverno' }),
  L(68, 'agulha', 'Agulha Gelada', 'geada', -450, 5050, 34, 'agulha', 'passagens', { sobe: 18 }),
  L(69, 'suspensas', 'Ilhas Suspensas', 'ilhas', 1900, 4700, 52, 'ilhas', 'passagens', { sobe: 4, poder: 'galope' }),
  L(70, 'saloes', 'Salões na Rocha', 'prumo', -2650, 3050, 38, 'saloes', 'fortalezas', { sobe: 5 }),
  L(71, 'poco', 'Poço das Pálpebras', 'olhos', -1650, 1180, 30, 'poco', 'abissal', { sobe: 2 }),
  L(72, 'ninfeu', 'Ninfeu Partido', 'fontes', -800, 3150, 32, 'ninfeu', 'passagens', { sobe: 2 }),
  L(73, 'cais', 'Cais do Céu', 'ilhas', 1450, 5000, 32, 'cais', 'passagens', { sobe: 14 }),
];
/** Todos os lugares, de dentro e de fora. */
export const TODOS = [...LUGARES, ...LONGES];
for (const l of LONGES) { l.setor = [Math.floor((l.x - MUNDO.x0) / 128), Math.floor((l.z - MUNDO.z0) / 128)]; LUGAR[l.id] = l; }
/** Lugares do bioma. */
export const doBioma = (b) => LONGES.filter((l) => l.bioma === b);

/** Altura sem estradas nem lugares. */
/** Altura sem janela nem estradas, para o mapa. */
export const terraCrua = (x, z) => terra(x, z);
function terra(x, z) {
  const ax = Math.abs(x), e = Math.max(ax - 938, z - 1810), k = suave(120, 330, e); let n = k < 1 ? bruto(x, z) : 0; if (e > 88 && k < 1) n += ((crista(x / 37, z / 37) - 0.5) * 16 + (crista(x / 13, z / 13) - 0.5) * 5) * suave(88, 130, e) * (1 - suave(200, 330, e)) * suave(80, 200, z) * suave(0.4, 0.62, ruido(x / 260 + 5, z / 260 + 11)); if (k <= 0) return n;
  const costa = costaEm(x), t = suave(costa - 8, costa + 14, z); let a = 0; if (t < 1) { a = Math.min(-3, -1.28 - suave(0, 90, costa - z) * 6); /* Farilhões: pedaços da falésia que o mar já cercou. */ const f = costa - z; if (f > 14 && f < 130) { const u = Math.floor(x / 74), v = Math.floor(z / 74), q = pique(u, v + 40); if (q > 0.5) { const d = Math.hypot(x - (u + 0.5) * 74, z - (v + 0.5) * 74) / (7 + q * 10); if (d < 1.3) a = Math.max(a, mist(a, 9 + q * 22, 1 - suave(0.75, 1.15, d + (ruido(x / 6, z / 6) - 0.5) * 0.4))); } } }
  if (k > 0) { const q = bioma(x, z), g = BIOMAS[BIDS[q.a]].geo, w = 0.5 + 0.5 * suave(0, 90, q.d), o = BIOMAS[BIDS[q.b]].geo; for (let i = 0; i < 4; i++) GEO[i] = mist(k < 1 ? GEO[i] : 0, mist(o[i], g[i], w), k); } if (t <= 0) return mist(n, a, k);
  const q = bioma(x, z), A = BIOMAS[BIDS[q.a]], w = 0.5 + 0.5 * suave(0, 90, q.d); let b = A.h(x, z); if (w < 1) b = mist(BIOMAS[BIDS[q.b]].h(x, z), b, w);
  // Serras entre biomas, com falhas por onde se passa mesmo sem estrada.
  if (q.d < 90) b += (1 - suave(0, 90, q.d)) * suave(0.56, 0.74, ruido(x / 190 + 13, z / 190)) * (26 + 28 * ruido(x / 32, z / 32) + 6 * ruido(x / 9, z / 9));
  { const c = BIDS[q.a] === 'arcos' ? 1 : suave(costa, costa + 150, z); b = Math.max(1, b * c + 1.2 * (1 - c)); } let f = Math.max(ax - 2960, z - 5370, 0); if (f > 0) { if (f > 105) f = Math.max(62, 105 - (f - 105) * 0.4); b += (f / 54) ** 1.4 * 52 * (0.55 + 0.7 * ruido(x / 70, z / 70)) + ((crista(x / 41, z / 41) - 0.5) * 34 + (crista(x / 14, z / 14) - 0.5) * 9) * suave(20, 90, f); } return mist(n, mist(a, b, t), k);
}
for (const l of LONGES) if (l.y === undefined) { let s = 0; for (let i = 0; i < 16; i++) { const a = i * 0.3927, r = l.r * (i % 2 ? 1.2 : 1.9); s += Math.max(1, terra(l.x + Math.cos(a) * r, l.z + Math.sin(a) * r)); } l.y = Math.min(s / 16, 46) + (l.sobe ?? 0); }
const folga = (l) => l.r * (l.sobe > 14 ? 2.7 : l.sobe > 5 ? 2.2 : 1.9);
/** Casas de 128 m com o que cada uma tem: lugares e pontos de estrada. */
const casa = (i, k) => (k + 512) * 4096 + i + 512, noLugar = new Map(), naVia = new Map(), mete = (m, i, k, v) => { const c = casa(i, k), l = m.get(c); if (l) l.push(v); else m.set(c, [v]); }, NADA = [];
for (const l of [...LONGES, ...COLEGIOS]) { const f = folga(l); for (let i = Math.floor((l.x - f - X0) / 128); i <= Math.floor((l.x + f - X0) / 128); i++) for (let k = Math.floor((l.z - f - Z0) / 128); k <= Math.floor((l.z + f - Z0) / 128); k++) mete(noLugar, i, k, l); }
function comLugares(x, z) { let h = terra(x, z); for (const l of noLugar.get(casa(Math.floor((x - X0) / 128), Math.floor((z - Z0) / 128))) ?? NADA) { const f = folga(l), d = Math.hypot(x - l.x, z - l.z); if (d < f) h = mist(h, l.y, 1 - suave(l.r, f, d)); } return h; }

const regiaoCrua = (x, z) => BIDS[bioma(x, z).a];
const S = SAIDAS.map((l) => l.at(-1));
/** Estradas de fora, ligadas às portas do miolo. */
const RUMOS = [
  [S[0], [1200, -46], [1480, -90], [1750, -170], [1960, -40], [2250, 60], [2550, 150]], [[1480, -90], [1500, 80], [1440, 250], [1430, 340]], [S[1], [1180, 470], [1300, 430], [1420, 380]], [[1180, 470], [1300, 700], [1450, 930], [1650, 1150], [1890, 1060], [2150, 950]],
  [[2550, 150], [2480, 450], [2330, 720], [2150, 950]], [S[2], [1160, 1220], [1300, 1250], [1470, 1200], [1650, 1150]], [[1300, 1250], [1400, 1500], [1540, 1700], [1650, 1850], [1950, 1990], [2250, 2200], [2470, 2030], [2650, 1750], [2570, 1380], [2360, 1120], [2150, 950]],
  [S[3], [850, 2080], [980, 2280], [1140, 2460], [1250, 2650], [1120, 2850], [1000, 3050]], [[1250, 2650], [1450, 2780], [1650, 2950], [1960, 3140], [2350, 3300], [2560, 3440], [2700, 3650], [2620, 3980], [2300, 4380], [1900, 4700]], [[1650, 1850], [1560, 2100], [1420, 2380], [1250, 2650]],
  [S[4], [40, 2080], [0, 2320], [0, 2600], [60, 2900], [130, 3200], [150, 3500], [290, 3690], [420, 3900], [330, 4200], [190, 4490], [100, 4750], [-180, 4930], [-450, 5050]], [[40, 2080], [220, 2160], [350, 2240]], [[40, 2080], [-120, 2170], [-260, 2260]],
  [[420, 3900], [760, 4120], [1120, 4420], [1500, 4620], [1900, 4700]], [[1500, 4620], [1460, 4820], [1450, 5000]], [S[5], [-760, 2120], [-960, 2440], [-1150, 2800], [-980, 3010], [-800, 3150], [-420, 3330], [-120, 3440], [150, 3500]],
  [S[6], [-1200, 1270], [-1420, 1230], [-1650, 1180], [-1890, 1070], [-2150, 980]], [[-1420, 1230], [-1510, 1540], [-1650, 1900], [-1910, 2060], [-2200, 2150], [-2380, 2560], [-2650, 3050], [-2500, 3310], [-2250, 3500], [-2100, 3920], [-1850, 4330], [-1700, 4650], [-1250, 4880], [-820, 5020], [-450, 5050]], [[-1150, 2800], [-1500, 2920], [-1840, 3190], [-2250, 3500]],
  [S[7], [-1240, 440], [-1480, 300], [-1700, 150]], [S[8], [-1240, 14], [-1480, 60], [-1700, 150], [-2020, 200], [-2350, 260], [-2370, 560], [-2260, 800], [-2150, 980]],
];
/** Pontos de ~6 m com a altura alisada; quem sai do miolo começa à altura a que a outra estrada acabou. */
export const VIAS = []; for (const p of RUMOS) VIAS.push(((p) => {
  const q = [], c = (i) => p[prende(i, 0, p.length - 1)]; for (let i = 0; i < p.length - 1; i++) { const [a, b, d, e] = [c(i - 1), c(i), c(i + 1), c(i + 2)], n = Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]) / 6); for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t ** 3); q.push([f(0), f(1)]); } } q.push(p.at(-1));
  const s = S.indexOf(p[0]), y0 = s >= 0 ? ESTRADAS[ESTRADAS.length - SAIDAS.length + s].at(-1)[2] : null, cruz = travessias(q), nat = q.map(([x, z]) => leito(x, z, comLugares(x, z))), funda = q.map(([x, z]) => regiaoCrua(x, z) === 'pontes'), h = q.map(([x, z], i) => { if (cruz[i]) return cruz[i].y; if (funda[i]) { let m = -1e9; for (let k = -9; k <= 9; k++) if (nat[i + k] !== undefined) m = Math.max(m, nat[i + k]); return m; } const l = nat[i], o = orla(x, z), e = Math.max(Math.abs(x) - 938, z - 1810); return Math.max(-0.42, o > 0 && e < 330 ? mist(l, Math.min(l, y0 ?? 6), suave(0, 30, o)) : l); });
  const R = 9; let v = q.map(([x, z], i) => { let t = 0, n = 0; for (let k = -R; k <= R; k++) if (h[i + k] !== undefined) { t += h[i + k]; n++; } return [x, z, t / n]; });
  // Dentro de um lugar a estrada fica à altura dele; daí em diante a rampa não passa de 1 em 3, para o cavalo a subir sempre.
  const preso = v.map((a) => LONGES.find((l) => Math.hypot(l.x - a[0], l.z - a[1]) < l.r * 0.96)); preso.forEach((l, i) => { if (l) v[i][2] = l.y; }); if (y0 !== null) { v[0][2] = y0; preso[0] = 1; } cruz.forEach((c, i) => { if (c && !preso[i]) { v[i][2] = c.y; preso[i] = 1; } });
  // Num entroncamento, as duas estradas têm a mesma altura.
  for (const i of [0, v.length - 1]) if (!preso[i]) for (const u of VIAS) for (const b of u) if (Math.hypot(b[0] - v[i][0], b[1] - v[i][1]) < 4) { v[i][2] = b[2]; preso[i] = 1; }
  for (let n = 0; n < 3; n++) { for (let i = 1; i < v.length; i++) if (!preso[i]) v[i][2] = prende(v[i][2], v[i - 1][2] - 2, v[i - 1][2] + 2); for (let i = v.length - 2; i > 0; i--) if (!preso[i]) v[i][2] = prende(v[i][2], v[i + 1][2] - 2, v[i + 1][2] + 2); }
  // Desfiladeiros: onde o chão cai muito abaixo da estrada, viaduto em vez de aterro.
  poePontes(v, cruz, 2); for (let i = 1; i < v.length - 1; i++) if (funda[i] && !v[i][4] && v[i][2] - nat[i] > 4.5) { let j = i; while (j < v.length - 2 && !v[j + 1][4] && v[j + 1][2] - nat[j + 1] > 3) j++; for (let k = i; k <= j; k++) v[k][4] = 1; fazPonte(v.slice(i - 1, j + 2)); i = j + 1; } return v;
})(p));
for (const v of VIAS) for (const p of v) for (const i of new Set([Math.floor((p[0] - 44 - X0) / 128), Math.floor((p[0] + 44 - X0) / 128)])) for (const k of new Set([Math.floor((p[1] - 44 - Z0) / 128), Math.floor((p[1] + 44 - Z0) / 128)])) mete(naVia, i, k, p);
export const viasDe = (i, k) => naVia.get(casa(i, k)) ?? NADA, lugaresDe = (i, k) => noLugar.get(casa(i, k)) ?? NADA;

/** Folga dos lugares: 0 dentro deles, 1 em campo aberto. */
const livre = (x, z) => { let m = 1; for (const l of noLugar.get(casa(Math.floor((x - X0) / 128), Math.floor((z - Z0) / 128))) ?? NADA) { const d = Math.hypot(x - l.x, z - l.z); const f = folga(l); if (d < f) m *= suave(l.r * 1.02, f, d); } return m; };
/** Um nó da grelha de 4 m: altura, distância à estrada e bioma. */
const No = { h: 0, v: 99, b: 0 };
function no(i, k) {
  const x = X0 + i * PS, z = Z0 + k * PS; let h = comLugares(x, z), v = 99, y = 0, po = 0; for (const p of naVia.get(casa(i >> 5, k >> 5)) ?? NADA) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < v) { v = d; y = p[2]; po = p[4]; } } h = patamar(x, z, terrainHeight(x, z, h, v, livre(x, z), GEO), comLugares); h = leito(x, z, h); if (po) { /* A margem abre-se para a ponte sair à face da estrada. */ h = Math.min(h, y - 0.3 + Math.max(0, v - 3.6) * 0.8); v = Math.max(v, 4.8); } else { const m = suave(3, 14, Math.abs(h - y)), larga = 12 + m * 13; if (v < larga) { h = mist(h, y, 1 - suave(3.6 + m, larga, v)); if (noRio(x, z) && Math.abs(y + 0.28 - aguaRio(x, z)) > 0.5) h = reabre(x, z, h); } } No.h = h; No.v = v; No.b = bioma(x, z).a; return No;
}

/** Janela de 2048 m que anda com quem joga. As arrumações dão a volta (nó módulo 512), por isso andar 128 m só refaz uma fila de setores. */
export const JAN = { n: 512, q: 16, alt: new Float32Array(512 * 512), via: new Float32Array(512 * 512).fill(99), bio: new Uint8Array(512 * 512), dono: new Int32Array(256).fill(-1), fino: new Uint8Array(256), ci: 8, ck: 8, fila: [] };
const vaga = (i, k) => (k & 15) * 16 + (i & 15), ehMiolo = (i, k) => i >= 0 && k >= 0 && i < 16 && k < 16;
const poeNo = (o, i, k) => { if (i >= 0 && k >= 0 && i < NN && k < NN) { JAN.alt[o] = ALT[k * NN + i]; JAN.via[o] = VIA[k * NN + i]; JAN.bio[o] = 255; } else { no(i, k); JAN.alt[o] = No.h; JAN.via[o] = No.v; JAN.bio[o] = No.b; } };
/** Setor grosseiro: um nó em cada quatro, o resto por meio. Serve ao longe e enche a janela depressa. */
function grosso(si, sk) {
  const n = vaga(si, sk); if (ehMiolo(si, sk)) return fino(si, sk).next(); const H = new Float32Array(81), V = new Float32Array(81), B = new Uint8Array(81); for (let k = 0; k < 9; k++) for (let i = 0; i < 9; i++) { const a = si * 32 + i * 4, b = sk * 32 + k * 4, o = k * 9 + i; if (a >= 0 && b >= 0 && a < NN && b < NN) { H[o] = ALT[b * NN + a]; V[o] = VIA[b * NN + a]; B[o] = 255; } else { no(a, b); H[o] = No.h; V[o] = No.v; B[o] = No.b; } }
  for (let k = 0; k < 32; k++) for (let i = 0; i < 32; i++) { const u = i / 4, v = k / 4, a = u | 0, b = v | 0, f = u - a, g = v - b, p = b * 9 + a, o = (((sk * 32 + k) & 511) << 9) + ((si * 32 + i) & 511), m = (M) => mist(mist(M[p], M[p + 1], f), mist(M[p + 9], M[p + 10], f), g); JAN.alt[o] = m(H); JAN.via[o] = m(V); JAN.bio[o] = B[p]; if (JAN.bio[o] === 255) JAN.bio[o] = 0; } JAN.dono[n] = casa(si, sk); JAN.fino[n] = 0;
}
/** Setor fino, às linhas: quem chama decide quantas faz por quadro. */
function* fino(si, sk) {
  const n = vaga(si, sk), m = ehMiolo(si, sk); if (!m && JAN.dono[n] !== casa(si, sk)) grosso(si, sk);
  if (m) { for (let k = 0; k < 32; k++) { const a = (sk * 32 + k) * NN + si * 32, o = (((sk * 32 + k) & 511) << 9) + ((si * 32) & 511); JAN.alt.set(ALT.subarray(a, a + 32), o); JAN.via.set(VIA.subarray(a, a + 32), o); JAN.bio.fill(255, o, o + 32); } JAN.dono[n] = casa(si, sk); JAN.fino[n] = 1; return; }
  const A = new Float32Array(1024), V = new Float32Array(1024), B = new Uint8Array(1024); for (let k = 0; k < 32; k++) { for (let i = 0; i < 32; i++) { no(si * 32 + i, sk * 32 + k); const o = k * 32 + i; A[o] = No.h; V[o] = No.v; B[o] = No.b; } if (k % 4 === 3) yield; }
  if (JAN.dono[n] !== casa(si, sk)) return; for (let k = 0; k < 32; k++) { const o = (((sk * 32 + k) & 511) << 9) + ((si * 32) & 511), a = k * 32; JAN.alt.set(A.subarray(a, a + 32), o); JAN.via.set(V.subarray(a, a + 32), o); JAN.bio.set(B.subarray(a, a + 32), o); } JAN.fino[n] = 1;
}
for (let k = 0; k < 16; k++) for (let i = 0; i < 16; i++) fino(i, k).next();
/** Põe a janela em volta do ponto e devolve o que falta fazer. `pronto(i, k, fino)` avisa quem desenha. */
let obra = null;
export function centra(x, z) {
  const ci = Math.floor((x - X0) / 128), ck = Math.floor((z - Z0) / 128); if (ci === JAN.ci && ck === JAN.ck && JAN.fila) { if (JAN.fila.length || JAN.visto) return JAN.fila.length; } JAN.ci = ci; JAN.ck = ck; JAN.visto = 1; obra = null; const f = [];
  for (let k = ck - 8; k < ck + 8; k++) for (let i = ci - 8; i < ci + 8; i++) { const n = vaga(i, k), d = Math.hypot(i - ci, k - ck); if (JAN.dono[n] !== casa(i, k)) f.push([d < 2.3 ? d : d + 20, i, k, 0]); if (JAN.dono[n] !== casa(i, k) || !JAN.fino[n]) if (!ehMiolo(i, k)) f.push([d < 2.3 ? d + 0.1 : d + 60, i, k, 1]); } f.sort((a, b) => a[0] - b[0]); JAN.fila = f; return f.length;
}
/** Trabalha na fila até gastar `ms` ou, com `raio` em setores, até ter tudo pronto nessa distância. */
export function avanca(ms, pronto, raio = 0) {
  const t0 = performance.now(), c = JAN.ci, d = JAN.ck; while (JAN.fila.length || obra) {
    if (!raio && performance.now() - t0 > ms) return; if (!obra) { const f = JAN.fila[0]; if (raio && f[0] >= 20 && f[3] && !(Math.hypot(f[1] - c, f[2] - d) <= raio)) return; JAN.fila.shift(); if (!f[3]) { grosso(f[1], f[2]); pronto(f[1], f[2], ehMiolo(f[1], f[2])); continue; } obra = { i: f[1], k: f[2], g: fino(f[1], f[2]) }; }
    if (obra.g.next().done) { pronto(obra.i, obra.k, true); obra = null; }
  }
}
const memo = new Map(), valor = (i, k, q) => {
  if (i >= 0 && k >= 0 && i < NN && k < NN) return q ? VIA[k * NN + i] : ALT[k * NN + i]; const n = ((k >> 5) & 15) * 16 + ((i >> 5) & 15); if (JAN.fino[n] && JAN.dono[n] === casa(i >> 5, k >> 5)) { const o = ((k & 511) << 9) + (i & 511); return q ? JAN.via[o] : JAN.alt[o]; }
  const c = (k + 4096) * 8192 + i + 4096; let v = memo.get(c); if (!v) { no(i, k); if (memo.size > 30000) memo.clear(); memo.set(c, (v = [No.h, No.v])); } return v[q];
};
const le = (x, z, q) => { const u = (x - X0) / PS, v = (z - Z0) / PS, i = Math.floor(u), k = Math.floor(v), f = u - i, g = v - k, b = valor(i + 1, k, q), c = valor(i, k + 1, q); if (f + g <= 1) { const a = valor(i, k, q); return a + f * (b - a) + g * (c - a); } const d = valor(i + 1, k + 1, q); return d + (1 - f) * (c - d) + (1 - g) * (b - d); };
FORA.alt = (x, z) => le(x, z, 0); FORA.estrada = (x, z) => le(x, z, 1); FORA.regiao = (x, z) => BIDS[bioma(x, z).a];
FORA.bosque = (x, z) => { if (le(x, z, 0) < 0.35 || le(x, z, 1) < 5.5 || noRio(x, z, 1.2)) return 0; for (const l of lugaresDe(Math.floor((x - X0) / 128), Math.floor((z - Z0) / 128))) if (Math.hypot(x - l.x, z - l.z) < l.r * 1.05) return 0; return BIOMAS[BIDS[bioma(x, z).a]].mata(x, z) * (orla(x, z) > 20 ? 0.4 : 1); };
/** Lugar de fora que contém o ponto, com `m` metros de folga. */
export const longeEm = (x, z, m = 0) => { if (noMiolo(x, z)) return null; for (const l of lugaresDe(Math.floor((x - X0) / 128), Math.floor((z - Z0) / 128))) if (Math.hypot(x - l.x, z - l.z) < l.r + m) return l; return null; };
