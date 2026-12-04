// Curto 5 v4 — Chernobyl no padrão novo (título no quadro 1, duas escolhas com cronômetro de 2 s, final de votação aberta, loop).
const M = { L1: 0, crash: 1.41, expl: 3.54, blue: 4.6, L2: 5.56, L3: 8.42, km: 9.9, L4: 11.39, a1: 12.35, b1: 14.9, t1: 18.25, rev1: 20.25,
  rad: 21.85, cheiro: 22.48, dor: 23.74, metal: 24.97, ponte: 27.01, poeira: 28.45, esf: 30.31, espera: 32.54, manha: 33.49, nada: 35.95,
  dia2: 37.63, mil: 38.71, alto: 40.66, tres: 43.3, L10: 44.71, a2: 45.76, b2: 48.97, t2: 51.85, rev2: 53.85, leite: 55.45, iodo: 56.25, tir: 57.6,
  L12: 59.43, sob: 61.92, L13: 62.94, quar: 64.5, vazia: 65.88, L14: 67.83, qual: 69.69, coment: 72.36, mais: 73.71, END: 75.46 };
const DUR = 76.8, LOOP = DUR - 1.35;
/* ---------- cenários ---------- */
function blockRow(c, y, seed, o = {}) {
  let x = -260, i = 0; while (x < W + 260) { const w = 130 + R(i, seed) * 170, h = (o.hmin || 260) + R(i, seed + 1) * ((o.hmax || 480) - (o.hmin || 260));
    block(c, x, y, w, h, { ...o, seed: seed * 13 + i * 5 }); x += w + 14 + R(i, seed + 2) * 40; i++; }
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
function shotFace(t, z, dy = 0) {
  const fl = 0.85 + 0.15 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23), [sx, sy] = shake(t, 2.5), C = cam(z, HX, 735, sx, sy - dy);
  apply(ctx, C); facade(ctx, t, fl); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const touch = ease(range(t, 1.5, 1.9)), lk = holdSeq(t, [[0, 0.35], [1.1, -0.25], [2.3, 0.4], [3.3, 0.1]]);
  figC({ hL: [-150, -205], hR: [lerp(150, 116, touch), lerp(-205, -330, touch) + Math.sin(t * 3) * 4], turn: lk * 0.8, look: [lk, -0.55], tilt: Math.sin(t * 1.7) * 0.04 - lk * 0.05,
    brow: 1.1, mouth: 'o', up: 0.5, blink: blinkAt(t, [2.0, 3.7]), sweat: 1, cape: 0.4, drop: Math.sin(t * 2) * 2, tint: blueTint(fl) }, t, HX, 1299, 1.2, HERO, C);
  apply(ctx, C); heroWinFront(ctx, t); ctx.setTransform(1, 0, 0, 1, 0, 0);
  specks(ctx, t, 30, 0.4); vignette(ctx, 0.7);
}

