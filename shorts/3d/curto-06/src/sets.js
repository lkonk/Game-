// Cenários do Curto 5 (Chernobyl) no estilo cartoon com contorno.
import * as THREE from 'three';
import { toon, outline } from './toon.js';
import { glowSprite } from './props.js';

export function mk(geo, mat, pos = [0, 0, 0], w = 0.01, rot) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (rot) m.rotation.set(...rot);
  m.castShadow = m.receiveShadow = true; if (w) outline(m, w); return m;
}
export const box = (w, h, d, mat, pos, ow = 0.01, rot) => mk(new THREE.BoxGeometry(w, h, d), mat, pos, ow, rot);
const rand = (seed) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };

/* ---------- céu e luz ---------- */
export function setSky(scene, top, mid, hor, flo) { const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(hor); u.floorC.value.set(flo); }
const LOOKS = {
  night:   { sky: [0x02060c, 0x08203a, 0x1a4a6a, 0x08141c], key: 0x8fd0ff, sun: 1.0, dir: [2, 4, -3], hemi: [0x5a80b0, 0x101820, 0.45], env: 0.3, rim: [0x8fe0ff, 3], fill: [0x6a8ac0, 1.1] },
  morning: { sky: [0x4f9ae0, 0x8cc4f0, 0xf6e2c0, 0xb8c8d0], key: 0xfff0d8, sun: 2.6, dir: [-4, 5, 3], hemi: [0xcfe4ff, 0x8a7a6a, 0.8], env: 0.8, rim: [0xffffff, 1.2] },
  noon:    { sky: [0xa89a50, 0xd6c27a, 0xf2e2a6, 0xc8b88a], key: 0xfff0c0, sun: 2.8, dir: [-1, 8, 2], hemi: [0xfff0c0, 0x8a7a50, 0.9], env: 0.8, rim: [0xfff2b0, 1.0] },
  after:   { sky: [0x6a94c0, 0xa8c4dc, 0xe8dcc8, 0xa0a8a8], key: 0xffe6c8, sun: 2.4, dir: [4, 4, 3], hemi: [0xc8dcf0, 0x707060, 0.75], env: 0.7, rim: [0xffffff, 1.2] },
  grey:    { sky: [0x6e7680, 0x9aa2aa, 0xc6cacc, 0x8a9090], key: 0xe8ecf0, sun: 1.6, dir: [-3, 6, 2], hemi: [0xc0c8d0, 0x5a6050, 0.9], env: 0.6, rim: [0xdde6ee, 1.0] },
  room:    { sky: [0x05070c, 0x0a1220, 0x101a28, 0x0a0a10], key: 0x9ab8e8, sun: 0.7, dir: [-2, 4, 3], hemi: [0x5a6a90, 0x201a20, 0.5], env: 0.25, rim: [0x7fd8ff, 1.5], fill: [0xffc890, 0.5] },
  roomDay: { sky: [0x9cc8ec, 0xc4e0f4, 0xf0f0e8, 0xd0d0c8], key: 0xfff4e6, sun: 1.8, dir: [3, 5, 4], hemi: [0xf0f0ff, 0x8a8070, 0.9], env: 0.7, rim: [0xffffff, 0.8] },
};
export function look(scene, name) {
  const L = LOOKS[name]; setSky(scene, ...L.sky);
  const k = scene.userData.key; k.color.set(L.key); k.intensity = L.sun; k.position.set(...L.dir);
  scene.environmentIntensity = L.env;
  scene.children.filter(c => c.isHemisphereLight).forEach(c => { c.color.set(L.hemi[0]); c.groundColor.set(L.hemi[1]); c.intensity = L.hemi[2]; });
  scene.children.filter(c => c.isDirectionalLight && c !== k).forEach(c => { c.color.set(L.rim[0]); c.intensity = L.rim[1]; });
  if (L.fill) { const f = new THREE.DirectionalLight(L.fill[0], L.fill[1]); f.position.set(-1, 2, 4); scene.add(f); }
  return scene;
}
export function stage(makeStage, name, shadowSize = 4) { return look(makeStage({ shadowSize }), name); }
export function ground(scene, color, size = 80) { const f = new THREE.Mesh(new THREE.PlaneGeometry(size, size), toon(color)); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f); return f; }

