// Cenários do Curto 7 (Tsunami de 2004): praia tropical, mar que recua, peixes, coqueiros, hotel de concreto, carro, onda.
import * as THREE from 'three';
import { toon, outline } from './toon.js';
import { glowSprite } from './props.js';
import { mk, box } from './sets.js';

const rnd = (seed) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }

/* ---------- praia e mar ---------- */
// terra em +z, mar em -z. setShore(z) move a linha da água (o mar recua quando z diminui).
export function beach(scene, { shore = -4, size = 240, seaColor = 0x22a6c8 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  scene.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; }); // sem z-fighting com o plano de sombra
  const dry = new THREE.Mesh(new THREE.PlaneGeometry(size, 90), toon(0xf4dca4)); dry.rotation.x = -Math.PI / 2; dry.position.set(0, 0, shore + 45); dry.receiveShadow = true; g.add(dry);
  const wetT = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#c4a874'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(120,96,60,.35)'; x.lineWidth = 3; for (let i = 0; i < 14; i++) { x.beginPath(); for (let k = 0; k <= 16; k++) { const xx = k * 16, yy = i * 18 + Math.sin(k * 0.8 + i) * 4; k ? x.lineTo(xx, yy) : x.moveTo(xx, yy); } x.stroke(); } }, [size / 12, 200 / 12]);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(size, 200), toon(0xffffff, { map: wetT })); wet.rotation.x = -Math.PI / 2; wet.position.set(0, -0.06, shore - 100); wet.receiveShadow = true; g.add(wet);
  const seaM = toon(seaColor, { transparent: true, opacity: 0.96 });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(size, 260), seaM); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; g.add(sea);
  const shallow = new THREE.Mesh(new THREE.PlaneGeometry(size, 7), toon(0x6ad8d8, { transparent: true, opacity: 0.9 })); shallow.rotation.x = -Math.PI / 2; g.add(shallow);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(size, 0.7), new THREE.MeshBasicMaterial({ color: 0xffffff })); foam.rotation.x = -Math.PI / 2; g.add(foam);
  const lines = []; for (let i = 0; i < 40; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(1 + (i % 3) * 0.8, 0.07), new THREE.MeshBasicMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0.7 })); l.rotation.x = -Math.PI / 2; g.add(l); lines.push(l); }
  const api = { g, dry, wet, sea, foam, shallow, lines, shore,
    setShore(z, t = 0) { api.shore = z; const sw = Math.sin(t * 1.3) * 0.25;
      sea.position.set(0, 0.06, z - 130 + sw); shallow.position.set(0, 0.1, z - 3.5 + sw); foam.position.set(0, 0.14, z - 0.3 + sw);
      lines.forEach((l, i) => { l.position.set(((i * 37) % 60) - 30 + Math.sin(t * 0.7 + i) * 0.5, 0.12, z - 6 - ((i * 13) % 50)); }); } };
  api.setShore(shore, 0);
  return api;
}
export function fish(seed = 1) {
  const R = rnd(seed), g = new THREE.Group(), cols = [0xf0a030, 0xc8d8e0, 0xe86a4a, 0x8ab0d0];
  const m = toon(cols[Math.floor(R() * cols.length)]);
  const body = mk(new THREE.SphereGeometry(0.1, 16, 10), m, [0, 0.05, 0], 0.005); body.scale.set(1.8, 0.55, 0.9); g.add(body);
  const tail = mk(new THREE.ConeGeometry(0.07, 0.12, 3), m, [-0.21, 0.05, 0], 0.004, [0, 0, Math.PI / 2]); tail.scale.set(1, 1, 0.3); g.add(tail);
  g.add(mk(new THREE.SphereGeometry(0.018, 8, 6), toon(0x111111), [0.12, 0.08, 0.04], 0));
  g.userData.ph = R() * 6;
  return g;
}
export function palm(h = 4, seed = 1, lean = 0.25) {
  const R = rnd(seed), g = new THREE.Group(), bark = toon(0x9a7448), leaf = toon(0x3f9a3a);
  let x = 0, y = 0; const n = 7;
  for (let i = 0; i < n; i++) { const k = i / n, seg = h / n; const nx = x + Math.sin(lean) * seg * (0.4 + k); const ny = y + seg; const s = mk(new THREE.CylinderGeometry(0.12 - k * 0.04, 0.14 - k * 0.04, seg * 1.05, 8), bark, [(x + nx) / 2, (y + ny) / 2, 0], 0.006, [0, 0, -Math.atan2(nx - x, seg)]); g.add(s); x = nx; y = ny; }
  const top = new THREE.Group(); top.position.set(x, y, 0); g.add(top);
  for (let i = 0; i < 8; i++) { const f = new THREE.Group(); f.rotation.y = i * Math.PI / 4 + R() * 0.3; const fr = mk(new THREE.ConeGeometry(0.32, 2.0, 4), leaf, [0, 0, 0], 0.008); fr.scale.set(1, 1, 0.18); fr.position.set(0.9, -0.25, 0); fr.rotation.z = -1.25 - R() * 0.35; f.add(fr); top.add(f); }
  for (let i = 0; i < 3; i++) top.add(mk(new THREE.SphereGeometry(0.12, 10, 8), toon(0x6a4a24), [Math.cos(i * 2.1) * 0.15, -0.15, Math.sin(i * 2.1) * 0.15], 0.004));
  g.userData.top = top;
  return g;
}
export function umbrella(color = 0xe84a4a) {
  const g = new THREE.Group();
  g.add(mk(new THREE.CylinderGeometry(0.025, 0.025, 2.0, 6), toon(0xf0f0f0), [0, 1.0, 0], 0.004));
  const c = mk(new THREE.ConeGeometry(1.0, 0.45, 8), toon(color), [0, 2.05, 0], 0.01); g.add(c);
  const c2 = mk(new THREE.ConeGeometry(1.01, 0.46, 8, 1, true, 0, Math.PI / 4), toon(0xffffff, { side: THREE.DoubleSide }), [0, 2.05, 0], 0); for (let i = 0; i < 4; i++) { const cc = c2.clone(); cc.rotation.y = i * Math.PI / 2; g.add(cc); }
  return g;
}
export const towel = (color = 0x3a8ae0) => box(0.7, 0.02, 1.5, toon(color), [0, 0.01, 0], 0.004);

