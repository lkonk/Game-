import * as THREE from 'three';
import { makeToonHero, toon, outline } from './toon.js';
import { glowSprite } from './props.js';
import { lerp, smooth, easeOut, easeInOut, range, V, cam, place, shake } from './anim.js';

export const DURATION = 9;
// legenda palavra por palavra (como no vídeo de referência)
export const CAPTIONS = [[0.1, 'E se'], [0.6, 'você'], [1.0, 'acordasse'], [1.8, 'em Pripyat…'], [3.2, 'na noite'], [3.9, 'em que'], [4.4, 'Chernobyl'], [6.2, 'EXPLODIU?', 8.8]];
export const FADES = [];

const idle = (t, k = 1) => Math.sin(t * 1.6) * 0.012 * k;
const STAND = { lSh: [0.05, 0, 0.2], rSh: [0.05, 0, -0.2], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.05], rHip: [0, 0, -0.05] };
function stand(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [idle(t) + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); }
const blink = (t, at) => at.some(a => t > a && t < a + 0.14);

/* ---------- cenários ---------- */
let _win = null;
function windowTex(warm = true) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = warm ? '#1d1a2c' : '#0a141c'; g.fillRect(0, 0, 128, 256);
  for (let y = 8; y < 250; y += 18) for (let x = 8; x < 120; x += 16) { const r = Math.random(); g.fillStyle = r < (warm ? .45 : .18) ? (r < .1 ? '#9fdcff' : '#ffd38a') : (warm ? '#2b2740' : '#0f1c26'); g.fillRect(x, y, 9, 11); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}