/* ---------- prédios soviéticos de painel ---------- */
const winCache = new Map();
function windowsTex(night, seed, cols, rows) {
  const key = `${night}|${seed}|${cols}|${rows}`; if (winCache.has(key)) return winCache.get(key);
  const c = document.createElement('canvas'); c.width = cols * 16; c.height = rows * 20; const g = c.getContext('2d');
  const R = rand(seed);
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const r = R();
    g.fillStyle = night ? (r < 0.28 ? (r < 0.06 ? '#bfe6ff' : '#ffd890') : '#000') : '#000'; g.fillRect(x * 16 + 4, y * 20 + 5, 8, 10); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; winCache.set(key, t); return t;
}
function facadeTex(cols, rows, wall, glass, seed) {
  const c = document.createElement('canvas'); c.width = cols * 16; c.height = rows * 20; const g = c.getContext('2d');
  g.fillStyle = wall; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < rows; y++) g.fillRect(0, y * 20 + 18, c.width, 2);
  const R = rand(seed + 3);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { g.fillStyle = glass; g.fillRect(x * 16 + 4, y * 20 + 5, 8, 10); g.fillStyle = 'rgba(255,255,255,.18)'; if (R() < .3) g.fillRect(x * 16 + 4, y * 20 + 5, 3, 10); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}
const facCache = new Map();
export function panelBlock(w, h, d, { night = false, wall = '#d8d2c4', glass = '#2a3a4a', seed = 1, dead = false } = {}) {
  const cols = Math.max(2, Math.round(w / 0.5)), rows = Math.max(2, Math.round(h / 0.6));
  const k = `${cols}|${rows}|${wall}|${glass}|${seed}`;
  if (!facCache.has(k)) facCache.set(k, facadeTex(cols, rows, wall, glass, seed));
  const tex = facCache.get(k);
  const m = toon(0xffffff, { map: tex });
  if (night && !dead) { m.emissiveMap = windowsTex(true, seed, cols, rows); m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 1.2; m.color.set(0x5a6070); }
  if (dead) m.color.set(0x8a8a86);
  const side = toon(new THREE.Color(wall).multiplyScalar(night ? 0.35 : 0.85));
  const top = toon(new THREE.Color(wall).multiplyScalar(night ? 0.25 : 0.7));
  const mats = [side, side, top, top, m, m];
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; outline(b, 0.02);
  const g = new THREE.Group(); g.add(b); return g;
}
export function skyline(scene, { night = false, z0 = -10, n = 12, seed = 1, x0 = -12, step = 2.2, hmin = 3, hmax = 8, dead = false } = {}) {
  const R = rand(seed), out = [];
  const walls = ['#d8d2c4', '#c9c4b8', '#e2dccc', '#bfc6c8', '#d6c8b0'];
  for (let i = 0; i < n; i++) {
    const w = 1.4 + R() * 1.4, h = hmin + R() * (hmax - hmin), d = 1 + R() * 0.8;
    const b = panelBlock(w, h, d, { night, wall: walls[i % walls.length], seed: seed * 17 + i, dead });
    b.position.set(x0 + i * step + R() * 0.6, 0, z0 - R() * 4); scene.add(b); out.push(b);
  }
  return out;
}

