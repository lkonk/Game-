// Curto 6 — Lisboa, 1755, em 3D cartoon (roteiro v3: abre no perigo, pergunta na tela desde o quadro 1). Cada cena: { start, end, build } com update(t local).
import * as THREE from 'three';
import { makeToonHero, makeToonPerson, toon } from './toon.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, cam, place, shake } from './anim.js';
import { M, DUR } from './timing.js';
import { stage, look, setSky, ground, motes, box, mk } from './sets.js';
import { candle, church, stoneArch, hillH, terrain, house, city, bellTower, churchFacade, ship, quay, river, wave, smokeColumn, fires } from './sets6.js';
import { tag, bigWord, thumb, hookQ, decision, commentBox, flash } from './ui.js';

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
function lerpP(a, b, k) { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) { const va = a[key] || STAND[key] || [0, 0, 0], vb = b[key] || STAND[key] || [0, 0, 0]; o[key] = va.map((v, i) => lerp(v, vb[i], k)); } return o; }
const SIT = { lHip: [-1.5, 0, 0.06], rHip: [-1.5, 0, -0.06], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0], lSh: [-0.3, 0, 0.15], rSh: [-0.3, 0, -0.15], lEl: [-0.9, 0, 0], rEl: [-0.9, 0, 0] };
function seat(p, x, z, rotY = Math.PI) { p.root.position.set(x, -0.165, z); p.root.rotation.y = rotY; p.blob.visible = false; }
const run = (t) => walk(t, 9, 0.7);

/* ---------- cenários reutilizados ---------- */
// interior da igreja lotada (abertura, velas, tremor, teto)
function churchScene(makeStage, { crowd = 12, seed = 1 } = {}) {
  const s = stage(makeStage, 'room', 6); setSky(s, 0x1a1208, 0x2a1c10, 0x3a2614, 0x1a1208);
  s.userData.key.intensity = 0.6; s.userData.key.color.set(0xffe0b0); s.userData.key.position.set(-3, 6, 2);
  const ch = church(s);
  const people = [];
  const spots = []; for (let z = 1.8; z > -7; z -= 1.1) for (const sd of [-1, 1]) for (const x of [0.9, 1.6, 2.2]) spots.push([sd * x, z]);
  for (let i = 0; i < crowd; i++) { const [x, z] = spots[(i * 7 + seed * 3) % spots.length]; const p = civ(i + seed, i % 3 === 0 ? { cap: 0x2a2a30 } : {}); seat(p, x, z + 0.05); s.add(p.root); people.push(p); }
  const h = makeToonHero(); s.add(h.root);
  return { s, ch, people, h };
}
function flick(ch, t, k = 1) { ch.candles.forEach((c, i) => { const [f, core] = c.userData.flame; const v = 0.85 + 0.15 * Math.sin(t * 13 + i * 2.1) + 0.08 * Math.sin(t * 31 + i); f.scale.setScalar(0.22 * v * k); core.scale.setScalar(0.07 * v * k); }); ch.warm.forEach((l, i) => l.intensity = 4 * k * (0.9 + 0.1 * Math.sin(t * 9 + i))); }
const FACE0 = { pos: [0.03, 1.5, 0.85], look: [0, 1.27, -1] };
const FACE_FAR = { pos: [0.5, 2.3, 3.3], look: [0, 1.7, -4] };
function hookFace(h, t) { pose(h, t, { neck: [-0.18, 0, 0], head: [-0.12, 0.05, 0], lSh: [0.1, 0, 0.22], rSh: [0.1, 0, -0.22], lEl: [-0.5, 0, 0], rEl: [-0.5, 0, 0] }); h.setFace({ eyes: 'open', wide: 0.5, brow: -0.7, mouth: 'wavy', look: [0.2, -0.7] }); }
function hookScene(makeStage) {
  const r = churchScene(makeStage, { crowd: 12, seed: 1 }); r.h.root.position.set(0, 0, -1);
  const face = new THREE.PointLight(0xffb070, 2.5, 4, 1.5); face.position.set(0.6, 1.7, 0.2); r.s.add(face);
  return r;
}
// Lisboa vista do rio (manhã ou incêndio)
function lisbon(makeStage, { mood = 'morning', burnt = false, ruined = false, ships = true, n = 90 } = {}) {
  const s = stage(makeStage, mood, 14);
  terrain(s, { color: mood === 'after' ? 0x7a9a50 : 0x8aa858, size: 70, z: -36 });
  const houses = city(s, { seed: 5, n, burnt, ruined, xr: [-16, 16], zr: [-26, -3], avoid: [-4, -18, 4] });
  const ch = churchFacade(); ch.scale.setScalar(0.6); ch.position.set(1.5, hillH(1.5, -9) - 0.1, -9); s.add(ch);
  const rv = river(s, { z0: 2, y: -0.2, mud: false });
  const shp = []; if (ships) for (let i = 0; i < 5; i++) { const sh = ship(i + 1); sh.position.set(-12 + i * 6, -0.55, 9 + (i % 2) * 5); sh.rotation.y = 0.4 + i * 0.3; s.add(sh); shp.push(sh); }
  const qq = box(60, 0.4, 2, toon(0xb0a48c), [0, 0, 1], 0.02); s.add(qq);
  return { s, houses, ch, rv, shp };
}
// cais do Tejo com o rio e navios
function quayScene(makeStage, { mood = 'morning', crowd = 8, seed = 2 } = {}) {
  const s = stage(makeStage, mood, 10);
  const q = quay(s, { len: 50, depth: 10, z: -5 });
  const rv = river(s, { z0: 0, y: -0.9 });
  const ships = []; for (let i = 0; i < 4; i++) { const sh = ship(i + 3); sh.position.set(-9 + i * 6, -1.35, 7 + (i % 2) * 4); sh.rotation.y = Math.PI / 2 + (i - 1.5) * 0.2; s.add(sh); ships.push(sh); }
  terrain(s, { color: 0x8aa858, size: 60, z: -42 });
  const back = []; for (let i = 0; i < 16; i++) { const hs = house(1.2 + (i % 3) * 0.3, 1.6 + (i % 4) * 0.4, 1.2, 40 + i); const x = -18 + i * 2.4; hs.position.set(x, 0, -11.5 - (i % 2) * 1.5); s.add(hs); back.push(hs); }
  const people = []; for (let i = 0; i < crowd; i++) { const p = civ(i + seed, i % 3 === 1 ? { cap: 0x3a2a20 } : {}); s.add(p.root); people.push(p); }
  const h = makeToonHero(); s.add(h.root);
  return { s, q, rv, ships, back, people, h };
}

function noShadowPlane(s) { s.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; }); } // evita z-fighting com o chão
const fract = (x) => x - Math.floor(x);

