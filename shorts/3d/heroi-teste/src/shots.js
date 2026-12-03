import * as THREE from 'three';
import { makeHero } from './hero.js';
import { kf, lerp, smooth, easeOut, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';

export const DURATION = 12;
export const CAPTIONS = [];
export const FADES = [];

const idle = (t, k = 1) => Math.sin(t * 1.6) * 0.012 * k;
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function stand(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [idle(t) + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); }
const blinkAt = (t, at) => { for (const a of at) if (t > a && t < a + 0.16) return Math.sin(Math.PI * (t - a) / 0.16); return 0; };
function nightStage(makeStage) {
  const s = makeStage({ shadowSize: 2.5, sunDir: [3, 5, -2], sun: 1.2 });
  const u = s.userData.sky.material.uniforms; u.top.value.set(0x02060c); u.mid.value.set(0x06182a); u.horizon.value.set(0x123a55); u.floorC.value.set(0x0a1a26);
  s.userData.key.color.set(0x88ccff); s.environmentIntensity = 0.35;
  s.children.filter(c => c.isHemisphereLight).forEach(c => { c.intensity = 0.25; c.color.set(0x5a7aa0); });
  const blue = new THREE.PointLight(0x7fd8ff, 6, 6, 1.4); blue.position.set(1.2, 1.7, 1.0); s.add(blue);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.MeshStandardMaterial({ color: 0x0c141a, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  return s;
}

// 1. close no rosto (capa do episódio): olhos piscam, sorriso de confiança
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 2 }), h = makeHero(); h.root.rotation.y = -0.25; scene.add(h.root); const c = cam(30);
  return { scene, camera: c, update(t) {
    stand(h, t, { neck: [0.02, 0.1, 0], head: [-0.04, 0.12, 0.03] }); h.tickCape(t, .6);
    h.setFace({ smile: smooth(range(t, .8, 1.4)) * .9, blink: blinkAt(t, [1.7]), look: [.3, .1], brow: .3 * smooth(range(t, .8, 1.4)) });
    const k = easeInOut(range(t, 0, 3)); place(c, [lerp(.05, .18, k), 1.72, lerp(.95, .8, k)], [0, 1.68, 0]);
    return { dof: { focus: .8, aperture: .006, maxblur: .01 }, bloom: .5 };
  } };
}
// 2. corpo inteiro girando: capacete, couraça, capa ao vento
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 2.5 }), h = makeHero(); scene.add(h.root); const c = cam(34);
  return { scene, camera: c, update(t) {
    h.root.rotation.y = lerp(-0.9, 0.9, easeInOut(range(t, 0, 3)));
    stand(h, t, { lSh: [0.05, 0, 0.5], rSh: [0.05, 0, -0.5], lEl: [-1.9, 0, 0], rEl: [-1.9, 0, 0] }); // mãos na cintura
    h.tickCape(t, 1.2); h.setFace({ smile: .5, look: [0, 0] });
    place(c, [0, 1.25, 3.0], [0, 1.0, 0]);
    return { dof: { focus: 3, aperture: .002, maxblur: .006 }, bloom: .4 };
  } };
}
// 3. noite de Chernobyl: luz azul, susto
function shot3({ makeStage }) {
  const scene = nightStage(makeStage), h = makeHero(); h.root.rotation.y = 0.5; scene.add(h.root); const c = cam(32);
  return { scene, camera: c, update(t) {
    const s = smooth(range(t, .5, .8));
    stand(h, t, { neck: [-.05 * s, .35 * s, 0], head: [-.1 * s, .25 * s, 0], lSh: [lerp(.05, -.4, s), 0, lerp(.16, .5, s)], rSh: [lerp(.05, -.4, s), 0, lerp(-.16, -.5, s)], lEl: [lerp(-.25, -1.6, s), 0, 0], rEl: [lerp(-.25, -1.6, s), 0, 0], chest: [-.08 * s, 0, 0] });
    h.tickCape(t, .5 + s); h.setFace({ mouth: .8 * s, wide: s, brow: s, look: [.8 * s, .2] });
    const k = easeOut(range(t, .5, 1.2)); const sh = shake(t, 2 * s);
    place(c, [lerp(-.2, -.4, k) + sh[0], 1.6 + sh[1], lerp(2.4, 1.7, k)], [0.05, 1.5, 0]);
    return { dof: { focus: 1.4, aperture: .006, maxblur: .01 }, bloom: .9, exposure: 1.1 };
  } };
}
// 4. correndo de lado, capa esticada
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 3 }), h = makeHero(); h.root.rotation.y = Math.PI / 2; scene.add(h.root); const c = cam(36);
  return { scene, camera: c, update(t) {
    const ph = t * 9, a = Math.sin(ph), b = Math.cos(ph);
    h.root.position.x = t * 2.2;
    h.setPose({ chest: [.25, 0, 0], spine: [.1, 0, 0], neck: [-.2, 0, 0], head: [-.1, 0, 0], lSh: [a * 1.0, 0, .15], rSh: [-a * 1.0, 0, -.15], lEl: [-1.3, 0, 0], rEl: [-1.3, 0, 0],
      lHip: [-a * .9, 0, .05], rHip: [a * .9, 0, -.05], lKn: [Math.max(0, b) * 1.4 + .2, 0, 0], rKn: [Math.max(0, -b) * 1.4 + .2, 0, 0], drop: -.04 + Math.abs(b) * .03 });
    h.tickCape(t * 1.6, 1.6, .25); h.setFace({ mouth: .3, brow: -.4, look: [0, 0] });
    place(c, [h.root.position.x + .2, 1.1, 3.2], [h.root.position.x + .2, 1.0, 0]);
    return { dof: { focus: 3.2, aperture: .002, maxblur: .006 }, bloom: .4 };
  } };
}
export const SHOTS = [
  { start: 0, end: 3, build: shot1 },
  { start: 3, end: 6, build: shot2 },
  { start: 6, end: 9, build: shot3 },
  { start: 9, end: 12, build: shot4 },
];
