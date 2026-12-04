// Cenários 1: cidade à noite com a usina, o apartamento do herói (fachada, quarto e janela) e a ponte.
import { THREE, scene, mat, add, flat, box, block, tree, sprite, mists, dust, rnd, V, TX, FAC_NIGHT, FAC_NIGHT2, stripeTex, glowTex, cv, mkTex, basic, cutout, SKY } from './lib.js';

export const pl1 = new THREE.PointLight('#ffffff', 0, 60, 1.4), pl2 = new THREE.PointLight('#ffffff', 0, 60, 1.4); scene.add(pl1, pl2);
const lerp = (a, b, k) => a + (b - a) * k, clamp01 = (k) => Math.min(1, Math.max(0, k));

/* ---------- usina com reator 4 aberto, feixe azul, fogo e destroços ---------- */
export function buildPlant(parent, s = 1) {
  const g = new THREE.Group(); parent.add(g); g.scale.setScalar(s);
  const wall = mat({ map: TX.concrete, color: '#6a7c78' }), dark = mat({ color: '#2a3432' });
  box(g, 34, 8, 14, wall, -4, 4, 0); box(g, 12, 13, 12, wall, 14, 6.5, 0);
  for (let i = 0; i < 9; i++) box(g, 2.2, 3, 0.2, basic({ color: i % 3 ? '#1a2a2a' : '#e8c070' }), -19 + i * 4, 5, 7.05);
  const chim = add(g, new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.1, 30, 14), mat({ map: stripeTex, color: '#fff' })), -16, 15 + 4, 2); chim.material.map.repeat.set(1, 1);
  for (let i = 0; i < 7; i++) { const b = box(g, 2.4 + rnd() * 2.2, 1.2 + rnd() * 2.4, 2 + rnd() * 2.4, dark, 9 + rnd() * 10, 13 + rnd() * 2.2, -4 + rnd() * 8); b.rotation.set((rnd() - 0.5) * 0.7, rnd() * 3, (rnd() - 0.5) * 0.7); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 5.5, 220, 20, 1, true), new THREE.MeshBasicMaterial({ map: (() => { const [c, x] = cv(4, 256); const gr = x.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); return mkTex(c, 1, 1, false); })(), color: '#7fc8ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.set(14, 119, 0); g.add(beam);
  const core = sprite(g, '#bfe6ff', 46, 0, 14, 13, 0), fireA = sprite(g, '#ff8a38', 30, 0, 14, 13, 2), fireB = sprite(g, '#ffb860', 18, 0, 12, 14, 3);
  const ball = sprite(g, '#fff0c0', 10, 0, 14, 13, 0), ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 48), new THREE.MeshBasicMaterial({ color: '#ffe6c0', transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(14, 9, 0); g.add(ring);
  const deb = Array.from({ length: 22 }, (_, i) => { const m = box(g, 0.7 + rnd() * 1.2, 0.5 + rnd() * 0.8, 0.7 + rnd(), rnd() < 0.4 ? mat({ color: '#ff8a38', emissive: '#ff6a20', emissiveIntensity: 1.4 }) : dark, 14, 13, 0); m.visible = false; const a = rnd() * Math.PI * 2, up = 14 + rnd() * 22, out = 3 + rnd() * 14; return { m, v: [Math.cos(a) * out, up, Math.sin(a) * out], rest: [14 + Math.cos(a) * (6 + rnd() * 16), 0.4, Math.sin(a) * (6 + rnd() * 16)], sp: [rnd() * 5, rnd() * 5, rnd() * 5] }; });
  const smoke = Array.from({ length: 14 }, () => sprite(g, '#454a4c', 10, 0, 14, 14, 0, glowTex, false));
  return { g, update(t, ex, fire = 1) { // ex = segundos desde a explosão (negativo = antes)
    const on = ex >= 0 ? 1 : 0, fl = 0.85 + 0.15 * Math.sin(t * 9) + 0.07 * Math.sin(t * 23), k = clamp01(ex / 0.25);
    beam.material.opacity = on * k * 0.55 * fl; core.material.opacity = on * 0.9 * fl; core.scale.setScalar(36 + 12 * fl); fireA.material.opacity = on * fire * 0.8 * fl; fireA.scale.setScalar(24 + 8 * Math.sin(t * 7)); fireB.material.opacity = on * fire * 0.7; fireB.position.x = 12 + Math.sin(t * 5);
    const bk = clamp01(ex / 1.2); ball.material.opacity = on * (1 - bk) * 1.0; ball.scale.setScalar(10 + 70 * bk); ring.material.opacity = on * 0.8 * (1 - bk); ring.scale.setScalar(2 + 90 * bk);
    for (const d of deb) { if (ex < 0) { d.m.visible = false; continue; } d.m.visible = true; const e = Math.min(ex, 3.2), x = 14 + d.v[0] * e, z = d.v[2] * e; let y = 13 + d.v[1] * e - 9.8 * e * e * 0.5; if (y < 0.4) { y = 0.4; d.m.position.set(lerp(x, d.rest[0], 0.5), y, lerp(z, d.rest[2], 0.5)); } else d.m.position.set(x, y, z); d.m.rotation.set(d.sp[0] * e, d.sp[1] * e, d.sp[2] * e); }
    smoke.forEach((s, i) => { const a = (t * 0.12 + i / smoke.length) % 1; s.position.set(14 + a * 22, 14 + a * 70, a * 6); s.scale.setScalar(10 + a * 46); s.material.opacity = on * 0.32 * Math.sin(Math.PI * a); });
  } };
}

/* ---------- cidade à noite: prédios de painéis com janelas acesas, ruas, árvores, usina ao longe ---------- */
export function buildCityNight() {
  const g = new THREE.Group(); scene.add(g);
  flat(g, new THREE.PlaneGeometry(700, 700), mat({ map: TX.concrete, color: '#323c3c' }), 0, 0, -60);
  flat(g, new THREE.PlaneGeometry(700, 14), mat({ map: TX.road, color: '#2a2c2c' }), 0, 0.03, -30); flat(g, new THREE.PlaneGeometry(14, 700), mat({ map: TX.road, color: '#2a2c2c' }), 38, 0.03, -60);
  const lit = (n) => ({ tex: FAC_NIGHT[0], em: FAC_NIGHT[1], emI: 1.3 });
  // quadra do herói: parede com a janela (aberta) e prédios vizinhos
  const row = (z, hs, xs, d = 14) => xs.filter(x => Math.abs(x - 8) > 24).forEach((x, i) => block(g, x, z, 16 + (i % 2) * 6, hs[i % hs.length], d, lit()));
  row(-52, [14, 22, 12, 28, 18], [-90, -66, -42, -16, 12], 16); row(-52, [16, 24, 12], [62, 90, 118], 16); row(-88, [26, 36, 20, 32], [-100, -70, -40, -10, 20, 56, 90], 16); row(-70, [10, 12, 9], [-120, -96], 14);
  block(g, -44, 4, 18, 36, 16, lit()); block(g, 44, 4, 18, 30, 16, lit()); block(g, -70, -6, 18, 40, 16, lit()); block(g, 70, -4, 18, 34, 16, lit());
  const bl = block(g, 0, 12, 60, 12, 6, lit()); bl.visible = false;
  for (let i = 0; i < 26; i++) tree(g, -80 + i * 7 + rnd() * 3, -24 + rnd() * 3 - (i % 2) * 40, 0.8 + rnd() * 0.5, { h: 0.3, s: 0.3, l: 0.14 });
  for (let i = 0; i < 18; i++) { const x = -70 + i * 8; add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 6), mat({ color: '#2a2a2a' })), x, 3, -23); const s = sprite(g, '#ffc680', 3.2, 0.9, x, 6.2, -23); s.userData.fl = rnd() * 6; }
  const plant = buildPlant(g); plant.g.position.set(14, 0, -170);
  const mist = mists(g, 18, { x: 0, y: 0.6, z: -90, w: 160, h: 4, d: 160 }, '#4a6a78', 0.22);
  const duster = dust(g, 400, { x: 0, y: 0, z: -40, w: 70, h: 30, d: 90 }, '#cfe8ff', 0.2, 0.6, 0.05, 0.1);
  // apartamento: parede da fachada com abertura (janela), quarto atrás dela
  const Fy = 12, wallZ = -4.6, op = { x: 0, y: Fy + 1.75, w: 4.8, h: 1.9 };
  const wf = FAC_NIGHT[0].clone(); wf.needsUpdate = true; wf.repeat.set(4, 4); const wem = FAC_NIGHT[1].clone(); wem.needsUpdate = true; wem.repeat.set(4, 4);
  const wm = mat({ map: wf, emissiveMap: wem, emissive: new THREE.Color('#fff'), emissiveIntensity: 1.2 }), pm = mat({ map: TX.concrete, color: '#6a6a60' });
  box(g, 40, 44, 0.4, pm, 0, 22, wallZ - 0.2).visible = false;
  box(g, 17.6, 44, 0.4, wm, -11.2, 22, wallZ - 0.2); box(g, 17.6, 44, 0.4, wm, 11.2, 22, wallZ - 0.2); // laterais da janela
  box(g, 4.8, 44 - (op.y + op.h / 2), 0.4, wm, 0, op.y + op.h / 2 + (44 - (op.y + op.h / 2)) / 2, wallZ - 0.2); box(g, 4.8, op.y - op.h / 2, 0.4, wm, 0, (op.y - op.h / 2) / 2, wallZ - 0.2);
  const fr = mat({ color: '#d8d2c0', roughness: 0.6 }); for (const [fw, fh, fx, fy] of [[5.2, 0.16, 0, op.h / 2 + 0.08], [5.2, 0.16, 0, -op.h / 2 - 0.08], [0.16, op.h, -2.48, 0], [0.16, op.h, 2.48, 0]]) box(g, fw, fh, 0.3, fr, fx, op.y + fy, wallZ + 0.15);
  box(g, 5.6, 0.2, 0.7, mat({ color: '#a8a08e' }), 0, op.y - op.h / 2 - 0.2, wallZ + 0.3);
  // sacadas e janelas vizinhas acesas ficam na textura; quarto:
  const rm = new THREE.Group(); g.add(rm); const W = 9, D = 9, H = 3.2;
  flat(rm, new THREE.PlaneGeometry(W, D), mat({ map: TX.wood, color: '#c8b8a0', roughness: 0.7 }), 0, Fy, wallZ + D / 2);
  const wl = (rx) => { const t = TX.paper.clone(); t.needsUpdate = true; t.repeat.set(rx, 1); return mat({ map: t, color: '#b8c4bc' }); };
  box(rm, 0.2, H, D, wl(3), -W / 2, Fy + H / 2, wallZ + D / 2); box(rm, 0.2, H, D, wl(3), W / 2, Fy + H / 2, wallZ + D / 2); box(rm, W, H, 0.2, wl(3), 0, Fy + H / 2, wallZ + D);
  box(rm, W, 0.2, D, mat({ color: '#9aa49e' }), 0, Fy + H, wallZ + D / 2);
  const wl2 = mat({ map: TX.paper, color: '#b8c4bc' }); box(rm, W, op.y - op.h / 2 - Fy, 0.3, wl2, 0, Fy + (op.y - op.h / 2 - Fy) / 2, wallZ + 0.15); box(rm, W, Fy + H - (op.y + op.h / 2), 0.3, wl2, 0, op.y + op.h / 2 + (Fy + H - (op.y + op.h / 2)) / 2, wallZ + 0.15);
  box(rm, (W - op.w) / 2, op.h, 0.3, wl2, -(op.w / 2 + (W - op.w) / 4), op.y, wallZ + 0.15); box(rm, (W - op.w) / 2, op.h, 0.3, wl2, op.w / 2 + (W - op.w) / 4, op.y, wallZ + 0.15);
  // cama, criado-mudo e relógio
  const bedY = Fy + 0.45; box(rm, 2.4, 0.5, 4.4, mat({ map: TX.wood, color: '#8a6a50' }), 3, bedY - 0.1, -1.0); box(rm, 2.2, 0.38, 4.1, mat({ color: '#d8d4cc' }), 3, bedY + 0.3, -1.0);
  const blanket = box(rm, 2.3, 0.3, 2.6, mat({ color: '#4a6a9c', roughness: 1 }), 3, bedY + 0.55, 0.1); box(rm, 1.4, 0.3, 0.8, mat({ color: '#f0ece4' }), 3, bedY + 0.62, -2.5); box(rm, 2.4, 1.1, 0.2, mat({ color: '#6a4a34' }), 3, bedY + 0.5, -3.2);
  const nstand = box(rm, 0.9, 0.9, 0.9, mat({ map: TX.wood, color: '#7a5a40' }), 1.2, Fy + 0.45, -3.8);
  const [cc, cx] = cv(256, 128); const cm = new THREE.CanvasTexture(cc); cm.colorSpace = THREE.SRGBColorSpace; const clk = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshBasicMaterial({ map: cm })); clk.position.set(1.2, Fy + 1.08, -3.3); rm.add(clk); box(rm, 0.8, 0.45, 0.5, mat({ color: '#2a201c' }), 1.2, Fy + 1.08, -3.6);
  const drawClk = (sec) => { cx.fillStyle = '#100808'; cx.fillRect(0, 0, 256, 128); cx.font = '800 92px RC'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#ff4a30'; cx.fillText(Math.floor(sec * 2) % 2 === 0 ? '01:23' : '01 23', 128, 68); cm.needsUpdate = true; };
  g.userData = { Fy, wallZ, op, bedY, blanket };
  const lights = { glow: sprite(g, '#9ad0ff', 7, 0, 0, op.y, wallZ + 0.8) };
  return { g, plant, mist, duster, drawClk, Fy, wallZ, op, bedY, rm, lights, update(t, ex, o = {}) { plant.update(t, ex, o.fire ?? 1); mist.update(t, 1); duster.update(t); const fl = 0.85 + 0.15 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23); lights.glow.material.opacity = (ex >= 0 ? 0.55 : 0) * fl; drawClk(t);
    g.children.forEach(c => { if (c.isSprite && c.userData.fl != null) c.material.opacity = 0.75 + 0.2 * Math.sin(t * 3 + c.userData.fl); }); } };
}

