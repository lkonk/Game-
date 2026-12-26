// entities-escultor.js — barro: corpos feitos de volumes que se fundem uns nos outros, cobertos por uma pele única que dobra com as juntas.
import * as T from 'three';
import { molda } from './entities-molde.js';

const { min, max, hypot } = Math, cor = new T.Color(), M = new T.Matrix4(), M2 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), W = new T.Vector3(), CIMA = new T.Vector3(0, 1, 0), UM = new T.Vector3(1, 1, 1);
/** Matérias: o shader das figuras dá a cada uma a sua trama. */
export const PELE = 0, PANO = 1, COURO = 2, METAL = 3, PELO = 4;

/** Junta volumes em coordenadas da junta a que pertencem. `J` dá a matriz de cada junta na pose de molde. */
export class Barro {
  constructor(J, ordem) { this.J = J; this.ordem = ordem; this.l = []; }
  #poe(j, m, tipo, a, b, c, L, raio, meio, cr, o) {
    const mundo = M2.multiplyMatrices(this.J[j], m), inv = mundo.clone().invert().elements, e = o.e ?? [1, 1, 1]; cor.set(cr); V.fromArray(meio).applyMatrix4(mundo);
    this.l.push({ j: this.ordem.indexOf(j), I: Float64Array.of(inv[0], inv[4], inv[8], inv[12], inv[1], inv[5], inv[9], inv[13], inv[2], inv[6], inv[10], inv[14]), tipo, a, b, c, L, ez: 1 / e[2], ex: 1 / e[0], fe: min(1, e[0], e[2]), cx: V.x, cy: V.y, cz: V.z, R: raio * max(e[0], 1, e[2]) + (o.dobra ?? 0), k: o.k ?? 0.03, tira: !!o.tira, r: cor.r, g: cor.g, bl: cor.b, m: o.m ?? PELE, dobra: o.dobra ?? 0, g2: o.g ?? (j === 'cab' ? 'cab' : 'corpo'), fundo: o.fundo ?? 0 }); return this;
  }
  /** Tronco de cone de pontas redondas entre dois pontos. `e` achata-o nos eixos da secção (x, -, z). */
  cone(j, a, b, ra, rb, c, o = {}) { V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = max(1e-4, V.length()); Q.setFromUnitVectors(CIMA, V.multiplyScalar(1 / L)); return this.#poe(j, M.compose(W.fromArray(a), Q, UM), 0, ra, rb, 0, L, L / 2 + max(ra, rb), [0, L / 2, 0], c, o); }
  ovo(j, p, r, c, o = {}) { M.makeRotationFromEuler(new T.Euler(...(o.gira ?? [0, 0, 0]))).setPosition(...p); return this.#poe(j, M, 1, r[0], r[1], r[2], 0, max(...r), [0, 0, 0], c, o); }
  /** Caixa de cantos redondos; `r` são as meias medidas. */
  bloco(j, p, r, c, o = {}) { M.makeRotationFromEuler(new T.Euler(...(o.gira ?? [0, 0, 0]))).setPosition(...p); return this.#poe(j, M, 2, r[0], r[1], r[2], o.canto ?? 0.012, hypot(...r), [0, 0, 0], c, o); }
}

// ---------- Oficina: um ou dois ajudantes à parte; onde não os deixam nascer, o fio principal molda às fatias ----------
const AJUDA = [], FILA = [], PARTE = new Map(), agora = () => performance.now(); let conta = 0, modo = 'espera', atual = null, avisos = [];
const acaba = (p, v) => { PARTE.delete(p.n); veste(p, v); if (!FILA.length && !PARTE.size && !atual) { for (const f of avisos) f(); avisos = []; } };
const desiste = () => { if (modo === 'fatias') return; modo = 'fatias'; for (const a of AJUDA) a.terminate(); AJUDA.length = 0; FILA.unshift(...PARTE.values()); PARTE.clear(); };
const reparte = () => { for (const a of AJUDA) while (a.livre > 0 && FILA.length) { const p = FILA.shift(); a.livre--; PARTE.set(p.n, p); a.postMessage([p.n, p.t]); } };
try {
  const nas = navigator.hardwareConcurrency > 4 ? 2 : 1; for (let i = 0; i < nas; i++) { const a = new Worker(new URL('./entities-molde.js', import.meta.url), { type: 'module' }); a.livre = 0; AJUDA.push(a); a.onerror = (e) => { e.preventDefault?.(); desiste(); };
    a.onmessage = ({ data: [n, v] }) => { if (n === 'pronto') { if (modo === 'espera') modo = 'ajuda'; a.livre = 2; reparte(); return; } a.livre++; const p = PARTE.get(n); reparte(); if (!p) return; if (v) acaba(p, v); else { PARTE.delete(n); FILA.unshift(p); desiste(); } }; }
  setTimeout(() => modo === 'espera' && desiste(), 2500);
} catch { desiste(); }
const LEVES = [0.02, 0.042, 0.085], DISTA = [7, 15, 34];
const CORPOS = new Set(), anda3 = T.Object3D.prototype.updateMatrixWorld;
/** Inscreve um corpo: `no` é o grupo que se move, `m` a pele, `h` a altura. Escondido, deixa de custar matrizes. */
export function inscreve(no, m, h) { CORPOS.add({ no, m, cheia: m.geometry, k: Math.max(0.8, h / 1.8), n: 0 }); no.updateMatrixWorld = function (f) { if (this.visible) anda3.call(this, f); }; }
/** Dá a cada corpo a pele que a distância à câmara pede. Fica um metro de folga para não piscar entre duas. */
export function afina(olho, k = 1) { for (const c of CORPOS) { if (!c.no.visible) continue; if (c.cheia.userData.morta) { CORPOS.delete(c); continue; } const d = c.no.position.distanceTo(olho) / (c.k * k); let n = 0; while (n < 3 && d > DISTA[n] + (n < c.n ? -1 : 1)) n++; if (n !== c.n) { c.n = n; c.m.geometry = n ? c.cheia.userData.leve[n - 1] : c.cheia; } } }
/** Trabalha até `ms` no que falta moldar, quando não há ajudantes. Chama-se uma vez por quadro. */
export function amassa(ms = 3) { if (modo !== 'fatias') return; const fim = agora() + ms; while ((atual || FILA.length) && agora() < fim) { atual ??= ((p) => ({ p, g: molda(p.t) }))(FILA.shift()); const r = atual.g.next(); if (r.done) { const { p } = atual; atual = null; acaba(p, r.value); } } }
/** Cumpre-se quando tudo o que se pediu até agora tem corpo. `passo(feitos, total)` conta o caminho. */
export function secou(passo) { const total = FILA.length + PARTE.size + !!atual; if (!total) return Promise.resolve(); return new Promise((ok) => { avisos.push(ok); const anda = () => { const f = FILA.length + PARTE.size + !!atual; passo?.(total - f, total); if (!f) return; amassa(24); setTimeout(anda, 0); }; anda(); }); }
/** Põe os vetores acabados na geometria que já andava pela cena, e solta-os da memória quando chegam à placa. */
function veste({ g }, v) {
  if (g.userData.morta) return; const solta = function () { this.array = null; }, A = (n, a, k, norma) => { const q = new T.BufferAttribute(a, k, norma); q.onUpload(solta); g.setAttribute(n, q); return q; };
  A('position', v.P, 3); A('normal', v.N, 4, true); g.setAttribute('color', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(v.C, 4).onUpload(solta), 3, 0, true)); A('mt', v.M, 4, true); A('skinIndex', v.J, 4); A('skinWeight', v.W, 4, true); const I = new T.BufferAttribute(v.X, 1); g.setIndex(I); v.L.forEach((x, i) => { const l = g.userData.leve[i]; for (const n in g.attributes) l.setAttribute(n, g.attributes[n]); l.setIndex(new T.BufferAttribute(x, 1).onUpload(solta)); }); I.onUpload(solta); g.userData.pronta = true;
}
/** Junta o barro e as peças rijas num só desenho com pele. `pecas` são [junta, geometrias, matéria, peso?]; `peso(x,y,z)` devolve [[junta, valor]…] para panos que seguem mais de uma junta. A geometria volta logo, vazia, e enche-se quando o molde seca. */
export function esculpe(barro, pecas, { fino = 1, urge = false } = {}) {
  const H = {}; for (const p of barro.l) H[p.g2] ??= ({ corpo: 0.0215, cab: 0.0112, mao: 0.0105 }[p.g2] ?? 0.016) * fino;
  const l = [], nm = new T.Matrix3(); for (const [j, L, m = -1, peso] of pecas) { const J = barro.J[j]; nm.getNormalMatrix(J); for (const g of L) { const a = g.attributes, n = a.position.count, q = { j: barro.ordem.indexOf(j), m, J: [...J.elements], N: M.copy(J).invert().toArray(), nm: [...nm.elements], p: Float32Array.from(a.position.array), n: Float32Array.from(a.normal.array), c: Float32Array.from(a.color.array), x: g.index ? Uint32Array.from(g.index.array) : null, ade: g.userData.ade ?? null };
    if (peso) { q.pj = new Uint8Array(n * 4); q.pw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const w = peso(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); if (!w) { q.pj[i * 4] = q.j; q.pw[i * 4] = 1; continue; } const t = w.reduce((s, k) => s + k[1], 0) || 1; w.slice(0, 4).forEach((k, e) => { q.pj[i * 4 + e] = barro.ordem.indexOf(k[0]); q.pw[i * 4 + e] = k[1] / t; }); } } l.push(q); } }
  const g = new T.BufferGeometry(); const U = g.userData, todas = [g, ...(U.leve = LEVES.map(() => new T.BufferGeometry()))]; for (const x of todas) { x.userData = U; x.addEventListener('dispose', () => { if (U.fica || U.morta) return; U.morta = true; for (const y of todas) y.dispose(); }); } const p = { n: ++conta, g, t: { l: barro.l, H, pecas: l, longe: LEVES } }; if (urge) FILA.unshift(p); else FILA.push(p); reparte(); return g;
}
