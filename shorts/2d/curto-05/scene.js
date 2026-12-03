// Curto 5 — Chernobyl em 2D vetorial chapado. Mesmos tempos e o mesmo áudio da versão 3D.
const M = { L1: 0, expl: 4.17, L2: 5.67, crash: 8.05, blue: 10.84, L3: 13.71, rad: 16.68, nada: 20.33, L4: 23.12, kids: 25.49,
  L5: 29.49, metal: 33.83, L6: 36.53, a1: 37.62, b1: 42.75, t1: 47.58, L7: 49.88, lave: 54.95, L8: 58.6, sil: 61.15, mil: 63.42,
  L9: 68.13, tres: 73.65, L10: 74.95, a2: 76.09, b2: 79.84, t2: 83.75, L11: 86.05, iodo: 88.55, tir: 91.51, L12: 92.54, sob: 94.33,
  L13: 95.81, quar: 98.68, vazia: 100.56, L14: 103.83, iodoW: 104.48, aman: 106.79, END: 110.17 };
const DUR = 111.0, HX = W / 2 - 20, LOOP = DUR - 1.35;
const HOOK = ['E SE VOCÊ', 'ACORDASSE EM', 'CHERNOBYL?'];

/* ---------- cenários ---------- */
function sky(c, cols, stars = 0, t = 0) {
  c.fillStyle = lg(c, 0, 0, 0, H, cols.map((col, i) => [i / (cols.length - 1), col])); c.fillRect(-600, -600, W + 1200, H + 1200);
  for (let i = 0; i < stars; i++) { const a = 0.35 + 0.35 * Math.sin(t * 2 + i * 1.3); c.fillStyle = `rgba(220,240,255,${a})`; c.fillRect(R(i, 11) * (W + 400) - 200, R(i, 12) * 560 - 100, 2.4, 2.4); }
}
function glowAt(c, x, y, r, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, x, y, 0, r, [[0, `rgba(${col},${a})`], [1, `rgba(${col},0)`]]); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
// prédio de painéis soviético; (x,y) = canto inferior esquerdo
function block(c, x, y, w, h, o = {}) {
  const s = o.seed || 0, cw = 34, rh = 40;
  c.fillStyle = o.wall || '#33413f'; c.fillRect(x, y - h, w, h);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x + w * 0.82, y - h, w * 0.18, h);
  c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x, y - h, w, 5);
  const cols = Math.max(1, Math.floor((w - 16) / cw)), rows = Math.max(1, Math.floor((h - 24) / rh)), ox = x + (w - cols * cw) / 2 + 7;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const r = R(i * 31 + j * 7 + s, 3), wx = ox + i * cw, wy = y - h + 16 + j * rh;
    let col = o.day ? (r < 0.5 ? (o.winD || '#6f8a8e') : '#4c6064') : (r < (o.lit ?? 0.22) ? (o.blue && r < 0.1 ? '#8fd0ff' : '#e8c070') : '#0d1517');
    if (o.dead && R(i * 13 + j * 5 + s, 8) < o.dead) col = '#070a0a';
    c.fillStyle = col; c.fillRect(wx, wy, cw - 14, rh - 16);
  }
  if (o.moss) { c.fillStyle = 'rgba(56,86,40,.75)'; for (let k = 0; k < 7; k++) { const mx = x + R(k, s + 5) * w, mh = h * o.moss * (0.3 + R(k, s + 6) * 0.7); c.beginPath(); c.ellipse(mx, y - mh / 2, 14 + R(k, s + 7) * 24, mh / 2, 0, 0, Math.PI * 2); c.fill(); } }
}
function blockRow(c, y, seed, o = {}) {
  let x = -260, i = 0; while (x < W + 260) { const w = 130 + R(i, seed) * 170, h = (o.hmin || 260) + R(i, seed + 1) * ((o.hmax || 480) - (o.hmin || 260));
    block(c, x, y, w, h, { ...o, seed: seed * 13 + i * 5 }); x += w + 14 + R(i, seed + 2) * 40; i++; }
}
function plume(c, t, x, y, s = 1, col = '58,64,64', n = 10, sp = 0.16, a = 0.55) {
  for (let i = 0; i < n; i++) { const k = fract(t * sp + i / n), px = x + Math.sin(k * 3 + i) * 30 * s + k * 170 * s, py = y - k * 720 * s, r = (40 + k * 150) * s;
    c.fillStyle = rg(c, px, py, 0, r, [[0, `rgba(${col},${a * Math.sin(Math.PI * Math.min(1, k * 1.4 + 0.15))})`], [1, `rgba(${col},0)`]]); c.fillRect(px - r, py - r, r * 2, r * 2); }
}
function flames(c, t, x, y, w, s = 1) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) { const fx = x + (i / 6 - 0.5) * w, h = (44 + 30 * Math.sin(t * 11 + i * 2.3)) * s;
    c.fillStyle = lg(c, 0, y, 0, y - h, [[0, 'rgba(255,170,60,.9)'], [1, 'rgba(255,80,20,0)']]);
    c.beginPath(); c.moveTo(fx - 16 * s, y); c.quadraticCurveTo(fx - 10 * s, y - h * 0.6, fx + Math.sin(t * 8 + i) * 8 * s, y - h); c.quadraticCurveTo(fx + 10 * s, y - h * 0.6, fx + 16 * s, y); c.fill(); }
  c.restore();
}
// usina com chaminé listrada; reator 4 à direita; (x,y) = base do centro
function plant(c, t, x, y, s, o = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#8a8c86'; c.fillRect(-58, -470, 44, 300);
  for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#d8d4c8' : '#b8443a'; c.fillRect(-58, -470 + i * 22, 44, 22); }
  c.strokeStyle = '#5e625c'; c.lineWidth = 3; c.beginPath();
  for (let i = 0; i < 8; i++) { c.moveTo(-76, -170 - i * 36); c.lineTo(4, -206 - i * 36); c.moveTo(4, -170 - i * 36); c.lineTo(-76, -206 - i * 36); }
  c.moveTo(-76, -160); c.lineTo(-62, -470); c.moveTo(4, -160); c.lineTo(-10, -470); c.stroke();
  c.fillStyle = o.wall || '#43524f'; c.fillRect(-340, -150, 680, 150); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(-340, -150, 680, 150);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-340, -150, 680, 16);
  for (let i = 0; i < 14; i++) { c.fillStyle = o.lit && R(i, 9) < 0.5 ? '#e8c070' : '#1a2422'; c.fillRect(-318 + i * 46, -100, 24, 40); }
  c.beginPath(); c.moveTo(30, 0); c.lineTo(30, -290);
  if (o.broken) [[56, -305], [78, -246], [104, -292], [128, -214], [152, -268], [176, -228], [204, -296], [250, -306]].forEach(p => c.lineTo(...p));
  else { c.lineTo(250, -290); }
  c.lineTo(250, 0); c.closePath(); fillInk(c, lg(c, 30, 0, 250, 0, [[0, '#5a6c6e'], [1, '#3a4846']]));
  c.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 4; i++) c.fillRect(44 + i * 52, -200, 8, 190);
  if (o.broken) {
    const f = 0.85 + 0.15 * Math.sin(t * 9) + 0.08 * Math.sin(t * 23), b = o.beam ?? 1;
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = lg(c, 0, -260, 0, -1300, [[0, `rgba(130,205,255,${0.55 * f * b})`], [1, 'rgba(130,205,255,0)']]);
    c.beginPath(); c.moveTo(80, -250); c.lineTo(180, -250); c.lineTo(280, -1300); c.lineTo(-10, -1300); c.closePath(); c.fill();
    c.fillStyle = rg(c, 130, -260, 0, 170 * f, [[0, `rgba(210,245,255,${0.9 * b})`], [0.3, `rgba(120,190,255,${0.4 * b})`], [1, 'rgba(120,190,255,0)']]); c.fillRect(-60, -450, 380, 380);
    c.restore();
    if (o.fire !== 0) flames(c, t, 140, -236, 150, 0.9);
  }
  c.restore();
}
function room(c, o = {}) {
  const [w1, w2] = o.wall || ['#1d2e30', '#111c1e'], fy = o.floor || 1000;
  c.fillStyle = lg(c, 0, 0, 0, fy, [[0, w1], [1, w2]]); c.fillRect(-600, -600, W + 1200, fy + 600);
  c.fillStyle = o.stripe || 'rgba(255,255,255,.03)'; for (let x = -600; x < W + 600; x += 46) c.fillRect(x, -600, 18, fy + 600);
  if (o.win) { const [x, y, w, h] = o.win; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); o.outside(c); c.restore(); if (o.glass !== 0) glass(c, x, y, w, h); frameWin(c, x, y, w, h, o.frame); }
  c.fillStyle = lg(c, 0, fy, 0, H, [[0, o.fl1 || '#2a2220'], [1, o.fl2 || '#120e0c']]); c.fillRect(-600, fy, W + 1200, H + 600 - fy);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-600, fy, W + 1200, 10);
}
function frameWin(c, x, y, w, h, col = '#b8b2a0') {
  c.lineWidth = 16; c.strokeStyle = col; c.strokeRect(x, y, w, h); c.lineWidth = 10;
  c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * 0.3); c.lineTo(x + w, y + h * 0.3); c.stroke();
  c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(x - 8, y - 8, w + 16, h + 16);
  rr(c, x - 24, y + h, w + 48, 22, 6); fillInk(c, col);
}
function glass(c, x, y, w, h, a = 0.07) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = `rgba(200,240,255,${a})`;
  for (const k of [0.1, 0.55]) { c.beginPath(); c.moveTo(x + w * k, y + h); c.lineTo(x + w * (k + 0.16), y + h); c.lineTo(x + w * (k + 0.46), y); c.lineTo(x + w * (k + 0.3), y); c.closePath(); c.fill(); }
  c.restore();
}
function bed(c, x, y, w) {
  rr(c, x - 24, y - 170, 44, 290, 12); fillInk(c, lg(c, x - 24, 0, x + 20, 0, [[0, '#7a5434'], [1, '#4a3020']]));
  rr(c, x, y + 56, w, 56, 8); fillInk(c, '#4a2e1c');
  rr(c, x, y, w, 72, 16); fillInk(c, lg(c, 0, y, 0, y + 72, [[0, '#d8d4cc'], [1, '#9a968c']]));
  rr(c, x + 12, y - 46, 160, 60, 28); fillInk(c, lg(c, 0, y - 46, 0, y + 14, [[0, '#f0ece4'], [1, '#c4c0b6']]));
}
function blanket(c, x, y, w, h, col = ['#5a7ab0', '#2e4a7a']) {
  c.beginPath(); c.moveTo(x, y + h); c.lineTo(x - 6, y + 14); c.quadraticCurveTo(x + w * 0.3, y - 24, x + w * 0.6, y); c.quadraticCurveTo(x + w * 0.85, y + 12, x + w, y - 4); c.lineTo(x + w + 16, y + h); c.closePath();
  fillInk(c, lg(c, 0, y, 0, y + h, [[0, col[0]], [1, col[1]]]));
  c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 4; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + w * i / 4, y + 8); c.lineTo(x + w * i / 4 + 26, y + h); c.stroke(); }
}
function clock(c, x, y, s, t, str = '01:23') {
  c.save(); c.translate(x, y); c.scale(s, s);
  rr(c, -130, -70, 260, 140, 22); fillInk(c, lg(c, 0, -70, 0, 70, [[0, '#4a3c34'], [1, '#2a201c']]), 4);
  rr(c, -108, -48, 216, 96, 10); c.fillStyle = '#100808'; c.fill();
  c.font = '800 84px RC'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#ff3020'; c.shadowBlur = 18; c.fillStyle = '#ff4a30';
  c.fillText(Math.floor(t * 2) % 2 === 0 ? str : str.replace(':', ' '), 0, 4); c.restore();
}
function radio(c, x, y, s, k = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = '#9a9a9a'; c.lineWidth = 4; c.beginPath(); c.moveTo(60, -100); c.lineTo(130, -230); c.stroke();
  rr(c, -130, -110, 260, 150, 18); fillInk(c, lg(c, 0, -110, 0, 40, [[0, '#8a5a34'], [1, '#5a3a20']]), 4);
  c.beginPath(); c.arc(-60, -35, 46, 0, Math.PI * 2); fillInk(c, '#2a2220');
  c.save(); c.beginPath(); c.arc(-60, -35, 42, 0, Math.PI * 2); c.clip(); c.fillStyle = '#4a3c34'; for (let i = -4; i <= 4; i++) c.fillRect(-110, -37 + i * 10, 100, 4); c.restore();
  rr(c, 10, -84, 100, 40, 6); fillInk(c, '#e8d8a0'); c.strokeStyle = '#e0423a'; c.lineWidth = 3; c.beginPath(); c.moveTo(26 + k * 68, -84); c.lineTo(26 + k * 68, -44); c.stroke();
  for (const kx of [32, 90]) { c.beginPath(); c.arc(kx, 4, 14, 0, Math.PI * 2); fillInk(c, '#2a2220'); }
  c.restore();
}
function table(c, x, y, w, col = ['#8a6a4a', '#5a4430']) {
  for (const lx of [x + 20, x + w - 44]) { c.fillStyle = '#4a3624'; c.fillRect(lx, y + 20, 24, 400); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(lx, y + 20, 24, 400); }
  rr(c, x, y, w, 28, 6); fillInk(c, lg(c, 0, y, 0, y + 28, [[0, col[0]], [1, col[1]]]));
}
function sink(c, x, y, s, t, on = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#c8ccc8'; c.fillRect(-40, 40, 80, 400); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(-40, 40, 80, 400);
  c.lineWidth = 16; c.strokeStyle = '#b8c0c4'; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -20); c.lineTo(0, -90); c.quadraticCurveTo(0, -122, 44, -112); c.stroke();
  if (on) { c.fillStyle = 'rgba(160,220,255,.75)'; c.fillRect(38, -106, 12, 96); }
  c.beginPath(); c.moveTo(-180, -20); c.lineTo(180, -20); c.quadraticCurveTo(170, 72, 0, 82); c.quadraticCurveTo(-170, 72, -180, -20); fillInk(c, lg(c, 0, -20, 0, 82, [[0, '#f4f6f2'], [1, '#a8aea8']]));
  c.restore();
}
function bottle(c, x, y, s, glow = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (glow) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, 0, -70, 0, 130, [[0, `rgba(140,255,120,${0.55 * glow})`], [1, 'rgba(140,255,120,0)']]); c.fillRect(-140, -200, 280, 280); c.restore(); }
  c.beginPath(); c.moveTo(-26, 0); c.lineTo(-26, -90); c.quadraticCurveTo(-26, -110, -12, -124); c.lineTo(-12, -150); c.lineTo(12, -150); c.lineTo(12, -124); c.quadraticCurveTo(26, -110, 26, -90); c.lineTo(26, 0); c.closePath();
  fillInk(c, lg(c, -26, 0, 26, 0, [[0, '#ffffff'], [0.6, glow ? '#e4ffe0' : '#eef0ea'], [1, glow ? '#a8e8a0' : '#c8ccc4']]));
  rr(c, -14, -162, 28, 14, 4); fillInk(c, '#c8a030', 2);
  c.fillStyle = '#5a8ad8'; c.fillRect(-26, -70, 52, 26); c.lineWidth = 2; c.strokeStyle = INK; c.strokeRect(-26, -70, 52, 26);
  c.restore();
}
function folder(c, x, y, s, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.fillStyle = '#f4f0e4'; c.fillRect(-74, -78, 136, 30);
  rr(c, -90, -64, 180, 128, 8); fillInk(c, lg(c, 0, -64, 0, 64, [[0, '#c8a070'], [1, '#9a7448']]));
  rr(c, -36, -22, 64, 84, 6); fillInk(c, '#8e1e22', 2);
  c.fillStyle = GOLD; c.beginPath(); c.arc(-4, 12, 11, 0, 7); c.fill();
  c.restore();
}
function fridge(c, x, y, s, open = 1, glow = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rr(c, -130, -560, 260, 560, 24); fillInk(c, lg(c, -130, 0, 130, 0, [[0, '#f0eee6'], [1, '#b0aca0']]), 4);
  if (open) {
    rr(c, -112, -540, 224, 520, 14); c.fillStyle = '#e4f0f6'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    for (const sy of [-400, -262, -130]) { c.fillStyle = '#9aa8b0'; c.fillRect(-112, sy, 224, 8); }
    bottle(c, -54, -262, 0.85, glow); bottle(c, 6, -262, 0.85, glow);
    rr(c, -90, -170, 90, 40, 8); fillInk(c, '#f4d05a', 2); rr(c, 20, -168, 70, 36, 14); fillInk(c, '#c8584a', 2);
    rr(c, -80, -452, 70, 50, 8); fillInk(c, '#f0e8d0', 2); c.beginPath(); c.arc(40, -428, 28, 0, 7); fillInk(c, '#e86a4a', 2);
    c.beginPath(); c.moveTo(130, -560); c.lineTo(230, -600); c.lineTo(230, 20); c.lineTo(130, 0); c.closePath(); fillInk(c, lg(c, 130, 0, 230, 0, [[0, '#d8d4c8'], [1, '#f4f2ea']]), 4);
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, 0, -300, 0, 420, [[0, 'rgba(255,255,230,.28)'], [1, 'rgba(255,255,230,0)']]); c.fillRect(-500, -800, 1000, 1000); c.restore();
  } else { rr(c, 92, -420, 14, 120, 7); fillInk(c, '#8a8a84', 2); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(-126, -330, 252, 6); }
  c.restore();
}
function bus(c, x, y, s, t, o = {}) {
  const d = o.dir || 1, body = o.col || ['#f4c84a', '#d8a020', '#a87818'], bob = Math.sin(t * 9 + (o.ph || 0)) * 2 * (o.move ?? 1);
  c.save(); c.translate(x, y + bob * s); c.scale(s * d, s);
  rr(c, -270, -220, 540, 176, 26); fillInk(c, lg(c, 0, -220, 0, -44, [[0, body[0]], [0.6, body[1]], [1, body[2]]]), 4);
  c.fillStyle = '#ece6d6'; c.fillRect(-266, -118, 532, 14);
  for (let i = 0; i < 6; i++) { rr(c, -240 + i * 74, -198, 58, 60, 8); fillInk(c, lg(c, 0, -198, 0, -138, [[0, '#a8d0dc'], [1, '#4a7080']]), 2); }
  rr(c, 204, -198, 44, 140, 6); fillInk(c, o.open ? '#141a1c' : '#3a5058', 2);
  c.fillStyle = '#fff6c0'; c.beginPath(); c.arc(258, -70, 10, 0, 7); c.fill();
  c.restore();
  for (const wx of [-170, 160]) { c.save(); c.translate(x + wx * s * d, y - 36 * s); c.rotate(t * 8 * d * (o.move ?? 1)); c.beginPath(); c.arc(0, 0, 38 * s, 0, 7); fillInk(c, '#1a1a1c', 3); c.fillStyle = '#8a8a8a'; c.beginPath(); c.arc(0, 0, 15 * s, 0, 7); c.fill(); c.fillStyle = '#444'; c.fillRect(-2 * s, -15 * s, 4 * s, 30 * s); c.restore(); }
}
function policeCar(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  rr(c, -170, -110, 340, 74, 20); fillInk(c, lg(c, 0, -110, 0, -36, [[0, '#f0f0ea'], [1, '#b8bcb4']]));
  c.beginPath(); c.moveTo(-100, -110); c.lineTo(-70, -170); c.lineTo(70, -170); c.lineTo(110, -110); c.closePath(); fillInk(c, '#e4e4de');
  c.fillStyle = '#6a8ea0'; c.beginPath(); c.moveTo(-84, -116); c.lineTo(-62, -160); c.lineTo(-6, -160); c.lineTo(-6, -116); c.fill(); c.beginPath(); c.moveTo(6, -116); c.lineTo(6, -160); c.lineTo(62, -160); c.lineTo(92, -116); c.fill();
  c.fillStyle = '#2a5ab0'; c.fillRect(-170, -80, 340, 14);
  const on = Math.floor(t * 8) % 2; rr(c, -40, -192, 36, 22, 6); fillInk(c, on ? '#4a8aff' : '#1a2a5a', 2); rr(c, 4, -192, 36, 22, 6); fillInk(c, on ? '#5a1a1a' : '#ff3a3a', 2);
  c.restore();
  for (const wx of [-110, 110]) { c.beginPath(); c.arc(x + wx * s, y - 34 * s, 32 * s, 0, 7); fillInk(c, '#1a1a1c'); c.fillStyle = '#888'; c.beginPath(); c.arc(x + wx * s, y - 34 * s, 12 * s, 0, 7); c.fill(); }
}
function speaker(c, x, y, s, t, on = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#3a4448'; c.fillRect(-10, -720, 20, 720); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(-10, -720, 20, 720);
  for (const sd of [-1, 1]) { c.save(); c.translate(sd * 12, -660); c.scale(sd, 1);
    c.beginPath(); c.moveTo(0, -14); c.lineTo(96, -52); c.lineTo(96, 52); c.lineTo(0, 14); c.closePath(); fillInk(c, lg(c, 0, -52, 0, 52, [[0, '#c8ccc4'], [1, '#7a807a']]));
    if (on) { c.strokeStyle = 'rgba(255,230,140,.8)'; c.lineWidth = 7; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const k = fract(t * 1.6 + i / 3); c.globalAlpha = 1 - k; c.beginPath(); c.arc(96, 0, 30 + k * 130, -0.5, 0.5); c.stroke(); } c.globalAlpha = 1; }
    c.restore(); }
  c.restore();
}
function ferris(c, x, y, r, t, rot = 0) {
  c.save(); c.translate(x, y);
  c.strokeStyle = '#8a7424'; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * 0.62, r * 1.3); c.lineTo(0, 0); c.lineTo(r * 0.62, r * 1.3); c.stroke();
  c.strokeStyle = '#c0a034'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r * 0.9, 0, 7); c.stroke();
  c.lineWidth = 3; for (let i = 0; i < 20; i++) { const a = rot + i / 20 * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke(); }
  for (let i = 0; i < 10; i++) { const a = rot + i / 10 * Math.PI * 2, sw = Math.sin(t * 0.9 + i) * 0.05;
    c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(sw); c.strokeStyle = '#6a5a20'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 16); c.stroke();
    rr(c, -24, 16, 48, 42, 9); fillInk(c, lg(c, 0, 16, 0, 58, [[0, '#ecc64a'], [1, '#a8781c']]), 2.5); c.fillStyle = 'rgba(110,60,20,.55)'; c.fillRect(-15, 23, 30, 14); c.restore(); }
  c.beginPath(); c.arc(0, 0, 18, 0, 7); fillInk(c, '#6a5a20');
  c.restore();
}
function tree(c, x, y, s, col = ['#3a6a3a', '#24462a'], t = 0) {
  if (s <= 0.01) return; c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#3a2a1c'; c.fillRect(-11, -130, 22, 130); const sw = Math.sin(t * 1.3 + x) * 4;
  for (const [ox, oy, r] of [[0, -210, 82], [-58, -158, 62], [58, -158, 62], [0, -140, 64]]) { c.beginPath(); c.arc(ox + sw, oy, r, 0, 7); fillInk(c, lg(c, 0, oy - r, 0, oy + r, [[0, col[0]], [1, col[1]]]), 3); }
  c.restore();
}
function street(c, y, o = {}) {
  c.fillStyle = o.side || '#3a4440'; c.fillRect(-600, y, W + 1200, 70); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-600, y + 64, W + 1200, 6);
  c.fillStyle = o.road || '#262c2a'; c.fillRect(-600, y + 70, W + 1200, H + 600);
  c.fillStyle = 'rgba(255,255,255,.22)'; for (let x = -600; x < W + 600; x += 130) c.fillRect(x, y + 190, 64, 9);
}
// silhueta em pé olhando para longe
function sil(c, x, y, s, col, t, k, point = 0) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(Math.sin(t * 1.4 + k) * 0.03); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round';
  c.lineWidth = 20; c.beginPath(); c.moveTo(-14, -130); c.lineTo(-18, 0); c.moveTo(14, -130); c.lineTo(18, 0); c.stroke();
  rr(c, -36, -270, 72, 150, 24); c.fill();
  c.lineWidth = 15; c.beginPath(); c.moveTo(-30, -250); c.lineTo(-44, -150); c.moveTo(30, -250); point ? c.lineTo(110, -310 + Math.sin(t * 3 + k) * 8) : c.lineTo(44, -150); c.stroke();
  c.beginPath(); c.arc(0, -312, 42, 0, Math.PI * 2); c.fill(); c.restore();
}
function particles(c, t, n, col, o = {}) { // flocos/partículas caindo
  for (let i = 0; i < n; i++) { const sp = (o.sp || 0.06) * (0.6 + R(i, 3)), x = fract(R(i, 1) + Math.sin(t * 0.7 + i) * 0.015 + (o.dx || 0) * t * (0.5 + R(i, 6))) * (W + 100) - 50, y = fract(R(i, 2) + t * sp) * (H + 100) - 50, r = (o.r || 3) * (0.5 + R(i, 5));
    c.fillStyle = `rgba(${col},${(o.a || 0.8) * (0.4 + 0.6 * R(i, 4))})`; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
}
function nightCity(c, t, o = {}) {
  sky(c, ['#04080c', '#0a161c', '#12252a'], 50, t);
  if (o.plant) plant(c, t, o.plant[0], o.plant[1], o.plant[2], { broken: o.broken, lit: 1, beam: o.beam, fire: o.fire });
  c.fillStyle = 'rgba(4,8,10,.35)'; c.fillRect(-600, 0, W + 1200, H);
  blockRow(c, o.y1 || 860, 3, { wall: '#1a2426', lit: o.lit ?? 0.12, blue: o.blue, hmin: 200, hmax: 380 });
  blockRow(c, o.y2 || 1060, 7, { wall: '#243032', lit: o.lit ?? 0.12, blue: o.blue, hmin: 300, hmax: 520 });
  c.fillStyle = '#0c1214'; c.fillRect(-600, o.y2 || 1060, W + 1200, 600);
}
// fachada do prédio com o herói numa janela aberta (abertura e loop)
const WIN = [130, 560, 420, 490];
function facade(c, t, fl) {
  c.fillStyle = lg(c, 0, -800, 0, 2200, [[0, '#18252a'], [1, '#0e1618']]); c.fillRect(-1200, -1000, W + 2400, 3600);
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 4; for (let i = -6; i <= 8; i++) { c.beginPath(); c.moveTo(HX - 260 + i * 520, -1000); c.lineTo(HX - 260 + i * 520, 2600); c.stroke(); }
  for (let j = -3; j <= 4; j++) { c.beginPath(); c.moveTo(-1200, WIN[1] - 75 + j * 640); c.lineTo(W + 1200, WIN[1] - 75 + j * 640); c.stroke(); }
  for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) {
    const x = WIN[0] + i * 520, y = WIN[1] + j * 640, [, , w, h] = WIN, hero = !i && !j, r = R(i * 7 + j * 3 + 20, 4);
    c.fillStyle = hero ? lg(c, 0, y, 0, y + h, [[0, '#0b1418'], [1, '#18282c']]) : r < 0.3 ? '#3a3020' : '#0c1416'; c.fillRect(x, y, w, h);
    if (hero) glowAt(c, x + 60, y + 160, 220, '255,190,110', 0.12);
    else if (r < 0.3) glowAt(c, x + w / 2, y + h / 2, 260, '255,190,110', 0.25);
    if (!hero) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = `rgba(130,205,255,${0.25 * fl})`; c.fillRect(x, y, w, h); c.restore(); glass(c, x, y, w, h, 0.1); }
    if (!hero) { if (r > 0.6) sil(c, x + w * (0.3 + R(i, j) * 0.4), y + h + 120, 0.9, 'rgba(6,10,12,.9)', t, i * 3 + j); frameWin(c, x, y, w, h, '#8a8a80'); }
  }
  glowAt(c, W + 200, 300, 1100, '110,180,255', 0.18 * fl);
}
function heroWinFront(c, t) {
  const [x, y, w, h] = WIN;
  for (const sd of [-1, 1]) { const px = sd < 0 ? x : x + w; c.beginPath(); c.moveTo(px, y); c.lineTo(px + sd * 70, y + 30); c.lineTo(px + sd * 70, y + h - 30); c.lineTo(px, y + h); c.closePath();
    fillInk(c, 'rgba(160,210,230,.18)'); c.lineWidth = 9; c.strokeStyle = '#8a8a80'; c.stroke(); }
  c.lineWidth = 18; c.strokeStyle = '#8a8a80'; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); c.stroke();
  c.fillStyle = '#18252a'; c.fillRect(x - 200, y + h + 20, w + 400, 900);
  rr(c, x - 34, y + h - 6, w + 68, 30, 6); fillInk(c, lg(c, 0, y + h - 6, 0, y + h + 24, [[0, '#a8a89a'], [1, '#6a6a60']]));
}
const blueTint = (k) => (c, x, y, s) => rg(c, x + 160 * s, y - 520 * s, 0, 560 * s, [[0, `rgba(140,205,255,${0.36 * k})`], [1, `rgba(60,110,220,${0.1 * k})`]]);
function shotFace(t, z) {
  const fl = 0.85 + 0.15 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23), [sx, sy] = shake(t, 2.5), C = cam(z, HX, 735, sx, sy);
  apply(ctx, C); facade(ctx, t, fl); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const touch = ease(range(t, 1.5, 1.9)), lk = holdSeq(t, [[0, 0.35], [1.1, -0.25], [2.3, 0.4], [3.3, 0.1]]);
  figC({ hL: [-150, -205], hR: [lerp(150, 116, touch), lerp(-205, -330, touch) + Math.sin(t * 3) * 4], turn: lk * 0.8, look: [lk, -0.55], tilt: Math.sin(t * 1.7) * 0.04 - lk * 0.05,
    brow: 1.1, mouth: 'o', up: 0.5, blink: blinkAt(t, [2.0, 3.7]), sweat: 1, cape: 0.4, drop: Math.sin(t * 2) * 2, tint: blueTint(fl) }, t, HX, 1299, 1.2, HERO, C);
  apply(ctx, C); heroWinFront(ctx, t); ctx.setTransform(1, 0, 0, 1, 0, 0);
  specks(ctx, t, 30, 0.4); vignette(ctx, 0.7);
}

