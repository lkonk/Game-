// ATO 1 · 0–5 s · quem são + gancho (porão alagado e radioativo)
act({ n: 1, a: 0, b: 5, sets: ['porao'], cast: [],
  legends: [[0.2, 2.3, 'ALEXEI, VALERI, BORIS', 'W'], [2.65, 4.9, 'PORÃO RADIOATIVO', 'Y']],
  shots: [
    // 1 · médio frontal dos três andando na água (2,5 s de caminhada, tronco alinhado ao movimento: yaw = PI para -z)
    [0.0, 2.5, 'porao', 'porao', (t, k, X) => { const { V, place, walkP, K } = X, z = -2.4 - 0.5 * t, F = [[0.1, 0], [-0.4, 1.3], [0.45, 2.6]];
      K.trio.forEach((p, i) => place(p, F[i][0], 0, z + F[i][1], { yaw: Math.PI, ...walkP(t * 1.3 + i * 0.8, 4.2, 0.55), look: [0.15, -0.05], brow: 0.45 }));
      return { pos: V(0.95, 1.35, z - 2.7 + 0.4 * k), look: V(0.1, 1.3, z + 0.5), fov: 40, focus: V(0.1, 1.5, z), ap: 0.012, lamps: [1, 1, 1], roll: 0.02 }; }],
    // 2 · ponto de vista de Alexei: dosímetro na luva, ponteiro batendo no fim da escala; corredor escuro adiante
    [2.5, 5.0, 'porao', 'porao', (t, k, X) => { const { V, place, K, kk } = X, z = -3.65, [AL, VA, BO] = K.trio;
      place(VA, -0.4, 0, z + 1.3, { yaw: Math.PI, look: [0, -0.1], brow: 0.5 }); place(BO, 0.45, 0, z + 2.6, { yaw: Math.PI, look: [0, -0.1], brow: 0.5 }); // atrás da câmera
      return { pos: V(0.12, 1.62, z - 0.1 - 0.06 * k), look: V(0.17, 1.0, z - 1.6), fov: 40, focus: V(0.2, 1.2, z - 0.75), ap: 0.012, roll: -0.02,
        o: { dosi: { p: V(0.2, 1.2, z - 0.75), rx: -0.58, ry: -0.08, k: 0.55 + 0.45 * kk(t, 2.6, 3.4) } }, lamps: [0, 1, 1], pov: { p: V(0.3, 1.3, z - 0.3), d: V(-0.05, -0.28, -1).normalize(), k: 0.55 } }; }],
  ] });
