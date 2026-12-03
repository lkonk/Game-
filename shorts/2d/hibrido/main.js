// Teste do visual híbrido 2.5D: mundo 3D com textura (three.js) + personagens 2D sem contorno do kit (recortes em cartazes que viram para a câmera e fazem sombra).
// Trecho do Curto 5 v4: "Mil ônibus entram na cidade. O alto-falante manda levar só os documentos… por três dias." (38,71 s a 44,71 s)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const T0 = 38.71, DUR = 6.0;
const L = { onibus: 0, alto: 40.66 - T0, docs: 41.98 - T0, tres: 43.3 - T0 };
const Wd = 720, Ht = 1280;

/* ---------- renderizador e pós ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(Wd, Ht);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.getElementById('stage').prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fc4cf'); scene.fog = new THREE.Fog('#b8cfc8', 40, 130);
const camera = new THREE.PerspectiveCamera(38, Wd / Ht, 0.1, 400);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 10, aperture: 0.004, maxblur: 0.008 }); composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(Wd / 2, Ht / 2), 0.35, 0.6, 0.82));
composer.addPass(new OutputPass());

/* ---------- texturas feitas em canvas ---------- */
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

/* ---------- materiais e luz ---------- */
const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, ...o });
const sun = new THREE.DirectionalLight('#ffe2b0', 3.2); sun.position.set(-30, 34, 18); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 120 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target); scene.add(new THREE.HemisphereLight('#bfe6ee', '#5a4a3a', 1.1));

/* ---------- cenário ---------- */
const add = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mat({ map: TX.tiles })), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
const road = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 240), mat({ map: TX.road })), 14, 0.02, 0); road.rotation.x = -Math.PI / 2; road.castShadow = false;
for (const lx of [8.2, 19.8]) { const curb = add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 240), mat({ color: '#c8c0b0' })), lx, 0.11, 0); }
for (let z = -110; z < 110; z += 6) { const s = add(new THREE.Mesh(new THREE.PlaneGeometry(0.25, 2.6), mat({ color: '#e8e4d8' })), 14, 0.03, z); s.rotation.x = -Math.PI / 2; s.castShadow = false; }
const grass = add(new THREE.Mesh(new THREE.PlaneGeometry(60, 240), mat({ map: TX.grass })), 52, 0.01, 0); grass.rotation.x = -Math.PI / 2; grass.castShadow = false;
function block(x, z, w, h, d, ry = 0) { const f = TX.facade.clone(); f.needsUpdate = true; f.repeat.set(w / 3.2, h / 3.2);
  const side = TX.facade.clone(); side.needsUpdate = true; side.repeat.set(d / 3.2, h / 3.2); const top = mat({ color: '#8a8478' });
  const m = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mat({ map: side }), mat({ map: side }), top, top, mat({ map: f }), mat({ map: f })]), x, h / 2, z); m.rotation.y = ry; return m; }
block(-14, -34, 30, 22, 12); block(-34, -8, 12, 28, 30); block(26, -46, 24, 18, 12); block(-6, -62, 40, 34, 12); block(40, -10, 12, 22, 28);
// prédio de tijolo baixo (a "prefeitura") com o alto-falante na frente
const hall = add(new THREE.Mesh(new THREE.BoxGeometry(16, 7, 8), [mat({ map: TX.brick }), mat({ map: TX.brick }), mat({ color: '#6a4a3a' }), mat({ color: '#6a4a3a' }), mat({ map: TX.brick }), mat({ map: TX.brick })]), -12, 3.5, -16);
function tree(x, z, s = 1) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.26 * s, 2.4 * s, 7), mat({ color: '#5a4030' })), x, 1.2 * s, z);
  const leaf = mat({ color: new THREE.Color().setHSL(0.26 + rnd() * 0.05, 0.42, 0.34 + rnd() * 0.06), flatShading: true });
  for (let k = 0; k < 3; k++) add(new THREE.Mesh(new THREE.IcosahedronGeometry((1.3 + rnd() * 0.5) * s, 0), leaf), x + (rnd() - 0.5) * 1.4 * s, (2.8 + k * 0.7) * s, z + (rnd() - 0.5) * 1.4 * s); }
