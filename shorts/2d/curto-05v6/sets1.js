// Curto 5 (híbrido v2): quarto à noite e cidade (praça, avenida, ônibus, viatura, alto-falante) de dia, de noite e envelhecida.
import { panelBlock, nightFacades, reactor, lampPost, streetDecals, kiosk, fence, fogSheets, smoke } from '../hib2/ext.js';
import { THREE, scene, V, cv, tex, rnd, brick, planks, plaster, fabric, stone, M, texMat, put, rbox, box, cyl, plane, curtain, windowFrame, tree, motes, glowTex } from '../hib2/lib.js';

const dirLight = (g, c, i, pos, tgt, size, map = 2048) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...pos); l.target.position.set(...tgt); l.castShadow = true; l.shadow.mapSize.set(map, map);
  Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 120 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; g.add(l, l.target); return l; };
export const sprite = (g, color, size, op, x, y, z) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); s.position.set(x, y, z); g.add(s); return s; };

/* ======================= QUARTO À NOITE ======================= */
function reactorCanvas(on) { const [c, r] = cv(512, 1024), CX = 256, BY = 820;
  if (on) { let g = r.createRadialGradient(CX, BY - 40, 10, CX, BY - 40, 300); g.addColorStop(0, 'rgba(255,150,80,.85)'); g.addColorStop(0.4, 'rgba(200,90,120,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); r.fillStyle = g; r.fillRect(0, 0, 512, 1024);
    g = r.createLinearGradient(CX - 70, 0, CX + 70, 0); g.addColorStop(0, 'rgba(160,215,255,0)'); g.addColorStop(0.5, 'rgba(215,240,255,.95)'); g.addColorStop(1, 'rgba(160,215,255,0)'); r.fillStyle = g; r.beginPath(); r.moveTo(CX - 22, BY - 60); r.lineTo(CX - 80, 0); r.lineTo(CX + 80, 0); r.lineTo(CX + 22, BY - 60); r.fill(); }
  r.fillStyle = '#1c1e2a'; r.fillRect(CX - 170, BY - 70, 340, 160); r.fillRect(CX - 90, BY - 120, 120, 60); r.fillRect(CX + 90, BY - 250, 40, 200); r.fillStyle = '#c83a2e'; for (let k = 0; k < 7; k++) r.fillRect(CX + 90, BY - 240 + k * 26, 40, 11);
  if (on) for (let k = 0; k < 14; k++) { r.fillStyle = `rgba(255,${110 + rnd() * 100},50,${0.55 + rnd() * 0.4})`; r.beginPath(); r.arc(CX - 80 + rnd() * 160, BY - 80 + rnd() * 30, 8 + rnd() * 22, 0, 7); r.fill(); }
  else { r.fillStyle = '#ff3a2a'; r.beginPath(); r.arc(CX + 110, BY - 256, 6, 0, 7); r.fill(); }
  r.fillStyle = '#ffd890'; for (let k = 0; k < 10; k++) r.fillRect(CX - 150 + k * 30, BY - 20, 12, 14); return tex(c); }
export function nightCity(w = 2048, h = 1024) { const [c, x] = cv(w, h); let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#050b18'); g.addColorStop(0.55, '#14294a'); g.addColorStop(0.75, '#2a3c5a'); g.addColorStop(1, '#0a1220'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 220; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.6})`; x.fillRect(rnd() * w, rnd() * h * 0.5, 2, 2); }
  for (const [y0, col, lit, n] of [[0.74, '#16203a', 0.25, 22], [0.8, '#0e1528', 0.45, 18]]) for (let i = 0; i < n; i++) { const bw = 60 + rnd() * 120, bh = 80 + rnd() * 200, bx = rnd() * w, Y = y0 * h; x.fillStyle = col; x.fillRect(bx, Y - bh, bw, bh + 300);
    for (let wy = Y - bh + 12; wy < Y + 160; wy += 22) for (let wx = bx + 8; wx < bx + bw - 10; wx += 18) if (rnd() < lit) { x.fillStyle = rnd() < 0.8 ? '#ffcf7a' : '#bfe0ff'; x.fillRect(wx, wy, 8, 11); } }
  return tex(c); }
export function buildBedroom() {
  const R = new THREE.Group(); scene.add(R); const W = 5, H = 2.9, D = 5;
  plane(R, W, D, texMat(planks({ hue: 26, sat: 38, lit: 40, ph: 96 }), 2.2, 2.2, { roughness: 0.6, bumpScale: 1.5 }), 0, 0, 0, -Math.PI / 2);
  const wp = plaster({ color: '#5f7a80', stripes: [48, 'rgba(255,255,255,.035)', 'rgba(255,255,255,.05)'] });
  const wall = (w) => { const m = wp.map.clone(); m.needsUpdate = true; m.repeat.set(w / 1.6, H / 1.6); return M({ map: m, roughness: 0.9 }); };
  const wx = 0.3, wy = 1.55, ww = 1.7, wh = 1.45, z0 = -D / 2;
  box(R, (W / 2 + wx - ww / 2), H, 0.2, wall(2), -W / 2 + (W / 2 + wx - ww / 2) / 2, H / 2, z0); box(R, (W / 2 - wx - ww / 2), H, 0.2, wall(2), W / 2 - (W / 2 - wx - ww / 2) / 2, H / 2, z0);
  box(R, ww, wy - wh / 2, 0.2, wall(1), wx, (wy - wh / 2) / 2, z0); box(R, ww, H - wy - wh / 2, 0.2, wall(1), wx, H - (H - wy - wh / 2) / 2, z0);
  box(R, 0.2, H, D, wall(4), -W / 2, H / 2, 0); box(R, 0.2, H, D, wall(4), W / 2, H / 2, 0); box(R, W, 0.1, D, M({ color: '#d8d2c4' }), 0, H, 0); box(R, W, H, 0.2, wall(4), 0, H / 2, D / 2);
  rbox(R, W, 0.12, 0.04, M({ color: '#e8e0d0' }), 0, 0.06, z0 + 0.12, 0.01); rbox(R, 0.04, 0.12, D, M({ color: '#e8e0d0' }), -W / 2 + 0.12, 0.06, 0, 0.01);
  windowFrame(R, ww, wh, wx, wy, z0 + 0.02, { frame: '#e8e0cc', glass: '#9ac0e0' });
  curtain(R, 0.75, 2.3, '#8c3a34', wx - ww / 2 - 0.3, 1.5, z0 + 0.22); curtain(R, 0.75, 2.3, '#8c3a34', wx + ww / 2 + 0.3, 1.5, z0 + 0.22);
  cyl(R, 0.02, 0.02, 2.9, M({ color: '#b89a5a', metalness: 0.6, roughness: 0.35 }), wx, 2.68, z0 + 0.22).rotation.z = Math.PI / 2;
  const bd = plane(R, 36, 18, new THREE.MeshBasicMaterial({ map: nightCity(), fog: false }), -17.5, 3.6, -22); bd.material.map.wrapS = THREE.ClampToEdgeWrapping;
  const rOff = plane(R, 7, 14, new THREE.MeshBasicMaterial({ map: reactorCanvas(false), transparent: true, fog: false, depthWrite: false }), -5.6, 3.4, -21.7);
  const rOn = plane(R, 7, 14, new THREE.MeshBasicMaterial({ map: reactorCanvas(true), transparent: true, fog: false, depthWrite: false }), -5.6, 3.4, -21.6);
  const boom = sprite(R, '#ffc890', 30, 0, -5.6, 0.2, -21.4); const boomBlue = sprite(R, '#a8d8ff', 18, 0, -5.6, 3, -21.4);
  const wood = texMat(planks({ hue: 22, sat: 42, lit: 34, ph: 256 }), 1, 1, { roughness: 0.55, bumpScale: 0.6 });
  rbox(R, 1.5, 0.35, 2.3, wood, 1.6, 0.25, 0.3, 0.05); rbox(R, 1.55, 1.1, 0.12, wood, 1.6, 0.55, -0.85, 0.05);
  rbox(R, 1.4, 0.24, 2.15, M({ color: '#ece6da', roughness: 0.95 }), 1.6, 0.52, 0.35, 0.1);
  rbox(R, 1.46, 0.16, 1.5, M({ color: '#3e5f96', roughness: 1, map: fabric({ color: '#3e5f96' }).map }), 1.6, 0.68, 0.7, 0.08);
  rbox(R, 0.9, 0.2, 0.45, M({ color: '#f4f0e8', roughness: 1 }), 1.6, 0.74, -0.55, 0.1);
  const brass = M({ color: '#c8a050', metalness: 0.7, roughness: 0.3 });
  rbox(R, 0.55, 0.6, 0.45, wood, -1.35, 0.3, -1.45, 0.03); rbox(R, 0.5, 0.04, 0.03, brass, -1.35, 0.42, -1.22, 0.01);
  cyl(R, 0.09, 0.12, 0.05, brass, -1.5, 0.63, -1.5); cyl(R, 0.015, 0.015, 0.36, brass, -1.5, 0.82, -1.5);
  put(R, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 0.22, 24, 1, true), M({ color: '#f2d9a8', emissive: '#ffb860', emissiveIntensity: 1.6, side: THREE.DoubleSide, roughness: 1 })), -1.5, 1.06, -1.5);
  const lamp = new THREE.PointLight('#ffb468', 9, 9, 1.6); lamp.position.set(-1.5, 1.02, -1.5); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002; R.add(lamp);
  const [cc, cx] = cv(256, 128); const clkTex = tex(cc); const drawClk = (s) => { cx.fillStyle = '#120a08'; cx.fillRect(0, 0, 256, 128); cx.font = '800 96px RC, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#ff4a30'; cx.fillText(Math.floor(s * 2) % 2 ? '01 23' : '01:23', 128, 68); clkTex.needsUpdate = true; }; drawClk(0);
  rbox(R, 0.24, 0.13, 0.1, M({ color: '#2a2220', roughness: 0.4 }), -1.2, 0.665, -1.42, 0.025); plane(R, 0.19, 0.095, new THREE.MeshBasicMaterial({ map: clkTex }), -1.2, 0.665, -1.368);
  rbox(R, 0.25, 0.04, 1.4, wood, -2.35, 1.7, -0.6, 0.01); rbox(R, 0.25, 0.04, 1.4, wood, -2.35, 1.25, -0.6, 0.01);
  for (const yy of [1.72, 1.27]) { let zz = -1.25; while (zz < 0.05) { const bw = 0.04 + rnd() * 0.05, bh = 0.2 + rnd() * 0.12; rbox(R, 0.17, bh, bw, M({ color: ['#a83a32', '#3a6a8a', '#d8b04a', '#4a7a4a', '#e8e0d0', '#6a4a8a'][Math.floor(rnd() * 6)], roughness: 0.7 }), -2.32, yy + bh / 2 + 0.02, zz, 0.008, (rnd() - 0.5) * 0.08); zz += bw + 0.008; } }
  const [pc, px] = cv(256, 360); px.fillStyle = '#e8dcc0'; px.fillRect(0, 0, 256, 360); px.fillStyle = '#c83a2e'; px.beginPath(); px.arc(128, 150, 80, 0, 7); px.fill(); px.fillStyle = '#2a3a5a'; px.fillRect(30, 260, 196, 18); px.fillRect(60, 292, 136, 12);
  rbox(R, 0.04, 0.82, 0.6, M({ color: '#5a3a24' }), -2.38, 2.15, 1.1, 0.01); plane(R, 0.52, 0.74, M({ map: tex(pc), roughness: 0.6 }), -2.355, 2.15, 1.1, 0, Math.PI / 2);
  const [rc, rx] = cv(512); rx.fillStyle = '#8a4a3a'; rx.fillRect(0, 0, 512, 512); rx.strokeStyle = '#e0c48a'; rx.lineWidth = 14; rx.strokeRect(30, 30, 452, 452); rx.lineWidth = 6; rx.strokeRect(60, 60, 392, 392);
  plane(R, 1.8, 1.3, M({ map: tex(rc), roughness: 1 }), -0.4, 0.006, 0.4, -Math.PI / 2);
  const moon = dirLight(R, '#7aa8ff', 1.4, [wx + 1.5, 4.5, -9], [wx - 0.3, 0, 0.5], 4, 1024);
  const hemi = new THREE.HemisphereLight('#4a6a9a', '#3a2a22', 0.55); R.add(hemi);
  const flashL = new THREE.PointLight('#cfe6ff', 0, 30, 1.2); flashL.position.set(wx, 2, -4); R.add(flashL);
  const dust = motes(R, 260, [-1.5, 0.2, -2.2, 3.5, 2.4, 3.2], '#cfe0ff', 0.025, 0.7);
  return { g: R, wx, z0, update(t, ex) { const on = ex >= 0; rOff.visible = !on; rOn.visible = on; const fl = 0.92 + 0.08 * Math.sin(t * 13) * Math.sin(t * 5.3); lamp.intensity = 9 * fl; dust.update(t); drawClk(t);
    const e = on ? ex : 99; boom.material.opacity = e < 1.2 ? Math.max(0, 1 - e / 1.2) : 0; boom.scale.setScalar(8 + Math.min(e, 1.2) * 22); boomBlue.material.opacity = on ? 0.35 + 0.1 * Math.sin(t * 7) : 0;
    flashL.intensity = on ? (e < 0.6 ? 14 * (1 - e / 0.6) : 0) + 4 * (0.8 + 0.2 * Math.sin(t * 9)) : 0; moon.color.set(on ? '#9ac8ff' : '#7aa8ff'); } };
}