/* ---------- quadro 1: igreja tremendo, pedras caindo, velas tombando ---------- */
const HOOK0 = { pos: [0.3, 1.75, 2.4], look: [0, 1.69, -1.6] };
const HOOK_FAR = { pos: [0.9, 2.7, 3.3], look: [0, 1.5, -5] };
function hookScene2(makeStage) {
  const r = churchScene(makeStage, { crowd: 10, seed: 1 }); noShadowPlane(r.s);
  r.h.root.position.set(0, 0, -1.6);
  r.people.forEach(p => { p.root.position.y = 0; p.root.position.z += 0.3; p.blob.visible = true; });
  const R = (i, k) => fract(Math.sin(i * 12.9898 + k * 78.233) * 43758.5);
  // pedras: caem em ciclo entre a câmera e o herói
  r.stones = []; for (let i = 0; i < 7; i++) { const sz = 0.18 + R(i, 1) * 0.2; const st = box(sz, sz * 0.8, sz * 1.1, toon(i % 2 ? 0xc8b898 : 0xa89878), [0, 0, 0], 0.01); st.userData = { x: (i % 2 ? 1 : -1) * (0.5 + R(i, 2) * 0.55), z: -1.3 + R(i, 3) * 0.8, ph: R(i, 4), sp: 1.1 + R(i, 5) * 0.5 }; r.s.add(st); r.stones.push(st); }
  // entulho já no chão
  for (let i = 0; i < 9; i++) { const sz = 0.12 + R(i, 7) * 0.18; r.s.add(box(sz, sz * 0.7, sz, toon(0xb8a888), [(R(i, 8) - 0.5) * 1.8, sz * 0.35, -1.6 + R(i, 9) * 1.8], 0.008, [0, R(i, 6) * 3, 0])); }
  // dois candelabros perto do herói, balançando e tombando
  r.stands = [[-0.75, -2.3, 0], [0.8, -2.8, 1]].map(([x, z, k]) => { const g = new THREE.Group(); g.position.set(x, 0, z);
    g.add(mk(new THREE.CylinderGeometry(0.03, 0.12, 1.2, 8), toon(0xe8b040, { emissive: 0x2a1500 }), [0, 0.6, 0], 0.004));
    for (let j = -1; j <= 1; j++) { const c = candle(0.2); c.position.set(j * 0.11, 1.2, 0); g.add(c); }
    g.userData.k = k; r.s.add(g); return g; });
  r.dust = motes(r.s, 60, { color: 0xe8d8b8, size: 0.05, box: [3, 4, 3], center: [0, 2.5, -0.8], seed: 5, opacity: 0.75 });
  const face = new THREE.PointLight(0xffb070, 2.2, 4, 1.5); face.position.set(0.6, 1.8, 0.4); r.s.add(face);
  return r;
}
function hookUpdate2(r, t) {
  const { h, people, ch, stones, stands, dust } = r;
  flick(ch, t, 1.1); dust.update(t + 3, { fall: 1.0, swirl: 0.15 });
  const wob = Math.sin(t * 14) * 0.07;
  pose(h, t, { lSh: [-1.0, 0, 1.1 + wob], rSh: [-1.0, 0, -1.1 + wob], lEl: [-1.3, 0, 0], rEl: [-1.3, 0, 0], neck: [-0.18, 0, -wob * 0.5], head: [-0.12, 0, 0], chest: [0, 0, wob], lHip: [-0.15, 0, 0.18], rHip: [0.1, 0, -0.18] });
  h.root.rotation.z = wob * 0.25; h.tickCape(t, 1.4);
  h.setFace({ eyes: 'open', wide: 1, brow: -1, mouth: 'o', look: [0.25 * Math.sin(t * 5), -0.75], sweat: 1 });
  people.forEach((p, i) => { pose(p, t + i, { lSh: [-0.5, 0, 0.9], rSh: [-0.5, 0, -0.9], lEl: [-1.2, 0, 0], rEl: [-1.2, 0, 0], neck: [-0.25, (i % 2 ? 0.4 : -0.4), 0] }); p.setFace({ eyes: 'open', wide: 1, mouth: 'o', brow: -0.9 }); });
  stones.forEach(st => { const u = st.userData, k = fract(t * u.sp + u.ph); st.position.set(u.x, lerp(4.2, 0.1, k * k), u.z); st.rotation.set(t * 4 + u.ph * 6, t * 3, u.ph * 5); st.visible = k < 0.97; });
  stands.forEach(g => { const fall = g.userData.k ? smooth(range(t, 0.9, 1.35)) : 0; g.rotation.z = (g.userData.k ? -1 : 1) * (0.18 + 0.1 * Math.sin(t * 9 + g.userData.k * 2)) * (1 - fall) - fall * 1.45; });
}
function hookCam(c, t, far = 0) {
  const sh = shake(t * 6, 14);
  place(c, HOOK0.pos.map((v, i) => lerp(v, HOOK_FAR.pos[i], far) + (i === 0 ? sh[0] : i === 1 ? sh[1] : 0)), HOOK0.look.map((v, i) => lerp(v, HOOK_FAR.look[i], far)));
}

/* ---------- cenas ---------- */
const S = [];
const add = (start, end, build) => S.push({ start, end, build });