/* ---------- herói nas escolhas ---------- */
function choiceHero(t, D) {
  const rev = t >= D.rev, tr = t - D.rev; let P, yoff = 0;
  if (!rev) {
    const chin = ease(range(t, D.a - 0.45, D.a + 0.05)), timer = t >= D.t;
    const side = timer ? holdSeq(t, [[D.t, 0], [D.t + 0.1, -1], [D.t + 0.55, 1], [D.t + 1.0, -1], [D.t + 1.45, 1], [D.t + 1.9, -1]], 0.1) : holdSeq(t, [[D.L, 0], [D.a, -1], [D.b, 1]], 0.25);
    const tap = timer ? Math.max(0, Math.sin(t * 12)) : 0;
    P = { hL: [-104 + Math.sin(t * 1.8) * 4, -184], hR: [lerp(104, 30, chin), lerp(-184, -398, chin) + Math.sin(t * 6) * 3 * chin], fL: [0, tap * 14], drop: 4 + Math.sin(t * 1.8) * 3,
      lean: Math.sin(t * 0.9) * 0.02 + side * 0.015, tilt: side * 0.12, turn: side * 0.45, look: [side * 0.8, -0.7], brow: timer ? 0.9 : 0.5, browUp: side > 0.5 ? 1 : side < -0.5 ? -1 : 0,
      mouth: timer ? 'side' : 'line', blink: blinkAt(t, [D.a + 0.9, D.b + 0.7, D.b + 2.6]), sweat: timer ? 1 : 0 };
  } else {
    const ant = range(tr, 0, 0.12), air = range(tr, 0.12, 0.62), land = bump(tr, 0.62, 0.22), pump = ease(range(tr, 0.06, 0.22));
    yoff = -170 * Math.sin(Math.PI * air) * (tr < 0.62 ? 1 : 0);
    P = { hL: [-150, -260], hR: [lerp(104, 112, pump), lerp(-184, -610, pump) + (tr > 0.75 ? Math.sin((tr - 0.75) * 14) * 16 : 0)], fL: [0, tr > 0.12 && tr < 0.62 ? 26 : 0], fR: [0, tr > 0.12 && tr < 0.62 ? 10 : 0],
      drop: 30 * (tr < 0.12 ? ease(ant) : 0) + 26 * land, sq: tr < 0.12 ? -0.07 * ant : (tr < 0.35 ? 0.08 * (1 - range(tr, 0.12, 0.35)) : -0.08 * land),
      crest: 0.3 * bump(tr, 0.12, 0.55), look: [0, -0.3], brow: -0.3, mouth: 'grin', blink: blinkAt(tr, [1.0]), cape: 2 };
  }
  compositeHero(P, t, HX, 1480 + yoff, 1.0);
}
function choiceScene(t, D, bgA, bgB) {
  const [sx, sy] = shake(t, 1.5), z = 1.06 + (t - D.L) * 0.004;
  const which = t < D.b ? bgA : t < D.t ? bgB : ((Math.floor((t - D.t) / 0.45) % 2) ? bgB : bgA);
  bgBlur(c => { apply(c, cam(z, HX, 640, sx, sy)); which(c, t); }, 6);
  ctx.fillStyle = 'rgba(4,8,8,.38)'; ctx.fillRect(0, 0, W, H);
  choiceHero(t, D); specks(ctx, t, 40, 0.5); vignette(ctx, 0.6);
}

