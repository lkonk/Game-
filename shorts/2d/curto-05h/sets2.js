// Cenários 2: cidade de dia (avenida, praça, escola, alto-falante, ônibus, viatura), cozinha, banheiro, frasco, raio X e Pripyat vazia.
import { THREE, scene, mat, basic, add, flat, box, block, tree, sprite, mists, dust, beams, rnd, V, TX, FAC_DAY, glowTex, stripeTex, cv, mkTex, room } from './lib.js';

/* ---------- ônibus (de frente para a câmera, rodas giram) ---------- */
export function busMesh(parent) { const g = new THREE.Group(), side = mat({ map: TX.bus }), yel = mat({ color: '#e8bc40', roughness: 0.6 }), dark = mat({ color: '#2a2a2a' });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.6, 10.4), [side, side, mat({ color: '#d8ae3a' }), dark, yel, yel]); body.position.y = 1.8; g.add(body);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.46, 1.2, 0.5), yel); nose.position.set(0, 1.05, 5.4); g.add(nose);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.15), mat({ color: '#3e5864', roughness: 0.15, metalness: 0.5 })); glass.position.set(0, 2.45, 5.21); g.add(glass);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.28), new THREE.MeshBasicMaterial({ color: '#ffe8a0' })); sign.position.set(0, 2.92, 5.215); g.add(sign);
  const bump = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 0.3), dark); bump.position.set(0, 0.55, 5.65); g.add(bump);
  for (const hx of [-0.85, 0.85]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.15, 14), new THREE.MeshBasicMaterial({ color: '#fff6d0' })); l.position.set(hx, 1.05, 5.66); g.add(l); }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), new THREE.MeshBasicMaterial({ color: '#10181a' })); door.position.set(1.26, 1.5, 3.4); door.rotation.y = Math.PI / 2; g.add(door);
  const wheels = []; for (const [wx, wz] of [[-1.2, 3.4], [1.2, 3.4], [-1.2, -3.3], [1.2, -3.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 18), dark); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.5, wz); g.add(w);
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.7, 0.12), mat({ color: '#9a9a9a' })); hub.position.set(wx * 1.15, 0.5, wz); g.add(hub); wheels.push(hub); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); parent.add(g); return { g, wheels }; }
// viatura de polícia com sirene azul e vermelha
function policeCar(parent) { const g = new THREE.Group(), white = mat({ color: '#e8e8e2', roughness: 0.5 }), dark = mat({ color: '#2a2a2a' });
  box(g, 1.9, 0.8, 4.4, white, 0, 0.75, 0); box(g, 1.7, 0.7, 2.2, mat({ color: '#6a8ea0', roughness: 0.2, metalness: 0.4 }), 0, 1.45, -0.2); box(g, 1.92, 0.22, 4.42, mat({ color: '#2a5ab0' }), 0, 0.72, 0);
  for (const [wx, wz] of [[-0.95, 1.4], [0.95, 1.4], [-0.95, -1.4], [0.95, -1.4]]) { const w = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 16), dark), wx, 0.38, wz); w.rotation.z = Math.PI / 2; }
  const lb = box(g, 0.5, 0.2, 0.34, mat({ color: '#1a2a5a', emissive: '#2a5aff', emissiveIntensity: 2 }), -0.35, 1.9, -0.2), lr = box(g, 0.5, 0.2, 0.34, mat({ color: '#5a1a1a', emissive: '#ff2a2a', emissiveIntensity: 2 }), 0.35, 1.9, -0.2);
  const pb = new THREE.PointLight('#3a6aff', 0, 14, 1.6), pr = new THREE.PointLight('#ff3030', 0, 14, 1.6); pb.position.set(-0.4, 2.2, 0); pr.position.set(0.4, 2.2, 0); g.add(pb, pr); parent.add(g);
  return { g, update(t) { const ph = Math.floor(t * 7) % 2; lb.material.emissiveIntensity = ph ? 3 : 0.2; lr.material.emissiveIntensity = ph ? 0.2 : 3; pb.intensity = ph ? 40 : 0; pr.intensity = ph ? 0 : 40; } }; }

