// core-impacto.js — o peso das pancadas: a paragem do mundo, o abalo do olhar e a mira. Só mexe no que se vê; nunca nas regras.
import { prende } from './core.js';

const TAU = Math.PI * 2, volta = (a) => a - TAU * Math.round(a / TAU);
const sorteio = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
/** Ruído contínuo de uma dimensão, de -1 a 1: o olhar treme como mão que segura, não como sinal avariado. */
export const ruido = (t, k = 0) => { const i = Math.floor(t), f = t - i, u = f * f * f * (f * (f * 6 - 15) + 10); return sorteio(i + k * 57) * (1 - u) + sorteio(i + 1 + k * 57) * u; };

/** Paragem de impacto. Durante ela o mundo quase para; a câmara, a interface e o som seguem no tempo verdadeiro. */
export class Impacto {
  constructor() { this.t = 0; this.fatia = 0.04; }
  /** Várias pancadas no mesmo instante não se somam: vale a maior, e nunca passa de 0,16 s. */
  para(s) { this.t = Math.min(0.16, Math.max(this.t, s)); }
  /** Gasta `dt` e diz se o mundo está parado neste quadro. */
  passo(dt) { if (this.t <= 0) return false; this.t -= dt; return true; }
}

/** Abalo acumulado (0 a 1). O tremor é o quadrado: uma pancada leve mal se nota, várias seguidas sentem-se. */
export const junta = (abalo, n) => Math.min(1.15, Math.max(abalo, n) + Math.min(abalo, n) * 0.22);
/** Desvio do olhar para um abalo `a` já ao quadrado: x, y e z em metros, r em radianos. */
export function tremor(o, t, a) { const q = t * 19; o.x = ruido(q, 1) * a * 0.17; o.y = ruido(q, 2) * a * 0.14; o.z = ruido(q, 3) * a * 0.17; o.r = ruido(q * 0.8, 4) * a * 0.02; return o; }

/**
 * Mira presa sem tomar conta da câmara. 'suave': quem joga manda; o olhar só acompanha quando o alvo sai de um cone à frente e a mão está quieta.
 * 'firme': o alvo fica sempre ao centro. 'marca': só a marca e a direção dos golpes. Devolve quanto virar neste passo.
 */
export function miraDe(modo, yaw, ao, quieto, dt) {
  if (modo === 'marca') return 0; const d = volta(ao - yaw); if (modo === 'firme') return prende(d, -5 * dt, 5 * dt);
  const cone = 0.46, fora = Math.abs(d) - cone; if (fora <= 0) return 0; return Math.sign(d) * fora * (1 - Math.exp(-4.2 * dt)) * prende((quieto - 0.3) * 3, 0, 1);
}
