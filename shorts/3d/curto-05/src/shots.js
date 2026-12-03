// Curto 5 — Chernobyl, em 3D cartoon. Cada cena: { start, end, build } com update(t local).
import * as THREE from 'three';
import { makeToonHero, makeToonPerson, toon } from './toon.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, cam, place, shake } from './anim.js';
import { M, DUR } from './timing.js';
import { stage, look, setSky, ground, panelBlock, skyline, tree, road, lamp, reactor, beam, room, bed, clock, radio, table, sink, fridge, milk, folder, bus, speakerPole, bridge, ferrisWheel, school, motes, box, mk } from './sets.js';
import { tag, stamp, thumb, decision, counter, years, commentBox, flash } from './ui.js';

export const DURATION = DUR;
export const FADES = [];

/* ---------- poses ---------- */
const idle = (t, k = 1) => Math.sin(t * 1.6) * 0.012 * k;
const STAND = { lSh: [0.05, 0, 0.2], rSh: [0.05, 0, -0.2], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.05], rHip: [0, 0, -0.05] };
function pose(h, t, extra = {}) { const p = { ...STAND, ...extra }; const c = extra.chest || [0, 0, 0]; p.chest = [idle(t) + c[0], c[1], c[2]]; h.setPose(p); }
function walk(t, w = 5.2, a = 0.42) {
  const s = Math.sin(t * w), c = Math.cos(t * w);
  return { lHip: [-s * a, 0, 0.05], rHip: [s * a, 0, -0.05], lKn: [Math.max(0, -c) * 0.55 + 0.05, 0, 0], rKn: [Math.max(0, c) * 0.55 + 0.05, 0, 0],
    lSh: [s * a * 0.9, 0, 0.18], rSh: [-s * a * 0.9, 0, -0.18], lEl: [-0.35, 0, 0], rEl: [-0.35, 0, 0], drop: -Math.abs(c) * 0.015, chest: [0.04, 0, 0] };
}
const blink = (t, at) => at.some(a => t > a && t < a + 0.13);
const hold = (h, side, obj, pos = [0, -0.07, 0.05], rot = [0, 0, 0]) => { obj.position.set(...pos); obj.rotation.set(...rot); h.j[side + 'Wr'].add(obj); return obj; };

const SK = [0xf0c8a0, 0xd8a47a, 0xa8714a, 0xf4d4b4, 0xc68c5e];
const SH = [0x3a7ad0, 0x4aa05a, 0xe0a030, 0x8a4ab0, 0xd05050, 0x3ab0b0, 0xe07040];
const PA = [0x2a3a5a, 0x4a3a2a, 0x3a3a3a, 0x5a4a6a];
const HA = [0x3a2414, 0x8a5a2a, 0x1a1414, 0xd8b060, 0x5a3018];
function civ(i, o = {}) { return makeToonPerson({ skin: SK[i % 5], shirt: SH[(i * 3 + 1) % 7], pants: PA[i % 4], hair: HA[(i * 2) % 5], shoes: 0x2a2220, ...o }); }

/* ---------- cenários reutilizados ---------- */
// fachada do prédio com o herói na janela (abertura e emenda do loop)
function facadeScene(makeStage, mood = 'night') {
  const night = mood === 'night';
  const s = stage(makeStage, night ? 'night' : 'grey', 3);
  const rm = room(s, { w: 5, d: 4, h: 2.8, wall: night ? 0x3a4560 : 0xa8a090, floor: 0x4a3428, winX: 0 });
  const wall = '#cfc8b8';
  [[-5.5, -4, 6, 10], [5.5, -4, 6, 10], [0, 2.8, 5, 4], [0, -4, 5, 4]].forEach(([x, y, w, h], i) => { const b = panelBlock(w, h, 0.4, { night, seed: 31 + i * 6, wall }); b.position.set(x, y, -3.2); s.add(b); });
  const h = makeToonHero(); h.root.position.set(0, 0, -2.45); h.root.rotation.y = Math.PI; s.add(h.root);
  const warm = new THREE.PointLight(0xffa860, night ? 2.5 : 1.2, 6, 1.5); warm.position.set(-1, 2.3, -1.2); s.add(warm);
  let blue = null;
  if (night) { blue = new THREE.PointLight(0x7fd8ff, 14, 10, 1.4); blue.position.set(0.5, 1.9, -4.7); s.add(blue); }
  else { const d = new THREE.DirectionalLight(0xe8eef4, 1.6); d.position.set(1, 3, -6); s.add(d); }
  return { s, h, rm, blue };
}
const FACE0 = { pos: [0.04, 1.5, -4.3], look: [0, 1.27, -2.45] };
const FACE_FAR = { pos: [-0.35, 1.95, -9.5], look: [0, 1.75, -2.45] };
function faceExpr(h, t) { h.setFace({ eyes: 'open', wide: 0.6, brow: -0.6, mouth: 'o', look: [0.15 + 0.05 * Math.sin(t * 2), -0.55] }); }
function facePose(h, t) { pose(h, t, { neck: [-0.12, 0, 0], head: [-0.1, 0.05, 0], lSh: [0.1, 0, 0.25], rSh: [0.1, 0, -0.25] }); }

function bedroom(makeStage) {
  const s = stage(makeStage, 'room', 3);
  const rm = room(s, { w: 5, d: 4, h: 2.8, wall: 0x34405a, floor: 0x4a3428, winX: 1.3 });
  const b = bed(); b.position.set(-0.8, 0, -1.9); s.add(b);
  const cl = clock('01:23'); cl.position.set(0.05, 0, -2.65); s.add(cl);
  const moon = new THREE.DirectionalLight(0x8fb8ff, 0.9); moon.position.set(2, 3, -6); s.add(moon);
  const red = new THREE.PointLight(0xff3020, 0.8, 1.6); red.position.set(0.05, 0.6, -2.4); s.add(red);
  const sky = skyline(s, { night: true, z0: -9, n: 6, seed: 7, x0: -2, step: 2.4, hmin: 2, hmax: 6 });
  const h = makeToonHero(); s.add(h.root);
  return { s, rm, b, cl, h };
}
function lieDown(h, b) { h.root.rotation.set(-Math.PI / 2, 0, 0); h.root.position.set(-0.8, 0.58, -2.68 + 1.45); b.userData.blanket.position.set(0, 0.7, 0.25); b.userData.blanket.scale.set(1, 1, 1.1); h.blob.visible = false; }

function nightCity(makeStage, { reactorAt = [4, 0, -28], rscale = 1.4, broken = true, power = 1 } = {}) {
  const s = stage(makeStage, 'night', 6);
  ground(s, 0x16201e, 200);
  skyline(s, { night: true, z0: -12, n: 12, seed: 2, x0: -14, step: 2.6 });
  const r = reactor({ broken }); r.position.set(...reactorAt); r.scale.setScalar(rscale); s.add(r);
  const bm = beam(45); bm.position.set(reactorAt[0] + 0.6 * rscale, reactorAt[1] + 2.6 * rscale, reactorAt[2] - 0.2 * rscale); bm.setPower(power); s.add(bm);
  return { s, r, bm };
}
function dayStreet(makeStage, mood = 'morning', { seed = 3, trees = true, lamps = true } = {}) {
  const s = stage(makeStage, mood, 7);
  ground(s, mood === 'noon' ? 0x8a9a4a : 0x6a9a4a, 200);
  road(s, { w: 3, len: 120, z: -30 });
  // dois renques de prédios ao longo da rua
  const rows = [];
  for (let i = 0; i < 7; i++) for (const sd of [-1, 1]) { const b = panelBlock(2.6, 3 + ((i * 7 + (sd > 0 ? 3 : 0)) % 5), 1.6, { seed: seed * 10 + i * 2 + (sd > 0 ? 1 : 0), wall: ['#e2dccc', '#d6c8b0', '#c9c4b8', '#bfc6c8'][(i + (sd > 0)) % 4] }); b.rotation.y = sd * -Math.PI / 2; b.position.set(sd * 5.2, 0, 2 - i * 4.2); s.add(b); rows.push(b); }
  if (trees) for (let i = 0; i < 10; i++) for (const sd of [-1, 1]) { const t = tree(0.9 + (i % 3) * 0.15, 0x4f9a3a, i * 2 + (sd > 0)); t.position.set(sd * 2.6, 0, 3 - i * 3.4); s.add(t); }
  if (lamps) for (let i = 0; i < 6; i++) { const l = lamp(false); l.position.set(1.9, 0, 1 - i * 6); l.rotation.y = Math.PI; s.add(l); }
  return s;
}
function kitchen(makeStage, mood = 'roomDay') {
  const s = stage(makeStage, mood, 3);
  const day = mood === 'roomDay';
  room(s, { w: 5, d: 4, h: 2.8, wall: day ? 0xd8c8a0 : 0x4a5468, floor: day ? 0x9a7048 : 0x4a3428, winX: 1.4 });
  const tb = table(1.3, 0.75, 0.75); tb.position.set(0, 0, -1.9); s.add(tb);
  const bg = skyline(s, { night: !day, z0: -9, n: 5, seed: 12, x0: 0, step: 2.6, hmin: 2, hmax: 6 });
  if (!day) { const lampL = new THREE.PointLight(0xffc080, 2.2, 5, 1.5); lampL.position.set(0, 2.3, -1.5); s.add(lampL); }
  return { s, tb };
}

