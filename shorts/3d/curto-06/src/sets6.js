// Cenários do Curto 6 (Lisboa, 1755): igreja com velas, cidade nas colinas, cais do Tejo, navios, onda.
import * as THREE from 'three';
import { toon, outline } from './toon.js';
import { glowSprite } from './props.js';
import { mk, box } from './sets.js';

const rnd = (seed) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }

/* ---------- igreja ---------- */
export function candle(h = 0.25) {
  const g = new THREE.Group();
  g.add(mk(new THREE.CylinderGeometry(0.025, 0.028, h, 10), toon(0xf4ecd8), [0, h / 2, 0], 0.004));
  const f = glowSprite(0xffb04a, 0.22); f.position.y = h + 0.05; g.add(f);
  const core = glowSprite(0xfff0c0, 0.07); core.position.y = h + 0.04; g.add(core);
  g.userData.flame = [f, core]; g.userData.h = h;
  return g;
}
export function church(scene, { L = 16, Wd = 7, H = 6.5 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const floorT = canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#d8cfbc' : '#8a7a68'; x.fillRect(i * 64, j * 64, 64, 64); } }, [Wd / 2, L / 2]);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(Wd, L), toon(0xffffff, { map: floorT })); fl.rotation.x = -Math.PI / 2; fl.position.z = -L / 2 + 4; fl.receiveShadow = true; g.add(fl);
  const wallM = toon(0xe8dcc4), stone = toon(0xc8b898), gold = toon(0xe8b040, { emissive: 0x2a1500 });
  const z0 = 4, z1 = 4 - L;
  for (const s of [-1, 1]) {
    g.add(box(0.3, H, L, wallM, [s * Wd / 2, H / 2, (z0 + z1) / 2], 0));
    // janelas altas com raios de luz
    for (let z = z0 - 2.5; z > z1 + 1; z -= 3.2) {
      const win = mk(new THREE.PlaneGeometry(0.8, 1.6), new THREE.MeshBasicMaterial({ color: 0xfff4d0, toneMapped: false }), [s * (Wd / 2 - 0.16), H - 1.8, z], 0, [0, -s * Math.PI / 2, 0]); g.add(win);
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 5), new THREE.MeshBasicMaterial({ color: 0xffe8b0, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      ray.position.set(s * (Wd / 2 - 1.6), H - 3.2, z); ray.rotation.set(0, -s * Math.PI / 2, s * 0.6); g.add(ray);
    }
    // colunas e arcos
    for (let z = z0 - 1; z > z1 + 1; z -= 3.2) {
      g.add(mk(new THREE.CylinderGeometry(0.22, 0.26, H - 1.6, 14), stone, [s * (Wd / 2 - 0.9), (H - 1.6) / 2, z], 0.012));
      g.add(box(0.62, 0.22, 0.62, stone, [s * (Wd / 2 - 0.9), H - 1.5, z], 0.008));
    }
  }
  // abóbada
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(Wd / 2, Wd / 2, L, 32, 1, true, -Math.PI / 2, Math.PI), toon(0xd8ccb0, { side: THREE.BackSide }));
  vault.rotation.x = Math.PI / 2; vault.rotation.z = 0; vault.position.set(0, H - 0.4, (z0 + z1) / 2); vault.rotation.y = 0; g.add(vault);
  vault.rotation.set(-Math.PI / 2, 0, 0);
  for (let z = z0 - 1; z > z1 + 1; z -= 3.2) { const rib = mk(new THREE.TorusGeometry(Wd / 2 - 0.05, 0.08, 6, 24, Math.PI), stone, [0, H - 0.4, z], 0.006); g.add(rib); }
  // altar dourado
  g.add(box(2.2, 1.0, 0.9, toon(0xf0e8d8), [0, 0.5, z1 + 1.2], 0.01));
  g.add(box(3.6, 3.6, 0.3, gold, [0, 2.6, z1 + 0.4], 0.012));
  for (let i = 0; i < 3; i++) g.add(box(0.7, 1.4, 0.08, toon(0x6a2a1a), [-1.1 + i * 1.1, 2.8, z1 + 0.57], 0.006));
  g.add(mk(new THREE.TorusGeometry(0.4, 0.06, 6, 24), gold, [0, 4.2, z1 + 0.6], 0.004));
  // bancos
  const pewM = toon(0x6a4024);
  for (let z = 1.8; z > -7; z -= 1.1) for (const s of [-1, 1]) {
    g.add(box(2.0, 0.08, 0.42, pewM, [s * 1.55, 0.45, z], 0.006)); g.add(box(2.0, 0.5, 0.06, pewM, [s * 1.55, 0.7, z - 0.2], 0.006));
    for (const x of [-0.95, 0.95]) g.add(box(0.06, 0.45, 0.42, pewM, [s * 1.55 + x, 0.225, z], 0));
  }
  // velas: altar + candelabros
  const candles = [];
  for (let i = 0; i < 9; i++) { const c = candle(0.22 + (i % 3) * 0.06); c.position.set(-0.9 + i * 0.225, 1.0, z1 + 1.2); g.add(c); candles.push(c); }
  for (const s of [-1, 1]) for (let z = 2; z > -8; z -= 3.2) { const st = mk(new THREE.CylinderGeometry(0.03, 0.12, 1.3, 8), gold, [s * 2.9, 0.65, z], 0.004); g.add(st); for (let k = -1; k <= 1; k++) { const c = candle(0.2); c.position.set(s * 2.9 + k * 0.12, 1.3, z); g.add(c); candles.push(c); } }
  const warm = []; for (const [x, z] of [[0, z1 + 1.6], [-2.6, -1], [2.6, -1], [0, 2]]) { const l = new THREE.PointLight(0xffa850, 4, 9, 1.5); l.position.set(x, 1.8, z); g.add(l); warm.push(l); }
  // porta de entrada com arco de pedra
  const doorZ = z0 - 0.15;
  g.add(box(Wd, H, 0.3, wallM, [0, H / 2, z0 + 0.15], 0));
  // rachaduras no teto (aparecem com o tremor)
  const crackT = canvasTex(512, 512, (x, w, h) => { x.strokeStyle = '#120a06'; x.lineCap = 'round'; const R = rnd(5);
    const br = (px, py, a, len, wdt, d) => { if (d > 6 || len < 8) return; const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len; x.lineWidth = wdt; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); br(nx, ny, a + (R() - .5) * 1.2, len * .78, wdt * .75, d + 1); if (R() < .55) br(nx, ny, a + (R() - .5) * 2.4, len * .6, wdt * .6, d + 1); };
    for (let i = 0; i < 5; i++) br(256, 256, i * 1.26 + R(), 60, 7, 0); });
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), new THREE.MeshBasicMaterial({ map: crackT, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  crack.rotation.x = Math.PI / 2; crack.position.set(0, H - 0.4 + Wd / 2 - 0.06, -2); g.add(crack);
  return { g, candles, warm, crack, H, z0, z1 };
}
export function stoneArch(w = 1.6, h = 2.4) {
  const g = new THREE.Group(), m = toon(0xb8a888);
  for (const s of [-1, 1]) g.add(box(0.35, h, 0.6, m, [s * (w / 2 + 0.175), h / 2, 0], 0.012));
  g.add(mk(new THREE.TorusGeometry(w / 2 + 0.175, 0.175, 8, 20, Math.PI), m, [0, h, 0], 0.012));
  g.add(box(w + 1.2, 0.5, 0.62, m, [0, h + w / 2 + 0.35, 0], 0.012));
  return g;
}

/* ---------- cidade nas colinas ---------- */
export const hillH = (x, z) => Math.max(0, 7 * Math.exp(-((x + 4) ** 2 + (z + 18) ** 2) / 90) + 4.5 * Math.exp(-((x - 14) ** 2 + (z + 14) ** 2) / 60) + 2.2 * Math.exp(-((x - 2) ** 2 + (z + 8) ** 2) / 40));
export function terrain(scene, { color = 0x8aa858, size = 90, z = -15 } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, 90, 90); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), zz = p.getZ(i) + z; p.setY(i, hillH(x, zz)); }
  geo.computeVertexNormals(); const m = new THREE.Mesh(geo, toon(color)); m.position.z = z; m.receiveShadow = true; scene.add(m); return m;
}
const WALLS = [0xf4efe4, 0xf0d890, 0xf0b8a0, 0xe8e0c8, 0xd8e4ec, 0xf4c890];
export function house(w = 1, h = 1.2, d = 1, seed = 1, { ruined = false, burnt = false } = {}) {
  const g = new THREE.Group(), R = rnd(seed);
  const wc = burnt ? 0x5a4a42 : WALLS[Math.floor(R() * WALLS.length)];
  const hh = ruined ? h * (0.35 + R() * 0.35) : h;
  const body = box(w, hh, d, toon(wc), [0, hh / 2, 0], 0.012); g.add(body);
  if (!ruined) {
    const roof = mk(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 0.55, 4), toon(burnt ? 0x2a2420 : 0xc8582a), [0, hh + 0.27, 0], 0.01, [0, Math.PI / 4, 0]); roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); g.add(roof);
    const winM = toon(burnt ? 0x1a1410 : 0x3a4a5a);
    for (let y = 0.45; y < hh - 0.2; y += 0.5) for (let x = -w / 2 + 0.25; x < w / 2 - 0.1; x += 0.35) g.add(box(0.14, 0.24, 0.02, winM, [x, y, d / 2 + 0.005], 0));
  } else { for (let i = 0; i < 4; i++) g.add(box(0.2 + R() * 0.3, 0.12, 0.15 + R() * 0.2, toon(0x9a8a78), [(R() - .5) * w * 1.4, 0.06, (R() - .5) * d * 1.4 + d * 0.4], 0.005, [R(), R() * 3, R()])); }
  return g;
}
export function city(scene, { seed = 3, ruined = false, burnt = false, n = 140, xr = [-22, 22], zr = [-30, -3], avoid = null } = {}) {
  const R = rnd(seed), out = [];
  for (let i = 0; i < n; i++) {
    const x = xr[0] + R() * (xr[1] - xr[0]), z = zr[0] + R() * (zr[1] - zr[0]);
    if (avoid && Math.hypot(x - avoid[0], z - avoid[1]) < avoid[2]) continue;
    const hs = house(0.9 + R() * 0.9, 1 + R() * 1.4, 0.9 + R() * 0.7, seed * 100 + i, { ruined: ruined && R() < 0.85, burnt: burnt && R() < 0.5 });
    hs.position.set(x, hillH(x, z) - 0.1, z); hs.rotation.y = (R() - .5) * 0.5; scene.add(hs); out.push(hs);
  }
  return out;
}
export function bellTower(h = 5) {
  const g = new THREE.Group(), m = toon(0xf0e8d8);
  g.add(box(1.2, h, 1.2, m, [0, h / 2, 0], 0.014));
  g.add(box(1.4, 0.15, 1.4, toon(0xc8b898), [0, h, 0], 0.01));
  g.add(mk(new THREE.ConeGeometry(0.85, 1.2, 4), toon(0xc8582a), [0, h + 0.7, 0], 0.012, [0, Math.PI / 4, 0]));
  for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const o = box(0.4, 0.7, 0.02, toon(0x2a2018), [Math.sin(r) * 0.61, h - 0.7, Math.cos(r) * 0.61], 0, [0, r, 0]); g.add(o); }
  return g;
}
export function churchFacade() {
  const g = new THREE.Group(), m = toon(0xf0e8d8), st = toon(0xc8b898);
  const main = box(5, 4.5, 6, m, [0, 2.25, -3], 0.016); g.add(main);
  const roof = mk(new THREE.CylinderGeometry(0.01, 3.2, 1.6, 4, 1), toon(0xc8582a), [0, 5.3, -3], 0.012, [0, Math.PI / 4, 0]); roof.scale.set(1.1, 1, 1.35); g.add(roof);
  const towers = [-1, 1].map(s => { const t = bellTower(6); t.position.set(s * 3.1, 0, 0); g.add(t); return t; });
  const arch = new THREE.Group(); arch.add(box(1.4, 2.2, 0.1, toon(0x3a2418), [0, 1.1, 0.02], 0)); arch.add(mk(new THREE.TorusGeometry(0.7, 0.12, 6, 16, Math.PI), st, [0, 2.2, 0.05], 0.006)); g.add(arch);
  const rose = mk(new THREE.CircleGeometry(0.5, 20), toon(0x4a6a8a), [0, 3.4, 0.01], 0.006); g.add(rose);
  g.userData = { main, roof, towers };
  return g;
}

