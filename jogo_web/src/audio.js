// audio.js — todo o som é sintetizado na Web Audio API; só ouve o EventBus.
import { Fase, limitar } from './core.js';

export class Audio {
  constructor(jogo) { this.jogo = jogo; this.ctx = null; this.mudo = false; this.batida = 0; this.sinoT = 0; this.#ligar(); }
  /** Tem de ser chamado a partir de um toque ou clique. */
  iniciar() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = self.AudioContext ?? self.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.saida = c.createGain(); this.saida.gain.value = this.mudo ? 0 : 0.8;
    const lim = c.createDynamicsCompressor(); this.saida.connect(lim).connect(c.destination);
    const b = this.ruido = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const cont = (tipo, freq, q, vol) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(this.saida); s.start(); return { f, g }; };
    this.vento = cont('bandpass', 380, 1.6, 0.12); this.fogo = cont('lowpass', 260, 0.5, 0);
    // Bordão grave: duas quintas desafinadas que abrem com a tensão.
    this.bordao = c.createGain(); this.bordao.gain.value = 0; this.filtro = c.createBiquadFilter(); this.filtro.type = 'lowpass'; this.filtro.frequency.value = 180; this.bordao.connect(this.filtro).connect(this.saida);
    for (const [f, t] of [[55, 'sawtooth'], [55.4, 'sawtooth'], [82.4, 'triangle'], [110.6, 'sine']]) { const o = c.createOscillator(); o.type = t; o.frequency.value = f; const g = c.createGain(); g.gain.value = 0.25; o.connect(g).connect(this.bordao); o.start(); }
  }
  silenciar() { this.mudo = !this.mudo; if (this.ctx) this.saida.gain.setTargetAtTime(this.mudo ? 0 : 0.8, this.ctx.currentTime, 0.05); return this.mudo; }
  pausar(sim) { if (this.ctx) sim ? this.ctx.suspend() : this.ctx.resume(); }

  #vol(p) { if (!p) return 1; const v = this.jogo.vigia.p; return limitar(1.15 - Math.hypot(p.x - v.x, p.z - v.z) / 30, 0.08, 1); }
  #sopro(dur, f0, f1, vol, tipo = 'bandpass', q = 1.2, atraso = 0) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + atraso, s = c.createBufferSource(); s.buffer = this.ruido; const f = c.createBiquadFilter(); f.type = tipo; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.saida); s.start(t, Math.random() * 2); s.stop(t + dur + 0.02);
  }
  #tom(f0, f1, dur, vol, tipo = 'sine', atraso = 0, ataque = 0.008) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + atraso, o = c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(this.saida); o.start(t); o.stop(t + dur + 0.02);
  }
  #sino(f, vol, atraso = 0) { for (const [m, a, d] of [[0.5, 0.5, 3.4], [1, 1, 2.6], [1.19, 0.5, 1.8], [1.5, 0.3, 1.4], [2.01, 0.45, 1.1], [2.74, 0.2, 0.7]]) this.#tom(f * m, f * m, d, vol * a, 'sine', atraso); }
  #rosnar(v, grave = 1) { this.#tom(130 / grave, 60 / grave, 0.5, 0.16 * v, 'sawtooth', 0, 0.06); this.#sopro(0.5, 500, 220, 0.16 * v, 'bandpass', 3); }

  #ligar() {
    const on = (s, f) => this.jogo.bus.on(s, (d) => { if (this.ctx && !this.mudo) f(d); });
    on('passo', ({ p }) => this.#sopro(0.09, p.y > 3 ? 900 : 420, 160, 0.09, 'lowpass')); on('aterrou', () => { this.#sopro(0.18, 300, 80, 0.3, 'lowpass'); });
    on('golpe', ({ forte }) => this.#sopro(forte ? 0.32 : 0.22, 700, forte ? 2600 : 3200, forte ? 0.34 : 0.24)); on('esquiva', () => this.#sopro(0.26, 1100, 300, 0.2));
    on('inimigo_ferido', ({ e }) => { this.#sopro(0.12, 1800, 300, 0.4 * this.#vol(e.p), 'lowpass'); this.#tom(190, 70, 0.14, 0.3 * this.#vol(e.p), 'triangle'); });
    on('inimigo_morto', ({ e }) => { this.#sopro(0.2, 1500, 200, 0.4 * this.#vol(e.p), 'lowpass'); this.#rosnar(this.#vol(e.p) * 1.2, 0.7); });
    on('inimigo_prepara', ({ e }) => this.#rosnar(this.#vol(e.p) * 0.7, e.cfg.firme ? 1.7 : 1));
    on('vigia_ferido', () => { this.#tom(150, 48, 0.28, 0.5, 'triangle'); this.#sopro(0.16, 900, 200, 0.4, 'lowpass'); }); on('vigia_morto', () => { this.#tom(110, 32, 1.8, 0.5, 'sawtooth'); });
    on('portao_ferido', () => { const v = this.#vol({ x: 0, z: 1 }); this.#tom(92, 38, 0.35, 0.6 * v, 'triangle'); this.#sopro(0.25, 500, 90, 0.5 * v, 'lowpass'); });
    on('portao_destruido', () => { this.#sopro(1.2, 1400, 60, 0.9, 'lowpass'); this.#tom(70, 26, 1, 0.7, 'triangle'); });
    on('portao_movido', () => { for (let i = 0; i < 7; i++) this.#tom(140 + Math.random() * 60, 95, 0.12, 0.12, 'sawtooth', i * 0.13); this.#sopro(1, 260, 420, 0.22, 'bandpass', 6); });
    on('portao_reparado', () => { for (let i = 0; i < 3; i++) { this.#tom(320, 130, 0.09, 0.35, 'triangle', i * 0.17); this.#sopro(0.06, 2200, 700, 0.25, 'bandpass', 1, i * 0.17); } });
    on('braseiro_alimentado', ({ acendeu }) => this.#sopro(acendeu ? 0.8 : 0.4, 300, acendeu ? 1500 : 800, 0.38, 'lowpass')); on('braseiro_apagou', () => { this.#sopro(1, 3800, 700, 0.2, 'highpass'); this.#tom(220, 104, 0.9, 0.12); });
    on('verteu', () => { this.#sopro(1.1, 2600, 160, 0.75, 'lowpass'); this.#sopro(1.6, 5000, 1800, 0.16, 'highpass', 1, 0.3); });
    on('lenha', () => { for (let i = 0; i < 3; i++) this.#tom(240 + Math.random() * 120, 120, 0.07, 0.22, 'triangle', i * 0.07); }); on('negado', () => this.#tom(120, 90, 0.12, 0.16, 'square'));
    on('chama_avivada', () => { this.#sopro(0.7, 300, 1200, 0.35, 'lowpass'); this.#tom(330, 440, 0.6, 0.1); }); on('chama_ferida', () => { this.#tom(80, 40, 0.4, 0.5); this.#sopro(0.4, 700, 150, 0.4, 'lowpass'); });
    on('observou', () => this.#tom(587, 587, 0.7, 0.07)); on('grupo_chegou', () => { for (let i = 0; i < 3; i++) { this.#tom(150, 70, 0.12, 0.45, 'triangle', i * 0.24); this.#sopro(0.08, 700, 200, 0.3, 'lowpass', 1, i * 0.24); } });
    on('revelou', () => { this.#tom(500, 90, 1.1, 0.24, 'sawtooth'); this.#tom(530, 84, 1.1, 0.2, 'sawtooth'); }); on('acolhidos', () => [294, 370, 440, 587].forEach((f, i) => this.#tom(f, f, 1.1, 0.1, 'triangle', i * 0.12, 0.03)));
    on('hora', ({ hora }) => { for (let i = 0; i <= Math.min(hora, 2); i++) this.#sino(220, 0.17, i * 1.1); });
    on('aviso', ({ alarme }) => { const t = this.ctx.currentTime; if (!alarme || t < this.sinoT) return; this.sinoT = t + 3; for (let i = 0; i < 4; i++) this.#sino(415, 0.09, i * 0.24); });
    on('fim', ({ fase }) => { if (fase === Fase.VITORIA) [147, 220, 294, 370, 440].forEach((f, i) => { this.#tom(f, f, 5, 0.12, 'triangle', i * 0.35, 0.4); this.#sino(f * 2, 0.04, i * 0.35); }); else [98, 104, 146].forEach((f) => this.#tom(f, f * 0.94, 4, 0.16, 'sawtooth', 0, 0.8)); });
  }
  tick(dt) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const { mundo: w, vigia: v, inimigos, estado } = this.jogo, t = c.currentTime;
    this.vento.g.gain.setTargetAtTime(v.naMuralha ? 0.2 : 0.09, t, 0.5); this.vento.f.frequency.setTargetAtTime(380 + Math.sin(t * 0.4) * 130 + Math.sin(t * 1.3) * 60, t, 0.3);
    let perto = Math.max(0, 1 - Math.hypot(v.p.x, v.p.z + 17) / 11) * w.chama.fracao; for (const b of w.braseiros) if (b.aceso) perto = Math.max(perto, 1 - Math.hypot(b.x - v.p.x, b.y - v.p.y, b.z - v.p.z) / 9);
    this.fogo.g.gain.setTargetAtTime(perto * 0.4, t, 0.15); if (Math.random() < dt * 9 * perto) this.#sopro(0.03, 3000 + Math.random() * 2500, 1200, 0.22 * perto);
    const tensao = estado.fase === Fase.VIGIA ? limitar(inimigos.vivos.length / 7, 0.15, 1) : 0.08; this.bordao.gain.setTargetAtTime(0.05 + tensao * 0.11, t, 1.2); this.filtro.frequency.setTargetAtTime(140 + tensao * 420, t, 1.2);
    // Coração quando a vida está baixa.
    this.batida -= dt; if (estado.aJogar && v.vida.viva && v.vida.fracao < 0.35 && this.batida <= 0) { this.batida = 0.9; this.#tom(62, 40, 0.16, 0.5); this.#tom(56, 36, 0.16, 0.36, 'sine', 0.2); }
  }
}
