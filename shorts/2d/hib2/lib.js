// Visual híbrido v2: texturas limpas com relevo, móveis arredondados, luz quente, desfoque forte (nível do vídeo de referência).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { blocky, poseBlocky } from './blocky.js';
export { THREE };

export const Wd = 720, Ht = 1280;
export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(Wd, Ht);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
document.getElementById('stage').prepend(renderer.domElement);
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(38, Wd / Ht, 0.05, 800);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;

let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const reseed = (s) => { seed = s; };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; };
export const lerp = (a, b, k) => a + (b - a) * k;
export const lerpV = (a, b, k) => V(...a).lerp(V(...b), k);
export function cv(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function tex(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
function soften(x, w, h, n, a, r0 = 20, r1 = 120) { for (let i = 0; i < n; i++) { const px = rnd() * w, py = rnd() * h, r = r0 + rnd() * (r1 - r0), g = x.createRadialGradient(px, py, 0, px, py, r), d = rnd() < 0.5; g.addColorStop(0, d ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); } }
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }

/* ---------- texturas limpas (cor + relevo) ---------- */
export function brick({ hue = 28, sat = 42, lit = 58, vary = 6, mortar = '#e2d6c2', bw = 128, bh = 44, m = 7, size = 1024 } = {}) {
  const [c, x] = cv(size), [b, y] = cv(size); x.fillStyle = mortar; x.fillRect(0, 0, size, size); y.fillStyle = '#3a3a3a'; y.fillRect(0, 0, size, size);
  for (let r = 0; r * bh < size; r++) for (let k = -1; k * bw < size + bw; k++) { const X = k * bw + (r % 2) * bw / 2 + m / 2, Y = r * bh + m / 2, w = bw - m, h = bh - m;
    const L = lit + (rnd() - 0.5) * vary * 2, H = hue + (rnd() - 0.5) * 6, g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, hsl(H, sat, L + 4)); g.addColorStop(1, hsl(H, sat, L - 4));
    rr(x, X, Y, w, h, 5); x.fillStyle = g; x.fill();
    for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.05 + rnd() * 0.06})`; x.beginPath(); x.arc(X + rnd() * w, Y + rnd() * h, 1 + rnd() * 2.5, 0, 7); x.fill(); }
    const gy = y.createLinearGradient(0, Y, 0, Y + h); gy.addColorStop(0, '#d8d8d8'); gy.addColorStop(0.5, '#c4c4c4'); gy.addColorStop(1, '#a8a8a8'); rr(y, X, Y, w, h, 6); y.fillStyle = gy; y.fill(); }
  return { map: tex(c), bump: tex(b, 1, 1, false) };
}
export function planks({ hue = 28, sat = 40, lit = 42, ph = 128, size = 1024, gap = 4 } = {}) {
  const [c, x] = cv(size), [b, y] = cv(size); y.fillStyle = '#c8c8c8'; y.fillRect(0, 0, size, size);
  for (let r = 0; r * ph < size; r++) { const Y = r * ph, L = lit + (rnd() - 0.5) * 8; x.fillStyle = hsl(hue + (rnd() - 0.5) * 4, sat, L); x.fillRect(0, Y, size, ph);
    for (let i = 0; i < 26; i++) { const yy = Y + rnd() * ph, a = 0.04 + rnd() * 0.07, f = 0.004 + rnd() * 0.01, am = 2 + rnd() * 5; x.strokeStyle = `rgba(${rnd() < 0.6 ? '60,30,10' : '255,230,200'},${a})`; x.lineWidth = 1 + rnd() * 2.2; x.beginPath(); for (let px = 0; px <= size; px += 16) x.lineTo(px, yy + Math.sin(px * f + i) * am); x.stroke(); }
    if (rnd() < 0.5) { const kx = rnd() * size, ky = Y + ph * (0.3 + rnd() * 0.4); for (let j = 4; j > 0; j--) { x.strokeStyle = `rgba(70,35,12,${0.1})`; x.lineWidth = 2; x.beginPath(); x.ellipse(kx, ky, j * 9, j * 3.5, 0, 0, 7); x.stroke(); } }
    x.fillStyle = 'rgba(30,14,4,.55)'; x.fillRect(0, Y, size, gap); y.fillStyle = '#202020'; y.fillRect(0, Y, size, gap);
    const ends = [rnd() * size, rnd() * size]; for (const e of ends) { x.fillRect(e, Y, gap, ph); y.fillRect(e, Y, gap, ph); } }
  return { map: tex(c), bump: tex(b, 1, 1, false) };
}
export function tiles({ base = [42, 38, 80], vary = 4, grout = '#a89c88', n = 8, size = 1024, g = 6, checker = null } = {}) {
  const [c, x] = cv(size), [b, y] = cv(size); x.fillStyle = grout; x.fillRect(0, 0, size, size); y.fillStyle = '#303030'; y.fillRect(0, 0, size, size); const s = size / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [H, S, L0] = checker && (i + j) % 2 ? checker : base, L = L0 + (rnd() - 0.5) * vary * 2, X = i * s + g / 2, Y = j * s + g / 2, w = s - g;
    const gr = x.createLinearGradient(X, Y, X + w, Y + w); gr.addColorStop(0, hsl(H, S, L + 3)); gr.addColorStop(1, hsl(H, S, L - 3)); rr(x, X, Y, w, w, 4); x.fillStyle = gr; x.fill();
    y.fillStyle = '#cfcfcf'; rr(y, X, Y, w, w, 6); y.fill(); }
  return { map: tex(c), bump: tex(b, 1, 1, false) };
}
export function plaster({ color = '#d8cdb8', size = 512, stripes = null } = {}) {
  const [c, x] = cv(size); x.fillStyle = color; x.fillRect(0, 0, size, size); soften(x, size, size, 60, 0.035, 30, 140);
  if (stripes) { for (let i = 0; i < size; i += stripes[0]) { x.fillStyle = stripes[1]; x.fillRect(i, 0, stripes[0] / 2, size); } for (let j = 0; j < size; j += 64) for (let i = 0; i < size; i += stripes[0]) { x.fillStyle = stripes[2]; x.beginPath(); x.arc(i + stripes[0] * 0.75, j + 32, 5, 0, 7); x.fill(); } }
  return { map: tex(c) };
}
export function fabric({ color = '#3a2e28', size = 256 } = {}) { const [c, x] = cv(size); x.fillStyle = color; x.fillRect(0, 0, size, size);
  for (let i = 0; i < size; i += 16) { x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(i, 0, 6, size); x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(0, i, size, 6); } return { map: tex(c) }; }
export function stone({ color = [40, 12, 62], size = 1024, n = 6 } = {}) { // pedras grandes com junta (calçada / base)
  const [c, x] = cv(size), [b, y] = cv(size); x.fillStyle = '#8a8478'; x.fillRect(0, 0, size, size); y.fillStyle = '#303030'; y.fillRect(0, 0, size, size); const s = size / n;
  for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) { const X = i * s + (j % 2) * s / 2 + 4, Y = j * s + 4, w = s - 8, L = color[2] + (rnd() - 0.5) * 8; rr(x, X, Y, w, w, 10); x.fillStyle = hsl(color[0], color[1], L); x.fill(); rr(y, X, Y, w, w, 14); y.fillStyle = '#c8c8c8'; y.fill(); }
  soften(x, size, size, 80, 0.04, 20, 90); return { map: tex(c), bump: tex(b, 1, 1, false) };
}

/* ---------- materiais e peças ---------- */
export const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
export function texMat(T, rx, ry, o = {}) { const map = T.map.clone(); map.needsUpdate = true; map.repeat.set(rx, ry); const p = { map, ...o };
  if (T.bump) { const bm = T.bump.clone(); bm.needsUpdate = true; bm.repeat.set(rx, ry); p.bumpMap = bm; p.bumpScale = o.bumpScale ?? 2.5; } delete p.bumpScale; if (T.bump) p.bumpScale = o.bumpScale ?? 2.5; return M(p); }
export function put(parent, m, x, y, z, ry = 0) { m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
export const rbox = (parent, w, h, d, mat, x, y, z, r = 0.04, ry = 0) => put(parent, new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat), x, y, z, ry);
export const box = (parent, w, h, d, mat, x, y, z, ry = 0) => put(parent, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z, ry);
export const cyl = (parent, rt, rb, h, mat, x, y, z, seg = 24) => put(parent, new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), x, y, z);
export function plane(parent, w, h, mat, x, y, z, rx = 0, ry = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; parent.add(m); return m; }
// cortina com dobras
export function curtain(parent, w, h, color, x, y, z, ry = 0, folds = 7) { const g = new THREE.PlaneGeometry(w, h, 48, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = (p.getX(i) / w + 0.5); p.setZ(i, Math.sin(u * Math.PI * 2 * folds) * 0.06 + Math.sin(u * 9.1) * 0.02); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, M({ color, roughness: 0.95, side: THREE.DoubleSide, map: fabric({ color }).map })); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
// janela com moldura chanfrada, peitoril e vidro (com ou sem paisagem atrás)
export function windowFrame(parent, w, h, x, y, z, { frame = '#efe6d4', glass = null, cross = true, ry = 0, depth = 0.18 } = {}) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const fm = M({ color: frame, roughness: 0.6 }), t = 0.09;
  rbox(g, w + 2 * t, t, depth, fm, 0, h / 2 + t / 2, 0, 0.02); rbox(g, w + 2 * t, t, depth, fm, 0, -h / 2 - t / 2, 0, 0.02); rbox(g, t, h, depth, fm, -w / 2 - t / 2, 0, 0, 0.02); rbox(g, t, h, depth, fm, w / 2 + t / 2, 0, 0, 0.02);
  rbox(g, w + 0.4, 0.07, depth + 0.16, fm, 0, -h / 2 - t - 0.035, 0.08, 0.02);
  if (cross) { rbox(g, 0.05, h, 0.06, fm, 0, 0, 0, 0.01); rbox(g, w, 0.05, 0.06, fm, 0, h * 0.18, 0, 0.01); }
  if (glass) { const gl = plane(g, w, h, new THREE.MeshPhysicalMaterial({ color: glass, roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: 0.07, envMapIntensity: 1.0 }), 0, 0, -0.02); gl.castShadow = false; }
  return g; }
// árvore arredondada (copa em esferas suaves)
export function tree(parent, x, z, s = 1, leaf = '#6f9a4a') { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  if (window.COMIC) { cyl(g, 0.12, 0.22, 2.4, M({ map: barkTex(), roughness: 1 }), 0, 1.2, 0, 10); const lm = M({ color: leaf, map: leafTex(), bumpMap: leafTex(), bumpScale: 3, roughness: 0.95 });
    const L = [[0, 3.1, 0, 1.15], [0.8, 2.75, 0.3, 0.85], [-0.75, 2.85, -0.2, 0.9], [0.2, 3.75, -0.3, 0.8], [-0.35, 2.55, 0.75, 0.75], [0.55, 3.4, 0.6, 0.7], [-0.6, 3.5, 0.3, 0.65], [0.1, 2.5, -0.8, 0.7], [1.1, 3.2, -0.4, 0.55], [-1.1, 3.0, 0.5, 0.55]];
    L.forEach(([dx, dy, dz, r], i) => { const m = put(g, new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), lm), dx, dy, dz); m.rotation.set(i * 1.7 + x, i * 2.3 + z, 0); });
    for (const [a, l] of [[0.7, 0.9], [-0.8, 0.8], [2.4, 0.7]]) { const br = cyl(g, 0.04, 0.08, l, M({ map: barkTex(), roughness: 1 }), Math.cos(a) * 0.25, 2.3, Math.sin(a) * 0.25, 6); br.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); }
    return g; }
  cyl(g, 0.12, 0.2, 2.4, M({ color: '#6a4a32' }), 0, 1.2, 0, 10); const lm = M({ color: leaf, roughness: 0.9 });
  for (const [dx, dy, dz, r] of [[0, 3.1, 0, 1.25], [0.75, 2.7, 0.3, 0.9], [-0.7, 2.8, -0.2, 0.95], [0.2, 3.7, -0.3, 0.85], [-0.3, 2.6, 0.7, 0.8]]) put(g, new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), lm), dx, dy, dz);
  return g; }
// folhagem em tufos com sombra e traço (HQ) e casca com riscos
let _leaf = null, _bark = null;
let _ls = 4242; const lr = () => (_ls = (_ls * 16807) % 2147483647) / 2147483647;
function leafTex() { if (_leaf) return _leaf; const [c, x] = cv(512); x.fillStyle = '#c8d8a8'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { const px = lr() * 512, py = lr() * 512, r = 6 + lr() * 14, d = lr(); x.fillStyle = d < 0.35 ? 'rgba(40,60,20,.55)' : d < 0.7 ? 'rgba(120,150,70,.6)' : 'rgba(235,245,200,.55)'; x.beginPath(); x.ellipse(px, py, r, r * 0.6, lr() * 3, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(20,30,10,.6)'; x.lineWidth = 2; for (let i = 0; i < 220; i++) { const px = lr() * 512, py = lr() * 512, r = 8 + lr() * 10; x.beginPath(); x.arc(px, py, r, 0.3, 2.4); x.stroke(); }
  return (_leaf = tex(c, 2, 2)); }
function barkTex() { if (_bark) return _bark; const [c, x] = cv(128, 256); x.fillStyle = '#5a4030'; x.fillRect(0, 0, 128, 256); for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(${lr() < 0.5 ? '20,12,8' : '140,110,80'},.6)`; x.lineWidth = 1 + lr() * 3; const px = lr() * 128; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + (lr() - 0.5) * 20, 80, px + (lr() - 0.5) * 20, 170, px, 256); x.stroke(); } return (_bark = tex(c, 1, 2)); }

