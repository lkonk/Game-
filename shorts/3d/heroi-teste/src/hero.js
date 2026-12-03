// O herói do canal em 3D: corpo escuro de desenho animado, olhos grandes,
// capacete romano dourado com crista vermelha, couraça dourada e capa vermelha.
import * as THREE from 'three';
import { makeHuman, torsoShell } from './human.js';
import { materials } from './materials.js';

let HM = null;
function heroMats() {
  if (HM) return HM;
  const M = materials();
  HM = {
    ink: new THREE.MeshPhysicalMaterial({ color: 0x2a2830, roughness: 0.55, sheen: 0.8, sheenColor: new THREE.Color(0x6a7088), sheenRoughness: 0.45, clearcoat: 0.15 }),
    inkDark: new THREE.MeshStandardMaterial({ color: 0x141318, roughness: 0.7 }),
    gold: new THREE.MeshPhysicalMaterial({ color: 0xe0ac4a, metalness: 1, roughness: 0.28, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
    goldDark: new THREE.MeshPhysicalMaterial({ color: 0x9a6a22, metalness: 1, roughness: 0.38 }),
    red: new THREE.MeshPhysicalMaterial({ color: 0xc8261e, roughness: 0.7, sheen: 1, sheenColor: new THREE.Color(0xff6a50), sheenRoughness: 0.6 }),
    redCape: new THREE.MeshPhysicalMaterial({ color: 0xb81f1a, roughness: 0.75, sheen: 1, sheenColor: new THREE.Color(0xff7a60), sheenRoughness: 0.5, side: THREE.DoubleSide }),
    crest: new THREE.MeshStandardMaterial({ color: 0xd42a20, roughness: 0.9 }),
    leather: M.leather,
    eye: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, clearcoat: 1 }),
    pupil: new THREE.MeshPhysicalMaterial({ color: 0x0a0a0c, roughness: 0.1, clearcoat: 1 }),
    mouth: new THREE.MeshStandardMaterial({ color: 0x3a0c0c, roughness: 0.8 }),
    teeth: M.teeth,
    tongue: new THREE.MeshStandardMaterial({ color: 0xd9536a, roughness: 0.6 }),
  };
  return HM;
}
const sph = (r, mat, pos = [0, 0, 0], scl = [1, 1, 1], seg = 32) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * .75)), mat); m.position.set(...pos); m.scale.set(...scl); m.castShadow = m.receiveShadow = true; return m; };

