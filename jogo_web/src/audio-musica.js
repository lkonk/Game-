// audio-musica.js — a música, composta à medida que se joga: alaúde, cordas, coro, violoncelos e tambores que entram e saem conforme o perigo.
import { prende, escolhe } from './core.js';

const RE = 73.42, meio = (n) => RE * 2 ** (n / 12);
/** Cada ambiente tem compasso, acordes (meios-tons a partir de ré), escala e o peso de cada naipe. */
const MODOS = {
  menu: { bpm: 58, ac: [[0, 7, 15], [-4, 8, 12], [-2, 10, 14], [-5, 7, 14]], alaude: 0.8, cordas: 0.8, coro: 0.35 },
  cidade: { bpm: 84, ac: [[0, 7, 15], [3, 10, 15], [-2, 10, 14], [0, 7, 12], [-4, 8, 15], [3, 10, 19], [-2, 5, 14], [0, 7, 15]], alaude: 1, cordas: 0.35, danca: true },
  terra: { bpm: 60, ac: [[0, 7, 15], [-4, 8, 15], [3, 10, 19], [-2, 10, 14], [0, 7, 15], [-7, 5, 12], [-4, 8, 12], [-5, 7, 14]], alaude: 0.75, cordas: 0.6 },
  frio: { bpm: 52, ac: [[0, 7, 14], [-4, 7, 15], [0, 10, 14], [-5, 7, 12]], alaude: 0.4, cordas: 0.7, coro: 0.3, vidro: 0.8 },
  ardida: { bpm: 56, ac: [[0, 7, 13], [1, 8, 13], [0, 7, 12], [-2, 6, 13]], alaude: 0.35, cordas: 0.85, tambor: 0.25 },
  escuro: { bpm: 54, ac: [[0, 6, 15], [0, 7, 13], [-4, 6, 12], [-1, 6, 14]], alaude: 0.45, cordas: 0.8, vidro: 0.35 },
  noite: { bpm: 66, ac: [[0, 7, 15], [0, 7, 13], [-4, 8, 12], [-5, 7, 13]], alaude: 0.3, cordas: 0.8, tambor: 0.35, baixo: 0.3 },
  cripta: { bpm: 48, ac: [[0, 7, 13], [-1, 6, 14], [0, 6, 12], [1, 8, 13]], alaude: 0.2, cordas: 0.6, coro: 0.8, vidro: 0.5 },
  escola: { bpm: 66, ac: [[0, 7, 14], [2, 9, 16], [-2, 5, 12], [0, 7, 11], [3, 10, 15], [2, 7, 14]], alaude: 0.55, cordas: 0.45, coro: 0.35, vidro: 0.8 },
  coro: { bpm: 52, ac: [[0, 7, 12], [-1, 6, 11], [-4, 3, 12], [1, 8, 13]], cordas: 0.6, coro: 1, vidro: 0.5 },
  luta: { bpm: 112, ac: [[0, 7, 15], [0, 7, 15], [1, 8, 13], [-2, 10, 13]], cordas: 0.55, baixo: 1, tambor: 1 },
  senhor: { bpm: 126, ac: [[0, 7, 15], [1, 8, 13], [-4, 8, 12], [-5, 7, 13], [0, 7, 12], [6, 13, 18], [1, 8, 13], [-1, 6, 11]], cordas: 0.6, baixo: 1, tambor: 1.15, coro: 1 },
};
const ESCALA = [0, 2, 3, 5, 7, 8, 10], grau = (g) => ESCALA[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7);
const REGIAO = { portagem: 'cidade', neve: 'frio', serra: 'frio', brasa: 'ardida', lancas: 'ardida', breu: 'escuro', lumes: 'escuro', reis: 'escuro', paul: 'escuro', cripta: 'cripta', escola: 'escola', coro: 'coro' };
/** Motivos do alaúde: graus e durações em colcheias. Repetem-se com pequenas mudanças, para o ouvido os reconhecer. */
const MOTIVOS = [[[0, 2], [2, 1], [3, 1], [4, 4]], [[4, 1], [3, 1], [2, 2], [0, 4]], [[7, 3], [6, 1], [4, 2], [3, 2]], [[2, 1], [4, 1], [5, 2], [4, 1], [2, 1], [1, 2]], [[0, 1], [4, 1], [7, 2], [6, 2], [4, 2]]], DANCA = [[[0, 1], [2, 1], [4, 1], [5, 1], [4, 2], [2, 2]], [[7, 1], [6, 1], [4, 1], [2, 1], [3, 2], [4, 2]], [[4, 2], [5, 1], [4, 1], [2, 1], [1, 1], [0, 2]]];

