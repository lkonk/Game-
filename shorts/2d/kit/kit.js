// Kit 2D do canal: pintura chapada tipo recorte, herói e figurantes com IK, névoa, legendas, painel de escolha.
// Cada curto define window.SCENE = { DUR, M, CAPS, draw(t), overlay(t) } em scene.js.
const W = 720, H = 1280;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const mkC = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const bgC = mkC(), bg = bgC.getContext('2d'), chC = mkC(), ch = chC.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const range = (t, a, b) => clamp((t - a) / (b - a));
const eob = (k) => { k = clamp(k); const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const fract = (x) => x - Math.floor(x);
const R = (i, k = 0) => fract(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453);
const shake = (t, a) => [Math.sin(t * 24) * a + Math.sin(t * 17 + 1) * a * 0.6, Math.cos(t * 21) * a * 0.8 + Math.sin(t * 13 + 2) * a * 0.5];

/* ---------- pintura ---------- */
const INK = '#120f16';
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function lg(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
function rg(c, x, y, r0, r1, stops) { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
let NOLINE = 0; // 2.5D: personagens sem contorno preto
function fillInk(c, fill, lw = 3) { c.fillStyle = fill; c.fill(); if (lw && !NOLINE) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } }
// membro: tubo com pontas redondas de (x0,y0) a (x1,y1)
function limb(c, x0, y0, x1, y1, w, col, colD) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  c.save(); c.translate(x0, y0); c.rotate(a); rr(c, -w / 2, -w / 2, L + w, w, w / 2);
  fillInk(c, lg(c, 0, -w / 2, 0, w / 2, [[0, col], [0.55, col], [1, colD]])); c.restore();
}

/* ---------- herói (capacete dourado, crista e capa vermelha), pele oliva ---------- */
const RED = '#c9302c', RED_L = '#e04a3a', RED_D = '#8e1e22';
const GOLD = '#e2a83a', GOLD_L = '#f6cf6a', GOLD_D = '#a8721e';
const DARK = '#2a2430', DARK_D = '#18141c';
// curvas de animação
const bump = (t, t0, d = 0.25) => { const k = (t - t0) / d; return k < 0 || k > 1 ? 0 : Math.sin(Math.PI * k); };
const ease = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; };
// segura um valor e troca com transição suave (olhar que "salta" de um lado ao outro)
function holdSeq(t, keys, tr = 0.12) { let v = keys[0][1]; for (let i = 1; i < keys.length; i++) { const [tk, val] = keys[i]; if (t >= tk) v = lerp(keys[i - 1][1], val, ease((t - tk) / tr)); } return v; }
const blinkAt = (t, at) => at.reduce((m, a) => Math.max(m, bump(t, a, 0.16)), 0);
// IK de dois ossos: devolve o cotovelo/joelho entre a raiz e a ponta, dobrando para o lado `bend`
function ik(x0, y0, x1, y1, L1, L2, bend) {
  let dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy); const dm = (L1 + L2) * 0.999;
  if (d > dm) { x1 = x0 + dx / d * dm; y1 = y0 + dy / d * dm; dx = x1 - x0; dy = y1 - y0; d = dm; }
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const mx = x0 + dx * a / d, my = y0 + dy * a / d;
  if (typeof bend === 'string') { // 'auto±': cotovelo mais baixo; empate, para o lado indicado
    const sd = bend.endsWith('-') ? -1 : 1, A = [mx - dy / d * h, my + dx / d * h], B = [mx + dy / d * h, my - dx / d * h];
    const pick = Math.abs(A[1] - B[1]) > 6 ? (A[1] > B[1] ? A : B) : ((A[0] - B[0]) * sd > 0 ? A : B); return [pick[0], pick[1], x1, y1]; }
  return [mx - dy / d * h * bend, my + dx / d * h * bend, x1, y1];
}
/* ---------- personagens: herói e figurantes com o mesmo rig (IK, respiração, piscadas) ---------- */
// roupas: cada cor é [clara, base, sombra]
const HERO = { skin: ['#d8b48a', '#c49a6c', '#9c7650'], top: ['#e04a3a', '#c9302c', '#8e1e22'], sleeve: ['#e04a3a', '#c9302c', '#8e1e22'], fore: ['#3a3242', '#2a2430', '#18141c'],
  legs: ['#3a3242', '#2a2430', '#18141c'], boots: ['#3a2a22', '#1c1410'], helmet: true, cape: ['#8e1e22', '#a82428', '#6e1418'], chest: true, belt: '#4a2c1c', hair: null };
const SKINS = [['#f2d0b0', '#e8bc96', '#c4946c'], ['#d8a882', '#c48e66', '#9a6a46'], ['#a87250', '#8e5a3a', '#6a3e26'], ['#f6dcc4', '#ecc8a8', '#c8a080'], ['#7a5038', '#64402c', '#46281a']];
const CLOTH = [['#5a8ad8', '#3a6ab8', '#24488a'], ['#6aba6a', '#4a9a4a', '#2e6e30'], ['#f0b84a', '#d89a2a', '#a8721a'], ['#a46ac8', '#844aa8', '#5e2e7e'], ['#e86a6a', '#c84a4a', '#922e2e'],
  ['#5ac0c0', '#3aa0a0', '#24706e'], ['#d8d0c0', '#bcb2a0', '#8a8070'], ['#6a6a7a', '#4e4e5e', '#34343e']];
