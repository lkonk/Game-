// Mundo exterior no nível dos personagens HQ: prédios soviéticos de painel com fachada pintada (juntas, janelas com cortina,
// escorridos de chuva, sujeira), varandas em 3D, telhado com casa de máquinas e antenas, letreiro no topo,
// reator 4 em 3D (bloco, salão de turbinas, chaminé listrada com treliça, teto rasgado com brasa), fumaça e névoa.
import { THREE, V, cv, tex, M, put, box, rbox, cyl, plane, glowTex, motes } from './lib.js';

const PI = Math.PI;
let _es = 1777; const rnd = () => (_es = (_es * 16807) % 2147483647) / 2147483647;
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function blot(x, w, h, n, col, r0, r1) { for (let i = 0; i < n; i++) { const px = rnd() * w, py = rnd() * h, r = r0 + rnd() * (r1 - r0), g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); } }
function streak(x, px, py, w, len, a) { const g = x.createLinearGradient(0, py, 0, py + len); g.addColorStop(0, `rgba(30,26,22,${a})`); g.addColorStop(1, 'rgba(30,26,22,0)'); x.fillStyle = g; x.fillRect(px, py, w, len); }

/* ---------- fachada pintada de prédio de painel (cor + emissivo das janelas acesas) ---------- */
export function facadeTex(Wm, Hm, floors, bays, o = {}) {
  const P = o.ppm || 36, w = Math.round(Wm * P), h = Math.round(Hm * P), [c, x] = cv(w, h), [e, y] = cv(w, h);
  const hue = o.hue ?? 38, sat = o.sat ?? 10, lit = o.lit ?? 72, bw = w / bays, fh = h / floors;
  x.fillStyle = hsl(hue, sat, lit); x.fillRect(0, 0, w, h); y.fillStyle = '#000'; y.fillRect(0, 0, w, h);
  for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) { x.fillStyle = hsl(hue + (rnd() - 0.5) * 6, sat, lit + (rnd() - 0.5) * 7); x.fillRect(b * bw, f * fh, bw, fh); }
  blot(x, w, h, Math.round(w * h / 9000), 'rgba(60,50,40,.10)', 8, 50);
  // janelas (o térreo tem portas nas entradas)
  const lits = []; for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) { const top = f * fh, gf = f === floors - 1;
    if (gf && b % (o.entry || 6) === 2) { const dw = bw * 0.5, dh = fh * 0.78, dx = b * bw + (bw - dw) / 2, dy = top + fh - dh; x.fillStyle = '#2a2420'; x.fillRect(dx, dy, dw, dh); x.fillStyle = '#4a3a2c'; x.fillRect(dx + 3, dy + 3, dw / 2 - 4, dh - 3); x.fillRect(dx + dw / 2 + 1, dy + 3, dw / 2 - 4, dh - 3); continue; }
    const ww = bw * (o.winW || 0.56), wh = fh * 0.5, wx = b * bw + (bw - ww) / 2, wy = top + fh * 0.22, on = rnd() < (o.litK ?? 0.45);
    x.fillStyle = '#e8e2d4'; x.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
    const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh); g.addColorStop(0, '#3c4c58'); g.addColorStop(0.5, '#1c242c'); g.addColorStop(1, '#2c3640'); x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
    x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(wx + ww * 0.2, wy); x.lineTo(wx + ww * 0.45, wy); x.lineTo(wx + ww * 0.15, wy + wh); x.lineTo(wx, wy + wh); x.lineTo(wx, wy + wh * 0.6); x.fill();
    const cur = [hsl(rnd() * 40, 35, 60, 0.85), hsl(200, 20, 80, 0.8), hsl(20, 50, 45, 0.85), hsl(50, 40, 75, 0.8)][Math.floor(rnd() * 4)];
    if (rnd() < 0.7) { x.fillStyle = cur; x.fillRect(wx, wy, ww * (0.18 + rnd() * 0.2), wh); x.fillRect(wx + ww * (0.8 - rnd() * 0.15), wy, ww * 0.25, wh); }
    x.fillStyle = '#e8e2d4'; x.fillRect(wx + ww * 0.5 - 2, wy, 4, wh); x.fillRect(wx, wy + wh * 0.32, ww, 3);
    x.fillStyle = '#9a9488'; x.fillRect(wx - 6, wy + wh + 2, ww + 12, 5);
    streak(x, wx + ww * 0.15, wy + wh + 6, ww * 0.7, fh * (0.3 + rnd() * 0.5), 0.14 + rnd() * 0.1);
    if (on) { lits.push([wx, wy, ww, wh]); const L = rnd() < 0.8 ? ['#ffcf7a', '#ff9a40'] : ['#cfe6ff', '#8ab8e8']; const lg = y.createLinearGradient(0, wy, 0, wy + wh); lg.addColorStop(0, L[0]); lg.addColorStop(1, L[1]); y.fillStyle = lg; y.fillRect(wx, wy, ww, wh);
      y.fillStyle = 'rgba(0,0,0,.55)'; y.fillRect(wx + ww * 0.5 - 2, wy, 4, wh); y.fillRect(wx, wy + wh * 0.32, ww, 3); if (rnd() < 0.6) { y.fillStyle = 'rgba(80,30,10,.6)'; y.fillRect(wx, wy, ww * 0.22, wh); y.fillRect(wx + ww * 0.78, wy, ww * 0.22, wh); } } }
  // juntas dos painéis (traço de nanquim), escorridos do telhado, sujeira na base
  x.strokeStyle = 'rgba(30,24,20,.75)'; x.lineWidth = 2.2; x.beginPath(); for (let b = 0; b <= bays; b++) { x.moveTo(b * bw, 0); x.lineTo(b * bw, h); } for (let f = 0; f <= floors; f++) { x.moveTo(0, f * fh); x.lineTo(w, f * fh); } x.stroke();
  x.strokeStyle = 'rgba(255,250,240,.2)'; x.lineWidth = 1.2; x.beginPath(); for (let b = 0; b <= bays; b++) { x.moveTo(b * bw + 2.5, 0); x.lineTo(b * bw + 2.5, h); } for (let f = 0; f <= floors; f++) { x.moveTo(0, f * fh + 2.5); x.lineTo(w, f * fh + 2.5); } x.stroke();
  for (let i = 0; i < bays * 0.8; i++) streak(x, rnd() * w, 0, 6 + rnd() * 26, h * (0.2 + rnd() * 0.6), 0.1 + rnd() * 0.12);
  for (let i = 0; i < bays * 0.5; i++) { const px = rnd() * w, py = rnd() * h; x.fillStyle = 'rgba(130,70,30,.18)'; x.fillRect(px, py, 3 + rnd() * 4, 20 + rnd() * 70); }
  const gb = x.createLinearGradient(0, h - fh * 1.3, 0, h); gb.addColorStop(0, 'rgba(40,34,28,0)'); gb.addColorStop(1, 'rgba(40,34,28,.45)'); x.fillStyle = gb; x.fillRect(0, h - fh * 1.3, w, fh * 1.3);
  x.strokeStyle = 'rgba(30,24,20,.45)'; x.lineWidth = 1.4; for (let i = 0; i < bays; i++) { let px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (rnd() - 0.5) * 18; py += 6 + rnd() * 14; x.lineTo(px, py); } x.stroke(); }
  const map = tex(c), em = tex(e); return { map, em };
}

