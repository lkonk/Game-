// audio-materia.js — de que são feitas as coisas, ouvido: síntese modal e granular calculada uma vez para memória. Aço, madeira, pedra, carne, gelo, sinos, passos, bolhas, trovões.

const PI2 = Math.PI * 2, S = (a, b) => a + Math.random() * (b - a);
/** Variantes de cada som e a frequência a que foi moldado, para depois se afinar pela velocidade de leitura. */
const QUANTAS = { aco: 4, lamina: 3, ferro: 3, tabua: 3, racha: 3, pedra: 4, osso: 3, carne: 4, tombo: 3, gelo: 3, cacos: 3, sino: 1, sinoAlto: 1, brasa: 3, sopro: 3, trovaoPerto: 2, trovaoLonge: 2, estoiro: 3, bolha: 3, onda: 2, golpeAr: 4, golpeArG: 3, pano: 3, cota: 3, desabar: 2, corrente: 3, folhas: 3, p_erva: 5, p_neve: 5, p_pedra: 5, p_madeira: 4, p_lama: 4, p_terra: 5, p_cinza: 4, sussurro: 2, raio: 2, mel: 1 };
export const TOM = { aco: 1100, lamina: 2100, ferro: 260, tombo: 62, sino: 220, sinoAlto: 523, mel: 220 };

/** Ressoadores: cada modo é uma corda que se cala sozinha. `modos` = [frequência, ganho, segundos até calar]. */
function modal(d, n, modos, t0 = 0, g = 1) {
  const i0 = (t0 * n) | 0; for (const [f, a, t] of modos) { if (f > n * 0.45) continue; const r = Math.exp(-6.9 / (t * n)), c = 2 * r * Math.cos((PI2 * f) / n), r2 = r * r; let y1 = 0, y2 = 0; const m = Math.min(d.length, i0 + ((t * 1.15 * n) | 0)); y1 = a * g * Math.sin((PI2 * f) / n); d[i0] += 0; for (let i = i0 + 1; i < m; i++) { const y = c * y1 - r2 * y2; d[i] += y1; y2 = y1; y1 = y; } }
}
/** Ruído por um filtro de estado, com frequência e volume que mudam no tempo. `f(x)` e `a(x)` recebem 0..1. */
function ruido(d, n, t0, dur, f, a, q = 0.9, tipo = 1) { const i0 = (t0 * n) | 0, m = Math.min(d.length - i0, (dur * n) | 0); let lo = 0, ba = 0; for (let i = 0; i < m; i++) { const x = i / (dur * n), k = Math.min(0.95, 2 * Math.sin((Math.PI * Math.min(f(x), n * 0.16)) / n)), v = Math.random() * 2 - 1; lo += k * ba; const hi = v - lo - ba / q; ba += k * hi; d[i0 + i] += (tipo === 0 ? lo : tipo === 1 ? ba : hi) * a(x); } }
/** Grãos: muitos estalidos pequenos, como erva, neve ou brasa a partir-se. */
function graos(d, n, t0, dur, quantos, f0, f1, v, tam = [0.002, 0.009], peso = (x) => 1 - x) { for (let k = 0; k < quantos; k++) { const x = Math.random(), t = t0 + x * dur, g = S(...tam), f = S(f0, f1), i0 = (t * n) | 0, m = (g * n) | 0, a = v * peso(x) * S(0.3, 1) ** 2, fa = Math.random() * 6.28; let r = 0; for (let i = 0; i < m && i0 + i < d.length; i++) { const e = 1 - i / m; r += (Math.random() * 2 - 1 - r) * 0.6; d[i0 + i] += (Math.sin((PI2 * f * i) / n + fa) * 0.6 + r * 0.8) * e * e * a; } } }
/** Bolha de ar na água: sobe de tom ao chegar à tona. */
function bolha(d, n, t0, f, t, v) { const i0 = (t0 * n) | 0, m = (t * n) | 0; let fa = 0; for (let i = 0; i < m && i0 + i < d.length; i++) { const x = i / m; fa += (PI2 * f * (1 + x * 0.9)) / n; d[i0 + i] += Math.sin(fa) * Math.exp(-5 * x) * Math.min(1, i / 40) * v; } }
/** Corpo pesado contra o chão: o tom cai depressa. */
function massa(d, n, t0, f, t, v) { const i0 = (t0 * n) | 0, m = (t * n) | 0; let fa = 0; for (let i = 0; i < m && i0 + i < d.length; i++) { const x = i / m; fa += (PI2 * f * (1 + 2.4 * Math.exp(-x * 22))) / n; d[i0 + i] += Math.sin(fa) * Math.exp(-5.2 * x) * Math.min(1, i / 24) * v; } }
const barra = (f, k, t, cai) => Array.from({ length: k }, (_, i) => { const m = i + 1.5, q = i ? (m * m) / 2.25 : 1; return [f * q * S(0.985, 1.015), S(0.35, 1) / (1 + i * 0.35), t / (1 + q * cai)]; });
/** Chapa: modos cerrados e sem harmonia, cada um com a sua sombra quase ao lado, que é o que a faz tremer. */
const chapa = (f, k, t, cai, abre = 0.62) => Array.from({ length: k }, (_, i) => { const q = 1 + i * abre * S(0.8, 1.25) + i * i * 0.035, a = S(0.3, 1) / (1 + i * 0.16); return [f * q, a, t / (1 + q * cai)]; }).flatMap((m) => [m, [m[0] * S(1.002, 1.007), m[1] * 0.6, m[2] * 0.8]]);