/* ---------- planos ---------- */
const SHOTS = [];
const add = (a, b, fn) => SHOTS.push([a, b, fn]);
// 1. no perigo desde o quadro 1: rosto iluminado de azul na janela; a câmera recua e mostra o prédio
add(0, M.expl, t => shotFace(t, lerp(1, 0.74, ease(range(t, 0.3, M.expl)))));
// 2. a explosão do Reator 4
add(M.expl, M.L2, (t, tl) => {
  const b = range(tl, 0.22, 0.3), [sx, sy] = shake(t, 4 + 14 * bump(tl, 0.22, 0.9)), C = cam(1 + tl * 0.04, HX, 900, sx, sy);
  apply(ctx, C); sky(ctx, ['#04080c', '#0c1820', '#1a2a30'], 50, t);
  glowAt(ctx, HX + 120, 640, 700 * b, '255,170,90', 0.5 * b);
  plant(ctx, t, HX - 110, 900, 0.8, { broken: b > 0, beam: b, lit: 1 });
  if (b > 0) { const k = range(tl, 0.22, 1.4), fx = HX + 2, fy = 900 - 220;
    ctx.fillStyle = rg(ctx, fx, fy, 0, 60 + 340 * eob(k), [[0, `rgba(255,250,230,${1 - k * 0.6})`], [0.3, `rgba(255,170,70,${0.8 - k * 0.5})`], [1, 'rgba(255,90,30,0)']]); ctx.fillRect(fx - 420, fy - 420, 840, 840);
    ctx.strokeStyle = `rgba(255,230,190,${0.7 * (1 - k)})`; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(fx, fy + 60, 80 + 600 * k, 30 + 160 * k, 0, 0, 7); ctx.stroke();
    for (let i = 0; i < 16; i++) { const a = -Math.PI * (0.1 + 0.8 * R(i, 2)), v = 500 + R(i, 3) * 500, px = fx + Math.cos(a) * v * k, py = fy + Math.sin(a) * v * k + 600 * k * k;
      ctx.save(); ctx.translate(px, py); ctx.rotate(t * 6 + i); rr(ctx, -12, -8, 24 + R(i, 4) * 20, 16, 3); fillInk(ctx, R(i, 5) < 0.4 ? '#ff9a4a' : '#2a2a2a', 2); ctx.restore(); }
    plume(ctx, t, fx, fy, 0.8 * k + 0.2, '60,60,64', 8, 0.25, 0.6 * k); }
  ctx.fillStyle = '#081012'; ctx.fillRect(-600, 900, W + 1200, 800); blockRow(ctx, 1080, 11, { wall: '#0e1618', lit: 0.1, hmin: 150, hmax: 260 });
  ctx.setTransform(1, 0, 0, 1, 0, 0); specks(ctx, t, 40, 0.5); vignette(ctx, 0.7);
});
// 3. 1h23: o herói dormindo, relógio na mesinha
function bedroom(c, t, o = {}) {
  room(c, { wall: ['#16242a', '#0c1418'], floor: 1010, win: [430, 200, 230, 300], outside: cc => { sky(cc, ['#04080c', '#0e1c22'], 20, t); blockRow(cc, 530, 5, { wall: '#162024', lit: 0.15, hmin: 120, hmax: 220 }); if (o.glow) glowAt(cc, 600, 440, 300, '130,205,255', 0.7 * o.glow); } });
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(150,200,255,${0.06 + 0.12 * (o.glow || 0)})`; c.beginPath(); c.moveTo(430, 200); c.lineTo(660, 200); c.lineTo(500, 1200); c.lineTo(80, 1200); c.closePath(); c.fill(); c.restore();
}
add(M.L2, 7.84, (t, tl) => {
  const C = cam(1.04 + tl * 0.03, HX, 820);
  bgBlur(c => { apply(c, C); bedroom(c, t); }, 2);
  apply(ctx, C); rr(ctx, 30, 640, 170, 400, 10); fillInk(ctx, '#4a3424'); bed(ctx, 200, 700, 470); ctx.setTransform(1, 0, 0, 1, 0, 0);
  figC({ lean: -Math.PI / 2 + 0.02, blink: 1, mouth: 'line', hL: [-50, -260], hR: [50, -260], tilt: Math.PI / 2 - 0.18, crest: (Math.PI / 2 - 0.18) * 0.6, drop: Math.sin(t * 1.6) * 3, cape: 0 }, t, 660, 676, 0.72, HERO, C);
  apply(ctx, C); blanket(ctx, 326, 598, 356, 200); clock(ctx, 115, 580, 0.62, t); ctx.setTransform(1, 0, 0, 1, 0, 0);
  specks(ctx, t, 20, 0.3); vignette(ctx, 0.8);
});
// 4. o estrondo: acorda num pulo, a janela treme
add(7.84, M.blue, (t, tl) => {
  const hit = t >= M.crash, k = hit ? t - M.crash : 0, [sx, sy] = shake(t, hit ? 3 + 13 * Math.exp(-k * 1.5) : 0), glow = range(t, 10.25, 10.8);
  const C = cam(1.05, HX, 700, sx, sy);
  bgBlur(c => { apply(c, C); bedroom(c, t, { glow }); }, 3);
  const jolt = bump(k, 0, 0.35), awake = hit ? 1 : 0, lookW = ease(range(t, 9.0, 9.3));
  figC({ hL: hit ? [-120 + jolt * -30, -330 - jolt * 80] : [-110, -200], hR: hit ? [lerp(120, 150, lookW), lerp(-330, -260, lookW) - jolt * 80] : [110, -200], drop: hit ? -jolt * 30 : 30, sq: hit ? 0.06 * jolt : -0.03,
    lean: hit ? 0.02 * Math.sin(t * 9) : 0.12, turn: lookW * 0.7, look: hit ? [lerp(0, 1, lookW), -0.3] : [0, 0], brow: hit ? 1.25 : 0, up: awake, mouth: hit ? (k < 1.2 ? 'o' : 'open') : 'line',
    blink: hit ? blinkAt(t, [9.6]) : 1, sweat: hit ? 1 : 0, cape: 0.5, tint: glow ? blueTint(glow * 0.8) : 0 }, t, HX - 30, 1320, 1.1, HERO, C);
  apply(ctx, C); blanket(ctx, -40, 1010, 800, 300); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (hit) { particles(ctx, t, 30, '200,190,170', { sp: 0.35, r: 2.5, a: 0.6 * Math.exp(-k * 0.6) }); }
  specks(ctx, t, 20, 0.3); vignette(ctx, 0.7);
});
// 5. brilho azul corta o céu sobre a usina
add(M.blue, M.L3, (t, tl) => {
  const C = cam(1.03 + tl * 0.03, 250, 620), fl = 0.85 + 0.15 * Math.sin(t * 9);
  bgBlur(c => { apply(c, C); room(c, { wall: ['#16242a', '#0c1418'], floor: 1060, win: [40, 220, 430, 560], outside: cc => { sky(cc, ['#060c14', '#10283a', '#1a3a4a'], 30, t); plant(cc, t, 230, 740, 0.55, { broken: 1, lit: 1, beam: fl }); glowAt(cc, 300, 560, 400, '130,205,255', 0.35 * fl); blockRow(cc, 800, 9, { wall: '#101a1e', lit: 0.1, blue: 1, hmin: 60, hmax: 140 }); } });
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(130,205,255,${0.14 * fl})`; c.beginPath(); c.moveTo(40, 220); c.lineTo(470, 220); c.lineTo(760, 1300); c.lineTo(200, 1300); c.closePath(); c.fill(); c.restore(); }, 1.5);
  const lk = holdSeq(tl, [[0, -0.6], [1.2, -0.9], [2.2, -0.7]]);
  figC({ hL: [-140, -360 + Math.sin(t * 2) * 4], hR: [104, -184], turn: -0.85, look: [-1, lk * 0.6], tilt: 0.08, brow: 1.2, browUp: -1, mouth: 'o', up: 0.6, blink: blinkAt(tl, [1.6]), sweat: 1, tint: (c, x, y, s) => rg(c, x - 200 * s, y - 470 * s, 0, 520 * s, [[0, `rgba(150,215,255,${0.6 * fl})`], [1, 'rgba(60,110,220,.15)']]) },
    t, 520, 1330, 1.12, HERO, C);
  specks(ctx, t, 30, 0.4); vignette(ctx, 0.7);
});
// 6. o reator 4 acabou de se abrir
add(M.L3, M.rad, (t, tl) => {
  const [sx, sy] = shake(t, 2), C = cam(1 + tl * 0.05, HX, 640, sx, sy);
  apply(ctx, C); sky(ctx, ['#04080c', '#0c1a24', '#1c2c34'], 40, t); plume(ctx, t, HX + 40, 520, 1.2, '50,56,60', 10, 0.12, 0.7);
  plant(ctx, t, HX - 210, 1000, 1.5, { broken: 1, lit: 1 });
  for (let i = 0; i < 9; i++) { const x = 40 + R(i, 3) * 600, y = 1010 + R(i, 4) * 120, g = 0.6 + 0.4 * Math.sin(t * 5 + i); glowAt(ctx, x, y, 40, '255,150,70', 0.5 * g); ctx.save(); ctx.translate(x, y); ctx.rotate(i); rr(ctx, -16, -10, 32, 20, 4); fillInk(ctx, '#2a2420', 2); ctx.restore(); }
  ctx.fillStyle = 'rgba(6,10,12,.6)'; ctx.fillRect(-600, 1000, W + 1200, 600);
  ctx.setTransform(1, 0, 0, 1, 0, 0); particles(ctx, t, 50, '255,190,120', { sp: -0.05, r: 2.5, a: 0.7 }); vignette(ctx, 0.7);
});
// 7. radiação invisível espalhando pela cidade adormecida
add(M.rad, M.nada, (t, tl) => {
  const C = cam(1.04 + tl * 0.02, HX, 700);
  apply(ctx, C); sky(ctx, ['#04080c', '#0a161c', '#12252a'], 50, t); plant(ctx, t, 560, 720, 0.32, { broken: 1, lit: 1, fire: 0 });
  for (let i = 0; i < 6; i++) { const k = fract(tl * 0.28 + i / 6); ctx.strokeStyle = `rgba(150,255,170,${0.45 * (1 - k)})`; ctx.lineWidth = 5; ctx.setLineDash([16, 18]); ctx.beginPath(); ctx.ellipse(580, 680, 60 + k * 900, 20 + k * 300, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.setLineDash([]);
  blockRow(ctx, 860, 3, { wall: '#1a2426', lit: 0.05, hmin: 200, hmax: 380 }); blockRow(ctx, 1080, 7, { wall: '#243032', lit: 0.05, hmin: 300, hmax: 520 }); ctx.fillStyle = '#0c1214'; ctx.fillRect(-600, 1080, W + 1200, 600);
  for (let i = 0; i < 7; i++) { const x = fract(R(i, 2) - tl * 0.05) * (W + 600) - 300, y = 560 + R(i, 3) * 500, r = 160 + R(i, 4) * 160; ctx.fillStyle = rg(ctx, x, y, 0, r, [[0, 'rgba(120,255,150,.13)'], [1, 'rgba(120,255,150,0)']]); ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); particles(ctx, t, 70, '150,255,170', { sp: 0.02, dx: -0.04, r: 3, a: 0.8 }); vignette(ctx, 0.7);
});
// 8. ninguém avisa nada: rádio mudo na cozinha
function kitchen(c, t, o = {}) {
  room(c, { wall: o.day ? ['#4a5a56', '#2e3a38'] : ['#1e2c2a', '#121c1a'], floor: 1060, win: [380, 260, 260, 300], outside: cc => { sky(cc, o.day ? ['#7aa4b4', '#c8d8c8'] : ['#0c1820', '#2a4048'], 0, t); blockRow(cc, 600, 13, { wall: o.day ? '#6a7a76' : '#1c2628', day: o.day, lit: 0.1, hmin: 80, hmax: 200 }); } });
  c.fillStyle = '#3a4a46'; c.fillRect(-600, 760, W + 1200, 12);
}
add(M.nada, M.L4, (t, tl) => {
  const C = cam(1.03 + tl * 0.02, HX, 800);
  bgBlur(c => { apply(c, C); kitchen(c, t); }, 2);
  const tap = t > 21.2 ? Math.max(0, Math.sin((t - 21.2) * 14)) * (t < 22.4 ? 1 : 0) : 0, reach = ease(range(t, 20.6, 21.1));
  figC({ hL: [-108, -196], hR: [lerp(104, 196, reach), lerp(-184, -300, reach) - tap * 22], turn: 0.55, look: [0.9, 0.5], tilt: 0.12, brow: 0.8, browUp: 1, mouth: 'side', blink: blinkAt(tl, [0.4, 2.3]), lean: 0.04 * reach }, t, 250, 1240, 1.0, HERO, C);
  apply(ctx, C); table(ctx, 40, 1000, 640); radio(ctx, 500, 990, 0.9, 0.3);
  ctx.save(); ctx.translate(560, 760); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5); ctx.lineWidth = 6; ctx.strokeStyle = '#e0423a'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-26, -26); ctx.lineTo(26, 26); ctx.moveTo(26, -26); ctx.lineTo(-26, 26); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.stroke(); ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0); specks(ctx, t, 20, 0.3); vignette(ctx, 0.75);
});
// cidade de dia (manhã normal, meio-dia pesado, dia 2)
function dayStreet(c, t, o = {}) {
  sky(c, o.sky || ['#7aa8b8', '#b8d0c8', '#e0e0c8'], 0, t);
  if (o.sun) glowAt(c, o.sun[0], o.sun[1], 260, o.sunCol || '255,250,220', 0.6);
  if (o.plume) { plant(c, t, 560, 700, 0.28, { lit: 0, wall: '#7a8a86' }); plume(c, t, 600, 620, 0.4, '120,120,110', 8, 0.08, 0.5); }
  blockRow(c, 760, 21, { wall: o.wallFar || '#8a9a94', day: 1, winD: '#a0b4b8', hmin: 220, hmax: 360 });
  for (let i = 0; i < 6; i++) tree(c, 30 + i * 140 + R(i, 5) * 40, 790, 0.7 + R(i, 6) * 0.3, o.tree || ['#6a9a5a', '#3a6a3a'], t);
  street(c, 790, { side: o.side || '#9a9c90', road: o.road || '#5a5e5a' });
  if (o.haze) { c.fillStyle = `rgba(${o.haze},.35)`; c.fillRect(-600, -600, W + 1200, H + 1200); }
}
function walker(c, t, n, x, y, s, dir = 1, o = {}) { figure(c, x, y, s, { ...walkP(t + n * 0.37, o.sp || 8), turn: dir * 0.7, look: [dir * 0.9, 0], blink: blinkAt(fract(t * 0.3 + n * 0.13) * 3, [1.2]), mouth: o.mouth || 'line', ...o.P }, t, civ(n, o.O)); }
add(M.L4, M.kids, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 800);
  bgBlur(c => { apply(c, C); dayStreet(c, t, { sun: [560, 260] }); for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, x = fract(R(i, 3) + tl * 0.08 * d) * (W + 300) - 150; walker(c, t, i + 2, x, 900, 0.42, d); } }, 3);
  const st = ease(range(tl, 0.3, 1.0)) * (1 - ease(range(tl, 1.6, 2.2)));
  figC({ hL: [lerp(-104, -150, st), lerp(-184, -600, st)], hR: [lerp(104, 150, st), lerp(-184, -600, st)], sq: 0.05 * st, drop: -8 * st, blink: st > 0.5 ? 1 : blinkAt(tl, [2.2]), mouth: st > 0.5 ? 'o' : 'smile', up: 0.3, tilt: 0.06 * st, look: [0, -0.2], brow: -0.4 }, t, HX, 1240, 1.0, HERO, C);
  specks(ctx, t, 20, 0.3); vignette(ctx, 0.5);
});
// 10. crianças indo para a escola, ruas cheias
add(M.kids, M.L5, (t, tl) => {
  const C = cam(1.02 + tl * 0.015, HX, 800);
  bgBlur(c => { apply(c, C); dayStreet(c, t, { sun: [120, 240] }); c.fillStyle = '#c8b898'; c.fillRect(-60, 420, 520, 340); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(-60, 420, 520, 340);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { c.fillStyle = '#5a7a84'; c.fillRect(-30 + i * 80, 450 + j * 90, 50, 60); } c.fillStyle = '#5a3a24'; c.fillRect(160, 660, 80, 100);
    for (let i = 0; i < 5; i++) { const x = fract(R(i, 7) + tl * 0.07) * (W + 300) - 150; walker(c, t, i + 5, x, 900, 0.45, 1); } }, 3);
  for (let i = 0; i < 5; i++) { const x = fract(R(i, 9) + tl * 0.09) * (W + 400) - 200, kid = i % 3 !== 2; ch.clearRect(0, 0, W, H);
    fig({ ...walkP(t + i, 9), turn: 0.7, look: [0.9, -0.1], mouth: kid ? 'smile' : 'line', blink: blinkAt(fract(t * 0.25 + i * 0.2) * 4, [1]) }, t, x * C.z + C.tx, 1080 * C.z + C.ty, (kid ? 0.55 : 0.78) * C.z, civ(i + 11, kid ? { hat: i === 1 ? 'cap' : undefined, hatC: '#c84a4a' } : {}), 'rgba(130,235,205,.6)'); }
  figC({ hL: [-104, -184], hR: [104, -184], turn: holdSeq(tl, [[0, -0.5], [1.4, 0.4], [2.8, -0.3]]), look: [holdSeq(tl, [[0, -0.8], [1.4, 0.7], [2.8, -0.5]]), 0], brow: 0.7, mouth: 'line', blink: blinkAt(tl, [2.0]) }, t, 470, 1290, 0.95, HERO, C);
  specks(ctx, t, 20, 0.3); vignette(ctx, 0.5);
});
// 11. meio-dia: o ar fica pesado
add(M.L5, M.metal, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 760), wipe = bump(t, 31.4, 1.4);
  bgBlur(c => { apply(c, C); dayStreet(c, t, { sky: ['#a8a070', '#c8b884', '#d8c898'], sun: [330, 260], sunCol: '255,240,180', plume: 1, haze: '200,180,110', tree: ['#7a8a4a', '#4a5a2a'], wallFar: '#9a9a80' }); }, 3);
  const s = 0.9 + tl * 0.03, w = walkP(t, 5.5, 0.7);
  figC({ ...w, hR: wipe > 0.05 ? [lerp(104, 50, wipe), lerp(-184, -560, wipe)] : w.hR, turn: Math.sin(tl * 0.8) * 0.2, look: [0, -0.5 + wipe * 0.3], brow: 0.6, mouth: wipe > 0.3 ? 'open' : 'line', sweat: 1, blink: Math.max(blinkAt(tl, [1.0, 3.6]), wipe > 0.5 ? 0.6 : 0), tilt: -0.05 * wipe, up: -0.3 }, t, HX, 1240, s, HERO, C);
  ctx.fillStyle = 'rgba(200,180,110,.12)'; ctx.fillRect(0, 0, W, H); particles(ctx, t, 50, '255,240,200', { sp: 0.01, dx: 0.02, r: 2.5, a: 0.5 }); vignette(ctx, 0.55);
});
// 12. gosto metálico na boca (close)
add(M.metal, M.L6, (t, tl) => {
  const C = cam(1, HX, 640), hand = ease(range(t, 35.0, 35.4));
  bgBlur(c => { apply(c, C); dayStreet(c, t, { sky: ['#a8a070', '#c8b884', '#d8c898'], sun: [140, 300], haze: '200,180,110', tree: ['#7a8a4a', '#4a5a2a'], wallFar: '#9a9a80' }); }, 9);
  const shim = 0.5 + 0.5 * Math.sin(t * 7);
  figC({ hR: [lerp(104, 40, hand), lerp(-184, -380, hand)], hL: [-104, -184], brow: 0.9, browUp: -1, mouth: 'wavy', blink: 0.35 + blinkAt(tl, [1.6]) * 0.65, tilt: Math.sin(tl * 2) * 0.05, turn: Math.sin(tl * 1.3) * 0.15, look: [0, 0.2], sweat: 1,
    tint: (c, x, y, s) => rg(c, x, y - 400 * s, 0, 260 * s, [[0, `rgba(170,190,215,${0.25 + 0.1 * shim})`], [1, 'rgba(170,190,215,0)']]) }, t, HX, 1720, 2.3, HERO, C);
  for (let i = 0; i < 12; i++) { const k = fract(t * 0.6 + i / 12), a = i * 2.4, r = 140 + k * 160, x = HX + Math.cos(a) * r, y = 820 + Math.sin(a) * r * 0.5 - k * 60, sz = 9 * Math.sin(Math.PI * k);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i); ctx.fillStyle = 'rgba(230,240,255,.9)'; ctx.beginPath(); ctx.moveTo(0, -sz * 2); ctx.lineTo(sz * 0.5, 0); ctx.lineTo(0, sz * 2); ctx.lineTo(-sz * 0.5, 0); ctx.closePath(); ctx.fill(); ctx.rotate(Math.PI / 2); ctx.fill(); ctx.restore(); }
  vignette(ctx, 0.6);
});
// 13. ESCOLHA 1: A em casa com as janelas fechadas / B na ponte vendo o incêndio
function homeA(c, t) { room(c, { wall: ['#4a5652', '#2a3432'], floor: 1060, win: [180, 280, 330, 420], outside: cc => dayStreet(cc, t, { sky: ['#a8a070', '#d8c898'], haze: '200,180,110' }) });
  c.fillStyle = 'rgba(120,255,150,.08)'; c.fillRect(180, 280, 330, 420); }