/* ---------- hotel de concreto com varandas ---------- */
export function hotel({ floors = 8, fh = 2.4, w = 9, d = 6, wall = '#efe9dc', glass = '#5a8ab0', balconies = true, seed = 1 } = {}) {
  const g = new THREE.Group(), H = floors * fh, cols = Math.round(w / 1.5);
  const ft = canvasTex(cols * 32, floors * 40, (x, cw, ch) => { x.fillStyle = wall; x.fillRect(0, 0, cw, ch); const R = rnd(seed);
    for (let f = 0; f < floors; f++) { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, f * 40 + 37, cw, 3); for (let c = 0; c < cols; c++) { x.fillStyle = glass; x.fillRect(c * 32 + 5, f * 40 + 8, 22, 26); x.fillStyle = 'rgba(255,255,255,.25)'; if (R() < .5) x.fillRect(c * 32 + 5, f * 40 + 8, 6, 26); } } });
  ft.magFilter = THREE.NearestFilter;
  const side = toon(new THREE.Color(wall).multiplyScalar(0.85)), top = toon(new THREE.Color(wall).multiplyScalar(0.7)), front = toon(0xffffff, { map: ft });
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), [side, side, top, top, front, side]); b.position.y = H / 2; b.castShadow = b.receiveShadow = true; outline(b, 0.025); g.add(b);
  const slabs = [];
  if (balconies) {
    const sm = toon(0xd8d2c4), rm = toon(0xf8f8f4);
    for (let f = 1; f < floors; f++) { const y = f * fh; const sl = box(w + 0.2, 0.16, 1.3, sm, [0, y, d / 2 + 0.65], 0.01); g.add(sl); slabs.push(sl);
      g.add(box(w + 0.2, 0.07, 0.07, rm, [0, y + 0.95, d / 2 + 1.27], 0.004));
      for (let x = -w / 2; x <= w / 2 + 0.01; x += 1.5) g.add(box(0.05, 0.95, 0.05, rm, [x, y + 0.48, d / 2 + 1.27], 0)); }
  }
  g.add(box(w + 0.4, 0.3, d + 0.4, top, [0, H + 0.15, 0], 0.015));
  g.userData = { H, fh, front: d / 2, slabs, floorY: (f) => f * fh + 0.08, balZ: d / 2 + 0.65 };
  return g;
}