/* ======================= CIDADE: praça, prefeitura, avenida ======================= */
export function busMesh(g, color = '#e8b830', door0 = false) { const b = new THREE.Group(); g.add(b); const body = M({ color, roughness: 0.45, metalness: 0.1 }), white = M({ color: '#f2eee4', roughness: 0.5 }), dark = M({ color: '#1c242a', roughness: 0.15, metalness: 0.4, envMapIntensity: 1.4 }), tyre = M({ color: '#222', roughness: 0.8 });
  rbox(b, 9, 1.4, 2.5, body, 0, 1.05, 0, 0.18); rbox(b, 9, 1.2, 2.45, white, 0, 2.3, 0, 0.3); rbox(b, 8.2, 0.85, 2.52, dark, 0.2, 2.25, 0, 0.12); rbox(b, 0.1, 0.9, 2.1, dark, 4.5, 2.25, 0, 0.04);
  rbox(b, 9.05, 0.12, 2.55, M({ color: '#b8302a' }), 0, 1.62, 0, 0.04);
  const wheels = []; for (const wx of [-3, 3]) for (const wz of [-1.2, 1.2]) { const w = cyl(b, 0.5, 0.5, 0.3, tyre, wx, 0.5, wz, 20); w.rotation.x = Math.PI / 2; const hub = cyl(b, 0.25, 0.25, 0.32, M({ color: '#b8b8b0', metalness: 0.6, roughness: 0.3 }), wx, 0.5, wz, 12); hub.rotation.x = Math.PI / 2; wheels.push(w, hub); }
  for (const z of [-0.85, 0.85]) put(b, new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), M({ color: '#fff8e0', emissive: '#fff0c0', emissiveIntensity: 1.2 })), 4.5, 0.85, z);
  let door = null; if (door0) { // porta dianteira aberta do lado da calçada (-z): vão escuro, degraus, folhas dobradas
    const dg = new THREE.Group(); dg.position.set(3.88, 0, -1.27); b.add(dg); const frame = M({ color: '#3a3a3a', roughness: 0.4, metalness: 0.5 });
    rbox(dg, 1.15, 2.35, 0.08, M({ color: '#0e1216', roughness: 0.9 }), 0, 1.5, 0.02, 0.03);
    rbox(dg, 1.1, 0.12, 0.45, M({ color: '#4a4a48', roughness: 0.8 }), 0, 0.42, 0.1, 0.02); rbox(dg, 1.1, 0.12, 0.3, M({ color: '#4a4a48', roughness: 0.8 }), 0, 0.72, 0.25, 0.02);
    for (const sx of [-0.6, 0.6]) rbox(dg, 0.07, 2.4, 0.1, frame, sx, 1.5, -0.03, 0.02);
    const leaves = [-1, 1].map(sd => { const l = new THREE.Group(); l.position.set(sd * 0.55, 0, -0.06); dg.add(l); rbox(l, 0.28, 2.2, 0.05, frame, -sd * 0.14, 1.5, 0, 0.02); rbox(l, 0.2, 1.1, 0.06, dark, -sd * 0.14, 1.95, 0, 0.02); return l; });
    door = { set(k) { leaves.forEach((l, i) => { l.rotation.y = (i ? 1 : -1) * k * 1.4; }); } }; door.set(1); }
  b.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return { g: b, wheels, door }; }