const PANTS = [['#4a5a7a', '#34405a', '#222a3c'], ['#6a5440', '#4e3c2c', '#33261a'], ['#4a4a4e', '#363638', '#222224'], ['#5a4a6a', '#40344e', '#2a2234']];
const HAIRS = ['#2a1a10', '#5a3a1e', '#141010', '#c89a50', '#7a4a22', '#8a8a8a'];
// figurante n: roupa e cabelo variados a partir do número
function civ(n, o = {}) {
  return { skin: SKINS[n % 5], top: CLOTH[(n * 3 + 1) % 8], sleeve: CLOTH[(n * 3 + 1) % 8], fore: SKINS[n % 5], hands: SKINS[n % 5], legs: PANTS[n % 4], boots: ['#3a2a22', '#1c1410'],
    hair: { c: HAIRS[(n * 2) % 6], style: ['short', 'long', 'bun', 'short', 'curly'][n % 5] }, ...o };
}
// P: { hL/hR: [x,y] mãos (corpo), fL/fR: [dx, altura do pé], drop, sq, lean, tilt, turn, look:[x,y], brow, browUp, mouth, blink, sweat, cape, crest, up, only:'crest' }
// figura sem contorno, com sombra projetada no chão (P.noShadow tira; deitado ou só a crista também não tem)
function figure(c, x, y, s, P, t, O = HERO) {
  if (!P.only && !P.noShadow && Math.abs(P.lean || 0) < 0.5) { const lift = Math.max(0, -(P.drop || 0)) / 220;
    c.save(); c.fillStyle = `rgba(0,0,0,${0.32 * (1 - Math.min(0.7, lift))})`; c.beginPath(); c.ellipse(x + 18 * s, y - 6 * s, 120 * s * (1 - lift * 0.4), 24 * s * (1 - lift * 0.4), 0, 0, Math.PI * 2); c.fill(); c.restore(); }
  NOLINE++; try { figureRaw(c, x, y, s, P, t, O); } finally { NOLINE--; }
}
function figureRaw(c, x, y, s, P, t, O = HERO) {
  const sq = P.sq || 0, drop = P.drop || 0, br = Math.sin(t * 2.4 + (O.ph || 0)) * 2.2, only = P.only;
  c.save(); c.translate(x, y); c.scale(s * (1 - sq * 0.5) * (P.flip ? -1 : 1), s * (1 + sq)); c.rotate(P.lean || 0);
  const hipY = -205 + drop, shY = -352 + drop - br * 0.6;
  const legs = [-1, 1].map(sd => { const [fdx, lift] = (sd < 0 ? P.fL : P.fR) || [0, 0]; const fx = sd * 34 + fdx, fy = -20 - lift;
    const [kx, ky] = ik(sd * 30, hipY, fx, fy, 96, 96, -sd * 0.35); return { sd, kx, ky, fx, fy }; });
  if (!only) {
    if (O.cape) { const cw = Math.sin(t * 4.2) * 10 * (P.cape ?? 1) + Math.sin(t * 2.1 + 1) * 6;
      c.beginPath(); c.moveTo(-84, shY - 20); c.bezierCurveTo(-120, shY + 92, -138 + cw, -170 + drop * 0.5, -132 + cw, -96 + drop * 0.3);
      for (let i = 0; i <= 6; i++) { const xx = lerp(-132 + cw, 132 + cw * 0.6, i / 6); c.lineTo(xx, -96 + drop * 0.3 + Math.sin(i * 1.7 + t * 5) * 9 + (i % 2 ? 10 : 0)); }
      c.bezierCurveTo(138, -170 + drop * 0.5, 120, shY + 92, 84, shY - 20); c.closePath();
      fillInk(c, lg(c, -130, 0, 130, 0, [[0, O.cape[0]], [0.35, O.cape[1]], [1, O.cape[2]]])); }
    if (O.hair && O.hair.style === 'long') { c.beginPath(); c.ellipse(0, shY - 100, 96, 120, 0, 0, Math.PI * 2); c.fillStyle = O.hair.c; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
    for (const L of legs) {
      limb(c, L.kx, L.ky, L.fx, L.fy, 34, O.legs[1], O.legs[2]); limb(c, L.sd * 30, hipY, L.kx, L.ky, 38, O.legs[1], O.legs[2]);
      rr(c, L.fx - 25, L.fy - 22, 50, 42, 14); fillInk(c, lg(c, 0, L.fy - 22, 0, L.fy + 20, [[0, O.boots[0]], [1, O.boots[1]]]));
    }
    c.save(); c.translate(0, hipY); c.scale(1 + br * 0.004, 1 + br * 0.006); c.translate(0, -hipY);
    c.beginPath(); c.moveTo(-78, shY - 20); c.quadraticCurveTo(0, shY - 34, 78, shY - 20); c.lineTo(66, hipY + 5); c.quadraticCurveTo(0, hipY + 15, -66, hipY + 5); c.closePath();
    fillInk(c, lg(c, -80, shY - 28, 80, hipY, [[0, O.top[0]], [0.45, O.top[1]], [1, O.top[2]]]));
    if (O.chest) { const cy = lerp(shY, hipY, 0.42); c.beginPath(); c.ellipse(0, cy, 42, 54, 0, 0, Math.PI * 2); fillInk(c, rg(c, -14, cy - 18, 4, 62, [[0, GOLD_L], [0.55, GOLD], [1, GOLD_D]])); }
    if (O.collar) { c.beginPath(); c.moveTo(-30, shY - 28); c.lineTo(0, shY + 10); c.lineTo(30, shY - 28); c.lineWidth = 6; c.strokeStyle = O.collar; c.stroke(); }
    if (O.belt) { rr(c, -68, hipY - 17, 136, 24, 6); fillInk(c, O.belt); if (O.chest) { rr(c, -14, hipY - 19, 28, 28, 5); fillInk(c, GOLD); } }
    c.restore();
    for (const sd of [-1, 1]) {
      const sx = sd * 80, [hx0, hy0] = (sd < 0 ? P.hL : P.hR) || [sd * 104, shY + 168];
      const [ex, ey, hx, hy] = ik(sx, shY, hx0, hy0, 92, 84, sd < 0 ? 'auto-' : 'auto+');
      const fore = O.fore || O.sleeve, hand = O.hands || O.fore || O.skin;
      limb(c, ex, ey, hx, hy, 28, fore[1], fore[2]);
      if (P.hold && P.hold[sd < 0 ? 0 : 1]) P.hold[sd < 0 ? 0 : 1](c, hx, hy);
      c.beginPath(); c.arc(hx, hy, 17, 0, Math.PI * 2); fillInk(c, lg(c, hx - 17, hy - 17, hx + 17, hy + 17, [[0, hand[0]], [1, hand[2]]]));
      limb(c, sx, shY, ex, ey, 34, O.sleeve[1], O.sleeve[2]);
      if (O.helmet) { c.beginPath(); c.arc(sx, shY - 4, 21, 0, Math.PI * 2); fillInk(c, rg(c, sx - 7, shY - 12, 2, 24, [[0, GOLD_L], [0.6, GOLD], [1, GOLD_D]])); }
    }
    rr(c, -20, shY - 48, 40, 36, 8); fillInk(c, O.skin[2]);
  }
  const up = P.up || 0, turn = P.turn || 0;
  c.save(); c.translate(turn * 6, shY - 118 - up * 6 - br * 0.4); c.rotate(P.tilt || 0);
  if (!only) {
    c.beginPath(); c.arc(0, 0, 84, 0, Math.PI * 2); fillInk(c, lg(c, -70, -70, 70, 70, [[0, O.skin[0]], [0.5, O.skin[1]], [1, O.skin[2]]]));
    c.save(); c.beginPath(); c.arc(0, 0, 84, 0, Math.PI * 2); c.clip(); c.beginPath(); c.arc(40 - turn * 30, 30, 84, 0, Math.PI * 2); c.fillStyle = 'rgba(70,45,20,.16)'; c.fill(); c.restore();
    if (!P.back) {
    for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 48 + turn * 14, 36, 13, 8, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(214,110,90,.22)'; c.fill(); }
    const fy = up * 5, [lx, ly] = P.look || [0, 0], b = P.brow || 0, fx = turn * 16, bl = P.blink || 0;
    for (const sd of [-1, 1]) {
      const ex = sd * 30 + fx + lx * 6, ey = 8 - fy + ly * 6;
      if (bl > 0.5) { rr(c, ex - 11, ey - 2.5, 22, 5, 2.5); c.fillStyle = INK; c.fill(); }
      else { c.save(); c.translate(ex, ey); c.scale(1, 1 - bl); c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.fillStyle = INK; c.fill(); c.beginPath(); c.arc(-3, -3, 2.6, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.restore(); }
      c.save(); c.translate(sd * 31 + fx, -16 - fy - Math.max(0, b) * 3 - (P.browUp && sd === P.browUp ? 6 : 0)); c.rotate(sd * b * 0.32); rr(c, -21, -6, 42, 12, 6); c.fillStyle = INK; c.fill(); c.restore();
    }
    c.beginPath(); c.moveTo(-2 + fx, 22 - fy); c.quadraticCurveTo(8 + fx, 30 - fy, -1 + fx, 38 - fy); c.lineWidth = 3.5; c.strokeStyle = O.skin[2]; c.lineCap = 'round'; c.stroke();
    const my = 56 - fy, mx = fx * 0.8;
    if (P.mouth === 'o') { c.beginPath(); c.ellipse(mx, my, 11, 14, 0, 0, Math.PI * 2); c.fillStyle = '#3a1410'; c.fill(); }
    else if (P.mouth === 'open') { c.beginPath(); c.ellipse(mx, my, 18, 12, 0, 0, Math.PI * 2); c.fillStyle = '#3a1410'; c.fill(); }
    else if (P.mouth === 'grin') { c.beginPath(); c.moveTo(mx - 24, my - 8); c.quadraticCurveTo(mx, my + 26, mx + 24, my - 8); c.closePath(); c.fillStyle = '#3a1410'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); }
    else if (P.mouth === 'smile') { c.beginPath(); c.arc(mx, my - 12, 18, 0.35, Math.PI - 0.35); c.lineWidth = 5; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); }
    else if (P.mouth === 'wavy') { c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(mx - 20 + i * 5, my + (i % 2 ? 3 : -3)); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); }
    else if (P.mouth === 'side') { c.beginPath(); c.moveTo(mx - 14, my); c.quadraticCurveTo(mx + 4, my + 4, mx + 16, my - 6); c.lineWidth = 6; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); }
    else if (P.mouth === 'sad') { c.beginPath(); c.arc(mx, my + 14, 16, Math.PI + 0.5, -0.5); c.lineWidth = 5; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); }
    else { rr(c, mx - 16, my - 3, 32, 7, 3.5); c.fillStyle = INK; c.fill(); }
    if (P.sweat) { const sy = (t * 40) % 30; c.beginPath(); c.moveTo(70, -40 - fy + sy); c.quadraticCurveTo(82, -18 - fy + sy, 70, -12 - fy + sy); c.quadraticCurveTo(58, -18 - fy + sy, 70, -40 - fy + sy); fillInk(c, '#bfe8ff', 2); }
    } else if (O.hair) { c.beginPath(); c.ellipse(0, -4, 88, 82, 0, 0, Math.PI * 2); fillInk(c, O.hair.c); }
    if (O.hair && !O.helmet) {
      const hc = O.hair.c; c.fillStyle = hc; c.strokeStyle = INK; c.lineWidth = 3;
      if (O.hat === 'cap') { c.beginPath(); c.arc(0, -30, 86, Math.PI + 0.2, -0.2); c.closePath(); fillInk(c, O.hatC || '#2a3a5a'); rr(c, -10, -52, 110, 16, 8); fillInk(c, O.hatC || '#2a3a5a'); }
      else if (O.hat === 'scarf') { c.beginPath(); c.arc(0, 0, 92, Math.PI + 0.1, -0.1); c.lineTo(92, 40); c.quadraticCurveTo(70, 0, 60, -30); c.quadraticCurveTo(0, -70, -60, -30); c.quadraticCurveTo(-70, 0, -92, 40); c.closePath(); fillInk(c, O.hatC || '#c84a4a'); }
      else { c.beginPath(); c.arc(0, -8, 88, Math.PI + 0.25, -0.25); c.quadraticCurveTo(40, -70, 0, -62); c.quadraticCurveTo(-50, -66, -84, -38); c.closePath(); fillInk(c, hc);
        if (O.hair.style === 'bun') { c.beginPath(); c.arc(0, -96, 28, 0, Math.PI * 2); fillInk(c, hc); }
        if (O.hair.style === 'curly') for (let i = -3; i <= 3; i++) { c.beginPath(); c.arc(i * 24, -74 + Math.abs(i) * 8, 22, 0, Math.PI * 2); fillInk(c, hc); } }
    }
    if (O.helmet) {
      c.beginPath(); c.arc(0, 0, 90, Math.PI + 0.72, -0.72); c.closePath(); fillInk(c, lg(c, -80, -90, 80, -40, [[0, GOLD_L], [0.5, GOLD], [1, GOLD_D]]));
      c.save(); c.beginPath(); c.arc(0, 0, 90, Math.PI + 0.72, -0.72); c.closePath(); c.clip(); c.beginPath(); c.ellipse(-30, -70, 18, 34, -0.6, 0, Math.PI * 2); c.fillStyle = 'rgba(255,245,200,.45)'; c.fill(); c.restore();
      rr(c, -72, -66, 144, 18, 9); fillInk(c, lg(c, 0, -66, 0, -48, [[0, GOLD_L], [1, GOLD_D]]));
      for (const rx of [-48, -24, 0, 24, 48]) { c.beginPath(); c.arc(rx, -57, 3, 0, Math.PI * 2); c.fillStyle = GOLD_D; c.fill(); }
    }
  }
  if (O.helmet) {
    c.save(); c.translate(0, -80); c.rotate(Math.sin(t * 6) * 0.04 - (P.tilt || 0) * 0.6 + (P.crest || 0));
    c.beginPath(); c.moveTo(-13, 6); c.lineTo(-24, -52); c.quadraticCurveTo(0, -84, 24, -52); c.lineTo(13, 6); c.closePath(); fillInk(c, lg(c, -24, 0, 24, 0, [[0, RED_L], [0.5, RED], [1, RED_D]]));
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 4.5, 2); c.lineTo(i * 8.5, -58 + Math.abs(i) * 5); c.lineWidth = 2.5; c.strokeStyle = RED_D; c.stroke(); }
    c.restore();
  }
  c.restore();
  c.restore();
}
const hero = (c, x, y, s, P, t) => figure(c, x, y, s, P, t, HERO);

