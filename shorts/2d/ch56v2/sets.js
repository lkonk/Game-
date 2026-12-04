// Módulo 2 · cenários novos do episódio de 56 s (porão alagado, escritório, vestiário, corte do reator, telhado, caminhões).
// Reusa o mundo exterior do curto-05v6 (cidade, reator 3D, fumaça). Cada builder devolve { g, update(t, o) }.
import { THREE, V, cv, tex, M, put, box, rbox, cyl, plane, glowTex, motes, shaft, scene } from '../hib2/lib.js';
import { reactor, smoke } from '../hib2/ext.js';

const PI = Math.PI;
let _s = 9091; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
const tag = (m) => { m.userData.noInk = true; return m; };

/* ---------- texturas ---------- */
function concrete(col = '#5c625e', { w = 512, h = 512, stain = 1, seam = 128, rust = 0 } = {}) {
  const [c, x] = cv(w, h); x.fillStyle = col; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 90 * stain; i++) { const px = rnd() * w, py = rnd() * h, r = 14 + rnd() * 70, g = x.createRadialGradient(px, py, 0, px, py, r), d = rnd() < 0.6; g.addColorStop(0, d ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + rnd() * 0.05})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
  for (let i = 0; i < 14 * stain; i++) { const px = rnd() * w, g = x.createLinearGradient(0, 0, 0, h * 0.6); g.addColorStop(0, 'rgba(30,26,20,.28)'); g.addColorStop(1, 'rgba(30,26,20,0)'); x.fillStyle = g; x.fillRect(px, 0, 2 + rnd() * 6, h * (0.3 + rnd() * 0.6)); }
  for (let i = 0; i < rust; i++) { const px = rnd() * w, py = rnd() * h * 0.5, g = x.createLinearGradient(0, py, 0, py + 160); g.addColorStop(0, 'rgba(120,60,24,.4)'); g.addColorStop(1, 'rgba(120,60,24,0)'); x.fillStyle = g; x.fillRect(px, py, 3 + rnd() * 5, 80 + rnd() * 120); }
  if (seam) { x.strokeStyle = 'rgba(20,20,18,.55)'; x.lineWidth = 3; for (let i = 0; i < w; i += seam) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); }
  return tex(c);
}
function rippleTex() { const [c, x] = cv(256); x.fillStyle = 'rgba(255,255,255,0)'; x.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) { const px = rnd() * 256, py = rnd() * 256, r = 6 + rnd() * 22; x.strokeStyle = `rgba(190,230,220,${0.1 + rnd() * 0.18})`; x.lineWidth = 1.4; x.beginPath(); x.ellipse(px, py, r, r * 0.55, 0, 0, 7); x.stroke(); }
  return tex(c, 6, 14); }
