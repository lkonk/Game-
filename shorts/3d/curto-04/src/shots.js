// Curto 4 — Hindenburg, 1937, refeito em 3D cartoon. Cada cena: { start, end, build } com update(t local).
import * as THREE from 'three';
import { makeToonHero, makeToonPerson, toon } from './toon.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, cam, place, shake } from './anim.js';
import { M, DUR } from './timing.js';
import { stage, setSky, motes, box, mk } from './sets.js';
import { smokeColumn, fires } from './sets6.js';
import { airship, skeleton, gasCells, mast, field, hangar, deckRoom } from './sets4.js';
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
const SH = [0x3a3a4a, 0x6a3a3a, 0x2a4a6a, 0x5a5a3a, 0x4a2a5a, 0xe8e0d0];
const PA = [0x2a2a30, 0x3a3020, 0x2a3040, 0x3a3a3a];
const HA = [0x3a2414, 0x8a5a2a, 0x1a1414, 0xd8b060, 0x5a3018];
function civ(i, o = {}) { return makeToonPerson({ skin: SK[i % 5], shirt: SH[(i * 3 + 1) % 6], pants: PA[i % 4], hair: HA[(i * 2) % 5], shoes: 0x1a1414, ...o }); }
const FALL = { lSh: [-2.4, 0, 0.9], rSh: [-2.4, 0, -0.9], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0], lHip: [-0.6, 0, 0.3], rHip: [0.2, 0, -0.3], lKn: [0.9, 0, 0], rKn: [0.3, 0, 0] };
const CROUCH = { lHip: [-1.3, 0, 0.25], rHip: [-1.3, 0, -0.25], lKn: [2.0, 0, 0], rKn: [2.0, 0, 0], lSh: [-0.9, 0, 0.5], rSh: [-0.9, 0, -0.5], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0], drop: -0.33, chest: [0.5, 0, 0] };

/* ---------- céu do entardecer em Lakehurst ---------- */
function dusk(s, fire = 0) { setSky(s, 0x1a1c3a, 0x4a4670, fire ? 0xf08a40 : 0xe09a6a, 0x2a2a30); }
function outdoor(makeStage, { shadow = 30, fire = 0 } = {}) {
  const s = stage(makeStage, 'after', shadow); dusk(s, fire);
  s.userData.key.color.set(0xffc8a0); s.userData.key.intensity = 1.8; s.userData.key.position.set(-6, 8, 6);
  return s;
}
// fogo e fumaça distribuídos no casco: mostra os que estão na parte já queimada (u > 1 - b)
function hullFire(ship, s, n = 26) {
  const { L, R } = ship.userData, sp = [];
  for (let i = 0; i < n; i++) { const u = 1 - i / n * 0.98, a = (i * 2.4) % (Math.PI * 2); const x = -L / 2 + u * L, r = 5 * Math.pow(Math.sin(Math.PI * u ** 0.85), 0.62);
    for (let k = 0; k < 2; k++) { const f = glowSprite(k ? 0xff7a2a : 0xffd070, (k ? 6 : 4) * (0.6 + r / 5)); f.position.set(x, Math.sin(a) * r * 0.8 + (k ? 1 : 0), Math.cos(a) * r * 0.8); f.userData.u = u; f.userData.k = i * 2 + k; ship.add(f); sp.push(f); } }
  sp.update = (b, t) => sp.forEach(f => { const on = f.userData.u > 1 - b; f.visible = on; if (on) f.scale.setScalar((f.userData.k % 2 ? 6 : 4) * (0.75 + 0.3 * Math.sin(t * 11 + f.userData.k))); });
  return sp;
}

/* ---------- deck de passageiros ---------- */
function deckScene(makeStage, { crowd = 6, seed = 1, fire = 0 } = {}) {
  const s = stage(makeStage, 'room', 6); setSky(s, 0x1a2040, 0x4a4a78, fire ? 0xc85a2a : 0xd08a6a, 0x181820);
  s.userData.key.intensity = 0.5; s.userData.key.color.set(0xffe0b0);
  const d = deckRoom(s, { len: 14 });
  const glow = new THREE.PointLight(0xff7a30, 0, 14, 1.2); glow.position.set(4, 2, -4); s.add(glow);
  const people = []; for (let i = 0; i < crowd; i++) { const p = civ(i + seed, i % 3 === 0 ? { cap: 0x2a2a30 } : {}); const x = (i % 2 ? 1 : -1) * (1.8 + (i >> 1) * 1.5); p.root.position.set(x, 0, -2.3); p.root.rotation.y = Math.PI; s.add(p.root); people.push(p); }
  const h = makeToonHero(); s.add(h.root);
  return { s, d, people, h, glow };
}
const FACE0 = { pos: [0.03, 1.5, -0.05], look: [0, 1.27, -2] };
const FACE_FAR = { pos: [0.7, 2.1, 1.7], look: [0, 0.9, -6] };
function hookScene(makeStage) { const r = deckScene(makeStage, { crowd: 6, seed: 2 }); r.h.root.position.set(0, 0, -1.9); return r; }
function hookUpdate(r, t) {
  const { h, people } = r;
  pose(h, t, { neck: [-0.1, -0.15, 0], head: [-0.1, -0.1, 0], lSh: [0.1, 0, 0.22], rSh: [0.1, 0, -0.22], lEl: [-0.5, 0, 0], rEl: [-0.5, 0, 0] }); h.tickCape(t, 0.2);
  h.setFace({ eyes: 'open', wide: 0.5, brow: -0.7, mouth: 'wavy', look: [-0.25, -0.6], sweat: 0.6 });
  people.forEach((p, i) => { pose(p, t + i, { neck: [0.35, 0, 0], lSh: [-0.4, 0, 0.2], rSh: [-0.4, 0, -0.2], lEl: [-1.0, 0, 0], rEl: [-1.0, 0, 0] }); p.setFace({ eyes: blink(t, [0.8 + i * 0.4]) ? 'closed' : 'open', mouth: 'smile', look: [0, -0.6] }); });
}

