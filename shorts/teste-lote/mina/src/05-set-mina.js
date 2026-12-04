// BLOCO 5 — CENÁRIO MINA (abrigo a 700 m). Fundo e frente pré-desenhados em baixa resolução:
// ficam suaves ao ampliar (profundidade de campo de graça). Só a camada da ação é desenhada ao vivo.
(() => {
  S.SET = S.SET || {};
  const EX = { x: -500, y: -200, w: 2080, h: 2320 }; // área coberta pelas camadas em cache
  const cache = (fn, sc) => S.mk(EX.w, EX.h, x => { x.translate(-EX.x, -EX.y); fn(x); }, sc);
  const put = (c, im) => c.drawImage(im, EX.x, EX.y, EX.w, EX.h);

  const far = cache(x => {
    const g = x.createLinearGradient(0, -200, 0, 2120);
    [[0, '#0d0907'], [0.45, '#3a2718'], [0.7, '#2b1d14'], [1, '#120c09']].forEach(([o, c]) => g.addColorStop(o, c));
    x.fillStyle = g; x.fillRect(EX.x, EX.y, EX.w, EX.h);
    const tones = ['#4a3220', '#3a281a', '#523a26', '#2f2217'];
    for (let k = 0; k < 7; k++) { const y0 = 160 + k * 180, pts = [];
      for (let i = 0; i <= 12; i++) pts.push([EX.x + i * EX.w / 12, y0 + Math.sin(i * 1.3 + k) * 26 + S.R(i, k) * 20]);
      for (let i = 12; i >= 0; i--) pts.push([EX.x + i * EX.w / 12, y0 + 120 + Math.sin(i * 0.9 + k * 2) * 22]);
      x.globalAlpha = 0.75; S.blob(x, pts); S.fill(x, tones[k % 4]); }
    for (let i = 0; i < 170; i++) { const px = EX.x + S.R(i, 11) * EX.w, py = S.R(i, 12) * 1500, r = 10 + S.R(i, 13) * 34;
      x.globalAlpha = 0.5; S.rock(x, px, py, r, i); S.fill(x, S.R(i, 14) > 0.5 ? '#5e4430' : '#22170f');
      x.globalAlpha = 0.35; S.rock(x, px - r * 0.2, py - r * 0.25, r * 0.5, i + 3); S.fill(x, '#7a5a3c'); }
    x.globalAlpha = 1;
    for (const bx of [110, 950]) { x.fillStyle = '#5a3a1e'; x.fillRect(bx, 380, 48, 960); x.fillStyle = '#3a2412'; x.fillRect(bx + 30, 380, 18, 960); }
    x.fillStyle = '#5a3a1e'; x.fillRect(90, 360, 900, 50); x.fillStyle = '#3a2412'; x.fillRect(90, 396, 900, 14);
    x.fillStyle = '#4c4a48'; x.fillRect(EX.x, 470, EX.w, 22); x.fillStyle = '#6e6a64'; x.fillRect(EX.x, 472, EX.w, 6);
    S.rrect(x, 640, 540, 230, 66, 8); S.fill(x, '#cdb57a'); x.font = S.font(44); x.fillStyle = '#2a1a10'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('REFUGIO', 755, 575);
    const lp = x.createRadialGradient(540, 900, 50, 540, 900, 700); lp.addColorStop(0, 'rgba(255,190,120,.2)'); lp.addColorStop(1, 'rgba(255,190,120,0)');
    x.fillStyle = lp; x.fillRect(EX.x, EX.y, EX.w, EX.h);
  }, 0.5);

  const near = cache(x => {
    x.fillStyle = '#0b0806';
    S.blob(x, [[-500, 1450], [-120, 1520], [160, 1760], [260, 2120], [-500, 2120]]); x.fill();
    S.blob(x, [[980, -200], [1580, -200], [1580, 420], [1320, 330], [1120, 120]]); x.fill();
    for (let i = 0; i < 9; i++) { const sx = 60 + i * 120 + S.R(i, 5) * 60; S.blob(x, [[sx - 30, -200], [sx + 30, -200], [sx + 6, 40 + S.R(i, 6) * 120], [sx - 4, 50 + S.R(i, 6) * 120]]); x.fill(); }
    x.fillStyle = '#3a2618'; S.blob(x, [[-120, 1525], [150, 1755], [120, 1770], [-130, 1550]]); x.fill();
  }, 0.3);

  const pebbles = Array.from({ length: 34 }, (_, i) => [-300 + S.R(i, 21) * 1700, 1320 + S.R(i, 22) * 700, 8 + S.R(i, 23) * 22]);

  // desenha a mina inteira. mid(c) desenha atores e devolve a luz principal {x, y, ang, a, r}
  S.SET.mine = (c, t, sc, mid) => {
    const st = sc.st;
    S.layer(c, 0.4, x => put(x, far));
    S.haze(c, st.haze ?? 0.06);
    let L = null;
    S.layer(c, 1, x => {
      x.fillStyle = '#3b2a1e'; x.fillRect(-1200, 1300, 3600, 1400);
      S.blob(x, [[-1200, 1290], [200, 1282], [700, 1298], [2400, 1288], [2400, 1318], [-1200, 1316]], 1, 70); S.fill(x, '#5a4030');
      x.fillStyle = '#2a1d14'; for (const [px, py, r] of pebbles) { S.rock(x, px, py, r, px | 0, 0.8); x.fill(); }
      L = mid(x) || {};
      S.dark(x, L.x ?? 540, L.y ?? 800, (L.r ?? 900), st.dark ?? 0.78);
      if (L.extra) for (const e of L.extra) S.glow(x, e[0], e[1], e[2] || 60, '255,214,150', 0.7);
      if (L.ang !== undefined) S.beam(x, L.x, L.y, L.ang, L.len || 1000, L.spread || 0.3, L.a ?? 0.55);
      S.motes(x, t, 40, (L.x ?? 540) - 500, (L.y ?? 800) - 700, 1000, 1400, 0.5 + (st.dust || 0) * 0.4, 30 + (st.dust || 0) * 120, 2);
    });
    S.layer(c, 1.6, x => put(x, near));
    return L;
  };

  // adereços da mina
  S.crate = (c, x, y, lid = 0, items = 0) => {
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + 10, y + 6, 170, 24, 0, 0, 6.283); c.fill();
    S.blob(c, [[x - 150, y - 150], [x + 150, y - 150], [x + 150, y], [x - 150, y]], 1.2, 80); S.fill(c, '#8a5a30');
    c.fillStyle = '#6a4222'; c.fillRect(x - 150, y - 100, 300, 12); c.fillRect(x - 150, y - 50, 300, 12); c.fillRect(x + 90, y - 150, 60, 150);
    const its = [['#c8ccd2', '#8a2a2a'], ['#c8ccd2', '#2a5a8a'], ['#f2efe4', '#3a7ac8'], ['#c8ccd2', '#8a2a2a'], ['#d8a85a', '#8a5a20']];
    for (let i = 0; i < 5; i++) { const k = S.clamp(items * 5 - i), ix = x - 110 + i * 55, iy = y - 166, sc = S.ease('back.out(2.5)')(k);
      if (k <= 0) continue; c.save(); c.translate(ix, iy + 16); c.scale(sc, sc); c.translate(-ix, -iy - 16);
      S.rrect(c, ix - 22, iy - 34, 44, 50, 6); S.fill(c, its[i][0]); c.fillStyle = its[i][1]; c.fillRect(ix - 22, iy - 18, 44, 16); c.restore(); }
    c.save(); c.translate(x - 150 + lid * 230, y - 160 - lid * 60); c.rotate(lid * 0.5);
    S.blob(c, [[0, 0], [300, 0], [300, 22], [0, 22]], 1, 81); S.fill(c, '#9a6a3a'); c.restore();
  };
  S.rockPile = (c, x, y, s = 1) => { for (let i = 0; i < 16; i++) { const a = S.R(i, 31), rx = x + (a - 0.5) * 420 * s, ry = y - S.R(i, 32) * (260 - Math.abs(a - 0.5) * 300) * s;
    S.rock(c, rx, ry, (40 + S.R(i, 33) * 50) * s, 300 + i, 1); S.fill(c, i % 3 ? '#4a3626' : '#5e4632'); } };
  S.tally = (c, x, y, n, k = 1) => { c.strokeStyle = '#d8c8a8'; c.lineWidth = 6; c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const g = Math.floor(i / 5), j = i % 5, kk = i === n - 1 ? k : 1; c.beginPath();
      if (j < 4) { const px = x + g * 110 + j * 20; c.moveTo(px, y); c.lineTo(px + S.J(i, 1), y + 70 * kk); }
      else { c.moveTo(x + g * 110 - 8, y + 55); c.lineTo(x + g * 110 - 8 + 88 * kk, y + 15 - 0 * kk); } c.stroke(); } };
  S.drillBit = (c, x, y, len, t, k = 1) => { // broca descendo do teto
    c.fillStyle = '#6a6a72'; c.fillRect(x - 14, y - 1200, 28, 1200 + len - 60); c.fillStyle = '#4e4e56'; c.fillRect(x + 4, y - 1200, 10, 1200 + len - 60);
    const tip = y + len, sp = Math.floor(t * 12) % 2;
    c.beginPath(); c.moveTo(x - 30, tip - 60); c.lineTo(x + 30, tip - 60); c.lineTo(x + 6, tip); c.lineTo(x - 6, tip); c.closePath(); S.fill(c, sp ? '#b8b8c0' : '#9a9aa2');
    c.strokeStyle = '#4a4a52'; c.lineWidth = 4; for (let i = 0; i < 4; i++) { const yy = tip - 70 - i * 40 - sp * 20; c.beginPath(); c.moveTo(x - 14, yy); c.lineTo(x + 14, yy - 16); c.stroke(); }
  };
})();