/* ---------- carro aberto (jipe) ---------- */
export function jeep(color = 0xe8c440) {
  const g = new THREE.Group(), body = toon(color), blk = toon(0x1a1a1e);
  g.add(box(1.3, 0.5, 2.5, body, [0, 0.55, 0], 0.015));
  g.add(box(1.32, 0.12, 2.52, toon(0xf4f0e4), [0, 0.82, 0], 0.006));
  g.add(box(1.2, 0.5, 0.06, toon(0x2a3e52), [0, 1.1, 0.55], 0.006, [-0.25, 0, 0]));
  g.add(box(1.0, 0.25, 0.5, toon(0x3a2a20), [0, 0.92, -0.35], 0.006));
  for (const [x, z] of [[-0.62, 0.8], [0.62, 0.8], [-0.62, -0.8], [0.62, -0.8]]) g.add(mk(new THREE.CylinderGeometry(0.26, 0.26, 0.2, 16), blk, [x, 0.26, z], 0.006, [0, 0, Math.PI / 2]));
  for (const x of [-0.4, 0.4]) { const l = glowSprite(0xfff0c0, 0.3); l.position.set(x, 0.62, 1.27); g.add(l); }
  return g;
}
export function car(color = 0x3a7ad0) {
  const g = new THREE.Group(), body = toon(color), blk = toon(0x1a1a1e);
  g.add(box(1.2, 0.5, 2.4, body, [0, 0.5, 0], 0.015));
  g.add(box(1.05, 0.42, 1.3, toon(0x2a3e52), [0, 0.95, -0.1], 0.012));
  for (const [x, z] of [[-0.58, 0.8], [0.58, 0.8], [-0.58, -0.8], [0.58, -0.8]]) g.add(mk(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 14), blk, [x, 0.22, z], 0.006, [0, 0, Math.PI / 2]));
  return g;
}
/* ---------- morro ao longe ---------- */
export function hill(r = 14, color = 0x4f9a3a) {
  const g = new THREE.Group();
  const m = mk(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), toon(color), [0, 0, 0], 0.03); m.scale.y = 0.45; g.add(m);
  const R = rnd(7); for (let i = 0; i < 26; i++) { const a = R() * Math.PI * 2, rr = R() * r * 0.8; const y = Math.sqrt(Math.max(0, r * r - rr * rr)) * 0.45; const b = mk(new THREE.IcosahedronGeometry(0.9 + R() * 0.6, 1), toon(0x3a8a34), [Math.cos(a) * rr, y + 0.3, Math.sin(a) * rr], 0.02); g.add(b); }
  return g;
}
/* ---------- água da inundação ---------- */
export function flood(scene, { size = 160, color = 0x4a8a9a, z = 0 } = {}) {
  const w = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 40, 40), toon(color, { transparent: true, opacity: 0.94 })); w.rotation.x = -Math.PI / 2; w.position.z = z; w.receiveShadow = true; scene.add(w);
  const base = w.geometry.attributes.position.array.slice();
  const foams = []; for (let i = 0; i < 70; i++) { const f = mk(new THREE.IcosahedronGeometry(0.25 + (i % 4) * 0.12, 0), toon(0xf4fbff), [0, 0, 0], 0.006); f.userData.p = [((i * 37) % 60) - 30, ((i * 53) % 40) - 20 + z, i]; scene.add(f); foams.push(f); }
  const api = { w, foams, set(level, t, flow = 1) { w.position.y = level; const p = w.geometry.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) p[i + 2] = base[i + 2] + Math.sin(base[i] * 0.4 + t * 3) * 0.12 + Math.cos(base[i + 1] * 0.5 + t * 2.4) * 0.1;
      w.geometry.attributes.position.needsUpdate = true;
      foams.forEach(f => { const [x0, z0, i] = f.userData.p; let x = ((x0 + t * 4 * flow + 30) % 60 + 60) % 60 - 30; f.position.set(x, level + 0.08 + Math.sin(t * 3 + i) * 0.05, z0); f.rotation.set(t + i, t * 0.7, 0); }); } };
  return api;
}