// capacete de centurião (easter egg): pintado em 3 formatos reutilizáveis
export function eggCanvas(kind) { const S = 256, [c, x] = cv(S); const helm = (cx, cy, k, mono) => {
    const G = mono ? ['#cfcac0', '#9a968c', '#5a5850'] : ['#f0d488', '#c49a48', '#7a5626'], R = mono ? '#a8a49a' : '#b8302a';
    x.save(); x.translate(cx, cy); x.scale(k, k);
    x.fillStyle = R; for (let i = -6; i <= 6; i++) { x.beginPath(); x.ellipse(i * 9, -78 - (6 - Math.abs(i)) * 2.5, 5, 26 - Math.abs(i) * 1.2, i * 0.04, 0, 7); x.fill(); x.strokeStyle = '#1a110c'; x.lineWidth = 1.6; x.stroke(); }
    const g = x.createLinearGradient(-60, -60, 60, 40); g.addColorStop(0, G[0]); g.addColorStop(0.55, G[1]); g.addColorStop(1, G[2]);
    x.fillStyle = g; x.beginPath(); x.moveTo(-62, 20); x.bezierCurveTo(-66, -80, 66, -80, 62, 20); x.lineTo(40, 40); x.lineTo(-40, 40); x.closePath(); x.fill(); x.strokeStyle = '#1a110c'; x.lineWidth = 4; x.stroke();
    x.fillStyle = mono ? '#8a867c' : '#e8c2a0'; x.fillRect(-30, -16, 60, 54); x.strokeRect(-30, -16, 60, 54);
    x.fillStyle = '#1a110c'; x.fillRect(-20, -2, 12, 6); x.fillRect(8, -2, 12, 6); x.fillRect(-3, 6, 6, 18);
    x.fillStyle = G[1]; x.fillRect(-64, -26, 128, 12); x.strokeRect(-64, -26, 128, 12); x.restore(); };
  if (kind === 'painting') { x.fillStyle = '#2a1e16'; x.fillRect(0, 0, S, S); const g = x.createRadialGradient(128, 110, 10, 128, 130, 150); g.addColorStop(0, '#6a4a30'); g.addColorStop(1, '#1a120c'); x.fillStyle = g; x.fillRect(14, 14, S - 28, S - 28); helm(128, 150, 0.95, false);
    x.strokeStyle = '#a8803a'; x.lineWidth = 12; x.strokeRect(6, 6, S - 12, S - 12); x.strokeStyle = '#4a3010'; x.lineWidth = 3; x.strokeRect(14, 14, S - 28, S - 28); }
  else if (kind === 'relief') { x.fillStyle = '#8c887e'; x.fillRect(0, 0, S, S); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},.06)`; x.fillRect(rnd() * S, rnd() * S, 2, 2); } helm(128, 150, 0.95, true); x.strokeStyle = '#5a574f'; x.lineWidth = 10; x.strokeRect(5, 5, S - 10, S - 10); }
  else { x.fillStyle = '#6a1a1c'; x.fillRect(0, 0, S, S); x.strokeStyle = '#c8a050'; x.lineWidth = 6; x.strokeRect(10, 10, S - 20, S - 20); helm(128, 140, 0.7, false); x.fillStyle = '#c8a050'; x.fillRect(40, 220, 176, 8); }
  return c; }
const eggTex = (k) => tex(eggCanvas(k), 1, 1);
export const egg = { painting: eggTex('painting'), relief: eggTex('relief'), book: eggTex('book') };

/* ---------- lanterna: só o holofote (o feixe aditivo vira disco preto no traço HQ), decay 0 e intensidade <= 2 ---------- */
function torch(parent) { const L = new THREE.SpotLight('#ffe8c0', 0, 9, 0.42, 0.6, 0); L.castShadow = false; parent.add(L); parent.add(L.target);
  return { L, set(on, pos, dir, k = 1) { L.visible = on; if (!on) return; L.position.copy(pos); L.target.position.copy(pos.clone().add(dir)); L.intensity = 2 * k; } }; }

/* ---------- luva + antebraço do traje (para planos fechados de mão em objeto) ---------- */
function arm(parent) { const g = new THREE.Group(); parent.add(g); const glove = M({ color: '#242628', roughness: 0.6 }), sleeve = M({ color: '#27323f', roughness: 0.55 });
  const fa = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1), sleeve); fa.geometry.translate(0, 0, 0.5); fa.castShadow = true; g.add(fa);
  const hand = new THREE.Group(); g.add(hand); rbox(hand, 0.1, 0.085, 0.12, glove, 0, 0, -0.02, 0.03); rbox(hand, 0.035, 0.035, 0.07, glove, -0.05, 0.02, -0.05, 0.012); rbox(hand, 0.115, 0.04, 0.05, glove, 0, 0, 0.06, 0.012);
  return { g, set(p, elbow) { g.visible = true; g.position.copy(p); g.lookAt(elbow); fa.scale.z = p.distanceTo(elbow); } }; }

/* ============ porão alagado (corredor com canos, válvula e água) ============ */
export function buildBasement() {
  const g = new THREE.Group(); scene.add(g); g.visible = false;
  const cT = concrete('#5a625d', { rust: 4 }), cW = (rx, ry) => { const t = cT.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return M({ map: t, roughness: 0.95 }); };
  const Wd = 3.6, H = 3.2, Z0 = 7, Z1 = -10;
  box(g, Wd, 0.2, Z0 - Z1, cW(3, 6), 0, -0.1, (Z0 + Z1) / 2); box(g, Wd, 0.3, Z0 - Z1, cW(3, 6), 0, H + 0.15, (Z0 + Z1) / 2);
  box(g, 0.3, H, Z0 - Z1, cW(6, 2), -Wd / 2 - 0.15, H / 2, (Z0 + Z1) / 2); box(g, 0.3, H, Z0 - Z1, cW(6, 2), Wd / 2 + 0.15, H / 2, (Z0 + Z1) / 2);
  box(g, Wd + 0.6, H + 0.5, 0.3, cW(2, 1), 0, H / 2, Z1 - 0.15); box(g, Wd + 0.6, H + 0.5, 0.3, cW(2, 1), 0, H / 2, Z0 + 0.6);
  const colM = cW(1, 2); for (let z = 4; z > Z1; z -= 4) { box(g, 0.45, H, 0.45, colM, -Wd / 2 + 0.22, H / 2, z); box(g, 0.45, H, 0.45, colM, Wd / 2 - 0.22, H / 2, z); box(g, Wd, 0.4, 0.4, colM, 0, H - 0.2, z); }
  const rust = M({ color: '#7a4a2c', roughness: 0.7, metalness: 0.5 }), steel = M({ color: '#4a5258', roughness: 0.5, metalness: 0.7 }), cableM = M({ color: '#16181a', roughness: 0.8 });
  for (const [px, py, r, mt] of [[-1.35, 2.7, 0.14, rust], [-1.0, 2.55, 0.09, steel], [1.25, 2.75, 0.17, steel]]) { const p = cyl(g, r, r, Z0 - Z1, mt, px, py, (Z0 + Z1) / 2, 14); p.rotation.x = PI / 2;
    for (let z = Z0 - 1; z > Z1; z -= 2.5) { const f = cyl(g, r * 1.35, r * 1.35, 0.07, steel, px, py, z, 14); f.rotation.x = PI / 2; } }
  box(g, 0.6, 0.05, Z0 - Z1, steel, 0.55, 2.95, (Z0 + Z1) / 2); for (let i = 0; i < 4; i++) { const cb = cyl(g, 0.025, 0.025, Z0 - Z1, cableM, 0.35 + i * 0.12, 3.0, (Z0 + Z1) / 2, 6); cb.rotation.x = PI / 2; }
  const lampM = M({ color: '#9a9a8a', roughness: 0.4 }); for (let z = 3; z > Z1; z -= 3.5) box(g, 0.2, 0.08, 1.0, lampM, 0, H - 0.1, z);
  // alarme vermelho no fundo (luz pontual <= 2, decay 0)
  const red = new THREE.MeshBasicMaterial({ color: '#ff3a2a' }); put(g, new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), red), -1.55, 2.4, -6.5); const redL = new THREE.PointLight('#ff3020', 0, 3.4, 0); redL.position.set(-1.4, 2.3, -6.5); g.add(redL);
  // válvula na parede do fundo (parte de baixo submersa)
  const V0 = { x: 0.1, y: 0.62, z: Z1 + 0.1 }; const valve = new THREE.Group(); valve.position.set(V0.x, V0.y, V0.z); g.add(valve);
  const vm = M({ color: '#a83a2a', roughness: 0.45, metalness: 0.5 }); const wheel = new THREE.Group(); valve.add(wheel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 28), vm); ring.castShadow = true; wheel.add(ring); for (let i = 0; i < 4; i++) { const sp = cyl(wheel, 0.018, 0.018, 0.68, vm, 0, 0, 0, 6); sp.rotation.z = i * PI / 4; } cyl(wheel, 0.07, 0.07, 0.1, steel, 0, 0, 0.02, 10).rotation.x = PI / 2;
  const stem = cyl(valve, 0.04, 0.04, 0.3, steel, 0, 0, -0.12, 8); stem.rotation.x = PI / 2; const pipeBig = cyl(g, 0.24, 0.24, 2.4, rust, V0.x, 0.04, Z1 + 0.35, 14); pipeBig.rotation.z = PI / 2;
  // mãos de Valeri e Alexei no aro (plano fechado): mão sobre mão, a luva segue o aro e volta por fora
  const hands = [arm(g), arm(g)]; hands.forEach(h => { h.g.visible = false; });
  const RIM = 0.34, wp = (a, lift = 0) => V(V0.x + Math.cos(a) * RIM, V0.y + Math.sin(a) * RIM, V0.z + 0.06 + lift);
  // dosímetro DP-5 (detalhe do ato 1): mostrador com zona vermelha, ponteiro e LED
  const dosi = new THREE.Group(); g.add(dosi); dosi.visible = false; rbox(dosi, 0.24, 0.15, 0.09, M({ color: '#56643f', roughness: 0.6 }), 0, 0, 0, 0.02); rbox(dosi, 0.2, 0.025, 0.03, M({ color: '#2a2a26' }), 0, 0.095, 0, 0.01);
  const [dc, dx] = cv(256, 160); dx.fillStyle = '#b4ad94'; dx.fillRect(0, 0, 256, 160); dx.strokeStyle = '#1a1a16'; dx.lineWidth = 3; dx.beginPath(); dx.arc(128, 150, 110, PI * 1.15, PI * 1.85); dx.stroke();
  dx.strokeStyle = '#c8302a'; dx.lineWidth = 12; dx.beginPath(); dx.arc(128, 150, 104, PI * 1.68, PI * 1.85); dx.stroke(); dx.strokeStyle = '#1a1a16'; dx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) { const a = PI * (1.15 + 0.07 * i); dx.beginPath(); dx.moveTo(128 + Math.cos(a) * 96, 150 + Math.sin(a) * 96); dx.lineTo(128 + Math.cos(a) * 112, 150 + Math.sin(a) * 112); dx.stroke(); }
  dx.fillStyle = '#1a1a16'; dx.font = 'bold 22px sans-serif'; dx.textAlign = 'center'; dx.fillText('ДП-5', 128, 120); dx.font = '16px sans-serif'; dx.fillText('Р/Ч', 128, 142);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.118), new THREE.MeshStandardMaterial({ map: tex(dc, 1, 1), roughness: 0.5 })); face.position.z = 0.05; dosi.add(face);
  const needle = new THREE.Group(); needle.position.set(0, -0.052, 0.054); dosi.add(needle); box(needle, 0.004, 0.085, 0.003, M({ color: '#111' }), 0, 0.042, 0);
  const led = new THREE.MeshBasicMaterial({ color: '#ff3a2a' }); put(dosi, new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), led), 0.09, 0.05, 0.05); const dHand = arm(g); dHand.g.visible = false;
  // água: plano com ondas + nível animado
  // a textura de ondas é quase toda transparente: vai numa camada própria 0,03 acima da água (antes ela zerava a opacidade da água)
  const rip = rippleTex(); const wm = tag(new THREE.MeshStandardMaterial({ color: '#1d3832', transparent: true, opacity: 0.86, roughness: 0.15, metalness: 0.1, envMapIntensity: 0.3, depthWrite: false })); const water = new THREE.Mesh(new THREE.PlaneGeometry(Wd, Z0 - Z1), wm); water.rotation.x = -PI / 2; water.position.set(0, 0.5, (Z0 + Z1) / 2); g.add(water);
  const rm = tag(new THREE.MeshBasicMaterial({ map: rip, transparent: true, opacity: 0.55, depthWrite: false })); const ripple = new THREE.Mesh(new THREE.PlaneGeometry(Wd, Z0 - Z1), rm); ripple.rotation.x = -PI / 2; ripple.position.set(0, 0.53, (Z0 + Z1) / 2); g.add(ripple);
  const bubbles = motes(g, 120, [-0.6, 0.3, Z1 + 0.15, 1.4, 0.35, 1.2], '#dff8f0', 0.04, 0.85);
  const dust = motes(g, 260, [-Wd / 2, 0.6, Z1, Wd, 2.4, Z0 - Z1], '#cfe0d8', 0.025, 0.5); const T3 = [torch(g), torch(g), torch(g)];
  const fillL = new THREE.PointLight('#5a8a7a', 0.5, 14, 0); fillL.position.set(0, 2.6, -2); g.add(fillL);
  return { g, V0, setTorch(i, on, p, d, k = 1) { T3[i].set(on, p, d, k); }, update(t, o = {}) { const lv = o.level ?? 0.5; water.position.y = lv; ripple.position.y = lv + 0.03; rip.offset.set(t * 0.02, -t * (o.drain ? 0.12 : 0.03)); wm.opacity = 0.84 + 0.03 * Math.sin(t * 2);
      const th = (o.valve ?? 0) * PI * 2.2; wheel.rotation.z = th; const on = Math.sin(t * 6) > 0.2; redL.intensity = (o.alarm ?? 1) * (on ? 0.9 : 0.1); red.color.set(on ? '#ff5a3a' : '#5a1a14');
      fillL.intensity = o.fill ?? 0.5; bubbles.pts.visible = !!o.drain; bubbles.update(t * 3); dust.update(t);
      T3.forEach(q => q.set(false));
      // mãos no aro: cada luva agarra por 75% do ciclo (gira junto) e volta por fora nos outros 25%
      if (o.hands) { const S = 1.5; [[0.55, 0, 1], [1.75, 0.5, -1]].forEach(([a0, ph, sd], i) => { const q = ((th / S + ph) % 1 + 1) % 1; let a, lift = 0;
          if (q < 0.75) a = a0 + q * S; else { const r = (q - 0.75) / 0.25; a = a0 + 0.75 * S * (1 - (r * r * (3 - 2 * r))); lift = 0.09 * Math.sin(r * PI); }
          const p = wp(a, lift); hands[i].set(p, V(p.x + sd * 0.3 + (p.x - V0.x) * 0.5, p.y - 0.36, p.z + 1.35)); }); } else hands.forEach(h => { h.g.visible = false; });
      // dosímetro na mão (o ponteiro bate no fim da escala e treme)
      if (o.dosi) { const d = o.dosi; dosi.visible = true; dosi.position.copy(d.p); dosi.rotation.set(d.rx ?? -0.5, d.ry ?? 0, 0, 'YXZ'); needle.rotation.z = 1.1 - (d.k ?? 1) * 2.1 + Math.sin(t * 37) * 0.025 + Math.abs(Math.sin(t * 11)) * 0.03; led.color.set(Math.sin(t * 14) > 0 ? '#ff3a2a' : '#4a1210');
        const hp = d.p.clone().add(V(0.13, -0.05, 0.02)); dHand.set(hp, hp.clone().add(V(0.3, -0.35, 0.5))); } else { dosi.visible = false; dHand.g.visible = false; } } };
}

/* ============ escritório soviético (reunião sobre a planta) ============ */
export function buildOffice() {
  const g = new THREE.Group(); scene.add(g); g.visible = false;
  const wall = M({ color: '#9fb09a', roughness: 0.95 }), dado = M({ color: '#3f5a46', roughness: 0.9 }), ceil = M({ color: '#d8d8cc' });
  const [fc, fx] = cv(512); fx.fillStyle = '#7a6244'; fx.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { fx.fillStyle = (i + j) % 2 ? '#86694a' : '#6e573c'; fx.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } const ft = tex(fc, 3, 4);
  box(g, 7, 0.2, 9, M({ map: ft, roughness: 0.6 }), 0, -0.1, 0); box(g, 7, 0.2, 9, ceil, 0, 3.1, 0);
  box(g, 0.2, 3, 9, wall, -3.5, 1.5, 0); box(g, 0.2, 3, 9, wall, 3.5, 1.5, 0); box(g, 7, 3, 0.2, wall, 0, 1.5, -4.5); box(g, 7, 3, 0.2, wall, 0, 1.5, 4.5);
  box(g, 0.05, 1.1, 9, dado, -3.38, 0.55, 0); box(g, 0.05, 1.1, 9, dado, 3.38, 0.55, 0); box(g, 7, 1.1, 0.05, dado, 0, 0.55, -4.38);
  // janela no fundo com cortina
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.4), new THREE.MeshBasicMaterial({ color: '#1a2638' })); win.position.set(0, 1.85, -4.36); g.add(win); win.material.userData.noInk = true;
  for (const [w, h, x, y] of [[2.8, 0.1, 0, 2.6], [2.8, 0.1, 0, 1.12], [0.1, 1.5, -1.35, 1.85], [0.1, 1.5, 1.35, 1.85], [0.06, 1.4, 0, 1.85]]) box(g, w, h, 0.08, M({ color: '#e8e4d8' }), x, y, -4.34);
  for (const sx of [-1, 1]) box(g, 0.7, 2.1, 0.1, M({ color: '#6a3a30', roughness: 1 }), sx * 1.7, 1.7, -4.28);
  // mesa de reunião com a planta (corte do reator desenhado)
  const [bc, bx] = cv(512); bx.fillStyle = '#2f4c78'; bx.fillRect(0, 0, 512, 512); bx.strokeStyle = 'rgba(220,235,255,.8)'; bx.lineWidth = 2; for (let i = 0; i < 512; i += 32) { bx.globalAlpha = 0.18; bx.beginPath(); bx.moveTo(i, 0); bx.lineTo(i, 512); bx.moveTo(0, i); bx.lineTo(512, i); bx.stroke(); } bx.globalAlpha = 1;
  bx.lineWidth = 3; bx.strokeRect(70, 60, 370, 380); bx.strokeRect(150, 90, 210, 120); bx.beginPath(); bx.arc(255, 150, 38, 0, 7); bx.stroke(); bx.strokeRect(120, 300, 270, 110); bx.fillStyle = 'rgba(120,200,255,.5)'; bx.fillRect(122, 350, 266, 58); for (let i = 0; i < 6; i++) { bx.beginPath(); bx.moveTo(130 + i * 44, 300); bx.lineTo(130 + i * 44, 350); bx.stroke(); } bx.strokeStyle = '#ff8a60'; bx.beginPath(); bx.moveTo(255, 190); bx.lineTo(255, 340); bx.stroke(); bx.beginPath(); bx.moveTo(245, 326); bx.lineTo(255, 342); bx.lineTo(265, 326); bx.stroke(); bx.strokeStyle = 'rgba(235,245,255,.95)'; bx.fillStyle = 'rgba(235,245,255,.95)'; bx.lineWidth = 3; for (const vx of [346, 376]) { bx.beginPath(); bx.moveTo(vx - 10, 370); bx.lineTo(vx + 10, 386); bx.lineTo(vx + 10, 370); bx.lineTo(vx - 10, 386); bx.closePath(); bx.fill(); bx.beginPath(); bx.moveTo(vx, 378); bx.lineTo(vx, 362); bx.moveTo(vx - 8, 362); bx.lineTo(vx + 8, 362); bx.stroke(); }
  const table = M({ color: '#6a4a30', roughness: 0.5 }); rbox(g, 3.2, 0.08, 1.5, table, 0, 0.78, 0, 0.02); for (const [x, z] of [[-1.5, -0.65], [1.5, -0.65], [-1.5, 0.65], [1.5, 0.65]]) box(g, 0.1, 0.78, 0.1, table, x, 0.39, z);
  const bp = plane(g, 1.5, 1.05, M({ map: tex(bc, 1, 1), roughness: 0.8 }), 0, 0.825, 0.05, -PI / 2); bp.rotation.z = 0.12;
  const chM = M({ color: '#3a3a3e', roughness: 0.7 }); for (const [x, z, ry] of [[-1.2, 1.1, PI - 0.2], [1.2, 1.1, PI + 0.2]]) { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); box(c, 0.45, 0.06, 0.45, chM, 0, 0.46, 0); box(c, 0.45, 0.5, 0.06, chM, 0, 0.74, -0.2); for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(c, 0.04, 0.45, 0.04, chM, a, 0.22, b); }
  // luminárias fluorescentes (verde-branco) e telefone / luminária de mesa
  // reunião à noite: fluorescentes apagadas, luz de uma luminária de mesa e de uma lâmpada pendente (pontuais <= 2, decay 0)
  const lampOff = M({ color: '#6a6e68', roughness: 0.5 }); for (const z of [-2.2, 2.2]) box(g, 1.8, 0.05, 0.3, lampOff, 0, 3.0, z);
  const cord = cyl(g, 0.006, 0.006, 0.75, M({ color: '#111' }), 0, 2.62, 0.05, 4); const shadeM = M({ color: '#3a5a3e', roughness: 0.5, side: THREE.DoubleSide }); const pend = put(g, new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 20, 1, true), shadeM), 0, 2.2, 0.05);
  const bulbM = new THREE.MeshBasicMaterial({ color: '#fff2c8' }); bulbM.userData.noInk = true; put(g, new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), bulbM), 0, 2.12, 0.05);
  const pl = new THREE.PointLight('#ffe2b0', 1.4, 6, 0); pl.position.set(0, 2.05, 0.05); g.add(pl);
  cyl(g, 0.08, 0.09, 0.03, M({ color: '#2a2a26', metalness: 0.5 }), 1.25, 0.835, -0.45, 16); cyl(g, 0.012, 0.012, 0.36, M({ color: '#b89a50', metalness: 0.7, roughness: 0.3 }), 1.25, 1.0, -0.45, 6);
  const dsh = put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.12, 18, 1, true), M({ color: '#1f5a3a', roughness: 0.4, side: THREE.DoubleSide })), 1.25, 1.18, -0.45); put(g, new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), bulbM), 1.25, 1.14, -0.45);
  const dl = new THREE.PointLight('#ffd49a', 1.8, 4.5, 0); dl.position.set(1.2, 1.08, -0.4); g.add(dl);
  rbox(g, 0.3, 0.12, 0.25, M({ color: '#1a1a1a', roughness: 0.4 }), -1.2, 0.88, 0.5, 0.03); 
  // estante com livros (easter egg: lombada com o centurião) à direita
  const shM = M({ color: '#5a4030', roughness: 0.8 }); box(g, 0.4, 2.2, 2.4, shM, 3.25, 1.1, -0.6); for (let r = 0; r < 4; r++) { box(g, 0.45, 0.04, 2.4, shM, 3.2, 0.2 + r * 0.55, -0.6);
    for (let k = 0; k < 12; k++) { const w = 0.07 + rnd() * 0.05, h = 0.32 + rnd() * 0.12; box(g, 0.28, h, w, M({ color: ['#6a2a2a', '#2a4a6a', '#6a6a2a', '#3a3a3a', '#5a3a1a', '#2a5a3a'][k % 6], roughness: 0.9 }), 3.2, 0.24 + r * 0.55 + h / 2, -1.7 + k * 0.17); } }
  const book = plane(g, 0.3, 0.3, new THREE.MeshStandardMaterial({ map: egg.book, roughness: 0.8 }), 3.01, 1.55, -0.35, 0, -PI / 2);
  // quadro na parede esquerda (easter egg) e mapa na parede do fundo
  const pic = plane(g, 0.62, 0.62, new THREE.MeshStandardMaterial({ map: egg.painting, roughness: 0.7 }), 2.75, 1.85, -4.33, 0, 0);
  const [mc, mx] = cv(512, 320); mx.fillStyle = '#cfc6a8'; mx.fillRect(0, 0, 512, 320); mx.fillStyle = '#7a9a7a'; for (let i = 0; i < 9; i++) { mx.beginPath(); mx.ellipse(120 + rnd() * 280, 80 + rnd() * 170, 40 + rnd() * 60, 22 + rnd() * 40, rnd(), 0, 7); mx.fill(); } mx.strokeStyle = '#3a5a8a'; mx.lineWidth = 4; mx.beginPath(); mx.moveTo(20, 200); mx.bezierCurveTo(150, 120, 320, 260, 490, 140); mx.stroke(); mx.fillStyle = '#c8302a'; mx.beginPath(); mx.arc(280, 170, 14, 0, 7); mx.fill(); mx.strokeStyle = '#c8302a'; mx.lineWidth = 3; mx.beginPath(); mx.arc(280, 170, 44, 0, 7); mx.stroke(); mx.beginPath(); mx.arc(280, 170, 90, 0, 7); mx.stroke();
  plane(g, 1.2, 0.75, M({ map: tex(mc, 1, 1), roughness: 0.9 }), 1.5, 1.85, -4.34, 0, 0);
  // relógio de parede (mostrador deslocado da parede para evitar z-fighting)
  const clk = cyl(g, 0.22, 0.22, 0.05, M({ color: '#e8e4d8' }), -2.3, 2.3, -4.36, 24); clk.rotation.x = PI / 2; const hands = box(g, 0.02, 0.18, 0.02, M({ color: '#111' }), -2.3, 2.34, -4.32);
  const [oc, ox] = cv(512); const otx = tex(oc, 1, 1); const ov = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.05), tag(new THREE.MeshBasicMaterial({ map: otx, transparent: true, depthWrite: false }))); ov.position.z = 0.03; bp.add(ov);
  const VC = [361, 378], VR = 40, uv2l = (px, py) => V((px / 512 - 0.5) * 1.5, (0.5 - py / 512) * 1.05, 0.03);
  const pencil = new THREE.Group(); g.add(pencil); pencil.visible = false; const pb = cyl(pencil, 0.008, 0.008, 0.17, M({ color: '#c8302a', roughness: 0.5 }), 0, 0.1, 0, 6); cyl(pencil, 0.0, 0.008, 0.02, M({ color: '#e8c89a' }), 0, 0.006, 0, 6);
  const skin = M({ color: '#d8b090', roughness: 0.7 }), coat = M({ color: '#ecece4', roughness: 0.8 }); const hnd = new THREE.Group(); pencil.add(hnd); rbox(hnd, 0.065, 0.055, 0.08, skin, 0, 0.12, 0.02, 0.02);
  const slv = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 1), coat); slv.geometry.translate(0, 0, 0.5); g.add(slv); slv.visible = false;
  let lastK = -1; const tip = new THREE.Vector3();
  const dust = motes(g, 120, [-3, 0.5, -4, 6, 2.4, 8], '#f2f8e8', 0.02, 0.4);
  const valvePt = () => bp.localToWorld(uv2l(VC[0], VC[1]).setZ(0));
  return { g, valvePt, update(t, o = {}) { dust.update(t); const k = o.pencil ?? -1;
      if (k !== lastK) { ox.clearRect(0, 0, 512, 512); if (k > 0) { ox.strokeStyle = '#e8362a'; ox.lineWidth = 6; ox.lineCap = 'round'; ox.beginPath(); ox.arc(VC[0], VC[1], VR, -2.2, -2.2 + Math.min(1, k) * PI * 2.1); ox.stroke(); } otx.needsUpdate = true; lastK = k; }
      pencil.visible = slv.visible = k >= 0; if (k < 0) return; const a = -2.2 + Math.min(1, k) * PI * 2.1, lift = k >= 1 ? 0.03 : 0;
      bp.localToWorld(tip.copy(uv2l(VC[0] + Math.cos(a) * VR, VC[1] + Math.sin(a) * VR))); tip.y += lift; pencil.position.copy(tip); pencil.rotation.set(-0.45, 0, 0.25);
      const top = pencil.localToWorld(V(0, 0.13, 0.04)); slv.position.copy(top); slv.lookAt(top.x + 0.15, top.y + 0.5, top.z - 1.1); slv.scale.z = 1.2; } };
}

/* ============ vestiário (armários, banco, trajes pendurados) ============ */
export function buildLocker() {
  const g = new THREE.Group(); scene.add(g); g.visible = false;
  const tl = (() => { const [c, x] = cv(512); x.fillStyle = '#b8c8c4'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = `hsl(170,10%,${72 + rnd() * 6}%)`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } return c; })();
  const tm = (rx, ry) => M({ map: tex(tl, rx, ry), roughness: 0.4 });
  box(g, 7, 0.2, 7, tm(5, 5), 0, -0.1, 0); box(g, 7, 0.2, 7, M({ color: '#d8dcd4' }), 0, 3.1, 0); box(g, 0.2, 3, 7, tm(5, 2), -3.5, 1.5, 0); box(g, 0.2, 3, 7, tm(5, 2), 3.5, 1.5, 0); box(g, 7, 3, 0.2, tm(5, 2), 0, 1.5, -3.5); box(g, 7, 3, 0.2, tm(5, 2), 0, 1.5, 3.5);
  const lk = [M({ color: '#5a7a8a', roughness: 0.5, metalness: 0.4 }), M({ color: '#6a8a7a', roughness: 0.5, metalness: 0.4 })];
  for (let i = 0; i < 9; i++) { const x = -3.2 + i * 0.8; box(g, 0.74, 2.0, 0.5, lk[i % 2], x, 1.1, -3.2); box(g, 0.5, 0.04, 0.02, M({ color: '#222' }), x, 1.5, -2.94); for (let k = 0; k < 4; k++) box(g, 0.42, 0.02, 0.02, M({ color: '#1a2428' }), x, 1.9 - k * 0.05, -2.94); box(g, 0.04, 0.2, 0.04, M({ color: '#c8c8c0', metalness: 0.7, roughness: 0.3 }), x + 0.25, 1.1, -2.93); }
  rbox(g, 3.2, 0.12, 0.45, M({ color: '#7a5a3a', roughness: 0.6 }), 0, 0.46, -1.4, 0.03); for (const x of [-1.4, 1.4]) box(g, 0.1, 0.46, 0.4, M({ color: '#3a3a3a', metalness: 0.5 }), x, 0.23, -1.4);
  const suit = M({ color: '#27323f', roughness: 0.55 }); for (const x of [-2.2, 2.3, 2.7]) { box(g, 0.02, 0.5, 0.02, M({ color: '#aaa', metalness: 0.7 }), x, 2.35, 0); rbox(g, 0.55, 1.0, 0.18, suit, x, 1.7, 0, 0.05); rbox(g, 0.2, 0.7, 0.18, suit, x - 0.22, 1.55, 0, 0.04); rbox(g, 0.2, 0.7, 0.18, suit, x + 0.22, 1.55, 0, 0.04); }
  // banco vazio: os respiradores já estão no rosto dos três (sem máscaras extras soltas)
  // fim de turno: fluorescentes apagadas, uma lâmpada protegida por grade (pontual <= 2, decay 0)
  const off = M({ color: '#7a7e78', roughness: 0.5 }); for (const x of [-2, 2]) box(g, 1.4, 0.05, 0.3, off, x, 3.0, 0);
  cyl(g, 0.006, 0.006, 0.4, M({ color: '#111' }), 0.2, 2.8, -0.9, 4); const bm = new THREE.MeshBasicMaterial({ color: '#ffe6b8' }); bm.userData.noInk = true; put(g, new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), bm), 0.2, 2.52, -0.9);
  const cage = M({ color: '#2a2a28', metalness: 0.6, roughness: 0.4 }); for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.006, 4, 16), cage); r.position.set(0.2, 2.52, -0.9); r.rotation.y = i * PI / 4; g.add(r); }
  const pl = new THREE.PointLight('#ffd8a0', 1.7, 7, 0); pl.position.set(0.2, 2.45, -0.9); g.add(pl);
  const dust = motes(g, 90, [-3, 0.5, -3, 6, 2.4, 6], '#ffffff', 0.02, 0.35); return { g, update(t) { dust.update(t); } };
}

/* ============ corte estilizado em blocos do reator (núcleo desce até a piscina) ============ */
export function buildSection() {
  const g = new THREE.Group(); scene.add(g); g.visible = false;
  const [bc, bx] = cv(512); const gr = bx.createRadialGradient(256, 240, 20, 256, 260, 380); gr.addColorStop(0, '#6a3a30'); gr.addColorStop(1, '#2a1c24'); bx.fillStyle = gr; bx.fillRect(0, 0, 512, 512); for (let i = 0; i < 160; i++) { bx.fillStyle = `rgba(255,${120 + rnd() * 80 | 0},60,${0.02 + rnd() * 0.04})`; bx.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshBasicMaterial({ map: tex(bc, 1, 1), fog: false })); bg.position.set(0, 4, -9); g.add(bg); bg.material.userData.noInk = true;
  const cT = concrete('#6a6a64', { seam: 0 }), cm = (rx, ry) => { const t = cT.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return M({ map: t, roughness: 0.95 }); };
  box(g, 14, 0.4, 10, cm(6, 4), 0, -0.2, -2.5);
  // corte: paredes laterais, lajes e câmaras (frente aberta)
  box(g, 0.6, 5.4, 3, cm(1, 3), -3.4, 2.7, 0); box(g, 0.6, 5.4, 3, cm(1, 3), 3.4, 2.7, 0); box(g, 7.4, 5.4, 0.4, cm(3, 3), 0, 2.7, -1.5);
  box(g, 6.2, 0.5, 3, cm(3, 1), 0, 1.35, 0); box(g, 6.2, 0.4, 3, cm(3, 1), 0, 0.2, 0);
  const roof1 = box(g, 3.4, 0.4, 3, cm(2, 1), -1.8, 5.5, 0); roof1.rotation.z = 0.28; roof1.position.y = 5.2; const roof2 = box(g, 3.0, 0.4, 3, cm(2, 1), 2.1, 5.4, 0); roof2.rotation.z = -0.5; roof2.position.set(2.5, 5.0, 0);
  const pipeM = M({ color: '#7a5030', roughness: 0.6, metalness: 0.5 }); for (const x of [-2.4, -1.6, 1.6, 2.4]) { box(g, 0.22, 1.2, 0.22, pipeM, x, 0.9, -1.1); const p = cyl(g, 0.12, 0.12, 5.8, pipeM, x * 0.0, 0.5, -1.2 + 0.05 * Math.sign(x), 10); p.rotation.z = PI / 2; p.position.y = 0.85 + (x > 0 ? 0.0 : 0.0); break; }
  const rodM = M({ color: '#3a3a3e', roughness: 0.5, metalness: 0.7 }); for (let i = 0; i < 9; i++) { const r = cyl(g, 0.06, 0.06, 2.2, rodM, -2.4 + i * 0.6, 3.6, -1.0, 8); }
  // piscina inferior (água) com vapor
  const wm = tag(new THREE.MeshStandardMaterial({ color: '#3a7ac0', emissive: '#1a4a8a', emissiveIntensity: 0.6, transparent: true, opacity: 0.8, roughness: 0.1, depthWrite: false })); const pool = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.9, 2.6), wm); pool.position.set(0, 0.85, 0); g.add(pool);
  const steam = smoke(g, V(0, 1.6, 0), { n: 26, rise: 3, wind: [0.2, 0], size: [0.8, 2.6], life: 5, op: 0.55, spread: 1.6, color: '#c8d8e8', lit: '#e8f4ff', litK: 0.3 });
  // núcleo derretido (esfera irregular emissiva) com luz e brilho
  const core = new THREE.Group(); g.add(core); const geo = new THREE.IcosahedronGeometry(0.85, 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(i * 12.9) * 43758 % 1) * 0.16; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.9, p.getZ(i) * k); } geo.computeVertexNormals();
  const cm2 = new THREE.MeshStandardMaterial({ color: '#ff7a2a', emissive: '#ff5a10', emissiveIntensity: 3.5, roughness: 0.6 }); const ball = new THREE.Mesh(geo, cm2); core.add(ball);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff9a50', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glow.scale.set(5, 5, 1); core.add(glow);
  const cl = new THREE.PointLight('#ff7a30', 1.4, 7, 0); core.add(cl);
  const drips = motes(g, 80, [-0.8, 0.8, -0.8, 1.6, 3.2, 1.6], '#ffb060', 0.06, 0.9);
  return { g, update(t, o = {}) { const k = o.k ?? 0; core.position.set(0, 4.3 - 2.7 * k, -0.1); core.rotation.y = t * 0.3; ball.scale.setScalar(1 + 0.06 * Math.sin(t * 5)); cm2.emissiveIntensity = 1.8 + 0.8 * k + Math.sin(t * 7) * 0.4;
      cl.intensity = 1.2 + 0.8 * k; glow.material.opacity = 0.45; glow.scale.setScalar(3 + 1.6 * k); steam.update(t, 0.35 + 1.1 * k); drips.update(t * 2); wm.emissiveIntensity = 0.5 + 0.7 * k; } };
}

/* ============ telhado (bombeiros) com o reator em chamas ao fundo ============ */
export function buildRoof() {
  const g = new THREE.Group(); scene.add(g); g.visible = false;
  const gv = (() => { const [c, x] = cv(512); x.fillStyle = '#4a4640'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '20,18,14' : '140,130,116'},${0.15 + rnd() * 0.25})`; x.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 3, 2 + rnd() * 3); } return tex(c, 6, 6); })();
  const rm = M({ map: gv, roughness: 1 }); box(g, 26, 0.5, 26, rm, 0, -0.25, 2); box(g, 400, 0.4, 500, M({ color: '#2a2622', roughness: 1 }), 0, -14, -120);
  const pm = M({ color: '#6a665c', roughness: 0.95 }); box(g, 26, 0.9, 0.5, pm, 0, 0.45, -11); box(g, 0.5, 0.9, 22, pm, -13, 0.45, 0); box(g, 0.5, 0.9, 22, pm, 13, 0.45, 0);
  for (const [x, z, w, h, d] of [[-8, 4, 3, 2.2, 3], [7, 7, 2.4, 1.6, 4], [-2, 9, 1.6, 3.6, 1.6]]) box(g, w, h, d, M({ color: '#7a766c', roughness: 0.9 }), x, h / 2, z);
  const R = reactor(g, 8, -70, 1.15); const hose = M({ color: '#b83a2a', roughness: 0.6 }); const curve = (pts) => new THREE.CatmullRomCurve3(pts.map(p => V(...p))); for (const pts of [[[4, 0.1, 9], [3, 0.1, 4], [1.5, 0.12, -1], [0.4, 0.5, -7.2]], [[-6, 0.1, 9], [-5, 0.1, 3], [-3, 0.12, -2], [-1.6, 0.6, -7.6]]]) { const tb = new THREE.Mesh(new THREE.TubeGeometry(curve(pts), 30, 0.11, 8), hose); tb.castShadow = true; g.add(tb); }
  const jetM = tag(new THREE.MeshBasicMaterial({ color: '#8fb4c8', transparent: true, opacity: 0.5, depthWrite: false })); const jets = [[[0.4, 0.55, -7.2], [0.2, 4.5, -16], [0, 0.5, -24]], [[-1.6, 0.65, -7.6], [-1.4, 5, -17], [-1.2, 0.5, -26]]].map(pts => { const m = new THREE.Mesh(new THREE.TubeGeometry(curve(pts), 24, 0.055, 6), jetM); g.add(m); return m; });
  const em = motes(g, 200, [-14, 0.5, -14, 28, 12, 28], '#ffb060', 0.06, 0.8); const fireL = new THREE.PointLight('#ff7a30', 1.8, 34, 0); fireL.position.set(2, 6, -12); g.add(fireL); const fillR = new THREE.PointLight('#ffd8b0', 0.5, 16, 0); fillR.position.set(2, 3.2, 2); g.add(fillR);
  return { g, R, update(t, o = {}) { R.update(t, true); em.update(t * 2); fireL.intensity = 1.75 + 0.25 * Math.sin(t * 9); jetM.opacity = 0.45 + 0.08 * Math.sin(t * 20); } };
}