/* ---------- personagens 2D em cartaz (alta resolução, sombreamento suave, contorno de luz) ---------- */
export const people = [];
const CH = () => window.COMIC ? 440 : 400; // traço HQ: canvas mais alto para caber a crista
export function cutout(O, h = 1.75, res = 2) { if (window.BLOCKY) { const R = blocky(O, h); scene.add(R.root); R.root.visible = false; const p = { m: R.root, R, O, P: {}, blk: true, res }; people.push(p); return p; }
  const ch = CH(), [c, x] = cv(256 * res, ch * res), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 256 / 400 * 1.12, h * 1.12 * ch / 400), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
  m.geometry.translate(0, ch === 400 ? h * 0.56 - 0.04 : h * 1.12 * ch / 400 * (0.5 - 8 / ch), 0); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.4 });
  scene.add(m); const p = { m, x, t, O, P: {}, res, key: [-1, 0.25], keyC: 'rgba(255,226,180,', rimC: 'rgba(150,200,255,', rim: 0.35, shade: 0.22, tint: null }; people.push(p); m.visible = false; return p; }
const xrayM = new THREE.MeshBasicMaterial({ color: '#4a9cff', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
function drawBlocky(p, t) { const P = p.P, R = p.R; if (P.yaw != null) p.m.rotation.y = P.yaw; else p.m.rotation.y += (P.back ? Math.PI : 0) + (P.turn || 0) * 0.8 * (P.back ? -1 : 1); poseBlocky(R, P, t, p.O);
  const want = p.tint ? 'x' : 'n'; if (R.mode !== want) { R.root.traverse(o => { if (!o.isMesh) return; if (want === 'x') { o.userData.m0 = o.material; o.material = o === R.fpl ? o.material : xrayM; } else if (o.userData.m0) o.material = o.userData.m0; }); R.mode = want; } }
export function drawPerson(p, t) { if (p.blk) return drawBlocky(p, t); const x = p.x, W = 256, H = x.canvas.height / p.res; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, x.canvas.width, x.canvas.height); x.setTransform(p.res, 0, 0, p.res, 0, 0);
  (window.COMIC ? figureComic : figure)(x, 128, H - 8, 0.62, { ...p.P, noShadow: true }, t, p.O); x.globalCompositeOperation = 'source-atop';
  const [kx] = p.key, a = kx < 0 ? 0 : W, bb = kx < 0 ? W : 0;
  let g = x.createLinearGradient(a, 0, bb, 0); g.addColorStop(0, p.keyC + '0.22)'); g.addColorStop(0.45, p.keyC + '0)'); g.addColorStop(0.62, 'rgba(20,24,40,0)'); g.addColorStop(1, `rgba(20,24,40,${p.shade})`); x.fillStyle = g; x.fillRect(0, 0, W, H);
  g = x.createLinearGradient(bb, 0, a, 0); g.addColorStop(0, p.rimC + p.rim + ')'); g.addColorStop(0.08, p.rimC + '0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,240,215,.06)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,16,30,.22)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (p.tint) { x.fillStyle = p.tint; x.fillRect(0, 0, W, H); }
  x.globalCompositeOperation = 'source-over'; p.t.needsUpdate = true; }
export function face(p) { p.m.rotation.y = Math.atan2(camera.position.x - p.m.position.x, camera.position.z - p.m.position.z); }

/* ---------- poeira em suspensão (brilha na luz) ---------- */
export const glowTex = (() => { const [c, x] = cv(128); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c); })();
export function motes(parent, n, box3, color = '#fff2d8', size = 0.03, op = 0.8) { const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) base.push([box3[0] + rnd() * box3[3], box3[1] + rnd() * box3[4], box3[2] + rnd() * box3[5], rnd() * 6]);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, color, size, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); parent.add(pts);
  return { pts, update(t) { for (let i = 0; i < n; i++) { const [x, y, z, ph] = base[i]; pos[i * 3] = x + Math.sin(t * 0.3 + ph) * 0.15; pos[i * 3 + 1] = y + Math.sin(t * 0.21 + ph * 2) * 0.12; pos[i * 3 + 2] = z + Math.cos(t * 0.25 + ph) * 0.15; } g.attributes.position.needsUpdate = true; } }; }