const FAZ = {
  aco: [0.7, (d, n) => { modal(d, n, chapa(1100, 14, 0.62, 0.13)); ruido(d, n, 0, 0.02, () => 6500, (x) => (1 - x) * 0.9, 0.7); graos(d, n, 0.002, 0.05, 9, 3000, 9000, 0.35); massa(d, n, 0, 150, 0.09, 0.8); }],
  lamina: [1.7, (d, n) => { modal(d, n, barra(1050, 7, 1.7, 0.05)); modal(d, n, chapa(2100, 9, 1.1, 0.12, 0.8), 0, 0.6); ruido(d, n, 0, 0.012, () => 8000, (x) => 1 - x, 0.6); ruido(d, n, 0.005, 0.3, (x) => 6500 - 2500 * x, (x) => 0.12 * (1 - x) ** 2, 2); }],
  ferro: [0.95, (d, n) => { modal(d, n, chapa(260, 18, 0.8, 0.09, 0.8)); massa(d, n, 0, 85, 0.2, 1.6); ruido(d, n, 0, 0.03, () => 3000, (x) => 1 - x, 0.8); graos(d, n, 0.03, 0.22, 10, 1500, 5000, 0.2); }],
  tabua: [0.34, (d, n) => { modal(d, n, [[S(120, 150), 1.5, 0.15], [S(260, 330), 1, 0.1], [S(480, 600), 0.7, 0.07], [S(820, 980), 0.45, 0.045], [S(1500, 1900), 0.3, 0.025]]); ruido(d, n, 0, 0.014, () => 2400, (x) => 1 - x, 0.8); }],
  racha: [0.75, (d, n) => { for (let i = 0; i < 9; i++) { const t = i ? S(0.01, 0.34) : 0, g = i ? S(0.15, 0.6) : 1; modal(d, n, [[S(180, 420), g, 0.07], [S(700, 1400), g * 0.7, 0.035], [S(1900, 3600), g * 0.45, 0.018]], t); } graos(d, n, 0, 0.6, 90, 1200, 5200, 0.32, [0.001, 0.006]); }],
  pedra: [0.36, (d, n) => { massa(d, n, 0, 92, 0.1, 1.1); modal(d, n, Array.from({ length: 9 }, () => [S(520, 4600), S(0.15, 0.6), S(0.012, 0.045)])); ruido(d, n, 0, 0.02, () => 3200, (x) => 0.9 * (1 - x), 0.7); graos(d, n, 0.02, 0.24, 34, 900, 4800, 0.24); }],
  osso: [0.26, (d, n) => { for (const [t, g] of [[0, 1], [S(0.018, 0.03), 0.6], [S(0.05, 0.08), 0.35]]) modal(d, n, [[S(640, 900), g, 0.03], [S(1500, 2100), g * 0.7, 0.02], [S(2800, 3600), g * 0.4, 0.012]], t); massa(d, n, 0, 110, 0.07, 0.7); }],
  carne: [0.36, (d, n) => { massa(d, n, 0, S(64, 80), 0.16, 1.3); ruido(d, n, 0, 0.07, (x) => 1500 - 1100 * x, (x) => 1.3 * (1 - x) ** 2, 0.8, 0); ruido(d, n, 0.012, 0.2, (x) => 700 + 500 * Math.sin(x * 9), (x) => 0.55 * Math.sin(Math.PI * Math.min(1, x * 1.4 + 0.1)) * (1 - x), 2.4); for (let i = 0; i < 5; i++) bolha(d, n, S(0.02, 0.16), S(260, 700), S(0.018, 0.045), S(0.12, 0.34)); }],
  tombo: [0.6, (d, n) => { massa(d, n, 0, 62, 0.4, 1.5); ruido(d, n, 0, 0.12, (x) => 420 - 300 * x, (x) => (1 - x) ** 2, 0.7, 0); graos(d, n, 0.02, 0.3, 16, 500, 2200, 0.13); }],
  gelo: [0.6, (d, n) => { modal(d, n, Array.from({ length: 12 }, () => [S(1500, 7800), S(0.1, 0.5), S(0.04, 0.24)])); graos(d, n, 0, 0.4, 60, 2400, 8800, 0.4, [0.001, 0.004]); massa(d, n, 0, 130, 0.06, 0.6); }],
  cacos: [1, (d, n) => { for (let i = 0; i < 22; i++) { const t = i < 5 ? S(0, 0.02) : S(0.03, 0.6) ** 1.1; modal(d, n, [[S(1900, 4200), S(0.1, 0.6), S(0.05, 0.2)], [S(4300, 9200), S(0.06, 0.4), S(0.03, 0.12)]], t, 1 - t); } ruido(d, n, 0, 0.09, () => 6800, (x) => 0.8 * (1 - x) ** 2, 0.7, 2); }],
  sino: [5, (d, n) => sino(d, n, 220, 5)], sinoAlto: [2.8, (d, n) => sino(d, n, 523, 2.6)],
  brasa: [0.9, (d, n) => { ruido(d, n, 0, 0.9, (x) => 300 + 700 * Math.sin(Math.PI * x), (x) => Math.sin(Math.PI * x ** 0.5) * 0.8, 0.7, 0); let t = 0; while ((t += S(0.008, 0.07)) < 0.85) graos(d, n, t, 0.006, 3, 1800, 6400, S(0.2, 0.9), [0.0008, 0.003]); }],
  sopro: [1.1, (d, n) => { const f = S(420, 640); ruido(d, n, 0, 1.1, (x) => f + 900 * Math.sin(Math.PI * x) ** 2 + 140 * Math.sin(x * 23), (x) => Math.sin(Math.PI * x) ** 1.5, 1.6); ruido(d, n, 0, 1.1, () => 240, (x) => 0.7 * Math.sin(Math.PI * x), 0.7, 0); }],
  trovaoPerto: [3.4, (d, n) => trovao(d, n, 3.4, 1)], trovaoLonge: [4.4, (d, n) => trovao(d, n, 4.4, 0)],
  estoiro: [1.6, (d, n) => { massa(d, n, 0, 38, 0.9, 1.9); ruido(d, n, 0, 0.05, () => 4200, (x) => 1.2 * (1 - x), 0.7); ruido(d, n, 0, 1.5, (x) => 1500 * (1 - x) ** 3 + 70, (x) => 1.6 * (1 - x) ** 2.4, 0.7, 0); graos(d, n, 0.1, 1.2, 70, 500, 3800, 0.2, [0.002, 0.012]); }],
  bolha: [0.6, (d, n) => { ruido(d, n, 0, 0.18, (x) => 2200 - 1500 * x, (x) => 0.7 * (1 - x) ** 2, 0.8); for (let i = 0; i < 13; i++) bolha(d, n, S(0, 0.4), S(330, 1500), S(0.02, 0.07), S(0.15, 0.6)); massa(d, n, 0, 90, 0.1, 0.6); }],
  onda: [2, (d, n) => { ruido(d, n, 0, 2, (x) => 260 + 1500 * Math.sin(Math.PI * x ** 0.7), (x) => Math.sin(Math.PI * x ** 0.6) ** 2, 0.7, 0); for (let i = 0; i < 34; i++) bolha(d, n, S(0.5, 1.8), S(400, 1900), S(0.02, 0.06), S(0.05, 0.25)); }],
  golpeAr: [0.4, (d, n) => { const p = S(0.4, 0.55), f = S(900, 1300); ruido(d, n, 0, 0.36, (x) => 260 + f * Math.exp(-(((x - p) / 0.2) ** 2)), (x) => Math.exp(-(((x - p) / 0.19) ** 2)), 2.6); ruido(d, n, 0, 0.36, (x) => 1800 + 2600 * Math.exp(-(((x - p) / 0.15) ** 2)), (x) => 0.3 * Math.exp(-(((x - p) / 0.13) ** 2)), 1.4); }],
  golpeArG: [0.62, (d, n) => { const p = S(0.45, 0.58), f = S(360, 520); ruido(d, n, 0, 0.6, (x) => 120 + f * Math.exp(-(((x - p) / 0.22) ** 2)), (x) => 1.3 * Math.exp(-(((x - p) / 0.2) ** 2)), 2.2); ruido(d, n, 0, 0.6, () => 1900, (x) => 0.22 * Math.exp(-(((x - p) / 0.14) ** 2)), 1); }],
  pano: [0.36, (d, n) => { const a = S(9, 15); ruido(d, n, 0, 0.34, (x) => 700 + 900 * Math.sin(Math.PI * x), (x) => Math.sin(Math.PI * x) * (0.55 + 0.45 * Math.sin(x * a * 6.28)), 0.8); }],
  cota: [0.34, (d, n) => { for (let i = 0; i < 15; i++) modal(d, n, [[S(2600, 7600), S(0.08, 0.4), S(0.015, 0.06)]], S(0, 0.2)); ruido(d, n, 0, 0.2, () => 1200, (x) => 0.35 * Math.sin(Math.PI * x), 0.9); }],
  desabar: [1.9, (d, n) => { massa(d, n, 0, 46, 0.6, 1.4); for (let i = 0; i < 16; i++) { const t = S(0, 1.2); massa(d, n, t, S(70, 150), 0.09, S(0.2, 0.8)); modal(d, n, [[S(500, 2600), S(0.1, 0.4), 0.03]], t); } graos(d, n, 0, 1.8, 260, 500, 3600, 0.24, [0.002, 0.012]); ruido(d, n, 0, 1.6, (x) => 700 - 520 * x, (x) => 0.7 * (1 - x) ** 2, 0.7, 0); }],
  corrente: [0.8, (d, n) => { for (let i = 0; i < 12; i++) modal(d, n, [[S(620, 980), S(0.2, 0.5), 0.05], [S(1900, 3100), S(0.15, 0.5), 0.08], [S(3600, 5800), S(0.1, 0.3), 0.05]], i * 0.055 + S(0, 0.02)); }],
  folhas: [0.8, (d, n) => { graos(d, n, 0, 0.75, 170, 2200, 8200, 0.3, [0.001, 0.006], (x) => Math.sin(Math.PI * x)); ruido(d, n, 0, 0.75, () => 3600, (x) => 0.25 * Math.sin(Math.PI * x) ** 2, 0.7); }],
  p_erva: [0.24, (d, n) => { massa(d, n, 0, 74, 0.07, 0.6); graos(d, n, 0, 0.2, 60, 1700, 6500, 0.34, [0.001, 0.005], (x) => Math.sin(Math.PI * Math.min(1, x + 0.12))); }],
  p_neve: [0.28, (d, n) => { massa(d, n, 0, 66, 0.08, 0.5); graos(d, n, 0, 0.2, 130, 900, 3600, 0.4, [0.002, 0.007], (x) => Math.sin(Math.PI * Math.min(1, x * 1.1 + 0.08))); ruido(d, n, 0.02, 0.18, (x) => 1300 + 500 * x, (x) => 0.28 * Math.sin(Math.PI * x), 1.3); }],
  p_pedra: [0.2, (d, n) => { massa(d, n, 0, 118, 0.045, 0.9); modal(d, n, [[S(760, 980), 0.4, 0.022], [S(1700, 2300), 0.3, 0.014], [S(3100, 3900), 0.16, 0.01]]); ruido(d, n, 0.035, 0.1, () => 2700, (x) => 0.16 * (1 - x), 0.8); graos(d, n, 0.02, 0.12, 9, 1500, 5200, 0.16); }],
  p_madeira: [0.28, (d, n) => { modal(d, n, [[S(96, 118), 1.3, 0.12], [S(200, 250), 0.8, 0.08], [S(410, 500), 0.4, 0.05], [S(900, 1200), 0.2, 0.02]]); if (Math.random() < 0.4) ruido(d, n, 0.07, 0.16, (x) => 520 + 160 * x, (x) => 0.16 * Math.sin(Math.PI * x), 14); }],
  p_lama: [0.32, (d, n) => { massa(d, n, 0, 70, 0.09, 0.7); ruido(d, n, 0, 0.13, (x) => 900 - 600 * x, (x) => 0.7 * (1 - x), 1.4, 0); for (let i = 0; i < 6; i++) bolha(d, n, S(0.05, 0.24), S(220, 620), S(0.02, 0.05), S(0.15, 0.45)); }],
  p_terra: [0.22, (d, n) => { massa(d, n, 0, 82, 0.07, 0.9); graos(d, n, 0, 0.16, 36, 700, 3600, 0.3, [0.002, 0.008]); ruido(d, n, 0, 0.06, () => 900, (x) => 0.5 * (1 - x), 0.8, 0); }],
  p_cinza: [0.24, (d, n) => { massa(d, n, 0, 60, 0.07, 0.6); ruido(d, n, 0, 0.2, (x) => 1500 - 700 * x, (x) => 0.34 * Math.sin(Math.PI * Math.min(1, x + 0.1)), 0.8); graos(d, n, 0, 0.16, 26, 800, 2600, 0.2); }],
  sussurro: [2.2, (d, n) => { for (let s = 0; s < 9; s++) { const t = s * 0.22 + S(0, 0.06), a = S(500, 900), b = S(1500, 2700); for (const [f, q, g] of [[a, 6, 0.6], [b, 9, 0.5], [S(4200, 6200), 3, 0.25]]) ruido(d, n, t, S(0.12, 0.24), (x) => f * (1 + 0.14 * Math.sin(x * 4)), (x) => g * Math.sin(Math.PI * x) ** 1.4, q); } }],
  raio: [1.5, (d, n) => { let t = 0, g = 1.4; while (t < 0.3) { ruido(d, n, t, 0.012, () => S(3000, 7600), (x) => g * (1 - x), 0.6); t += S(0.004, 0.03); g *= 0.93; } massa(d, n, 0.01, 44, 0.6, 1.5); ruido(d, n, 0.02, 1.4, (x) => 2400 * (1 - x) ** 3 + 80, (x) => 1.1 * (1 - x) ** 2, 0.7, 0); }],
  mel: [3.2, (d, n) => { modal(d, n, [[220, 1, 3], [220.7, 0.7, 3], [440.4, 0.5, 2.2], [661, 0.24, 1.5], [1103, 0.1, 0.8]]); const m = n * 0.35; for (let i = 0; i < m; i++) d[i] *= i / m; }],
};
/** Sino fundido: zumbido, prima, terça menor, quinta e nominal, cada parcial em par desafinado. */
function sino(d, n, f, t) { const l = [[0.5, 0.65, 1], [1, 0.8, 0.8], [1.19, 0.62, 0.62], [1.5, 0.3, 0.5], [2, 0.72, 0.42], [2.51, 0.25, 0.26], [2.66, 0.22, 0.24], [3.01, 0.28, 0.2], [4.17, 0.2, 0.13], [5.43, 0.14, 0.09], [6.8, 0.1, 0.06]]; modal(d, n, l.flatMap(([q, a, k]) => [[f * q, a, t * k], [f * q * 1.0021, a * 0.55, t * k * 0.9]])); ruido(d, n, 0, 0.025, () => f * 12, (x) => 0.7 * (1 - x), 0.9); massa(d, n, 0, f * 0.4, 0.05, 0.5); }
/** Trovão: o mesmo raio ouvido de muitos sítios, cada troço a chegar na sua vez e já sem agudos. */
function trovao(d, n, dur, perto) { if (perto) { let t = 0; for (let i = 0; i < 26; i++) { ruido(d, n, t, 0.02, () => S(1800, 6400), (x) => S(0.5, 1.3) * (1 - x), 0.6); t += S(0.004, 0.034); } massa(d, n, 0.02, 36, 1, 1.8); } const k = perto ? 9 : 13; for (let i = 0; i < k; i++) { const t = (i / k) * dur * 0.6 * S(0.8, 1.2), L = S(0.6, 1.5), f = perto ? S(160, 520) : S(70, 190), g = S(0.6, 1.4) * (1 - (i / k) * 0.7); ruido(d, n, t, Math.min(L, dur - t), (x) => f * (1 - x * 0.6) + 40, (x) => g * Math.min(1, x * 9) * (1 - x) ** 1.6, 0.8, 0); } }