/* ---------- cidade de dia: avenida a leste (x=14), praça de lajotas, prefeitura de tijolo com alto-falante, escola, prédios, árvores ---------- */
export function buildTown() {
  const g = new THREE.Group(); scene.add(g);
  flat(g, new THREE.PlaneGeometry(400, 400), mat({ map: TX.tiles }), 0, 0, 0); flat(g, new THREE.PlaneGeometry(12, 400), mat({ map: TX.road }), 14, 0.02, 0);
  for (const lx of [7.85, 20.15]) box(g, 0.3, 0.2, 400, mat({ color: '#c8c0b0' }), lx, 0.1, 0);
  for (let z = -190; z < 190; z += 6) flat(g, new THREE.PlaneGeometry(0.22, 2.6), mat({ color: '#e8e4d8' }), 14, 0.03, z);
  flat(g, new THREE.PlaneGeometry(60, 400), mat({ map: TX.grass }), 54, 0.01, 0);
  const bl = []; const B = (x, z, w, h, d, o) => bl.push(block(g, x, z, w, h, d, { tex: FAC_DAY, ...o }));
  B(-16, -38, 26, 12, 12); B(-36, -6, 12, 28, 30); B(36, -48, 24, 18, 12); B(-58, -78, 34, 16, 12); B(42, -12, 12, 22, 28); B(-70, -40, 14, 40, 14); B(60, -90, 22, 26, 12); B(-30, 30, 20, 20, 12); B(-12, -110, 30, 30, 12);
  const hall = add(g, new THREE.Mesh(new THREE.BoxGeometry(16, 7, 8), [mat({ map: TX.brick }), mat({ map: TX.brick }), mat({ color: '#6a4a3a' }), mat({ color: '#6a4a3a' }), mat({ map: TX.brick }), mat({ map: TX.brick })]), -12, 3.5, -16);
  // escola: bloco claro com porta e faixa de janelas, de frente para a avenida (x+)
  const [sc, sx] = cv(512, 256); sx.fillStyle = '#d8c8a0'; sx.fillRect(0, 0, 512, 256); for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) { sx.fillStyle = '#4a6a78'; sx.fillRect(18 + i * 70, 24 + j * 100, 44, 62); sx.fillStyle = 'rgba(200,235,245,.35)'; sx.fillRect(22 + i * 70, 28 + j * 100, 14, 54); sx.fillStyle = '#e8e0cc'; sx.fillRect(38 + i * 70, 24 + j * 100, 3, 62); }
  sx.fillStyle = '#5a3a24'; sx.fillRect(236, 160, 40, 96); sx.fillStyle = '#c84a3a'; sx.fillRect(0, 0, 512, 10); const stex = mkTex(sc);
  const school = add(g, new THREE.Mesh(new THREE.BoxGeometry(10, 8, 26), [mat({ map: stex }), mat({ color: '#b8a888' }), mat({ color: '#8a5a44' }), mat({ color: '#6a6a60' }), mat({ color: '#c8b890' }), mat({ color: '#c8b890' })]), -2.5, 4, 14); school.visible = true; school.userData.s = 1;
  const sway = []; const trees = [];
  for (let i = 0; i < 9; i++) trees.push(tree(g, -32 + i * 4.3 + rnd(), -25 + rnd() * 2, 0.9 + rnd() * 0.4)); for (let z = -120; z < 40; z += 9) trees.push(tree(g, 23.2, z, 1.1)); for (let z = -120; z < 40; z += 12) trees.push(tree(g, 5.2, z - 4, 0.9));
  trees.forEach(t => { t.userData.s0 = t.scale.x; sway.push([t, rnd() * 6]); });
  // alto-falante num poste, em frente à prefeitura
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 7, 8), mat({ color: '#3a4448', metalness: 0.4, roughness: 0.6 })), -4, 3.5, -8);
  const horns = []; for (const sd of [-1, 1]) { const h = add(g, new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 14, 1, true), mat({ color: '#c8ccc4', metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide })), -4 + sd * 0.55, 6.6, -8); h.rotation.z = sd * Math.PI / 2; horns.push(h); }
  const waves = []; for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 40, 1, -0.9, 1.8), new THREE.MeshBasicMaterial({ color: '#fff4d0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); g.add(m); waves.push({ m, sd, k }); }
  // comboio de ônibus numa faixa, viatura, ponto de ônibus parado
  const buses = Array.from({ length: 8 }, () => busMesh(g)); const police = policeCar(g); const stopBus = busMesh(g); stopBus.g.position.set(11.4, 0, -14); stopBus.g.rotation.y = 0;
  const smokeMat = new THREE.SpriteMaterial({ map: glowTex, color: '#8a8478', transparent: true, opacity: 0.25, depthWrite: false }); const smoke = Array.from({ length: 48 }, () => { const s = new THREE.Sprite(smokeMat.clone()); g.add(s); return s; });
  const moss = trees.slice(); const mist = mists(g, 30, { x: 0, y: 0.3, z: -40, w: 90, h: 1.6, d: 90 }, '#f4dcb8', 0.2);
  const bm = beams(g, [[-6, 9, -10, 1.6], [-1, 8, -4, 0.9], [4, 10, -14, 2.2], [-10, 9, 2, 1.2], [10, 11, -6, 1.8], [16, 9, -22, 2.4], [8, 8, 6, 1.1], [-3, 12, -22, 2.6]]);
  const dst = dust(g, 700, { x: 0, y: 0, z: -20, w: 60, h: 14, d: 60 }); const leafMat = new THREE.MeshStandardMaterial({ color: '#c89a3a', side: THREE.DoubleSide, roughness: 0.8 });
  const leaves = Array.from({ length: 50 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.08), leafMat); m.castShadow = true; g.add(m); return { m, b: [(rnd() - 0.5) * 30, rnd() * 9, -20 + rnd() * 30, rnd() * 6] }; });
  return { g, buses, police, stopBus, horns, waves, smoke, trees, bl, sway, mist, bm, dst, leaves, school,
    update(t, o = {}) { const BV = 7.5; buses.forEach((b, i) => { const on = o.convoy; b.g.visible = !!on; if (!on) return; const z = -120 + i * 16 + (o.convoyT ?? t) * BV; b.g.position.set(16.6, Math.sin(t * 11 + i) * 0.012, z); b.wheels.forEach(w => { w.rotation.x = -(o.convoyT ?? t) * BV / 0.5; });
        for (let k = 0; k < 6; k++) { const s = smoke[i * 6 + k], a = ((t * 0.9 + k / 6) % 1); s.visible = !!on; s.position.set(17.4 + a * 0.6, 0.5 + a * 1.4, z - 5.3 - a * 2.0); s.scale.setScalar(0.4 + a * 2.2); s.material.opacity = 0.28 * (1 - a); } });
      police.g.visible = o.police != null; if (o.police != null) { police.g.position.set(lerpC(2.2, 30, o.police), 0, 0); police.g.position.set(16.0, 0, lerpC(40, -40, o.police)); police.g.rotation.y = Math.PI; police.update(t); }
      stopBus.g.visible = !!o.stop; if (o.stop) stopBus.wheels.forEach(w => { w.rotation.x = 0; });
      for (const w of waves) { const a = ((t * 1.4 + w.k / 4) % 1), on = o.speaker ? 1 : 0; w.m.position.set(-4 + w.sd * (1.1 + a * 1.2), 6.6, -8); w.m.lookAt(o.cam || new THREE.Vector3(0, 6, 20)); w.m.rotateZ(w.sd > 0 ? 0 : Math.PI); w.m.scale.setScalar(0.4 + a * 1.6); w.m.material.opacity = on * 0.5 * (1 - a); }
      horns.forEach((h, i) => h.scale.setScalar(1 + (o.speaker ? 0.04 * Math.abs(Math.sin(t * 30 + i)) : 0)));
      const age = o.age || 0; for (const tr of trees) { const s = tr.userData.s0 * (1 + age * 1.1); tr.scale.setScalar(s); tr.userData.leaf.color.setHSL(0.24 - age * 0.04, 0.45 - age * 0.15, 0.32 - age * 0.12); }
      for (const b of bl) for (const m of b.userData.mats) m.color.setRGB(1 - age * 0.35, 1 - age * 0.3, 1 - age * 0.42);
      for (const [tr, ph] of sway) tr.rotation.z = Math.sin(t * 1.3 + ph) * 0.02;
      mist.update(t, o.mist ?? 1); bm.update(t); for (const b of bm.arr) b.m.visible = !!o.beams; dst.update(t);
      for (const l of leaves) { const [x, y, z, ph] = l.b, yy = ((y - t * 0.7) % 9 + 9) % 9; l.m.position.set(x + Math.sin(t * 1.4 + ph) * 0.8 + t * 0.5, yy, z + Math.cos(t + ph) * 0.4); l.m.rotation.set(t * 3 + ph, t * 2.2 + ph, t * 1.7); l.m.visible = o.leaves !== false; } } };
}
const lerpC = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));