for (let i = 0; i < 14; i++) tree(-30 + i * 4.4 + rnd(), -24 + rnd() * 2, 0.9 + rnd() * 0.4);
for (let z = -90; z < 40; z += 9) tree(23, z, 1.1);
// alto-falante num poste
const pole = add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 7, 8), mat({ color: '#3a4448', metalness: 0.4, roughness: 0.6 })), -4, 3.5, -8);
const horns = []; for (const sd of [-1, 1]) { const h = add(new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 14, 1, true), mat({ color: '#c8ccc4', metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide })), -4 + sd * 0.55, 6.6, -8); h.rotation.z = sd * Math.PI / 2; horns.push(h); }
// ônibus
function busMesh() { const g = new THREE.Group(), side = mat({ map: TX.bus });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.7, 10), [side, side, mat({ color: '#e8bc40' }), mat({ color: '#333' }), mat({ color: '#e0b43a' }), mat({ color: '#e0b43a' })]); body.position.y = 1.75; body.castShadow = body.receiveShadow = true; g.add(body);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.0), mat({ color: '#5a7a88', roughness: 0.2, metalness: 0.3 })); glass.position.set(0, 2.4, 5.01); g.add(glass);
  for (const [wx, wz] of [[-1.25, 3.2], [1.25, 3.2], [-1.25, -3.2], [1.25, -3.2]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.36, 16), mat({ color: '#1a1a1a' })); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.5, wz); w.castShadow = true; g.add(w); }
  for (const hx of [-0.8, 0.8]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), new THREE.MeshBasicMaterial({ color: '#fff6d0' })); l.position.set(hx, 0.95, 5.02); g.add(l); }
  scene.add(g); return g; }
const buses = Array.from({ length: 7 }, () => busMesh());

/* ---------- personagens 2D em cartaz (sem contorno, com sombra) ---------- */
const people = [];
function cutout(O, h = 1.75) { const [c, x] = cv(256, 400), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 256 / 400 * 1.12, h * 1.12), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.geometry.translate(0, h * 0.56 - 0.04, 0); m.castShadow = true;
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  scene.add(m); const p = { m, c, x, tex, O, P: {} }; people.push(p); return p; }
function drawPerson(p, t) { p.x.clearRect(0, 0, 256, 400); figure(p.x, 128, 392, 0.62, { ...p.P, noShadow: true }, t, p.O); p.tex.needsUpdate = true; }
const hero = cutout(HERO, 1.8); hero.m.position.set(1.3, 0, 0.6);
const crowd = []; for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, r = 2.2 + rnd() * 5, x = -3 + Math.cos(a) * r, z = -3 + Math.sin(a) * r * 0.8;
  const p = cutout(i === 9 ? civ(7, { helmet: true, hair: null, top: HERO.top, sleeve: HERO.sleeve, cape: HERO.cape, chest: true, belt: HERO.belt }) : civ(i + 20, i % 4 === 1 ? { hat: 'scarf', hatC: '#a84a4a' } : {}), 1.55 + rnd() * 0.25);
  p.m.position.set(x, 0, z); p.ph = rnd() * 6; crowd.push(p); }
crowd[9].m.position.set(-8.5, 0, -5.5);

/* ---------- partículas de poeira no ar ---------- */
const NP = 700, pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3), pBase = [];
for (let i = 0; i < NP; i++) pBase.push([(rnd() - 0.5) * 50, rnd() * 14, -30 + rnd() * 50, rnd() * 6]);
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#fff0d0', size: 0.07, transparent: true, opacity: 0.75, depthWrite: false })); scene.add(dust);

