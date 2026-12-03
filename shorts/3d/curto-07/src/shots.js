// Curto 7 — Tsunami de 2004 (Tailândia), em 3D cartoon. Cada cena: { start, end, build } com update(t local).
import * as THREE from 'three';
import { makeToonHero, makeToonPerson, toon } from './toon.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, cam, place, shake } from './anim.js';
import { M, DUR } from './timing.js';
import { stage, setSky, motes, box, mk, road } from './sets.js';
import { house, wave, smokeColumn } from './sets6.js';
import { beach, fish, palm, umbrella, towel, hotel, jeep, car, hill, flood } from './sets7.js';
import { tag, bigWord, thumb, decision, commentBox, flash } from './ui.js';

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
const run = (t) => walk(t, 9, 0.7);
const blink = (t, at) => at.some(a => t > a && t < a + 0.13);
const SK = [0xf0c8a0, 0xd8a47a, 0xa8714a, 0xf4d4b4, 0xc68c5e];
const SH = [0x3ac0e0, 0xf06a8a, 0xf0c030, 0x7ad06a, 0xff8a4a, 0xffffff, 0x8a6ae0];
const PA = [0x2a5a9a, 0xe0a050, 0x3a3a3a, 0x40a0a0];
const HA = [0x3a2414, 0x8a5a2a, 0x1a1414, 0xe8c070, 0x5a3018];
function civ(i, o = {}) { return makeToonPerson({ skin: SK[i % 5], shirt: SH[(i * 3 + 1) % 7], pants: PA[i % 4], hair: HA[(i * 2) % 5], shoes: 0x2a2220, ...o }); }
const LIE = { lHip: [0, 0, 0.1], rHip: [0, 0, -0.1], lSh: [0.1, 0, 0.5], rSh: [0.1, 0, -0.5], lEl: [-0.2, 0, 0], rEl: [-0.2, 0, 0] };
function lie(p, x, z, rotY = 0) { p.root.position.set(x, 0.12, z); p.root.rotation.set(-Math.PI / 2, rotY, 0, 'YXZ'); p.blob.visible = false; }
const SIT = { lHip: [-1.5, 0, 0.06], rHip: [-1.5, 0, -0.06], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0], lSh: [-0.3, 0, 0.15], rSh: [-0.3, 0, -0.15], lEl: [-0.9, 0, 0], rEl: [-0.9, 0, 0] };
const POINT = { rSh: [-1.55, 0, -0.15], rEl: [0, 0, 0] };
const hp = (h) => { const v = new THREE.Vector3(); h.root.getWorldPosition(v); return v; };

/* ---------- cenário base: praia tropical ---------- */
const UMB = [0xe84a4a, 0x3a8ae0, 0xf0c030, 0x3ab07a, 0xf06a8a];
function beachScene(makeStage, { shore = -4, crowd = 0, seed = 1, umbrellas = 10, town = true, palms = true, shadow = 12, lying = 0 } = {}) {
  const s = stage(makeStage, 'morning', shadow); setSky(s, 0x2a86de, 0x76bef2, 0xe6f6fa, 0xc8e0e0);
  s.userData.key.position.set(-4, 7, 5); s.userData.key.intensity = 2.8;
  const b = beach(s, { shore });
  const props = [];
  if (palms) for (let i = 0; i < 14; i++) { const p = palm(3.6 + (i % 3) * 0.7, i + 3, (i % 2 ? 0.3 : -0.25)); p.position.set(-26 + i * 4 + ((i * 7) % 3) * 0.6, 0, 7.5 + (i % 3) * 1.4); p.rotation.y = i * 1.3; s.add(p); props.push(p); }
  for (let i = 0; i < umbrellas; i++) { const u = umbrella(UMB[i % 5]); const x = -12 + (i * 5.3) % 24, z = 0.5 + ((i * 3.7) % 4.5); u.position.set(x, 0, z); u.rotation.z = (i % 2 ? 0.08 : -0.06); s.add(u); const tw = towel(UMB[(i + 2) % 5]); tw.position.set(x + 0.7, 0, z + 0.4); tw.rotation.y = 0.2 * (i % 3 - 1); s.add(tw); props.push(u, tw); }
  if (town) {
    for (let i = 0; i < 5; i++) { const ho = hotel({ floors: 5 + (i % 3) * 2, w: 7 + (i % 2) * 2, d: 6, seed: i + 1, balconies: true }); ho.position.set(-24 + i * 12, 0, 18 + (i % 2) * 3); ho.rotation.y = Math.PI; s.add(ho); props.push(ho); }
    for (let i = 0; i < 12; i++) { const hs = house(1.6 + (i % 3) * 0.4, 1.8 + (i % 4) * 0.5, 1.6, 30 + i); hs.position.set(-27 + i * 4.6, 0, 13 + (i % 2) * 1.2); hs.rotation.y = Math.PI; s.add(hs); }
    const hl = hill(22); hl.position.set(14, 0, 60); s.add(hl);
  }
  const people = []; for (let i = 0; i < crowd; i++) { const p = civ(i + seed, i % 4 === 1 ? { cap: 0xf4f0e4 } : {}); s.add(p.root); people.push(p); }
  const lyers = []; for (let i = 0; i < lying; i++) { const p = civ(i + seed + 20); s.add(p.root); const x = -10 + (i * 4.7) % 20, z = 1.2 + ((i * 2.9) % 3.5); lie(p, x, z, (i % 2 ? 0.3 : -0.2)); lyers.push(p); }
  const h = makeToonHero(); s.add(h.root);
  return { s, b, people, lyers, h, props };
}
// peixes espalhados na areia molhada
function fishes(s, n, zr = [-14, -6], xr = [-6, 6], seed = 1) { const out = []; for (let i = 0; i < n; i++) { const f = fish(i + seed); f.position.set(xr[0] + ((i * 37 + seed * 11) % 100) / 100 * (xr[1] - xr[0]), 0, zr[0] + ((i * 53 + seed * 7) % 100) / 100 * (zr[1] - zr[0])); f.rotation.y = i * 1.7; s.add(f); out.push(f); } return out; }
function flop(fs, t) { fs.forEach((f, i) => { const ph = f.userData.ph, k = Math.max(0, Math.sin(t * 7 + ph)); f.position.y = k * 0.12; f.rotation.z = Math.sin(t * 14 + ph) * 0.5 * (0.4 + k); }); }
function lyerPose(ls, t) { ls.forEach((p, i) => { p.setPose({ ...LIE, chest: [idle(t + i), 0, 0] }); p.setFace({ eyes: 'closed', mouth: i % 2 ? 'smile' : 'line' }); }); }

