// Runtime compartilhado dos 5 atos do Chernobyl (56 s). Cada ato constrói só os cenários e o elenco que usa.
// Lê tudo de window.STYLE_LOCK (altura, luz, bloom, FOV, legenda, margens e transições), que cada arquivo de ato declara igual.
import { THREE, scene, camera, renderer, composer, bokeh, bloom, grade, V, ease, lerpV, drawPerson, face, people, glowTex, plane, M } from '../hib2/lib.js';
import { buildTown } from '../curto-05v6/sets1.js';
import * as SET from './sets.js';
import { cast } from './chars.js';
const LOCK = window.STYLE_LOCK, TR = LOCK.TRANS;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- trava de luz pontual: decay 0 e intensidade final <= LOCK.LIGHT.pointMax ---------- */
function lockLight(l, k) { if (l.userData.locked) return; l.userData.locked = true; let raw = l.intensity; l.decay = 0;
  Object.defineProperty(l, 'intensity', { configurable: true, get() { return Math.min(LOCK.LIGHT.pointMax, Math.max(0, raw * k)); }, set(v) { raw = v; } }); }
function lockAll(root) { root.traverse(o => { if (!(o.isPointLight || o.isSpotLight) || o.userData.locked) return;
  // luzes já escritas na escala nova (decay 0) ficam como estão; as do cenário antigo da cidade são convertidas
  const k = o.decay === 0 ? 1 : o.distance === 260 ? 1.6 / 6000 : o.distance === 14 ? 1 / 18 : 0.1; lockLight(o, k); }); }

/* ---------- luz por ambiente (fog sempre na cor do céu; bloom travado no LOCK) ---------- */
const P = LOCK.PALETTE;
const L = {
  porao: { env: 0.10, bg: P.porao, fog: [P.porao, 5, 26], exp: 1.5, bloom: [0.45, 0.88], warm: 0.5 },
  night: { env: 0.05, bg: P.noite, fog: [P.noite, 40, 230], exp: 1.15, bloom: [0.5, 0.86], warm: 0.8 },
  roof: { env: 0.12, bg: P.telhado, fog: [P.telhado, 30, 260], exp: 1.3, bloom: [0.55, 0.86], warm: 1 },
  corte: { env: 0.18, bg: P.corte, exp: 1.1, bloom: [0.6, 0.85], warm: 1 },
  office: { env: 0.07, bg: P.escritorio, exp: 1.3, bloom: [0.4, 0.88], warm: 0.7 },
  locker: { env: 0.06, bg: P.vestiario, exp: 0.95, bloom: [0.4, 0.88], warm: 0.6 },
  dawn: { env: 0.2, bg: P.amanhecer, fog: [P.amanhecer, 30, 160], exp: 1.0, bloom: [0.4, 0.88], warm: 0.5 },
  gold: { env: 0.3, bg: P.dourado, fog: [P.dourado, 30, 170], exp: 1.05, bloom: [0.5, 0.86], warm: 1 },
};

/* ---------- cenários sob demanda ---------- */
const builders = {
  porao: () => SET.buildBasement(), office: () => SET.buildOffice(), locker: () => SET.buildLocker(), corte: () => SET.buildSection(), roof: () => SET.buildRoof(),
  town: () => { const t = buildTown(); plane(t.g, 2400, 2400, M({ color: '#4a4c44', roughness: 1 }), 0, -0.03, 0, -Math.PI / 2); // chão até o horizonte
    t.drain = SET.buildDrain(t.g); t.plaque = SET.buildPlaque(t.g, 4.75, 7.3, 0); return t; },
};

/* ---------- ajudantes para os planos ---------- */
const place = (p, x, y, z, Pp = {}) => { p.m.position.set(x, y, z); p.m.visible = true; p.P = Pp; };
const aim = (x, z, tx, tz) => Math.atan2(tx - x, tz - z); // rotation.y = atan2(dx, dz): tronco alinhado ao vetor
const kk = (t, a, b) => ease((t - a) / (b - a));
const shake = (t, t0, amp, dec = 3) => { const e = t - t0; if (e < 0) return V(0, 0, 0); const s = Math.exp(-e * dec) * amp; return V(Math.sin(t * 47) * s, Math.cos(t * 39) * s, Math.sin(t * 31) * s * 0.5); };
const blinkAt = (t, b) => Math.max(0, 1 - Math.abs(t - b) / 0.08);
const walkP = (t, sp = 5, amp = 0.7) => window.walkP(t, sp, amp);
const torches = (ps, ks = [1, 1, 1], dir = null) => ps.map(({ x, z }, i) => ({ on: ks[i] > 0, k: ks[i], p: V(x + 0.2, 1.18, z - 0.25), d: dir ? dir(i, x, z) : V(0, -0.08, -1) }));
// Linha do tempo sincronizada com a voz real (ElevenLabs, 41 s): [tempo do roteiro de 56 s, tempo final]. Cada cena é encurtada, a animação em si não muda.
export const WARP = [[0, 0], [2.5, 3.0], [5, 5.1], [8.4, 8.5], [11.6, 10.7], [15, 12.2], [18, 13.5], [21.5, 16.5], [25.5, 19.9], [28, 21.0], [32, 23.2], [36, 26.6], [39.7, 29.3], [43, 32.0], [46, 34.2], [49, 36.3], [52.6, 38.8], [56, 42.0]];
export const H = { V, lerpV, ease, kk, place, aim, shake, blinkAt, walkP, torches, clamp, PI: Math.PI };