/* ============ caminhões de bombeiros + anexo de concreto (drenagem do porão) ============ */
export function buildDrain(parent) {
  const g = new THREE.Group(); parent.add(g); g.visible = false;
  const body = M({ color: '#b02a24', roughness: 0.45, metalness: 0.15 }), white = M({ color: '#eee8dc', roughness: 0.5 }), dark = M({ color: '#1c242a', roughness: 0.2, metalness: 0.4 }), tyre = M({ color: '#202020', roughness: 0.9 }), steel = M({ color: '#8a9094', metalness: 0.7, roughness: 0.35 });
  const truck = (x, z, ry) => { const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t);
    rbox(t, 6.4, 1.5, 2.4, body, 0, 1.15, 0, 0.12); rbox(t, 2.0, 1.5, 2.4, body, 2.6, 2.25, 0, 0.14); rbox(t, 1.6, 0.9, 2.45, dark, 2.75, 2.45, 0, 0.1); rbox(t, 6.5, 0.18, 2.45, white, 0, 1.7, 0, 0.03);
    rbox(t, 4.0, 0.5, 0.5, steel, -0.6, 2.2, 0, 0.05); for (let i = 0; i < 6; i++) rbox(t, 0.06, 0.34, 2.0, steel, -2.4 + i * 0.7, 2.62, 0, 0.01);
    for (const wx of [-2.0, 2.2]) for (const wz of [-1.2, 1.2]) { const w = cyl(t, 0.55, 0.55, 0.4, tyre, wx, 0.55, wz, 18); w.rotation.x = PI / 2; const h = cyl(t, 0.25, 0.25, 0.42, steel, wx, 0.55, wz, 10); h.rotation.x = PI / 2; }
    const lb = new THREE.MeshBasicMaterial({ color: '#ff3a2a' }); lb.userData.noInk = true; put(t, new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.9), lb), 2.75, 3.0, 0); return t; };
  truck(-8, 8, 0.25); truck(-8.5, 13.5, 0.15);
  // anexo de concreto com poço de ventilação (entrada da água do porão)
  const cc = concrete('#78766e', { seam: 160 }); const cm = (rx, ry) => { const t = cc.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return M({ map: t, roughness: 0.95 }); };
  box(g, 9, 3.4, 5, cm(3, 1), 4.5, 1.7, 4);
  const DX = 6.2, FZ = 6.5, fr = M({ color: '#4a4a44', metalness: 0.4, roughness: 0.6 }); box(g, 1.62, 0.12, 0.12, fr, DX, 2.28, FZ + 0.06); box(g, 0.12, 2.28, 0.12, fr, DX - 0.75, 1.14, FZ + 0.06); box(g, 0.12, 2.28, 0.12, fr, DX + 0.75, 1.14, FZ + 0.06);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2), new THREE.MeshBasicMaterial({ color: '#07090a' })); hole.position.set(DX, 1.1, FZ + 0.035); g.add(hole); box(g, 2.2, 0.4, 2.2, cm(1, 1), 1.4, 0.2, 7); const grate = M({ color: '#2a2a2a', metalness: 0.6, roughness: 0.5 }); for (let i = 0; i < 6; i++) box(g, 0.08, 0.08, 1.8, grate, 0.6 + i * 0.3, 0.42, 7);
  const hoseM = M({ color: '#c8b050', roughness: 0.6 }); const cv3 = (pts) => new THREE.CatmullRomCurve3(pts.map(p => V(...p))); const pipes = [[[-6.2, 0.5, 5.6], [-3, 0.14, 6.4], [-0.5, 0.14, 6.8], [1.2, 0.5, 7]], [[-6.4, 0.5, 11.4], [-3, 0.14, 9.6], [-0.2, 0.14, 8.0], [1.0, 0.5, 7.2]]];
  for (const pts of pipes) { const tb = new THREE.Mesh(new THREE.TubeGeometry(cv3(pts), 30, 0.12, 8), hoseM); tb.castShadow = true; g.add(tb); }
  const out = [[[-10.4, 0.6, 7], [-12, 0.2, 5], [-16, 0.14, 1]], [[-10.6, 0.6, 12], [-13, 0.2, 10], [-18, 0.14, 4]]]; for (const pts of out) { const tb = new THREE.Mesh(new THREE.TubeGeometry(cv3(pts), 24, 0.14, 8), hoseM); g.add(tb); }
  const water = tag(new THREE.MeshBasicMaterial({ color: '#cfe0e8', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); const jet = new THREE.Mesh(new THREE.TubeGeometry(cv3([[-16, 0.2, 1], [-19, 1.6, -1], [-22, 0.1, -3]]), 20, 0.1, 6), water); g.add(jet);
  const pu = motes(g, 80, [-18, 0.1, -3, 6, 1.2, 6], '#e8f4f8', 0.07, 0.7);
  return { g, update(t) { water.opacity = 0.45 + 0.12 * Math.sin(t * 18); pu.update(t * 2); } };
}

/* ============ placa de pedra com relevo do centurião (easter egg em exterior) ============ */
export function buildPlaque(parent, x, z, ry = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const cc = concrete('#8a867c', { seam: 0, stain: 0.5 }); const m = M({ map: cc, roughness: 0.95 }); box(g, 1.5, 0.9, 0.3, m, 0, 0.45, 0); box(g, 1.6, 0.12, 0.4, m, 0, 0.94, 0);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshStandardMaterial({ map: egg.relief, roughness: 0.9 })); pl.position.set(0, 0.45, 0.185); g.add(pl); return g; }