function buildHeroHead(H) {
  const head = new THREE.Group(), parts = {};
  head.add(sph(0.118, H.ink, [0, 0.1, 0], [0.95, 1.05, 1.0], 48));         // crânio grande
  head.add(sph(0.085, H.ink, [0, 0.035, 0.03], [1.1, 0.8, 1.0], 40));      // bochechas e queixo
  // olhos grandes de desenho animado
  for (const s of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(s * 0.043, 0.11, 0.088); head.add(eg);
    eg.add(sph(0.034, H.eye, [0, 0, 0], [0.9, 1.15, 0.6]));
    const pu = sph(0.015, H.pupil, [0, 0, 0.019], [1, 1.1, 0.45]); eg.add(pu);
    const hl = sph(0.005, H.eye, [0.006, 0.008, 0.026]); pu.add(hl);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 12, 0, Math.PI * 2, 0, 1.2), H.ink);
    lid.scale.set(0.92, 1.18, 0.66); lid.rotation.x = -0.6; eg.add(lid);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.042, 4, 8), H.inkDark);
    brow.rotation.z = Math.PI / 2 + s * 0.15; brow.position.set(s * 0.045, 0.156, 0.1); head.add(brow);
    parts['eye' + s] = eg; parts['pu' + s] = pu; parts['lid' + s] = lid; parts['brow' + s] = brow;
  }
  // boca
  const mouth = sph(0.03, H.mouth, [0, 0.028, 0.104], [1.2, 0.18, 0.4]); head.add(mouth);
  const teeth = sph(0.024, H.teeth, [0, 0.036, 0.103], [1.1, 0.25, 0.35]); head.add(teeth);
  const tongue = sph(0.016, H.tongue, [0, 0.012, 0.11], [1, 0.6, 0.6]); head.add(tongue);
  // capacete romano (gálea) dourado, alto, deixando os olhos livres
  const hel = new THREE.Group(); hel.position.y = 0.128; head.add(hel);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.135, 48, 24, 0, Math.PI * 2, 0, 1.22), H.gold);
  dome.scale.set(1, 1.0, 1.06); hel.add(dome);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.127, 0.01, 10, 64), H.goldDark); band.rotation.x = Math.PI / 2; band.position.y = 0.046; band.scale.set(1, 1.06, 1); hel.add(band);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.012, 8, 40, 2.2), H.gold); brim.rotation.set(Math.PI / 2, 0, Math.PI / 2 - 1.1 + Math.PI); brim.position.set(0, 0.04, 0.008); brim.scale.set(1, 1.08, 1); hel.add(brim);
  const neckG = new THREE.Mesh(new THREE.SphereGeometry(0.15, 40, 12, Math.PI * 0.6, Math.PI * 0.8, 1.15, 0.5), H.gold);
  neckG.material = H.gold.clone(); neckG.material.side = THREE.DoubleSide; neckG.position.set(0, 0.0, -0.005); hel.add(neckG);
  for (const s of [-1, 1]) { // protetores de bochecha, nas laterais
    const cg = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.075, 0.045), H.gold);
    cg.position.set(s * 0.118, -0.025, 0.0); cg.rotation.set(0.12, s * 0.25, s * 0.1); hel.add(cg);
    hel.add(sph(0.007, H.goldDark, [s * 0.118, -0.02, 0.03]));
  }
  // crista vermelha em arco, de frente para trás
  const R = 0.142;
  const rail = new THREE.Mesh(new THREE.TorusGeometry(R, 0.007, 6, 40, 2.5), H.goldDark); rail.rotation.set(0, Math.PI / 2, 0); rail.rotation.z = Math.PI / 2 - 1.25; hel.add(rail);
  rail.rotation.set(-(Math.PI / 2 - 1.25), Math.PI / 2, 0, 'YXZ');
  for (let i = 0; i < 40; i++) {
    const a = -1.15 + 2.45 * i / 39, len = 0.06 + 0.025 * Math.cos(a * 0.8) + 0.008 * Math.sin(i * 2.7);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.034, len, 0.012), H.crest);
    b.position.set(0, Math.cos(a) * (R + len / 2), Math.sin(a) * (R + len / 2)); b.rotation.x = a; b.castShadow = true; hel.add(b);
    if (i % 2 === 0){ const tuft = sph(0.019, H.crest, [0, Math.cos(a) * (R + len), Math.sin(a) * (R + len)], [0.95, 0.8, 1.1], 12); hel.add(tuft); }
  }
  hel.traverse(c => { if (c.isMesh) c.castShadow = c.receiveShadow = true; });
  // expressões: smile, o, scared, tongue, neutral
  function setFace({ mouth: m = 0, smile = 0, tongue: tg = 0, blink = 0, look = [0, 0], brow = 0, wide = 0 } = {}) {
    mouth.scale.set(1.2 + smile * 0.5 - m * 0.3, 0.18 + m * 1.6, 0.4); mouth.position.y = 0.028 - m * 0.012 + smile * 0.004;
    teeth.visible = m > 0.15 || smile > 0.4; teeth.scale.set(1.1 + smile * 0.4, 0.25, 0.35);
    tongue.visible = tg > 0; tongue.position.set(0, 0.012 - tg * 0.02, 0.11 + tg * 0.012);
    for (const s of [-1, 1]) {
      parts['lid' + s].rotation.x = -0.6 - (1 - blink) * 1.1 + wide * 0.35;
      parts['lid' + s].visible = blink > 0.02 || wide < 0.9;
      parts['pu' + s].position.set(look[0] * 0.012, look[1] * 0.01, 0.019);
      parts['eye' + s].scale.setScalar(1 + wide * 0.15);
      parts['brow' + s].position.y = 0.156 + brow * 0.01 + wide * 0.006;
      parts['brow' + s].rotation.z = Math.PI / 2 + s * (0.15 - brow * 0.35);
    }
  }
  setFace({});
  return { head, setFace };
}

