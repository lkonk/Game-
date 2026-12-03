// Curto 7 — Tsunami de 2004 em 2D vetorial chapado. Mesmos tempos e o mesmo áudio da versão 3D.
const M = { L1: 0, data: 5.13, tai: 7.5, antes: 10.14, areia: 14.94, recua: 17.07, peixes: 19.98,
  L6: 22.17, a1: 23.04, b1: 25.0, t1: 26.65, rev1: 29.5, menina: 31.85, corre: 36.77, ronco: 37.58, linha: 39.35, morro: 41.54,
  L10: 43.16, a2: 44.12, b2: 46.91, t2: 49.75, rev2: 52.15, andares: 55.27, muita: 57.52, onda: 58.93, sob: 61.15,
  stats: 62.38, L14: 66.61, aman: 68.89, END: 71.14 };
const DUR = 71.8, LOOP = DUR - 1.35;
const HOOK = ['E SE O MAR', 'SUMISSE DA', 'SUA FRENTE?'];

/* ---------- cenários ---------- */
function palm(c, x, y, s, t, lean = 0.2) {
  c.save(); c.translate(x, y); c.scale(s, s); const sw = Math.sin(t * 1.4 + x) * 0.04;
  c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(lean * 200, -220, lean * 260, -420); c.lineTo(lean * 260 + 18, -416); c.quadraticCurveTo(lean * 200 + 22, -220, 14, 0); c.closePath(); fillInk(c, lg(c, -14, 0, 14, 0, [[0, '#8a6a44'], [1, '#5a4228']]));
  c.translate(lean * 260 + 9, -420); c.rotate(sw);
  for (let i = 0; i < 7; i++) { const a = -Math.PI + i / 6 * Math.PI + (i % 2 ? 0.1 : -0.1); c.save(); c.rotate(a + Math.PI / 2 + Math.sin(t * 2 + i) * 0.04);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(50, -60, 0, -190); c.quadraticCurveTo(-30, -70, 0, 0); fillInk(c, lg(c, 0, 0, 0, -190, [[0, '#2e6a34'], [1, '#5aa04a']]), 2.5); c.restore(); }
  c.beginPath(); c.arc(0, 4, 12, 0, 7); fillInk(c, '#6a4a28', 2);
  c.restore();
}
function umbrella(c, x, y, s, col) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#e8e0d0'; c.fillRect(-4, -170, 8, 170);
  c.beginPath(); c.moveTo(-110, -150); c.quadraticCurveTo(0, -230, 110, -150); c.closePath(); fillInk(c, col);
  c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(-40, -158); c.quadraticCurveTo(0, -226, 0, -190); c.lineTo(0, -158); c.closePath(); c.fill();
  c.restore();
}
function fish(c, x, y, s, t, k) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(Math.sin(t * 14 + k) * 0.5); c.translate(0, -Math.abs(Math.sin(t * 7 + k)) * 14);
  c.beginPath(); c.ellipse(0, 0, 30, 13, 0, 0, 7); fillInk(c, lg(c, 0, -13, 0, 13, [[0, '#c8d8e0'], [1, '#6a8a98']]), 2);
  c.beginPath(); c.moveTo(26, 0); c.lineTo(46, -14); c.lineTo(46, 14); c.closePath(); fillInk(c, '#7a98a8', 2); c.fillStyle = INK; c.beginPath(); c.arc(-16, -3, 3, 0, 7); c.fill();
  c.restore();
}
// praia: o.sea = linha d'água (y), o.line = linha branca no horizonte (0 a 1), o.dim escurece
function beach(c, t, o = {}) {
  const sea = o.sea ?? 760, hz = 520;
  c.fillStyle = lg(c, 0, 0, 0, hz, [[0, '#4aa0c8'], [1, '#c8e8e4']]); c.fillRect(-600, -600, W + 1200, hz + 600);
  glowAt(c, 560, 220, 240, '255,255,230', 0.5);
  for (let i = 0; i < 4; i++) { const x = fract(R(i, 3) + t * 0.006) * (W + 600) - 300, y = 120 + i * 70; c.fillStyle = 'rgba(255,255,255,.8)'; for (const [dx, r] of [[0, 34], [36, 26], [-34, 24], [14, -0]]) if (r) { c.beginPath(); c.arc(x + dx, y, r, 0, 7); c.fill(); } }
  c.fillStyle = lg(c, 0, hz, 0, sea, [[0, '#2a7898'], [1, '#48a8b8']]); c.fillRect(-600, hz, W + 1200, Math.max(0, sea - hz) + 2);
  if (o.line) { const lw = 4 + o.line * 40; c.fillStyle = 'rgba(245,252,252,.95)'; c.fillRect(-600, hz - lw * 0.5, W + 1200, lw); c.fillStyle = 'rgba(30,90,110,.8)'; c.fillRect(-600, hz - lw * 1.4, W + 1200, lw * 0.9); }
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3; for (let i = 0; i < 12; i++) { const y = lerp(hz + 10, sea - 6, R(i, 4)), x = fract(R(i, 5) + t * 0.02) * (W + 400) - 200; if (sea - hz > 20) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 50, y); c.stroke(); } }
  c.fillStyle = lg(c, 0, sea, 0, 800, [[0, '#8a7a58'], [1, '#a8946a']]); c.fillRect(-600, sea, W + 1200, Math.max(0, 800 - sea));
  if (sea < 740) for (let i = 0; i < 14; i++) { const x = R(i, 6) * W, y = lerp(sea + 10, 790, R(i, 7)); c.fillStyle = 'rgba(60,50,36,.4)'; c.beginPath(); c.ellipse(x, y, 20 + R(i, 8) * 40, 6, 0, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); for (let x = -600; x <= W + 600; x += 20) c.lineTo(x, sea + 3 * Math.sin(x * 0.05 + t * 3)); for (let x = W + 600; x >= -600; x -= 20) c.lineTo(x, sea + 10 + 3 * Math.sin(x * 0.04 + t * 2)); c.fill();
  c.fillStyle = lg(c, 0, 790, 0, H, [[0, '#e8d4a0'], [1, '#c8b07a']]); c.beginPath(); c.moveTo(-600, 800); c.quadraticCurveTo(W / 2, 780, W + 600, 800); c.lineTo(W + 600, H + 600); c.lineTo(-600, H + 600); c.fill();
  if (o.palms !== 0 && !o.people) beachPalms(c, t);
  if (o.dim) { c.fillStyle = `rgba(10,20,30,${o.dim})`; c.fillRect(-600, -600, W + 1200, H + 1200); }
}
// coqueiros da frente: desenhados depois das pessoas, para ninguém andar por cima deles
function beachPalms(c, t) { palm(c, 620, 860, 0.6, t, -0.15); palm(c, -10, 980, 1.0, t, 0.25); palm(c, 690, 960, 0.9, t, -0.25); }
// turistas pequenos de costas indo para o mar / passeando
function tourists(c, t, n, y0, s, seed, mode = 'walk') {
  for (let i = 0; i < n; i++) { const k = i + seed, x = R(i, seed + 1) * (W + 100) - 50, y = y0 + R(i, seed + 2) * 60, sc = s * (0.85 + R(i, seed + 3) * 0.3);
    const back = mode === 'away', P = mode === 'idle' ? { blink: blinkAt(fract(t * 0.3 + R(i, 9)) * 3, [1]), mouth: 'smile', turn: (R(i, 4) - 0.5), look: [(R(i, 4) - 0.5) * 2, 0] } : { ...walkP(t + k, 7, 0.8), back, turn: back ? 0 : 0.6 };
    figure(c, x + (mode === 'away' ? 0 : Math.sin(t * 0.3 + k) * 20), y - (mode === 'away' ? 30 + 30 * Math.sin(t * 0.25 + i * 1.7) : 0), sc, P, t, civ(k, { hat: k % 4 === 1 ? 'cap' : undefined, hatC: ['#e04a3a', '#3a6ab8'][k % 2] })); }
}
function hotel(c, x, y, s, o = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = lg(c, -200, 0, 200, 0, [[0, '#d8d4c8'], [1, '#a8a498']]); c.fillRect(-200, -760, 400, 760); c.lineWidth = 4; c.strokeStyle = INK; c.strokeRect(-200, -760, 400, 760);
  for (let f = 0; f < 7; f++) { const fy = -700 + f * 100; for (let k = 0; k < 4; k++) { c.fillStyle = '#4a7a88'; c.fillRect(-170 + k * 92, fy, 64, 56); }
    c.fillStyle = '#b8b4a8'; c.fillRect(-206, fy + 62, 412, 10); c.strokeStyle = '#7a766c'; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 20; k++) { c.moveTo(-206 + k * 20.6, fy + 62); c.lineTo(-206 + k * 20.6, fy + 34); } c.moveTo(-206, fy + 34); c.lineTo(206, fy + 34); c.stroke(); }
  c.fillStyle = '#8a8478'; c.fillRect(-210, -780, 420, 22);
  c.restore();
}
function car(c, x, y, s, col, t, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  rr(c, -100, -60, 200, 44, 14); fillInk(c, col); c.beginPath(); c.moveTo(-60, -60); c.lineTo(-40, -96); c.lineTo(44, -96); c.lineTo(70, -60); c.closePath(); fillInk(c, col);
  c.fillStyle = '#9ac0cc'; c.fillRect(-36, -90, 34, 26); c.fillRect(6, -90, 40, 26);
  for (const wx of [-60, 60]) { c.beginPath(); c.arc(wx, -14, 20, 0, 7); fillInk(c, '#1a1a1c'); }
  c.restore();
}
// água invadindo: barrenta, com espuma e destroços; topo em y
function flood(c, t, y, a = 1) {
  c.save(); c.globalAlpha = a; c.beginPath(); c.moveTo(-600, H + 600); for (let x = -600; x <= W + 600; x += 24) c.lineTo(x, y + 8 * Math.sin(x * 0.03 + t * 5) + 5 * Math.sin(x * 0.07 - t * 3)); c.lineTo(W + 600, H + 600); c.closePath();
  c.fillStyle = lg(c, 0, y, 0, y + 400, [[0, '#5a7a6a'], [1, '#2a3a32']]); c.fill();
  c.fillStyle = 'rgba(240,248,240,.8)'; c.beginPath(); for (let x = -600; x <= W + 600; x += 24) c.lineTo(x, y + 8 * Math.sin(x * 0.03 + t * 5) + 5 * Math.sin(x * 0.07 - t * 3) - 4); for (let x = W + 600; x >= -600; x -= 24) c.lineTo(x, y + 8 * Math.sin(x * 0.03 + t * 5) + 12); c.fill();
  c.strokeStyle = 'rgba(240,248,240,.4)'; c.lineWidth = 4; for (let i = 0; i < 14; i++) { const yy = y + 40 + R(i, 3) * 360, x = fract(R(i, 4) + t * 0.3) * (W + 400) - 200; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 70, yy + 4); c.stroke(); }
  for (let i = 0; i < 6; i++) { const x = fract(R(i, 6) + t * 0.22) * (W + 400) - 200, yy = y + 30 + R(i, 7) * 200; c.save(); c.translate(x, yy); c.rotate(t + i); rr(c, -30, -8, 60 + R(i, 8) * 40, 16, 3); fillInk(c, '#6a4a2a', 2); c.restore(); }
  c.restore();
}
function hill(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(-400, 0); c.quadraticCurveTo(-150, -320, 60, -340); c.quadraticCurveTo(260, -300, 420, 0); c.closePath(); fillInk(c, lg(c, 0, -340, 0, 0, [[0, '#5a8a4a'], [1, '#2e5a2e']]));
  for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(-250 + i * 60, -120 - Math.sin(i / 8 * Math.PI) * 180, 34, 0, 7); c.fillStyle = '#3a6a34'; c.fill(); } c.restore(); }

