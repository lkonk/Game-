// Personagens em blocos 3D do canal ("Bloco HQ"): corpo de brinquedo em blocos chanfrados, mas com identidade própria
// (não é Roblox): cabeça grande e quadrada com nariz e orelhas, rosto desenhado no traço HQ (olhos com íris, sobrancelha
// grossa, boca expressiva), tronco em trapézio (ombro largo, cintura fina), cotovelo e joelho, mão de luva com polegar,
// bota pesada, roupa com costura, botão, bolso e dobra pintados. Mesma interface P/O do figure() do kit, então as cenas
// trocam de personagem sem mudar as poses (hL/hR, fL/fR, turn, back, look, brow, mouth, blink, sweat, cape, drop, lean).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PI = Math.PI, INK = '#1a110c';
let _bs = 4242; const br = () => (_bs = (_bs * 16807) % 2147483647) / 2147483647;
const cvs = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const toTex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const mute = (hex, k = 0.35) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, l = 0.3 * r + 0.59 * g + 0.11 * b;
  const f = v => Math.round(v + (l - v) * k); return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join(''); };
const GEO = new Map();
const rgeo = (w, h, d, r) => { const k = [w, h, d, r].map(v => v.toFixed(3)).join(); if (!GEO.has(k)) GEO.set(k, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.05, h / 2.05, d / 2.05))); return GEO.get(k); };
function mesh(parent, geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
const rb = (parent, w, h, d, mat, x, y, z, r = 0.035) => mesh(parent, rgeo(w, h, d, r), mat, x, y, z);
// tronco em trapézio chanfrado (ombro mais largo que a cintura)
function trap(wTop, wBot, h, dTop, dBot, bev = 0.03) { const g = new RoundedBoxGeometry(1, 1, 1, 2, bev); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5; p.setX(i, p.getX(i) * (wBot + (wTop - wBot) * y)); p.setZ(i, p.getZ(i) * (dBot + (dTop - dBot) * y)); p.setY(i, (y - 0.5) * h); }
  g.computeVertexNormals(); return g; }

