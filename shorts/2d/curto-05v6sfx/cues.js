// Página só para gerar os efeitos sonoros do Curto 5 v6 (cues.js com o final "próximo episódio"): node ../kit/sfx.cjs . out.wav
// Deixas de efeitos sonoros do Curto 5 v4 (tempos da timeline em scene.js)
(() => {
  const M = window.SCENE.M, DUR = window.SCENE.DUR;
  const TICKS = (t0, t1, v) => Array.from({ length: Math.round((t1 - t0) / 0.25) }, (_, i) => [t0 + i * 0.25, 'tick', v * (0.7 + i * 0.05)]);
  const TYPE = (t0, n) => Array.from({ length: n }, (_, i) => [t0 + i * 0.12, 'tick', 0.26]);
  window.CUES = [
    [0, 'bed', 0.07, { dur: DUR }], [0, 'geiger', 0.05, { dur: M.L4, rate: 0.8 }], [M.rad, 'geiger', 0.08, { dur: M.manha - M.rad, rate: 1.5 }], [M.manha, 'geiger', 0.05, { dur: M.L14 - M.manha, rate: 1 }], [M.L14, 'geiger', 0.035, { dur: DUR - M.L14, rate: 0.6 }],
    [0, 'hit', 0.24], [0.02, 'drone', 0.1, { dur: 3 }], [0, 'zap', 0.16],
    [M.crash + 0.1, 'boom', 0.46], [M.crash + 0.1, 'rumble', 0.3, { dur: 1.6 }], [M.crash + 0.15, 'clang', 0.14, { seed: 2 }], [M.crash + 0.4, 'clang', 0.1, { seed: 5 }],
    [M.expl - 0.1, 'riser', 0.2, { dur: 0.15 }], [M.expl + 0.05, 'boom', 0.5], [M.expl + 0.08, 'rumble', 0.3, { dur: 1.4 }], [M.blue, 'zap', 0.3],
    [M.L2 - 0.18, 'whoosh', 0.45, { dur: 0.42, f0: 500, f1: 3600, p0: -0.8, p1: 0.8 }], [M.L2 + 0.2, 'fire', 0.18, { dur: 2.5 }],
    [M.L3 - 0.15, 'whoosh', 0.4, { dur: 0.38, f0: 2600, f1: 600, p0: 0.4, p1: -0.4 }], [M.L3 + 0.1, 'fire', 0.25, { dur: 1.4 }], [M.km, 'scan', 0.2],
    [M.L4, 'hit', 0.26], [M.a1, 'pop', 0.28], [M.b1 - 0.15, 'whoosh', 0.35, { dur: 0.35, f0: 600, f1: 3000, p0: -0.6, p1: 0.6 }], [M.b1, 'pop', 0.28], ...TICKS(M.t1, M.rev1, 0.24),
    [M.rev1, 'chime', 0.22], [M.rev1 + 0.6, 'thud', 0.35],
    [M.rad - 0.15, 'whoosh', 0.35, { dur: 0.4, f0: 2600, f1: 600, p0: 0.4, p1: -0.4 }], [M.rad, 'scan', 0.2], [M.cheiro, 'pop', 0.16], [M.dor, 'pop', 0.16],
    [M.metal - 0.1, 'whoosh', 0.3, { dur: 0.35, f0: 3000, f1: 500, p0: 0, p1: 0 }], [M.metal + 0.1, 'beep', 0.14],
    [M.ponte - 0.15, 'whoosh', 0.4, { dur: 0.4, f0: 500, f1: 3000, p0: -0.6, p1: 0.6 }], [M.ponte, 'fire', 0.2, { dur: 3 }], [M.poeira - 0.2, 'static', 0.1, { dur: 1.6 }],
    [M.esf - 0.12, 'whoosh', 0.3, { dur: 0.35, f0: 2600, f1: 600, p0: 0.4, p1: -0.4 }], [M.esf, 'water', 0.2, { dur: M.espera - M.esf }], [M.espera + 0.1, 'tick', 0.3], [M.espera + 0.6, 'tick', 0.3],
    [M.manha - 0.18, 'whoosh', 0.45, { dur: 0.42, f0: 600, f1: 3800, p0: 0.8, p1: -0.8 }], [M.manha + 0.1, 'pop', 0.16],
    [M.nada - 0.15, 'whoosh', 0.35, { dur: 0.35, f0: 2600, f1: 600, p0: 0.4, p1: -0.4 }], [M.nada + 0.2, 'static', 0.16, { dur: 0.9 }], [M.nada + 1.0, 'buzz', 0.2],
    [M.dia2 - 0.18, 'whoosh', 0.5, { dur: 0.42, f0: 500, f1: 3600, p0: -0.8, p1: 0.8 }], [M.dia2 + 0.1, 'rumble', 0.2, { dur: 1.8 }],
    [M.mil, 'hit', 0.3], [M.mil + 0.9, 'pop', 0.26], [M.mil + 0.2, 'rumble', 0.22, { dur: 1.8 }],
    [M.alto - 0.15, 'whoosh', 0.45, { dur: 0.38, f0: 600, f1: 3800, p0: 0.8, p1: -0.8 }], [M.alto, 'static', 0.08, { dur: M.L10 - M.alto - 0.2 }], [M.tres, 'boom', 0.32], [M.tres + 0.02, 'thud', 0.4],
    [M.L10, 'hit', 0.26], [M.a2, 'pop', 0.28], [M.b2 - 0.15, 'whoosh', 0.35, { dur: 0.35, f0: 600, f1: 3000, p0: -0.6, p1: 0.6 }], [M.b2, 'pop', 0.28], ...TICKS(M.t2, M.rev2, 0.24),
    [M.rev2, 'chime', 0.22], [M.rev2 + 0.6, 'thud', 0.35],
    [M.leite - 0.15, 'whoosh', 0.3, { dur: 0.35, f0: 500, f1: 2500, p0: 0, p1: 0 }], [M.iodo, 'scan', 0.2], [M.tir - 0.2, 'whoosh', 0.3, { dur: 0.35, f0: 500, f1: 2500, p0: 0, p1: 0 }], [M.tir, 'beep', 0.14],
    [M.L12 - 0.18, 'whoosh', 0.5, { dur: 0.42, f0: 500, f1: 3600, p0: -0.8, p1: 0.8 }], [M.sob - 0.4, 'rumble', 0.22, { dur: 1.6 }], [M.sob, 'chime', 0.18],
    [M.L13, 'shutter', 0.36], [M.L13 + 0.02, 'boom', 0.28], [M.quar, 'hit', 0.28], [M.vazia - 0.2, 'whoosh', 0.3, { dur: 0.45, f0: 400, f1: 1800, p0: -0.5, p1: 0.5 }],
    [M.L14 - 0.05, 'glitch', 0.3], [M.L14, 'shutter', 0.3], [M.L14 + 0.1, 'pop', 0.24], [M.L14 + 0.45, 'hit', 0.3], [M.L14 + 0.47, 'riser', 0.16, { dur: 0.5 }], [M.L14 + 1.0, 'pop', 0.2], [M.L14 + 1.85, 'whoosh', 0.35, { dur: 0.35, f0: 600, f1: 3000, p0: -0.6, p1: 0.6 }], [M.L14 + 1.9, 'thud', 0.3], [M.L14 + 2.7, 'pop', 0.24], [M.L14 + 2.92, 'pop', 0.24], [M.L14 + 3.14, 'pop', 0.24], [M.L14 + 4.6, 'chime', 0.2], [M.L14 + 4.62, 'hit', 0.22], [M.L14, 'drone', 0.09, { dur: 7.6 }],
    [LOOP_T(DUR) - 0.1, 'riser', 0.3, { dur: 0.9 }], [DUR - 0.5, 'whoosh', 0.4, { dur: 0.5, f0: 500, f1: 4200, p0: 0, p1: 0 }],
    // --- efeitos por cena (sem narração do alto-falante) ---
    // passos: caminhada das crianças, herói indo para o ônibus, pés na praça
    ...Array.from({ length: 6 }, (_, i) => [M.manha + 0.2 + i * 0.42, 'footstep', 0.22]),
    ...Array.from({ length: 6 }, (_, i) => [M.L12 - 1.2 + i * 0.36, 'footstep', 0.26]),
    ...Array.from({ length: 4 }, (_, i) => [M.dia2 + 0.5 + i * 0.5, 'footstep', 0.18]),
    // motor e buzina do comboio, freio na praça
    [M.mil - 0.2, 'engine', 0.2, { dur: M.alto - M.mil + 0.6 }], [M.mil + 0.4, 'hit', 0.12],
    [M.L12 - 0.1, 'engine', 0.16, { dur: 3.2 }], [M.sob, 'hiss', 0.12, { dur: 0.5, f: 2400 }],
    // chiado do alto-falante no lugar da voz: estática, guincho e crepitar
    [M.alto - 0.1, 'beep', 0.1], [M.alto, 'hiss', 0.14, { dur: M.tres - M.alto + 0.4, f: 3600 }], [M.tres - 0.05, 'static', 0.12, { dur: 0.6 }],
    [M.tres + 0.5, 'hiss', 0.1, { dur: 0.9, f: 2900 }],
    // multidão reagindo ao aviso
    [M.alto + 0.3, 'murmur', 0.07, { dur: M.L10 - M.alto - 0.4 }],
    // cena da chuva de poeira e do herói tocando a pele
    [M.esf + 0.8, 'water', 0.16, { dur: 1.4 }],
  ].sort((a, b) => a[0] - b[0]);
  function LOOP_T(d) { return d - 1.35; }
})();