// figurante em silhueta (fundo), correndo com ciclo de passada
function extra(c, x, y, s, col, t, k, dir = 1) {
  c.save(); c.translate(x, y); c.scale(s * dir, s); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round';
  const ph = t * 10 + k * 2.1, bob = Math.abs(Math.sin(ph)) * 12;
  c.translate(0, -bob); c.rotate(0.12);
  for (const sd of [-1, 1]) { const a = Math.sin(ph) * sd * 0.7; const kx = Math.sin(a) * 60, ky = -130 + Math.cos(a) * 60; const fx = kx + Math.sin(a - 0.6 * (1 + sd * Math.cos(ph)) ) * 60, fy = ky + 60;
    c.lineWidth = 20; c.beginPath(); c.moveTo(0, -130); c.lineTo(kx, ky); c.lineTo(fx, Math.min(fy, 0)); c.stroke(); }
  rr(c, -34, -260, 68, 140, 22); c.fill();
  for (const sd of [-1, 1]) { const a = -Math.sin(ph) * sd * 0.9; c.lineWidth = 15; c.beginPath(); c.moveTo(0, -240); const ex = Math.sin(a) * 50, ey = -240 + Math.cos(a) * 50; c.lineTo(ex, ey); c.lineTo(ex + Math.sin(a + 1.2) * 45, ey + Math.cos(a + 1.2) * 45 * -0.2 - 10); c.stroke(); }
  c.beginPath(); c.arc(6, -300, 42, 0, Math.PI * 2); c.fill();
  c.restore();
}

