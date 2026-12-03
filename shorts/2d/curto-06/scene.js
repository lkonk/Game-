// Curto 6 — Lisboa, 1755, em 2D vetorial chapado. Mesmos tempos e o mesmo áudio da versão 3D v3.
const M = { L1: 0, teto2: 1.95, data: 3.09, chao: 5.91,
  L6: 7.62, a1: 8.49, b1: 11.04, t1: 12.75, rev1: 15.55, velas: 19.13, era: 21.56, dia: 23.03, igr: 24.77, seis: 26.66,
  cais: 29.72, nem: 32.45, ate: 34.85, recua: 36.44,
  L10: 38.96, a2: 39.86, b2: 41.99, t2: 44.7, rev2: 47.25, onda: 49.99, duas: 53.44, alto: 55.24, sob: 57.70,
  stats: 58.75, pct: 60.94, L14: 63.73, prox: 65.92, END: 68.23 };
const DUR = 68.9, LOOP = DUR - 1.35;
const HOOK = ['E SE VOCÊ', 'ESTIVESSE', 'EM LISBOA?'];

/* ---------- cenários ---------- */
function church(c, t, px = 0, py = 0, z = 1) {
  c.save(); c.translate(W / 2 + px, H * 0.55 + py); c.scale(z, z); c.translate(-W / 2, -H * 0.55);
  c.fillStyle = lg(c, 0, 0, 0, H, [[0, '#070d0e'], [0.55, '#10201d'], [1, '#0b1210']]); c.fillRect(-200, -200, W + 400, H + 400);
  // janelas altas com luz
  for (const [x, w] of [[120, 70], [360, 90], [600, 70]]) {
    c.beginPath(); c.moveTo(x - w / 2, 520); c.lineTo(x - w / 2, 330); c.arc(x, 330, w / 2, Math.PI, 0); c.lineTo(x + w / 2, 520); c.closePath();
    c.fillStyle = lg(c, 0, 290, 0, 520, [[0, '#cff5e6'], [1, '#5fa898']]); c.fill();
    c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.moveTo(x - w / 2, 330); c.lineTo(x + w / 2, 330); c.lineTo(x + w * 1.6 - 120, 1150); c.lineTo(x - w * 1.2 - 120, 1150); c.closePath();
    c.fillStyle = lg(c, 0, 330, 0, 1150, [[0, 'rgba(140,230,200,.16)'], [1, 'rgba(140,230,200,0)']]); c.fill(); c.restore();
  }
  // arcos e colunas
  for (const [x, w] of [[-20, 120], [240, 80], [480, 80], [740, 120]]) {
    c.fillStyle = lg(c, x - w / 2, 0, x + w / 2, 0, [[0, '#24403a'], [0.3, '#16261f'], [1, '#0a110f']]); c.fillRect(x - w / 2, 160, w, 900);
    c.fillStyle = 'rgba(150,230,205,.25)'; c.fillRect(x - w / 2, 160, 4, 900);
  }
  c.lineWidth = 34; c.strokeStyle = '#14221e';
  for (const x of [120, 360, 600]) { c.beginPath(); c.arc(x, 250, 120, Math.PI, 0); c.stroke(); }
  // altar dourado ao fundo e velas
  c.fillStyle = '#3a2a14'; c.fillRect(270, 640, 180, 150); c.fillStyle = '#6a4a1c'; c.fillRect(290, 560, 140, 90);
  for (let i = 0; i < 7; i++) { const x = 288 + i * 24, f = 0.8 + 0.2 * Math.sin(t * 12 + i * 2);
    c.fillStyle = '#e8dcc0'; c.fillRect(x - 3, 620, 6, 22);
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, x, 612, 0, 40 * f, [[0, 'rgba(255,200,110,.9)'], [0.25, 'rgba(255,150,60,.35)'], [1, 'rgba(255,120,40,0)']]); c.fillRect(x - 50, 560, 100, 100); c.restore(); }
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, 360, 640, 0, 300, [[0, 'rgba(255,150,60,.22)'], [1, 'rgba(255,150,60,0)']]); c.fillRect(0, 300, W, 700); c.restore();
  // piso
  c.fillStyle = lg(c, 0, 790, 0, H, [[0, '#1a2a24'], [1, '#0a100e']]); c.fillRect(-200, 790, W + 400, H);
  c.strokeStyle = 'rgba(150,220,200,.07)'; c.lineWidth = 2;
  for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(360 + i * 30, 790); c.lineTo(360 + i * 150, H + 200); c.stroke(); }
  for (let j = 0; j < 8; j++) { const y = 790 + (j * j) * 9; c.beginPath(); c.moveTo(-200, y); c.lineTo(W + 200, y); c.stroke(); }
  c.restore();
}
function lisbon(c, t, q, o = {}) {
  c.fillStyle = lg(c, 0, 0, 0, H, (o.calm ? [[0, '#6a98a8'], [0.45, '#a8c4bc'], [0.62, '#e0dcc0'], [1, '#3a4a40']] : [[0, '#0e1c1e'], [0.45, '#2c4a46'], [0.62, '#7d9a88'], [1, '#1a2422']])); c.fillRect(0, 0, W, H);
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, 520, 560, 0, 260, [[0, 'rgba(220,240,210,.35)'], [1, 'rgba(220,240,210,0)']]); c.fillRect(0, 200, W, 700); c.restore();
  const layer = (n, seed, y0, hmin, hmax, wall, roof, sc, jit) => {
    for (let i = 0; i < n; i++) {
      const x = -60 + i * (W + 120) / n + R(i, seed) * 20, hh = lerp(hmin, hmax, R(i, seed + 1)), w = (W + 120) / n + 6;
      const [jx, jy] = shake(t + i * 0.37 + seed, jit * q); const rot = Math.sin(t * 13 + i * 1.7) * 0.025 * q;
      c.save(); c.translate(x + w / 2 + jx, y0 + jy); c.rotate(rot);
      c.fillStyle = wall; c.fillRect(-w / 2, -hh, w, hh + 400);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(w / 2 - w * 0.3, -hh, w * 0.3, hh + 400);
      c.beginPath(); c.moveTo(-w / 2 - 6, -hh); c.lineTo(0, -hh - w * 0.35 * sc); c.lineTo(w / 2 + 6, -hh); c.closePath(); c.fillStyle = roof; c.fill();
      c.fillStyle = 'rgba(255,220,150,.5)'; if (R(i, seed + 3) > 0.5) c.fillRect(-8, -hh * 0.6, 12, 18);
      c.restore();
    }
  };
  c.fillStyle = '#284440'; c.beginPath(); c.moveTo(0, 700); for (let x = 0; x <= W; x += 40) c.lineTo(x, 650 - Math.sin(x * 0.01) * 40 - Math.sin(x * 0.023) * 30); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  layer(9, 3, 760, 90, 160, '#4d6a62', '#5a3a30', 1, 3);
  // igreja com torres
  { const [jx, jy] = shake(t, 5 * q); c.save(); c.translate(300 + jx, 760 + jy); c.rotate(Math.sin(t * 11) * 0.02 * q);
    c.fillStyle = '#6a8278'; c.fillRect(-90, -220, 180, 260); c.fillRect(-120, -330, 50, 370); c.fillRect(70, -330, 50, 370);
    c.fillStyle = '#4a2e28'; c.beginPath(); c.moveTo(-126, -330); c.lineTo(-95, -400); c.lineTo(-64, -330); c.fill(); c.beginPath(); c.moveTo(64, -330); c.lineTo(95, -400); c.lineTo(126, -330); c.fill();
    c.fillStyle = '#1a2622'; c.beginPath(); c.moveTo(-28, 40); c.lineTo(-28, -60); c.arc(0, -60, 28, Math.PI, 0); c.lineTo(28, 40); c.fill(); c.restore(); }
  layer(7, 9, 900, 120, 220, '#7e8e80', '#8a4a36', 1.1, 7);
  layer(5, 15, 1080, 160, 280, '#3c4a44', '#5e2e24', 1.2, 12);
  // nuvens de poeira subindo
  if (!o.calm) for (let i = 0; i < 9; i++) { const k = fract(t * 0.3 + R(i, 4)); const x = 60 + R(i, 5) * 600, y = 950 - k * 380, r = 60 + k * 160;
    c.fillStyle = rg(c, x, y, 0, r, [[0, `rgba(210,196,170,${0.5 * Math.min(1, k * 5) * (1 - k)})`], [1, 'rgba(210,196,170,0)']]); c.fillRect(x - r, y - r, r * 2, r * 2); }
}
// casarões pombalinos de uma rua de Lisboa (fachadas coloridas com sacadas)
const FAC = ['#c8a070', '#b87a5a', '#d8c098', '#8aa0a0', '#c89a8a', '#a8b090'];
function rua(c, t, q = 0, o = {}) {
  c.fillStyle = lg(c, 0, 0, 0, H, o.sky || [[0, '#0e1c1e'], [0.6, '#2c4a46'], [1, '#4a5a50']]); c.fillRect(-600, -600, W + 1200, H + 1200);
  for (const [side, x0] of [[-1, -380], [1, 470]]) for (let i = 0; i < 3; i++) {
    const x = x0 + side * i * -10, w = 300, y = 940 - i * 0, hh = 620 + R(i, side + 5) * 160, [jx, jy] = shake(t + i * 0.4 + side, 6 * q), rot = Math.sin(t * 12 + i) * 0.02 * q;
    c.save(); c.translate(x + w / 2 + jx + side * i * 0, y + jy); c.rotate(rot);
    const col = FAC[(i * 2 + (side > 0 ? 1 : 0)) % 6]; c.fillStyle = o.night ? '#2a3432' : col; c.fillRect(-w / 2, -hh, w, hh); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(-w / 2, -hh, w, hh);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(side > 0 ? -w / 2 : w / 2 - 40, -hh, 40, hh);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const wx = -w / 2 + 40 + k * 86, wy = -hh + 50 + r * 140;
      c.fillStyle = o.fire && R(r * 3 + k, i + side) < 0.4 ? '#ffb050' : '#1a2224'; c.fillRect(wx, wy, 44, 80); c.strokeStyle = '#e8e0d0'; c.lineWidth = 4; c.strokeRect(wx, wy, 44, 80);
      c.fillStyle = '#2a2a2a'; c.fillRect(wx - 8, wy + 80, 60, 6); }
    c.fillStyle = '#6a3a2a'; c.beginPath(); c.moveTo(-w / 2 - 10, -hh); c.lineTo(0, -hh - 60); c.lineTo(w / 2 + 10, -hh); c.closePath(); c.fill(); c.restore();
  }
  c.fillStyle = lg(c, 0, 940, 0, H, [[0, '#4a4842'], [1, '#22201c']]); c.fillRect(-600, 940, W + 1200, H + 600);
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; for (let j = 0; j < 9; j++) { const y = 950 + j * j * 6; c.beginPath(); c.moveTo(-600, y); c.lineTo(W + 600, y); c.stroke(); }
}
// navio do século XVIII; (x,y) = linha d'água no centro
function ship(c, x, y, s, t, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt + Math.sin(t * 1.2 + x) * 0.02 * (tilt ? 0 : 1)); c.scale(s, s);
  c.strokeStyle = '#3a2a1c'; c.lineWidth = 8; for (const mx of [-70, 20, 100]) { c.beginPath(); c.moveTo(mx, -10); c.lineTo(mx, -300 + Math.abs(mx) * 0.4); c.stroke(); }
  for (const [mx, hh] of [[-70, 200], [20, 240], [100, 180]]) { c.beginPath(); c.moveTo(mx - 60, -hh - 40); c.quadraticCurveTo(mx + 10, -hh + 30, mx - 60, -60); c.lineTo(mx + 60, -60); c.quadraticCurveTo(mx + 80, -hh + 30, mx + 60, -hh - 40); c.closePath(); fillInk(c, lg(c, 0, -hh, 0, -60, [[0, '#f0e8d4'], [1, '#c8bca0']]), 3); }
  c.beginPath(); c.moveTo(-180, -70); c.lineTo(190, -70); c.lineTo(150, 30); c.lineTo(-140, 30); c.closePath(); fillInk(c, lg(c, 0, -70, 0, 30, [[0, '#7a4a2a'], [1, '#3a2214']]));
  c.fillStyle = '#e2a83a'; c.fillRect(-170, -60, 350, 8); c.fillStyle = '#1a1210'; for (let i = 0; i < 6; i++) c.fillRect(-130 + i * 50, -40, 16, 14);
  c.restore();
}
// cais do Tejo: rio, navios e o cais de pedra; o.recua (0 a 1) mostra a lama
function cais(c, t, o = {}) {
  const rc = o.recua || 0;
  c.fillStyle = lg(c, 0, 0, 0, 700, [[0, '#7aa0a8'], [1, '#c8d0b8']]); c.fillRect(-600, -600, W + 1200, 1300);
  glowAt(c, 520, 380, 300, '255,250,220', 0.4);
  c.fillStyle = '#6a8078'; c.beginPath(); c.moveTo(-600, 640); for (let x = -600; x <= W + 600; x += 60) c.lineTo(x, 610 - Math.sin(x * 0.008) * 30); c.lineTo(W + 600, 660); c.lineTo(-600, 660); c.fill();
  c.fillStyle = lg(c, 0, 650, 0, 900, [[0, '#7a6a4a'], [1, '#4a3a24']]); c.fillRect(-600, 650, W + 1200, 300);
  const wy = lerp(650, 640, rc), wb = lerp(900, 680, rc);
  c.fillStyle = lg(c, 0, wy, 0, wb, [[0, '#5a8a90'], [1, '#2a5058']]); c.fillRect(-600, wy, W + 1200, Math.max(0, wb - wy));
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 3; for (let i = 0; i < 10; i++) { const y = lerp(wy + 10, wb - 10, R(i, 3)), x = fract(R(i, 4) + t * 0.03) * (W + 400) - 200; if (wb - wy > 30) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 60, y); c.stroke(); } }
  if (rc > 0) { c.fillStyle = 'rgba(40,30,20,.35)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse(R(i, 7) * W, lerp(700, 880, R(i, 8)), 40 + R(i, 9) * 50, 8, 0, 0, 7); c.fill(); } }
  for (let i = 0; i < 4; i++) { const x = 40 + i * 190, y = lerp(760 + (i % 2) * 40, 800 + (i % 2) * 50, rc); ship(c, x, y, 0.42 + (i % 2) * 0.08, t, rc * (i % 2 ? 0.22 : -0.18)); }
  c.fillStyle = lg(c, 0, 900, 0, H, [[0, '#8a8478'], [1, '#4a463e']]); c.fillRect(-600, 900, W + 1200, H + 600);
  c.fillStyle = '#5a564c'; c.fillRect(-600, 900, W + 1200, 16); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 2; for (let x = -600; x < W + 600; x += 60) { c.beginPath(); c.moveTo(x, 916); c.lineTo(x - 40, H + 600); c.stroke(); }
}
// vista do alto da colina: a cidade baixa, o rio e (o.wave) a onda entrando
function colina(c, t, o = {}) {
  const fire = o.fire || 0;
  c.fillStyle = lg(c, 0, 0, 0, 800, [[0, fire ? '#1a0e0c' : '#5a7a80'], [0.6, fire ? '#5a2416' : '#9ab0a8'], [1, fire ? '#a8501e' : '#c8c8b0']]); c.fillRect(-600, -600, W + 1200, 1500);
  c.fillStyle = lg(c, 0, 520, 0, 700, [[0, '#4a7078'], [1, '#2a4a50']]); c.fillRect(-600, 520, W + 1200, 220);
  const lay = (n, seed, y0, hmin, hmax, wall, roof) => { for (let i = 0; i < n; i++) { const w = (W + 240) / n, x = -120 + i * w, hh = lerp(hmin, hmax, R(i, seed));
    c.fillStyle = wall; c.fillRect(x, y0 - hh, w + 4, hh + 300); c.fillStyle = roof; c.beginPath(); c.moveTo(x - 4, y0 - hh); c.lineTo(x + w / 2, y0 - hh - w * 0.3); c.lineTo(x + w + 8, y0 - hh); c.fill();
    if (fire && R(i, seed + 4) < 0.45) { flames(c, t + i, x + w / 2, y0 - hh, w * 0.8, 0.9 * fire); glowAt(c, x + w / 2, y0 - hh, 120, '255,140,50', 0.35 * fire); } } };
  lay(12, 3, 790, 50, 100, fire ? '#3a3230' : '#8a9488', fire ? '#4a2a20' : '#9a5a40');
  lay(9, 7, 900, 80, 150, fire ? '#2e2826' : '#a8a090', fire ? '#3a2018' : '#a86a4a');
  if (o.wave != null) { const cy = lerp(560, 900, o.wave), hump = 40 + 30 * Math.sin(Math.PI * Math.min(1, o.wave * 1.3));
    c.beginPath(); c.moveTo(-600, 520); c.lineTo(W + 600, 520); c.lineTo(W + 600, cy); for (let x = W + 600; x >= -600; x -= 30) c.lineTo(x, cy - hump * (0.6 + 0.4 * Math.sin(x * 0.02 + t * 3))); c.closePath();
    c.fillStyle = lg(c, 0, 520, 0, cy, [[0, '#2a5058'], [1, '#1a3a40']]); c.fill();
    c.beginPath(); for (let x = -600; x <= W + 600; x += 30) c.lineTo(x, cy - hump * (0.6 + 0.4 * Math.sin(x * 0.02 + t * 3))); for (let x = W + 600; x >= -600; x -= 30) c.lineTo(x, cy - hump * (0.6 + 0.4 * Math.sin(x * 0.02 + t * 3)) + 14 + 8 * Math.sin(x * 0.05 + t * 5)); c.closePath();
    c.fillStyle = 'rgba(236,246,246,.9)'; c.fill();
    for (let i = 0; i < 24; i++) { const k = fract(t * 1.3 + i / 24), x = R(i, 2) * (W + 200) - 100; c.fillStyle = `rgba(236,246,246,${0.7 * (1 - k)})`; c.beginPath(); c.arc(x, cy - hump - k * 50, 5 + k * 12, 0, 7); c.fill(); } }
  if (fire) for (let i = 0; i < 4; i++) plume(c, t + i * 3, 80 + i * 180, 760, 0.6, '40,30,28', 7, 0.1, 0.6);
  c.fillStyle = lg(c, 0, 960, 0, H, [[0, '#3a4a2a'], [1, '#1a2414']]); c.beginPath(); c.moveTo(-600, 1000); c.quadraticCurveTo(200, 930, W + 600, 1010); c.lineTo(W + 600, H + 600); c.lineTo(-600, H + 600); c.fill();
}
function ruinas(c, t) {
  c.fillStyle = lg(c, 0, 0, 0, H, [[0, '#3a3634'], [0.6, '#6a5e54'], [1, '#2a2622']]); c.fillRect(-600, -600, W + 1200, H + 1200);
  for (let i = 0; i < 7; i++) { const x = -60 + i * 120 + R(i, 3) * 30, hh = 200 + R(i, 4) * 360, w = 90 + R(i, 5) * 40;
    c.beginPath(); c.moveTo(x, 960); c.lineTo(x, 960 - hh); for (let k = 1; k <= 4; k++) c.lineTo(x + w * k / 4, 960 - hh + (R(i * 5 + k, 6) - 0.3) * 120); c.lineTo(x + w, 960); c.closePath(); fillInk(c, i % 2 ? '#5a524a' : '#4a443e');
    c.fillStyle = '#1a1614'; c.fillRect(x + w * 0.3, 960 - hh * 0.6, w * 0.3, hh * 0.25); }
  for (let i = 0; i < 4; i++) plume(c, t + i * 2, 60 + i * 200, 900, 0.7, '30,28,26', 7, 0.08, 0.55);
  c.fillStyle = lg(c, 0, 940, 0, H, [[0, '#4a443c'], [1, '#1a1814']]); c.fillRect(-600, 940, W + 1200, H + 600);
  for (let i = 0; i < 18; i++) { c.save(); c.translate(R(i, 7) * W, 960 + R(i, 8) * 200); c.rotate(i); rr(c, -20, -12, 40 + R(i, 9) * 30, 24, 4); fillInk(c, '#6a6056', 2); c.restore(); }
}
function crowd(c, t, n, y, s, run = 0, seed = 0) {
  for (let i = 0; i < n; i++) { const dir = (i + seed) % 2 ? 1 : -1, x = run ? fract(R(i, seed + 7) + t * (0.12 + R(i, seed + 8) * 0.1) * dir) * (W + 300) - 150 : R(i, seed + 7) * (W + 100) - 50;
    if (run) extra(c, x, y + R(i, seed + 2) * 40, s, '#0a1210', t, i + seed, dir); else sil(c, x, y + R(i, seed + 2) * 40, s, '#0c1412', t, i + seed, 0); }
}