/* ---------- texturas pintadas no traço HQ ---------- */
function grain(x, w, h, n = 900, a = 0.08) { for (let i = 0; i < n; i++) { x.fillStyle = br() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 0.7})`; x.fillRect(br() * w, br() * h, 1 + br() * 2, 1 + br() * 2); } }
function hatchRect(x, x0, y0, x1, y1, gap = 7, a = 0.22) { x.save(); x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.clip(); x.strokeStyle = `rgba(26,17,12,${a})`; x.lineWidth = 1.4; x.beginPath();
  for (let s = x0 - (y1 - y0); s < x1; s += gap) { x.moveTo(s, y1); x.lineTo(s + (y1 - y0), y0); } x.stroke(); x.restore(); }
const stitch = (x, pts, col = 'rgba(26,17,12,.5)') => { x.save(); x.setLineDash([5, 4]); x.strokeStyle = col; x.lineWidth = 1.6; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); x.restore(); };
const inkLine = (x, pts, w = 3, col = INK) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
// tecido base: trama, dobras com hachura, borda escura (lavagem de aquarela)
function cloth(col, o = {}) { const [c, x] = cvs(256); x.fillStyle = col; x.fillRect(0, 0, 256, 256); grain(x, 256, 256, 1400, 0.05);
  for (let i = 0; i < (o.folds ?? 5); i++) { const y = 30 + br() * 200, x0 = br() * 120; x.strokeStyle = shade(col, -0.32); x.lineWidth = 2; x.beginPath(); x.moveTo(x0, y); x.quadraticCurveTo(x0 + 60, y + 14 - br() * 28, x0 + 90 + br() * 60, y + (br() - 0.5) * 30); x.stroke(); }
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,240,220,.10)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,12,8,.28)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  hatchRect(x, 0, 200, 256, 256, 8, 0.18); if (o.edge !== false) { x.strokeStyle = shade(col, -0.45); x.lineWidth = 6; x.strokeRect(0, 0, 256, 256); }
  if (o.stitch) { stitch(x, [[10, 10], [246, 10]]); stitch(x, [[10, 246], [246, 246]]); } return [c, x]; }
const T = (c) => toTex(c);
function mat(map, o = {}) { return new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0, ...o }); }
const CACHE = new Map(); const cached = (k, f) => { if (!CACHE.has(k)) CACHE.set(k, f()); return CACHE.get(k); };

// frente do casaco civil: gola em V, botões, bolsos com aba, costura
function jacketFront(col, o = {}) { const [c, x] = cloth(col, { folds: 3 });
  if (o.dress) { inkLine(x, [[96, 0], [128, 50], [160, 0]], 3); for (let i = 0; i < 3; i++) { x.fillStyle = '#f2ead8'; x.beginPath(); x.arc(128, 80 + i * 50, 6, 0, 7); x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke(); } return c; }
  x.fillStyle = shade(col, -0.25); x.beginPath(); x.moveTo(78, 0); x.lineTo(128, 108); x.lineTo(178, 0); x.closePath(); x.fill();
  x.fillStyle = o.shirt || '#e8e0cc'; x.beginPath(); x.moveTo(100, 0); x.lineTo(128, 70); x.lineTo(156, 0); x.closePath(); x.fill(); inkLine(x, [[100, 0], [128, 70], [156, 0]], 2.4);
  if (o.tie) { x.fillStyle = o.tie; x.beginPath(); x.moveTo(122, 10); x.lineTo(134, 10); x.lineTo(138, 62); x.lineTo(128, 74); x.lineTo(118, 62); x.closePath(); x.fill(); inkLine(x, [[122, 10], [118, 62], [128, 74], [138, 62], [134, 10]], 2); }
  inkLine(x, [[78, 0], [128, 108], [178, 0]], 3.4); inkLine(x, [[128, 108], [128, 256]], 3);
  for (let i = 0; i < 3; i++) { x.fillStyle = shade(col, -0.5); x.beginPath(); x.arc(142, 130 + i * 38, 6, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(140, 128 + i * 38, 2, 0, 7); x.fill(); }
  for (const px of [44, 168]) { x.fillStyle = shade(col, -0.12); x.fillRect(px, 168, 46, 40); inkLine(x, [[px, 168], [px + 46, 168], [px + 46, 182], [px, 182], [px, 168]], 2.4); stitch(x, [[px + 3, 206], [px + 43, 206]]); }
  stitch(x, [[60, 10], [64, 250]]); stitch(x, [[196, 10], [192, 250]]); return c; }
// roupa de mergulho / casaco de bombeiro: zíper central, gola alta, faixas refletivas opcionais
function zipFront(col, O) { const [c, x] = cloth(col, { folds: 2 }); inkLine(x, [[128, 0], [128, 256]], 3.2);
  x.fillStyle = shade(col, -0.25); x.fillRect(86, 0, 84, 26); inkLine(x, [[86, 26], [170, 26]], 2.6);
  for (let i = 0; i < 9; i++) { x.fillStyle = '#c8c8c0'; x.fillRect(124, 30 + i * 24, 8, 3); }
  if (O.bands) for (const y of [110, 190]) { x.fillStyle = O.bands; x.fillRect(0, y, 256, 18); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(0, y + 3, 256, 3); inkLine(x, [[0, y], [256, y]], 2.4); inkLine(x, [[0, y + 18], [256, y + 18]], 2.4); }
  if (O.patch) { x.fillStyle = O.patch; x.fillRect(180, 60, 46, 26); inkLine(x, [[180, 60], [226, 60], [226, 86], [180, 86], [180, 60]], 2.2); }
  return c; }
// couraça dourada do herói: peitoral, abdômen em placas, rebites, riscos
function cuirass() { const [c, x] = cvs(256); const g = x.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, '#e8c878'); g.addColorStop(0.5, '#c49a48'); g.addColorStop(1, '#7a5626'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  grain(x, 256, 256, 1600, 0.06);
  x.fillStyle = 'rgba(90,58,20,.35)'; x.beginPath(); x.ellipse(84, 70, 52, 34, 0.15, 0, 7); x.fill(); x.beginPath(); x.ellipse(172, 70, 52, 34, -0.15, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,240,190,.45)'; x.beginPath(); x.ellipse(74, 58, 30, 14, 0.2, 0, 7); x.fill(); x.beginPath(); x.ellipse(162, 58, 30, 14, -0.2, 0, 7); x.fill();
  inkLine(x, [[30, 96], [80, 110], [128, 96], [176, 110], [226, 96]], 3.2); inkLine(x, [[128, 20], [128, 240]], 2.6);
  for (let r = 0; r < 3; r++) { const y = 140 + r * 34; inkLine(x, [[70, y], [128, y + 6], [186, y]], 2.6); x.fillStyle = 'rgba(255,240,190,.35)'; x.fillRect(80, y + 4, 40, 4); }
  for (let i = 0; i < 9; i++) { const px = 20 + i * 27; x.fillStyle = '#5a3c18'; x.beginPath(); x.arc(px, 14, 4.5, 0, 7); x.fill(); x.fillStyle = '#ffeab0'; x.beginPath(); x.arc(px - 1.3, 12.7, 1.6, 0, 7); x.fill(); }
  for (let i = 0; i < 14; i++) { x.strokeStyle = `rgba(${br() < 0.5 ? '60,36,12' : '255,240,200'},.5)`; x.lineWidth = 1; x.beginPath(); const a = br() * 256, b = br() * 256; x.moveTo(a, b); x.lineTo(a + 8 + br() * 18, b + (br() - 0.5) * 10); x.stroke(); }
  hatchRect(x, 0, 210, 256, 256, 7, 0.25); x.strokeStyle = '#4a3010'; x.lineWidth = 7; x.strokeRect(0, 0, 256, 256); return c; }
const goldTex = () => cached('gold', () => { const [c, x] = cvs(128); const g = x.createLinearGradient(0, 0, 128, 128); g.addColorStop(0, '#f0d488'); g.addColorStop(1, '#a87c34'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); grain(x, 128, 128, 500, 0.07);
  for (let i = 0; i < 6; i++) { x.strokeStyle = 'rgba(80,50,15,.45)'; x.lineWidth = 1; x.beginPath(); const a = br() * 128, b = br() * 128; x.moveTo(a, b); x.lineTo(a + 14, b + 3); x.stroke(); } x.strokeStyle = '#6a4818'; x.lineWidth = 5; x.strokeRect(0, 0, 128, 128); return T(c); });
const skinTex = (col) => cached('skin' + col, () => { const [c, x] = cvs(128); x.fillStyle = col; x.fillRect(0, 0, 128, 128); grain(x, 128, 128, 300, 0.035); const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,230,200,.08)'); g.addColorStop(1, 'rgba(60,20,10,.18)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return T(c); });
const bootTex = (col) => cached('boot' + col, () => { const [c, x] = cloth(col, { folds: 2 }); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 210, 256, 46); stitch(x, [[0, 204], [256, 204]], 'rgba(255,230,200,.35)'); for (let i = 0; i < 4; i++) inkLine(x, [[96, 40 + i * 32], [160, 56 + i * 32]], 2.2); return T(c); });
const hairTex = (col) => cached('hair' + col, () => { const [c, x] = cvs(128); x.fillStyle = col; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 60; i++) { x.strokeStyle = br() < 0.5 ? shade(col, -0.4) : shade(col, 0.25); x.lineWidth = 1 + br() * 1.5; const a = br() * 128, b = br() * 128; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 6, b + 10, a + 2, b + 22); x.stroke(); }
  x.strokeStyle = shade(col, -0.5); x.lineWidth = 5; x.strokeRect(0, 0, 128, 128); return T(c); });

/* ---------- rosto no traço HQ (redesenhado a cada quadro: olhar, piscada, sobrancelha, boca, suor) ---------- */
function drawFace(x, P, t, O, k) { const W = 256; x.clearRect(0, 0, W, W); const [lx, ly] = P.look || [0, 0], bl = P.blink || 0, brow = P.brow || 0, up = P.browUp || 0, kid = !!O.kid, hero = !!O.helmet;
  const ey = kid ? 136 : 132, ex = kid ? 60 : 56, ew = kid ? 30 : 25, eh = kid ? 36 : 29;
  // bochecha / barba por fazer / sardas
  if (O.stubble) { x.fillStyle = 'rgba(40,24,16,.22)'; for (let i = 0; i < 160; i++) { const hh = (n) => (Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1, a = Math.abs(hh(1)) * PI, r = 70 + Math.abs(hh(2)) * 34; x.fillRect(128 + Math.cos(a) * r * 0.95, 150 + Math.sin(a) * r * 0.7, 2, 2); } }
  if (kid) { x.fillStyle = 'rgba(150,70,40,.45)'; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(128 + s * (62 + (i % 3) * 9), 166 + (i >> 1) * 7, 2.2, 0, 7); x.fill(); } }
  if (O.blush !== false) { x.fillStyle = 'rgba(220,90,70,.18)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(128 + s * 72, 170, 20, 10, 0, 0, 7); x.fill(); } }
  for (const s of [-1, 1]) { const cx = 128 + s * ex;
    if (bl > 0.6) { inkLine(x, [[cx - ew, ey + 2], [cx, ey + 8], [cx + ew, ey + 2]], 5); continue; }
    const h = eh * (1 - bl * 0.9);
    x.fillStyle = '#fbf6ea'; x.beginPath(); x.ellipse(cx, ey, ew, h, 0, 0, 7); x.fill();
    x.save(); x.beginPath(); x.ellipse(cx, ey, ew, h, 0, 0, 7); x.clip();
    const px = cx + lx * ew * 0.55, py = ey - ly * h * 0.5; x.fillStyle = O.iris || '#5a3a22'; x.beginPath(); x.arc(px, py, ew * 0.62, 0, 7); x.fill();
    x.fillStyle = INK; x.beginPath(); x.arc(px, py, ew * 0.34, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(px - ew * 0.22, py - ew * 0.25, ew * 0.18, 0, 7); x.fill();
    x.fillStyle = 'rgba(40,24,16,.28)'; x.fillRect(cx - ew, ey - h, ew * 2, h * 0.45); x.restore();
    x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, ey, ew, h, 0, 0, 7); x.stroke();
    x.lineWidth = 6; x.beginPath(); x.ellipse(cx, ey, ew + 1, h + 1, 0, PI * 1.08, PI * 1.92); x.stroke(); // pálpebra de cima grossa
    if (O.fem) for (let j = 0; j < 3; j++) inkLine(x, [[cx + s * (ew * 0.55 + j * 6), ey - h * 0.8 + j * 6], [cx + s * (ew * 0.95 + j * 8), ey - h * 1.05 + j * 7]], 2.6);
    if (!kid) inkLine(x, [[cx - ew * 0.6, ey + h + 7], [cx + ew * 0.5, ey + h + 5]], 1.6, 'rgba(26,17,12,.5)'); }
  // sobrancelhas grossas em bloco: brow>0 = tensa (pontas internas descem), browUp = preocupada
  for (const s of [-1, 1]) { const cx = 128 + s * ex, by = ey - eh - 9 - up * 8, inner = brow * 13 - up * 9, outer = -brow * 4 + up * 4;
    x.fillStyle = O.browC || '#2a1a10'; x.beginPath(); x.moveTo(cx - s * 30, by + inner); x.lineTo(cx + s * 30, by + outer); x.lineTo(cx + s * 30, by + outer - 13); x.lineTo(cx - s * 30, by + inner - 16); x.closePath(); x.fill();
    x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); }
  if (hero) { inkLine(x, [[128 + 50, 64], [128 + 62, 96]], 3, '#7a3a2a'); inkLine(x, [[128 + 44, 74], [128 + 66, 80]], 2, '#7a3a2a'); }
  if (brow > 0.6) inkLine(x, [[122, ey - 34], [126, ey - 22]], 2, 'rgba(26,17,12,.55)');
  // boca
  const my = kid ? 196 : 200, m = P.mouth || 'line';
  if (O.mask && !P.maskOff) { /* respirador cobre a boca */ }
  else if (m === 'o') { x.fillStyle = '#3a1410'; x.beginPath(); x.ellipse(128, my, 18, 22, 0, 0, 7); x.fill(); x.fillStyle = '#c8564a'; x.beginPath(); x.ellipse(128, my + 10, 11, 8, 0, 0, 7); x.fill(); x.strokeStyle = INK; x.lineWidth = 3.5; x.beginPath(); x.ellipse(128, my, 18, 22, 0, 0, 7); x.stroke(); }
  else if (m === 'smile') { x.fillStyle = '#3a1410'; x.beginPath(); x.moveTo(98, my - 6); x.quadraticCurveTo(128, my + 30, 158, my - 6); x.quadraticCurveTo(128, my + 4, 98, my - 6); x.fill(); x.fillStyle = '#fbf6ea'; x.fillRect(110, my - 3, 36, 6);
    inkLine(x, [[96, my - 8], [104, my - 4]], 3); inkLine(x, [[152, my - 4], [160, my - 8]], 3); x.strokeStyle = INK; x.lineWidth = 3.5; x.beginPath(); x.moveTo(98, my - 6); x.quadraticCurveTo(128, my + 30, 158, my - 6); x.stroke(); }
  else { if (O.fem) { x.fillStyle = '#b8524a'; x.beginPath(); x.ellipse(128, my + 3, 20, 6, 0, 0, 7); x.fill(); } inkLine(x, [[106, my + 2], [118, my - 1], [140, my - 1], [152, my + 3]], 4.5); inkLine(x, [[118, my + 13], [138, my + 13]], 1.8, 'rgba(26,17,12,.45)'); }
  if (P.sweat) { const a = Math.min(1, P.sweat), yy = 88 + ((t * 40) % 60); x.fillStyle = `rgba(150,215,255,${0.95 * a})`; x.beginPath(); x.moveTo(214, yy - 16); x.quadraticCurveTo(226, yy + 4, 214, yy + 8); x.quadraticCurveTo(202, yy + 4, 214, yy - 16); x.fill(); x.strokeStyle = `rgba(26,17,12,${a})`; x.lineWidth = 2.4; x.stroke(); }
}

/* ---------- montagem do personagem ---------- */
// dimensões em metros para 1,84 m de altura (cabeça grande: ~4 cabeças)
const D = { foot: 0.13, shin: 0.3, thigh: 0.33, hipY: 0.8, pelvH: 0.2, chestH: 0.44, neck: 0.06, headW: 0.52, headH: 0.48, headD: 0.47, ua: 0.27, fa: 0.25, shX: 0.33 };
export function blocky(O = {}, h = 1.75) {
  const hero = !!O.helmet, kid = !!O.kid, st = O.hair && O.hair.style, fem = !hero && (O.fem || st === 'long' || st === 'bun' || O.hat === 'scarf'), seedK = (O.ph || 0);
  _bs = 1000 + Math.round(((O.skin && O.skin[1] || '#888').charCodeAt(3) + (O.top && O.top[1] || '#888').charCodeAt(4)) * 37) + (kid ? 7 : 0);
  const skin = (O.skin || ['#d8b48a', '#c49a6c', '#9c7650'])[1], top = hero ? '#a82428' : mute((O.top || ['', '#4e4e5e'])[1], 0.5), legsC = hero ? '#2a2430' : mute((O.legs || ['', '#363638'])[1], 0.2);
  const bootC = hero ? '#4a3020' : (O.boots || ['', '#1c1410'])[1], hairC = O.hair ? O.hair.c : '#2a1a10';
  const M = { glove: mat(T(cloth('#1a1a1c', { folds: 2 })[0]), { roughness: 0.5 }), skin: mat(skinTex(skin), { roughness: 0.7, emissive: skin, emissiveIntensity: 0.05 }), hair: mat(hairTex(hairC)), legs: mat(T(cloth(legsC, { stitch: true })[0])), boot: mat(bootTex(bootC), { roughness: 0.55 }),
    top: mat(T(cloth(top, { stitch: true })[0])), gold: mat(goldTex(), { metalness: 0.75, roughness: 0.32, color: '#fff2d0' }), red: mat(T(cloth('#a82428', { folds: 7 })[0])),
    leather: mat(T(cloth('#5a3c24', { folds: 2, stitch: true })[0]), { roughness: 0.6 }), dark: mat(T(cloth('#2a2430', { stitch: true })[0])) };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const s0 = h / 2.04; root.userData.s0 = s0;
  const R = { root, body };
  // pernas: quadril > coxa > joelho > canela > bota
  const legs = [-1, 1].map(sd => { const hip = new THREE.Group(); hip.position.set(sd * 0.11, D.hipY, 0); body.add(hip);
    const lw = 0.19, th = rb(hip, lw, D.thigh + 0.04, 0.2, fem && O.hat !== 'cap' ? M.legs : (hero ? M.dark : M.legs), 0, -D.thigh / 2, 0);
    const knee = new THREE.Group(); knee.position.set(0, -D.thigh, 0); hip.add(knee);
    rb(knee, lw - 0.02, D.shin + 0.02, 0.18, fem ? M.skin : (hero ? M.dark : M.legs), 0, -D.shin / 2, 0);
    if (hero) { rb(knee, lw + 0.01, 0.16, 0.2, M.leather, 0, -D.shin * 0.62, 0.005); } // grevas de couro
    const ft = rb(knee, 0.2, D.foot, 0.32, M.boot, 0, -D.shin - D.foot / 2 + 0.01, 0.055, 0.045); rb(ft, 0.21, 0.025, 0.33, M.leather, 0, -D.foot / 2 + 0.012, 0, 0.01);
    return { hip, knee, sd }; });
  // quadril e tronco
  const pelv = new THREE.Group(); pelv.position.y = D.hipY; body.add(pelv);
  rb(pelv, 0.42, D.pelvH, 0.26, hero ? M.dark : M.legs, 0, D.pelvH / 2 - 0.02, 0);
  const chest = new THREE.Group(); chest.position.y = D.pelvH - 0.04; pelv.add(chest);
  const wT = 0.6, wB = 0.42, frontTex = hero ? T(cuirass()) : O.front ? T(zipFront(top, O)) : T(jacketFront(top, { dress: !!O.longCoat, dress2: fem && O.hat === 'scarf', tie: !fem && !kid && (O.tie || (_bs % 3 === 0)) ? '#5a2a2a' : null, shirt: kid ? '#f2ead8' : undefined }));
  const sideM = hero ? M.gold : M.top, frontM = mat(frontTex, hero ? { metalness: 0.7, roughness: 0.35, color: '#fff2d0' } : {});
  const torso = mesh(chest, trap(wT, wB, D.chestH, 0.31, 0.27, 0.04), [sideM, sideM, sideM, sideM, frontM, hero ? M.gold : M.top], 0, D.chestH / 2, 0);
  torso.userData.inkArr = true;
  // cinto com fivela
  rb(chest, wB + 0.03, 0.06, 0.29, hero ? M.leather : mat(T(cloth('#3a2a1e', { folds: 0 })[0]), { roughness: 0.5 }), 0, 0.02, 0, 0.015); rb(chest, 0.07, 0.05, 0.02, M.gold, 0, 0.02, 0.15, 0.01);
  if (hero) { // pteruges: tiras de couro em volta do quadril
    for (let i = 0; i < 9; i++) { const a = -PI * 0.95 + i * (PI * 1.9 / 8), r = 0.225; const s = rb(pelv, 0.075, 0.2, 0.03, i % 2 ? M.leather : M.red, Math.sin(a) * r, 0.0, Math.cos(a) * r * 0.66, 0.01); s.rotation.y = a; } }
  if ((fem && !kid) || O.longCoat) { const sk = mesh(pelv, new THREE.CylinderGeometry(0.24, 0.33, O.longCoat ? 0.62 : 0.5, 8), mat(T(cloth(top, { folds: 8 })[0])), 0, O.longCoat ? -0.22 : -0.16, 0); sk.rotation.y = PI / 8; }
  // gola / lenço de pioneiro / colarinho
  if (kid) { const sc = rb(chest, 0.2, 0.12, 0.04, mat(T(cloth('#c8302a', { folds: 2 })[0])), 0, D.chestH - 0.1, 0.15, 0.01); sc.rotation.z = PI / 4; sc.scale.set(0.8, 0.8, 1); }
  // braços: ombro > braço > cotovelo > antebraço > mão com polegar
  const arms = [-1, 1].map(sd => { const sh = new THREE.Group(); sh.position.set(sd * D.shX, D.chestH - 0.08, 0); chest.add(sh);
    const uaM = hero ? M.red : M.top; rb(sh, 0.16, D.ua + 0.05, 0.17, uaM, 0, -D.ua / 2 + 0.01, 0);
    if (hero) { const pad = rb(sh, 0.22, 0.09, 0.22, M.gold, sd * 0.02, 0.03, 0, 0.03); pad.rotation.z = -sd * 0.25; rb(sh, 0.2, 0.05, 0.2, M.gold, sd * 0.03, -0.035, 0, 0.02).rotation.z = -sd * 0.35; }
    const el = new THREE.Group(); el.position.y = -D.ua; sh.add(el);
    rb(el, 0.145, D.fa + 0.03, 0.15, hero ? M.leather : (O.sleeveShort ? M.skin : M.top), 0, -D.fa / 2, 0);
    if (!hero && !O.sleeveShort) rb(el, 0.155, 0.04, 0.16, mat(T(cloth(shade(top, -0.25).replace(/rgb\((\d+),(\d+),(\d+)\)/, (_, r, g, b) => '#' + [r, g, b].map(v => (+v).toString(16).padStart(2, '0')).join('')), { folds: 0 })[0])), 0, -D.fa + 0.01, 0, 0.01);
    if (hero) for (let i = 0; i < 3; i++) rb(el, 0.155, 0.018, 0.16, M.gold, 0, -0.06 - i * 0.06, 0, 0.005);
    const hd = new THREE.Group(); hd.position.y = -D.fa - 0.02; el.add(hd);
    const HM = O.gloves ? M.glove : M.skin; rb(hd, 0.13, 0.13, 0.1, HM, 0, -0.06, 0.005, 0.035); const th = rb(hd, 0.045, 0.08, 0.05, HM, -sd * 0.065, -0.035, 0.035, 0.018); th.rotation.z = sd * 0.5;
    return { sh, el, hd, sd }; });
  // cabeça
  const neck = new THREE.Group(); neck.position.y = D.chestH; chest.add(neck); rb(neck, 0.18, 0.08, 0.18, M.skin, 0, 0.01, 0);
  const head = new THREE.Group(); head.position.y = 0.035; neck.add(head); const hk = kid ? 1.22 : 1; head.scale.setScalar(hk);
  const HH = D.headH, HW = D.headW, HD = D.headD;
  rb(head, HW, HH, HD, M.skin, 0, HH / 2, 0, 0.07);
  rb(head, 0.08, 0.1, 0.07, M.skin, 0, HH * 0.42, HD / 2 + 0.025, 0.025); // nariz
  for (const sd of [-1, 1]) rb(head, 0.05, 0.11, 0.08, M.skin, sd * (HW / 2 + 0.015), HH * 0.5, -0.01, 0.02); // orelhas
  if (!hero) rb(head, HW * 0.86, 0.035, 0.03, M.skin, 0, 0.012, HD / 2 - 0.02, 0.012); // queixo
  const [fc, fx] = cvs(256); const ftex = toTex(fc); const fmat = new THREE.MeshStandardMaterial({ map: ftex, emissiveMap: ftex, emissive: '#ffffff', emissiveIntensity: 0.16, transparent: true, alphaTest: 0.05, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.75 });
  fmat.userData.noInk = true; const fpl = new THREE.Mesh(new THREE.PlaneGeometry(HW * 0.98, HH * 0.98), fmat); fpl.position.set(0, HH / 2, HD / 2 + 0.002); fpl.renderOrder = 2; head.add(fpl);
  if (O.mask) { const mk = new THREE.Group(); head.add(mk); R.mask = mk; const mg = mat(T(cloth('#4a4e50', { folds: 1 })[0]), { roughness: 0.55 }), mg2 = mat(T(cloth('#242628', { folds: 0 })[0]), { roughness: 0.6 });
    rb(mk, HW * 0.84, HH * 0.4, 0.13, mg, 0, HH * 0.26, HD / 2 + 0.07, 0.04); rb(mk, HW * 0.9, 0.035, 0.12, mg2, 0, HH * 0.47, HD / 2 + 0.06, 0.01);
    for (const sd of [-1, 1]) { rb(mk, 0.1, 0.1, 0.1, mg2, sd * 0.15, HH * 0.18, HD / 2 + 0.16, 0.03); rb(mk, 0.03, 0.05, HD * 0.9, mg2, sd * (HW / 2 + 0.02), HH * 0.4, 0, 0.01); } }
  // cabelo / chapéu / capacete
  const hairG = new THREE.Group(); head.add(hairG);
  if (hero) { // gálea dourada com aba, protetores de bochecha e crista vermelha em blocos
    rb(hairG, HW + 0.05, HH * 0.3, HD + 0.05, M.gold, 0, HH * 0.9, -0.005, 0.07); rb(hairG, HW + 0.08, 0.045, HD + 0.08, M.gold, 0, HH * 0.76, 0, 0.02);
    rb(hairG, HW + 0.02, 0.025, 0.05, M.leather, 0, HH * 0.8, HD / 2 + 0.03, 0.01);
    for (const sd of [-1, 1]) { const cg = rb(hairG, 0.05, HH * 0.5, 0.2, M.gold, sd * (HW / 2 + 0.03), HH * 0.5, 0.08, 0.02); rb(cg, 0.02, 0.04, 0.04, M.leather, sd * 0.02, -0.04, 0.03, 0.01); }
    rb(hairG, HW + 0.06, 0.16, 0.08, M.gold, 0, HH * 0.5, -HD / 2 - 0.02, 0.03); // nuca
    const crest = new THREE.Group(); crest.position.set(0, HH * 1.02, 0); hairG.add(crest); R.crest = [];
    rb(crest, 0.06, 0.06, 0.06, M.gold, 0, 0, 0, 0.01);
    for (let i = 0; i < 13; i++) { const a = -PI * 0.45 + i * (PI * 0.9 / 12), r = 0.26; const piv = new THREE.Group(); piv.position.set(0, Math.cos(a) * r * 0.55 - 0.06, Math.sin(a) * r * 1.05); crest.add(piv);
      const b = rb(piv, 0.075, 0.15 + Math.cos(a) * 0.06, 0.06, i % 2 ? M.red : mat(T(cloth('#c03030', { folds: 3 })[0])), 0, 0.06, 0, 0.02); piv.rotation.x = a * 0.8; R.crest.push(piv); } }
  else if (O.hat === 'scarf') { const scM = mat(T(cloth(mute(O.hatC || '#a84a4a', 0.15), { folds: 6 })[0]));
    rb(hairG, HW + 0.06, HH * 0.34, HD + 0.06, scM, 0, HH * 0.88, -0.01, 0.08); rb(hairG, HW + 0.08, HH * 0.85, 0.12, scM, 0, HH * 0.5, -HD / 2 - 0.02, 0.05);
    for (const sd of [-1, 1]) { rb(hairG, 0.07, HH * 0.8, HD * 0.75, scM, sd * (HW / 2 + 0.03), HH * 0.52, -0.04, 0.03); }
    const kn = rb(hairG, 0.1, 0.08, 0.07, scM, 0.0, 0.0, HD / 2 - 0.06, 0.03); kn.rotation.z = 0.6; const tl = rb(hairG, 0.06, 0.14, 0.04, scM, 0.05, -0.08, HD / 2 - 0.06, 0.02); tl.rotation.z = 0.3; }
  else { // cabelo em mechas de bloco
    rb(hairG, HW + 0.03, 0.12, HD + 0.03, M.hair, 0, HH - 0.02, -0.005, 0.05); rb(hairG, HW + 0.03, HH * 0.6, 0.1, M.hair, 0, HH * 0.62, -HD / 2 + 0.02, 0.04);
    for (const sd of [-1, 1]) rb(hairG, 0.06, HH * 0.36, HD * 0.7, M.hair, sd * (HW / 2 + 0.01), HH * 0.74, -0.08, 0.02);
    const fr = st === 'curly' ? 5 : 3; for (let i = 0; i < fr; i++) { const w = HW / fr; const b = rb(hairG, w * 1.05, 0.08 + (i % 2) * 0.03, 0.08, M.hair, -HW / 2 + w * (i + 0.5), HH - 0.06 - (i % 2) * 0.02, HD / 2 - 0.02, 0.025); b.rotation.z = (i - (fr - 1) / 2) * 0.08; }
    if (st === 'long') { rb(hairG, HW + 0.05, HH * 1.05, 0.12, M.hair, 0, HH * 0.3, -HD / 2 - 0.01, 0.05); for (const sd of [-1, 1]) rb(hairG, 0.08, HH * 0.95, HD * 0.55, M.hair, sd * (HW / 2 + 0.03), HH * 0.42, -0.02, 0.03); }
    if (st === 'bun') rb(hairG, 0.18, 0.15, 0.15, M.hair, 0, HH + 0.06, -0.1, 0.06);
    if (st === 'curly') for (let i = 0; i < 6; i++) rb(hairG, 0.12, 0.1, 0.12, M.hair, (i % 3 - 1) * 0.18, HH + 0.02, -0.12 + Math.floor(i / 3) * 0.16, 0.05);
    if (O.hat === 'hard' || O.hat === 'fire') { const hm = mat(T(cloth(O.hatC || '#e0b030', { folds: 1, stitch: true })[0]), { roughness: 0.4 });
      rb(hairG, HW + 0.07, 0.17, HD + 0.08, hm, 0, HH + 0.0, -0.005, 0.07); rb(hairG, HW + 0.05, 0.03, HD + 0.16, hm, 0, HH - 0.075, 0.035, 0.012); rb(hairG, 0.06, 0.05, HD, hm, 0, HH + 0.11, 0, 0.02);
      if (O.hat === 'fire') rb(hairG, HW + 0.06, 0.2, 0.05, hm, 0, HH * 0.55, -HD / 2 - 0.045, 0.02); }
    else if (O.hat === 'cap' || (!O.noCap && !fem && !kid && _bs % 4 === 1)) { const cM = mat(T(cloth(mute(O.hatC || '#3a3a44', 0.2), { folds: 3, stitch: true })[0]));
      rb(hairG, HW + 0.07, 0.11, HD + 0.09, cM, 0, HH + 0.02, 0.0, 0.04); rb(hairG, HW * 0.7, 0.025, 0.14, cM, 0, HH - 0.03, HD / 2 + 0.06, 0.01); } }
  // capa do herói em 4 placas articuladas
  if (O.cape) { R.cape = []; let par = chest; const cw = 0.62, sl = 0.24, cM = M.red;
    for (let i = 0; i < 4; i++) { const piv = new THREE.Group(); piv.position.set(0, i ? -sl : D.chestH - 0.02, i ? 0 : -0.17); par.add(piv);
      rb(piv, cw + i * 0.04, sl + 0.02, 0.035, cM, 0, -sl / 2, 0, 0.012); R.cape.push(piv); par = piv; }
    rb(chest, 0.66, 0.06, 0.08, M.gold, 0, D.chestH - 0.02, -0.12, 0.02); }
  if (hero) { const fl = new THREE.PointLight('#ffd8b0', 3.2, 3.2, 2); fl.position.set(0.5, 1.75, 1.3); root.add(fl); R.fill = fl; } // luz de preenchimento no rosto do herói
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  root.scale.setScalar(s0);
  Object.assign(R, { legs, arms, pelv, chest, neck, head, fx, ftex, fpl, hk, kid, hero, fem, M });
  return R;
}

/* ---------- pose a partir de P (mesma interface do kit 2D) ---------- */
const _v = new THREE.Vector3(), _u = new THREE.Vector3(), _p = new THREE.Vector3(), _f = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
function ik(arm, tx, ty, tz) { const L1 = D.ua, L2 = D.fa + 0.08; _v.set(tx, ty, tz); let d = _v.length(); d = Math.min(Math.max(d, 0.12), L1 + L2 - 0.002); _v.setLength(d);
  const a1 = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))); const tn = _v.clone().normalize();
  _p.set(arm.sd * 0.5, -0.4, -1).normalize(); _p.addScaledVector(tn, -_p.dot(tn)); if (_p.lengthSq() < 1e-4) _p.set(0, 0, -1); _p.normalize();
  _u.copy(tn).multiplyScalar(Math.cos(a1)).addScaledVector(_p, Math.sin(a1)).normalize();
  _q1.setFromUnitVectors(DOWN, _u); arm.sh.quaternion.copy(_q1);
  _f.copy(_v).addScaledVector(_u, -L1).normalize(); _q2.setFromUnitVectors(DOWN, _f); arm.el.quaternion.copy(_q1.clone().invert().multiply(_q2)); }
export function poseBlocky(R, P = {}, t = 0, O = {}) {
  const k = 1.2, back = !!P.back, brth = Math.sin(t * 2.4 + (O.ph || 0)) * 0.006, walk = !!P.fL, drop = (P.drop || 0);
  R.body.position.y = -drop * 0.0018 + (walk ? 0 : brth * 0.4); R.body.rotation.set(0, 0, P.lean || 0); const sq = P.sq || 0; R.body.scale.set(1 - sq * 0.4, 1 + sq, 1 - sq * 0.4);
  R.chest.rotation.set(walk ? 0.05 : brth * 0.5, (P.turn || 0) * 0.25, 0); R.chest.scale.set(1 + brth, 1 + brth * 0.6, 1 + brth);
  const [lx, ly] = P.look || [0, 0]; R.neck.rotation.set(-ly * 0.18 - (P.up || 0) * 0.08, lx * 0.32 * (back ? -1 : 1) + (P.turn || 0) * 0.2, P.tilt || 0);
  // pernas
  if (walk) { const s = P.fL[0] / 22, ll = P.fL[1] / 22, lr = P.fR[1] / 22; for (const L of R.legs) { const sd = L.sd, sw = sd < 0 ? s : -s, lift = sd < 0 ? ll : lr; L.hip.rotation.set(-sw * 0.55 - lift * 0.25, 0, 0); L.knee.rotation.set(lift * 1.0 + 0.05, 0, 0); } }
  else for (const L of R.legs) { const f = L.sd < 0 ? P.fL : P.fR; L.hip.rotation.set(0, 0, L.sd * 0.04 + (f ? -f[0] * 0.004 : 0)); L.knee.rotation.set(f ? f[1] * 0.02 : 0.02, 0, 0); }
  // braços
  const s = walk ? P.fL[0] / 22 : 0;
  for (const A of R.arms) { const sd = A.sd, key = (back ? -sd : sd) > 0 ? 'hR' : 'hL', h = P[key];
    if (walk) { A.sh.rotation.set((sd < 0 ? s : -s) * 0.6, 0, sd * 0.08); A.el.rotation.set(-0.35, 0, 0); continue; }
    if (h) { const kk = (D.ua + D.fa + 0.08) / 200, hx = h[0] * (back ? -1 : 1); let ox = (hx - (back ? -1 : 1) * 0 - sd * 80) * kk, oy = -(h[1] * k + 412) * kk;
      ox = Math.abs(hx) < 40 ? ox * 0.6 : ox; const oz = 0.1 + 0.28 * Math.min(1, Math.max(0, (oy + 0.32) / 0.4)) + (Math.abs(hx) < 70 ? 0.12 : 0);
      if (sd * ox < -0.05) { /* cruza a frente do corpo */ } ik(A, ox, oy, oz); }
    else ik(A, sd * 0.07, -(D.ua + D.fa + 0.08) * 0.96, 0.04 + brth); }
  // capa e crista com atraso
  if (R.cape) { const c = P.cape || 0; R.cape.forEach((p, i) => { p.rotation.x = (i ? 0.06 : 0.14 + (walk ? 0.25 : 0)) + c * 0.12 * Math.sin(t * 3.1 - i * 0.7) + (walk ? Math.abs(s) * 0.06 : 0); }); }
  if (R.crest) R.crest.forEach((p, i) => { p.rotation.z = Math.sin(t * 4 - i * 0.5) * 0.04 * (1 + (P.cape || 0)); });
  // rosto
  drawFace(R.fx, P, t, { ...O, stubble: O.stubble ?? (!R.kid && !R.fem), kid: R.kid, fem: R.fem }, 1); R.ftex.needsUpdate = true;
  R.head.visible = true; R.fpl.visible = !back; if (R.mask) R.mask.visible = !P.maskOff;
}