function mist(c, t, a = 1) {
  for (let i = 0; i < 6; i++) { const x = fract(R(i, 1) + t * 0.015 * (i % 2 ? 1 : -1)) * (W + 400) - 200, y = 500 + R(i, 2) * 600, r = 260 + R(i, 3) * 200;
    c.fillStyle = rg(c, x, y, 0, r, [[0, `rgba(120,200,180,${0.12 * a})`], [1, 'rgba(120,200,180,0)']]); c.fillRect(x - r, y - r, r * 2, r * 2); }
}
// pedras caindo e poeira (camada da frente)
function stones(c, t, n, area, k = 1) {
  for (let i = 0; i < n; i++) {
    const sp = 0.9 + R(i, 1) * 0.6, ph = R(i, 2), u = fract(t * sp + ph);
    const x = area[0] + R(i, 3) * (area[1] - area[0]), y = lerp(-80, area[2], u * u), s = (18 + R(i, 4) * 26) * k;
    c.save(); c.translate(x, y); c.rotate(t * 3 + i);
    c.beginPath(); for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2, r = s * (0.75 + R(i * 7 + j, 5) * 0.35); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath();
    c.fillStyle = lg(c, -s, -s, s, s, [[0, '#a89880'], [0.5, '#6e6252'], [1, '#3a332c']]); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.restore();
  }
}
function specks(c, t, n, a = 0.7) {
  for (let i = 0; i < n; i++) { const x = fract(R(i, 1) + Math.sin(t * 0.5 + i) * 0.02) * W, y = fract(R(i, 2) + t * (0.05 + R(i, 3) * 0.1)) * H;
    c.fillStyle = `rgba(220,240,225,${a * (0.3 + 0.7 * R(i, 4))})`; c.beginPath(); c.arc(x, y, 1.5 + R(i, 5) * 2.5, 0, Math.PI * 2); c.fill(); }
}
function vignette(c, a = 0.75) { c.fillStyle = rg(c, W / 2, H * 0.48, H * 0.25, H * 0.75, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]); c.fillRect(0, 0, W, H); }

