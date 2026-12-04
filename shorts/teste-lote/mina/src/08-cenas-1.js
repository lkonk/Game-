// BLOCO 8 — CENAS s01 a s11. Cada módulo tem:
//   tl(tl, st, s)  → tweens do GSAP no estado da cena (st), em segundos absolutos
//   draw(c, t, lt, st, s) → desenha cenário + atores (lt = tempo local da cena)
//   ui(c, t, lt, st, s)   → extras de texto/ponteiro (o texto padrão sai do 11-main)
//   sfx: [[lt, 'som']]    → efeitos sincronizados (o 10-audio sintetiza)
(() => {
  S.SHOT = {};
  const HX = 560, HY = 1300, PI = Math.PI;
  const rocks = (x, lt, front) => { // pedras caindo: posição é função do tempo (funciona com lt negativo no loop)
    for (let i = 0; i < 12; i++) { if ((i % 3 === 0) !== !!front) continue;
      const px = front ? (i % 2 ? 330 + S.R(i, 1) * 70 : 720 + S.R(i, 1) * 70) : 400 + S.R(i, 1) * 330, y = 560 + S.R(i, 2) * 520 + 520 * lt + 360 * lt * Math.abs(lt), r = front ? 30 + S.R(i, 3) * 26 : 12 + S.R(i, 3) * 18;
      if (y < 300 || y > 1400) continue; x.save(); x.translate(px, y); x.rotate(lt * (S.R(i, 4) - 0.5) * 6);
      S.rock(x, 0, 0, r, 500 + i, 0.8); S.fill(x, front ? '#3a281a' : '#6a4c34'); S.rock(x, -r * 0.2, -r * 0.3, r * 0.45, 520 + i); S.fill(x, front ? '#5a4030' : '#8a6a4c'); x.restore(); } };
  const walk = (lt, sp = 9) => { const k = Math.sin(Math.floor(lt * 12) / 12 * sp); return { fL: [k * 40, Math.max(0, k) * 30], fR: [-k * 40, Math.max(0, -k) * 30] }; };

  const s01 = (c, t, lt, st, s) => { st.dust = S.clamp(1.2 - lt * 0.25, 0.5, 1.2); st.haze = 0.12;
    return S.SET.mine(c, t, s, x => { rocks(x, lt, 0);
      const fl = S.bump(lt, 1.05, 0.45);
      const H = S.figure(x, HX, HY, 1, { look: [-0.3, -1], up: 1, brow: -0.8, mouth: fl > 0.3 ? 'open' : 'o', blink: fl > 0.5 ? 1 : 0, sq: -fl * 0.04, tilt: -0.06 + fl * 0.08, dirt: 1 }, t);
      rocks(x, lt, 1); return { x: H.lx, y: H.ly, ang: -PI / 2 - 0.5, a: 0.65, r: 650 }; }); };
  S.SHOT.s01 = { draw: s01, sfx: [[0, 'rumble'], [0.25, 'rock'], [0.8, 'rock'], [1.3, 'rock']],
    tl: (tl, st, s) => tl.fromTo(st, { shake: 26 }, { shake: 4, duration: 2.2, ease: 'power2.out', immediateRender: false }, s.t0) };
  S.SHOT.s21 = { draw: (c, t, lt, st, s) => s01(c, t, t - S.DUR, st, s), sfx: [[0, 'whoosh'], [1.7, 'rumble']],
    tl: (tl, st, s) => tl.fromTo(st, { shake: 0 }, { shake: 26, duration: 0.7, ease: 'power2.in', immediateRender: false }, S.DUR - 0.7) };

  S.SHOT.s02 = { sfx: [[0, 'rock'], [0.6, 'rumble']],
    draw: (c, t, lt, st, s) => { st.dust = 1; st.haze = 0.1; return S.SET.mine(c, t, s, x => {
      S.rockPile(x, 170, 1300, 1.35);
      for (let i = 0; i < 6; i++) { const k = S.clamp(lt / 2.2), r = 120 + i * 60 + k * 160; x.globalAlpha = 0.18 * (1 - k * 0.5); S.circ(x, 260 + i * 70 + k * 120, 1150 - i * 40, r, 3, 600 + i); S.fill(x, '#9a7a5a'); }
      x.globalAlpha = 1; const e = S.ease('power2.out')(S.clamp(lt / 1.3));
      const m1 = S.figure(x, S.lerp(1150, 830, e), 1310, 0.92, { ...walk(lt), turn: -1, look: [-1, 0], mouth: 'o' }, t + 1, S.miner(0));
      const m2 = S.figure(x, S.lerp(1300, 960, e), 1300, 0.9, { ...walk(lt + 0.2), turn: -1, look: [-1, -0.2], brow: -0.6 }, t + 2, S.miner(1));
      const H = S.figure(x, 560, HY, 1, { turn: -1, look: [-1, 0], hL: [-50, -520], brow: -0.7, mouth: 'o' }, t);
      return { x: H.lx, y: H.ly, ang: PI + 0.15, a: 0.6, r: 1100, extra: [[m1.lx, m1.ly], [m2.lx, m2.ly]] }; }); } };

  const GROUP = [[170, 1300, 4, 1], [310, 1310, 0, 0], [640, 1320, 1, 1], [980, 1310, 3, 0], [870, 1330, 5, 1]];
  S.SHOT.s03 = { sfx: [[0.3, 'heart']],
    draw: (c, t, lt, st, s) => { st.dust = 0.4; st.haze = 0.06; return S.SET.mine(c, t, s, x => {
      S.crate(x, 790, 1290, 0, 0); const ex = [], turnK = S.clamp((lt - 1.1) * 4);
      for (const [gx, gy, n, sit] of GROUP) { const toHero = gx > 470 ? -1 : 1, r = S.figure(x, gx, gy, 0.9, { sit, turn: toHero * turnK, look: [toHero * turnK, 0], mouth: 'flat', thin: 0.1 }, t + n, S.miner(n)); ex.push([r.lx, r.ly, 50]); }
      const H = S.figure(x, 470, HY, 1, { look: [0.4, 0.2], brow: -0.4, hR: [90, -260], hL: [-90, -260] }, t);
      return { x: 540, y: 900, r: 1200, ang: PI / 2 - 0.2, len: 600, a: 0.35, extra: ex.concat([[H.lx, H.ly, 70]]) }; }); } };

  S.SHOT.s04 = { sfx: [[0.2, 'creak'], [0.55, 'pop'], [0.75, 'pop'], [0.95, 'pop']],
    tl: (tl, st, s) => { tl.fromTo(st, { lid: 0 }, { lid: 1, duration: 0.5, ease: 'back.out(1.7)', immediateRender: false }, s.t0 + 0.2);
      tl.fromTo(st, { items: 0 }, { items: 1, duration: 0.8, ease: 'none', immediateRender: false }, s.t0 + 0.45); },
    draw: (c, t, lt, st, s) => { st.dust = 0.3; return S.SET.mine(c, t, s, x => {
      const H = S.figure(x, 520, HY, 1, { turn: 1, look: [1, 0.7], brow: -0.3, hR: [190, -300] }, t);
      S.crate(x, 770, 1290, st.lid || 0, st.items || 0);
      return { x: H.lx, y: H.ly, ang: 0.55, a: 0.6, r: 800 }; }); },
    ui: (c, t, lt) => { const [ax, ay] = S.toScreen(700, 1150); S.pointer(c, ax, ay, ax + 40, Math.min(1250, ay + 230), 'atum, leite, bolacha', S.clamp((lt - 1.1) * 4)); } };

  S.SHOT.s05 = { sfx: [[0.6, 'tick'], [1.1, 'tick'], [1.6, 'tick'], [2.1, 'tick'], [2.5, 'tick']],
    draw: (c, t, lt, st, s) => { st.dust = 0.3; st.dark = 0.72; return S.SET.mine(c, t, s, x => {
      const H = S.figure(x, HX, HY, 1, { look: [0.5, -0.4], brow: -0.3, hR: [40, -400], tilt: 0.05, thin: 0.1 }, t);
      S.crate(x, 830, 1340, 1, 1); return { x: H.lx, y: H.ly, ang: 0.3, a: 0.5, r: 800 }; }); } };

  const spoon = (c, hx, hy) => { c.strokeStyle = '#c8ccd2'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx + 8, hy + 10); c.lineTo(hx - 40, hy - 70); c.stroke();
    c.beginPath(); c.ellipse(hx - 50, hy - 88, 22, 30, -0.5, 0, 6.283); S.fill(c, '#dfe2e6'); S.circ(c, hx - 50, hy - 92, 11, 1, 700, 7); S.fill(c, '#c88a6a'); };
  S.SHOT.s06 = { sfx: [[0.1, 'pop'], [1.2, 'heart']],
    draw: (c, t, lt, st, s) => { st.dust = 0.25; return S.SET.mine(c, t, s, x => {
      const H = S.figure(x, HX, HY, 1, { look: [1, 0.1], brow: -0.55, mouth: 'sad', thin: 0.2, hR: [150, -420], hold: [null, spoon], blink: S.bump(lt, 1.4, 0.2) }, t);
      return { x: H.lx, y: H.ly, ang: 0.1, a: 0.55, r: 650 }; }); },
    ui: (c, t, lt, st, s) => { const [ax, ay] = S.toScreen(660, 790); S.pointer(c, ax, ay, ax + 120, ay + 260, '1 dose', S.clamp((lt - 0.8) * 4));
      if (s.pick) S.stamp(c, '✓ ESCOLHA A', 720, S.clamp((lt - 0.3) * 4), 1, '#2f5fb0', 54); } };

  S.SHOT.s07 = { sfx: [[0.2, 'heart'], [1.0, 'flicker'], [1.9, 'whoosh']],
    draw: (c, t, lt, st, s) => { st.dust = 0.2; st.dark = 0.84; return S.SET.mine(c, t, s, x => {
      const wipe = S.clamp((lt - 1.2) * 3) * (1 - S.clamp((lt - 1.8) * 3));
      const H = S.figure(x, 480, HY, 1, { sit: 1, sweat: 1, dirt: 1, thin: 0.3, look: [0.2, 0.4], brow: -0.6, mouth: 'sad', hR: [S.lerp(110, 50, wipe), S.lerp(-170, -410, wipe)] }, t);
      const fl = lt > 0.9 && lt < 1.5 ? (S.R(Math.floor(t * 14)) > 0.45 ? 1 : 0.15) : 1, flare = S.clamp((lt - 1.85) / 0.35);
      S.glow(x, H.lx, H.ly, 60 + flare * 500, '255,220,170', flare * 1.4);
      return { x: H.lx, y: H.ly, ang: 0.4, a: 0.5 * fl, r: 520 * (0.6 + 0.4 * fl) }; }); } };

  S.SHOT.s08 = { sfx: [[0, 'whoosh'], [0.2, 'fire']],
    draw: (c, t, lt, st, s) => S.SET.surface(c, t, s, x => {
      const fam = [[230, 1450, 0.75], [520, 1460, 0.8], [600, 1330, 0.6], [140, 1340, 0.6], [470, 1320, 0.55]];
      fam.forEach(([fx, fy, sc], i) => S.sil(x, fx, fy, sc, t, i, '#120e1a'));
      S.glow(x, 380, 1370, 400 * (1 - S.clamp(lt / 0.5)), '255,220,170', 1.2 * (1 - S.clamp(lt / 0.5))); }) };

  S.SHOT.s09 = { sfx: [[0.1, 'drill'], [1.3, 'buzz'], [1.9, 'buzz']],
    tl: (tl, st, s) => { tl.fromTo(st, { d1: 0 }, { d1: 1, duration: 1.4, ease: 'power1.in', immediateRender: false }, s.t0);
      tl.fromTo(st, { d2: 0 }, { d2: 1, duration: 1.5, ease: 'power1.in', immediateRender: false }, s.t0 + 0.4); },
    draw: (c, t, lt, st, s) => S.SET.section(c, t, s, x => {
      S.ruler(x, 170, 260, 1725, 1);
      const e1 = S.bore(x, 430, 260, 300, 1520, st.d1 || 0, 10, '#e8e8f0', -160), e2 = S.bore(x, 760, 260, 940, 1660, st.d2 || 0, 10, '#e8e8f0', 160);
      for (const [e, k] of [[e1, st.d1], [e2, st.d2]]) if (e && k >= 1) { x.strokeStyle = '#e8402a'; x.lineWidth = 12; x.beginPath(); x.moveTo(e[0] - 30, e[1] - 30); x.lineTo(e[0] + 30, e[1] + 30); x.moveTo(e[0] + 30, e[1] - 30); x.lineTo(e[0] - 30, e[1] + 30); x.stroke(); } }),
    ui: (c, t, lt) => { const [ax, ay] = S.toScreen(645, 1725); S.pointer(c, ax, ay, Math.min(820, ax + 160), ay - 200, 'abrigo · 700 m', S.clamp((lt - 1.2) * 4)); } };

  S.SHOT.s10 = { sfx: [[0.4, 'scratch'], [0.75, 'scratch'], [1.6, 'heart']],
    draw: (c, t, lt, st, s) => { st.dust = 0.2; st.dark = 0.86; return S.SET.mine(c, t, s, x => {
      const k = S.clamp((lt - 0.4) / 0.6); S.tally(x, 230, 960, 10, k);
      const scr = Math.sin(Math.floor(lt * 12) * 2) * 10 * (k < 1 ? 1 : 0);
      const H = S.figure(x, 560, HY, 1, { sit: 1, thin: 0.6, stubble: 1, dirt: 1, turn: -0.6, look: [-1, -0.2], brow: -0.4, mouth: 'flat', hL: [-120, -290 + scr] }, t);
      return { x: H.lx, y: H.ly, ang: PI + 0.25, a: 0.3, r: 560 }; }); } };

  S.SHOT.s11 = { sfx: [[0.3, 'knock'], [0.9, 'knock'], [1.5, 'knock']],
    tl: (tl, st, s) => { for (const k of s.knocks) tl.fromTo(st, { shake: 22 }, { shake: 0, duration: 0.4, ease: 'power3.out', immediateRender: false }, s.t0 + k); },
    draw: (c, t, lt, st, s) => { st.dust = 0.6; st.dark = 0.8; return S.SET.mine(c, t, s, x => {
      for (const k of s.knocks) { const d = lt - k; if (d < 0 || d > 1.2) continue; for (let i = 0; i < 7; i++) { x.globalAlpha = 0.5 * (1 - d / 1.2); S.circ(x, 560 + (S.R(i, k * 10) - 0.5) * 300, 420 + d * 300 * (0.5 + S.R(i, 3)), 10 + d * 40, 2, 800 + i); S.fill(x, '#a08060'); } }
      x.globalAlpha = 1; const up = S.clamp(lt / 0.5);
      const H = S.figure(x, HX, HY, 1, { up, look: [0, -up], mouth: 'o', brow: -0.7, thin: 0.6, stubble: 1, dirt: 1 }, t);
      return { x: H.lx, y: H.ly, ang: -PI / 2 + 0.05, a: 0.6, r: 700 }; }); },
    ui: (c, t, lt, st, s) => { const n = s.knocks.filter(k => lt >= k).length; if (!n) return;
      const k = S.clamp((lt - s.knocks[n - 1]) * 6); S.card(c, Array(n).fill('*TUC…*').join(' '), 450, 1, S.lerp(1.3, 1, k), 110); } };
})();