/* ---------- prédio de painel com varandas, telhado e entradas ---------- */
const stripeTex = (() => { const [c, x] = cv(256, 64); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#d8d2c4' : '#b8b0a0'; x.fillRect(i * 16, 0, 16, 64); } x.fillStyle = 'rgba(40,30,20,.25)'; x.fillRect(0, 50, 256, 14); x.strokeStyle = 'rgba(30,24,20,.7)'; x.lineWidth = 3; x.strokeRect(1, 1, 254, 62); return tex(c); })();
export const facades = [];
export function panelBlock(parent, { x = 0, z = 0, ry = 0, floors = 9, bays = 12, depth = 12, hue, lit, sat, balc = 0.5, roof = true, sign = null, litK } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const bw = 3.0, fh = 2.8, Wm = bays * bw, Hm = floors * fh, F = facadeTex(Wm, Hm, floors, bays, { hue, lit, sat, litK }), S = facadeTex(depth, Hm, floors, Math.round(depth / 3), { hue, lit: (lit ?? 72) - 6, sat, winW: 0.3, litK: (litK ?? 0.45) * 0.4 });
  const mf = M({ map: F.map, emissiveMap: F.em, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.92 }), ms = M({ map: S.map, emissiveMap: S.em, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.92 }), mr = M({ color: '#6a6660', roughness: 0.95 });
  facades.push(mf, ms);
  const b = put(g, new THREE.Mesh(new THREE.BoxGeometry(Wm, Hm, depth), [ms, ms, mr, mr, mf, mf]), 0, Hm / 2, -depth / 2);
  // varandas (instanciadas): laje, guarda-corpo listrado e laterais
  const cells = []; for (let f = 1; f < floors; f++) for (let k = 0; k < bays; k++) if ((k + (f % 2) * 0) % 3 !== 1 && rnd() < balc + 0.35 && (k * 7 + 3) % 5 < 3) cells.push([k, f]);
  if (cells.length) { const slab = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.14, 1.1), M({ color: '#bdb6a8', roughness: 0.9 }), cells.length), front = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1.0, 0.07), M({ map: stripeTex, roughness: 0.85 }), cells.length), side = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.0, 1.1), M({ color: '#a8a090', roughness: 0.9 }), cells.length * 2);
    const m4 = new THREE.Matrix4(); cells.forEach(([k, f], i) => { const px = -Wm / 2 + (k + 0.5) * bw, py = Hm - (f + 1) * fh + 0.07; m4.makeTranslation(px, py, 0.55); slab.setMatrixAt(i, m4); m4.makeTranslation(px, py + 0.57, 1.07); front.setMatrixAt(i, m4); m4.makeTranslation(px - 1.27, py + 0.57, 0.55); side.setMatrixAt(i * 2, m4); m4.makeTranslation(px + 1.27, py + 0.57, 0.55); side.setMatrixAt(i * 2 + 1, m4); });
    for (const im of [slab, front, side]) { im.castShadow = im.receiveShadow = true; g.add(im); } }
  // marquises das entradas
  for (let k = 2; k < bays; k += 6) { const px = -Wm / 2 + (k + 0.5) * bw; rbox(g, 2.6, 0.18, 1.6, M({ color: '#cfc8b8' }), px, 2.55, 0.8, 0.04); for (const s of [-1, 1]) cyl(g, 0.06, 0.06, 2.5, M({ color: '#4a4a4a', metalness: 0.5 }), px + s * 1.1, 1.25, 1.45, 8); rbox(g, 3.4, 0.12, 2.2, M({ color: '#9a9488' }), px, 0.06, 1.0, 0.03); }
  if (roof) { rbox(g, Wm + 0.3, 0.6, depth + 0.3, M({ color: '#a8a296', roughness: 0.9 }), 0, Hm + 0.3, -depth / 2, 0.05);
    for (let k = 0; k < Math.max(1, Math.round(bays / 7)); k++) { const px = -Wm / 2 + (k + 0.5) * Wm / Math.max(1, Math.round(bays / 7)); box(g, 3.6, 2.6, 4.2, M({ map: S.map, roughness: 0.92 }), px, Hm + 1.3, -depth * 0.55); }
    const am = M({ color: '#3a3c3e', metalness: 0.6, roughness: 0.5 }); for (let k = 0; k < 3; k++) { const px = (rnd() - 0.5) * Wm * 0.8, pz = -depth * (0.2 + rnd() * 0.6), hh = 2 + rnd() * 3; cyl(g, 0.04, 0.05, hh, am, px, Hm + hh / 2, pz, 6); for (let j = 0; j < 3; j++) box(g, 1.2 - j * 0.3, 0.04, 0.04, am, px, Hm + hh * (0.55 + j * 0.15), pz); } }
  if (sign) { const [sc, sx] = cv(2048, 256); sx.clearRect(0, 0, 2048, 256); sx.font = '800 190px RC, sans-serif'; sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.lineWidth = 14; sx.strokeStyle = '#3a0c0a'; sx.strokeText(sign, 1024, 136, 1980); sx.fillStyle = '#d8362a'; sx.fillText(sign, 1024, 136, 1980);
    const sm = new THREE.MeshStandardMaterial({ map: tex(sc), transparent: true, alphaTest: 0.3, emissive: '#ff4a30', emissiveMap: tex(sc), emissiveIntensity: 0, roughness: 0.6, side: THREE.DoubleSide }); facades.push(sm);
    plane(g, Wm * 0.9, Wm * 0.9 / 8, sm, 0, Hm + 0.6 + Wm * 0.9 / 16, -0.6); const fm = M({ color: '#3a3c3e', metalness: 0.5 }); for (let k = -4; k <= 4; k++) box(g, 0.08, Wm * 0.9 / 8, 0.08, fm, k * Wm * 0.1, Hm + 0.6 + Wm * 0.9 / 16, -0.8); box(g, Wm * 0.9, 0.08, 0.08, fm, 0, Hm + 0.7, -0.8); }
  return g;
}
export function nightFacades(on, k = 1.3) { for (const m of facades) m.emissiveIntensity = on ? k : 0; }