/* ---------- ato ---------- */
export function act(cfg) {
  const { n, a, b, legends, shots } = cfg, S = {};
  for (const k of cfg.sets) { S[k] = builders[k](); S[k].g.visible = false; lockAll(S[k].g); }
  const K = { trio: cast.trio(), fire: cfg.cast.includes('fire') ? cast.fire() : [], sci: cfg.cast.includes('sci') ? cast.sci() : [] };
  let boom = null; if (cfg.boom) { boom = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff9a50', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); boom.visible = false; scene.add(boom); }
  const ctx2 = { S, K, ...H }; window.__S = S; window.__K = K;
  let HOLD = false, T = a;
  function renderGlobal(t, hold = false) {
    HOLD = hold; T = t;
    const sh = shots.find(s => t >= s[0] && t < s[1]) || shots[shots.length - 1], k = clamp((t - sh[0]) / (sh[1] - sh[0]));
    for (const p of people) p.m.visible = false; if (boom) boom.visible = false;
    const C = sh[4](t, k, ctx2), set = C.set || sh[2], lg = L[C.light || sh[3]];
    for (const nm in S) S[nm].g.visible = nm === set; if (S.town) { S.town.drain.g.visible = !!C.drain; S.town.plaque.visible = set === 'town'; }
    scene.background = new THREE.Color(lg.bg); scene.environmentIntensity = lg.env; scene.fog = lg.fog ? new THREE.Fog(...lg.fog) : null;
    renderer.toneMappingExposure = lg.exp; bloom.strength = Math.min(LOCK.BLOOM.strengthMax, lg.bloom[0]); bloom.threshold = Math.max(LOCK.BLOOM.thresholdMin, lg.bloom[1]); bloom.radius = LOCK.BLOOM.radius; grade.uniforms.warm.value = lg.warm;
    const st = S[set]; if (set === 'town') { st.update(t, { night: !!C.night }); if (C.drain) st.drain.update(t); } else st.update(t, C.o || {});
    if (boom && C.boom != null) { const e = C.boom, al = Math.max(0, 1 - e / 1.8); boom.visible = al > 0; boom.position.set(30, 38, -150); boom.scale.setScalar(30 + 170 * Math.min(1, e / 0.7)); boom.material.opacity = 0.6 * al; }
    // zoom das transições: zoom-in rápido no impacto (5,0) e zoom punch 112% → 100% (32,0)
    let zf = 1; if (!hold) { const e1 = t - TR.zoomIn[0], e2 = t - TR.punch[0]; if (e1 >= 0 && e1 < TR.zoomIn[1]) zf = TR.zoomIn[2] + (1 - TR.zoomIn[2]) * ease(e1 / TR.zoomIn[1]); if (e2 >= 0 && e2 < TR.punch[1]) zf = TR.punch[2] - (TR.punch[2] - 1) * ease(e2 / TR.punch[1]); }
    const fov = C.fov ?? LOCK.FOV.base; camera.fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) / zf) * 180 / Math.PI;
    camera.position.copy(C.pos); camera.lookAt(C.look); camera.near = 0.05; camera.far = 2600; camera.updateProjectionMatrix(); camera.rotateZ(C.roll || 0); camera.updateMatrixWorld();
    const fp = C.focus, focus = typeof fp === 'number' ? fp : camera.position.distanceTo(fp);
    bokeh.uniforms.nearClip.value = 0.05; bokeh.uniforms.farClip.value = 2600; bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = C.ap ?? 0.003;
    grade.uniforms.t.value = t; grade.uniforms.vig.value = 0.45;
    // dip to black (46,0) e dessaturação total para P&B nos 2 s finais; nenhum outro corte tem transição
    const dd = Math.abs(t - TR.dip[0]); grade.uniforms.dip.value = !hold && dd < TR.dip[1] / 2 ? 1 - dd / (TR.dip[1] / 2) : 0;
    const bwk = clamp((t - TR.bw[0]) / (TR.bw[1] - TR.bw[0])); grade.uniforms.bw.value = ease(bwk); grade.uniforms.bwAll.value = 1;
    for (const p of people) if (p.m.visible) { face(p); drawPerson(p, t); }
    // lanternas de capacete: a lente acende conforme C.lamps e, no porão, o holofote sai da lente na direção da cabeça (ou de C.aim[i])
    const lk = C.lamps || [0, 0, 0]; K.trio.forEach((p, i) => { const k = p.m.visible ? lk[i] : 0; p.lamp.set(k); if (set !== 'porao') return;
      if (!p.m.visible || k <= 0) { st.setTorch(i, false); return; } p.m.updateMatrixWorld(true); const pos = p.lamp.g.getWorldPosition(new THREE.Vector3()), dir = C.aim && C.aim[i] ? C.aim[i].clone().normalize() : p.lamp.g.getWorldDirection(new THREE.Vector3()).add(V(0, -0.18, 0)).normalize();
      st.setTorch(i, true, pos.add(dir.clone().multiplyScalar(0.08)), dir, k); });
    if (set === 'porao' && C.pov) st.setTorch(0, true, C.pov.p, C.pov.d, C.pov.k ?? 1);
    composer.render(); window.draw(t);
  }
  /* legenda: 1 a 3 palavras, uma por vez, centro da zona segura; flash de impacto de 0,18 s */
  const LG = LOCK.LEGEND;
  window.SCENE = { DUR: b - a, M: {}, CAPS: [], draw() {}, nocap: () => true,
    overlay() { const c = ctx, t = T;
      for (const [la, lb, s, col] of legends) { if (t < la || t > lb) continue; const q = Math.min(eob((t - la) / LG.pop), clamp((lb - t) / LG.out));
        c.save(); c.globalAlpha = clamp(q * 1.4); c.translate(LG.x, LG.y); c.scale(0.7 + 0.3 * q, 0.7 + 0.3 * q); fitT(c, s, 0, 0, LG.size, t >= TR.bw[0] + 0.6 ? LOCK.PALETTE.W : (LOCK.PALETTE[col] || col), LG.maxW); c.restore(); }
      const e = t - TR.flash[0]; if (!HOLD && e > 0 && e < TR.flash[1]) { c.save(); c.fillStyle = `rgba(255,248,230,${TR.flash[2] * (1 - e / TR.flash[1])})`; c.fillRect(0, 0, LOCK.W, LOCK.H); c.restore(); } } };
  // linha do tempo do arquivo: 0,5 s de respiro (primeiro quadro parado) + ato + 0,5 s com o último quadro preso
  const M0 = LOCK.MARGIN, last0 = b - 1 / LOCK.FPS;
  const fwd = (t) => { const A = WARP; if (t <= A[0][0]) return A[0][1]; for (let i = 1; i < A.length; i++) if (t <= A[i][0]) return A[i - 1][1] + (t - A[i - 1][0]) / (A[i][0] - A[i - 1][0]) * (A[i][1] - A[i - 1][1]); return A[A.length - 1][1]; };
  const inv = (u) => { const A = WARP; for (let i = 1; i < A.length; i++) if (u <= A[i][1]) return A[i - 1][0] + (u - A[i - 1][1]) / (A[i][1] - A[i - 1][1]) * (A[i][0] - A[i - 1][0]); return A[A.length - 1][0]; };
  const na = fwd(a), nb = fwd(b), D = (nb - na) + 2 * M0, lastN = inv(nb - 1 / LOCK.FPS);
  window.ACT = { n, a, b, margin: M0, na, nb }; window.DURATION = D; window.renderGlobal = renderGlobal;
  window.renderAt = (tau) => { const un = na + tau - M0; if (un < na) renderGlobal(a, true); else if (un > nb - 1 / LOCK.FPS + 1e-6) renderGlobal(lastN, true); else renderGlobal(inv(un), false); };
  window.ready = document.fonts.load("800 50px RC").then(() => true);
  if (!location.search.includes('render')) { let s0 = null; const loop = (ts) => { if (s0 === null) s0 = ts; window.renderAt(((ts - s0) / 1000) % D); requestAnimationFrame(loop); }; window.ready.then(() => requestAnimationFrame(loop)); }
}