// 1. quadro 1: o teto da igreja está caindo (pedras, velas, gente em pânico)
add(0, M.teto2, ({ makeStage }) => {
  const r = hookScene2(makeStage); const c = cam(40);
  return { scene: r.s, camera: c, update(t) {
    hookUpdate2(r, t); hookCam(c, t, -0.12 * easeInOut(clamp(t / M.teto2)));
    return { bloom: 0.8 };
  } };
});
// 2. o teto racha sobre a cabeça dele
add(M.teto2, M.data, ({ makeStage }) => {
  const { s, ch, h } = churchScene(makeStage, { crowd: 0 }); noShadowPlane(s); const c = cam(44);
  h.root.position.set(0, 0, -1.6);
  const dust = motes(s, 60, { color: 0xe8d8b8, size: 0.05, box: [3, 4, 3], center: [0, 4, -2], seed: 3, opacity: 0.8 });
  const up = new THREE.PointLight(0xffd8a0, 30, 14, 1.2); up.position.set(0.5, 5.5, -1.5); s.add(up);
  return { scene: s, camera: c, update(t) {
    flick(ch, t); const g = smooth(range(t, 0, 0.8)); ch.crack.material.opacity = 0.4 + 0.6 * g; ch.crack.scale.setScalar(0.9 + 1.0 * g);
    dust.update(t, { fall: 1.4, swirl: 0.1 });
    pose(h, t, { neck: [-0.5, 0, 0], head: [-0.35, 0, 0], lSh: [-0.6, 0, 0.6], rSh: [-0.6, 0, -0.6], lEl: [-1.0, 0, 0], rEl: [-1.0, 0, 0] }); h.tickCape(t, 0.8);
    h.setFace({ eyes: 'open', wide: 1, brow: -0.8, mouth: 'o', look: [0, -1] });
    const sh = shake(t * 6, 14);
    place(c, [0.1 + sh[0], 0.9 + sh[1], 1.0], [0, 9.0, -1.6]);
    return { bloom: 0.7 };
  } };
});
// 3. Lisboa, 1755: a cidade inteira tremendo, vista do rio
add(M.data, M.chao, ({ makeStage }) => {
  const { s, rv, shp, houses } = lisbon(makeStage, { n: 130 }); const c = cam(40);
  const dust = []; for (let i = 0; i < 8; i++) { const p = mk(new THREE.IcosahedronGeometry(0.9, 1), toon(0xd8ccb8), [0, 0, 0], 0.015); s.add(p); dust.push(p); }
  return { scene: s, camera: c, update(t) {
    rv.setLevel(-0.2, t); shp.forEach((sh, i) => { sh.position.y = -0.55 + Math.sin(t * 5 + i) * 0.08; sh.rotation.z = Math.sin(t * 4 + i) * 0.08; });
    houses.forEach((hs, i) => { hs.rotation.z = Math.sin(t * 13 + i) * 0.035; });
    dust.forEach((p, i) => { const k = fract(t * 0.35 + i / 8); p.position.set(-12 + i * 3.4, 1 + k * 4, -8 - (i % 3) * 5); p.scale.setScalar((0.5 + k * 1.5) * Math.min(1, k / 0.15) * (1 - Math.max(0, (k - 0.7) / 0.3))); });
    const k = easeInOut(range(t, 0, M.chao - M.data)), sh = shake(t * 6, 10);
    place(c, [lerp(-8, -3, k) + sh[0] * 2, lerp(7.5, 5.5, k) + sh[1] * 2, lerp(19, 11, k)], [lerp(0, 1.5, k), lerp(2.5, 3.4, k), -9]);
    return { bloom: 0.4, dof: { focus: 14, aperture: 0.0006, maxblur: 0.003 } };
  } };
});
// 4. o chão não para de tremer: todos se levantam
add(M.chao, M.L6, ({ makeStage }) => {
  const { s, ch, people, h } = churchScene(makeStage, { crowd: 14, seed: 6 }); noShadowPlane(s); const c = cam(40);
  h.root.position.set(0, 0, 0.2);
  const dust = motes(s, 60, { color: 0xe8d8b8, size: 0.06, box: [6, 5, 10], center: [0, 3, -3], seed: 8, opacity: 0.7 });
  return { scene: s, camera: c, update(t) {
    flick(ch, t); dust.update(t, { fall: 0.8, swirl: 0.1 });
    people.forEach((p, i) => { const st = smooth(range(t, 0.1 + (i % 5) * 0.1, 0.4 + (i % 5) * 0.1)); p.root.position.y = lerp(-0.165, 0, st); p.setPose(lerpP(SIT, { lSh: [-0.5, 0, 0.9], rSh: [-0.5, 0, -0.9], lEl: [-1.2, 0, 0], rEl: [-1.2, 0, 0], neck: [-0.2, (i % 2 ? 0.4 : -0.4), 0] }, st)); p.setFace({ eyes: 'open', wide: st, mouth: st > 0.5 ? 'o' : 'line', brow: -0.8 * st }); });
    const wob = Math.sin(t * 14) * 0.08;
    pose(h, t, { lSh: [-0.3, 0, 1.0 + wob], rSh: [-0.3, 0, -1.0 + wob], lEl: [-0.5, 0, 0], rEl: [-0.5, 0, 0], lHip: [-0.2 + wob, 0, 0.2], rHip: [0.2 - wob, 0, -0.2], chest: [0, 0, wob], neck: [0, 0, -wob] }); h.tickCape(t, 1.5);
    h.root.rotation.z = wob * 0.3; h.setFace({ eyes: 'open', wide: 1, brow: -0.9, mouth: 'o', look: [Math.sin(t * 3) * 0.6, -0.3], sweat: 1 });
    const sh = shake(t * 6, 26);
    place(c, [0.6 + sh[0] * 3, 1.6 + sh[1] * 3, 3.4], [0, 1.3, -1.5]);
    return { bloom: 0.8 };
  } };
});
// 5. ESCOLHA 1 · A: se proteger sob o arco da igreja
add(M.L6, M.b1, ({ makeStage }) => {
  const { s, ch, h } = churchScene(makeStage, { crowd: 4, seed: 12 }); noShadowPlane(s); const c = cam(38);
  const arch = stoneArch(1.6, 2.4); arch.position.set(-2.2, 0, -3); arch.rotation.y = Math.PI / 2; s.add(arch);
  const dust = motes(s, 40, { color: 0xe8d8b8, size: 0.05, box: [4, 4, 4], center: [-1, 3, -3], seed: 4, opacity: 0.7 });
  return { scene: s, camera: c, update(t) {
    flick(ch, t); dust.update(t, { fall: 1, swirl: 0.1 }); ch.crack.material.opacity = 1;
    const tA = M.a1 - M.L6, go = clamp((t - tA) / 0.8);
    h.root.position.set(lerp(-0.8, -2.15, go), 0, -3); h.root.rotation.y = lerp(-Math.PI / 2, Math.PI / 2, smooth(range(t, tA + 0.6, tA + 1.0)));
    if (go > 0 && go < 1) pose(h, t, run(t)); else if (go >= 1) pose(h, t, { lHip: [-1.2, 0, 0.2], rHip: [-1.2, 0, -0.2], lKn: [2.0, 0, 0], rKn: [2.0, 0, 0], lSh: [-2.6, 0, 0.3], rSh: [-2.6, 0, -0.3], lEl: [-1.4, 0, 0], rEl: [-1.4, 0, 0], drop: -0.33, chest: [0.4, 0, 0] });
    else pose(h, t, { neck: [-0.3, 0, 0], lSh: [-0.6, 0, 0.6], rSh: [-0.6, 0, -0.6] });
    h.tickCape(t, 1); h.setFace({ eyes: 'open', wide: 0.8, brow: -0.9, mouth: go >= 1 ? 'wavy' : 'o', look: [0, -0.4], sweat: 1 });
    const sh = shake(t * 6, 10);
    place(c, [0.6 + sh[0], 1.3 + sh[1], -0.2], [-1.9, 1.3, -3]);
    return { bloom: 0.7 };
  } };
});
// 6. ESCOLHA 1 · B: correr para a rua aberta
add(M.b1, M.t1, ({ makeStage }) => {
  const s = stage(makeStage, 'morning', 10); noShadowPlane(s); const c = cam(38);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), toon(0xc8bca4)); pl.rotation.x = -Math.PI / 2; pl.receiveShadow = true; s.add(pl);
  const fc = churchFacade(); fc.position.set(0, 0, -5); s.add(fc);
  for (let i = 0; i < 10; i++) { const hs = house(1.4, 2 + (i % 3) * 0.5, 1.4, 70 + i); hs.position.set((i < 5 ? -1 : 1) * (7 + (i % 5) * 0.2), 0, 2 - (i % 5) * 2.2); hs.rotation.y = (i < 5 ? 1 : -1) * Math.PI / 2; s.add(hs); }
  const h = makeToonHero(); s.add(h.root);
  const dust = motes(s, 40, { color: 0xd8c8a8, size: 0.2, box: [6, 2, 4], center: [0, 1, -3], seed: 6, opacity: 0.5 });
  return { scene: s, camera: c, update(t) {
    dust.update(t, { drift: 0.2 });
    h.root.position.set(0.2, 0, -4.6 + t * 3.2); pose(h, t, run(t)); h.tickCape(t, 2.5, 0.2);
    h.setFace({ eyes: 'open', wide: 1, brow: -0.8, mouth: 'open', look: [0, 0], sweat: 1 });
    const sh = shake(t * 6, 14 * Math.max(0, 1 - t / 2));
    place(c, [1.6 + sh[0], 1.4 + sh[1], 4.5], [0, 1.4, h.root.position.z - 1]);
    return { bloom: 0.4 };
  } };
});
// cronômetro: herói pensando (fundo quente)
function thinkShot({ makeStage }, variant = 0) {
  const s = stage(makeStage, 'night', 3); setSky(s, 0x1c120a, 0x2a1a10, 0x3a2214, 0x1c120a); const c = cam(34);
  const h = makeToonHero(); s.add(h.root);
  const spot = new THREE.SpotLight(0xffe0b0, 18, 8, 0.5, 0.6, 1.5); spot.position.set(0.5, 4, 2.5); spot.target = h.root; s.add(spot);
  return { scene: s, camera: c, update(t) {
    const side = Math.sin(t * 5.5) > 0 ? 1 : -1;
    pose(h, t, { rSh: [-1.2, 0, -0.35], rEl: [-2.1, 0, 0], neck: [0.05, 0.12 * side, 0.05], head: [0.05, 0.1 * side, 0.05 * side] });
    h.tickCape(t, 0.2);
    h.setFace({ eyes: 'open', brow: -0.7, mouth: variant ? 'wavy' : 'line', look: [0.85 * side, -0.2], sweat: 1 });
    place(c, [0, 1.3, 2.3 - t * 0.15], [0, 1.25, 0]);
    return { bloom: 0.4 };
  } };
}
add(M.t1, M.rev1, (a) => thinkShot(a, 0));
// 8. B! igrejas inteiras desabaram sobre quem ficou
add(M.rev1, M.velas, ({ makeStage }) => {
  const s = stage(makeStage, 'morning', 12); noShadowPlane(s); const c = cam(40);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), toon(0xc8bca4)); pl.rotation.x = -Math.PI / 2; pl.receiveShadow = true; s.add(pl);
  const fc = churchFacade(); fc.position.set(0, 0, -6); s.add(fc);
  for (let i = 0; i < 8; i++) { const hs = house(1.6, 2.4, 1.6, 90 + i); hs.position.set((i % 2 ? 1 : -1) * (6.5 + (i >> 1) * 2), 0, -4 - (i >> 1) * 1.5); s.add(hs); }
  const R = (i, k) => fract(Math.sin(i * 12.9898 + k * 78.233) * 43758.5);
  const deb = []; for (let i = 0; i < 18; i++) { const d = box(0.3 + R(i, 1) * 0.5, 0.2 + R(i, 2) * 0.3, 0.3 + R(i, 3) * 0.4, toon(i % 3 ? 0xf0e8d8 : 0xc8582a), [0, 0, 0], 0.008); d.userData.v = [(R(i, 4) - .5) * 5, 2 + R(i, 5) * 4, (R(i, 6) - .5) * 4 + 1]; s.add(d); deb.push(d); }
  const dust = []; for (let i = 0; i < 10; i++) { const p = mk(new THREE.IcosahedronGeometry(0.6, 1), toon(0xd8ccb8), [0, 0, 0], 0.015); s.add(p); dust.push(p); }
  const h = makeToonHero(); h.root.position.set(1.4, 0, 3.2); h.root.rotation.y = Math.PI + 0.2; s.add(h.root);
  return { scene: s, camera: c, update(t) {
    const tc = 0.5, e = t - tc, col = smooth(range(t, tc, tc + 1.4));
    const u = fc.userData; u.roof.position.y = lerp(5.3, 2.0, col); u.roof.rotation.z = col * 0.25; u.main.scale.y = lerp(1, 0.45, col); u.main.position.y = 2.25 * lerp(1, 0.45, col);
    u.towers.forEach((tw, i) => { tw.rotation.z = (i ? -1 : 1) * col * 0.5; tw.position.y = -col * 2.5; });
    deb.forEach(d => { const [vx, vy, vz] = d.userData.v; d.visible = e > 0; const ee = Math.max(0, e); const y = 4 + vy * ee - 4.9 * ee * ee; d.position.set(vx * ee, Math.max(0.15, y), -6 + vz * ee); d.rotation.set(ee * 3, ee * 2, ee); });
    dust.forEach((p, i) => { const k = easeOut(clamp(e / 2.5)); p.visible = e > 0; p.position.set((i / 10 - 0.5) * 10 * (0.5 + k), 0.4 + k * (0.5 + (i % 3) * 0.5), -7 + (i % 3) * 0.6); p.scale.setScalar(Math.max(0.001, (0.4 + k * 1.1) * (1 - 0.5 * smooth(range(e, 2.5, 4))) * Math.min(1, e / 0.25))); });
    pose(h, t, { lSh: [-0.4, 0, 0.5], rSh: [-0.4, 0, -0.5], lEl: [-0.8, 0, 0], rEl: [-0.8, 0, 0], neck: [-0.1, 0, 0] }); h.tickCape(t, 1);
    h.setFace({ eyes: 'open', wide: 1, brow: -0.8, mouth: 'o', look: [0, -0.3] });
    const sh = shake(t * 5, e > 0 ? 18 * Math.max(0, 1 - e / 2) : 0);
    place(c, [3.2 + sh[0] * 3, 1.8 + sh[1] * 3, 9.5 - t * 0.2], [0, 2.4, -4]);
    return { bloom: 0.6 };
  } };
});
// 9. e as velas caídas viraram incêndio
add(M.velas, M.era, ({ makeStage }) => {
  const { s, ch, h } = churchScene(makeStage, { crowd: 0 }); noShadowPlane(s); h.root.visible = false; const c = cam(38);
  const lying = []; for (const [x, z, r] of [[0.15, 0.9, 0.4], [-0.3, 0.3, -0.9], [0.35, -0.4, 2.2]]) { const cd = candle(0.24); cd.rotation.set(0, r, Math.PI / 2); cd.position.set(x, 0.03, z); s.add(cd); lying.push(cd); }
  const st = new THREE.Group(); st.add(mk(new THREE.CylinderGeometry(0.03, 0.12, 1.2, 8), toon(0xe8b040, { emissive: 0x2a1500 }), [0, 0.6, 0], 0.004)); st.rotation.set(0.2, 0, -Math.PI / 2 + 0.05); st.position.set(-0.3, 0.12, -0.6); s.add(st);
  const pts = [[0.1, 0.0, 0.8], [-0.35, 0.05, 0.2], [0.35, 0.1, -0.5], [0.0, 0.25, -1.4], [-0.9, 0.5, -2.2], [1.0, 0.6, -2.9]];
  const fi = fires(s, pts, 0.7);
  const smk = smokeColumn(s, 8, { x: 0.3, y: 0.6, z: -2.5, scale: 0.7, seed: 3 });
  const glow = new THREE.PointLight(0xff7a30, 0, 8, 1.4); glow.position.set(0, 0.8, -0.5); s.add(glow);
  return { scene: s, camera: c, update(t) {
    flick(ch, t, 0.8); fi.update(t);
    fi.forEach((f, i) => { const k = smooth(range(t, 0.15 + (i / 3 | 0) * 0.22, 0.75 + (i / 3 | 0) * 0.22)); f.visible = k > 0.01; f.scale.multiplyScalar(Math.max(0.001, k)); });
    smk.update(t + 4); smk.forEach(p => p.visible = t > 0.8);
    glow.intensity = 9 * smooth(range(t, 0.1, 1.2));
    const sh = shake(t * 6, 8 * Math.max(0, 1 - t / 2.4));
    place(c, [lerp(0.25, 0.1, t / 2.4) + sh[0], 0.75 + sh[1], lerp(3.3, 2.9, t / 2.4)], [0, 0.4, -0.6]);
    return { bloom: 1.1, dof: { focus: 2.2, aperture: 0.004, maxblur: 0.008 } };
  } };
});
// 10. era primeiro de novembro, Dia de Todos os Santos (Lisboa antes do tremor)
add(M.era, M.igr, ({ makeStage }) => {
  const { s, rv, shp } = lisbon(makeStage, { n: 130 }); const c = cam(40);
  return { scene: s, camera: c, update(t) {
    rv.setLevel(-0.2, t); shp.forEach((sh, i) => { sh.position.y = -0.55 + Math.sin(t * 1.3 + i) * 0.04; sh.rotation.z = Math.sin(t * 1.1 + i) * 0.03; });
    const k = easeInOut(range(t, 0, M.igr - M.era));
    place(c, [lerp(6, 2, k), lerp(4.5, 4.0, k), lerp(14, 9, k)], [lerp(2, 1.5, k), lerp(3.0, 3.6, k), -9]);
    return { bloom: 0.4, dof: { focus: 12, aperture: 0.0006, maxblur: 0.003 } };
  } };
});
// 11. as igrejas estavam lotadas
add(M.igr, M.seis, ({ makeStage }) => {
  const { s, ch, people, h } = churchScene(makeStage, { crowd: 18, seed: 4 }); noShadowPlane(s); const c = cam(40);
  h.root.position.set(0.3, 0, -1.2); h.root.rotation.y = Math.PI;
  return { scene: s, camera: c, update(t) {
    flick(ch, t); pose(h, t, { lSh: [-0.6, 0, 0.1], rSh: [-0.6, 0, -0.1], lEl: [-1.4, 0, -0.4], rEl: [-1.4, 0, 0.4] }); h.tickCape(t, 0.1);
    people.forEach((p, i) => { p.setPose({ ...SIT, neck: [0.15, 0, 0] }); p.setFace({ eyes: 'closed', mouth: 'line' }); });
    place(c, [lerp(-1.6, -1.1, t / 1.9), lerp(2.9, 2.7, t / 1.9), 3.4 - t * 0.25], [0, 1.6, -8]);
    return { bloom: 0.8 };
  } };
});
// 12. até seis minutos de tremor (close do herói em pânico)
add(M.seis, M.cais, ({ makeStage }) => {
  const { s, ch, h } = churchScene(makeStage, { crowd: 6, seed: 9 }); noShadowPlane(s); const c = cam(34);
  h.root.position.set(0, 0, 0);
  return { scene: s, camera: c, update(t) {
    flick(ch, t); const wob = Math.sin(t * 13) * 0.07;
    pose(h, t, { lSh: [-1.2, 0, 0.6], rSh: [-1.2, 0, -0.6], lEl: [-1.6, 0, 0], rEl: [-1.6, 0, 0], chest: [0.1, 0, wob], neck: [0.1, 0, -wob] }); h.tickCape(t, 1.4);
    h.setFace({ eyes: 'open', wide: 1, brow: -1, mouth: 'wavy', look: [Math.sin(t * 4) * 0.8, 0], sweat: 1 });
    const sh = shake(t * 6, 18);
    place(c, [0.2 + sh[0] * 2, 1.5 + sh[1] * 2, 2.2], [0, 1.25, 0]);
    return { bloom: 0.7, dof: { focus: 2.2, aperture: 0.006, maxblur: 0.01 } };
  } };
});
// 13. a multidão corre para o cais do Tejo; nenhum prédio pra cair
add(M.cais, M.ate, ({ makeStage }) => {
  const { s, rv, ships, people, h } = quayScene(makeStage, { crowd: 9 }); const c = cam(40);
  const smk = smokeColumn(s, 12, { x: -6, y: 2, z: -16, scale: 1.4, seed: 1 }), smk2 = smokeColumn(s, 10, { x: 7, y: 3, z: -18, scale: 1.2, seed: 3 });
  const D = M.ate - M.cais;
  return { scene: s, camera: c, update(t) {
    rv.setLevel(-0.9, t); ships.forEach((sh, i) => { sh.position.y = -1.35 + Math.sin(t * 1.2 + i) * 0.04; sh.rotation.z = Math.sin(t + i) * 0.03; });
    smk.update(t); smk2.update(t);
    people.forEach((p, i) => { const k = clamp(t / 2.6); const z = lerp(-8 - (i % 3) * 0.8, -1.6 - (i % 3) * 0.7, k); p.root.position.set(-4 + i * 1.0, 0, z); p.root.rotation.y = 0; if (k < 1) pose(p, t, walk(t * 1.6 + i)); else pose(p, t, { neck: [0, (i % 2 ? .3 : -.3), 0] }); p.setFace({ eyes: 'open', mouth: k < 1 ? 'o' : 'line', brow: -0.4 }); });
    const k = clamp(t / 2.6); h.root.position.set(0.6, 0, lerp(-7.5, -1.4, k)); if (k < 1) pose(h, t, walk(t * 1.6)); else pose(h, t, { neck: [0, -0.2, 0] }); h.tickCape(t, 1.2);
    h.setFace({ eyes: 'open', brow: -0.3, mouth: t > 3.3 ? 'smile' : 'line', look: [0, 0] });
    place(c, [lerp(3.2, 2.2, t / D), 1.7, lerp(-10.5, -8.2, t / D)], [0, 0.6, 6]);
    return { bloom: 0.4, dof: { focus: 7, aperture: 0.001, maxblur: 0.004 } };
  } };
});
// 14. até que o rio... recua: navios encalhados na lama
add(M.ate, M.L10, ({ makeStage }) => {
  const { s, rv, ships, people, h } = quayScene(makeStage, { crowd: 7, seed: 5 }); const c = cam(40);
  const t0 = M.recua - M.ate, D = M.L10 - M.ate;
  return { scene: s, camera: c, update(t) {
    const k = smooth(range(t, t0 - 0.2, t0 + 1.9));
    rv.setLevel(lerp(-0.9, -3.15, k), t);
    ships.forEach((sh, i) => { sh.position.y = lerp(-1.35, -3.25, k); sh.rotation.z = (i % 2 ? 1 : -1) * 0.35 * smooth(range(t, t0 + 1.2, t0 + 2.3)); });
    people.forEach((p, i) => { p.root.position.set(-3.6 + i * 1.1, 0, -0.9 - (i % 2) * 0.7); p.root.rotation.y = 0; pose(p, t, i % 3 === 0 && k > 0.3 ? { rSh: [-1.6, 0, -0.2], rEl: [0, 0, 0] } : { neck: [0.3, 0, 0] }); p.setFace({ eyes: 'open', wide: k, mouth: k > 0.2 ? 'o' : 'line', look: [0, 0.6] }); });
    h.root.position.set(0.5, 0, -0.8); h.root.rotation.y = 0.2; pose(h, t, { neck: [0.35, 0, 0], head: [0.2, 0, 0] }); h.tickCape(t, 1);
    h.setFace({ eyes: 'open', wide: k, brow: -0.5, mouth: k > 0.2 ? 'o' : 'line', look: [0, 0.7] });
    place(c, [lerp(-5, -3.5, t / D), lerp(3.4, 3.0, t / D), lerp(-4, -3, t / D)], [1.5, -2.2, 8]);
    return { bloom: 0.4 };
  } };
});
// 15. ESCOLHA 2 · A: ficar no cais com a multidão
add(M.L10, M.b2, ({ makeStage }) => {
  const { s, rv, ships, people, h } = quayScene(makeStage, { crowd: 8, seed: 7 }); const c = cam(36);
  rv.setLevel(-3.15, 0); ships.forEach((sh, i) => { sh.position.y = -3.25; sh.rotation.z = (i % 2 ? 1 : -1) * 0.35; });
  return { scene: s, camera: c, update(t) {
    people.forEach((p, i) => { p.root.position.set(-3.2 + i * 0.85, 0, -0.7 - (i % 2) * 0.6); p.root.rotation.y = (i - 4) * 0.08; pose(p, t + i, { neck: [0.35, 0, 0] }); p.setFace({ eyes: 'open', mouth: i % 2 ? 'smile' : 'o', look: [0, 0.6] }); });
    h.root.position.set(0.3, 0, -0.55); h.root.rotation.y = 0; pose(h, t, { neck: [0.3, 0, 0], lSh: [-0.2, 0, 0.3] }); h.tickCape(t, 1);
    h.setFace({ eyes: 'open', brow: 0.1, mouth: 'line', look: [0, 0.6] });
    place(c, [lerp(-0.6, 0.6, t / 3), -1.9, 5.5], [0, 0.9, -1]);
    return { bloom: 0.4, dof: { focus: 6.3, aperture: 0.0015, maxblur: 0.005 } };
  } };
});
// 16. ESCOLHA 2 · B: subir a colina, longe da água e do fogo
add(M.b2, M.t2, ({ makeStage }) => {
  const s = stage(makeStage, 'after', 12); setSky(s, 0x6a6a7a, 0xb08a70, 0xe8a070, 0x806050); noShadowPlane(s); const c = cam(40);
  const slope = new THREE.Group(); slope.rotation.x = 0.22; s.add(slope);
  const st = new THREE.Mesh(new THREE.PlaneGeometry(3, 40), toon(0xa89c84, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); st.rotation.x = -Math.PI / 2; st.position.set(0, 0.02, -12); st.receiveShadow = true; slope.add(st);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), toon(0x8aa858)); gr.rotation.x = -Math.PI / 2; gr.position.set(0, -0.03, -12); gr.receiveShadow = true; slope.add(gr);
  for (let i = 0; i < 12; i++) { const hs = house(1.6, 2.2, 1.6, 120 + i); hs.position.set((i % 2 ? 1 : -1) * 2.6, 0, 2 - (i >> 1) * 2.4); hs.rotation.y = (i % 2 ? -1 : 1) * Math.PI / 2; slope.add(hs); }
  const smk = smokeColumn(s, 12, { x: 2, y: -6, z: 12, scale: 2, seed: 4 });
  const h = makeToonHero(); slope.add(h.root);
  return { scene: s, camera: c, update(t) {
    smk.update(t);
    h.root.position.set(0.1, 0.02, 0.5 - t * 1.2); h.root.rotation.y = Math.PI; pose(h, t, { ...walk(t * 1.2, 5.2, 0.5), chest: [0.25, 0, 0] }); h.tickCape(t, 1.5);
    h.setFace({ eyes: 'open', brow: 0.6, mouth: 'line' });
    const hp = new THREE.Vector3(); h.root.getWorldPosition(hp);
    place(c, [hp.x - 0.8, hp.y + 1.5, hp.z + 3.4], [hp.x, hp.y + 1.4, hp.z - 3]);
    return { bloom: 0.4 };
  } };
});
add(M.t2, M.rev2, (a) => thinkShot(a, 1));
// 18. B! quarenta minutos depois do tremor: a onda vem do rio
add(M.rev2, M.onda, ({ makeStage }) => {
  const { s, rv, ships, people, h } = quayScene(makeStage, { crowd: 8, seed: 3, mood: 'after' }); const c = cam(40);
  setSky(s, 0x5a6a80, 0x8a9aa8, 0xc8c0b0, 0x707878);
  const wv = wave(80); s.add(wv);
  const D = M.onda - M.rev2 + 0.25;
  return { scene: s, camera: c, update(t) {
    const k = easeIn(clamp(t / D));
    rv.setLevel(lerp(-3.15, -1.2, k), t); ships.forEach((sh, i) => { sh.position.y = lerp(-3.25, -1.4, k); sh.rotation.z = (i % 2 ? 1 : -1) * 0.35 * (1 - k); });
    wv.position.set(0, -3.2, lerp(55, 9, k)); wv.scale.set(1, lerp(1, 1.5, k), 1);
    wv.userData.foam.forEach((f, i) => f.rotation.set(t * 2 + i, t + i, 0));
    const runK = smooth(range(t, 0.8, 1.3));
    people.forEach((p, i) => { p.root.rotation.y = lerp(0, Math.PI, runK); p.root.position.set(-3.6 + i * 1.0, 0, -1 - (i % 2) * 0.6 - runK * (t - 0.8) * 2.6); if (runK > 0.5) pose(p, t, run(t + i)); else pose(p, t, { neck: [-0.1, 0, 0] }); p.setFace({ eyes: 'open', wide: 1, mouth: 'open', brow: -1 }); });
    place(c, [1.6, 2.0, -9.5], [0, 1.6, 10]);
    return { bloom: 0.4 };
  } };
});
// 19. a onda engole o cais e a cidade baixa; depois vieram mais duas
add(M.onda, M.alto, ({ makeStage }) => {
  const { s, rv, ships, back, h } = quayScene(makeStage, { crowd: 0, mood: 'after' }); h.root.visible = false; const c = cam(42);
  setSky(s, 0x4a5a70, 0x7a8a98, 0xb8b0a0, 0x606868);
  const wv = wave(80); s.add(wv);
  const foam = motes(s, 60, { color: 0xffffff, size: 0.35, box: [30, 1, 14], center: [0, 0.6, -5], seed: 9, opacity: 0.8 });
  const t2 = M.duas - M.onda;
  return { scene: s, camera: c, update(t) {
    const lvl = lerp(-1.2, 1.4, smooth(range(t, 0, 1.4))) + 0.6 * smooth(range(t, t2, t2 + 1));
    rv.setLevel(lvl, t); rv.water.scale.set(1, 1.6, 1); rv.water.position.z = 10;
    ships.forEach((sh, i) => { sh.position.set(sh.position.x, lvl - 0.3, 7 + (i % 2) * 4 - t * 1.6); sh.rotation.z = Math.sin(t * 2 + i) * 0.4; });
    wv.visible = t < 1.6 || t > t2 - 0.4; wv.position.set(0, lvl - 3.5, t < 1.6 ? lerp(10, -12, clamp(t / 1.6)) : lerp(25, -10, clamp((t - t2 + 0.4) / 1.6)));
    foam.update(t, { drift: 0.3 }); foam.forEach(f => f.position.y = Math.max(f.position.y, lvl + 0.05));
    back.forEach((hs, i) => hs.rotation.z = smooth(range(t, 0.8 + i * 0.03, 1.6)) * (i % 3 === 0 ? 0.4 : 0));
    place(c, [lerp(-12, -11, t / 5), lerp(8, 8.4, t / 5), -18], [0, -1.5, 2]);
    return { bloom: 0.4 };
  } };
});
// 20. lá do alto você vê Lisboa queimar... e sobrevive
add(M.alto, M.stats, ({ makeStage }) => {
  const { s, houses } = lisbon(makeStage, { mood: 'after', burnt: true, ships: false, n: 80 }); const c = cam(38);
  setSky(s, 0x2a1a30, 0x8a3a3a, 0xf08a40, 0x402020); s.userData.key.color.set(0xffa060);
  const fi = fires(s, houses.filter((_, i) => i % 7 === 0).map(hs => [hs.position.x, hs.position.y + 1, hs.position.z]), 1.6);
  const smk = [smokeColumn(s, 10, { x: -9, y: 1, z: -6, scale: 1.6, seed: 1 }), smokeColumn(s, 10, { x: 6, y: 1, z: -5, scale: 1.4, seed: 5 }), smokeColumn(s, 8, { x: 1, y: 1, z: -3, scale: 1.8, seed: 8 })];
  const top = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 1, 16), toon(0x6a8a40)); top.position.set(-4, hillH(-4, -18) - 0.3, -18); s.add(top);
  const h = makeToonHero(); h.root.position.set(-4, hillH(-4, -18) + 0.2, -18); h.root.rotation.y = 0; s.add(h.root);
  return { scene: s, camera: c, update(t) {
    fi.update(t); smk.forEach(x => x.update(t));
    const turn = smooth(range(t, M.sob - M.alto - 0.2, M.sob - M.alto + 0.3));
    h.root.rotation.y = lerp(0.1, Math.PI - 0.3, turn);
    pose(h, t, { lSh: [0.05, 0, lerp(0.2, 0.3, turn)], rSh: [lerp(0.05, -0.3, turn), 0, lerp(-0.2, -2.6, turn)], rEl: [0, 0, -0.4 * Math.sin(t * 16) * turn] }); h.tickCape(t, 1.6);
    h.setFace({ eyes: turn > 0.5 ? 'happy' : 'open', mouth: turn > 0.5 ? 'grin' : 'o', brow: 0.2 });
    const hp = h.root.position;
    place(c, [hp.x + lerp(-1.2, -0.6, t / 3.5), hp.y + 1.75, hp.z - 3.0], [hp.x + 2, hp.y + 0.2, hp.z + 12]);
    return { bloom: 0.9 };
  } };
});
// 21. trinta a quarenta mil mortos; 85% dos prédios destruídos
add(M.stats, M.L14, ({ makeStage }) => {
  const s = stage(makeStage, 'grey', 12); setSky(s, 0x4a4a52, 0x7a7a80, 0xa8a09a, 0x605a58); const c = cam(40);
  terrain(s, { color: 0x7a8a60, size: 70, z: -36 });
  const houses = city(s, { seed: 9, n: 110, ruined: true, burnt: true, xr: [-16, 16], zr: [-26, -4] });
  const smk = [smokeColumn(s, 10, { x: -6, y: 2, z: -20, scale: 1.4, seed: 2, color: 0x2a2626 }), smokeColumn(s, 10, { x: 6, y: 3, z: -22, scale: 1.6, seed: 6, color: 0x2a2626 })];
  const fi = fires(s, houses.filter((_, i) => i % 9 === 0).map(hs => [hs.position.x, hs.position.y + 0.3, hs.position.z]), 0.9);
  const D = M.L14 - M.stats;
  return { scene: s, camera: c, update(t) {
    smk.forEach(x => x.update(t)); fi.update(t);
    place(c, [lerp(-4, 2, t / D), lerp(9.5, 10, t / D), 8], [lerp(-2, 2, t / D), 1.5, -14]);
    return { bloom: 0.5, exposure: 0.95 };
  } };
});
// 22. CTA: congela em preto e branco (só o vermelho fica), comentário COLINA
add(M.L14, DUR - 1.35, ({ makeStage }) => {
  const { s, houses } = lisbon(makeStage, { mood: 'after', burnt: true, ships: false, n: 60 }); const c = cam(36);
  setSky(s, 0x2a1a30, 0x8a3a3a, 0xf08a40, 0x402020);
  const fi = fires(s, houses.filter((_, i) => i % 6 === 0).map(hs => [hs.position.x, hs.position.y + 1, hs.position.z]), 1.4);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 1, 16), toon(0x6a8a40)); top.position.set(-4, hillH(-4, -18) - 0.3, -18); s.add(top);
  const h = makeToonHero(); h.root.position.set(-4, hillH(-4, -18) + 0.2, -18); h.root.rotation.y = Math.PI - 0.15; s.add(h.root);
  pose(h, 0.3, { rSh: [-1.4, 0, -0.1], rEl: [-0.2, 0, 0], lSh: [0.05, 0, 0.35], lEl: [-1.4, 0, 0] }); h.tickCape(1.3, 1.5);
  h.setFace({ eyes: 'open', brow: 0.3, mouth: 'smile', look: [0, 0] });
  return { scene: s, camera: c, update(t) {
    fi.update(t);
    const tf = M.prox - M.L14;
    if (t > tf) { pose(h, t, { lSh: [0.05, 0, 0.3], rSh: [0.05, 0, -0.3], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0] }); h.setFace({ eyes: 'open', brow: 0.5, mouth: 'smile', look: [0, 0] }); h.tickCape(t, 1.5); }
    const hp = h.root.position;
    place(c, [hp.x + 0.2, hp.y + 1.35, hp.z - lerp(3.3, 2.7, easeInOut(t / 3.8))], [hp.x, hp.y + 1.2, hp.z]);
    return { dof: { focus: 3, aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 };
  } };
});
// 23. zoom rápido de volta ao quadro 1 (igreja tremendo): emenda com o começo
add(DUR - 1.35, DUR, ({ makeStage }) => {
  const r = hookScene2(makeStage); const c = cam(40);
  return { scene: r.s, camera: c, update(t) {
    const T = 1.35, tl = t - (T - 1 / 30);
    hookUpdate2(r, tl);
    const k = 1 - easeIn(clamp(t / (T - 1 / 30))), kk = k * k * (3 - 2 * k);
    hookCam(c, tl, kk);
    return { bloom: 0.8 };
  } };
});
export const SHOTS = S;