/* ---------- cozinha: mesa, rádio, geladeira com leite, pasta de documentos ---------- */
export function buildKitchen() {
  const g = new THREE.Group(); scene.add(g); const W = 9, D = 9, H = 3.2;
  const [oc, ox] = cv(256, 256); const og = ox.createLinearGradient(0, 0, 0, 256); og.addColorStop(0, '#9cc4d4'); og.addColorStop(1, '#e8e0c4'); ox.fillStyle = og; ox.fillRect(0, 0, 256, 256); ox.fillStyle = '#7a8a86'; for (let i = 0; i < 8; i++) ox.fillRect(i * 34, 150 - (i * 37 % 60), 28, 120); const otex = new THREE.CanvasTexture(oc); otex.colorSpace = THREE.SRGBColorSpace;
  const r = room(g, { w: W, d: D, h: H, win: [0, 1.9, 2.6, 1.6], winTex: otex, winColor: '#ffffff', wallColor: '#c8d4c4' }); g.position.set(0, 0, 0);
  const wd = mat({ map: TX.wood, color: '#a88a68' }); box(g, 3.2, 0.12, 1.4, wd, 0, 1.0, -2.6); for (const [lx, lz] of [[-1.4, -3.1], [1.4, -3.1], [-1.4, -2.1], [1.4, -2.1]]) box(g, 0.12, 1.0, 0.12, wd, lx, 0.5, lz);
  const radio = new THREE.Group(); g.add(radio); radio.position.set(0.9, 1.06, -2.6); box(radio, 0.9, 0.55, 0.3, mat({ color: '#7a5030' }), 0, 0.28, 0); const sp = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), mat({ color: '#2a2220' })); sp.position.set(-0.22, 0.28, 0.16); radio.add(sp); box(radio, 0.36, 0.14, 0.02, basic({ color: '#e8d8a0' }), 0.2, 0.38, 0.16); box(radio, 0.02, 0.5, 0.02, mat({ color: '#9a9a9a' }), 0.3, 0.7, 0).rotation.z = -0.4;
  const [xc, xx] = cv(128, 128); xx.strokeStyle = '#e0423a'; xx.lineWidth = 10; xx.lineCap = 'round'; xx.beginPath(); xx.moveTo(24, 24); xx.lineTo(104, 104); xx.moveTo(104, 24); xx.lineTo(24, 104); xx.stroke(); xx.beginPath(); xx.arc(64, 64, 58, 0, 7); xx.stroke(); const xm = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(xc), transparent: true })); xm.position.set(0.9, 1.9, -2.2); g.add(xm);
  // geladeira
  const fr = new THREE.Group(); fr.position.set(-3.0, 0, -3.2); g.add(fr); box(fr, 1.3, 2.4, 1.0, mat({ color: '#e8e6dc', roughness: 0.4 }), 0, 1.2, 0); box(fr, 1.1, 2.2, 0.1, mat({ color: '#f2f4f2' }), 0, 1.2, 0.45); for (const sy of [0.6, 1.2, 1.8]) box(fr, 1.1, 0.04, 0.8, mat({ color: '#b8c4c8' }), 0, sy, 0.1);
  const door = box(fr, 0.1, 2.3, 1.0, mat({ color: '#d8d4c8' }), 0.65, 1.2, 0.9); door.rotation.y = -1.2; door.position.set(1.1, 1.2, 0.95);
  const bottles = []; for (const [bx, by] of [[-0.25, 1.28], [0.1, 1.28], [-0.1, 0.68]]) { const b = add(fr, new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.42, 14), mat({ color: '#f4f4ee', roughness: 0.3, emissive: '#4aff6a', emissiveIntensity: 0 })), bx, by + 0.1, 0.45); const c = add(fr, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), mat({ color: '#c8a030' })), bx, by + 0.34, 0.45); bottles.push(b); }
  const fl = new THREE.PointLight('#fffbe8', 6, 7, 1.6); fl.position.set(-3, 1.8, -2.4); g.add(fl);
  // pasta de documentos (sobre a mesa)
  const folder = box(g, 0.7, 0.05, 0.5, mat({ color: '#b08454' }), -0.4, 1.09, -2.6); box(g, 0.3, 0.02, 0.2, mat({ color: '#8e1e22' }), -0.4, 1.12, -2.6); const seal = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12), mat({ color: '#e2a83a', emissive: '#a8721e', emissiveIntensity: 0.6 })), -0.4, 1.14, -2.6);
  return { g, bottles, folder, update(t, o = {}) { bottles.forEach(b => { b.material.emissiveIntensity = (o.glow || 0) * 1.4; }); radio.rotation.y = Math.sin(t * 0.4) * 0.03; } };
}