/* ---------- natureza e rua ---------- */
export function tree(scale = 1, color = 0x4f9a3a, seed = 1) {
  const g = new THREE.Group(), R = rand(seed);
  g.add(mk(new THREE.CylinderGeometry(0.05, 0.07, 0.7, 8), toon(0x6a4628), [0, 0.35, 0], 0.008));
  const lm = toon(color);
  for (let i = 0; i < 3; i++) { const s = 0.32 + R() * 0.12; const b = mk(new THREE.IcosahedronGeometry(s, 1), lm, [(R() - .5) * 0.3, 0.85 + i * 0.22, (R() - .5) * 0.3], 0.012); g.add(b); }
  g.scale.setScalar(scale); return g;
}
export function road(scene, { w = 3, len = 60, z = 0, x = 0, rotY = 0, color = 0x3a3c40 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0.003, z); g.rotation.y = rotY; scene.add(g);
  const r = new THREE.Mesh(new THREE.PlaneGeometry(w, len), toon(color)); r.rotation.x = -Math.PI / 2; r.receiveShadow = true; g.add(r);
  const lm = new THREE.MeshBasicMaterial({ color: 0xe8e2c8 });
  for (let i = -len / 2; i < len / 2; i += 1.2) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.55), lm); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.002, i); g.add(l); }
  for (const s of [-1, 1]) { const c = box(0.25, 0.08, len, toon(0x9a9890), [s * (w / 2 + 0.12), 0.04, 0], 0); g.add(c); }
  return g;
}
export function lamp(night = false) {
  const g = new THREE.Group(), m = toon(0x3a3e44);
  g.add(mk(new THREE.CylinderGeometry(0.03, 0.04, 2.6, 8), m, [0, 1.3, 0], 0.008));
  g.add(box(0.5, 0.04, 0.04, m, [0.25, 2.58, 0], 0.006));
  const head = mk(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshBasicMaterial({ color: night ? 0xffe0a0 : 0xdddddd }), [0.48, 2.52, 0], 0.006); g.add(head);
  if (night) { const s = glowSprite(0xffc870, 0.8); s.position.copy(head.position); s.material.opacity = 0.6; g.add(s); }
  return g;
}

/* ---------- usina ---------- */
export function reactor({ broken = false } = {}) {
  const g = new THREE.Group();
  const wall = toon(0xd4d0c4), dark = toon(0x8a8a84), stripeR = toon(0xd8302a), white = toon(0xf0ece4);
  g.add(box(4.2, 1.6, 2.2, wall, [0, 0.8, 0], 0.02));           // turbinas
  g.add(box(2.2, 2.6, 2.0, wall, [0.6, 1.3, -0.2], 0.02));      // bloco do reator
  g.add(box(1.4, 0.9, 1.6, dark, [-1.4, 2.05, -0.2], 0.015));
  for (let i = 0; i < 6; i++) g.add(box(0.05, 1.2, 0.02, dark, [-1.9 + i * 0.75, 0.75, 1.11], 0));
  // chaminé de ventilação listrada
  const stack = new THREE.Group(); stack.position.set(-0.4, 2.6, -0.4); g.add(stack);
  for (let i = 0; i < 8; i++) stack.add(mk(new THREE.CylinderGeometry(0.17, 0.2, 0.42, 16), i % 2 ? white : stripeR, [0, i * 0.42 + 0.21, 0], i === 0 ? 0.012 : 0));
  const lat = toon(0x6a6a6a);
  for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) { const l = mk(new THREE.CylinderGeometry(0.02, 0.03, 3.3, 6), lat, [x * 0.9, 1.65, z * 0.9], 0); l.rotation.set(-z * 0.12, 0, x * 0.12); stack.add(l); }
  if (broken) {
    // telhado arrancado: pedaços tortos e buraco escuro
    const hole = box(1.7, 0.05, 1.5, toon(0x140c08), [0.6, 2.62, -0.2], 0); g.add(hole);
    const R = rand(4);
    for (let i = 0; i < 9; i++) { const p = box(0.25 + R() * 0.35, 0.06, 0.2 + R() * 0.3, dark, [0.6 + (R() - .5) * 1.8, 2.65 + R() * 0.25, -0.2 + (R() - .5) * 1.6], 0.006, [R() * 1.2, R() * 3, R() * 1.2]); g.add(p); }
    const fire = new THREE.PointLight(0xff7a30, 8, 8, 1.5); fire.position.set(0.6, 3, -0.2); g.add(fire); g.userData.fire = fire;
    const flames = []; for (let i = 0; i < 7; i++) { const s = glowSprite(i % 2 ? 0xff8a3a : 0xffc060, 0.6 + (i % 3) * 0.3); s.position.set(0.6 + (i - 3) * 0.22, 2.9, -0.2); g.add(s); flames.push(s); }
    g.userData.flames = flames;
  }
  return g;
}
export function beam(height = 40) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.5, height, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  core.position.y = height / 2; g.add(core); g.userData.core = core;
  const halo = []; for (let i = 0; i < 8; i++) { const s = glowSprite(0x4fb8ff, 2.5 + i * 1.2); s.position.y = 0.5 + i * 2.5; s.material.opacity = 0.35; g.add(s); halo.push(s); }
  g.userData.halo = halo;
  g.setPower = (k) => { core.material.opacity = 0.85 * k; core.scale.set(0.4 + 0.6 * k, 1, 0.4 + 0.6 * k); halo.forEach(s => s.material.opacity = 0.35 * k); };
  return g;
}

