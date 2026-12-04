// BLOCO 10 — SOM SINTETIZADO (sem voz e sem arquivo): cama contínua por cenário (nunca há buraco
// de silêncio) + efeitos nos tempos de cada cena. Vai junto na gravação. Trilha .mp3 é opcional.
(() => {
  let A = null;
  S.audioInit = () => { if (A) return A;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    const master = ctx.createGain(); master.gain.value = 0.9; comp.connect(master); master.connect(ctx.destination);
    const dest = ctx.createMediaStreamDestination ? ctx.createMediaStreamDestination() : null; if (dest) master.connect(dest);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A = { ctx, comp, dest, nb, bus: null }; return A; };

  const env = (g, T, dur, peak, att = 0.005) => { g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(peak, T + att); g.gain.exponentialRampToValueAtTime(0.0001, T + dur); };
  const filt = (type, f, Q = 1) => { const b = A.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; return b; };
  function noise(T, dur, type, f, gain, Q = 1, f1) { const s = A.ctx.createBufferSource(); s.buffer = A.nb; s.loop = true; const b = filt(type, f, Q), g = A.ctx.createGain();
    if (f1) b.frequency.exponentialRampToValueAtTime(f1, T + dur); env(g, T, dur, gain); s.connect(b); b.connect(g); g.connect(A.bus); s.start(T, Math.random()); s.stop(T + dur + 0.05); }
  function tone(T, dur, type, f0, f1, gain, att) { const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, T);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, T + dur); env(g, T, dur, gain, att); o.connect(g); g.connect(A.bus); o.start(T); o.stop(T + dur + 0.05); }

  const SFX = {
    rumble: T => { noise(T, 1.9, 'lowpass', 140, 1.0, 0.7); tone(T, 1.6, 'sine', 48, 30, 0.5, 0.02); },
    rock: T => { noise(T, 0.18, 'lowpass', 900, 0.6); tone(T, 0.15, 'sine', 130, 50, 0.45); },
    whoosh: T => noise(T, 0.3, 'bandpass', 400, 0.4, 0.8, 2600),
    thud: T => tone(T, 0.12, 'sine', 95, 50, 0.22),
    pop: T => tone(T, 0.07, 'sine', 900, 500, 0.16),
    tick: T => { noise(T, 0.025, 'highpass', 3000, 0.3); tone(T, 0.02, 'square', 1800, 1800, 0.04); },
    heart: T => { tone(T, 0.13, 'sine', 62, 40, 0.75); tone(T + 0.22, 0.12, 'sine', 58, 38, 0.6); },
    creak: T => { tone(T, 0.35, 'triangle', 160, 110, 0.12, 0.05); noise(T, 0.3, 'bandpass', 700, 0.12, 3); },
    flicker: T => { for (const d of [0, 0.12, 0.3, 0.38]) noise(T + d, 0.05, 'highpass', 5000, 0.14); },
    fire: T => { for (let i = 0; i < 10; i++) noise(T + S.R(i, 7) * 1.8, 0.03, 'highpass', 1800, 0.12); },
    drill: T => { tone(T, 1.6, 'sawtooth', 88, 96, 0.07, 0.1); noise(T, 1.6, 'bandpass', 1500, 0.07, 2); },
    buzz: T => tone(T, 0.32, 'square', 110, 104, 0.08),
    scratch: T => noise(T, 0.25, 'bandpass', 2600, 0.22, 2),
    knock: T => { tone(T, 0.26, 'sine', 140, 70, 0.95); noise(T, 0.1, 'lowpass', 400, 0.5); },
    metal: T => { tone(T, 0.5, 'sine', 1250, 1250, 0.22); tone(T, 0.4, 'sine', 1873, 1873, 0.12); noise(T, 0.05, 'bandpass', 3000, 0.4); },
    paper: T => noise(T, 0.22, 'bandpass', 3500, 0.22, 1),
    cheer: T => { noise(T, 2.0, 'bandpass', 1100, 0.4, 0.6); noise(T + 0.1, 1.6, 'bandpass', 2200, 0.15, 1); tone(T + 0.4, 0.35, 'sine', 2200, 2700, 0.05, 0.05); },
    winch: T => { tone(T, 2.1, 'sawtooth', 70, 96, 0.06, 0.2); noise(T, 2.1, 'bandpass', 300, 0.06, 1.5); },
    ding: T => { tone(T, 0.8, 'sine', 1320, 1320, 0.22); tone(T, 0.6, 'sine', 1980, 1980, 0.08); },
    type: T => { noise(T, 0.03, 'highpass', 2500, 0.35); tone(T, 0.02, 'square', 600, 600, 0.04); },
    send: T => tone(T, 0.15, 'sine', 600, 1200, 0.2),
  };
  const BED = { // cama por cenário: [tipo, freq, ganho, filtro]
    mine: [['osc', 'sawtooth', 55, 0.05, 160], ['osc', 'sawtooth', 55.7, 0.05, 160], ['noise', 'lowpass', 220, 0.06]],
    surface: [['noise', 'bandpass', 520, 0.05], ['osc', 'sine', 110, 0.03, 2000], ['osc', 'sine', 164.8, 0.025, 2000]],
    section: [['osc', 'sine', 70, 0.06, 2000], ['osc', 'sawtooth', 140, 0.025, 300], ['noise', 'lowpass', 300, 0.03]],
    shaft: [['osc', 'triangle', 98, 0.05, 600], ['osc', 'triangle', 147, 0.03, 600], ['noise', 'bandpass', 220, 0.05]],
  };
  function bed(set, T0, T1) { for (const [kind, a, f, gain, lp] of BED[set]) { const g = A.ctx.createGain(); let src, b;
    if (kind === 'osc') { src = A.ctx.createOscillator(); src.type = a; src.frequency.value = f; b = filt('lowpass', lp || 2000); }
    else { src = A.ctx.createBufferSource(); src.buffer = A.nb; src.loop = true; b = filt(a, f, 0.8); }
    g.gain.setValueAtTime(0.0001, T0); g.gain.linearRampToValueAtTime(gain, T0 + 0.05); g.gain.setValueAtTime(gain, Math.max(T0 + 0.05, T1 - 0.05)); g.gain.linearRampToValueAtTime(0.0001, T1 + 0.05);
    src.connect(b); b.connect(g); g.connect(A.bus); src.start(T0); src.stop(T1 + 0.1); } }

  // agenda tudo a partir do segundo `from` do vídeo
  S.audioStart = from => { S.audioInit(); S.audioStop(); const ctx = A.ctx; A.bus = ctx.createGain(); A.bus.connect(A.comp);
    const base = ctx.currentTime + 0.05 - from, at = x => base + x;
    for (const s of S.SCENES) { if (s.t1 <= from) continue; bed(s.set, at(Math.max(from, s.t0)), at(s.t1));
      const cues = (S.SHOT[s.id].sfx || []).map(([lt, n]) => [s.t0 + lt, n]);
      if (s.t0 > 0) cues.push([s.t0, s.cut === 'cut' ? 'thud' : 'whoosh']); if (s.text && s.id !== 's01') cues.push([s.t0 + 0.02, 'pop']);
      for (const [tt, n] of cues) if (tt >= from && SFX[n]) SFX[n](at(tt)); } };
  S.audioStop = () => { if (!A || !A.bus) return; const b = A.bus; A.bus = null; try { b.gain.setTargetAtTime(0, A.ctx.currentTime, 0.02); setTimeout(() => b.disconnect(), 200); } catch (e) {} };
})();