/* ---------- texto ---------- */
function T(c, s, x, y, px, col = '#fff', align = 'center') {
  c.font = `800 ${px}px RC`; c.textAlign = align; c.textBaseline = 'middle';
  c.save(); c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 14; c.shadowOffsetY = 4; c.lineWidth = px * 0.1; c.strokeStyle = 'rgba(10,8,12,.9)'; c.lineJoin = 'round'; c.strokeText(s, x, y); c.restore();
  c.fillStyle = col; c.fillText(s, x, y);
}
function tag(c, t, t0, t1, s, col = '#f4c24e') {
  const k = Math.min(eob((t - t0) / 0.2), clamp((t1 - t) / 0.15)); if (t < t0 || t > t1) return;
  c.save(); c.translate(W / 2 - 20, 330); c.scale(k, k); let px = 46; c.font = '800 46px RC'; if (c.measureText(s).width > 490) { px = 46 * 490 / c.measureText(s).width; c.font = `800 ${px}px RC`; } const w = c.measureText(s).width + 50;
  rr(c, -w / 2, -34, w, 68, 12); c.fillStyle = 'rgba(8,14,14,.82)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(150,230,205,.7)'; c.stroke();
  T(c, s, 0, 2, px, col); c.restore();
}
// painel de escolha no estilo "missão" (desenho próprio do canal)
function icon(c, kind, x, y, r, col) {
  c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = '#0c1214'; c.fill(); c.lineWidth = 4; c.strokeStyle = col; c.stroke();
  c.strokeStyle = '#e8eee8'; c.fillStyle = '#e8eee8'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; const k = r;
  const P = (pts) => { c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a * k, b * k) : c.moveTo(a * k, b * k)); c.stroke(); };
  if (kind === 'arch') { c.beginPath(); c.moveTo(-k * 0.45, k * 0.45); c.lineTo(-k * 0.45, -k * 0.05); c.arc(0, -k * 0.05, k * 0.45, Math.PI, 0); c.lineTo(k * 0.45, k * 0.45); c.stroke(); }
  else if (kind === 'run') { c.beginPath(); c.arc(k * 0.12, -k * 0.42, k * 0.14, 0, Math.PI * 2); c.fill(); P([[0.05, -0.22], [-0.1, 0.12], [0.2, 0.45]]); P([[-0.1, 0.12], [-0.38, 0.4]]); P([[-0.36, -0.08], [0, -0.16], [0.3, 0]]); }
  else if (kind === 'clock') { c.beginPath(); c.arc(0, k * 0.06, k * 0.48, 0, Math.PI * 2); c.stroke(); P([[0, 0.06], [0, -0.24]]); P([[0, 0.06], [0.22, 0.18]]); }
  else if (kind === 'home') { P([[-0.45, 0.42], [-0.45, -0.05], [0, -0.45], [0.45, -0.05], [0.45, 0.42], [-0.45, 0.42]]); c.strokeRect(-k * 0.13, k * 0.1, k * 0.26, k * 0.32); }
  else if (kind === 'bridge') { P([[-0.55, 0.05], [0.55, 0.05]]); c.beginPath(); c.arc(0, k * 0.5, k * 0.45, Math.PI + 0.3, -0.3); c.stroke(); P([[-0.2, -0.25], [-0.05, -0.5], [0.1, -0.25]]); }
  else if (kind === 'milk') { P([[-0.22, 0.48], [-0.22, -0.12], [-0.08, -0.3], [-0.08, -0.45], [0.08, -0.45], [0.08, -0.3], [0.22, -0.12], [0.22, 0.48], [-0.22, 0.48]]); }
  else if (kind === 'doc') { P([[-0.3, -0.45], [0.15, -0.45], [0.32, -0.28], [0.32, 0.45], [-0.3, 0.45], [-0.3, -0.45]]); P([[-0.15, -0.1], [0.18, -0.1]]); P([[-0.15, 0.12], [0.18, 0.12]]); }
  else if (kind === 'car') { P([[-0.5, 0.15], [-0.5, -0.05], [-0.3, -0.05], [-0.15, -0.3], [0.2, -0.3], [0.35, -0.05], [0.5, -0.05], [0.5, 0.15], [-0.5, 0.15]]); c.beginPath(); c.arc(-0.27 * k, 0.2 * k, 0.12 * k, 0, 7); c.arc(0.27 * k, 0.2 * k, 0.12 * k, 0, 7); c.fill(); }
  else if (kind === 'hotel') { c.strokeRect(-k * 0.3, -k * 0.5, k * 0.6, k * 0.95); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) c.fillRect(-k * 0.2 + j * k * 0.25, -k * 0.38 + i * k * 0.27, k * 0.14, k * 0.14); }
  else if (kind === 'hill') { P([[-0.55, 0.38], [-0.15, -0.3], [0.05, 0], [0.22, -0.18], [0.55, 0.38], [-0.55, 0.38]]); }
  else if (kind === 'water') { for (let i = 0; i < 3; i++) { c.beginPath(); for (let j = 0; j <= 8; j++) c.lineTo((-0.5 + j / 8) * k, (-0.25 + i * 0.25 + Math.sin(j * 1.6) * 0.07) * k); c.stroke(); } }
  else if (kind === 'eye') { c.beginPath(); c.moveTo(-0.5 * k, 0); c.quadraticCurveTo(0, -0.45 * k, 0.5 * k, 0); c.quadraticCurveTo(0, 0.45 * k, -0.5 * k, 0); c.stroke(); c.beginPath(); c.arc(0, 0, 0.15 * k, 0, 7); c.fill(); }
  c.restore();
}

