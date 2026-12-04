// Biblioteca do visual híbrido (cenário 3D com textura + personagens 2D do kit em cartazes). Usada por sets.js e main.js.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export { THREE };

export const Wd = 720, Ht = 1280;
export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(Wd, Ht);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
document.getElementById('stage').prepend(renderer.domElement);
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(38, Wd / Ht, 0.1, 600);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3;

/* ---------- utilitários ---------- */
let seed = 11; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const ease3 = (k) => { k = Math.min(1, Math.max(0, k)); return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lerpV = (a, b, k) => a.clone().lerp(b, k);
export function cv(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function grit(x, w, h, n, a) { for (let i = 0; i < n; i++) { const v = rnd(); x.fillStyle = v < 0.5 ? `rgba(0,0,0,${a * v})` : `rgba(255,255,255,${a * (v - 0.5)})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }
export function mkTex(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
export const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, ...o });
export const basic = (o) => new THREE.MeshBasicMaterial(o);

/* ---------- texturas ---------- */
export const TX = {};
{ const [c, x] = cv(512); x.fillStyle = '#8a8274'; x.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 150 + rnd() * 40 | 0; x.fillStyle = `rgb(${v},${v - 8},${v - 22})`; x.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(i * 128 + 3, j * 128 + 3, 122, 6); x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(i * 128 + 3, j * 128 + 119, 122, 6); }
  grit(x, 512, 512, 9000, 0.35); for (let k = 0; k < 18; k++) { x.strokeStyle = 'rgba(40,30,20,.25)'; x.lineWidth = 1; x.beginPath(); let px = rnd() * 512, py = rnd() * 512; x.moveTo(px, py); for (let s = 0; s < 5; s++) { px += (rnd() - 0.5) * 30; py += (rnd() - 0.5) * 30; x.lineTo(px, py); } x.stroke(); }
  TX.tiles = mkTex(c, 30, 30); }
{ const [c, x] = cv(256); x.fillStyle = '#4a4c4a'; x.fillRect(0, 0, 256, 256); grit(x, 256, 256, 7000, 0.5); TX.road = mkTex(c, 2, 40); }
// fachada de painéis soviéticos; versão noturna tem emissiva só nas janelas acesas
function facade(lit, seedOff = 0) { const [c, x] = cv(512), [e, ex] = cv(512); ex.fillStyle = '#000'; ex.fillRect(0, 0, 512, 512);
  x.fillStyle = lit != null ? '#6a6a62' : '#c9c2b2'; x.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const px = i * 128, py = j * 128, v = (lit != null ? 100 : 196) + rnd() * 20 | 0; x.fillStyle = `rgb(${v},${v - 6},${v - 18})`; x.fillRect(px + 2, py + 2, 124, 124);
    const on = lit != null && rnd() < lit; x.fillStyle = on ? '#f4cc88' : (lit != null ? '#101a1e' : '#3a4c52'); x.fillRect(px + 30, py + 26, 68, 62);
    if (on) { ex.fillStyle = '#ffc070'; ex.fillRect(px + 30, py + 26, 68, 62); }
    else if (lit == null) { x.fillStyle = 'rgba(180,220,235,.35)'; x.fillRect(px + 34, py + 30, 26, 54); }
    x.fillStyle = lit != null ? '#7a766a' : '#e8e2d4'; x.fillRect(px + 62, py + 26, 4, 62); x.fillRect(px + 30, py + 50, 68, 4);
    x.fillStyle = '#a49c8a'; x.fillRect(px + 22, py + 92, 84, 10); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(px + 22, py + 102, 84, 8); }
  x.fillStyle = 'rgba(0,0,0,.15)'; for (let k = 0; k < 4; k++) x.fillRect(k * 128, 0, 2, 512); grit(x, 512, 512, 14000, 0.3);
  return [mkTex(c), lit != null ? mkTex(e) : null]; }
export const FAC_DAY = facade(null)[0]; const nf = facade(0.16), nf2 = facade(0.08); export const FAC_NIGHT = nf, FAC_NIGHT2 = nf2;
{ const [c, x] = cv(256); x.fillStyle = '#7a5a48'; x.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 16; j++) for (let i = -1; i < 5; i++) { const v = rnd(); x.fillStyle = `rgb(${150 + v * 40 | 0},${90 + v * 25 | 0},${66 + v * 20 | 0})`; x.fillRect(i * 64 + (j % 2) * 32 + 2, j * 16 + 2, 60, 12); } grit(x, 256, 256, 5000, 0.3); TX.brick = mkTex(c, 4, 2); }
{ const [c, x] = cv(256); x.fillStyle = '#6a8a4a'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4000; i++) { const v = rnd(); x.fillStyle = `rgba(${40 + v * 60 | 0},${90 + v * 60 | 0},${30 + v * 30 | 0},.6)`; x.fillRect(rnd() * 256, rnd() * 256, 1, 3); } TX.grass = mkTex(c, 20, 20); }
{ const [c, x] = cv(512, 128); x.fillStyle = '#f2c84a'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#e6e0cc'; x.fillRect(0, 70, 512, 10);
  for (let i = 0; i < 7; i++) { x.fillStyle = '#4a6a78'; x.fillRect(14 + i * 70, 14, 56, 48); x.fillStyle = 'rgba(200,235,245,.35)'; x.fillRect(18 + i * 70, 18, 18, 40); }
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 118, 512, 10); grit(x, 512, 128, 2000, 0.2); TX.bus = mkTex(c); }
{ const [c, x] = cv(256, 64); x.fillStyle = '#8a6a48'; x.fillRect(0, 0, 256, 64); for (let j = 0; j < 4; j++) { x.fillStyle = `rgb(${130 + rnd() * 30 | 0},${96 + rnd() * 24 | 0},${64 + rnd() * 20 | 0})`; x.fillRect(0, j * 16 + 1, 256, 14); x.strokeStyle = 'rgba(0,0,0,.2)'; for (let k = 0; k < 3; k++) { x.beginPath(); for (let px = 0; px <= 256; px += 16) x.lineTo(px, j * 16 + 4 + k * 4 + Math.sin(px * 0.05 + j + k) * 1.5); x.stroke(); } } grit(x, 256, 64, 1500, 0.3); TX.wood = mkTex(c, 6, 6); }
{ const [c, x] = cv(256); x.fillStyle = '#7e9288'; x.fillRect(0, 0, 256, 256); x.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 256; i += 32) x.fillRect(i, 0, 14, 256); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 200, 256, 56); grit(x, 256, 256, 5000, 0.25); TX.paper = mkTex(c, 3, 2); }
{ const [c, x] = cv(256); x.fillStyle = '#d6e0e0'; x.fillRect(0, 0, 256, 256); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = `rgb(${210 + rnd() * 14 | 0},${224 + rnd() * 10 | 0},${224 + rnd() * 10 | 0})`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } grit(x, 256, 256, 2000, 0.15); TX.tile = mkTex(c, 4, 4); }
{ const [c, x] = cv(256); x.fillStyle = '#808078'; x.fillRect(0, 0, 256, 256); grit(x, 256, 256, 8000, 0.45); TX.concrete = mkTex(c, 4, 4); }
export const glowTex = (() => { const [c, x] = cv(256); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
export const mistTex = (() => { const [c, x] = cv(256); for (let i = 0; i < 26; i++) { const px = 40 + rnd() * 176, py = 70 + rnd() * 116, r = 30 + rnd() * 70, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } return new THREE.CanvasTexture(c); })();
const beamTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 256); return new THREE.CanvasTexture(c); })();
export const stripeTex = (() => { const [c, x] = cv(64, 256); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e0dccd' : '#c0453a'; x.fillRect(0, i * 32, 64, 32); } grit(x, 64, 256, 800, 0.25); return mkTex(c); })();

/* ---------- pós-processamento ---------- */
export const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
export const bokeh = new BokehPass(scene, camera, { focus: 10, aperture: 0.004, maxblur: 0.008 }); composer.addPass(bokeh);
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
export const rays = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sun: { value: new THREE.Vector2(0.3, 1.1) }, strength: { value: 0.4 } }, vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 sun; uniform float strength; varying vec2 vUv;
    void main(){ vec4 base = texture2D(tDiffuse, vUv); if (strength < 0.001) { gl_FragColor = base; return; } vec2 d = (sun - vUv) / 40.0; vec2 p = vUv; float decay = 1.0; vec3 acc = vec3(0.0);
      for (int i = 0; i < 40; i++){ p += d; vec2 q = clamp(p, 0.001, 0.999); vec3 s = texture2D(tDiffuse, q).rgb; float l = dot(s, vec3(0.299,0.587,0.114)); acc += s * smoothstep(0.78, 0.98, l) * decay; decay *= 0.965; }
      gl_FragColor = vec4(base.rgb + acc / 40.0 * strength * vec3(1.0, 0.86, 0.66) * 3.0, base.a); }` });
composer.addPass(rays);
export const bloomPass = new UnrealBloomPass(new THREE.Vector2(Wd / 2, Ht / 2), 0.4, 0.7, 0.85); composer.addPass(bloomPass);
composer.addPass(new OutputPass());
// gradação final: sombras frias, luzes quentes, vinheta, granulação, escurecer (dip), preto e branco que só deixa o vermelho da crista
export const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, dip: { value: 0 }, bw: { value: 0 }, warm: { value: 1 }, vig: { value: 0.6 } }, vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t, dip, bw, warm, vig; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + t * 7.0) * 43758.5453); }
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299,0.587,0.114));
      c = mix(c, mix(c * vec3(0.84, 0.98, 1.08), c * vec3(1.06, 0.99, 0.9), smoothstep(0.15, 0.7, l)), warm); c = (c - 0.5) * 1.1 + 0.5;
      float red = smoothstep(0.1, 0.32, c.r - max(c.g, c.b)); c = mix(c, vec3(l * 1.05), bw * (1.0 - red));
      float v = smoothstep(1.05, 0.35, length((vUv - 0.5) * vec2(1.0, 1.25))); c *= mix(1.0 - vig, 1.0, v); c += (h(vUv * 900.0) - 0.5) * 0.035; c *= 1.0 - dip;
      gl_FragColor = vec4(c, 1.0); }` });
composer.addPass(grade);

/* ---------- luz e atmosfera por plano ---------- */
export const hemi = new THREE.HemisphereLight('#b8dce6', '#7a6248', 1.0); scene.add(hemi);
export const sun = new THREE.DirectionalLight('#ffd6a0', 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 200 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
export const SUN_DIR = V(-0.5, 0.4, -0.7).normalize();
const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#fff2d0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sunDisc.scale.setScalar(45); scene.add(sunDisc);
function skyTex(stops) { const [c, x] = cv(16, 512); const g = x.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 16, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t; }
export const SKY = {
  day: skyTex([[0, '#2f6f8a'], [0.3, '#7fb4c6'], [0.44, '#cfdcc8'], [0.5, '#f8cc94'], [1, '#c8a47a']]),
  hazy: skyTex([[0, '#8a8a58'], [0.35, '#b8aa70'], [0.5, '#d8c890'], [1, '#a89868']]),
  gray: skyTex([[0, '#6a7478'], [0.4, '#98a0a0'], [0.5, '#b0b4aa'], [1, '#8a8e86']]),
  night: skyTex([[0, '#02050a'], [0.4, '#0a1824'], [0.5, '#16303a'], [1, '#06101a']]),
  nightBlue: skyTex([[0, '#04101c'], [0.4, '#0e2c42'], [0.5, '#2a5470'], [1, '#08182a']]),
  dusk: skyTex([[0, '#1c2438'], [0.4, '#4a3a4a'], [0.5, '#c0724a'], [1, '#3a2a28']]),
};
// preset: { sky, fog:[cor,densidade], hemi:[céu,chão,int], sun:{c,i,dir:[x,y,z]|null}, exp, rays, warm, vig }
export function setLight(p) {
  scene.background = SKY[p.sky || 'day']; scene.fog = new THREE.FogExp2(p.fog?.[0] || '#d8cdb6', p.fog?.[1] ?? 0.004);
  hemi.color.set(p.hemi?.[0] || '#b8dce6'); hemi.groundColor.set(p.hemi?.[1] || '#7a6248'); hemi.intensity = p.hemi?.[2] ?? 1.2;
  if (p.sun?.dir) { SUN_DIR.set(...p.sun.dir).normalize(); sun.visible = true; sun.color.set(p.sun.c || '#ffd6a0'); sun.intensity = p.sun.i ?? 3; sun.position.copy(SUN_DIR).multiplyScalar(80); sunDisc.visible = p.sun.disc !== false; sunDisc.position.copy(SUN_DIR).multiplyScalar(300); sunDisc.material.color.set(p.sun.c || '#fff2d0'); }
  else { sun.visible = false; sunDisc.visible = false; }
  renderer.toneMappingExposure = p.exp ?? 1.0; rays.uniforms.strength.value = p.rays ?? 0; grade.uniforms.warm.value = p.warm ?? 1; grade.uniforms.vig.value = p.vig ?? 0.6; bloomPass.strength = p.bloom ?? 0.4;
}

/* ---------- personagens 2D em cartaz ---------- */
export const people = [];
export function cutout(O, h = 1.75, res = 1) { const [c, x] = cv(256 * res, 400 * res), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 256 / 400 * 1.12, h * 1.12), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, fog: true }));
  m.geometry.translate(0, h * 0.56 - 0.04, 0); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  scene.add(m); const p = { m, c, x, tex, O, P: {}, res, tint: null, rim: 1 }; people.push(p); m.visible = false; return p; }
export function drawPerson(p, t) { const x = p.x; x.clearRect(0, 0, x.canvas.width, x.canvas.height); x.save(); x.scale(p.res, p.res);
  figure(x, 128, 392, 0.62, { ...p.P, noShadow: true }, t, p.O);
  const v = new THREE.Vector3().subVectors(camera.position, p.m.position).setY(0).normalize(), right = new THREE.Vector3(v.z, 0, -v.x), sx = right.dot(SUN_DIR) > 0 ? 1 : -1, rim = sun.visible ? p.rim : 0;
  x.globalCompositeOperation = 'source-atop';
  if (rim) { const g = x.createLinearGradient(sx > 0 ? 256 : 0, 0, sx > 0 ? 0 : 256, 0); g.addColorStop(0, `rgba(255,214,150,${0.4 * rim})`); g.addColorStop(0.22, 'rgba(255,214,150,0)'); g.addColorStop(0.6, 'rgba(30,60,80,0)'); g.addColorStop(1, `rgba(30,60,80,${0.26 * rim})`); x.fillStyle = g; x.fillRect(0, 0, 256, 400); }
  const g2 = x.createLinearGradient(0, 0, 0, 400); g2.addColorStop(0, 'rgba(255,230,190,.08)'); g2.addColorStop(1, 'rgba(20,40,50,.14)'); x.fillStyle = g2; x.fillRect(0, 0, 256, 400);
  if (p.tint) { x.fillStyle = p.tint; x.fillRect(0, 0, 256, 400); }
  x.restore(); p.tex.needsUpdate = true; }
export function faceCamera(p) { p.m.rotation.y = Math.atan2(camera.position.x - p.m.position.x, camera.position.z - p.m.position.z); }

/* ---------- construtores comuns ---------- */
export const add = (parent, m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
export function flat(parent, geo, m, x, y, z) { const o = add(parent, new THREE.Mesh(geo, m), x, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; }
export function sprite(parent, color, size, opacity, x, y, z, tex = glowTex, additive = true) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending })); s.scale.setScalar(size); s.position.set(x, y, z); parent.add(s); return s; }
export function box(parent, w, h, d, m, x, y, z) { return add(parent, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z); }
export function block(parent, x, z, w, h, d, o = {}) { const base = o.tex || FAC_DAY, f = base.clone(); f.needsUpdate = true; f.repeat.set(w / 10, h / 10); const side = base.clone(); side.needsUpdate = true; side.repeat.set(d / 10, h / 10);
  const em = o.em ? o.em.clone() : null, em2 = o.em ? o.em.clone() : null; if (em) { em.needsUpdate = true; em.repeat.set(w / 10, h / 10); em2.needsUpdate = true; em2.repeat.set(d / 10, h / 10); }
  const top = mat({ color: '#6a6a62' }), eo = em ? { emissive: new THREE.Color('#fff'), emissiveIntensity: o.emI ?? 1.2 } : {};
  const mats = [mat({ map: side, ...eo, ...(em2 ? { emissiveMap: em2 } : {}), color: o.color || '#fff' }), mat({ map: side, ...eo, ...(em2 ? { emissiveMap: em2 } : {}), color: o.color || '#fff' }), top, top, mat({ map: f, ...eo, ...(em ? { emissiveMap: em } : {}), color: o.color || '#fff' }), mat({ map: f, ...eo, ...(em ? { emissiveMap: em } : {}), color: o.color || '#fff' })];
  const m = add(parent, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats), x, h / 2, z); m.userData.mats = mats; return m; }
export function tree(parent, x, z, s = 1, o = {}) { const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.26 * s, 2.4 * s, 7), mat({ color: o.trunk || '#5a4030' })), 0, 1.2 * s, 0);
  const leaf = mat({ color: new THREE.Color().setHSL(o.h ?? (0.24 + rnd() * 0.06), o.s ?? 0.45, o.l ?? (0.32 + rnd() * 0.07)), flatShading: true });
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry((1.3 + rnd() * 0.5) * s, 0), leaf); m.position.set((rnd() - 0.5) * 1.4 * s, (2.8 + k * 0.7) * s, (rnd() - 0.5) * 1.4 * s); m.castShadow = m.receiveShadow = true; g.add(m); }
  g.userData.leaf = leaf; return g; }
// pequena sala: piso, três paredes, janela com vidro emissivo (cor do lado de fora); a câmera fica no lado aberto (+z)
export function room(parent, o = {}) { const g = new THREE.Group(); parent.add(g); const w = o.w || 9, d = o.d || 9, hh = o.h || 3.2;
  const fm = mat({ map: o.floorTex || TX.wood, color: o.floorColor || '#fff', roughness: 0.7 }); flat(g, new THREE.PlaneGeometry(w + 6, d + 6), fm, 0, 0, 0);
  const wm = (rx, ry) => { const t = (o.wallTex || TX.paper).clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return mat({ map: t, color: o.wallColor || '#fff' }); };
  box(g, w, hh, 0.2, wm(w / 3, hh / 3), 0, hh / 2, -d / 2); box(g, 0.2, hh, d, wm(d / 3, hh / 3), -w / 2, hh / 2, 0); box(g, 0.2, hh, d, wm(d / 3, hh / 3), w / 2, hh / 2, 0);
  box(g, w, 0.2, d, mat({ color: '#d8d4c8' }), 0, hh, 0);
  if (o.win) { const [wx, wy, ww, wh] = o.win; const gl = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), basic({ map: o.winTex || null, color: o.winColor || '#8ab4d0', fog: false })); gl.position.set(wx, wy, -d / 2 + 0.12); g.add(gl); g.userData.glass = gl;
    const fr = mat({ color: '#d8d2c0' }); for (const [fw, fh, fx, fy] of [[ww + 0.3, 0.14, 0, wh / 2 + 0.07], [ww + 0.3, 0.14, 0, -wh / 2 - 0.07], [0.14, wh, -ww / 2 - 0.07, 0], [0.14, wh, ww / 2 + 0.07, 0], [0.08, wh, 0, 0], [ww, 0.08, 0, wh * 0.15]]) box(g, fw, fh, 0.18, fr, wx + fx, wy + fy, -d / 2 + 0.2); }
  return g; }
// raios de luz em cilindros aditivos, alinhados com a direção do sol
export function beams(parent, list, color = '#ffe2b0', op = 0.06) { const arr = list.map(([x, y, z, r], i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 60, 16, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(x, y, z); parent.add(m); return { m, ph: i * 1.7 }; });
  return { arr, update(t) { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), SUN_DIR); for (const b of arr) { b.m.quaternion.copy(q); b.m.material.opacity = op * (0.8 + 0.4 * Math.sin(t * 0.8 + b.ph)); } } }; }
export function mists(parent, n, area, color = '#f4dcb8', op = 0.25) { const arr = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, color, transparent: true, opacity: op, depthWrite: false }));
    const b = [area.x + (rnd() - 0.5) * area.w, area.y + rnd() * area.h, area.z + (rnd() - 0.5) * area.d, 7 + rnd() * 12, rnd() * 6]; s.scale.set(b[3] * 1.8, b[3] * 0.55, 1); parent.add(s); return { s, b }; });
  return { arr, update(t, k = 1) { for (const { s, b } of arr) { s.position.set(b[0] + Math.sin(t * 0.15 + b[4]) * 2 + t * 0.4, b[1] + Math.sin(t * 0.3 + b[4]) * 0.15, b[2]); s.material.opacity = (op + 0.07 * Math.sin(t * 0.5 + b[4])) * k; } } }; }
export function dust(parent, n, area, color = '#fff0d0', size = 0.12, op = 0.85, vy = 0.1, dx = 0.2) { const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) base.push([area.x + (rnd() - 0.5) * area.w, rnd() * area.h, area.z + (rnd() - 0.5) * area.d, rnd() * 6]); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, color, size, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; parent.add(pts);
  return { pts, update(t) { for (let i = 0; i < n; i++) { const [x, y, z, ph] = base[i]; pos[i * 3] = x + Math.sin(t * 0.4 + ph) * 0.6 + t * dx; pos[i * 3 + 1] = ((y + t * vy + Math.sin(t + ph) * 0.2) % area.h + area.h) % area.h; pos[i * 3 + 2] = z + Math.cos(t * 0.3 + ph) * 0.5; } g.attributes.position.needsUpdate = true; } }; }
export function project(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * Wd, (1 - p.y) / 2 * Ht]; }
