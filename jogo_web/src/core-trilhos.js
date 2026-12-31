// core-trilhos.js — os trilhos: carreiros de pé posto que ligam cada recanto à estrada mais próxima. Dão razão às estruturas e deixam passagem limpa de pedras e árvores. Só contas; a pintura no chão é de world-terra.js.
import { ESTRADAS, terreno, ruido } from './core-mapa.js';
import { VIAS } from './core-longe.js';
import { RECANTOS } from './core-recantos.js';
import { COLEGIOS } from './core-colegios.js';
import { noRio, tabuleiro } from './core-rios.js';
import { CARREIRO } from './core-toca.js';

const PONTOS = new Map(), casa = (a, b) => (a + 512) * 4096 + b + 512; for (const l of [ESTRADAS, VIAS]) for (const e of l) for (const p of e) { if (p[4]) continue; const c = casa(Math.floor(p[0] / 64), Math.floor(p[1] / 64)); (PONTOS.get(c) ?? PONTOS.set(c, []).get(c)).push(p); }
/** Ponto de estrada mais perto, a menos de 130 m, com caminho que não suba demais nem corte um rio. */
function porta(o) {
  const l = []; for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) for (const p of PONTOS.get(casa(Math.floor(o.x / 64) + i, Math.floor(o.z / 64) + k)) ?? []) { const d = Math.hypot(p[0] - o.x, p[1] - o.z); if (d < 130) l.push([d, p]); } l.sort((a, b) => a[0] - b[0]);
  let m = null, melhor = 1e9; for (let i = 0; i < l.length && i < 90; i += 3) { const [d, p] = l[i], n = Math.ceil(d / 5); let c = d, a = terreno(o.x, o.z), mau = false; for (let k = 1; k <= n && !mau; k++) { const x = o.x + (p[0] - o.x) * k / n, z = o.z + (p[1] - o.z) * k / n, h = terreno(x, z); c += Math.abs(h - a) * 6; if (Math.abs(h - a) > 4.6 || h < -0.2 || noRio(x, z, 1) || tabuleiro(x, z, 2) != null) mau = true; a = h; } if (!mau && c < melhor) { melhor = c; m = p; } } return m;
}
/** Linhas de cada trilho, com uma curva leve: ninguém anda a direito no mato. */
export const TRILHOS_PE = [...RECANTOS, ...COLEGIOS.map((c) => ({ x: c.x, z: c.z, n: 900 + c.i }))].map((o) => {
  const p = porta(o); if (!p) return null; const dx = p[0] - o.x, dz = p[1] - o.z, d = Math.hypot(dx, dz); if (d < 1) return null; const n = Math.max(2, Math.ceil(d / 5)), a = (ruido(o.x / 9, o.z / 9) - 0.5) * Math.min(14, d * 0.34);
  // Se a curva calha numa parede, curva-se para o outro lado ou segue a direito.
  let bom = null, menor = 1e9; for (const f of [1, -1, 0]) { const l = []; let pior = 0, y = 0; for (let i = 0; i <= n * 2; i++) { const t = i / n / 2, s = Math.sin(t * Math.PI) * a * f + Math.sin(t * 9 + o.n) * Math.min(1, d / 40) * Math.sin(t * Math.PI), x = o.x + dx * t - (dz / d) * s, z = o.z + dz * t + (dx / d) * s, h = terreno(x, z); if (i) pior = Math.max(pior, Math.abs(h - y)); y = h; if (!(i & 1)) l.push([x, z]); } if (pior < menor) { menor = pior; bom = l; } if (pior < 2.3) break; }
  return bom;
}).filter(Boolean).concat(CARREIRO);
const PERTO = new Map(), c16 = (a, b) => (a + 2048) * 8192 + b + 2048; for (const l of TRILHOS_PE) for (const p of l) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const c = c16(Math.floor(p[0] / 16) + i, Math.floor(p[1] / 16) + k); (PERTO.get(c) ?? PERTO.set(c, []).get(c)).push(p); }
/** Verdadeiro se o ponto está num trilho, com `m` metros de folga. */
export const trilhoEm = (x, z, m = 1.6) => { const l = PERTO.get(c16(Math.floor(x / 16), Math.floor(z / 16))); if (!l) return false; for (const p of l) if (Math.hypot(p[0] - x, p[1] - z) < m + 1.6) return true; return false; };