// 1 / 24: gancho — rosto do herói na areia molhada, o mar sumiu atrás dele e todos vão atrás do mar
const FACE0 = { pos: [0.03, 1.5, -0.15], look: [0, 1.27, -2] };
const FACE_FAR = { pos: [1.4, 3.6, 5.5], look: [0, 0.6, -14] };
function hookScene(makeStage) {
  const r = beachScene(makeStage, { shore: -60, crowd: 10, seed: 2, umbrellas: 6 }); r.h.root.position.set(0, 0, -2);
  r.fs = fishes(r.s, 22, [-24, -6], [-8, 8], 3);
  return r;
}
function hookUpdate(r, t) {
  const { h, people, b, fs } = r;
  b.setShore(-60, t); flop(fs, t);
  pose(h, t, { neck: [-0.15, 0.15, 0], head: [-0.1, 0.1, 0], lSh: [0.1, 0, 0.25], rSh: [0.1, 0, -0.25], lEl: [-0.5, 0, 0], rEl: [-0.5, 0, 0] }); h.tickCape(t, 0.6);
  h.setFace({ eyes: 'open', wide: 0.6, brow: -0.7, mouth: 'wavy', look: [0.25, -0.6], sweat: 0.6 });
  people.forEach((p, i) => { const z = -4.5 - (i % 5) * 1.6 - t * 1.1; p.root.position.set(-5 + i * 1.1 + Math.sin(i) * 0.4, 0, z); p.root.rotation.y = Math.PI + (i % 3 - 1) * 0.15; pose(p, t + i * 0.37, walk(t * 1.2 + i)); p.setFace({ eyes: 'open', mouth: 'smile' }); });
}

/* ---------- cenas ---------- */
const S = [];
const add = (start, end, build) => S.push({ start, end, build });