/* ---------- camada 2D, cor e legendas ---------- */
const TAGS = [
  ['LISBOA · 1755', M.data + 0.05, M.chao - 0.05, { color: '#ffd23a' }],
  ['TERREMOTO', M.chao + 0.05, M.L6 - 0.05, { color: '#ff6a6a' }],
  ['IGREJAS DESABARAM', M.rev1 + 0.8, M.velas - 0.05, { color: '#ff6a6a' }],
  ['INCÊNDIO', M.velas + 0.1, M.era - 0.05, { color: '#ffa040' }],
  ['1º DE NOVEMBRO · 9H40', M.era + 0.05, M.dia - 0.05, { color: '#ffd23a' }],
  ['DIA DE TODOS OS SANTOS', M.dia, M.igr - 0.05],
  ['IGREJAS LOTADAS · VELAS ACESAS', M.igr + 0.05, M.seis - 0.05, { px: 40 }],
  ['CAIS DO RIO TEJO', M.cais + 0.05, M.nem - 0.05, { color: '#7fd8ff' }],
  ['NENHUM PRÉDIO PRA CAIR', M.nem, M.ate - 0.05],
  ['O RIO TEJO RECUA', M.recua, M.L10 - 0.05, { color: '#7fd8ff' }],
  ['40 MINUTOS DEPOIS', M.rev2 + 0.6, M.onda - 0.05, { color: '#ffd23a' }],
  ['+2 ONDAS', M.duas, M.alto - 0.05, { color: '#7fd8ff' }],
  ['VOCÊ SOBREVIVEU', M.sob, M.stats - 0.05, { color: '#7fffa0' }],
  ['MORTOS', M.stats + 0.15, M.L14 - 0.05, { y: 470, px: 40, color: '#efe4cf' }],
  ['DOS PRÉDIOS DESTRUÍDOS', M.pct, M.L14 - 0.05, { y: 690, px: 38, color: '#efe4cf' }],
  ['PRÓXIMO: O MAR VAI SUMIR', M.prox + 0.05, DUR - 1.4, { color: '#7fd8ff', px: 40 }],
];
const D1 = { L: M.L6, a: M.a1, b: M.b1, t: M.t1, rev: M.rev1, title: 'ESCOLHA 1', A: ['Se proteger sob o', 'arco da igreja'], B: ['Correr para a', 'rua aberta'], ok: 'B' };
const D2 = { L: M.L10, a: M.a2, b: M.b2, t: M.t2, rev: M.rev2, title: 'ESCOLHA 2', A: ['Ficar no cais', 'com a multidão'], B: ['Subir a colina, longe', 'da água e do fogo'], ok: 'B' };
const HOOKQ = [['E SE VOCÊ', 'ESTIVESSE', 'EM LISBOA?'], '1755'];
export function OVERLAY(ctx, t) {
  hookQ(ctx, t, 0, M.data - 0.1, ...HOOKQ); hookQ(ctx, t, DUR - 0.3, DUR + 1, ...HOOKQ);
  for (const [s, a, b, o] of TAGS) tag(ctx, t, a, b, s, o);
  bigWord(ctx, t, M.seis + 0.1, M.cais - 0.05, 'ATÉ 6 MINUTOS', { y: 420, color: '#ffd23a', px: 92 });
  bigWord(ctx, t, M.stats + 0.05, M.L14 - 0.05, '30 A 40 MIL', { y: 390, color: '#ff6a6a', px: 100 });
  bigWord(ctx, t, M.pct - 0.1, M.L14 - 0.05, '85%', { y: 600, color: '#ffd23a', px: 130 });
  decision(ctx, t, D1); decision(ctx, t, D2);
  commentBox(ctx, t, M.L14 + 0.1, M.L14 + 0.5, M.prox - 0.1, 'COLINA');
  flash(ctx, t, M.teto2, 0.15, '255,255,255', 0.4);
  flash(ctx, t, M.rev1, 0.25, '120,255,150', 0.35); flash(ctx, t, M.rev2, 0.25, '120,255,150', 0.35);
  flash(ctx, t, M.rev1 + 0.5, 0.2, '255,240,220', 0.5);
  flash(ctx, t, M.L14, 0.15, '255,255,255', 0.6);
}
export function GRADE(t) { return { bw: t >= M.L14 && t < DUR - 1.35 ? 1 : 0 }; }
export function NOCAP(t) { return (t >= M.a1 && t < M.rev1 + 1.4) || (t >= M.a2 && t < M.rev2 + 1.4); }
