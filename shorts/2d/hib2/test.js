// Três planos de teste do Curto 5 no visual híbrido v2: quarto à noite (capa), praça com alto-falante, rádio na cozinha.
import { THREE, scene, camera, renderer, composer, bokeh, bloom, grade, V, ease, lerpV, cv, tex, rnd, brick, planks, tiles, plaster, fabric, stone, M, texMat, put, rbox, box, cyl, plane, curtain, windowFrame, tree, cutout, drawPerson, face, people, motes, shaft, glowTex, project, Wd, Ht } from './lib.js';

/* ======================= 1. QUARTO À NOITE ======================= */
const R = new THREE.Group(); scene.add(R);
{ const W = 5, H = 2.9, D = 5;
  plane(R, W, D, texMat(planks({ hue: 26, sat: 38, lit: 40, ph: 96 }), 2.2, 2.2, { roughness: 0.6, bumpScale: 1.5 }), 0, 0, 0, -Math.PI / 2);
  const wp = plaster({ color: '#5f7a80', stripes: [48, 'rgba(255,255,255,.035)', 'rgba(255,255,255,.05)'] });
  const wall = (w) => { const m = wp.map.clone(); m.needsUpdate = true; m.repeat.set(w / 1.6, H / 1.6); return M({ map: m, roughness: 0.9 }); };
  // parede do fundo com abertura da janela (janela em x=0.3, y=1.55, 1.7 x 1.45)
  const wx = 0.3, wy = 1.55, ww = 1.7, wh = 1.45, z0 = -D / 2;
  box(R, (W / 2 + wx - ww / 2), H, 0.2, wall(2), -W / 2 + (W / 2 + wx - ww / 2) / 2, H / 2, z0);
  box(R, (W / 2 - wx - ww / 2), H, 0.2, wall(2), W / 2 - (W / 2 - wx - ww / 2) / 2, H / 2, z0);
  box(R, ww, wy - wh / 2, 0.2, wall(1), wx, (wy - wh / 2) / 2, z0); box(R, ww, H - wy - wh / 2, 0.2, wall(1), wx, H - (H - wy - wh / 2) / 2, z0);
  box(R, 0.2, H, D, wall(4), -W / 2, H / 2, 0); box(R, 0.2, H, D, wall(4), W / 2, H / 2, 0); box(R, W, 0.1, D, M({ color: '#d8d2c4' }), 0, H, 0);
  rbox(R, W, 0.12, 0.04, M({ color: '#e8e0d0' }), 0, 0.06, z0 + 0.12, 0.01); rbox(R, 0.04, 0.12, D, M({ color: '#e8e0d0' }), -W / 2 + 0.12, 0.06, 0, 0.01);
  windowFrame(R, ww, wh, wx, wy, z0 + 0.02, { frame: '#e8e0cc', glass: '#9ac0e0' });
  curtain(R, 0.75, 2.3, '#8c3a34', wx - ww / 2 - 0.3, 1.5, z0 + 0.22); curtain(R, 0.75, 2.3, '#8c3a34', wx + ww / 2 + 0.3, 1.5, z0 + 0.22);
  cyl(R, 0.02, 0.02, 2.9, M({ color: '#b89a5a', metalness: 0.6, roughness: 0.35 }), wx, 2.68, z0 + 0.22).rotation.z = Math.PI / 2;
  // paisagem noturna pintada atrás da janela: cidade, usina com feixe azul e fogo
  const [c, x] = cv(2048, 1024); let g = x.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#050b18'); g.addColorStop(0.55, '#14294a'); g.addColorStop(0.75, '#2a3c5a'); g.addColorStop(1, '#0a1220'); x.fillStyle = g; x.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 220; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.6})`; x.fillRect(rnd() * 2048, rnd() * 500, 2, 2); }
  const RX = 1380;
  // cidade em camadas
  for (const [y0, col, lit, n] of [[760, '#16203a', 0.25, 22], [820, '#0e1528', 0.45, 18]]) for (let i = 0; i < n; i++) { const bw = 60 + rnd() * 120, bh = 80 + rnd() * 200, bx = rnd() * 2048; if (Math.abs(bx - RX) < 200 && y0 < 800) continue; x.fillStyle = col; x.fillRect(bx, y0 - bh, bw, bh + 300);
    for (let wy2 = y0 - bh + 12; wy2 < y0 + 160; wy2 += 22) for (let wx2 = bx + 8; wx2 < bx + bw - 10; wx2 += 18) if (rnd() < lit) { x.fillStyle = rnd() < 0.8 ? '#ffcf7a' : '#bfe0ff'; x.fillRect(wx2, wy2, 8, 11); } }
  const bd = plane(R, 36, 18, new THREE.MeshBasicMaterial({ map: tex(c), fog: false }), -17.5, 3.6, -22); bd.material.map.wrapS = THREE.ClampToEdgeWrapping;
  { const [rc2, r2] = cv(512, 1024); const CX = 256, BY = 820;
    let gg = r2.createRadialGradient(CX, BY - 40, 10, CX, BY - 40, 300); gg.addColorStop(0, 'rgba(255,150,80,.85)'); gg.addColorStop(0.4, 'rgba(200,90,120,.3)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); r2.fillStyle = gg; r2.fillRect(0, 0, 512, 1024);
    gg = r2.createLinearGradient(CX - 70, 0, CX + 70, 0); gg.addColorStop(0, 'rgba(160,215,255,0)'); gg.addColorStop(0.5, 'rgba(215,240,255,.95)'); gg.addColorStop(1, 'rgba(160,215,255,0)'); r2.fillStyle = gg; r2.beginPath(); r2.moveTo(CX - 22, BY - 60); r2.lineTo(CX - 80, 0); r2.lineTo(CX + 80, 0); r2.lineTo(CX + 22, BY - 60); r2.fill();
    r2.fillStyle = '#1c1e2a'; r2.fillRect(CX - 170, BY - 70, 340, 160); r2.fillRect(CX - 90, BY - 120, 120, 60); r2.fillRect(CX + 90, BY - 250, 40, 200); r2.fillStyle = '#c83a2e'; for (let k2 = 0; k2 < 7; k2++) r2.fillRect(CX + 90, BY - 240 + k2 * 26, 40, 11);
    for (let k2 = 0; k2 < 14; k2++) { r2.fillStyle = `rgba(255,${110 + rnd() * 100},50,${0.55 + rnd() * 0.4})`; r2.beginPath(); r2.arc(CX - 80 + rnd() * 160, BY - 80 + rnd() * 30, 8 + rnd() * 22, 0, 7); r2.fill(); }
    r2.fillStyle = '#ffd890'; for (let k2 = 0; k2 < 10; k2++) r2.fillRect(CX - 150 + k2 * 30, BY - 20, 12, 14);
    const rp = plane(R, 7, 14, new THREE.MeshBasicMaterial({ map: tex(rc2), transparent: true, fog: false, depthWrite: false }), -5.6, 3.4, -21.7); R.userData.reactor = rp; }
  // cama
  const wood = texMat(planks({ hue: 22, sat: 42, lit: 34, ph: 256 }), 1, 1, { roughness: 0.55, bumpScale: 0.6 });
  rbox(R, 1.5, 0.35, 2.3, wood, 1.6, 0.25, 0.3, 0.05); rbox(R, 1.55, 1.1, 0.12, wood, 1.6, 0.55, -0.85, 0.05);
  rbox(R, 1.4, 0.24, 2.15, M({ color: '#ece6da', roughness: 0.95 }), 1.6, 0.52, 0.35, 0.1);
  rbox(R, 1.46, 0.16, 1.5, M({ color: '#3e5f96', roughness: 1, map: fabric({ color: '#3e5f96' }).map }), 1.6, 0.68, 0.7, 0.08);
  rbox(R, 0.9, 0.2, 0.45, M({ color: '#f4f0e8', roughness: 1 }), 1.6, 0.74, -0.55, 0.1);
  // criado-mudo, abajur, relógio
  rbox(R, 0.55, 0.6, 0.45, wood, -1.35, 0.3, -1.45, 0.03); rbox(R, 0.5, 0.04, 0.03, M({ color: '#c8a050', metalness: 0.7, roughness: 0.3 }), -1.35, 0.42, -1.22, 0.01);
  cyl(R, 0.09, 0.12, 0.05, M({ color: '#c8a050', metalness: 0.7, roughness: 0.3 }), -1.5, 0.63, -1.5); cyl(R, 0.015, 0.015, 0.36, M({ color: '#c8a050', metalness: 0.7, roughness: 0.3 }), -1.5, 0.82, -1.5);
  const shade = put(R, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 0.22, 24, 1, true), M({ color: '#f2d9a8', emissive: '#ffb860', emissiveIntensity: 1.6, side: THREE.DoubleSide, roughness: 1 })), -1.5, 1.06, -1.5);
  const lamp = new THREE.PointLight('#ffb468', 9, 9, 1.6); lamp.position.set(-1.5, 1.02, -1.5); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002; R.add(lamp);
  const [cc, cx] = cv(256, 128); cx.fillStyle = '#120a08'; cx.fillRect(0, 0, 256, 128); cx.font = '800 96px RC, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#ff4a30'; cx.fillText('01:23', 128, 68);
  rbox(R, 0.24, 0.13, 0.1, M({ color: '#2a2220', roughness: 0.4 }), -1.2, 0.665, -1.42, 0.025); plane(R, 0.19, 0.095, new THREE.MeshBasicMaterial({ map: tex(cc) }), -1.2, 0.665, -1.368);
  // estante com livros e quadro
  const sh = rbox(R, 0.25, 0.04, 1.4, wood, -2.35, 1.7, -0.6, 0.01); rbox(R, 0.25, 0.04, 1.4, wood, -2.35, 1.25, -0.6, 0.01);
  for (const yy of [1.72, 1.27]) { let zz = -1.25; while (zz < 0.05) { const bw = 0.04 + rnd() * 0.05, bh = 0.2 + rnd() * 0.12; rbox(R, 0.17, bh, bw, M({ color: ['#a83a32', '#3a6a8a', '#d8b04a', '#4a7a4a', '#e8e0d0', '#6a4a8a'][Math.floor(rnd() * 6)], roughness: 0.7 }), -2.32, yy + bh / 2 + 0.02, zz, 0.008, (rnd() - 0.5) * 0.08); zz += bw + 0.008; } }
  const [pc, px] = cv(256, 360); px.fillStyle = '#e8dcc0'; px.fillRect(0, 0, 256, 360); px.fillStyle = '#c83a2e'; px.beginPath(); px.arc(128, 150, 80, 0, 7); px.fill(); px.fillStyle = '#2a3a5a'; px.fillRect(30, 260, 196, 18); px.fillRect(60, 292, 136, 12);
  rbox(R, 0.04, 0.82, 0.6, M({ color: '#5a3a24' }), -2.38, 2.15, 1.1, 0.01); plane(R, 0.52, 0.74, M({ map: tex(pc), roughness: 0.6 }), -2.355, 2.15, 1.1, 0, Math.PI / 2);
  // tapete
  const [rc, rx] = cv(512); rx.fillStyle = '#8a4a3a'; rx.fillRect(0, 0, 512, 512); rx.strokeStyle = '#e0c48a'; rx.lineWidth = 14; rx.strokeRect(30, 30, 452, 452); rx.lineWidth = 6; rx.strokeRect(60, 60, 392, 392); for (let i = 0; i < 6; i++) { rx.fillStyle = '#d8b878'; rx.beginPath(); rx.arc(256, 256, 40 + i * 28, 0, 7); rx.globalAlpha = 0.18; rx.fill(); } rx.globalAlpha = 1;
  plane(R, 1.8, 1.3, M({ map: tex(rc), roughness: 1 }), -0.4, 0.006, 0.4, -Math.PI / 2);
  // luz da lua entrando pela janela + feixe e poeira
  const moon = new THREE.DirectionalLight('#7aa8ff', 1.4); moon.position.set(wx + 1.5, 4.5, -9); moon.target.position.set(wx - 0.3, 0, 0.5); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); R.add(moon, moon.target);
  R.userData = { lamp, shade, moon, wx, wy, z0, dust: motes(R, 260, [-1.5, 0.2, -2.2, 3.5, 2.4, 3.2], '#cfe0ff', 0.025, 0.7) };
  R.userData.hemi = new THREE.HemisphereLight('#4a6a9a', '#3a2a22', 0.55); R.add(R.userData.hemi);
}