/* ---------- interiores ---------- */
export function room(scene, { w = 5, d = 4, h = 2.8, wall = 0x5a6478, floor = 0x6a4a36, win = true, winX = 0, night = true } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toon(floor)); fl.rotation.x = -Math.PI / 2; fl.position.z = -d / 2 + 1; fl.receiveShadow = true; g.add(fl);
  const wm = toon(wall);
  const bz = -d + 1;
  if (win) {
    const ww = 1.4, wh = 1.3, wy = 1.0;
    const L = -w / 2, Rr = w / 2, x0 = winX - ww / 2, x1 = winX + ww / 2;
    g.add(box(x0 - L, h, 0.12, wm, [(L + x0) / 2, h / 2, bz], 0));
    g.add(box(Rr - x1, h, 0.12, wm, [(x1 + Rr) / 2, h / 2, bz], 0));
    g.add(box(ww, wy, 0.12, wm, [winX, wy / 2, bz], 0));
    g.add(box(ww, h - wy - wh, 0.12, wm, [winX, wy + wh + (h - wy - wh) / 2, bz], 0));
    const fr = toon(0xe8e4dc);
    g.add(box(ww + 0.12, 0.08, 0.2, fr, [winX, wy, bz + 0.02], 0.006));
    g.add(box(ww + 0.12, 0.08, 0.16, fr, [winX, wy + wh, bz], 0.006));
    for (const x of [x0, x1]) g.add(box(0.06, wh, 0.14, fr, [x, wy + wh / 2, bz], 0.004));
    const sash = new THREE.Group(); sash.position.set(x1 - 0.02, wy + wh / 2, bz + 0.08); g.add(sash);
    sash.add(box(0.06, wh, 0.05, fr, [-ww / 4, 0, 0], 0.004)); sash.add(box(ww / 2, 0.05, 0.05, fr, [-ww / 4, wh / 2 - 0.03, 0], 0)); sash.add(box(ww / 2, 0.05, 0.05, fr, [-ww / 4, -wh / 2 + 0.03, 0], 0));
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww / 2, wh), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.12, depthWrite: false })); glass.position.x = -ww / 4; sash.add(glass);
    g.userData.sash = sash; g.userData.win = { x: winX, y: wy + wh / 2, z: bz, w: ww, h: wh };
  } else g.add(box(w, h, 0.12, wm, [0, h / 2, bz], 0));
  g.add(box(0.12, h, d, toon(new THREE.Color(wall).multiplyScalar(0.8)), [-w / 2, h / 2, bz + d / 2], 0));
  g.add(box(0.12, h, d, toon(new THREE.Color(wall).multiplyScalar(0.8)), [w / 2, h / 2, bz + d / 2], 0));
  return g;
}
export function bed() {
  const g = new THREE.Group();
  g.add(box(1.0, 0.3, 2.0, toon(0x6a4628), [0, 0.15, 0], 0.01));
  g.add(box(0.95, 0.14, 1.9, toon(0xeae6dc), [0, 0.37, 0], 0.008));
  g.add(box(1.0, 0.8, 0.08, toon(0x6a4628), [0, 0.4, -1.0], 0.01));
  const pil = mk(new THREE.CapsuleGeometry(0.1, 0.5, 4, 12), toon(0xffffff), [0, 0.5, -0.78], 0.008); pil.rotation.z = Math.PI / 2; g.add(pil);
  const blanket = box(0.98, 0.1, 1.25, toon(0x3a6ab0), [0, 0.48, 0.35], 0.008); g.add(blanket); g.userData.blanket = blanket;
  return g;
}
export function clock(text = '01:23') {
  const g = new THREE.Group();
  g.add(box(0.4, 0.42, 0.4, toon(0x6a4628), [0, 0.21, 0], 0.008)); // criado-mudo
  g.add(box(0.26, 0.13, 0.12, toon(0x1a1a1e), [0, 0.485, 0], 0.006));
  const c = document.createElement('canvas'); c.width = 256; c.height = 112; const x = c.getContext('2d');
  x.fillStyle = '#060404'; x.fillRect(0, 0, 256, 112); x.fillStyle = '#ff3a2a'; x.font = 'bold 84px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.096), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); s.position.set(0, 0.485, 0.061); g.add(s);
  const gl = glowSprite(0xff3020, 0.35); gl.position.set(0, 0.485, 0.08); gl.material.opacity = 0.35; g.add(gl);
  return g;
}
export function radio() {
  const g = new THREE.Group();
  g.add(box(0.5, 0.3, 0.18, toon(0x8a5a32), [0, 0.15, 0], 0.008));
  const gr = mk(new THREE.CircleGeometry(0.1, 24), toon(0x2a2420), [-0.11, 0.15, 0.091], 0.004); g.add(gr);
  g.add(box(0.18, 0.06, 0.01, toon(0xe8dcb0), [0.12, 0.2, 0.091], 0.003));
  for (const x of [0.07, 0.17]) g.add(mk(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12), toon(0x2a2420), [x, 0.09, 0.1], 0.003, [Math.PI / 2, 0, 0]));
  g.add(mk(new THREE.CylinderGeometry(0.005, 0.005, 0.5, 6), toon(0x9a9a9a), [0.2, 0.5, 0], 0, [0, 0, -0.4]));
  return g;
}
export function table(w = 1.2, d = 0.7, h = 0.75, color = 0x8a6040) {
  const g = new THREE.Group(), m = toon(color);
  g.add(box(w, 0.05, d, m, [0, h, 0], 0.008));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(0.05, h, 0.05, m, [x * (w / 2 - 0.05), h / 2, z * (d / 2 - 0.05)], 0.004));
  return g;
}
export function sink() {
  const g = new THREE.Group();
  g.add(box(1.2, 0.85, 0.6, toon(0xd8d4c8), [0, 0.425, 0], 0.01));
  g.add(box(0.6, 0.06, 0.4, toon(0x8a9aa8), [0, 0.86, 0], 0.006));
  const tap = mk(new THREE.TorusGeometry(0.08, 0.015, 8, 16, Math.PI), toon(0xbfc8d0), [0, 0.95, -0.16], 0.004); g.add(tap);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.2, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.7 })); water.position.set(0.08, 0.86, -0.16); g.add(water); g.userData.water = water;
  return g;
}
export function fridge() {
  const g = new THREE.Group(), w = toon(0xf2f0ea);
  g.add(box(0.8, 1.8, 0.7, w, [0, 0.9, 0], 0.012));
  const inner = box(0.68, 1.5, 0.05, toon(0xdde8ee), [0, 0.95, 0.33], 0); g.add(inner);
  for (const y of [0.5, 0.95, 1.4]) g.add(box(0.68, 0.02, 0.5, toon(0xc8d4dc), [0, y, 0.12], 0));
  const glowL = new THREE.PointLight(0xe8f4ff, 1.5, 2); glowL.position.set(0, 1.2, 0.6); g.add(glowL);
  const door = new THREE.Group(); door.position.set(0.4, 0.9, 0.36); g.add(door);
  door.add(box(0.06, 1.8, 0.8, w, [0, 0, 0.4], 0.01)); door.rotation.y = -1.9;
  g.userData.door = door;
  return g;
}
export function milk() {
  const g = new THREE.Group();
  const pts = [[0, 0], [0.06, 0], [0.065, 0.02], [0.065, 0.14], [0.04, 0.2], [0.03, 0.24], [0.032, 0.26], [0, 0.26]].map(p => new THREE.Vector2(p[0], p[1]));
  g.add(mk(new THREE.LatheGeometry(pts, 24), toon(0xfafafa), [0, 0, 0], 0.006));
  g.add(mk(new THREE.CylinderGeometry(0.034, 0.034, 0.02, 16), toon(0x2f7fd0), [0, 0.265, 0], 0.004));
  return g;
}
export function folder() {
  const g = new THREE.Group();
  g.add(box(0.22, 0.3, 0.02, toon(0xd8b870), [0, 0, 0], 0.005));
  g.add(box(0.18, 0.24, 0.022, toon(0xf4f0e4), [0.005, 0.01, 0.002], 0));
  g.add(box(0.12, 0.02, 0.024, toon(0x8a2a2a), [0, 0.08, 0.003], 0));
  return g;
}
export function backpackFull() {
  const g = new THREE.Group();
  g.add(mk(new THREE.CapsuleGeometry(0.15, 0.15, 4, 12), toon(0x4a7a3a), [0, 0, 0], 0.008));
  return g;
}