/* ---------- cenas ---------- */
const S = [];
const add = (start, end, build) => S.push({ start, end, build });

// 1. abertura: rosto iluminado de azul na janela, recua e mostra o prédio
add(0, M.expl, ({ makeStage }) => {
  const { s, h, blue } = facadeScene(makeStage); const c = cam(35);
  return { scene: s, camera: c, update(t) {
    facePose(h, t); faceExpr(h, t); h.tickCape(t, 0.3);
    blue.intensity = 14 + Math.sin(t * 9) * 1.5 + Math.sin(t * 23) * 0.8;
    const k = easeInOut(range(t, 0.25, M.expl));
    place(c, [lerp(FACE0.pos[0], FACE_FAR.pos[0], k), lerp(FACE0.pos[1], FACE_FAR.pos[1], k), lerp(FACE0.pos[2], FACE_FAR.pos[2], k)], [0, lerp(FACE0.look[1], FACE_FAR.look[1], k), -2.45]);
    return { bloom: 0.7 };
  } };
});
// 2. a explosão do Reator 4
add(M.expl, M.L2, ({ makeStage }) => {
  const { s, r, bm } = nightCity(makeStage, { reactorAt: [0, 0, 0], rscale: 1, power: 0 }); const c = cam(38);
  const roof = box(1.8, 0.12, 1.6, toon(0x8a8a84), [0.6, 2.66, -0.2], 0.01); s.add(roof);
  const R = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5; return x - Math.floor(x); };
  const deb = []; for (let i = 0; i < 16; i++) { const d = box(0.15 + R(i, 1) * 0.3, 0.06, 0.12 + R(i, 2) * 0.25, toon(i % 3 ? 0x8a8a84 : 0xd4d0c4), [0, 0, 0], 0.006); d.userData.v = [(R(i, 3) - .5) * 6, 5 + R(i, 4) * 6, (R(i, 5) - .5) * 6]; s.add(d); deb.push(d); }
  const fb = []; for (let i = 0; i < 12; i++) { const g = glowSprite(i % 3 ? 0xff8030 : 0xffe0a0, 1); g.userData.a = [R(i, 6) * 6.28, R(i, 7)]; s.add(g); fb.push(g); }
  const T0 = 0.25;
  return { scene: s, camera: c, update(t) {
    const e = t - T0, on = e > 0;
    roof.visible = !on; r.userData.flames.forEach((f, i) => { f.visible = on; f.scale.setScalar((0.5 + 0.4 * Math.sin(t * 13 + i)) * (on ? 1 : 0)); });
    r.userData.fire.intensity = on ? 10 + Math.sin(t * 17) * 3 : 0;
    deb.forEach(d => { const [vx, vy, vz] = d.userData.v; d.visible = on; if (!on) return; d.position.set(0.6 + vx * e, 2.7 + vy * e - 4.9 * e * e, -0.2 + vz * e); d.rotation.set(e * vx * 2, e * 3, e * vz * 2); });
    fb.forEach((g, i) => { const [a, b] = g.userData.a; const k = easeOut(clamp(e / 0.9)); g.visible = on; g.position.set(0.6 + Math.cos(a) * k * (0.6 + b), 3 + k * (1 + b * 2), -0.2 + Math.sin(a) * k * 0.6); g.scale.setScalar(0.4 + k * (1.6 + b * 1.4)); g.material.opacity = on ? (1 - clamp(e / 1.0)) * 0.55 : 0; });
    bm.setPower(on ? easeOut(range(e, 0.05, 0.6)) : 0);
    const sh = shake(t * 3, on ? 40 * Math.max(0, 1 - e / 1.2) : 0);
    place(c, [-5.5 + sh[0] * 4, 1.3 + sh[1] * 4, 9 - t * 0.6], [0.3, 2.6, 0]);
    return { bloom: 0.8, exposure: 0.9 };
  } };
});
// 3. 1h23: o herói dormindo, relógio em primeiro plano
add(M.L2, 7.84, ({ makeStage }) => {
  const { s, b, h } = bedroom(makeStage); lieDown(h, b); const c = cam(36);
  return { scene: s, camera: c, update(t) {
    h.setPose({ ...STAND, chest: [idle(t, 2), 0, 0] }); h.setFace({ eyes: 'closed', mouth: 'line', brow: 0.1 });
    const k = easeInOut(range(t, 0, 2.2));
    place(c, [lerp(0.8, 0.7, k), lerp(1.6, 1.5, k), lerp(-1.15, -1.35, k)], [-0.45, 0.55, -2.62]);
    return { dof: { focus: lerp(1.6, 1.5, k), aperture: 0.006, maxblur: 0.008 }, bloom: 0.8 };
  } };
});
// 4. o estrondo: acorda assustado, janela tremendo
add(7.84, M.blue, ({ makeStage }) => {
  const { s, b, h, cl, rm } = bedroom(makeStage); const c = cam(38);
  return { scene: s, camera: c, update(t) {
    const tc = M.crash - 7.84, up = smooth(range(t, tc, tc + 0.28));
    if (up < 0.01) { lieDown(h, b); h.setPose({ ...STAND }); h.setFace({ eyes: 'closed', mouth: 'line' }); }
    else {
      h.root.rotation.set(lerp(-Math.PI / 2, 0, up), 0, 0); h.root.position.set(-0.8, lerp(0.58, -0.22, up), lerp(-1.23, -2.4, up)); h.blob.visible = false;
      b.userData.blanket.position.set(0, lerp(0.75, 0.55, up), lerp(0.2, 0.35, up)); b.userData.blanket.scale.set(1, 1.2, 1.15);
      const turn = smooth(range(t, 2.0, 2.4));
      h.setPose({ lHip: [-1.5 * up, 0, 0.08], rHip: [-1.5 * up, 0, -0.08], lSh: [-0.4 * up, 0, 0.5], rSh: [-0.4 * up, 0, -0.5], lEl: [-1.2 * up, 0, 0], rEl: [-1.2 * up, 0, 0], neck: [0, 0.5 * turn, 0], head: [0.05, 0.3 * turn, 0], chest: [-0.05, 0.2 * turn, 0] });
      h.setFace({ eyes: 'open', wide: 1, brow: -0.8, mouth: 'o', look: [turn * 0.8, -0.2], sweat: t > tc + 0.6 ? 1 : 0 });
    }
    const quake = t > tc ? Math.max(0, 1 - (t - tc) / 1.8) : 0;
    rm.userData.sash.position.x = rm.userData.win.x + 0.68 + Math.sin(t * 70) * 0.012 * quake;
    cl.position.y = Math.abs(Math.sin(t * 40)) * 0.02 * quake;
    const sh = shake(t * 4, 60 * quake);
    place(c, [1.2 + sh[0] * 3, 1.35 + sh[1] * 3, 0.3], [-0.75, 1.12, -2.35]);
    return { bloom: 0.7 };
  } };
});
// 5. brilho azul corta o céu sobre a usina (por cima do ombro)
add(M.blue, M.L3, ({ makeStage }) => {
  const { s, bm } = nightCity(makeStage, { reactorAt: [2.4, 0, -30], rscale: 1.6, power: 0 }); const c = cam(40);
  const h = makeToonHero(); h.root.rotation.y = Math.PI - 0.25; s.add(h.root);
  const rail = new THREE.Group(); s.add(rail);
  rail.add(box(3, 0.06, 0.06, toon(0x5a5e64), [0, 1.0, -0.6], 0.006)); for (let x = -1.4; x <= 1.4; x += 0.2) rail.add(box(0.03, 1.0, 0.03, toon(0x5a5e64), [x, 0.5, -0.6], 0));
  rail.add(box(3.2, 0.1, 1.6, toon(0x6a6a70), [0, -0.05, 0], 0.01));
  const blueL = new THREE.DirectionalLight(0x7fd8ff, 0); blueL.position.set(3, 4, -10); s.add(blueL);
  return { scene: s, camera: c, update(t) {
    const p = easeOut(range(t, 0, 0.5)); bm.setPower(p * (1 + 0.08 * Math.sin(t * 20))); blueL.intensity = 3 * p;
    pose(h, t, { neck: [-0.15, 0, 0], head: [-0.1, 0, 0], lSh: [0.1, 0, 0.3], rSh: [0.1, 0, -0.3], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0] }); h.tickCape(t, 1);
    h.setFace({ eyes: 'open', wide: 1, mouth: 'o', brow: -0.5, look: [0, -0.6] });
    const k = easeInOut(range(t, 0, M.L3 - M.blue));
    place(c, [lerp(0.05, 0.0, k), lerp(1.75, 1.65, k), lerp(2.4, 2.0, k)], [0.7, lerp(2.3, 3.0, k), -10]);
    return { bloom: 1.2, dof: { focus: 8, aperture: 0.0015, maxblur: 0.006 } };
  } };
});
// 6. "o reator 4 acabou de se abrir"
add(M.L3, M.rad, ({ makeStage }) => {
  const { s, r, bm } = nightCity(makeStage, { reactorAt: [0, 0, 0], rscale: 1, power: 1 }); const c = cam(36);
  const smoke = []; for (let i = 0; i < 10; i++) { const g = mk(new THREE.IcosahedronGeometry(0.35, 1), toon(0x3a3a40), [0, 0, 0], 0.01); s.add(g); smoke.push(g); }
  return { scene: s, camera: c, update(t) {
    r.userData.flames.forEach((f, i) => f.scale.setScalar(0.55 + 0.35 * Math.sin(t * 13 + i * 1.7)));
    r.userData.fire.intensity = 10 + Math.sin(t * 17) * 3; bm.setPower(1 + 0.05 * Math.sin(t * 25));
    smoke.forEach((g, i) => { const p = ((t * 0.25 + i / 10) % 1); g.position.set(0.6 + p * 1.5 + Math.sin(i * 3) * 0.3, 2.8 + p * 3, -0.2 + Math.cos(i * 2) * 0.4); g.scale.setScalar(0.5 + p * 1.8); });
    const k = easeInOut(range(t, 0, 3));
    place(c, [lerp(5.5, 3.2, k), lerp(2.2, 3.4, k), lerp(8, 6.5, k)], [0.4, 2.6, -0.2]);
    return { bloom: 1.2 };
  } };
});
// 7. radiação invisível espalhando pela cidade adormecida
add(M.rad, M.nada, ({ makeStage }) => {
  const s = stage(makeStage, 'night', 6); ground(s, 0x16201e, 200); const c = cam(40);
  road(s, { w: 3, len: 80, z: -20 });
  for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) { const b = panelBlock(2.6, 4 + ((i * 3 + (sd > 0)) % 4), 1.6, { night: true, seed: 50 + i * 2 + (sd > 0) }); b.rotation.y = sd * -Math.PI / 2; b.position.set(sd * 4.6, 0, 2 - i * 4.4); s.add(b); }
  for (let i = 0; i < 5; i++) { const l = lamp(true); l.position.set(-1.9, 0, 2 - i * 5); s.add(l); }
  const bm = beam(45); bm.position.set(3, 0, -40); bm.setPower(0.7); s.add(bm);
  const ms = motes(s, 70, { color: 0x9cff9c, size: 0.12, box: [8, 4, 14], center: [0, 2, -4], seed: 5, opacity: 0.8 });
  return { scene: s, camera: c, update(t) {
    ms.update(t, { fall: 0.25, drift: -0.15, swirl: 0.35 });
    place(c, [0.3, 1.1 + t * 0.05, 4 - t * 0.7], [0, 2.0, -12]);
    return { bloom: 1.0, exposure: 1.05 };
  } };
});
// 8. "ninguém avisa nada": rádio mudo na cozinha
add(M.nada, M.L4, ({ makeStage }) => {
  const { s } = kitchen(makeStage, 'room'); const c = cam(36);
  const rd = radio(); rd.position.set(0.15, 0.775, -1.95); rd.rotation.y = -0.3; s.add(rd);
  const h = makeToonHero(); h.root.position.set(-0.15, 0, -2.55); s.add(h.root);
  return { scene: s, camera: c, update(t) {
    const sh = smooth(range(t, 1.2, 1.5)) - smooth(range(t, 2.4, 2.7)) * 0.3;
    pose(h, t, { neck: [0.25, -0.15, 0.1 * sh], head: [0.15, -0.1, 0.12 * sh], lSh: [0.1 - 0.3 * sh, 0, 0.25 + 0.6 * sh], rSh: [0.1 - 0.3 * sh, 0, -0.25 - 0.6 * sh], lEl: [-0.3 - 1.0 * sh, 0, 0], rEl: [-0.3 - 1.0 * sh, 0, 0] });
    h.tickCape(t, 0.2);
    h.setFace({ eyes: blink(t, [0.8, 2.2]) ? 'closed' : 'open', brow: -0.7, mouth: sh > 0.5 ? 'frown' : 'line', look: [0.3, 0.7] });
    place(c, [0.9, 1.45, -0.2], [-0.1, 1.2, -2.4]);
    return { dof: { focus: 1.9, aperture: 0.006, maxblur: 0.008 }, bloom: 0.6 };
  } };
});
// 9. de manhã, tudo parece normal
add(M.L4, M.kids, ({ makeStage }) => {
  const s = dayStreet(makeStage, 'morning', { seed: 4 }); const c = cam(38);
  const h = makeToonHero(); s.add(h.root);
  const p1 = civ(1), p2 = civ(2); p1.root.position.set(-0.9, 0, -6); p2.root.position.set(0.9, 0, -9); p2.root.rotation.y = Math.PI; s.add(p1.root, p2.root);
  return { scene: s, camera: c, update(t) {
    const w = 1 - smooth(range(t, 0.9, 1.2));
    h.root.position.set(0, 0, -1.2 + Math.min(t, 1.05) * 0.9);
    if (w > 0.01) { pose(h, t, walk(t)); }
    const st = smooth(range(t, 1.1, 1.5)) * (1 - smooth(range(t, 2.1, 2.37)));
    if (w <= 0.01) pose(h, t, { lSh: [-0.2, 0, 2.6 * st + 0.2], rSh: [-0.2, 0, -2.6 * st - 0.2], lEl: [0, 0, 0.5 * st], rEl: [0, 0, -0.5 * st], chest: [-0.15 * st, 0, 0], neck: [-0.2 * st, 0, 0] });
    h.tickCape(t, 0.8);
    h.setFace({ eyes: st > 0.3 ? 'happy' : 'open', mouth: st > 0.3 ? 'open' : 'smile', brow: 0.0, look: [0, 0] });
    p1.root.position.z = -6 + t * 0.8; pose(p1, t, walk(t + 1)); p2.root.position.z = -9 - t * 0.8 + 3; pose(p2, t, walk(t + 2)); p1.setFace({ eyes: 'open', mouth: 'smile' }); p2.setFace({ eyes: 'open', mouth: 'smile' });
    place(c, [0.5, 1.15, 3.2 - t * 0.15], [0, 1.05, -0.5]);
    return { dof: { focus: 3.4, aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 };
  } };
});
// 10. crianças indo para a escola, ruas cheias
add(M.kids, M.L5, ({ makeStage }) => {
  const s = stage(makeStage, 'morning', 8); ground(s, 0x6a9a4a, 200); const c = cam(36);
  road(s, { w: 2.6, len: 60, z: 2.6, rotY: Math.PI / 2 });
  const sc = school(); sc.position.set(0, 0, -4.5); s.add(sc);
  for (let i = 0; i < 4; i++) { const t = tree(1.1, 0x4f9a3a, 30 + i); t.position.set(-5 + i * 3.3 + (i > 1 ? 1.6 : 0), 0, -2.6); s.add(t); }
  skyline(s, { z0: -12, n: 10, seed: 6, x0: -14, step: 3 });
  const pav = new THREE.Mesh(new THREE.PlaneGeometry(60, 2.2), toon(0xb8b2a4)); pav.rotation.x = -Math.PI / 2; pav.position.set(0, 0.004, 0.5); pav.receiveShadow = true; s.add(pav);
  const kids = [0, 1, 2, 3].map(i => { const k = civ(i + 5, { kid: true, bag: [0x2f6fd0, 0xe04040, 0x40a040, 0xe0a020][i] }); k.root.rotation.y = Math.PI / 2; s.add(k.root); return k; });
  const adults = [0, 1, 2].map(i => { const a = civ(i + 2); a.root.rotation.y = -Math.PI / 2; s.add(a.root); return a; });
  return { scene: s, camera: c, update(t) {
    kids.forEach((k, i) => { k.root.position.set(-3.2 + i * 0.75 + t * 0.85 + (i % 2) * 0.2, 0, 0.2 + (i % 2) * 0.55); pose(k, t, walk(t * 1.1 + i)); k.setFace({ eyes: 'open', mouth: i % 2 ? 'grin' : 'smile', look: [0.4, 0] }); });
    adults.forEach((a, i) => { a.root.position.set(3.5 - i * 1.3 - t * 0.8, 0, -0.7 - i * 0.3); pose(a, t, walk(t + i * 0.7)); a.setFace({ eyes: 'open', mouth: 'smile', look: [-0.3, 0] }); });
    place(c, [-0.8 + t * 0.55, 1.05, 5.4], [-0.6 + t * 0.6, 0.9, 0]);
    return { dof: { focus: 5.2, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.4 };
  } };
});
// 11. meio-dia: ar pesado
add(M.L5, M.metal, ({ makeStage }) => {
  const s = dayStreet(makeStage, 'noon', { seed: 8 }); s.fog = new THREE.Fog(0xe8d8a0, 6, 30); const c = cam(38);
  const h = makeToonHero(); s.add(h.root);
  const ms = motes(s, 40, { color: 0xfff2b0, size: 0.06, box: [5, 3, 6], center: [0, 1.6, -1], seed: 9, opacity: 0.5 });
  return { scene: s, camera: c, update(t) {
    h.root.position.set(0, 0, -2 + t * 0.55);
    const wp = walk(t * 0.75, 5.2, 0.32); const wipe = smooth(range(t, 1.6, 2.0)) * (1 - smooth(range(t, 3.0, 3.4)));
    pose(h, t, { ...wp, rSh: [lerp(wp.rSh[0], -2.4, wipe), 0, lerp(-0.18, -0.9, wipe)], rEl: [lerp(-0.35, -1.6, wipe), 0, 0], neck: [0.1, 0, 0] });
    h.tickCape(t, 0.3);
    h.setFace({ eyes: blink(t, [1.0, 3.6]) ? 'closed' : 'open', brow: -0.6, mouth: 'wavy', look: [0, -0.3], sweat: 1 });
    ms.update(t, { fall: 0.1, drift: 0.05 });
    place(c, [0.35, 1.3, h.root.position.z + 2.9], [0, 1.25, h.root.position.z]);
    return { dof: { focus: 2.9, aperture: 0.003, maxblur: 0.008 }, bloom: 0.5, exposure: 1.05 };
  } };
});
// 12. gosto metálico na boca (close)
add(M.metal, M.L6, ({ makeStage }) => {
  const s = dayStreet(makeStage, 'noon', { seed: 8 }); s.fog = new THREE.Fog(0xe8d8a0, 6, 30); const c = cam(34);
  const h = makeToonHero(); h.root.position.set(0, 0, 0); s.add(h.root);
  return { scene: s, camera: c, update(t) {
    const k = smooth(range(t, 0.15, 0.45));
    pose(h, t, { neck: [0.05, 0, 0.1 * k], head: [0.08, 0.1 * k, 0.08 * k], rSh: [lerp(0.05, -1.3, k), 0, -0.35], rEl: [lerp(-0.25, -1.9, k), 0, 0], chest: [0.08 * k, 0, 0] });
    h.tickCape(t, 0.3);
    h.setFace({ eyes: t > 1.2 && t < 1.4 ? 'closed' : 'open', brow: -1, mouth: k > 0.5 ? 'tongue' : 'line', look: [-0.2, 0.3], sweat: 1 });
    const sh = shake(t, 1.5);
    place(c, [0.25 + sh[0], 1.5 + sh[1], 2.4 - t * 0.12], [0, 1.32, 0]);
    return { dof: { focus: 1.5, aperture: 0.01, maxblur: 0.012 }, bloom: 0.45, exposure: 1.05 };
  } };
});
// 13. ESCOLHA 1 · A: fechar as janelas
add(M.L6, M.b1, ({ makeStage }) => {
  const s = stage(makeStage, 'roomDay', 3); const c = cam(38);
  const rm = room(s, { w: 5, d: 4, h: 2.8, wall: 0xd8c8a0, floor: 0x9a7048, winX: 0.3 });
  skyline(s, { z0: -9, n: 5, seed: 22, x0: -3, step: 2.6, hmin: 2, hmax: 6 });
  const tb = table(); tb.position.set(-1.5, 0, -1.2); s.add(tb);
  const h = makeToonHero(); h.root.position.set(0.95, 0, -2.35); s.add(h.root);
  return { scene: s, camera: c, update(t) {
    const think = 1 - smooth(range(t, 1.0, 1.3));
    const reach = smooth(range(t, 1.3, 1.8)), pull = smooth(range(t, 1.9, 3.0)), turn = smooth(range(t, 3.6, 4.1));
    h.root.rotation.y = lerp(Math.PI - 0.5, Math.PI * 0.15, turn);
    const armA = { rSh: [-1.0, 0, -0.1], rEl: [-1.9, 0, 0], lSh: [0.05, 0, 0.3], neck: [-0.1, -0.2, 0], head: [-0.1, -0.1, 0.1] };
    const armR = { lSh: [-1.4 * reach, 0, 0.3 + 0.5 * pull], lEl: [-0.2, 0, 0], rSh: [-0.2, 0, -0.25] };
    const armT = { lSh: [0.05, 0, 0.2], rSh: [-0.6, 0, -0.3], rEl: [-1.4, 0, 0] };
    const P = turn > 0 ? lerpP(armR, armT, turn) : think > 0 ? lerpP(armR, armA, think) : armR;
    pose(h, t, P); h.tickCape(t, 0.2);
    h.setFace({ eyes: blink(t, [0.6, 3.3]) ? 'closed' : 'open', brow: think > 0.5 ? -0.4 : 0.4, mouth: turn > 0.5 ? 'smile' : 'line', look: think > 0.5 ? [0.5, -0.5] : [-0.6, 0] });
    rm.userData.sash.position.x = rm.userData.win.x + rm.userData.win.w / 2 - 0.02 + 0.68 * (1 - pull);
    place(c, [lerp(2.3, 2.1, t / 6), 1.5, lerp(0.1, -0.2, t / 6)], [0.55, 1.15, -2.6]);
    return { dof: { focus: 3.0, aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 };
  } };
});
function lerpP(a, b, k) { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) { const va = a[key] || STAND[key] || [0, 0, 0], vb = b[key] || STAND[key] || [0, 0, 0]; o[key] = va.map((v, i) => lerp(v, vb[i], k)); } return o; }
// 14. ESCOLHA 1 · B: ver o incêndio da ponte ferroviária
add(M.b1, M.t1, ({ makeStage }) => {
  const s = stage(makeStage, 'after', 6); setSky(s, 0x4a5a78, 0x8a90a0, 0xd8a888, 0x707070); const c = cam(38);
  const gnd = ground(s, 0x5a7a4a, 300); gnd.position.y = -6.5;
  const br = bridge(16); s.add(br);
  const r = reactor({ broken: true }); r.position.set(-6, -6.5, -34); r.scale.setScalar(2); s.add(r);
  skyline(s, { z0: -40, n: 10, seed: 9, x0: -30, step: 6, hmin: 4, hmax: 9 }).forEach(b => b.position.y = -6.5);
  const plume = []; for (let i = 0; i < 14; i++) { const g = mk(new THREE.IcosahedronGeometry(1, 1), toon(0x4a4a50), [0, 0, 0], 0.03); s.add(g); plume.push(g); }
  const people = [0, 1, 2, 3, 4].map(i => { const p = civ(i + 1); p.root.position.set(-2.4 + i * 0.95 + (i > 1 ? 0.9 : 0), 0, -0.75); p.root.rotation.y = Math.PI + (i - 2) * 0.08; s.add(p.root); return p; });
  const h = makeToonHero(); h.root.position.set(0.55, 0, -0.65); h.root.rotation.y = Math.PI - 0.35; s.add(h.root);
  return { scene: s, camera: c, update(t) {
    r.userData.flames.forEach((f, i) => f.scale.setScalar(0.6 + 0.3 * Math.sin(t * 11 + i)));
    plume.forEach((g, i) => { const p = ((t * 0.08 + i / 14) % 1); g.position.set(-6 + 1.2 + p * 7, -6.5 + 6 + p * 14, -34 + Math.sin(i) * 1.5); g.scale.setScalar(1 + p * 3.5); });
    people.forEach((p, i) => { pose(p, t + i, i === 3 ? { rSh: [-1.6, 0, -0.3], rEl: [-0.1, 0, 0] } : {}); });
    pose(h, t, { lSh: [-1.7, 0, 0.25], lEl: [0, 0, 0], neck: [-0.1, 0.4, 0], head: [0, 0.3, 0] }); h.tickCape(t, 1.2);
    h.setFace({ eyes: 'open', mouth: 'grin', brow: 0.2, look: [-0.8, 0] });
    place(c, [lerp(1.5, 1.2, t / 5), 1.85, 3.4], [-2.4, 0.2, -30]);
    return { dof: { focus: 4.2, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.6 };
  } };
});
// cronômetro: herói pensando (olhos indo de um lado para o outro)
function thinkShot({ makeStage }, variant = 0) {
  const s = stage(makeStage, 'night', 3); setSky(s, 0x10131c, 0x1a2234, 0x2a3048, 0x10131c); const c = cam(34);
  const h = makeToonHero(); s.add(h.root);
  const spot = new THREE.SpotLight(0xfff0d0, 18, 8, 0.5, 0.6, 1.5); spot.position.set(0.5, 4, 2.5); spot.target = h.root; s.add(spot);
  return { scene: s, camera: c, update(t) {
    const side = Math.sin(t * 5.5) > 0 ? 1 : -1;
    pose(h, t, { rSh: [-1.2, 0, -0.35], rEl: [-2.1, 0, 0], neck: [0.05, 0.12 * side, 0.05], head: [0.05, 0.1 * side, 0.05 * side] });
    h.tickCape(t, 0.2);
    h.setFace({ eyes: 'open', brow: -0.7, mouth: variant ? 'wavy' : 'line', look: [0.85 * side, -0.2], sweat: 1 });
    place(c, [0, 1.3, 2.3 - t * 0.15], [0, 1.25, 0]);
    return { bloom: 0.4 };
  } };
}
add(M.t1, M.L7, (a) => thinkShot(a, 0));
// 16. A! poeira radioativa caindo como neve lá fora; o herói seguro atrás do vidro
add(M.L7, M.lave, ({ makeStage }) => {
  const { s, h, rm } = facadeScene(makeStage, 'grey'); const c = cam(36);
  rm.userData.sash.position.x = rm.userData.win.x + rm.userData.win.w / 2 - 0.02;
  const dust = motes(s, 90, { color: 0xc8ffc8, size: 0.07, box: [6, 5, 3.2], center: [0, 1.6, -5.2], seed: 13, opacity: 0.85 });
  return { scene: s, camera: c, update(t) {
    dust.update(t, { fall: 0.45, drift: 0.04, swirl: 0.25 });
    pose(h, t, { lSh: [-1.1, 0, 0.15], lEl: [-0.5, 0, 0], neck: [-0.05, 0, 0] }); h.tickCape(t, 0.1);
    h.setFace({ eyes: blink(t, [2.2]) ? 'closed' : 'open', brow: -0.4, mouth: 'line', look: [Math.sin(t * 0.8) * 0.5, -0.3] });
    place(c, [lerp(0.5, 0.15, t / 5), 1.55, lerp(-5.6, -4.9, t / 5)], [0, 1.4, -2.45]);
    return { dof: { focus: 2.6, aperture: 0.004, maxblur: 0.008 }, bloom: 0.8 };
  } };
});
// 17. lave tudo o que ela tocou
add(M.lave, M.L8, ({ makeStage }) => {
  const s = stage(makeStage, 'roomDay', 3); const c = cam(38);
  room(s, { w: 5, d: 4, h: 2.8, wall: 0x9ac8c8, floor: 0xd8d0c0, win: false });
  const sk = sink(); sk.position.set(0, 0, -2.6); s.add(sk);
  const h = makeToonHero(); h.root.position.set(0, 0, -1.9); h.root.rotation.y = Math.PI; s.add(h.root);
  const drops = motes(s, 26, { color: 0xdff4ff, size: 0.05, box: [0.5, 0.4, 0.4], center: [0.05, 0.98, -2.55], seed: 21, opacity: 0.9 });
  const shoe = mk(new THREE.SphereGeometry(0.07, 16, 10), toon(0x5a3a22), [0, 0, 0], 0.006); shoe.scale.set(0.9, 0.6, 1.6); s.add(shoe);
  return { scene: s, camera: c, update(t) {
    const scrub = Math.sin(t * 9) * 0.15;
    pose(h, t, { lSh: [-1.1 + scrub, 0, 0.35], rSh: [-1.1 - scrub, 0, -0.35], lEl: [-0.7, 0, 0], rEl: [-0.7, 0, 0], neck: [0.35, 0, 0], head: [0.2, 0, 0], chest: [0.15, 0, 0] });
    h.tickCape(t, 0.1);
    sk.userData.water.scale.y = 1 + Math.sin(t * 30) * 0.05; drops.update(t * 3, { fall: 0.8, swirl: 0.05 });
    shoe.position.set(0.02 + scrub * 0.15, 0.93, -2.5); shoe.rotation.set(0, t * 0.5, scrub);
    const k = easeInOut(range(t, 0, 3.6));
    place(c, [lerp(1.7, 1.2, k), 1.65, lerp(-0.6, -1.0, k)], [0, 1.1, -2.3]);
    h.setFace({ eyes: 'open', brow: 0.4, mouth: 'line', look: [0, 0.6] });
    return { dof: { focus: 1.9, aperture: 0.004, maxblur: 0.008 }, bloom: 0.5 };
  } };
});
// 18. Dia 2, 14h. O silêncio acabou
add(M.L8, M.mil, ({ makeStage }) => {
  const s = dayStreet(makeStage, 'after', { seed: 11 }); const c = cam(40);
  const h = makeToonHero(); h.root.position.set(0.3, 0, 2.3); h.root.rotation.y = Math.PI; s.add(h.root);
  const dust = motes(s, 30, { color: 0xd8c8a8, size: 0.25, box: [6, 0.6, 10], center: [0, 0.3, -6], seed: 31, opacity: 0.0 });
  return { scene: s, camera: c, update(t) {
    const ts = M.sil + 0.3 - M.L8, q = t > ts ? Math.min(1, (t - ts) / 1.2) : 0;
    const turn = smooth(range(t, ts + 0.3, ts + 0.8));
    pose(h, t, { neck: [0, -0.6 * turn, 0], head: [0, -0.4 * turn, 0], chest: [0, -0.2 * turn, 0] }); h.tickCape(t, 0.6 + q);
    h.setFace({ eyes: 'open', wide: q, brow: -0.5 * q, mouth: q > 0.3 ? 'o' : 'line', look: [-0.7 * turn, 0] });
    dust.forEach(d => d.material.opacity *= q * 0.5); dust.update(t, { drift: 0.1 }); dust.forEach(d => d.material.opacity *= q * 0.6);
    const sh = shake(t * 3, 8 * q);
    place(c, [0 + sh[0] * 2, 0.8 + sh[1] * 2, 5.5 - t * 0.12], [0, 1.4, -10]);
    return { bloom: 0.4 };
  } };
});
// 19. mais de mil ônibus invadem a cidade
add(M.mil, M.L9, ({ makeStage }) => {
  const s = dayStreet(makeStage, 'after', { seed: 11, lamps: false }); const c = cam(36);
  const colors = [0xe8c440, 0xe8c440, 0x4a8ad0, 0xe8c440, 0xd8d0c0];
  const buses = []; for (let i = 0; i < 14; i++) { const b = bus(colors[i % 5]); b.position.x = 0.75; s.add(b); buses.push(b); }
  const h = makeToonHero(); h.root.position.set(-2.0, 0, -0.6); h.root.rotation.y = 0.9; s.add(h.root);
  return { scene: s, camera: c, update(t) {
    buses.forEach((b, i) => { b.position.z = -6 - i * 4 + t * 3.2; b.position.y = Math.abs(Math.sin(t * 9 + i)) * 0.01; });
    pose(h, t, { neck: [0, -0.5, 0], head: [-0.05, -0.3, 0] }); h.tickCape(t, 0.8);
    h.setFace({ eyes: 'open', wide: 0.7, brow: -0.3, mouth: 'o', look: [0.6, 0] });
    const sh = shake(t * 2, 3);
    place(c, [-1.5 + sh[0], 0.9 + sh[1], 5.0 - t * 0.2], [0.2, 1.0, -6]);
    return { dof: { focus: 4, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.5 };
  } };
});
// 20. alto-falante: "levem só os documentos… três dias"
add(M.L9, M.L10, ({ makeStage }) => {
  const s = dayStreet(makeStage, 'after', { seed: 14, trees: true }); const c = cam(38);
  const sp = speakerPole(); sp.position.set(1.2, 0, -0.5); s.add(sp);
  const rings = []; for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 6, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true })); r.position.set(1.2, 3.0, -0.2); s.add(r); rings.push(r); }
  const people = [0, 1, 2, 3].map(i => { const p = civ(i + 7); p.root.position.set(-1.6 + i * 0.9, 0, -2.2 - (i % 2) * 0.6); p.root.rotation.y = 0.3; s.add(p.root); return p; });
  const suit = people.map((p, i) => hold(p, 'r', i % 2 ? folder() : box(0.32, 0.24, 0.1, toon(0x6a3a22), [0, 0, 0], 0.006), i % 2 ? [0, -0.1, 0.06] : [0, -0.15, 0]));
  const h = makeToonHero(); h.root.position.set(-0.3, 0, -0.6); h.root.rotation.y = 0.2; s.add(h.root);
  const fd = hold(h, 'r', folder(), [0.02, -0.08, 0.08], [0.2, 0, 0]);
  return { scene: s, camera: c, update(t) {
    rings.forEach((r, i) => { const p = ((t * 0.9 + i / 4) % 1); r.scale.setScalar(0.5 + p * 4); r.material.opacity = (1 - p) * 0.7; r.rotation.y = 0.4; });
    people.forEach((p, i) => { pose(p, t + i, { rSh: [0.05, 0, -0.15], rEl: [-0.2, 0, 0], neck: [-0.1, 0.4, 0] }); p.setFace({ eyes: 'open', mouth: 'line', brow: -0.4, look: [0.5, -0.4] }); });
    const lift = smooth(range(t, 1.4, 1.8));
    pose(h, t, { rSh: [lerp(0.05, -1.1, lift), 0, -0.2], rEl: [lerp(-0.25, -1.1, lift), 0, 0], neck: [-0.15, 0.5, 0], head: [-0.1, 0.2, 0] }); h.tickCape(t, 0.6);
    h.setFace({ eyes: 'open', brow: 0.2, mouth: 'line', look: [0.6, -0.5] });
    const k = easeInOut(range(t, 0.3, 2.6));
    place(c, [lerp(0.4, 0.9, k), lerp(1.3, 1.5, k), lerp(2.0, 3.4, k)], [lerp(1.2, -0.1, k), lerp(3.0, 1.25, k), lerp(-0.5, -1.2, k)]);
    return { dof: { focus: lerp(3, 4, k), aperture: 0.002, maxblur: 0.006 }, bloom: 0.45 };
  } };
});
// 21. ESCOLHA 2 · A: leite e comida da geladeira
add(M.L10, M.b2, ({ makeStage }) => {
  const { s } = kitchen(makeStage, 'roomDay'); const c = cam(38);
  const fr = fridge(); fr.position.set(-1.3, 0, -2.45); s.add(fr);
  for (let i = 0; i < 3; i++) { const m = milk(); m.position.set(-1.5 + i * 0.18, 0.96, -2.3); s.add(m); }
  const bag = mk(new THREE.CapsuleGeometry(0.15, 0.15, 4, 12), toon(0x4a7a3a), [0.35, 0.95, -1.9], 0.008); s.add(bag);
  const h = makeToonHero(); h.root.position.set(-0.35, 0, -1.65); s.add(h.root);
  const mk1 = hold(h, 'l', milk(), [0, -0.12, 0.04]);
  return { scene: s, camera: c, update(t) {
    const tA = M.a2 - M.L10, grab = smooth(range(t, tA, tA + 0.5)), turn = smooth(range(t, tA + 0.6, tA + 1.2));
    h.root.rotation.y = lerp(-Math.PI * 0.7, 0.5, turn);
    mk1.visible = grab > 0.5;
    pose(h, t, { lSh: [lerp(-1.3, -0.9, turn), 0, 0.25], lEl: [lerp(-0.2, -0.9, turn), 0, 0], rSh: [-0.2, 0, -0.3], neck: [0.1, 0, 0] }); h.tickCape(t, 0.2);
    h.setFace({ eyes: t < tA ? (blink(t, [0.5]) ? 'closed' : 'open') : 'happy', brow: 0.1, mouth: t < tA ? 'line' : 'grin', look: [-0.4, 0] });
    place(c, [lerp(0.9, 1.1, t / 5), 1.4, 0.6], [-0.6, 1.1, -2.1]);
    return { dof: { focus: 2.7, aperture: 0.002, maxblur: 0.006 }, bloom: 0.45 };
  } };
});
// 22. ESCOLHA 2 · B: obedecer e levar só os documentos
add(M.b2, M.t2, ({ makeStage }) => {
  const s = dayStreet(makeStage, 'after', { seed: 16 }); const c = cam(38);
  const b = bus(0xe8c440); b.position.set(1.0, 0, -5); s.add(b);
  const h = makeToonHero(); s.add(h.root);
  const fd = hold(h, 'r', folder(), [0.02, -0.08, 0.08], [0.2, 0, 0]);
  return { scene: s, camera: c, update(t) {
    h.root.position.set(-0.2, 0, 1.0 - t * 0.85); h.root.rotation.y = Math.PI;
    const wp = walk(t); pose(h, t, { ...wp, rSh: [-0.9, 0, -0.2], rEl: [-1.2, 0, 0] }); h.tickCape(t, 1);
    h.setFace({ eyes: 'open', brow: 0.5, mouth: 'line' });
    place(c, [-1.1, 1.3, h.root.position.z + 2.6], [0.2, 1.2, h.root.position.z - 2]);
    return { dof: { focus: 2.8, aperture: 0.002, maxblur: 0.006 }, bloom: 0.45 };
  } };
});
add(M.t2, M.L11, (a) => thinkShot(a, 1));
// 24. o leite absorve iodo radioativo
add(M.L11, 89.98, ({ makeStage }) => {
  const { s, tb } = kitchen(makeStage, 'roomDay'); const c = cam(32);
  const m = milk(); m.position.set(0, 0.775, -1.9); m.scale.setScalar(1.4); s.add(m);
  const glow = glowSprite(0x9cff6a, 0.9); glow.position.set(0, 0.95, -1.9); s.add(glow);
  const ms = motes(s, 50, { color: 0x9cff6a, size: 0.05, box: [1.2, 0.8, 1.2], center: [0, 1.05, -1.9], seed: 41, opacity: 0.9 });
  return { scene: s, camera: c, update(t) {
    const k = smooth(range(t, M.iodo - M.L11 - 0.6, M.iodo - M.L11 + 0.6));
    ms.forEach((p, i) => { const [a, b, cc, d] = p.userData.p; const pull = clamp((t * 0.35 + d) % 1); const r = (1 - pull) * 0.6; p.position.set(Math.cos(a * 6.28 + t) * r, 0.95 + (b - 0.5) * 0.6 * (1 - pull), -1.9 + Math.sin(a * 6.28 + t) * r); p.material.opacity = 0.9 * (1 - pull * 0.6); });
    glow.material.opacity = 0.25 + 0.65 * k; glow.scale.setScalar(0.6 + 0.6 * k + 0.05 * Math.sin(t * 12));
    m.children[0].material.emissive = new THREE.Color(0x3aff2a).multiplyScalar(0.6 * k);
    place(c, [lerp(0.6, 0.38, t / 4), lerp(1.1, 1.02, t / 4), lerp(-1.0, -1.25, t / 4)], [0, 0.95, -1.9]);
    return { dof: { focus: 0.75, aperture: 0.012, maxblur: 0.012 }, bloom: 1.0 };
  } };
});
// 25. ... e vai direto para a tireoide
add(89.98, M.L12, ({ makeStage }) => {
  const s = stage(makeStage, 'night', 3); setSky(s, 0x04140c, 0x0a2a1a, 0x103a24, 0x04140c); const c = cam(34);
  const h = makeToonHero(); s.add(h.root);
  const thy = new THREE.Group(); h.j.chest.add(thy); thy.position.set(0, 0.25, 0.16);
  const gm = new THREE.MeshBasicMaterial({ color: 0x9cff6a, transparent: true, opacity: 0.9, toneMapped: false });
  for (const sd of [-1, 1]) { const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), gm); lobe.scale.set(0.8, 1.4, 0.5); lobe.position.set(sd * 0.032, 0, 0); thy.add(lobe); }
  const gl = glowSprite(0x9cff6a, 0.2); thy.add(gl);
  const ms = motes(s, 30, { color: 0x9cff6a, size: 0.025, box: [1, 1, 1], center: [0, 1.3, 0.4], seed: 51, opacity: 0.8 });
  return { scene: s, camera: c, update(t) {
    const k = smooth(range(t, M.tir - 89.98 - 0.4, M.tir - 89.98 + 0.2));
    ms.forEach((p, i) => { const [a, b, cc, d] = p.userData.p; const pull = clamp((t * 0.5 + d) % 1); p.position.set((a - .5) * (1 - pull) * 1.2, 1.17 + (b - .5) * (1 - pull) * 0.8, 0.18 + (1 - pull) * 0.4); });
    gm.opacity = 0.4 + 0.55 * k; gl.material.opacity = 0.3 + 0.7 * k; gl.scale.setScalar(0.12 + 0.14 * k + 0.02 * Math.sin(t * 14));
    const hand = smooth(range(t, 1.0, 1.4));
    pose(h, t, { rSh: [lerp(0.05, -1.5, hand), 0, lerp(-0.2, 0.2, hand)], rEl: [lerp(-0.25, -1.9, hand), 0, 0], neck: [-0.15, 0, 0], head: [-0.05, 0, 0] }); h.tickCape(t, 0.2);
    h.setFace({ eyes: 'open', wide: 0.8, brow: -0.8, mouth: 'wavy', look: [0, 0.8], sweat: 1 });
    place(c, [0, 1.25, lerp(1.75, 1.5, t / 2.5)], [0, 1.28, 0]);
    return { bloom: 0.6 };
  } };
});
// 26. você entra no ônibus... e sobrevive
add(M.L12, M.L13, ({ makeStage }) => {
  const s = dayStreet(makeStage, 'after', { seed: 18 }); const c = cam(38);
  const b = bus(0xe8c440); b.position.set(1.15, 0, -1.2); s.add(b);
  const door = box(0.03, 0.75, 0.4, toon(0x1a1a20), [0.64, 0.55, -0.1], 0); s.add(door);
  const h = makeToonHero(); s.add(h.root);
  const ms = motes(s, 1, { size: 0.01 });
  return { scene: s, camera: c, update(t) {
    const wk = clamp(t / 1.3), wave = smooth(range(t, 1.5, 1.8)) * (1 - smooth(range(t, 2.4, 2.6))), gone = t > 2.65, go = Math.max(0, t - 2.6);
    h.root.visible = !gone;
    h.root.position.set(lerp(-0.6, 0.45, wk), t > 1.3 ? 0.12 : 0, lerp(1.4, -0.1, wk));
    h.root.rotation.y = t < 1.3 ? 2.5 : lerp(2.5, 0.3, smooth(range(t, 1.3, 1.6)));
    if (t < 1.3) pose(h, t, walk(t)); else pose(h, t, { rSh: [-0.3, 0, lerp(-0.2, -2.6, wave)], rEl: [0, 0, -0.4 * Math.sin(t * 18) * wave], lSh: [0.05, 0, 0.2] });
    h.tickCape(t, 0.6);
    h.setFace({ eyes: t > 1.5 ? 'happy' : 'open', mouth: t > 1.5 ? 'grin' : 'line', brow: 0.2 });
    b.position.z = -1.2 - go * go * 1.6; door.position.z = b.position.z + 1.1; door.visible = go < 0.01;
    place(c, [-1.4, 1.25, 3.3], [0.4, 1.1, -0.8]);
    return { dof: { focus: 3.4, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.5 };
  } };
});
// 27. três dias viraram quarenta anos (cidade envelhecendo)
add(M.L13, M.vazia, ({ makeStage }) => {
  const s = stage(makeStage, 'after', 8); const c = cam(36);
  const gnd = ground(s, 0x6a8a4a, 200);
  const blk = panelBlock(6, 6, 2, { seed: 77, wall: '#d8d2c4' }); blk.position.set(0, 0, -5); s.add(blk);
  const blk2 = panelBlock(4, 4.5, 2, { seed: 79, wall: '#c9c4b8' }); blk2.position.set(-6, 0, -7); s.add(blk2);
  const trees = []; for (let i = 0; i < 12; i++) { const t = tree(1, 0x4f8a3a, 60 + i); t.position.set(-4.5 + (i % 6) * 1.8 + (i > 5 ? 0.9 : 0), 0, -1.5 - (i > 5 ? 1.8 : 0) + (i % 2) * 0.4); s.add(t); trees.push(t); }
  const dead = blk.children[0].material[4].clone(); const live = blk.children[0].material[4];
  return { scene: s, camera: c, update(t) {
    const g = smooth(range(t, M.quar - M.L13 - 0.5, M.quar - M.L13 + 1.6));
    trees.forEach((tr, i) => tr.scale.setScalar(lerp(0.2, 1.6 + (i % 3) * 0.3, clamp(g * 1.1 - i * 0.02))));
    const day = 0.5 + 0.5 * Math.sin(t * (2 + g * 10));
    const a = new THREE.Color(0x0a1424), b = new THREE.Color(0x6a94c0);
    setSky(s, a.clone().lerp(b, day).getHex(), new THREE.Color(0x1a2a40).lerp(new THREE.Color(0xa8c4dc), day).getHex(), new THREE.Color(0x2a3a4a).lerp(new THREE.Color(0xe8dcc8), day).getHex(), 0x707060);
    s.userData.key.intensity = 0.6 + 1.8 * day;
    gnd.material.color.set(new THREE.Color(0x6a8a4a).lerp(new THREE.Color(0x4a6a2a), g));
    live.color.set(new THREE.Color(0xffffff).lerp(new THREE.Color(0x7a7a70), g));
    place(c, [0.6, 1.4 + t * 0.05, 7 - t * 0.35], [0, 2.4, -4]);
    return { bloom: 0.4 };
  } };
});
// 28. Pripyat continua vazia: roda-gigante abandonada
add(M.vazia, M.L14, ({ makeStage }) => {
  const s = stage(makeStage, 'grey', 8); ground(s, 0x5a7a3a, 200); const c = cam(36);
  const fw = ferrisWheel(1); fw.position.set(0, 0, -5); s.add(fw);
  for (let i = 0; i < 14; i++) { const t = tree(1.3 + (i % 3) * 0.3, 0x4a7a32, 80 + i); t.position.set(-7 + i * 1.1, 0, -2 - (i % 4) * 2.2 - (Math.abs(i - 7) < 2 ? 4 : 0)); s.add(t); }
  skyline(s, { z0: -16, n: 8, seed: 12, x0: -14, step: 3.6, dead: true });
  return { scene: s, camera: c, update(t) {
    fw.userData.wheel.rotation.z = 0.05 * Math.sin(t * 0.4);
    place(c, [lerp(-1.2, -0.6, t / 3.3), 1.0, lerp(4.5, 3.6, t / 3.3)], [0, 2.8, -5]);
    return { dof: { focus: 8, aperture: 0.001, maxblur: 0.004 }, bloom: 0.3 };
  } };
});
// 29. CTA: congela em preto e branco (só o vermelho fica), comentário IODO
add(M.L14, DUR - 1.35, ({ makeStage }) => {
  const s = stage(makeStage, 'grey', 6); ground(s, 0x5a7a3a, 200); const c = cam(36);
  const fw = ferrisWheel(1); fw.position.set(1.5, 0, -7); s.add(fw);
  for (let i = 0; i < 10; i++) { const t = tree(1.3 + (i % 3) * 0.3, 0x4a7a32, 90 + i); t.position.set(-6 + i * 1.4, 0, -4 - (i % 3) * 1.8); s.add(t); }
  const h = makeToonHero(); s.add(h.root);
  h.root.rotation.y = 0.15;
  pose(h, 0.3, { rSh: [-1.4, 0, -0.1], rEl: [-0.2, 0, 0], lSh: [0.05, 0, 0.35], lEl: [-1.4, 0, 0] }); h.tickCape(1.3, 1);
  h.setFace({ eyes: 'open', brow: 0.3, mouth: 'smile', look: [0, 0] });
  return { scene: s, camera: c, update(t) {
    const tf = M.aman - M.L14;
    if (t > tf) { pose(h, t, { lSh: [0.05, 0, 0.3], rSh: [0.05, 0, -0.3], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0] }); h.setFace({ eyes: blink(t, [tf + 1.2]) ? 'closed' : 'open', brow: 0.5, mouth: 'smile', look: [0, 0] }); h.tickCape(t, 1); }
    place(c, [0.2, 1.35, lerp(3.3, 2.7, easeInOut(t / 6))], [0, 1.2, 0]);
    return { dof: { focus: 3, aperture: 0.002, maxblur: 0.006 }, bloom: 0.3 };
  } };
});
// 30. zoom rápido de volta ao rosto azul: emenda perfeita com o quadro 0
add(DUR - 1.35, DUR, ({ makeStage }) => {
  const { s, h, blue } = facadeScene(makeStage); const c = cam(35);
  return { scene: s, camera: c, update(t) {
    const T = DUR - (DUR - 1.35);
    facePose(h, t); faceExpr(h, 0); h.tickCape(t, 0.3);
    blue.intensity = 14 + Math.sin(t * 9) * 1.5;
    const k = 1 - easeIn(clamp(t / (T - 1 / 30))) ; // 1 = longe, 0 = rosto
    const kk = k * k * (3 - 2 * k);
    place(c, [lerp(FACE0.pos[0], FACE_FAR.pos[0] * 1.3, kk), lerp(FACE0.pos[1], FACE_FAR.pos[1] + 1.2, kk), lerp(FACE0.pos[2], FACE_FAR.pos[2] - 6, kk)], [0, lerp(FACE0.look[1], FACE_FAR.look[1], kk), -2.45]);
    return { bloom: 0.7 };
  } };
});
export const SHOTS = S;