/* ---------- camada de texto e UI ---------- */
function caption(c, t, CAPS) {
  const cap = CAPS.find(k => t >= k[0] && t < k[2]); if (!cap) return;
  const k = eob((t - cap[0]) / 0.14), words = cap[1].toUpperCase().split(' ');
  c.save(); c.translate(W / 2 - 20, 860); c.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k);
  let px = 66; c.font = `800 ${px}px RC`; const parts = words.map(w => ({ w: w.replace(/\*/g, ''), hl: w.includes('*') }));
  const width = () => parts.reduce((a, p) => a + c.measureText(p.w).width, 0) + c.measureText(' ').width * (parts.length - 1);
  if (width() > 560) { px = px * 560 / width(); c.font = `800 ${px}px RC`; }
  const sp = c.measureText(' ').width; let x = -width() / 2;
  for (const p of parts) { const w = c.measureText(p.w).width; T(c, p.w, x, 0, px, p.hl ? '#f4c24e' : '#fff', 'left'); x += w + sp; }
  c.restore();
}
function fitT(c, s, x, y, px, col, maxW = 540) { c.font = `800 ${px}px RC`; const w = c.measureText(s).width; T(c, s, x, y, w > maxW ? px * maxW / w : px, col); }
// pergunta do gancho: linhas grandes desde o quadro 1, a última em amarelo, o ano menor embaixo
function hookQ(c, t, lines, sub, a = 1) {
  if (a <= 0) return; c.save(); c.globalAlpha = clamp(a);
  lines.forEach((l, i) => fitT(c, l, W / 2 - 20, 318 + i * 80, i === lines.length - 1 ? 88 : 82, i === lines.length - 1 ? '#f4c24e' : '#fff', 520));
  if (sub) T(c, sub, W / 2 - 20, 318 + lines.length * 80 - 4, 46, '#d8e8e0');
  c.restore();
}
function bigWord(c, t, t0, t1, s, { y = 440, color = '#fff', px = 120 } = {}) {
  if (t < t0 || t > t1) return; const k = Math.min(eob((t - t0) / 0.2), clamp((t1 - t) / 0.15));
  c.save(); c.translate(W / 2 - 20, y); c.scale(k, k); fitT(c, s, 0, 0, px, color, 520); c.restore();
}
function stamp(c, t, t0, t1, s, { y = 470, color = '#e0423a', px = 110, rot = -0.12 } = {}) {
  if (t < t0 || t > t1) return; const k = clamp((t - t0) / 0.12), sc = 1 + (1 - k) * 1.6;
  c.save(); c.translate(W / 2 - 20, y); c.rotate(rot); c.scale(sc, sc); c.globalAlpha = k * clamp((t1 - t) / 0.15);
  c.font = `800 ${px}px RC`; const w = c.measureText(s).width + 50, h = px + 20;
  c.lineWidth = 10; c.strokeStyle = color; rr(c, -w / 2, -h / 2, w, h, 16); c.stroke(); T(c, s, 0, 4, px, color); c.restore();
}
function counter(c, t, t0, t1, n, label, { y = 330 } = {}) {
  if (t < t0 || t > t1) return; const k = Math.min(eob((t - t0) / 0.2), clamp((t1 - t) / 0.15));
  const v = Math.round(n * clamp((t - t0) / 1.0) ** 0.6), s = v.toLocaleString('pt-BR') + (v >= n ? '+' : '');
  c.save(); c.translate(W / 2 - 20, y); c.scale(k, k); T(c, s, 0, 0, 100, '#f4c24e'); T(c, label, 0, 76, 48); c.restore();
}
// painel de escolha estilo "missão" (desenho próprio do canal)
// D = { L, a, b, t, rev, title, sub, A:[l1,l2], B:[l1,l2], iconA, iconB, ok }
function choice(c, t, D) {
  if (t < D.L || t > D.rev + 1.6) return;
  const out = clamp((D.rev + 1.6 - t) / 0.2), X = 40, Wd = 540;
  const k = eob((t - D.L) / 0.25) * out;
  c.save(); c.translate(X + Wd / 2, 380); c.scale(k, k); c.translate(-Wd / 2, -110);
  rr(c, 0, 0, Wd, 220, 18); c.fillStyle = 'rgba(8,13,14,.88)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(150,230,205,.75)'; c.stroke();
  icon(c, 'clock', 58, 62, 34, '#e0423a'); T(c, D.title, 112, 62, 58, '#fff', 'left');
  c.fillStyle = 'rgba(150,230,205,.35)'; c.fillRect(28, 112, Wd - 56, 2);
  fitT(c, D.sub, Wd / 2, 160, 40, '#cfe6dc', Wd - 60);
  c.restore();
  const rev = t >= D.rev, timer = t >= D.t && !rev;
  const opt = (y, letter, kind, L, t0, ok) => {
    if (t < t0) return; const kk = eob((t - t0) / 0.25) * out, hot = timer ? 0.5 + 0.5 * Math.sin(t * 16) : 0, dim = rev && !ok;
    c.save(); c.translate(X + Wd / 2, y); c.scale(kk * (dim ? 0.94 : 1), kk * (dim ? 0.94 : 1)); c.translate(-Wd / 2, -62); c.globalAlpha = dim ? 0.55 : 1;
    rr(c, 0, 0, Wd, 124, 18); c.fillStyle = 'rgba(8,13,14,.9)'; c.fill(); c.lineWidth = rev && ok ? 6 : 3; c.strokeStyle = rev ? (ok ? '#4fe08a' : '#e0423a') : `rgba(150,230,205,${0.6 + hot * 0.4})`; c.stroke();
    const lc = letter === 'A' ? '#5aa8ff' : '#f4c24e'; icon(c, kind, 66, 62, 40, lc); T(c, letter, 130, 62, 64, lc, 'left');
    const lines = L.length > 2 ? [L[0] + ' ' + L[1], L.slice(2).join(' ')] : L;
    lines.forEach((l, i) => { c.font = '800 36px RC'; const w = c.measureText(l).width, px = w > Wd - 270 ? 36 * (Wd - 270) / w : 36; T(c, l, 180, lines.length > 1 ? 42 + i * 42 : 62, px, '#fff', 'left'); });
    if (rev) { c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = ok ? '#4fe08a' : '#e0423a'; c.beginPath();
      if (ok) { c.moveTo(Wd - 86, 62); c.lineTo(Wd - 64, 86); c.lineTo(Wd - 28, 38); } else { c.moveTo(Wd - 80, 38); c.lineTo(Wd - 36, 86); c.moveTo(Wd - 36, 38); c.lineTo(Wd - 80, 86); } c.stroke(); }
    c.restore();
  };
  opt(560, 'A', D.iconA || 'eye', D.A, D.a, D.ok === 'A');
  opt(710, 'B', D.iconB || 'run', D.B, D.b, D.ok === 'B');
  if (timer) { const left = D.rev - t, tot = D.rev - D.t, x = 112, y = 900;
    c.beginPath(); c.arc(x, y, 64, 0, Math.PI * 2); c.fillStyle = 'rgba(8,13,14,.9)'; c.fill();
    c.beginPath(); c.arc(x, y, 54, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / tot)); c.lineWidth = 12; c.lineCap = 'round'; c.strokeStyle = left < 0.8 ? '#e0423a' : '#f4c24e'; c.stroke();
    T(c, String(Math.max(1, Math.ceil(left))), x, y + 3, 64); }
  if (rev && t < D.rev + (D.bigEnd ?? 1.4)) T(c, D.ok + '!', 120, 900, 120 * eob((t - D.rev) / 0.2) * out, '#4fe08a');
  if (timer || (rev && t < D.rev + 0.3)) { const f = rev ? 1 - clamp((t - D.rev) / 0.3) : 0; if (f > 0) { c.fillStyle = `rgba(120,255,160,${0.35 * f})`; c.fillRect(0, 0, W, H); } }
}
// caixa de comentário com a mão do herói digitando a palavra
function commentBox(c, t, t0, tType, t1, WORD) {
  if (t < t0 || t > t1) return; const k = Math.min(eob((t - t0) / 0.2), clamp((t1 - t) / 0.2));
  const X = 50, Y = 600, Wd = 540, Hh = 96;
  c.save(); c.translate(X + Wd / 2, Y + Hh / 2); c.scale(k, k); c.translate(-Wd / 2, -Hh / 2);
  T(c, 'COMENTA:', 6, -42, 44, '#f4c24e', 'left');
  rr(c, 6, 9, Wd, Hh, Hh / 2); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill();
  rr(c, 0, 0, Wd, Hh, Hh / 2); c.fillStyle = 'rgba(8,13,14,.92)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(150,230,205,.8)'; c.stroke();
  const n = clamp(Math.floor((t - tType) / 0.16) + 1, 0, WORD.length), word = WORD.slice(0, t < tType ? 0 : n);
  if (!word) { c.font = '700 32px RC'; c.fillStyle = '#7a8a86'; c.textAlign = 'left'; c.fillText('Adicione um comentário…', 40, Hh / 2 + 2); }
  else T(c, word, 40, Hh / 2 + 3, 58, '#fff', 'left');
  c.font = '800 58px RC'; const cw = word ? c.measureText(word).width : 0;
  if (Math.floor(t * 3) % 2 === 0 && n < WORD.length) { c.fillStyle = '#fff'; c.fillRect(44 + cw, 24, 5, 50); }
  const sent = t > tType + WORD.length * 0.16 + 0.15;
  c.beginPath(); c.arc(Wd - 50, Hh / 2, 32, 0, Math.PI * 2); c.fillStyle = sent ? '#2fc45a' : '#e0423a'; c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(Wd - 62, Hh / 2 - 16); c.lineTo(Wd - 30, Hh / 2); c.lineTo(Wd - 62, Hh / 2 + 16); c.closePath(); c.fill();
  if (t >= tType - 0.3 && t < tType + WORD.length * 0.16 + 0.5) {
    const tEnd = tType + WORD.length * 0.16, tap = t < tEnd ? Math.abs(Math.sin((t - tType) * Math.PI / 0.16)) : 0;
    const fx = t < tEnd ? 60 + cw + 30 : Wd - 50, fy = Hh + 30 + tap * 26;
    c.save(); c.translate(fx, fy); c.rotate(-0.35); rr(c, -26, 0, 52, 150, 26); fillInk(c, '#2a2430'); c.beginPath(); c.arc(0, 4, 24, 0, Math.PI * 2); fillInk(c, HERO.skin[1]); c.restore();
  }
  c.restore();
}
function flash(c, t, t0, d = 0.25, color = '255,255,255', peak = 0.85) { if (t < t0 || t > t0 + d) return; c.fillStyle = `rgba(${color},${peak * (1 - (t - t0) / d)})`; c.fillRect(0, 0, W, H); }