/* ---------- banheiro: azulejo, pia, espelho, relógio com 04:10 ---------- */
export function buildBath() {
  const g = new THREE.Group(); scene.add(g); const W = 7, D = 8, H = 3.2;
  room(g, { w: W, d: D, h: H, wallTex: TX.tile, floorTex: TX.tile, floorColor: '#9ab0b0', wallColor: '#b8d0d0' });
  const sink = new THREE.Group(); sink.position.set(0, 0, -2.9); g.add(sink); add(sink, new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.9, 14), mat({ color: '#f2f4f2', roughness: 0.3 })), 0, 0.45, 0);
  const basin = add(sink, new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat({ color: '#f6f8f6', roughness: 0.25, side: THREE.DoubleSide })), 0, 1.0, 0.1); basin.rotation.x = Math.PI; basin.scale.y = 0.5; basin.position.y = 1.18;
  add(sink, new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), mat({ color: '#b8c0c4', metalness: 0.8, roughness: 0.2 })), 0, 1.4, -0.25); const spout = box(sink, 0.04, 0.04, 0.3, mat({ color: '#b8c0c4', metalness: 0.8, roughness: 0.2 }), 0, 1.6, -0.1);
  const mir = box(g, 1.6, 1.3, 0.05, mat({ color: '#b8d8e8', metalness: 0.1, roughness: 0.15, emissive: '#6a8a9a', emissiveIntensity: 0.5 }), 0, 2.2, -3.9); box(g, 1.7, 1.4, 0.04, mat({ color: '#d8d4c8' }), 0, 2.2, -3.94);
  const water = Array.from({ length: 18 }, () => { const s = sprite(sink, '#bfe6ff', 0.12, 0.8, 0, 1.5, -0.1, glowTex, true); return s; });
  const [cc, cx] = cv(256, 128); const cm = new THREE.CanvasTexture(cc); cm.colorSpace = THREE.SRGBColorSpace; const clk = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshBasicMaterial({ map: cm })); clk.position.set(2.0, 1.9, -3.25); g.add(clk); box(g, 0.8, 0.45, 0.5, mat({ color: '#2a201c' }), 2.0, 1.9, -3.5);
  cx.fillStyle = '#100808'; cx.fillRect(0, 0, 256, 128); cx.font = '800 92px RC'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#ff4a30'; cx.fillText('04:10', 128, 68); cm.needsUpdate = true;
  return { g, clk, update(t, on = 1) { water.forEach((s, i) => { const k = ((t * 1.6 + i / water.length) % 1); s.visible = on > 0; s.position.set(Math.sin(i * 2.4) * 0.05, 1.55 - k * 0.38, -0.1 + k * 0.02); s.material.opacity = 0.8 * (1 - k * 0.3); }); } };
}

