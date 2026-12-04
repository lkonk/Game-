// ATO 4 · 32–46 s · a ação decisiva (aceitam a missão, lanterna falha, acham e giram as válvulas)
act({ n: 4, a: 32, b: 46, sets: ['locker', 'porao'], cast: [],
  legends: [[32.8, 34.3, 'A MISSÃO', 'W'], [34.4, 35.95, 'ROUPA DE MERGULHO', 'W'], [37.1, 38.15, 'NO ESCURO', 'Y'], [38.2, 39.6, 'LANTERNA FALHA', 'Y'], [41.2, 42.9, 'ACHAM AS VÁLVULAS', 'W'], [44.5, 45.8, 'A ÁGUA ESCOA', 'W']],
  shots: [
    // 11 · vestiário com uma lâmpada: os três já de traje e respirador fecham o zíper (zoom punch na entrada)
    [32.0, 36.0, 'locker', 'locker', (t, k, X) => { const { V, lerpV, place, K, blinkAt } = X;
      [[0, -2.3, 0.0], [-0.62, -2.25, 0.18], [0.62, -2.3, -0.18]].forEach(([x, z, y], i) => place(K.trio[i], x, 0, z, { yaw: y, look: [0, -0.05], brow: 0.5, mouth: 'line', hR: [18 + Math.sin(t * 6 + i) * 6, -330 + 22 * Math.min(1, Math.max(0, (t - 32.4 - i * 0.3) / 1.2))], hL: [-18, -326], blink: blinkAt(t, 34.2 + i * 0.4) }));
      return { pos: lerpV([0.3, 1.55, 1.9], [0.15, 1.5, 1.35], k), look: V(0, 1.2, -2.3), fov: 44, focus: V(0, 1.45, -2.3), ap: 0.008, lamps: [0, 0, 0], roll: -0.02 }; }],
    // 12 · porão: os três parados na água; a lanterna de Alexei pisca e apaga
    [36.0, 39.7, 'porao', 'porao', (t, k, X) => { const { V, lerpV, place, K, shake } = X, [AL, VA, BO] = K.trio, fl = t < 38.2 ? 1 : t < 38.9 ? (Math.sin(t * 40) > 0 ? 1 : 0.15) : 0;
      place(AL, 0.1, 0, -6.4, { yaw: Math.PI, look: [0.1, 0], brow: 0.75 }); place(VA, -0.45, 0, -5.3, { yaw: Math.PI, look: [0.2, -0.05], brow: 0.6 }); place(BO, 0.55, 0, -4.4, { yaw: Math.PI, look: [-0.2, -0.05], brow: 0.6 });
      return { pos: lerpV([0.95, 1.55, -8.9], [0.85, 1.55, -8.65], k).add(shake(t, 38.3, 0.012, 1)), look: V(0.0, 1.4, -6.0), fov: 38, focus: V(0.1, 1.55, -6.4), ap: 0.01, lamps: [fl, 1, 1], roll: -0.03 }; }],
    // 13 · por cima do ombro: em fila na água, a lanterna de Valeri varre a parede e acha a válvula; a de Boris segue
    [39.7, 43.0, 'porao', 'porao', (t, k, X) => { const { V, lerpV, place, aim, K, kk } = X, [AL, VA, BO] = K.trio, s = kk(t, 39.9, 41.4), s2 = kk(t, 41.0, 42.2);
      place(AL, -0.55, 0, -8.9, { yaw: aim(-0.55, -8.9, 0.1, -9.9), look: [0, -0.1], brow: 0.6 }); place(VA, 0.75, 0, -7.6, { yaw: aim(0.75, -7.6, 0.1, -9.9), look: [0.5 - 0.8 * s, -0.2], brow: 0.6 }); place(BO, -0.45, 0, -5.9, { yaw: aim(-0.45, -5.9, 0.1, -9.9), look: [0, -0.3], brow: 0.5 });
      const aimV = V(1, -0.15, -1).lerp(V(-0.28, -0.45, -1), s), aimB = V(-0.3, -0.5, -1).lerp(V(0.14, -0.27, -1), s2);
      return { pos: lerpV([0.4, 2.1, -3.6], [0.32, 2.0, -4.1], k), look: V(-0.05, 0.9, -9.9), fov: 44, focus: V(0.1, 0.8, -9.8), ap: 0.005, lamps: [0, 1, 1], aim: [null, aimV, aimB], roll: 0.02 }; }],
    // 14 · plano fechado isolado na válvula: luvas presas ao aro, mão sobre mão; água começa a escoar
    [43.0, 46.0, 'porao', 'porao', (t, k, X) => { const { V, lerpV, kk, shake } = X;
      return { pos: lerpV([0.27, 1.15, -8.25], [0.22, 1.1, -8.45], k).add(shake(t, 43.0, 0.006, 0.3)), look: V(0.1, 0.7, -9.9), fov: 40, focus: V(0.1, 0.62, -9.85), ap: 0.01,
        o: { valve: 0.5 * kk(t, 43.2, 45.9), hands: true, drain: 1, alarm: 0.6, level: 0.5 - 0.06 * kk(t, 44.0, 46.0) }, pov: { p: V(-0.35, 1.55, -8.4), d: V(0.4, -0.85, -1.4).normalize() }, roll: 0.02 }; }],
  ] });
