// BLOCO 6 — CENÁRIOS DE FORA: superfície (Acampamento Esperança, noite → amanhecer), corte de terra
// (explicação visual com régua de profundidade) e poço da cápsula. Mesma regra: estático em cache.
(() => {
  const EX = { x: -500, y: -200, w: 2080, h: 2320 };
  const cache = (fn, sc) => S.mk(EX.w, EX.h, x => { x.translate(-EX.x, -EX.y); fn(x); }, sc);
  const put = (c, im) => c.drawImage(im, EX.x, EX.y, EX.w, EX.h);

  /* ---------- superfície ---------- */
  const SKY = [ // noite, amanhecer, sol nascendo
    { sky: ['#070a22', '#1b1a44', '#4a2e52'], hill: ['#14122a', '#1e1a34'], ground: '#241c22', stars: 1 },
    { sky: ['#1a2248', '#5a4a78', '#e08a6a'], hill: ['#2a2440', '#3a2e44'], ground: '#3a2c2a', stars: 0.3 },
    { sky: ['#3a5a8a', '#c8a08a', '#ffd08a'], hill: ['#5a4a5a', '#6a5254'], ground: '#6a5040', stars: 0 }];
  const farS = SKY.map(v => cache(x => {
    const g = x.createLinearGradient(0, -200, 0, 1150); v.sky.forEach((c, i) => g.addColorStop(i / 2, c));
    x.fillStyle = g; x.fillRect(EX.x, EX.y, EX.w, EX.h);
    x.fillStyle = '#fff'; for (let i = 0; i < 160 * v.stars; i++) { x.globalAlpha = 0.3 + S.R(i, 41) * 0.7; x.fillRect(EX.x + S.R(i, 42) * EX.w, -200 + S.R(i, 43) * 1000, 3, 3); }
    x.globalAlpha = 1;
    v.hill.forEach((col, k) => { const pts = [[EX.x, 2120]]; for (let i = 0; i <= 10; i++) pts.push([EX.x + i * EX.w / 10, 930 + k * 120 - Math.abs(Math.sin(i * 1.7 + k)) * (200 - k * 90)]); pts.push([EX.x + EX.w, 2120]);
      S.blob(x, pts); S.fill(x, col); });
    x.strokeStyle = '#0e0c16'; x.lineWidth = 10; const tx = 880, ty = 1180; // torre da mina
    x.beginPath(); x.moveTo(tx - 90, ty); x.lineTo(tx - 20, ty - 430); x.lineTo(tx + 20, ty - 430); x.lineTo(tx + 90, ty); x.stroke();
    for (let i = 1; i < 6; i++) { const y = ty - i * 72, w = 90 - i * 12; x.beginPath(); x.moveTo(tx - w, y); x.lineTo(tx + w, y - 72); x.moveTo(tx + w, y); x.lineTo(tx - w, y - 72); x.stroke(); }
    x.beginPath(); x.arc(tx, ty - 440, 30, 0, 6.283); x.stroke();
  }, 0.5));
  const nearS = cache(x => { x.fillStyle = '#0c0a10';
    S.blob(x, [[-500, 1650], [-60, 1700], [240, 1900], [300, 2120], [-500, 2120]]); x.fill();
    S.blob(x, [[1100, 1820], [1400, 1700], [1580, 1720], [1580, 2120], [1000, 2120]]); x.fill(); }, 0.3);
  const TENTS = [[120, 1330, '#3a6ab8'], [330, 1290, '#c8642a'], [640, 1300, '#4a8a5a'], [1010, 1340, '#b8442a'], [-120, 1300, '#8a6ac8'], [1230, 1300, '#d8a83a']];
  const flag = (c, x, y, t, i) => { c.fillStyle = '#2a2420'; c.fillRect(x - 4, y - 260, 8, 260); const tp = Math.floor(t * 12) / 12;
    const wv = k => Math.sin(tp * 6 + k * 3 + i) * 10 * k;
    c.fillStyle = '#f2efe8'; c.beginPath(); c.moveTo(x, y - 260); c.lineTo(x + 150, y - 260 + wv(1)); c.lineTo(x + 150, y - 210 + wv(1)); c.lineTo(x, y - 210); c.fill();
    c.fillStyle = '#d8342c'; c.beginPath(); c.moveTo(x, y - 210); c.lineTo(x + 150, y - 210 + wv(1)); c.lineTo(x + 150, y - 160 + wv(1)); c.lineTo(x, y - 160); c.fill();
    c.fillStyle = '#2a4aa8'; c.fillRect(x, y - 260 + wv(0.3), 50, 50); };

  S.SET.surface = (c, t, sc, mid) => {
    const v = sc.dawn || 0, st = sc.st, V = SKY[v];
    S.layer(c, 0.4, x => { put(x, farS[v]); if (v < 2) S.glow(x, 880, 740, 40, '255,60,40', 0.6 + 0.4 * Math.sin(t * 5)); });
    let L = {};
    S.layer(c, 1, x => {
      x.fillStyle = V.ground; S.blob(x, [[-1200, 1240], [400, 1210], [1000, 1236], [2400, 1220], [2400, 2700], [-1200, 2700]], 1, 90); x.fill();
      x.strokeStyle = '#2a2420'; x.lineWidth = 6; x.beginPath(); x.moveTo(60, 1100); x.quadraticCurveTo(300, 1130, 560, 1100); x.stroke();
      S.blob(x, [[90, 1070], [530, 1070], [530, 1140], [90, 1140]], 1.5, 91); S.fill(x, '#efe2c4'); // faixa ESPERANZA
      x.font = S.font(54); x.fillStyle = '#b8342a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ESPERANZA', 310 + S.J(1, 1), 1106);
      for (const [tx, ty, col] of TENTS) { S.blob(x, [[tx - 120, ty], [tx, ty - 150], [tx + 120, ty]], 1.5, tx); S.fill(x, col);
        x.globalAlpha = 0.35; S.blob(x, [[tx, ty - 150], [tx + 120, ty], [tx + 20, ty]], 1, tx + 1); S.fill(x, '#000'); x.globalAlpha = 1;
        if (v < 2) S.glow(x, tx, ty - 50, 90, '255,190,110', 0.25); }
      flag(x, 760, 1330, t, 0); flag(x, -40, 1350, t, 1);
      if (v < 2) { const fx = 380, fy = 1420, tp = Math.floor(t * 12) / 12; // fogueira
        x.fillStyle = '#3a2416'; x.fillRect(fx - 60, fy - 16, 120, 18);
        for (let i = 0; i < 3; i++) { const h = 90 + Math.sin(tp * 9 + i * 2) * 25; S.blob(x, [[fx - 40 + i * 20, fy - 10], [fx - 10 + i * 18 + Math.sin(tp * 7 + i) * 8, fy - h], [fx + 20 + i * 10, fy - 10]], 2, 95 + i);
          S.fill(x, ['#ff8a2a', '#ffc04a', '#ff5a2a'][i]); }
        S.glow(x, fx, fy - 50, 260 + Math.sin(tp * 8) * 20, '255,150,70', 0.85); L = { x: fx, y: fy - 50, r: 1300 }; }
      L = mid(x, L) || L;
      if (v === 0) S.dark(x, L.x ?? 380, L.y ?? 1370, L.r ?? 1300, 0.55, '4,4,14');
    });
    S.layer(c, 1.6, x => put(x, nearS));
    return L;
  };

  /* ---------- corte de terra (explicação visual) ---------- */
  const BANDS = ['#8a5a32', '#7a3e2a', '#5a4a40', '#3e3634', '#2e2c34', '#221e22'];
  const secImg = cache(x => {
    const g = x.createLinearGradient(0, -200, 0, 260); g.addColorStop(0, '#0a0c24'); g.addColorStop(1, '#2a2450'); x.fillStyle = g; x.fillRect(EX.x, -200, EX.w, 460);
    BANDS.forEach((col, k) => { const y0 = 250 + k * 290, pts = [];
      for (let i = 0; i <= 12; i++) pts.push([EX.x + i * EX.w / 12, y0 + (k ? Math.sin(i * 1.1 + k) * 30 : 0)]);
      pts.push([EX.x + EX.w, 2120], [EX.x, 2120]); S.blob(x, pts); S.fill(x, col); });
    for (let i = 0; i < 260; i++) { x.globalAlpha = 0.25; S.rock(x, EX.x + S.R(i, 51) * EX.w, 300 + S.R(i, 52) * 1820, 6 + S.R(i, 53) * 20, i + 900); S.fill(x, S.R(i, 54) > 0.5 ? '#000' : '#fff'); }
    x.globalAlpha = 1; x.strokeStyle = '#1a1210'; x.lineWidth = 22; x.lineJoin = 'round'; // rampa em zigue-zague da mina
    x.beginPath(); x.moveTo(820, 260); for (let i = 1; i <= 8; i++) x.lineTo(i % 2 ? 300 : 820, 260 + i * 180); x.lineTo(640, 1720); x.stroke();
    x.fillStyle = '#8a3020'; S.rock(x, 560, 1340, 60, 77); x.fill(); // desabamento
    S.rrect(x, 560, 1690, 170, 70, 18); S.fill(x, '#120c0a');
    for (let i = 0; i < 6; i++) S.circ(x, 590 + i * 22, 1735, 6, 0, i); x.fillStyle = '#ffd890'; x.fill();
    x.fillStyle = '#f0e6d0'; for (let i = 0; i < 6; i++) { S.blob(x, [[80 + i * 160, 258], [150 + i * 160, 200], [220 + i * 160, 258]]); x.fill(); }
  }, 0.6);
  S.SET.section = (c, t, sc, mid) => {
    S.layer(c, 1, x => { put(x, secImg); S.glow(x, 645, 1725, 120, '255,200,120', 0.5 + 0.25 * Math.sin(t * 4)); mid(x); });
    return {};
  };
  S.ruler = (c, x, y0, y1, a = 1) => { c.save(); c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
    c.font = S.font(34); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle';
    for (let m = 0; m <= 700; m += 100) { const y = S.lerp(y0, y1, m / 700); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 24, y); c.stroke(); c.fillText(m + ' m', x + 34, y); } c.restore(); };
  S.bore = (c, x0, y0, x1, y1, k, w = 10, col = '#e8e8f0', bend = 0) => { if (k <= 0) return; c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
    const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2, P = u => [(1 - u) ** 2 * x0 + 2 * (1 - u) * u * mx + u * u * x1, (1 - u) ** 2 * y0 + 2 * (1 - u) * u * my + u * u * y1];
    c.beginPath(); c.moveTo(x0, y0); for (let i = 1; i <= 24; i++) { const p = P(k * i / 24); c.lineTo(p[0], p[1]); } c.stroke();
    const e = P(k); S.glow(c, e[0], e[1], 50, '255,240,200', 0.8); c.restore(); return e; };

  /* ---------- poço da cápsula ---------- */
  const wall = S.mk(1080, 1200, x => { x.fillStyle = '#2a2024'; x.fillRect(0, 0, 1080, 1200);
    for (let i = 0; i < 120; i++) { x.globalAlpha = 0.5; S.rock(x, S.R(i, 61) * 1080, S.R(i, 62) * 1200, 14 + S.R(i, 63) * 40, i + 700); S.fill(x, S.R(i, 64) > 0.5 ? '#3e3036' : '#18121a'); }
    x.globalAlpha = 1; const g = x.createLinearGradient(330, 0, 750, 0); [[0, '#050406'], [0.5, '#1a1418'], [1, '#050406']].forEach(([o, c]) => g.addColorStop(o, c));
    x.fillStyle = g; x.fillRect(330, 0, 420, 1200); x.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < 1200; y += 150) x.fillRect(330, y, 420, 8); }, 0.5);
  S.SET.shaft = (c, t, sc, mid) => {
    const off = ((sc.st.depth || 0) % 1200 + 1200) % 1200;
    S.layer(c, 1, x => { for (let k = -2; k <= 2; k++) x.drawImage(wall, -300, -200 + k * 1200 + off, 1680, 1200);
      S.glow(x, 540, -200, 700, '255,236,200', sc.st.top || 0.4); mid(x); });
    return {};
  };
  S.capsule = (c, x, y, s, inside) => { c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = '#aaa'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -2000); c.lineTo(0, -300); c.stroke();
    S.rrect(c, -110, -300, 220, 560, 40); S.fill(c, '#f2efe8');
    c.fillStyle = '#2a4aa8'; c.fillRect(-110, -300, 220, 70); c.fillStyle = '#d8342c'; c.fillRect(-110, 180, 220, 60); c.fillRect(-110, -60, 220, 26);
    S.rrect(c, -70, -200, 140, 120, 16); S.fill(c, '#1a1418'); if (inside) { c.save(); S.rrect(c, -70, -200, 140, 120, 16); c.clip(); inside(c); c.restore(); }
    c.strokeStyle = '#7a7a82'; c.lineWidth = 5; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 35, -200); c.lineTo(i * 35, -80); c.stroke(); }
    for (const sd of [-1, 1]) { c.fillStyle = '#5a5a62'; c.fillRect(sd * 110 - (sd > 0 ? 0 : 26), -240, 26, 40); c.fillRect(sd * 110 - (sd > 0 ? 0 : 26), 140, 26, 40); }
    c.restore(); };
})();