/* ---------- fumaça (sprites com textura de nuvem) ---------- */
export const smokeTex = (() => { const [c, x] = cv(256); for (let i = 0; i < 26; i++) { const a = rnd() * PI * 2, r = rnd() * 70, px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r, rr = 30 + rnd() * 50, g = x.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
  const id = x.getImageData(0, 0, 256, 256), d = id.data; for (let i = 0; i < d.length; i += 4) { const px = (i / 4) % 256, py = Math.floor(i / 4 / 256), r = Math.hypot(px - 128, py - 128) / 128; d[i + 3] *= Math.max(0, 1 - r * r) * (0.75 + rnd() * 0.25); } x.putImageData(id, 0, 0); return tex(c, 1, 1, false); })();
export function smoke(parent, origin, { n = 40, rise = 6, wind = [1.5, 0], size = [8, 26], life = 9, op = 0.75, color = '#3a3236', lit = '#ff8a40', litK = 0.5, spread = 4, add = false } = {}) {
  const C0 = new THREE.Color(lit), C1 = new THREE.Color(color), S = [];
  for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: smokeTex, color, transparent: true, depthWrite: false, opacity: 0, rotation: rnd() * PI * 2, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }); const s = new THREE.Sprite(m); parent.add(s); S.push({ s, ph: i / n + rnd() * 0.02, j: [(rnd() - 0.5) * spread, (rnd() - 0.5) * spread], r: (rnd() - 0.5) * 0.3 }); }
  return { S, update(t, k = 1) { for (const p of S) { const a = ((t / life + p.ph) % 1 + 1) % 1, A = a * life; p.s.position.set(origin.x + p.j[0] * (0.4 + a) + wind[0] * A, origin.y + rise * A + a * a * 4, origin.z + p.j[1] * (0.4 + a) + wind[1] * A);
      p.s.scale.setScalar(size[0] + (size[1] - size[0]) * Math.sqrt(a)); p.s.material.rotation += 0; p.s.material.opacity = op * k * Math.min(1, a * 6) * (1 - a) ** 1.2; p.s.material.color.copy(C0).lerp(C1, Math.min(1, a / litK)); } } };
}
/* ---------- névoa baixa em lâminas que deslizam ---------- */
export function fogSheets(parent, { n = 6, y = 1.2, area = [60, 60], center = [0, 0], color = '#c8ccc8', op = 0.18, size = 30 } = {}) {
  const L = []; for (let i = 0; i < n; i++) { const m = new THREE.MeshBasicMaterial({ map: smokeTex, color, transparent: true, opacity: op, depthWrite: false, fog: true }); const p = plane(parent, size, size * 0.5, m, center[0] + (rnd() - 0.5) * area[0], y + rnd() * 2, center[1] + (rnd() - 0.5) * area[1]); p.userData.v = (rnd() - 0.5) * 0.6; p.userData.x0 = p.position.x; L.push(p); }
  return { L, update(t, cam) { for (const p of L) { p.position.x = p.userData.x0 + Math.sin(t * 0.05 + p.userData.v * 9) * 4 + t * p.userData.v; if (cam) p.quaternion.copy(cam.quaternion); } } };
}

