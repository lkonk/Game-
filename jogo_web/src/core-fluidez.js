// core-fluidez.js — escolhe sozinho a resolução e a qualidade: mede o ritmo dos quadros, sobe um degrau quando sobra tempo e desce quando falta.

/** No toque basta segurar 30 imagens por segundo: mais vale a imagem nítida. Se baixar um degrau não aliviar nada, o travão não é a placa: volta atrás e fica. */
/** Cada degrau é [qualidade, pontos por píxel]. No toque a qualidade alta fica de fora, porque pede o dobro da memória. */
const TOQUE = [[0, 1], [0, 1.25], [1, 1.25], [1, 1.5], [1, 2]], MESA = [[0, 1], [1, 1], [1, 1.5], [2, 1.5], [2, 2]], JANELA = 45, ASSENTA = 30;

export class Fluidez {
  /** `poe(qualidade, pontos)` aplica um degrau. */
  constructor(toque, poe) { this.l = (toque ? TOQUE : MESA).filter(([, d], i) => !i || d <= Math.max(1, devicePixelRatio)); this.i = Math.min(this.l.length - 1, toque ? 2 : 4); this.piso = toque ? 30 : 16.7; this.poe = poe; this.fechados = new Set(); this.t = []; this.salta = ASSENTA; this.bom = this.mau = 0; this.prova = 0; this.melhor = 1e3; this.med = 16.7; }
  get degrau() { return this.l[this.i]; }
  /** Depois de mudar de cenário os primeiros quadros não contam. */
  descansa(n = 90) { this.salta = Math.max(this.salta, n); this.t.length = 0; this.mau = 0; }
  #vai(i) { this.i = i; this.bom = this.mau = 0; this.descansa(ASSENTA); this.poe(...this.l[i]); }
  /** Um quadro que demorou `ms`. Decide com o quartil de cima de 45 quadros: um soluço só não mexe em nada. */
  passo(ms) {
    this.med += (ms - this.med) * 0.04; if (this.salta > 0) { this.salta--; return; } if (this.t.push(ms) < JANELA) return; const o = this.t.sort((a, b) => a - b), p = o[(JANELA * 0.75) | 0], meio = o[JANELA >> 1]; this.t = []; this.melhor = Math.min(this.melhor, meio);
    const alvo = Math.max(this.piso, Math.min(this.melhor, 34));
    if (this.de) { const [i, a] = this.de; this.de = null; if (p > a * 0.93) { this.presoEm = i; this.#vai(i); return; } } if (p > alvo * 1.22) { this.bom = 0; if (++this.mau >= (this.prova > 0 ? 1 : 2) && this.i > (this.presoEm ?? 0)) { if (!this.prova) this.de = [this.i, p]; if (this.prova > 0) this.fechados.add(this.i); this.prova = 0; this.#vai(this.i - (p > alvo * 1.9 && this.i > 1 ? 2 : 1)); } return; }
    this.mau = 0; if (this.prova > 0) this.prova--; if (++this.bom >= 8 && this.i < this.l.length - 1 && !this.fechados.has(this.i + 1)) { this.prova = 4; this.#vai(this.i + 1); }
  }
}