export class Musica {
  constructor(som) { const c = (this.c = som.c); this.som = som; this.modo = 'menu'; this.passo8 = 0; this.prox = c.currentTime + 0.4; this.ten = 0; this.mot = null; this.fila = []; this.cala = 0;
    const g = (v) => { const q = c.createGain(); q.gain.value = v; q.connect(som.mus); return q; }; this.n = { alaude: g(0), cordas: g(0), coro: g(0), baixo: g(0), tambor: g(0), vidro: g(0) }; for (const k of ['alaude', 'coro', 'vidro']) { const e = c.createGain(); e.gain.value = k === 'coro' ? 0.8 : 0.45; this.n[k].connect(e).connect(som.eco); } this.corda = this.#dedilha(110); }
  /** Uma corda dedilhada por síntese física: ruído que dá voltas numa linha de atraso e perde brilho em cada volta. */
  #dedilha(f) { const c = this.c, n = c.sampleRate, b = c.createBuffer(1, n * 2.4, n), d = b.getChannelData(0), P = Math.round(n / f); let ant = 0; for (let i = 0; i < P; i++) { const r = Math.random() * 2 - 1; ant = ant * 0.45 + r * 0.55; d[i] = ant; } for (let i = P; i < d.length; i++) d[i] = (d[i - P] * 0.5 + d[i - P + (i > P ? -1 : 0)] * 0.5) * 0.9965; let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] = (d[i] / m) * Math.min(1, (d.length - i) / 4000); return b; }
  #nota(b, f, base, t, v, dest) { const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; s.playbackRate.value = f / base; g.gain.value = v; s.connect(g).connect(dest); s.start(t); }
  /** Cordas: três serras desafinadas por nota, abafadas, com entrada lenta. */
  #cordas(fs, t, d, brilho) { const c = this.c, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = brilho; f.Q.value = 0.3; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.055, t + d * 0.35); g.gain.setValueAtTime(0.055, t + d * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + d * 1.3); f.connect(g).connect(this.n.cordas); for (const q of fs) for (const e of [-4, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; o.detune.value = e; o.connect(f); o.start(t); o.stop(t + d * 1.32); } }
  /** Coro: serras com vibrato por três formantes de "a" fechado. */
  #coro(fs, t, d, v) { const c = this.c, g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.5, d * 0.3)); g.gain.setValueAtTime(v, t + d * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + d * 1.15); g.connect(this.n.coro); const F = [[520, 7, 1], [980, 9, 0.5], [2500, 11, 0.18]].map(([f, q, a]) => { const b = c.createBiquadFilter(), h = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; h.gain.value = a; b.connect(h).connect(g); return b; }), l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.1; lg.gain.value = 9; l.connect(lg); l.start(t); l.stop(t + d * 1.2); for (const q of fs) for (const e of [-9, 8]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; o.detune.value = e; lg.connect(o.detune); for (const b of F) o.connect(b); o.start(t); o.stop(t + d * 1.2); } }
  #cello(f, t, d, v) { const c = this.c, o = c.createOscillator(), o2 = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.004; b.type = 'lowpass'; b.Q.value = 1.4; b.frequency.setValueAtTime(1400, t); b.frequency.exponentialRampToValueAtTime(260, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.018); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(b); o2.connect(b); b.connect(g).connect(this.n.baixo); for (const q of [o, o2]) { q.start(t); q.stop(t + d); } }
  #tambor(t, f, v, d = 0.4) { const c = this.c, o = c.createOscillator(), g = c.createGain(), s = c.createBufferSource(), b = c.createBiquadFilter(), h = c.createGain(); o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(this.n.tambor); o.start(t); o.stop(t + d); s.buffer = this.som.br; b.type = 'bandpass'; b.frequency.value = f * 9; b.Q.value = 0.8; h.gain.setValueAtTime(v * 0.5, t); h.gain.exponentialRampToValueAtTime(0.0001, t + 0.06); s.connect(b).connect(h).connect(this.n.tambor); s.start(t, Math.random()); s.stop(t + 0.07); }
  #vidro(f, t, v) { const c = this.c; for (const [m, a, d] of [[1, 1, 2.6], [2.76, 0.4, 1.2], [5.4, 0.16, 0.5]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * a, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(this.n.vidro); o.start(t); o.stop(t + d); } }

  /** Escolhe o ambiente: o perigo manda, depois a hora e só então a região. */
  #qual(j) { const P = j.p, h = j.heroi, viva = j.bestas.vivas.filter((b) => (b.alvo === 'heroi' || b.zanga > 0) && Math.hypot(b.p.x - h.p.x, b.p.z - h.p.z) < 17); this.ten += (prende(viva.length / 4, 0, 1) - this.ten) * 0.2; if (P.fase === 'menu' || P.fase === 'livro' || P.fase === 'fim') return 'menu'; if (j.ermo.chefe || j.vigilia.chefe?.hp > 0) return 'senhor'; if (viva.length) this.quente = this.c.currentTime + 5; if ((this.quente ?? 0) > this.c.currentTime) return 'luta'; if (P.fase === 'noite') return 'noite'; return REGIAO[j.cena.reg] ?? 'terra'; }
  passo(j) {
    const c = this.c, t = c.currentTime; if (this.prox < t - 1) this.prox = t + 0.05; while (this.prox < t + 0.28) {
      const M0 = MODOS[this.modo]; if (this.passo8 % 8 === 0 || ((this.modo === 'luta' || this.modo === 'senhor') !== (this.alvoLuta ?? false) && this.passo8 % 2 === 0)) { const q = this.#qual(j); this.alvoLuta = q === 'luta' || q === 'senhor'; if (q !== this.modo) { const entra = (q === 'luta' && this.modo !== 'senhor') || q === 'senhor'; this.modo = q; this.passo8 = 0; this.mot = null; if (entra) { this.#tambor(this.prox, 46, 0.9, 0.9); this.#coro([meio(0), meio(12)], this.prox, 1.6, q === 'senhor' ? 0.1 : 0.0002); } } }
      const M = MODOS[this.modo] ?? M0; for (const k in this.n) this.n[k].gain.setTargetAtTime((M[k] ?? 0) * (k === 'tambor' && this.modo === 'luta' ? 0.55 + this.ten * 0.45 : 1), t, k === 'tambor' || k === 'baixo' ? 0.25 : 0.9); this.#colcheia(M, this.prox, 30 / M.bpm); this.prox += 30 / M.bpm; this.passo8++;
    }
  }
  #colcheia(M, t, d) {
    const i = this.passo8, k = i % 8, comp = (i / 8) | 0, A = M.ac[comp % M.ac.length]; if (k === 0) { if (M.cordas) this.#cordas(A.map((n) => meio(n)).concat(M.bpm > 90 ? [] : [meio(A[2] + 12)]), t, d * 8, M.bpm > 90 ? 900 : 620); if (M.coro && (M.bpm > 90 || comp % 2 === 0)) this.#coro([meio(A[0] + 12), meio(A[1] + 12), meio(A[2] + 12)], t, d * 8, 0.075); }
    // Alaúde: um motivo de cada vez, com silêncio pelo meio; na cidade dança-se.
    if (M.alaude) { if (!this.fila.length && k === 0 && (M.danca || Math.random() < 0.62)) { const l = M.danca ? DANCA : MOTIVOS; if (!this.mot || Math.random() < 0.3) this.mot = escolhe(l); let s = i; this.fila = this.mot.map(([g, n]) => { const q = { i: s, g: g + (Math.random() < 0.15 ? escolhe([-1, 1]) : 0) }; s += n; return q; }); } while (this.fila.length && this.fila[0].i <= i) { const q = this.fila.shift(); this.#nota(this.corda, meio(grau(q.g) + 24), 110, t + Math.random() * 0.012, 0.2, this.n.alaude); } if (k % (M.danca ? 2 : 4) === 0) this.#nota(this.corda, meio(A[(k / 2) % 3 | 0] + (k ? 12 : 0)), 110, t, k ? 0.1 : 0.17, this.n.alaude); } else this.fila.length = 0;
    if (M.vidro && Math.random() < 0.13) this.#vidro(meio(escolhe(A) + escolhe([36, 48])), t, 0.03);
    // Violoncelos em colcheias e tambores: é isto que puxa pela luta.
    if (M.baixo) { if (M.bpm > 90) { const f = meio(A[0] - (A[0] > 2 ? 12 : 0) + [0, 0, 12, 0, 7, 0, 3, 1][k] * 1); this.#cello(f, t, d * 0.9, k % 2 ? 0.1 : 0.15); } else if (k === 0 || k === 3) this.#cello(meio(A[0]), t, d * 2.4, 0.1); }
    if (M.tambor) { const forte = this.modo === 'senhor'; if (M.bpm > 90) { const v = [1, 0, 0.35, 0.7, 0, 0.45, 0.8, forte ? 0.5 : 0][k]; if (v) this.#tambor(t, k === 0 || k === 6 ? 47 : 74, v * 0.55, 0.42); if (forte) this.#tambor(t + d / 2, 132, 0.1, 0.12); if (comp % 4 === 3 && k > 4) this.#tambor(t + d / 2, 88, 0.34, 0.25); } else if (k === 0 || (k === 5 && comp % 2)) this.#tambor(t, 48, 0.5, 0.8); }
  }
}