function bridgeB(c, t) {
  sky(c, ['#0a0e16', '#1c1a26', '#3a2420'], 30, t); glowAt(c, 470, 640, 460, '255,140,60', 0.4);
  plant(c, t, 400, 720, 0.6, { broken: 1, lit: 1 }); plume(c, t, 490, 560, 0.8, '60,50,50', 8, 0.12, 0.6);
  c.fillStyle = '#0c1012'; c.fillRect(-600, 720, W + 1200, H + 600);
  c.strokeStyle = '#2a3236'; c.lineWidth = 8; c.beginPath(); for (let x = -400; x < W + 400; x += 90) { c.moveTo(x, 900); c.lineTo(x + 45, 790); c.lineTo(x + 90, 900); } c.moveTo(-400, 790); c.lineTo(W + 400, 790); c.stroke();
  c.fillStyle = '#1e2428'; c.fillRect(-600, 900, W + 1200, 40);
  for (let i = 0; i < 9; i++) sil(c, 20 + i * 80 + R(i, 3) * 30, 900, 0.4 + R(i, 4) * 0.1, '#060809', t, i, i % 3 === 0);
  glowAt(c, 400, 900, 500, '255,140,60', 0.12);
}
const D1 = { L: M.L6, a: M.a1, b: M.b1, t: M.t1, rev: M.L7, title: 'ESCOLHA 1', sub: 'A radiação está no ar. O que você faz?', A: ['Fechar a casa', 'e lavar o corpo'], B: ['Subir na ponte', 'para ver o incêndio'], iconA: 'home', iconB: 'bridge', ok: 'A' };
add(M.L6, M.L7 + 1.6, t => choiceScene(t, D1, homeA, bridgeB));
// 16. A! poeira radioativa caindo como neve lá fora; o herói seguro atrás do vidro
add(M.L7 + 1.6, M.lave, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 700);
  bgBlur(c => { apply(c, C); room(c, { wall: ['#3a4844', '#222c2a'], floor: 1080, win: [260, 250, 380, 560], outside: cc => { dayStreet(cc, t, { sky: ['#8a9a90', '#b8c0a8'], haze: '170,190,160' }); particles(cc, t, 90, '220,255,220', { sp: 0.05, r: 4, a: 0.9 }); glowAt(cc, 450, 520, 300, '160,255,170', 0.2); } }); }, 1.5);
  ctx.save(); ctx.beginPath(); apply(ctx, C); ctx.rect(260, 250, 380, 560); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clip(); particles(ctx, t + 3, 40, '220,255,220', { sp: 0.06, r: 5, a: 0.9 }); ctx.restore();
  const lean = ease(range(tl, 0.4, 0.9));
  figC({ hL: [-104, -184], hR: [lerp(104, 190, lean), lerp(-184, -380, lean)], turn: 0.75, look: [1, -0.2], tilt: 0.06, brow: 0.7, mouth: 'line', blink: blinkAt(tl, [1.4, 3.0]), lean: 0.03 * lean }, t, 170, 1260, 1.0, HERO, C);
  vignette(ctx, 0.6);
});
// 17. lave tudo o que ela tocou
add(M.lave, M.L8, (t, tl) => {
  const C = cam(1.03 + tl * 0.02, HX, 800), splash = ease(range(t, 57.4, 57.7));
  bgBlur(c => { apply(c, C); c.fillStyle = '#7aa8a8'; c.fillRect(-600, -600, W + 1200, H + 1200); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4;
    for (let x = -600; x < W + 600; x += 70) { c.beginPath(); c.moveTo(x, -600); c.lineTo(x, H + 600); c.stroke(); } for (let y = -600; y < H + 600; y += 70) { c.beginPath(); c.moveTo(-600, y); c.lineTo(W + 600, y); c.stroke(); }
    rr(c, 190, 420, 300, 240, 20); fillInk(c, lg(c, 0, 330, 0, 630, [[0, '#c8e0e8'], [1, '#8ab0b8']]), 8); }, 2.5);
  const rub = Math.sin(t * 14) * 18;
  figC({ hL: splash > 0.1 ? [lerp(-40, -50, splash), lerp(-270, -440, splash)] : [-40 + rub, -280], hR: splash > 0.1 ? [lerp(40, 50, splash), lerp(-270, -440, splash)] : [40 - rub, -265], look: [0, 0.8 - splash * 0.8], brow: 0.6, mouth: splash > 0.5 ? 'o' : 'line', blink: splash > 0.4 ? 1 : blinkAt(tl, [1.2]), tilt: Math.sin(t * 3) * 0.03, lean: 0.02 }, t, HX, 1260, 1.0, HERO, C);
  apply(ctx, C); sink(ctx, HX, 1010, 0.95, t); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 14; i++) { const k = fract(t * 1.5 + i / 14), a = R(i, 2) * Math.PI - Math.PI, x = HX + Math.cos(a) * 120 * k + (splash > 0.1 ? 0 : 0), y = (splash > 0.1 ? 820 : 980) + Math.sin(a) * 90 * k + 140 * k * k; ctx.fillStyle = `rgba(190,235,255,${0.8 * (1 - k)})`; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); }
  for (let i = 0; i < 8; i++) { const x = HX - 60 + R(i, 4) * 120, y = 960 - fract(t * 0.5 + R(i, 5)) * 80; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 6 + R(i, 6) * 8, 0, 7); ctx.stroke(); }
  vignette(ctx, 0.55);
});
// 18. Dia 2, 14h: o silêncio acabou (carro da polícia, sirene)
add(M.L8, M.mil, (t, tl) => {
  const C = cam(1.02 + tl * 0.015, HX, 800), on = t >= M.sil, k = t - M.sil;
  bgBlur(c => { apply(c, C); dayStreet(c, t, { sky: ['#8a9aa0', '#b8c0bc'], wallFar: '#7a8a86', tree: ['#5a7a4a', '#34502a'] }); if (on) policeCar(c, lerp(-300, W + 300, clamp(k / 2.2)), 940, 0.9, t); }, 2.5);
  if (on) { const ph = Math.floor(t * 8) % 2; ctx.fillStyle = ph ? 'rgba(70,120,255,.16)' : 'rgba(255,60,60,.14)'; ctx.fillRect(0, 0, W, H); }
  const turn = on ? ease(range(k, 0, 0.25)) : 0;
  figC({ hL: [-104, -184], hR: [104, -184], turn: lerp(0, -0.8, turn) + (k > 1.1 ? ease(range(k, 1.1, 2.0)) * 1.4 : 0), look: [on ? lerp(-1, 0.9, ease(range(k, 0.8, 2.0))) : 0, 0], brow: on ? 1.1 : 0.4, mouth: on ? 'o' : 'line', drop: on ? -bump(k, 0, 0.3) * 20 : 0, sq: on ? 0.05 * bump(k, 0, 0.3) : 0, blink: blinkAt(tl, [1.0, 4.2]), up: on ? 0.8 : 0 }, t, HX, 1240, 1.0, HERO, C);
  vignette(ctx, 0.55);
});
// 19. mais de mil ônibus invadem a cidade
add(M.mil, M.L9, (t, tl) => {
  const C = cam(1.03 + tl * 0.02, HX, 700);
  apply(ctx, C); sky(ctx, ['#8a9aa0', '#c0c4b8'], 0, t); blockRow(ctx, 640, 31, { wall: '#7a8a86', day: 1, hmin: 160, hmax: 300 });
  ctx.fillStyle = '#5a5e5a'; ctx.beginPath(); ctx.moveTo(560, 640); ctx.lineTo(720, 640); ctx.lineTo(560, H + 200); ctx.lineTo(-500, H + 200); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a8a6a'; ctx.beginPath(); ctx.moveTo(-600, 640); ctx.lineTo(560, 640); ctx.lineTo(-500, H + 200); ctx.lineTo(-600, H + 200); ctx.fill(); ctx.beginPath(); ctx.moveTo(720, 640); ctx.lineTo(W + 600, 640); ctx.lineTo(W + 600, H + 200); ctx.lineTo(560, H + 200); ctx.fill();
  const bs = []; for (let i = 0; i < 9; i++) { const p = fract(i / 9 + tl * 0.07); bs.push(p); } bs.sort((a, b) => a - b);
  for (const p of bs) { const e = p * p, x = lerp(650, 120, e), y = lerp(650, 1200, e), s = lerp(0.12, 1.15, e); bus(ctx, x, y, s, t, { dir: -1, ph: p * 40 }); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); vignette(ctx, 0.5);
});
// 20. alto-falante: "levem só os documentos… três dias"
add(M.L9, M.L10, (t, tl) => {
  const C = cam(1.02 + tl * 0.01, HX, 760);
  bgBlur(c => { apply(c, C); dayStreet(c, t, { sky: ['#8a9aa0', '#b8c0bc'], wallFar: '#7a8a86', tree: ['#5a7a4a', '#34502a'] }); for (let i = 0; i < 8; i++) figure(c, -20 + i * 100 + R(i, 4) * 30, 960 + (i % 2) * 30, 0.42, { turn: -0.6, look: [-0.8, -0.8], blink: blinkAt(t, [i * 0.7 + 0.3]), mouth: 'line', brow: 0.6 }, t, civ(i + 20)); }, 3);
  apply(ctx, C); speaker(ctx, 110, 1160, 1.0, t); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const nod = t > 72 ? Math.sin((t - 72) * 9) * 0.06 * (t < 73.2 ? 1 : 0) : 0;
  figC({ hL: [-104, -184], hR: [104, -184], turn: -0.6, look: [-0.9, -0.9], tilt: -0.1 + nod, brow: 0.9, browUp: -1, mouth: t > M.tres ? 'o' : 'line', blink: blinkAt(tl, [1.2, 3.4, 5.6]), up: 0.6 }, t, 410, 1250, 1.0, HERO, C);
  vignette(ctx, 0.55);
});
// 21. ESCOLHA 2: A leite e comida da geladeira / B só os documentos
function fridgeA(c, t) { kitchen(c, t, { day: 1 }); fridge(c, 240, 1060, 1.0, 1); }
function docsB(c, t) { kitchen(c, t, { day: 1 }); table(c, 60, 860, 600); folder(c, 340, 820, 1.3, -0.06); c.fillStyle = '#e8e4d8'; c.save(); c.translate(500, 836); c.rotate(0.2); c.fillRect(-50, -34, 100, 68); c.restore(); }
const D2 = { L: M.L10, a: M.a2, b: M.b2, t: M.t2, rev: M.L11, title: 'ESCOLHA 2', sub: 'Evacuação. O que vai na mochila?', A: ['Levar o leite e a', 'comida da geladeira'], B: ['Obedecer e levar', 'só os documentos'], iconA: 'milk', iconB: 'doc', ok: 'B' };
add(M.L10, M.L11 + 1.6, t => choiceScene(t, D2, fridgeA, docsB));
// 24. o leite absorve iodo radioativo
add(M.L11 + 1.6, 89.98, (t, tl) => {
  const C = cam(1 + tl * 0.05, HX, 900), g = range(tl, 0.2, 1.6);
  bgBlur(c => { apply(c, C); kitchen(c, t, { day: 1 }); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-600, -600, W + 1200, H + 1200); }, 8);
  apply(ctx, C); bottle(ctx, HX, 1080, 3.4, g);
  for (let i = 0; i < 26; i++) { const k = fract(t * 0.5 + R(i, 1)), x = HX + (R(i, 2) - 0.5) * 500 * (1 - k * 0.8), y = lerp(250, 900, k * k); ctx.fillStyle = `rgba(150,255,120,${0.9 * Math.sin(Math.PI * k)})`; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(150,255,120,${0.4 * Math.sin(Math.PI * k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.stroke(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); vignette(ctx, 0.6);
});
// 25. ... e vai direto para a tireoide (raio X)
add(89.98, M.L12, (t, tl) => {
  ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#06121c'], [1, '#0a1e2a']]); ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(120,200,255,.08)'; ctx.lineWidth = 2; for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const drink = ease(range(tl, 0, 0.4)), s = 1.45, fx = HX, fy = 1250;
  ch.clearRect(0, 0, W, H);
  fig({ hL: [-104, -184], hR: [lerp(104, 30, drink), lerp(-184, -420, drink)], tilt: -0.15 * drink, blink: 0.5, mouth: 'line', look: [0, -0.5], hold: [null, (c, x, y) => { c.save(); c.translate(x, y); c.rotate(-0.4); rr(c, -16, -50, 32, 60, 6); fillInk(c, 'rgba(240,250,255,.9)', 2); c.restore(); }],
    tint: 'rgba(60,140,220,.55)' }, t, fx, fy, s, civ(3), 'rgba(120,200,255,.9)');
  const nx = fx, ny = fy - 382 * s, pulse = 0.6 + 0.4 * Math.sin(t * 8);
  for (let i = 0; i < 12; i++) { const k = fract(t * 1.2 + i / 12), y = lerp(fy - 470 * s + 60, ny, k); ctx.fillStyle = 'rgba(150,255,120,.9)'; ctx.beginPath(); ctx.arc(nx + Math.sin(k * 6 + i) * 6, y, 5, 0, 7); ctx.fill(); }
  glowAt(ctx, nx, ny, 130, '150,255,120', 0.6 * pulse);
  ctx.save(); ctx.translate(nx, ny); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 22, 0, 22, 30, sd * 0.3, 0, 7); ctx.fillStyle = `rgba(170,255,140,${0.7 + 0.3 * pulse})`; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#2a6a2a'; ctx.stroke(); } ctx.restore();
  vignette(ctx, 0.6);
});
// 26. você entra no ônibus… e sobrevive
add(M.L12, M.L13, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 800), win = t >= M.sob, k = t - M.sob;
  bgBlur(c => { apply(c, C); dayStreet(c, t, { sky: ['#8aa4b0', '#c8d0c4'], wallFar: '#7a8a86' }); figure(c, 600, 1000, 0.6, { ...walkP(t, 7), turn: 0.7, look: [0.9, 0] }, t, civ(8)); }, 2);
  apply(ctx, C); bus(ctx, HX + 40, 1120, 1.45, t, { dir: 1, move: 0, open: 1 }); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const w = walkP(t, 6, win ? 0 : 0.8), up = win ? ease(range(k, 0, 0.3)) : 0;
  figC({ ...w, hL: [-120, -230], hold: [(c, x, y) => folder(c, x, y + 30, 0.55, 0.2), null], hR: win ? [lerp(104, 150, up), lerp(-184, -560, up) + Math.sin(k * 12) * 18 * up] : w.hR,
    turn: win ? 0 : -0.5, look: win ? [0, -0.2] : [-0.8, 0], mouth: win ? 'grin' : 'line', brow: win ? -0.3 : 0.4, blink: blinkAt(tl, [0.8, 2.9]), drop: win ? -bump(k, 0, 0.4) * 30 : w.drop }, t, 400, 1250, 0.95, HERO, C);
  vignette(ctx, 0.5);
});
// 27. três dias viraram quarenta anos (a cidade envelhece)
add(M.L13, M.vazia, (t, tl) => {
  const a = ease(range(t, M.quar - 0.3, M.vazia - 0.2)), C = cam(1.02 + tl * 0.015, HX, 800);
  apply(ctx, C); sky(ctx, [a > 0.5 ? '#6a7270' : '#8aa4b0', a > 0.5 ? '#9aa098' : '#c8d0c4'], 0, t);
  blockRow(ctx, 800, 41, { wall: a > 0.5 ? '#6a6e66' : '#8a9a94', day: 1, winD: a > 0.5 ? '#2a2e2c' : '#a0b4b8', dead: a, moss: a * 0.8, hmin: 300, hmax: 520 });
  for (let i = 0; i < 9; i++) tree(ctx, 10 + i * 90 + R(i, 7) * 30, 860 + R(i, 8) * 160, lerp(0.15, 1.3 + R(i, 9) * 0.5, a), ['#5a7a3a', '#2e4a22'], t);
  ctx.fillStyle = lerp(0, 1, a) > 0.5 ? '#4a5a3a' : '#5a5e5a'; ctx.fillRect(-600, 1060, W + 1200, 600);
  for (let i = 0; i < 20; i++) { const x = R(i, 3) * W, h = 30 + R(i, 4) * 60 * a; ctx.fillStyle = '#4a6a2a'; ctx.beginPath(); ctx.moveTo(x - 10, 1080); ctx.lineTo(x, 1080 - h); ctx.lineTo(x + 10, 1080); ctx.fill(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); vignette(ctx, 0.6);
});
// 28. Pripyat continua vazia: roda-gigante abandonada
function pripyat(c, t) {
  sky(c, ['#5a6462', '#8a908a', '#a8aaa0'], 0, t);
  blockRow(c, 900, 51, { wall: '#5a5e58', day: 1, winD: '#1a1e1c', dead: 0.8, moss: 0.6, hmin: 260, hmax: 420 });
  c.fillStyle = 'rgba(200,210,200,.35)'; c.fillRect(-600, -600, W + 1200, H + 1200);
  ferris(c, HX, 640, 230, t, 0.13);
  for (let i = 0; i < 8; i++) tree(c, -40 + i * 110 + R(i, 3) * 40, 1060 + R(i, 4) * 60, 1.0 + R(i, 5) * 0.5, ['#4a6a3a', '#24381c'], t);
  c.fillStyle = '#3a4a30'; c.fillRect(-600, 1080, W + 1200, 600);
}
add(M.vazia, M.L14, (t, tl) => {
  const C = cam(1 + tl * 0.04, HX, 640);
  apply(ctx, C); pripyat(ctx, t); ctx.setTransform(1, 0, 0, 1, 0, 0);
  mist(ctx, t, 1.4); particles(ctx, t, 30, '230,235,225', { sp: 0.01, dx: 0.02, r: 2, a: 0.5 }); vignette(ctx, 0.6);
});
// 29. CTA: congela em preto e branco (só o vermelho da crista fica), comentário IODO
add(M.L14, LOOP, (t, tl) => {
  const C = cam(1.06, HX, 640);
  bgBlur(c => { apply(c, C); pripyat(c, t); }, 4);
  const point = ease(range(tl, 0.3, 0.6)) * (1 - ease(range(t, M.iodoW - 0.3, M.iodoW)));
  figC({ hL: [-104, -184], hR: [lerp(104, 170, point), lerp(-184, -470, point)], look: [0, 0.2], brow: -0.2, mouth: t > M.aman ? 'line' : 'smile', blink: blinkAt(tl, [1.1, 3.8]), tilt: 0.06 * point }, t, HX, 1480, 1.0, HERO, C);
  vignette(ctx, 0.6);
});
// 30. zoom rápido de volta ao rosto azul: emenda com o quadro 0
add(LOOP, DUR, (t, tl) => { const k = clamp(tl / (DUR - LOOP - 1 / 30)); shotFace(0, lerp(0.45, 1, k * k * k)); });

/* ---------- textos e efeitos por cima ---------- */
const TAGS = [
  ['26 DE ABRIL · 01:23', 5.85, 7.8, '#ff7a6a'], ['BRILHO AZUL', 10.95, 13.6, '#7fd8ff'], ['REATOR 4', 13.85, 16.6], ['RADIAÇÃO INVISÍVEL', 16.85, 20.2, '#a8ffb8'],
  ['NENHUM ALERTA', 20.6, 23.0, '#ff6a6a'], ['26 DE ABRIL · MANHÃ', 23.3, 25.4, '#ffd23a'], ['AULAS NORMAIS', 25.6, 29.4], ['MEIO-DIA', 29.65, 33.7, '#ffd23a'],
  ['GOSTO DE METAL', 33.95, 36.4, '#c8d4e0'], ['POEIRA RADIOATIVA', 51.55, 54.8, '#a8ffb8'], ['LAVE TUDO', 55.05, 58.5, '#7fd8ff'], ['27 DE ABRIL · 14H', 58.75, 63.3, '#ffd23a'],
  ['SÓ OS DOCUMENTOS', 69.5, 73.5], ['IODO RADIOATIVO', 88.6, 89.95, '#b8ff7a'], ['→ TIREOIDE', 90.05, 92.5, '#b8ff7a'], ['VOCÊ SOBREVIVEU', 94.33, 95.75, '#7fffa0'],
  ['PRIPYAT CONTINUA VAZIA', 100.65, 103.75], ['AMANHÃ: OUTRO DIA IMPOSSÍVEL', 106.8, LOOP - 0.05, '#7fd8ff'],
];
function years(c, t, t0, tq, t1) {
  if (t < t0 || t > t1) return; const k = Math.min(eob((t - t0) / 0.2), clamp((t1 - t) / 0.2));
  c.save(); c.translate(HX, 400); c.scale(k, k); T(c, '3 DIAS', 0, 0, 104, '#efe4cf');
  if (t > tq) { const s = clamp((t - tq) / 0.18); c.lineCap = 'round'; for (const [col, lw] of [['#000', 22], ['#e0262f', 13]]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(-160, 12); c.lineTo(-160 + 320 * s, -12); c.stroke(); } }
  c.restore();
  if (t > tq + 0.1) { const k2 = Math.min(eob((t - tq - 0.1) / 0.22), clamp((t1 - t) / 0.2)); c.save(); c.translate(HX, 540); c.rotate(-0.04); c.scale(k2, k2); T(c, '40 ANOS', 0, 0, 132, '#e0262f'); c.restore(); }
  if (t > tq + 0.5) { const k3 = Math.min(eob((t - tq - 0.5) / 0.2), clamp((t1 - t) / 0.2)); c.save(); c.translate(HX, 640); c.scale(k3, k3); T(c, '1986 → 2026', 0, 0, 50, '#fff'); c.restore(); }
}

window.SCENE = {
  DUR, M, CAPS: window.CAPS,
  draw(t) { const s = SHOTS.find(([a, b]) => t >= a && t < b) || SHOTS[SHOTS.length - 1]; s[2](t, t - s[0]); ctx.setTransform(1, 0, 0, 1, 0, 0); },
  bw: t => t >= M.L14 && t < LOOP,
  nocap: t => (t >= M.a1 && t < M.L7 + 1.4) || (t >= M.a2 && t < M.L11 + 1.4),
  overlay(t) {
    if (t < M.expl) hookQ(ctx, t, HOOK, '1986', clamp((M.expl - 0.05 - t) / 0.3));
    if (t > DUR - 0.4) hookQ(ctx, t, HOOK, '1986', clamp((t - (DUR - 0.4)) / 0.3));
    for (const [s, a, b, col] of TAGS) tag(ctx, t, a, b, s, col);
    choice(ctx, t, D1); choice(ctx, t, D2);
    counter(ctx, t, M.mil, M.L9 - 0.1, 1000, 'ÔNIBUS');
    stamp(ctx, t, M.tres, M.L10 - 0.05, '3 DIAS');
    years(ctx, t, M.L13 + 0.15, M.quar, M.vazia - 0.05);
    commentBox(ctx, t, M.L14 + 0.1, M.iodoW + 0.1, M.aman - 0.1, 'IODO');
    flash(ctx, t, M.expl + 0.25, 0.35, '255,250,235', 0.95); flash(ctx, t, M.crash, 0.2, '255,255,255', 0.5); flash(ctx, t, M.blue, 0.35, '170,230,255', 0.7);
    flash(ctx, t, M.L13, 0.18, '255,255,255', 0.6); flash(ctx, t, M.L14, 0.15, '255,255,255', 0.6);
  },
};