add(0, M.data, ({ makeStage }) => {
  const r = hookScene(makeStage); const c = cam(36);
  return { scene: r.s, camera: c, update(t) {
    hookUpdate(r, t);
    const k = easeInOut(range(t, 0.25, M.data));
    place(c, FACE0.pos.map((v, i) => lerp(v, FACE_FAR.pos[i], k)), FACE0.look.map((v, i) => lerp(v, FACE_FAR.look[i], k)));
    return { bloom: 0.5, dof: { focus: lerp(1.85, 9, k), aperture: 0.003, maxblur: 0.008 } };
  } };
});
// 2. 26 de dezembro de 2004: a praia vista do mar
add(M.data, M.tai, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -4, crowd: 0, umbrellas: 14, lying: 10, shadow: 22 }); const c = cam(40);
  r.h.root.visible = false;
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-4, t); lyerPose(r.lyers, t);
    const k = easeInOut(range(t, 0, M.tai - M.data));
    place(c, [lerp(-14, -6, k), lerp(9, 6.5, k), lerp(-22, -16, k)], [lerp(-2, 2, k), 2, 6]);
    return { bloom: 0.4 };
  } };
});
// 3. Tailândia, praia cheia de turistas
add(M.tai, M.antes, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -4, crowd: 6, seed: 4, umbrellas: 12, lying: 8 }); const c = cam(38);
  r.h.root.position.set(0.4, 0, 0.6);
  const ball = mk(new THREE.SphereGeometry(0.16, 16, 10), toon(0xff5a5a), [0, 0, 0], 0.006); r.s.add(ball);
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-4, t); lyerPose(r.lyers, t);
    r.people.forEach((p, i) => { const a = t * 0.4 + i; p.root.position.set(-6 + i * 2.4, 0, -4 + Math.sin(i) * 1.2); p.root.rotation.y = i % 2 ? 0.6 : -0.5; pose(p, t + i, i < 2 ? { lSh: [-2.6, 0, 0.3], rSh: [-2.6, 0, -0.3], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0] } : { neck: [0, Math.sin(a) * 0.3, 0] }); p.setFace({ eyes: blink(t, [0.7 + i * 0.4]) ? 'closed' : 'open', mouth: 'smile' }); });
    const bt = (t * 0.9) % 1; ball.position.set(lerp(-6, -3.6, bt), 0.2 + Math.sin(bt * Math.PI) * 2.2, -4 + lerp(0, Math.sin(1) * 1.2, bt));
    pose(r.h, t, { lSh: [0.1, 0, 0.6], rSh: [0.1, 0, -0.6], lEl: [-1.6, 0, 0.6], rEl: [-1.6, 0, -0.6] }); r.h.tickCape(t, 0.8);
    r.h.setFace({ eyes: 'happy', mouth: 'grin', brow: 0.4 });
    place(c, [lerp(-0.6, 1.2, t / 2.64), 1.6, 4.6], [lerp(0, 0.5, t / 2.64), 1.1, -2]);
    return { bloom: 0.4, dof: { focus: 4.8, aperture: 0.0015, maxblur: 0.005 } };
  } };
});
// 4. pouco antes: um terremoto de magnitude 9 rasga o fundo do Oceano Índico
add(M.antes, M.areia, ({ makeStage }) => {
  const s = stage(makeStage, 'night', 14); setSky(s, 0x062a4a, 0x0a4a72, 0x0c5a84, 0x041a2a); const c = cam(42);
  s.userData.key.color.set(0x9ad8ff); s.userData.key.intensity = 1.4; s.userData.key.position.set(-3, 10, 4);
  const rockM = toon(0x6a5a48), rock2 = toon(0x5a4c3e);
  const L = new THREE.Group(), R = new THREE.Group(); s.add(L, R);
  L.add(box(20, 3, 40, rockM, [-10.05, -1.5, 0], 0.02)); R.add(box(20, 3, 40, rock2, [10.05, -1.5, 0], 0.02));
  for (let i = 0; i < 18; i++) { const g = i < 9 ? L : R, sx = i < 9 ? -1 : 1; g.add(mk(new THREE.IcosahedronGeometry(0.3 + (i % 3) * 0.25, 0), i % 2 ? rockM : rock2, [sx * (1.5 + (i * 1.7) % 8), 0.1, -14 + (i * 3.1) % 14], 0.01)); }
  const glow = []; for (let i = 0; i < 14; i++) { const g = glowSprite(0xff5a2a, 1.8); g.position.set(0, 0.5, -14 + i * 1.3); s.add(g); glow.push(g); }
  const dust = []; for (let i = 0; i < 12; i++) { const p = mk(new THREE.IcosahedronGeometry(0.35, 1), toon(0x8a7a62, { transparent: true, opacity: 0.85 }), [0, 0, 0], 0.012); s.add(p); dust.push(p); }
  const bub = motes(s, 70, { color: 0xbfefff, size: 0.12, box: [16, 12, 20], center: [0, 5, -4], seed: 5, opacity: 0.6 });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(120, 120, 40, 40), toon(0x5ac8f0, { side: THREE.DoubleSide, transparent: true, opacity: 0.85 })); surf.rotation.x = Math.PI / 2; surf.position.y = 11; s.add(surf);
  const sb = surf.geometry.attributes.position.array.slice();
  return { scene: s, camera: c, update(t) {
    const tq = 1.9, e = t - tq, j = easeOut(range(t, tq, tq + 0.5));
    R.position.y = j * 1.1; R.rotation.z = j * 0.03; L.position.y = -j * 0.25;
    glow.forEach((g, i) => { g.visible = e > 0; g.scale.setScalar((1.4 + Math.sin(t * 9 + i) * 0.3) * smooth(range(e, 0, 0.4))); });
    dust.forEach((p, i) => { const k = easeOut(clamp(e / 2.6)); p.visible = e > 0; p.position.set(Math.sin(i * 2.3) * 0.8 * (0.5 + k), 0.3 + k * (0.6 + (i % 4) * 0.4), -14 + i * 1.1); p.scale.setScalar(0.3 + k * 1.0); });
    bub.update(t, { fall: -1.4, swirl: 0.3, drift: 0 });
    const p = surf.geometry.attributes.position.array, bump = smooth(range(e, 0.4, 2.4)) * 2.2;
    for (let i = 0; i < p.length; i += 3) { const x = sb[i], y = sb[i + 1]; p[i + 2] = sb[i + 2] - bump * Math.exp(-(x * x) / 30) + Math.sin(x * 0.3 + t) * 0.15; }
    surf.geometry.attributes.position.needsUpdate = true;
    const sh = shake(t * 6, e > 0 ? 30 * Math.max(0.25, 1 - e / 2.5) : 0);
    place(c, [lerp(5, 3.5, t / 4.8) + sh[0] * 3, 4.6 + sh[1] * 3, 11], [0, 0.2, -6]);
    return { bloom: 0.8 };
  } };
});
// 5. na areia... ninguém sentiu nada
add(M.areia, M.recua, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -4, crowd: 0, umbrellas: 12, lying: 9, seed: 6 }); const c = cam(36);
  r.h.root.position.set(0.2, 0, 0.2);
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-4, t); lyerPose(r.lyers, t);
    const sh = smooth(range(t, 0.8, 1.1)) * (1 - smooth(range(t, 1.7, 2.0)));
    pose(r.h, t, { lSh: [-0.2, 0, 0.5 + sh * 0.6], rSh: [-0.2, 0, -0.5 - sh * 0.6], lEl: [-0.9 * sh - 0.2, 0, 0], rEl: [-0.9 * sh - 0.2, 0, 0], neck: [0, 0, sh * 0.15] }); r.h.tickCape(t, 0.6);
    r.h.setFace({ eyes: 'open', brow: 0.4 * sh, mouth: sh > 0.4 ? 'frown' : 'line', look: [sh * 0.5, 0] });
    place(c, [lerp(1.6, 1.1, t / 2.1), 0.75, 4.2], [0, 0.95, -2]);
    return { bloom: 0.4, dof: { focus: 4.1, aperture: 0.002, maxblur: 0.006 } };
  } };
});
// 6. então a água recua: centenas de metros
add(M.recua, M.peixes, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -4, crowd: 9, seed: 8, umbrellas: 8, shadow: 16 }); const c = cam(40);
  r.h.root.position.set(1.2, 0, -1.2); r.h.root.rotation.y = Math.PI;
  const fs = fishes(r.s, 18, [-30, -8], [-10, 10], 5);
  return { scene: r.s, camera: c, update(t) {
    const k = easeInOut(range(t, 0.2, 2.7)); r.b.setShore(lerp(-4, -60, k), t); flop(fs, t); fs.forEach(f => f.visible = f.position.z > r.b.shore + 0.5);
    r.people.forEach((p, i) => { p.root.position.set(-6 + i * 1.5, 0, -2 - (i % 3) * 0.8); p.root.rotation.y = Math.PI + (i - 4) * 0.08; pose(p, t + i, i % 3 === 0 ? POINT : { neck: [0, 0, 0] }); p.setFace({ eyes: 'open', wide: k, mouth: 'o' }); });
    pose(r.h, t, { neck: [0, 0, 0] }); r.h.tickCape(t, 0.6);
    place(c, [lerp(3.5, 2.8, t / 2.9), lerp(4.2, 5.0, t / 2.9), lerp(5.5, 6.5, t / 2.9)], [0, 0, -18]);
    return { bloom: 0.4 };
  } };
});
// 7. peixes se debatem na areia molhada (e os turistas vão olhar)
add(M.peixes, M.L6, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -60, crowd: 5, seed: 10, umbrellas: 6 }); const c = cam(34);
  const fs = fishes(r.s, 16, [-11, -7], [-1.6, 1.6], 9);
  r.h.root.visible = false;
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t); flop(fs, t);
    r.people.forEach((p, i) => { const z = lerp(-4, -8.2 - (i % 2) * 0.6, clamp(t / 1.8 + i * 0.05)); p.root.position.set(-1.8 + i * 0.9, 0, z); p.root.rotation.y = Math.PI; const moving = t < 1.8; pose(p, t + i, moving ? walk(t * 1.3 + i) : (i === 2 ? { chest: [0.7, 0, 0], neck: [0.4, 0, 0], rSh: [-1.0, 0, -0.2], lSh: [-1.0, 0, 0.2] } : { neck: [0.4, 0, 0] })); p.setFace({ eyes: 'open', mouth: 'smile' }); });
    place(c, [0.6, 0.35, -5.2 - t * 0.2], [0, 0.1, -10]);
    return { bloom: 0.4, dof: { focus: 3.5, aperture: 0.004, maxblur: 0.01 } };
  } };
});
// 8. ESCOLHA 1 · A: sair da praia agora
add(M.L6, M.b1, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -60, crowd: 6, seed: 12, umbrellas: 6 }); const c = cam(38);
  const fs = fishes(r.s, 12, [-16, -6], [-6, 6], 2);
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t); flop(fs, t);
    r.people.forEach((p, i) => { p.root.position.set(-4 + i * 1.6, 0, -8 - (i % 2) * 1.2 - t * 0.5); p.root.rotation.y = Math.PI; pose(p, t + i, walk(t * 1.1 + i)); });
    const tA = M.a1 - M.L6, go = range(t, tA + 0.15, tA + 0.45);
    r.h.root.rotation.y = lerp(Math.PI, 0, smooth(go));
    const zz = -5 + Math.max(0, t - tA - 0.35) * 3.2; r.h.root.position.set(0, 0, zz);
    if (t > tA + 0.35) pose(r.h, t, run(t)); else pose(r.h, t, { neck: [0, 0.2, 0] });
    r.h.tickCape(t, t > tA + 0.35 ? 2.4 : 0.6, 0.2);
    r.h.setFace({ eyes: 'open', wide: 0.8, brow: -0.7, mouth: t > tA ? 'open' : 'line', look: [0, 0], sweat: 1 });
    place(c, [1.2, 1.5, zz + 4.2], [0, 1.2, zz - 2]);
    return { bloom: 0.4 };
  } };
});
// 9. ESCOLHA 1 · B: chegar mais perto pra ver
add(M.b1, M.t1, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -60, crowd: 7, seed: 14, umbrellas: 4 }); const c = cam(38);
  const fs = fishes(r.s, 16, [-20, -8], [-6, 6], 4);
  r.h.root.rotation.y = Math.PI;
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t); flop(fs, t);
    r.people.forEach((p, i) => { p.root.position.set(-3.6 + i * 1.2, 0, -7 - (i % 3) * 1.1 - t * 1.0); p.root.rotation.y = Math.PI; pose(p, t + i, walk(t * 1.2 + i)); });
    const z = -6 - t * 1.0; r.h.root.position.set(0.4, 0, z); pose(r.h, t, walk(t * 1.2)); r.h.tickCape(t, 0.8);
    place(c, [1.6, 1.9, z + 4.4], [0, 1.0, z - 6]);
    return { bloom: 0.4 };
  } };
});
// cronômetro: herói pensando com a praia desfocada atrás
function thinkShot({ makeStage }, variant = 0) {
  const r = beachScene(makeStage, { shore: -60, crowd: 0, umbrellas: 6 }); const c = cam(34);
  const { h } = r; h.root.position.set(0, 0, -2);
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t);
    const side = Math.sin(t * 5.5) > 0 ? 1 : -1;
    pose(h, t, { rSh: [-1.2, 0, -0.35], rEl: [-2.1, 0, 0], neck: [0.05, 0.12 * side, 0.05], head: [0.05, 0.1 * side, 0.05 * side] }); h.tickCape(t, 0.6);
    h.setFace({ eyes: 'open', brow: -0.7, mouth: variant ? 'wavy' : 'line', look: [0.85 * side, -0.2], sweat: 1 });
    place(c, [0, 1.3, 0.3 - t * 0.15], [0, 1.25, -2]);
    return { bloom: 0.4, dof: { focus: 2.3, aperture: 0.006, maxblur: 0.012 } };
  } };
}
add(M.t1, M.rev1, (a) => thinkShot(a, 0));
// 11. A! o mar recuando é o aviso
add(M.rev1, M.menina, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -60, crowd: 0, umbrellas: 8, shadow: 14 }); const c = cam(40);
  const wv = wave(140); wv.rotation.y = Math.PI; wv.scale.set(1, 0.25, 1); r.s.add(wv);
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t);
    wv.position.set(0, -0.6, -150 + t * 2); wv.userData.foam.forEach((f, i) => f.rotation.set(t * 2 + i, t + i, 0));
    const z = -3 + t * 3.0; r.h.root.position.set(0, 0, z); r.h.root.rotation.y = 0; pose(r.h, t, run(t)); r.h.tickCape(t, 2.4, 0.2);
    r.h.setFace({ eyes: 'open', wide: 1, brow: -0.6, mouth: 'open', sweat: 1 });
    place(c, [-0.5, 1.25, z + 3.8], [0, 1.0, z - 20]);
    return { bloom: 0.4 };
  } };
});
// 12. uma menina de 10 anos lembrou da aula de geografia e esvaziou uma praia inteira
add(M.menina, M.corre, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -60, crowd: 10, seed: 16, umbrellas: 10, shadow: 14 }); const c = cam(38);
  const girl = makeToonPerson({ kid: true, skin: 0xf4d4b4, shirt: 0xf06a8a, pants: 0x3a7ad0, hair: 0xe8c070 }); r.s.add(girl.root); girl.root.position.set(0, 0, -0.6);
  r.h.root.visible = false;
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t);
    const sh = Math.sin(t * 16) * 0.15;
    pose(girl, t, t < 2.6 ? { ...POINT, rSh: [-1.55 + sh, 0, -0.15], lSh: [-0.4, 0, 0.6], lEl: [-1.2, 0, 0] } : run(t)); girl.root.rotation.y = t < 2.6 ? Math.PI * 0.85 : 0;
    if (t >= 2.6) girl.root.position.z = -0.6 + (t - 2.6) * 2.8;
    girl.setFace({ eyes: 'open', wide: 1, brow: -0.8, mouth: 'open', look: [0, 0] });
    r.people.forEach((p, i) => { const go = t - 1.2 - (i % 5) * 0.25; const x = i < 5 ? -5.5 + i * 1.0 : 1.5 + (i - 5) * 1.0, z0 = -5 - (i % 4) * 1.6; p.root.position.set(x, 0, go > 0 ? z0 + go * 3.0 : z0); p.root.rotation.y = go > 0 ? 0 : Math.PI * 0.95; pose(p, t + i, go > 0 ? run(t + i) : { neck: [0, 0.4, 0] }); p.setFace({ eyes: 'open', wide: go > 0 ? 1 : 0.3, mouth: go > 0 ? 'o' : 'line', brow: go > 0 ? -0.8 : 0 }); });
    const pk = smooth(range(t, 2.2, 4.9)); place(c, [lerp(0.5, 1.5, pk), lerp(0.85, 3.4, pk), lerp(1.4, 7.5, pk)], [lerp(0, 0, pk), lerp(0.75, 0.6, pk), lerp(-0.6, -5, pk)]);
    return { bloom: 0.4 };
  } };
});
// 13. você corre; atrás de você, um ronco
add(M.corre, M.linha, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -60, crowd: 4, seed: 18, umbrellas: 4, shadow: 14 }); const c = cam(36);
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t);
    const z = 3 + t * 3.2; r.h.root.position.set(0, 0, z);
    const lookBack = smooth(range(t, 1.0, 1.3)) * (1 - smooth(range(t, 2.0, 2.3)));
    pose(r.h, t, { ...run(t), neck: [0, lookBack * 1.2, 0], head: [0, lookBack * 0.5, 0] }); r.h.tickCape(t, 2.4, 0.2);
    r.h.setFace({ eyes: 'open', wide: 1, brow: -0.9, mouth: lookBack > 0.5 ? 'o' : 'open', look: [lookBack * 0.9, 0], sweat: 1 });
    r.people.forEach((p, i) => { p.root.position.set(-3 + i * 2, 0, z - 1.5 - (i % 2) * 1.6); pose(p, t + i, run(t + i * 0.3)); p.setFace({ eyes: 'open', wide: 1, mouth: 'o', brow: -0.8 }); });
    const sh = shake(t * 6, 6 + 10 * range(t, 0.9, 2.6));
    place(c, [0.5 + sh[0] * 2, 1.5 + sh[1] * 2, z + 3.9], [0, 1.0, z]);
    return { bloom: 0.4 };
  } };
});
// 14. uma linha branca cresce no horizonte
add(M.linha, M.morro, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -60, crowd: 0, umbrellas: 6, shadow: 14 }); const c = cam(34);
  setSky(r.s, 0x3a7ac0, 0x80b0d8, 0xd8e8ee, 0xa8c0c8);
  const wv = wave(160); wv.rotation.y = Math.PI; r.s.add(wv); const crest = box(160, 0.9, 1.6, new THREE.MeshBasicMaterial({ color: 0xffffff }), [0, 3.7, 0.4], 0); wv.add(crest);
  r.h.root.position.set(0.9, 0, 9); r.h.root.rotation.y = Math.PI;
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t);
    const k = easeInOut(range(t, 0, 2.2)); wv.position.set(0, -0.4, lerp(-100, -55, k)); wv.scale.set(1, lerp(0.6, 1.6, k), 1);
    wv.userData.foam.forEach((f, i) => f.rotation.set(t * 2 + i, t + i, 0));
    pose(r.h, t, { lSh: [-0.2, 0, 0.5], rSh: [-0.2, 0, -0.5], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0] }); r.h.tickCape(t, 1.4);
    const sh = shake(t * 6, 8 + 10 * k);
    place(c, [0.45 + sh[0], 1.95 + sh[1], 11.7], [0.2, lerp(1.6, 2.4, k), -40]);
    return { bloom: 0.4, dof: { focus: 40, aperture: 0.0004, maxblur: 0.004 } };
  } };
});
// 15. não dá tempo de chegar no morro
add(M.morro, M.L10, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -60, crowd: 0, umbrellas: 0, town: false, palms: true, shadow: 14 }); const c = cam(38);
  const hl = hill(26); hl.position.set(0, 0, 70); r.s.add(hl);
  for (let i = 0; i < 10; i++) { const hs = house(1.8, 2 + (i % 3) * 0.5, 1.8, 60 + i); hs.position.set((i % 2 ? 1 : -1) * (5 + (i >> 1) * 2.5), 0, 20 + (i % 3) * 4); hs.rotation.y = Math.PI; r.s.add(hs); }
  r.h.root.position.set(0, 0, 10.5);
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t);
    const turn = smooth(range(t, 0.75, 1.15));
    r.h.root.rotation.y = lerp(0, Math.PI, turn);
    pose(r.h, t, { lSh: [-0.2, 0, 0.4], rSh: [-0.2, 0, -0.4], neck: [0.1 * turn, 0, 0] }); r.h.tickCape(t, 1.4);
    r.h.setFace({ eyes: 'open', wide: 1, brow: -1, mouth: 'wavy', look: [0, -0.2], sweat: 1 });
    place(c, [0.35, 1.75, lerp(7.2, 8.0, t / 1.6)], [0, lerp(2.6, 1.4, turn), lerp(60, 10.5, turn)]);
    return { bloom: 0.4, dof: { focus: lerp(30, 2.8, turn), aperture: 0.001, maxblur: 0.004 } };
  } };
});
// cenário da avenida da costa (estrada paralela ao mar, hotéis atrás)
function coastScene(makeStage, { cars = 5, seed = 1 } = {}) {
  const r = beachScene(makeStage, { shore: -60, crowd: 0, umbrellas: 0, town: false, palms: false, shadow: 14 });
  road(r.s, { w: 5, len: 160, z: 14, rotY: Math.PI / 2, color: 0x4a4c50 });
  const hs = []; for (let i = 0; i < 6; i++) { const ho = hotel({ floors: 5 + (i % 3) * 2, w: 8, d: 6, seed: i + seed }); ho.position.set(-30 + i * 12, 0, 22); ho.rotation.y = Math.PI; r.s.add(ho); hs.push(ho); }
  for (let i = 0; i < 12; i++) { const p = palm(3.8, i + 9, 0.15); p.position.set(-33 + i * 6, 0, 11); r.s.add(p); }
  const cs = []; const CC = [0x3a7ad0, 0xe84a4a, 0xf4f0e4, 0x3ab07a, 0x8a8a90, 0xf0c030]; for (let i = 0; i < cars; i++) { const k = car(CC[i % 6]); k.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2; k.position.set(-20 + i * 9, 0, i % 2 ? 13 : 15); r.s.add(k); cs.push(k); }
  return { ...r, hs, cs };
}
// 16. ESCOLHA 2 · A: pegar o carro e fugir pela estrada da costa
add(M.L10, M.b2, ({ makeStage }) => {
  const r = coastScene(makeStage, { cars: 6 }); const c = cam(38);
  const j = jeep(0xf0a020); j.scale.setScalar(1.6); j.rotation.y = Math.PI / 2; r.s.add(j);
  const h = r.h; h.blob.visible = false; h.root.rotation.y = Math.PI / 2;
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t);
    const tA = M.a2 - M.L10, k = clamp((t - tA) / 2.8), x = lerp(-6, 4, easeIn(k) * 0.6 + k * 0.4);
    j.position.set(x, 0, 14); j.rotation.z = Math.sin(t * 20) * 0.006;
    h.root.position.set(x - 0.35 * 1.6, 1.0, 14 - 0.3 * 1.6);
    r.cs.forEach((cc, i) => { cc.position.x = -20 + i * 9 + (i % 2 ? 1 : -1) * t * 1.2; });
    h.setPose({ ...SIT, lSh: [-1.1, 0, 0.1], rSh: [-1.1, 0, -0.1], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0], neck: [0, t < tA ? -0.6 : 0, 0] }); h.tickCape(t, 1.4);
    h.setFace({ eyes: 'open', brow: -0.6, mouth: 'line', look: [t < tA ? -0.6 : 0.3, 0] });
    place(c, [x - 1.2, 4.0, 4.4], [x + 0.4, 1.0, 14]);
    return { bloom: 0.4 };
  } };
});
// 17. ESCOLHA 2 · B: subir até o último andar do hotel de concreto
add(M.b2, M.t2, ({ makeStage }) => {
  const r = beachScene(makeStage, { shore: -60, crowd: 0, umbrellas: 0, town: false, palms: true, shadow: 18 }); const c = cam(44);
  const ho = hotel({ floors: 9, w: 9, d: 7, seed: 3 }); ho.position.set(0, 0, 8); r.s.add(ho); ho.rotation.y = Math.PI;
  const U = ho.userData, topY = U.floorY(8), balZ = 8 - U.balZ;
  const h = r.h;
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t);
    const T = M.t2 - M.b2, k = smooth(range(t, 0.3, T - 0.2));
    if (t < 1.2) { h.root.position.set(0.5, 0, lerp(-0.5, 4.2, t / 1.2)); h.root.rotation.y = 0; pose(h, t, run(t)); h.tickCape(t, 2.2, 0.2); h.setFace({ eyes: 'open', wide: 1, brow: -0.8, mouth: 'open', sweat: 1 }); }
    else { h.root.position.set(1.2, topY, balZ - 0.1); h.root.rotation.y = Math.PI; pose(h, t, { lSh: [-0.6, 0, 0.3], rSh: [-0.6, 0, -0.3], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0] }); h.tickCape(t, 1.6); h.setFace({ eyes: 'open', brow: 0.3, mouth: 'o' }); }
    place(c, [3.5, lerp(1.2, topY + 1.2, k), lerp(-6, -4.5, k)], [0.6, lerp(3, topY + 1, k), 6]);
    return { bloom: 0.4 };
  } };
});
add(M.t2, M.rev2, (a) => thinkShot(a, 1));
// 19. B! a estrada da costa ficou no caminho da água
add(M.rev2, M.andares, ({ makeStage }) => {
  const r = coastScene(makeStage, { cars: 7, seed: 4 }); const c = cam(42);
  setSky(r.s, 0x4a6a8a, 0x8aa0b0, 0xc8c8c0, 0x707878);
  const wv = wave(160); wv.rotation.y = Math.PI; r.s.add(wv);
  const fl = flood(r.s, { color: 0x5a8a8a, z: -40 });
  return { scene: r.s, camera: c, update(t) {
    r.b.setShore(-60, t);
    const k = clamp(t / 2.0); const wz = lerp(-16, 18, easeIn(k) * 0.4 + k * 0.6);
    wv.position.set(0, -0.6, wz); wv.scale.set(1, 0.85, 1); wv.userData.foam.forEach((f, i) => f.rotation.set(t * 3 + i, t + i, 0));
    fl.w.position.z = wz - 82; fl.set(lerp(0.2, 1.4, k), t, 1);
    r.cs.forEach((cc, i) => { const hit = cc.position.z < wz + 1.5 && t > 0.3; if (!cc.userData.hit && hit) cc.userData.hit = t; const e = cc.userData.hit ? t - cc.userData.hit : 0; if (cc.userData.hit && t < cc.userData.hit) cc.userData.hit = 0;
      const bx = -20 + i * 9 + (i % 2 ? 1 : -1) * t * 1.0; cc.position.set(bx, e > 0 ? 0.4 + Math.sin(e * 3 + i) * 0.2 : 0, (i % 2 ? 13 : 15) + e * 2.8); cc.rotation.set(e * (i % 2 ? 1.2 : -0.9), (i % 2 ? Math.PI / 2 : -Math.PI / 2) + e * 0.8, e * 0.6); });
    const sh = shake(t * 6, 16);
    place(c, [-26 + sh[0] * 2, 4.5 + sh[1] * 2, 17], [0, 0.8, lerp(10, 12, k)]);
    return { bloom: 0.4 };
  } };
});
// cenário do hotel com a água passando por baixo
function floodHotel(makeStage, { level = 2.6 } = {}) {
  const s = stage(makeStage, 'grey', 18); setSky(s, 0x5a7a96, 0x9ab0c0, 0xd0d4d0, 0x707878); const c = cam(40);
  const ho = hotel({ floors: 9, w: 12, d: 7, seed: 5 }); s.add(ho);
  const ho2 = hotel({ floors: 7, w: 9, d: 6, seed: 7 }); ho2.position.set(-14, 0, -3); s.add(ho2);
  const ho3 = hotel({ floors: 6, w: 9, d: 6, seed: 9 }); ho3.position.set(14, 0, -2); s.add(ho3);
  const fl = flood(s, { color: 0x5a8a8a, z: 10 });
  const deb = []; for (let i = 0; i < 10; i++) { const d = i % 3 === 0 ? car([0xe84a4a, 0x3a7ad0, 0xf4f0e4][i % 3]) : box(0.4 + (i % 3) * 0.4, 0.15, 1.6 + (i % 2), toon(i % 2 ? 0x8a6a44 : 0x6a4a2a), [0, 0, 0], 0.008); s.add(d); deb.push(d); }
  const people = []; for (let i = 0; i < 8; i++) { const p = civ(i + 30); s.add(p.root); people.push(p); }
  return { s, c, ho, fl, deb, people };
}
function floatDeb(deb, lvl, t, flow = 1) { deb.forEach((d, i) => { const x = (((-30 + i * 7) + t * 3.5 * flow) % 60 + 60) % 60 - 30; d.position.set(x, lvl - 0.1 + Math.sin(t * 2 + i) * 0.06, 5.4 + (i % 4) * 0.6); d.rotation.set(Math.sin(t + i) * 0.15, i * 0.7 + t * 0.3, Math.cos(t * 1.3 + i) * 0.12); }); }
// 20. nos andares altos dos prédios de concreto, muita gente escapou
add(M.andares, M.onda, ({ makeStage }) => {
  const r = floodHotel(makeStage); const { s, c, ho, fl, deb, people } = r; const U = ho.userData;
  people.forEach((p, i) => { const f = 4 + (i % 4); p.root.position.set(-4.5 + (i % 4) * 3 + (i > 3 ? 1.2 : 0), U.floorY(f), U.balZ - 0.1); p.blob.visible = false; });
  const h = makeToonHero(); s.add(h.root); h.root.position.set(0.8, U.floorY(8), U.balZ - 0.1); h.blob.visible = false;
  return { scene: s, camera: c, update(t) {
    const lvl = lerp(2.0, 5.0, smooth(range(t, 0, 3))); fl.set(lvl, t, 1.2); floatDeb(deb, lvl, t, 1.2);
    people.forEach((p, i) => { pose(p, t + i, i % 3 === 0 ? { lSh: [-2.7, 0, 0.3], rSh: [-2.7, 0, -0.3], lEl: [-0.2, 0, 0], rEl: [-0.2, 0, 0] } : { neck: [0.4, 0, 0], lSh: [-0.6, 0, 0.3], rSh: [-0.6, 0, -0.3] }); p.setFace({ eyes: 'open', wide: 1, mouth: i % 2 ? 'o' : 'wavy', look: [0, -0.7] }); });
    pose(h, t, { neck: [0.4, 0, 0], lSh: [-0.7, 0, 0.3], rSh: [-0.7, 0, -0.3], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0] }); h.tickCape(t, 1.4); h.setFace({ eyes: 'open', wide: 0.8, brow: -0.5, mouth: 'o', look: [0, -0.8] });
    place(c, [lerp(-10, -8, t / 3.6), lerp(5.5, 6.5, t / 3.6), 19], [0, lerp(8, 10, t / 3.6), 0]);
    return { bloom: 0.4 };
  } };
});
// 21. a onda passa por baixo dos seus pés... e você sobrevive
add(M.onda, M.stats, ({ makeStage }) => {
  const r = floodHotel(makeStage); const { s, c, ho, fl, deb } = r; const U = ho.userData;
  r.people.forEach(p => p.root.visible = false);
  const h = makeToonHero(); s.add(h.root); const Y = U.floorY(4); h.root.position.set(0.8, Y, U.balZ - 0.1); h.blob.visible = false;
  return { scene: s, camera: c, update(t) {
    const lvl = lerp(7.2, 8.7, smooth(range(t, 0, 1.0))); fl.set(lvl, t, 1.6); floatDeb(deb, lvl, t, 1.6);
    const ts = M.sob - M.onda, wv = smooth(range(t, ts - 0.1, ts + 0.3));
    pose(h, t, { neck: [lerp(0.5, 0, wv), 0, 0], lSh: [-0.6 * (1 - wv), 0, 0.3], rSh: [lerp(-0.6, -0.3, wv), 0, lerp(-0.3, -2.6, wv)], rEl: [0, 0, -0.4 * Math.sin(t * 16) * wv], lEl: [-0.3, 0, 0] }); h.tickCape(t, 1.4);
    h.setFace({ eyes: wv > 0.5 ? 'happy' : 'open', wide: 1 - wv, brow: lerp(-0.6, 0.3, wv), mouth: wv > 0.5 ? 'grin' : 'o', look: [0, lerp(-0.9, 0, wv)] });
    const k = smooth(range(t, ts - 0.7, ts + 0.1));
    place(c, [lerp(4.6, 1.5, k), Y + lerp(-1.0, 1.4, k), U.balZ + lerp(5.5, 2.9, k)], [0.8, Y + lerp(-0.6, 1.2, k), U.balZ + lerp(0.6, -0.2, k)]);
    return { bloom: 0.5 };
  } };
});
// 22. mais de 220 mil pessoas morreram, em 14 países
add(M.stats, M.L14, ({ makeStage }) => {
  const s = stage(makeStage, 'grey', 16); setSky(s, 0x4a4a52, 0x7a7a80, 0xa8a09a, 0x605a58); const c = cam(40);
  const b = beach(s, { shore: -6, seaColor: 0x5a7a80 }); b.setShore(-6, 0);
  const mud = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), toon(0x8a7a5a)); mud.rotation.x = -Math.PI / 2; mud.position.set(0, 0.01, 12); mud.receiveShadow = true; s.add(mud);
  for (let i = 0; i < 16; i++) { const hs = house(1.6 + (i % 3) * 0.4, 1.8, 1.6, 50 + i, { ruined: i % 4 !== 0 }); hs.position.set(-22 + i * 3, 0, 10 + (i % 3) * 3); s.add(hs); }
  for (let i = 0; i < 4; i++) { const ho = hotel({ floors: 6 + i % 2, w: 8, d: 6, seed: 20 + i, wall: '#c8c4b8' }); ho.position.set(-18 + i * 12, 0, 24); ho.rotation.y = Math.PI; s.add(ho); }
  for (let i = 0; i < 9; i++) { const p = palm(3.4, i + 40, 0.9); p.position.set(-20 + i * 5, 0, 6 + (i % 2) * 3); p.rotation.y = 0.3; p.rotation.z = (i % 2 ? 1 : -1) * 0.3; p.userData.top.visible = i % 3 === 0; s.add(p); }
  for (let i = 0; i < 26; i++) s.add(box(0.3 + (i % 4) * 0.3, 0.12, 0.8 + (i % 3) * 0.5, toon(i % 2 ? 0x6a5a48 : 0x8a7a68), [-18 + (i * 7.3) % 36, 0.06, 2 + (i * 3.7) % 12], 0.006, [0, i * 0.9, 0]));
  return { scene: s, camera: c, update(t) {
    b.setShore(-6, t * 0.3);
    place(c, [lerp(-6, 4, t / 4.2), lerp(7.5, 8.2, t / 4.2), -8], [lerp(-3, 3, t / 4.2), 1.5, 12]);
    return { bloom: 0.4, exposure: 0.95 };
  } };
});
// 23. CTA: congela em preto e branco (só o vermelho fica), comentário SUBIR
add(M.L14, DUR - 1.35, ({ makeStage }) => {
  const r = floodHotel(makeStage); const { s, c, ho, fl, deb } = r; const U = ho.userData;
  r.people.forEach(p => p.root.visible = false);
  const h = makeToonHero(); s.add(h.root); const Y = U.floorY(4); h.root.position.set(0.8, Y, U.balZ - 0.1); h.blob.visible = false;
  fl.set(8.7, 0.4, 1.6); floatDeb(deb, 8.7, 0.4, 1.6);
  pose(h, 0.3, { rSh: [-1.4, 0, -0.1], rEl: [-0.2, 0, 0], lSh: [0.05, 0, 0.35], lEl: [-1.4, 0, 0] }); h.tickCape(1.3, 1.5);
  h.setFace({ eyes: 'open', brow: 0.3, mouth: 'smile', look: [0, 0] });
  return { scene: s, camera: c, update(t) {
    const tf = M.aman - M.L14;
    if (t > tf) { pose(h, t, { lSh: [0.05, 0, 0.3], rSh: [0.05, 0, -0.3], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0] }); h.setFace({ eyes: 'open', brow: 0.5, mouth: 'smile', look: [0, 0] }); h.tickCape(t, 1.5); fl.set(8.7, 0.4 + (t - tf), 1.6); floatDeb(deb, 8.7, 0.4 + (t - tf), 1.6); }
    place(c, [lerp(3.6, 3.0, easeInOut(t / 4.5)), Y + 1.2, U.balZ + lerp(3.9, 3.3, easeInOut(t / 4.5))], [0.8, Y + 0.75, U.balZ]);
    return { dof: { focus: 3, aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 };
  } };
});
// 24. zoom rápido de volta ao rosto: emenda com o quadro 0
add(DUR - 1.35, DUR, ({ makeStage }) => {
  const r = hookScene(makeStage); const c = cam(36);
  return { scene: r.s, camera: c, update(t) {
    const T = 1.35; hookUpdate(r, 0);
    const k = 1 - easeIn(clamp(t / (T - 1 / 30))), kk = k * k * (3 - 2 * k);
    place(c, FACE0.pos.map((v, i) => lerp(v, FACE_FAR.pos[i], kk)), FACE0.look.map((v, i) => lerp(v, FACE_FAR.look[i], kk)));
    return { bloom: 0.5, dof: { focus: lerp(1.85, 9, kk), aperture: 0.003, maxblur: 0.008 } };
  } };
});
export const SHOTS = S;