function policeCar(g) { const c = new THREE.Group(); g.add(c); const body = M({ color: '#e8eef2', roughness: 0.35, metalness: 0.2 });
  rbox(c, 4.3, 0.75, 1.8, body, 0, 0.62, 0, 0.18); rbox(c, 2.3, 0.65, 1.62, body, -0.3, 1.25, 0, 0.18); rbox(c, 2.1, 0.5, 1.66, M({ color: '#1c242a', roughness: 0.1, metalness: 0.4 }), -0.3, 1.27, 0, 0.12); rbox(c, 4.35, 0.18, 1.84, M({ color: '#2a5aa8' }), 0, 0.72, 0, 0.05);
  for (const wx of [-1.4, 1.4]) for (const wz of [-0.85, 0.85]) { const w = cyl(c, 0.34, 0.34, 0.24, M({ color: '#222' }), wx, 0.34, wz, 18); w.rotation.x = Math.PI / 2; }
  const lb = rbox(c, 0.3, 0.14, 0.5, M({ color: '#4a8aff', emissive: '#3a7aff', emissiveIntensity: 2 }), -0.3, 1.65, -0.3, 0.05), lr = rbox(c, 0.3, 0.14, 0.5, M({ color: '#ff4a3a', emissive: '#ff2a1a', emissiveIntensity: 2 }), -0.3, 1.65, 0.3, 0.05);
  const pb = new THREE.PointLight('#4a8aff', 0, 12, 1.5), pr = new THREE.PointLight('#ff3a2a', 0, 12, 1.5); pb.position.set(-0.3, 2, -0.6); pr.position.set(-0.3, 2, 0.6); c.add(pb, pr);
  return { g: c, update(t) { const ph = Math.floor(t * 7) % 2; lb.material.emissiveIntensity = ph ? 3 : 0.3; lr.material.emissiveIntensity = ph ? 0.3 : 3; pb.intensity = ph ? 12 : 0; pr.intensity = ph ? 0 : 12; } }; }
