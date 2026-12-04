// ATO 2 · 5–18 s · o desastre atinge (explosão, núcleo sem controle, bombeiros sem proteção)
window.BEAM_K = 0.45; // feixe azul do reator sem estourar a tela
act({ n: 2, a: 5, b: 18, sets: ['town', 'roof'], cast: ['fire'], boom: true,
  legends: [[6.2, 8.2, 'REATOR 4', 'Y'], [10.0, 11.4, 'SEM CONTROLE', 'Y'], [13.6, 14.9, 'SEM PROTEÇÃO', 'Y']],
  shots: [
    // 3 · noite: o reator explode atrás dos prédios (flash de 0,18 s + zoom-in rápido na entrada; tremor de 0,5 s)
    [5.0, 8.4, 'town', 'night', (t, k, X) => { const { V, lerpV, shake } = X, e = t - 5.0;
      return { pos: lerpV([14, 9, -55], [11.5, 10.2, -68], k).add(shake(t, 5.0, 0.5, 2.2)), look: V(30, 24, -150), fov: 40, focus: 100, ap: 0.0006, night: true, boom: e, roll: -0.02 }; }],
    // 4 · a cidade vista do alto, coluna de brilho do núcleo
    [8.4, 11.6, 'town', 'night', (t, k, X) => { const { lerpV } = X;
      return { pos: lerpV([10, 26, 36], [5, 21, 26], k), look: lerpV([20, 16, -150], [26, 20, -150], k), fov: 42, focus: 60, ap: 0.0008, night: true, roll: -0.03 }; }],
    // 5 · bombeiros no telhado com as mangueiras (parados; só braços e jatos se mexem)
    [11.6, 15.0, 'roof', 'roof', (t, k, X) => { const { V, lerpV, place, K } = X, sp = [[0.4, -6.7, 0.1], [-1.6, -7.1, -0.1], [1.7, -7.7, 0.25]];
      K.fire.forEach((p, i) => place(p, sp[i][0], 0, sp[i][1], { yaw: Math.PI + sp[i][2], hR: [70, -300 + Math.sin(t * 9 + i) * 14], hL: [-50, -310 - Math.sin(t * 8 + i) * 14], brow: 0.7, look: [0, 0.1], lean: Math.sin(t * 11 + i) * 0.03 }));
      return { pos: lerpV([0.95, 1.5, -2.4], [0.7, 1.5, -3.2], k), look: V(0, 2.4, -14), fov: 44, focus: V(0.4, 1.6, -6.7), ap: 0.006, roll: 0.025 }; }],
    // 6 · close do bombeiro sem máscara, suor e brasas (respiro de SFX)
    [15.0, 18.0, 'roof', 'roof', (t, k, X) => { const { V, lerpV, place, K } = X;
      place(K.fire[0], 0.4, 0, -6.7, { yaw: Math.PI + 0.1, hR: [70, -300 + Math.sin(t * 9) * 14], hL: [-50, -310 - Math.sin(t * 8) * 14], brow: 0.9, sweat: 0.9, look: [0.1, 0.15], mouth: 'line', blink: X.blinkAt(t, 16.6) });
      return { pos: lerpV([1.55, 1.74, -8.25], [1.4, 1.72, -8.05], k), look: V(0.4, 1.55, -6.7), fov: 36, focus: V(0.4, 1.62, -6.7), ap: 0.01, roll: -0.02 }; }],
  ] });