/* ---------- frasco de leite com iodo radioativo ---------- */
export function buildBottle() {
  const g = new THREE.Group(); scene.add(g);
  flat(g, new THREE.PlaneGeometry(40, 40), mat({ map: TX.wood, color: '#8a7a68' }), 0, 0, 0); box(g, 40, 18, 0.3, mat({ map: TX.paper, color: '#8a9a90' }), 0, 9, -3.6);
  const pts = [[0, 0], [0.5, 0], [0.52, 0.2], [0.5, 1.7], [0.42, 2.0], [0.2, 2.35], [0.17, 2.7], [0.2, 2.78], [0, 2.78]].map(([x, y]) => new THREE.Vector2(x, y));
  const bottle = add(g, new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mat({ color: '#f4f6f0', roughness: 0.18, emissive: '#4aff6a', emissiveIntensity: 0 })), 0, 0, 0);
  const cap = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 14), mat({ color: '#c8a030' })), 0, 2.86, 0); const label = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.535, 0.535, 0.6, 24, 1, true), mat({ color: '#5a8ad8' })), 0, 0.9, 0);
  const grn = dust(g, 220, { x: 0, y: 0, z: 0, w: 5, h: 5.5, d: 3 }, '#9aff7a', 0.22, 0.9, -0.5, 0); const glow = sprite(g, '#6aff7a', 6, 0, 0, 1.3, 0.3);
  const pl = new THREE.PointLight('#7aff8a', 0, 14, 1.4); pl.position.set(0, 1.4, 1.2); g.add(pl);
  return { g, update(t, k) { bottle.material.emissiveIntensity = k * 0.9; glow.material.opacity = k * 0.22 * (0.8 + 0.2 * Math.sin(t * 7)); pl.intensity = k * 10; grn.update(t); grn.pts.material.opacity = 0.9; bottle.rotation.y = t * 0.3; label.rotation.y = t * 0.3; } };
}

