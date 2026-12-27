// world-ceu.js — Contrapeso, a vila que subiu: a ilha grande, os três ilhéus das amarras, as pontes de corda e a barca de pedra que lá leva.
import * as T from 'three';
import { alt, semente } from './core-mapa.js';
import { ruido } from './core-mapa.js';
import { macio, molda, solda, Obra } from './world-oficina.js';
import { copa } from './world-terra.js';
import { Kit } from './world-longe.js';
import { hera, lanterna, ramalhete } from './world-casas.js';

const { sin, cos, PI, max, min, hypot } = Math, PAU = 0x3a281a, TAB = 0x6b4a2e, PEDRA = 0x8d8a78, PEDRA2 = 0x6f6d60, ROCHA = 0x6a6f60, FERRO = 0x2f3434, OURO = 0x9a7434, RELVA = 0x46602f;
/** Onde fica tudo. A ilha grande é o centro; `y` é a altura da praça. */
export const CEU = { x: 1640, z: 4770, y: 66, R: 30, cais: { x: 1450, y: 31.08, z: 5037.9 }, vila: { x: 1640, y: 66, z: 4804.2 },
  ilheus: [{ x: 1700, z: 4752, y: 69, r: 9, nome: 'Amarra do Nascente' }, { x: 1598, z: 4722, y: 72, r: 9.5, nome: 'Amarra do Norte' }, { x: 1581, z: 4786, y: 67.4, r: 9, nome: 'Amarra do Poente' }] };
const ROTA = new T.CatmullRomCurve3([[1450, 31.08, 5037.9], [1452, 42, 5058], [1500, 58, 5056], [1548, 70, 4990], [1572, 74, 4900], [1622, 69, 4836], [1640, 66, 4804.2]].map((v) => new T.Vector3(...v)), false, 'centripetal');
/** Ponto da viagem, com `u` de 0 (cais) a 1 (vila). */
export const rota = (u, v = new T.Vector3()) => ROTA.getPointAt(min(1, max(0, u)), v);