// cone de luz volumétrico suave (raio de janela)
export function shaft(parent, from, to, r0, r1, color = '#ffe4b8', op = 0.08) { const len = from.distanceTo(to), g = new THREE.CylinderGeometry(r0, r1, len, 24, 1, true); g.translate(0, -len / 2, 0);
  const [c, x] = cv(4, 128); const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 128);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, map: tex(c, 1, 1, false), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.position.copy(from); m.quaternion.setFromUnitVectors(V(0, -1, 0), to.clone().sub(from).normalize()); parent.add(m); return m; }

/* ---------- pós: desfoque, brilho, gradação suave ---------- */
export const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
export const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.01, maxblur: 0.016 }); composer.addPass(bokeh);
export const bloom = new UnrealBloomPass(new THREE.Vector2(Wd / 2, Ht / 2), 0.45, 0.6, 0.82); composer.addPass(bloom);
composer.addPass(new OutputPass());
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
export const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, dip: { value: 0 }, bw: { value: 0 }, bwAll: { value: 0 }, vig: { value: 0.45 }, warm: { value: 1 }, lift: { value: 0.03 } }, vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t, dip, bw, bwAll, vig, warm, lift; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + t * 3.0) * 43758.5453); }
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299,0.587,0.114));
      vec3 w = mix(c * vec3(0.9, 0.97, 1.06), c * vec3(1.07, 1.0, 0.9), smoothstep(0.1, 0.75, l)); c = mix(c, w, warm); c = c * (1.0 - lift) + lift * vec3(0.16, 0.12, 0.14);
      float red = smoothstep(0.1, 0.32, c.r - max(c.g, c.b)); c = mix(c, vec3(l), bw * (1.0 - red * (1.0 - bwAll)));
      float v = smoothstep(1.0, 0.3, length((vUv - 0.5) * vec2(1.0, 1.2))); c *= mix(1.0 - vig, 1.0, v); c += (h(vUv * 700.0) - 0.5) * 0.012; c *= 1.0 - dip;
      gl_FragColor = vec4(c, 1.0); }` });
composer.addPass(grade);
/* ---------- traço HQ sobre o 3D (window.COMIC): contorno de nanquim por profundidade e normal, hachura nas sombras, papel ---------- */
const nrmRT = new THREE.WebGLRenderTarget(Wd, Ht); nrmRT.depthTexture = new THREE.DepthTexture(Wd, Ht); nrmRT.depthTexture.type = THREE.UnsignedIntType;
const NV = `varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vec4 p = vec4(position, 1.0); vec3 n = normal;
  #ifdef USE_INSTANCING
  p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  vN = normalize(normalMatrix * n); gl_Position = projectionMatrix * modelViewMatrix * p; }`;
const nrmMat = new THREE.ShaderMaterial({ uniforms: { map: { value: null }, useMap: { value: 0 } }, vertexShader: NV, side: THREE.DoubleSide,
  fragmentShader: `uniform sampler2D map; uniform float useMap; varying vec3 vN; varying vec2 vUv; void main(){ if (useMap > 0.5 && texture2D(map, vUv).a < 0.4) discard; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); }` });
const nrmCache = new Map();
function renderNormals() { const hid = [], sw = [];
  scene.traverse(o => { if (!o.visible) return; if (o.isPoints || o.isSprite || o.isLine) { o.visible = false; hid.push(o); return; } if (!o.isMesh) return;
    const m = o.material; if (Array.isArray(m)) { if (m.some(x => x.blending === THREE.AdditiveBlending || (x.transparent && !x.alphaTest))) { o.visible = false; hid.push(o); return; } sw.push([o, m]); o.material = nrmMat; return; }
    if (m.blending === THREE.AdditiveBlending || (m.transparent && !m.alphaTest) || m.depthWrite === false || m.userData.noInk) { o.visible = false; hid.push(o); return; }
    let nm = nrmMat; if (m.map && m.alphaTest > 0) { nm = nrmCache.get(m); if (!nm) { nm = nrmMat.clone(); nm.uniforms.map.value = m.map; nm.uniforms.useMap.value = 1; nrmCache.set(m, nm); } }
    sw.push([o, m]); o.material = nm; });
  const bg = scene.background, fog = scene.fog, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); scene.background = null; scene.fog = null;
  renderer.setRenderTarget(nrmRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.setClearColor(cc, ca);
  scene.background = bg; scene.fog = fog; for (const o of hid) o.visible = true; for (const [o, m] of sw) o.material = m; }
export const ink = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tN: { value: nrmRT.texture }, tD: { value: nrmRT.depthTexture }, res: { value: new THREE.Vector2(Wd, Ht) }, near: { value: 0.05 }, far: { value: 600 },
    fogN: { value: 1e4 }, fogF: { value: 2e4 }, amt: { value: 1 }, hatch: { value: 1 }, thick: { value: 1.1 } }, vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse, tN, tD; uniform vec2 res; uniform float near, far, fogN, fogF, amt, hatch, thick; varying vec2 vUv;
    float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * near * far) / (far + near - z * (far - near)); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = fract(sin(dot(i, vec2(127.1,311.7))) * 43758.5), b = fract(sin(dot(i + vec2(1,0), vec2(127.1,311.7))) * 43758.5), c = fract(sin(dot(i + vec2(0,1), vec2(127.1,311.7))) * 43758.5), d = fract(sin(dot(i + vec2(1,1), vec2(127.1,311.7))) * 43758.5); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
    void main(){ vec4 col = texture2D(tDiffuse, vUv); vec4 N0 = texture2D(tN, vUv); float d0 = lin(texture2D(tD, vUv).r); vec3 n0 = N0.rgb * 2.0 - 1.0;
      vec2 px = thick / res; float ed = 0.0, en = 0.0, ea = 0.0;
      for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; vec2 o = vec2(cos(a), sin(a)) * px; vec4 N = texture2D(tN, vUv + o); float d = lin(texture2D(tD, vUv + o).r);
        ed = max(ed, (d - d0) / max(min(d, d0), 0.2)); en = max(en, 1.0 - dot(n0, N.rgb * 2.0 - 1.0)); ea = max(ea, abs(N.a - N0.a)); }
      float edge = max(smoothstep(0.035, 0.09, ed), smoothstep(0.3, 0.7, en) * N0.a); edge = max(edge, ea * step(N0.a, 0.5) * 0.0 + ea * N0.a);
      float fogK = smoothstep(fogN, fogF, d0); edge *= (1.0 - fogK * 0.9) * mix(1.0, 0.55, smoothstep(40.0, 260.0, d0));
      float L = dot(col.rgb, vec3(0.299, 0.587, 0.114)); vec2 sp = gl_FragCoord.xy;
      float h1 = 1.0 - smoothstep(0.35, 1.1, abs(mod(sp.x + sp.y, 5.0) - 2.5)), h2 = 1.0 - smoothstep(0.35, 1.1, abs(mod(sp.x - sp.y, 6.0) - 3.0));
      float sh = (h1 * smoothstep(0.16, 0.035, L) * 0.45 + h2 * smoothstep(0.05, 0.008, L) * 0.4) * N0.a * (1.0 - fogK) * hatch;
      float paper = 0.94 + 0.1 * n2(sp / 90.0) + 0.04 * n2(sp / 18.0);
      vec3 c = col.rgb * (1.0 - sh) * mix(1.0, paper, N0.a * 0.9);
      c = mix(c, vec3(0.014, 0.008, 0.006), clamp(edge, 0.0, 1.0) * 0.9 * amt);
      gl_FragColor = vec4(c, col.a); }` });
ink.uniforms.tN.value = nrmRT.texture; ink.uniforms.tD.value = nrmRT.depthTexture; window.INK = ink; window.COMPOSER = composer; if (window.COMIC) { composer.insertPass(ink, 1); const R0 = composer.render.bind(composer);
  composer.render = (...a) => { ink.uniforms.near.value = camera.near; ink.uniforms.far.value = camera.far; const f = scene.fog; ink.uniforms.fogN.value = f ? f.near : 1e4; ink.uniforms.fogF.value = f ? f.far : 2e4; if (ink.enabled) renderNormals(); R0(...a); }; }
export function project(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * Wd, (1 - p.y) / 2 * Ht]; }
