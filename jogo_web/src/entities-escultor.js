// entities-escultor.js — barro: corpos feitos de volumes que se fundem uns nos outros, cobertos por uma pele única que dobra com as juntas.
import * as T from 'three';

const { abs, min, max, sin, exp, hypot, floor, ceil, sqrt } = Math, cor = new T.Color(), M = new T.Matrix4(), M2 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), W = new T.Vector3(), CIMA = new T.Vector3(0, 1, 0), UM = new T.Vector3(1, 1, 1);
/** Matérias: o shader das figuras dá a cada uma a sua trama. */
export const PELE = 0, PANO = 1, COURO = 2, METAL = 3, PELO = 4;
const TRAMA = [[0, 0, 0, 0], [255, 0, 0, 0], [0, 255, 0, 0], [0, 0, 255, 0], [150, 105, 0, 0]];

/** Junta volumes em coordenadas da junta a que pertencem. `J` dá a matriz de cada junta na pose de molde. */
export class Barro {
  constructor(J, ordem) { this.J = J; this.ordem = ordem; this.l = []; }
  #poe(j, m, tipo, a, b, c, L, raio, meio, cr, o) {
    const mundo = M2.multiplyMatrices(this.J[j], m), inv = mundo.clone().invert().elements, e = o.e ?? [1, 1, 1]; cor.set(cr); V.fromArray(meio).applyMatrix4(mundo);
    this.l.push({ j: this.ordem.indexOf(j), I: Float64Array.of(inv[0], inv[4], inv[8], inv[12], inv[1], inv[5], inv[9], inv[13], inv[2], inv[6], inv[10], inv[14]), tipo, a, b, c, L, ez: 1 / e[2], ex: 1 / e[0], fe: min(1, e[0], e[2]), cx: V.x, cy: V.y, cz: V.z, R: raio * max(e[0], 1, e[2]) + (o.dobra ?? 0), k: o.k ?? 0.03, tira: !!o.tira, r: cor.r, g: cor.g, bl: cor.b, m: o.m ?? PELE, dobra: o.dobra ?? 0, g2: o.g ?? (j === 'cab' ? 'cab' : 'corpo'), fundo: o.fundo ?? 0 }); return this;
  }
  /** Tronco de cone de pontas redondas entre dois pontos. `e` achata-o nos eixos da secção (x, -, z). */
  cone(j, a, b, ra, rb, c, o = {}) { V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = max(1e-4, V.length()); Q.setFromUnitVectors(CIMA, V.multiplyScalar(1 / L)); return this.#poe(j, M.compose(W.fromArray(a), Q, UM), 0, ra, rb, 0, L, L / 2 + max(ra, rb), [0, L / 2, 0], c, o); }
  ovo(j, p, r, c, o = {}) { M.makeRotationFromEuler(new T.Euler(...(o.gira ?? [0, 0, 0]))).setPosition(...p); return this.#poe(j, M, 1, r[0], r[1], r[2], 0, max(...r), [0, 0, 0], c, o); }
  /** Caixa de cantos redondos; `r` são as meias medidas. */
  bloco(j, p, r, c, o = {}) { M.makeRotationFromEuler(new T.Euler(...(o.gira ?? [0, 0, 0]))).setPosition(...p); return this.#poe(j, M, 2, r[0], r[1], r[2], o.canto ?? 0.012, hypot(...r), [0, 0, 0], c, o); }
}

const D = new Float64Array(420);
/** Distância com sinal ao conjunto `l`. Guarda em `D` a de cada volume, para as cores e os pesos. */
function mede(l, x, y, z, guarda) {
  let d = 1e3; for (let i = 0; i < l.length; i++) {
    const p = l[i], dc = hypot(x - p.cx, y - p.cy, z - p.cz) - p.R; if (dc > (p.tira ? 0.02 : guarda ? 0.09 + max(d, 0) : d + p.k)) { if (guarda) D[i] = 9; continue; }
    const I = p.I, qx = (I[0] * x + I[1] * y + I[2] * z + I[3]) * p.ex, qy = I[4] * x + I[5] * y + I[6] * z + I[7], qz = (I[8] * x + I[9] * y + I[10] * z + I[11]) * p.ez; let v;
    if (p.tipo === 0) { const t = qy < 0 ? 0 : qy > p.L ? 1 : qy / p.L; v = sqrt(qx * qx + (qy - t * p.L) ** 2 + qz * qz) - (p.a + (p.b - p.a) * t); }
    else if (p.tipo === 1) { const a = qx / p.a, b = qy / p.b, c = qz / p.c, k0 = sqrt(a * a + b * b + c * c), k1 = sqrt((a / p.a) ** 2 + (b / p.b) ** 2 + (c / p.c) ** 2); v = k1 > 1e-6 ? (k0 * (k0 - 1)) / k1 : -min(p.a, p.b, p.c); }
    else { const a = abs(qx) - p.a + p.L, b = abs(qy) - p.b + p.L, c = abs(qz) - p.c + p.L; v = hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - p.L; }
    v *= p.fe; if (p.dobra) v += p.dobra * (sin(x * 46 + sin(y * 10 + z * 9) * 1.7) * sin(z * 43 + sin(y * 8 + x * 8) * 1.7) * 1.1 + 0.55 * sin(y * 31 + x * 13 + sin(z * 15 + x * 9) * 1.6));
    if (p.tira) { if (guarda) D[i] = 9; const h = max(p.k - abs(d + v), 0) / p.k; d = max(d, -v) + h * h * p.k * 0.25; } else { if (guarda) D[i] = v; const h = max(p.k - abs(d - v), 0) / p.k; d = min(d, v) - h * h * p.k * 0.25; }
  } return d;
}

/** Cobre um grupo de volumes com malha (redes de superfície): só mede onde a superfície passa. */
function cobre(l, h, S) {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (const p of l) if (!p.tira) { x0 = min(x0, p.cx - p.R); x1 = max(x1, p.cx + p.R); y0 = min(y0, p.cy - p.R); y1 = max(y1, p.cy + p.R); z0 = min(z0, p.cz - p.R); z1 = max(z1, p.cz + p.R); }
  const B = 4, nx = (ceil((x1 - x0) / h / B) + 1) * B + 1, ny = (ceil((y1 - y0) / h / B) + 1) * B + 1, nz = (ceil((z1 - z0) / h / B) + 1) * B + 1; x0 -= h * 2; y0 -= h * 2; z0 -= h * 2; const nxy = nx * ny, F = new Float32Array(nxy * nz).fill(1), feito = new Uint8Array(nxy * nz), vivos = [], meia = h * B * 0.5, diag = meia * 1.7321 + 0.03;
  for (let c = 0; c < nz - 1; c += B) for (let b = 0; b < ny - 1; b += B) for (let a = 0; a < nx - 1; a += B) {
    const d = mede(l, x0 + a * h + meia, y0 + b * h + meia, z0 + c * h + meia, false); if (abs(d) > diag) { if (d < 0) for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) { const o = (c + k) * nxy + (b + j) * nx + a + i; if (!feito[o]) F[o] = -1; } continue; }
    vivos.push(a, b, c); for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) { const o = (c + k) * nxy + (b + j) * nx + a + i; if (!feito[o]) { feito[o] = 1; F[o] = mede(l, x0 + (a + i) * h, y0 + (b + j) * h, z0 + (c + k) * h, false); } }
  }
  const id = new Int32Array(nxy * nz).fill(-1), base = S.P.length / 3, celas = [], CA = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1], AR = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]; let n = 0; const w = new Float64Array(28);
  for (let v = 0; v < vivos.length; v += 3) for (let k = 0; k < B; k++) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
    const a = vivos[v] + i, b = vivos[v + 1] + j, c = vivos[v + 2] + k, o = c * nxy + b * nx + a; let m = 0; for (let q = 0; q < 8; q++) if (F[o + CA[q]] < 0) m |= 1 << q; if (!m || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, s = 0; for (const [p, q] of AR) { const f = F[o + CA[p]], g = F[o + CA[q]]; if (f < 0 === g < 0) continue; const t = f / (f - g); sx += (p & 1) + ((q & 1) - (p & 1)) * t; sy += ((p >> 1) & 1) + (((q >> 1) & 1) - ((p >> 1) & 1)) * t; sz += ((p >> 2) & 1) + (((q >> 2) & 1) - ((p >> 2) & 1)) * t; s++; }
    let x = x0 + (a + sx / s) * h, y = y0 + (b + sy / s) * h, z = z0 + (c + sz / s) * h; const e = h * 0.4, d1 = mede(l, x + e, y - e, z - e), d2 = mede(l, x - e, y - e, z + e), d3 = mede(l, x - e, y + e, z - e), d4 = mede(l, x + e, y + e, z + e); let gx = d1 - d2 - d3 + d4, gy = -d1 - d2 + d3 + d4, gz = -d1 + d2 - d3 + d4; const gl = hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
    const d0 = mede(l, x, y, z, true); x -= gx * d0; y -= gy * d0; z -= gz * d0; let mn = 9; for (let q = 0; q < l.length; q++) if (D[q] < mn) mn = D[q]; let r = 0, g = 0, bl = 0, wt = 0, mt = 0, mw = 0; w.fill(0); for (let q = 0; q < l.length; q++) { const p = l[q], dd = D[q] - mn; if (dd > 0.09) continue; const wc = exp(-dd * 260); r += p.r * wc; g += p.g * wc; bl += p.bl * wc; wt += wc; if (wc > mw) { mw = wc; mt = p.m; } w[p.j] = max(w[p.j], exp(-dd * 42)); }
    S.P.push(x, y, z); S.N.push(gx, gy, gz); S.C.push(r / wt, g / wt, bl / wt); S.M.push(...TRAMA[mt]); let s1 = 0, s2 = 1; for (let q = 0; q < w.length; q++) if (w[q] > w[s1]) s1 = q; s2 = s1 ? 0 : 1; for (let q = 0; q < w.length; q++) if (q !== s1 && w[q] > w[s2]) s2 = q; const a1 = w[s1], a2 = max(0, w[s2] - 0.12), t = a1 + a2 || 1; S.J.push(s1, s2, 0, 0); S.W.push(a1 / t, a2 / t, 0, 0); id[o] = base + n++; celas.push(a, b, c);
  }
  for (let q = 0; q < celas.length; q += 3) { const a = celas[q], b = celas[q + 1], c = celas[q + 2], o = c * nxy + b * nx + a, f = F[o] < 0; for (const [u, d1, d2] of [[1, nx, nxy], [nx, nxy, 1], [nxy, 1, nx]]) { if (F[o + u] < 0 === f) continue; if ((d1 === nx || d2 === nx) && !b) continue; const A = id[o], B1 = id[o - d1], C = id[o - d1 - d2], E = id[o - d2]; if (A < 0 || B1 < 0 || C < 0 || E < 0) continue; if (f) S.X.push(A, B1, C, A, C, E); else S.X.push(A, C, B1, A, E, C); } }
}

