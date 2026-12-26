// core-recantos.js — onde ficam os recantos: pequenos achados ao longo de todas as estradas. Só contas; as peças estão em world-recantos.js. A semente é fixa, por isso o mundo é igual em todas as partidas.
import { LUGARES, ESTRADAS, PASSOS, CAVE, alt, aEstrada, regiao, naCidade, sitio, semente } from './core-mapa.js';
import { LONGES, VIAS } from './core-longe.js';

/** Raio que cada peça ocupa. */
const RAIO = { aqueduto: 25, arcada: 14, carvalho: 9, torre: 9, casa: 8, campas: 9, queda: 11, poco: 4, alminha: 3.4, guia: 3, acampa: 6, carroca: 5, runa: 6, fogo: 5, estatua: 6, pendoes: 6 };
const VERDE = ['arcada', 'carvalho', 'alminha', 'torre', 'guia', 'poco', 'casa', 'runa', 'campas', 'estatua', 'carroca', 'acampa'], SECO = ['arcada', 'torre', 'pendoes', 'estatua', 'campas', 'fogo', 'carroca', 'casa', 'guia', 'acampa'], NEVE = ['arcada', 'pendoes', 'torre', 'campas', 'alminha', 'fogo', 'estatua', 'guia', 'acampa'], SOMBRA = ['runa', 'arcada', 'carvalho', 'campas', 'fogo', 'torre', 'alminha', 'guia', 'estatua'];
const JEITO = { neve: NEVE, geada: NEVE, brasa: SECO, ossario: SECO, olhos: SECO, penedia: SECO, cinza: SECO, lancas: SECO, laminas: SECO, sorvedouro: SOMBRA, breu: SOMBRA, lumes: SOMBRA, azul: SOMBRA, prumo: SOMBRA, lua: SOMBRA };
/** Os que guardam uma arca, e o que lá está. */
const ARCA = { torre: [0, -1.6], casa: [1.2, -1.2], carvalho: [3.1, -2.4], queda: [-4.6, 1.5], runa: [0.1, -3.4] };