const S = [];
const add = (start, end, build) => S.push({ start, end, build });

// 1. gancho: rosto do herói no deck, recua e mostra os passageiros nas janelas
add(0, M.data, ({ makeStage }) => {
  const r = hookScene(makeStage); const c = cam(36);
  return { scene: r.s, camera: c, update(t) {
    hookUpdate(r, t);
    const k = easeInOut(range(t, 0.3, M.data));
    place(c, FACE0.pos.map((v, i) => lerp(v, FACE_FAR.pos[i], k)), FACE0.look.map((v, i) => lerp(v, FACE_FAR.look[i], k)));
    return { bloom: 0.7, dof: { focus: lerp(1.85, 3.6, k), aperture: 0.003, maxblur: 0.008 } };
  } };
});
// 2. 6 de maio de 1937: o dirigível no céu do entardecer
add(M.data, M.nj, ({ makeStage }) => {
  const s = outdoor(makeStage); const c = cam(40); field(s);
  const sh = airship(); s.add(sh); const ms = mast(20); ms.position.set(-60, 0, -10); s.add(ms);
  const hg = hangar(); hg.position.set(30, 0, -90); s.add(hg);
  return { scene: s, camera: c, update(t) {
    sh.position.set(lerp(20, 8, t / 2.7), 26, -10); sh.rotation.z = Math.sin(t * 0.6) * 0.01;
    place(c, [lerp(-14, -18, t / 2.7), 2.2, 62], [sh.position.x - 4, 22, -10]);
    return { bloom: 0.5 };
  } };
});
// 3. Nova Jérsei: equipe em terra junto à torre
add(M.nj, M.pousa, ({ makeStage }) => {
  const s = outdoor(makeStage); const c = cam(38); field(s);
  const sh = airship(); s.add(sh); const ms = mast(20); ms.position.set(-6, 0, -18); s.add(ms);
  const crew = []; for (let i = 0; i < 9; i++) { const p = civ(i + 3, { shirt: 0xe8e0d0, cap: 0x2a3a5a }); p.root.position.set(-6 + i * 1.3, 0, -4 - (i % 3) * 1.1); p.root.rotation.y = Math.PI; s.add(p.root); crew.push(p); }
  return { scene: s, camera: c, update(t) {
    sh.position.set(lerp(30, 24, t / 1.3), 24, -30);
    crew.forEach((p, i) => { pose(p, t + i, i % 3 === 0 ? { rSh: [-2.6, 0, -0.2], rEl: [-0.2, 0, 0] } : { neck: [0.4, 0, 0] }); });
    place(c, [lerp(2, 3, t / 1.3), 1.6, 4], [8, 14, -30]);
    return { bloom: 0.5 };
  } };
});
// 4. o Hindenburg se prepara para pousar (cabos descendo)
add(M.pousa, M.hidro, ({ makeStage }) => {
  const s = outdoor(makeStage); const c = cam(40); field(s);
  const sh = airship(); s.add(sh); const ms = mast(20); ms.position.set(-48, 0, -6); s.add(ms);
  const ropes = []; for (const x of [-22, -18]) { const rp = mk(new THREE.CylinderGeometry(0.05, 0.05, 1, 5), toon(0xd8c8a0), [0, 0, 0], 0); s.add(rp); ropes.push([rp, x]); }
  return { scene: s, camera: c, update(t) {
    sh.position.set(lerp(2, -2, t / 2.1), 24, -6);
    ropes.forEach(([rp, x]) => { const len = lerp(1, 18, smooth(range(t, 0.3, 2.0))); rp.scale.y = len; rp.position.set(sh.position.x + x, 24 - 3.2 - len / 2, -6); });
    place(c, [lerp(-30, -26, t / 2.1), 18, 46], [sh.position.x - 6, 22, -6]);
    return { bloom: 0.5 };
  } };
});
// 5-6. raio-x: 200 mil m³ de hidrogênio, um gás altamente inflamável
function xrayShot(makeStage, warn) {
  const s = stage(makeStage, 'night', 30); setSky(s, 0x06101e, 0x0e2440, 0x1a3a5a, 0x06101e); const c = cam(40);
  const sh = airship(); s.add(sh); sh.userData.frame.visible = true;
  sh.userData.parts.forEach(p => { if (p.material && p.material.isMeshToonMaterial) { p.material = p.material.clone(); p.material.transparent = true; p.material.opacity = 0.18; p.material.depthWrite = false; p.children.forEach(o => o.visible = false); } });
  const gc = gasCells(); s.add(gc);
  return { s, c, sh, gc, update(t) {
    gc.userData.cells.forEach((cl, i) => { const k = warn ? 0.5 + 0.5 * Math.sin(t * 8 + i * 0.6) : 0.4 + 0.1 * Math.sin(t * 2 + i); cl.material.emissive.set(warn ? 0xc04a1a : 0x2a6a9a); cl.material.emissiveIntensity = k; });
  } };
}
add(M.hidro, M.gas, ({ makeStage }) => {
  const x = xrayShot(makeStage, false);
  return { scene: x.s, camera: x.c, update(t) { x.update(t); place(x.c, [lerp(-12, 6, t / 3.7), lerp(8, 5, t / 3.7), 34], [lerp(-6, 4, t / 3.7), 0, 0]); return { bloom: 1.0 }; } };
});
add(M.gas, M.faisca, ({ makeStage }) => {
  const x = xrayShot(makeStage, true);
  return { scene: x.s, camera: x.c, update(t) { x.update(t); place(x.c, [lerp(10, 14, t / 1.95), 3, 14], [16, 0, 0]); return { bloom: 1.2 }; } };
});
// 7. uma faísca estática... a cauda (e o fogo nasce)
add(M.faisca, M.fogo, ({ makeStage }) => {
  const s = outdoor(makeStage, { fire: 1 }); const c = cam(36);
  const sh = airship(); s.add(sh); sh.position.set(0, 0, 0);
  const sp = [0, 1, 2].map(i => { const g = glowSprite(i ? 0x9ad8ff : 0xffffff, i ? 4.5 : 2.2); g.position.set(20, 4.4, 0.5); s.add(g); return g; });
  const fire = hullFire(sh, s);
  const tc = M.cauda - M.faisca;
  return { scene: s, camera: c, update(t) {
    sp.forEach((g, i) => { g.visible = t < tc + 0.1 && Math.sin(t * 40 + i * 2) > -0.2; g.position.set(20 + Math.sin(t * 50 + i) * 0.3, 4.4 + Math.cos(t * 43 + i) * 0.2, 0.5); });
    const b = smooth(range(t, tc, tc + 0.7)) * 0.12; sh.userData.burn(b > 0.06 ? 0.06 : 0); fire.update(b, t);
    const k = smooth(range(t, tc - 0.1, tc + 0.4));
    place(c, [lerp(12, 8, k), lerp(-1, -3, k), lerp(14, 22, k)], [lerp(21, 22, k), lerp(3, 2, k), 0]);
    return { bloom: 1.0 };
  } };
});
// 8. em segundos, o fogo engole a estrutura (a cauda afunda)
add(M.fogo, M.trinta, ({ makeStage }) => {
  const s = outdoor(makeStage, { fire: 1 }); const c = cam(40); field(s); setSky(s, 0x1a1428, 0x5a3a48, 0xf08a40, 0x2a2020);
  const sh = airship(); s.add(sh); const fire = hullFire(sh, s); const ms = mast(20); ms.position.set(-46, 0, -6); s.add(ms);
  const smk = [smokeColumn(s, 10, { x: 20, y: 22, z: -6, scale: 2.4, seed: 1, color: 0x2a2424 }), smokeColumn(s, 10, { x: 8, y: 24, z: -6, scale: 2.0, seed: 4, color: 0x2a2424 })];
  const glow = new THREE.PointLight(0xff8a3a, 400, 120, 1.4); s.add(glow);
  return { scene: s, camera: c, update(t) {
    const b = lerp(0.12, 0.55, easeIn(clamp(t / 2.1)) * 0.5 + clamp(t / 2.1) * 0.5);
    sh.position.set(0, 22 - b * 6, -6); sh.rotation.z = -b * 0.35; sh.userData.burn(b); fire.update(b, t);
    smk.forEach((x, i) => { x.forEach(p => p.visible = b > 0.2 + i * 0.1); x.update(t); });
    glow.position.set(18 - b * 30, 20, 4); glow.intensity = 100 + 80 * b;
    const k = shake(t * 6, 6);
    place(c, [-36 + k[0] * 4, 6 + k[1] * 4, 52], [0, 17, -6]);
    return { bloom: 0.9 };
  } };
});
// 9. trinta metros do chão (dentro do deck inclinado, brilho laranja lá fora)
function tiltedDeck(makeStage, crowd = 4, seed = 5) {
  const r = deckScene(makeStage, { crowd, seed, fire: 1 }); r.glow.intensity = 30;
  const fl = []; for (let i = 0; i < 10; i++) { const f = glowSprite(i % 2 ? 0xff7a2a : 0xffc860, 3 + (i % 3)); f.position.set(-8 + i * 2.2, -4 - (i % 3), -9); r.s.add(f); fl.push(f); }
  r.fl = fl; return r;
}
const flick = (fl, t) => fl.forEach((f, i) => f.material.opacity = 0.7 + 0.3 * Math.sin(t * 12 + i * 1.7));
add(M.trinta, M.L6, ({ makeStage }) => {
  const r = tiltedDeck(makeStage, 3, 7); const c = cam(40);
  r.h.root.position.set(0.3, 0, -2.35); r.h.root.rotation.y = Math.PI;
  return { scene: r.s, camera: c, update(t) {
    flick(r.fl, t); r.glow.intensity = 30 + 10 * Math.sin(t * 9);
    pose(r.h, t, { chest: [0.45, 0, 0], neck: [0.5, 0, 0], lSh: [-0.9, 0, 0.3], rSh: [-0.9, 0, -0.3], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0] }); r.h.tickCape(t, 1.4);
    r.people.forEach((p, i) => { pose(p, t + i, { lSh: [-0.6, 0, 0.9], rSh: [-0.6, 0, -0.9], neck: [0.3, 0, 0] }); p.setFace({ eyes: 'open', wide: 1, mouth: 'o', brow: -0.8 }); });
    const k = shake(t * 6, 14);
    place(c, [1.4 + k[0] * 2, 2.15 + k[1] * 2, 0.6], [0.2, -1.2, -5], 0.14);
    return { bloom: 0.8 };
  } };
});
// 10. ESCOLHA 1 · A: pular da janela agora
add(M.L6, M.b1, ({ makeStage }) => {
  const r = tiltedDeck(makeStage, 4, 9); const c = cam(40);
  return { scene: r.s, camera: c, update(t) {
    flick(r.fl, t);
    const tA = M.a1 - M.L6, go = clamp((t - tA) / 0.9);
    r.h.root.position.set(lerp(-0.5, 0.2, go), lerp(0, go > 0.85 ? 0.9 : 0, smooth(range(go, 0.85, 1))), lerp(0, -2.4, go));
    r.h.root.rotation.y = go > 0 ? Math.PI : 0;
    if (go > 0 && go < 0.85) pose(r.h, t, run(t)); else if (go >= 0.85) pose(r.h, t, { ...CROUCH, chest: [0.6, 0, 0], lSh: [-2.2, 0, 0.5], rSh: [-2.2, 0, -0.5] }); else pose(r.h, t, { neck: [0, -0.4, 0] });
    r.h.tickCape(t, 1.6); r.h.setFace({ eyes: 'open', wide: 0.9, brow: -0.9, mouth: go > 0 ? 'open' : 'line', sweat: 1 });
    r.people.forEach((p, i) => { pose(p, t + i, { lSh: [-0.6, 0, 0.9], rSh: [-0.6, 0, -0.9] }); p.setFace({ eyes: 'open', wide: 1, mouth: 'o' }); });
    const k = shake(t * 6, 10);
    place(c, [1.3 + k[0], 1.7 + k[1], 1.8], [-0.2, 1.0, -2.4], 0.12);
    return { bloom: 0.8 };
  } };
});
// 11. ESCOLHA 1 · B: esperar a cabine encostar na terra
add(M.b1, M.t1, ({ makeStage }) => {
  const r = tiltedDeck(makeStage, 5, 11); const c = cam(38);
  r.h.root.position.set(0, 0, -0.6);
  return { scene: r.s, camera: c, update(t) {
    flick(r.fl, t);
    pose(r.h, t, { lSh: [-0.5, 0, 0.3], rSh: [-1.3, 0, -0.1], rEl: [-0.6, 0, 0], lEl: [-0.5, 0, 0], neck: [0.1, 0.3, 0] }); r.h.tickCape(t, 0.6);
    r.h.setFace({ eyes: 'open', brow: -0.3, mouth: 'wavy', look: [-0.5, 0] });
    r.people.forEach((p, i) => { p.root.position.z = -0.8; p.root.rotation.y = 0; pose(p, t + i, { lSh: [-0.3, 0, 0.3], neck: [0, 0, 0] }); p.setFace({ eyes: 'open', mouth: 'line', brow: -0.3 }); });
    place(c, [0.25, 1.45, 1.75], [0, 1.2, -0.6], 0.08);
    return { bloom: 0.8 };
  } };
});
// cronômetro: herói pensando, brilho do fogo atrás
function thinkShot({ makeStage }, variant = 0) {
  const s = stage(makeStage, 'night', 3); setSky(s, 0x1c120a, 0x3a1a10, 0x8a3a14, 0x1c120a); const c = cam(34);
  const h = makeToonHero(); s.add(h.root);
  const spot = new THREE.SpotLight(0xffc890, 18, 8, 0.5, 0.6, 1.5); spot.position.set(0.5, 4, 2.5); spot.target = h.root; s.add(spot);
  const back = glowSprite(0xff6a2a, 6); back.position.set(0, 1.5, -4); s.add(back);
  return { scene: s, camera: c, update(t) {
    const side = Math.sin(t * 5.5) > 0 ? 1 : -1;
    pose(h, t, { rSh: [-1.2, 0, -0.35], rEl: [-2.1, 0, 0], neck: [0.05, 0.12 * side, 0.05], head: [0.05, 0.1 * side, 0.05 * side] }); h.tickCape(t, 0.4);
    h.setFace({ eyes: 'open', brow: -0.7, mouth: variant ? 'wavy' : 'line', look: [0.85 * side, -0.2], sweat: 1 });
    back.scale.setScalar(6 + Math.sin(t * 9) * 0.5);
    place(c, [0, 1.3, 2.3 - t * 0.15], [0, 1.25, 0]);
    return { bloom: 0.6 };
  } };
}
add(M.t1, M.rev1, (a) => thinkShot(a, 0));
// 13. A! pular agora: o herói salta da janela do dirigível em chamas
add(M.rev1, M.quem, ({ makeStage }) => {
  const s = outdoor(makeStage, { fire: 1 }); const c = cam(40); field(s); setSky(s, 0x1a1428, 0x5a3a48, 0xf08a40, 0x2a2020);
  const sh = airship(); s.add(sh); sh.position.set(14, 9.5, -4); sh.rotation.z = -0.18; sh.userData.burn(0.6); const fire = hullFire(sh, s);
  const glow = new THREE.PointLight(0xff8a3a, 120, 60, 1.4); glow.position.set(20, 8, 4); s.add(glow);
  const h = makeToonHero(); s.add(h.root);
  return { scene: s, camera: c, update(t) {
    fire.update(0.6, t);
    const tj = 0.25, e = Math.max(0, t - tj), y = Math.max(0, 5.4 - 4.9 * e * e);
    h.root.position.set(3 - e * 0.8, y, 0.5); h.root.rotation.y = 0.4;
    if (y > 0) pose(h, t, FALL); else pose(h, t, CROUCH);
    h.tickCape(t, 2.5); h.setFace({ eyes: y > 0 ? 'open' : 'closed', wide: 1, brow: -0.9, mouth: y > 0 ? 'open' : 'wavy' });
    const k = shake(t * 6, y > 0 ? 6 : 16);
    place(c, [-3.5 + k[0], 1.4 + k[1], 9], [2, lerp(5, 1.5, smooth(range(t, 0.3, 1.2))), 0]);
    return { bloom: 0.9 };
  } };
});
// 14. quem esperou ficou preso sob a estrutura metálica em chamas
add(M.quem, M.cai, ({ makeStage }) => {
  const s = outdoor(makeStage, { fire: 1 }); const c = cam(42); field(s); setSky(s, 0x1a1428, 0x4a3040, 0xe07a3a, 0x2a2020);
  const sh = airship(); s.add(sh); sh.userData.burn(1); const fire = hullFire(sh, s);
  const smk = [smokeColumn(s, 12, { x: 10, y: 4, z: -6, scale: 2.4, seed: 2, color: 0x1e1a1a }), smokeColumn(s, 12, { x: -10, y: 4, z: -6, scale: 2.2, seed: 5, color: 0x1e1a1a })];
  const glow = new THREE.PointLight(0xff8a3a, 500, 120, 1.4); glow.position.set(0, 10, 10); s.add(glow);
  return { scene: s, camera: c, update(t) {
    const k = easeIn(clamp(t / 2.2));
    sh.position.set(4, lerp(9, 4.2, k), -6); sh.rotation.z = lerp(-0.18, -0.05, k); sh.scale.set(1, lerp(1, 0.7, k), 1);
    fire.update(1, t); smk.forEach(x => x.update(t));
    const sk = shake(t * 6, t > 2.2 ? 20 * Math.max(0, 1 - (t - 2.2) / 1.5) : 4);
    place(c, [-30 + sk[0] * 4, 5 + sk[1] * 4, 34 - t * 0.6], [2, 5, -6]);
    return { bloom: 0.9 };
  } };
});
// cena no chão perto dos destroços (fumaça e calor)
function groundScene(makeStage, { smoke = true } = {}) {
  const s = outdoor(makeStage, { fire: 1, shadow: 14 }); field(s); setSky(s, 0x1a1428, 0x4a3040, 0xe07a3a, 0x2a2020);
  const wr = skeleton({ L: 60, R: 5 }); wr.position.set(16, 3.2, -10); wr.scale.set(1, 0.65, 1); s.add(wr);
  const fi = fires(s, Array.from({ length: 14 }, (_, i) => [-12 + i * 4.2, 1.5 + (i % 3), -10 + (i % 2) * 2]), 3);
  const smk = smoke ? [0, 1, 2].map(i => smokeColumn(s, 12, { x: -6 + i * 12, y: 2, z: -12, scale: 2.2, seed: i + 1, color: 0x1a1616 })) : [];
  const glow = new THREE.PointLight(0xff8a3a, 120, 60, 1.4); glow.position.set(8, 6, -4); s.add(glow);
  const h = makeToonHero(); s.add(h.root);
  return { s, wr, fi, smk, h, glow };
}
// 15. você cai na areia; calor e fumaça preta fecham tudo
add(M.cai, M.L10, ({ makeStage }) => {
  const g = groundScene(makeStage); const { s, h } = g; const c = cam(38);
  const blk = []; for (let i = 0; i < 14; i++) { const p = mk(new THREE.IcosahedronGeometry(1.2, 1), toon(0x1a1616), [0, 0, 0], 0.02); s.add(p); blk.push(p); }
  h.root.position.set(0, 0, 0);
  return { scene: s, camera: c, update(t) {
    g.fi.update(t); g.smk.forEach(x => x.update(t));
    const up = smooth(range(t, 0.4, 1.2));
    pose(h, t, up < 1 ? { ...CROUCH, drop: lerp(-0.33, 0, up), lHip: [lerp(-1.3, 0, up), 0, 0.2], rHip: [lerp(-1.3, 0, up), 0, -0.2], lKn: [lerp(2, 0.1, up), 0, 0], rKn: [lerp(2, 0.1, up), 0, 0] } : { lSh: [-1.6, 0, 0.6], rSh: [-1.6, 0, -0.6], lEl: [-1.8, 0, 0], rEl: [-1.8, 0, 0], neck: [0, Math.sin(t * 3) * 0.5, 0] });
    h.tickCape(t, 1.5); h.setFace({ eyes: 'open', wide: 1, brow: -1, mouth: 'wavy', look: [Math.sin(t * 3) * 0.8, 0], sweat: 1 });
    const close = smooth(range(t, M.calor - M.cai + 0.8, 4.9));
    blk.forEach((p, i) => { const a = Math.PI * (0.92 + i / 13 * 1.16) + Math.sin(t * 0.4 + i) * 0.05; const r = lerp(14, 4.4, close) + (i % 2) * 0.8; p.position.set(Math.cos(a) * r, 0.8 + (i % 3) * 0.9, Math.sin(a) * r); p.scale.setScalar(1 + close * 0.8); });
    const k = shake(t * 6, 8);
    place(c, [1.6 + k[0], 1.5 + k[1], 4.2], [0, 1.0, 0]);
    return { bloom: 0.8 };
  } };
});
// riscos de vento (o vento sopra para +x)
function windLines(s, n = 40, c = [0, 1.2, 0], b = [24, 3, 10]) {
  const ls = []; for (let i = 0; i < n; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); l.userData.p = [(i * 37 % 100) / 100, (i * 53 % 100) / 100, (i * 71 % 100) / 100]; s.add(l); ls.push(l); }
  ls.update = (t, speed = 14) => ls.forEach(l => { const [a, bb, cc] = l.userData.p; const x = ((a * b[0] + t * speed) % b[0]) - b[0] / 2; l.position.set(c[0] + x, c[1] + (bb - 0.5) * b[1], c[2] + (cc - 0.5) * b[2]); l.lookAt(l.position.x, l.position.y + 10, l.position.z); l.rotation.set(0, 0, 0); });
  return ls;
}
// 16. ESCOLHA 2 · A: correr contra o vento, longe da fumaça
add(M.L10, M.b2, ({ makeStage }) => {
  const g = groundScene(makeStage); const { s, h } = g; const c = cam(38);
  const wl = windLines(s, 40, [0, 1.3, 0], [30, 2.6, 6]);
  h.root.rotation.y = -Math.PI / 2;
  return { scene: s, camera: c, update(t) {
    g.fi.update(t); g.smk.forEach(x => x.update(t)); wl.update(t);
    const tA = M.a2 - M.L10, go = Math.max(0, t - tA);
    const x = -go * 3.0; h.root.position.set(x, 0, 0);
    if (go > 0) pose(h, t, { ...run(t), chest: [0.25, 0, 0] }); else pose(h, t, { neck: [0, -0.5, 0] });
    h.tickCape(t, 3, 0.6); h.setFace({ eyes: 'open', wide: 0.6, brow: -0.9, mouth: go > 0 ? 'open' : 'line', sweat: 1 });
    place(c, [x - 4.6, 1.5, 1.6], [x + 2, 1.1, -0.4]);
    return { bloom: 0.8 };
  } };
});
// 17. ESCOLHA 2 · B: correr a favor do vento (a fumaça vai junto)
add(M.b2, M.t2, ({ makeStage }) => {
  const g = groundScene(makeStage); const { s, h } = g; const c = cam(38);
  const wl = windLines(s, 40, [0, 1.3, 0], [30, 2.6, 6]);
  const blk = []; for (let i = 0; i < 7; i++) { const p = mk(new THREE.IcosahedronGeometry(0.8, 1), toon(0x1a1616), [0, 0, 0], 0.02); s.add(p); blk.push(p); }
  h.root.rotation.y = Math.PI / 2;
  return { scene: s, camera: c, update(t) {
    g.fi.update(t); g.smk.forEach(x => x.update(t)); wl.update(t);
    const x = t * 3.0; h.root.position.set(x, 0, 2); pose(h, t, run(t)); h.tickCape(t, 1.0, 0.1);
    h.setFace({ eyes: 'open', wide: 1, brow: -0.9, mouth: 'open', sweat: 1, look: [-0.6, 0] });
    blk.forEach((p, i) => { p.position.set(x - 4.5 + t * 2.0 + (i % 4) * 0.9, 0.6 + (i % 3) * 0.9, -0.5 - (i % 3) * 0.8); p.scale.setScalar(0.8 + (i % 3) * 0.3 + t * 0.3); });
    place(c, [x + 4, 1.6, 6.5], [x - 0.5, 1.2, 1]);
    return { bloom: 0.8 };
  } };
});
add(M.t2, M.rev2, (a) => thinkShot(a, 1));
// 19. A! contra o vento: a fumaça e o fogo vão na direção do vento (vista de cima)
add(M.rev2, M.correr, ({ makeStage }) => {
  const g = groundScene(makeStage, { smoke: false }); const { s, h } = g; const c = cam(42);
  const plume = []; for (let i = 0; i < 26; i++) { const p = mk(new THREE.IcosahedronGeometry(1.4, 1), toon(0x1e1a1a), [0, 0, 0], 0.02); s.add(p); plume.push(p); }
  const wl = windLines(s, 50, [0, 2, -6], [60, 4, 20]);
  return { scene: s, camera: c, update(t) {
    g.fi.update(t); wl.update(t, 16);
    plume.forEach((p, i) => { const k = ((t * 0.18 + i / 26) % 1); p.position.set(-6 + k * 34 + Math.sin(i) * 2, 2 + k * 9, -10 + Math.cos(i * 1.7) * 3); p.scale.setScalar((1 + k * 2.4) * Math.max(0.001, Math.min(1, k / 0.12) * (1 - Math.max(0, (k - 0.75) / 0.25)))); });
    const x = -6 - t * 3.0; h.root.position.set(x, 0, 1); h.root.rotation.y = -Math.PI / 2; pose(h, t, { ...run(t), chest: [0.25, 0, 0] }); h.tickCape(t, 3, 0.6);
    place(c, [lerp(-14, -18, t / 4.7), 22, 22], [lerp(0, -4, t / 4.7), 1, -6]);
    return { bloom: 0.7 };
  } };
});
// 20. correr contra ele tira você da zona de calor em segundos
add(M.correr, M.escapa, ({ makeStage }) => {
  const g = groundScene(makeStage, { smoke: true }); const { s, h } = g; const c = cam(38);
  setSky(s, 0x1e2440, 0x5a5878, 0xe09a6a, 0x2a2a30);
  const wl = windLines(s, 40, [0, 1.3, 0], [30, 2.6, 6]);
  return { scene: s, camera: c, update(t) {
    g.fi.update(t); g.smk.forEach(x => x.update(t)); wl.update(t);
    const x = -8 - t * 3.2; h.root.position.set(x, 0, 0.5); h.root.rotation.y = -Math.PI / 2; pose(h, t, { ...run(t), chest: [0.2, 0, 0] }); h.tickCape(t, 3, 0.6);
    h.setFace({ eyes: 'open', wide: 0.4, brow: -0.6, mouth: 'open', sweat: 1 });
    place(c, [x - 4.2, 1.5, 2.2], [x + 3, 1.2, -1.5]);
    return { bloom: 0.7 };
  } };
});
// 21. você escapa da nuvem de fogo... e sobrevive
add(M.escapa, M.stats, ({ makeStage }) => {
  const g = groundScene(makeStage, { smoke: true }); const { s, h } = g; const c = cam(38);
  setSky(s, 0x1e2440, 0x5a5878, 0xe09a6a, 0x2a2a30);
  h.root.position.set(-22, 0, 2);
  return { scene: s, camera: c, update(t) {
    g.fi.update(t); g.smk.forEach(x => x.update(t));
    const ts = M.sob - M.escapa, turn = smooth(range(t, 0.3, 0.8)), wv = smooth(range(t, ts - 0.1, ts + 0.3));
    h.root.rotation.y = lerp(-Math.PI / 2, Math.PI / 2 + 0.3, turn) - wv * (Math.PI / 2 + 0.3) * 0;
    if (wv > 0) h.root.rotation.y = lerp(Math.PI / 2 + 0.3, -0.5, wv);
    pose(h, t, { lSh: [0.05, 0, 0.25], rSh: [lerp(0.05, -0.3, wv), 0, lerp(-0.25, -2.6, wv)], rEl: [0, 0, -0.4 * Math.sin(t * 16) * wv], chest: [0.15 * (1 - wv), 0, 0] }); h.tickCape(t, 1.5);
    h.setFace({ eyes: wv > 0.5 ? 'happy' : 'open', wide: 1 - wv, brow: lerp(-0.5, 0.3, wv), mouth: wv > 0.5 ? 'grin' : 'o', sweat: 1 - wv });
    place(c, [-24.3, 1.6, 6.2], [lerp(-19, -22, wv), lerp(2.8, 1.3, wv), lerp(-4, 2, wv)]);
    return { bloom: 0.7 };
  } };
});
// 22. 36 pessoas morreram; fim da era dos dirigíveis de passageiros
add(M.stats, M.L14, ({ makeStage }) => {
  const s = stage(makeStage, 'grey', 30); setSky(s, 0x3a3a44, 0x6a6a74, 0x9a948e, 0x4a4a48); const c = cam(40); field(s, { color: 0x6a7058 });
  const wr = skeleton({ L: 60, R: 5, color: 0x2a2628 }); wr.position.set(0, 2.2, -8); wr.scale.set(1, 0.45, 1); wr.rotation.z = 0.04; s.add(wr);
  const ms = mast(20); ms.position.set(-50, 0, -14); s.add(ms);
  const smk = [0, 1, 2, 3].map(i => smokeColumn(s, 10, { x: -18 + i * 12, y: 1, z: -9, scale: 1.6, seed: i + 2, color: 0x3a3636 }));
  return { scene: s, camera: c, update(t) {
    smk.forEach(x => x.update(t));
    place(c, [lerp(-24, -10, t / 5.5), lerp(7, 9, t / 5.5), 26], [lerp(-6, 6, t / 5.5), 3, -8]);
    return { bloom: 0.4, exposure: 0.95 };
  } };
});
// 23. CTA: preto e branco (só o vermelho fica), comentário SALTAR
add(M.L14, DUR - 1.35, ({ makeStage }) => {
  const g = groundScene(makeStage, { smoke: true }); const { s, h } = g; const c = cam(36);
  h.root.position.set(-22, 0, 2); h.root.rotation.y = -0.5;
  pose(h, 0.3, { rSh: [-1.4, 0, -0.1], rEl: [-0.2, 0, 0], lSh: [0.05, 0, 0.35], lEl: [-1.4, 0, 0] }); h.tickCape(1.3, 1.5);
  h.setFace({ eyes: 'open', brow: 0.3, mouth: 'smile', look: [0, 0] }); g.fi.update(0.4); g.smk.forEach(x => x.update(0.4));
  return { scene: s, camera: c, update(t) {
    const tf = M.prox - M.L14;
    if (t > tf) { pose(h, t, { lSh: [0.05, 0, 0.3], rSh: [0.05, 0, -0.3], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0] }); h.setFace({ eyes: 'open', brow: 0.5, mouth: 'smile', look: [0, 0] }); h.tickCape(t, 1.5); g.fi.update(0.4 + t - tf); g.smk.forEach(x => x.update(0.4 + t - tf)); }
    place(c, [-24.2 + 0.2, 1.35, 2 + lerp(3.6, 3.0, easeInOut(t / 5))], [-22.3, 1.2, 2]);
    return { dof: { focus: 3.2, aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 };
  } };
});
// 24. zoom rápido de volta ao rosto: emenda com o quadro 0
add(DUR - 1.35, DUR, ({ makeStage }) => {
  const r = hookScene(makeStage); const c = cam(36);
  return { scene: r.s, camera: c, update(t) {
    const T = 1.35; hookUpdate(r, 0);
    const k = 1 - easeIn(clamp(t / (T - 1 / 30))), kk = k * k * (3 - 2 * k);
    place(c, FACE0.pos.map((v, i) => lerp(v, FACE_FAR.pos[i], kk)), FACE0.look.map((v, i) => lerp(v, FACE_FAR.look[i], kk)));
    return { bloom: 0.7, dof: { focus: lerp(1.85, 3.6, kk), aperture: 0.003, maxblur: 0.008 } };
  } };
});
export const SHOTS = S;

