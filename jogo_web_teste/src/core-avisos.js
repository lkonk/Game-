// core-avisos.js — a fila única do que se escreve no ecrã: lugares, dia e noite, perigos, desbloqueios e folhas. Mostra um de cada vez, o mais urgente primeiro.
/** Quanto pesa cada espécie: o perigo passa à frente, o resto espera a vez. */
const PESO = { perigo: 3, ganho: 2, ciclo: 2, lugar: 1, folha: 1, nota: 0 }, MAX = 6;
export class Avisos {
  /** `mostra(o)` desenha o aviso, ou apaga tudo com nulo. */
  constructor(mostra) { this.mostra = mostra; this.l = []; this.agora = null; this.t = 0; this.folga = 0; this.n = 0; this.vistos = 0; this.espera = () => false; }
  #igual(a, b) { return a && a.aviso === b.aviso && a.lugar === b.lugar && a.folha === b.folha; }
  poe(o) {
    o.tipo ??= o.m ? 'perigo' : o.folha ? 'folha' : o.lugar ? 'lugar' : 'nota'; o.p = PESO[o.tipo] ?? 0; o.n = ++this.n; if (this.#igual(this.agora, o) || this.l.some((q) => this.#igual(q, o))) return false;
    this.l.push(o); this.l.sort((a, b) => b.p - a.p || a.n - b.n); if (this.l.length > MAX) this.l.pop();
    // Um perigo não espera por uma nota: encurta o que está à vista, mas nunca escreve por cima.
    if (o.p === 3 && this.agora && this.agora.p < 3) this.t = Math.min(this.t, 0.25); return true;
  }
  passo(dt) {
    if (this.agora) { this.t -= dt * (this.l.length ? 1.5 : 1); if (this.t <= 0) { this.agora = null; this.folga = 0.25; this.mostra(null); } }
    else if ((this.folga -= dt) <= 0 && this.l.length && !(this.l[0].p < 3 && this.espera())) { this.agora = this.l.shift(); this.t = this.agora.t ?? 3; this.vistos++; this.mostra(this.agora); }
  }
  limpa() { this.l = []; this.agora = null; this.t = 0; this.mostra(null); }
}
