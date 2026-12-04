// Curto 5 (híbrido v2): ponte ao entardecer, banheiro, cozinha (rádio, geladeira, pasta, frasco), raio X, parque da roda-gigante.
import { panelBlock, nightFacades, smoke, lampPost, fence, streetDecals } from '../hib2/ext.js';
import { THREE, scene, V, cv, tex, rnd, brick, planks, tiles, plaster, fabric, stone, M, texMat, put, rbox, box, cyl, plane, curtain, windowFrame, tree, motes, shaft, glowTex } from '../hib2/lib.js';
import { sprite } from './sets1.js';

const dirLight = (g, c, i, pos, tgt, size, map = 2048) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...pos); l.target.position.set(...tgt); l.castShadow = true; l.shadow.mapSize.set(map, map);
  Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 120 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; g.add(l, l.target); return l; };

/* ======================= PONTE AO ENTARDECER, A USINA PEGANDO FOGO ======================= */
export function buildBridge() {
  const B = new THREE.Group(); scene.add(B);
  const con = stone({ color: [30, 8, 52], n: 4 });
  rbox(B, 9, 0.6, 120, texMat(con, 2, 26, { roughness: 0.9 }), 0, -0.3, -40, 0.05);
  for (const sx of [-4.2, 4.2]) { rbox(B, 0.6, 0.35, 120, M({ color: '#9a948a', roughness: 0.8 }), sx, 0.17, -40, 0.06);
    for (let z = 18; z > -100; z -= 2.2) rbox(B, 0.1, 1.1, 0.1, M({ color: '#3a4448', metalness: 0.5, roughness: 0.45 }), sx, 0.9, z, 0.02);
    for (const yy of [0.75, 1.4]) rbox(B, 0.12, 0.1, 120, M({ color: '#4a5458', metalness: 0.5, roughness: 0.4 }), sx, yy, -40, 0.03); }
  const lampM = M({ color: '#fff0c8', emissive: '#ffc070', emissiveIntensity: 3 }); for (let z = 10; z > -100; z -= 18) for (const sx of [-4.4, 4.4]) { cyl(B, 0.07, 0.1, 5, M({ color: '#2a3034', metalness: 0.5 }), sx, 2.5, z, 10); rbox(B, 0.9, 0.08, 0.08, M({ color: '#2a3034' }), sx * 0.9, 5, z, 0.02); put(B, new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), lampM), sx * 0.82, 4.85, z); }
  const ll = [6, -12].map(z => { const l = new THREE.PointLight('#ffb870', 10, 16, 1.6); l.position.set(-3.6, 4.6, z); B.add(l); return l; });
  for (let z = 0; z > -110; z -= 22) { box(B, 2.4, 14, 2.4, M({ color: '#6a665e', roughness: 0.9 }), 0, -7.6, z); }
  plane(B, 600, 600, M({ color: '#1a2630', roughness: 0.15, metalness: 0.5, envMapIntensity: 0.8 }), 0, -8, -100, -Math.PI / 2);
  // céu do entardecer com a usina em chamas
  const [c, x] = cv(4096, 1024); let g = x.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#1a1e3a'); g.addColorStop(0.45, '#5a3a5a'); g.addColorStop(0.7, '#d0704a'); g.addColorStop(0.8, '#3a2a30'); g.addColorStop(1, '#141418'); x.fillStyle = g; x.fillRect(0, 0, 4096, 1024);
  const RX = 1700; g = x.createRadialGradient(RX, 760, 20, RX, 760, 700); g.addColorStop(0, 'rgba(255,170,90,.9)'); g.addColorStop(0.3, 'rgba(255,110,60,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 4096, 1024);
  g = x.createLinearGradient(RX - 70, 0, RX + 70, 0); g.addColorStop(0, 'rgba(160,215,255,0)'); g.addColorStop(0.5, 'rgba(215,240,255,.9)'); g.addColorStop(1, 'rgba(160,215,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(RX - 24, 730); x.lineTo(RX - 90, 0); x.lineTo(RX + 90, 0); x.lineTo(RX + 24, 730); x.fill();
  for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(60,40,50,${0.25 + rnd() * 0.3})`; x.beginPath(); x.ellipse(RX - 300 + rnd() * 700, 300 + rnd() * 380, 160 + rnd() * 200, 50 + rnd() * 60, 0, 0, 7); x.fill(); }
  for (let i = 0; i < 40; i++) { const bw = 40 + rnd() * 140, bh = 30 + rnd() * 120, bx = rnd() * 4096; x.fillStyle = '#1c1820'; x.fillRect(bx, 820 - bh, bw, bh + 200); }
  x.fillStyle = '#16141c'; x.fillRect(RX - 220, 700, 440, 160); x.fillRect(RX - 120, 640, 160, 70); x.fillRect(RX + 120, 470, 52, 260); x.fillStyle = '#c83a2e'; for (let k = 0; k < 8; k++) x.fillRect(RX + 120, 480 + k * 30, 52, 12);
  for (let k = 0; k < 20; k++) { x.fillStyle = `rgba(255,${110 + rnd() * 110},50,${0.6 + rnd() * 0.4})`; x.beginPath(); x.arc(RX - 120 + rnd() * 240, 690 + rnd() * 40, 12 + rnd() * 30, 0, 7); x.fill(); }
  const sky = plane(B, 700, 175, new THREE.MeshBasicMaterial({ map: tex(c), fog: false }), -60, 50, -260); sky.material.map.wrapS = THREE.ClampToEdgeWrapping;
  const fireL = new THREE.PointLight('#ff8a40', 0, 400, 0.6); fireL.position.set(-60, 30, -200); B.add(fireL);
  const hemi = new THREE.HemisphereLight('#8a6a8a', '#2a1c18', 0.9); B.add(hemi); const key = dirLight(B, '#ffa070', 1.6, [-30, 14, -60], [0, 0, -10], 20);
  // a cidade de onde o povo veio (atrás da câmera no contraplano) e a fumaça da usina subindo no horizonte
  panelBlock(B, { x: -34, z: 62, ry: Math.PI, floors: 9, bays: 12, hue: 36, lit: 70, litK: 0.6 }); panelBlock(B, { x: 12, z: 74, ry: Math.PI * 1.04, floors: 16, bays: 10, hue: 40, lit: 72, litK: 0.6 }); panelBlock(B, { x: 50, z: 58, ry: Math.PI * 1.12, floors: 9, bays: 10, hue: 32, lit: 68, litK: 0.6 }); panelBlock(B, { x: -70, z: 80, ry: Math.PI * 0.92, floors: 16, bays: 9, hue: 38, lit: 70, litK: 0.6 });
  for (const zz of [30, 22]) for (const sx of [-1, 1]) lampPost(B, sx * 5.2, zz, sx < 0 ? 0 : Math.PI).bulb.emissiveIntensity = 4;
  const plume = smoke(B, V(-118, 4, -250), { n: 40, rise: 7, wind: [3.5, 0.5], size: [26, 90], life: 12, op: 0.85, spread: 20, color: '#4a3a44', lit: '#ff9a50', litK: 0.5 });
  const embers = motes(B, 500, [-30, -2, -90, 60, 24, 100], '#ffb070', 0.15, 0.9); const green = motes(B, 400, [-5, 0, -14, 10, 4, 20], '#9aff9a', 0.05, 0);
  return { g: B, update(t, gk = 0) { nightFacades(true, 1.4); plume.update(t); fireL.intensity = 1.2 * (0.85 + 0.15 * Math.sin(t * 7)); embers.update(t * 2); green.update(t); green.pts.material.opacity = 0.9 * gk; } };
}

/* ======================= BANHEIRO ======================= */
export function buildBath() {
  const G = new THREE.Group(); scene.add(G); const W = 3.8, H = 2.8, D = 3.8;
  const wt = tiles({ base: [190, 18, 90], vary: 2, grout: '#c8ccc8', n: 8, g: 6 }), ft = tiles({ base: [200, 10, 30], checker: [45, 20, 88], vary: 2, grout: '#9a9a94', n: 8, g: 4 });
  plane(G, W, D, texMat(ft, 2, 2, { roughness: 0.35, bumpScale: 1 }), 0, 0, 0, -Math.PI / 2);
  const wm = (w) => texMat(wt, w / 1.2, H / 1.2, { roughness: 0.25, bumpScale: 1 });
  plane(G, W, H, wm(W), 0, H / 2, -D / 2); plane(G, D, H, wm(D), -W / 2, H / 2, 0, 0, Math.PI / 2); plane(G, D, H, wm(D), W / 2, H / 2, 0, 0, -Math.PI / 2); plane(G, W, D, M({ color: '#e8e4dc' }), 0, H, 0, Math.PI / 2);
  for (const [w, x, z, ry] of [[W, 0, -D / 2 + 0.01, 0], [D, -W / 2 + 0.01, 0, Math.PI / 2], [D, W / 2 - 0.01, 0, -Math.PI / 2]]) { const b = plane(G, w, 0.12, M({ color: '#3a7a9a', roughness: 0.3 }), x, 1.2, z, 0, ry); }
  const por = M({ color: '#f6f6f2', roughness: 0.18 }), chrome = M({ color: '#d8dcdc', metalness: 0.95, roughness: 0.12 });
  cyl(G, 0.13, 0.2, 0.82, por, 0, 0.41, -1.62, 24); rbox(G, 0.75, 0.16, 0.5, por, 0, 0.88, -1.6, 0.07); rbox(G, 0.6, 0.05, 0.36, M({ color: '#e4ecec', roughness: 0.1 }), 0, 0.95, -1.58, 0.03);
  cyl(G, 0.02, 0.02, 0.22, chrome, 0, 1.06, -1.8, 10); const sp = rbox(G, 0.04, 0.04, 0.16, chrome, 0, 1.16, -1.73, 0.015);
  for (const sx of [-0.12, 0.12]) cyl(G, 0.025, 0.025, 0.05, chrome, sx, 1.0, -1.8, 10);
  rbox(G, 0.82, 0.92, 0.04, M({ color: '#d8c8a0' }), 0, 1.75, -1.88, 0.03); const mir = plane(G, 0.72, 0.82, new THREE.MeshStandardMaterial({ color: '#b8ccd8', metalness: 1, roughness: 0.05, envMapIntensity: 1.2 }), 0, 1.75, -1.855);
  rbox(G, 0.8, 0.04, 0.16, M({ color: '#f2f0ea' }), 0, 1.26, -1.82, 0.01); for (let i = 0; i < 4; i++) cyl(G, 0.025, 0.03, 0.1 + i * 0.02, M({ color: ['#4aa8c8', '#e8a040', '#f0f0e8', '#c84a6a'][i], roughness: 0.3 }), -0.3 + i * 0.18, 1.33, -1.82, 12);
  cyl(G, 0.015, 0.015, 0.7, chrome, -1.1, 1.3, -1.83, 8).rotation.z = Math.PI / 2; const towel = curtain(G, 0.55, 0.8, '#e8b860', -1.1, 0.95, -1.8, 0, 3);
  // relógio de parede digital 04:10
  const [cc, cx] = cv(256, 128); cx.fillStyle = '#120a08'; cx.fillRect(0, 0, 256, 128); cx.font = '800 96px RC, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#ff4a30'; cx.fillText('04:10', 128, 68);
  rbox(G, 0.44, 0.24, 0.08, M({ color: '#2a2220', roughness: 0.4 }), 1.05, 1.9, -1.86, 0.03); plane(G, 0.36, 0.18, new THREE.MeshBasicMaterial({ map: tex(cc) }), 1.05, 1.9, -1.815);
  // água correndo
  const stream = put(G, new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.2, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.6, roughness: 0.05, emissive: '#6a9ac0', emissiveIntensity: 0.3 })), 0, 1.04, -1.66);
  const drops = Array.from({ length: 14 }, () => sprite(G, '#d8f0ff', 0.03, 0.6, 0, 1, -1.6));
  const lamp = new THREE.PointLight('#ffe2b8', 14, 8, 1.4); lamp.position.set(0, 2.55, -0.3); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002; G.add(lamp);
  put(G, new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), M({ color: '#fff', emissive: '#fff0d0', emissiveIntensity: 2 })), 0, 2.68, -0.3);
  const hemi = new THREE.HemisphereLight('#e8f0f0', '#8a8478', 0.7); G.add(hemi);
  const steam = motes(G, 200, [-1, 0.9, -1.8, 2, 1.6, 2], '#ffffff', 0.04, 0.35);
  return { g: G, update(t, on = 1) { stream.visible = on > 0; drops.forEach((s, i) => { const a = ((t * 2 + i / 14) % 1); s.visible = on > 0; s.position.set(Math.sin(i * 2.1) * 0.04, 1.0 - a * 0.06, -1.62 + Math.cos(i) * 0.04); s.material.opacity = 0.6 * (1 - a); }); steam.update(t); } };
}

/* ======================= COZINHA: rádio, geladeira com leite, pasta de documentos, frasco ======================= */
export function buildKitchen() {
  const K = new THREE.Group(); scene.add(K);
  const TL = tiles({ base: [45, 20, 90], vary: 2, grout: '#c8c2b4', n: 8, g: 7 });
  plane(K, 8, 1.25, texMat(TL, 8, 1.25, { roughness: 0.3, bumpScale: 1.2 }), 0, 0.625 + 0.6, -1.6); plane(K, 8, 0.14, M({ color: '#4a8a6a', roughness: 0.4 }), 0, 1.25 + 0.6, -1.595);
  plane(K, 8, 0.6, texMat(TL, 8, 0.6, { roughness: 0.3 }), 0, 0.3, -1.6);
  plane(K, 8, 2.4, texMat(plaster({ color: '#e6dcc4' }), 4, 1.2), 0, 3.12, -1.6);
  plane(K, 8, 6, texMat(planks({ hue: 30, sat: 30, lit: 40, ph: 110 }), 3, 2.2, { roughness: 0.6 }), 0, 0, 1.4, -Math.PI / 2);
  plane(K, 3, 4.3, texMat(plaster({ color: '#d8ceb4' }), 2, 2), -3.6, 2.15, -0.1, 0, Math.PI / 2); box(K, 8, 0.1, 4, M({ color: '#ece6d8' }), 0, 4.3, 0.4);
  const [oc, ox] = cv(512); let g = ox.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#d8eef8'); g.addColorStop(0.6, '#f8f4e0'); g.addColorStop(1, '#b8d0a0'); ox.fillStyle = g; ox.fillRect(0, 0, 512, 512); ox.fillStyle = '#9ab888'; for (let i = 0; i < 8; i++) { ox.beginPath(); ox.arc(rnd() * 512, 420 + rnd() * 60, 60 + rnd() * 50, 0, 7); ox.fill(); }
  plane(K, 1.2, 1.1, new THREE.MeshBasicMaterial({ map: tex(oc), color: '#ffffff' }), 0.9, 2.15, -1.58); windowFrame(K, 1.2, 1.1, 0.9, 2.15, -1.52, { frame: '#f4eee0' }); curtain(K, 1.5, 0.45, '#e8c8a0', 0.9, 2.62, -1.42, 0, 9);
  rbox(K, 1.6, 0.05, 0.3, texMat(planks({ hue: 28, sat: 40, lit: 46 }), 1, 0.3), -1.1, 2.2, -1.45, 0.01);
  for (let i = 0; i < 5; i++) cyl(K, 0.08, 0.08, 0.2 + rnd() * 0.1, M({ color: ['#c84a3a', '#e8d090', '#6a9ac0', '#f0ece0', '#b87a3a'][i], roughness: 0.4 }), -1.7 + i * 0.3, 2.34, -1.45, 18);
  // balcão com pia ao fundo
  rbox(K, 2.2, 0.9, 0.6, M({ color: '#7a9a8a', roughness: 0.6 }), 2.4, 0.45, -1.28, 0.03); rbox(K, 2.3, 0.05, 0.66, M({ color: '#e8e4dc', roughness: 0.3 }), 2.4, 0.92, -1.28, 0.02);
  // mesa
  const tw = texMat(planks({ hue: 30, sat: 45, lit: 48, ph: 170 }), 1.4, 1.4, { roughness: 0.55, bumpScale: 1.2 });
  rbox(K, 2.6, 0.08, 1.6, tw, 0, 0.76, -0.4, 0.02); for (const [lx, lz] of [[-1.2, -1.1], [1.2, -1.1], [-1.2, 0.3], [1.2, 0.3]]) rbox(K, 0.08, 0.74, 0.08, tw, lx, 0.37, lz, 0.02);
  const [cl, clx] = cv(256); clx.fillStyle = '#f4f0e8'; clx.fillRect(0, 0, 256, 256); clx.fillStyle = '#d84a3a'; for (let i = 0; i < 256; i += 32) { clx.globalAlpha = 0.5; clx.fillRect(i, 0, 14, 256); clx.fillRect(0, i, 256, 14); } clx.globalAlpha = 1;
  // rádio
  const rd = new THREE.Group(); rd.position.set(0, 0.8, -0.55); rd.rotation.y = -0.25; K.add(rd);
  const rw = texMat(planks({ hue: 20, sat: 50, lit: 30, ph: 1024 }), 1, 1, { roughness: 0.35, bumpScale: 0.3 });
  rbox(rd, 0.62, 0.36, 0.22, rw, 0, 0.18, 0, 0.05); rbox(rd, 0.3, 0.26, 0.02, M({ map: fabric({ color: '#c8b48a' }).map, roughness: 1 }), -0.13, 0.18, 0.105, 0.02);
  for (let i = 0; i < 5; i++) rbox(rd, 0.3, 0.012, 0.012, rw, -0.13, 0.08 + i * 0.05, 0.12, 0.004);
  const [dc, dx] = cv(256, 128); dx.fillStyle = '#f2dca0'; dx.fillRect(0, 0, 256, 128); dx.fillStyle = '#3a2a1a'; dx.font = '700 20px RC, sans-serif'; dx.textAlign = 'center'; for (let i = 0; i < 7; i++) { dx.fillRect(18 + i * 36, 28, 2, 26); dx.fillText(String(55 + i * 15), 19 + i * 36, 80); } dx.fillStyle = '#c83a2e'; dx.fillRect(150, 18, 4, 92);
  put(rd, new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.1), M({ map: tex(dc), roughness: 0.3 })), 0.15, 0.25, 0.112); rbox(rd, 0.25, 0.13, 0.02, M({ color: '#c8a050', metalness: 0.8, roughness: 0.25 }), 0.15, 0.25, 0.104, 0.015);
  for (const kxp of [0.08, 0.22]) { const kb = cyl(rd, 0.035, 0.04, 0.04, M({ color: '#2a1e18', roughness: 0.4 }), kxp, 0.1, 0.12, 20); kb.rotation.x = Math.PI / 2; }
  put(rd, new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 8, 24, Math.PI), M({ color: '#2a1e18', roughness: 0.4 })), 0, 0.36, 0);
  // xícara, pão
  const cup = new THREE.Group(); cup.position.set(-0.55, 0.8, -0.2); K.add(cup); const cm = M({ color: '#f4f0e8', roughness: 0.25 });
  put(cup, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.11, 24, 1, true), M({ color: '#f4f0e8', roughness: 0.25, side: THREE.DoubleSide })), 0, 0.055, 0); put(cup, new THREE.Mesh(new THREE.CircleGeometry(0.055, 24), M({ color: '#5a3018', roughness: 0.15 })), 0, 0.09, 0).rotation.x = -Math.PI / 2; cyl(cup, 0.1, 0.1, 0.012, cm, 0, 0.006, 0, 28);
  const steam = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffffff', transparent: true, opacity: 0.15, depthWrite: false })); cup.add(s); return s; });
  const bread = put(K, new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), M({ color: '#c88a4a', roughness: 0.7 })), 0.95, 0.86, -0.75); bread.scale.set(1.5, 0.6, 0.85);
  // pasta de documentos com selo
  const folder = new THREE.Group(); folder.position.set(-0.75, 0.81, -0.75); folder.rotation.y = 0.35; K.add(folder);
  rbox(folder, 0.42, 0.03, 0.32, M({ color: '#b08454', roughness: 0.7 }), 0, 0.015, 0, 0.01); for (let i = 0; i < 3; i++) rbox(folder, 0.38, 0.005, 0.29, M({ color: '#f4f0e4' }), 0.01 * i, 0.034 + i * 0.004, 0.01 * i, 0.002);
  rbox(folder, 0.44, 0.006, 0.04, M({ color: '#a82a2a' }), 0, 0.05, 0, 0.002); cyl(folder, 0.035, 0.035, 0.012, M({ color: '#e2a83a', metalness: 0.5, roughness: 0.3, emissive: '#a8721e', emissiveIntensity: 0.3 }), 0.1, 0.055, 0.06, 16);
  const folderGlow = sprite(K, '#ffe8a0', 0.9, 0, -0.75, 0.9, -0.75);
  // frasco de leite (vidro) na mesa, que brilha verde
  const pts = [[0, 0], [0.07, 0], [0.072, 0.02], [0.07, 0.15], [0.055, 0.2], [0.028, 0.24], [0.026, 0.28], [0.03, 0.29], [0, 0.29]].map(([a, b]) => new THREE.Vector2(a, b));
  const bottle = put(K, new THREE.Mesh(new THREE.LatheGeometry(pts, 32), M({ color: '#f8f8f2', roughness: 0.15, emissive: '#5aff6a', emissiveIntensity: 0 })), 0.55, 0.8, -0.2);
  put(K, new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.02, 16), M({ color: '#2a6ac8', roughness: 0.4 })), 0.55, 1.1, -0.2);
  const bLabel = put(K, new THREE.Mesh(new THREE.CylinderGeometry(0.0715, 0.0715, 0.06, 32, 1, true), M({ color: '#3a7ad8', roughness: 0.5 })), 0.55, 0.88, -0.2);
  const bGlow = sprite(K, '#6aff7a', 0.8, 0, 0.55, 0.93, -0.2); const bLight = new THREE.PointLight('#7aff8a', 0, 3, 1.5); bLight.position.set(0.55, 1.0, 0.0); K.add(bLight);
  const gmotes = motes(K, 160, [0.3, 0.8, -0.45, 0.5, 0.5, 0.5], '#9aff7a', 0.012, 0);
  // geladeira com porta aberta e garrafas de leite
  const fr = new THREE.Group(); fr.position.set(-2.6, 0, -1.1); K.add(fr); const fw = M({ color: '#f0eee6', roughness: 0.3 });
  rbox(fr, 0.85, 1.85, 0.7, fw, 0, 0.925, 0, 0.08); plane(fr, 0.72, 1.6, M({ color: '#dfe8ec', roughness: 0.4, emissive: '#e8f4ff', emissiveIntensity: 0.25 }), 0, 0.95, 0.31);
  for (const sy of [0.55, 1.0, 1.4]) rbox(fr, 0.72, 0.015, 0.5, M({ color: '#cfe0e8', roughness: 0.1, transparent: true, opacity: 0.8 }), 0, sy, 0.08, 0.004);
  const doorG = new THREE.Group(); doorG.position.set(0.43, 0, 0.36); doorG.rotation.y = -1.9; fr.add(doorG); rbox(doorG, 0.85, 1.85, 0.07, fw, -0.43, 0.925, 0, 0.05); rbox(doorG, 0.04, 0.4, 0.04, M({ color: '#b8b8b0', metalness: 0.7 }), -0.78, 1.1, 0.06, 0.015);
  const milk = []; for (const [bxp, by] of [[-0.2, 1.015], [-0.05, 1.015], [0.12, 1.015], [0.0, 0.565]]) { const m = put(fr, new THREE.Mesh(new THREE.LatheGeometry(pts, 24), M({ color: '#f8f8f2', roughness: 0.15, emissive: '#5aff6a', emissiveIntensity: 0 })), bxp, by, 0.12); m.scale.setScalar(1.2); milk.push(m); }
  const frLight = new THREE.PointLight('#e8f4ff', 3, 2.5, 1.5); frLight.position.set(-2.6, 1.1, -0.5); K.add(frLight); const milkGlow = sprite(K, '#6aff7a', 1.4, 0, -2.6, 1.15, -0.85);
  const ks = dirLight(K, '#ffe2b4', 2.6, [2.5, 4, -6], [0, 0.8, -0.3], 4); const fill = new THREE.PointLight('#ffd8b0', 2, 7, 1.5); fill.position.set(-1, 1.8, 1.8); K.add(fill);
  const hemi = new THREE.HemisphereLight('#f0e8d8', '#7a6048', 0.8); K.add(hemi); shaft(K, V(0.9, 2.4, -1.5), V(0.0, 0.8, -0.3), 0.45, 0.9, '#fff0d0', 0.06);
  const dust = motes(K, 260, [-1.5, 0.75, -1.5, 3, 1.8, 2.5], '#fff4dc', 0.012, 0.8);
  // X vermelho sobre o rádio (aparece com o "ninguém avisa")
  const [xc, xx] = cv(256); xx.strokeStyle = '#e0362a'; xx.lineWidth = 22; xx.lineCap = 'round'; xx.beginPath(); xx.arc(128, 128, 106, 0, 7); xx.moveTo(52, 52); xx.lineTo(204, 204); xx.stroke();
  const noSig = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(xc), transparent: true, depthTest: false })); noSig.scale.setScalar(0.32); noSig.position.set(0, 1.45, -0.5); K.add(noSig);
  return { g: K, bottle, folder, milk, update(t, o = {}) { dust.update(t);
    steam.forEach((s2, i) => { const a = ((t * 0.35 + i / 10) % 1); s2.position.set(Math.sin(a * 6 + i) * 0.02, 0.1 + a * 0.3, Math.cos(a * 5 + i) * 0.015); s2.scale.setScalar(0.04 + a * 0.12); s2.material.opacity = 0.18 * Math.sin(a * Math.PI); });
    const mk = o.milk || 0; milk.forEach(m => { m.material.emissiveIntensity = mk * 1.2; }); milkGlow.material.opacity = mk * 0.5 * (0.85 + 0.15 * Math.sin(t * 6));
    const bk = o.bottle || 0; bottle.material.emissiveIntensity = bk * 0.45; bGlow.material.opacity = bk * 0.22 * (0.85 + 0.15 * Math.sin(t * 7)); bLight.intensity = bk * 1.5; gmotes.update(t); gmotes.pts.material.opacity = bk * 0.9; bottle.rotation.y = t * 0.3;
    folderGlow.material.opacity = (o.folder || 0) * (0.35 + 0.1 * Math.sin(t * 5)); const nk = o.noSignal || 0; noSig.visible = nk > 0; noSig.scale.setScalar(0.32 * Math.min(1, nk * 1.3)); } };
}

/* ======================= RAIO X ======================= */
export function buildXray() {
  const X = new THREE.Group(); scene.add(X);
  const [gc, gx] = cv(1024); let g = gx.createRadialGradient(512, 450, 40, 512, 512, 700); g.addColorStop(0, '#2a6ab8'); g.addColorStop(1, '#06142a'); gx.fillStyle = g; gx.fillRect(0, 0, 1024, 1024);
  gx.strokeStyle = 'rgba(160,220,255,.18)'; gx.lineWidth = 2; for (let i = 0; i <= 1024; i += 64) { gx.beginPath(); gx.moveTo(i, 0); gx.lineTo(i, 1024); gx.moveTo(0, i); gx.lineTo(1024, i); gx.stroke(); }
  plane(X, 6, 6, new THREE.MeshBasicMaterial({ map: tex(gc) }), 0, 1.6, -1.2); rbox(X, 6.3, 0.15, 0.2, M({ color: '#c8ccd0', metalness: 0.6 }), 0, 4.65, -1.15, 0.04); rbox(X, 6.3, 0.15, 0.2, M({ color: '#c8ccd0', metalness: 0.6 }), 0, -1.4, -1.15, 0.04);
  plane(X, 20, 20, M({ color: '#0a1220', roughness: 0.3, metalness: 0.4 }), 0, 0, 0, -Math.PI / 2);
  const thy = new THREE.Group(); X.add(thy); for (const sd of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({ color: '#c8ffa0' })); l.scale.set(0.9, 1.4, 0.7); l.position.set(sd * 0.045, 0, 0); l.rotation.z = sd * 0.35; thy.add(l); }
  const halo = sprite(thy, '#7aff7a', 0.6, 0.6, 0, 0, 0); const motesG = motes(X, 120, [-0.25, 1.1, -0.3, 0.5, 0.6, 0.3], '#aaff8a', 0.012, 0.9);
  X.add(new THREE.HemisphereLight('#6ab0ff', '#0a1220', 1.2));
  return { g: X, thy, update(t) { halo.material.opacity = 0.5 + 0.3 * Math.sin(t * 8); halo.scale.setScalar(0.5 + 0.15 * Math.sin(t * 8)); motesG.update(t); } };
}

/* ======================= PARQUE DE PRIPYAT: roda-gigante abandonada ======================= */
export function buildWheel() {
  const P = new THREE.Group(); scene.add(P);
  const [gc, gx] = cv(1024); gx.fillStyle = '#6a7a4a'; gx.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 9000; i++) { gx.fillStyle = `hsla(${70 + rnd() * 30},${30 + rnd() * 20}%,${25 + rnd() * 25}%,.6)`; gx.fillRect(rnd() * 1024, rnd() * 1024, 2, 5); }
  plane(P, 300, 300, M({ map: tex(gc, 40, 40), roughness: 1 }), 0, 0, 0, -Math.PI / 2);
  plane(P, 4, 80, texMat(stone({ color: [40, 6, 58], n: 4 }), 1, 20, { roughness: 0.9 }), 0, 0.01, 0, -Math.PI / 2);
  const wheel = new THREE.Group(); wheel.position.set(-1, 13, -26); P.add(wheel); const [yc, yx] = cv(512); yx.fillStyle = '#d8a82c'; yx.fillRect(0, 0, 512, 512); for (let i = 0; i < 160; i++) { const px = rnd() * 512, py = rnd() * 512, r = 4 + rnd() * 30, g = yx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${110 + rnd() * 40},${50 + rnd() * 20},20,.75)`); g.addColorStop(1, 'rgba(120,60,20,0)'); yx.fillStyle = g; yx.fillRect(px - r, py - r, r * 2, r * 2); }
  for (let i = 0; i < 60; i++) { yx.fillStyle = 'rgba(110,50,20,.35)'; yx.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 3, 20 + rnd() * 60); }
  const yel = M({ map: tex(yc, 24, 1), roughness: 0.7, metalness: 0.25 }), rust = M({ color: '#8a5a3a', roughness: 0.8, metalness: 0.3 });
  for (const zz of [-0.6, 0.6]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(11, 0.16, 10, 72), yel); rim.position.z = zz; rim.castShadow = true; wheel.add(rim); const r2 = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.08, 8, 64), yel); r2.position.z = zz; wheel.add(r2); }
  cyl(wheel, 0.6, 0.6, 1.6, rust, 0, 0, 0, 20).rotation.x = Math.PI / 2;
  const cabins = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; for (const zz of [-0.6, 0.6]) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 11, 6), yel); sp.position.set(Math.cos(a) * 5.5, Math.sin(a) * 5.5, zz); sp.rotation.z = a + Math.PI / 2; wheel.add(sp); }
    const cab = new THREE.Group(); cab.position.set(Math.cos(a) * 11, Math.sin(a) * 11, 0); wheel.add(cab); const cm = M({ color: '#e8c030', roughness: 0.6, metalness: 0.2 });
    rbox(cab, 1.6, 0.9, 1.5, cm, 0, -1.6, 0, 0.12); rbox(cab, 1.7, 0.15, 1.6, cm, 0, -0.65, 0, 0.06); for (const [cx2, cz] of [[-0.75, -0.7], [0.75, -0.7], [-0.75, 0.7], [0.75, 0.7]]) rbox(cab, 0.06, 0.8, 0.06, cm, cx2, -1.0, cz, 0.02); rbox(cab, 0.08, 0.6, 0.08, rust, 0, -0.3, 0, 0.02);
    put(cab, new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.03, 6, 20, Math.PI), cm), 0, -0.6, 0).rotation.x = Math.PI; cabins.push(cab); }
  for (const sx of [-1, 1]) for (const zz of [-1.6, 1.6]) { const leg = rbox(P, 0.4, 14.5, 0.4, yel, -1 + sx * 3.6, 6.5, -26 + zz, 0.08); leg.rotation.z = -sx * 0.27; }
  const trees = []; for (let i = 0; i < 34; i++) { const a = rnd() * Math.PI * 2, r = 10 + rnd() * 40, x = Math.cos(a) * r, z = -22 + Math.sin(a) * r * 0.8; if (Math.abs(x) < 4 && z > -16) continue; trees.push(tree(P, x, z, 1.4 + rnd() * 1.4, rnd() < 0.5 ? '#6a8a4a' : '#7a9a54')); }
  const bush = M({ color: '#5a7a3a', roughness: 1 }); for (let i = 0; i < 70; i++) { const b = put(P, new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 + rnd() * 0.7, 1), bush), (rnd() - 0.5) * 40, 0, -40 + rnd() * 46); b.scale.y = 0.6; if (Math.abs(b.position.x) < 2.5) b.position.x += 5 * Math.sign(b.position.x || 1); }
  for (let x = -14; x <= 14; x += 1.4) { const p = rbox(P, 0.1, 1.1, 0.1, rust, x, 0.55, -10, 0.02); p.rotation.z = (rnd() - 0.5) * 0.3; } rbox(P, 28, 0.08, 0.08, rust, 0, 0.9, -10, 0.02);
  const apt = (x, z, w, h) => { const s = new THREE.Group(); s.position.set(x, 0, z); P.add(s); box(s, w, h, 10, texMat(plaster({ color: '#a8aaa0' }), w / 3, h / 3), 0, h / 2, 0); for (let yy = 2.5; yy < h - 1; yy += 2.9) for (let xx = -w / 2 + 1.5; xx < w / 2 - 1; xx += 2.3) plane(s, 1.1, 1.5, M({ color: '#1c2024', roughness: 0.5 }), xx, yy, 5.01); };
  panelBlock(P, { x: -30, z: -66, ry: 0.15, floors: 9, bays: 7, hue: 40, lit: 70, litK: 0 }); panelBlock(P, { x: -4, z: -78, floors: 16, bays: 8, hue: 36, lit: 68, litK: 0 }); panelBlock(P, { x: 22, z: -70, ry: -0.12, floors: 9, bays: 7, hue: 34, lit: 72, litK: 0 }); panelBlock(P, { x: 46, z: -58, ry: -0.35, floors: 16, bays: 6, hue: 42, lit: 70, litK: 0 });
  const sun = dirLight(P, '#e8e4d8', 1.4, [20, 30, 20], [0, 0, -20], 40); const hemi = new THREE.HemisphereLight('#c8d0d0', '#5a6048', 1.4); P.add(hemi);
  const dust = motes(P, 400, [-15, 0.3, -30, 30, 14, 36], '#f0f4e8', 0.06, 0.6);
  return { g: P, wheel, update(t) { nightFacades(false); wheel.rotation.z = t * 0.02; cabins.forEach((c, i) => { c.rotation.z = -wheel.rotation.z + Math.sin(t * 0.8 + i) * 0.04; }); trees.forEach(tr => { tr.rotation.z = Math.sin(t * 1.1 + tr.position.x) * 0.015; }); dust.update(t); } };
}