/* ---------- herói de pé na praia (abertura e loop) ---------- */
function shotHook(t, z) {
  const C = cam(z, HX, 735);
  bgBlur(c => { apply(c, C); beach(c, t, { sea: 560, people: 1 }); for (let i = 0; i < 9; i++) fish(c, 40 + R(i, 3) * 640, 640 + R(i, 4) * 140, 0.6, t, i); tourists(c, t, 7, 700, 0.28, 3, 'away'); beachPalms(c, t); }, 2);
  const lk = holdSeq(t, [[0, 0.7], [1.3, -0.4], [2.5, 0.8], [3.8, 0.1]]);
  figC({ hL: [-110, -190], hR: [lerp(104, 150, range(t, 2.4, 2.7)), lerp(-184, -400, range(t, 2.4, 2.7))], turn: lk, look: [lk * 1.1, -0.3], tilt: -lk * 0.06, brow: 1.1, browUp: lk > 0.3 ? 1 : 0, mouth: 'o', up: 0.6, blink: blinkAt(t, [1.9, 4.4]), sweat: 1, cape: 1.2 }, t, HX, 1294, 1.2, HERO, C);
  specks(ctx, t, 20, 0.3); vignette(ctx, 0.55);
}

/* ---------- planos ---------- */
const SHOTS = [];
const add = (a, b, fn) => SHOTS.push([a, b, fn]);
// 1. gancho: herói na areia molhada; o mar sumiu atrás dele e todos vão atrás do mar
add(0, M.data, t => shotHook(t, lerp(1, 0.86, ease(range(t, 0.4, M.data)))));
// 2. 26 de dezembro de 2004: a praia vista do mar
add(M.data, M.tai, (t, tl) => {
  const C = cam(1.02 + tl * 0.03, HX, 700);
  apply(ctx, C); ctx.fillStyle = lg(ctx, 0, 0, 0, 600, [[0, '#4aa0c8'], [1, '#c8e8e4']]); ctx.fillRect(-600, -600, W + 1200, 1300);
  glowAt(ctx, 160, 200, 260, '255,255,230', 0.6); hill(ctx, 520, 640, 0.9);
  for (let i = 0; i < 4; i++) hotel(ctx, 40 + i * 170, 660, 0.32 + (i % 2) * 0.06);
  for (let i = 0; i < 8; i++) palm(ctx, -20 + i * 100, 690, 0.4 + R(i, 3) * 0.15, t, (R(i, 4) - 0.5) * 0.5);
  ctx.fillStyle = '#e8d4a0'; ctx.fillRect(-600, 680, W + 1200, 60);
  ctx.fillStyle = lg(ctx, 0, 740, 0, H, [[0, '#48a8b8'], [1, '#1a6080']]); ctx.fillRect(-600, 740, W + 1200, H);
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 4; for (let i = 0; i < 18; i++) { const y = 760 + R(i, 4) * 500, x = fract(R(i, 5) + t * 0.03) * (W + 400) - 200; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 40, y - 8, x + 80, y); ctx.stroke(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); vignette(ctx, 0.45);
});
// 3. Tailândia, praia cheia de turistas
add(M.tai, M.antes, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 800);
  bgBlur(c => { apply(c, C); beach(c, t, { people: 1 }); umbrella(c, 120, 900, 0.8, '#e04a3a'); umbrella(c, 560, 880, 0.7, '#3a8ad8'); tourists(c, t, 6, 860, 0.36, 11, 'idle'); beachPalms(c, t); }, 2);
  for (let i = 0; i < 3; i++) { const d = i % 2 ? 1 : -1, x = fract(R(i, 7) + tl * 0.07 * d) * (W + 300) - 150; figC({ ...walkP(t + i, 7), turn: d * 0.6, look: [d * 0.8, 0], mouth: 'smile', blink: blinkAt(tl, [i + 0.5]) }, t, x, 1150 + i * 40, 0.7, civ(i + 21, { hat: i === 0 ? 'cap' : undefined }), C); }
  figC({ hL: [-150, -260], hR: [60, -420], turn: 0.2, look: [0.3, 0], mouth: 'smile', brow: -0.3, blink: blinkAt(tl, [1.2]), hold: [null, (c, x, y) => { c.beginPath(); c.arc(x, y - 30, 26, 0, 7); fillInk(c, '#7a5a2a', 2); c.strokeStyle = '#e8e0d0'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 6, y - 50); c.lineTo(x + 18, y - 84); c.stroke(); }] }, t, HX, 1300, 1.0, HERO, C);
  vignette(ctx, 0.45);
});
// 4. pouco antes: terremoto de magnitude 9 rasga o fundo do Oceano Índico
add(M.antes, M.areia, (t, tl) => {
  const hit = range(t, 12.04, 12.3), k = Math.max(0, t - 12.04), [sx, sy] = shake(t, hit > 0 ? 14 * Math.exp(-k * 1.2) : 1.5), C = cam(1.02, HX, 700, sx, sy);
  apply(ctx, C); ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#2a6a90'], [0.25, '#14405a'], [1, '#061420']]); ctx.fillRect(-600, -600, W + 1200, H + 1200);
  ctx.fillStyle = '#a8d8e8'; ctx.fillRect(-600, 300, W + 1200, 4);
  if (hit > 0) { const bh = 70 * Math.sin(Math.PI * Math.min(1, k / 2.4)); ctx.fillStyle = '#2a6a90'; ctx.beginPath(); ctx.moveTo(-600, 304); for (let x = -600; x <= W + 600; x += 20) ctx.lineTo(x, 302 - bh * Math.exp(-(((x - 380) / 220) ** 2))); ctx.lineTo(W + 600, 304); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#a8d8e8'; ctx.fillRect(-600, 300, W + 1200, 4); }
  for (let i = 0; i < 3; i++) { const kk = fract(k * 0.5 + i / 3); if (hit > 0) { ctx.strokeStyle = `rgba(200,240,255,${0.5 * (1 - kk)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(380, 780, 60 + kk * 500, 20 + kk * 160, 0, Math.PI, 0); ctx.stroke(); } }
  const up = hit > 0 ? 60 * ease(range(k, 0, 0.3)) : 0;
  ctx.beginPath(); ctx.moveTo(-600, 780); ctx.lineTo(370, 780); ctx.lineTo(340, H + 600); ctx.lineTo(-600, H + 600); ctx.closePath(); fillInk(ctx, lg(ctx, 0, 770, 0, H, [[0, '#6a5a44'], [1, '#2a2218']]), 4);
  ctx.beginPath(); ctx.moveTo(390, 780 - up); ctx.lineTo(W + 600, 780 - up * 0.4); ctx.lineTo(W + 600, H + 600); ctx.lineTo(360, H + 600); ctx.closePath(); fillInk(ctx, lg(ctx, 0, 770, 0, H, [[0, '#7a6a50'], [1, '#2a2218']]), 4);
  ctx.strokeStyle = '#ff6a3a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(380, 780); for (let i = 1; i <= 9; i++) ctx.lineTo(380 + (i % 2 ? -14 : 14), 780 + i * 56); ctx.stroke();
  if (hit > 0) glowAt(ctx, 380, 810, 200, '255,120,60', 0.5 * Math.exp(-k * 0.8));
  ctx.setTransform(1, 0, 0, 1, 0, 0); particles(ctx, t, 40, '200,230,255', { sp: -0.04, r: 2, a: 0.5 }); vignette(ctx, 0.6);
});
// 5. na areia... ninguém sentiu nada
add(M.areia, M.recua, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 800);
  bgBlur(c => { apply(c, C); beach(c, t, { people: 1 }); umbrella(c, 520, 920, 0.9, '#f0b84a'); tourists(c, t, 5, 880, 0.38, 31, 'idle'); beachPalms(c, t); }, 2);
  figC({ hL: [-150, -300], hR: [150, -300], lean: -0.05, turn: -0.1, look: [0, -0.2], blink: 1, mouth: 'smile', brow: -0.4, drop: Math.sin(t * 1.5) * 3 }, t, HX, 1290, 1.0, HERO, C);
  vignette(ctx, 0.45);
});
// 6. então a água recua: centenas de metros
add(M.recua, M.peixes, (t, tl) => {
  const rc = ease(range(tl, 0.1, 2.6)), C = cam(1.0 + tl * 0.02, HX, 700);
  apply(ctx, C); beach(ctx, t, { sea: lerp(760, 560, rc) }); ctx.setTransform(1, 0, 0, 1, 0, 0);
  vignette(ctx, 0.45);
});
// 7. peixes se debatem na areia molhada; os turistas vão olhar
add(M.peixes, M.L6, (t, tl) => {
  const C = cam(1.04 + tl * 0.03, HX, 900);
  bgBlur(c => { apply(c, C); beach(c, t, { sea: 560, people: 1 }); tourists(c, t, 6, 720, 0.3, 41, 'away'); beachPalms(c, t); }, 2.5);
  apply(ctx, C); for (let i = 0; i < 7; i++) fish(ctx, 60 + i * 95 + R(i, 3) * 30, 980 + R(i, 4) * 140, 1.3, t, i); ctx.setTransform(1, 0, 0, 1, 0, 0);
  vignette(ctx, 0.5);
});
// 8. ESCOLHA 1: A sair da praia agora / B chegar mais perto para ver
const leaveA = (c, t) => { c.fillStyle = lg(c, 0, 0, 0, H, [[0, '#4aa0c8'], [1, '#c8e8e4']]); c.fillRect(-600, -600, W + 1200, H + 1200); hill(c, HX, 800, 1.4);
  for (let i = 0; i < 6; i++) palm(c, -40 + i * 150, 1000, 0.8, t, (R(i, 3) - 0.5) * 0.4); c.fillStyle = '#c8b07a'; c.fillRect(-600, 1000, W + 1200, 600); c.fillStyle = '#8a7a5a'; c.beginPath(); c.moveTo(250, 1000); c.lineTo(430, 1000); c.lineTo(620, H + 600); c.lineTo(60, H + 600); c.fill(); };
const closerB = (c, t) => { beach(c, t, { sea: 560, people: 1 }); for (let i = 0; i < 9; i++) fish(c, 40 + R(i, 3) * 640, 640 + R(i, 4) * 140, 0.6, t, i); tourists(c, t, 8, 700, 0.3, 51, 'away'); beachPalms(c, t); };
const D1 = { L: M.L6, a: M.a1, b: M.b1, t: M.t1, rev: M.rev1, title: 'ESCOLHA 1', sub: 'O mar recuou. O que você faz?', A: ['Sair da praia', 'agora'], B: ['Chegar mais perto', 'para ver'], iconA: 'run', iconB: 'eye', ok: 'A' };
add(M.L6, M.rev1 + 1.6, t => choiceScene(t, D1, leaveA, closerB));
// 11. A! o mar recuando é o aviso: ele corre avisando todo mundo
add(M.rev1 + 1.6, M.menina, (t, tl) => {
  const C = cam(1.03, HX, 800), w = walkP(t, 11, 1.3);
  bgBlur(c => { apply(c, C); leaveA(c, t); }, 3);
  figC({ ...w, hR: [150 + Math.sin(t * 12) * 30, -560], turn: -0.3, look: [-0.5, -0.2], mouth: 'open', brow: 1.1, sweat: 1, cape: 2, lean: -0.05 }, t, HX, 1250, 1.0, HERO, C);
  vignette(ctx, 0.5);
});
// 12. uma menina de 10 anos lembrou da aula de geografia e esvaziou a praia
add(M.menina, M.corre, (t, tl) => {
  const C = cam(1.02 + tl * 0.015, HX, 800), run = range(t, 34.6, 35.4);
  bgBlur(c => { apply(c, C); beach(c, t, { sea: 560, people: 1 }); for (let i = 0; i < 7; i++) { const d = i % 2 ? 1 : -1, x = run > 0 ? R(i, 3) * W + (t - 34.6) * 260 * d : R(i, 3) * W; figure(c, x, 860 + R(i, 4) * 80, 0.36, run > 0 ? { ...walkP(t + i, 12, 1.2), turn: d * 0.7, mouth: 'open', brow: 1 } : { turn: -0.5, look: [-0.6, 0], brow: 0.6, blink: blinkAt(t, [32.5 + i * 0.3]) }, t, civ(i + 61)); } beachPalms(c, t); }, 2.5);
  const shout = 0.5 + 0.5 * Math.sin(t * 9);
  figC({ hL: [-110, -190], hR: [210, -470 + Math.sin(t * 5) * 20], turn: 0.4, look: [0.6, -0.2], mouth: shout > 0.4 ? 'open' : 'o', brow: 1.1, blink: blinkAt(tl, [1.5, 3.6]), up: 0.6 }, t, 300, 1200, 0.72, civ(4, { skin: SKINS[3], top: ['#f4a4c4', '#e07aa4', '#a84a74'], sleeve: ['#f4a4c4', '#e07aa4', '#a84a74'], hair: { c: '#c89a50', style: 'long' }, legs: ['#4a6ab8', '#34509a', '#22386a'] }), C);
  vignette(ctx, 0.5);
});
// 13. você corre; atrás de você, um ronco
add(M.corre, M.linha, (t, tl) => {
  const k = Math.max(0, t - M.ronco), [sx, sy] = shake(t, t > M.ronco ? 4 + 3 * Math.sin(k * 2) : 0), C = cam(1.0 + tl * 0.04, HX, 800, sx, sy), w = walkP(t, 11, 1.3);
  bgBlur(c => { apply(c, C); beach(c, t, { sea: 560, dim: 0.15 }); }, 3);
  const back = t > M.ronco + 0.2 ? ease(range(t, M.ronco + 0.2, M.ronco + 0.5)) : 0;
  figC({ ...w, turn: back * 0.9, look: [back, -0.2], mouth: 'open', brow: 1.2 + back * 0.2, sweat: 1, cape: 2, up: back }, t, HX, 1260 + Math.sin(t * 22) * 3, 1.0 + tl * 0.05, HERO, C);
  vignette(ctx, 0.55);
});
// 14. uma linha branca cresce no horizonte
add(M.linha, M.morro, (t, tl) => {
  const C = cam(1.2 + tl * 0.12, HX, 520);
  apply(ctx, C); beach(ctx, t, { sea: 560, line: ease(range(tl, 0, 2.2)), palms: 0, dim: 0.1 }); ctx.setTransform(1, 0, 0, 1, 0, 0);
  vignette(ctx, 0.6);
});
// 15. não dá tempo de chegar no morro
add(M.morro, M.L10, (t, tl) => {
  const C = cam(1.02, HX, 800);
  bgBlur(c => { apply(c, C); leaveA(c, t); c.fillStyle = 'rgba(10,20,30,.15)'; c.fillRect(-600, -600, W + 1200, H + 1200); }, 2);
  const lk = holdSeq(tl, [[0, -0.6], [0.7, 0.7], [1.2, -0.4]]);
  figC({ hL: [-150 + Math.sin(t * 8) * 10, -330], hR: [150, -330], turn: lk, look: [lk, -0.6], brow: 1.3, mouth: 'open', sweat: 1, up: 1, blink: blinkAt(tl, [1.0]), drop: Math.abs(Math.sin(t * 9)) * 6 }, t, HX, 1290, 1.0, HERO, C);
  vignette(ctx, 0.55);
});
// 16. ESCOLHA 2: A carro pela estrada da costa / B último andar do hotel de concreto
const roadA = (c, t) => { c.fillStyle = lg(c, 0, 0, 0, H, [[0, '#4aa0c8'], [1, '#c8e8e4']]); c.fillRect(-600, -600, W + 1200, H + 1200); c.fillStyle = '#2a7898'; c.fillRect(-600, 560, W + 1200, 200);
  for (let i = 0; i < 7; i++) palm(c, -40 + i * 120, 820, 0.6, t, 0.2); c.fillStyle = '#5a5e5a'; c.fillRect(-600, 820, W + 1200, 200); c.fillStyle = '#e8e0c8'; for (let x = -600; x < W + 600; x += 120) c.fillRect(x, 912, 60, 8);
  for (let i = 0; i < 3; i++) car(c, 120 + i * 220, 900 + (i % 2) * 70, 0.9, ['#e04a3a', '#f0f0ea', '#3a6ab8'][i], t); c.fillStyle = '#c8b07a'; c.fillRect(-600, 1020, W + 1200, 600); };
const hotelB = (c, t) => { c.fillStyle = lg(c, 0, 0, 0, H, [[0, '#4aa0c8'], [1, '#c8e8e4']]); c.fillRect(-600, -600, W + 1200, H + 1200); hotel(c, HX, 1080, 1.05); palm(c, 40, 1080, 0.9, t, 0.2); palm(c, 640, 1080, 0.8, t, -0.2); c.fillStyle = '#c8b07a'; c.fillRect(-600, 1080, W + 1200, 600); };
const D2 = { L: M.L10, a: M.a2, b: M.b2, t: M.t2, rev: M.rev2, title: 'ESCOLHA 2', sub: 'A onda está chegando. Para onde?', A: ['Carro pela', 'estrada da costa'], B: ['Último andar do', 'hotel de concreto'], iconA: 'car', iconB: 'hotel', ok: 'B' };
add(M.L10, M.rev2 + 1.6, t => choiceScene(t, D2, roadA, hotelB));
// 19. B! a estrada da costa ficou no caminho da água
add(M.rev2 + 1.6, M.andares, (t, tl) => {
  const [sx, sy] = shake(t, 4), C = cam(1.03 + tl * 0.03, HX, 800, sx, sy), fy = lerp(1100, 780, ease(range(tl, 0, 1.0)));
  apply(ctx, C); roadA(ctx, t);
  for (let i = 0; i < 3; i++) car(ctx, 120 + i * 220 + tl * 140 * (i + 1) * 0.6, Math.min(900 + (i % 2) * 70, fy + 30), 0.9, ['#e04a3a', '#f0f0ea', '#3a6ab8'][i], t, tl * (i % 2 ? 0.6 : -0.5));
  flood(ctx, t, fy); ctx.setTransform(1, 0, 0, 1, 0, 0); vignette(ctx, 0.55);
});
// 20. nos andares altos dos prédios de concreto, muita gente escapou
add(M.andares, M.onda, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 700, 0, 150), fy = lerp(1100, 900, ease(range(tl, 0, 2.0)));
  apply(ctx, C); hotelB(ctx, t);
  for (let i = 0; i < 6; i++) figure(ctx, 170 + i * 64, 410, 0.17, { hR: [150, -500 + Math.sin(t * 8 + i) * 40], turn: (R(i, 3) - 0.5), mouth: 'open', brow: 0.9, blink: blinkAt(t, [56 + i * 0.4]) }, t, civ(i + 71));
  for (let i = 0; i < 5; i++) figure(ctx, 190 + i * 74, 515, 0.17, { hL: [-150, -500 + Math.sin(t * 7 + i) * 40], turn: (R(i, 5) - 0.5), mouth: 'o', brow: 1 }, t, civ(i + 81));
  flood(ctx, t, fy); ctx.setTransform(1, 0, 0, 1, 0, 0); vignette(ctx, 0.5);
});
// 21. a onda passa por baixo dos seus pés... e você sobrevive (herói na sacada do último andar)
add(M.onda, M.stats, (t, tl) => {
  const C = cam(1.02 + tl * 0.01, HX, 760), win = t >= M.sob, k = t - M.sob;
  apply(ctx, C); ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#6a98b0'], [1, '#c8d8d0']]); ctx.fillRect(-600, -600, W + 1200, H + 1200);
  ctx.fillStyle = lg(ctx, -600, 0, W + 600, 0, [[0, '#d0ccc0'], [1, '#a8a498']]); ctx.fillRect(-600, 180, W + 1200, 1200); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeRect(-600, 180, W + 1200, 1200);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = '#3a5a66'; ctx.fillRect(-40 + i * 140, 520, 90, 300); ctx.fillRect(-40 + i * 140, 950, 90, 100); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const up = win ? ease(range(k, 0, 0.3)) : 0;
  figC({ hL: [-150, -330], hR: win ? [lerp(150, 150, up), lerp(-330, -580, up)] : [150, -330], turn: win ? 0 : 0.15, look: win ? [0, -0.1] : [0.2, 1], brow: win ? 0.1 : 1.1, mouth: win ? 'smile' : 'o', sweat: win ? 0 : 1, blink: blinkAt(tl, [1.1, 2.9]), drop: win ? -bump(k, 0, 0.35) * 26 : 0, up: win ? 0 : -0.6 }, t, HX, 900, 0.8, HERO, C);
  apply(ctx, C);
  ctx.strokeStyle = '#8a867c'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-600, 800); ctx.lineTo(W + 600, 800); for (let x = -600; x < W + 600; x += 40) { ctx.moveTo(x, 800); ctx.lineTo(x, 900); } ctx.stroke();
  rr(ctx, -620, 896, W + 1240, 28, 4); fillInk(ctx, '#bcb8ac');
  flood(ctx, t * 1.8, 1070);
  for (let i = 0; i < 10; i++) { const kk = fract(t * 1.6 + i / 10), x = R(i, 3) * W; ctx.fillStyle = `rgba(240,248,240,${0.8 * (1 - kk)})`; ctx.beginPath(); ctx.arc(x, 1060 - Math.sin(Math.PI * kk) * 70, 8 + kk * 10, 0, 7); ctx.fill(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); vignette(ctx, 0.5);
});
// 22. mais de 220 mil pessoas morreram, em 14 países
add(M.stats, M.L14, (t, tl) => {
  const C = cam(1.02 + tl * 0.02, HX, 800);
  apply(ctx, C); beach(ctx, t, { dim: 0.35, palms: 0 }); for (let i = 0; i < 5; i++) palm(ctx, 40 + i * 160, 1000, 0.7, t, 0.6 + R(i, 3) * 0.3);
  for (let i = 0; i < 14; i++) { ctx.save(); ctx.translate(R(i, 4) * W, 960 + R(i, 5) * 260); ctx.rotate(i); rr(ctx, -30, -8, 60 + R(i, 6) * 50, 16, 3); fillInk(ctx, '#5a4a32', 2); ctx.restore(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 0, W, H); vignette(ctx, 0.7);
});
// 23. CTA: congela em preto e branco (só o vermelho fica), comentário SUBIR
add(M.L14, LOOP, (t, tl) => {
  const C = cam(1.06, HX, 640);
  bgBlur(c => { apply(c, C); hotelB(c, t); }, 4);
  const point = ease(range(tl, 0.2, 0.5)) * (1 - ease(range(tl, 0.7, 1.0)));
  figC({ hL: [-104, -184], hR: [lerp(104, 170, point), lerp(-184, -470, point)], look: [0, 0.2], brow: -0.2, mouth: t > M.aman ? 'line' : 'smile', blink: blinkAt(tl, [1.3, 3.2]), tilt: 0.06 * point }, t, HX, 1480, 1.0, HERO, C);
  vignette(ctx, 0.6);
});
// 24. zoom rápido de volta ao rosto: emenda com o quadro 0
add(LOOP, DUR, (t, tl) => { const k = clamp(tl / (DUR - LOOP - 1 / 30)); shotHook(0, lerp(0.6, 1, k * k * k)); });

/* ---------- textos e efeitos por cima ---------- */
const TAGS = [
  ['26 DE DEZEMBRO · 2004', 5.25, 7.45, '#ffd23a'], ['TAILÂNDIA', 7.55, 10.1, '#7fd8ff'], ['OCEANO ÍNDICO', 10.25, 12.2, '#7fd8ff'],
  ['NINGUÉM SENTIU NADA', 15.85, 17.0], ['O MAR RECUA', 17.6, 18.4, '#7fd8ff'], ['O AVISO', 31.15, 33.0, '#ff6a6a'], ['MENINA DE 10 ANOS', 33.0, 35.3, '#ffd23a'],
  ['PRAIA ESVAZIADA', 35.4, 36.7, '#7fffa0'], ['O MORRO ESTÁ LONGE', 41.6, 43.1, '#ff6a6a'], ['ESTRADA DA COSTA', M.rev2 + 1.65, 55.2, '#ff6a6a'],
  ['HOTEL DE CONCRETO', 55.35, 58.9, '#7fd8ff'], ['VOCÊ SOBREVIVEU', 61.5, 62.35, '#7fffa0'], ['AMANHÃ: O PERIGO VEM DO ESPAÇO', M.aman + 0.05, LOOP - 0.05, '#7fd8ff'],
];
function label(c, t, t0, t1, s, y, px = 40, col = '#efe4cf') { if (t < t0 || t > t1) return; const k = Math.min(eob((t - t0) / 0.2), clamp((t1 - t) / 0.15)); c.save(); c.translate(HX, y); c.scale(k, k); fitT(c, s, 0, 0, px, col, 520); c.restore(); }

window.SCENE = {
  DUR, M, CAPS: window.CAPS,
  draw(t) { const s = SHOTS.find(([a, b]) => t >= a && t < b) || SHOTS[SHOTS.length - 1]; s[2](t, t - s[0]); ctx.setTransform(1, 0, 0, 1, 0, 0); },
  bw: t => t >= M.L14 && t < LOOP,
  nocap: t => (t >= M.a1 && t < M.rev1 + 1.4) || (t >= M.a2 && t < M.rev2 + 1.4),
  overlay(t) {
    if (t < M.data) hookQ(ctx, t, HOOK, '2004', clamp((M.data - 0.05 - t) / 0.3));
    if (t > DUR - 0.4) hookQ(ctx, t, HOOK, '2004', clamp((t - (DUR - 0.4)) / 0.3));
    for (const [s, a, b, col] of TAGS) tag(ctx, t, a, b, s, col);
    bigWord(ctx, t, 12.3, M.areia - 0.05, 'MAGNITUDE 9', { y: 420, color: '#ff6a6a', px: 100 });
    bigWord(ctx, t, 18.45, M.peixes - 0.05, 'CENTENAS DE METROS', { y: 360, color: '#fff', px: 70 });
    bigWord(ctx, t, M.stats + 0.05, M.L14 - 0.05, '+220 MIL', { y: 380, color: '#ff6a6a', px: 110 });
    label(ctx, t, M.stats + 0.25, M.L14 - 0.05, 'MORTOS', 470);
    bigWord(ctx, t, 65.2, M.L14 - 0.05, '14 PAÍSES', { y: 600, color: '#ffd23a', px: 100 });
    choice(ctx, t, D1); choice(ctx, t, D2);
    commentBox(ctx, t, M.L14 + 0.1, M.L14 + 0.5, M.aman - 0.1, 'SUBIR');
    flash(ctx, t, 12.04, 0.2, '255,255,255', 0.5); flash(ctx, t, M.L14, 0.15, '255,255,255', 0.6);
  },
};