/* ---------- reator 4 (Chernobyl) em 3D ---------- */
function concreteTex(w, h, hue = 30, lit = 52, ribs = 0) { const [c, x] = cv(w, h); x.fillStyle = hsl(hue, 6, lit); x.fillRect(0, 0, w, h); blot(x, w, h, 80, 'rgba(30,26,22,.16)', 10, 60);
  if (ribs) { for (let i = 0; i < w; i += ribs) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(i, 0, 3, h); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(i + 3, 0, 2, h); } }
  for (let i = 0; i < 40; i++) streak(x, rnd() * w, rnd() * h * 0.3, 4 + rnd() * 20, h * (0.2 + rnd() * 0.6), 0.12);
  x.strokeStyle = 'rgba(25,20,16,.6)'; x.lineWidth = 2; for (let j = 0; j < h; j += h / 6) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); } return tex(c); }
export function reactor(parent, x, z, s = 1, { burning = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const cm = M({ map: concreteTex(512, 512, 30, 46, 32), roughness: 0.95 }), cm2 = M({ map: concreteTex(1024, 256, 25, 40, 0), roughness: 0.95 }), dark = M({ color: '#26221e', roughness: 1 });
  box(g, 34, 26, 30, cm, 0, 13, 0); box(g, 26, 10, 22, cm, -2, 31, 2); box(g, 90, 16, 26, cm2, -64, 8, 6); box(g, 22, 34, 20, cm, 26, 17, -4);
  for (let i = 0; i < 6; i++) box(g, 1.2, 16, 26.4, dark, -100 + i * 15, 8, 6);
  // parte destruída: lajes tortas e o núcleo em brasa
  const core = M({ color: '#ff7a2a', emissive: '#ff6a20', emissiveIntensity: burning ? 4 : 0 }); box(g, 14, 4, 12, core, -2, 34, 2);
  for (let i = 0; i < 9; i++) { const sl = box(g, 4 + rnd() * 6, 0.8, 3 + rnd() * 4, cm, -10 + rnd() * 18, 35 + rnd() * 4, -6 + rnd() * 14); sl.rotation.set((rnd() - 0.5) * 1.2, rnd() * 3, (rnd() - 0.5) * 1.2); }
  for (let i = 0; i < 7; i++) { const sl = box(g, 1.2, 4 + rnd() * 8, 1.2, dark, -14 + rnd() * 24, 37, -8 + rnd() * 18); sl.rotation.set((rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.8); }
  // chaminé listrada com treliça
  const [sc, sx] = cv(64, 512); for (let i = 0; i < 16; i++) { sx.fillStyle = i % 2 ? '#e8e2d8' : '#c0392e'; sx.fillRect(0, i * 32, 64, 32); } blot(sx, 64, 512, 30, 'rgba(30,20,16,.25)', 4, 20);
  const stack = cyl(g, 2.6, 3.4, 78, M({ map: tex(sc), roughness: 0.8 }), 26, 34 + 39, -4, 24);
  const bars = []; const bm = M({ color: '#5a5650', metalness: 0.6, roughness: 0.5 }), H = 78, B0 = 34;
  for (let j = 0; j < 12; j++) { const y0 = B0 + j * H / 12, w0 = 7 - j * 0.35, w1 = 7 - (j + 1) * 0.35; for (const [ax, az] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) bars.push([[ax * w0, y0, az * w0], [ax * w1, y0 + H / 12, az * w1]]);
    for (let q = 0; q < 4; q++) { const A = [[1, 1], [1, -1], [-1, -1], [-1, 1]][q], Bq = [[1, 1], [1, -1], [-1, -1], [-1, 1]][(q + 1) % 4]; bars.push([[A[0] * w0, y0, A[1] * w0], [Bq[0] * w1, y0 + H / 12, Bq[1] * w1]]); bars.push([[A[0] * w0, y0, A[1] * w0], [Bq[0] * w0, y0, Bq[1] * w0]]); } }
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.22, 1, 5), bm, bars.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
  bars.forEach(([a, b], i) => { const A = V(...a).add(V(26, 0, -4)), Bv = V(...b).add(V(26, 0, -4)), d = Bv.clone().sub(A), L = d.length(); q.setFromUnitVectors(up, d.normalize()); m4.compose(A.clone().add(Bv).multiplyScalar(0.5), q, V(1, L, 1)); im.setMatrixAt(i, m4); }); g.add(im);
  const red = new THREE.MeshBasicMaterial({ color: '#ff3a2a' }); put(g, new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), red), 26, B0 + H + 1, -4);
  // luz, feixe azul, fumaça e brasas
  const fire = new THREE.PointLight('#ff7a30', burning ? 6000 : 0, 260, 1.6); fire.position.set(-2, 42, 6); g.add(fire);
  const [bc, bx] = cv(8, 256); const bg = bx.createLinearGradient(0, 0, 0, 256); bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(0.6, 'rgba(255,255,255,.5)'); bg.addColorStop(1, 'rgba(255,255,255,1)'); bx.fillStyle = bg; bx.fillRect(0, 0, 8, 256);
  const beams = [[2.2, 9, '#cfe8ff', 0.75], [6, 22, '#7ab8ff', 0.25]].map(([r0, r1, col, op]) => { const geo = new THREE.CylinderGeometry(r1, r0, 340, 24, 1, true); geo.translate(0, 170, 0); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, map: tex(bc, 1, 1, false), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(-2, 34, 2); g.add(m); return m; });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff9a50', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glow.position.set(-2, 37, 4); glow.scale.setScalar(40); g.add(glow);
  const sm = smoke(g, V(-2, 38, 2), { n: 34, rise: 5, wind: [2.2, 0.4], size: [10, 46], life: 10, op: 0.9, spread: 10, color: '#6a5660', lit: '#ffb070', litK: 0.7 });
  const em = motes(g, 220, [-30, 30, -20, 60, 60, 40], '#ffb060', 0.8, 0.9);
  return { g, update(t, on = burning) { fire.intensity = on ? 6000 * (0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 3.7)) : 0; core.emissiveIntensity = on ? 3.5 + Math.sin(t * 7) : 0;
    beams.forEach((b, i) => { b.visible = on; b.material.opacity = (i ? 0.25 : 0.75) * (window.BEAM_K ?? 1) * (0.9 + 0.1 * Math.sin(t * 13 + i)); }); glow.visible = on; sm.update(t, on ? 1 : 0); em.update(t * 2); em.pts.visible = on; } };
}