/* ---------- cidade ---------- */
export function bus(color = 0xe8c440) {
  const g = new THREE.Group(), body = toon(color), glass = toon(0x2a3e52), blk = toon(0x1a1a1e);
  g.add(box(1.0, 0.95, 3.2, body, [0, 0.62, 0], 0.02));
  g.add(box(1.02, 0.36, 2.6, glass, [0, 0.82, -0.15], 0));
  g.add(box(0.9, 0.42, 0.02, glass, [0, 0.8, 1.6], 0));
  g.add(box(1.02, 0.08, 3.22, toon(0xf4f0e4), [0, 0.42, 0], 0));
  for (const [x, z] of [[-0.48, 1.0], [0.48, 1.0], [-0.48, -1.0], [0.48, -1.0]]) g.add(mk(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 16), blk, [x, 0.18, z], 0.006, [0, 0, Math.PI / 2]));
  for (const x of [-0.3, 0.3]) { const l = glowSprite(0xfff0c0, 0.25); l.position.set(x, 0.4, 1.62); g.add(l); }
  return g;
}
export function speakerPole() {
  const g = new THREE.Group(), m = toon(0x5a5e64);
  g.add(mk(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 8), m, [0, 1.6, 0], 0.01));
  for (const s of [-1, 1]) { const horn = mk(new THREE.CylinderGeometry(0.2, 0.05, 0.5, 16, 1, true), toon(0x8a8e94, { side: THREE.DoubleSide }), [s * 0.22, 3.0, 0.1], 0.008); horn.rotation.set(Math.PI / 2 - 0.2, 0, s * 0.5); g.add(horn); }
  return g;
}
export function bridge(len = 14) {
  const g = new THREE.Group(), m = toon(0x6a5a50), rail = toon(0x4a4a4e);
  g.add(box(len, 0.25, 2.4, toon(0x7a7068), [0, -0.125, 0], 0.015));
  for (const z of [-0.35, 0.35]) g.add(box(len, 0.05, 0.06, toon(0x9a9aa0), [0, 0.03, z], 0));
  for (let x = -len / 2; x < len / 2; x += 0.5) g.add(box(0.1, 0.03, 1.0, toon(0x5a3a28), [x, 0.012, 0], 0));
  for (const z of [-1.15, 1.15]) {
    g.add(box(len, 0.05, 0.05, rail, [0, 0.95, z], 0.005));
    for (let x = -len / 2; x <= len / 2; x += 0.8) g.add(box(0.05, 0.95, 0.05, rail, [x, 0.475, z], 0));
    for (let x = -len / 2; x < len / 2; x += 0.8) { const d = box(0.03, 1.2, 0.03, rail, [x + 0.4, 0.47, z], 0, [0, 0, 0.9]); g.add(d); }
  }
  for (let x = -len / 2 + 1; x < len / 2; x += 3) g.add(box(0.5, 6, 0.5, m, [x, -3.25, 0], 0.01));
  return g;
}
export function ferrisWheel(scale = 1) {
  const g = new THREE.Group(), y = toon(0xe8c030), frame = toon(0x8a8a80), R = 2.2;
  const wheel = new THREE.Group(); wheel.position.y = 2.8; g.add(wheel);
  for (const z of [-0.15, 0.15]) wheel.add(mk(new THREE.TorusGeometry(R, 0.04, 8, 64), y, [0, 0, z], 0.01));
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, s = box(0.03, R, 0.03, frame, [Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0], 0); s.rotation.z = a - Math.PI / 2; wheel.add(s); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, gd = new THREE.Group(); gd.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wheel.add(gd);
    gd.add(box(0.32, 0.28, 0.3, toon(0xe8c030), [0, -0.22, 0], 0.006)); gd.add(box(0.36, 0.04, 0.34, toon(0xc84030), [0, -0.06, 0], 0.004)); }
  wheel.add(mk(new THREE.CylinderGeometry(0.15, 0.15, 0.45, 12), frame, [0, 0, 0], 0.006, [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) { const l = box(0.08, 3.1, 0.08, frame, [s * 0.75, 1.4, z], 0.006); l.rotation.z = s * 0.27; g.add(l); }
  g.add(box(2.2, 0.15, 1.2, toon(0x7a7a70), [0, 0.075, 0], 0.008));
  g.scale.setScalar(scale); g.userData.wheel = wheel;
  return g;
}
export function school() {
  const g = new THREE.Group();
  const b = panelBlock(5, 2.4, 2, { wall: '#e8d0a0', glass: '#3a5a7a', seed: 9 }); g.add(b);
  g.add(box(1.0, 0.9, 0.3, toon(0x6a4628), [0, 0.45, 1.05], 0.008));
  const c = document.createElement('canvas'); c.width = 256; c.height = 48; const x = c.getContext('2d'); x.fillStyle = '#2a4a8a'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#fff'; x.font = 'bold 32px sans-serif'; x.textAlign = 'center'; x.fillText('ШКОЛА', 128, 36);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sign = mk(new THREE.PlaneGeometry(1.4, 0.26), toon(0xffffff, { map: t }), [0, 1.2, 1.02], 0); g.add(sign);
  return g;
}

/* ---------- partículas ---------- */
export function motes(scene, n, { color = 0x9cff9c, size = 0.08, box: B = [6, 4, 6], center = [0, 2, 0], seed = 3, opacity = 0.7 } = {}) {
  const R = rand(seed), arr = [];
  for (let i = 0; i < n; i++) { const s = glowSprite(color, size * (0.6 + R() * 0.8)); s.material.opacity = opacity; s.userData.p = [R(), R(), R(), R()]; scene.add(s); arr.push(s); }
  arr.update = (t, { fall = 0, drift = 0.2, swirl = 0.3 } = {}) => arr.forEach((s, i) => { const [a, b, c, d] = s.userData.p;
    const y = ((b - t * fall / B[1]) % 1 + 1) % 1;
    s.position.set(center[0] + (a - .5) * B[0] + Math.sin(t * 0.7 + d * 9) * swirl + t * drift, center[1] + (y - .5) * B[1], center[2] + (c - .5) * B[2] + Math.cos(t * 0.6 + d * 7) * swirl);
    s.material.opacity = opacity * (0.55 + 0.45 * Math.sin(t * 3 + d * 20)); });
  return arr;
}
