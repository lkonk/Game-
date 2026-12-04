// Personagens no traço do canal (foto de perfil e banner): nanquim com peso variável, sombra chapada
// com hachura, brilho de metal e sujeira de aquarela. Nada de "massinha" (gradiente liso) e nada realista:
// é desenho de HQ. Mesma interface P/O do figure() do kit (hL/hR, fL/fR, look, brow, mouth, back...),
// então as cenas trocam de traço sem mudar as poses. Proporção: ~5 cabeças (o kit antigo era chibi).
// O canvas de quem chama deve ter só este personagem (a sujeira usa source-atop).
(() => {
  const INKC = '#1a110c', LW = 4.4, LI = 2.2;
  const BZ = ['#c9aa6c', '#94733f', '#5c4222', '#33240f'];   // bronze: brilho, base, sombra, fundo
  const RD = ['#b8473b', '#8a2a22', '#5c1915', '#3a0f0c'];   // vermelho da capa/túnica
  const LT = ['#80603e', '#5a3c24', '#36231a'];              // couro
  const HT = 'rgba(26,17,12,.40)';
  const PI = Math.PI;
  const dk = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(v * (1 - k)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  const sk = (c, w = LW, col = INKC) => { c.lineWidth = w; c.strokeStyle = col; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };
  const line = (c, pts, w = LI, col = INKC) => { c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); sk(c, w, col); };
  const curve = (c, x0, y0, cx, cy, x1, y1, w = LI, col = INKC) => { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); sk(c, w, col); };
  function hatch(c, b, gap = 6, col = HT) { const [x0, y0, x1, y1] = b, h = y1 - y0; c.beginPath();
    for (let x = x0 - h; x < x1; x += gap) { c.moveTo(x, y1); c.lineTo(x + h, y0); } c.lineWidth = 1.3; c.strokeStyle = col; c.stroke(); }
  // meia-lua: a forma menos ela mesma deslocada (sombra à direita/baixo, brilho à esquerda/cima)
  function cres(c, path, dx, dy, col, hb) { c.save(); c.beginPath(); path(c); c.clip();
    c.beginPath(); c.rect(-4000, -4000, 8000, 8000); c.save(); c.translate(dx, dy); path(c); c.restore(); c.clip('evenodd');
    c.fillStyle = col; c.fillRect(-4000, -4000, 8000, 8000); if (hb) hatch(c, hb); c.restore(); }
  function part(c, path, base, sh, o = {}) {
    c.beginPath(); path(c); c.fillStyle = base; c.fill();
    if (sh) cres(c, path, o.dx ?? -9, o.dy ?? -5, sh, o.hatch);
    if (o.hi) cres(c, path, o.hx ?? 7, o.hy ?? 6, o.hi);
    if (o.lw !== 0) { c.beginPath(); path(c); sk(c, o.lw ?? LW); }
  }
  const taper = (x0, y0, x1, y1, w0, w1) => c => { const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
    c.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2); c.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); c.arc(x1, y1, w1 / 2, a + PI / 2, a - PI / 2, true);
    c.lineTo(x0 - nx * w0 / 2, y0 - ny * w0 / 2); c.arc(x0, y0, w0 / 2, a - PI / 2, a + PI / 2, true); c.closePath(); };
  // membro com volume: largura na raiz, barriga do músculo (puxada para o lado bs) e ponta
  const mus = (x0, y0, x1, y1, w0, wm, w1, bs = 0) => c => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, a = Math.atan2(dy, dx);
    const P = (k, o) => [x0 + dx * k + nx * o, y0 + dy * k + ny * o], A = wm / 2 * 1.22 * (1 + bs * 0.28), B = wm / 2 * 1.22 * (1 - bs * 0.28);
    c.moveTo(...P(0, w0 / 2)); c.bezierCurveTo(...P(0.24, A), ...P(0.55, A), ...P(1, w1 / 2)); c.arc(x1, y1, w1 / 2, a + PI / 2, a - PI / 2, true);
    c.bezierCurveTo(...P(0.55, -B), ...P(0.24, -B), ...P(0, -w0 / 2)); c.arc(x0, y0, w0 / 2, a - PI / 2, a + PI / 2, true); c.closePath(); };
  // tipos de corpo: base (o de antes), A heroico (proporção do banner), B robusto (bloco), C encorpado (cartoon de cabeça maior)
  const BODIES = {
    base: { hs: 1, sw: 76, tw: 74, tb: 58, ua: [46, 46, 36], fa: [38, 38, 27], th: [54, 54, 40], sh: [40, 40, 26], hand: 1, foot: 1, neck: 38, st: 36, cp: 0, arms: 98 },
    A: { hs: 0.84, sw: 88, tw: 94, tb: 58, ua: [54, 66, 40], fa: [50, 56, 30], th: [60, 62, 40], sh: [42, 52, 24], hand: 1.35, foot: 1.25, neck: 48, st: 42, cp: 1, arms: 106, hip: -276, sh0: -440, leg: [142, 136], arm: [112, 104] },
    B: { hs: 0.98, sw: 88, tw: 98, tb: 88, ua: [66, 70, 58], fa: [60, 62, 50], th: [80, 80, 64], sh: [66, 66, 54], hand: 1.55, foot: 1.5, neck: 58, st: 46, cp: 0.4, arms: 108 },
    C: { hs: 1.14, sw: 82, tw: 88, tb: 72, ua: [58, 64, 46], fa: [52, 56, 38], th: [70, 72, 52], sh: [56, 60, 38], hand: 1.55, foot: 1.5, neck: 46, st: 42, cp: 0.6, arms: 102 },
  };
  const box = (x0, y0, x1, y1, m = 30) => [Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m];
  const rivet = (c, x, y, r = 3) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = BZ[3]; c.fill(); c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.4, 0, 7); c.fillStyle = 'rgba(255,236,190,.8)'; c.fill(); };
  const strap = (c, pts, w, col = LT[1]) => { line(c, pts, w + 3.6, INKC); line(c, pts, w, col); };

  function hand(c, x, y, a, col, sd, k = 1) { c.save(); c.translate(x, y); c.rotate(a); c.scale(k, sd * k);
    part(c, p => { p.moveTo(-6, -12); p.quadraticCurveTo(14, -15, 23, -9); p.quadraticCurveTo(30, 0, 23, 10); p.quadraticCurveTo(12, 15, -6, 12); p.closePath(); }, col[1], col[2], { dx: -4, dy: -4, lw: 3.4 });
    part(c, p => { p.moveTo(2, -9); p.quadraticCurveTo(10, -22, 21, -17); p.quadraticCurveTo(18, -8, 9, -5); p.closePath(); }, col[1], col[2], { dx: -3, dy: -3, lw: 3 });
    for (const k of [-3, 2.5, 7.5]) curve(c, 15, k, 21, k + 0.5, 26, k * 1.15, 1.6); c.restore(); }

  function pauldron(c, sx, sy, ex, ey, sd, k = 1) { const a = Math.atan2(ey - sy, ex - sx); c.save(); c.translate(sx, sy); c.rotate(a - PI / 2); c.scale(k, Math.sqrt(k));
    for (let i = 2; i >= 0; i--) { const yy = -10 + i * 17;
      part(c, p => { p.moveTo(-31, yy - 9); p.quadraticCurveTo(0, yy - 24, 31, yy - 9); p.lineTo(30, yy + 8); p.quadraticCurveTo(0, yy - 4, -30, yy + 8); p.closePath(); }, BZ[1], BZ[2], { dx: -6 * sd, dy: -5, hi: BZ[0], hx: 3 * sd, hy: 4, lw: 3.2 });
      rivet(c, -20, yy - 3, 2.6); rivet(c, 20, yy - 3, 2.6); }
    c.restore(); }

  function crest(c, t, P) { c.save(); c.translate(0, -80); c.rotate(Math.sin(t * 6) * 0.04 - (P.tilt || 0) * 0.6 + (P.crest || 0));
    const n = 34, pts = []; for (let i = 0; i <= n; i++) { const a = lerp(-0.8, 0.8, i / n), r = 92 + Math.sin(i * 1.3) * 4 + R(i, 4) * 7 - Math.abs(i / n - 0.5) * 16; pts.push([Math.sin(a) * r, -Math.cos(a) * r]); }
    const path = p => { p.moveTo(-9, 4); p.lineTo(pts[0][0], pts[0][1]); for (let i = 1; i <= n; i++) { const [qx, qy] = pts[i - 1], [px, py] = pts[i]; p.quadraticCurveTo((qx + px) / 2 * 0.95, (qy + py) / 2 * 0.95, px, py); } p.lineTo(9, 4); p.closePath(); };
    part(c, path, RD[1], RD[2], { dx: -10, dy: 2, hatch: [-90, -100, 90, 4], hi: RD[0], hx: 6, hy: 4 });
    c.save(); c.beginPath(); path(c); c.clip();
    for (let i = 0; i < 34; i++) { const a = lerp(-0.88, 0.88, R(i, 9)), r = 40 + R(i, 8) * 44, b = lerp(-6, 6, R(i, 7)); curve(c, b, 0, b + Math.sin(a) * r * 0.5, -r * 0.5, Math.sin(a) * r, -Math.cos(a) * r, 1.3, i % 3 ? 'rgba(40,8,6,.55)' : 'rgba(255,170,140,.35)'); }
    c.restore(); rr(c, -9, -6, 18, 14, 3); c.fillStyle = BZ[1]; c.fill(); sk(c, 2.6); c.restore(); }

  function eye(c, ex, ey, lx, ly, bl, fem) {
    const w = 13, h = (fem ? 6.6 : 5.4) * (1 - bl);
    if (bl > 0.8) { curve(c, ex - w, ey, ex, ey + 4, ex + w, ey, 3.2); return; }
    const alm = p => { p.moveTo(ex - w, ey); p.quadraticCurveTo(ex, ey - h * 1.9, ex + w, ey); p.quadraticCurveTo(ex, ey + h * 1.3, ex - w, ey); p.closePath(); };
    c.beginPath(); alm(c); c.fillStyle = '#e8dcc6'; c.fill(); c.save(); c.beginPath(); alm(c); c.clip();
    const ix = ex + lx * 5, iy = ey + ly * 2.4; c.beginPath(); c.arc(ix, iy, fem ? 5.4 : 4.8, 0, 7); c.fillStyle = '#4a2c18'; c.fill(); sk(c, 1.2);
    c.beginPath(); c.arc(ix, iy, 2.6, 0, 7); c.fillStyle = INKC; c.fill(); c.beginPath(); c.arc(ix - 1.8, iy - 1.9, 1.4, 0, 7); c.fillStyle = '#fff'; c.fill();
    c.fillStyle = 'rgba(60,30,20,.25)'; c.fillRect(ex - w, ey - h * 2, w * 2, h * 0.9); c.restore();
    curve(c, ex - w - 1, ey + 1, ex, ey - h * 1.9 - 1, ex + w + 2, ey - 1, fem ? 4 : 3.4);
    if (fem) curve(c, ex + w * Math.sign(ex || 1) * 0.6, ey - h, ex + w * 1.1 * Math.sign(ex || 1), ey - h - 2, ex + w * 1.3 * Math.sign(ex || 1), ey - h - 5, 2.2);
    curve(c, ex - w + 3, ey + 2, ex, ey + h * 1.3 + 0.5, ex + w - 2, ey + 1, 1.4, 'rgba(26,17,12,.7)');
    curve(c, ex - w + 2, ey - h - 5, ex, ey - h * 2 - 6, ex + w, ey - h - 3, 1.3, 'rgba(26,17,12,.55)');
    if (!fem) curve(c, ex - w * 0.6, ey + 9, ex, ey + 12, ex + w * 0.7, ey + 8, 1.2, 'rgba(26,17,12,.45)');
  }

  function mouth(c, kind, mx, my, fem) {
    const D = '#3a1410', T = '#efe6d2', lip = fem ? 'rgba(150,50,45,.55)' : null;
    if (kind === 'o') { c.beginPath(); c.ellipse(mx, my + 2, 9, 12, 0, 0, 7); c.fillStyle = D; c.fill(); sk(c, 2.6); curve(c, mx - 6, my + 17, mx, my + 19, mx + 6, my + 17, 1.4, 'rgba(26,17,12,.5)'); }
    else if (kind === 'open') { const p = q => q.ellipse(mx, my + 1, 17, 10, 0, 0, 7); c.beginPath(); p(c); c.fillStyle = D; c.fill(); c.save(); c.beginPath(); p(c); c.clip(); c.fillStyle = T; c.fillRect(mx - 18, my - 10, 36, 6); c.restore(); c.beginPath(); p(c); sk(c, 2.6); }
    else if (kind === 'grin') { const p = q => { q.moveTo(mx - 22, my - 4); q.quadraticCurveTo(mx, my + 2, mx + 22, my - 4); q.quadraticCurveTo(mx, my + 22, mx - 22, my - 4); q.closePath(); };
      c.beginPath(); p(c); c.fillStyle = D; c.fill(); c.save(); c.beginPath(); p(c); c.clip(); c.fillStyle = T; c.fillRect(mx - 24, my - 6, 48, 9); for (const k of [-12, -4, 4, 12]) line(c, [[mx + k, my - 6], [mx + k, my + 3]], 1.2); c.restore(); c.beginPath(); p(c); sk(c, 2.8);
      curve(c, mx - 26, my - 10, mx - 30, my - 2, mx - 26, my + 4, 1.6, 'rgba(26,17,12,.6)'); curve(c, mx + 26, my - 10, mx + 30, my - 2, mx + 26, my + 4, 1.6, 'rgba(26,17,12,.6)'); }
    else if (kind === 'smile') { curve(c, mx - 18, my - 4, mx, my + 10, mx + 18, my - 4, 3.2); curve(c, mx - 22, my - 9, mx - 25, my - 4, mx - 21, my, 1.6, 'rgba(26,17,12,.6)'); curve(c, mx + 22, my - 9, mx + 25, my - 4, mx + 21, my, 1.6, 'rgba(26,17,12,.6)'); }
    else if (kind === 'wavy') { c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(mx - 18 + i * 4.5, my + (i % 2 ? 3 : -2)); sk(c, 3); }
    else if (kind === 'side') { curve(c, mx - 15, my + 1, mx + 2, my + 4, mx + 16, my - 6, 3.2); }
    else if (kind === 'sad') { curve(c, mx - 16, my + 5, mx, my - 6, mx + 16, my + 5, 3.2); }
    else { curve(c, mx - 17, my + 1, mx, my - 1, mx + 17, my + 1, 3.2); line(c, [[mx - 17, my + 1], [mx - 19, my + 3]], 1.8); line(c, [[mx + 17, my + 1], [mx + 19, my + 3]], 1.8); }
    if (lip && kind !== 'o' && kind !== 'open' && kind !== 'grin') { c.beginPath(); c.ellipse(mx, my + 6, 10, 3.5, 0, 0, 7); c.fillStyle = lip; c.fill(); }
    if (kind !== 'grin' && kind !== 'open') curve(c, mx - 7, my + 9, mx, my + 11, mx + 7, my + 9, 1.4, 'rgba(26,17,12,.45)');
  }

  // cabeça na origem (centro do crânio); queixo em y≈67, topo em y≈-66
  function head(c, P, t, O, arm, fem, kid) {
    const S = O.skin, back = !!P.back, tn = P.turn || 0, fx = tn * 12, fy = (P.up || 0) * 5;
    const face = fem || kid
      ? p => { p.moveTo(-48, -24); p.bezierCurveTo(-51, 8, -48, 30, -36, 48); p.quadraticCurveTo(-20, 64, 0, 64); p.quadraticCurveTo(20, 64, 36, 48); p.bezierCurveTo(48, 30, 51, 8, 48, -24); p.bezierCurveTo(45, -80, -45, -80, -48, -24); p.closePath(); }
      : p => { p.moveTo(-49, -24); p.bezierCurveTo(-52, 6, -50, 26, -42, 42); p.quadraticCurveTo(-28, 64, 0, 67); p.quadraticCurveTo(28, 64, 42, 42); p.bezierCurveTo(50, 26, 52, 6, 49, -24); p.bezierCurveTo(46, -80, -46, -80, -49, -24); p.closePath(); };
    const H = O.hair, hc = H ? H.c : '#2a1a10';
    const neckGuard = p => { p.moveTo(-56, 0); p.quadraticCurveTo(-74, 26, -72, 40); p.lineTo(72, 40); p.quadraticCurveTo(74, 26, 56, 0); p.closePath(); };
    if (arm) part(c, neckGuard, BZ[2], BZ[3], { dx: -10, dy: -4 });
    if (!arm) for (const sd of [-1, 1]) part(c, p => { p.ellipse(sd * 49, 8, 9, 15, sd * 0.15, 0, 7); }, S[1], S[2], { dx: -3 * sd, dy: -2, lw: 3 });
    if (back) {
      if (arm) { part(c, p => { p.moveTo(-58, -14); p.bezierCurveTo(-60, -62, -32, -82, 0, -82); p.bezierCurveTo(32, -82, 60, -62, 58, -14); p.quadraticCurveTo(60, 22, 74, 42); p.lineTo(-74, 42); p.quadraticCurveTo(-60, 22, -58, -14); p.closePath(); }, BZ[1], BZ[2], { dx: -16, dy: -4, hatch: [-90, -95, 90, 50], hi: BZ[0], hx: 8, hy: 8 });
        for (const yy of [20, 30]) curve(c, -62, yy, 0, yy + 6, 62, yy, LI); for (const rx of [-40, 0, 40]) rivet(c, rx, 40 + Math.abs(rx) * -0.05); curve(c, 0, -86, 4, -40, 0, 10, LI); }
      else { part(c, face, S[1], S[2], { dx: -12, dy: -4 });
        if (O.hat === 'scarf') part(c, p => { p.moveTo(-58, 56); p.bezierCurveTo(-72, -40, -40, -96, 0, -94); p.bezierCurveTo(40, -96, 72, -40, 58, 56); p.quadraticCurveTo(0, 74, -58, 56); p.closePath(); }, O.hatC || '#a84a4a', dk(O.hatC || '#a84a4a', 0.35), { dx: -14, dy: -4, hatch: [-80, -100, 80, 80] });
        else { const long = H && H.style === 'long'; part(c, p => { p.moveTo(-52, 0); p.bezierCurveTo(-58, -74, 58, -74, 52, 0); p.quadraticCurveTo(54, long ? 70 : 30, long ? 58 : 40, long ? 96 : 44); p.quadraticCurveTo(0, long ? 108 : 56, long ? -58 : -40, long ? 96 : 44); p.quadraticCurveTo(-54, long ? 70 : 30, -52, 0); p.closePath(); }, hc, dk(hc, 0.35), { dx: -12, dy: -6, hatch: [-70, -80, 70, 110] });
          for (let i = -3; i <= 3; i++) curve(c, i * 9, -60, i * 15, -10, i * 13, long ? 90 : 36, 1.3, 'rgba(10,6,4,.55)');
          if (H && H.style === 'bun') part(c, p => p.arc(0, -40, 22, 0, 7), hc, dk(hc, 0.35), { dx: -6, dy: -4 });
          if (O.hat === 'cap') part(c, p => { p.moveTo(-55, -20); p.bezierCurveTo(-56, -82, 56, -82, 55, -20); p.quadraticCurveTo(0, -8, -55, -20); p.closePath(); }, O.hatC || '#2a3a5a', dk(O.hatC || '#2a3a5a', 0.4), { dx: -12, dy: -4 }); } }
    } else {
      part(c, face, S[1], S[2], { dx: -14, dy: -4, hatch: [-60, -70, 60, 72] });
      c.save(); c.beginPath(); face(c); c.clip();
      for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 21 + fx, -3 - fy, 18, 10, 0, 0, 7); c.fillStyle = 'rgba(90,50,30,.24)'; c.fill(); }
      if (!fem && !kid) { c.fillStyle = 'rgba(50,40,48,.16)'; c.beginPath(); c.ellipse(fx * 0.5, 50, 46, 24, 0, 0, 7); c.fill();
        for (let i = 0; i < 80; i++) { const px = (R(i, 1) - 0.5) * 92 + fx * 0.5, py = 32 + R(i, 2) * 36; if (Math.abs(px - fx * 0.8) < 16 && Math.abs(py - 46) < 7) continue; c.fillStyle = 'rgba(30,20,22,.45)'; c.fillRect(px, py, 1.5, 1.5); } }
      for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 34 + fx, 30, 10, 6, 0, 0, 7); c.fillStyle = fem || kid ? 'rgba(200,90,80,.22)' : 'rgba(150,70,50,.12)'; c.fill(); }
      c.restore();
      const [lx, ly] = P.look || [0, 0], b = (P.brow || 0) + (arm ? -0.32 : 0), bl = P.blink || 0;
      for (const sd of [-1, 1]) eye(c, sd * 21 + fx, 3 - fy, lx, ly, bl, fem);
      for (const sd of [-1, 1]) { c.save(); c.translate(sd * 21 + fx, -13 - fy - Math.max(0, b) * 3 - (P.browUp && sd === P.browUp ? 6 : 0)); c.rotate(sd * b * 0.32); c.scale(-sd, 1);
        const th = fem || kid ? 0.55 : 1; c.beginPath(); c.moveTo(-16, 1); c.quadraticCurveTo(-2, -5 * th - 1, 14, -3 * th - 1); c.lineTo(15, 4 * th); c.quadraticCurveTo(0, 2 * th, -16, 3 * th + 1); c.closePath(); c.fillStyle = H && !arm ? dk(hc, 0.3) : INKC; c.fill(); c.restore(); }
      // nariz: linha da ponte do lado da sombra, sombra chapada e narinas
      c.beginPath(); c.moveTo(fx + 4, -4 - fy); c.quadraticCurveTo(fx + 10, 14 - fy, fx + 12, 26 - fy); c.lineTo(fx + 3, 31 - fy); c.closePath(); c.fillStyle = 'rgba(110,70,40,.35)'; c.fill();
      curve(c, fx + 4, -6 - fy, fx + 9, 12 - fy, fx + 10, 24 - fy, 1.8);
      curve(c, fx - 11, 25 - fy, fx - 9, 31 - fy, fx - 3, 30 - fy, 2.2); curve(c, fx + 3, 30 - fy, fx + 9, 31 - fy, fx + 11, 25 - fy, 2.2);
      curve(c, fx - 4, 32 - fy, fx, 34 - fy, fx + 4, 32 - fy, 1.5, 'rgba(26,17,12,.6)');
      if (!fem && !kid) { for (const sd of [-1, 1]) { curve(c, fx + sd * 15, 28 - fy, fx + sd * 23, 38 - fy, fx + sd * 21, 49 - fy, 1.4, 'rgba(26,17,12,.5)'); curve(c, sd * 42 + fx * 0.5, 12, sd * 37, 24, sd * 28, 27, 1.3, 'rgba(26,17,12,.4)'); }
        curve(c, fx * 0.8 - 6, 60, fx * 0.8, 63, fx * 0.8 + 6, 60, 1.4, 'rgba(26,17,12,.5)'); }
      mouth(c, P.mouth || 'line', fx * 0.8, 46 - fy, fem);
      if (P.sweat) { const sy = (t * 40) % 30; c.beginPath(); c.moveTo(44, -30 + sy); c.quadraticCurveTo(54, -10 + sy, 44, -4 + sy); c.quadraticCurveTo(34, -10 + sy, 44, -30 + sy); c.fillStyle = '#cfeeff'; c.fill(); sk(c, 2); }
      if (arm) helmetFront(c);
      else if (O.hat === 'scarf') { const sc = O.hatC || '#a84a4a';
        part(c, p => { p.moveTo(-58, 52); p.bezierCurveTo(-72, -40, -40, -96, 0, -94); p.bezierCurveTo(40, -96, 72, -40, 58, 52); p.quadraticCurveTo(52, 16, 47, -22); p.quadraticCurveTo(30, -52, 0, -50); p.quadraticCurveTo(-30, -52, -47, -22); p.quadraticCurveTo(-52, 16, -58, 52); p.closePath(); }, sc, dk(sc, 0.35), { dx: -14, dy: -4, hatch: [-80, -100, 80, 60], hi: 'rgba(255,230,200,.18)', hx: 5, hy: 5 });
        for (const sd of [-1, 1]) curve(c, sd * 30, -70, sd * 60, -30, sd * 54, 40, 1.4, 'rgba(26,17,12,.5)');
        part(c, p => { p.moveTo(-14, 58); p.lineTo(14, 58); p.lineTo(8, 84); p.lineTo(-6, 82); p.closePath(); }, sc, dk(sc, 0.35), { dx: -4, dy: -2, lw: 3 }); }
      else if (H) hairFront(c, O, hc);
    }
    if (arm) crest(c, t, P);
  }
  function helmetFront(c) {
    part(c, p => { p.moveTo(-58, -14); p.bezierCurveTo(-60, -62, -32, -82, 0, -82); p.bezierCurveTo(32, -82, 60, -62, 58, -14); p.quadraticCurveTo(0, -30, -58, -14); p.closePath(); }, BZ[1], BZ[2], { dx: -16, dy: -4, hatch: [-70, -95, 70, -10], hi: BZ[0], hx: 8, hy: 8 });
    curve(c, -52, -46, 0, -60, 52, -46, 2.6); curve(c, -50, -42, 0, -56, 50, -42, 1.4, 'rgba(255,236,190,.4)'); rivet(c, -50, -45, 2.6); rivet(c, 50, -45, 2.6);
    for (let i = 0; i < 5; i++) { const px = (R(i, 31) - 0.5) * 80, py = -70 + R(i, 32) * 40; line(c, [[px, py], [px + 8 + R(i, 33) * 6, py + 3]], 1.2, 'rgba(255,236,190,.4)'); }
    curve(c, 0, -80, 3, -56, 0, -32, LI);
    part(c, p => { p.moveTo(-64, -16); p.quadraticCurveTo(0, -36, 64, -16); p.lineTo(62, -7); p.quadraticCurveTo(0, -26, -62, -7); p.closePath(); }, BZ[1], BZ[2], { dx: -6, dy: -3, hi: BZ[0], hx: 2, hy: 3, lw: 3.4 });
    for (const rx of [-44, -22, 0, 22, 44]) rivet(c, rx, -16 - 10 * (1 - (rx / 64) ** 2) + 4, 2.6);
    for (const sd of [-1, 1]) { const g = p => { p.moveTo(sd * 57, -12); p.quadraticCurveTo(sd * 61, 20, sd * 50, 52); p.quadraticCurveTo(sd * 40, 61, sd * 31, 52); p.quadraticCurveTo(sd * 35, 36, sd * 30, 22); p.quadraticCurveTo(sd * 39, 8, sd * 40, -10); p.closePath(); };
      part(c, g, BZ[1], BZ[2], { dx: -7, dy: -4, hatch: [sd * 30 - 30, -14, sd * 60 + 30, 62], hi: BZ[0], hx: 3, hy: 3, lw: 3.6 });
      curve(c, sd * 47, -2, sd * 50, 24, sd * 42, 46, 1.6, 'rgba(26,17,12,.6)'); rivet(c, sd * 49, -3, 2.6); rivet(c, sd * 41, 44, 2.4); }
  }
  function hairFront(c, O, hc) { const st = O.hair.style, sh = dk(hc, 0.4);
    if (O.hat === 'cap') { const cc = O.hatC || '#2a3a5a';
      part(c, p => { p.moveTo(-52, -6); p.bezierCurveTo(-56, -40, -50, -20, -49, -10); p.closePath(); }, hc, sh, { lw: 2 });
      part(c, p => { p.moveTo(-55, -22); p.bezierCurveTo(-57, -86, 57, -86, 55, -22); p.quadraticCurveTo(0, -36, -55, -22); p.closePath(); }, cc, dk(cc, 0.4), { dx: -14, dy: -4, hatch: [-70, -90, 70, -10], hi: 'rgba(255,255,255,.12)', hx: 6, hy: 6 });
      curve(c, 0, -80, 2, -50, 0, -30, 1.6, 'rgba(26,17,12,.6)');
      part(c, p => { p.moveTo(-60, -20); p.quadraticCurveTo(0, -4, 60, -20); p.lineTo(56, -30); p.quadraticCurveTo(0, -16, -56, -30); p.closePath(); }, dk(cc, 0.15), dk(cc, 0.5), { dx: -4, dy: -3, lw: 3.4 }); return; }
    if (st === 'bun') part(c, p => p.arc(0, -84, 22, 0, 7), hc, sh, { dx: -6, dy: -4, hatch: [-30, -110, 30, -60] });
    const fem = st === 'long' || st === 'bun';
    const cap = fem
      ? p => { p.moveTo(-52, 4); p.bezierCurveTo(-58, -74, -30, -86, 0, -84); p.bezierCurveTo(30, -86, 58, -74, 52, 4); p.quadraticCurveTo(46, -30, 30, -42); p.quadraticCurveTo(10, -52, 2, -44); p.quadraticCurveTo(-14, -52, -32, -42); p.quadraticCurveTo(-46, -30, -52, 4); p.closePath(); }
      : p => { p.moveTo(-51, -8); p.bezierCurveTo(-57, -72, -30, -88, 0, -86); p.bezierCurveTo(34, -88, 59, -68, 51, -8); p.lineTo(46, -24); p.quadraticCurveTo(36, -42, 18, -38); p.quadraticCurveTo(4, -46, -10, -36); p.quadraticCurveTo(-30, -44, -42, -28); p.closePath(); };
    part(c, cap, hc, sh, { dx: -14, dy: -5, hatch: [-70, -100, 70, 10], hi: 'rgba(255,240,220,.16)', hx: 5, hy: 6 });
    if (st === 'curly') for (let k = 0; k <= 9; k++) { const a = PI + 0.15 + k / 9 * (PI - 0.3), cx = Math.cos(a) * 54, cy = -24 + Math.sin(a) * 56; part(c, p => p.arc(cx, cy, 13, 0, 7), hc, sh, { dx: -4, dy: -3, lw: 2.6 }); c.beginPath(); c.arc(cx + 1, cy + 1, 5, 0.5, 4); sk(c, 1.2, 'rgba(10,6,4,.6)'); }
    else { for (let i = -3; i <= 3; i++) curve(c, i * 10, -80, i * 14 + 4, -64, i * 12 + (fem ? i * 2 : 6), fem ? -40 : -34, 1.3, 'rgba(10,6,4,.6)');
      if (!fem) for (const sd of [-1, 1]) part(c, p => { p.moveTo(sd * 51, -12); p.lineTo(sd * 46, -12); p.lineTo(sd * 47, 10); p.lineTo(sd * 51, 8); p.closePath(); }, hc, sh, { lw: 2 }); }
  }

  window.figureComic = function (c, x, y, s, P, t, O = HERO) {
    if (!P.only && !P.noShadow && Math.abs(P.lean || 0) < 0.5) { const lift = Math.max(0, -(P.drop || 0)) / 220;
      c.save(); c.fillStyle = `rgba(0,0,0,${0.32 * (1 - Math.min(0.7, lift))})`; c.beginPath(); c.ellipse(x + 18 * s, y - 6 * s, 120 * s * (1 - lift * 0.4), 24 * s * (1 - lift * 0.4), 0, 0, PI * 2); c.fill(); c.restore(); }
    const sq = P.sq || 0, drop = (P.drop || 0) * 1.2, br = Math.sin(t * 2.4 + (O.ph || 0)) * 2.2;
    const arm = !!O.helmet, st = O.hair && O.hair.style, fem = !arm && (O.fem || st === 'long' || st === 'bun'), kid = !!O.kid, back = !!P.back, S = O.skin;
    c.save(); c.translate(x, y); c.scale(s * (1 - sq * 0.5) * (P.flip ? -1 : 1), s * (1 + sq)); c.rotate(P.lean || 0);
    const B0 = BODIES[O.body || window.BODY || 'base'] || BODIES.base, bk = arm ? 1 : fem ? 0.8 : 0.9, BS = BODIES.base, mixB = (a, b, k) => Array.isArray(a) ? a.map((v, i) => b[i] + (v - b[i]) * k) : b + (a - b) * k;
    const B = arm ? B0 : { ...B0, ...Object.fromEntries(['ua', 'fa', 'th', 'sh', 'tw', 'tb', 'neck', 'hand', 'foot'].map(k => [k, mixB(B0[k], BS[k], k === 'tb' ? 1 : bk * (fem && (k === 'ua' || k === 'fa') ? 0.55 : 1))])), sw: mixB(B0.sw, BS.sw, fem ? 0.5 : 0.9) }, cp = B.cp, LG = B.leg || [128, 122], AR = B.arm || [104, 96];
    const hipY = (B.hip || -250) + drop, shY = (B.sh0 || -420) + drop - br * 0.6, hy = shY - 90 - (P.up || 0) * 6 - br * 0.4;
    const longHair = !arm && st === 'long' && !back && O.hat !== 'scarf';
    const headAt = (pre) => { c.save(); c.translate((P.turn || 0) * 6, hy); c.rotate(P.tilt || 0); { const k = (kid ? 1.24 : 1) * B.hs; if (k !== 1) { c.translate(0, 60); c.scale(k, k); c.translate(0, -60); } }
      if (pre) { const hc = O.hair.c; part(c, p => { p.moveTo(-50, -40); p.quadraticCurveTo(-72, 40, -64, 104); p.quadraticCurveTo(0, 116, 64, 104); p.quadraticCurveTo(72, 40, 50, -40); p.closePath(); }, hc, dk(hc, 0.35), { dx: -10, dy: -6, hatch: [-80, -40, 80, 120] }); for (let i = -2; i <= 2; i++) curve(c, i * 22, 10, i * 30, 60, i * 28, 104, 1.3, 'rgba(10,6,4,.55)'); }
      else head(c, P, t, O, arm, fem, kid); c.restore(); };
    if (P.only === 'crest') { if (arm) { c.save(); c.translate((P.turn || 0) * 6, hy); c.rotate(P.tilt || 0); crest(c, t, P); c.restore(); } c.restore(); return; }
    const cw = Math.sin(t * 4.2) * 8 * (P.cape ?? 1) + Math.sin(t * 2.1 + 1) * 5;
    const cape = p => { p.moveTo(-74, shY - 10); p.bezierCurveTo(-104, shY + 90, -120 + cw, -220, -120 + cw, -116);
      for (let i = 0; i <= 9; i++) { const xx = lerp(-120 + cw, 120 + cw * 0.6, i / 9); p.lineTo(xx, -116 + Math.sin(i * 1.9 + t * 4) * 5 + (i % 2 ? 16 : 0) + R(i, 3) * 9); }
      p.bezierCurveTo(120, -220, 104, shY + 90, 74, shY - 10); p.closePath(); };
    const legs = [-1, 1].map(sd => { const [fdx, lift] = (sd < 0 ? P.fL : P.fR) || [0, 0]; const fx = sd * B.st + fdx + cp * 10 * (sd < 0 ? 1 : -0.4), fy = -16 - lift, hx0 = sd * (30 + (B.st - 36) * 0.5), hy0 = hipY + sd * cp * 6;
      const [kx, ky] = ik(hx0, hy0, fx, fy, LG[0], LG[1], -sd * 0.35); return { sd, kx, ky, fx, fy, hx0, hy0 }; });
    const drawLeg = L => { const ax = L.fx, ay = L.fy - 12;
      const FT = () => { c.save(); c.translate(ax, ay + 26); c.scale(B.foot, B.foot); c.translate(-ax, -ay - 26); };
      if (arm) { part(c, mus(L.kx, L.ky, ax, ay, ...B.sh, -L.sd * 0.6), S[1], S[2], { dx: -7, dy: 0, hatch: box(L.kx, L.ky, ax, ay) });
        for (let i = 0; i < 4; i++) { const k = 0.42 + i * 0.16, px = lerp(L.kx, ax, k), py = lerp(L.ky, ay, k); const hw = lerp(B.sh[1], B.sh[2], k) * 0.42; strap(c, [[px - hw, py - 5 + (i % 2) * 8], [px + hw, py + 3 - (i % 2) * 8]], 3.4); }
        FT(); part(c, p => { p.moveTo(ax - 16, ay); p.quadraticCurveTo(ax - 20, ay + 20, ax - 12, ay + 24); p.lineTo(ax + 12, ay + 24); p.quadraticCurveTo(ax + 20, ay + 20, ax + 16, ay); p.closePath(); }, S[1], S[2], { dx: -4, dy: -3, lw: 3.4 });
        rr(c, ax - 19, ay + 21, 38, 8, 3); c.fillStyle = LT[2]; c.fill(); sk(c, 2.6); strap(c, [[ax - 15, ay + 10], [ax + 15, ay + 14]], 3); c.restore(); }
      else { const pc = O.legs;
        part(c, mus(L.kx, L.ky, ax, ay, B.sh[0] + 2, B.sh[0] + 4, B.sh[2] + 8, 0), pc[1], pc[2], { dx: -8, dy: 0, hatch: box(L.kx, L.ky, ax, ay) });
        FT(); part(c, p => rr(p, ax - 19, ay - 6, 38, 34, 12), O.boots[0], O.boots[1], { dx: -5, dy: -4, hi: 'rgba(255,240,220,.18)', hx: 3, hy: 3, lw: 3.6 }); line(c, [[ax - 18, ay + 22], [ax + 18, ay + 22]], 1.6); c.restore(); }
      const tc = arm ? S : O.legs; part(c, arm ? mus(L.hx0, L.hy0, L.kx, L.ky, ...B.th, L.sd * 0.5) : mus(L.hx0, L.hy0, L.kx, L.ky, B.th[0] + 2, B.th[1] + 2, B.th[2] + 4, 0), tc[1], tc[2], { dx: -9, dy: 0, hatch: box(L.hx0, L.hy0, L.kx, L.ky) });
      if (!arm) { curve(c, L.kx - 14, L.ky - 6, L.kx, L.ky + 2, L.kx + 12, L.ky - 8, 1.5, 'rgba(26,17,12,.6)'); curve(c, L.kx - 10, L.ky + 10, L.kx + 2, L.ky + 14, L.kx + 12, L.ky + 6, 1.3, 'rgba(26,17,12,.5)'); }
      else curve(c, L.kx - 10, L.ky + 2, L.kx, L.ky + 8, L.kx + 10, L.ky + 2, 1.5, 'rgba(26,17,12,.55)'); };
    const sw = (((P.fL || [0])[0]) + ((P.fR || [0])[0])) * 0.25;
    const skirt = (top, hem, w0, w1, col) => { const path = p => { p.moveTo(-w0, top); p.lineTo(w0, top); p.lineTo(w1 + sw, hem);
        for (let i = 8; i >= 0; i--) p.lineTo(lerp(-w1, w1, i / 8) + sw, hem + (i % 2 ? 6 : 0) + Math.sin(i * 2.3 + t * 3) * 2); p.closePath(); };
      part(c, path, col[1], col[2], { dx: -16, dy: -4, hatch: [-w1 - 20, top, w1 + 20, hem + 10] });
      for (let i = -2; i <= 2; i++) curve(c, i * 20, top + 14, i * 22 + sw * 0.5, (top + hem) / 2, i * 26 + sw, hem - 2, 1.5, 'rgba(26,17,12,.55)'); };
    const drawArm = sd => { const sx = sd * B.sw, sy = shY + 8 - sd * cp * 5, h = sd < 0 ? P.hL : P.hR, [tx, ty] = h ? [h[0] * (h[0] * sd > 60 ? B.sw / 76 : 1), h[1] * 1.2] : [sd * B.arms, shY + 8 + (AR[0] + AR[1]) * 0.985 + sd * cp * 4];
      const [ex, ey, hx, hy2] = ik(sx, sy, tx, ty, AR[0], AR[1], sd < 0 ? 'auto-' : 'auto+'), fa = Math.atan2(hy2 - ey, hx - ex);
      if (arm) { part(c, mus(sx, sy, ex, ey, ...B.ua, -sd * 0.5), S[1], S[2], { dx: -8, dy: -2, hatch: box(sx, sy, ex, ey) });
        part(c, taper(sx, sy, lerp(sx, ex, 0.45), lerp(sy, ey, 0.45), B.ua[0] + 4, B.ua[1] * 1.12), RD[1], RD[2], { dx: -8, dy: -3 });
        pauldron(c, sx, sy, ex, ey, sd, Math.min(1.22, B.ua[1] / 46)); }
      else { part(c, taper(sx, sy, ex, ey, B.ua[0] + 4, B.ua[2] + 12), O.sleeve[1], O.sleeve[2], { dx: -8, dy: -2, hatch: box(sx, sy, ex, ey) });
        curve(c, lerp(sx, ex, 0.4) - 8, lerp(sy, ey, 0.4), lerp(sx, ex, 0.55), lerp(sy, ey, 0.55) + 4, lerp(sx, ex, 0.7) + 8, lerp(sy, ey, 0.7), 1.4, 'rgba(26,17,12,.5)'); }
      const fore = arm ? S : (O.fore || O.sleeve); part(c, mus(ex, ey, hx, hy2, ...B.fa, -sd * 0.4), fore[1], fore[2], { dx: -6, dy: -2, hatch: box(ex, ey, hx, hy2) });
      if (arm) { const a0 = 0.42, a1 = 0.94; part(c, taper(lerp(ex, hx, a0), lerp(ey, hy2, a0), lerp(ex, hx, a1), lerp(ey, hy2, a1), B.fa[1] * 0.92 + 4, B.fa[2] + 6), LT[1], LT[2], { dx: -5, dy: -2, hi: LT[0], hx: 2, hy: 2, lw: 3 });
        for (const k of [0.55, 0.7, 0.85]) { const px = lerp(ex, hx, k), py = lerp(ey, hy2, k), nx = -Math.sin(fa), ny = Math.cos(fa); line(c, [[px - nx * 12, py - ny * 12], [px + nx * 12, py + ny * 12]], 1.4, 'rgba(255,230,190,.45)'); } }
      else if (!O.hands && fore !== O.sleeve) { const px = lerp(ex, hx, 0.02), py = lerp(ey, hy2, 0.02); }
      if (P.hold && P.hold[sd < 0 ? 0 : 1]) P.hold[sd < 0 ? 0 : 1](c, hx, hy2);
      hand(c, hx, hy2, fa, O.hands || S, -sd, B.hand); };
    const torsoP = (w, wb, top, bot) => p => { p.moveTo(-w, top); p.bezierCurveTo(-w - 12, top + 58, -wb - 12, bot - 46, -wb, bot); p.quadraticCurveTo(0, bot + 10, wb, bot); p.bezierCurveTo(wb + 12, bot - 46, w + 12, top + 58, w, top); p.quadraticCurveTo(0, top - 16, -w, top); p.closePath(); };
    const drawTorso = () => {
      const kx = arm ? B.tw / 74 : (B.tw - 6) / 68; c.save(); c.scale(kx, 1);
      if (arm) { const tp = torsoP(74, B.tb / kx, shY - 8, hipY + 4);
        part(c, tp, BZ[1], BZ[2], { dx: -26, dy: -8, hatch: [-100, shY - 30, 100, hipY + 20], hi: BZ[0], hx: 10, hy: 10 });
        c.save(); c.beginPath(); tp(c); c.clip();
        if (!back) { line(c, [[0, shY - 16], [0, shY + 90]], 2.6); for (const sd of [-1, 1]) { curve(c, sd * 72, shY + 26, sd * 44, shY + 98, sd * 4, shY + 90, LI); curve(c, sd * 70, shY + 6, sd * 34, shY + 28, sd * 6, shY + 14, 1.6, 'rgba(26,17,12,.6)'); rivet(c, sd * 22, shY + 10); rivet(c, sd * 54, shY + 52); } }
        else line(c, [[0, shY - 14], [0, hipY]], 2.6);
        for (let i = 0; i < 5; i++) { const yy = lerp(shY + (back ? 40 : 96), hipY - 8, i / 4); c.beginPath(); c.moveTo(-100, yy - 6); c.quadraticCurveTo(0, yy + 10, 100, yy - 6); c.lineTo(100, yy - 1); c.quadraticCurveTo(0, yy + 15, -100, yy - 1); c.closePath(); c.fillStyle = 'rgba(40,26,12,.28)'; c.fill();
          curve(c, -100, yy - 6, 0, yy + 10, 100, yy - 6, LI + 0.6); curve(c, -100, yy - 2, 0, yy + 14, 100, yy - 2, 1.6, 'rgba(255,232,180,.35)'); rivet(c, -46, yy + 2); rivet(c, 46, yy + 2); }
        for (let i = 0; i < 7; i++) { const a = R(i, 21) * 6, px = (R(i, 22) - 0.5) * 110, py = lerp(shY, hipY, R(i, 23)); line(c, [[px, py], [px + Math.cos(a) * 12, py + Math.sin(a) * 6]], 1.2, 'rgba(255,236,190,.45)'); }
        if (!back) { strap(c, [[-50, shY - 4], [56, hipY - 8]], 12); c.save(); c.setLineDash([3, 5]); line(c, [[-46, shY + 4], [52, hipY - 14]], 1.2, 'rgba(255,225,180,.6)'); c.restore(); }
        c.restore(); c.beginPath(); tp(c); sk(c);
        c.restore(); c.save(); c.scale(B.tb / 58, 1); rr(c, -62, hipY - 18, 124, 22, 5); c.fillStyle = LT[1]; c.fill(); sk(c, 3.2);
        for (let i = -2; i <= 2; i++) { part(c, p => rr(p, i * 23 - 9, hipY - 16, 18, 18, 3), BZ[1], BZ[2], { dx: -3, dy: -3, hi: BZ[0], hx: 2, hy: 2, lw: 2.4 }); rivet(c, i * 23, hipY - 7, 2.4); } }
      else { const w = fem ? 64 : 68, wb = (fem ? Math.max(50, B.tb - 10) : Math.max(62, B.tb + 4)) / kx, tp = torsoP(w, wb, shY - 8, hipY + 14), T = O.top;
        part(c, tp, T[1], T[2], { dx: -22, dy: -8, hatch: [-100, shY - 30, 100, hipY + 30], hi: T[0], hx: 8, hy: 8 });
        c.save(); c.beginPath(); tp(c); c.clip();
        for (const sd of [-1, 1]) curve(c, sd * 60, shY + 40, sd * 40, shY + 70, sd * 44, shY + 104, 1.5, 'rgba(26,17,12,.55)');
        curve(c, -40, hipY - 8, -20, hipY - 22, 4, hipY - 12, 1.4, 'rgba(26,17,12,.5)'); curve(c, 10, hipY - 4, 30, hipY - 16, 46, hipY - 6, 1.4, 'rgba(26,17,12,.5)');
        if (!back) { if (fem) { curve(c, -30, shY + 70, -10, shY + 84, 0, shY + 76, 1.5, 'rgba(26,17,12,.5)'); curve(c, 0, shY + 76, 10, shY + 84, 30, shY + 70, 1.5, 'rgba(26,17,12,.5)'); }
          else { line(c, [[0, shY + 20], [0, hipY + 10]], 1.6, 'rgba(26,17,12,.65)'); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-5, shY + 40 + i * 34, 2.8, 0, 7); c.fillStyle = dk(T[1], 0.5); c.fill(); }
            c.beginPath(); rr(c, 22, shY + 40, 26, 26, 3); sk(c, 1.5, 'rgba(26,17,12,.6)'); } }
        c.restore(); c.beginPath(); tp(c); sk(c);
        if (!back) { if (fem) { c.beginPath(); c.moveTo(-26, shY - 18); c.quadraticCurveTo(0, shY + 22, 26, shY - 18); sk(c, 2.6); }
          else for (const sd of [-1, 1]) part(c, p => { p.moveTo(sd * 4, shY + 20); p.lineTo(sd * 30, shY - 18); p.lineTo(sd * 40, shY + 8); p.closePath(); }, T[0], T[2], { dx: -3 * sd, dy: -2, lw: 2.6 }); } }
      c.restore();
    };
    const neck = () => { part(c, taper(0, shY - 2, 0, hy + 36, B.neck, B.neck - 6), S[1], S[2], { dx: -8, dy: 0 });
      c.save(); c.beginPath(); taper(0, shY - 2, 0, hy + 36, B.neck, B.neck - 6)(c); c.clip(); c.fillStyle = 'rgba(90,50,30,.4)'; c.fillRect(-30, hy + 50, 60, 26); c.restore();
      if (!fem && !kid && !back) curve(c, -2, hy + 82, 2, hy + 86, 3, hy + 92, 1.4, 'rgba(26,17,12,.5)'); };
    const drape = () => { c.save(); c.scale(B.sw / 76, 1); const d = p => { p.moveTo(-90, shY + 18); p.quadraticCurveTo(-82, shY - 24, -40, shY - 26); p.quadraticCurveTo(0, shY - 12, 40, shY - 26); p.quadraticCurveTo(82, shY - 24, 90, shY + 18); p.quadraticCurveTo(52, shY + 44, 0, shY + 36); p.quadraticCurveTo(-52, shY + 44, -90, shY + 18); p.closePath(); };
      part(c, d, RD[1], RD[2], { dx: -16, dy: -8, hatch: [-100, shY - 30, 100, shY + 50], hi: RD[0], hx: 5, hy: 6 });
      for (const k of [-60, -30, 20, 52]) curve(c, k, shY - 14, k + 8, shY + 8, k + 2, shY + 30, 1.6, 'rgba(30,6,4,.6)');
      curve(c, -70, shY + 4, 0, shY + 22, 70, shY + 4, 1.6, 'rgba(30,6,4,.55)');
      part(c, p => p.arc(-54, shY + 18, 12, 0, 7), BZ[1], BZ[2], { dx: -4, dy: -3, hi: BZ[0], hx: 3, hy: 3, lw: 3 }); c.beginPath(); c.arc(-54, shY + 18, 6.5, 0, 7); sk(c, 1.4); rivet(c, -54, shY + 18, 2.4); c.restore(); };
    const capeFolds = (front) => { c.save(); c.beginPath(); cape(c); c.clip();
      for (let i = -2; i <= 2; i++) { const x0 = i * 26, x1 = i * 46 + cw * (0.6 + i * 0.1); c.beginPath(); c.moveTo(x0, shY + 20); c.quadraticCurveTo(x0 + i * 10 + cw * 0.3, -260, x1, -110); c.lineTo(x1 + 12, -110); c.quadraticCurveTo(x0 + i * 10 + 10 + cw * 0.3, -260, x0 + 4, shY + 20); c.closePath(); c.fillStyle = front ? 'rgba(20,4,2,.35)' : 'rgba(10,2,2,.4)'; c.fill();
        curve(c, x0, shY + 20, x0 + i * 10 + cw * 0.3, -260, x1, -110, 1.6, 'rgba(20,4,2,.7)'); }
      c.restore(); };

    if (!back) {
      if (longHair) headAt(true);
      if (arm) { c.save(); c.scale(B.sw / 76, 1); part(c, cape, RD[2], RD[3], { dx: -14, dy: 0, lw: LW }); capeFolds(false); c.restore(); }
      for (const L of legs) drawLeg(L);
      if (arm) { skirt(hipY - 6, hipY + 78, B.tb, B.tb + 12 + (B.st - 36), RD);
        for (let i = 0; i < 7; i++) { const px = (-54 + i * 18) * B.tb / 58 + sw * 0.3; part(c, p => rr(p, px - 8, hipY - 4, 16, 64, 4), LT[1], LT[2], { dx: -4, dy: -2, hi: LT[0], hx: 2, hy: 2, lw: 2.6 }); rivet(c, px, hipY + 52, 3); } }
      else if (fem) skirt(hipY - 6, hipY + 118, Math.max(56, B.tb - 4), 82 + (B.tb - 58) * 0.6, O.top);
      drawTorso(); neck(); drawArm(-1); drawArm(1); if (arm) drape(); headAt();
    } else {
      for (const L of legs) drawLeg(L);
      if (arm) skirt(hipY - 6, hipY + 78, B.tb, B.tb + 12 + (B.st - 36), RD); else if (fem) skirt(hipY - 6, hipY + 118, Math.max(56, B.tb - 4), 82 + (B.tb - 58) * 0.6, O.top);
      drawArm(-1); drawArm(1); drawTorso(); neck();
      if (arm) { c.save(); c.scale(B.sw / 76, 1); part(c, cape, RD[1], RD[2], { dx: -18, dy: 0, hatch: [-130, shY - 20, 130, -90], hi: RD[0], hx: 8, hy: 0 }); capeFolds(true);
        part(c, p => { p.moveTo(-84, shY + 14); p.quadraticCurveTo(-80, shY - 26, -40, shY - 28); p.quadraticCurveTo(0, shY - 22, 40, shY - 28); p.quadraticCurveTo(80, shY - 26, 84, shY + 14); p.quadraticCurveTo(0, shY + 40, -84, shY + 14); p.closePath(); }, RD[1], RD[2], { dx: -12, dy: -6, hi: RD[0], hx: 4, hy: 5 }); c.restore(); }
      headAt();
    }
    // sujeira e manchas de aquarela, só por cima do próprio desenho
    if (P.grime !== false) { c.save(); c.globalCompositeOperation = 'source-atop'; const sd = (O.ph || 0) * 7 + (arm ? 1 : 3), k = arm ? 1.5 : 0.8;
      for (let i = 0; i < 70; i++) { const gx = (R(i, sd) - 0.5) * 230, gy = -R(i, sd + 1) * 650, r = 2 + R(i, sd + 2) * 7; c.fillStyle = `rgba(40,26,16,${(0.04 + R(i, sd + 3) * 0.1) * k})`; c.beginPath(); c.ellipse(gx, gy, r, r * (0.5 + R(i, sd + 4) * 0.6), R(i, sd + 5) * 3, 0, 7); c.fill(); }
      for (let i = 0; i < 6; i++) { const gx = (R(i, sd + 9) - 0.5) * 200, gy = -R(i, sd + 10) * 620, r = 40 + R(i, sd + 11) * 60; const g = c.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, `rgba(30,20,34,${0.12 * k})`); g.addColorStop(1, 'rgba(30,20,34,0)'); c.fillStyle = g; c.fillRect(gx - r, gy - r, r * 2, r * 2); }
      c.restore(); }
    c.restore();
  };
})();