/* ---------- herói nas escolhas ---------- */
function bedroom(c, t, o = {}) {
  room(c, { wall: ['#16242a', '#0c1418'], floor: 1010, win: [430, 200, 230, 300], outside: cc => { sky(cc, ['#04080c', '#0e1c22'], 20, t); blockRow(cc, 530, 5, { wall: '#162024', lit: 0.15, hmin: 120, hmax: 220 }); if (o.glow) glowAt(cc, 600, 440, 300, '130,205,255', 0.7 * o.glow); } });
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(150,200,255,${0.06 + 0.12 * (o.glow || 0)})`; c.beginPath(); c.moveTo(430, 200); c.lineTo(660, 200); c.lineTo(500, 1200); c.lineTo(80, 1200); c.closePath(); c.fill(); c.restore();
}
function kitchen(c, t, o = {}) {
  room(c, { wall: o.day ? ['#4a5a56', '#2e3a38'] : ['#1e2c2a', '#121c1a'], floor: 1060, win: [380, 260, 260, 300], outside: cc => { sky(cc, o.day ? ['#7aa4b4', '#c8d8c8'] : ['#0c1820', '#2a4048'], 0, t); blockRow(cc, 600, 13, { wall: o.day ? '#6a7a76' : '#1c2628', day: o.day, lit: 0.1, hmin: 80, hmax: 200 }); } });
  c.fillStyle = '#3a4a46'; c.fillRect(-600, 760, W + 1200, 12);
}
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
function fridgeA(c, t) { kitchen(c, t, { day: 1 }); fridge(c, 240, 1060, 1.0, 1); }
function docsB(c, t) { kitchen(c, t, { day: 1 }); table(c, 60, 860, 600); folder(c, 340, 820, 1.3, -0.06); c.fillStyle = '#e8e4d8'; c.save(); c.translate(500, 836); c.rotate(0.2); c.fillRect(-50, -34, 100, 68); c.restore(); }
function pripyat(c, t) {
  sky(c, ['#5a6462', '#8a908a', '#a8aaa0'], 0, t);
  blockRow(c, 900, 51, { wall: '#5a5e58', day: 1, winD: '#1a1e1c', dead: 0.8, moss: 0.6, hmin: 260, hmax: 420 });
  c.fillStyle = 'rgba(200,210,200,.35)'; c.fillRect(-600, -600, W + 1200, H + 1200);
  ferris(c, HX, 640, 230, t, 0.13);
  for (let i = 0; i < 8; i++) tree(c, -40 + i * 110 + R(i, 3) * 40, 1060 + R(i, 4) * 60, 1.0 + R(i, 5) * 0.5, ['#4a6a3a', '#24381c'], t);
  c.fillStyle = '#3a4a30'; c.fillRect(-600, 1080, W + 1200, 600);
}
function years(c, t, t0, tq, t1) {
  if (t < t0 || t > t1) return; const k = Math.min(eob((t - t0) / 0.2), clamp((t1 - t) / 0.2));
  c.save(); c.translate(HX, 400); c.scale(k, k); T(c, '3 DIAS', 0, 0, 104, '#efe4cf');
  if (t > tq) { const s = clamp((t - tq) / 0.18); c.lineCap = 'round'; for (const [col, lw] of [['#000', 22], ['#e0262f', 13]]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(-160, 12); c.lineTo(-160 + 320 * s, -12); c.stroke(); } }
  c.restore();
  if (t > tq + 0.1) { const k2 = Math.min(eob((t - tq - 0.1) / 0.22), clamp((t1 - t) / 0.2)); c.save(); c.translate(HX, 540); c.rotate(-0.04); c.scale(k2, k2); T(c, '40 ANOS', 0, 0, 132, '#e0262f'); c.restore(); }
  if (t > tq + 0.5) { const k3 = Math.min(eob((t - tq - 0.5) / 0.2), clamp((t1 - t) / 0.2)); c.save(); c.translate(HX, 640); c.scale(k3, k3); T(c, '1986 → 2026', 0, 0, 50, '#fff'); c.restore(); }
}


/* ---------- planos ---------- */
const SHOTS = [];
const add = (a, b, fn) => SHOTS.push([a, b, fn]);
// legionário escondido na multidão (easter egg do canal)
const LEG = civ(7, { helmet: true, hair: null, top: HERO.top, sleeve: HERO.sleeve, cape: HERO.cape, chest: true, belt: HERO.belt, skin: SKINS[1], fore: HERO.fore, legs: HERO.legs, boots: HERO.boots });
// 1. quadro 1 = capa: close no rosto iluminado de azul, a câmera recua
add(0, M.crash, t => shotFace(t + 1.2, lerp(1.38, 1.1, ease(range(t, 0, M.crash))), 85));
// 2. o estrondo: acorda num pulo na cama, a janela treme
add(M.crash, M.expl, (t, tl) => {
  const k = Math.max(0, tl - 0.1), hit = tl >= 0.1, [sx, sy] = shake(t, hit ? 3 + 13 * Math.exp(-k * 1.5) : 0), glow = range(tl, 1.4, 2.1);
  const C = cam(1.04 - tl * 0.02, HX, 700, sx, sy - 40);
  bgBlur(c => { apply(c, C); bedroom(c, t, { glow }); }, 3);
  const jolt = bump(k, 0, 0.35), lookW = ease(range(tl, 1.0, 1.3));
  figC({ hL: [-120 + jolt * -30, -330 - jolt * 80], hR: [lerp(120, 150, lookW), lerp(-330, -260, lookW) - jolt * 80], drop: hit ? -jolt * 30 : 30, sq: 0.06 * jolt,
    lean: 0.02 * Math.sin(t * 9), turn: lookW * 0.7, look: [lerp(0, 1, lookW), -0.3], brow: 1.25, up: 1, mouth: k < 1.0 ? 'o' : 'open',
    blink: blinkAt(tl, [1.6]), sweat: 1, cape: 0.5, tint: glow ? blueTint(glow * 0.8) : 0 }, t, HX - 30, 1320, 1.1, HERO, C);
  apply(ctx, C); blanket(ctx, -40, 1010, 800, 300); ctx.setTransform(1, 0, 0, 1, 0, 0);
  particles(ctx, t, 30, '200,190,170', { sp: 0.35, r: 2.5, a: 0.6 * Math.exp(-k * 0.6) });
  specks(ctx, t, 20, 0.3); vignette(ctx, 0.7);
});
// 3. a explosão do reator 4 com o feixe azul
add(M.expl, M.blue, (t, tl) => {
  const b = range(tl, 0.05, 0.13), [sx, sy] = shake(t, 4 + 14 * bump(tl, 0.05, 0.9)), C = cam(1.1 - tl * 0.08, HX, 900, sx, sy);
  apply(ctx, C); sky(ctx, ['#04080c', '#0c1820', '#1a2a30'], 50, t);
  glowAt(ctx, HX + 120, 640, 700 * b, '255,170,90', 0.5 * b);
  plant(ctx, t, HX - 110, 900, 0.8, { broken: b > 0, beam: b, lit: 1 });
  if (b > 0) { const k = range(tl, 0.05, 1.1), fx = HX + 2, fy = 900 - 220;
    ctx.fillStyle = rg(ctx, fx, fy, 0, 60 + 340 * eob(k), [[0, `rgba(255,250,230,${1 - k * 0.6})`], [0.3, `rgba(255,170,70,${0.8 - k * 0.5})`], [1, 'rgba(255,90,30,0)']]); ctx.fillRect(fx - 420, fy - 420, 840, 840);
    ctx.strokeStyle = `rgba(255,230,190,${0.7 * (1 - k)})`; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(fx, fy + 60, 80 + 600 * k, 30 + 160 * k, 0, 0, 7); ctx.stroke();
    for (let i = 0; i < 16; i++) { const a = -Math.PI * (0.1 + 0.8 * R(i, 2)), v = 500 + R(i, 3) * 500, px = fx + Math.cos(a) * v * k, py = fy + Math.sin(a) * v * k + 600 * k * k;
      ctx.save(); ctx.translate(px, py); ctx.rotate(t * 6 + i); rr(ctx, -12, -8, 24 + R(i, 4) * 20, 16, 3); fillInk(ctx, R(i, 5) < 0.4 ? '#ff9a4a' : '#2a2a2a', 2); ctx.restore(); }
    plume(ctx, t, fx, fy, 0.8 * k + 0.2, '60,60,64', 8, 0.25, 0.6 * k); }
  ctx.fillStyle = '#081012'; ctx.fillRect(-600, 900, W + 1200, 800); blockRow(ctx, 1080, 11, { wall: '#0e1618', lit: 0.1, hmin: 150, hmax: 260 });
  ctx.setTransform(1, 0, 0, 1, 0, 0); specks(ctx, t, 40, 0.5); vignette(ctx, 0.7);
});
// 4. o brilho azul corta o céu: herói na janela, de perfil
add(M.blue, M.L2, (t, tl) => {
  const C = cam(1.1 - tl * 0.04, 250, 620), fl = 0.85 + 0.15 * Math.sin(t * 9);
  bgBlur(c => { apply(c, C); room(c, { wall: ['#16242a', '#0c1418'], floor: 1060, win: [40, 220, 430, 560], outside: cc => { sky(cc, ['#060c14', '#10283a', '#1a3a4a'], 30, t); plant(cc, t, 230, 740, 0.55, { broken: 1, lit: 1, beam: fl }); glowAt(cc, 300, 560, 400, '130,205,255', 0.35 * fl); blockRow(cc, 800, 9, { wall: '#101a1e', lit: 0.1, blue: 1, hmin: 60, hmax: 140 }); } });
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(130,205,255,${0.14 * fl})`; c.beginPath(); c.moveTo(40, 220); c.lineTo(470, 220); c.lineTo(760, 1300); c.lineTo(200, 1300); c.closePath(); c.fill(); c.restore(); }, 1.5);
  figC({ hL: [-140, -360 + Math.sin(t * 2) * 4], hR: [104, -184], turn: -0.85, look: [-1, -0.4], tilt: 0.08, brow: 1.2, browUp: -1, mouth: 'o', up: 0.6, blink: blinkAt(tl, [0.7]), sweat: 1, tint: (c, x, y, s) => rg(c, x - 200 * s, y - 470 * s, 0, 520 * s, [[0, `rgba(150,215,255,${0.6 * fl})`], [1, 'rgba(60,110,220,.15)']]) },
    t, 520, 1330, 1.12, HERO, C);
  specks(ctx, t, 30, 0.4); vignette(ctx, 0.7);
});
// 5. Pripyat, 1986: a cidade dormindo com a usina queimando ao fundo (câmera desce)
add(M.L2, M.L3, (t, tl) => {
  const C = cam(1.0 + tl * 0.03, HX, 700, 0, lerp(-60, 30, ease(tl / 2.86)));
  apply(ctx, C); nightCity(ctx, t, { plant: [520, 760, 0.42], broken: 1, fire: 1, lit: 0.18 });
  for (let i = 0; i < 4; i++) { const k = fract(tl * 0.35 + i / 4); ctx.strokeStyle = `rgba(130,205,255,${0.35 * (1 - k)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(540, 600, 40 + k * 700, 14 + k * 220, 0, 0, 7); ctx.stroke(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); particles(ctx, t, 40, '255,200,140', { sp: -0.03, r: 2.5, a: 0.6 }); vignette(ctx, 0.7);
});
// 6. a usina fica a 3 km daqui: reator aberto em close, régua de distância
add(M.L3, M.L4, (t, tl) => {
  const [sx, sy] = shake(t, 2), C = cam(1.12 - tl * 0.04, HX, 640, sx, sy);
  apply(ctx, C); sky(ctx, ['#04080c', '#0c1a24', '#1c2c34'], 40, t); plume(ctx, t, HX + 40, 520, 1.2, '50,56,60', 10, 0.12, 0.7);
  plant(ctx, t, HX - 210, 1000, 1.5, { broken: 1, lit: 1 });
  for (let i = 0; i < 9; i++) { const x = 40 + R(i, 3) * 600, y = 1010 + R(i, 4) * 120, g = 0.6 + 0.4 * Math.sin(t * 5 + i); glowAt(ctx, x, y, 40, '255,150,70', 0.5 * g); ctx.save(); ctx.translate(x, y); ctx.rotate(i); rr(ctx, -16, -10, 32, 20, 4); fillInk(ctx, '#2a2420', 2); ctx.restore(); }
  ctx.fillStyle = 'rgba(6,10,12,.6)'; ctx.fillRect(-600, 1000, W + 1200, 600);
  ctx.setTransform(1, 0, 0, 1, 0, 0); particles(ctx, t, 50, '255,190,120', { sp: -0.05, r: 2.5, a: 0.7 }); vignette(ctx, 0.7);
});
// 7. ESCOLHA 1
const D1 = { L: M.L4, a: M.a1, b: M.b1, t: M.t1, rev: M.rev1, title: 'ESCOLHA 1', sub: 'O céu brilha azul. O que você faz?', A: ['Ficar em casa', 'e lavar o corpo'], B: ['Subir na ponte', 'e ver o fogo de perto'], iconA: 'home', iconB: 'bridge', ok: 'A', bigEnd: 0.6 };
add(M.L4, M.rad, t => choiceScene(t, D1, homeA, bridgeB));
// 8. sem cheiro, sem dor: a radiação se espalha pela cidade
add(M.rad, M.metal, (t, tl) => {
  const C = cam(1.08 - tl * 0.02, HX, 700);
  apply(ctx, C); sky(ctx, ['#04080c', '#0a161c', '#12252a'], 50, t); plant(ctx, t, 560, 720, 0.32, { broken: 1, lit: 1, fire: 0 });
  for (let i = 0; i < 6; i++) { const k = fract(tl * 0.28 + i / 6); ctx.strokeStyle = `rgba(150,255,170,${0.45 * (1 - k)})`; ctx.lineWidth = 5; ctx.setLineDash([16, 18]); ctx.beginPath(); ctx.ellipse(580, 680, 60 + k * 900, 20 + k * 300, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.setLineDash([]);
  blockRow(ctx, 860, 3, { wall: '#1a2426', lit: 0.05, hmin: 200, hmax: 380 }); blockRow(ctx, 1080, 7, { wall: '#243032', lit: 0.05, hmin: 300, hmax: 520 }); ctx.fillStyle = '#0c1214'; ctx.fillRect(-600, 1080, W + 1200, 600);
  for (let i = 0; i < 7; i++) { const x = fract(R(i, 2) - tl * 0.05) * (W + 600) - 300, y = 560 + R(i, 3) * 500, r = 160 + R(i, 4) * 160; ctx.fillStyle = rg(ctx, x, y, 0, r, [[0, 'rgba(120,255,150,.13)'], [1, 'rgba(120,255,150,0)']]); ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); particles(ctx, t, 70, '150,255,170', { sp: 0.02, dx: -0.04, r: 3, a: 0.8 }); vignette(ctx, 0.7);
});
// 9. gosto de metal na boca (close)
add(M.metal, M.ponte, (t, tl) => {
  const C = cam(1.0 + tl * 0.03, HX, 640), hand = ease(range(tl, 0.9, 1.3));
  bgBlur(c => { apply(c, C); nightCity(c, t, { plant: [560, 720, 0.3], broken: 1, lit: 0.1 }); }, 9);
  const shim = 0.5 + 0.5 * Math.sin(t * 7);
  figC({ hR: [lerp(104, 40, hand), lerp(-184, -380, hand)], hL: [-104, -184], brow: 0.9, browUp: -1, mouth: 'wavy', blink: 0.35 + blinkAt(tl, [1.6]) * 0.65, tilt: Math.sin(tl * 2) * 0.05, turn: Math.sin(tl * 1.3) * 0.15, look: [0, 0.2], sweat: 1,
    tint: (c, x, y, s) => rg(c, x, y - 400 * s, 0, 260 * s, [[0, `rgba(150,200,235,${0.3 + 0.1 * shim})`], [1, 'rgba(150,200,235,0)']]) }, t, HX, 1720, 2.3, HERO, C);
  for (let i = 0; i < 12; i++) { const k = fract(t * 0.6 + i / 12), a = i * 2.4, r = 140 + k * 160, x = HX + Math.cos(a) * r, y = 820 + Math.sin(a) * r * 0.5 - k * 60, sz = 9 * Math.sin(Math.PI * k);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i); ctx.fillStyle = 'rgba(230,240,255,.9)'; ctx.beginPath(); ctx.moveTo(0, -sz * 2); ctx.lineTo(sz * 0.5, 0); ctx.lineTo(0, sz * 2); ctx.lineTo(-sz * 0.5, 0); ctx.closePath(); ctx.fill(); ctx.rotate(Math.PI / 2); ctx.fill(); ctx.restore(); }
  vignette(ctx, 0.6);
});
// 10. quem foi para a ponte respirou poeira radioativa (a escolha errada mostrada)
add(M.ponte, M.esf, (t, tl) => {
  const C = cam(1.0 + tl * 0.04, 400, 860);
  apply(ctx, C); bridgeB(ctx, t); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const d = range(t, M.poeira - 0.4, M.poeira + 0.4);
  particles(ctx, t, 50 + Math.round(70 * d), '170,255,170', { sp: 0.06, dx: 0.02, r: 3.5, a: 0.5 + 0.4 * d });
  ctx.fillStyle = `rgba(120,255,150,${0.1 * d})`; ctx.fillRect(0, 0, W, H); vignette(ctx, 0.7);
});
// 11. você esfrega a pele até arder… e espera
add(M.esf, M.manha, (t, tl) => {
  const C = cam(1.06 + tl * 0.02, HX, 800, 0, -150), wait = t > M.espera, splash = ease(range(tl, 1.4, 1.7)) * (wait ? 0 : 1);
  bgBlur(c => { apply(c, C); c.fillStyle = '#5a8a8c'; c.fillRect(-600, -600, W + 1200, H + 1200); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 4;
    for (let x = -600; x < W + 600; x += 70) { c.beginPath(); c.moveTo(x, -600); c.lineTo(x, H + 600); c.stroke(); } for (let y = -600; y < H + 600; y += 70) { c.beginPath(); c.moveTo(-600, y); c.lineTo(W + 600, y); c.stroke(); }
    rr(c, 190, 420, 300, 240, 20); fillInk(c, lg(c, 0, 330, 0, 630, [[0, '#a8c8d8'], [1, '#6a90a0']]), 8);
    c.fillStyle = lg(c, 0, 1150, 0, H + 300, [[0, '#4a6a6c'], [1, '#2a3a3c']]); c.fillRect(-600, 1150, W + 1200, H); perspFloor(c, 1150, { tex: 'tile', cross: 1, step: 70 }); }, 2.5);
  const rub = wait ? 0 : Math.sin(t * 14) * 18;
  figC({ hL: wait ? [-104, -184] : splash > 0.1 ? [-50, lerp(-270, -440, splash)] : [-40 + rub, -280], hR: wait ? [104, -184] : splash > 0.1 ? [50, lerp(-270, -440, splash)] : [40 - rub, -265],
    look: wait ? [0.6, -0.4] : [0, 0.8 - splash * 0.8], brow: wait ? 1 : 0.6, browUp: wait ? 1 : 0, mouth: wait ? 'line' : splash > 0.5 ? 'o' : 'side', blink: splash > 0.4 ? 1 : blinkAt(tl, [1.0, 2.7]), tilt: Math.sin(t * 3) * 0.03, lean: 0.02, sweat: wait ? 1 : 0 }, t, HX, 1260, 1.0, HERO, C);
  apply(ctx, C); sink(ctx, HX, 1010, 0.95, t, wait ? 0 : 1); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!wait) for (let i = 0; i < 14; i++) { const k = fract(t * 1.5 + i / 14), a = R(i, 2) * Math.PI - Math.PI, x = HX + Math.cos(a) * 120 * k, y = (splash > 0.1 ? 820 : 980) + Math.sin(a) * 90 * k + 140 * k * k; ctx.fillStyle = `rgba(190,235,255,${0.8 * (1 - k)})`; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); }
  if (wait) { const k = ease(range(t, M.espera, M.espera + 0.3)); ctx.save(); ctx.globalAlpha = k; clock(ctx, 560, 470, 0.5, t, '04:10'); ctx.restore(); }
  specks(ctx, t, 20, 0.3); vignette(ctx, 0.6);
});
// 12. de manhã as crianças vão para a escola
add(M.manha, M.nada, (t, tl) => {
  const C = cam(1.0 + tl * 0.02, HX, 800);
  bgBlur(c => { apply(c, C); dayStreet(c, t, { sun: [120, 240] }); c.fillStyle = '#c8b898'; c.fillRect(-60, 420, 520, 340); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(-60, 420, 520, 340);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { c.fillStyle = '#5a7a84'; c.fillRect(-30 + i * 80, 450 + j * 90, 50, 60); } c.fillStyle = '#5a3a24'; c.fillRect(160, 660, 80, 100);
    for (let i = 0; i < 5; i++) { const x = fract(R(i, 7) + tl * 0.07) * (W + 300) - 150; walker(c, t, i + 5, x, 900, 0.45, 1); } }, 3);
  for (let i = 0; i < 5; i++) { const x = fract(R(i, 9) + tl * 0.09) * (W + 400) - 200, kid = i % 3 !== 2;
    fig({ ...walkP(t + i, 9), turn: 0.7, look: [0.9, -0.1], mouth: kid ? 'smile' : 'line', blink: blinkAt(fract(t * 0.25 + i * 0.2) * 4, [1]) }, t, x * C.z + C.tx, 1080 * C.z + C.ty, (kid ? 0.55 : 0.78) * C.z, civ(i + 11, kid ? { hat: i === 1 ? 'cap' : undefined, hatC: '#c84a4a' } : {}), 'rgba(130,235,205,.6)'); }
  figC({ hL: [-104, -184], hR: [104, -184], turn: holdSeq(tl, [[0, -0.5], [1.2, 0.4]]), look: [holdSeq(tl, [[0, -0.8], [1.2, 0.7]]), 0], brow: 1, browUp: 1, mouth: 'line', blink: blinkAt(tl, [1.8]) }, t, 470, 1290, 0.95, HERO, C);
  particles(ctx, t, 30, '170,255,170', { sp: 0.03, r: 2.5, a: 0.45 }); vignette(ctx, 0.5);
});
// 13. ninguém avisa nada: rádio mudo
add(M.nada, M.dia2, (t, tl) => {
  const C = cam(1.1 - tl * 0.03, HX, 800, 0, -90);
  bgBlur(c => { apply(c, C); kitchen(c, t); }, 2);
  const reach = ease(range(tl, 0.1, 0.45)), tap = tl > 0.5 && tl < 1.5 ? Math.max(0, Math.sin((tl - 0.5) * 14)) : 0;
  figC({ hL: [-108, -196], hR: [lerp(104, 196, reach), lerp(-184, -300, reach) - tap * 22], turn: 0.55, look: [0.9, 0.5], tilt: 0.12, brow: 0.8, browUp: 1, mouth: 'side', blink: blinkAt(tl, [0.3]), lean: 0.04 * reach }, t, 250, 1240, 1.0, HERO, C);
  apply(ctx, C); table(ctx, 40, 1000, 640); radio(ctx, 500, 990, 0.9, 0.3);
  ctx.save(); ctx.translate(560, 760); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5); ctx.lineWidth = 6; ctx.strokeStyle = '#e0423a'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-26, -26); ctx.lineTo(26, 26); ctx.moveTo(26, -26); ctx.lineTo(-26, 26); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.stroke(); ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0); specks(ctx, t, 20, 0.3); vignette(ctx, 0.75);
});
// 14. dia dois: o carro da polícia passa com a sirene
add(M.dia2, M.mil, (t, tl) => {
  const C = cam(1.04, HX, 800);
  bgBlur(c => { apply(c, C); dayStreet(c, t, { sky: ['#8a9aa0', '#b8c0bc'], wallFar: '#7a8a86', tree: ['#5a7a4a', '#34502a'] }); policeCar(c, lerp(-300, W + 300, clamp(tl / 1.6)), 940, 0.9, t); }, 2.5);
  const ph = Math.floor(t * 8) % 2; ctx.fillStyle = ph ? 'rgba(70,120,255,.16)' : 'rgba(255,60,60,.14)'; ctx.fillRect(0, 0, W, H);
  const k = tl;
  figC({ hL: [-104, -184], hR: [104, -184], turn: lerp(-0.8, 0.8, ease(range(k, 0.2, 1.0))), look: [lerp(-1, 0.9, ease(range(k, 0.2, 1.0))), 0], brow: 1.1, mouth: 'o', drop: -bump(k, 0, 0.3) * 20, sq: 0.05 * bump(k, 0, 0.3), blink: 0, up: 0.8 }, t, HX, 1240, 1.0, HERO, C);
  vignette(ctx, 0.55);
});
// 15. mil ônibus entram na cidade
add(M.mil, M.alto, (t, tl) => {
  const C = cam(1.0 + tl * 0.03, HX, 700);
  apply(ctx, C); sky(ctx, ['#8a9aa0', '#c0c4b8'], 0, t); blockRow(ctx, 640, 31, { wall: '#7a8a86', day: 1, hmin: 160, hmax: 300 });
  ctx.fillStyle = '#5a5e5a'; ctx.beginPath(); ctx.moveTo(560, 640); ctx.lineTo(720, 640); ctx.lineTo(560, H + 200); ctx.lineTo(-500, H + 200); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a8a6a'; ctx.beginPath(); ctx.moveTo(-600, 640); ctx.lineTo(560, 640); ctx.lineTo(-500, H + 200); ctx.lineTo(-600, H + 200); ctx.fill(); ctx.beginPath(); ctx.moveTo(720, 640); ctx.lineTo(W + 600, 640); ctx.lineTo(W + 600, H + 200); ctx.lineTo(560, H + 200); ctx.fill();
  const bs = []; for (let i = 0; i < 9; i++) bs.push(fract(i / 9 + tl * 0.09)); bs.sort((a, b) => a - b);
  for (const p of bs) { const e = p * p; bus(ctx, lerp(650, 120, e), lerp(650, 1200, e), lerp(0.12, 1.15, e), t, { dir: -1, ph: p * 40 }); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); specks(ctx, t, 20, 0.3); vignette(ctx, 0.5);
});
// 16. alto-falante: "só os documentos… por três dias" (legionário escondido na multidão)
add(M.alto, M.L10, (t, tl) => {
  const C = cam(1.06 - tl * 0.015, HX, 760, 0, -100);
  bgBlur(c => { apply(c, C); dayStreet(c, t, { sky: ['#8a9aa0', '#b8c0bc'], wallFar: '#7a8a86', tree: ['#5a7a4a', '#34502a'] });
    for (let i = 0; i < 8; i++) { if (i === 5) continue; figure(c, -20 + i * 100 + R(i, 4) * 30, 960 + (i % 2) * 30, 0.42, { turn: -0.6, look: [-0.8, -0.8], blink: blinkAt(t, [i * 0.7 + 0.3]), mouth: 'line', brow: 0.6 }, t, civ(i + 20)); }
    const wave = bump(tl, 1.6, 1.2);
    figure(c, 505, 990, 0.42, { turn: 0.4, look: [0.7, -0.3], hR: [140, -184 - 300 * wave + Math.sin(t * 14) * 30 * wave], mouth: 'smile', blink: blinkAt(tl, [0.9]) }, t, LEG); }, 2.5);
  apply(ctx, C); speaker(ctx, 110, 1160, 1.0, t); ctx.setTransform(1, 0, 0, 1, 0, 0);
  figC({ hL: [-104, -184], hR: [104, -184], turn: -0.6, look: [-0.9, -0.9], tilt: -0.1, brow: 0.9, browUp: -1, mouth: t > M.tres ? 'o' : 'line', blink: blinkAt(tl, [1.2, 3.2]), up: 0.6 }, t, 410, 1250, 1.0, HERO, C);
  vignette(ctx, 0.55);
});
// 17. ESCOLHA 2
const D2 = { L: M.L10, a: M.a2, b: M.b2, t: M.t2, rev: M.rev2, title: 'ESCOLHA 2', sub: 'Evacuação. O que vai na mochila?', A: ['Leite e comida', 'da geladeira'], B: ['Obedecer: só', 'os documentos'], iconA: 'milk', iconB: 'doc', ok: 'B', bigEnd: 0.6 };
add(M.L10, M.leite, t => choiceScene(t, D2, fridgeA, docsB));
// 18. a comida aberta absorve iodo radioativo
add(M.leite, M.tir, (t, tl) => {
  const C = cam(1.12 - tl * 0.05, HX, 900), g = range(tl, 0.2, 1.2);
  bgBlur(c => { apply(c, C); kitchen(c, t, { day: 1 }); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-600, -600, W + 1200, H + 1200); }, 8);
  apply(ctx, C); bottle(ctx, HX, 1080, 3.4, g);
  for (let i = 0; i < 26; i++) { const k = fract(t * 0.5 + R(i, 1)), x = HX + (R(i, 2) - 0.5) * 500 * (1 - k * 0.8), y = lerp(250, 900, k * k); ctx.fillStyle = `rgba(150,255,120,${0.9 * Math.sin(Math.PI * k)})`; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(150,255,120,${0.4 * Math.sin(Math.PI * k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.stroke(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); vignette(ctx, 0.6);
});
// 19. ... e vai direto para a tireoide (raio X)
add(M.tir, M.L12, (t, tl) => {
  ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#06121c'], [1, '#0a1e2a']]); ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(120,200,255,.08)'; ctx.lineWidth = 2; for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const drink = ease(range(tl, 0, 0.4)), s = 1.45 + tl * 0.04, fx = HX, fy = 1250;
  fig({ hL: [-104, -184], hR: [lerp(104, 30, drink), lerp(-184, -420, drink)], tilt: -0.15 * drink, blink: 0.5, mouth: 'line', look: [0, -0.5], hold: [null, (c, x, y) => { c.save(); c.translate(x, y); c.rotate(-0.4); rr(c, -16, -50, 32, 60, 6); fillInk(c, 'rgba(240,250,255,.9)', 2); c.restore(); }],
    tint: 'rgba(60,140,220,.55)' }, t, fx, fy, s, civ(3), 'rgba(120,200,255,.9)');
  const nx = fx, ny = fy - 382 * s, pulse = 0.6 + 0.4 * Math.sin(t * 8);
  for (let i = 0; i < 12; i++) { const k = fract(t * 1.2 + i / 12), y = lerp(fy - 470 * s + 60, ny, k); ctx.fillStyle = 'rgba(150,255,120,.9)'; ctx.beginPath(); ctx.arc(nx + Math.sin(k * 6 + i) * 6, y, 5, 0, 7); ctx.fill(); }
  glowAt(ctx, nx, ny, 130, '150,255,120', 0.6 * pulse);
  ctx.save(); ctx.translate(nx, ny); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 22, 0, 22, 30, sd * 0.3, 0, 7); ctx.fillStyle = `rgba(170,255,140,${0.7 + 0.3 * pulse})`; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#2a6a2a'; ctx.stroke(); } ctx.restore();
  vignette(ctx, 0.6);
});
// 20. você entra no ônibus com a pasta no colo… e sobrevive
add(M.L12, M.L13, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 800, 0, -120), win = t >= M.sob, k = t - M.sob;
  bgBlur(c => { apply(c, C); dayStreet(c, t, { sky: ['#8aa4b0', '#c8d0c4'], wallFar: '#7a8a86' }); figure(c, 600, 1000, 0.6, { ...walkP(t, 7), turn: 0.7, look: [0.9, 0] }, t, civ(8)); }, 2);
  apply(ctx, C); bus(ctx, HX + 40, 1120, 1.45, t, { dir: 1, move: 0, open: 1 }); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const w = walkP(t, 6, win ? 0 : 0.8), up = win ? ease(range(k, 0, 0.3)) : 0;
  figC({ ...w, hL: [-120, -230], hold: [(c, x, y) => folder(c, x, y + 30, 0.55, 0.2), null], hR: win ? [lerp(104, 150, up), lerp(-184, -560, up) + Math.sin(k * 12) * 18 * up] : w.hR,
    turn: win ? 0 : -0.5, look: win ? [0, -0.2] : [-0.8, 0], mouth: win ? 'grin' : 'line', brow: win ? -0.3 : 0.4, blink: blinkAt(tl, [0.8]), drop: win ? -bump(k, 0, 0.4) * 30 : w.drop }, t, 400, 1250, 0.95, HERO, C);
  if (win) particles(ctx, t, 30, '255,230,160', { sp: -0.04, r: 3, a: 0.6 }); vignette(ctx, 0.5);
});
// 21. três dias viraram quarenta anos (a cidade envelhece)
add(M.L13, M.vazia, (t, tl) => {
  const a = ease(range(t, M.quar - 0.3, M.vazia - 0.3)), C = cam(1.02 + tl * 0.02, HX, 800);
  apply(ctx, C); sky(ctx, [a > 0.5 ? '#6a7270' : '#8aa4b0', a > 0.5 ? '#9aa098' : '#c8d0c4'], 0, t);
  blockRow(ctx, 800, 41, { wall: a > 0.5 ? '#6a6e66' : '#8a9a94', day: 1, winD: a > 0.5 ? '#2a2e2c' : '#a0b4b8', dead: a, moss: a * 0.8, hmin: 300, hmax: 520 });
  for (let i = 0; i < 9; i++) tree(ctx, 10 + i * 90 + R(i, 7) * 30, 860 + R(i, 8) * 160, lerp(0.15, 1.3 + R(i, 9) * 0.5, a), ['#5a7a3a', '#2e4a22'], t);
  ctx.fillStyle = a > 0.5 ? '#4a5a3a' : '#5a5e5a'; ctx.fillRect(-600, 1060, W + 1200, 600);
  for (let i = 0; i < 20; i++) { const x = R(i, 3) * W, h = 30 + R(i, 4) * 60 * a; ctx.fillStyle = '#4a6a2a'; ctx.beginPath(); ctx.moveTo(x - 10, 1080); ctx.lineTo(x, 1080 - h); ctx.lineTo(x + 10, 1080); ctx.fill(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); specks(ctx, t, 20, 0.3); vignette(ctx, 0.6);
});
// 22. Pripyat continua vazia: roda-gigante abandonada
add(M.vazia, M.L14, (t, tl) => {
  const C = cam(1 + tl * 0.05, HX, 640);
  apply(ctx, C); pripyat(ctx, t); ctx.setTransform(1, 0, 0, 1, 0, 0);
  mist(ctx, t, 1.4); particles(ctx, t, 30, '230,235,225', { sp: 0.01, dx: 0.02, r: 2, a: 0.5 }); vignette(ctx, 0.6);
});
// 23. votação aberta: preto e branco (só a crista vermelha), o herói aponta para quem assiste
add(M.L14, LOOP, (t, tl) => {
  const C = cam(1.06 + tl * 0.01, HX, 640);
  bgBlur(c => { apply(c, C); pripyat(c, t); }, 4);
  const point = ease(range(tl, 0.9, 1.2)) * (1 - ease(range(t, M.qual - 0.2, M.qual + 0.1))), think = ease(range(t, M.qual, M.qual + 0.3)) * (1 - ease(range(t, M.coment, M.coment + 0.3)));
  figC({ hL: think > 0 ? [lerp(-104, -40, think), lerp(-184, -330, think)] : [-104, -184], hR: [lerp(104, 150, point), lerp(-184, -420, point)], look: [0, 0.2 - think * 0.6], brow: think ? 0.6 : -0.2, browUp: think ? 1 : 0, mouth: t > M.mais ? 'grin' : think ? 'side' : 'smile', blink: blinkAt(tl, [1.6, 4.4]), tilt: 0.06 * point + 0.08 * think }, t, HX, 1480, 1.0, HERO, C);
  particles(ctx, t, 30, '230,235,225', { sp: 0.01, r: 2, a: 0.4 }); vignette(ctx, 0.6);
});
// 24. zoom rápido de volta ao rosto azul: emenda com o quadro 0
add(LOOP, DUR, (t, tl) => { const k = clamp(tl / (DUR - LOOP - 1 / 30)); shotFace(1.2, lerp(0.7, 1.38, k * k * k), 85 * k); });

/* ---------- textos e efeitos por cima ---------- */
const TAGS = [
  ['PRIPYAT · 26 ABR 1986', 5.6, 8.3, '#ffd23a'], 
  ['SEM CHEIRO', M.cheiro, M.dor - 0.05, '#a8ffb8'], ['SEM DOR', M.dor, M.metal - 0.1, '#a8ffb8'],
  ['GOSTO DE METAL', M.metal + 0.1, M.ponte - 0.1, '#c8d4e0'],
  ['MANHÃ: AULAS NORMAIS', M.manha + 0.1, M.nada - 0.1, '#ffd23a'], ['NENHUM ALERTA', M.nada + 0.1, M.dia2 - 0.1, '#ff6a6a'], ['27 DE ABRIL · DIA 2', M.dia2 + 0.05, M.mil - 0.05, '#ffd23a'],
  ['SÓ OS DOCUMENTOS', 41.6, 43.2], ['VOCÊ SOBREVIVEU', M.sob, M.L13 - 0.1, '#7fffa0'],
  ['PRIPYAT CONTINUA VAZIA', M.vazia + 0.05, M.L14 - 0.1],
];
// título de capa no topo: aparece no quadro 1 e volta no fim do loop
function coverTitle(c, a) {
  if (a <= 0) return; c.save(); c.globalAlpha = clamp(a);
  fitT(c, 'CHERNOBYL', W / 2 - 20, 300, 104, '#f4c24e', 560); T(c, '1986', W / 2 - 20, 376, 54, '#ffffff');
  c.restore();
}
// votação aberta: o próximo desastre é escolhido por quem assiste
function vote(c, t) {
  if (t < M.L14 + 0.2 || t > LOOP) return; const k = Math.min(eob((t - M.L14 - 0.2) / 0.25), clamp((LOOP - t) / 0.2));
  c.save(); c.translate(W / 2 - 20, 330); c.scale(k, k); T(c, 'VOCÊ ESCOLHE', 0, 0, 74, '#fff'); T(c, 'O PRÓXIMO DESASTRE', 0, 70, 46, '#f4c24e'); c.restore();
  if (t > M.qual) for (let i = 0; i < 3; i++) { const t0 = M.qual + i * 0.18, kk = Math.min(eob((t - t0) / 0.25), clamp((LOOP - t) / 0.2)); if (kk <= 0) continue;
    const x = 140 + i * 200, y = 625 + Math.sin(t * 3 + i) * 8;
    c.save(); c.translate(x - 20, y); c.rotate((i - 1) * 0.08); c.scale(kk, kk); rr(c, -78, -96, 156, 192, 18); c.fillStyle = 'rgba(8,13,14,.9)'; c.fill(); c.lineWidth = 4; c.strokeStyle = 'rgba(150,230,205,.8)'; c.stroke();
    T(c, '?', 0, 6, 120, ['#5aa8ff', '#f4c24e', '#ff7a6a'][i]); c.restore(); }
  if (t > M.coment) { const kk = Math.min(eob((t - M.coment) / 0.25), clamp((LOOP - t) / 0.2)), n = clamp(Math.floor((t - M.coment - 0.3) / 0.12) + 1, 0, 12), s = 'Eu quero ver…'.slice(0, Math.max(0, n));
    c.save(); c.translate(W / 2 - 20, 792); c.scale(kk, kk); rr(c, -260, -38, 520, 76, 38); c.fillStyle = 'rgba(8,13,14,.92)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(150,230,205,.8)'; c.stroke();
    c.font = '700 34px RC'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = s ? '#fff' : '#7a8a86'; c.fillText(s || 'Comente aqui…', -226, 2);
    if (Math.floor(t * 3) % 2 === 0) { const cw = c.measureText(s).width; c.fillStyle = '#fff'; c.fillRect(-222 + cw, -20, 4, 40); }
    c.beginPath(); c.arc(214, 0, 30, 0, 7); c.fillStyle = '#e0423a'; c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(202, -14); c.lineTo(230, 0); c.lineTo(202, 14); c.closePath(); c.fill(); c.restore(); }
  if (t > M.mais) stamp(c, t, M.mais, LOOP, 'O MAIS PEDIDO VIRA EPISÓDIO', { y: 478, px: 40, color: '#4fe08a', rot: -0.06 });
}
// granulação fina e luz quente (padrão do canal)
const grainC = (() => { const g = document.createElement('canvas'); g.width = g.height = 256; const x = g.getContext('2d'), d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.floor(R(i, 3) * 255); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return g; })();
function grain(c, t) { const f = Math.floor(t * 30); c.save(); c.globalAlpha = 0.05; c.globalCompositeOperation = 'overlay'; const ox = -Math.floor(R(f, 1) * 256), oy = -Math.floor(R(f, 2) * 256);
  for (let x = ox; x < W; x += 256) for (let y = oy; y < H; y += 256) c.drawImage(grainC, x, y); c.restore(); }

window.SCENE = {
  DUR, M, CAPS: window.CAPS,
  draw(t) { const s = SHOTS.find(([a, b]) => t >= a && t < b) || SHOTS[SHOTS.length - 1]; s[2](t, t - s[0]); ctx.setTransform(1, 0, 0, 1, 0, 0); grain(ctx, t); },
  bw: t => t >= M.L14 && t < LOOP,
  bloom: 0.4,
  roll: t => t < M.crash ? 0 : t < M.expl ? 0.035 * Math.sin((t - M.crash) * 6) * Math.exp(-(t - M.crash) * 1.2) - 0.03 : t < M.blue ? 0.04 : t < M.L2 ? -0.03
    : t >= M.metal && t < M.ponte ? -0.05 : t >= M.ponte && t < M.esf ? 0.04 : t >= M.dia2 && t < M.mil ? 0.03 : t >= M.mil && t < M.alto ? -0.03 : t >= M.tir && t < M.L12 ? -0.03 : 0,
  nocap: t => (t >= M.a1 && t < M.rev1 + 0.6) || (t >= M.a2 && t < M.rev2 + 0.6),
  overlay(t) {
    if (t < M.crash) coverTitle(ctx, clamp((M.crash - 0.05 - t) / 0.25));
    if (t > DUR - 0.45) coverTitle(ctx, clamp((t - (DUR - 0.45)) / 0.3));
    for (const [s, a, b, col] of TAGS) tag(ctx, t, a, b, s, col);
    choice(ctx, t, D1); choice(ctx, t, D2);
    counter(ctx, t, M.mil, M.alto - 0.1, 1000, 'ÔNIBUS');
    stamp(ctx, t, M.tres, M.L10 - 0.05, '3 DIAS');
    years(ctx, t, M.L13 + 0.15, M.quar, M.vazia - 0.05);
    vote(ctx, t);
    callout(ctx, t, M.km, M.L4 - 0.05, 300, 760, 150, 560, '3 KM', 'da sua janela');
    callout(ctx, t, M.rad + 0.1, M.metal - 0.1, 560, 650, 330, 470, 'RADIAÇÃO', 'invisível');
    callout(ctx, t, M.ponte + 0.4, M.esf - 0.1, 250, 860, 120, 560, 'POEIRA RADIOATIVA', 'respirada por horas');
    callout(ctx, t, M.esf + 0.6, M.espera - 0.1, 400, 1000, 150, 560, 'ÁGUA E SABÃO', 'tiram a poeira da pele');
    callout(ctx, t, M.leite + 0.2, M.tir - 0.05, 360, 920, 120, 560, 'IODO-131', 'no leite e na comida aberta');
    callout(ctx, t, M.tir + 0.25, M.L12 - 0.1, 382, 690, 140, 520, 'TIREOIDE', 'acumula o iodo');
    flash(ctx, t, M.crash + 0.1, 0.2, '255,255,255', 0.5); flash(ctx, t, M.expl + 0.05, 0.35, '255,250,235', 0.95); flash(ctx, t, M.blue, 0.3, '170,230,255', 0.6);
    flash(ctx, t, M.L13, 0.18, '255,255,255', 0.6); flash(ctx, t, M.L14, 0.15, '255,255,255', 0.6);
  },
};
