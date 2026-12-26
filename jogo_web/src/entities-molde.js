// entities-molde.js — o molde: cobre volumes com pele, assenta-lhes as peças e faz a versão leve. Só números, sem Three.js: corre à parte (Worker) ou às fatias no fio principal.
const { abs, min, max, sin, exp, ceil, floor, sqrt, round } = Math, hip = (x, y, z) => sqrt(x * x + y * y + z * z);
const TRAMA = [[0, 0, 0, 0], [255, 0, 0, 0], [0, 255, 0, 0], [0, 0, 255, 0], [150, 105, 0, 0]], D = new Float64Array(420);

/** Distância com sinal ao conjunto `l`. Com `guarda` deixa em `D` a de cada volume, para as cores e os pesos. */
function mede(l, x, y, z, guarda) {
  let d = 1e3; for (let i = 0; i < l.length; i++) {
    const p = l[i], ux = x - p.cx, uy = y - p.cy, uz = z - p.cz, lim = (p.tira ? 0.02 : guarda ? 0.09 + max(d, 0) : d + p.k) + p.R; if (lim < 0 || ux * ux + uy * uy + uz * uz > lim * lim) { if (guarda) D[i] = 9; continue; }
    const I = p.I, qx = (I[0] * x + I[1] * y + I[2] * z + I[3]) * p.ex, qy = I[4] * x + I[5] * y + I[6] * z + I[7], qz = (I[8] * x + I[9] * y + I[10] * z + I[11]) * p.ez; let v;
    if (p.tipo === 0) { const t = qy < 0 ? 0 : qy > p.L ? 1 : qy / p.L, w = qy - t * p.L; v = sqrt(qx * qx + w * w + qz * qz) - (p.a + (p.b - p.a) * t); }
    else if (p.tipo === 1) { const a = qx / p.a, b = qy / p.b, c = qz / p.c, k0 = hip(a, b, c), k1 = hip(a / p.a, b / p.b, c / p.c); v = k1 > 1e-6 ? (k0 * (k0 - 1)) / k1 : -min(p.a, p.b, p.c); }
    else { const a = abs(qx) - p.a + p.L, b = abs(qy) - p.b + p.L, c = abs(qz) - p.c + p.L; v = hip(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - p.L; }
    v *= p.fe; if (p.dobra) v += p.dobra * (sin(x * 46 + sin(y * 10 + z * 9) * 1.7) * sin(z * 43 + sin(y * 8 + x * 8) * 1.7) * 1.1 + 0.55 * sin(y * 31 + x * 13 + sin(z * 15 + x * 9) * 1.6));
    if (p.tira) { if (guarda) D[i] = 9; const h = max(p.k - abs(d + v), 0) / p.k; d = max(d, -v) + h * h * p.k * 0.25; } else { if (guarda) D[i] = v; const h = max(p.k - abs(d - v), 0) / p.k; d = min(d, v) - h * h * p.k * 0.25; }
  } return d;
}
/** Os volumes que ainda contam a menos de `r` de um ponto, pela ordem em que foram postos. */
const perto = (l, x, y, z, r) => l.filter((p) => { const q = p.R + r + p.k, a = x - p.cx, b = y - p.cy, c = z - p.cz; return a * a + b * b + c * c < q * q; });

/** Cobre um grupo de volumes com malha (redes de superfície). Só mede onde a superfície passa, e aí só contra os volumes vizinhos. */
function* cobre(l, h, S) {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (const p of l) if (!p.tira) { x0 = min(x0, p.cx - p.R); x1 = max(x1, p.cx + p.R); y0 = min(y0, p.cy - p.R); y1 = max(y1, p.cy + p.R); z0 = min(z0, p.cz - p.R); z1 = max(z1, p.cz + p.R); }
  const B = 4, G = B * 4, nx = (ceil((x1 - x0) / h / B) + 1) * B + 1, ny = (ceil((y1 - y0) / h / B) + 1) * B + 1, nz = (ceil((z1 - z0) / h / B) + 1) * B + 1; x0 -= h * 2; y0 -= h * 2; z0 -= h * 2; const nxy = nx * ny, F = new Float32Array(nxy * nz).fill(1), feito = new Uint8Array(nxy * nz), vivos = [], meia = h * B * 0.5, diag = meia * 1.7321 + 0.03, MG = h * G * 0.5;
  for (let C = 0; C < nz - 1; C += G) for (let E = 0; E < ny - 1; E += G) { for (let A = 0; A < nx - 1; A += G) {
    const lg = perto(l, x0 + A * h + MG, y0 + E * h + MG, z0 + C * h + MG, MG * 1.7321 + diag); if (!lg.some((p) => !p.tira)) continue;
    for (let c = C; c < min(C + G, nz - 1); c += B) for (let b = E; b < min(E + G, ny - 1); b += B) for (let a = A; a < min(A + G, nx - 1); a += B) {
      const X = x0 + a * h + meia, Y = y0 + b * h + meia, Z = z0 + c * h + meia, d = mede(lg, X, Y, Z, false); if (abs(d) > diag) { if (d < 0) for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) { const o = (c + k) * nxy + (b + j) * nx + a + i; if (!feito[o]) F[o] = -1; } continue; }
      const lb = perto(lg, X, Y, Z, meia * 1.7321 + 0.09 + h * 2); vivos.push([a, b, c, lb]); for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) { const o = (c + k) * nxy + (b + j) * nx + a + i; if (!feito[o]) { feito[o] = 1; F[o] = mede(lb, x0 + (a + i) * h, y0 + (b + j) * h, z0 + (c + k) * h, false); } }
    } } yield; }
  const id = new Int32Array(nxy * nz).fill(-1), base = S.P.length / 3, celas = [], CA = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1], AR = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]; let n = 0, vez = 0; const w = new Float64Array(28);
  for (const [va, vb, vc, l] of vivos) { if (!(++vez % 24)) yield; for (let k = 0; k < B; k++) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
    const a = va + i, b = vb + j, c = vc + k, o = c * nxy + b * nx + a; let m = 0; for (let q = 0; q < 8; q++) if (F[o + CA[q]] < 0) m |= 1 << q; if (!m || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, s = 0; for (const [p, q] of AR) { const f = F[o + CA[p]], g = F[o + CA[q]]; if (f < 0 === g < 0) continue; const t = f / (f - g); sx += (p & 1) + ((q & 1) - (p & 1)) * t; sy += ((p >> 1) & 1) + (((q >> 1) & 1) - ((p >> 1) & 1)) * t; sz += ((p >> 2) & 1) + (((q >> 2) & 1) - ((p >> 2) & 1)) * t; s++; }
    let x = x0 + (a + sx / s) * h, y = y0 + (b + sy / s) * h, z = z0 + (c + sz / s) * h; const e = h * 0.4, d1 = mede(l, x + e, y - e, z - e), d2 = mede(l, x - e, y - e, z + e), d3 = mede(l, x - e, y + e, z - e), d4 = mede(l, x + e, y + e, z + e); let gx = d1 - d2 - d3 + d4, gy = -d1 - d2 + d3 + d4, gz = -d1 + d2 - d3 + d4; const gl = hip(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
    const d0 = mede(l, x, y, z, true); x -= gx * d0; y -= gy * d0; z -= gz * d0; let mn = 9; for (let q = 0; q < l.length; q++) if (D[q] < mn) mn = D[q]; let r = 0, g = 0, bl = 0, wt = 0, mt = 0, mw = 0; w.fill(0); for (let q = 0; q < l.length; q++) { const p = l[q], dd = D[q] - mn; if (dd > 0.09) continue; const wc = exp(-dd * 260); r += p.r * wc; g += p.g * wc; bl += p.bl * wc; wt += wc; if (wc > mw) { mw = wc; mt = p.m; } w[p.j] = max(w[p.j], exp(-dd * 42)); }
    const tr = TRAMA[mt]; S.P.push(x, y, z); S.N.push(gx, gy, gz); S.C.push(r / wt, g / wt, bl / wt); S.M.push(tr[0], tr[1], tr[2], tr[3]); let s1 = 0, s2 = 1; for (let q = 0; q < w.length; q++) if (w[q] > w[s1]) s1 = q; s2 = s1 ? 0 : 1; for (let q = 0; q < w.length; q++) if (q !== s1 && w[q] > w[s2]) s2 = q; const a1 = w[s1], a2 = max(0, w[s2] - 0.12), t = a1 + a2 || 1; S.J.push(s1, s2, 0, 0); S.W.push(a1 / t, a2 / t, 0, 0); id[o] = base + n++; celas.push(a, b, c);
  } }
  const T3 = [[1, nx, nxy], [nx, nxy, 1], [nxy, 1, nx]]; for (let q = 0; q < celas.length; q += 3) { const a = celas[q], b = celas[q + 1], c = celas[q + 2], o = c * nxy + b * nx + a, f = F[o] < 0; for (const [u, d1, d2] of T3) { if (F[o + u] < 0 === f) continue; if ((d1 === nx || d2 === nx) && !b) continue; const A = id[o], B1 = id[o - d1], C = id[o - d1 - d2], E = id[o - d2]; if (A < 0 || B1 < 0 || C < 0 || E < 0) continue; if (f) S.X.push(A, B1, C, A, C, E); else S.X.push(A, C, B1, A, E, C); } } yield;
}

