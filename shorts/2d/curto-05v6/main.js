// Curto 5 (Chernobyl) no visual híbrido v2: cenários 3D densos com textura limpa e luz quente, personagens 2D em cartaz, legendas e painéis do kit.
import { THREE, scene, camera, renderer, composer, bokeh, bloom, grade, V, ease, lerpV, cutout, drawPerson, face, people, project } from '../hib2/lib.js';
import { buildBedroom, buildTown, sprite } from './sets1.js';
import { buildBridge, buildBath, buildKitchen, buildXray, buildWheel } from './sets2.js';

const room = buildBedroom(), town = buildTown(), bridge = buildBridge(), bath = buildBath(), kitchen = buildKitchen(), xray = buildXray(), park = buildWheel();
const SETS = { room: room.g, town: town.g, bridge: bridge.g, bath: bath.g, kitchen: kitchen.g, xray: xray.g, park: park.g };
// anéis de radiação sobre a cidade
const rings = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.955, 1, 96), new THREE.MeshBasicMaterial({ color: '#8aff8a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(6, 0.3, -22); town.g.add(m); return m; });

/* ---------- personagens ---------- */
const hero = cutout(HERO, 1.78, 3);
const crowd = Array.from({ length: 10 }, (_, i) => cutout(civ(i + 30, i % 3 === 1 ? { hat: 'scarf', hatC: '#a84a4a' } : {}), 1.5 + (i % 3) * 0.1, 1));
const kids = Array.from({ length: 3 }, (_, i) => cutout(civ(40 + i, { kid: 1 }), 1.05, 1));
const mom = cutout(civ(51, {}), 1.6, 1);
const LEG = cutout(civ(7, { helmet: true, hair: null, top: HERO.top, sleeve: HERO.sleeve, cape: HERO.cape, chest: true, belt: HERO.belt }), 1.6, 1);
const place = (p, x, y, z, P = {}, L = {}) => { p.m.position.set(x, y, z); p.m.visible = true; p.P = P; Object.assign(p, { key: [-1, 0], keyC: 'rgba(255,226,180,', rimC: 'rgba(150,200,255,', rim: 0.35, shade: 0.22, tint: null }, L); };
const WARM = { key: [1, 0], keyC: 'rgba(255,224,180,', rimC: 'rgba(255,220,170,', rim: 0.45, shade: 0.24 }, NIGHT = { key: [-1, 0], keyC: 'rgba(255,190,120,', rimC: 'rgba(140,190,255,', rim: 0.55, shade: 0.3 };
const blinkAt = (t, b) => Math.max(0, 1 - Math.abs(t - b) / 0.08);

/* ---------- utilidades de câmera ---------- */
const hand = (t, a = 0.01) => V(Math.sin(t * 1.7) * a, Math.sin(t * 2.3 + 1) * a, 0);
const shake = (t, t0, amp, dec = 3) => { const e = t - t0; if (e < 0) return V(0, 0, 0); const s = Math.exp(-e * dec) * amp; return V(Math.sin(t * 47) * s, Math.cos(t * 39) * s, Math.sin(t * 31) * s * 0.5); };
const kk = (t, a, b) => ease((t - a) / (b - a));
const headOf = (p) => p.m.position.clone().add(V(0, 1.4, 0));

/* ---------- luz por cenário ---------- */
const L = {
  room: { env: 0.12, bg: '#05080f', exp: 1.1, bloom: [0.35, 0.88], warm: 1 },
  night: { env: 0.05, bg: '#0a1424', fog: ['#0e1a2a', 40, 220], exp: 1.15, bloom: [0.5, 0.75], warm: 0.8 },
  day: { bg: '#bcd6e8', fog: ['#d8dcd0', 40, 160], exp: 1.0, bloom: [0.35, 0.85], warm: 1 },
  gray: { bg: '#b8c0c4', fog: ['#b8bcb6', 25, 130], exp: 1.0, bloom: [0.25, 0.9], warm: 0.5 },
  dusk: { env: 0.15, bg: '#3a2a3a', fog: ['#5a3a3a', 60, 320], exp: 1.1, bloom: [0.55, 0.78], warm: 1 },
  bath: { bg: '#e8f0f0', exp: 0.85, bloom: [0.2, 0.95], warm: 1 },
  kitchen: { bg: '#f0e8d8', exp: 1.05, bloom: [0.4, 0.8], warm: 1 },
  macro: { bg: '#e0d8c8', exp: 0.82, bloom: [0.3, 0.93], warm: 1 },
  xray: { env: 0.1, bg: '#020610', exp: 1.0, bloom: [0.9, 0.5], warm: 0.6 },
  park: { bg: '#c8ccc8', fog: ['#c8ccc4', 20, 140], exp: 1.0, bloom: [0.3, 0.88], warm: 0.6 },
};

/* ---------- planos ---------- */
const S = [];
const shot = (a, b, set, light, fn) => S.push({ a, b, set, light, fn });
// 1. capa: herói em close no quarto, usina pegando fogo pela janela (ameaça no quadro 1)
const cover = (t, k) => { place(hero, 0.62, 0, -0.62, { turn: 0.2, look: [0.6, 0.15], brow: 0.85, mouth: 'line', blink: blinkAt(t, 0.9), cape: 0.3 }, NIGHT);
  return { pos: lerpV([1.15, 1.4, 2.3], [0.95, 1.4, 1.95], k), look: V(0.32, 1.5, -1.0), fov: 42, focus: 'hero', ap: 0.009, ex: 5 }; };
shot(0, M.crash, 'room', 'room', cover);
// 2. estrondo: acorda e vira para a janela
shot(M.crash, M.expl, 'room', 'room', (t, k) => { place(hero, 0.62, 0, -0.62, { turn: 0.4 - 0.8 * ease(k * 2), look: [-0.8, 0], brow: 1, mouth: 'o', blink: 0, sweat: 1, cape: 0.5 }, NIGHT);
  return { pos: lerpV([2.0, 1.25, 1.7], [1.7, 1.3, 1.2], k).add(shake(t, M.crash, 0.05)), look: V(0.4, 1.45, -1.4), fov: 40, focus: 'hero', ap: 0.008, ex: -1, roll: 0.03 * Math.sin(t * 9) * Math.exp(-(t - M.crash) * 1.5) }; });
// 3. explosão vista pela janela, herói de costas
shot(M.expl, M.blue, 'room', 'room', (t, k) => { place(hero, 1.7, 0, -0.75, { back: true, turn: 0.1, look: [-0.3, -0.2], brow: 1, mouth: 'o' }, NIGHT);
  return { pos: lerpV([1.7, 1.5, 2.3], [1.5, 1.55, 1.8], k).add(shake(t, M.expl, 0.08, 2)), look: V(-5.6, 2.2, -21.7), fov: 40, focus: 20, ap: 0.004, ex: t - M.expl, roll: -0.02 }; });
// 4. luz azul no rosto, perfil
shot(M.blue, M.L2, 'room', 'room', (t, k) => { place(hero, 0.3, 0, -1.85, { turn: -0.85, look: [-0.9, -0.1], brow: 0.7, mouth: 'line', blink: blinkAt(t, 5.2) }, { ...NIGHT, key: [-1, 0], keyC: 'rgba(170,220,255,', shade: 0.35 });
  return { pos: lerpV([2.3, 1.5, 0.3], [2.1, 1.52, 0.0], k), look: V(0.25, 1.55, -2.0), fov: 38, focus: 'hero', ap: 0.012, ex: t - M.expl, roll: 0.03 }; });
// 5. Pripyat à noite, a usina no horizonte
shot(M.L2, M.L3, 'town', 'night', (t, k) => ({ pos: lerpV([10, 26, 36], [5, 21, 26], k), look: lerpV([20, 16, -150], [26, 20, -150], k), fov: 42, focus: 60, ap: 0.0008, night: true, roll: -0.03 }));
// 6. aproxima da usina (3 km)
shot(M.km, M.L4, 'room', 'room', (t, k) => { place(hero, 1.65, 0, -0.75, { back: true, turn: 0.15, look: [-0.3, -0.2], brow: 0.8, mouth: 'line' }, NIGHT);
  return { pos: lerpV([2.1, 1.45, 2.4], [1.8, 1.5, 1.7], k), look: V(-5.6, 2.6, -21.7), fov: 40, focus: 20, ap: 0.004, ex: t - M.expl, roll: 0.02 }; });
shot(M.L3, M.km, 'town', 'night', (t, k) => ({ pos: lerpV([4, 17, 14], [5, 16, 6], k).add(hand(t, 0.04)), look: V(30, 22, -149), fov: 30 - 10 * k, focus: 150, ap: 0.0005, night: true, roll: 0.025 }));
// 7. escolha 1: banheiro (A) / ponte (B)
const camA1 = (t) => { place(hero, -0.75, 0, -1.2, { turn: 0.25, look: [0.4, 0.2], brow: 0.8, mouth: 'line', blink: blinkAt(t, 13.2), hR: [150, -140 + Math.sin(t * 9) * 25], hL: [-150, -140 - Math.sin(t * 9) * 25] }, WARM);
  if (t > D1.rev) hero.P = { ...hero.P, hR: [150, -300 - 60 * bump(t, D1.rev + 0.25, 0.4)], hL: [-150, -300 - 60 * bump(t, D1.rev + 0.25, 0.4)], mouth: 'smile', brow: 0.2 };
  return { set: 'bath', light: 'bath', pos: lerpV([0.9, 1.75, 1.6], [0.6, 1.75, 1.2], kk(t, D1.L, D1.rev + 1.6)), look: V(-0.3, 1.95, -1.4), fov: 44, focus: 'hero', ap: 0.008, bathOn: 1 }; };
const camB1 = (t) => { [[-1.4, 0.1], [-2.3, -0.7], [1.5, -0.9], [0.9, 0.7], [-0.4, -1.8]].forEach(([x, z], i) => place(crowd[i], x, 0, z, { back: true, turn: -0.3, look: [-0.8, -0.3], mouth: 'o', blink: 0 }, { key: [-1, 0], keyC: 'rgba(255,170,110,', rimC: 'rgba(255,150,90,', rim: 0.5, shade: 0.3 }));
  place(hero, 0.3, 0, 1.4, { back: true, turn: -0.4, look: [-0.9, -0.2], brow: 1, mouth: 'o', cape: 0.5 }, { key: [-1, 0], keyC: 'rgba(255,170,110,', rimC: 'rgba(255,150,90,', rim: 0.6, shade: 0.3 });
  return { set: 'bridge', light: 'dusk', pos: lerpV([1.6, 1.8, 6.8], [1.2, 1.8, 5.6], kk(t, D1.b, D1.rev)), look: V(-60, 30, -260), fov: 40, focus: 5.5, ap: 0.004, gk: 0.15, roll: 0.03 }; };
const pick = (D, t, ok) => t < D.b ? 'A' : t < D.t ? 'B' : t < D.rev ? ((Math.floor((t - D.t) / 0.5) % 2) ? 'B' : 'A') : ok;
const INS1 = [[13.88, D1.b, (t, k) => { const c = camA1(t); hero.P = { ...hero.P, mouth: 'o', look: [0.7, -0.4], sweat: 1, brow: 1 }; const h = headOf(hero); c.pos = lerpV([0.35, 2.0, -0.2], [0.2, 2.0, -0.45], k); c.look = h.clone().add(V(0, 0.06, 0)); c.fov = 38; c.ap = 0.01; c.roll = -0.04; return c; }],
  [16.58, D1.t, (t, k) => { const FL = { key: [1, 0], keyC: 'rgba(255,160,90,', rimC: 'rgba(255,140,80,', rim: 0.5, shade: 0.28 };
    [[-1.4, 0.1], [-2.3, -0.7], [1.5, -0.9], [0.9, 0.7], [-0.4, -1.8]].forEach(([x, z], i) => place(crowd[i], x, 0, z, { turn: 0.2 - i * 0.1, look: [0.2, -0.4], mouth: i % 2 ? 'o' : 'smile', blink: 0 }, FL));
    place(hero, 0.3, 0, -0.6, { turn: 0.1, look: [0.1, -0.5], brow: 1, mouth: 'o', cape: 0.5 }, FL);
    return { set: 'bridge', light: 'dusk', pos: lerpV([0.6, 1.5, -4.2], [0.45, 1.55, -3.6], k), look: V(0.2, 2.1, 0.5), fov: 42, focus: 'hero', ap: 0.006, gk: 0.3, roll: -0.03 }; }]];
shot(M.L4, M.rad, 'choice', null, (t) => { for (const [a, b, f] of INS1) if (t >= a && t < b) return f(t, (t - a) / (b - a)); return pick(D1, t, 'A') === 'A' ? camA1(t) : camB1(t); });
// 8. radiação invisível: anéis verdes cruzando a cidade à noite
shot(M.rad, M.metal, 'town', 'night', (t, k) => { rings.forEach((r, i) => { const a = ((t - M.rad) * 0.45 + i / 4) % 1; r.visible = true; r.scale.setScalar(2 + a * 60); r.material.opacity = 1.0 * (1 - a) * Math.min(1, (t - M.rad) * 2); });
  return { pos: lerpV([-8, 10, 26], [-4, 12, 20], k).add(hand(t, 0.04)), look: V(8, 2, -24), fov: 44, focus: 30, ap: 0.001, night: true, roll: 0.03 * Math.sin(t * 0.8) }; });
// 9. gosto de metal: close no quarto
shot(M.metal, M.ponte, 'room', 'room', (t, k) => { place(hero, 0.62, 0, -0.62, { turn: 0.15, look: [0.4, 0.1], brow: 0.5, mouth: Math.floor(t * 3) % 2 ? 'o' : 'line', blink: blinkAt(t, 26), sweat: 0.6 }, { ...NIGHT, keyC: 'rgba(170,220,255,' });
  return { pos: lerpV([1.05, 1.5, 1.7], [0.9, 1.5, 1.3], k).add(hand(t, 0.006)), look: V(0.62, 1.5, -0.62), fov: 30, focus: 'hero', ap: 0.012, ex: t - M.expl, roll: -0.04 }; });
// 10. ponte: poeira radioativa
shot(M.ponte, M.esf, 'bridge', 'dusk', (t, k) => { const c = camB1(t); c.pos = lerpV([1.8, 1.9, 7.4], [1.0, 1.8, 5.4], k).add(hand(t, 0.02)); c.gk = Math.min(1, (t - M.ponte) / 1.2); c.ap = 0.003; return c; });
// 11. banheiro: esfrega, e espera (relógio 04:10)
shot(M.esf, M.espera, 'bath', 'bath', (t, k) => { const c = camA1(t); c.pos = lerpV([0.9, 1.5, 1.6], [0.5, 1.5, 1.0], k); c.look = V(-0.4, 1.35, -1.4); c.fov = 42; return c; });
shot(M.espera, M.manha, 'bath', 'bath', (t, k) => { place(hero, -0.8, 0, -1.2, { turn: 0.55, look: [0.8, -0.2], brow: 0.5, mouth: 'line', blink: blinkAt(t, 33.0), sweat: 0.4 }, WARM);
  return { pos: lerpV([0.9, 1.7, 1.2], [1.0, 1.85, -0.9], k), look: lerpV([0.6, 1.7, -1.8], [1.05, 1.9, -1.86], k), fov: 40 - 10 * k, focus: V(1.05, 1.9, -1.86), ap: 0.008, bathOn: 0 }; });
// 12. manhã: crianças indo para a escola
shot(M.manha, M.nada, 'town', 'day', (t, k) => { const ts = t - M.manha; kids.forEach((p, i) => place(p, 0.4 + i * 0.6, 0, 6.5 - ts * 1.6 - i * 0.7, { back: true, ...walkP(t * 1.6 + i) }, WARM)); place(mom, 2.4, 0, 7.4 - ts * 1.5, { back: true, ...walkP(t * 1.5 + 0.4) }, WARM);
  return { pos: lerpV([3.6, 1.6, 15], [3.2, 1.6, 13], k), look: V(0.5, 2.4, -12), fov: 40, focus: 'kids', ap: 0.004 }; });
// 13. ninguém avisa: rádio em silêncio
shot(M.nada, M.dia2, 'kitchen', 'kitchen', (t, k) => ({ pos: lerpV([0.6, 1.2, 1.1], [0.42, 1.12, 0.75], k), look: V(0, 1.02, -0.55), fov: 34, focus: V(0, 1.0, -0.55), ap: 0.02, noSignal: Math.min(1, (t - M.nada - 0.15) / 0.25) }));
// 14. dia 2: viatura passa
shot(M.dia2, M.mil, 'town', 'gray', (t, k) => { const p = 0.3 + 0.4 * k; return { pos: V(-5, 1.3, 7.0), look: V(-30 + p * 60, 0.9, 14.8), fov: 40, focus: 9, ap: 0.003, police: p, gray: true, roll: 0.03 }; });
// 15. mil ônibus entram
shot(M.mil, M.alto, 'town', 'gray', (t, k) => ({ pos: lerpV([-10, 5, 3], [-7, 4, 4], k), look: V(6, 1.2, 12.5), fov: 40, focus: 18, ap: 0.0015, convoy: (t - M.mil) + 6, gray: true, roll: -0.03 }));
// 16. alto-falante na praça (com o soldado romano escondido)
shot(M.alto, M.L10, 'town', 'day', (t, k) => { const spots = [[-1.2, -0.5], [0.3, 0.4], [1.6, -0.9], [2.8, 0.6], [-2.4, 0.8], [0.9, 1.9], [-0.6, 2.4], [2.2, 2.6], [3.8, -0.3], [-3.2, -0.9]];
  crowd.forEach((p, i) => place(p, spots[i][0] + 2.4, 0, spots[i][1] + 0.6, { back: true, turn: -0.25 + (i % 3) * 0.1, look: [0.5, -0.9], mouth: t > M.tres ? 'o' : 'line', blink: 0 }, WARM));
  place(LEG, -7.5, 0, -2.0, { turn: 0.4, mouth: 'smile', hR: [140, -190 - 60 * Math.abs(Math.sin(t * 7))] }, WARM);
  place(hero, 2.0, 0, 3.6, { back: true, turn: 0.25, look: [0.4, -0.9], cape: 0.5 }, WARM);
  const s = t > M.tres ? Math.exp(-(t - M.tres) * 3) * 0.06 : 0;
  return { pos: lerpV([5.5, 8.5, 17], [4.2, 4.2, 10.5], k).add(V(Math.sin(t * 40) * s, Math.cos(t * 33) * s, 0)), look: lerpV([1.5, 3.0, -6], [2.8, 4.0, -4.5], k), fov: 40, focus: V(3, 2, -2), ap: 0.004, speaker: true, roll: -0.025 }; });
// 17. escolha 2: geladeira com leite (A) / pasta de documentos (B)
const camA2 = (t) => { place(hero, -1.75, 0, -0.45, { turn: -0.4, look: [-0.7, 0.1], brow: 0.8, mouth: t > D2.rev ? 'o' : 'line', blink: blinkAt(t, 46.2), hR: [100, -80 + Math.sin(t * 6) * 30] }, WARM);
  return { set: 'kitchen', light: 'kitchen', pos: lerpV([-0.6, 1.9, 3.6], [-1.0, 1.9, 3.0], kk(t, D2.L, D2.rev + 1.6)), look: V(-2.3, 2.05, -0.9), fov: 42, focus: 'hero', ap: 0.007, milk: Math.min(1, (t - D2.a) / 0.8) }; };
const camB2 = (t) => { place(hero, -1.35, 0, 0.35, { turn: 0.3, look: [0.5, 0.25], brow: 0.5, mouth: t > D2.rev ? 'smile' : 'line', blink: blinkAt(t, 49.4), hR: t > D2.rev ? [140, -200 - 60 * bump(t, D2.rev + 0.25, 0.4)] : [110, -60] }, WARM);
  return { set: 'kitchen', light: 'kitchen', pos: lerpV([0.9, 1.9, 3.4], [0.4, 1.9, 2.8], kk(t, D2.b, D2.rev + 1.6)), look: V(-0.9, 1.95, -0.6), fov: 42, focus: 'hero', ap: 0.007, folder: 1 }; };
shot(M.L10, M.leite, 'choice', null, (t) => pick(D2, t, 'B') === 'A' ? camA2(t) : camB2(t));
// 18. leite com iodo-131
shot(M.leite, M.tir, 'kitchen', 'macro', (t, k) => ({ pos: lerpV([1.25, 1.18, 1.25], [1.05, 1.12, 0.95], k).add(hand(t, 0.004)), look: V(0.55, 0.94, -0.2), fov: 32, focus: V(0.55, 0.94, -0.2), ap: 0.012, bottle: Math.min(1, (t - M.leite) / 0.8), roll: -0.03 }));
// 19. tireoide no raio X
shot(M.tir, M.L12, 'xray', 'xray', (t, k) => { place(hero, 0, 0, 0, { turn: 0, brow: 0.6, mouth: 'line', blink: 0 }, { tint: 'rgba(70,150,255,.82)', rim: 0, shade: 0, keyC: 'rgba(120,200,255,', rimC: 'rgba(120,200,255,' }); xray.thy.position.set(0, 1.28, 0.05);
  return { pos: lerpV([0, 1.45, 2.4], [0, 1.35, 1.2], k), look: V(0, 1.3, 0), fov: 34, focus: V(0, 1.3, 0), ap: 0.006, roll: -0.02 }; });
// 20. todos no ônibus, sobrevive
shot(M.L12, M.L13, 'town', 'day', (t, k) => { const ts = t - M.L12, DX = 6.88, DZ = 10.95, BOARD = 2.3, GO = 2.6;
  // fila até a porta dianteira do ônibus: anda até a frente da porta, sobe o degrau e entra; a porta fecha e o ônibus sai
  const walkTo = (p, i, sx, sz, t0, dur, extra = {}) => { const e = (ts - t0) / dur; if (e >= 1) { p.m.visible = false; return; }
    const a = Math.max(0, e), w = Math.min(1, a / 0.8), qx = DX + (i % 2 ? 0.15 : -0.15), qz = DZ - 0.55, ee = w < 1 ? w : 1;
    let x = sx + (qx - sx) * ee, z = sz + (qz - sz) * ee, y = 0; if (a > 0.8) { const s2 = (a - 0.8) / 0.2; x = qx + (DX - qx) * s2; z = qz + (DZ + 0.2 - qz) * s2; y = 0.42 * Math.min(1, s2 * 1.6); }
    const yaw = Math.atan2((a > 0.8 ? DX - qx : qx - sx) || 0.001, (a > 0.8 ? DZ + 0.2 - qz : qz - sz)); place(p, x, y, z, { yaw, ...(a > 0 && a < 1 ? walkP(t * 1.7 + i) : {}), ...extra }, WARM); };
  [[0.5, 4.2], [1.8, 3.4], [3.0, 4.6], [4.2, 3.0], [1.0, 5.8]].forEach(([sx, sz], i) => walkTo(crowd[i], i, sx, sz, -0.6 + i * 0.32, 1.25));
  walkTo(hero, 9, 2.6, 5.2, 0.95, 1.35, { cape: 0.4 });
  const dk = 1 - Math.min(1, Math.max(0, (ts - BOARD) / 0.25)), sx = ts > GO ? 3 + (ts - GO) ** 2 * 3 : 3;
  return { pos: lerpV([-0.5, 2.7, 0.8], [0.4, 2.4, 1.8], k), look: V(5.9, 1.3, 10.9), fov: 40, focus: 11, ap: 0.003, stop: true, stopX: sx, doorK: dk, roll: 0.02 }; });
// 21. três dias viraram quarenta anos: a cidade envelhece
shot(M.L13, M.vazia, 'town', 'gray', (t, k) => ({ pos: lerpV([7, 8, 21], [3, 6, 19], k), look: V(0, 4, -12), fov: 42, focus: 26, ap: 0.0008, gray: true, age: Math.min(1, (t - M.L13) / (M.vazia - M.L13 - 0.3)) }));
// 22. Pripyat continua vazia: roda-gigante
shot(M.vazia, M.L14, 'park', 'park', (t, k) => ({ pos: lerpV([-9, 2.2, 14], [-5, 4, 6], k), look: V(-1, 11, -26), fov: 40, focus: 30, ap: 0.001, roll: -0.03 }));
// 23. votação em preto e branco (só a crista continua vermelha)
shot(M.L14, M.END, 'park', 'park', (t, k) => { place(hero, 0.3, 0, -6, { turn: 0, look: [0.1, 0], brow: 0.8, mouth: 'line', blink: blinkAt(t, 70.5), cape: 0.6 }, { key: [1, 0], keyC: 'rgba(255,240,220,', rimC: 'rgba(230,240,255,', rim: 0.35, shade: 0.24 });
  return { pos: lerpV([0.7, 1.25, -2.4], [0.55, 1.25, -3.4], k).add(hand(t, 0.006)), look: V(0.3, 2.05, -6), fov: 40, focus: 'hero', ap: 0.01 }; });

/* ---------- render ---------- */
const cutEdges = []; for (const s of S) if (s.a > 0) cutEdges.push(s.a);
cutEdges.push(13.88, 16.58);
for (const D of [D1, D2]) { cutEdges.push(D.b, D.rev); for (let e = D.t + 0.5; e < D.rev; e += 0.5) cutEdges.push(e); }
function renderAt(t) {
  t = Math.max(0, Math.min(DUR - 0.001, t));
  const tt = t >= M.END ? 0 : t, sh = S.find(s => tt >= s.a && tt < s.b) || S[S.length - 1], k = Math.min(1, Math.max(0, (tt - sh.a) / (sh.b - sh.a)));
  for (const p of people) p.m.visible = false; for (const r of rings) r.visible = false;
  const C = sh.fn(tt, k), set = C.set || sh.set, lg = L[C.light || sh.light];
  for (const n in SETS) SETS[n].visible = n === set;
  scene.background = new THREE.Color(lg.bg); scene.environmentIntensity = lg.env ?? 0.35; scene.fog = lg.fog ? new THREE.Fog(...lg.fog) : null; renderer.toneMappingExposure = lg.exp; bloom.strength = lg.bloom[0]; bloom.threshold = lg.bloom[1]; grade.uniforms.warm.value = lg.warm;
  if (set === 'room') room.update(t, C.ex ?? -1);
  if (set === 'town') town.update(t, C);
  if (set === 'bridge') bridge.update(t, C.gk || 0);
  if (set === 'bath') bath.update(t, C.bathOn ?? 1);
  if (set === 'kitchen') kitchen.update(t, C);
  if (set === 'xray') xray.update(t);
  if (set === 'park') park.update(t);
  // câmera (no fim, zoom rápido de volta ao quadro 1)
  let fov = C.fov, whip = 0; if (t >= M.END) { const w = (t - M.END) / (DUR - M.END); whip = 1 - ease(w); fov = C.fov + 55 * whip * whip; }
  camera.position.copy(C.pos); camera.lookAt(C.look); camera.fov = fov; camera.near = 0.05; camera.far = 600; camera.updateProjectionMatrix(); camera.rotateZ(C.roll || 0); camera.updateMatrixWorld();
  let fpt = C.focus; if (fpt === 'hero') fpt = headOf(hero); else if (fpt === 'kids') fpt = headOf(kids[0]);
  const focus = typeof fpt === 'number' ? fpt : camera.position.distanceTo(fpt);
  bokeh.uniforms.nearClip.value = 0.05; bokeh.uniforms.farClip.value = 600; bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = (C.ap ?? 0.003) * (1 - 0.8 * whip);
  grade.uniforms.t.value = t;
  grade.uniforms.bw.value = 0;
  let dip = 0; for (const e of cutEdges) { const d = Math.abs(t - e); if (d < 0.07) dip = Math.max(dip, 0.55 * (1 - d / 0.07)); } grade.uniforms.dip.value = dip;
  for (const p of people) if (p.m.visible) { face(p); drawPerson(p, t); }
  composer.render();
  window.PROJ = { horn: project(V(4.2, 6.7, -3.9)), reactor: set === 'room' ? project(V(-5.6, 3.4, -21.7)) : project(V(30, 8, -149)), bottle: project(V(0.55, 0.95, -0.2)), thy: project(V(0, 1.28, 0.05)), sink: project(V(0, 1.0, -1.62)), dust: project(V(-0.2, 1.6, -2)) };
  window.draw(t);
}

/* ---------- camada 2D ---------- */
const cl = (v, a, b) => Math.min(b, Math.max(a, v));
window.SCENE = { DUR, M, CAPS: window.CAPS, draw() {},
  nocap: t => (t >= M.a1 && t < M.rev1 + 0.6) || (t >= M.a2 && t < M.rev2 + 0.6) || t >= M.L14,
  overlay(t) { const c = ctx, P = window.PROJ || {};
    if (t < M.crash) coverTitle(c, clamp((M.crash - 0.05 - t) / 0.25));
    if (t > DUR - 0.45) coverTitle(c, clamp((t - (DUR - 0.45)) / 0.3));
    for (const [s, a, b, col] of TAGS) tag(c, t, a, b, s, col);
    choice(c, t, D1); choice(c, t, D2);
    counter(c, t, M.mil, M.alto - 0.1, 1000, 'ÔNIBUS');
    stamp(c, t, M.tres, M.L10 - 0.05, '3 DIAS');
    years(c, t, M.L13 + 0.15, M.quar, M.vazia - 0.05);
    nextEp(c, t);
    tag(c, t, M.crash + 0.04, M.L2 - 0.1, 'QUANTO TEMPO LONGE DE CASA?', '#f4c24e');
    tag(c, t, M.L3 + 0.05, M.km - 0.05, '49 MIL MORADORES', '#ffd23a');
    tag(c, t, M.quar - 0.1, M.vazia - 0.05, 'A RESPOSTA DA PERGUNTA DO COMEÇO', '#7fffa0');
    const A = (p, x0 = 80, x1 = 640, y0 = 420, y1 = 1000) => p ? [cl(p[0], x0, x1), cl(p[1], y0, y1)] : [360, 700];
    { const [x, y] = A(P.reactor); callout(c, t, M.km, M.L4 - 0.05, x, y, 150, 560, '3 KM', 'da sua janela'); }
    callout(c, t, M.rad + 0.1, M.metal - 0.1, 430, 760, 170, 520, 'RADIAÇÃO', 'invisível');
    callout(c, t, M.ponte + 0.4, M.esf - 0.1, 470, 760, 140, 560, 'POEIRA RADIOATIVA', 'respirada por horas');
    { const [x, y] = A(P.sink); callout(c, t, M.esf + 0.6, M.espera - 0.1, x, y, 150, 560, 'ÁGUA E SABÃO', 'tiram a poeira da pele'); }
    { const [x, y] = A(P.bottle); callout(c, t, M.leite + 0.2, M.tir - 0.05, x, y, 130, 560, 'IODO-131', 'no leite e na comida aberta'); }
    { const [x, y] = A(P.thy); callout(c, t, M.tir + 0.25, M.L12 - 0.1, x, y, 140, 520, 'TIREOIDE', 'acumula o iodo'); }
    { const [x, y] = A(P.horn, 80, 640, 300, 1000); callout(c, t, M.alto + 0.3, M.tres - 0.05, x, y, 140, 640, 'ALTO-FALANTE', 'ordem de evacuação'); }
    flash(c, t, M.crash + 0.1, 0.2, '255,255,255', 0.5); flash(c, t, M.expl + 0.05, 0.35, '255,250,235', 0.95); flash(c, t, M.blue, 0.3, '170,230,255', 0.6);
    flash(c, t, M.L13, 0.18, '255,255,255', 0.6); flash(c, t, M.L14, 0.15, '255,255,255', 0.6);
  } };
window.DURATION = DUR; window.renderAt = renderAt;
window.ready = document.fonts.load('800 50px RC').then(() => document.fonts.load('700 50px RC')).then(() => true);
if (!location.search.includes('render')) { let s0 = null; const loop = (ts) => { if (s0 === null) s0 = ts; renderAt(((ts - s0) / 1000) % DUR); requestAnimationFrame(loop); }; window.ready.then(() => requestAnimationFrame(loop)); }
