// audio.js — som gerado na Web Audio API: ambiente do paul, efeitos e um alaúde lento que cede lugar ao tambor.
import { prende, sorte, escolhe } from './core.js';

const ESCALA = [73.4, 87.3, 98, 110, 116.5, 146.8, 174.6, 196, 220, 233.1, 293.7];
export class Som {
  constructor(jogo) { this.j = jogo; this.c = null; this.mudo = false; this.nota = 2; this.tempo = 0; this.bat = 0; this.sino = 0; this.passoN = 3; }
  /** Só pode arrancar dentro de um toque ou clique. */
  liga() {
    if (this.c) return void this.c.resume(); const A = self.AudioContext ?? self.webkitAudioContext; if (!A) return; const c = (this.c = new A()), n = c.sampleRate; this.g = c.createGain(); this.g.gain.value = this.mudo ? 0 : 0.85; const l = c.createDynamicsCompressor(); this.g.connect(l).connect(c.destination);
    this.br = c.createBuffer(1, n * 3, n); const d = this.br.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Eco de pedra: resposta impulsional de ruído a decair.
    const ir = c.createBuffer(2, n * 1.8, n); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * (1 - i / e.length) ** 3; } const cv = c.createConvolver(); cv.buffer = ir; this.eco = c.createGain(); this.eco.gain.value = 0.35; this.eco.connect(cv).connect(this.g);
    const leito = (t, f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.br; s.loop = true; b.type = t; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(this.g); s.start(0, Math.random() * 2); return { b, g }; };
    this.vento = leito('bandpass', 300, 1.2); this.agua = leito('bandpass', 700, 0.7); this.fogo = leito('lowpass', 240, 0.4); this.chuva = leito('highpass', 3200, 0.3); this.baixo = c.createGain(); this.baixo.gain.value = 0; const f = (this.bf = c.createBiquadFilter()); f.type = 'lowpass'; f.frequency.value = 160; this.baixo.connect(f).connect(this.g); for (const h of [36.7, 55.1, 73.7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; const g = c.createGain(); g.gain.value = 0.3; o.connect(g).connect(this.baixo); o.start(); }
  }
  cala() { this.mudo = !this.mudo; if (this.c) this.g.gain.setTargetAtTime(this.mudo ? 0 : 0.85, this.c.currentTime, 0.05); return this.mudo; }
  suspende(s) { if (this.c) s ? this.c.suspend() : this.c.resume(); }
  #env(v, dur, t, at = 0.006) { const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(this.g); if (this.molha) g.connect(this.eco); return g; }
  r(dur, a, b, v, tipo = 'bandpass', q = 1, quando = 0) { const c = this.c, t = c.currentTime + quando, s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = this.br; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + dur); s.connect(f).connect(this.#env(v, dur, t, Math.min(0.03, dur * 0.2))); s.start(t, Math.random() * 2); s.stop(t + dur); }
  o(a, b, dur, v, tipo = 'sine', quando = 0, at = 0.006) { const c = this.c, t = c.currentTime + quando, s = c.createOscillator(); s.type = tipo; s.frequency.setValueAtTime(a, t); s.frequency.exponentialRampToValueAtTime(b, t + dur); s.connect(this.#env(v, dur, t, at)); s.start(t); s.stop(t + dur); }
  /** Gorgolejo: oscilador modulado por outro, como ar a sair de água. */
  gorgo(v, base = 90, dur = 0.6) { const c = this.c, t = c.currentTime, s = c.createOscillator(), m = c.createOscillator(), k = c.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(base, t); s.frequency.linearRampToValueAtTime(base * 0.6, t + dur); m.frequency.value = sorte(17, 27); k.gain.value = base * 0.5; m.connect(k).connect(s.frequency); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; s.connect(f).connect(this.#env(v, dur, t, 0.07)); s.start(t); m.start(t); s.stop(t + dur); m.stop(t + dur); }
  badala(f, v, q = 0) { for (const [m, a, d] of [[0.5, 0.6, 3.6], [1, 1, 2.8], [1.2, 0.5, 2], [1.51, 0.35, 1.5], [2.03, 0.4, 1], [2.9, 0.2, 0.5]]) this.o(f * m, f * m, d, v * a, 'sine', q); }
  corda(f, v, q = 0) { this.o(f, f * 0.998, 1.6, v, 'triangle', q); this.o(f * 2.003, f * 2, 0.7, v * 0.35, 'sawtooth', q); this.r(0.03, 2500, 900, v * 0.7, 'bandpass', 1, q); }
  perto(p) { const h = this.j.heroi.p; return p ? prende(1.15 - Math.hypot(p.x - h.x, p.z - h.z) / 32, 0.06, 1) : 1; }

  /** Recebe os mesmos sinais que o HUD e as partículas. */
  ouve(n, d) {
    if (!this.c || this.mudo || this.c.state !== 'running') return; const v = this.perto(d.p); this.molha = d.p ? Math.abs(d.p.z) < 6 || v < 0.6 : false;
    switch (n) {
      case 'passo': this.r(0.07, [380, 850, 500][d.pedra], 180, 0.11, d.pedra === 1 ? 'bandpass' : 'lowpass'); break; case 'queda': this.r(0.2, 300, 80, 0.4, 'lowpass'); break;
      case 'trote': for (const q of [0, 0.09]) { this.r(0.06, d.pedra ? 1500 : 420, 260, (0.13 + d.v * 0.012) * v, d.pedra ? 'bandpass' : 'lowpass', 1.6, q); this.o(d.pedra ? 190 : 95, 60, 0.06, 0.16 * v, 'triangle', q); } break; case 'monta': this.r(0.18, 700, 260, 0.3, 'lowpass'); this.r(0.3, 1900, 900, 0.1, 'bandpass', 1, 0.15); break; case 'carga': this.o(620, 380, 0.5, 0.12 * v, 'sawtooth', 0, 0.05); this.r(0.4, 1600, 700, 0.18); break; case 'relincho': for (let i = 0; i < 7; i++) this.o(980 - i * 85, 860 - i * 80, 0.12, 0.12 * v, 'sawtooth', i * 0.085, 0.02); this.r(0.6, 2600, 900, 0.1 * v, 'bandpass', 2); break;
      case 'corte': this.r(d.n === 2 ? 0.34 : 0.24, 500, d.n === 2 ? 1900 : 2700, 0.3, 'bandpass', 1.4); break; case 'impulso': this.r(0.18, 900, 250, 0.25); break; case 'esquiva': this.r(0.24, 1200, 300, 0.18); break;
      case 'acerto': if (d.tipo === 'empurrao') { this.o(130, 48, 0.2, 0.6, 'triangle'); this.r(0.12, 700, 150, 0.45, 'lowpass'); } else { this.r(0.1, 2100, 350, 0.42 * v, 'lowpass'); this.o(210, 80, 0.12, 0.3 * v, 'triangle'); if (d.luz) this.r(0.4, 5200, 2600, 0.12 * v, 'highpass'); } break;
      case 'morre': this.gorgo(0.3 * v, d.b.c.h > 2 ? 58 : 100, 0.9); if (d.b.t === 'barqueiro') this.badala(98, 0.4); break; case 'ameaca': this.gorgo(0.17 * v, d.b.c.h > 2 ? 52 : sorte(80, 125), 0.45); break;
      case 'salpico': this.r(d.forte ? 0.8 : 0.45, 1500, 300, (d.forte ? 0.6 : 0.26) * v, 'lowpass'); this.r(0.5, 3500, 1400, 0.12 * v, 'highpass', 1, 0.08); break; case 'estrondo': this.o(74, 27, 0.7, 0.9 * v, 'triangle'); this.r(0.6, 600, 60, 0.7 * v, 'lowpass'); break;
      case 'ferida': this.o(160, 50, 0.25, 0.5, 'triangle'); this.r(0.16, 1000, 200, 0.4, 'lowpass'); break; case 'badalada': this.badala(311, 0.22 * v); break;
      case 'fogo': this.r(d.novo ? 0.9 : 0.45, 260, d.novo ? 1700 : 900, 0.42, 'lowpass'); break; case 'apagou': this.r(1.1, 4200, 900, 0.2, 'highpass'); this.o(233, 110, 0.9, 0.1); break; case 'turfa': for (let i = 0; i < 3; i++) this.r(0.08, 420, 160, 0.4, 'lowpass', 1, i * 0.09); break; case 'nao': this.o(110, 98, 0.12, 0.16, 'square'); break;
      case 'gradeSobe': this.molha = true; for (let i = 0; i < 13; i++) { this.o(sorte(240, 330), 150, 0.06, 0.12, 'square', i * 0.24); this.r(0.05, 2600, 1200, 0.12, 'bandpass', 3, i * 0.24); } break; case 'gradeCai': this.r(0.35, 2400, 900, 0.3, 'bandpass', 3); break; case 'gradeBate': this.molha = true; this.o(88, 34, 0.5, 0.9 , 'triangle'); this.r(0.4, 1500, 120, 0.7, 'lowpass'); this.o(640, 610, 0.5, 0.07, 'square'); break;
      case 'gradeFerida': { const q = this.perto({ x: 0, z: 0 }); this.o(105, 45, 0.3, 0.5 * q, 'triangle'); this.o(470, 440, 0.3, 0.07 * q, 'square'); this.r(0.2, 900, 200, 0.4 * q, 'lowpass'); break; } case 'gradeRompe': this.molha = true; this.r(1.4, 2200, 60, 0.9, 'lowpass'); this.o(64, 25, 1, 0.8, 'triangle'); break;
      case 'trompa': this.molha = true; for (const [f, q, t] of d.nao ? [[147, 0, 0.5], [110, 0.5, 1.1]] : [[110, 0, 0.6], [165, 0.55, 1.5]]) { this.o(f, f * 1.01, t, 0.3, 'sawtooth', q, 0.09); this.o(f * 2, f * 2.01, t, 0.1, 'triangle', q, 0.12); } break;
      case 'marco': for (let i = 0; i < 3; i++) this.badala(523, 0.05, i * 0.5); break; case 'observa': this.corda(293.7, 0.12); break; case 'entrou': [146.8, 220, 293.7, 349.2].forEach((f, i) => this.corda(f, 0.17, i * 0.13)); break; case 'cura': [220, 293.7].forEach((f, i) => this.corda(f, 0.13, i * 0.15)); break;
      case 'perdeu': this.o(520, 170, 0.6, 0.2 * v, 'sawtooth', 0, 0.03); this.r(0.4, 1200, 300, 0.25 * v); break; case 'abrigo': this.o(440, 130, 0.8, 0.22, 'sawtooth', 0, 0.03); this.r(0.6, 600, 90, 0.6, 'lowpass'); break; case 'traicao': this.o(415, 70, 1.4, 0.25, 'sawtooth'); this.o(440, 66, 1.4, 0.2, 'sawtooth'); break;
      case 'virote': this.r(0.12, 3000, 700, 0.25 * v); this.o(180, 90, 0.08, 0.2 * v, 'square'); break; case 'aviso': if (d.mau && this.c.currentTime > this.sino) { this.sino = this.c.currentTime + 4; this.molha = true; for (let i = 0; i < 4; i++) this.badala(392, 0.1, i * 0.26); } break;
      case 'noite': this.molha = true; this.badala(98, 0.35); this.badala(98, 0.25, 1.8); break; case 'chefe': this.molha = true; for (let i = 0; i < 3; i++) this.badala(73.4, 0.5, i * 1.5); this.gorgo(0.5, 40, 2.6); break;
      case 'livro': case 'vitoria': this.molha = true; [146.8, 174.6, 220, 293.7, 349.2, 440].forEach((f, i) => { this.corda(f, 0.18, i * 0.24); if (n === 'vitoria') this.o(f, f, 4, 0.08, 'triangle', i * 0.24, 0.5); }); break; case 'derrota': [73.4, 77.8, 110].forEach((f) => this.o(f, f * 0.93, 4, 0.2, 'sawtooth', 0, 0.8)); break;
    }
  }
  passo(dt) {
    const c = this.c; if (!c || c.state !== 'running') return; const { heroi: h, p: P, cena } = this.j, t = c.currentTime, w = (x, v, k = 0.4) => x.setTargetAtTime(v, t, k); this.molha = false;
    w(this.vento.g.gain, h.noAlto ? 0.24 : 0.12); w(this.vento.b.frequency, 300 + Math.sin(t * 0.37) * 110 + Math.sin(t * 1.1) * 45); w(this.agua.g.gain, h.p.z > 1 ? 0.05 + 0.03 * Math.sin(t * 0.9) : 0.015); w(this.chuva.g.gain, cena.pal.chuva * 0.12);
    let q = 0; cena.fogos.forEach((f) => { if (f.k > 0.05) q = Math.max(q, 1 - Math.hypot(f.ch.position.x - h.p.x, f.ch.position.y - h.p.y, f.ch.position.z - h.p.z) / 8); }); w(this.fogo.g.gain, q * 0.45, 0.15); if (Math.random() < dt * 10 * q) this.r(0.025, sorte(2500, 5500), 1200, 0.2 * q);
    const n = this.j.bestas.vivas.filter((b) => Math.hypot(b.p.x - h.p.x, b.p.z - h.p.z) < 14).length, ten = P.fase === 'noite' ? prende(n / 4, 0, 1) : 0; w(this.baixo.gain, P.fase === 'noite' ? 0.05 + ten * 0.09 : 0.03, 1); w(this.bf.frequency, 130 + ten * 330, 1);
    if (Math.random() < dt * 0.35) { const f = sorte(190, 260); for (let i = 0; i < 3; i++) this.o(f, f * 1.25, 0.07, 0.016, 'square', i * 0.11); } // rãs ao longe
    if ((this.tempo -= dt) <= 0) { const luta = ten > 0.3; this.tempo = luta ? 0.42 : sorte(0.7, 1.9); if (luta) { this.bat = (this.bat + 1) % 8; if ([0, 3, 4, 6].includes(this.bat)) { this.o(this.bat ? 78 : 62, 36, 0.24, 0.42, 'sine'); this.r(0.05, 500, 150, 0.16, 'lowpass'); } } else if (P.fase !== 'fim') { this.nota = prende(this.nota + escolhe([-2, -1, -1, 1, 1, 2]), 0, ESCALA.length - 1); this.molha = true; this.corda(ESCALA[this.nota], 0.07); } }
    if (P.fase === 'noite' && h.hp > 0 && h.hp < h.max * 0.3 && (this.cor = (this.cor ?? 0) - dt) <= 0) { this.cor = 0.95; this.o(60, 38, 0.15, 0.5); this.o(54, 34, 0.15, 0.35, 'sine', 0.21); }
  }
}
