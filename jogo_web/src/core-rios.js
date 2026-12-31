// core-rios.js — os rios: por onde correm, a que altura vai a água e como o leito se escava no terreno. Só contas; a água que se vê está em world-rios.js.
// Um rio é uma vala: leito côncavo, margem baixa que se pode descer e, daí para fora, o vale que ele próprio abriu. As linhas vêm gravadas em core-rios-fixos.js.
import { RIOS_FIXOS } from './core-rios-fixos.js';

const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mist = (a, b, t) => a + (b - a) * t;
/** `{ id, nome, tipo, abre, fundo, pts: [[x, z, y, w]] }`: `y` é a água, `w` meia largura, `abre` a inclinação do vale e `fundo` a fundura a meio. `tipo`: agua, lava ou gelo. */
export const RIOS = RIOS_FIXOS;
const LADO = 64, CASAS = new Map(), casa = (i, k) => (k + 64) * 512 + i + 64;
/** Até onde o rio mexe no terreno, para lá da margem. */
const alcance = (r) => (r.abre > 1 ? 26 : r.abre > 0.5 ? 44 : 78);
for (const r of RIOS) for (let n = 1; n < r.pts.length; n++) {
  const a = r.pts[n - 1], b = r.pts[n], m = Math.max(a[3], b[3]) + alcance(r); for (let i = Math.floor((Math.min(a[0], b[0]) - m) / LADO); i <= Math.floor((Math.max(a[0], b[0]) + m) / LADO); i++) for (let k = Math.floor((Math.min(a[1], b[1]) - m) / LADO); k <= Math.floor((Math.max(a[1], b[1]) + m) / LADO); k++) { const c = casa(i, k); (CASAS.get(c) ?? CASAS.set(c, []).get(c)).push([r, a, b]); }
}
const Q = { r: null, d: 0, w: 0, y: 0, cai: 0 };
/** O troço de rio mais perto do ponto: distância ao eixo, meia largura e altura da água. Nulo se não há rio por perto. O objeto é reaproveitado. */
export function rioEm(x, z) {
  const l = CASAS.get(casa(Math.floor(x / LADO), Math.floor(z / LADO))); if (!l) return null; let m = 1e9; Q.r = null;
  for (const [r, a, b] of l) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), w = a[3] + (b[3] - a[3]) * t; if (d - w < m) { m = d - w; Q.r = r; Q.d = d; Q.w = w; Q.y = a[2] + (b[2] - a[2]) * t; Q.cai = Math.abs(b[2] - a[2]) / Math.sqrt(dx * dx + dz * dz); } }
  return Q.r && m < alcance(Q.r) ? Q : null;
}
/** Fundo do rio dentro das margens. Ao nível do mar nunca passa da fundura a que ainda se anda. */
const cama = (q, h) => Math.min(h, Math.max(q.y - (q.r.fundo ?? 1.1) * (1 - (q.d / q.w) ** 2) - 0.12, q.y < -0.3 ? -1.66 : -1e9));
/** Volta a abrir o leito depois de uma obra lhe ter posto terra em cima. */
export const reabre = (x, z, h) => { const q = rioEm(x, z); return q && q.d < q.w ? cama(q, h) : h; };
/** Verdadeiro dentro do rio ou a menos de `m` metros da margem. */
export const noRio = (x, z, m = 0) => { const q = rioEm(x, z); return !!q && q.d < q.w + m; };
/** Escava o rio numa altura de terreno: leito, praia, margem e vale; onde a terra é mais baixa do que a água, ergue-lhe a margem. */
export function leito(x, z, h) {
  const q = rioEm(x, z); if (!q) return h; const { d, w, y, r } = q, f = d - w; if (f <= 0) return cama(q, h); const A = alcance(r);
  const abre = r.abre ?? 0.34, teto = y + 0.22 + Math.max(0, f - 1.5) * abre + Math.max(0, f - 14) * abre * 0.5, sai = suave(A * 0.6, A, f), chao = y < -0.3 && h < -0.5 ? h : mist(y + 0.32, h, suave(9, 40, f)); return Math.max(h > teto ? mist(teto + (h - teto) * 0.06, h, sai) : h, Math.min(chao, y + 0.32 + f));
}
/** Altura da água do rio neste ponto, ou nulo em terra. */
export const aguaRio = (x, z) => { const q = rioEm(x, z); return q && q.d < q.w + 0.6 ? q.y : null; };

/** Onde uma estrada encontra os rios: por ponto, nulo ou `{ y, ponte }`. Ribeiro estreito passa-se a vau; o resto e a lava pedem ponte. */
export function travessias(v) {
  const l = v.map(([x, z]) => { const q = rioEm(x, z); return q && q.d < q.w + 2.4 ? { y: q.y, w: q.w, lava: q.r.tipo === 'lava' } : null; });
  for (let i = 0; i < l.length; i++) if (l[i]) { let j = i; while (l[j + 1]) j++; let p = false, y = -1e9; for (let k = i; k <= j; k++) { if (l[k].w > 6.4 || l[k].lava) p = true; y = Math.max(y, l[k].y); } for (let k = i; k <= j; k++) l[k] = { y: p ? y + 1.75 : l[k].y - 0.28, ponte: p }; i = j; } return l;
}
/** Pontes: `v` são os pontos do tabuleiro com a altura, `l` meia largura. */
export const PONTES = [], PASSA = { y: 1e9 }; const NAPONTE = new Map(), cp = (i, k) => (k + 128) * 1024 + i + 128;
export function fazPonte(v, l = 2.7, tipo = 'pedra') {
  const p = { v, l, tipo, n: PONTES.length }; PONTES.push(p); for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i]; for (let u = Math.floor((Math.min(a[0], b[0]) - l) / 32); u <= Math.floor((Math.max(a[0], b[0]) + l) / 32); u++) for (let k = Math.floor((Math.min(a[1], b[1]) - l) / 32); k <= Math.floor((Math.max(a[1], b[1]) + l) / 32); k++) { const c = cp(u, k); (NAPONTE.get(c) ?? NAPONTE.set(c, []).get(c)).push([a, b, p, i === 1, i === v.length - 1]); } } return p;
}
/** Altura do tabuleiro neste ponto, ou nulo. Quem anda por baixo (`PASSA.y` bem abaixo dele) não o sente. */
export function tabuleiro(x, z, m = 0) {
  const c = NAPONTE.get(cp(Math.floor(x / 32), Math.floor(z / 32))); if (!c) return null; let r = null, e = 1e9; for (const [a, b, p, abre, fecha] of c) { const dx = b[0] - a[0], dz = b[1] - a[1], u = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz); /* O tabuleiro acaba na ponta: dali para fora já é estrada. */ if ((abre && u < -0.04) || (fecha && u > 1.04)) continue; const t = Math.min(1, Math.max(0, u)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < p.l + m && d < e) { const y = a[2] + (b[2] - a[2]) * t; if (PASSA.y > y - 2.4) { e = d; r = y; } } } return r;
}