/* ---------- planos ---------- */
const SHOTS = [];
const add = (a, b, fn) => SHOTS.push([a, b, fn]);
// 1. quadro 1: herói na igreja tremendo, pedras caindo dos lados; olha em volta, recua e se encolhe
function shotChurch(t, zOut = 1) {
  const [sx, sy] = shake(t, 9), z = (1 + t * 0.03) * zOut;
  bgBlur(c => { church(c, t, sx * 0.5, sy * 0.5, 1.08 * zOut); mist(c, t); }, 3);
  const fl = bump(t, 0.95, 0.4), turn = holdSeq(t, [[0, -0.55], [0.32, 0.6], [0.8, -0.35], [1.45, 0.45]]), step = Math.sin(t * 7);
  const cover = smooth(range(t, 0.85, 1.05)) * (1 - smooth(range(t, 1.4, 1.7)));
  const C = cam(z, W / 2, H, sx, sy);
  figC({ hL: [lerp(-158, -96, cover) + Math.sin(t * 7) * 8, lerp(-468, -520, cover) + Math.sin(t * 7 - 0.6) * 10],
    hR: [lerp(158, 96, cover) + Math.sin(t * 7 + 1.3) * 8, lerp(-468, -520, cover) + Math.sin(t * 7 + 0.7) * 10],
    fL: [0, Math.max(0, step) * 16], fR: [0, Math.max(0, -step) * 16], drop: 8 + Math.abs(step) * 5 + fl * 26, sq: -0.05 * fl,
    lean: Math.sin(t * 3.5) * 0.025, turn, tilt: -turn * 0.1, look: [turn * 0.7, -1], brow: 1 + fl * 0.3, mouth: 'o', up: 1 - fl,
    blink: Math.max(blinkAt(t, [0.5]), fl > 0.3 ? 1 : 0), sweat: 1, cape: 1.3 }, t, W / 2 - 20, 1400, 1.45, HERO, C);
  stones(ctx, t, 6, [40, 200, 1400], 1.2); stones(ctx, t + 0.4, 5, [460, 640, 1400], 1.2);
  specks(ctx, t, 60); vignette(ctx);
}
add(0, M.teto2, t => shotChurch(t));
// 2. close no rosto: os olhos saltam de um lado ao outro, engole seco
add(M.teto2, M.data, (t, tl) => {
  const [sx, sy] = shake(t, 12), g = bump(tl, 0.72, 0.32);
  bgBlur(c => { church(c, t, sx, sy - 120, 1.4); mist(c, t); }, 6);
  fig({ drop: g * 12, tilt: Math.sin(tl * 7) * 0.05, turn: holdSeq(tl, [[0, -0.3], [0.3, 0.35], [0.66, -0.2]]),
    look: [holdSeq(tl, [[0, -0.9], [0.3, 0.9], [0.66, -0.6]], 0.08), -1], brow: 1.2, mouth: g > 0.2 ? 'line' : 'wavy', up: 1, blink: blinkAt(tl, [0.5]), sweat: 1 },
    t, W / 2 - 20 + sx * 1.5, 2200 - tl * 40 + sy * 1.5, 2.6);
  stones(ctx, t, 4, [0, 700, 1450], 1.6); specks(ctx, t, 80, 0.9); vignette(ctx, 0.8);
});
// 3. Lisboa, 1755: a cidade inteira tremendo
add(M.data, M.chao, (t, tl) => {
  const z = 1.05 + tl * 0.025;
  ctx.save(); ctx.translate(W / 2, H * 0.6); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.6); lisbon(ctx, t, 1); ctx.restore();
  mist(ctx, t, 0.8); specks(ctx, t, 40, 0.5); vignette(ctx, 0.7);
});
// 4. o chão não para de tremer: ele cambaleia, braços abertos; gente correndo atrás
add(M.chao, M.L6, (t, tl) => {
  const [sx, sy] = shake(t, 16), sw = Math.sin(tl * 5.5), lag = Math.sin(tl * 5.5 - 0.7), st = tl * 11;
  bgBlur(c => { church(c, t, sx * 0.6, sy * 0.6, 1.0); crowd(c, t, 5, 1010, 0.8, 1, 0); mist(c, t); }, 4);
  fig({ hL: [-196 + Math.sin(tl * 9) * 30, -330 + Math.sin(tl * 9 + 1) * 46], hR: [196 + Math.sin(tl * 9 + 2) * 30, -330 + Math.sin(tl * 9 + 3) * 46],
    fL: [-sw * 16, Math.max(0, Math.sin(st)) * 24], fR: [-sw * 16, Math.max(0, -Math.sin(st)) * 24], drop: 16 + Math.abs(Math.sin(st)) * 9,
    lean: sw * 0.09, tilt: -lag * 0.14, turn: Math.sin(tl * 3) * 0.5, look: [Math.sin(tl * 3) * 0.8, -0.2], brow: 1, mouth: 'open', sweat: 1, cape: 1.6,
    blink: blinkAt(tl, [1.1]) }, t, W / 2 - 20 + sw * 10 + sx, 1230 + sy, 1.05);
  stones(ctx, t, 5, [20, 700, 1400], 0.9); specks(ctx, t, 60); vignette(ctx);
});
// 5. ESCOLHA 1: A sob o arco da igreja / B correr para a rua aberta
const archA = (c, t) => { church(c, t, 0, 0, 1.15); };
const streetB = (c, t) => { rua(c, t, 0.4); crowd(c, t, 6, 1000, 0.7, 1, 3); };
const D1 = { L: M.L6, a: M.a1, b: M.b1, t: M.t1, rev: M.rev1, title: 'ESCOLHA 1', sub: 'A igreja está desabando. O que você faz?', A: ['Se proteger sob o', 'arco da igreja'], B: ['Correr para a', 'rua aberta'], iconA: 'arch', iconB: 'run', ok: 'B' };
add(M.L6, M.rev1 + 1.6, t => choiceScene(t, D1, archA, streetB));
// 8. B! igrejas inteiras desabaram sobre quem ficou
add(M.rev1 + 1.6, M.velas, (t, tl) => {
  const [sx, sy] = shake(t, 8), C = cam(1.02 + tl * 0.03, HX, 800, sx, sy), k = range(tl, 0, 1.6);
  apply(ctx, C); rua(ctx, t, 0.8, { sky: [[0, '#2a2622'], [0.6, '#5a4a3a'], [1, '#4a4038']] });
  const fall = tl * 1.15;
  for (let gx = 0; gx < 7; gx++) for (let gy = 0; gy < 10; gy++) {
    const tower = gx === 0 || gx === 6, top = tower ? 0 : 3; if (gy < top) continue;
    const bx = HX - 196 + gx * 56, by = 400 + gy * 56, d = (gy / 10) * 0.5 + R(gx * 11 + gy, 3) * 0.35, f = Math.max(0, fall - d);
    ctx.save(); ctx.translate(bx + 28 + (R(gx, gy) - 0.5) * 160 * f, by + 28 + 1100 * f * f); ctx.rotate((R(gy, gx) - 0.5) * 6 * f);
    const door = gx === 3 && gy >= 7, win = !tower && gy === 4 && gx % 2 === 1;
    rr(ctx, -28, -28, 56, 56, 2); fillInk(ctx, door ? '#2a1e18' : win ? '#1a2a2a' : (gx + gy) % 2 ? '#b8b4a2' : '#a8a492', 2); ctx.restore(); }
  ctx.fillStyle = '#4a4842'; ctx.fillRect(-600, 960, W + 1200, 600);
  for (let i = 0; i < 10; i++) { const r = 80 + k * 260 + R(i, 3) * 80, x = HX + (R(i, 4) - 0.5) * 600, y = 940 - R(i, 5) * 220 * k; ctx.fillStyle = rg(ctx, x, y, 0, r, [[0, `rgba(200,186,160,${0.6 * (1 - k * 0.3)})`], [1, 'rgba(200,186,160,0)']]); ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); stones(ctx, t, 7, [80, 600, 1400], 1.0); specks(ctx, t, 60, 0.6); vignette(ctx, 0.7);
});
// 9. e as velas caídas viraram incêndio
add(M.velas, M.era, (t, tl) => {
  const C = cam(1.03 + tl * 0.03, HX, 700);
  bgBlur(c => { church(c, t, 0, 0, 1.1); c.fillStyle = 'rgba(255,110,30,.22)'; c.fillRect(0, 0, W, H); }, 3);
  apply(ctx, C); for (let i = 0; i < 5; i++) flames(ctx, t + i, 60 + i * 150, 1000 - (i % 2) * 40, 160, 1.8 + (i % 2) * 0.6); for (let i = 0; i < 3; i++) plume(ctx, t + i * 2, 120 + i * 220, 900, 0.8, '30,24,22', 8, 0.14, 0.6);
  for (let i = 0; i < 6; i++) { ctx.save(); ctx.translate(100 + i * 100, 1060 + (i % 2) * 30); ctx.rotate(1.3 + i * 0.2); ctx.fillStyle = '#e8dcc0'; ctx.fillRect(-4, -34, 8, 34); ctx.restore(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); particles(ctx, t, 60, '255,180,90', { sp: -0.08, r: 2.5, a: 0.9 }); vignette(ctx, 0.65);
});
// 10. era primeiro de novembro, Dia de Todos os Santos: Lisboa calma pela manhã
add(M.era, M.igr, (t, tl) => {
  const z = 1.02 + tl * 0.02;
  ctx.save(); ctx.translate(W / 2, H * 0.6); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.6); lisbon(ctx, t, 0, { calm: 1 }); ctx.restore();
  for (let i = 0; i < 3; i++) { const x = fract(0.2 + i * 0.3 + tl * 0.02) * W, y = 300 + i * 60; ctx.strokeStyle = '#2a3a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.quadraticCurveTo(x - 6, y - 8 * Math.abs(Math.sin(t * 6 + i)), x, y); ctx.quadraticCurveTo(x + 6, y - 8 * Math.abs(Math.sin(t * 6 + i)), x + 14, y); ctx.stroke(); }
  specks(ctx, t, 20, 0.3); vignette(ctx, 0.5);
});
// 11. as igrejas estavam lotadas, velas acesas
add(M.igr, M.seis, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 800);
  bgBlur(c => { church(c, t, 0, 0, 1.05); }, 2.5);
  apply(ctx, C);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) sil(ctx, 30 + i * 120 + (r % 2) * 50 + R(i, r) * 20, 940 + r * 110, 0.55 + r * 0.18, r === 2 ? '#0a100e' : r === 1 ? '#121c18' : '#1a2622', t, i + r * 6);
  for (let i = 0; i < 8; i++) { const x = 40 + i * 90, f = 0.8 + 0.2 * Math.sin(t * 12 + i * 2); ctx.fillStyle = '#e8dcc0'; ctx.fillRect(x - 4, 800, 8, 30); glowAt(ctx, x, 792, 40 * f, '255,190,100', 0.8); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); specks(ctx, t, 30, 0.4); vignette(ctx, 0.65);
});
// 12. até seis minutos de tremor: close do herói em pânico
add(M.seis, M.cais, (t, tl) => {
  const [sx, sy] = shake(t, 14);
  bgBlur(c => { church(c, t, sx, sy - 80, 1.3); mist(c, t); }, 7);
  fig({ hL: [-150 + Math.sin(t * 9) * 8, -480 + Math.sin(t * 8) * 8], hR: [150 + Math.sin(t * 9 + 1) * 8, -480 + Math.sin(t * 8 + 1) * 8], tilt: Math.sin(t * 6) * 0.08, turn: Math.sin(tl * 2.2) * 0.4, look: [Math.sin(tl * 2.2) * 0.9, -0.8], brow: 1.3, mouth: 'open', up: 1, sweat: 1, blink: blinkAt(tl, [1.4]), drop: Math.abs(Math.sin(t * 7)) * 10 },
    t, HX + sx, 1600 + sy, 2.0);
  stones(ctx, t, 3, [0, 150, 1450], 1.4); stones(ctx, t + 0.5, 3, [540, 700, 1450], 1.4); specks(ctx, t, 60, 0.7); vignette(ctx, 0.7);
});
// 13. a multidão corre para o cais do Tejo; nenhum prédio pra cair
add(M.cais, M.ate, (t, tl) => {
  const C = cam(1.02 + tl * 0.015, HX, 800);
  bgBlur(c => { apply(c, C); cais(c, t); crowd(c, t, 9, 990, 0.55, 0, 11); }, 2);
  const w = walkP(t, 7.5, 0.9), arrive = range(tl, 0, 1.4);
  figC({ ...w, turn: lerp(0.6, -0.2, arrive), look: [lerp(0.9, -0.3, arrive), -0.2], brow: 0.8, mouth: tl > 2.8 ? 'line' : 'open', blink: blinkAt(tl, [1.8, 4.1]), sweat: 1 }, t, lerp(160, HX, ease(arrive)), 1250, 1.0, HERO, C);
  vignette(ctx, 0.5);
});
// 14. até que o rio... recua: navios encalhados na lama
add(M.ate, M.L10, (t, tl) => {
  const rc = ease(range(t, M.recua - 0.2, M.recua + 1.6)), C = cam(1 + tl * 0.03, HX, 760);
  apply(ctx, C); cais(ctx, t, { recua: rc }); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const lk = ease(range(t, M.recua, M.recua + 0.3));
  figC({ hL: [-104, -184], hR: [lerp(104, 150, lk), lerp(-184, -420, lk)], turn: -0.2, look: [-0.2, -0.9 + lk * 0.3], brow: 1.2 * lk, mouth: lk > 0.5 ? 'o' : 'line', up: lk, blink: blinkAt(tl, [1.0, 3.5]), sweat: lk }, t, 470, 1300, 0.9, HERO, C);
  vignette(ctx, 0.5);
});
// 15. ESCOLHA 2: A ficar no cais com a multidão / B subir a colina
const caisA = (c, t) => { cais(c, t, { recua: 1 }); crowd(c, t, 10, 990, 0.6, 0, 31); };
const colinaB = (c, t) => { colina(c, t, { fire: 0.6 }); };
const D2 = { L: M.L10, a: M.a2, b: M.b2, t: M.t2, rev: M.rev2, title: 'ESCOLHA 2', sub: 'O rio sumiu. Para onde você vai?', A: ['Ficar no cais', 'com a multidão'], B: ['Subir a colina,', 'longe da água'], iconA: 'water', iconB: 'hill', ok: 'B' };
add(M.L10, M.rev2 + 1.6, t => choiceScene(t, D2, caisA, colinaB));
// 18. B! quarenta minutos depois: a onda vem do rio
add(M.rev2 + 1.6, M.onda, (t, tl) => {
  const C = cam(1.2 + tl * 0.08, HX, 560);
  apply(ctx, C); colina(ctx, t, { fire: 0.6, wave: tl * 0.05 }); ctx.setTransform(1, 0, 0, 1, 0, 0);
  vignette(ctx, 0.6);
});
// 19. a onda engole o cais e a cidade baixa; depois vieram mais duas
add(M.onda, M.alto, (t, tl) => {
  const C = cam(1.02 + tl * 0.01, HX, 700), w1 = range(tl, 0, 3.2), w2 = range(t, M.duas - 0.2, M.duas + 1.6);
  apply(ctx, C); colina(ctx, t, { fire: 0.7, wave: t < M.duas - 0.2 ? 0.06 + w1 * 0.94 : 0.15 + w2 * 0.85 }); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const lk = Math.sin(tl * 0.9) * 0.3;
  figC({ hL: [-150, -330], hR: [150, -330], turn: 0.5 + lk, look: [0.8, 0.3], brow: 1.2, mouth: 'o', up: 0.8, blink: blinkAt(tl, [1.6, 3.9]), sweat: 1, lean: -0.03 }, t, 170, 1450, 0.95, HERO, C);
  particles(ctx, t, 40, '255,170,90', { sp: -0.04, r: 2, a: 0.7 }); vignette(ctx, 0.6);
});
// 20. lá do alto você vê Lisboa queimar... e sobrevive
add(M.alto, M.stats, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 760), win = t >= M.sob, k = t - M.sob;
  bgBlur(c => { apply(c, C); colina(c, t, { fire: 1 }); }, 2);
  const up = win ? ease(range(k, 0, 0.3)) : 0;
  figC({ hL: [-104, -184], hR: win ? [lerp(104, 150, up), lerp(-184, -560, up)] : [104, -184], turn: win ? 0 : 0.6, look: win ? [0, -0.1] : [0.9, 0.4], brow: win ? 0.2 : 0.9, mouth: win ? 'smile' : 'line', blink: blinkAt(tl, [1.2]), sweat: win ? 0 : 1, cape: 1.4,
    tint: (c, x, y, s) => rg(c, x + 200 * s, y - 300 * s, 0, 600 * s, [[0, 'rgba(255,150,70,.25)'], [1, 'rgba(255,150,70,0)']]) }, t, HX, 1260, 1.0, HERO, C);
  particles(ctx, t, 50, '255,170,90', { sp: -0.05, r: 2.5, a: 0.8 }); vignette(ctx, 0.6);
});
// 21. trinta a quarenta mil mortos; 85% dos prédios destruídos
add(M.stats, M.L14, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 800);
  apply(ctx, C); ruinas(ctx, t); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 0, W, H); specks(ctx, t, 50, 0.5); vignette(ctx, 0.7);
});
// 22. CTA: congela em preto e branco (só o vermelho fica), comentário COLINA
add(M.L14, LOOP, (t, tl) => {
  const C = cam(1.06, HX, 640);
  bgBlur(c => { apply(c, C); colina(c, t, { fire: 1 }); }, 4);
  const point = ease(range(tl, 0.2, 0.5)) * (1 - ease(range(tl, 0.7, 1.0)));
  figC({ hL: [-104, -184], hR: [lerp(104, 170, point), lerp(-184, -470, point)], look: [0, 0.2], brow: -0.2, mouth: t > M.prox ? 'line' : 'smile', blink: blinkAt(tl, [1.3, 3.2]), tilt: 0.06 * point }, t, HX, 1480, 1.0, HERO, C);
  vignette(ctx, 0.6);
});
// 23. zoom rápido de volta ao quadro 1 (igreja tremendo): emenda com o começo
add(LOOP, DUR, (t, tl) => { const k = clamp(tl / (DUR - LOOP - 1 / 30)); shotChurch(0, lerp(0.82, 1, k * k * k)); });

