// Módulo 4 · direção das 15 cenas (câmera, elenco, luz) e render. Estilo: blocos 3D + traço HQ.
import { THREE, scene, camera, renderer, composer, bokeh, bloom, grade, V, ease, lerpV, drawPerson, face, people } from '../hib2/lib.js';
import { buildTown } from '../curto-05v6/sets1.js';
import { buildBasement, buildOffice, buildLocker, buildSection, buildRoof, buildDrain, buildPlaque } from './sets.js';
import { makeCast } from './chars.js';
import { DUR, CUTS, LEG, NARRACAO } from './timeline.js';

const town = buildTown(), porao = buildBasement(), office = buildOffice(), locker = buildLocker(), corte = buildSection(), roof = buildRoof();
const drain = buildDrain(town.g), plaque = buildPlaque(town.g, 5.4, 8.2, -0.25);
const SETS = { town: town.g, porao: porao.g, office: office.g, locker: locker.g, corte: corte.g, roof: roof.g };
const K = makeCast(), [AL, VA, BO] = K.three;

// explosão: bola de fogo + onda
const boomM = (c) => new THREE.SpriteMaterial({ map: THREE.ImageUtils ? null : null, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const boom = new THREE.Sprite(boomM('#ffd890')); boom.visible = false; scene.add(boom);
import { glowTex } from '../hib2/lib.js'; boom.material.map = glowTex;

const place = (p, x, y, z, P = {}) => { p.m.position.set(x, y, z); p.m.visible = true; p.P = P; };
const aim = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
const kk = (t, a, b) => ease((t - a) / (b - a));
const hand = (t, a = 0.01) => V(Math.sin(t * 1.7) * a, Math.sin(t * 2.3 + 1) * a, 0);
const shake = (t, t0, amp, dec = 3) => { const e = t - t0; if (e < 0) return V(0, 0, 0); const s = Math.exp(-e * dec) * amp; return V(Math.sin(t * 47) * s, Math.cos(t * 39) * s, Math.sin(t * 31) * s * 0.5); };
const blinkAt = (t, b) => Math.max(0, 1 - Math.abs(t - b) / 0.08);
const walkP = (t, sp = 5, amp = 0.7) => window.walkP(t, sp, amp);
const hd = (p, h = 1.5) => p.m.position.clone().add(V(0, h, 0));

/* ---------- luz por cenário ---------- */
const L = {
  porao: { env: 0.12, bg: '#0a1311', fog: ['#0b1613', 5, 26], exp: 1.6, bloom: [0.55, 0.72], warm: 0.5 },
  night: { env: 0.05, bg: '#0a1424', fog: ['#0e1a2a', 40, 220], exp: 1.15, bloom: [0.5, 0.75], warm: 0.8 },
  day: { bg: '#bcd6e8', fog: ['#d8dcd0', 40, 160], exp: 1.0, bloom: [0.35, 0.85], warm: 1 },
  dawn: { env: 0.2, bg: '#b4c4d4', fog: ['#b8c4cc', 30, 150], exp: 1.0, bloom: [0.4, 0.82], warm: 0.5 },
  gold: { env: 0.3, bg: '#f0d4a0', fog: ['#ecd0a0', 30, 170], exp: 1.05, bloom: [0.5, 0.78], warm: 1 },
  office: { env: 0.25, bg: '#243228', exp: 1.05, bloom: [0.3, 0.9], warm: 0.6 },
  locker: { env: 0.3, bg: '#9aa8a4', exp: 1.0, bloom: [0.3, 0.9], warm: 0.6 },
  corte: { env: 0.2, bg: '#2a1a1c', exp: 1.1, bloom: [0.85, 0.55], warm: 1 },
  roof: { env: 0.18, bg: '#1c1016', fog: ['#2c1a1c', 40, 300], exp: 1.35, bloom: [0.7, 0.7], warm: 1 },
};

/* ---------- planos ---------- */
const S = [];
const shot = (i, set, light, fn) => S.push({ a: CUTS[i - 1], b: CUTS[i], set, light, fn });
const SUITS = [AL, VA, BO];
// elenco no porão: caminhada em fila, lanternas na frente; z avança com o tempo
const wade = (t, z0, sp, o = {}) => { const ts = t - (o.t0 ?? 0), pos = [[0.1, 0], [-0.4, 1.3], [0.45, 2.6]];
  return SUITS.map((p, i) => { const x = pos[i][0], z = z0 - sp * ts + pos[i][1]; place(p, x, 0, z, { yaw: Math.PI + (i - 1) * 0.04, ...walkP(t * 1.3 + i * 0.8, 4.2, 0.55), look: [0.2, -0.05], brow: 0.45, ...(o.P || {}) }); return { x, z }; }); };
const torches = (ps, ks = [1, 1, 1], tgt = null) => ps.map(({ x, z }, i) => ({ on: ks[i] > 0, k: ks[i], p: V(x + 0.2, 1.18, z - 0.25), d: tgt ? tgt(i, x, z) : V(0.0, -0.08, -1) }));
const bsm = (ts) => ({ level: 0.5, valve: 0, torches: [], ts });

// 1 · porão: close lateral de Alexei
shot(1, 'porao', 'porao', (t, k) => { const ps = wade(t, -2.4, 0.5); return { pos: V(0.95, 1.35, ps[0].z - 2.7 + 0.4 * k), look: V(0.1, 1.3, ps[0].z + 0.5), fov: 40, focus: V(0.1, 1.5, ps[0].z), ap: 0.012, bs: { torches: torches(ps) }, roll: 0.02 }; });
// 2 · detalhe da lanterna na água (3,7–5,0) e explosão do reator (5,0–7,5)
shot(2, 'porao', 'porao', (t, k) => {
  if (t < 5.0) { const ps = wade(t, -2.4, 0.5); return { pos: V(0.8, 0.6, ps[0].z - 2.0), look: V(0.1, 0.8, ps[0].z + 0.2), fov: 46, focus: V(0.15, 0.6, ps[0].z - 0.8), ap: 0.01, bs: { torches: torches(ps, [1, 1, 1], () => V(0, -0.35, -1)) } }; }
  const e = t - 5.0; return { set: 'town', light: 'night', pos: lerpV([14, 9, -55], [11, 10.5, -72], e / 2.5).add(shake(t, 5.0, 0.5, 2.2)), look: V(30, 24, -150), fov: 40, focus: 100, ap: 0.0006, night: true, boom: e, roll: -0.02 }; });
// 3 · cidade vista de cima, brilho do reator
shot(3, 'town', 'night', (t, k) => ({ pos: lerpV([10, 26, 36], [5, 21, 26], k), look: lerpV([20, 16, -150], [26, 20, -150], k), fov: 42, focus: 60, ap: 0.0008, night: true, roll: -0.03 }));
// 4 · bombeiros no telhado
shot(4, 'roof', 'roof', (t, k) => { const e = t - CUTS[3], sp = [[0.4, -6.7, 0.1], [-1.6, -7.1, -0.1], [2.8, -4.8, 0.3], [-3.6, -5.4, -0.2]];
  K.fire.forEach((p, i) => place(p, sp[i][0], 0, sp[i][1], { yaw: Math.PI + sp[i][2], hR: [70, -300 + Math.sin(t * 9 + i) * 14], hL: [-50, -310 - Math.sin(t * 8 + i) * 14], brow: 0.7, look: [0, 0.1], lean: Math.sin(t * 11 + i) * 0.03 }));
  return { pos: lerpV([2.6, 1.6, 0.8], [2.0, 1.55, -1.2], k), look: V(-0.2, 1.8, -9), fov: 38, focus: V(0.4, 1.6, -6.7), ap: 0.006, roll: 0.025 }; });
// 5 · Pripyat de dia: tudo normal, 36 horas depois da explosão
shot(5, 'town', 'day', (t, k) => { const sp = [[-0.4, 6.4], [0.6, 8.6], [1.8, 5.6], [2.6, 9.6], [3.8, 7.0], [-1.6, 9.0], [4.6, 11.0], [-2.4, 6.0]];
  K.civs.forEach((p, i) => { const w = Math.sin(t * 0.8 + i) * 0.3; place(p, sp[i][0] + w, 0, sp[i][1] + Math.cos(t * 0.7 + i) * 0.25, { yaw: i % 2 ? 0.9 : -0.7 + i * 0.1, ...walkP(t * 1.1 + i, 4.5, 0.4), mouth: i % 3 === 0 ? 'smile' : 'line', look: [0.2, 0] }); });
  K.kids.forEach((p, i) => place(p, 0.2 + i * 0.9, 0, 11.6 - ((t * 0.9 + i * 0.4) % 1.2), { yaw: Math.PI * 0.9, ...walkP(t * 2.2 + i, 6, 0.8), mouth: 'smile' }));
  return { pos: lerpV([5.2, 1.5, 17], [3.6, 1.45, 14.6], k), look: V(2.6, 1.55, 5), fov: 40, focus: 7, ap: 0.003 }; });
// 6 · corte do reator: o núcleo derretido desce
shot(6, 'corte', 'corte', (t, k) => ({ pos: lerpV([3.4, 3.6, 13.5], [1.6, 3.3, 11.5], k), look: V(0, 2.6, 0), fov: 40, focus: 13, ap: 0.002, cs: { k: 0.05 + 0.5 * k }, roll: 0.02 }));
// 7 · o brilho quase encosta na água
shot(7, 'corte', 'corte', (t, k) => ({ pos: lerpV([-2.6, 2.0, 9.0], [-1.2, 1.6, 7.4], k), look: V(0, 1.45, 0), fov: 40, focus: 8, ap: 0.004, cs: { k: 0.55 + 0.45 * k }, roll: -0.025 }));
// 8 · cientistas em volta da planta
shot(8, 'office', 'office', (t, k) => { const sp = [[-1.0, -0.2, 1.57], [-0.1, -1.05, 0.2], [0.9, -1.0, -0.15], [1.3, 0.8, -2.4]];
  K.sci.forEach((p, i) => place(p, sp[i][0], 0, sp[i][1], { yaw: aim(sp[i][0], sp[i][1], 0.1, 0.05), look: [0, -0.4], brow: 0.5, mouth: i % 2 ? 'o' : 'line', hR: i % 2 ? [90, -270 - Math.sin(t * 3 + i) * 20] : null, blink: blinkAt(t, 27 + i) }));
  return { pos: lerpV([-2.6, 1.75, 3.4], [-1.5, 1.65, 2.5], k), look: V(0.5, 1.2, -0.2), fov: 40, focus: V(0.1, 1.2, 0), ap: 0.006, roll: 0.02 }; });
// 9 · válvula submersa (0–1,4 s) e os três dão um passo à frente
shot(9, 'porao', 'porao', (t, k) => { const e = t - CUTS[8];
  if (e < 1.4) { const ps = [{ x: 0.1, z: -7.4 }]; return { pos: lerpV([0.9, 1.0, -7.2], [0.5, 0.85, -7.7], e / 1.4), look: V(0.1, 0.62, -9.9), fov: 38, focus: V(0.1, 0.62, -9.9), ap: 0.01, bs: { valve: 0, torches: [{ on: true, k: 1, p: V(0.7, 1.2, -6.8), d: V(-0.2, -0.12, -1) }] }, roll: 0.03 }; }
  const s = ease((e - 1.4) / 1.0); K.work.forEach((p, i) => place(p, -0.9 + i * 0.9, 0, 0.1 + s * 0.55 * (i === 1 ? 1.2 : 1), { yaw: 0 + (i - 1) * -0.05, look: [0, 0], brow: 0.5, mouth: 'line', blink: blinkAt(t, 32.2 + i) }));
  return { set: 'office', light: 'office', pos: lerpV([0.2, 1.55, 4.0], [0.2, 1.5, 3.1], (e - 1.4) / 2.3), look: V(0, 1.2, 0), fov: 38, focus: V(0, 1.3, 0.4), ap: 0.006 }; });
// 10 · vestiário: zíper e respirador
shot(10, 'locker', 'locker', (t, k) => { const off = t < 36.1;
  [[0, -2.3, 0.0], [-0.62, -2.25, -0.2], [0.62, -2.3, 0.2]].forEach(([x, z, y], i) => place(SUITS[i], x, 0, z, { yaw: y, look: [0, -0.1], brow: 0.5, maskOff: off, mouth: 'line', hR: [18 + Math.sin(t * 6) * 6, -330 + (off ? 0 : 20)], hL: [-18, -330], blink: blinkAt(t, 35.0 + i) }));
  return { pos: lerpV([0.3, 1.55, 2.3], [0.15, 1.5, 1.7], k), look: V(0, 1.2, -2.3), fov: 46, focus: V(0, 1.45, -2.3), ap: 0.008, roll: -0.02 }; });
// 11 · travelling na água, câmera baixa de frente
shot(11, 'porao', 'porao', (t, k) => { const ts = t - CUTS[10], z = -3.4 - 0.55 * ts, ps = wade(t, -3.4, 0.55, { t0: CUTS[10], P: { look: [0, -0.1] } });
  return { pos: V(0.1, 0.85, z - 2.9), look: V(0.05, 1.15, z + 1.0), fov: 40, focus: V(0.1, 1.2, z), ap: 0.01, bs: { fill: 3, torches: torches(ps, [1, 1, 1], (i, x, zz) => V(0.15, -0.05, -1)) }, roll: 0.03 * Math.sin(t * 0.8) }; });
// 12 · a lanterna de Alexei falha
shot(12, 'porao', 'porao', (t, k) => { const ts = t - CUTS[11], z = -5.6 - 0.35 * ts; const ps = wade(t, -5.6, 0.35, { t0: CUTS[11], P: { look: [0, 0] } });
  const fl = ts < 1.0 ? 1 : ts < 1.9 ? (Math.sin(t * 40) > 0 ? 1 : 0.1) : 0, A = ps[0];
  return { pos: V(0.55, 1.55, A.z + 1.35), look: V(0.1, 1.5, A.z), fov: 34, focus: V(0.1, 1.5, A.z), ap: 0.01, bs: { fill: 1.5, torches: [{ on: fl > 0, k: fl, p: V(A.x + 0.2, 1.18, A.z - 0.25), d: V(0, -0.05, -1) }, { on: true, k: 0.9, p: V(0.9, 1.3, A.z + 1.0), d: V(-0.45, 0.05, -0.55) }, null] }, roll: -0.03 }; });
// 13 · a válvula gira e a água começa a baixar
shot(13, 'porao', 'porao', (t, k) => { const ts = t - CUTS[12], A = { x: 0.15, z: -9.1 };
  place(AL, A.x, 0, A.z, { yaw: Math.PI, hR: [48, -270], hL: [-48, -270], look: [0, -0.4], brow: 0.8, lean: Math.sin(t * 4) * 0.02 });
  place(VA, -0.8, 0, A.z + 0.9, { yaw: Math.PI, look: [0.1, -0.2], brow: 0.5, ...walkP(0, 1, 0) }); place(BO, -1.25, 0, A.z + 1.6, { yaw: Math.PI, look: [-0.1, -0.2], brow: 0.5 });
  return { pos: lerpV([1.6, 1.45, -4.4], [1.4, 1.3, -5.3], k), look: V(0.0, 1.0, -9.6), fov: 42, focus: V(0.1, 0.7, -9.9), ap: 0.01, bs: { fill: 4, alarm: 0.5, valve: Math.min(1, ts / 2.6), level: 0.5 - 0.22 * kk(t, 45.4, 48.5), drain: 1, torches: [{ on: true, k: 1, p: V(0.7, 1.35, -8.0), d: V(-0.45, -0.25, -1) }, { on: true, k: 0.9, p: V(-0.9, 1.3, -8.4), d: V(0.4, -0.2, -1) }, null] }, roll: 0.025 }; });
// 14 · caminhões drenam o porão ao amanhecer
shot(14, 'town', 'dawn', (t, k) => { K.fire.slice(0, 2).forEach((p, i) => place(p, -6.2 - i * 0.7, 0, 9.8 + i * 1.6, { yaw: aim(-6.2, 9.8, -1, 7), hR: [60, -280], brow: 0.3, look: [0.3, 0] }));
  return { pos: lerpV([2.5, 2.2, 24], [-1.0, 2.4, 23], k), look: V(-8, 1.8, 10), fov: 40, focus: 15, ap: 0.003, drain: true }; });
// 15 · os três saem ao ar livre, ao amanhecer
shot(15, 'town', 'gold', (t, k) => { const ts = t - CUTS[14], e = ease(ts / 2.2), up = Math.sin(Math.min(1, ts / 1.6) * Math.PI);
  [[-0.2, 6.2], [0.7, 6.6], [-1.1, 6.9]].forEach(([x, z], i) => place(SUITS[i], x + (i - 1) * 0.15, 0, z + e * 4.2 + (i === 0 ? 0 : 0.3), { ...(ts < 2.6 ? walkP(t * 1.4 + i, 4, 0.5) : {}), maskOff: ts > 0.8, hR: ts < 1.9 ? [26, -330 + up * 20] : null, brow: 0.2, mouth: ts > 1.6 ? 'smile' : 'line', look: [0, 0], blink: blinkAt(t, 54.2 + i) }));
  return { pos: lerpV([0.2, 1.45, 17.8], [0.2, 1.4, 14.8], ease(ts / 3.8)), look: V(0.1, 1.45, 5), fov: 38, focus: V(0.1, 1.5, 10), ap: 0.006 }; });

/* ---------- render ---------- */
const cutEdges = CUTS.slice(1, -1);
function renderAt(t) {
  t = Math.max(0, Math.min(DUR - 0.001, t));
  const sh = S.find(s => t >= s.a && t < s.b) || S[S.length - 1], k = Math.min(1, Math.max(0, (t - sh.a) / (sh.b - sh.a)));
  for (const p of people) p.m.visible = false; boom.visible = false;
  const C = sh.fn(t, k), set = C.set || sh.set, lg = L[C.light || sh.light];
  for (const n in SETS) SETS[n].visible = n === set; drain.g.visible = !!C.drain; plaque.visible = set === 'town';
  scene.background = new THREE.Color(lg.bg); scene.environmentIntensity = lg.env ?? 0.35; scene.fog = lg.fog ? new THREE.Fog(...lg.fog) : null;
  renderer.toneMappingExposure = lg.exp; bloom.strength = lg.bloom[0]; bloom.threshold = lg.bloom[1]; grade.uniforms.warm.value = lg.warm;
  if (set === 'town') { town.update(t, { night: !!C.night }); if (C.drain) drain.update(t); }
  if (set === 'porao') porao.update(t, C.bs || {}); if (set === 'office') office.update(t); if (set === 'locker') locker.update(t); if (set === 'corte') corte.update(t, C.cs || {}); if (set === 'roof') roof.update(t);
  if (C.boom != null) { const e = C.boom, a = Math.max(0, 1 - e / 1.8); boom.visible = a > 0; boom.position.set(30, 38, -150); boom.scale.setScalar(30 + 190 * Math.min(1, e / 0.7)); boom.material.opacity = a; bloom.strength += 1.4 * Math.max(0, 1 - e / 0.5); }
  camera.position.copy(C.pos); camera.lookAt(C.look); camera.fov = C.fov; camera.near = 0.05; camera.far = 600; camera.updateProjectionMatrix(); camera.rotateZ(C.roll || 0); camera.updateMatrixWorld();
  const fp = C.focus, focus = typeof fp === 'number' ? fp : camera.position.distanceTo(fp);
  bokeh.uniforms.nearClip.value = 0.05; bokeh.uniforms.farClip.value = 600; bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = C.ap ?? 0.003;
  grade.uniforms.t.value = t; grade.uniforms.bw.value = 0; grade.uniforms.vig.value = 0.45;
  let dip = 0; for (const e of cutEdges) { const d = Math.abs(t - e); if (d < 0.05) dip = Math.max(dip, 0.4 * (1 - d / 0.05)); } grade.uniforms.dip.value = dip;
  for (const p of people) if (p.m.visible) { face(p); drawPerson(p, t); }
  composer.render(); window.draw(t);
}

/* ---------- camada 2D: só a legenda (1 a 3 palavras) ---------- */
const HXC = 340, LY = 830;
window.SCENE = { DUR, M: {}, CAPS: [], draw() {}, nocap: () => true,
  overlay(t) { const c = ctx; for (const [a, b, s, col] of LEG) { if (t < a || t > b) continue; const k = Math.min(eob((t - a) / 0.14), clamp((b - t) / 0.1));
      c.save(); c.globalAlpha = clamp(k * 1.4); c.translate(HXC, LY); c.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); fitT(c, s, 0, 0, 84, col, 560); c.restore(); }
    // flash do estrondo e do impacto do flashback
    const fl = (t0, d, a) => { const e = t - t0; if (e > 0 && e < d) { ctx.save(); ctx.fillStyle = `rgba(255,248,230,${a * (1 - e / d)})`; ctx.fillRect(0, 0, 720, 1280); ctx.restore(); } };
    fl(5.0, 0.35, 0.95); }
};
window.DURATION = DUR; window.renderAt = renderAt; window.NARRACAO = NARRACAO;
window.ready = document.fonts.load('800 50px RC').then(() => document.fonts.load('700 50px RC')).then(() => true);
if (!location.search.includes('render')) { let s0 = null; const loop = (ts) => { if (s0 === null) s0 = ts; renderAt(((ts - s0) / 1000) % DUR); requestAnimationFrame(loop); }; window.ready.then(() => requestAnimationFrame(loop)); }