// ponteiro explicativo: linha branca fina com nó circular na ponta e rótulo curto (padrão 2.5D)
function callout(c, t, t0, t1, ax, ay, lx, ly, label, sub) {
  if (t < t0 || t > t1) return; const k = ease(clamp((t - t0) / 0.3)), out = clamp((t1 - t) / 0.2), a = Math.min(k, out);
  c.save(); c.globalAlpha = out; c.strokeStyle = 'rgba(255,255,255,.95)'; c.fillStyle = '#fff'; c.lineWidth = 2.5; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 6;
  const pulse = 1 + 0.25 * Math.sin(t * 6);
  c.beginPath(); c.arc(ax, ay, 6, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(ax, ay, 13 * pulse, 0, Math.PI * 2); c.lineWidth = 2; c.stroke();
  const ex = lerp(ax, lx, k), ey = lerp(ay, ly, k); c.lineWidth = 2.5; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ex, ey); c.stroke();
  if (k > 0.6) { const kk = clamp((k - 0.6) / 0.4) * out, left = lx > W / 2; c.globalAlpha = kk; c.beginPath(); c.arc(lx, ly, 4, 0, Math.PI * 2); c.fill();
    c.font = '800 34px RC'; c.textAlign = left ? 'right' : 'left'; c.textBaseline = 'alphabetic'; const tx = lx + (left ? -12 : 12);
    c.fillText(label, tx, ly - 8); if (sub) { c.font = '700 26px RC'; c.fillStyle = 'rgba(220,240,235,.95)'; c.fillText(sub, tx, ly + 24); }
    c.lineWidth = 2; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + (left ? -1 : 1) * Math.max(120, c.measureText(label).width + 20), ly); c.stroke(); }
  c.restore();
}
// bloom: as luzes fortes ganham um brilho suave (versão reduzida, com limiar por contraste)
const bloomC = document.createElement('canvas'); bloomC.width = 180; bloomC.height = 320; const bloomX = bloomC.getContext('2d');
function bloom(a = 0.5) { bloomX.filter = 'brightness(0.55) contrast(3.2) blur(3px)'; bloomX.clearRect(0, 0, 180, 320); bloomX.drawImage(cv, 0, 0, 180, 320); bloomX.filter = 'none';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = a; ctx.filter = 'blur(10px)'; ctx.drawImage(bloomC, 0, 0, W, H); ctx.restore(); }
// inclinação de câmera (roll) aplicada ao quadro inteiro, com zoom para não mostrar borda
const rollC = document.createElement('canvas'); rollC.width = W; rollC.height = H; const rollX = rollC.getContext('2d');
function roll(r) { if (!r) return; rollX.clearRect(0, 0, W, H); rollX.drawImage(cv, 0, 0); const z = Math.abs(Math.cos(r)) + Math.abs(Math.sin(r)) * H / W;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.translate(W / 2, H / 2); ctx.rotate(r); ctx.scale(z, z); ctx.drawImage(rollC, -W / 2, -H / 2); ctx.restore(); }