/* ---------- câmera e animação ---------- */
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; };
const lerpV = (a, b, k) => a.clone().lerp(b, k);
function renderAt(t) {
  // ônibus em fila pela avenida
  buses.forEach((b, i) => { b.position.set(i % 2 ? 11.2 : 16.8, 0, -95 + i * 15 + t * 7.5 * (i % 2 ? 1 : -1) + (i % 2 ? 0 : 70)); b.rotation.y = i % 2 ? 0 : Math.PI; b.position.y = Math.sin(t * 9 + i) * 0.015; });
  // câmera: plongée alta sobre a avenida → desce até o ombro do herói olhando o alto-falante
  let pos, look, fov = 38, focus;
  if (t < L.alto) { const k = ease(t / L.alto); pos = lerpV(new THREE.Vector3(36, 30, 26), new THREE.Vector3(30, 18, 14), k); look = lerpV(new THREE.Vector3(14, 0, -10), new THREE.Vector3(12, 0, -20), k); focus = pos.distanceTo(look); }
  else { const k = ease((t - L.alto) / (DUR - L.alto)), s = t > L.tres ? Math.exp(-(t - L.tres) * 3) * 0.06 : 0;
    pos = lerpV(new THREE.Vector3(3.4, 1.9, 3.6), new THREE.Vector3(2.9, 1.8, 2.9), k).add(new THREE.Vector3(Math.sin(t * 40) * s, Math.cos(t * 33) * s, 0));
    look = lerpV(new THREE.Vector3(-3.4, 2.9, -7), new THREE.Vector3(-3.6, 3.5, -7), k); fov = 40 - 4 * k; focus = pos.distanceTo(new THREE.Vector3(-4, 4.5, -8)); }
  camera.position.copy(pos); camera.lookAt(look); camera.fov = fov; camera.updateProjectionMatrix();
  camera.rotateZ(t < L.alto ? 0.04 : -0.035);
  bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = t < L.alto ? 0.0012 : 0.006;
  // figurantes e herói (todos olham para o alto-falante)
  for (const p of crowd) { p.P = { turn: -0.5, look: [-0.8, -0.8], blink: bump(fract(t * 0.4 + p.ph) * 3, 1.1, 0.16), mouth: t > L.tres ? 'o' : 'line', brow: 0.7, back: true }; }
  crowd[9].P = { ...crowd[9].P, back: false, turn: 0.5, mouth: 'smile', hR: [140, -184 - 280 * bump(t, 3.0, 1.2) + Math.sin(t * 14) * 30 * bump(t, 3.0, 1.2)] };
  hero.P = { turn: -0.55, look: [-0.9, -0.85], brow: 0.9, mouth: t > L.tres ? 'o' : 'line', blink: bump(t, 4.2, 0.16) };
  for (const p of people) { drawPerson(p, T0 + t); p.m.rotation.y = Math.atan2(camera.position.x - p.m.position.x, camera.position.z - p.m.position.z); }
  // alto-falante vibrando quando fala
  horns.forEach((h, i) => { h.scale.setScalar(1 + (t > L.alto ? 0.04 * Math.abs(Math.sin(t * 30 + i)) : 0)); });
  // poeira
  for (let i = 0; i < NP; i++) { const [x, y, z, ph] = pBase[i]; pp[i * 3] = x + Math.sin(t * 0.4 + ph) * 0.6 + t * 0.15; pp[i * 3 + 1] = (y + t * 0.12 + Math.sin(t + ph) * 0.2) % 14; pp[i * 3 + 2] = z + Math.cos(t * 0.3 + ph) * 0.5; }
  pg.attributes.position.needsUpdate = true;
  composer.render();
  const hp = new THREE.Vector3(-4.55, 6.6, -8).project(camera); window.HORN = [(hp.x + 1) / 2 * Wd, (1 - hp.y) / 2 * Ht];
  window.draw(T0 + t);
}
/* ---------- camada 2D: legendas, contador, carimbo ---------- */
window.SCENE = { DUR, M: {}, CAPS: window.CAPS, draw() {}, overlay(tt) { const t = tt - T0;
  ctx.clearRect(0, 0, 720, 1280);
  counter(ctx, tt, T0, T0 + L.alto - 0.1, 1000, 'ÔNIBUS');
  tag(ctx, tt, T0 + L.docs - 0.3, T0 + L.tres - 0.05, 'SÓ OS DOCUMENTOS');
  stamp(ctx, tt, T0 + L.tres, T0 + DUR, '3 DIAS');
  if (t > L.alto + 0.3 && t < L.tres) { const [hx, hy] = window.HORN || [214, 470]; callout(ctx, tt, T0 + L.alto + 0.3, T0 + L.tres - 0.05, hx, hy, 130, 600, 'ALTO-FALANTE', 'ordem de evacuação'); }
} };
window.DURATION = DUR; window.renderAt = renderAt;
window.ready = document.fonts.load('800 50px RC').then(() => document.fonts.load('700 50px RC')).then(() => true);
if (!location.search.includes('render')) { let s = null; const loop = (ts) => { if (s === null) s = ts; renderAt(((ts - s) / 1000) % DUR); requestAnimationFrame(loop); }; window.ready.then(() => requestAnimationFrame(loop)); }
