import { THREE, scene, camera, composer, bokeh, rays, grade, bloomPass, setLight, SKY, SUN_DIR, sun, cutout, drawPerson, people, V, lerpV, ease3, project, Wd, Ht, sprite, glowTex, mat } from './lib.js';
import { pl1, pl2, buildCityNight, buildBridge } from './sets1.js';
import { buildTown, buildKitchen, buildBath, buildBottle, buildXray, buildPripyat } from './sets2.js';

const city = buildCityNight(), bridge = buildBridge(), town = buildTown(), kitchen = buildKitchen(), bath = buildBath(), bottle = buildBottle(), xray = buildXray(), pripyat = buildPripyat();
pripyat.trees.forEach(tr => { if (tr.position.x > -18 && tr.position.x < 4 && tr.position.z > -10 && tr.position.z < 18) tr.visible = false; });
const SETS = { city: city.g, bridge: bridge.g, town: town.g, kitchen: kitchen.g, bath: bath.g, bottle: bottle.g, xray: xray.g, pripyat: pripyat.g };

// ondas de radiação (anéis que se expandem) sobre a cidade à noite
const rings = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 64), new THREE.MeshBasicMaterial({ color: '#9aff9a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(28, 1.5, -170); scene.add(m); return m; });

/* ---------- personagens ---------- */
const hero = cutout(HERO, 1.78, 2);
const crowd = Array.from({ length: 12 }, (_, i) => cutout(civ(i + 20, i % 4 === 1 ? { hat: 'scarf', hatC: '#a84a4a' } : {}), 1.5 + (i % 3) * 0.1));
const LEG = cutout(civ(7, { helmet: true, hair: null, top: HERO.top, sleeve: HERO.sleeve, cape: HERO.cape, chest: true, belt: HERO.belt }), 1.7);
const kids = Array.from({ length: 3 }, (_, i) => cutout(civ(40 + i, {}), 1.0));
const mom = cutout(civ(51, {}), 1.55);
const place = (p, x, y, z, P = {}) => { p.m.position.set(x, y, z); p.m.visible = true; p.P = P; };

/* ---------- câmera ---------- */
const E = ease3;
const lk = (a, b, k) => lerpV(V(...a), V(...b), k);
const hand = (t, a = 0.02) => V(Math.sin(t * 1.7) * a, Math.sin(t * 2.3 + 1) * a, 0);
const shake = (t, t0, amp, dec = 3) => { const e = Math.max(0, t - t0), s = Math.exp(-e * dec) * amp * (t >= t0 ? 1 : 0); return V(Math.sin(t * 47) * s, Math.cos(t * 39) * s, Math.sin(t * 31) * s * 0.5); };

/* ---------- plano a plano ----------
 cada plano: [início, fim, cenário, luz, função(t, k, dur) → {pos, look, fov, focus, ap, roll, ...}] */
const NB = { sky: 'nightBlue', fog: ['#1a3040', 0.006], hemi: ['#4a7ca0', '#10161c', 0.8], sun: null, exp: 1.1, warm: 0.6, vig: 0.75, bloom: 0.55 };
const NB_RM = { sky: 'night', fog: ['#10202c', 0.012], hemi: ['#6a8aa8', '#2a2018', 0.7], sun: { c: '#a8ccff', i: 0.5, dir: [0.3, 0.7, 0.5], disc: false }, exp: 1.1, warm: 0.7, vig: 0.8, bloom: 0.5 };
const DAYH = { sky: 'hazy', fog: ['#d8cca0', 0.006], hemi: ['#c8d8d0', '#7a6a50', 1.1], sun: { c: '#ffe0a0', i: 3.0, dir: [-0.5, 0.45, -0.7] }, exp: 1.0, rays: 0.35, warm: 1, vig: 0.6, bloom: 0.4 };
const DAYG = { sky: 'gray', fog: ['#b8bcae', 0.008], hemi: ['#aab8b8', '#6a6658', 1.1], sun: { c: '#e8e0c8', i: 1.6, dir: [-0.5, 0.5, -0.6], disc: false }, exp: 1.0, rays: 0.15, warm: 0.5, vig: 0.7, bloom: 0.3 };
const INT = { sky: 'day', fog: ['#c8c0a8', 0.004], hemi: ['#e8e0d0', '#7a6a58', 1.5], sun: { c: '#ffe2b0', i: 2.2, dir: [0.4, 0.6, 0.8], disc: false }, exp: 1.0, warm: 1, vig: 0.65, bloom: 0.35 };
const DARK = { sky: 'night', fog: ['#06100c', 0.03], hemi: ['#4a6a58', '#10100c', 0.5], sun: null, exp: 1.0, warm: 0.7, vig: 0.9, bloom: 0.45 };
const BRDG = { sky: 'dusk', fog: ['#5a3a2e', 0.012], hemi: ['#6a5a6a', '#2a1c18', 0.9], sun: null, exp: 1.1, warm: 1, vig: 0.75, bloom: 0.8 };

const HER = (x, y, z, P) => place(hero, x, y, z, P);
const F1 = M.L4, D1M = M, DEC = 0.35;
const SHOTS = [
  // 1. capa: herói em close, ameaça brilhando atrás da janela
  [0, M.crash, 'city', NB_RM, (t, k) => { HER(2.0, 12, -2.4, { turn: 0.25, look: [0.9, 0.1], brow: 0.85, mouth: 'line', blink: bump(t, 0.7, 0.14), cape: 0.3 });
    return { pos: V(2.4, 13.4, -0.35).add(hand(t, 0.01)), look: V(2.0, 13.55, -2.4), fov: 30 - 3 * k, focus: 2.1, ap: 0.012, ex: -1 }; }],
  // 2. acorda: estrondo
  [M.crash, M.expl, 'city', NB_RM, (t, k) => { HER(2.0, 12, -2.4, { turn: 0.5 - 0.5 * E(k * 2), look: [-0.9, -0.1], brow: 0.95, mouth: 'o', blink: 0, sweat: 1, cape: 0.5 });
    return { pos: lk([3.8, 13.5, 2.6], [3.0, 13.5, 0.9], E(k)).add(shake(t, M.crash, 0.07)), look: lk([1.2, 13.8, -3.4], [0.0, 14.4, -5.0], E(k)), fov: 40 - 6 * k, focus: 4.2, ap: 0.006, ex: -1, roll: 0.03 * Math.sin(t * 9) * Math.exp(-(t - M.crash) * 1.5) }; }],
  // 3. explosão vista pela janela, herói em silhueta
  [M.expl, M.blue, 'city', NB_RM, (t, k) => { HER(-0.9, 12, -2.0, { back: true, turn: 0.1, brow: 1, mouth: 'o', look: [0.4, -0.2] });
    return { pos: V(1.4, 13.8, 1.3).add(shake(t, M.expl, 0.1, 2)), look: lk([24, 17, -170], [28, 19, -170], k), fov: 33 - 4 * E(k), focus: 160, ap: 0.0, ex: t - M.expl, roll: -0.02 }; }],
  // 4. luz azul na janela, perfil
  [M.blue, M.L2, 'city', NB_RM, (t, k) => { HER(-0.2, 12, -3.5, { turn: -0.9, look: [-0.9, -0.1], brow: 0.7, mouth: 'line', blink: bump(t, 5.2, 0.14) });
    return { pos: lk([3.4, 13.5, -3.0], [3.0, 13.6, -3.4], E(k)), look: V(-0.3, 13.55, -4.0), fov: 30, focus: 3.6, ap: 0.014, ex: t - M.expl, roll: 0.03 }; }],
  // 5. Pripyat à noite, o reator ao fundo
  [M.L2, M.L3, 'city', NB, (t, k) => ({ pos: lk([-22, 9, -22], [2, 21, -40], E(k)), look: lk([28, 12, -170], [28, 17, -170], k), fov: 36, focus: 130, ap: 0.0006, ex: t - M.expl, roll: -0.03 })],
  // 6. aproxima do reator
  [M.L3, M.L4, 'city', { ...NB, bloom: 0.3, exp: 0.9 }, (t, k) => ({ pos: lk([6, 12, -92], [16, 14, -112], E(k)).add(hand(t, 0.04)), look: lk([28, 10, -170], [28, 15, -170], k), fov: 31, focus: 50, ap: 0.0012, ex: t - M.expl, roll: 0.025 })],
];

// ---- escolha 1: A em casa (banheiro) / B na ponte; durante o cronômetro alterna ----
const choiceShot = (D, A, B, ok) => (t) => { const k = (t - D.L) / (D.rev - D.L); let w; // 'A' | 'B'
  if (t < D.b) w = 'A'; else if (t < D.t) w = 'B'; else if (t < D.rev) w = (Math.floor((t - D.t) / 0.5) % 2) ? 'B' : 'A'; else w = ok;
  return w; };

SHOTS.push([M.L4, M.crash + 0, 'city', NB, null]); // placeholder removido abaixo
SHOTS.pop();
const C1 = choiceShot(D1, 0, 0, 'A'), C2 = choiceShot(D2, 0, 0, 'B');
const camBathA = (t, k) => ({ pos: lk([-0.4, 1.7, 1.5], [0.3, 1.65, 0.7], k), look: V(0, 1.55, -2.9), fov: 34, focus: 4.4, ap: 0.006 });
SHOTS.push([M.L4, M.rev1 + 1.6, 'choice1', null, null]);
SHOTS.push([M.rev1 + 1.6, M.rad, 'choice1end', null, null]);

SHOTS.push(
  [M.rad, M.metal, 'city', NB, (t, k) => { rings.forEach((r, i) => { const a = ((t - M.rad) * 0.55 + i / 4) % 1; r.visible = true; r.scale.setScalar(2 + a * 200); r.material.opacity = 0.7 * (1 - a) * Math.min(1, (t - M.rad) * 2); });
    return { pos: lk([-26, 14, -50], [-8, 22, -58], E(k)).add(hand(t, 0.05)), look: V(28, 8, -170), fov: 38, focus: 100, ap: 0.0008, ex: t - M.expl, roll: 0.04 * Math.sin(t * 0.8) }; }],
  [M.metal, M.ponte, 'city', NB_RM, (t, k) => { HER(0.8, 12, -0.9, { turn: 0.2, look: [0.5, 0.1], brow: 0.5, mouth: Math.floor(t * 3) % 2 ? 'o' : 'line', blink: bump(t, 26, 0.16), sweat: 0.6 });
    return { pos: lk([0.9, 13.7, 1.3], [0.85, 13.65, 0.55], E(k)).add(hand(t, 0.008)), look: V(0.8, 13.7, -0.9), fov: 24 - 2 * k, focus: 1.8, ap: 0.014, ex: t - M.expl, roll: -0.05 }; }],
  [M.ponte, M.esf, 'bridge', BRDG, (t, k) => { const g = Math.min(1, (t - M.ponte) / 1.2);
    [[-0.9, 0.4], [-1.9, 0.9], [0.8, -1.3], [1.7, 0.2], [-0.4, -2.2]].forEach(([x, z], i) => { const p = crowd[i]; place(p, x, 0.25, z - 1, { back: true, turn: -0.35 + i * 0.1, look: [-0.8, -0.3], mouth: 'line', blink: bump(t * 0.7 + i, 1, 0.14) }); });
    HER(0.2, 0.25, 0.9, { back: true, turn: -0.4, look: [-0.9, -0.2], brow: 0.8, cape: 0.5 });
    return { pos: lk([0.8, 1.9, 7.5], [0.5, 1.7, 5.2], E(k)).add(hand(t, 0.02)), look: lk([-6, 4, -60], [-8, 5, -70], k), fov: 36, focus: 8, ap: 0.003, ex: t - M.expl, gk: g, roll: 0.04 }; }],
  [M.esf, M.espera, 'bath', INT, (t, k) => { const w = 1;
    HER(-0.2, 0, -1.6, { turn: 0.15, look: [0.3, 0.2], brow: 0.6, mouth: 'line', blink: bump(t, 31.5, 0.15), hR: [150, -140 + Math.sin(t * 9) * 25], hL: [-150, -140 - Math.sin(t * 9) * 25], sweat: 0.3 });
    return { pos: lk([0.6, 1.8, 2.0], [0.0, 1.7, 1.2], E(k)), look: V(0, 1.4, -2.4), fov: 38, focus: 4, ap: 0.005, bathOn: 1 }; }],
  [M.espera, M.manha, 'bath', INT, (t, k) => { HER(-0.9, 0, -1.6, { turn: 0.5, look: [0.8, -0.2], brow: 0.5, mouth: 'line', blink: bump(t, 33.0, 0.15), sweat: 0.4 });
    return { pos: lk([1.0, 1.9, 1.6], [1.8, 1.9, -1.9], E(k)), look: lk([1.6, 1.7, -3.0], [2.0, 1.9, -3.25], E(k)), fov: 34 - 8 * k, focus: 2.6, ap: 0.008, bathOn: 0 }; }],
  // crianças a caminho da escola
  [M.manha, M.nada, 'town', DAYH, (t, k) => { kids.forEach((p, i) => { place(p, 4.3 + i * 0.5, 0, -2 + (t - M.manha) * 2.6 + i * 0.8 - 2.6, { back: true, ...walkP(t * 1.6 + i) }); });
    place(mom, 5.3, 0, 0.2 + (t - M.manha) * 2.5, { back: true, ...walkP(t * 1.6 + 0.4) });
    return { pos: lk([8.5, 1.5, -6], [7.5, 1.6, -1.5], E(k)), look: lk([4, 1.3, 10], [4, 1.4, 14], k), fov: 32, focus: 14, ap: 0.002, convoy: false, speaker: false, roll: 0.0 }; }],
  [M.nada, M.dia2, 'kitchen', INT, (t, k) => { HER(-0.9, 0, -1.4, { turn: 0.35, look: [0.6, 0.1], brow: 0.8, mouth: 'line', blink: bump(t, 36.4, 0.15) });
    return { pos: lk([0.5, 1.6, 3.2], [0.8, 1.45, 1.2], E(k)), look: V(0.8, 1.2, -2.6), fov: 30, focus: 3.5, ap: 0.01, radioX: 1 }; }],
  [M.dia2, M.mil, 'town', DAYG, (t, k) => ({ pos: lk([6.0, 1.3, 10], [8.0, 1.3, 6], E(k)), look: V(15, 1.0, -6), fov: 42, focus: 9, ap: 0.003, police: (t - M.dia2) / (M.mil - M.dia2), roll: 0.03 })],
  [M.mil, M.alto, 'town', DAYG, (t, k) => ({ pos: lk([30, 14, 18], [24, 10, 12], E(k)), look: V(14, 1, -18), fov: 36, focus: 30, ap: 0.0012, convoy: true, convoyT: 14 + (t - M.mil), roll: -0.03 })],
  [M.alto, M.L10, 'town', { ...DAYH, sun: { c: '#ffe0a0', i: 3.0, dir: [0.55, 0.45, -0.7], disc: false } }, (t, k) => { const ts = t - M.alto;
    crowd.slice(0, 9).forEach((p, i) => { const a = i / 9 * 5 - 2.4; place(p, -1.4 + Math.sin(a) * 3.4, 0, -3.6 + Math.cos(a) * -1.5 - (i % 2) * 1.3, { back: true, turn: -0.4, look: [-0.8, -0.8], mouth: t > M.tres ? 'o' : 'line', blink: bump(fract(t * 0.4 + i * 0.13) * 3, 1.1, 0.16), brow: 0.7 }); });
    place(LEG, -6.0, 0, -7.2, { turn: 0.5, mouth: 'smile', hR: [140, -184 - 280 * bump(t, M.alto + 1.2, 1.2) + Math.sin(t * 14) * 30 * bump(t, M.alto + 1.2, 1.2)] });
    HER(4.2, 0, -1.7, { turn: -0.55, look: [-0.9, -0.85], brow: 0.9, mouth: t > M.tres ? 'o' : 'line', blink: bump(t, 42, 0.16), cape: 0.4 });
    const s = t > M.tres ? Math.exp(-(t - M.tres) * 3) * 0.06 : 0;
    return { pos: lk([6.6, 1.55, -0.6], [6.0, 1.5, -1.4], E(k)).add(V(Math.sin(t * 40) * s, Math.cos(t * 33) * s, 0)), look: lk([-3.4, 3.6, -7], [-3.6, 4.2, -7], k), fov: 40 - 4 * k, focus: 4.4, ap: 0.005, speaker: true, mist: 0.15, roll: -0.035 }; }],
);

// escolha 2 e demais planos
SHOTS.push(
  [M.L10, M.rev2 + 1.6, 'choice2', null, null],
  [M.rev2 + 1.6, M.leite, 'choice2end', null, null],
  [M.leite, M.tir, 'bottle', DARK, (t, k) => ({ pos: lk([-0.2, 1.5, 9.5], [0.1, 1.4, 7.0], E(k)).add(hand(t, 0.01)), look: V(0, 1.35, 0), fov: 30, focus: 4, ap: 0.006, bk: Math.min(1, (t - M.leite) / 1.0), roll: -0.03 })],
  [M.tir, M.L12, 'xray', { ...DARK, bloom: 1.0 }, (t, k) => ({ pos: lk([0, 3.2, 3.4], [0, 3.2, 1.6], E(k)), look: V(0, 3.1, -1), fov: 32 - 6 * k, focus: 3, ap: 0.006, roll: -0.03 })],
  [M.L12, M.L13, 'town', DAYH, (t, k) => { const ts = t - M.L12;
    crowd.slice(0, 6).forEach((p, i) => { const e = Math.min(1, Math.max(0, (ts - i * 0.3) / 1.6)); place(p, 9.2 + i * 0.3 - e * (i < 5 ? 0.0 : 0), 0, -3.2 - e * (11.5 + i * 0.1) + 0.0, { back: true, ...walkP(t * 1.7 + i) }); p.m.visible = e < 0.98; });
    HER(8.2, 0, -3.2 - Math.min(1, Math.max(0, (ts - 1.6) / 1.4)) * 10.6, { back: true, ...walkP(t * 1.7), cape: 0.4 });
    return { pos: lk([3.5, 1.7, 6.0], [4.5, 1.7, 3.0], E(k)), look: V(10, 1.4, -9), fov: 38, focus: 14, ap: 0.003, stop: true, roll: 0.025 }; }],
  [M.L13, M.vazia, 'town', DAYG, (t, k) => { const age = Math.min(1, (t - M.L13) / (M.vazia - M.L13 - 0.4));
    return { pos: lk([22, 6, 22], [10, 12, 14], E(k)), look: lk([4, 2, -10], [2, 4, -14], k), fov: 38, focus: 30, ap: 0.0006, age, mist: 1.4, roll: 0.0 }; }],
  [M.vazia, M.L14, 'pripyat', DAYG, (t, k) => ({ pos: lk([-12, 3.0, 12], [-4, 6, 0], E(k)), look: V(0, 10, -26), fov: 34, focus: 38, ap: 0.0012, roll: -0.03 })],
  [M.L14, M.END, 'pripyat', { ...DAYG, warm: 0.3 }, (t, k) => { HER(0.3, 0, -9.5, { turn: 0.0, look: [0.1, 0.0], brow: 0.8, mouth: 'line', blink: bump(t, 70.5, 0.16), cape: 0.6, back: false });
    return { pos: lk([0.7, 1.5, -3.9], [0.55, 1.5, -5.2], E(k)).add(hand(t, 0.006)), look: V(0.3, 2.35, -9.5), fov: 30 - 2 * k, focus: 3.3, ap: 0.012, bw: 1 }; }],
);

/* ---------- escolhas: cenários alternados ---------- */
function choiceView(which, t, D, tail) {
  // devolve a definição do plano de acordo com a opção em tela
  const w = choiceShot(D, 0, 0, tail)(t);
  return w;
}
const choiceA1 = (t, k) => { const g = Math.min(1, Math.max(0, (t - M.a1 + 0.2) / 1));
  HER(-0.2, 0, -1.6, { turn: 0.15, look: [0.3, 0.2], brow: 0.8, mouth: 'line', blink: bump(t, 13.2, 0.15), hR: [150, -140 + Math.sin(t * 9) * 25], hL: [-150, -140 - Math.sin(t * 9) * 25] });
  if (t > D1.rev) hero.P = { ...hero.P, hR: [150, -300 - 60 * bump(t, D1.rev + 0.25, 0.4)], hL: [-150, -300 - 60 * bump(t, D1.rev + 0.25, 0.4)], mouth: 'smile', brow: 0.2 };
  return { pos: lk([0.6, 1.9, 3.4], [0.0, 1.9, 2.6], E(Math.min(1, (t - D1.L) / 8))), look: V(0, 2.1, -2.4), fov: 38, focus: 4, ap: 0.005, bathOn: 1 }; };
const choiceB1 = (t, k) => { [[-1.3, 0.1], [-2.2, -0.6], [1.4, -0.9], [0.9, 0.6]].forEach(([x, z], i) => place(crowd[i], x, 0.25, z, { back: true, turn: -0.3, look: [-0.8, -0.3], mouth: 'o', blink: 0 }));
  HER(0.2, 0.25, 0.2, { back: true, turn: -0.4, look: [-0.9, -0.2], brow: 1, mouth: 'o', cape: 0.5 });
  return { pos: lk([1.2, 1.7, 5.8], [0.4, 1.7, 4.4], E(Math.min(1, (t - D1.b) / 6))), look: V(-8, 12, -70), fov: 34, focus: 6, ap: 0.003, ex: t - M.expl, gk: 0.2, roll: 0.04 }; };
const choiceA2 = (t, k) => { HER(-1.8, 0, -1.2, { turn: -0.35, look: [-0.7, 0.1], brow: 0.8, mouth: 'line', blink: bump(t, 46.2, 0.15), hR: [100, -80 + Math.sin(t * 6) * 30] });
  if (t > D2.rev) hero.P.mouth = 'o';
  return { pos: lk([0.2, 1.7, 6.6], [-0.4, 1.7, 5.6], E(Math.min(1, (t - D2.L) / 8))), look: V(-1.6, 2.05, -2.6), fov: 38, focus: 4, ap: 0.008, glow: 1, kitchenCam: 1 }; };
const choiceB2 = (t, k) => { HER(-0.2, 0, -1.2, { turn: 0.3, look: [0.5, 0.2], brow: 0.5, mouth: 'line', blink: bump(t, 49.4, 0.15), hR: t > D2.rev ? [140, -200 - 60 * bump(t, D2.rev + 0.25, 0.4)] : [110, -60] });
  if (t > D2.rev) hero.P.mouth = 'smile';
  return { pos: lk([0.8, 1.7, 6.6], [0.2, 1.7, 5.6], E(Math.min(1, (t - D2.b) / 6))), look: V(-0.3, 2.05, -2.6), fov: 38, focus: 4, ap: 0.008, glow: 0, kitchenCam: 1 }; };

function resolve(sh, t) { // devolve [cenário, luz, câmera]
  const [a, b, set, light, fn] = sh; const k = (t - a) / (b - a);
  if (set === 'choice1' || set === 'choice1end') { const w = choiceShot(D1, 0, 0, 'A')(t); return w === 'A' ? ['bath', INT, choiceA1] : ['bridge', BRDG, choiceB1]; }
  if (set === 'choice2' || set === 'choice2end') { const w = choiceShot(D2, 0, 0, 'B')(t); return w === 'A' ? ['kitchen', INT, choiceA2] : ['kitchen', INT, choiceB2]; }
  return [set, light, fn];
}

/* ---------- render ---------- */
let dipT = -1, lastKey = '';
const SPEAK_Y = V(-4, 6.6, -8);
function renderAt(t) {
  t = Math.max(0, Math.min(DUR - 0.001, t));
  const tt = t >= M.END ? 0 : t; // final: whip de volta ao quadro 1
  let sh = SHOTS.find(s => tt >= s[0] && tt < s[1]) || SHOTS[SHOTS.length - 1];
  let [set, light, fn] = resolve(sh, tt);
  const ph = tt; // fase p/ fn
  for (const p of people) p.m.visible = false;
  for (const r of rings) r.visible = false;
  for (const k in SETS) SETS[k].visible = (k === set);
  setLight(light);
  pl1.intensity = pl2.intensity = 0;
  const k = Math.min(1, Math.max(0, (ph - sh[0]) / (sh[1] - sh[0])));
  const C = fn(ph, k, sh[1] - sh[0]);
  // atualização dos cenários
  const ex = C.ex ?? 99;
  if (set === 'city') { city.update(t, ex, { fire: 1 }); const fl = 0.8 + 0.2 * Math.sin(t * 11); pl1.color.set('#ff9a50'); pl1.position.set(28, 14, -150); pl1.intensity = ex > 0 ? 400 * fl : 0; city.lights.glow.material.opacity = ex >= 0 ? 0.55 * fl : 0; }
  if (set === 'bridge') { bridge.update(t, M.expl > 0 ? (C.ex ?? t - M.expl) : 5, C.gk ?? 0); pl1.color.set('#ff8a40'); pl1.position.set(-20, 10, -120); pl1.intensity = 500 * (0.85 + 0.15 * Math.sin(t * 9)); }
  if (set === 'town') town.update(t, { convoy: C.convoy, convoyT: C.convoyT, police: C.police, stop: C.stop, speaker: C.speaker, age: C.age, mist: C.mist, beams: true, cam: camera.position });
  if (set === 'kitchen') { kitchen.update(t, { glow: C.glow ?? 0 }); }
  if (set === 'bath') bath.update(t, C.bathOn ?? 1);
  if (set === 'bottle') bottle.update(t, C.bk ?? 1);
  if (set === 'xray') xray.update(t);
  if (set === 'pripyat') pripyat.update(t);
  // câmera
  let pos = C.pos, look = C.look, fov = C.fov;
  let whip = 0;
  if (t >= M.END) { const w = (t - M.END) / (DUR - M.END); whip = 1 - E(w); fov = 30 - 3 * 0 + 60 * Math.pow(1 - E(w), 2); }
  camera.position.copy(pos); camera.lookAt(look); camera.fov = fov; camera.updateProjectionMatrix();
  camera.rotateZ(C.roll || 0); camera.updateMatrixWorld();
  bokeh.uniforms.focus.value = C.focus ?? 10; bokeh.uniforms.aperture.value = (C.ap ?? 0.003) * (1 - 0.7 * whip);
  const sp = camera.position.clone().add(SUN_DIR.clone().multiplyScalar(100)).project(camera); rays.uniforms.sun.value.set((sp.x + 1) / 2, (sp.y + 1) / 2); if (!(sp.z < 1)) rays.uniforms.strength.value = 0;
  // preto e branco do final (mantém a crista vermelha) e transições curtas
  grade.uniforms.t.value = t;
  const bwT = t >= M.L14 && t < M.END ? Math.min(1, (t - M.L14) / 0.25) : (t >= M.END ? Math.max(0, 1 - (t - M.END) / 0.35) : 0);
  grade.uniforms.bw.value = bwT;
  // mergulho no escuro: cortes entre A/B durante o cronômetro e entre planos
  let dip = 0; const edges = [];
  for (const s of SHOTS) if (s[0] > 0) edges.push(s[0]);
  for (const D of [D1, D2]) { if (t >= D.t && t < D.rev) for (let e = D.t; e < D.rev; e += 0.5) edges.push(e); edges.push(D.b); edges.push(D.rev); }
  for (const e of edges) { const d = Math.abs(t - e); if (d < 0.07) dip = Math.max(dip, 0.55 * (1 - d / 0.07)); }
  grade.uniforms.dip.value = dip;
  // personagens
  for (const p of people) if (p.m.visible) { p.tint = bwT > 0.5 && p === hero ? null : null; if (!p.P.back || true) p.m.rotation.y = Math.atan2(camera.position.x - p.m.position.x, camera.position.z - p.m.position.z); drawPerson(p, t); }
  composer.render();
  window.PROJ = { speaker: project(SPEAK_Y), plant: project(V(28, 16, -170)) };
  window.draw(t);
}

/* ---------- camada 2D ---------- */
const X = (v) => project(v);
window.SCENE = { DUR, M, CAPS: window.CAPS, draw() {},
  nocap: t => (t >= M.a1 && t < M.rev1 + 0.6) || (t >= M.a2 && t < M.rev2 + 0.6),
  overlay(t) { const c = ctx;
    if (t < M.crash) coverTitle(c, clamp((M.crash - 0.05 - t) / 0.25));
    if (t > DUR - 0.45) coverTitle(c, clamp((t - (DUR - 0.45)) / 0.3));
    for (const [s, a, b, col] of TAGS) tag(c, t, a, b, s, col);
    choice(c, t, D1); choice(c, t, D2);
    counter(c, t, M.mil, M.alto - 0.1, 1000, 'ÔNIBUS');
    stamp(c, t, M.tres, M.L10 - 0.05, '3 DIAS');
    years(c, t, M.L13 + 0.15, M.quar, M.vazia - 0.05);
    vote(c, t);
    const P = window.PROJ || {};
    if (P.plant) callout(c, t, M.km, M.L4 - 0.05, Math.min(640, Math.max(80, P.plant[0])), Math.min(900, Math.max(500, P.plant[1])), 150, 560, '3 KM', 'da sua janela');
    callout(c, t, M.rad + 0.1, M.metal - 0.1, 400, 700, 190, 470, 'RADIAÇÃO', 'invisível');
    callout(c, t, M.ponte + 0.4, M.esf - 0.1, 420, 820, 130, 560, 'POEIRA RADIOATIVA', 'respirada por horas');
    callout(c, t, M.esf + 0.6, M.espera - 0.1, 400, 880, 150, 560, 'ÁGUA E SABÃO', 'tiram a poeira da pele');
    callout(c, t, M.leite + 0.2, M.tir - 0.05, 360, 860, 120, 560, 'IODO-131', 'no leite e na comida aberta');
    callout(c, t, M.tir + 0.25, M.L12 - 0.1, 360, 700, 140, 520, 'TIREOIDE', 'acumula o iodo');
    if (P.speaker) callout(c, t, M.alto + 0.3, M.tres - 0.05, Math.min(640, Math.max(80, P.speaker[0])), Math.min(1000, Math.max(120, P.speaker[1])), 140, 640, 'ALTO-FALANTE', 'ordem de evacuação');
    flash(c, t, M.crash + 0.1, 0.2, '255,255,255', 0.5); flash(c, t, M.expl + 0.05, 0.35, '255,250,235', 0.95); flash(c, t, M.blue, 0.3, '170,230,255', 0.6);
    flash(c, t, M.L13, 0.18, '255,255,255', 0.6); flash(c, t, M.L14, 0.15, '255,255,255', 0.6);
  } };
window.DURATION = DUR; window.renderAt = renderAt;
window.ready = document.fonts.load('800 50px RC').then(() => document.fonts.load('700 50px RC')).then(() => true);
if (!location.search.includes('render')) { let s = null; const loop = (ts) => { if (s === null) s = ts; renderAt(((ts - s) / 1000) % DUR); requestAnimationFrame(loop); }; window.ready.then(() => requestAnimationFrame(loop)); }
