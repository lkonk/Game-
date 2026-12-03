// Efeitos sonoros sintetizados (mesmos timbres do Curto 5 em 2D), renderizados offline para o MP4.
import { M, DUR } from './timing.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const TICKS = (t0, v) => Array.from({ length: 9 }, (_, i) => [t0 + i * .25, 'tick', v * (.7 + i * .05)]);
const TYPE4 = Array.from({ length: 4 }, (_, i) => [M.iodoW + .1 + i * .2, 'tick', .32]);
export const CUES = [
  [0.00, 'bed', .07, { dur: DUR }], [0.00, 'geiger', .05, { dur: M.L5, rate: .7 }], [M.L5, 'geiger', .07, { dur: M.L8 - M.L5, rate: 1.4 }], [M.L8, 'geiger', .05, { dur: M.L13 - M.L8, rate: 1 }], [M.L14, 'geiger', .04, { dur: DUR - M.L14, rate: .7 }],
  [0.00, 'hit', .22], [0.02, 'drone', .1, { dur: 4 }],
  [M.expl + .22, 'boom', .48], [M.expl + .25, 'rumble', .3, { dur: 1.4 }], [M.expl + .1, 'riser', .2, { dur: .12 }],
  [M.L2 + .7, 'tick', .3], [M.crash, 'boom', .46], [M.crash, 'rumble', .3, { dur: 1.6 }], [M.crash + .05, 'clang', .14, { seed: 2 }], [M.crash + .3, 'clang', .1, { seed: 5 }],
  [M.blue - .5, 'riser', .3, { dur: .5 }], [M.blue, 'zap', .3],
  [M.L3 - .18, 'whoosh', .5, { dur: .42, f0: 500, f1: 3600, p0: -.8, p1: .8 }], [M.L3 + .1, 'fire', .25, { dur: 1.2 }], [M.rad, 'scan', .2],
  [M.nada - .15, 'whoosh', .35, { dur: .35, f0: 2600, f1: 600, p0: .4, p1: -.4 }], [M.nada + .1, 'static', .16, { dur: .9 }], [M.nada + 1.6, 'buzz', .2],
  [M.L4 - .15, 'whoosh', .3, { dur: .5, f0: 2600, f1: 600, p0: .4, p1: -.4 }], [M.kids, 'pop', .18],
  [M.L5 - .18, 'whoosh', .48, { dur: .42, f0: 600, f1: 3800, p0: .8, p1: -.8 }], [M.metal - .1, 'whoosh', .3, { dur: .35, f0: 3000, f1: 500, p0: 0, p1: 0 }], [M.metal, 'beep', .14],
  [M.L6, 'hit', .26], [M.a1, 'pop', .28], [M.b1 - .15, 'whoosh', .35, { dur: .35, f0: 600, f1: 3000, p0: -.6, p1: .6 }], [M.b1, 'pop', .28], ...TICKS(M.t1, .22),
  [M.L7, 'buzz', .22], [M.L7 + .1, 'chime', .22], [M.L7 + .9, 'thud', .4], [M.lave, 'water', .2, { dur: M.L8 - M.lave - .4 }],
  [M.L8 - .18, 'whoosh', .5, { dur: .42, f0: 500, f1: 3600, p0: -.8, p1: .8 }], [M.sil + .3, 'rumble', .2, { dur: 2.5 }], [M.mil, 'hit', .3], [M.mil + .9, 'pop', .26],
  [M.L9 - .15, 'whoosh', .45, { dur: .38, f0: 600, f1: 3800, p0: .8, p1: -.8 }], [M.L9, 'static', .08, { dur: 5.4 }], [M.tres, 'boom', .32], [M.tres + .02, 'thud', .4],
  [M.L10, 'hit', .26], [M.a2, 'pop', .28], [M.b2 - .15, 'whoosh', .35, { dur: .35, f0: 600, f1: 3000, p0: -.6, p1: .6 }], [M.b2, 'pop', .28], ...TICKS(M.t2, .22),
  [M.L11, 'buzz', .22], [M.L11 + .1, 'chime', .22], [M.iodo, 'scan', .2], [M.tir - .2, 'whoosh', .3, { dur: .35, f0: 500, f1: 2500, p0: 0, p1: 0 }], [M.tir, 'beep', .14],
  [M.L12 - .18, 'whoosh', .5, { dur: .42, f0: 500, f1: 3600, p0: -.8, p1: .8 }], [M.sob - .4, 'rumble', .22, { dur: 1.6 }], [M.sob, 'chime', .16],
  [M.L13, 'shutter', .36], [M.L13 + .02, 'boom', .28], [M.quar, 'hit', .28], [M.vazia - .2, 'whoosh', .3, { dur: .45, f0: 400, f1: 1800, p0: -.5, p1: .5 }],
  [M.L14 - .05, 'glitch', .3], [M.L14, 'shutter', .3], ...TYPE4, [M.iodoW + .95, 'chime', .2], [M.aman, 'hit', .22],
  [DUR - 1.45, 'riser', .3, { dur: .9 }], [DUR - .5, 'whoosh', .4, { dur: .5, f0: 500, f1: 4200, p0: 0, p1: 0 }],
].sort((a, b) => a[0] - b[0]);
const SFX_GAIN = .6;
function noiseBuf(ac){ if (ac.__nb) return ac.__nb; const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let z = 12345; for (let i = 0; i < n; i++){ z = (z * 16807) % 2147483647; d[i] = z / 1073741823.5 - 1; } return ac.__nb = b; }
function envG(ac, out, w, a, d, pk){ const g = ac.createGain(); g.gain.setValueAtTime(.0001, w); g.gain.exponentialRampToValueAtTime(Math.max(pk, .0002), w + a); g.gain.exponentialRampToValueAtTime(.0001, w + a + d); g.connect(out); return g; }
function nz(ac, w, dur){ const s = ac.createBufferSource(); s.buffer = noiseBuf(ac); s.loop = true; s.start(w, (w * 7.31) % 1.5); s.stop(w + dur + .05); return s; }
function osc(ac, type, w, dur, f0, f1){ const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, w); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, w + dur); o.start(w); o.stop(w + dur + .05); return o; }
function filt(ac, type, f, q){ const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; }
const SYN = {
  whoosh(ac, out, w, g, o = {}){ const dur = o.dur || .5, n = nz(ac, w, dur), f = filt(ac, 'bandpass', o.f0 || 400, 1.4);
    f.frequency.setValueAtTime(o.f0 || 400, w); f.frequency.exponentialRampToValueAtTime(o.f1 || 3000, w + dur);
    const p = ac.createStereoPanner(); p.pan.setValueAtTime(o.p0 ?? -.5, w); p.pan.linearRampToValueAtTime(o.p1 ?? .5, w + dur);
    n.connect(f); f.connect(p); p.connect(envG(ac, out, w, dur * .6, dur * .4, g)); },
  riser(ac, out, w, g, o = {}){ const dur = o.dur || .6; SYN.whoosh(ac, out, w, g * .8, {dur, f0:300, f1:6000, p0:0, p1:0});
    const s = osc(ac, 'sawtooth', w, dur, 180, 720), lp = filt(ac, 'lowpass', 1800); s.connect(lp); lp.connect(envG(ac, out, w, dur * .9, .08, g * .22)); },
  boom(ac, out, w, g){ osc(ac, 'sine', w, .9, 120, 36).connect(envG(ac, out, w, .008, 1.1, g));
    const n = nz(ac, w, .4), lp = filt(ac, 'lowpass', 900); lp.frequency.setValueAtTime(900, w); lp.frequency.exponentialRampToValueAtTime(120, w + .35); n.connect(lp); lp.connect(envG(ac, out, w, .005, .4, g * .6)); },
  hit(ac, out, w, g){ osc(ac, 'sine', w, .25, 95, 48).connect(envG(ac, out, w, .004, .3, g));
    const n = nz(ac, w, .05), hp = filt(ac, 'highpass', 2500); n.connect(hp); hp.connect(envG(ac, out, w, .002, .05, g * .35)); },
  fire(ac, out, w, g, o = {}){ const dur = o.dur || .7, n = nz(ac, w, dur), lp = filt(ac, 'lowpass', 300); lp.frequency.setValueAtTime(300, w); lp.frequency.exponentialRampToValueAtTime(1600, w + dur * .7);
    n.connect(lp); lp.connect(envG(ac, out, w, dur * .55, dur * .45, g)); },
  zap(ac, out, w, g){ for (let k = 0; k < 4; k++){ const ww = w + k * .065, f = 900 + hash(k, 77) * 1800;
    const s = osc(ac, 'square', ww, .05, f, f * .6), bp = filt(ac, 'bandpass', 2200, .8); s.connect(bp); bp.connect(envG(ac, out, ww, .002, .05, g * .55));
    const n = nz(ac, ww, .05), hp = filt(ac, 'highpass', 3000); n.connect(hp); hp.connect(envG(ac, out, ww, .001, .04, g * .5)); } },
  scan(ac, out, w, g){ const s = osc(ac, 'sine', w, .55, 320, 1700), tr = ac.createGain(); tr.gain.value = .5;
    const lfo = osc(ac, 'square', w, .55, 28, 28), lg = ac.createGain(); lg.gain.value = .5; lfo.connect(lg); lg.connect(tr.gain); s.connect(tr); tr.connect(envG(ac, out, w, .05, .5, g)); },
  beep(ac, out, w, g){ for (const k of [0, .18]) osc(ac, 'sine', w + k, .1, 880, 880).connect(envG(ac, out, w + k, .005, .1, g)); },
  pop(ac, out, w, g){ osc(ac, 'sine', w, .09, 520, 900).connect(envG(ac, out, w, .003, .09, g));
    const n = nz(ac, w, .04), bp = filt(ac, 'bandpass', 1800); n.connect(bp); bp.connect(envG(ac, out, w, .002, .04, g * .4)); },
  tick(ac, out, w, g){ const n = nz(ac, w, .03), bp = filt(ac, 'bandpass', 3200, 6); n.connect(bp); bp.connect(envG(ac, out, w, .001, .03, g));
    osc(ac, 'sine', w, .03, 1800, 1800).connect(envG(ac, out, w, .001, .03, g * .3)); },
  buzz(ac, out, w, g){ for (const f of [150, 156]){ const s = osc(ac, 'square', w, .32, f, f), lp = filt(ac, 'lowpass', 1200); s.connect(lp); lp.connect(envG(ac, out, w, .01, .3, g * .5)); } },
  chime(ac, out, w, g){ [1046.5, 1568, 2093].forEach((f, i) => osc(ac, 'sine', w + i * .05, .8, f, f).connect(envG(ac, out, w + i * .05, .005, .75, g * (1 - i * .25)))); },
  clang(ac, out, w, g, o = {}){ const sd = o.seed || 1;
    [420, 1150, 2310, 3700].forEach((f, i) => { const ff = f * (1 + (hash(i, sd) - .5) * .08); osc(ac, 'sine', w, 1, ff, ff * .98).connect(envG(ac, out, w, .002, .9 - i * .18, g * (.6 - i * .1))); });
    const n = nz(ac, w, .08), hp = filt(ac, 'highpass', 1500); n.connect(hp); hp.connect(envG(ac, out, w, .001, .08, g * .5)); },
  thud(ac, out, w, g){ osc(ac, 'sine', w, .22, 75, 42).connect(envG(ac, out, w, .004, .25, g));
    const n = nz(ac, w, .18), lp = filt(ac, 'lowpass', 450); n.connect(lp); lp.connect(envG(ac, out, w, .004, .18, g * .7)); },
  rumble(ac, out, w, g, o = {}){ const dur = o.dur || 1.8, n = nz(ac, w, dur), lp = filt(ac, 'lowpass', 150); n.connect(lp); lp.connect(envG(ac, out, w, .05, dur, g)); },
  shutter(ac, out, w, g){ for (const k of [0, .07]){ const n = nz(ac, w + k, .03), hp = filt(ac, 'highpass', 3000); n.connect(hp); hp.connect(envG(ac, out, w + k, .001, .035, g)); } },
  glitch(ac, out, w, g){ for (let k = 0; k < 9; k++){ const ww = w + k * .045;
    if (hash(k, 5) < .5){ const f = 200 + hash(k, 6) * 2400; osc(ac, 'square', ww, .035, f, f).connect(envG(ac, out, ww, .001, .035, g * .4)); }
    else { const n = nz(ac, ww, .04), bp = filt(ac, 'bandpass', 600 + hash(k, 7) * 4000, 2); n.connect(bp); bp.connect(envG(ac, out, ww, .001, .04, g)); } } },
  drone(ac, out, w, g, o = {}){ const dur = o.dur || 5;
    for (const f of [55, 82.4, 110.3]){ const s = osc(ac, 'sine', w, dur, f, f), e = ac.createGain();
      e.gain.setValueAtTime(.0001, w); e.gain.exponentialRampToValueAtTime(g * .5, w + 1.5); e.gain.setValueAtTime(g * .5, w + dur - .6); e.gain.exponentialRampToValueAtTime(.0001, w + dur); s.connect(e); e.connect(out); } },
  geiger(ac, out, w, g, o = {}){ const dur = o.dur || 5, rt = o.rate || 1; let tt = 0, k = 0;
    while (tt < dur){ tt += (.06 + hash(k, 9) * .4) / rt; k++; const ww = w + tt, n = nz(ac, ww, .006), hp = filt(ac, 'highpass', 2000); n.connect(hp); hp.connect(envG(ac, out, ww, .0005, .006, g)); } },
  bed(ac, out, w, g, o = {}){ const dur = o.dur || 60; // cama contínua: zumbido grave + ar filtrado (sem buracos entre as falas)
    for (const [f, k] of [[48.9, 1], [73.4, .6], [97.9, .35]]){ const s = osc(ac, 'sine', w, dur, f, f), e = ac.createGain();
      e.gain.setValueAtTime(.0001, w); e.gain.exponentialRampToValueAtTime(g * k, w + 1.2); e.gain.setValueAtTime(g * k, w + dur - 1); e.gain.exponentialRampToValueAtTime(.0001, w + dur); s.connect(e); e.connect(out); }
    const n = nz(ac, w, dur), lp = filt(ac, 'lowpass', 380), e = ac.createGain(); e.gain.setValueAtTime(.0001, w); e.gain.exponentialRampToValueAtTime(g * .5, w + 1.5); e.gain.setValueAtTime(g * .5, w + dur - 1); e.gain.exponentialRampToValueAtTime(.0001, w + dur); n.connect(lp); lp.connect(e); e.connect(out); },
  static(ac, out, w, g, o = {}){ const dur = o.dur || 1, n = nz(ac, w, dur), bp = filt(ac, 'bandpass', 2400, .7); n.connect(bp); bp.connect(envG(ac, out, w, .05, dur, g)); },
  water(ac, out, w, g, o = {}){ const dur = o.dur || 2, n = nz(ac, w, dur), hp = filt(ac, 'highpass', 1200), lp = filt(ac, 'lowpass', 6000); n.connect(hp); hp.connect(lp);
    const e = ac.createGain(); e.gain.setValueAtTime(.0001, w); e.gain.exponentialRampToValueAtTime(g, w + .25); e.gain.setValueAtTime(g, w + Math.max(.3, dur - .3)); e.gain.exponentialRampToValueAtTime(.0001, w + dur); lp.connect(e); e.connect(out); },
};

export async function renderSfxWav() {
  const sr = 32000, ac = new OfflineAudioContext(2, Math.ceil(sr * DUR), sr), bus = ac.createGain(); bus.gain.value = SFX_GAIN; bus.connect(ac.destination);
  for (const [ct, type, g, o] of CUES) SYN[type](ac, bus, ct, g, o);
  const b = await ac.startRendering(), n = b.length, L = b.getChannelData(0), Rr = b.getChannelData(1), dv = new DataView(new ArrayBuffer(44 + n * 4));
  const ws = (o, str) => { for (let i = 0; i < str.length; i++) dv.setUint8(o + i, str.charCodeAt(i)); };
  ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); ws(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { dv.setInt16(44 + i * 4, clamp(L[i], -1, 1) * 32767, true); dv.setInt16(46 + i * 4, clamp(Rr[i], -1, 1) * 32767, true); }
  const u8 = new Uint8Array(dv.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return btoa(bin);
}
