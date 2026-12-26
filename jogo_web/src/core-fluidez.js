// core-fluidez.js — escolhe sozinho a resolução, a qualidade e a cadência: mede o ritmo dos quadros, desce quando falta tempo e volta a subir quando sobra.

/** Cada degrau é [qualidade, pontos por píxel]. No toque a qualidade alta fica de fora, porque pede o dobro da memória. */
const TOQUE = [[0, 0.8], [0, 1], [0, 1.25], [1, 1.25], [1, 1.5], [1, 2]], MESA = [[0, 1], [1, 1], [1, 1.5], [2, 1.5], [2, 2]], JANELA = 30, ASSENTA = 24, LEVE = 1;

export class Fluidez {
  /** `poe(qualidade, pontos)` aplica um degrau. `cad` 2 desenha um quadro sim, outro não: 30 certas valem mais do que 45 aos soluços. */
  constructor(toque, poe) { this.toque = toque; this.l = (toque ? TOQUE : MESA).filter(([, d], i) => i < 2 || d <= Math.max(1, devicePixelRatio)); this.i = Math.min(this.l.length - 1, toque ? 3 : 4); this.poe = poe; this.cad = 1; this.leve = false; this.fecha = new Map(); this.t = []; this.agora = 0; this.salta = ASSENTA; this.bom = this.mau = this.falhas = 0; this.espera = 20; this.preso = 0; this.tranca = 15; this.med = 16.7; this.vez = 0; }
  get degrau() { return this.l[this.i]; }
  /** Diz se este quadro do ecrã é para saltar. */
  salto() { return this.cad > 1 && (this.vez = (this.vez + 1) % this.cad) !== 0; }
  /** Modo leve, para gravar o ecrã: o gravador do telemóvel também usa a placa, por isso o jogo deixa-lhe metade. */
  poupa(on) { if (this.leve === on) return; this.leve = on; this.fecha.clear(); this.preso = 0; if (on) { this.antes = [this.i, this.cad]; this.cad = 2; this.#vai(Math.min(this.i, LEVE + 1)); } else { [this.i, this.cad] = this.antes ?? [this.i, 1]; this.#vai(this.i); } }
  /** Depois de mudar de cenário os primeiros quadros não contam. */
  descansa(n = 90) { this.salta = Math.max(this.salta, n); this.t.length = 0; this.mau = 0; }
  #vai(i) { this.i = i; this.bom = this.mau = 0; this.descansa(ASSENTA); this.poe(...this.l[i]); }
  #cadencia(n) { this.cad = n; this.bom = this.mau = 0; this.descansa(ASSENTA); }
  /** Um quadro que demorou `ms`. Decide com a média de uma janela sem os três piores: um soluço só não mexe em nada, e o ecrã a arredondar os tempos não engana. */
  passo(ms) {
    this.med += (ms - this.med) * 0.04; this.agora += ms / 1000; if (this.salta > 0) { this.salta--; return; } if (this.t.push(ms) < JANELA) return; const o = this.t.sort((a, b) => a - b).slice(0, JANELA - 3), m = o.reduce((a, b) => a + b) / o.length; this.t = [];
    const alvo = this.cad > 1 ? 33.4 : 16.7, folga = this.toque && this.cad === 1 ? 1.38 : 1.12, teto = this.leve ? LEVE + 1 : this.l.length - 1;
    // Descer um degrau e não ganhar nada: tenta outro; ao segundo falhanço o travão não é a placa, volta-se atrás e espera-se.
    if (this.de) { const [i, a] = this.de; if (m > a * 0.96 && m > alvo * folga) { if (++this.falhas > 1 || !this.i) { this.de = null; this.falhas = 0; this.preso = this.agora + (this.tranca = Math.min(300, this.tranca * 2)); this.#vai(i); return; } } else { this.de = null; this.falhas = 0; } }
    if (m > alvo * folga) {
      this.bom = 0; if (this.subiu) { this.fecha.set(this.i, this.agora + 60); this.subiu = 0; this.#vai(this.i - 1); return; } if (this.solto) { this.solto = 0; this.espera = Math.min(160, this.espera * 2); this.#cadencia(2); return; }
      if (++this.mau < 2) return; if (this.toque && this.cad === 1) return this.#cadencia(2); if (this.i && this.agora > this.preso) { this.de ??= [this.i, m]; this.#vai(this.i - (m > alvo * 1.7 && this.i > 1 ? 2 : 1)); } return;
    }
    this.mau = 0; this.bom++; if (this.bom > 3) this.subiu = this.solto = 0;
    if (this.bom >= 9 && this.i < teto && !(this.fecha.get(this.i + 1) > this.agora)) { this.#vai(this.i + 1); this.subiu = 1; } else if (this.cad > 1 && !this.leve && this.bom >= this.espera) { this.#cadencia(1); this.solto = 1; }
  }
}
