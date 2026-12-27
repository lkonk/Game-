// core-fluidez.js — escolhe sozinho a resolução, a qualidade e a cadência: mede o ritmo dos quadros, desce quando falta tempo e volta a subir quando sobra.

/** Cada degrau é [qualidade, pontos por píxel]. A qualidade -1 é a dos aparelhos mais fracos; no toque, a alta só aparece no último degrau, que é dos aparelhos de topo. */
const TOQUE = [[-1, 0.7], [-1, 0.9], [0, 0.9], [0, 1.1], [0, 1.25], [1, 1.25], [1, 1.5], [1, 2], [2, 2]], MESA = [[0, 1], [1, 1], [1, 1.5], [2, 1.5], [2, 2]], JANELA = 30, ASSENTA = 24, LEVE = 3;
/** Intervalos de ecrã conhecidos: 144, 120, 90, 60 e 30 vezes por segundo. */
const ECRAS = [6.94, 8.33, 11.11, 16.67, 33.33];

export class Fluidez {
  /** `poe(qualidade, pontos)` aplica um degrau. `cad` 2 desenha um quadro sim, outro não: 30 certas valem mais do que 45 aos soluços. */
  constructor(toque, poe, ap = null) { this.toque = toque; this.ap = toque ? ap : null; this.l = (toque ? TOQUE.slice(0, (ap?.teto ?? 7) + 1) : MESA).filter(([, d], i) => i < (toque ? 4 : 2) || d <= Math.max(1, devicePixelRatio)); this.i = Math.min(this.l.length - 1, toque ? ap?.i ?? 5 : 4); this.poe = poe; this.cad = this.ap?.cad ?? 1; this.ref = 16.67; this.rs = []; this.sossego = 0; this.leve = false; this.fecha = new Map(); this.t = []; this.agora = 0; this.salta = ASSENTA; this.bom = this.mau = this.falhas = 0; this.espera = 20; this.preso = 0; this.tranca = 15; this.med = 16.7; this.vez = 0; }
  get degrau() { return this.l[this.i]; }
  /** Diz se este quadro do ecrã é para saltar. */
  salto(t = 0) {
    // Num ecrã de 90, 120 ou 144 desenha-se só o preciso: mais quadros aquecem o telemóvel e acabam por o fazer abrandar.
    if (t) { if (this.tA) { this.rs.push(t - this.tA); if (this.rs.length >= 60) { const r = this.rs; this.rs = []; this.ref = ECRAS.find((e) => r.filter((x) => Math.abs(x - e) < e * 0.12).length > 21) ?? 16.67; } } this.tA = t; }
    const n = Math.max(1, Math.floor((16.9 * this.cad) / this.ref + 0.05)); return n > 1 && (this.vez = (this.vez + 1) % n) !== 0;
  }
  /** Modo leve, para gravar o ecrã: o gravador do telemóvel também usa a placa, por isso o jogo deixa-lhe metade. */
  poupa(on) { if (this.leve === on) return; this.leve = on; this.fecha.clear(); this.preso = 0; if (on) { this.antes = [this.i, this.cad]; this.cad = 2; this.#vai(Math.min(this.i, this.toque ? LEVE + 1 : 2)); } else { [this.i, this.cad] = this.antes ?? [this.i, 1]; this.#vai(this.i); } }
  /** Depois de mudar de cenário os primeiros quadros não contam. */
  descansa(n = 90) { this.salta = Math.max(this.salta, n); this.t.length = 0; this.mau = 0; }
  #vai(i) { this.i = i; this.bom = this.mau = 0; this.descansa(ASSENTA); this.poe(...this.l[i]); }
  #cadencia(n) { this.cad = n; this.bom = this.mau = 0; this.descansa(ASSENTA); }
  /** Um quadro que demorou `ms`. Decide com a média de uma janela sem os três piores: um soluço só não mexe em nada, e o ecrã a arredondar os tempos não engana. */
  passo(ms) {
    this.med += (ms - this.med) * 0.04; this.agora += ms / 1000; if (this.salta > 0) { this.salta--; return; } if (this.t.push(ms) < JANELA) return; const o = this.t.sort((a, b) => a - b).slice(0, JANELA - 3), m = o.reduce((a, b) => a + b) / o.length; this.t = [];
    const alvo = this.cad > 1 ? 33.4 : 16.7, folga = this.toque && this.cad === 1 ? 1.38 : 1.12, teto = this.leve ? Math.min(this.l.length - 1, this.toque ? LEVE + 1 : 2) : this.l.length - 1;
    // Descer um degrau e não ganhar nada: tenta outro; ao segundo falhanço o travão não é a placa, volta-se atrás e espera-se.
    if (this.de) { const [i, a] = this.de; if (m > a * 0.96 && m > alvo * folga) { if (++this.falhas > 1 || !this.i) { this.de = null; this.falhas = 0; this.preso = this.agora + (this.tranca = Math.min(300, this.tranca * 2)); this.#vai(i); return; } } else { this.de = null; this.falhas = 0; } }
    if (m > alvo * folga) {
      this.bom = 0; if (this.subiu) { const q = (this.quedas ??= new Map()), n = q.get(this.i) ?? 0; q.set(this.i, n + 1); this.fecha.set(this.i, this.agora + Math.min(960, 60 * 2 ** n)); this.subiu = 0; this.#vai(this.i - 1); return; } if (this.solto) { this.solto = 0; this.espera = Math.min(160, this.espera * 2); this.#cadencia(2); return; }
      if (++this.mau < 2) return; if (this.toque && this.cad === 1) return this.#cadencia(2); if (this.i && this.agora > this.preso) { this.de ??= [this.i, m]; this.#vai(this.i - (m > alvo * 1.7 && this.i > 1 ? 2 : 1)); } return;
    }
    this.mau = 0; this.bom++; if (this.ap && !this.leve && !this.subiu && !this.solto && this.bom === 4) this.ap.guarda(this.i, this.cad); if (this.bom > 3) this.subiu = this.solto = 0;
    if (this.bom >= 9 && this.i < teto && !(this.fecha.get(this.i + 1) > this.agora)) { this.#vai(this.i + 1); this.subiu = 1; } else if (this.cad > 1 && !this.leve && this.bom >= this.espera) { this.#cadencia(1); this.solto = 1; }
  }
}

/** Tetos por quadro: quando o tempo aperta, encolhem devagar as partículas novas, quem faz sombra, a frequência das sombras e quantas bestas podem nascer. Nada desaparece de repente. */
export class Tetos {
  constructor(jogo, N) { this.j = jogo; this.N = N; this.k = 1; this.base = { ermo: N.maxErmo, bestas: N.maxBestas }; this.vez = 0; this.sombras = 0; }
  /** `ms` é a média do quadro e `alvo` o que ele devia demorar. */
  passo(dt, ms, alvo) {
    const j = this.j, C = j.cena, ap = Math.max(0, Math.min(1, (ms / alvo - 1.15) / 1.1)), quer = 1 - ap * 0.62; this.k += (quer - this.k) * Math.min(1, dt * (quer < this.k ? 1.6 : 0.35)); const k = this.k, n = j.lente?.nivel ?? 1;
    C.efe.cota = Math.round([70, 120, 200, 320][n + 1] * k); C.sombraCada = Math.min(7, [5, 3, 2, 1][n + 1] + Math.round((1 - k) * 4)); this.N.maxErmo = Math.max(5, Math.round(this.base.ermo - (1 - k) * 6)); if ((this.vez += dt) < 0.3) return; this.vez = 0;
    const h = j.heroi.p, l = j.bestas.vivas.slice().sort((a, b) => Math.hypot(a.p.x - h.x, a.p.z - h.z) - Math.hypot(b.p.x - h.x, b.p.z - h.z)), max = Math.round([2, 4, 8, 14][n + 1] * k); this.sombras = Math.min(max, l.length); l.forEach((b, i) => { const on = i < max; if (b.f.fazSombra === on) return; b.f.fazSombra = on; b.f.no.traverse((m) => { if (m.isMesh) { m.userData.cs ??= m.castShadow; m.castShadow = on && m.userData.cs; } }); });
  }
}