/* ---------- rio, cais e navios ---------- */
export function ship(seed = 1) {
  const g = new THREE.Group(), R = rnd(seed), wood = toon(0x6a4024);
  const hullG = new THREE.CylinderGeometry(0.55, 0.55, 3.2, 14, 1, false, -Math.PI / 2, Math.PI); hullG.rotateX(Math.PI / 2);
  const hull = mk(hullG, wood, [0, 0.5, 0], 0.014); hull.scale.set(0.9, 0.8, 1); g.add(hull);
  g.add(box(0.95, 0.12, 3.0, toon(0x8a5a32), [0, 0.5, 0], 0.008));
  for (const [z, hh] of [[-0.9, 2.4], [0.3, 2.9], [1.2, 2.0]]) {
    g.add(mk(new THREE.CylinderGeometry(0.03, 0.04, hh, 6), wood, [0, 0.5 + hh / 2, z], 0.004));
    const sail = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, hh * 0.55, 10, 1, true, -0.5, 1.0), toon(0xf4ecd8, { side: THREE.DoubleSide })); sail.scale.set(0.55, 1, 0.3); sail.position.set(0, 0.5 + hh * 0.6, z - 0.15); sail.rotation.y = Math.PI / 2; g.add(sail); outline(sail, 0.006);
  }
  const flag = box(0.3, 0.18, 0.01, toon(0xd8302a), [0, 3.5, 0.45], 0); g.add(flag);
  return g;
}
export function quay(scene, { len = 40, depth = 8, z = 0 } = {}) {
  const t = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#c8bca4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#9a8e78'; x.lineWidth = 3; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); } for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(i * 64 + (j % 2) * 32, j * 32); x.lineTo(i * 64 + (j % 2) * 32, j * 32 + 32); x.stroke(); } }, [len / 4, depth / 4]);
  const q = mk(new THREE.BoxGeometry(len, 1.5, depth), [toon(0xb0a48c), toon(0xb0a48c), toon(0xffffff, { map: t }), toon(0xb0a48c), toon(0xa89c84), toon(0xa89c84)], [0, -0.75, z], 0.02);
  scene.add(q);
  for (let x = -len / 2 + 1; x < len / 2; x += 3) scene.add(mk(new THREE.CylinderGeometry(0.1, 0.12, 0.4, 8), toon(0x3a3a3e), [x, 0.2, z + depth / 2 - 0.3], 0.005));
  return q;
}
export function river(scene, { z0 = 4, w = 120, d = 80, y = -0.9, mud = true } = {}) {
  const water = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 40, 30), toon(0x3a8ac0, { transparent: true, opacity: 0.92 })); water.rotation.x = -Math.PI / 2; water.position.set(0, y, z0 + d / 2); water.receiveShadow = true; scene.add(water);
  const lines = []; for (let i = 0; i < 30; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.8 + (i % 3) * 0.6, 0.06), new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.6 })); l.rotation.x = -Math.PI / 2; l.position.set(((i * 37) % 40) - 20, y + 0.01, z0 + 2 + ((i * 13) % 30)); scene.add(l); lines.push(l); }
  let bed = null; if (mud) { bed = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toon(0x6a5434)); bed.rotation.x = -Math.PI / 2; bed.position.set(0, -3.2, z0 + d / 2); bed.receiveShadow = true; scene.add(bed); }
  const api = { water, lines, bed, setLevel(yy, t = 0) { water.position.y = yy; lines.forEach((l, i) => { l.position.y = yy + 0.01; l.position.x = ((i * 37) % 40) - 20 + Math.sin(t * 0.8 + i) * 0.4; l.material.opacity = yy > -2.9 ? 0.6 : 0; }); } };
  return api;
}
export function wave(w = 60) {
  const g = new THREE.Group();
  const prof = []; for (let i = 0; i <= 24; i++) { const a = i / 24; prof.push(new THREE.Vector2(a * 6, Math.sin(a * Math.PI * 0.92) * 4 * (1 - a * 0.25))); }
  const shape = new THREE.Shape(); shape.moveTo(0, 0); prof.forEach(p => shape.lineTo(p.x, p.y)); shape.lineTo(8, 0); shape.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false, steps: 1 }); geo.translate(-3, 0, -w / 2); geo.rotateY(Math.PI / 2);
  const body = mk(geo, toon(0x2a74b0), [0, 0, 0], 0.03); g.add(body);
  const foam = []; for (let i = 0; i < 40; i++) { const f = mk(new THREE.IcosahedronGeometry(0.5 + (i % 3) * 0.25, 0), toon(0xf4fbff), [-w / 2 + i * (w / 40), 3.6 + (i % 2) * 0.3, -0.6], 0.01); g.add(f); foam.push(f); }
  g.userData.foam = foam;
  return g;
}
export function smokeColumn(scene, n = 10, { x = 0, z = 0, y = 0, color = 0x3a3434, scale = 1, seed = 1 } = {}) {
  const puffs = []; const m = toon(color);
  for (let i = 0; i < n; i++) { const p = mk(new THREE.IcosahedronGeometry(0.6 * scale, 1), m, [0, 0, 0], 0.02); scene.add(p); puffs.push(p); }
  puffs.update = (t) => puffs.forEach((p, i) => { const k = ((t * 0.07 + i / n + seed * 0.13) % 1); p.position.set(x + Math.sin(i * 2.1 + seed) * 0.5 * scale + k * 3 * scale, y + k * 9 * scale, z + Math.cos(i * 1.7) * 0.5 * scale); const fade = Math.min(1, k / 0.12) * (1 - Math.max(0, (k - 0.75) / 0.25)); p.scale.setScalar((0.6 + k * 2.4) * Math.max(0.001, fade)); });
  return puffs;
}
export function fires(scene, pts, size = 1) {
  const sp = []; pts.forEach(([x, y, z], i) => { for (let k = 0; k < 3; k++) { const s = glowSprite(k ? 0xff7a2a : 0xffc860, size * (0.8 + k * 0.4)); s.position.set(x + (k - 1) * 0.3 * size, y + 0.4 * size, z); scene.add(s); sp.push(s); } });
  sp.update = (t) => sp.forEach((s, i) => { const k = 0.75 + 0.35 * Math.sin(t * 11 + i * 1.9); s.scale.setScalar(size * k * (1 + (i % 3) * 0.3)); });
  return sp;
}
