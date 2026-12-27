// player-passada.js — o peso de quem anda: arrancada, travagem, meia-volta e o ritmo de cada pancada. Só contas; não toca em gráficos nem em regras de dano.
import { prende } from './core.js';

const { hypot, atan2, sin, cos, abs, min, max, PI } = Math, volta = (a) => a - 2 * PI * Math.round(a / (2 * PI));
/** Metros por segundo ao quadrado. O primeiro passo sai logo; o que demora é chegar à velocidade toda e largá-la. */
const P = { sai: 50, passo: 27, embala: 10.5, trava: 38, travaCorrida: 23, meia: 40, corrida: 6.3 };

export class Passada {
  constructor() { this.zera(); }
  zera() { this.v = 0; this.r = 0; this.freia = 0; this.pivo = 0; this.arranca = 0; this.lado = 1; this.corta = 0; }
  /**
   * Um passo solto (sem golpe, no chão). `vx`, `vz` é o que se pede; devolve o que o corpo consegue. `ao(n)` avisa de uma derrapagem.
   * A correr, a direção roda devagar e perde-se velocidade na curva; para trás de repente finca-se o pé e sai-se de novo.
   */
  passo(sx, sz, vx, vz, dt, solto, ao) {
    const alvo = hypot(vx, vz), a1 = atan2(vx, vz); let v = hypot(sx, sz), a = v > 0.2 ? atan2(sx, sz) : a1; for (const k of ['freia', 'pivo', 'arranca']) this[k] = max(0, this[k] - dt); this.corta = 0;
    if (alvo < 0.06) { const q = v > P.corrida ? P.travaCorrida : v > 4.2 && this.freia > 0 ? P.travaCorrida : P.trava; if (v > P.corrida && this.freia <= 0) { this.freia = 0.34; ao?.('trava', v); } v = max(0, v - q * dt); this.pivo = 0; return this.#dá(v, a); }
    const d = volta(a1 - a); if (this.pivo <= 0 && v > P.corrida && abs(d) > 1.95 && solto) { this.pivo = 0.24; this.lado = Math.sign(d) || 1; ao?.('meia', v); }
    if (this.pivo > 0) { v -= P.meia * dt; if (v > 1.4) return this.#dá(v, a); this.pivo = 0; this.arranca = 0.26; return this.#dá(2.6, a1); }
    if (v < 1.6) { if (v < 0.3 && alvo > 4) this.arranca = 0.22; a = a1; } else { const w = 17 - 10.6 * prende((v - 4.6) / 3.8, 0, 1), g = prende(d, -w * dt, w * dt); a += g; if (v > 5) { this.corta = prende(d, -1, 1); v -= abs(g) * v * 0.16; } }
    if (v < alvo) v = min(alvo, v + (v < alvo * 0.4 ? P.sai : v < 5.4 ? P.passo : P.embala) * dt); else v = max(alvo, v - P.passo * dt); return this.#dá(v, a);
  }
  #dá(v, a) { this.v = v; this.r = a; return [sin(a) * v, cos(a) * v]; }
}

/** Tempo de cada parte do golpe, por peso: preparar, bater, recompor. Acima de 1 passa depressa. */
const PESO = { leve: [0.98, 1.75, 0.95], media: [0.86, 2, 0.94], pesada: [0.7, 2.35, 0.84] };
const DE = { espada: 'leve', lanca: 'leve', cajado: 'media', alabarda: 'media', machado: 'media', foice: 'pesada', adagas: 'leve', arco: 'media', vara: 'leve', maca: 'media', montante: 'pesada', martelo: 'pesada' };
/** A que passo corre o relógio de um golpe no instante `k`: a arma demora a subir, cai num repente e custa a voltar. */
export function ritmo(arma, feitio, k) { const p = PESO[feitio === 'leve' ? 'leve' : feitio === 'pesada' ? 'pesada' : DE[arma] ?? 'media']; return k < 0.3 ? p[0] : k < 0.5 ? p[1] : p[2]; }
/** Instantes em que o golpe já não se larga: o corpo está lançado. O que se carregar entretanto fica guardado e sai logo a seguir. */
export const preso = (acao, k) => (acao?.startsWith('golpe') || acao === 'troco' ? k > 0.2 && k < 0.5 : acao === 'forte' ? k > 0.12 && k < 0.5 : acao === 'feitico' ? k > 0.18 && k < 0.42 : false);
/** Impulso da esquiva: sai de uma vez e morre no fim. */
export const impulso = (q) => (q < 0.1 ? 0.75 + q * 7 : 1.45 * Math.sqrt(max(0, 1 - q)) + 0.1);
/** Avanço do golpe, em m/s. Com alguém à frente o passo fecha a distância que falta, nem mais nem menos; sem ninguém, é um passo de peso. */
export function avanca(q, falta, dur, forte) { if (q < 0.1 || q > 0.48) return 0; const f = sin(((q - 0.1) / 0.38) * PI); if (falta === null) return f * (forte ? 6.4 : 3.6); if (falta <= 0.05) return 0; return min(9.5, (falta / (dur * 0.24)) * f); }