export function makeHero() {
  const H = heroMats(), M = materials();
  const h = makeHuman('base');
  const j = h.j;
  // cores: pernas e braços escuros, túnica vermelha
  h.root.traverse(c => {
    if (!c.isMesh) return;
    if (c.material === M.skin) c.material = H.ink;
    else if (c.material === M.cloth) c.material = (c.parent === j.spine || c.parent === j.chest) ? H.red : H.ink;
  });
  // troca a cabeça realista pela cabeça de desenho animado
  for (const c of [...j.head.children]) j.head.remove(c);
  const HH = buildHeroHead(H); j.head.add(HH.head);
  // couraça dourada (lorica) + cinto + tiras de couro
  const g = torsoShell(0.02, 0.5, (y) => 0.02 + 0.012 * Math.sin(Math.max(0, Math.min(1, (y - 0.02) / 0.45)) * Math.PI), { ridge: 0.012 });
  g.translate(0, -0.2, 0); const lor = new THREE.Mesh(g, H.gold); j.chest.add(lor);
  const belt = new THREE.Mesh(torsoShell(-0.03, 0.04, 0.03, { rows: 4 }), H.leather); j.spine.add(belt);
  for (let i = 0; i < 9; i++) { const a = -1.1 + i * 0.275, st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.012), H.leather);
    st.position.set(Math.sin(a) * 0.16, -0.1, Math.cos(a) * 0.13 + 0.01); st.rotation.y = a; j.spine.add(st);
    const stud = sph(0.008, H.gold, [Math.sin(a) * 0.165, -0.17, Math.cos(a) * 0.135 + 0.012]); j.spine.add(stud); }
  for (const s of [1, -1]) { const k = s > 0 ? 'l' : 'r'; // ombreiras douradas
    for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.085 + i * 0.006, 32, 8, 0, Math.PI * 2, i * 0.3, 0.45), i % 2 ? H.goldDark : H.gold);
      p.material = p.material.clone(); p.material.side = THREE.DoubleSide; p.rotation.z = -s * 0.4; j[k + 'Sh'].add(p); }
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), H.leather); sand.position.y = 0.06; j[k + 'An'].add(sand); }
  // capa vermelha (malha animada)
  const capeGeo = new THREE.PlaneGeometry(0.5, 1.05, 12, 24); capeGeo.translate(0, -0.525, 0);
  const base = capeGeo.attributes.position.array.slice();
  const cape = new THREE.Mesh(capeGeo, H.redCape); cape.castShadow = cape.receiveShadow = true;
  cape.position.set(0, 0.3, -0.13); j.chest.add(cape);
  const clasp = sph(0.022, H.gold, [0, 0.3, 0.12]); for (const s of [-1, 1]){ const c = clasp.clone(); c.position.x = s * 0.15; j.chest.add(c); }
  h.root.traverse(c => { if (c.isMesh){ c.castShadow = true; c.receiveShadow = true; } });
  function tickCape(t, wind = 1, back = 0) {
    const p = capeGeo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const x0 = base[i], y0 = base[i + 1], d = -y0 / 1.05; // 0 no topo, 1 embaixo
      const w = Math.sin(t * 3.1 + d * 4 + x0 * 5) * 0.035 * wind + Math.sin(t * 5.3 + d * 7) * 0.012 * wind;
      p[i] = x0 * (1 + d * 0.55) + Math.sin(t * 2.2 + d * 3) * 0.02 * wind * d;
      p[i + 1] = y0;
      p[i + 2] = -d * (0.13 + back) - d * d * 0.05 + w * d - Math.abs(x0) * 0.08;
    }
    capeGeo.attributes.position.needsUpdate = true; capeGeo.computeVertexNormals();
  }
  tickCape(0);
  return Object.assign(h, { setFace: HH.setFace, tickCape, setMouth(v){ HH.setFace({ mouth: v }); } });
}