export class Materias {
  constructor(c) { this.c = c; this.b = {}; this.ult = {}; this.fila = ['p_terra', 'p_erva', 'p_pedra', 'golpeAr', 'aco', 'carne', 'tombo', 'pano', 'cota', 'golpeArG', 'lamina', 'ferro', 'p_neve', 'p_madeira', 'p_lama', 'tabua', 'pedra', 'osso', 'brasa', 'gelo', 'bolha', 'sinoAlto', 'sino', 'estoiro', 'cacos', 'racha']; this.vaza(); }
  /** Prepara as que mais se usam aos poucos, para nunca prender um quadro. */
  vaza() { const k = this.fila.shift(); if (!k) return; this.uma(k); if ((this.b[k]?.length ?? 9) < QUANTAS[k]) this.fila.push(k); setTimeout(() => this.vaza(), 90); }
  uma(k) { const l = (this.b[k] ??= []); if (l.length >= QUANTAS[k]) return; const n = this.c.sampleRate, [seg, f] = FAZ[k], b = this.c.createBuffer(1, Math.ceil(seg * n), n), d = b.getChannelData(0); f(d, n); let m = 1e-6; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > m) m = v; } const fim = Math.min(d.length, (n * 0.02) | 0); for (let i = 0; i < d.length; i++) d[i] = Math.tanh((d[i] / m) * 2.4) / 0.984; for (let i = 0; i < fim; i++) d[d.length - 1 - i] *= i / fim; l.push(b); }
  /** Uma variante diferente da última. */
  de(k) { if (!FAZ[k]) return null; const l = (this.b[k] ??= []); if (!l.length) this.uma(k); let i = (Math.random() * l.length) | 0; if (l.length > 1 && i === this.ult[k]) i = (i + 1) % l.length; this.ult[k] = i; if (l.length < QUANTAS[k] && !this.fila.includes(k)) { this.fila.push(k); if (this.fila.length === 1) setTimeout(() => this.vaza(), 60); } return l[i]; }
}

