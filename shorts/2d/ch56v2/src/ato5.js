// ATO 5 · 46–56 s · o desfecho real (porão drenado, os três sobrevivem); termina seco na última frase
act({ n: 5, a: 46, b: 56, sets: ['town'], cast: ['fire'],
  legends: [[46.9, 47.9, 'DRENADO', 'G'], [49.1, 50.6, 'NUNCA ACONTECE', 'G'], [53.6, 56.0, 'OS TRÊS SOBREVIVERAM', 'G']],
  shots: [
    // 15 · amanhecer: caminhões de bombeiros bombeiam a água do porão (dip to black na entrada)
    [46.0, 49.0, 'town', 'dawn', (t, k, X) => { const { V, lerpV, place, aim, K } = X;
      [[-2.2, 8.4], [-3.6, 7.7]].forEach(([x, z], i) => place(K.fire[i], x, 0, z, { yaw: aim(x, z, 1.2, 7.2), hR: [60, -280], brow: 0.3, look: [0.2 - 0.4 * i, -0.1], blink: X.blinkAt(t, 47.4 + i * 0.6) }));
      return { pos: lerpV([6.5, 2.6, 7.45], [5.6, 2.35, 7.5], k), look: V(-8, 0.7, 7.7), fov: 44, focus: 12, ap: 0.003, drain: true }; }],
    // 16 · os três saem em fila pela porta do anexo (2,4 s de caminhada e param), de traje e respirador
    [49.0, 52.6, 'town', 'dawn', (t, k, X) => { const { V, lerpV, place, K, walkP, blinkAt } = X, ts = t - 49.0, w = Math.min(ts, 2.4), z0 = 6.75 + 1.0 * w;
      K.trio.forEach((p, i) => place(p, 6.2, 0, z0 - 1.1 * i, { yaw: 0, ...(ts < 2.4 ? walkP(t * 1.4 + i, 4, 0.5) : {}), look: [0.1 * (i - 1), 0.05], brow: 0.3, mouth: 'line', blink: blinkAt(t, 51.6 + i * 0.3) }));
      return { pos: lerpV([7.6, 1.6, 13.8], [7.3, 1.6, 13.2], k), look: V(6.0, 1.3, 7.0), fov: 40, focus: V(6.2, 1.4, 8.6), ap: 0.004, drain: true, lamps: [0, 0, 0] }; }],
    // 17 · os três lado a lado na luz dourada; dessaturação até P&B de 54 a 56 s
    [52.6, 56.0, 'town', 'gold', (t, k, X) => { const { V, lerpV, place, K, blinkAt } = X;
      [5.55, 6.2, 6.85].forEach((x, i) => place(K.trio[i], x, 0, 9.4 + (i === 1 ? 0.1 : 0), { yaw: 0, look: [0, 0.05], brow: 0.15, mouth: 'line', blink: blinkAt(t, 54.4 + i * 0.35) }));
      return { pos: lerpV([6.35, 1.55, 13.0], [6.3, 1.52, 12.2], k), look: V(6.2, 1.4, 9.4), fov: 36, focus: V(6.2, 1.5, 9.4), ap: 0.006, drain: true, lamps: [0, 0, 0] }; }],
  ] });