/* ---------- ponte com o povo olhando o incêndio ---------- */
export function buildBridge() {
  const g = new THREE.Group(); scene.add(g);
  flat(g, new THREE.PlaneGeometry(400, 400), mat({ map: TX.concrete, color: '#30302c' }), 0, -3.6, -60);
  box(g, 6, 0.5, 90, mat({ map: TX.concrete, color: '#4a4a46' }), 0, 0, -20); // tabuleiro
  for (const sx of [-2.9, 2.9]) { box(g, 0.14, 0.14, 90, mat({ color: '#2a3236', metalness: 0.5, roughness: 0.5 }), sx, 1.1, -20); for (let z = -62; z < 22; z += 3.2) { box(g, 0.1, 1.1, 0.1, mat({ color: '#2a3236' }), sx, 0.55, z); const d = box(g, 0.08, 1.3, 0.08, mat({ color: '#2a3236' }), sx, 0.55, z + 1.6); d.rotation.x = 0.86; } }
  for (let z = -60; z < 20; z += 12) box(g, 0.6, 3.6, 0.6, mat({ color: '#3a3a36' }), 0, -2, z);
  const plant = buildPlant(g); plant.g.position.set(-20, -3, -130);
  const mist = mists(g, 18, { x: 0, y: 0.6, z: -40, w: 80, h: 4, d: 120 }, '#9a6a4a', 0.2);
  const em = dust(g, 360, { x: 0, y: -2, z: -30, w: 40, h: 16, d: 70 }, '#ffb070', 0.14, 0.9, 0.35, 0);
  const green = dust(g, 300, { x: 0, y: -1, z: -10, w: 20, h: 8, d: 30 }, '#9aff9a', 0.1, 0.0, 0.12, 0.2);
  return { g, plant, mist, em, green, update(t, ex, gk = 0) { plant.update(t, ex, 1); mist.update(t, 1); em.update(t); green.update(t); green.pts.material.opacity = 0.85 * gk; } };
}