/* ======================= 2. PRAÇA COM ALTO-FALANTE ======================= */
const P = new THREE.Group(); P.position.set(300, 0, 0); scene.add(P);
{ plane(P, 120, 120, texMat(stone({ color: [36, 14, 70], n: 6 }), 30, 30, { roughness: 0.85, bumpScale: 2 }), 0, 0, 0, -Math.PI / 2);
  const BR = brick({ hue: 30, sat: 38, lit: 66, mortar: '#efe6d6' }), BR2 = brick({ hue: 12, sat: 40, lit: 50, mortar: '#e2d6c2' });
  // prefeitura: fachada de tijolo claro, base de pedra, janelas com moldura, porta em arco, cornija, telhado
  const F = new THREE.Group(); F.position.set(0, 0, -14); P.add(F); const fw = 20, fh = 10;
  box(F, fw, fh, 6, texMat(BR, fw / 2.4, fh / 2.4, { roughness: 0.9 }), 0, fh / 2, -3);
  rbox(F, fw + 0.4, 1.0, 6.3, M({ color: '#bdb3a2', roughness: 0.8 }), 0, 0.5, -3, 0.05);
  rbox(F, fw + 0.8, 0.5, 6.8, M({ color: '#e4dccb', roughness: 0.7 }), 0, fh + 0.25, -3, 0.08); rbox(F, fw + 0.4, 0.2, 6.4, M({ color: '#e4dccb' }), 0, fh * 0.52, -3, 0.05);
  const roof = put(F, new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.4, 2.6, 4, 1), M({ color: '#4a5560', roughness: 0.6 })), 0, fh + 1.8, -3); roof.rotation.y = Math.PI / 4; roof.scale.set(3.3, 1, 1.05);
  // torre central com relógio
  box(F, 5, 14, 4, texMat(BR, 5 / 2.4, 14 / 2.4), 0, 7, -0.6); rbox(F, 5.6, 0.5, 4.6, M({ color: '#e4dccb' }), 0, 14.25, -0.6, 0.06);
  const [kc, kx] = cv(512); kx.fillStyle = '#f2ead8'; kx.beginPath(); kx.arc(256, 256, 250, 0, 7); kx.fill(); kx.lineWidth = 18; kx.strokeStyle = '#3a3a3a'; kx.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; kx.lineWidth = 10; kx.beginPath(); kx.moveTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); kx.lineTo(256 + Math.cos(a) * 232, 256 + Math.sin(a) * 232); kx.stroke(); }
  kx.lineWidth = 16; kx.beginPath(); kx.moveTo(256, 256); kx.lineTo(256, 110); kx.moveTo(256, 256); kx.lineTo(360, 300); kx.stroke();
  const clock = put(F, new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), M({ map: tex(kc), roughness: 0.5 })), 0, 11.5, 1.42); cyl(F, 1.32, 1.32, 0.12, M({ color: '#c8a050', metalness: 0.6, roughness: 0.35 }), 0, 11.5, 1.36).rotation.x = Math.PI / 2;
  // porta em arco
  const door = new THREE.Group(); door.position.set(0, 0, 1.42); F.add(door); const dm = texMat(planks({ hue: 18, sat: 45, lit: 26, ph: 512 }), 1, 1);
  box(door, 2.2, 3.0, 0.1, dm, 0, 1.5 + 0.0, 0); put(door, new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.1, 32, 1, false, 0, Math.PI), dm), 0, 3.0, 0).rotation.set(Math.PI / 2, 0, Math.PI / 2);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.16, 10, 32, Math.PI), M({ color: '#e4dccb' })); arch.position.set(0, 3.0, 0.05); arch.castShadow = true; door.add(arch);
  rbox(door, 0.32, 3.0, 0.32, M({ color: '#e4dccb' }), -1.25, 1.5, 0.05, 0.04); rbox(door, 0.32, 3.0, 0.32, M({ color: '#e4dccb' }), 1.25, 1.5, 0.05, 0.04);
  for (const s of [0, 1, 2]) rbox(F, 4.4 - s * 0.4, 0.18, 1.2 - s * 0.3, M({ color: '#cfc6b4' }), 0, 0.09 + s * 0.18, 2.0 - s * 0.15, 0.03);
  // janelas
  for (const yy of [3.2, 7.0]) for (const xx of [-8, -5.2, 5.2, 8]) { windowFrame(F, 1.3, 1.9, xx, yy, 0.02, { frame: '#efe6d4', glass: '#6a90b0' }); plane(F, 1.3, 1.9, M({ color: '#2c3a48', roughness: 0.2, metalness: 0.3, envMapIntensity: 1.5 }), xx, yy, -0.02); }
  for (const yy of [4.6, 8.4]) windowFrame(F, 1.4, 1.9, 0, yy + 1.3, 1.43, { glass: '#6a90b0' });
  // faixas vermelhas
  const [bc, bx] = cv(128, 512); bx.fillStyle = '#b8302a'; bx.fillRect(0, 0, 128, 512); bx.fillStyle = '#e8c45a'; bx.fillRect(10, 0, 8, 512); bx.fillRect(110, 0, 8, 512); bx.beginPath(); bx.arc(64, 140, 30, 0, 7); bx.fill();
  for (const xx of [-3.4, 3.4]) { const b = curtain(F, 1.0, 3.6, '#b8302a', xx, 9.2, 1.45, 0, 2); b.material.map = tex(bc); }
  // prédio lateral de reboco amarelo
  const side = new THREE.Group(); side.position.set(-17, 0, -6); side.rotation.y = Math.PI / 2.6; P.add(side);
  box(side, 14, 12, 8, texMat(plaster({ color: '#d9b878' }), 4, 4), 0, 6, -4); rbox(side, 14.4, 0.4, 8.4, M({ color: '#efe6d4' }), 0, 12.2, -4, 0.05);
  for (const yy of [2.6, 5.6, 8.6]) for (const xx of [-5, -2.5, 0, 2.5, 5]) { windowFrame(side, 1.1, 1.6, xx, yy, 0.02, { frame: '#f2ead8', cross: true }); plane(side, 1.1, 1.6, M({ color: '#33424e', roughness: 0.25, metalness: 0.3 }), xx, yy, -0.02); }
  // alto-falante num poste
  const metal = M({ color: '#5a646a', metalness: 0.6, roughness: 0.4 });
  cyl(P, 0.09, 0.13, 7.2, metal, 4.2, 3.6, -4, 16); cyl(P, 0.3, 0.38, 0.3, metal, 4.2, 0.15, -4, 16);
  const horns = []; for (const [sd, ry] of [[-1, -1.05], [1, 1.05]]) { const hg = new THREE.Group(); hg.position.set(4.2 + sd * 0.25, 6.7, -4 + 0.1); hg.rotation.set(0.15, ry, 0); P.add(hg);
    const hm = M({ color: '#d8dcd4', metalness: 0.35, roughness: 0.45, side: THREE.DoubleSide }); const cone = put(hg, new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.12, 1.1, 28, 1, true), hm), 0, 0, 0.5); cone.rotation.x = Math.PI / 2;
    const rim = put(hg, new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 32), hm), 0, 0, 1.05); put(hg, new THREE.Mesh(new THREE.CircleGeometry(0.6, 28), M({ color: '#2a2e30', side: THREE.DoubleSide })), 0, 0, 0.3); horns.push(hg); }
  rbox(P, 0.9, 0.12, 0.12, metal, 4.2, 6.7, -4, 0.02);
  // postes de luz, bancos, canteiros com árvores
  for (const [xx, zz] of [[-6, -2], [7.5, 2], [-8, 6]]) { cyl(P, 0.06, 0.09, 3.6, M({ color: '#2a2e2c', metalness: 0.5, roughness: 0.4 }), xx, 1.8, zz, 10); put(P, new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), M({ color: '#fff6d8', emissive: '#ffe0a0', emissiveIntensity: 0.4 })), xx, 3.7, zz); }
  const bm = texMat(planks({ hue: 26, sat: 40, lit: 38, ph: 128 }), 1, 0.4); for (const [xx, zz, ry] of [[-3.5, 3, 0.2], [8.8, -1, -1.2]]) { const b = new THREE.Group(); b.position.set(xx, 0, zz); b.rotation.y = ry; P.add(b); rbox(b, 1.8, 0.08, 0.5, bm, 0, 0.45, 0, 0.02); rbox(b, 1.8, 0.4, 0.06, bm, 0, 0.75, -0.24, 0.02); for (const lx of [-0.8, 0.8]) rbox(b, 0.08, 0.45, 0.5, M({ color: '#2a2e2c' }), lx, 0.22, 0, 0.02); }
  for (const [xx, zz, s] of [[-11, -5, 1.1], [11, -6, 1.2], [-13, 4, 1.3], [13.5, 3, 1.1]]) { cyl(P, 1.1, 1.2, 0.6, M({ color: '#bdb3a2' }), xx, 0.3, zz, 24); put(P, new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.05, 24), M({ color: '#5a4a32' })), xx, 0.58, zz); tree(P, xx, zz, s); }
  P.userData = { horns, dust: motes(P, 400, [-12, 0.3, -8, 24, 8, 18], '#fff0d0', 0.05, 0.6), clockFace: clock };
  const sun = new THREE.DirectionalLight('#ffd9a8', 3.2); sun.position.set(300 + 18, 16, 14); sun.target.position.set(300, 0, -6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 80 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
  P.userData.sun = sun; P.userData.hemi = new THREE.HemisphereLight('#bcd8ee', '#8a7458', 1.0); scene.add(P.userData.hemi);
}

