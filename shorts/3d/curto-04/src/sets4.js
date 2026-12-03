// Cenários do Curto 4 (Hindenburg, 1937): dirigível com casco em segmentos (queima da cauda ao nariz), esqueleto metálico,
// células de gás, torre de atracação, campo de Lakehurst ao entardecer e o deck de passageiros com janelas inclinadas.
import * as THREE from 'three';
import { toon, outline } from './toon.js';
import { glowSprite } from './props.js';
import { mk, box } from './sets.js';

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/* ---------- dirigível ---------- */
// eixo ao longo de x: nariz em -L/2, cauda em +L/2. r(u) com u em [0,1] do nariz à cauda.
const prof = (u) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u)) ** 0.85), 0.62);
export function airship({ L = 60, R = 5, segs = 12, burnt = false } = {}) {
  const g = new THREE.Group(), skin = toon(0xd8dadc), dark = toon(0x3a3a40);
  const hull = new THREE.Group(); g.add(hull); const parts = [];
  for (let s = 0; s < segs; s++) {
    const u0 = s / segs, u1 = (s + 1) / segs, pts = [];
    for (let k = 0; k <= 8; k++) { const u = u0 + (u1 - u0) * k / 8; pts.push(new THREE.Vector2(Math.max(0.02, R * prof(u)), -L / 2 + u * L)); }
    const geo = new THREE.LatheGeometry(pts, 32); geo.rotateZ(-Math.PI / 2);
    const m = mk(geo, skin, [0, 0, 0], 0.03); m.material = skin; m.userData.u = (u0 + u1) / 2; hull.add(m); parts.push(m);
  }
  // linhas das longarinas (decalque) e nome
  for (let k = 0; k < 14; k++) { const u = (k + 1) / 15; const ring = new THREE.Mesh(new THREE.TorusGeometry(R * prof(u) + 0.01, 0.03, 4, 40), new THREE.MeshBasicMaterial({ color: 0x9a9ea4 })); ring.rotation.y = Math.PI / 2; ring.position.x = -L / 2 + u * L; ring.userData.u = u; hull.add(ring); parts.push(ring); }
  const nameT = canvasTex(1024, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.font = '700 92px Georgia, serif'; x.fillStyle = '#2a2a30'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HINDENBURG', w / 2, h / 2 + 4); });
  for (const sd of [-1, 1]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.75), new THREE.MeshBasicMaterial({ map: nameT, transparent: true, depthWrite: false })); n.position.set(-L * 0.28, R * 0.25, sd * (R * prof(0.22) + 0.02)); if (sd < 0) n.rotation.y = Math.PI; n.userData.u = 0.22; hull.add(n); parts.push(n); }
  // empenagem (4 lemes) na cauda
  const fins = new THREE.Group(); fins.position.x = L / 2 - L * 0.12; g.add(fins);
  for (let i = 0; i < 4; i++) { const f = box(L * 0.14, 0.18, R * 0.95, skin, [0, 0, 0], 0.02); const a = i * Math.PI / 2; f.position.set(0, Math.sin(a) * R * 0.75, Math.cos(a) * R * 0.75); f.rotation.x = a; fins.add(f); }
  // gôndola de comando e janelas do deck de passageiros
  const gon = box(L * 0.09, 1.2, 1.4, skin, [-L * 0.33, -R * prof(0.17) - 0.45, 0], 0.015); g.add(gon);
  for (let i = 0; i < 4; i++) g.add(box(0.5, 0.35, 0.02, toon(0x1a2a3a, { emissive: 0xffc070, emissiveIntensity: 0.6 }), [-L * 0.33 - 1.6 + i * 1.0, -R * prof(0.17) - 0.35, 0.71], 0));
  const deck = []; for (const sd of [-1, 1]) for (let i = 0; i < 12; i++) { const w = box(0.7, 0.45, 0.04, toon(0x1a1a24, { emissive: 0xffc070, emissiveIntensity: 0.9 }), [-L * 0.24 + i * 0.85, -R * 0.62, sd * R * 0.8], 0); w.rotation.x = sd * 0.5; g.add(w); deck.push(w); }
  // esqueleto (fica à mostra quando a pele queima)
  const frame = skeleton({ L, R, color: 0x3a3436 }); g.add(frame);
  g.userData = { parts, fins, gon, frame, L, R, deck,
    burn(b) { parts.forEach(p => { p.visible = p.userData.u < 1 - b + 0.02; }); fins.visible = b < 0.12; } };
  return g;
}
export function skeleton({ L = 60, R = 5, color = 0x3a3436, rings = 16, longs = 12 } = {}) {
  const g = new THREE.Group(), m = toon(color);
  for (let k = 1; k < rings; k++) { const u = k / rings, r = R * prof(u) * 0.98; const ring = mk(new THREE.TorusGeometry(r, 0.07, 5, 28), m, [-L / 2 + u * L, 0, 0], 0.004); ring.rotation.y = Math.PI / 2; ring.userData.u = u; g.add(ring); }
  for (let j = 0; j < longs; j++) { const a = j / longs * Math.PI * 2; const pts = []; for (let k = 0; k <= 20; k++) { const u = 0.02 + 0.96 * k / 20; const r = R * prof(u) * 0.98; pts.push(new THREE.Vector3(-L / 2 + u * L, Math.sin(a) * r, Math.cos(a) * r)); }
    const tube = mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.05, 4), m, [0, 0, 0], 0); g.add(tube); }
  return g;
}
export function gasCells({ L = 60, R = 5, n = 14 } = {}) {
  const g = new THREE.Group(), out = [];
  for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, r = R * prof(u) * 0.86; const c = mk(new THREE.SphereGeometry(1, 24, 16), toon(0x8ad8ff, { transparent: true, opacity: 0.55, emissive: 0x2a6a9a, emissiveIntensity: 0.4 }), [-L / 2 + u * L, 0, 0], 0.01); c.scale.set(L / n * 0.48, r, r); g.add(c); out.push(c); }
  g.userData.cells = out; return g;
}
/* ---------- torre de atracação ---------- */
export function mast(h = 20) {
  const g = new THREE.Group(), m = toon(0x5a5a62);
  const w0 = 2.2, w1 = 0.6;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = new THREE.Vector3(sx * w0, 0, sz * w0), b = new THREE.Vector3(sx * w1, h, sz * w1); const leg = mk(new THREE.CylinderGeometry(0.09, 0.12, a.distanceTo(b), 6), m, [(a.x + b.x) / 2, h / 2, (a.z + b.z) / 2], 0.005); leg.lookAt(b); leg.rotateX(Math.PI / 2); g.add(leg); }
  for (let y = 2; y < h; y += 2.5) { const w = w0 + (w1 - w0) * y / h; g.add(box(w * 2, 0.08, 0.08, m, [0, y, w], 0)); g.add(box(w * 2, 0.08, 0.08, m, [0, y, -w], 0)); g.add(box(0.08, 0.08, w * 2, m, [w, y, 0], 0)); g.add(box(0.08, 0.08, w * 2, m, [-w, y, 0], 0)); }
  g.add(mk(new THREE.CylinderGeometry(0.5, 0.7, 1.2, 10), m, [0, h + 0.6, 0], 0.008));
  const red = glowSprite(0xff3a2a, 1.4); red.position.y = h + 1.5; g.add(red); g.userData.light = red;
  return g;
}
/* ---------- campo de Lakehurst ---------- */
export function field(scene, { size = 400, color = 0x7a8a5a } = {}) {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(size, size), toon(color)); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f);
  scene.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; }); // evita z-fighting com o plano de sombra
  f.position.y = -0.02;
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), toon(0xc8b488, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sand.rotation.x = -Math.PI / 2; sand.position.y = 0.03; sand.receiveShadow = true; scene.add(sand);
  return { f, sand };
}
export function hangar() {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(9, 9, 60, 24, 1, false, 0, Math.PI); geo.rotateZ(Math.PI / 2); geo.rotateX(Math.PI / 2);
  const h = mk(geo, toon(0x8a8e94, { side: THREE.DoubleSide }), [0, 0, 0], 0.03); h.rotation.set(0, 0, 0); g.add(h);
  return g;
}
/* ---------- deck de passageiros (janelas inclinadas para fora, noite lá fora) ---------- */
export function deckRoom(scene, { len = 14 } = {}) {
  const g = new THREE.Group(); scene.add(g);
  scene.children.forEach(c => { if (c.material && c.material.isShadowMaterial) c.visible = false; });
  const floorT = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#7a4a2a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a3418'; x.lineWidth = 4; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(len / 2, 2);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(len, 5), toon(0xffffff, { map: floorT })); fl.rotation.x = -Math.PI / 2; fl.position.z = -0.5; fl.receiveShadow = true; g.add(fl);
  const wall = toon(0xe8d8b8), trim = toon(0xc8a060);
  g.add(box(len, 0.2, 5.4, toon(0xf0e4cc), [0, 2.75, -0.4], 0.01));
  g.add(box(len, 2.8, 0.2, wall, [0, 1.4, 2.1], 0));
  // janelas: faixa inclinada, de 0,9 m a 2,3 m, a base mais para fora (z = -3.1)
  const winG = new THREE.Group(); winG.position.set(0, 0.9, -3.1); winG.rotation.x = 0.45; g.add(winG);
  const glassM = new THREE.MeshBasicMaterial({ color: 0x9ab8d8, transparent: true, opacity: 0.12, depthWrite: false });
  for (let x = -len / 2; x < len / 2; x += 1.4) { winG.add(box(0.12, 1.55, 0.12, trim, [x, 0.78, 0], 0.006)); const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.5), glassM); gl.position.set(x + 0.7, 0.78, 0); winG.add(gl); }
  winG.add(box(len, 0.1, 0.14, trim, [0, 0, 0], 0.006)); winG.add(box(len, 0.1, 0.14, trim, [0, 1.56, 0], 0.006));
  g.add(box(len, 0.9, 0.12, wall, [0, 0.45, -3.1], 0)); // parapeito
  g.add(box(len, 0.06, 0.06, toon(0xd8b060), [0, 1.0, -2.75], 0.004)); // corrimão
  g.add(box(len, 0.5, 0.25, wall, [0, 2.55, -2.55], 0)); // sanca acima das janelas
  const lamps = []; for (let x = -len / 2 + 1.5; x < len / 2; x += 3) { const l = glowSprite(0xffd8a0, 0.5); l.position.set(x, 2.5, 0.6); g.add(l); const pl = new THREE.PointLight(0xffc890, 3, 6, 1.6); pl.position.set(x, 2.3, 0.4); g.add(pl); lamps.push(pl); }
  // lá fora, 30 m abaixo: campo escuro com luzes, a torre e o hangar
  const out = new THREE.Group(); out.position.set(0, -32, -40); g.add(out);
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(300, 200), toon(0x4a5a3a)); gnd.rotation.x = -Math.PI / 2; out.add(gnd);
  const ms = mast(20); ms.position.set(6, 0, -20); out.add(ms);
  for (let i = 0; i < 40; i++) { const s = glowSprite(i % 5 ? 0xffd890 : 0xffffff, 0.6); s.position.set(-40 + (i * 37) % 80, 0.4, -5 - (i * 23) % 50); out.add(s); }
  return { g, lamps, out, winG };
}