/* ---------- textos e efeitos por cima ---------- */
const TAGS = [
  ['LISBOA · 1755', M.data + 0.05, M.chao - 0.05, '#ffd23a'], ['TERREMOTO', M.chao + 0.05, M.L6 - 0.05, '#ff6a6a'],
  ['IGREJAS DESABARAM', M.rev1 + 1.65, M.velas - 0.05, '#ff6a6a'], ['INCÊNDIO', M.velas + 0.1, M.era - 0.05, '#ffa040'],
  ['1º DE NOVEMBRO · 9H40', M.era + 0.05, M.dia - 0.05, '#ffd23a'], ['DIA DE TODOS OS SANTOS', M.dia, M.igr - 0.05],
  ['IGREJAS LOTADAS · VELAS ACESAS', M.igr + 0.05, M.seis - 0.05], ['CAIS DO RIO TEJO', M.cais + 0.05, M.nem - 0.05, '#7fd8ff'],
  ['NENHUM PRÉDIO PRA CAIR', M.nem, M.ate - 0.05], ['O RIO TEJO RECUA', M.recua, M.L10 - 0.05, '#7fd8ff'],
  ['40 MINUTOS DEPOIS', M.rev2 + 1.65, M.onda - 0.05, '#ffd23a'], ['+2 ONDAS', M.duas, M.alto - 0.05, '#7fd8ff'],
  ['VOCÊ SOBREVIVEU', M.sob, M.stats - 0.05, '#7fffa0'], ['PRÓXIMO: O MAR VAI SUMIR', M.prox + 0.05, LOOP - 0.05, '#7fd8ff'],
];
function label(c, t, t0, t1, s, y, px = 40, col = '#efe4cf') { if (t < t0 || t > t1) return; const k = Math.min(eob((t - t0) / 0.2), clamp((t1 - t) / 0.15)); c.save(); c.translate(HX, y); c.scale(k, k); fitT(c, s, 0, 0, px, col, 520); c.restore(); }