/* ---------- camada 2D, cor e legendas ---------- */
const TAGS = [
  ['26 DE ABRIL · 01:23', 5.85, 7.8, { color: '#ff7a6a' }],
  ['BRILHO AZUL', 10.95, 13.6, { color: '#7fd8ff' }],
  ['REATOR 4', 13.85, 16.6],
  ['RADIAÇÃO INVISÍVEL', 16.85, 20.2, { color: '#a8ffb8' }],
  ['NENHUM ALERTA', 20.6, 23.0, { color: '#ff6a6a' }],
  ['26 DE ABRIL · MANHÃ', 23.3, 25.4, { color: '#ffd23a' }],
  ['AULAS NORMAIS', 25.6, 29.4],
  ['MEIO-DIA', 29.65, 33.7, { color: '#ffd23a' }],
  ['GOSTO DE METAL', 33.95, 36.4, { color: '#c8d4e0' }],
  ['POEIRA RADIOATIVA', 51.4, 54.8, { color: '#a8ffb8' }],
  ['LAVE TUDO', 55.05, 58.5, { color: '#7fd8ff' }],
  ['27 DE ABRIL · 14H', 58.75, 63.3, { color: '#ffd23a' }],
  ['SÓ OS DOCUMENTOS', 69.5, 73.5],
  ['IODO RADIOATIVO', 88.6, 89.95, { color: '#b8ff7a' }],
  ['→ TIREOIDE', 91.5, 92.5, { color: '#b8ff7a' }],
  ['VOCÊ SOBREVIVEU', 94.33, 95.75, { color: '#7fffa0' }],
  ['PRIPYAT CONTINUA VAZIA', 100.65, 103.75],
  ['AMANHÃ: OUTRO DIA IMPOSSÍVEL', 106.8, DUR - 1.4, { color: '#7fd8ff', px: 40 }],
];
const D1 = { L: M.L6, a: M.a1, b: M.b1, t: M.t1, rev: M.L7, title: 'ESCOLHA 1', A: ['Ficar em casa,', 'janelas fechadas', 'e lavar o corpo'], B: ['Subir na ponte', 'para ver o incêndio'], ok: 'A' };
const D2 = { L: M.L10, a: M.a2, b: M.b2, t: M.t2, rev: M.L11, title: 'ESCOLHA 2', A: ['Levar o leite e a', 'comida da geladeira'], B: ['Obedecer e levar', 'só os documentos'], ok: 'B' };
export function OVERLAY(ctx, t) {
  thumb(ctx, t, 0, 3.05); thumb(ctx, t, DUR - 0.3, DUR + 1);
  for (const [s, a, b, o] of TAGS) tag(ctx, t, a, b, s, o);
  decision(ctx, t, D1); decision(ctx, t, D2);
  counter(ctx, t, M.mil, M.L9 - 0.1, 1000, 'ÔNIBUS');
  stamp(ctx, t, M.tres, M.L10 - 0.05, '3 DIAS');
  years(ctx, t, M.L13 + 0.15, M.quar, M.vazia - 0.05);
  commentBox(ctx, t, M.L14 + 0.1, M.iodoW + 0.1, M.aman - 0.1);
  flash(ctx, t, M.expl + 0.25, 0.35, '255,250,235', 0.95);
  flash(ctx, t, M.crash, 0.2, '255,255,255', 0.5);
  flash(ctx, t, M.blue, 0.35, '170,230,255', 0.7);
  flash(ctx, t, M.L7, 0.25, '120,255,150', 0.35); flash(ctx, t, M.L11, 0.25, '120,255,150', 0.35);
  flash(ctx, t, M.L13, 0.18, '255,255,255', 0.6); flash(ctx, t, M.L14, 0.15, '255,255,255', 0.6);
}
export function GRADE(t) {
  const bw = t >= M.L14 && t < DUR - 1.35 ? 1 : 0;
  return { bw };
}
// sem legenda quando os dois cartões estão na tela (cronômetro e revelação)
export function NOCAP(t) { return (t >= M.a1 && t < M.L7 + 1.4) || (t >= M.a2 && t < M.L11 + 1.4); }