/* ---------- raio X: silhueta azul com a tireoide verde brilhando ---------- */
export function buildXray() {
  const g = new THREE.Group(); scene.add(g);
  const [gc, gx] = cv(512); gx.fillStyle = '#06121c'; gx.fillRect(0, 0, 512, 512); gx.strokeStyle = 'rgba(120,200,255,.14)'; gx.lineWidth = 2; for (let i = 0; i < 512; i += 32) { gx.beginPath(); gx.moveTo(i, 0); gx.lineTo(i, 512); gx.moveTo(0, i); gx.lineTo(512, i); gx.stroke(); }
  const wall = box(g, 40, 30, 0.2, new THREE.MeshBasicMaterial({ map: mkTex(gc, 6, 4), color: '#ffffff' }), 0, 8, -3); const sc = sprite(g, '#3a9aff', 14, 0.2, 0, 3, -2.8);
  const thy = new THREE.Group(); g.add(thy); for (const sd of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: '#aaff8a' })); l.scale.set(0.9, 1.3, 0.8); l.position.set(sd * 0.14, 0, 0); l.rotation.z = sd * 0.3; thy.add(l); }
  const halo = sprite(thy, '#7aff7a', 2.2, 0.6, 0, 0, 0); const motes = dust(g, 160, { x: 0, y: 0, z: -1, w: 1.2, h: 3, d: 0.6 }, '#aaff8a', 0.07, 0.9, 0.5, 0);
  return { g, thy, halo, update(t) { halo.material.opacity = 0.5 + 0.3 * Math.sin(t * 8); motes.update(t); } };
}

