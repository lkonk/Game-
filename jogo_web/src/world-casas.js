// world-casas.js — a casa da terra: rés do chão em pedra, sobrados de taipa que avançam sobre a rua, madeira grossa e torta, telhado que cede, tabuleta, lanterna, floreiras e hera.
import * as T from 'three';

const PI = Math.PI, PEDRA = 0x918b79, PEDRA2 = 0x77725f, PAU = [0x3f2d1d, 0x4a3422, 0x35271c, 0x553c26], TABUA = 0x75553a, FERRO = 0x34383a;
/** Rebocos: ocre, mel, cal suja, barro, verde-água gasto. */
const REBOCO = [0xd8ae68, 0xc99a5a, 0xd9c79c, 0xb9854f, 0xcbb588, 0xa9ab8c, 0xc98f68], TELHA = [0x8a5238, 0x7a4632, 0x94603e, 0x56605e, 0x66583a, 0x6e4a3a], PORTADA = [0x3f5f5a, 0x6e3428, 0x4c5a34, 0x3c4a62, 0x7a5a2c], PETALA = [0xc8443a, 0xe0a83a, 0xd67a9a, 0xe8e0c8, 0x8a5ab0];
export const HERA = 0x4c6a2a, LUME = 0xffa23c;

/** Telhado de duas águas com a cumeeira ao longo de z: cede a meio e levanta no beiral. `y` é a altura da parede. */
export function coberta(o, W, D, rh, y, c, { b = 0.5, bz = 0.45, cede = 0.16, x = 0, z = 0, pad = 3 } = {}) {
  if (o.oca) { o.forma(); return o; } const nz = 7, nj = 5, P = [], U = [], I = [], L = Math.hypot(W / 2 + b, rh * (1 + b / (W / 2)));
  for (const s of [-1, 1]) for (const baixo of [0, 1]) { const q = P.length / 3; for (let i = 0; i <= nz; i++) for (let j = 0; j <= nj; j++) { const k = i / nz, t = j / nj, X = t * (W / 2 + b), f = Math.max(0, t - 0.72); P.push(x + s * X, y + rh * (1 - X / (W / 2)) + f * f * 3.4 - cede * Math.sin(PI * k) * (1 - t * 0.55) + 0.17 - baixo * 0.19, z + (k - 0.5) * (D + bz * 2)); U.push(k * (D + bz * 2), (1 - t) * L); }
    for (let i = 0; i < nz; i++) for (let j = 0; j < nj; j++) { const a = q + i * (nj + 1) + j, e = a + nj + 1; if ((s > 0) !== !!baixo) I.push(a, e, a + 1, a + 1, e, e + 1); else I.push(a, a + 1, e, a + 1, e + 1, e); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return o.forma(g, c, pad);
}
/** Mancha de hera encostada a uma parede virada a `ry` (0 é +z): contorno solto, um pouco barriguda. */
export function hera(o, x, y, z, w, h, ry = 0, c = HERA) {
  if (o.oca) { o.forma(); return o; } const n = 14, P = [0, 0, 0.13], U = [0, 0], I = []; const s = x * 3.1 + y * 1.7 + z * 2.3; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, k = 0.8 + 0.2 * Math.sin(a * 3 + s) + 0.12 * Math.sin(a * 5 + s * 2), X = Math.cos(a) * w * 0.5 * k, Y = Math.sin(a) * h * 0.5 * k * (Math.sin(a) < 0 ? 1.15 : 1); P.push(X, Y, 0.05); U.push(X, Y); I.push(0, i + 1, ((i + 1) % n) + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return o.forma(g.rotateY(ry).translate(x, y, z), c, 17);
}
/** Lanterna de ferro com lume dentro, centrada em (x, y, z). */
export function lanterna(o, x, y, z, e = 1) { o.bloco(0.15 * e, 0.22 * e, 0.15 * e, x, y, z, LUME, 10); for (const s of [-1, 1]) for (const t of [-1, 1]) o.bloco(0.025 * e, 0.27 * e, 0.025 * e, x + s * 0.09 * e, y, z + t * 0.09 * e, FERRO, 11); o.bloco(0.24 * e, 0.035 * e, 0.24 * e, x, y - 0.14 * e, z, FERRO, 11); if (o.oca) return o.forma(); return o.forma(new T.ConeGeometry(0.19 * e, 0.16 * e, 4).rotateY(PI / 4).translate(x, y + 0.21 * e, z), FERRO, 11); }
/** Tufo de folhas e flores para floreiras e vasos. */
export function ramalhete(o, x, y, z, l, c, n = 5) { for (let i = 0; i < n; i++) { const X = x + (i / (n - 1) - 0.5) * l; if (o.oca) { o.forma(); o.forma(); continue; } const k = ((i * 7 + Math.round(x * 13)) % 5) / 5; o.forma(new T.IcosahedronGeometry(0.1 + k * 0.05, 0).translate(X, y + 0.05 + k * 0.05, z), 0x3f5c28); o.forma(new T.IcosahedronGeometry(0.055 + k * 0.025, 0).translate(X + 0.05, y + 0.15 + k * 0.08, z + 0.05), c); } }
/** Pipa, caixote, lenha, saco, roda: a tralha encostada às casas. `t` escolhe. */
export function tralha(o, t, x, z) {
  if (t === 0) { o.tubo(0.3, 0.27, 0.84, x, 0.42, z, TABUA, 4, 10); for (const y of [0.2, 0.62]) o.tubo(0.315, 0.315, 0.05, x, y, z, FERRO, 11, 10); }
  else if (t === 1) { o.bloco(0.7, 0.6, 0.62, x, 0.3, z, TABUA, 4, 0, 0.2); o.bloco(0.5, 0.42, 0.46, x + 0.08, 0.81, z, 0x86623f, 4, 0, -0.3); }
  else if (t === 2) for (const [a, b, e] of [[0, 0, 1], [0.42, 0.08, 0.85], [0.2, -0.1, 0.8]]) { if (o.oca) { o.forma(); continue; } o.forma(new T.SphereGeometry(0.3 * e, 9, 7).scale(1, 1.15, 0.85).translate(x + a, e === 0.8 ? 0.72 : 0.28 * e, z + b), 0xa89468, 2); }
  else if (!o.oca) { o.forma(new T.TorusGeometry(0.44, 0.055, 5, 16).rotateX(-0.22).translate(x, 0.46, z), PAU[1], 4, 2.6, 0.3); for (let i = 0; i < 4; i++) o.bloco(0.05, 0.84, 0.05, x, 0.46, z, TABUA, 4, -0.22, 0, (i * PI) / 4); } else { o.forma(); for (let i = 0; i < 4; i++) o.bloco(0, 0, 0, 0, 0, 0, 0, 4); }
}

/** Casa de empena virada à rua (+z local). `C` é a cidade: dá sorte, colisão e luz das lanternas. */
export function casa(C, o, x, z, w, d, ry, { andar = true, y = 0, loja = false, torta = 0.03 } = {}) {
  const r = C.r, um = (l) => l[(r() * l.length) | 0], cal = um(REBOCO), telha = um(TELHA), pau = um(PAU), port = um(PORTADA), alta = andar && r() < 0.34 && w < 9, n = andar ? (alta ? 2 : 1) : 0, h1 = 2.45 + r() * 0.35, hs = [2.15 + r() * 0.35, 1.95 + r() * 0.25];
  o.em(x, y, z, ry + (r() - 0.5) * torta);
  // Rés do chão: pedra com cunhais claros e soco; as casas baixas levam reboco por cima da pedra.
  o.bloco(w, h1 + 1.2, d, 0, h1 / 2 - 0.6, 0, andar ? PEDRA : cal, andar ? 1 : 18); o.bloco(w + 0.14, 0.42, d + 0.14, 0, 0.16, 0, PEDRA2, 1);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) o.bloco(i % 2 ? 0.46 : 0.3, 0.42, i % 2 ? 0.3 : 0.46, s * (w / 2 - (i % 2 ? 0.17 : 0.09)), 0.55 + i * 0.44, d / 2 - (i % 2 ? 0.09 : 0.17), 0xa49c84, 16);
  // Sobrados: cada um avança mais do que o de baixo, sobre barrotes e mísulas, e nenhum está bem a prumo.
  let W = w, D = d, zc = 0, H = h1; const j = 0.5 + r() * 0.16;
  for (let a = 0; a < n; a++) {
    const h = hs[a], av = a ? 0.32 : j, W0 = W, f0 = zc + D / 2; W += 0.26; D += av; zc += av / 2; const f = zc + D / 2, rz = (r() - 0.5) * 0.026, m = H + h / 2;
    const nb = Math.max(4, Math.round(W / 0.95)); for (let i = 0; i < nb; i++) o.bloco(0.17, 0.2, av + 0.5, (i / (nb - 1) - 0.5) * (W - 0.24), H - 0.1, f0 + av / 2 - 0.12, pau, 4);
    if (!a) for (const s of [-1, 1]) o.bloco(0.18, 0.18, av * 1.5, s * (W0 / 2 - 0.12), H - 0.48, f0 + av * 0.42, pau, 4, -0.86);
    o.bloco(W, h, D, 0, m, zc, cal, 18, 0, 0, rz); o.bloco(W + 0.12, 0.26, D + 0.12, 0, H + 0.1, zc, pau, 4, 0, 0, rz);
    // Travejamento da frente e dos lados.
    const px = [-0.5, -0.19, 0.19, 0.5]; for (const p of px) o.bloco(0.21, h, 0.15, p * (W - 0.16), m, f + 0.01, pau, 4, 0, 0, rz + (r() - 0.5) * 0.03); o.bloco(W, 0.17, 0.13, 0, H + h * 0.4, f + 0.01, pau, 4, 0, 0, rz);
    for (const s of [-1, 1]) { const l = Math.hypot(W * 0.27, h * 0.5); o.bloco(0.15, l, 0.11, s * W * 0.345, H + h * 0.22, f + 0.015, pau, 4, 0, 0, s * (a ? -1 : 1) * Math.atan2(W * 0.27, h * 0.5)); for (const t of [-0.5, 0, 0.5]) o.bloco(0.13, h, 0.2, s * (W / 2 + 0.01), m, zc + t * (D - 0.2), pau, 4); o.bloco(0.1, 0.16, D, s * (W / 2 + 0.01), H + h * 0.45, zc, pau, 4); o.bloco(0.1, Math.hypot(h, D * 0.45), 0.15, s * (W / 2 + 0.005), m, zc + D * 0.24, pau, 4, Math.atan2(D * 0.45, h)); }
    H += h;
  }
  const f = zc + D / 2, rh = (W / 2) * (1.2 + r() * 0.42), jan = (jx, jy, jw, jh, jz, flor) => {
    o.bloco(jw, jh, 0.06, jx, jy, jz, 0xffffff, 5); for (const s of [-1, 1]) o.bloco(0.09, jh + 0.14, 0.13, jx + s * jw * 0.53, jy, jz, pau, 4); o.bloco(jw + 0.3, 0.11, 0.2, jx, jy - jh / 2 - 0.02, jz + 0.03, pau, 4); o.bloco(jw + 0.26, 0.11, 0.17, jx, jy + jh / 2 + 0.03, jz + 0.02, pau, 4);
    for (const s of [-1, 1]) o.bloco(jw * 0.5, jh, 0.05, jx + s * jw * 0.8, jy, jz + 0.08, port, 4, 0, -s * 0.38); if (flor) { o.bloco(jw + 0.16, 0.16, 0.22, jx, jy - jh / 2 - 0.12, jz + 0.17, TABUA, 4); ramalhete(o, jx, jy - jh / 2 - 0.02, jz + 0.18, jw, flor); }
  };
  // Empenas, telhado que cede, tábuas de vento e chaminé torta.
  for (const s of [-1, 1]) { o.empena(W, rh, 0.16, 0, H, zc + s * (D / 2 - 0.1), cal, 18); const l = Math.hypot(W / 2 + 0.5, rh * (1 + 1 / W)), a = Math.atan2(W / 2, rh); for (const t of [-1, 1]) o.bloco(0.2, l, 0.09, t * (W / 4 + 0.12), H + rh / 2 - 0.06, zc + s * (D / 2 + 0.44), pau, 4, 0, 0, t * a); }
  o.bloco(W + 0.1, 0.22, 0.2, 0, H + 0.02, f, pau, 4); o.bloco(0.18, rh * 0.92, 0.12, 0, H + rh * 0.45, f + 0.01, pau, 4); o.bloco(W * 0.55, 0.16, 0.12, 0, H + rh * 0.43, f + 0.01, pau, 4); for (const s of [-1, 1]) o.bloco(0.13, rh * 0.5, 0.1, s * W * 0.15, H + rh * 0.2, f + 0.012, pau, 4, 0, 0, s * 0.5);
  coberta(o, W, D, rh, H, telha, { z: zc, cede: 0.12 + r() * 0.16 });
  if (r() < 0.8) { const cx = (r() < 0.5 ? -1 : 1) * W * 0.26, cz = zc - D * 0.22 + (r() - 0.5) * D * 0.3, t = (r() - 0.5) * 0.09; o.bloco(0.72, rh + 1, 0.72, cx, H + rh * 0.5 + 0.55, cz, PEDRA2, 1, t, 0, t); o.bloco(0.94, 0.2, 0.94, cx, H + rh + 1.05, cz, PEDRA, 16); for (const s of [-1, 1]) o.tubo(0.12, 0.15, 0.34, cx + s * 0.18, H + rh + 1.3, cz, 0x8a5238, 0, 7); }
  // Trapeira numa das águas.
  if (andar && r() < 0.4) { const s = r() < 0.5 ? -1 : 1, X = s * W * 0.3, Y = H + rh * 0.42; o.bloco(W * 0.3, 0.95, 0.95, X, Y + 0.3, zc + 0.1, cal, 18); o.bloco(0.06, 0.6, 0.6, X + s * W * 0.155, Y + 0.36, zc + 0.1, 0xffffff, 5); for (const t of [-1, 1]) o.bloco(W * 0.4, 0.1, 0.8, X + s * 0.05, Y + 0.98, zc + 0.1 + t * 0.32, telha, 3, t * 0.62); }
  // Porta em arco, janelas com portadas e flores, alpendre, lanterna e tabuleta.
  const px = (r() - 0.5) * w * 0.34, g = d / 2, lado = px > 0 ? -1 : 1; o.bloco(1.02, 1.95, 0.12, px, 1, g + 0.03, port, 4); for (const q of [0.5, 1.5]) o.bloco(0.8, 0.07, 0.04, px - 0.08, q, g + 0.11, FERRO, 11); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) o.bloco(0.24, 0.5, 0.26, px + s * 0.63, 0.26 + i * 0.5, g + 0.06, i % 2 ? 0xa49c84 : PEDRA, 16);
  for (let i = 0; i < 5; i++) { const a = (PI * (i + 0.5)) / 5; o.bloco(0.36, 0.3, 0.28, px + Math.cos(a) * 0.62, 2.05 + Math.sin(a) * 0.3, g + 0.06, i % 2 ? PEDRA : 0xa49c84, 16, 0, 0, a - PI / 2); } o.bloco(1.5, 0.16, 0.6, px, 0.06, g + 0.28, PEDRA2, 16);
  jan(lado * w * 0.29, 1.42, 0.72, 0.82, g + 0.03, r() < 0.4 ? um(PETALA) : 0); if (andar) { let q = h1; for (let a = 0; a < n; a++) { const F = a ? f : d / 2 + j; for (const s of [-1, 1]) if (r() < 0.85) jan(s * W * 0.3 * (a ? 0.96 : 1), q + hs[a] * 0.66, 0.6, 0.78, F + 0.04, r() < 0.5 ? um(PETALA) : 0); q += hs[a]; } } if (r() < 0.7) jan(0, H + rh * 0.22, 0.46, 0.52, f + 0.05, 0);
  for (const s of [-1, 1]) if (r() < 0.65) { const q = andar ? h1 + hs[0] * 0.62 : 1.4, k = zc + (r() - 0.5) * D * 0.44; o.bloco(0.06, 0.76, 0.6, (s * (andar ? w + 0.26 : w)) / 2 + s * 0.03, q, k, 0xffffff, 5); for (const t of [-1, 1]) o.bloco(0.06, 0.78, 0.3, (s * (andar ? w + 0.26 : w)) / 2 + s * 0.07, q, k + t * 0.47, port, 4); }
  if (r() < 0.42) { for (const s of [-1, 1]) o.bloco(0.1, 0.1, 0.95, px + s * 0.72, 2.34, g + 0.42, pau, 4, 0.75); o.bloco(1.9, 0.1, 1.05, px, 2.72, g + 0.45, telha, 3, 0.4); }
  const lx = px - lado * 0.95; o.bloco(0.05, 0.05, 0.42, lx, 2.16, g + 0.2, FERRO, 11); lanterna(o, lx, 1.93, g + 0.38); if (r() < 0.36) C.tocha(...ponto(o, lx, 1.95, g + 0.6), 0.55);
  if (loja) { const s = -lado, X = -s * w * 0.36, Z = g + (andar ? j : 0); o.bloco(0.06, 0.06, 1.25, X, 3.02, Z + 0.6, FERRO, 11); o.bloco(0.04, 0.55, 0.04, X, 2.86, Z + 0.35, FERRO, 11, 0.8); for (const t of [0.34, 0.96]) o.bloco(0.03, 0.2, 0.03, X, 2.9, Z + t, FERRO, 11); o.bloco(0.08, 0.72, 0.92, X, 2.46, Z + 0.65, loja, 4); o.bloco(0.1, 0.08, 1, X, 2.84, Z + 0.65, pau, 4); o.bloco(0.1, 0.08, 1, X, 2.08, Z + 0.65, pau, 4); if (o.oca) { o.forma(); } else o.forma(new T.TorusGeometry(0.2, 0.05, 5, 14).rotateY(PI / 2).translate(X, 2.46, Z + 0.65), 0xc9a24a, 11); o.bloco(0.12, 0.3, 0.07, X, 2.46, Z + 0.65, 0xc9a24a, 11); }
  // Hera pelas paredes e tralha à porta.
  if (r() < 0.55) { const s = r() < 0.5 ? -1 : 1, e = r(); hera(o, s * (w / 2 + 0.08), 1.5 + e * 0.5, -d * 0.1, d * (0.5 + e * 0.35), 2.7 + e, (s * PI) / 2); hera(o, s * (w / 2 - 0.5), 1.1 + e * 0.6, g + 0.1, 1.3, 2.4, 0); if (andar && e > 0.4) hera(o, s * ((w + 0.26) / 2 + 0.1), 3.7, zc + d * 0.1, d * 0.5, 2.2, (s * PI) / 2); }
  { const t = [0, 1, 2, 3, 0][(r() * 5) | 0], b = lado * w * 0.43; if (r() < 0.75) { if (t === 3) tralha(o, t, b, g + 0.42); else if (!C.mudo) { const q = ponto(o, b, 0, g + 0.62); (C.tralhas ??= []).push([q[0], q[2], t]); } } if (r() < 0.4) { const X = px + lado * 1.05; o.tubo(0.2, 0.15, 0.32, X, 0.18, g + 0.4, 0x9a5a3a, 0, 9); ramalhete(o, X, 0.36, g + 0.4, 0.24, um(PETALA), 4); } }
  C.solido(o, -W / 2, W / 2, -2, H + rh * 0.6, -d / 2, andar ? d / 2 + 0.1 : d / 2); if (andar) C.solido(o, -W / 2, W / 2, h1 - 0.2, H + rh * 0.6, d / 2, f);
}
const V = new T.Vector3();
/** Ponto local da obra em coordenadas do mundo. */
export const ponto = (o, x, y, z) => V.set(x, y, z).applyMatrix4(o.m).toArray();
