// Peças de cenário e de cena comuns a todos os curtos 2D (dependem de kit.js).
const HX = W / 2 - 20;
function sky(c, cols, stars = 0, t = 0) {
  c.fillStyle = lg(c, 0, 0, 0, H, cols.map((col, i) => [i / (cols.length - 1), col])); c.fillRect(-600, -600, W + 1200, H + 1200);
  for (let i = 0; i < stars; i++) { const a = 0.35 + 0.35 * Math.sin(t * 2 + i * 1.3); c.fillStyle = `rgba(220,240,255,${a})`; c.fillRect(R(i, 11) * (W + 400) - 200, R(i, 12) * 560 - 100, 2.4, 2.4); }
}
function glowAt(c, x, y, r, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, x, y, 0, r, [[0, `rgba(${col},${a})`], [1, `rgba(${col},0)`]]); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
// prédio de painéis soviético; (x,y) = canto inferior esquerdo
/* ---------- texturas de superfície (2.5D) ---------- */
const TEX = (() => { const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const noise = (x, w, h, a, seed) => { for (let i = 0; i < w * h / 6; i++) { const px = R(i, seed) * w, py = R(i, seed + 1) * h, v = R(i, seed + 2); x.fillStyle = v < 0.5 ? `rgba(0,0,0,${a * v})` : `rgba(255,255,255,${a * (v - 0.5)})`; x.fillRect(px, py, 2, 2); } };
  return {
    brick: mk(128, 64, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const bx = i * 64 + (j % 2) * 32, by = j * 16; x.fillStyle = `rgb(${120 + R(i * 9 + j, 4) * 40 | 0},${120 + R(i * 9 + j, 4) * 40 | 0},${120 + R(i * 9 + j, 4) * 40 | 0})`; x.fillRect(bx + 2, by + 2, 60, 12); } noise(x, w, h, 0.35, 3); }),
    stone: mk(160, 160, (x, w, h) => { x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { const cx = R(i, 6) * w, cy = R(i, 7) * h, r = 18 + R(i, 8) * 26, v = 110 + R(i, 9) * 50 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(cx, cy, r, r * 0.75, R(i, 5) * 3, 0, 7); x.fill(); } noise(x, w, h, 0.4, 5); }),
    wood: mk(256, 64, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) { x.fillStyle = `rgb(${115 + R(j, 3) * 30 | 0},${115 + R(j, 3) * 30 | 0},${115 + R(j, 3) * 30 | 0})`; x.fillRect(0, j * 16 + 1, w, 14); x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; for (let k = 0; k < 3; k++) { x.beginPath(); for (let px = 0; px <= w; px += 16) x.lineTo(px, j * 16 + 4 + k * 4 + Math.sin(px * 0.05 + j + k) * 1.5); x.stroke(); } } noise(x, w, h, 0.25, 7); }),
    concrete: mk(128, 128, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); noise(x, w, h, 0.5, 9); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.strokeRect(1, 1, w - 2, h - 2); for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(R(i, 2) * w, 0, 3 + R(i, 3) * 6, h); } }),
    asphalt: mk(128, 128, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); noise(x, w, h, 0.7, 11); }),
    tile: mk(70, 70, (x, w, h) => { x.fillStyle = '#909090'; x.fillRect(0, 0, w, h); x.fillStyle = '#6a6a6a'; x.fillRect(0, 0, w, 4); x.fillRect(0, 0, 4, h); noise(x, w, h, 0.2, 13); }),
  };
})();
// pinta a textura por cima de uma área já preenchida (mistura overlay: guarda a cor de baixo)
function tex(c, kind, x, y, w, h, a = 0.35, sc = 1) {
  const pat = c.createPattern(TEX[kind], 'repeat'); c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = a; c.translate(x, y); c.scale(sc, sc); c.fillStyle = pat; c.fillRect(0, 0, w / sc, h / sc); c.restore();
}
// piso em perspectiva: tábuas ou ladrilhos que fogem para o ponto de fuga (vx, vy)
function perspFloor(c, fy, o = {}) {
  const vx = o.vx ?? W / 2 - 20, vy = o.vy ?? fy - 520, bottom = H + 600;
  c.save(); c.beginPath(); c.rect(-600, fy, W + 1200, bottom - fy); c.clip();
  c.strokeStyle = o.line || 'rgba(0,0,0,.28)'; c.lineWidth = 2;
  for (let i = -24; i <= 24; i++) { const xb = vx + i * (o.step || 90) * 2.4; c.beginPath(); c.moveTo(vx + (xb - vx) * (fy - vy) / (bottom - vy), fy); c.lineTo(xb, bottom); c.stroke(); }
  if (o.cross) for (let j = 1; j < 14; j++) { const y = fy + (bottom - fy) * (1 - 1 / (1 + j * 0.18)) ; c.beginPath(); c.moveTo(-600, y); c.lineTo(W + 600, y); c.stroke(); }
  c.restore(); tex(c, o.tex || 'wood', -600, fy, W + 1200, bottom - fy, o.a ?? 0.3);
}
function block(c, x, y, w, h, o = {}) {
  const s = o.seed || 0, cw = 34, rh = 40;
  c.fillStyle = o.wall || '#33413f'; c.fillRect(x, y - h, w, h);
  tex(c, o.tex || 'concrete', x, y - h, w, h, o.texA ?? 0.4);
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
function room(c, o = {}) {
  const [w1, w2] = o.wall || ['#1d2e30', '#111c1e'], fy = o.floor || 1000;
  c.fillStyle = lg(c, 0, 0, 0, fy, [[0, w1], [1, w2]]); c.fillRect(-600, -600, W + 1200, fy + 600);
  c.fillStyle = o.stripe || 'rgba(255,255,255,.03)'; for (let x = -600; x < W + 600; x += 46) c.fillRect(x, -600, 18, fy + 600);
  tex(c, o.wallTex || 'concrete', -600, -600, W + 1200, fy + 600, 0.28, 2);
  if (o.win) { const [x, y, w, h] = o.win; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); o.outside(c); c.restore(); if (o.glass !== 0) glass(c, x, y, w, h); frameWin(c, x, y, w, h, o.frame); }
  c.fillStyle = lg(c, 0, fy, 0, H, [[0, o.fl1 || '#2a2220'], [1, o.fl2 || '#120e0c']]); c.fillRect(-600, fy, W + 1200, H + 600 - fy);
  perspFloor(c, fy, { tex: o.floorTex || 'wood', cross: o.floorTex === 'tile' });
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
function tree(c, x, y, s, col = ['#3a6a3a', '#24462a'], t = 0) {
  if (s <= 0.01) return; c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#3a2a1c'; c.fillRect(-11, -130, 22, 130); const sw = Math.sin(t * 1.3 + x) * 4;
  for (const [ox, oy, r] of [[0, -210, 82], [-58, -158, 62], [58, -158, 62], [0, -140, 64]]) { c.beginPath(); c.arc(ox + sw, oy, r, 0, 7); fillInk(c, lg(c, 0, oy - r, 0, oy + r, [[0, col[0]], [1, col[1]]]), 3); }
  c.restore();
}
function street(c, y, o = {}) {
  c.fillStyle = o.side || '#3a4440'; c.fillRect(-600, y, W + 1200, 70); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-600, y + 64, W + 1200, 6);
  c.fillStyle = o.road || '#262c2a'; c.fillRect(-600, y + 70, W + 1200, H + 600);
  tex(c, 'stone', -600, y, W + 1200, 70, 0.35, 0.5); tex(c, 'asphalt', -600, y + 70, W + 1200, H + 600, 0.4);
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
  // A até o cartão B; B até o cronômetro; no cronômetro os dois se alternam num fade suave; depois da revelação fica o certo
  let mixB = t < D.b ? 0 : t < D.t ? 1 : 0.5 + 0.5 * Math.cos((t - D.t) * Math.PI * 1.6);
  if (t >= D.rev) mixB = lerp(mixB, D.ok === 'B' ? 1 : 0, ease((t - D.rev) / 0.3));
  const paint = (fn) => bgBlur(c => { apply(c, cam(z, HX, 640, sx, sy)); fn(c, t); }, 6);
  if (mixB < 0.999) paint(bgA);
  if (mixB > 0.001) { ctx.globalAlpha = mixB; paint(bgB); ctx.globalAlpha = 1; }
  ctx.fillStyle = 'rgba(4,8,8,.38)'; ctx.fillRect(0, 0, W, H);
  choiceHero(t, D); specks(ctx, t, 40, 0.5); vignette(ctx, 0.6);
}