const v = [0, 0, 0], leva = (m, x, y, z) => { v[0] = m[0] * x + m[4] * y + m[8] * z + m[12]; v[1] = m[1] * x + m[5] * y + m[9] * z + m[13]; v[2] = m[2] * x + m[6] * y + m[10] * z + m[14]; };
/** Assenta uma peça na superfície do corpo. `centro` leva a peça inteira (botões); o outro modo molda cada vértice (tecido, correias). `alto` é a folga. */
function* adere(g, J, N, l) {
  const { modo, alto = 0.004 } = g.ade, p = g.p, e = 0.004, cai = () => { const t = abs(mede(l, v[0], v[1], v[2], false)), L = perto(l, v[0], v[1], v[2], t * 2.4 + alto * 2 + 0.03); for (let i = 0; i < 5; i++) { const [a, b, c] = v, d = mede(L, a, b, c, false) - alto; let x = mede(L, a + e, b, c, false) - mede(L, a - e, b, c, false), y = mede(L, a, b + e, c, false) - mede(L, a, b - e, c, false), z = mede(L, a, b, c + e, false) - mede(L, a, b, c - e, false); const n = hip(x, y, z) || 1; v[0] -= (x / n) * d * 0.9; v[2] -= (z / n) * d * 0.9; v[1] -= (y / n) * d * 0.35; } };
  if (modo === 'centro') { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { a[i % 3] = min(a[i % 3], p[i]); b[i % 3] = max(b[i % 3], p[i]); } const c = [0, 1, 2].map((i) => (a[i] + b[i]) / 2); leva(J, ...c); cai(); leva(N, ...v); for (let i = 0; i < p.length; i++) p[i] += v[i % 3] - c[i % 3]; return; }
  for (let i = 0; i < p.length; i += 3) { if (i % 180 === 0) yield; leva(J, p[i], p[i + 1], p[i + 2]); cai(); leva(N, ...v); p[i] = v[0]; p[i + 1] = v[1]; p[i + 2] = v[2]; }
  const n = g.n, X = g.x, m = X ? X.length : p.length / 3; n.fill(0); for (let i = 0; i < m; i += 3) { const a = (X ? X[i] : i) * 3, b = (X ? X[i + 1] : i + 1) * 3, c = (X ? X[i + 2] : i + 2) * 3, ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[c] - p[a], by = p[c + 1] - p[a + 1], bz = p[c + 2] - p[a + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; for (const q of [a, b, c]) { n[q] += nx; n[q + 1] += ny; n[q + 2] += nz; } } for (let i = 0; i < n.length; i += 3) { const k = hip(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= k; n[i + 1] /= k; n[i + 2] /= k; }
}

/** Funde vértices iguais em lugar, cor e quase em normal: as peças chegam sem índice. Devolve o índice novo de cada vértice. */
function solda(S, de) {
  const n = S.P.length / 3, q = new Map(), para = new Uint32Array(n); let m = de; for (let i = 0; i < de; i++) para[i] = i; for (let i = de; i < n; i++) { const a = i * 3, b = i * 4, k = `${round(S.P[a] * 2e4)},${round(S.P[a + 1] * 2e4)},${round(S.P[a + 2] * 2e4)},${round(S.N[a] * 12)},${round(S.N[a + 1] * 12)},${round(S.N[a + 2] * 12)},${round(S.C[a] * 999)},${round(S.C[a + 1] * 999)},${S.J[b]}`; let o = q.get(k); if (o === undefined) { o = m++; q.set(k, o); if (o !== i) { for (let t = 0; t < 3; t++) { S.P[o * 3 + t] = S.P[a + t]; S.N[o * 3 + t] = S.N[a + t]; S.C[o * 3 + t] = S.C[a + t]; } for (let t = 0; t < 4; t++) { S.M[o * 4 + t] = S.M[b + t]; S.J[o * 4 + t] = S.J[b + t]; S.W[o * 4 + t] = S.W[b + t]; } } } para[i] = o; } return [para, m];
}
/** Versões leves: junta os vértices de cada cubinho num só dos que já existem. Dá só um índice novo, sem gastar vértices. */
export function leve(P, X, h) {
  const n = P.length / 3, q = new Map(), r = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = (floor(P[i * 3] / h) + 512) * 1048576 + (floor(P[i * 3 + 1] / h) + 512) * 1024 + floor(P[i * 3 + 2] / h) + 512; let o = q.get(k); if (o === undefined) { q.set(k, i); o = i; } r[i] = o; }
  const Y = [], ja = new Set(); for (let i = 0; i < X.length; i += 3) { const a = r[X[i]], b = r[X[i + 1]], c = r[X[i + 2]]; if (a === b || b === c || a === c) continue; const m = min(a, b, c), k = a === m ? `${a},${b},${c}` : b === m ? `${b},${c},${a}` : `${c},${a},${b}`; if (ja.has(k)) continue; ja.add(k); Y.push(a, b, c); } return Y;
}

/** O trabalho todo: `l` são os volumes, `H` o passo de cada grupo, `pecas` as geometrias rijas. Devolve vetores compactos, prontos para a placa. */
export function* molda({ l, H, pecas, longe }) {
  const S = { P: [], N: [], C: [], M: [], J: [], W: [], X: [] }, gr = {}; for (const p of l) (gr[p.g2] ??= []).push(p); for (const g in gr) if (gr[g].some((p) => !p.tira)) yield* cobre(gr[g], H[g], S); const de = S.P.length / 3, ix = S.X.length;
  for (const g of pecas) { if (g.ade) yield* adere(g, g.J, g.N, gr.corpo); const b = S.P.length / 3, n = g.p.length / 3, R = g.nm, tr = g.m < 0 ? [0, 0, 0, 255] : TRAMA[g.m]; for (let i = 0; i < n; i++) { const a = i * 3; leva(g.J, g.p[a], g.p[a + 1], g.p[a + 2]); S.P.push(v[0], v[1], v[2]); const x = g.n[a], y = g.n[a + 1], z = g.n[a + 2], nx = R[0] * x + R[3] * y + R[6] * z, ny = R[1] * x + R[4] * y + R[7] * z, nz = R[2] * x + R[5] * y + R[8] * z, k = hip(nx, ny, nz) || 1; S.N.push(nx / k, ny / k, nz / k); S.C.push(g.c[a], g.c[a + 1], g.c[a + 2]); S.M.push(tr[0], tr[1], tr[2], tr[3]); if (g.pj) for (let q = 0; q < 4; q++) { S.J.push(g.pj[i * 4 + q]); S.W.push(g.pw[i * 4 + q]); } else { S.J.push(g.j, 0, 0, 0); S.W.push(1, 0, 0, 0); } } if (g.x) for (let i = 0; i < g.x.length; i++) S.X.push(b + g.x[i]); else for (let i = 0; i < n; i++) S.X.push(b + i); } yield;
  const [para, n] = solda(S, de); yield; const X = []; for (let i = 0; i < S.X.length; i += 3) { const a = para[S.X[i]], b = para[S.X[i + 1]], c = para[S.X[i + 2]]; if (i < ix || (a !== b && b !== c && a !== c)) X.push(a, b, c); }
  const N = new Int8Array(n * 4), C = new Uint16Array(n * 4), W = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N[i * 4 + k] = round(S.N[i * 3 + k] * 127); C[i * 4 + k] = round(min(1, max(0, S.C[i * 3 + k])) * 65535); } C[i * 4 + 3] = 65535; let s = 0; for (let k = 1; k < 4; k++) s += W[i * 4 + k] = round(S.W[i * 4 + k] * 255); W[i * 4] = max(0, 255 - s); }
  const P = Float32Array.from({ length: n * 3 }, (_, i) => S.P[i]), I = n > 65535 ? Uint32Array : Uint16Array, F = [[0, X.length]], T = [X]; yield; let t = X.length; for (const h of longe) { const l = leve(P, X, h); F.push([t, l.length]); t += l.length; T.push(l); } const Y = new I(t); T.forEach((l, i) => Y.set(l, F[i][0])); yield; return { P, N, C, M: Uint8Array.from({ length: n * 4 }, (_, i) => S.M[i]), J: Uint8Array.from({ length: n * 4 }, (_, i) => S.J[i]), W, X: Y, F };
}

// À parte: cada pedido traz um número e volta com os vetores já prontos.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { self.onmessage = ({ data: [n, t] }) => { try { const g = molda(t); let r; do r = g.next(); while (!r.done); const v = r.value; postMessage([n, v], [v.P, v.N, v.C, v.M, v.J, v.W, v.X].map((a) => a.buffer)); } catch (e) { postMessage([n, null, String(e)]); } }; postMessage(['pronto']); }
