// Teste do visual híbrido 2.5D: mundo 3D com textura (three.js) + personagens 2D sem contorno do kit (recortes em cartazes que viram para a câmera e fazem sombra).
// Trecho do Curto 5 v4: "Mil ônibus entram na cidade. O alto-falante manda levar só os documentos… por três dias." (38,71 s a 44,71 s)
// v2: sol baixo de contraluz, raios de luz (god rays), neblina volumétrica no chão, oclusão de ambiente, luz no recorte dos personagens, comboio de ônibus numa faixa só.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const T0 = 38.71, DUR = 6.0;
const L = { onibus: 0, alto: 40.66 - T0, docs: 41.98 - T0, tres: 43.3 - T0 };
const Wd = 720, Ht = 1280;
const AO = location.search.includes('ao'); // GTAO cria manchas contra o céu, fica desligado
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function cv(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function grit(x, w, h, n, a) { for (let i = 0; i < n; i++) { const v = rnd(); x.fillStyle = v < 0.5 ? `rgba(0,0,0,${a * v})` : `rgba(255,255,255,${a * (v - 0.5)})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }
function mkTex(c, rx = 1, ry = 1) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; }
const TX = {};
{ // lajotas de pedra da praça
  const [c, x] = cv(512); x.fillStyle = '#8a8274'; x.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 150 + rnd() * 40 | 0; x.fillStyle = `rgb(${v},${v - 8},${v - 22})`; x.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
    x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(i * 128 + 3, j * 128 + 3, 122, 6); x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(i * 128 + 3, j * 128 + 119, 122, 6); }
  grit(x, 512, 512, 9000, 0.35); for (let k = 0; k < 18; k++) { x.strokeStyle = 'rgba(40,30,20,.25)'; x.lineWidth = 1; x.beginPath(); let px = rnd() * 512, py = rnd() * 512; x.moveTo(px, py); for (let s = 0; s < 5; s++) { px += (rnd() - 0.5) * 30; py += (rnd() - 0.5) * 30; x.lineTo(px, py); } x.stroke(); }
  TX.tiles = mkTex(c, 30, 30);
}
{ // asfalto com faixa
  const [c, x] = cv(256); x.fillStyle = '#4a4c4a'; x.fillRect(0, 0, 256, 256); grit(x, 256, 256, 7000, 0.5); TX.road = mkTex(c, 2, 40);
}
{ // fachada de painéis de concreto com janelas e sacadas (prédio soviético)
  const [c, x] = cv(512); x.fillStyle = '#c9c2b2'; x.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const px = i * 128, py = j * 128, v = 196 + rnd() * 20 | 0;
    x.fillStyle = `rgb(${v},${v - 6},${v - 18})`; x.fillRect(px + 2, py + 2, 124, 124); grit(x, 0, 0, 0, 0);
    const lit = rnd(); x.fillStyle = lit < 0.15 ? '#e8c890' : '#3a4c52'; x.fillRect(px + 30, py + 26, 68, 62);
    x.fillStyle = 'rgba(180,220,235,.35)'; x.fillRect(px + 34, py + 30, 26, 54); x.fillStyle = '#e8e2d4'; x.fillRect(px + 62, py + 26, 4, 62); x.fillRect(px + 30, py + 50, 68, 4);
    x.fillStyle = '#a49c8a'; x.fillRect(px + 22, py + 92, 84, 10); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(px + 22, py + 102, 84, 8); }
  x.fillStyle = 'rgba(0,0,0,.15)'; for (let k = 0; k < 4; k++) x.fillRect(k * 128, 0, 2, 512); grit(x, 512, 512, 14000, 0.3);
  for (let k = 0; k < 10; k++) { x.fillStyle = 'rgba(70,60,40,.10)'; x.fillRect(rnd() * 512, rnd() * 512, 6 + rnd() * 10, 60 + rnd() * 120); }
  TX.facade = mkTex(c);
}
{ // tijolo
  const [c, x] = cv(256); x.fillStyle = '#7a5a48'; x.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 16; j++) for (let i = -1; i < 5; i++) { const v = rnd(); x.fillStyle = `rgb(${150 + v * 40 | 0},${90 + v * 25 | 0},${66 + v * 20 | 0})`; x.fillRect(i * 64 + (j % 2) * 32 + 2, j * 16 + 2, 60, 12); }
  grit(x, 256, 256, 5000, 0.3); TX.brick = mkTex(c, 4, 2);
}
{ // grama
  const [c, x] = cv(256); x.fillStyle = '#6a8a4a'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4000; i++) { const v = rnd(); x.fillStyle = `rgba(${40 + v * 60 | 0},${90 + v * 60 | 0},${30 + v * 30 | 0},.6)`; x.fillRect(rnd() * 256, rnd() * 256, 1, 3); } TX.grass = mkTex(c, 20, 20);
}
{ // lateral do ônibus: janelas e faixa
  const [c, x] = cv(512, 128); x.fillStyle = '#f2c84a'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#e6e0cc'; x.fillRect(0, 70, 512, 10);
  for (let i = 0; i < 7; i++) { x.fillStyle = '#4a6a78'; x.fillRect(14 + i * 70, 14, 56, 48); x.fillStyle = 'rgba(200,235,245,.35)'; x.fillRect(18 + i * 70, 18, 18, 40); }
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 118, 512, 10); grit(x, 512, 128, 2000, 0.2); TX.bus = mkTex(c);
}


/* ---------- renderizador ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(Wd, Ht);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
document.getElementById('stage').prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, Wd / Ht, 0.1, 500);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;

/* ---------- céu, sol e névoa ---------- */
const SUN_DIR = new THREE.Vector3(-0.78, 0.36, -0.5).normalize();
{ const [c, x] = cv(16, 512); const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#2f6f8a'); g.addColorStop(0.3, '#7fb4c6'); g.addColorStop(0.44, '#cfdcc8'); g.addColorStop(0.5, '#f8cc94'); g.addColorStop(1, '#c8a47a');
  x.fillStyle = g; x.fillRect(0, 0, 16, 512); const sky = new THREE.CanvasTexture(c); sky.colorSpace = THREE.SRGBColorSpace; sky.mapping = THREE.EquirectangularReflectionMapping; scene.background = sky; }
scene.fog = new THREE.FogExp2('#d8cdb6', 0.0038);
const glowTex = (() => { const [c, x] = cv(256); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#fff2d0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
sunDisc.scale.setScalar(45); sunDisc.position.copy(SUN_DIR).multiplyScalar(300); scene.add(sunDisc);
const sun = new THREE.DirectionalLight('#ffd6a0', 3.4); sun.position.copy(SUN_DIR).multiplyScalar(80); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 180 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
// sol por plano: lateral na plongée, contraluz baixo no plano do alto-falante (raios de luz aparecem)
const SUN_A = new THREE.Vector3(-0.7, 0.6, 0.4).normalize(), SUN_B = new THREE.Vector3(-0.86, 0.36, -0.36).normalize();
function setSun(d) { SUN_DIR.copy(d); sun.position.copy(d).multiplyScalar(80); sunDisc.position.copy(d).multiplyScalar(300);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); for (const b of beams) b.m.quaternion.copy(q); }
// feixes de luz volumétricos: cilindros aditivos alinhados com o sol, com as pontas sumindo
const beamTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 256); return new THREE.CanvasTexture(c); })();
const beams = [[-6, 9, -10, 1.6], [-1, 8, -4, 0.9], [4, 10, -14, 2.2], [-10, 9, 2, 1.2], [10, 11, -6, 1.8], [16, 9, -22, 2.4], [8, 8, 6, 1.1], [-3, 12, -22, 2.6]].map(([x, y, z, r], i) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 60, 16, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: '#ffe2b0', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.position.set(x, y, z); scene.add(m); return { m, ph: i * 1.7 }; }); scene.add(new THREE.HemisphereLight('#b8dce6', '#7a6248', 1.35));

/* ---------- pós: AO, desfoque, raios de luz, bloom, cor ---------- */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
if (AO) { const ao = new GTAOPass(scene, camera, Wd, Ht); ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.5, scale: 1.2, samples: 8 }); ao.blendIntensity = 0.85; composer.addPass(ao); }
const bokeh = new BokehPass(scene, camera, { focus: 10, aperture: 0.004, maxblur: 0.008 }); composer.addPass(bokeh);
const rays = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sun: { value: new THREE.Vector2(0.3, 1.1) }, strength: { value: 0.55 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 sun; uniform float strength; varying vec2 vUv;
    void main(){ vec4 base = texture2D(tDiffuse, vUv); vec2 d = (sun - vUv) / 48.0; vec2 p = vUv; float decay = 1.0; vec3 acc = vec3(0.0);
      for (int i = 0; i < 48; i++){ p += d; vec2 q = clamp(p, 0.001, 0.999); vec3 s = texture2D(tDiffuse, q).rgb; float l = dot(s, vec3(0.299,0.587,0.114)); acc += s * smoothstep(0.78, 0.98, l) * decay; decay *= 0.965; }
      gl_FragColor = vec4(base.rgb + acc / 48.0 * strength * vec3(1.0, 0.86, 0.66) * 3.0, base.a); }` });
composer.addPass(rays);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(Wd / 2, Ht / 2), 0.4, 0.7, 0.85));
composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + t * 7.0) * 43758.5453); }
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299,0.587,0.114));
      c = mix(c * vec3(0.84, 0.98, 1.08), c * vec3(1.06, 0.99, 0.9), smoothstep(0.15, 0.7, l)); c = (c - 0.5) * 1.12 + 0.5;  // sombras azuladas, luzes quentes
      float v = smoothstep(1.05, 0.35, length((vUv - 0.5) * vec2(1.0, 1.25))); c *= mix(0.62, 1.0, v); c += (h(vUv * 900.0) - 0.5) * 0.035;
      gl_FragColor = vec4(c, 1.0); }` });
composer.addPass(grade);

/* ---------- materiais e cenário ---------- */
const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, ...o });
const add = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
const flat = (geo, m, x, y, z) => { const o = add(new THREE.Mesh(geo, m), x, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };
flat(new THREE.PlaneGeometry(300, 300), mat({ map: TX.tiles }), 0, 0, 0);
flat(new THREE.PlaneGeometry(12, 300), mat({ map: TX.road }), 14, 0.02, 0);
for (const lx of [7.85, 20.15]) add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 300), mat({ color: '#c8c0b0' })), lx, 0.1, 0);
for (let z = -140; z < 140; z += 6) flat(new THREE.PlaneGeometry(0.22, 2.6), mat({ color: '#e8e4d8' }), 14, 0.03, z);
flat(new THREE.PlaneGeometry(60, 300), mat({ map: TX.grass }), 54, 0.01, 0);
function block(x, z, w, h, d) { const f = TX.facade.clone(); f.needsUpdate = true; f.repeat.set(w / 10, h / 10);
  const side = TX.facade.clone(); side.needsUpdate = true; side.repeat.set(d / 10, h / 10); const top = mat({ color: '#8a8478' });
  return add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mat({ map: side }), mat({ map: side }), top, top, mat({ map: f }), mat({ map: f })]), x, h / 2, z); }
block(-16, -38, 26, 12, 12); block(-36, -6, 12, 28, 30); block(36, -48, 24, 18, 12); block(-58, -78, 34, 16, 12); block(42, -12, 12, 22, 28); block(-70, -40, 14, 40, 14);
add(new THREE.Mesh(new THREE.BoxGeometry(16, 7, 8), [mat({ map: TX.brick }), mat({ map: TX.brick }), mat({ color: '#6a4a3a' }), mat({ color: '#6a4a3a' }), mat({ map: TX.brick }), mat({ map: TX.brick })]), -12, 3.5, -16);
// árvores só nos canteiros: fila atrás da praça (longe da avenida) e na calçada do outro lado da pista
const sway = [];
function tree(x, z, s = 1) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.26 * s, 2.4 * s, 7), mat({ color: '#5a4030' })), x, 1.2 * s, z);
  const leaf = mat({ color: new THREE.Color().setHSL(0.24 + rnd() * 0.06, 0.45, 0.32 + rnd() * 0.07), flatShading: true }), g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry((1.3 + rnd() * 0.5) * s, 0), leaf); m.position.set((rnd() - 0.5) * 1.4 * s, (2.8 + k * 0.7) * s, (rnd() - 0.5) * 1.4 * s); m.castShadow = m.receiveShadow = true; g.add(m); }
  sway.push([g, rnd() * 6]); }
for (let i = 0; i < 9; i++) tree(-32 + i * 4.3 + rnd(), -25 + rnd() * 2, 0.9 + rnd() * 0.4);
for (let z = -120; z < 40; z += 9) tree(23.2, z, 1.1);
for (let z = -120; z < 40; z += 12) tree(5.2, z - 4, 0.9);
// alto-falante num poste
add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 7, 8), mat({ color: '#3a4448', metalness: 0.4, roughness: 0.6 })), -4, 3.5, -8);
const horns = []; for (const sd of [-1, 1]) { const h = add(new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 14, 1, true), mat({ color: '#c8ccc4', metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide })), -4 + sd * 0.55, 6.6, -8); h.rotation.z = sd * Math.PI / 2; horns.push(h); }

// ondas de som saindo das cornetas
const waves = []; for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 40, 1, -0.9, 1.8), new THREE.MeshBasicMaterial({ color: '#fff4d0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  scene.add(m); waves.push({ m, sd, k }); }
/* ---------- ônibus: frente com para-brisa, faróis, rodas girando, fumaça do escapamento ---------- */
function busMesh() { const g = new THREE.Group(), side = mat({ map: TX.bus }), yel = mat({ color: '#e8bc40', roughness: 0.6 }), dark = mat({ color: '#2a2a2a' });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.6, 10.4), [side, side, mat({ color: '#d8ae3a' }), dark, yel, yel]); body.position.y = 1.8; g.add(body);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.46, 1.2, 0.5), yel); nose.position.set(0, 1.05, 5.4); g.add(nose);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.15), mat({ color: '#3e5864', roughness: 0.15, metalness: 0.5 })); glass.position.set(0, 2.45, 5.21); g.add(glass);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.28), new THREE.MeshBasicMaterial({ color: '#ffe8a0' })); sign.position.set(0, 2.92, 5.215); g.add(sign);
  const bump = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 0.3), dark); bump.position.set(0, 0.55, 5.65); g.add(bump);
  for (const hx of [-0.85, 0.85]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.15, 14), new THREE.MeshBasicMaterial({ color: '#fff6d0' })); l.position.set(hx, 1.05, 5.66); g.add(l); }
  for (const sx of [-1.4, 1.4]) { const mi = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.2), dark); mi.position.set(sx, 2.3, 5.0); g.add(mi); }
  const wheels = []; for (const [wx, wz] of [[-1.2, 3.4], [1.2, 3.4], [-1.2, -3.3], [1.2, -3.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 18), dark); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.5, wz); g.add(w);
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.7, 0.12), mat({ color: '#9a9a9a' })); hub.position.set(wx * 1.15, 0.5, wz); g.add(hub); wheels.push(hub); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(g); return { g, wheels }; }
const BUS_N = 8, BUS_GAP = 16, BUS_V = 7.5; // comboio numa faixa, todos de frente para a câmera (entrando na cidade)
const buses = Array.from({ length: BUS_N }, () => busMesh());
const smokeMat = new THREE.SpriteMaterial({ map: glowTex, color: '#8a8478', transparent: true, opacity: 0.25, depthWrite: false });
const smoke = Array.from({ length: BUS_N * 6 }, () => { const s = new THREE.Sprite(smokeMat.clone()); scene.add(s); return s; });

/* ---------- neblina volumétrica no chão (camadas de névoa iluminadas que derivam) ---------- */
const mistTex = (() => { const [c, x] = cv(256); for (let i = 0; i < 26; i++) { const px = 40 + rnd() * 176, py = 70 + rnd() * 116, r = 30 + rnd() * 70, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } const t = new THREE.CanvasTexture(c); return t; })();
const mists = Array.from({ length: 46 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, color: '#f4dcb8', transparent: true, opacity: 0.3, depthWrite: false }));
  const base = [(rnd() - 0.5) * 80, 0.3 + rnd() * 1.6, -60 + rnd() * 90, 7 + rnd() * 12, rnd() * 6]; s.scale.set(base[3] * 1.8, base[3] * 0.55, 1); scene.add(s); return { s, base }; });

/* ---------- personagens 2D em cartaz: sem contorno, sombra real e luz de contorno quente vinda do sol ---------- */
const people = [];
function cutout(O, h = 1.75) { const [c, x] = cv(256, 400), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 256 / 400 * 1.12, h * 1.12), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, fog: true }));
  m.geometry.translate(0, h * 0.56 - 0.04, 0); m.castShadow = true;
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  scene.add(m); const p = { m, c, x, tex, O, P: {} }; people.push(p); return p; }
function drawPerson(p, t) { const x = p.x; x.clearRect(0, 0, 256, 400); figure(x, 128, 392, 0.62, { ...p.P, noShadow: true }, t, p.O);
  // luz: o lado do sol ganha um contorno quente, o lado oposto fica mais frio
  const v = new THREE.Vector3().subVectors(camera.position, p.m.position).setY(0).normalize(), right = new THREE.Vector3(v.z, 0, -v.x), sx = right.dot(SUN_DIR) > 0 ? 1 : -1;
  x.save(); x.globalCompositeOperation = 'source-atop';
  const g = x.createLinearGradient(sx > 0 ? 256 : 0, 0, sx > 0 ? 0 : 256, 0); g.addColorStop(0, 'rgba(255,214,150,.42)'); g.addColorStop(0.22, 'rgba(255,214,150,0)'); g.addColorStop(0.6, 'rgba(30,60,80,0)'); g.addColorStop(1, 'rgba(30,60,80,.28)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 400); const g2 = x.createLinearGradient(0, 0, 0, 400); g2.addColorStop(0, 'rgba(255,230,190,.1)'); g2.addColorStop(1, 'rgba(20,40,50,.16)'); x.fillStyle = g2; x.fillRect(0, 0, 256, 400); x.restore();
  p.tex.needsUpdate = true; }
const hero = cutout(HERO, 1.8); hero.m.position.set(1.5, 0, 0.85);
const crowd = []; for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, r = 2.4 + rnd() * 5, x = -3 + Math.cos(a) * r, z = -3 + Math.sin(a) * r * 0.8;
  const p = cutout(i === 9 ? civ(7, { helmet: true, hair: null, top: HERO.top, sleeve: HERO.sleeve, cape: HERO.cape, chest: true, belt: HERO.belt }) : civ(i + 20, i % 4 === 1 ? { hat: 'scarf', hatC: '#a84a4a' } : {}), 1.55 + rnd() * 0.25);
  p.m.position.set(Math.min(x, 6), 0, z); p.ph = rnd() * 6; crowd.push(p); }
crowd[9].m.position.set(-8.5, 0, -5.5);

/* ---------- poeira no ar e folhas caindo ---------- */
const NP = 900, pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3), pBase = [];
for (let i = 0; i < NP; i++) pBase.push([(rnd() - 0.5) * 60, rnd() * 14, -40 + rnd() * 60, rnd() * 6]);
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTex, color: '#fff0d0', size: 0.12, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })));
const leafMat = new THREE.MeshStandardMaterial({ color: '#c89a3a', side: THREE.DoubleSide, roughness: 0.8 });
const leaves = Array.from({ length: 60 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.08), leafMat); m.castShadow = true; scene.add(m); return { m, b: [(rnd() - 0.5) * 30, rnd() * 9, -20 + rnd() * 30, rnd() * 6] }; });

/* ---------- câmera e animação ---------- */
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; };
const lerpV = (a, b, k) => a.clone().lerp(b, k);
function renderAt(t) {
  // comboio: faixa da direita, todos na mesma direção, rodas girando, fumaça saindo atrás
  buses.forEach((b, i) => { const z = -120 + i * BUS_GAP + t * BUS_V; b.g.position.set(16.6, Math.sin(t * 11 + i) * 0.012, z); b.g.rotation.y = 0; b.wheels.forEach(w => { w.rotation.x = -t * BUS_V / 0.5; });
    for (let k = 0; k < 6; k++) { const s = smoke[i * 6 + k], a = fract(t * 0.9 + k / 6); s.position.set(16.6 + 0.8 + a * 0.6, 0.5 + a * 1.4, z - 5.3 - a * 2.0); s.scale.setScalar(0.4 + a * 2.2); s.material.opacity = 0.28 * (1 - a); } });
  setSun(t < L.alto ? SUN_A : SUN_B);
  let pos, look, fov = 38, focus;
  if (t < L.alto) { const k = ease(t / L.alto); pos = lerpV(new THREE.Vector3(38, 26, 30), new THREE.Vector3(31, 15, 16), k); look = lerpV(new THREE.Vector3(14, 1, -14), new THREE.Vector3(13, 1, -24), k);
    focus = pos.distanceTo(new THREE.Vector3(16.6, 1, -10)); }
  else { const k = ease((t - L.alto) / (DUR - L.alto)), s = t > L.tres ? Math.exp(-(t - L.tres) * 3) * 0.06 : 0;
    pos = lerpV(new THREE.Vector3(3.4, 1.55, 3.6), new THREE.Vector3(2.9, 1.5, 2.9), k).add(new THREE.Vector3(Math.sin(t * 40) * s, Math.cos(t * 33) * s, 0));
    look = lerpV(new THREE.Vector3(-3.4, 3.6, -7), new THREE.Vector3(-3.6, 4.2, -7), k); fov = 40 - 4 * k; focus = pos.distanceTo(hero.m.position) + 0.2; }
  camera.position.copy(pos); camera.lookAt(look); camera.fov = fov; camera.updateProjectionMatrix(); camera.rotateZ(t < L.alto ? 0.04 : -0.035); camera.updateMatrixWorld();
  bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = t < L.alto ? 0.0012 : 0.005;
  // raios de luz apontam para a posição do sol na tela
  const sp = camera.position.clone().add(SUN_DIR.clone().multiplyScalar(100)).project(camera); rays.uniforms.sun.value.set((sp.x + 1) / 2, (sp.y + 1) / 2);
  rays.uniforms.strength.value = sp.z < 1 ? 0.4 : 0; grade.uniforms.t.value = t;
  for (const p of crowd) p.P = { turn: -0.5, look: [-0.8, -0.8], blink: bump(fract(t * 0.4 + p.ph) * 3, 1.1, 0.16), mouth: t > L.tres ? 'o' : 'line', brow: 0.7, back: true };
  crowd[9].P = { ...crowd[9].P, back: false, turn: 0.5, mouth: 'smile', hR: [140, -184 - 280 * bump(t, 3.0, 1.2) + Math.sin(t * 14) * 30 * bump(t, 3.0, 1.2)] };
  hero.P = { turn: -0.55, look: [-0.9, -0.85], brow: 0.9, mouth: t > L.tres ? 'o' : 'line', blink: bump(t, 4.2, 0.16), cape: 0.4 };
  for (const p of people) { p.m.rotation.y = Math.atan2(camera.position.x - p.m.position.x, camera.position.z - p.m.position.z); drawPerson(p, T0 + t); }
  for (const w of waves) { const a = fract(t * 1.4 + w.k / 4), on = t > L.alto ? 1 : 0; w.m.position.set(-4 + w.sd * (1.1 + a * 1.2), 6.6, -8); w.m.lookAt(camera.position); w.m.rotateZ(w.sd > 0 ? 0 : Math.PI);
    w.m.scale.setScalar(0.4 + a * 1.6); w.m.material.opacity = on * 0.5 * (1 - a); }
  horns.forEach((h, i) => h.scale.setScalar(1 + (t > L.alto ? 0.04 * Math.abs(Math.sin(t * 30 + i)) : 0)));
  for (const b of beams) b.m.material.opacity = 0.055 + 0.03 * Math.sin(t * 0.8 + b.ph);
  for (const [g, ph] of sway) g.rotation.z = Math.sin(t * 1.3 + ph) * 0.02;
  for (let i = 0; i < NP; i++) { const [x, y, z, ph] = pBase[i]; pp[i * 3] = x + Math.sin(t * 0.4 + ph) * 0.6 + t * 0.2; pp[i * 3 + 1] = (y + t * 0.1 + Math.sin(t + ph) * 0.2) % 14; pp[i * 3 + 2] = z + Math.cos(t * 0.3 + ph) * 0.5; }
  pg.attributes.position.needsUpdate = true;
  for (const l of leaves) { const [x, y, z, ph] = l.b, yy = ((y - t * 0.7) % 9 + 9) % 9; l.m.position.set(x + Math.sin(t * 1.4 + ph) * 0.8 + t * 0.5, yy, z + Math.cos(t + ph) * 0.4); l.m.rotation.set(t * 3 + ph, t * 2.2 + ph, t * 1.7); }
  for (const { s, base } of mists) { const [x, y, z, sc, ph] = base; s.position.set(x + Math.sin(t * 0.15 + ph) * 2 + t * 0.4, y + Math.sin(t * 0.3 + ph) * 0.15, z); s.material.opacity = 0.22 + 0.08 * Math.sin(t * 0.5 + ph); }
  composer.render();
  const hp = new THREE.Vector3(-4.55, 6.6, -8).project(camera); window.HORN = [(hp.x + 1) / 2 * Wd, (1 - hp.y) / 2 * Ht];
  window.draw(T0 + t);
}
/* ---------- camada 2D: legendas, contador, carimbo, ponteiro ---------- */
window.SCENE = { DUR, M: {}, CAPS: window.CAPS, draw() {}, overlay(tt) { const t = tt - T0;
  ctx.clearRect(0, 0, 720, 1280);
  counter(ctx, tt, T0, T0 + L.alto - 0.1, 1000, 'ÔNIBUS');
  stamp(ctx, tt, T0 + L.tres, T0 + DUR, '3 DIAS');
  if (t > L.alto + 0.3 && t < L.tres) { const [hx, hy] = window.HORN || [214, 470]; callout(ctx, tt, T0 + L.alto + 0.3, T0 + L.tres - 0.05, hx, hy, 130, 600, 'ALTO-FALANTE', 'ordem de evacuação'); }
} };
window.DURATION = DUR; window.renderAt = renderAt;
window.ready = document.fonts.load('800 50px RC').then(() => document.fonts.load('700 50px RC')).then(() => true);
if (!location.search.includes('render')) { let s = null; const loop = (ts) => { if (s === null) s = ts; renderAt(((ts - s) / 1000) % DUR); requestAnimationFrame(loop); }; window.ready.then(() => requestAnimationFrame(loop)); }