/* ======================= 3. RÁDIO NA COZINHA ======================= */
const K = new THREE.Group(); K.position.set(-300, 0, 0); scene.add(K);
{ // parede de azulejo branco com faixa verde, janela clara atrás
  const TL = tiles({ base: [45, 20, 90], vary: 2, grout: '#c8c2b4', n: 8, g: 7 });
  plane(K, 8, 3.2, texMat(TL, 8, 3.2, { roughness: 0.3, bumpScale: 1.2 }), 0, 1.6, -1.6);
  plane(K, 8, 0.14, M({ color: '#4a8a6a', roughness: 0.4 }), 0, 1.25, -1.595);
  plane(K, 8, 3, texMat(plaster({ color: '#e6dcc4' }), 4, 2), 0, 4.6, -1.6);
  // janela clara (exposição alta) com cortina curta
  const [oc, ox] = cv(512); let g = ox.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#d8eef8'); g.addColorStop(0.6, '#f8f4e0'); g.addColorStop(1, '#b8d0a0'); ox.fillStyle = g; ox.fillRect(0, 0, 512, 512); ox.fillStyle = '#9ab888'; for (let i = 0; i < 8; i++) { ox.beginPath(); ox.arc(rnd() * 512, 420 + rnd() * 60, 60 + rnd() * 50, 0, 7); ox.fill(); }
  plane(K, 1.2, 1.1, new THREE.MeshBasicMaterial({ map: tex(oc), color: '#ffffff' }), 0.9, 1.95, -1.58); windowFrame(K, 1.2, 1.1, 0.9, 1.95, -1.52, { frame: '#f4eee0' });
  curtain(K, 1.5, 0.45, '#e8c8a0', 0.9, 2.42, -1.42, 0, 9);
  // prateleira com potes
  rbox(K, 1.6, 0.05, 0.3, texMat(planks({ hue: 28, sat: 40, lit: 46 }), 1, 0.3), -1.1, 2.0, -1.45, 0.01);
  for (let i = 0; i < 5; i++) { cyl(K, 0.08, 0.08, 0.2 + rnd() * 0.1, M({ color: ['#c84a3a', '#e8d090', '#6a9ac0', '#f0ece0', '#b87a3a'][i], roughness: 0.4 }), -1.7 + i * 0.3, 2.14, -1.45, 18); }
  // mesa de madeira
  const tw = texMat(planks({ hue: 30, sat: 45, lit: 48, ph: 170 }), 1.4, 1.4, { roughness: 0.55, bumpScale: 1.2 });
  rbox(K, 2.6, 0.08, 1.6, tw, 0, 0.76, -0.4, 0.02);
  // rádio
  const rd = new THREE.Group(); rd.position.set(0, 0.8, -0.55); rd.rotation.y = -0.25; K.add(rd);
  const rw = texMat(planks({ hue: 20, sat: 50, lit: 30, ph: 1024 }), 1, 1, { roughness: 0.35, bumpScale: 0.3 });
  rbox(rd, 0.62, 0.36, 0.22, rw, 0, 0.18, 0, 0.05);
  rbox(rd, 0.3, 0.26, 0.02, M({ map: fabric({ color: '#c8b48a' }).map, roughness: 1 }), -0.13, 0.18, 0.105, 0.02);
  for (let i = 0; i < 5; i++) rbox(rd, 0.3, 0.012, 0.012, rw, -0.13, 0.08 + i * 0.05, 0.12, 0.004);
  const [dc, dx] = cv(256, 128); dx.fillStyle = '#f2dca0'; dx.fillRect(0, 0, 256, 128); dx.fillStyle = '#3a2a1a'; dx.font = '700 20px RC, sans-serif'; dx.textAlign = 'center'; for (let i = 0; i < 7; i++) { dx.fillRect(18 + i * 36, 28, 2, 26); dx.fillText(String(55 + i * 15), 19 + i * 36, 80); } dx.fillStyle = '#c83a2e'; dx.fillRect(150, 18, 4, 92);
  const dial = put(rd, new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.1), M({ map: tex(dc), emissive: '#ffcc80', emissiveMap: tex(dc), emissiveIntensity: 0.0, roughness: 0.3 })), 0.15, 0.25, 0.112);
  rbox(rd, 0.25, 0.13, 0.02, M({ color: '#c8a050', metalness: 0.8, roughness: 0.25 }), 0.15, 0.25, 0.104, 0.015);
  for (const kxp of [0.08, 0.22]) { const kb = cyl(rd, 0.035, 0.04, 0.04, M({ color: '#2a1e18', roughness: 0.4 }), kxp, 0.1, 0.12, 20); kb.rotation.x = Math.PI / 2; const kd = cyl(rd, 0.012, 0.012, 0.045, M({ color: '#c8a050', metalness: 0.8, roughness: 0.3 }), kxp, 0.1, 0.122, 10); kd.rotation.x = Math.PI / 2; }
  const handle = put(rd, new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 8, 24, Math.PI), M({ color: '#2a1e18', roughness: 0.4 })), 0, 0.36, 0);
  // xícara com vapor, pão, pote de leite
  const cup = new THREE.Group(); cup.position.set(-0.55, 0.8, -0.2); K.add(cup); const cm = M({ color: '#f4f0e8', roughness: 0.25 });
  put(cup, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.11, 24, 1, true), M({ color: '#f4f0e8', roughness: 0.25, side: THREE.DoubleSide })), 0, 0.055, 0); put(cup, new THREE.Mesh(new THREE.CircleGeometry(0.055, 24), M({ color: '#5a3018', roughness: 0.15 })), 0, 0.09, 0).rotation.x = -Math.PI / 2;
  put(cup, new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 16), cm), 0.065, 0.055, 0).rotation.y = 0; cyl(cup, 0.1, 0.1, 0.012, cm, 0, 0.006, 0, 28);
  const steam = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffffff', transparent: true, opacity: 0.15, depthWrite: false })); cup.add(s); return s; });
  const bread = put(K, new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), M({ color: '#c88a4a', roughness: 0.7 })), 0.55, 0.86, -0.15); bread.scale.set(1.5, 0.6, 0.85);
  for (let i = 0; i < 3; i++) rbox(K, 0.02, 0.012, 0.16, M({ color: '#f0d8a8' }), 0.45 + i * 0.1, 0.92, -0.15, 0.005, 0.3);
  const jar = put(K, new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.26, 24), new THREE.MeshPhysicalMaterial({ color: '#f8f8f4', roughness: 0.15, transmission: 0, clearcoat: 1 })), -0.95, 0.93, -0.6);
  // luz da janela: sol suave, feixe, poeira
  const ks = new THREE.DirectionalLight('#ffe2b4', 2.6); ks.position.set(-300 + 2.5, 4, -6); ks.target.position.set(-300, 0.8, -0.3); ks.castShadow = true; ks.shadow.mapSize.set(2048, 2048); Object.assign(ks.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 }); ks.shadow.bias = -0.0008; scene.add(ks, ks.target);
  const fill = new THREE.PointLight('#ffd8b0', 1.5, 6, 1.5); fill.position.set(-300 - 1, 1.6, 1.5); scene.add(fill);
  K.userData = { ks, fill, steam, dial, beam: shaft(K, V(0.9, 2.2, -1.5), V(0.0, 0.8, -0.3), 0.45, 0.9, '#fff0d0', 0.07), dust: motes(K, 260, [-1, 0.75, -1.5, 2.2, 1.6, 2], '#fff4dc', 0.012, 0.8), hemi: new THREE.HemisphereLight('#f0e8d8', '#7a6048', 0.8) };
  scene.add(K.userData.hemi);
}