/** Assenta uma peça na superfície do corpo. `plano` molda cada vértice (tecido, correias); `centro` leva a peça inteira (botões). `alto` é a folga. */
function adere(g, J, l, { modo, alto = 0.004 }) {
  const p = g.attributes.position, N = new T.Matrix4().copy(J).invert(), e = 0.004, cai = (v) => { let x = 0, y = 0, z = 0; for (let i = 0; i < 5; i++) { const d = mede(l, v.x, v.y, v.z, false) - alto; x = mede(l, v.x + e, v.y, v.z, false) - mede(l, v.x - e, v.y, v.z, false); y = mede(l, v.x, v.y + e, v.z, false) - mede(l, v.x, v.y - e, v.z, false); z = mede(l, v.x, v.y, v.z + e, false) - mede(l, v.x, v.y, v.z - e, false); const n = hypot(x, y, z) || 1; x /= n; y /= n; z /= n; v.x -= x * d * 0.9; v.z -= z * d * 0.9; v.y -= y * d * 0.35; } };
  if (modo === 'centro') { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new T.Vector3()), q = c.clone().applyMatrix4(J); cai(q); q.applyMatrix4(N); g.translate(q.x - c.x, q.y - c.y, q.z - c.z); return; }
  for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(J); cai(V); V.applyMatrix4(N); p.setXYZ(i, V.x, V.y, V.z); } g.computeVertexNormals();
}
/** Junta o barro e as peças rijas num só desenho com pele. `pecas` são [junta, geometrias, matéria, peso?]; `peso(x,y,z)` devolve [[junta, valor]…] para panos que seguem mais de uma junta. */
export function esculpe(barro, pecas, { fino = 1 } = {}) {
  const S = { P: [], N: [], C: [], M: [], J: [], W: [], X: [] }, gr = {}; for (const p of barro.l) (gr[p.g2] ??= []).push(p); for (const g in gr) if (gr[g].some((p) => !p.tira)) cobre(gr[g], ({ corpo: 0.0215, cab: 0.0112, mao: 0.0105 }[g] ?? 0.016) * fino, S);
  const nm = new T.Matrix3(); for (const [j, l, m = -1, peso] of pecas) { const J = barro.J[j], i0 = barro.ordem.indexOf(j); nm.getNormalMatrix(J); for (const g of l) { const ade = g.userData.ade; if (ade) adere(g, J, gr.corpo, ade); const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, b = S.P.length / 3; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const pw = peso?.(V.x, V.y, V.z); V.applyMatrix4(J); S.P.push(V.x, V.y, V.z); V.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); S.N.push(V.x, V.y, V.z); S.C.push(c.getX(i), c.getY(i), c.getZ(i)); S.M.push(...(m < 0 ? [0, 0, 0, 255] : TRAMA[m])); if (pw) { const t = pw.reduce((a, q) => a + q[1], 0) || 1; for (let q = 0; q < 4; q++) { S.J.push(pw[q] ? barro.ordem.indexOf(pw[q][0]) : 0); S.W.push(pw[q] ? pw[q][1] / t : 0); } } else { S.J.push(i0, 0, 0, 0); S.W.push(1, 0, 0, 0); } } if (g.index) for (let i = 0; i < g.index.count; i++) S.X.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) S.X.push(b + i); } }
  const g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k)); f('position', S.P, 3); f('normal', S.N, 3); f('color', S.C, 3); g.setAttribute('mt', new T.Uint8BufferAttribute(S.M, 4, true)); g.setAttribute('skinIndex', new T.Uint8BufferAttribute(S.J, 4)); f('skinWeight', S.W, 4); g.setIndex(S.P.length / 3 > 65535 ? new T.Uint32BufferAttribute(S.X, 1) : new T.Uint16BufferAttribute(S.X, 1)); return g;
}