export const RECANTOS = (() => {
  const l = [], r = semente(90210), grade = new Map(), ch = (x, z) => `${Math.floor(x / 96)},${Math.floor(z / 96)}`, perto = (x, z, d) => { const a = Math.floor(x / 96), b = Math.floor(z / 96); for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) for (const q of grade.get(`${a + i},${b + k}`) ?? []) if (Math.hypot(q.x - x, q.z - z) < d + q.r) return true; return false; };
  const livre = (x, z, R) => !naCidade(x, z) && !sitio(x, z, 8) && z > 92 && x < CAVE.x && !LUGARES.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + R + 3) && !LONGES.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + R + 4) && !PASSOS.some((p) => Math.hypot(p.x - x, p.z - z) < 16 + R);
  const declive = (x, z, R) => { const h = alt(x, z); let a = h, b = h; for (let i = 0; i < 8; i++) { const q = alt(x + Math.cos(i * 0.785) * R, z + Math.sin(i * 0.785) * R); a = Math.min(a, q); b = Math.max(b, q); } return [h, a, b]; };
  const mete = (k, x, z, ry, y, R) => { const re = regiao(x, z), o = { k, x, z, ry, y, r: R, re, neve: re === 'neve' || re === 'geada', seco: SECO === JEITO[re], n: l.length }; l.push(o); const c = ch(x, z); (grade.get(c) ?? grade.set(c, []).get(c)).push(o); return o; };
  const volta = {}; let desde = 0;
  for (const [vias, passo] of [[ESTRADAS, 46], [VIAS, 88]]) for (const e of vias) { let falta = passo * 0.6; for (let i = 3; i < e.length - 3; i++) {
    const [x, z] = e[i]; falta -= Math.hypot(x - e[i - 1][0], z - e[i - 1][1]); if (falta > 0) continue; const [a, b] = e[i - 2], [c, d] = e[i + 2], L = Math.hypot(c - a, d - b) || 1, tx = (c - a) / L, tz = (d - b) / L;
    // De longe a longe, um aqueduto quebrado atravessa a estrada.
    if (++desde > 30 && livre(x, z, 16) && !perto(x, z, 30)) { const g = Math.atan2(tx, tz), lado = [-18, -9, 9, 18].map((q) => [x + tz * q, z - tx * q]), hs = lado.map(([u, v]) => alt(u, v)), y = alt(x, z); if (hs.every((h) => h > y - 7 && h < y + 6.5 && h > 0.2) && lado.every(([u, v], n) => aEstrada(u, v) > (n % 3 ? 5 : 8))) { mete('aqueduto', x, z, g, y, RAIO.aqueduto); desde = 0; falta = passo; continue; } }
    const lista = JEITO[regiao(x, z)] ?? VERDE; let feito = false;
    // Onde a terra sobe atrás há sítio para uma queda de água: bacia no plano, rocha encostada à encosta.
    if (!JEITO[regiao(x, z)]) { const y = alt(x, z), R = RAIO.queda; for (const s of [1, -1]) for (let D = 8; D < 30 && !feito; D += 2) { const X = x + tz * s * D, Z = z - tx * s * D, h = alt(X, Z), f = alt(X - tz * s * 3, Z + tx * s * 3), b = alt(X + tz * s * 8, Z - tx * s * 8); if (h < 0.7 || Math.abs(h - y) > 2.6 || Math.abs(h - f) > 1 || b < h + 3.6 || !livre(X, Z, R * 0.7) || aEstrada(X, Z) < 6.5 || perto(X, Z, R + 5)) continue; const o = mete('queda', X, Z, Math.atan2(x - X, z - Z), Math.min(h, f), R), cs = Math.cos(o.ry), sn = Math.sin(o.ry), [u, v] = ARCA.queda; o.arca = [X + u * cs + v * sn, Z - u * sn + v * cs]; feito = true; } } for (let t = 0; t < 7 && !feito; t++) { const s = r() < 0.5 ? -1 : 1;  let k = lista[(r() * lista.length) | 0]; if (volta[k] > l.length - 3) continue; let R = RAIO[k], D = 3.6 + R * (0.72 + r() * 0.25) + (R > 7 ? 2 : 0), X = x + tz * s * D, Z = z - tx * s * D; const [h, lo, hi] = declive(X, Z, R * 0.7), g = Math.atan2(x - X, z - Z);
      if (hi - lo > (R > 6 ? 2.6 : 1.5)) continue;
      R = RAIO[k]; if (h < 0.7 || !livre(X, Z, R * 0.8) || aEstrada(X, Z) < Math.min(R * 0.62, 6) + 2.2 || perto(X, Z, R + 6)) continue; volta[k] = l.length; const o = mete(k, X, Z, g + (r() - 0.5) * 0.3, h, R); if (ARCA[k]) { const [u, v] = ARCA[k], cs = Math.cos(o.ry), sn = Math.sin(o.ry); o.arca = [X + u * cs + v * sn, Z - u * sn + v * cs]; } feito = true; }
    falta = feito ? passo * (0.75 + r() * 0.6) : 14; } }
  return l;
})();
const CASAS = new Map(); for (const o of RECANTOS) for (let i = Math.floor((o.x - o.r) / 32); i <= Math.floor((o.x + o.r) / 32); i++) for (let k = Math.floor((o.z - o.r) / 32); k <= Math.floor((o.z + o.r) / 32); k++) { const c = i * 8192 + k; (CASAS.get(c) ?? CASAS.set(c, []).get(c)).push(o); }
/** O recanto que ocupa este ponto, se houver: aí não nascem árvores. */
export const recantoEm = (x, z) => { for (const o of CASAS.get(Math.floor(x / 32) * 8192 + Math.floor(z / 32)) ?? []) if (Math.hypot(o.x - x, o.z - z) < o.r * (o.k === 'aqueduto' ? 0.4 : 1)) return o; return null; };
/** Arcas escondidas nos recantos, no feitio das outras: [lugar, dx, dz, prémio]. Ficam sempre no fim da lista, para as partidas antigas não trocarem de arca. */
export const ARCAS_RECANTO = RECANTOS.filter((o) => o.arca).slice(0, 60).map((o, i) => [{ id: 'recanto', x: o.arca[0], z: o.arca[1], y: o.y, fogo: [Math.sin(o.ry) * 6, Math.cos(o.ry) * 6] }, 0, 0, [{ ouro: 35 + (i % 5) * 12, ervas: 2 }, { ferro: 3 + (i % 4), ouro: 20 }, { pao: 3, ouro: 30, turfa: 4 }][i % 3]]);
