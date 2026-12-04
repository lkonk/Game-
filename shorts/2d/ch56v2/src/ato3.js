// ATO 3 · 18–32 s · o cenário piora (núcleo desce, risco de explosão de vapor, alguém precisa abrir as válvulas)
act({ n: 3, a: 18, b: 32, sets: ['corte', 'office'], cast: ['sci'],
  legends: [[18.8, 20.4, 'NÚCLEO DERRETIDO', 'Y'], [24.4, 25.45, 'EXPLOSÃO DE VAPOR', 'Y'], [25.7, 26.9, 'AINDA PIOR', 'Y'], [28.2, 29.9, 'ABRIR AS VÁLVULAS', 'W']],
  shots: [
    // 7 · corte do reator: o núcleo derretido desce
    [18.0, 21.5, 'corte', 'corte', (t, k, X) => { const { V, lerpV } = X;
      return { pos: lerpV([3.4, 3.6, 13.5], [1.6, 3.3, 11.5], k), look: V(0, 2.6, 0), fov: 40, focus: 13, ap: 0.002, o: { k: 0.05 + 0.45 * k }, roll: 0.02 }; }],
    // 8 · o brilho quase encosta na água, vapor crescendo
    [21.5, 25.5, 'corte', 'corte', (t, k, X) => { const { V, lerpV } = X;
      return { pos: lerpV([-2.6, 2.0, 9.0], [-1.2, 1.6, 7.4], k), look: V(0, 1.45, 0), fov: 40, focus: 8, ap: 0.004, o: { k: 0.5 + 0.5 * k }, roll: -0.025 }; }],
    // 9 · escritório à noite: cientistas em pé atrás da mesa (folga >= 0,4), mesa em primeiro plano esconde da cintura para baixo
    [25.5, 28.0, 'office', 'office', (t, k, X) => { const { V, lerpV, place, aim, K, blinkAt } = X, sp = [[-0.25, -1.42], [0.7, -1.45], [1.55, -1.4], [2.3, 0.15]];
      K.sci.forEach((p, i) => place(p, sp[i][0], 0, sp[i][1], { yaw: aim(sp[i][0], sp[i][1], sp[i][0] * 0.3, 0.1), look: [0, -0.45], brow: 0.6, mouth: i === 1 ? 'o' : 'line', hR: i === 1 ? [80, -250 - Math.sin(t * 3) * 10] : null, blink: blinkAt(t, 26.2 + i * 0.5) }));
      return { pos: lerpV([-0.55, 1.62, 1.25], [-0.45, 1.6, 1.0], k), look: V(0.6, 1.38, -1.45), fov: 40, focus: V(0.7, 1.45, -1.45), ap: 0.006, roll: 0.015 }; }],
    // 10 · detalhe da planta: o lápis vermelho circula as válvulas do porão
    [28.0, 32.0, 'office', 'office', (t, k, X) => { const { V, kk, S } = X, vp = S.office.valvePt();
      return { pos: vp.clone().add(V(0.24 - 0.06 * k, 0.78 - 0.1 * k, 0.55 - 0.1 * k)), look: vp.clone().add(V(0.02, 0, -0.02)), fov: 38, focus: vp, ap: 0.008, o: { pencil: kk(t, 28.3, 30.6) }, roll: 0.03 }; }],
  ] });