/* ======================= personagens ======================= */
const hero = cutout(HERO, 1.78, 3);
const crowd = Array.from({ length: 10 }, (_, i) => cutout(civ(i + 30, i % 3 === 1 ? { hat: 'scarf', hatC: '#a84a4a' } : {}), 1.5 + (i % 3) * 0.1, 1));
const LEG = cutout(civ(7, { helmet: true, hair: null, top: HERO.top, sleeve: HERO.sleeve, cape: HERO.cape, chest: true, belt: HERO.belt }), 1.6, 1);
const place = (p, x, y, z, P = {}) => { p.m.position.set(x, y, z); p.m.visible = true; p.P = P; };

/* ======================= planos ======================= */
const T1 = 3.0, T2 = 6.4, DUR = 9.4;
const SETS = [R, P, K];
function lights(which) { R.userData.lamp.visible = R.userData.moon.visible = R.userData.hemi.visible = which === 0; P.userData.sun.visible = P.userData.hemi.visible = which === 1; K.userData.ks.visible = K.userData.fill.visible = K.userData.hemi.visible = which === 2; }
function renderAt(t) {
  const s = t < T1 ? 0 : t < T2 ? 1 : 2; SETS.forEach((g, i) => g.visible = i === s); lights(s); for (const p of people) p.m.visible = false;
  let pos, look, fov, focus, ap, bg = '#000';
  if (s === 0) { const k = ease(t / T1);
    scene.background = new THREE.Color('#05080f'); scene.fog = null; renderer.toneMappingExposure = 1.1; bloom.strength = 0.35; bloom.threshold = 0.88; grade.uniforms.warm.value = 1;
    const fl = 0.92 + 0.08 * Math.sin(t * 13) * Math.sin(t * 5.3); R.userData.lamp.intensity = 9 * fl; R.userData.dust.update(t);
    place(hero, 0.62, 0, -0.62, { turn: 0.2, look: [0.6, 0.15], brow: 0.85, mouth: 'line', blink: Math.max(0, 1 - Math.abs(t - 1.6) / 0.08), cape: 0.3 }); Object.assign(hero, { key: [-1, 0], keyC: 'rgba(255,190,120,', rimC: 'rgba(140,190,255,', rim: 0.55, shade: 0.3 });
    pos = lerpV([1.15, 1.4, 2.3], [0.95, 1.4, 1.95], k); look = V(0.32, 1.5, -1.0); fov = 42; focus = pos.distanceTo(hero.m.position.clone().add(V(0, 1.4, 0))); ap = (location.search.includes("ap0") ? 0 : 0.009); }
  else if (s === 1) { const k = ease((t - T1) / (T2 - T1));
    scene.background = new THREE.Color('#bcd6e8'); scene.fog = new THREE.Fog('#d8dcd0', 30, 120); renderer.toneMappingExposure = 1.0; bloom.strength = 0.35; bloom.threshold = 0.85; grade.uniforms.warm.value = 1; P.userData.dust.update(t);
    P.userData.horns.forEach((h, i) => h.scale.setScalar(1 + 0.03 * Math.abs(Math.sin(t * 28 + i))));
    const spots = [[-1.2, -0.5], [0.3, 0.4], [1.6, -0.9], [2.8, 0.6], [-2.4, 0.8], [0.9, 1.9], [-0.6, 2.4], [2.2, 2.6], [3.8, -0.3], [-3.2, -0.9]];
    crowd.forEach((p, i) => place(p, 300 + spots[i][0] + 2.4, 0, spots[i][1] + 0.6, { back: true, turn: -0.25 + (i % 3) * 0.1, look: [0.5, -0.9], mouth: 'line', blink: 0 }));
    place(LEG, 300 - 9.5, 0, -2.6, { turn: 0.4, mouth: 'smile', hR: [140, -190 - 60 * Math.abs(Math.sin(t * 7))] });
    place(hero, 300 + 2.0, 0, 3.6, { back: true, turn: 0.25, look: [0.4, -0.9], cape: 0.5 }); Object.assign(hero, { key: [1, 0], keyC: 'rgba(255,224,180,', rimC: 'rgba(255,220,170,', rim: 0.45, shade: 0.24 });
    for (const p of crowd.concat([LEG])) Object.assign(p, { key: [1, 0], keyC: 'rgba(255,224,180,', rimC: 'rgba(255,220,170,', rim: 0.4, shade: 0.24 });
    pos = lerpV([300 + 5.5, 8.5, 17], [300 + 4.2, 4.2, 10.5], k); look = lerpV([300 + 1.5, 3.0, -6], [300 + 2.8, 4.0, -4.5], k); fov = 40; focus = pos.distanceTo(V(300 + 3, 2, -2)); ap = 0.004; }
  else { const k = ease((t - T2) / (DUR - T2));
    scene.background = new THREE.Color('#f0e8d8'); scene.fog = null; renderer.toneMappingExposure = 1.05; bloom.strength = 0.4; bloom.threshold = 0.8; K.userData.dust.update(t);
    K.userData.steam.forEach((s2, i) => { const a = ((t * 0.35 + i / 10) % 1); s2.position.set(Math.sin(a * 6 + i) * 0.02, 0.1 + a * 0.3, Math.cos(a * 5 + i) * 0.015); s2.scale.setScalar(0.04 + a * 0.12); s2.material.opacity = 0.18 * Math.sin(a * Math.PI); });
    pos = lerpV([-300 + 0.75, 1.18, 1.15], [-300 + 0.45, 1.08, 0.75], k); look = V(-300 - 0.05, 0.95, -0.5); fov = 32; focus = pos.distanceTo(V(-300, 0.98, -0.45)); ap = 0.03; }
  camera.position.copy(pos); camera.lookAt(look); camera.fov = fov; camera.updateProjectionMatrix(); camera.rotateZ(s === 0 ? 0.02 : s === 1 ? -0.025 : 0.03); camera.updateMatrixWorld();
  camera.near = 0.1; camera.far = 160; camera.updateProjectionMatrix(); bokeh.uniforms.nearClip.value = 0.1; bokeh.uniforms.farClip.value = 160; bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = ap; grade.uniforms.t.value = t;
  let dip = 0; for (const e of [T1, T2]) { const d = Math.abs(t - e); if (d < 0.08) dip = 0.6 * (1 - d / 0.08); } grade.uniforms.dip.value = dip;
  for (const p of people) if (p.m.visible) { face(p); drawPerson(p, t); }
  composer.render();
  window.PROJ = { dbg: [project(V(-6.6, 1.5, -21.7)), project(V(-0.55, 1.55, -2.5)), project(V(1.15, 1.55, -2.5)), project(V(0.62, 1.55, -0.62))], horn: project(V(300 + 4.2, 6.7, -3.6)), radio: project(V(-300 + 0.1, 1.05, -0.45)) };
  window.draw(t);
}
window.SCENE = { DUR, M: {}, CAPS: [], draw() {}, nocap: () => true,
  overlay(t) { const c = ctx;
    if (t < T1) { c.save(); c.globalAlpha = Math.min(1, (T1 - t) / 0.25); fitT(c, 'CHERNOBYL', W / 2 - 20, 300, 104, '#f4c24e', 560); T(c, '1986', W / 2 - 20, 376, 54, '#ffffff'); c.restore(); }
    const P2 = window.PROJ || {};
    if (P2.horn) callout(c, t, T1 + 0.6, T2 - 0.1, P2.horn[0], P2.horn[1], 150, 620, 'ALTO-FALANTE', 'ordem de evacuação');
    tag(c, t, T2 + 0.3, DUR - 0.1, 'NENHUM ALERTA', '#ff6a6a');
    if (P2.radio) callout(c, t, T2 + 0.9, DUR - 0.1, P2.radio[0], P2.radio[1], 160, 600, 'RÁDIO', 'em silêncio');
  } };
window.DURATION = DUR; window.renderAt = renderAt;
window.ready = document.fonts.load('800 50px RC').then(() => document.fonts.load('700 50px RC')).then(() => true);
if (!location.search.includes('render')) { let s0 = null; const loop = (ts) => { if (s0 === null) s0 = ts; renderAt(((ts - s0) / 1000) % DUR); requestAnimationFrame(loop); }; window.ready.then(() => requestAnimationFrame(loop)); }
