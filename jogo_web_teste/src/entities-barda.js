// entities-barda.js — o que se veste a uma montada: bancada de panos, correias e chapas que assentam na pele depois de ela estar moldada, e as três bardas (couro, malha, placas) para cavalo e para lobo.
import * as T from 'three';
import { prende } from './core.js';
import { macio } from './world-oficina.js';
import { PANO, COURO, METAL } from './entities-escultor.js';
import { MALHA, BROCADO, GRAVADO, LOSANGO, LIGADURA, ESCAMA, PESPONTO, tom } from './entities-trajes.js';

const { sin, cos, abs, max, min, PI } = Math, mix = (a, b, t) => a + (b - a) * t, suave = (a, b, x) => { const t = prende((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, LADOS = [['E', 1], ['D', -1]];

/** Bancada: `folha` faz uma superfície por (u, v) em medidas do corpo inteiro, `tira` uma correia por pontos; `alto` são os metros que ficam acima da pele. */
export function bancada(ANCAS, cy) {
  const l = [], K = new T.Color(), poe = (j, g, m, peso) => { const a = ANCAS[j]; for (const x of g) x.translate(-a[1], -a[2], -a[3]); l.push(peso ? [j, g, m, (x, y, z) => peso(x + a[1], y + a[2], z + a[3])] : [j, g, m]); };
  const fecha = (P, C, D, X, alto, centro) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('pd', new T.Float32BufferAttribute(D, 3)); g.setIndex(X); g.computeVertexNormals(); const N = g.attributes.normal, c = centro ?? [0, cy, null]; let s = 0; for (let i = 0; i < N.count; i++) { const z = P[i * 3 + 2]; s += N.getX(i) * (P[i * 3] - c[0]) + N.getY(i) * (P[i * 3 + 1] - c[1]) + N.getZ(i) * (z - (c[2] ?? prende(z, -0.35, 0.35))); } if (s < 0) { for (let i = 0; i < X.length; i += 3) [X[i], X[i + 1]] = [X[i + 1], X[i]]; g.setIndex(X); g.computeVertexNormals(); } if (alto !== null) g.userData.ade = { modo: 'pano', alto }; return g; };
  const folha = (nu, nv, f, cor, { pd = 0, esc = [1, 1], alto = null, tinta = null, centro = null } = {}) => { const P = [], C = [], D = [], X = []; for (let i = 0; i <= nu; i++) for (let k = 0; k <= nv; k++) { const u = i / nu, v = k / nv; P.push(...f(u, v)); const t = tinta?.(u, v); K.set(t?.[0] ?? cor).multiplyScalar(t?.[1] ?? 1); C.push(K.r, K.g, K.b); D.push(u * esc[0], v * esc[1], t?.[2] ?? pd); if (i < nu && k < nv) { const a = i * (nv + 1) + k; X.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); } } return fecha(P, C, D, X, alto, centro); };
  const tira = (pts, w, cor, alto = 0.014, n = 40, pd = PESPONTO) => { const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), t = new T.Vector3(), o = new T.Vector3(), b = new T.Vector3(), L = cv.getLength(); const E = []; for (let i = 0; i <= n; i++) { const p = cv.getPointAt(i / n); cv.getTangentAt(i / n, t); o.set(p.x, p.y - cy, 0); if (o.lengthSq() < 1e-4 || abs(t.dot(o.clone().normalize())) > 0.95) o.set(0, 0, 1); b.crossVectors(t, o).normalize(); E.push([p, b.clone()]); } return folha(n, 3, (u, v) => { const [p, q] = E[Math.round(u * n)], e = (v - 0.5) * w; return [p.x + q.x * e, p.y + q.y * e, p.z + q.z * e]; }, cor, { pd, esc: [L, w * 8], alto }); };
  return { l, poe, folha, tira };
}

export const BARDAS = [
  null,
  { k: 'leve', nome: 'Barda de couro', diz: 'Peitoral de couro, manta acolchoada e canas ligadas. Aguenta mais pancadas sem perder o passo.', ferro: 4, ouro: 45, brio: 0.72, vel: 1, volta: 1, carga: 1.1 },
  { k: 'media', nome: 'Barda de malha', diz: 'Malha na garupa e no pescoço, escamas no peito. Quase não sente setas; a carga bate mais forte.', ferro: 10, ouro: 140, brio: 0.48, vel: 0.965, volta: 0.95, carga: 1.3 },
  { k: 'pesada', nome: 'Barda de placas', diz: 'Aço do focinho à garupa. Nada o deita abaixo, e a carga abre caminho. Corre menos e vira mais largo.', ferro: 20, ouro: 320, brio: 0.26, vel: 0.92, volta: 0.86, carga: 1.65 },
];
const PANOS = [0, 0x2f3f4a, 0x5e1d1a, 0x1e2c40], BRONZE = 0x6e5228, ACO = 0x43494c;