export function buildTown() {
  const P = new THREE.Group(); scene.add(P);
  plane(P, 160, 160, texMat(stone({ color: [36, 14, 70], n: 6 }), 40, 40, { roughness: 0.85, bumpScale: 2 }), 0, 0, 0, -Math.PI / 2);
  const BR = brick({ hue: 30, sat: 38, lit: 66, mortar: '#efe6d6' });
  { const bc = BR.map.image, bx = bc.getContext('2d'); for (let i = 0; i < 26; i++) { const px = rnd() * bc.width, len = bc.height * (0.2 + rnd() * 0.7), g = bx.createLinearGradient(0, 0, 0, len); g.addColorStop(0, 'rgba(40,30,24,.28)'); g.addColorStop(1, 'rgba(40,30,24,0)'); bx.fillStyle = g; bx.fillRect(px, 0, 8 + rnd() * 30, len); }
    for (let i = 0; i < 40; i++) { const px = rnd() * bc.width, py = rnd() * bc.height, r = 20 + rnd() * 70, g = bx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(50,40,30,.16)'); g.addColorStop(1, 'rgba(50,40,30,0)'); bx.fillStyle = g; bx.fillRect(px - r, py - r, r * 2, r * 2); } BR.map.needsUpdate = true; }
  const F = new THREE.Group(); F.position.set(0, 0, -14); P.add(F); const fw = 20, fh = 10;
  box(F, fw, fh, 6, texMat(BR, fw / 2.4, fh / 2.4, { roughness: 0.9 }), 0, fh / 2, -3);
  rbox(F, fw + 0.4, 1.0, 6.3, M({ color: '#bdb3a2', roughness: 0.8 }), 0, 0.5, -3, 0.05);
  rbox(F, fw + 0.8, 0.5, 6.8, M({ color: '#e4dccb', roughness: 0.7 }), 0, fh + 0.25, -3, 0.08); rbox(F, fw + 0.4, 0.2, 6.4, M({ color: '#e4dccb' }), 0, fh * 0.52, -3, 0.05);
  { const [tc, tx] = cv(512); tx.fillStyle = '#4a5258'; tx.fillRect(0, 0, 512, 512); for (let r = 0; r < 16; r++) for (let k = 0; k < 17; k++) { tx.fillStyle = `hsl(205,8%,${26 + rnd() * 10}%)`; const X = k * 32 - (r % 2) * 16; tx.beginPath(); tx.moveTo(X + 1, r * 32); tx.lineTo(X + 31, r * 32); tx.lineTo(X + 31, r * 32 + 24); tx.quadraticCurveTo(X + 16, r * 32 + 34, X + 1, r * 32 + 24); tx.fill(); tx.strokeStyle = 'rgba(10,12,14,.7)'; tx.lineWidth = 2; tx.stroke(); }
    const roofM = M({ map: tex(tc, 8, 1.2), roughness: 0.7 }); const rg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.2, 2.6, 4, 1, false, Math.PI / 4), roofM); rg.scale.set(fw / 5.9, 1, 1.45); rg.position.set(0, fh + 1.5, -3.2); rg.castShadow = true; F.add(rg);
    for (const xx of [-7, -2.6, 2.6, 7]) { const d = new THREE.Group(); d.position.set(xx, fh + 1.0, -0.4); F.add(d); rbox(d, 1.2, 1.1, 1.0, M({ color: '#e4dccb' }), 0, 0.5, 0, 0.04); plane(d, 0.6, 0.6, M({ color: '#1c2228', roughness: 0.2 }), 0, 0.5, 0.51); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.95, 0.7, 4, 1, false, Math.PI / 4), roofM); cap.position.y = 1.4; cap.scale.z = 0.8; d.add(cap); }
    for (const xx of [-6.5, 7.5]) { rbox(F, 0.9, 2.6, 0.9, texMat(BR, 0.4, 1), xx, fh + 2.2, -4.2, 0.04); rbox(F, 1.1, 0.2, 1.1, M({ color: '#e4dccb' }), xx, fh + 3.55, -4.2, 0.03); }
    const pil = M({ color: '#e8e0ce', roughness: 0.8 }); for (const xx of [-9.8, -6.6, -3.6, 3.6, 6.6, 9.8]) { rbox(F, 0.55, fh - 1.0, 0.3, pil, xx, fh / 2 + 0.5, 0.12, 0.05); rbox(F, 0.8, 0.3, 0.45, pil, xx, fh - 0.4, 0.15, 0.04); rbox(F, 0.8, 0.3, 0.45, pil, xx, 1.15, 0.15, 0.04); }
    const den = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.22, 0.25), pil, 70), m4 = new THREE.Matrix4(); for (let i = 0; i < 70; i++) { m4.makeTranslation(-fw / 2 + 0.15 + i * (fw - 0.3) / 69, fh - 0.12, 0.18); den.setMatrixAt(i, m4); } den.castShadow = true; F.add(den);
    for (const yy of [3.2, 7.0]) for (const xx of [-8, -5.2, 5.2, 8]) { rbox(F, 1.8, 0.22, 0.32, pil, xx, yy + 1.15, 0.14, 0.04); const kst = rbox(F, 0.3, 0.42, 0.3, pil, xx, yy + 1.08, 0.2, 0.03); rbox(F, 1.7, 0.14, 0.4, pil, xx, yy - 1.05, 0.18, 0.03); } }
  box(F, 5, 14, 4, texMat(BR, 5 / 2.4, 14 / 2.4), 0, 7, -0.6); rbox(F, 5.6, 0.5, 4.6, M({ color: '#e4dccb' }), 0, 14.25, -0.6, 0.06);
  const spire = put(F, new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.4, 4), M({ color: '#4a5560', roughness: 0.5 })), 0, 16.2, -0.6); spire.rotation.y = Math.PI / 4;
  const [kc, kx] = cv(512); kx.fillStyle = '#f2ead8'; kx.beginPath(); kx.arc(256, 256, 250, 0, 7); kx.fill(); kx.lineWidth = 18; kx.strokeStyle = '#3a3a3a'; kx.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; kx.lineWidth = 10; kx.beginPath(); kx.moveTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); kx.lineTo(256 + Math.cos(a) * 232, 256 + Math.sin(a) * 232); kx.stroke(); }
  kx.lineWidth = 16; kx.beginPath(); kx.moveTo(256, 256); kx.lineTo(256, 110); kx.moveTo(256, 256); kx.lineTo(360, 300); kx.stroke();
  put(F, new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), M({ map: tex(kc), roughness: 0.5, emissive: '#ffe8b0', emissiveMap: tex(kc), emissiveIntensity: 0 })), 0, 11.5, 1.42).name = 'clock';
  cyl(F, 1.32, 1.32, 0.12, M({ color: '#c8a050', metalness: 0.6, roughness: 0.35 }), 0, 11.5, 1.36).rotation.x = Math.PI / 2;
  const door = new THREE.Group(); door.position.set(0, 0, 1.42); F.add(door); const dm = texMat(planks({ hue: 18, sat: 45, lit: 26, ph: 512 }), 1, 1);
  box(door, 2.2, 3.0, 0.1, dm, 0, 1.5, 0); put(door, new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.1, 32, 1, false, 0, Math.PI), dm), 0, 3.0, 0).rotation.set(Math.PI / 2, 0, Math.PI / 2);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.16, 10, 32, Math.PI), M({ color: '#e4dccb' })); arch.position.set(0, 3.0, 0.05); arch.castShadow = true; door.add(arch);
  rbox(door, 0.32, 3.0, 0.32, M({ color: '#e4dccb' }), -1.25, 1.5, 0.05, 0.04); rbox(door, 0.32, 3.0, 0.32, M({ color: '#e4dccb' }), 1.25, 1.5, 0.05, 0.04);
  for (const s of [0, 1, 2]) rbox(F, 4.4 - s * 0.4, 0.18, 1.2 - s * 0.3, M({ color: '#cfc6b4' }), 0, 0.09 + s * 0.18, 2.0 - s * 0.15, 0.03);
  // janelas: vidro escuro de dia, aceso à noite, quebrado quando envelhece
  const glassMats = [];
  const winGlass = (parent, w, h, x, y, z) => { const m = M({ color: '#2c3a48', roughness: 0.2, metalness: 0.3, envMapIntensity: 1.5, emissive: rnd() < 0.6 ? '#ffc070' : '#ffe0a8', emissiveIntensity: 0 }); m.userData.lit = rnd() < 0.7; glassMats.push(m); plane(parent, w, h, m, x, y, z); };
  for (const yy of [3.2, 7.0]) for (const xx of [-8, -5.2, 5.2, 8]) { windowFrame(F, 1.3, 1.9, xx, yy, 0.02, { frame: '#efe6d4' }); winGlass(F, 1.3, 1.9, xx, yy, -0.02); }
  for (const yy of [4.6, 8.4]) { windowFrame(F, 1.4, 1.9, 0, yy + 1.3, 1.43); winGlass(F, 1.4, 1.9, 0, yy + 1.3, 1.4); }
  const [bc, bx] = cv(128, 512); bx.fillStyle = '#b8302a'; bx.fillRect(0, 0, 128, 512); bx.fillStyle = '#e8c45a'; bx.fillRect(10, 0, 8, 512); bx.fillRect(110, 0, 8, 512); bx.beginPath(); bx.arc(64, 140, 30, 0, 7); bx.fill();
  for (const xx of [-3.4, 3.4]) { const b = curtain(F, 1.0, 3.6, '#b8302a', xx, 9.2, 1.45, 0, 2); b.material.map = tex(bc); }
  // prédios de apartamento (reboco) ao redor
  const apt = (x, z, ry, w, h, col) => { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; P.add(s); box(s, w, h, 9, texMat(plaster({ color: col }), w / 3, h / 3), 0, h / 2, -4.5); rbox(s, w + 0.4, 0.4, 9.4, M({ color: '#efe6d4' }), 0, h + 0.2, -4.5, 0.05);
    for (let yy = 2.4; yy < h - 1; yy += 2.9) for (let xx = -w / 2 + 1.6; xx < w / 2 - 1; xx += 2.4) { windowFrame(s, 1.1, 1.5, xx, yy, 0.02, { frame: '#f2ead8', cross: true }); winGlass(s, 1.1, 1.5, xx, yy, -0.02); if (yy > 4 && rnd() < 0.3) { rbox(s, 1.6, 0.1, 0.7, M({ color: '#d8d0c0' }), xx, yy - 0.85, 0.35, 0.03); for (let k = -3; k <= 3; k++) rbox(s, 0.04, 0.6, 0.04, M({ color: '#5a5a5a' }), xx + k * 0.25, yy - 0.5, 0.68, 0.01); } }
    return s; };
  // prédios de painel soviéticos (fachada pintada, varandas, telhado) no lugar dos blocos lisos
  panelBlock(P, { x: -19, z: -6, ry: Math.PI / 2.6, floors: 9, bays: 6, depth: 11, hue: 40, lit: 74 }); panelBlock(P, { x: 20, z: -8, ry: -Math.PI / 2.6, floors: 9, bays: 6, depth: 11, hue: 30, lit: 70 });
  panelBlock(P, { x: -11, z: 31, ry: Math.PI, floors: 9, bays: 7, hue: 42, lit: 76 }); panelBlock(P, { x: 12, z: 31, ry: Math.PI, floors: 5, bays: 6, hue: 24, lit: 68 }); panelBlock(P, { x: 33, z: 27, ry: Math.PI * 1.15, floors: 9, bays: 6, hue: 36, lit: 72 }); panelBlock(P, { x: -32, z: 25, ry: Math.PI * 0.85, floors: 9, bays: 6, hue: 40, lit: 70 });
  // cidade ao fundo (de noite as janelas acendem) e o letreiro no alto de um prédio
  panelBlock(P, { x: -36, z: -40, ry: 0.25, floors: 16, bays: 10, hue: 38, lit: 74, sign: 'ХАЙ БУДЕ АТОМ РОБІТНИКОМ' }); panelBlock(P, { x: -24, z: -66, ry: 0.15, floors: 9, bays: 10, hue: 34, lit: 70 }); panelBlock(P, { x: 60, z: -46, ry: -0.35, floors: 16, bays: 9, hue: 42, lit: 76 });
  panelBlock(P, { x: -14, z: -84, ry: 0.1, floors: 16, bays: 10, hue: 30, lit: 66 }); panelBlock(P, { x: 24, z: -104, ry: -0.1, floors: 5, bays: 10, hue: 40, lit: 72, roof: false }); panelBlock(P, { x: 64, z: -76, ry: -0.5, floors: 16, bays: 8, hue: 36, lit: 70 }); panelBlock(P, { x: -56, z: -96, ry: 0.4, floors: 9, bays: 14, hue: 38, lit: 68 });
  // rua com detalhes: postes soviéticos, quiosque, cerca, rachaduras, poças e bueiros
  const posts = [[-18, 9.5], [-2, 9.5], [14, 9.5], [30, 9.5]].map(([xx, zz]) => lampPost(P, xx, zz, -Math.PI / 2)); streetDecals(P, { area: [40, 26], center: [0, 0], n: 18 }); kiosk(P, -9, 6.5, 0.35); kiosk(P, 16, 5.5, -0.5, '#8a5a3a'); fence(P, -40, 18.4, -6, 18.4); fence(P, 6, 18.4, 40, 18.4);
  // avenida em frente à praça (ao longo de x, em z = 10..17)
  const [rc, rx] = cv(1024, 256); rx.fillStyle = '#4a4c4e'; rx.fillRect(0, 0, 1024, 256); for (let i = 0; i < 3000; i++) { rx.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; rx.fillRect(rnd() * 1024, rnd() * 256, 2, 2); } rx.fillStyle = '#e8e4d8'; for (let i = 0; i < 1024; i += 128) rx.fillRect(i, 124, 64, 8);
  plane(P, 160, 7, M({ map: tex(rc, 16, 1), roughness: 0.75 }), 0, 0.02, 13.5, -Math.PI / 2);
  for (const zz of [9.9, 17.1]) rbox(P, 160, 0.18, 0.3, M({ color: '#c8c0b0' }), 0, 0.09, zz, 0.03);
  // alto-falante
  const metal = M({ color: '#5a646a', metalness: 0.6, roughness: 0.4 });
  cyl(P, 0.09, 0.13, 7.2, metal, 4.2, 3.6, -4, 16); cyl(P, 0.3, 0.38, 0.3, metal, 4.2, 0.15, -4, 16);
  const horns = []; for (const [sd, ry] of [[-1, -1.05], [1, 1.05]]) { const hg = new THREE.Group(); hg.position.set(4.2 + sd * 0.25, 6.7, -3.9); hg.rotation.set(0.15, ry, 0); P.add(hg);
    const hm = M({ color: '#d8dcd4', metalness: 0.35, roughness: 0.45, side: THREE.DoubleSide }); const cone = put(hg, new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.12, 1.1, 28, 1, true), hm), 0, 0, 0.5); cone.rotation.x = Math.PI / 2;
    put(hg, new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 32), hm), 0, 0, 1.05); put(hg, new THREE.Mesh(new THREE.CircleGeometry(0.6, 28), M({ color: '#2a2e30', side: THREE.DoubleSide })), 0, 0, 0.3); horns.push(hg); }
  rbox(P, 0.9, 0.12, 0.12, metal, 4.2, 6.7, -4, 0.02);
  const waves = []; for (const hg of horns) for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.025, 6, 40), new THREE.MeshBasicMaterial({ color: '#fff4d0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); hg.add(m); waves.push({ m, k }); }
  // postes, bancos, canteiros, árvores
  const lamps = []; for (const [xx, zz] of [[-6, -2], [7.5, 2], [-8, 6], [9, 8.6], [-3, 8.6], [-15, 8.6], [21, 8.6]]) { cyl(P, 0.06, 0.09, 3.6, M({ color: '#2a2e2c', metalness: 0.5, roughness: 0.4 }), xx, 1.8, zz, 10); const bm = M({ color: '#fff6d8', emissive: '#ffd890', emissiveIntensity: 0.2 }); put(P, new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), bm), xx, 3.7, zz); lamps.push(bm); }
  const lampLights = [[-6, -2], [7.5, 2], [-3, 8.6]].map(([xx, zz]) => { const l = new THREE.PointLight('#ffc878', 0, 14, 1.6); l.position.set(xx, 3.6, zz); P.add(l); return l; });
  const bmat = texMat(planks({ hue: 26, sat: 40, lit: 38, ph: 128 }), 1, 0.4); for (const [xx, zz, ry] of [[-3.5, 3, 0.2], [8.8, -1, -1.2]]) { const b = new THREE.Group(); b.position.set(xx, 0, zz); b.rotation.y = ry; P.add(b); rbox(b, 1.8, 0.08, 0.5, bmat, 0, 0.45, 0, 0.02); rbox(b, 1.8, 0.4, 0.06, bmat, 0, 0.75, -0.24, 0.02); for (const lx of [-0.8, 0.8]) rbox(b, 0.08, 0.45, 0.5, M({ color: '#2a2e2c' }), lx, 0.22, 0, 0.02); }
  const trees = []; for (const [xx, zz, s] of [[-11, -5, 1.1], [11, -6, 1.2], [-13, 4, 1.3], [13.5, 3, 1.1]]) { cyl(P, 1.1, 1.2, 0.6, M({ color: '#bdb3a2' }), xx, 0.3, zz, 24); put(P, new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.05, 24), M({ color: '#5a4a32' })), xx, 0.58, zz); trees.push(tree(P, xx, zz, s)); }
  for (let x = -40; x <= 40; x += 8) if (Math.abs(x) > 4) trees.push(tree(P, x + rnd(), 19.5, 0.9 + rnd() * 0.3));
  trees.forEach(t => { t.userData.s0 = t.scale.x; t.userData.leaf = t.children[1].material; });
  // mato que cresce com o tempo (envelhecimento)
  const [wc, wx] = cv(256); wx.clearRect(0, 0, 256, 256); for (let i = 0; i < 70; i++) { const bx0 = 128 + (rnd() - 0.5) * 120, h = 90 + rnd() * 150, lean = (rnd() - 0.5) * 90; wx.strokeStyle = `hsl(${70 + rnd() * 30},${35 + rnd() * 20}%,${22 + rnd() * 25}%)`; wx.lineWidth = 3 + rnd() * 4; wx.beginPath(); wx.moveTo(bx0, 256); wx.quadraticCurveTo(bx0 + lean * 0.3, 256 - h * 0.6, bx0 + lean, 256 - h); wx.stroke(); }
  const tuftG = new THREE.PlaneGeometry(1.2, 1.2); tuftG.translate(0, 0.6, 0); const tg2 = tuftG.clone(); tg2.rotateY(Math.PI / 2); const tuft = new THREE.Mesh(tuftG); const weedM = new THREE.MeshStandardMaterial({ map: tex(wc), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 }); const weeds = []; for (let i = 0; i < 160; i++) { const w = put(P, new THREE.Group(), (rnd() - 0.5) * 50, 0, -12 + rnd() * 34); w.add(new THREE.Mesh(tuftG, weedM), new THREE.Mesh(tg2, weedM)); w.rotation.y = rnd() * 3; if (false) w.add( (rnd() - 0.5) * 50, 0, -12 + rnd() * 34); w.scale.y = 0.5; w.userData.k = rnd(); w.visible = false; weeds.push(w); }
  // ônibus, viatura, ônibus parado
  const buses = Array.from({ length: 6 }, (_, i) => busMesh(P, i % 2 ? '#e8b830' : '#d8a428')); const stopBus = busMesh(P, '#e8b830', true); const police = policeCar(P);
  // sol, céu e luzes
  const sun = dirLight(P, '#ffd9a8', 3.2, [18, 16, 14], [0, 0, -6], 30); const hemi = new THREE.HemisphereLight('#bcd8ee', '#8a7458', 1.0); P.add(hemi);
  const moon = dirLight(P, '#8ab0e8', 0.6, [-10, 20, 20], [0, 0, -6], 30, 1024);
  // horizonte noturno com a usina (só à noite)
  const hz = new THREE.Group(); P.add(hz); const hzP = plane(hz, 760, 228, new THREE.MeshBasicMaterial({ map: nightCity(4096, 1024), fog: false }), 0, 40, -280); hzP.material.map.wrapS = THREE.ClampToEdgeWrapping;
  const R4 = reactor(hz, 30, -150, 0.5); hz.position.set(0, 0, 0);
  const dust = motes(P, 500, [-14, 0.3, -10, 28, 9, 26], '#fff0d0', 0.05, 0.6);
  return { g: P, buses, stopBus, police, horns, glassMats, F, hz,
    update(t, o = {}) {
      const night = !!o.night; sun.visible = !night && !o.gray; moon.visible = night; hz.visible = night; hemi.color.set(night ? '#3a5a8a' : o.gray ? '#b8c4c8' : '#bcd8ee'); hemi.groundColor.set(night ? '#1a1a22' : '#8a7458'); hemi.intensity = night ? 0.45 : o.gray ? 1.6 : 1.0;
      lamps.forEach(m => { m.emissiveIntensity = night ? 3 : 0.2; }); posts.forEach(p => { p.bulb.emissiveIntensity = night ? 4 : 0; }); nightFacades(night && !o.age); if (night) R4.update(t); lampLights.forEach(l => { l.intensity = night ? 18 : 0; });
      const age = o.age || 0; glassMats.forEach(m => { m.emissiveIntensity = night && m.userData.lit ? 1.4 : 0; m.color.set(age > 0.5 && !m.userData.lit ? '#0c0e10' : '#2c3a48'); });
      trees.forEach(tr => { tr.scale.setScalar(tr.userData.s0 * (1 + age * 0.9)); tr.rotation.z = Math.sin(t * 1.2 + tr.position.x) * 0.015; }); weeds.forEach(w => { w.visible = age > w.userData.k * 0.9; w.scale.setScalar(Math.min(1, (age - w.userData.k * 0.9) * 3) * 1.0); w.scale.y *= 0.5; });
      buses.forEach((b, i) => { b.g.visible = o.convoy != null; if (o.convoy == null) return; const x = -70 + i * 13 + o.convoy * 9; b.g.position.set(x, 0, 12.2); b.wheels.forEach(w => { w.rotation.y = -o.convoy * 9 / 0.5; }); });
      stopBus.g.visible = !!o.stop; stopBus.g.position.set(o.stopX ?? 3, 0, 12.2); if (stopBus.door) stopBus.door.set(o.doorK ?? 1);
      police.g.visible = o.police != null; if (o.police != null) { police.g.position.set(-30 + o.police * 60, 0, 14.8); police.update(t); }
      for (const w of waves) { const a = ((t * 1.3 + w.k / 3) % 1); w.m.position.set(0, 0, 1.1 + a * 1.4); w.m.scale.setScalar(0.8 + a * 1.4); w.m.material.opacity = o.speaker ? 0.55 * (1 - a) : 0; }
      horns.forEach((h, i) => h.scale.setScalar(1 + (o.speaker ? 0.03 * Math.abs(Math.sin(t * 28 + i)) : 0)));
      dust.update(t); dust.pts.material.opacity = night ? 0.3 : 0.6;
    } };
}