/* ---------- composição ---------- */
const FIGS = []; // personagens desenhados neste quadro (para repintar a crista no preto e branco)
function fig(P, t, x, y, s, O = HERO, glow = 'rgba(130,235,205,.95)') {
  ch.clearRect(0, 0, W, H); figure(ch, x, y, s, P, t, O);
  if (P.tint) { ch.save(); ch.globalCompositeOperation = 'source-atop'; ch.fillStyle = typeof P.tint === 'function' ? P.tint(ch, x, y, s) : P.tint; ch.fillRect(0, 0, W, H); ch.restore(); }
  ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = O === HERO ? 7 : 4; ctx.drawImage(chC, 0, 0); ctx.restore();
  FIGS.push({ P, t, x, y, s, O, m: ctx.getTransform() });
}
const compositeHero = (P, t, x, y, s) => fig(P, t, x, y, s, HERO);
// câmera: ponto (fx,fy) fica parado na tela enquanto o zoom z muda; sx/sy somam o tremor
const cam = (z = 1, fx = W / 2 - 20, fy = H / 2, sx = 0, sy = 0) => ({ z, tx: fx - fx * z + sx, ty: fy - fy * z + sy });
const apply = (c, C) => c.setTransform(C.z, 0, 0, C.z, C.tx, C.ty);
// personagem com a câmera aplicada nas coordenadas (fica nítido em qualquer zoom)
const figC = (P, t, x, y, s, O, C) => fig(P, t, x * C.z + C.tx, y * C.z + C.ty, s * C.z, O || HERO);
// ciclo de passos: pés alternando, braços balançando, corpo subindo e descendo
function walkP(t, sp = 7, amp = 1) { const s = Math.sin(t * sp), co = Math.cos(t * sp);
  return { fL: [s * 22 * amp, Math.max(0, co) * 22 * amp], fR: [-s * 22 * amp, Math.max(0, -co) * 22 * amp], hL: [-108 - s * 18 * amp, -196 + Math.max(0, co) * 6], hR: [108 - s * 18 * amp, -196 + Math.max(0, -co) * 6],
    drop: 4 + Math.abs(co) * 7 * amp, lean: Math.sin(t * sp * 0.5) * 0.015 }; }
function bgBlur(drawFn, blur = 3) { bg.setTransform(1, 0, 0, 1, 0, 0); bg.clearRect(0, 0, W, H); drawFn(bg); ctx.save(); ctx.filter = `blur(${blur}px)`; ctx.drawImage(bgC, 0, 0); ctx.restore(); }
// figurantes no fundo desenhados direto num contexto (sem brilho)
function figOn(c, P, t, x, y, s, O) { figure(c, x, y, s, P, t, O); }
const tmpC = mkC(), tmp = tmpC.getContext('2d');
function grayscale() { tmp.clearRect(0, 0, W, H); tmp.drawImage(cv, 0, 0); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'grayscale(1) contrast(1.15)'; ctx.drawImage(tmpC, 0, 0); ctx.restore();
  for (const f of FIGS) if (f.O.helmet) { ctx.save(); ctx.setTransform(f.m); figure(ctx, f.x, f.y, f.s, { ...f.P, only: 'crest' }, f.t, f.O); ctx.restore(); } }
// quadro: cena + cinza opcional + UI + legendas
function frame(t) {
  const S = window.SCENE; FIGS.length = 0;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
  S.draw(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (S.bloom) bloom(typeof S.bloom === 'number' ? S.bloom : 0.45);
  if (S.roll) roll(S.roll(t));
  if (S.bw && S.bw(t)) grayscale();
  if (S.overlay) S.overlay(t);
  if (!(S.nocap && S.nocap(t))) caption(ctx, t, S.CAPS);
}
window.draw = frame;
window.ready = document.fonts.load('800 50px RC').then(() => document.fonts.load('700 50px RC')).then(() => true);
window.addEventListener('load', () => { window.DUR = window.SCENE.DUR; if (location.search.includes('render')) return;
  const p = new URLSearchParams(location.search), off = Number(p.get('t') || 0);
  let t0 = null; const loop = (ts) => { if (t0 === null) t0 = ts; frame((off + (ts - t0) / 1000) % window.SCENE.DUR); requestAnimationFrame(loop); }; window.ready.then(() => requestAnimationFrame(loop)); });