/** Ilha que flutua: prato de terra em cima, raiz de rocha por baixo. */
function ilha(k, x, y, z, r, fundo, sem) {
  const o = k.em(x, y, z), P = [[0.02, -1], [0.1, -0.93], [0.2, -0.74], [0.36, -0.55], [0.62, -0.36], [0.86, -0.2], [1, -0.07], [1.03, -0.02], [1, 0]].map(([a, b]) => new T.Vector2(a * r, b * fundo));
  if (o.oca) { o.forma(); o.forma(); } else {
    o.forma(molda(solda(new T.LatheGeometry(P, r > 15 ? 72 : 36)), (v) => { const a = Math.atan2(v.x, v.z), q = -v.y / fundo, f = ruido(v.x * 0.16 + sem, v.z * 0.16 + v.y * 0.1), g = Math.abs(2 * ruido(a * 3 + sem, v.y * 0.11) - 1), e = q < 0.01 ? 1 : 1 + (f - 0.5) * 0.5 * min(1, q * 8) - g * 0.2 * min(1, q * 5); v.x *= e; v.z *= e; if (q > 0.05) v.y += (f - 0.5) * fundo * 0.16; }), ROCHA, 15, 3, 3);
    o.forma(molda(new T.RingGeometry(0.01, r * 1.012, r > 15 ? 64 : 32, r > 15 ? 14 : 5).rotateX(-PI / 2), (v) => { const d = hypot(v.x, v.z) / r; v.y = 0.02 - max(0, d - 0.96) * 5; }), RELVA, 15, 2, 2);
  }
  const passo = r > 15 ? 2 : 1.5; for (let i = -r + passo / 2; i < r; i += passo) { const w = Math.sqrt(max(0, r * r - i * i)) - 0.1; if (w > 0.5) k.s(x + i - passo / 2, x + i + passo / 2, y - 2.4, y, z - w, z + w, { cam: false }); }
}
/** Ponte de corda: tábuas em catenária, pisadas uma a uma. */
function ponte(k, a, b) {
  const L = hypot(b[0] - a[0], b[2] - a[2]), n = Math.ceil(L / 0.62), g = Math.atan2(b[0] - a[0], b[2] - a[2]), cai = L * 0.045, em = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - cai * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u], c = cos(g), s = sin(g);
  for (let i = 0; i <= n; i++) { const [x, y, z] = em(i / n), o = k.em(x, y, z, g); o.bloco(1.9, 0.09, 0.5, 0, -0.05, 0, i % 5 ? TAB : 0x5a3c24, 4, 0, (k.r() - 0.5) * 0.06, (k.r() - 0.5) * 0.05); k.s(x - 1.02, x + 1.02, y - 0.5, y, z - 1.02, z + 1.02, { cam: false }); }
  // Cordas e montantes; a corda prende quem passa, por isso é parede baixa aos troços.
  for (const l of [-1, 1]) for (let i = 0; i < 12; i++) { const p = em(i / 12), q = em((i + 1) / 12), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.95, (p[2] + q[2]) / 2], d = hypot(q[0] - p[0], q[2] - p[2]), t = Math.atan2(q[1] - p[1], d), X = m[0] + c * l, Z = m[2] - s * l, o = k.em(X, m[1], Z, g); o.bloco(0.055, 0.055, d + 0.05, 0, 0, 0, 0x7a6444, 0, -t); o.bloco(0.04, 0.04, d + 0.05, 0, -0.45, 0, 0x7a6444, 0, -t); o.bloco(0.045, 1, 0.045, 0, -0.48, 0, 0x7a6444, 0); for (let e = 0; e < 3; e++) { const u = (e + 0.5) / 3, x = p[0] + (q[0] - p[0]) * u + c * l * 1.12, z = p[2] + (q[2] - p[2]) * u - s * l * 1.12, y = p[1] + (q[1] - p[1]) * u; k.s(x - 0.2, x + 0.2, y + 0.1, y + 1.1, z - 0.2, z + 0.2, { cam: false }); } }
  for (const [p, u] of [[a, 0], [b, 1]]) for (const l of [-1, 1]) { const o = k.em(p[0] + c * l * 1.15, p[1], p[2] - s * l * 1.15); o.tubo(0.13, 0.17, 2.4, 0, 0.7, 0, PAU, 4, 8); lanterna(o, 0, 2.05, 0); if (u === (l > 0 ? 1 : 0)) k.tocha(p[0] + c * l * 1.15, p[1] + 2, p[2] - s * l * 1.15, 0.6); }
}
/** Murete da borda, com falhas onde passam as pontes e o cais. */
function borda(k, r, abre) { for (let i = 0, n = Math.round(r * 2.6); i < n; i++) { const a = (i / n) * 2 * PI, x = sin(a) * r, z = cos(a) * r; if (abre.some((b) => Math.abs(Math.atan2(sin(a - b), cos(a - b))) * r < 2.4)) continue; if (k.r() < 0.09) continue; const h = 0.75 + k.r() * 0.3, o = k.em(x, k.oy ?? 0, z, a); o.bloco((2 * PI * r) / n + 0.04, h, 0.45, 0, h / 2, 0, i % 3 ? PEDRA2 : PEDRA, 1); } }