/* ---------- camada 2D, cor e legendas ---------- */
const TAGS = [
  ['26 DE DEZEMBRO · 2004', 5.25, 7.45, { color: '#ffd23a' }],
  ['TAILÂNDIA', 7.55, 10.1, { color: '#7fd8ff' }],
  ['OCEANO ÍNDICO', 10.25, 12.2, { color: '#7fd8ff' }],
  ['NINGUÉM SENTIU NADA', 15.85, 17.0],
  ['O MAR RECUA', 17.6, 19.95, { color: '#7fd8ff' }],
  ['O AVISO', 30.9, 33.0, { color: '#ff6a6a' }],
  ['MENINA DE 10 ANOS', 33.0, 35.3, { color: '#ffd23a' }],
  ['PRAIA ESVAZIADA', 35.4, 36.7, { color: '#7fffa0' }],
  ['O MORRO ESTÁ LONGE', 41.6, 43.1, { color: '#ff6a6a' }],
  ['ESTRADA DA COSTA', 52.8, 55.2, { color: '#ff6a6a' }],
  ['HOTEL DE CONCRETO', 55.35, 58.9, { color: '#7fd8ff' }],
  ['VOCÊ SOBREVIVEU', 61.5, 62.35, { color: '#7fffa0' }],
  ['MORTOS', 62.6, 66.5, { y: 470, px: 40, color: '#efe4cf' }],
  ['AMANHÃ: O PERIGO VEM DO ESPAÇO', M.aman + 0.05, DUR - 1.4, { color: '#7fd8ff', px: 36 }],
];
const D1 = { L: M.L6, a: M.a1, b: M.b1, t: M.t1, rev: M.rev1, title: 'ESCOLHA 1', A: ['Sair da praia', 'agora'], B: ['Chegar mais perto', 'para ver'], ok: 'A' };
const D2 = { L: M.L10, a: M.a2, b: M.b2, t: M.t2, rev: M.rev2, title: 'ESCOLHA 2', A: ['Pegar o carro pela', 'estrada da costa'], B: ['Subir ao último andar', 'do hotel de concreto'], ok: 'B' };
export function OVERLAY(ctx, t) {
  thumb(ctx, t, 0, 3.05, '2004:', 'O MAR SUMIU', '#7fd8ff'); thumb(ctx, t, DUR - 0.3, DUR + 1, '2004:', 'O MAR SUMIU', '#7fd8ff');
  for (const [s, a, b, o] of TAGS) tag(ctx, t, a, b, s, o);
  bigWord(ctx, t, 12.3, M.areia - 0.05, 'MAGNITUDE 9', { y: 420, color: '#ff6a6a', px: 100 });
  bigWord(ctx, t, 18.45, M.peixes - 0.05, 'CENTENAS DE METROS', { y: 470, color: '#fff', px: 70 });
  bigWord(ctx, t, M.stats + 0.05, M.L14 - 0.05, '+220 MIL', { y: 390, color: '#ff6a6a', px: 110 });
  bigWord(ctx, t, 65.2, M.L14 - 0.05, '14 PAÍSES', { y: 600, color: '#ffd23a', px: 100 });
  decision(ctx, t, D1); decision(ctx, t, D2);
  commentBox(ctx, t, M.L14 + 0.1, M.L14 + 0.5, M.aman - 0.1, 'SUBIR');
  flash(ctx, t, 12.04, 0.2, '255,255,255', 0.5);
  flash(ctx, t, M.rev1, 0.25, '120,255,150', 0.35); flash(ctx, t, M.rev2, 0.25, '120,255,150', 0.35);
  flash(ctx, t, M.L14, 0.15, '255,255,255', 0.6);
}
export function GRADE(t) { return { bw: t >= M.L14 && t < DUR - 1.35 ? 1 : 0 }; }
export function NOCAP(t) { return (t >= M.a1 && t < M.rev1 + 1.4) || (t >= M.a2 && t < M.rev2 + 1.4); }