/* ---------- rua: poste soviético, quiosque, cerca, tampa de bueiro, rachaduras e poças ---------- */
export function lampPost(parent, x, z, ry = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); const m = M({ color: '#3a3e40', metalness: 0.5, roughness: 0.5 });
  cyl(g, 0.09, 0.14, 7, m, 0, 3.5, 0, 10); const arm = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 6, 16, PI / 2), m); arm.position.set(0.8, 7, 0); arm.rotation.z = PI / 2; arm.castShadow = true; g.add(arm);
  const head = rbox(g, 0.7, 0.16, 0.32, m, 1.6, 7.75, 0, 0.05); const bulb = M({ color: '#fff6d8', emissive: '#ffd890', emissiveIntensity: 0 }); rbox(g, 0.56, 0.06, 0.24, bulb, 1.6, 7.66, 0, 0.02); return { g, bulb }; }
export function streetDecals(parent, { area = [40, 30], center = [0, 0], n = 14, y = 0.03 } = {}) {
  const [c, x] = cv(512); x.clearRect(0, 0, 512, 512); x.strokeStyle = 'rgba(20,16,14,.8)'; x.lineWidth = 3; for (let k = 0; k < 4; k++) { let px = 256, py = 256; x.beginPath(); x.moveTo(px, py); const a = rnd() * PI * 2; for (let i = 0; i < 9; i++) { px += Math.cos(a + (rnd() - 0.5)) * 28; py += Math.sin(a + (rnd() - 0.5)) * 28; x.lineTo(px, py); } x.stroke(); }
  const crack = new THREE.MeshStandardMaterial({ map: tex(c, 1, 1), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }); crack.userData.noInk = true;
  const [pc, px] = cv(256); const pg = px.createRadialGradient(128, 128, 20, 128, 128, 128); pg.addColorStop(0, 'rgba(40,50,60,.75)'); pg.addColorStop(0.8, 'rgba(40,50,60,.5)'); pg.addColorStop(1, 'rgba(40,50,60,0)'); px.fillStyle = pg; px.beginPath(); px.ellipse(128, 128, 126, 80, 0, 0, 7); px.fill();
  const pud = new THREE.MeshStandardMaterial({ map: tex(pc, 1, 1, false), transparent: true, depthWrite: false, roughness: 0.05, metalness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }); pud.userData.noInk = true;
  for (let i = 0; i < n; i++) { const p = plane(parent, 2 + rnd() * 3, 2 + rnd() * 3, i % 3 ? crack : pud, center[0] + (rnd() - 0.5) * area[0], y, center[1] + (rnd() - 0.5) * area[1], -PI / 2); p.rotation.z = rnd() * PI; }
  const mh = M({ color: '#3a3a3a', metalness: 0.5, roughness: 0.6 }); for (let i = 0; i < 3; i++) cyl(parent, 0.45, 0.45, 0.03, mh, center[0] + (rnd() - 0.5) * area[0], 0.02, center[1] + (rnd() - 0.5) * area[1], 20);
}
export function kiosk(parent, x, z, ry = 0, col = '#3a6a8a') { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); const m = M({ color: col, roughness: 0.6 });
  rbox(g, 2.4, 2.4, 1.8, m, 0, 1.2, 0, 0.06); rbox(g, 2.8, 0.14, 2.3, M({ color: '#d8d0c0' }), 0, 2.5, 0.1, 0.04); plane(g, 1.8, 0.9, M({ color: '#1c2228', roughness: 0.2, metalness: 0.4 }), 0, 1.5, 0.91);
  const [sc, sx] = cv(512, 96); sx.fillStyle = '#e8e0cc'; sx.fillRect(0, 0, 512, 96); sx.fillStyle = '#b8302a'; sx.font = '800 64px RC, sans-serif'; sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.fillText('ГАЗЕТЫ', 256, 52); plane(g, 2.2, 0.4, M({ map: tex(sc) }), 0, 2.15, 0.92); return g; }
export function fence(parent, x0, z0, x1, z1, h = 1.2, col = '#6a5a4a') { const m = M({ color: col, metalness: 0.4, roughness: 0.7 }), L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), n = Math.round(L / 0.25);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, h, 0.04), m, n), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const k = i / n, q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), (rnd() - 0.5) * 0.12); m4.compose(V(x0 + (x1 - x0) * k, h / 2, z0 + (z1 - z0) * k), q, V(1, 1, 1)); im.setMatrixAt(i, m4); } im.castShadow = true; parent.add(im);
  for (const yy of [0.2, h - 0.1]) { const r = box(parent, L, 0.05, 0.05, m, (x0 + x1) / 2, yy, (z0 + z1) / 2); r.rotation.y = -a; } }