window.SCENE = {
  DUR, M, CAPS: window.CAPS,
  draw(t) { const s = SHOTS.find(([a, b]) => t >= a && t < b) || SHOTS[SHOTS.length - 1]; s[2](t, t - s[0]); ctx.setTransform(1, 0, 0, 1, 0, 0); },
  bw: t => t >= M.L14 && t < LOOP,
  nocap: t => (t >= M.a1 && t < M.rev1 + 1.4) || (t >= M.a2 && t < M.rev2 + 1.4),
  overlay(t) {
    if (t < M.data) hookQ(ctx, t, HOOK, '1755', clamp((M.data - 0.1 - t) / 0.25));
    if (t > DUR - 0.4) hookQ(ctx, t, HOOK, '1755', clamp((t - (DUR - 0.4)) / 0.3));
    for (const [s, a, b, col] of TAGS) tag(ctx, t, a, b, s, col);
    bigWord(ctx, t, M.seis + 0.1, M.cais - 0.05, 'ATÉ 6 MINUTOS', { y: 420, color: '#ffd23a', px: 92 });
    bigWord(ctx, t, M.stats + 0.05, M.L14 - 0.05, '30 A 40 MIL', { y: 380, color: '#ff6a6a', px: 100 });
    label(ctx, t, M.stats + 0.15, M.L14 - 0.05, 'MORTOS', 460);
    bigWord(ctx, t, M.pct - 0.1, M.L14 - 0.05, '85%', { y: 590, color: '#ffd23a', px: 130 });
    label(ctx, t, M.pct, M.L14 - 0.05, 'DOS PRÉDIOS DESTRUÍDOS', 690, 38);
    choice(ctx, t, D1); choice(ctx, t, D2);
    commentBox(ctx, t, M.L14 + 0.1, M.L14 + 0.5, M.prox - 0.1, 'COLINA');
    flash(ctx, t, M.teto2, 0.15, '255,255,255', 0.4); flash(ctx, t, M.rev1 + 1.6, 0.2, '255,240,220', 0.5); flash(ctx, t, M.L14, 0.15, '255,255,255', 0.6);
  },
};