/** Peças da barda `n` (1 a 3) para o corpo `E`: { ANCAS, cy, R, tras, peito: [z, y0, y1, raio], pesc: [[y, z, r]…], canas, cara }. */
export function barda(n, E) {
  const { l, poe, folha, tira } = bancada(E.ANCAS, E.cy), { cy, R, tras } = E, [pz, py0, py1, pr] = E.peito, orla = (a, b = 0.06) => (u, v) => (min(u, 1 - u) < b * 0.5 || min(v, 1 - v) < b ? [a, 1, 0] : null), pano = PANOS[n];
  const garupa = (a0, z0, z1, f = 0) => (u, v) => { const a = (u * 2 - 1) * a0, z = mix(z1, z0, v), t = prende((-z - 0.35) / 0.5, 0, 1); return [sin(a) * R * (1 - t * 0.12), cy + 0.08 * t + cos(a) * R * (1 - t * 0.06) - max(0, abs(u * 2 - 1) - 0.86) * f * abs(sin(v * 14)), z]; };
  const frente = (a0, y0, y1, sobe = 0.14) => (u, v) => { const a = (u * 2 - 1) * a0, q = abs(u * 2 - 1); return [sin(a) * pr, mix(y1, y0, v) + sobe * q ** 1.6 * (1 - v * 0.25), pz + cos(a) * pr * 1.05]; };
  // Pescoço: eixo de três pontos, com a crista em a = 0.
  const eixo = (t) => { const q = E.pesc, k = t * (q.length - 1), i = min(q.length - 2, Math.floor(k)), f = k - i, A = q[i], B = q[i + 1], d = Math.hypot(B[0] - A[0], B[1] - A[1]); return [mix(A[0], B[0], f), mix(A[1], B[1], f), mix(A[2], B[2], f), (B[1] - A[1]) / d, -(B[0] - A[0]) / d]; }, colo = (a0, t0, t1) => (u, v) => { const [y, z, r, ny, nz] = eixo(mix(t0, t1, v)), a = (u * 2 - 1) * a0; return [sin(a) * r, y + ny * cos(a) * r, z + nz * cos(a) * r]; };
  const [ya, yb, yc] = E.pesc.map((q) => q[0]), pesoC = (x, y) => { const k = suave(mix(ya, yb, 0.55), mix(yb, yc, 0.35), y), b = 1 - suave(ya - 0.04, mix(ya, yb, 0.5), y); return [['tr', b * 0.8], ['p1', (1 - b * 0.8) * (1 - k)], ['p2', (1 - b * 0.8) * k]]; };
  if (n === 1) {
    poe('tr', [folha(34, 10, frente(1.5, py0, py1), 0x4a2f1c, { pd: LOSANGO, esc: [0.9, 0.3], alto: 0.02, tinta: orla(0x24160d) }), tira(Array.from({ length: 9 }, (_, i) => frente(1.5, py0, py1)(i / 8, 0.5)), 0.03, 0x24160d, 0.027)], COURO);
    poe('q', [folha(30, 16, garupa(1.62, tras + 0.05, E.sela, 0.05), pano, { pd: LOSANGO, esc: [1, 0.5], alto: 0.018, tinta: orla(0x1a1512, 0.09) })], PANO); poe('q', [tira(Array.from({ length: 9 }, (_, i) => garupa(1.5, tras + 0.05, E.sela)(i / 8, 0.35)), 0.032, 0x3a2416, 0.026), tira(Array.from({ length: 9 }, (_, i) => garupa(1.5, tras + 0.05, E.sela)(i / 8, 0.8)), 0.032, 0x3a2416, 0.026)], COURO);
  } else if (n === 2) {
    poe('q', [folha(40, 22, garupa(1.9, tras + 0.02, E.sela, 0.12), 0x5c6466, { pd: MALHA, esc: [1.2, 0.56], alto: 0.02 })], METAL); poe('tr', [folha(36, 10, frente(1.55, py0, py1), 0x6a4a2c, { pd: ESCAMA, esc: [0.95, 0.32], alto: 0.026, tinta: orla(BRONZE, 0.08) })], METAL); poe('p1', [folha(26, 26, colo(2.2, 0.06, 0.94), 0x4a3a2c, { pd: ESCAMA, esc: [0.8, 0.7], alto: 0.02, tinta: orla(0x2a1a10, 0.05) })], COURO, pesoC); poe('q', [tira(Array.from({ length: 9 }, (_, i) => garupa(1.8, tras + 0.02, E.sela)(i / 8, 0.45)), 0.04, 0x3a2416, 0.03)], COURO);
  } else {
    const ch = (j, f, c0, alto, m = 30, k = 6, peso) => poe(j, [folha(m, k, f, c0, { pd: GRAVADO, esc: [1.1, 0.2], alto, tinta: (u, v) => (v > 0.8 || min(u, 1 - u) < 0.025 ? [BRONZE, 1, 0] : [c0, 0.8 + 0.3 * v]) })], METAL, peso); const z0 = tras + 0.02, z1 = E.sela, L = 4; for (let i = 0; i < L; i++) ch('q', garupa(1.78 - i * 0.06, mix(z1, z0, (i + 1.16) / L), mix(z1, z0, i / L)), ACO, 0.044 - i * 0.007);
    ch('tr', frente(1.5, py0 - 0.02, mix(py0, py1, 0.45)), ACO, 0.026, 36); ch('tr', frente(1.42, mix(py0, py1, 0.36), py1 + 0.03), ACO, 0.038, 36); for (const [, s] of LADOS) ch('tr', (u, v) => { const a = s * mix(1.05, 1.85, v); return [sin(a) * R, cy + cos(a) * R, mix(E.sela + 0.02, E.sela + 0.5, u)]; }, ACO, 0.05, 14); for (let i = 0; i < 6; i++) ch('p1', colo(2.05 - i * 0.05, i / 6.4 + 0.02, (i + 1.2) / 6.4), ACO, 0.036 - i * 0.002, 24, 4, pesoC);
    poe('tr', [macio(new T.SphereGeometry(0.05, 14, 9).scale(1, 1, 0.5).translate(0, mix(py0, py1, 0.62), pz + pr * 1.05 + 0.02), BRONZE, 0)], METAL);
  }
  // Panos que pendem da garupa, com bico e barra: mexem com a anca.
  if (n > 1) { const g = []; for (const [, s] of LADOS) for (let i = 0; i < 4; i++) { const zc = mix(E.sela - 0.05, tras + 0.16, i / 3), w = 0.115, S = (o) => (u, v) => { const q = u * 2 - 1, y = E.panoY - v * (n === 3 ? 0.36 : 0.32) + (v > 0.7 ? abs(q) * 0.06 * ((v - 0.7) / 0.3) : 0); return [s * (E.panoX - i * 0.012 + v * 0.03 + o + 0.006 * sin(q * 5 + i)), y, zc + q * w * 0.5]; }; for (const o of [0, -0.006]) g.push(folha(6, 10, S(o), pano, { pd: BROCADO, esc: [0.2, 0.4], centro: o ? [s * 3, E.panoY, zc] : [0, E.panoY, zc], tinta: orla(n === 3 ? BRONZE : 0x8a7a54, 0.1) })); } poe('q', g, PANO); }
  // Canas: ligaduras, couro ou grevas.
  for (const [L, s] of LADOS) for (const [j, x, y0, z0, y1, z1, r] of E.canas) { const g = folha(16, 12, (u, v) => { const a = u * 2 * PI, q = r * (n === 3 ? 1.24 - 0.1 * v : 1.08) + (n === 1 ? 0.004 * ((v * 7 + u) % 1) : 0) + (n === 3 ? max(0, cos(a)) ** 8 * 0.012 : 0); return [s * x + sin(a) * q, mix(y0, y1, v), mix(z0, z1, v) + cos(a) * q * 1.06]; }, n === 3 ? ACO : n === 2 ? 0x3a2416 : pano, { pd: n === 1 ? LIGADURA : n === 2 ? PESPONTO : GRAVADO, esc: [0.3, 0.3], centro: [s * x, (y0 + y1) / 2, (z0 + z1) / 2], tinta: n === 3 ? orla(BRONZE, 0.12) : null }); poe(`${j}${L}`, [g], n === 1 ? PANO : n === 2 ? COURO : METAL); }
  E.cara?.(n, { poe, folha, ACO, BRONZE, COR: tom }); return l;
}
