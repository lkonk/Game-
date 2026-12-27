// terrainHeight.js — a geologia: a única função que transforma o relevo macio das terras em relevo com camadas. Determinística e sem estado: a mesma entrada dá sempre a mesma altura, por isso física, cascos, plantas, marcos e desenho concordam sempre.
import { prende } from './core.js';
import { RECANTOS_FIXOS, BOCAS_FIXAS } from './core-recantos-fixos.js';

const mist = (a, b, t) => a + (b - a) * t, suave = (a, b, v) => { const t = prende((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pica = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Ruído de valor em espaço de mundo, 0 a 1. */
const ruido = (x, y) => { const i = Math.floor(x), k = Math.floor(y); let u = x - i, v = y - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mist(mist(pica(i, k), pica(i + 1, k), u), mist(pica(i, k + 1), pica(i + 1, k + 1), u), v); };
/** fBm: quatro oitavas rodadas, -1 a 1. Vales, lombas e o miúdo do campo. */
export const fbm = (x, z) => { let s = 0, a = 0.5; for (let i = 0; i < 4; i++) { s += (ruido(x, z) - 0.5) * a * 2; const t = x * 1.62 - z * 1.18 + 17.3; z = x * 1.18 + z * 1.62 + 5.1; x = t; a *= 0.48; } return s; };
/** Ruído em cristas, 0 a 1: linhas de serra afiadas, com vales largos entre elas. */
export const cristas = (x, z) => { let s = 0, a = 0.62, w = 1; for (let i = 0; i < 3; i++) { let n = 1 - Math.abs(2 * ruido(x, z) - 1); n *= n * w; w = prende(n * 1.7, 0, 1); s += n * a; const t = x * 1.7 - z * 1.05 + 9.2; z = x * 1.05 + z * 1.7 + 3.7; x = t; a *= 0.42; } return s; };

/** Degraus naturais: patamares quase lisos e, entre eles, um lance curto e íngreme. A altura de cada degrau e a dureza mudam de terra para terra. */
export const terracos = (h, x, z) => { const s = 5.5 + ruido(x / 340 + 3, z / 340) * 4.5, d = (ruido(x / 58 + 9, z / 58) - 0.5) * 3.4, v = (h + d) / s, q = Math.floor(v), dura = 0.17 + 0.2 * ruido(x / 120, z / 120 + 6); return (q + suave(0.5 - dura, 0.5 + dura, v - q)) * s - d; };

/** Quanto a geologia manda neste ponto: 0 em estradas, praças, cidades, bocas e à beira da água, 1 em campo aberto. */
const CASAS = new Map(), casa = (i, k) => (k + 256) * 1024 + i + 256, planta = (x, z, r) => { for (let i = Math.floor((x - r - 14) / 64); i <= Math.floor((x + r + 14) / 64); i++) for (let k = Math.floor((z - r - 14) / 64); k <= Math.floor((z + r + 14) / 64); k++) { const c = casa(i, k); (CASAS.get(c) ?? CASAS.set(c, []).get(c)).push([x, z, r]); } };
/** Peças pousadas no caminho das estradas: `[x, z, raio]`. O chão delas é um patamar liso (ver `patamar`). */
const RAIO = { aqueduto: 25, arcada: 14, carvalho: 9, torre: 9, casa: 8, campas: 9, queda: 11 };
for (const [k, x, z] of RECANTOS_FIXOS) planta(x, z, (RAIO[k] ?? 6) + (k === 'queda' ? 6 : 1)); for (const k in BOCAS_FIXAS) planta(BOCAS_FIXAS[k].x, BOCAS_FIXAS[k].z, 11);
/** Reserva um pedaço de chão que tem de ficar como está (pedras cantoras, portas, obras novas). */
export const guardaChao = planta;
export function mascara(x, z, h, estrada) {
  let m = suave(8, 25, estrada) * suave(1.1, 5, h); if (m <= 0) return 0;
  for (const [a, b, r] of CASAS.get(casa(Math.floor(x / 64), Math.floor(z / 64))) ?? []) { const d = Math.hypot(x - a, z - b); if (d < r + 14) { m *= suave(r, r + 14, d); if (m <= 0) return 0; } } return m;
}

/** Terra que ondula, encrista, espora e degrau por inteiro. Cada região traz a sua mistura (ver `GEOS` em core-mapa.js e `geo` em core-longe.js). */
const INTEIRA = [1, 1, 1, 1];
const POSTOS = new Map(); for (const [k, x, z] of RECANTOS_FIXOS) { const r = RAIO[k] ?? 5; for (let i = Math.floor((x - r - 9) / 64); i <= Math.floor((x + r + 9) / 64); i++) for (let j = Math.floor((z - r - 9) / 64); j <= Math.floor((z + r + 9) / 64); j++) { const c = casa(i, j); (POSTOS.get(c) ?? POSTOS.set(c, []).get(c)).push({ x, z, r: k === 'aqueduto' ? 13 : r, y: null }); } }
for (const k in BOCAS_FIXAS) { const { x, z } = BOCAS_FIXAS[k]; for (let i = Math.floor((x - 18) / 64); i <= Math.floor((x + 18) / 64); i++) for (let j = Math.floor((z - 18) / 64); j <= Math.floor((z + 18) / 64); j++) { const c = casa(i, j); (POSTOS.get(c) ?? POSTOS.set(c, []).get(c)).push({ x, z, r: 9, y: null }); } }
/** Alisa o chão dos achados e das bocas: cada um assenta à altura que a terra tem no seu meio. `base(x, z)` dá essa altura. */
export function patamar(x, z, h, base) { for (const p of POSTOS.get(casa(Math.floor(x / 64), Math.floor(z / 64))) ?? []) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 9) h = mist(h, (p.y ??= base(p.x, p.z)), 1 - suave(p.r * 0.75, p.r + 9, d)); } return h; }

/** Altura final. `geo` = [ondas, cristas, esporões, degraus], de 0 a 1: é o que faz de uma terra duna, planície ou serra. `h` é a do relevo macio, `estrada` a distância à estrada, `livre` a folga dada por quem conhece lugares e cidades (0 a 1). */
export function terrainHeight(x, z, h, estrada = 99, livre = 1, geo = INTEIRA) {
  const m = livre > 0 ? mascara(x, z, h, estrada) * livre : 0; if (m <= 0) return h;
  // Tudo se lê numa malha rodada e torcida, para nenhuma encosta seguir a direito a grelha do mundo.
  const rx = x * 0.81 - z * 0.59, rz = x * 0.59 + z * 0.81, ax = rx + (ruido(rx / 53, rz / 53 + 8) - 0.5) * 56 + (ruido(rx / 17, rz / 17) - 0.5) * 9, az = rz + (ruido(rx / 53 + 5, rz / 53) - 0.5) * 56 + (ruido(rx / 17 + 3, rz / 17) - 0.5) * 9, alto = suave(7, 32, h);
  let g = h + fbm(ax / 64, az / 64) * (3 + alto * 3) * geo[0];
  // Cristas: crescem com a altura; nos campos baixos são só lombas.
  if (geo[1] > 0.01) g += (cristas(ax / 118 + 4, az / 118) - 0.3) * (2.4 + alto * 11) * geo[1];
  // Esporões: mesas de rocha soltas no campo, escarpadas de um lado e de subir do outro.
  const e = geo[2] > 0.01 ? ruido(ax / 74 + 40, az / 74 + 12) : 0; if (e > 0.56) { const b = 0.63 + 0.2 * suave(0.35, 0.7, ruido(rx / 60 + 7, rz / 60)); g += suave(0.57, b, e) * (6 + 12 * ruido(ax / 170 + 1, az / 170)) * suave(20, 42, estrada) * geo[2]; }
  // Degraus só onde a rocha manda; o resto fica campo.
  const t = geo[3] > 0.01 ? suave(0.34, 0.56, ruido(ax / 140 + 21, az / 140 + 2) + alto * 0.16) * geo[3] : 0; if (t > 0) g = mist(g, terracos(g, rx, rz), t * 0.92);
  return mist(h, Math.max(g, Math.min(h, 1.2)), m);
}