/* ---------- camada 2D, cor e legendas ---------- */
const TAGS = [
  ['6 DE MAIO DE 1937', 7.5, 10.05, { color: '#ffd23a' }],
  ['LAKEHURST · NOVA JÉRSEI', 10.15, 11.3],
  ['HINDENBURG', 11.45, 13.45, { color: '#efe4cf' }],
  ['HIDROGÊNIO', 14.2, 17.1, { color: '#7fd8ff' }],
  ['ALTAMENTE INFLAMÁVEL', 17.3, 19.1, { color: '#ff6a6a' }],
  ['FAÍSCA', 19.3, 20.45, { color: '#7fd8ff' }],
  ['A CAUDA PEGA FOGO', 20.5, 23.2, { color: '#ffa040' }],
  ['A ESTRUTURA DESABA', 36.3, 41.3, { color: '#ff6a6a' }],
  ['CALOR E FUMAÇA', 42.7, 46.2, { color: '#ffa040' }],
  ['O FOGO VAI COM O VENTO', 57.5, 60.4, { color: '#ffa040' }],
  ['FORA DA ZONA DE CALOR', 61.4, 63.6, { color: '#7fffa0' }],
  ['VOCÊ SOBREVIVEU', 65.6, 66.45, { color: '#7fffa0' }],
  ['FIM DOS DIRIGÍVEIS DE PASSAGEIROS', 68.9, 71.9, { y: 690, px: 34, color: '#efe4cf' }],
  ['PRÓXIMO: UM DESASTRE NUCLEAR', M.prox + 0.05, DUR - 1.4, { color: '#7fd8ff', px: 38 }],
];
const D1 = { L: M.L6, a: M.a1, b: M.b1, t: M.t1, rev: M.rev1, title: 'ESCOLHA 1', A: ['Pular da janela', 'agora'], B: ['Esperar a cabine', 'tocar o solo'], ok: 'A' };
const D2 = { L: M.L10, a: M.a2, b: M.b2, t: M.t2, rev: M.rev2, title: 'ESCOLHA 2', A: ['Correr contra o vento,', 'longe da fumaça'], B: ['Correr a favor', 'do vento'], ok: 'A' };
export function OVERLAY(ctx, t) {
  thumb(ctx, t, 0, 3.05, '1937:', 'HINDENBURG', '#ffb347'); thumb(ctx, t, DUR - 0.3, DUR + 1, '1937:', 'HINDENBURG', '#ffb347');
  tag(ctx, t, 3.75, 6.9, '34 SEGUNDOS', { y: 330, color: '#ff6a6a' });
  bigWord(ctx, t, 14.6, M.gas - 0.05, '200.000 M³', { y: 440, color: '#7fd8ff', px: 100 });
  bigWord(ctx, t, M.trinta + 0.05, M.L6 - 0.05, '30 METROS', { y: 440, color: '#ffd23a', px: 110 });
  bigWord(ctx, t, M.stats + 0.1, M.L14 - 0.05, '36 MORTOS', { y: 420, color: '#ff6a6a', px: 110 });
  for (const [s, a, b, o] of TAGS) tag(ctx, t, a, b, s, o);
  decision(ctx, t, D1); decision(ctx, t, D2);
  commentBox(ctx, t, M.L14 + 0.1, M.L14 + 0.5, M.prox - 0.1, 'SALTAR');
  flash(ctx, t, M.cauda, 0.25, '255,200,120', 0.6);
  flash(ctx, t, M.rev1, 0.25, '120,255,150', 0.35); flash(ctx, t, M.rev2, 0.25, '120,255,150', 0.35);
  flash(ctx, t, M.L14, 0.15, '255,255,255', 0.6);
}
export function GRADE(t) { return { bw: t >= M.L14 && t < DUR - 1.35 ? 1 : 0 }; }
export function NOCAP(t) { return (t >= M.a1 && t < M.rev1 + 1.4) || (t >= M.a2 && t < M.rev2 + 1.4); }