function skyline(scene, { warm = true, z0 = -7, n = 14, seed = 1 } = {}) {
  const tex = windowTex(warm);
  for (let i = 0; i < n; i++) {
    const r = (k) => { const x = Math.sin((i + 1) * 91.7 * (k + 1) + seed) * 43758.5; return x - Math.floor(x); };
    const w = 0.8 + r(1) * 1.2, h = 2 + r(2) * 5, d = 0.8 + r(3);
    const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: warm ? 0.9 : 0.7, color: 0x6a6a7a, roughness: 0.9 });
    m.map = tex.clone(); m.map.repeat.set(w / 1.2, h / 3); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.needsUpdate = true; m.emissiveMap = m.map;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(-9 + i * 1.35 + r(4) * 0.5, h / 2, z0 - r(5) * 4); scene.add(b);
  }
}
function setSky(scene, top, mid, hor, flo) { const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(flo); }
function rimLight(s, color, k = 2.5) { const r = new THREE.DirectionalLight(color, k); r.position.set(2, 3, -4); s.add(r); }
function duskStage(makeStage) {
  const s = makeStage({ shadowSize: 2, sunDir: [-4, 2.2, 3], sun: 2.6 });
  setSky(s, 0x231d48, 0x6b4a86, 0xf29a5a, 0x2a2030); s.userData.key.color.set(0xffb07a); s.environmentIntensity = 0.5;
  s.children.filter(c => c.isHemisphereLight).forEach(c => { c.color.set(0x9a88c8); c.groundColor.set(0x3a2a30); c.intensity = 0.6; });
  skyline(s, { warm: true, z0: -6 }); rimLight(s, 0xffa0d0, 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), toon(0x4a3a3a)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  // janela do apartamento: parapeito e esquadrias escuras
  const frameM = toon(0x2a2026);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(4, 0.9, 0.25), toon(0x6a4a3a)); sill.position.set(0, 0.45, -1.2); outline(sill, 0.01); s.add(sill);
  for (const x of [-1.5, 0, 1.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3, 0.1), frameM); p.position.set(x, 2.3, -1.25); s.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(4, 0.08, 0.1), frameM); top.position.set(0, 2.6, -1.25); s.add(top);
  return s;
}
function nightStage(makeStage) {
  const s = makeStage({ shadowSize: 2.5, sunDir: [2, 4, -3], sun: 1.0 });
  setSky(s, 0x02060c, 0x061a2c, 0x14405a, 0x08141c); s.userData.key.color.set(0x8fd0ff); s.environmentIntensity = 0.3;
  s.children.filter(c => c.isHemisphereLight).forEach(c => { c.intensity = 0.35; c.color.set(0x5a80b0); });
  skyline(s, { warm: false, z0: -8, n: 16, seed: 4 }); rimLight(s, 0x8fe0ff, 3.5);
  const fill = new THREE.DirectionalLight(0x6a8ac0, 1.2); fill.position.set(-1, 2, 4); s.add(fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), toon(0x18222a)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  // feixe azul do reator ao fundo
  const beamG = new THREE.Group(); beamG.position.set(1.8, 0, -12); s.add(beamG);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.5, 40, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  core.position.y = 20; beamG.add(core);
  for (let i = 0; i < 6; i++) { const g = glowSprite(0x4fb8ff, 3 + i * 1.5); g.position.y = 1 + i * 3; g.material.opacity = 0.35; beamG.add(g); }
  const blue = new THREE.PointLight(0x7fd8ff, 6, 14, 1.2); blue.position.set(1.4, 2.2, -2); s.add(blue);
  return s;
}
function glowStage(makeStage) {
  const s = makeStage({ shadowSize: 2, sunDir: [-1, 4, 4], sun: 2.2 });
  setSky(s, 0x3a8ad0, 0x7cc4ee, 0xbfe8fa, 0x9fd0ea); s.environmentIntensity = 0.9;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 3.4, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.12, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  tube.position.y = 1.7; s.add(tube);
  for (const y of [0.02, 3.4]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 8, 48), new THREE.MeshBasicMaterial({ color: 0xbff4ff, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = y; s.add(ring); }
  const stars = []; for (let i = 0; i < 26; i++) { const g = glowSprite(0xdff8ff, 0.12); s.add(g); stars.push(g); }
  s.userData.stars = stars;
  return s;
}

// 1. entardecer na janela: preocupado
function shot1({ makeStage }) {
  const scene = duskStage(makeStage), h = makeToonHero(); h.root.rotation.y = 0.35; scene.add(h.root); const c = cam(30);
  return { scene, camera: c, update(t) {
    stand(h, t, { neck: [0.1, 0.1, 0], head: [0.12, 0.05, -0.05], lSh: [0.2, 0, 0.3], rSh: [0.2, 0, -0.3], lEl: [-1.2, 0, 0], rEl: [-1.2, 0, 0] });
    h.tickCape(t, .4); h.setFace({ eyes: blink(t, [1.6]) ? 'closed' : 'open', brow: -1, mouth: 'wavy', look: [-.3, .5], sweat: 1 });
    const k = easeInOut(range(t, 0, 3)); place(c, [lerp(-.35, -.15, k), 1.55, lerp(3.0, 2.6, k)], [0.05, 1.3, 0]);
    return { dof: { focus: 2.8, aperture: .008, maxblur: .012 }, bloom: .6 };
  } };
}
// 2. brilho azul: sorriso enorme (teste de expressão alegre)
function shot2({ makeStage }) {
  const scene = glowStage(makeStage), h = makeToonHero(); scene.add(h.root); const c = cam(32);
  return { scene, camera: c, update(t) {
    stand(h, t, { lSh: [0.35, 0, 0.12], rSh: [0.35, 0, -0.12], lEl: [-1.0, 0, 0], rEl: [-1.0, 0, 0] });
    h.tickCape(t, .8); h.setFace({ eyes: 'happy', brow: -.3, mouth: 'grin' });
    scene.userData.stars.forEach((g, i) => { const a = i * 2.4 + t * .8, r = .45 + (i % 5) * .08; g.position.set(Math.cos(a) * r, .4 + ((i * .37 + t * .25) % 1.6), Math.sin(a) * r); g.material.opacity = .5 + .5 * Math.sin(t * 6 + i); });
    const k = easeOut(range(t, 0, 3)); place(c, [0, 1.2, lerp(3.2, 2.8, k)], [0, 1.1, 0]);
    return { dof: { focus: 2.9, aperture: .003, maxblur: .006 }, bloom: .45, exposure: .9 };
  } };
}
// 3. noite: o feixe azul, braços para cima, boca aberta
function shot3({ makeStage }) {
  const scene = nightStage(makeStage), h = makeToonHero(); h.root.rotation.y = -0.25; scene.add(h.root); const c = cam(34);
  return { scene, camera: c, update(t) {
    const s = smooth(range(t, .3, .6));
    stand(h, t, { neck: [-.25 * s, .2 * s, 0], head: [-.15 * s, .1 * s, 0], lSh: [lerp(.05, -.15, s), 0, lerp(.2, 2.15, s)], rSh: [lerp(.05, -.15, s), 0, lerp(-.2, -2.15, s)], lEl: [0, 0, lerp(0, .35, s)], rEl: [0, 0, lerp(0, -.35, s)] });
    h.tickCape(t, .6 + s); h.setFace({ eyes: 'open', wide: s, brow: -.6 * s, mouth: s > .5 ? 'o' : 'line', look: [.5 * s, -.8 * s] });
    const sh = shake(t, 3 * s); place(c, [-.3 + sh[0], 1.0 + sh[1], 3.0], [0.1, 1.15, 0]);
    return { dof: { focus: 2.6, aperture: .004, maxblur: .008 }, bloom: 1.2 };
  } };
}
export const SHOTS = [{ start: 0, end: 3, build: shot1 }, { start: 3, end: 6, build: shot2 }, { start: 6, end: 9, build: shot3 }];
