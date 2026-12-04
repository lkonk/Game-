// BLOCO 9 — CENAS s12 a s20 (s21 = loop, está no bloco 8 porque reaproveita o s01).
(() => {
  const HX = 560, HY = 1300, PI = Math.PI;
  const DRILL = [600, 420]; // ponto onde a broca fura o teto

  S.SHOT.s12 = { sfx: [[0, 'drill'], [0.7, 'rock'], [1.0, 'tick'], [1.5, 'tick'], [2.0, 'tick'], [2.5, 'tick']],
    tl: (tl, st, s) => { tl.fromTo(st, { drill: 0 }, { drill: 1, duration: 1.1, ease: 'power2.out', immediateRender: false }, s.t0);
      tl.fromTo(st, { shake: 12 }, { shake: 2, duration: 1.2, ease: 'power1.out', immediateRender: false }, s.t0); },
    draw: (c, t, lt, st, s) => { st.dust = 0.8; st.dark = 0.76; return S.SET.mine(c, t, s, x => {
      const k = st.drill || 0; S.drillBit(x, DRILL[0], DRILL[1], 40 + 280 * k, t);
      for (let i = 0; i < 6; i++) { const d = (lt * 1.3 + S.R(i, 9)) % 1.2; S.rock(x, DRILL[0] + (S.R(i, 8) - 0.5) * 160, DRILL[1] + d * 700, 8 + S.R(i, 7) * 10, 900 + i); S.fill(x, '#6a4c34'); }
      const m = S.figure(x, 800, 1310, 0.9, { up: 1, look: [-0.6, -1], mouth: 'open', thin: 0.6, stubble: 1, hL: [-90, -560] }, t + 3, S.miner(2));
      const H = S.figure(x, HX, HY, 1, { up: 1, look: [0.3, -1], mouth: 'open', brow: -0.5, thin: 0.6, stubble: 1, dirt: 1, hR: [70, -600], drop: -14 }, t);
      return { x: H.lx, y: H.ly, ang: -PI / 2 + 0.2, a: 0.65, r: 800, extra: [[m.lx, m.ly]] }; }); } };

  const paper = (c, x, y, k) => { if (k <= 0) return; c.save(); c.translate(x, y); c.rotate(0.15); c.scale(k, k); S.blob(c, [[-34, -46], [34, -48], [36, 44], [-36, 46]], 1, 950); S.fill(c, '#f6f0e0');
    c.fillStyle = '#c0201a'; for (let i = 0; i < 4; i++) c.fillRect(-24, -30 + i * 16, 40 - (i % 2) * 12, 5); c.fillStyle = 'rgba(200,190,150,.9)'; c.fillRect(-40, -54, 80, 16); c.restore(); };
  S.SHOT.s13 = { sfx: [[0.5, 'metal'], [1.0, 'metal'], [1.5, 'metal'], [0.25, 'paper']],
    tl: (tl, st, s) => { for (const k of [0.5, 1.0, 1.5]) tl.fromTo(st, { shake: 9 }, { shake: 0, duration: 0.3, immediateRender: false }, s.t0 + k); },
    draw: (c, t, lt, st, s) => { st.dust = 0.5; st.dark = 0.74; return S.SET.mine(c, t, s, x => {
      const tip = DRILL[1] + 320; S.drillBit(x, DRILL[0], DRILL[1], 320, 0);
      paper(x, DRILL[0] - 4, tip - 150, S.ease('back.out(2)')(S.clamp((lt - 0.2) / 0.4)));
      const hit = [0.5, 1.0, 1.5].reduce((m, k) => Math.max(m, S.bump(lt, k - 0.12, 0.3)), 0);
      const m = S.figure(x, 780, 1310, 0.95, { up: 1, look: [-1, -1], brow: 0.8, mouth: 'grin', thin: 0.6, stubble: 1, hL: [S.lerp(-150, -200, hit), S.lerp(-520, -600, hit)],
        hold: [(cc, hx, hy) => { cc.strokeStyle = '#8a8a92'; cc.lineWidth = 16; cc.lineCap = 'round'; cc.beginPath(); cc.moveTo(hx, hy); cc.lineTo(hx - 70, hy - 60); cc.stroke(); }, null] }, t + 4, S.miner(3));
      for (const k of [0.5, 1.0, 1.5]) { const b = S.bump(lt, k, 0.25); if (b > 0) for (let i = 0; i < 6; i++) S.glow(x, DRILL[0] + 20 + (S.R(i, k * 7) - 0.5) * 120 * b, tip - 220 - S.R(i, 2) * 80 * b, 16, '255,220,120', b); }
      const H = S.figure(x, HX, HY, 1, { up: 1, look: [0.2, -1], mouth: 'open', brow: -0.3, thin: 0.6, stubble: 1, dirt: 1, hR: [50, -620], hL: [-20, -600], drop: -18 }, t);
      return { x: H.lx, y: H.ly, ang: -PI / 2 + 0.1, a: 0.6, r: 760, extra: [[m.lx, m.ly]] }; }); },
    ui: (c, t, lt, st, s) => { if (s.pick) S.stamp(c, '✓ A + B', 1240, S.clamp((lt - 0.3) * 4), 1, '#2f5fb0', 54); } };

  S.SHOT.s14 = { sfx: [[0, 'whoosh'], [0.25, 'paper']],
    tl: (tl, st, s) => tl.fromTo(st, { unf: 0 }, { unf: 1, duration: 0.5, ease: 'back.out(1.5)', immediateRender: false }, s.t0 + 0.2),
    draw: (c, t, lt, st, s) => S.SET.surface(c, t, s, x => { [[300, 1460, 0.9], [760, 1470, 0.95], [560, 1360, 0.7]].forEach(([fx, fy, sc], i) => S.sil(x, fx, fy, sc, t, i + 5, '#1e1a2a')); }),
    ui: (c, t, lt, st) => { S.note(c, 540, 900, 1, S.clamp(lt * 5), st.unf || 0); S.sub(c, '"Estamos bem no refúgio, os 33."', 1150, S.clamp((lt - 0.8) * 4)); } };

  S.SHOT.s15 = { sfx: [[0, 'cheer']],
    draw: (c, t, lt, st, s) => S.SET.surface(c, t, s, x => {
      for (let i = 0; i < 13; i++) S.sil(x, -100 + i * 100 + S.R(i, 3) * 40, 1440 + (i % 2) * 40, 0.75 + S.R(i, 4) * 0.2, t, i, i % 3 ? '#1e1a2a' : '#2a2236', 1);
      for (let i = 0; i < 16; i++) { const y = ((S.R(i, 5) * 900 + lt * 260 * (0.5 + S.R(i, 6))) % 900) + 500; S.glow(x, S.R(i, 7) * 1080, y, 18, ['255,210,90', '255,120,90', '140,200,255'][i % 3], 0.9); } }) };

  S.SHOT.s16 = { sfx: [[0, 'drill'], [0.5, 'buzz']],
    tl: (tl, st, s) => tl.fromTo(st, { res: 0 }, { res: 1, duration: 2.1, ease: 'power1.inOut', immediateRender: false }, s.t0),
    draw: (c, t, lt, st, s) => S.SET.section(c, t, s, x => { S.ruler(x, 170, 260, 1725, 1);
      S.bore(x, 600, 260, 640, 1690, 1, 6, 'rgba(232,232,240,.6)');
      S.bore(x, 700, 260, 660, 1690, st.res || 0, 34, '#d8d4c8'); }),
    ui: (c, t, lt) => S.card(c, '*+52 DIAS*', 640, S.clamp((lt - 0.5) * 4), S.lerp(1.8, 1, S.ease('back.out(2)')(S.clamp((lt - 0.5) * 3))), 170) };

  S.SHOT.s17 = { sfx: [[0, 'whoosh'], [0.1, 'winch']],
    tl: (tl, st, s) => tl.fromTo(st, { depth: 0 }, { depth: -2600, duration: 2.2, ease: 'power1.inOut', immediateRender: false }, s.t0),
    draw: (c, t, lt, st, s) => { st.top = 0.25; return S.SET.shaft(c, t, s, x => S.capsule(x, 540, 1000 + Math.sin(t * 9) * 4, 1)); },
    ui: (c, t, lt) => { const [ax, ay] = S.toScreen(640, 1000); S.pointer(c, ax, ay, Math.min(840, ax + 120), ay + 200, 'cabe 1 pessoa', S.clamp((lt - 0.9) * 4)); } };

  S.SHOT.s18 = { sfx: [[0, 'winch'], [1.0, 'heart']],
    tl: (tl, st, s) => { tl.fromTo(st, { depth: 0 }, { depth: 2400, duration: 2.2, ease: 'none', immediateRender: false }, s.t0);
      tl.fromTo(st, { top: 0.3 }, { top: 2.4, duration: 2.2, ease: 'power3.in', immediateRender: false }, s.t0); },
    draw: (c, t, lt, st, s) => S.SET.shaft(c, t, s, x => S.capsule(x, 540, 960, 1, cc => {
      const sm = S.clamp((lt - 1.0) * 2), H = S.figure(cc, 540 - 540, 820 - 960 + 260, 0.55, { look: [0, -1], up: 1, brow: -0.6 + sm * 0.6, mouth: sm > 0.5 ? 'smile' : 'flat', thin: 0.6, stubble: 1, dirt: 1, noShadow: 1 }, t);
      S.glow(cc, H.lx, H.ly, 30, '255,240,200', 0.8); })),
    ui: (c, t, lt) => { const w = S.clamp((lt - 1.75) / 0.45); if (w > 0) { c.fillStyle = `rgba(255,248,230,${w})`; c.fillRect(0, 0, S.W, S.H); } } };

  S.SHOT.s19 = { sfx: [[0, 'cheer'], [0.2, 'tick'], [0.6, 'tick'], [1.0, 'tick'], [1.35, 'ding']],
    tl: (tl, st, s) => tl.fromTo(st, { n: 1 }, { n: 33, duration: 1.3, ease: 'power2.in', snap: { n: 1 }, immediateRender: false }, s.t0 + 0.1),
    draw: (c, t, lt, st, s) => S.SET.surface(c, t, s, x => {
      for (let i = 0; i < 11; i++) S.sil(x, -80 + i * 115, 1420 + (i % 2) * 30, 0.7, t, i, '#3a2e3a', 1);
      S.capsule(x, 820, 1150, 0.55);
      S.figure(x, 520, 1330, 1, { hL: [-130, -640], hR: [130, -640], mouth: 'grin', brow: -0.2, thin: 0.6, stubble: 1, dirt: 1, sq: S.bump(lt % 0.7, 0, 0.35) * 0.05 }, t); }),
    ui: (c, t, lt, st) => { S.stamp(c, `${Math.round(st.n || 1)} DE 33`, 450, S.clamp(lt * 6), 1, '#2f7a3a', 130);
      const w = 1 - S.clamp(lt / 0.35); if (w > 0) { c.fillStyle = `rgba(255,248,230,${w})`; c.fillRect(0, 0, S.W, S.H); } } };

  S.SHOT.s20 = { sfx: [[0.8, 'type'], [1.05, 'type'], [1.3, 'type'], [1.9, 'send']],
    draw: (c, t, lt, st, s) => S.SET.surface(c, t, s, x => {
      for (let i = 0; i < 9; i++) S.sil(x, -80 + i * 150, 1430, 0.7, t, i, '#5a4652', 0);
      const look = lt < 1.9 ? [0.6, 0.5] : [0, 0];
      S.figure(x, 640, HY, 1, { look, brow: lt < 1.9 ? -0.2 : 0.5, mouth: lt < 1.9 ? 'flat' : 'smile', thin: 0.6, stubble: 1, tilt: lt < 1.9 ? 0.06 : -0.04, hR: [80, -230], hL: [-60, -230] }, t); }),
    ui: (c, t, lt, st, s) => { const n = [0.8, 1.05, 1.3].filter(k => lt >= k).length; S.comment(c, s.cta.slice(0, n), S.clamp((lt - 0.3) * 3), lt - 1.9 + 0.3, t); } };
})();