/** Chuva feita gota a gota, em estéreo e sem emenda, calculada aos bocados para o quadro não parar. `cortina` é a que cai ao longe, um rumor grave e largo; `gotas` são as de perto: folha, terra, pedra e poça, cada uma com o seu corpo. */
export async function chuva(c) {
  const larga = () => new Promise((f) => setTimeout(f, 30)), n = c.sampleRate, faz = async (seg, f) => { const b = c.createBuffer(2, n * seg, n); for (let q = 0; q < 2; q++) { await larga(); await f(b.getChannelData(q), q); } await larga(); let m = 0; for (let q = 0; q < 2; q++) for (const v of b.getChannelData(q)) m += v * v; const k = 0.1 / Math.sqrt(m / (2 * b.length)); for (let q = 0; q < 2; q++) { const d = b.getChannelData(q); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k); } return b; };
  const cortina = await faz(5.3, (d) => {
    // Muitas gotas longe já não se distinguem: ruído com o agudo comido pelo ar, a ondular devagar, e a ponta cosida ao princípio.
    const N = d.length, x = (n * 0.6) | 0; let a = 0, b = 0, e = 0; const w = new Float32Array(N + x); for (let i = 0; i < w.length; i++) { const r = Math.random() * 2 - 1; a += (r - a) * 0.22; b += (a - b) * 0.3; e += (b - e) * 0.018; w[i] = (b - e) * 2.4 * (0.86 + 0.14 * Math.sin((i / N) * PI2 * 2 + 1.3) * Math.sin((i / N) * PI2 * 5)); }
    for (let i = 0; i < N; i++) d[i] = w[i + x]; for (let i = 0; i < x; i++) { const k = i / x; d[N - x + i] = w[N + i] * Math.cos((k * Math.PI) / 2) + w[i] * Math.sin((k * Math.PI) / 2); }
  });
  const gotas = await faz(7.1, async (d, q) => {
    const N = d.length, poe = (i, v) => { d[i % N] += v; }; for (let k = 0; k < 2300; k++) {
      if (k % 230 === 229) await larga();
      const t = Math.random() * N | 0, perto = Math.random() ** 5, v = 0.08 + perto * 1.1, tipo = Math.random(), lado = 0.35 + 0.65 * (q ? Math.random() : 1 - Math.random()); let r = 0, u = 0;
      if (tipo < 0.62) { const m = (S(0.003, 0.011) * n) | 0, co = S(0.1, 0.34); for (let i = 0; i < m; i++) { r += (Math.random() * 2 - 1 - r) * co; u += (r - u) * 0.06; const e = (1 - i / m) ** 3 * Math.min(1, i / 14); poe(t + i, (r - u) * e * v * lado * 1.5); } }
      else if (tipo < 0.9) { const f = S(360, 1150), m = (S(0.008, 0.022) * n) | 0; for (let i = 0; i < m; i++) { r += (Math.random() * 2 - 1 - r) * 0.12; const e = Math.exp((-6 * i) / m) * Math.min(1, i / 20); poe(t + i, (Math.sin((PI2 * f * i) / n) * 0.34 + r) * e * v * lado); } }
      else { const f = S(620, 1900), m = (S(0.02, 0.055) * n) | 0, a = t + ((S(0.004, 0.012) * n) | 0); let fa = 0; for (let i = 0; i < m; i++) { fa += (PI2 * f * (1 + 0.55 * (i / m))) / n; poe(a + i, Math.sin(fa) * Math.exp((-5.5 * i) / m) * Math.min(1, i / 60) * v * lado * 0.42); } }
    }
  });
  return { cortina, gotas };
}
