// Herói no estilo cartoon 3D com contorno (cabeça grande, rosto desenhado, membros finos).
import * as THREE from 'three';
import { makeHuman } from './human.js';

/* ---------- materiais cartoon: 3 tons + contorno preto ---------- */
const grad = (() => { const d = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
const OUT = new Map();
function outlineMat(w) {
  if (OUT.has(w)) return OUT.get(w);
  const m = new THREE.ShaderMaterial({ uniforms: { w: { value: w } }, side: THREE.BackSide,
    vertexShader: 'uniform float w; void main(){ vec3 p = position + normal * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'void main(){ gl_FragColor = vec4(0.03, 0.02, 0.03, 1.0); }' });
  OUT.set(w, m); return m;
}
export function outline(mesh, w = 0.008) { const o = new THREE.Mesh(mesh.geometry, outlineMat(w)); o.castShadow = false; mesh.add(o); return mesh; }
function mk(geo, mat, pos = [0, 0, 0], w = 0.008) { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.castShadow = m.receiveShadow = true; if (w) outline(m, w); return m; }

export function heroColors() {
  return {
    skin: toon(0x433d4c), skinDark: toon(0x2c2833),
    gold: toon(0xf0b544, { emissive: 0x2a1500 }), goldDark: toon(0xb8802a),
    red: toon(0xd8302a), redDark: toon(0xa81f1c), crest: toon(0xe0352c),
    leather: toon(0x5a3a22), cape: toon(0xc8261e, { side: THREE.DoubleSide }),
  };
}

/* ---------- rosto desenhado num canvas (troca de expressão a cada quadro) ---------- */
function makeFace(light = false) {
  const LN = light ? '#2a1a14' : '#f4efe6', BR = light ? '#3a2416' : '#d9d0c2';
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  let key = '';
  function draw(f) {
    const k = JSON.stringify(f); if (k === key) return; key = k;
    const { eyes = 'open', brow = 0, mouth = 'line', look = [0, 0], wide = 0, sweat = 0 } = f;
    g.clearRect(0, 0, 512, 512); g.lineCap = g.lineJoin = 'round';
    const ey = 185, ex = [196, 316], rx = 44 + wide * 8, ry = 54 + wide * 10;
    for (let i = 0; i < 2; i++) {
      const x = ex[i], s = i ? 1 : -1;
      if (eyes === 'closed' || eyes === 'happy') { // olhos fechados / sorrindo (arcos)
        g.strokeStyle = LN; g.lineWidth = 14; g.beginPath();
        if (eyes === 'happy') g.arc(x, ey + 18, 36, Math.PI * 1.1, Math.PI * 1.9); else g.arc(x, ey - 10, 36, Math.PI * .15, Math.PI * .85);
        g.stroke(); continue;
      }
      g.fillStyle = '#ffffff'; g.strokeStyle = '#0a080b'; g.lineWidth = 9;
      g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, 6.283); g.fill(); g.stroke();
      const px = x + look[0] * 18, py = ey + look[1] * 22, pr = 20 - wide * 5;
      g.fillStyle = '#0a080b'; g.beginPath(); g.arc(px, py, pr, 0, 6.283); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px + 7, py - 8, 6, 0, 6.283); g.fill();
      // sobrancelha (clara, para aparecer na pele escura): brow > 0 brava, < 0 preocupada
      g.strokeStyle = BR; g.lineWidth = 15; g.beginPath();
      const by = ey - ry - 24 - wide * 8, ix = x - s * 46, ox = x + s * 46, iy = by + brow * 22, oy = by - brow * 8;
      g.moveTo(ox, oy); g.quadraticCurveTo(x, Math.min(iy, oy) - 14, ix, iy); g.stroke();
    }
    // boca
    const mx = 256, my = 372;
    g.strokeStyle = LN; g.lineWidth = 12;
    if (mouth === 'smile') { g.beginPath(); g.arc(mx, my - 40, 62, Math.PI * .2, Math.PI * .8); g.stroke(); }
    else if (mouth === 'grin' || mouth === 'open') { // boca aberta: interior escuro, dentes, língua
      const h = mouth === 'grin' ? 70 : 90;
      g.fillStyle = '#4a0f12'; g.beginPath(); if (mouth === 'grin'){ g.moveTo(mx - 85, my - 20); g.quadraticCurveTo(mx, my - 5, mx + 85, my - 20); g.quadraticCurveTo(mx, my + h + 10, mx - 85, my - 20); } else g.ellipse(mx, my + 15, 48, h / 2, 0, 0, 6.283);
      g.fill(); g.save(); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(mx - 90, my - 30, 180, 24); g.fillStyle = '#e0607a'; g.beginPath(); g.ellipse(mx, my + h - 10, 50, 26, 0, 0, 6.283); g.fill(); g.restore();
      g.strokeStyle = LN; g.lineWidth = 9; g.stroke();
    }
    else if (mouth === 'o') { g.fillStyle = '#4a0f12'; g.beginPath(); g.ellipse(mx, my + 5, 24, 32, 0, 0, 6.283); g.fill(); g.strokeStyle = LN; g.lineWidth = 9; g.stroke(); }
    else if (mouth === 'frown') { g.beginPath(); g.arc(mx, my + 45, 50, Math.PI * 1.22, Math.PI * 1.78); g.stroke(); }
    else if (mouth === 'wavy') { g.beginPath(); g.moveTo(mx - 55, my); for (let i = 1; i <= 6; i++) g.lineTo(mx - 55 + i * 18.3, my + (i % 2 ? -10 : 10)); g.stroke(); }
    else if (mouth === 'tongue') { g.beginPath(); g.moveTo(mx - 45, my - 5); g.quadraticCurveTo(mx, my + 10, mx + 45, my - 5); g.stroke(); g.fillStyle = '#e0607a'; g.beginPath(); g.ellipse(mx + 10, my + 25, 22, 28, 0, 0, 6.283); g.fill(); g.strokeStyle = LN; g.lineWidth = 7; g.stroke(); }
    else { g.beginPath(); g.moveTo(mx - 38, my); g.lineTo(mx + 38, my); g.stroke(); }
    if (sweat) { g.fillStyle = 'rgba(160,215,255,.95)'; g.beginPath(); g.moveTo(420, 120); g.quadraticCurveTo(445, 165, 420, 178); g.quadraticCurveTo(395, 165, 420, 120); g.fill(); }
    tex.needsUpdate = true;
  }
  return { tex, draw };
}

/* ---------- personagens ---------- */
// opts: skin, shirt, pants, shoes, hair (cor ou null), hero (capacete/couraça/capa), kid (menor + mochila), scale
export function makeToonPerson(opts = {}) {
  const C = heroColors();
  const o = { skin: 0x433d4c, shirt: 0xd8302a, pants: null, shoes: 0x5a3a22, hair: null, hero: false, kid: false, scale: 1, bag: null, ...opts };
  const skin = o.skin === 0x433d4c ? C.skin : toon(o.skin), shirt = toon(o.shirt), pants = o.pants != null ? toon(o.pants) : skin;
  const h = makeHuman('base'), j = h.j;
  h.root.traverse(c => { if (c.isMesh) c.visible = false; });
  for (const k of ['l', 'r']) { j[k + 'Sh'].position.x = (k === 'l' ? 1 : -1) * 0.175; j[k + 'Sh'].position.y = 0.25; j[k + 'El'].position.y = -0.21; j[k + 'Wr'].position.y = -0.19; j[k + 'Kn'].position.y = -0.3; j[k + 'An'].position.y = -0.3; }
  const LEG_DROP = -0.235; // sola do sapato encostando em y = 0 (nada de personagem flutuando)
  const limb = (parent, len, r, mat) => { const m = mk(new THREE.CylinderGeometry(r, r, len, 14), mat, [0, -len / 2, 0], 0.007); parent.add(m); parent.add(mk(new THREE.SphereGeometry(r * 1.05, 14, 10), mat, [0, 0, 0], 0)); };
  const legR = o.pants != null ? 0.036 : 0.03;
  for (const k of ['l', 'r']) {
    limb(j[k + 'Sh'], 0.21, 0.026, o.hero ? skin : shirt); limb(j[k + 'El'], 0.19, 0.024, skin);
    j[k + 'Wr'].add(mk(new THREE.SphereGeometry(0.05, 20, 14), skin, [0, -0.035, 0.005], 0.007));
    limb(j[k + 'Hip'], 0.3, legR, pants); limb(j[k + 'Kn'], 0.3, legR * 0.93, pants);
    const shoe = mk(new THREE.SphereGeometry(0.055, 20, 12), toon(o.shoes), [0, -0.025, 0.035], 0.007); shoe.scale.set(0.9, 0.6, 1.5); j[k + 'An'].add(shoe);
    if (o.hero) j[k + 'Sh'].add(mk(new THREE.SphereGeometry(0.06, 20, 10, 0, Math.PI * 2, 0, 1.4), C.gold, [0, 0.01, 0], 0.006));
    else j[k + 'Sh'].add(mk(new THREE.SphereGeometry(0.045, 16, 10), shirt, [0, 0, 0], 0.006));
  }
  const torso = mk(new THREE.CapsuleGeometry(0.17, 0.22, 8, 20), o.hero ? C.red : shirt, [0, 0.2, 0], 0.008); torso.scale.set(1.08, 1, 0.82); j.spine.add(torso);
  const R = 0.3, headG = new THREE.Group(); headG.position.y = 0.09; j.head.add(headG);
  j.neck.add(mk(new THREE.CylinderGeometry(0.055, 0.065, 0.16, 16), skin, [0, 0.06, 0], 0.006));
  const skull = mk(new THREE.SphereGeometry(R, 48, 32), skin, [0, 0, 0], 0.012); skull.scale.set(1, 0.97, 0.94); headG.add(skull);
  const face = makeFace(o.skin !== 0x433d4c);
  const faceM = new THREE.Mesh(new THREE.SphereGeometry(R * 1.004, 48, 32, Math.PI / 2 - 0.95, 1.9, 1.0, 1.25), new THREE.MeshBasicMaterial({ map: face.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  faceM.scale.copy(skull.scale); faceM.renderOrder = 2; headG.add(faceM);
  let tickCape = () => {};
  if (o.hero) {
    const plate = mk(new THREE.CapsuleGeometry(0.15, 0.08, 8, 20, 1), C.gold, [0, 0.28, 0.05], 0.007); plate.scale.set(1.0, 0.95, 0.7); j.spine.add(plate);
    const skirt = mk(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 20, 1, true), C.red, [0, -0.02, 0], 0.007); skirt.material = C.red.clone(); skirt.material.side = THREE.DoubleSide; j.spine.add(skirt);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, st = mk(new THREE.BoxGeometry(0.045, 0.12, 0.012), C.leather, [Math.sin(a) * 0.19, -0.04, Math.cos(a) * 0.155], 0.004); st.rotation.y = a; j.spine.add(st); }
    const belt = mk(new THREE.TorusGeometry(0.168, 0.016, 8, 32), C.leather, [0, 0.04, 0], 0.005); belt.rotation.x = Math.PI / 2; belt.scale.set(1.05, 0.82, 1); j.spine.add(belt);
    const hel = new THREE.Group(); headG.add(hel);
    const dome = mk(new THREE.SphereGeometry(R * 1.04, 48, 24, 0, Math.PI * 2, 0, 0.95), C.gold, [0, 0, 0], 0.01); dome.scale.copy(skull.scale); hel.add(dome);
    const brim = mk(new THREE.TorusGeometry(R * 1.04 * Math.sin(0.95), 0.014, 10, 64), C.goldDark, [0, R * 1.04 * Math.cos(0.95) * 0.97, 0], 0.005); brim.rotation.x = Math.PI / 2; brim.scale.set(1, 0.94, 1); hel.add(brim);
    const neckGuard = mk(new THREE.SphereGeometry(R * 1.1, 32, 10, Math.PI * 1.2, Math.PI * 0.6, 1.0, 0.55), C.gold, [0, 0, 0], 0); neckGuard.material = C.gold.clone(); neckGuard.material.side = THREE.DoubleSide; neckGuard.scale.copy(skull.scale); hel.add(neckGuard);
    for (const s of [-1, 1]) { const cg = mk(new THREE.BoxGeometry(0.014, 0.12, 0.075), C.gold, [s * 0.292, 0.06, -0.04], 0.005); cg.rotation.set(0.1, s * 0.15, s * 0.08); hel.add(cg); }
    const RC = R * 1.06;
    for (let i = 0; i < 44; i++) {
      const a = -1.05 + 2.3 * i / 43, len = 0.1 + 0.04 * Math.cos(a) + 0.012 * Math.sin(i * 2.3);
      const b = mk(new THREE.BoxGeometry(0.075, len, 0.026), C.crest, [0, Math.cos(a) * (RC + len / 2), Math.sin(a) * (RC + len / 2)], 0.006); b.rotation.x = a; hel.add(b);
    }
    const capeGeo = new THREE.PlaneGeometry(0.42, 0.78, 10, 18); capeGeo.translate(0, -0.39, 0);
    const base = capeGeo.attributes.position.array.slice();
    const cape = new THREE.Mesh(capeGeo, C.cape); cape.castShadow = true; cape.position.set(0, 0.4, -0.13); j.spine.add(cape);
    for (const s of [-1, 1]) j.spine.add(mk(new THREE.SphereGeometry(0.025, 12, 8), C.gold, [s * 0.13, 0.4, 0.11], 0.004));
    tickCape = (t, wind = 1, back = 0) => {
      const p = capeGeo.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) { const x0 = base[i], y0 = base[i + 1], d = -y0 / 0.78;
        const w = Math.sin(t * 3.1 + d * 4 + x0 * 6) * 0.03 * wind + Math.sin(t * 5.3 + d * 7) * 0.01 * wind;
        p[i] = x0 * (1 + d * 0.5); p[i + 2] = -d * (0.1 + back) - d * d * 0.04 + w * d - Math.abs(x0) * 0.1; }
      capeGeo.attributes.position.needsUpdate = true; capeGeo.computeVertexNormals();
    };
    tickCape(0);
  } else {
    if (o.pants != null) { const hipB = mk(new THREE.CylinderGeometry(0.17, 0.16, 0.1, 20), pants, [0, -0.02, 0], 0.006); hipB.scale.set(1.05, 1, 0.82); j.spine.add(hipB); }
    if (o.hair != null) { const hm = toon(o.hair); const cap = mk(new THREE.SphereGeometry(R * 1.035, 40, 16, 0, Math.PI * 2, 0, 1.05), hm, [0, 0, 0], 0.01); cap.scale.copy(skull.scale); cap.rotation.x = -0.25; headG.add(cap); }
    if (o.kid || o.bag) { const bag = mk(new RoundedBox(0.26, 0.3, 0.12), toon(o.bag || 0x2f6fd0), [0, 0.24, -0.2], 0.007); j.spine.add(bag); }
    if (o.cap) { const c2 = mk(new THREE.SphereGeometry(R * 1.05, 32, 12, 0, Math.PI * 2, 0, 0.9), toon(o.cap), [0, 0.01, 0], 0.01); c2.scale.copy(skull.scale); headG.add(c2); const v = mk(new THREE.CylinderGeometry(0.2, 0.2, 0.015, 24, 1, false, -0.9, 1.8), toon(o.cap), [0, 0.17, 0.12], 0.005); headG.add(v); }
  }
  // sombra de contato (o personagem sempre "pisa" no chão)
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.26, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.004; blob.renderOrder = 1; h.root.add(blob);
  h.root.scale.setScalar(o.kid ? 0.72 * o.scale : o.scale);
  const setPose = h.setPose;
  h.setPose = (p = {}) => { setPose({ ...p, drop: (p.drop || 0) + LEG_DROP }); blob.position.y = 0.004 - (p.drop || 0) * 0; };
  h.setPose({});
  face.draw({});
  return Object.assign(h, { setFace: face.draw, tickCape, headG, blob });
}
export const makeToonHero = () => makeToonPerson({ hero: true });
function RoundedBox(w, h, d) { const g = new THREE.CapsuleGeometry(Math.min(w, d) / 2, h - Math.min(w, d), 4, 12); g.scale(w / Math.min(w, d), 1, 1); return g; }