/* ---------- Pripyat vazia: roda-gigante, prédios mortos, árvores grandes, névoa ---------- */
export function buildPripyat() {
  const g = new THREE.Group(); scene.add(g);
  flat(g, new THREE.PlaneGeometry(600, 600), mat({ map: TX.grass, color: '#7a8a6a' }), 0, 0, 0); flat(g, new THREE.PlaneGeometry(14, 600), mat({ map: TX.road, color: '#5a5a54' }), 0, 0.03, 0);
  for (const [x, z, w, h, d] of [[-34, -50, 22, 26, 14], [-8, -70, 26, 30, 14], [30, -64, 22, 22, 14], [58, -40, 14, 28, 20], [-62, -20, 14, 24, 22], [-26, -92, 30, 34, 12], [20, -100, 24, 28, 12]]) block(g, x, z, w, h, d, { tex: FAC_DAY, color: '#767a6c' });
  // roda-gigante (centro em y=11)
  const wheel = new THREE.Group(); wheel.position.set(0, 11.5, -26); g.add(wheel); const metal = mat({ color: '#b89a38', roughness: 0.6, metalness: 0.5 });
  for (const zz of [-0.5, 0.5]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.12, 8, 56), metal); rim.position.z = zz; rim.castShadow = true; wheel.add(rim); }
  const cabins = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 9.5, 5), metal); sp.position.set(Math.cos(a) * 4.75, Math.sin(a) * 4.75, 0); sp.rotation.z = a + Math.PI / 2; wheel.add(sp);
    const cab = new THREE.Group(); cab.position.set(Math.cos(a) * 9.5, Math.sin(a) * 9.5, 0); const cb = box(cab, 1.5, 1.2, 1.3, mat({ color: i % 2 ? '#d8a02a' : '#c8503a', roughness: 0.7 }), 0, -0.9, 0); box(cab, 1.4, 0.5, 1.2, mat({ color: '#4a6a78' }), 0, -0.75, 0); box(cab, 0.06, 0.8, 0.06, metal, 0, -0.15, 0); wheel.add(cab); cabins.push([cab, a]); }
  for (const sx of [-1, 1]) { const leg = box(g, 0.35, 15, 0.35, metal, sx * 5.2, 7, -26 + 0.0); leg.rotation.z = -sx * 0.32; box(g, 0.3, 15, 0.3, metal, sx * 5.2, 7, -26 + 1.2).rotation.z = -sx * 0.32; }
  const trees = []; for (let i = 0; i < 30; i++) { const a = rnd() * Math.PI * 2, r = 12 + rnd() * 50; trees.push(tree(g, Math.cos(a) * r, -22 + Math.sin(a) * r * 0.7, 1.2 + rnd() * 1.6, { h: 0.27, s: 0.35, l: 0.26 })); }
  const mist = mists(g, 36, { x: 0, y: 0.6, z: -30, w: 90, h: 3, d: 90 }, '#d8e0d8', 0.28); const dst = dust(g, 400, { x: 0, y: 0, z: -20, w: 50, h: 14, d: 50 }, '#e8f0e4', 0.1, 0.7, 0.05, 0.1);
  return { g, wheel, cabins, trees, update(t) { wheel.rotation.z = t * 0.13; for (const [c, a] of cabins) { c.rotation.z = -wheel.rotation.z; } mist.update(t, 1); dst.update(t); for (const tr of trees) tr.rotation.z = Math.sin(t * 1.1 + tr.position.x) * 0.02; } };
}
