// BLOCO 4 — PERSONAGENS: herói do canal (pele oliva, capacete dourado com crista vermelha, capa) e
// mineiros com o mesmo rig. Recorte de papel em 2 tons, sem contorno preto, pose "em 2", traço vivo.
(() => {
  const INK = '#1c120e';
  S.HERO = { skin: ['#d8b48a', '#c49a6c', '#9c7650'], top: ['#c9302c', '#8e1e22'], fore: '#2a2430', legs: '#2a2430', boots: '#17110d',
    helm: ['#ffe39a', '#f0bd4a', '#b9852a'], crest: true, cape: ['#a82428', '#6e1418'], chest: true, ph: 0 };
  const SK = [['#e8c49c', '#d4a67a', '#a87c54'], ['#a87250', '#8e5a3a', '#6a3e26'], ['#f0d0b0', '#e0b490', '#b48c68'], ['#c48e66', '#a8744e', '#7a5236']];
  const VEST = [['#ef7d22', '#b45a14'], ['#e8c23a', '#a8861e'], ['#d8562a', '#9a3a1a']];
  const HEL = [['#fff8e8', '#ece4cc', '#b8ae94'], ['#ffe27a', '#f2c230', '#b88a1a']];
  S.miner = n => ({ skin: SK[n % 4], top: VEST[n % 3], fore: SK[n % 4][1], legs: n % 2 ? '#2e3a4e' : '#3a3430', boots: '#17110d',
    helm: HEL[n % 2], stripe: true, ph: n * 1.7 });

  // IK de 2 ossos: devolve as duas soluções do cotovelo/joelho
  function ik(x0, y0, x1, y1, L1, L2) {
    let dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1; const dm = (L1 + L2) * 0.999;
    if (d > dm) { x1 = x0 + dx / d * dm; y1 = y0 + dy / d * dm; dx = x1 - x0; dy = y1 - y0; d = dm; }
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const mx = x0 + dx * a / d, my = y0 + dy * a / d;
    return { A: [mx - dy / d * h, my + dx / d * h], B: [mx + dy / d * h, my - dx / d * h], x1, y1 };
  }
  const limb = (c, x0, y0, x1, y1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };

  // P: hL/hR [x,y] mãos | fL/fR [dx, altura] pés | sit | drop | sq | lean | tilt | turn | up | look [x,y] | brow (-1 aflito … 1 bravo)
  //    mouth: flat|o|open|smile|sad|grin | blink | sweat | thin (0–1) | stubble | dirt | flip | hold [fnEsq, fnDir]
  S.figure = (c, x, y, s, P = {}, t = 0, O = S.HERO) => {
    const tp = Math.floor(t * S.POSE) / S.POSE, br = Math.sin(tp * 2.4 + O.ph) * 2.2;
    const sq = P.sq || 0, drop = (P.drop || 0) + (P.sit ? 110 : 0), th = 1 - (P.thin || 0) * 0.14, fl = P.flip ? -1 : 1;
    if (!P.noShadow) { c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(x + 16 * s, y - 4 * s, 125 * s, 22 * s, 0, 0, 6.283); c.fill(); }
    c.save(); c.translate(x, y); c.scale(s * (1 - sq * 0.5) * fl, s * (1 + sq)); c.rotate(P.lean || 0);
    const hipY = -205 + drop, shY = -352 + drop - br * 0.6;
    if (O.cape) { const cw = Math.sin(tp * 4.2) * 10 + Math.sin(tp * 2.1 + 1) * 6;
      S.blob(c, [[-80, shY - 14], [80, shY - 14], [120 + cw * 0.6, -100 + drop * 0.4], [0, -86 + drop * 0.4], [-126 + cw, -96 + drop * 0.4]], 1.5, 11); S.fill(c, O.cape[1]); }
    for (const sd of [-1, 1]) { // pernas
      const [fdx, lift] = (sd < 0 ? P.fL : P.fR) || (P.sit ? [150, 0] : [0, 0]);
      const fx = sd * 34 + fdx, fy = -20 - lift, k = ik(sd * 30, hipY, fx, fy, 96, 96);
      const knee = P.sit ? (k.A[1] < k.B[1] ? k.A : k.B) : (k.A[0] > k.B[0] ? k.A : k.B);
      limb(c, knee[0], knee[1], k.x1, k.y1, 34, O.legs); limb(c, sd * 30, hipY, knee[0], knee[1], 40, O.legs);
      S.blob(c, [[k.x1 - 26, k.y1 - 20], [k.x1 + 30, k.y1 - 18], [k.x1 + 32, k.y1 + 20], [k.x1 - 26, k.y1 + 20]], 1, 30 + sd); S.fill(c, O.boots);
    }
    c.save(); c.scale(th, 1); // tronco
    const torso = [[-78, shY - 22], [78, shY - 22], [68, hipY + 6], [-68, hipY + 6]];
    S.blob(c, torso, 1.4, 3); S.fill(c, O.top[0]);
    c.save(); S.blob(c, torso, 1.4, 3); c.clip(); c.fillStyle = O.top[1]; c.fillRect(24, shY - 60, 120, 300);
    if (O.stripe) { c.fillStyle = 'rgba(235,240,236,.85)'; c.fillRect(-90, S.lerp(shY, hipY, 0.55), 180, 15); c.fillRect(-90, S.lerp(shY, hipY, 0.75), 180, 15); }
    if (O.chest) { c.beginPath(); c.ellipse(0, S.lerp(shY, hipY, 0.42), 40, 52, 0, 0, 6.283); S.fill(c, O.helm[1]);
      c.beginPath(); c.ellipse(-12, S.lerp(shY, hipY, 0.36), 12, 20, -0.4, 0, 6.283); S.fill(c, O.helm[0]); }
    c.restore(); S.rrect(c, -68, hipY - 18, 136, 24, 8); S.fill(c, '#3a2418'); c.restore();
    for (const sd of [-1, 1]) { // braços
      const sx = sd * 80 * th, [hx0, hy0] = (sd < 0 ? P.hL : P.hR) || [sd * 104, shY + 170];
      const k = ik(sx, shY, hx0, hy0, 92, 84), el = Math.abs(k.A[1] - k.B[1]) > 6 ? (k.A[1] > k.B[1] ? k.A : k.B) : (k.A[0] * sd > k.B[0] * sd ? k.A : k.B);
      limb(c, el[0], el[1], k.x1, k.y1, 28, O.fore);
      const hold = P.hold && P.hold[sd < 0 ? 0 : 1]; if (hold) hold(c, k.x1, k.y1);
      S.circ(c, k.x1, k.y1, 17, 0.8, 50 + sd); S.fill(c, O.skin[1]);
      limb(c, sx, shY, el[0], el[1], 34, O.top[0]);
      if (O.chest) { S.circ(c, sx, shY - 4, 22, 0.8, 60 + sd); S.fill(c, O.helm[1]); }
    }
    S.rrect(c, -20, shY - 48, 40, 36, 8); S.fill(c, O.skin[2]);
    const up = P.up || 0, turn = P.turn || 0, tilt = P.tilt || 0, headY = shY - 118 - up * 6 - br * 0.4;
    c.save(); c.translate(turn * 6, headY); c.rotate(tilt); // cabeça
    S.circ(c, 0, 0, 84, 1.2, 7); S.fill(c, O.skin[1]);
    c.save(); S.circ(c, 0, 0, 84, 1.2, 7); c.clip(); c.globalAlpha = 0.5; S.circ(c, 44 - turn * 30, 34, 84, 0, 8); S.fill(c, O.skin[2]); c.globalAlpha = 1;
    if (P.stubble) { c.fillStyle = 'rgba(50,32,22,.35)'; for (let i = 0; i < 46; i++) { const a = 0.35 + S.R(i, 3) * 2.45, r = 50 + S.R(i, 4) * 32; c.fillRect(Math.cos(a) * r - 1.5, Math.sin(a) * r * 0.9 + 6, 3, 3); } }
    if (P.dirt) { c.fillStyle = 'rgba(40,26,18,.28)'; S.circ(c, -46, 22, 16, 0, 9); c.fill(); S.circ(c, 30, -30, 11, 0, 10); c.fill(); }
    c.restore();
    for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 48 + turn * 14, 36, 13, 8, 0, 0, 6.283); S.fill(c, 'rgba(214,110,90,.22)'); }
    const [lx, ly] = P.look || [0, 0], b = P.brow || 0, fx = turn * 16, autoBl = ((tp + O.ph + 1.6) % 4) < 0.13 ? 1 : 0, bl = Math.max(P.blink || 0, autoBl);
    for (const sd of [-1, 1]) {
      const ex = sd * 30 + fx + lx * 7, ey = 8 + ly * 7;
      if (bl > 0.5) { S.rrect(c, ex - 11, ey - 2.5, 22, 5, 2.5); S.fill(c, INK); }
      else { c.beginPath(); c.arc(ex, ey, 9.5, 0, 6.283); S.fill(c, INK); c.beginPath(); c.arc(ex - 3, ey - 3, 2.8, 0, 6.283); S.fill(c, '#fff'); }
      c.save(); c.translate(sd * 31 + fx, -18 - Math.abs(b) * 2 + ly * 3); c.rotate(-sd * b * 0.35); S.rrect(c, -21, -6, 42, 12, 6); S.fill(c, INK); c.restore();
    }
    c.beginPath(); c.moveTo(-2 + fx, 22); c.quadraticCurveTo(8 + fx, 30, -1 + fx, 38); c.lineWidth = 3.5; c.strokeStyle = O.skin[2]; c.lineCap = 'round'; c.stroke();
    const my = 56, mx = fx * 0.8, m = P.mouth || 'flat';
    c.fillStyle = '#3a1410'; c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round';
    if (m === 'o') { c.beginPath(); c.ellipse(mx, my, 11, 14, 0, 0, 6.283); c.fill(); }
    else if (m === 'open') { c.beginPath(); c.ellipse(mx, my, 19, 13, 0, 0, 6.283); c.fill(); }
    else if (m === 'grin') { c.beginPath(); c.moveTo(mx - 25, my - 8); c.quadraticCurveTo(mx, my + 28, mx + 25, my - 8); c.closePath(); c.fill(); }
    else if (m === 'smile') { c.beginPath(); c.arc(mx, my - 12, 18, 0.35, Math.PI - 0.35); c.stroke(); }
    else if (m === 'sad') { c.beginPath(); c.arc(mx, my + 14, 16, Math.PI + 0.5, -0.5); c.stroke(); }
    else { S.rrect(c, mx - 16, my - 3, 32, 7, 3.5); S.fill(c, INK); }
    if (P.sweat) { const sy = (tp * 40) % 30; c.beginPath(); c.moveTo(72, -40 + sy); c.quadraticCurveTo(84, -18 + sy, 72, -12 + sy); c.quadraticCurveTo(60, -18 + sy, 72, -40 + sy); S.fill(c, '#bfe8ff'); }
    // capacete com lanterna (o herói mantém a crista do canal)
    c.beginPath(); c.arc(0, 0, 90, Math.PI + 0.72, -0.72); c.closePath(); S.fill(c, O.helm[1]);
    c.beginPath(); c.ellipse(-30, -66, 16, 30, -0.6, 0, 6.283); S.fill(c, O.helm[0]);
    S.rrect(c, -74, -66, 148, 18, 9); S.fill(c, O.helm[2]);
    S.rrect(c, -18, -84, 36, 28, 9); S.fill(c, '#34343a'); c.beginPath(); c.arc(0, -70, 11, 0, 6.283); S.fill(c, P.lampOff ? '#555' : '#fff6d8');
    if (O.crest) { c.save(); c.translate(0, -86); c.rotate(Math.sin(tp * 6) * 0.05 - tilt * 0.6);
      c.beginPath(); c.moveTo(-13, 4); c.lineTo(-24, -52); c.quadraticCurveTo(0, -86, 24, -52); c.lineTo(13, 4); c.closePath(); S.fill(c, '#d8342c');
      c.beginPath(); c.moveTo(4, 2); c.lineTo(20, -50); c.quadraticCurveTo(14, -66, 6, -72); c.lineTo(13, 4); S.fill(c, '#8e1e22'); c.restore(); }
    c.restore(); c.restore();
    const hy = (shY - 118 - up * 6 - br * 0.4) * s * (1 + sq), hx = turn * 6 * s * fl;
    return { lx: x + hx + Math.sin(tilt) * 70 * s * fl, ly: y + hy - Math.cos(tilt) * 70 * s, hx: x + hx, hy: y + hy, s };
  };

  // silhueta de multidão (barata): cabeça + corpo + braços, pulando "em 2"
  S.sil = (c, x, y, s, t, i, col = '#1a1626', jump = 0) => {
    const tp = Math.floor(t * S.POSE) / S.POSE, j = jump ? Math.abs(Math.sin(tp * 7 + i * 1.3)) * 40 * jump : 0, arm = jump ? -1 : 0.3;
    c.save(); c.translate(x, y - j * s); c.scale(s, s); c.fillStyle = col;
    S.blob(c, [[-40, -230], [40, -230], [48, 0], [-48, 0]], 1, i); c.fill(); S.circ(c, 0, -280, 42, 1, i + 3, 10); c.fill();
    c.strokeStyle = col; c.lineWidth = 22; c.lineCap = 'round';
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 34, -215); c.lineTo(sd * (60 + Math.abs(arm) * 20), -215 + arm * 110 + (jump ? Math.sin(tp * 9 + i) * 15 : 0)); c.stroke(); }
    c.restore();
  };
})();