function vila(k) {
  const { o, C, l } = k, R = CEU.R; ilha(k, 0, 0, 0, R, 40, 3.7);
  const rumo = (q) => Math.atan2(q.x - CEU.x, q.z - CEU.z), abre = [0, ...CEU.ilheus.map(rumo)]; borda(k, R - 0.6, abre);
  // Praça de calçada, ruas até cada ponte e, ao meio, o prumo: um sino virado para baixo, seguro pela terra.
  k.em(0, 0.05, 0).forma(new T.CircleGeometry(8.6, 40).rotateX(-PI / 2), PEDRA, 19); for (const a of abre) for (let d = 8.4; d < R - 0.4; d += 1.7) k.em(sin(a) * d, 0, cos(a) * d, a).bloco(2.5, 0.1, 1.72, 0, 0.02, 0, PEDRA, 19);
  k.em(0, 0, 0); o.tubo(3, 3.3, 0.42, 0, 0.2, 0, PEDRA2, 1, 16); o.tubo(2.3, 2.5, 0.4, 0, 0.58, 0, PEDRA, 1, 16); k.redondo(0, 0, 2.7, 0.78, -1); for (let i = 0; i < 3; i++) { const a = i * 2.094; o.bloco(0.5, 7.2, 0.62, sin(a) * 1.9, 3.9, cos(a) * 1.9, PEDRA2, 1, -0.2, a, 0); } o.tubo(0.7, 1.05, 0.6, 0, 7.3, 0, PEDRA, 1, 12);
  for (let i = 0; i < 9; i++) o.forma(new T.TorusGeometry(0.15, 0.045, 6, 12).scale(1, 1.5, 1).rotateY(i % 2 ? PI / 2 : 0).translate(0, 6.9 - i * 0.33, 0), FERRO, 11); o.forma(new T.LatheGeometry([[0.05, 0], [0.32, 0.03], [0.5, 0.3], [0.58, 0.85], [0.74, 1.28], [0.98, 1.5]].map((p) => new T.Vector2(...p)), 24).translate(0, 2.4, 0), OURO, 11); o.forma(new T.SphereGeometry(0.2, 12, 8).translate(0, 2.3, 0), FERRO, 11);
  // Casas dos que subiram: viradas à praça, com a soleira torta de quem caiu para cima.
  for (const [x, z, w, d, g, op] of [[-13, 9, 6.4, 5.4, PI / 2, {}], [-13.5, 0.4, 6, 5.4, PI / 2, { loja: 0x2f5a56 }], [13.6, 6.5, 6.6, 5.6, -PI / 2, {}], [13, -4, 5.8, 5.4, -PI / 2, { loja: 0x7a2c26 }], [-4.4, -14.6, 6.2, 5.6, 0, {}], [5.6, -15.4, 6.4, 5.4, 0, { andar: false }], [-20.6, -10.4, 5, 5, PI / 2, { andar: false }]]) k.casa(x, z, w, d, g);
  // Torre do vento, horta, moinho de panos e bancos.
  k.torre(17.5, 15, 1.7, 13, { c: 0x9a9a8a, teto: 0x2a6a70, base: 1 }); k.em(16.6, 0, -15, 0.5); o.tubo(1.6, 2.1, 6, 0, 3, 0, 0xb8ad90, 2, 12); o.forma(new T.ConeGeometry(2, 2, 12).translate(0, 7, 0), 0x3a4a44, 3, 9, 3); k.redondo(16.6, -15, 1.9, 6, -1); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + 0.4; o.bloco(0.14, 4.6, 0.1, sin(a) * 2.3, 5.4 + cos(a) * 2.3, 2, PAU, 4, 0, 0, -a); o.bloco(1, 3.4, 0.03, sin(a) * 2.6 + cos(a) * 0.5, 5.4 + cos(a) * 2.6 - sin(a) * 0.5, 2.02, 0xb9a87e, 2, 0, 0, -a); }
  for (let i = 0; i < 4; i++) for (let q = 0; q < 6; q++) { const x = -20 + i * 1.5, z = -6 + q * 0.95; if (!q) k.em(x, 0, -3.6).bloco(0.9, 0.16, 5.8, 0, 0.05, 0, 0x33261a, 0); k.em(x, 0, z); ramalhete(o, 0, 0.12, 0, 0.5, i % 2 ? 0xb8552a : 0xc8b84a, 2); }
  for (const [x, z, g] of [[5.6, 5.6, 0.8], [-5.6, 5.6, -0.8], [6.4, -4, 2]]) { k.em(x, 0, z, g); o.bloco(2, 0.12, 0.5, 0, 0.46, 0, TAB, 4); for (const s of [-0.8, 0.8]) o.bloco(0.16, 0.42, 0.44, s, 0.2, 0, PEDRA2, 1); }
  for (const [x, z] of [[8.4, 1], [-8.4, 3], [1.8, 11], [-1.8, 20], [2, 27], [-8, -7]]) { k.em(x, 0, z); o.tubo(0.09, 0.13, 2.7, 0, 1.35, 0, FERRO, 11, 8); lanterna(o, 0, 2.8, 0, 1.5); k.tocha(x, 2.8, z, 0.7); }
  // Erva e flores soltas, longe da calçada.
  for (let i = 0; i < 150; i++) { const a = k.r() * 6.28, d = 9.6 + k.r() * (R - 11), x = sin(a) * d, z = cos(a) * d, m = k.r(); if (abre.some((b) => Math.abs(sin(a - b)) * d < 1.9 && cos(a - b) > 0)) { continue; } k.em(x, 0, z, a); if (m < 0.2) ramalhete(o, 0, 0, 0, 0.4, [0xc8b84a, 0xb8c4d8, 0xb8552a][i % 3], 3); else for (let e = 0; e < 5; e++) o.forma(new T.ConeGeometry(0.035, 0.3 + ((e * 7 + i) % 5) * 0.07, 3).translate(0, 0.16, 0).rotateX(((e % 3) - 1) * 0.3).rotateZ(((e % 2) - 0.5) * 0.5).translate((e - 2) * 0.09, 0, ((e * 3) % 4) * 0.08), e % 2 ? 0x4c6a2c : 0x6a8038, 0); }
  // Cais da barca e as casas que ficaram a meio da subida, presas por baixo.
  k.em(0, 0, R); for (let i = -2; i < 3; i++) o.bloco(3.6, 0.2, 0.62, 0, -0.08, i * 0.64 - 0.6, TAB, 4); for (const s of [-1, 1]) o.tubo(0.15, 0.19, 3.4, s * 1.9, 0.5, 0.6, PAU, 4, 8); k.s(-1.8, 1.8, -1, 0.02, R - 2.4, R + 1, { cam: false });
  if (!C.mudo) (C.aguas ??= []).push({ x: l.x - 24, y: l.y - 48, z: l.z + 17, w: 3.4, h: 47, ry: -0.9, id: 'ceu' }, { x: l.x + 26, y: l.y - 46, z: l.z - 14, w: 2.4, h: 45, ry: 2.1, id: 'ceu' });
  for (const [x, z, e] of [[-19, 18, 1], [20, -5, 0.9], [-3.5, -24, 1.1], [9.5, 20, 0.8]]) { const [X, Z] = [l.x + x, l.z + z]; k.s(x - 0.35, x + 0.35, 0, 4, z - 0.35, z + 0.35, { cam: false }); C.arvore?.((fim) => { const q = semente(X), t = [macio(molda(new T.CylinderGeometry(0.22 * e, 0.46 * e, 4.6 * e, fim ? 6 : 10, 4).translate(0, 2.3 * e, 0), (v) => { v.x += sin(v.y * 0.7) * 0.25; }), 0x3a2c20)]; for (let i = 0; i < (fim ? 4 : 6); i++) copa(t, q, fim, i ? cos(i * 1.3) * 1.7 * e : 0.2, (4.6 + (i ? q() * 0.9 : 1.6)) * e, i ? sin(i * 1.3) * 1.7 * e : 0, (i ? 1.6 : 2) * e, 0.8, 0x14301c, 0x6a9a58); return t; }, X, l.y, Z); }
}
function ilheu(k, q, i) {
  const { o } = k; k.oy = 0; ilha(k, 0, 0, 0, q.r, q.r * 1.7, 11 + i * 5); const a0 = Math.atan2(CEU.x - q.x, CEU.z - q.z); borda(k, q.r - 0.4, [a0]);
  // Cabrestante: a corrente desce até à terra.
  k.em(0, 0, 0); o.tubo(2.3, 2.6, 0.3, 0, 0.12, 0, PEDRA2, 1, 14); o.tubo(0.72, 0.82, 1.5, 0, 1, 0, TAB, 4, 12); for (const y of [0.5, 1.5]) o.tubo(0.88, 0.88, 0.12, 0, y, 0, FERRO, 11, 14); o.tubo(1, 0.8, 0.24, 0, 1.86, 0, PEDRA, 1, 12); k.redondo(0, 0, 0.9, 2, -1); for (let e = 0; e < 4; e++) { const a = (e * PI) / 2 + 0.3; o.bloco(0.1, 0.1, 2, sin(a) * 1.4, 1.25, cos(a) * 1.4, PAU, 4, 0, a); }
  for (const s of [-1, 1]) { const a = a0 + PI + s * 0.8, X = sin(a) * (q.r - 2.2), Z = cos(a) * (q.r - 2.2); k.em(X, 0, Z, a); o.bloco(1.1, 4.4, 1.1, 0, 2.1, 0, PEDRA2, 1); o.bloco(1.4, 0.3, 1.4, 0, 4.4, 0, PEDRA, 1); lanterna(o, 0, 4.85, 0, 2); k.tocha(X, 4.9, Z, 0.8); if (s > 0) hera(o, 0, 1.6, 0.6, 1.1, 2.6, 0); }
  const h = q.y - alt(q.x, q.z), y0 = -q.r * 1.55; for (let y = y0, n = 0; y > -h; y -= 1.75, n++) o.em(q.x, q.y + y, q.z, n % 2 ? PI / 2 : 0).forma(new T.TorusGeometry(0.62, 0.2, 5, 10).scale(1, 1.6, 1), FERRO, 11); o.em(q.x, q.y - h, q.z); o.tubo(1.6, 2.4, 2.2, 0, 0.6, 0, PEDRA2, 1, 9); o.forma(new T.TorusGeometry(1, 0.26, 6, 14).translate(0, 2, 0), FERRO, 11);
}
/** Regista a vila, os ilhéus e as pontes na lista de obras, e devolve a barca. */
export function ergueCeu(cena) {
  const C = cena.cidade, em = (x, z, y, id) => ({ x, y, z, id }); C.obra((o) => { o.chao = null; vila(new Kit(C, o, em(CEU.x, CEU.z, CEU.y, 'ceu'))); }, CEU.x, CEU.z, 36, 620);
  CEU.ilheus.forEach((q, i) => { C.obra((o) => { o.chao = null; const k = new Kit(C, o, em(q.x, q.z, q.y, 'ceu')); k.r = semente(50 + i); ilheu(k, q, i); }, q.x, q.z, 14, 560); C.obra((o) => { o.chao = null; const k = new Kit(C, o, em(CEU.x, CEU.z, CEU.y, 'ceu')), g = Math.atan2(q.x - CEU.x, q.z - CEU.z), d = hypot(q.x - CEU.x, q.z - CEU.z); k.r = semente(70 + i); ponte(k, [sin(g) * (CEU.R - 0.9), 0, cos(g) * (CEU.R - 0.9)], [sin(g) * (d - q.r + 0.7), q.y - CEU.y, cos(g) * (d - q.r + 0.7)]); }, (q.x + CEU.x) / 2, (q.z + CEU.z) / 2, 18, 420); });
}
/** A barca: uma laje arrancada ao cais, com amurada, mastro e lanterna. Origem no convés. */
export function barca(cena) {
  const o = new Obra(semente(23)); if (!o.oca) o.forma(molda(solda(new T.IcosahedronGeometry(1, 5)), (v) => { const f = ruido(v.x * 2.4 + 4, v.z * 2.4 + v.y); v.multiplyScalar(0.86 + f * 0.3); if (v.y > 0.02) v.y = 0.02; }).scale(3.3, 3.1, 4.3).translate(0, -0.2, 0), ROCHA, 15, 3, 3);
  for (let i = 0; i < 9; i++) o.bloco(4.9, 0.12, 0.74, 0, -0.06, -3.04 + i * 0.76, i % 2 ? TAB : 0x5e4228, 4); for (const s of [-1, 1]) { o.bloco(0.3, 0.7, 7, s * 2.5, 0.3, 0, PEDRA2, 1); o.bloco(0.4, 0.12, 7.1, s * 2.5, 0.7, 0, PEDRA, 1); for (let i = -1; i < 2; i++) o.bloco(0.5, 0.95, 0.5, s * 2.5, 0.42, i * 3.3, PEDRA, 1); }
  o.bloco(4.8, 0.7, 0.3, 0, 0.3, 3.5, PEDRA2, 1); o.bloco(4.9, 0.12, 0.4, 0, 0.7, 3.5, PEDRA, 1); o.tubo(0.1, 0.15, 5.4, 0, 2.7, -1.2, PAU, 4, 8); o.bloco(3.2, 0.1, 0.1, 0, 4.7, -1.2, PAU, 4); lanterna(o, 1.4, 4.2, -1.2, 1.7); lanterna(o, -1.4, 4.2, -1.2, 1.7); for (let i = 0; i < 3; i++) o.forma(molda(new T.IcosahedronGeometry(0.42, 1), (v) => v.multiplyScalar(0.9 + ruido(v.x * 3 + i, v.z * 3) * 0.25)).translate(-1.6 + i * 0.75, 0.28, 2.6), 0x7a7566, 15);
  const m = o.fim(cena); m.matrixAutoUpdate = true; m.position.copy(ROTA.points[0]); return m;
}
