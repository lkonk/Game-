// entities.js — figuras articuladas feitas em código, as bestas do paul, as caravanas e a gente da Portagem.
import * as T from 'three';
import { N, FOGOS, prende, longe, sorte, vira, escolhe } from './core.js';
import { alt, RUAS, aEstrada } from './core-mapa.js';
import { pinta, macio, molda, materia, caixa, tubo, funde, ABRIGO } from './world.js';

const CM = N.calcada.meia, JUNTAS = ['q', 'tr', 'cab', 'bD', 'aD', 'bE', 'aE', 'pD', 'cD', 'pE', 'cE'];
const V2 = (l) => l.map(([x, y]) => new T.Vector2(x, y)), { abs, sin, cos, PI } = Math;
/** Peças macias. `torno` roda um perfil [raio, altura] de baixo para cima; `ovo` é uma esfera esticada. */
export const torno = (l, c, { n = 14, sz = 1, x = 0, y = 0, z = 0, f = 0.18, dobras = 0 } = {}) => { const g = new T.LatheGeometry(V2(l), dobras ? 30 : n); if (dobras) { const t = l[0][1], u = l.at(-1)[1]; molda(g, (v) => { const a = Math.atan2(v.x, v.z), k = 1 + sin(a * 9) * dobras * ((u - v.y) / (u - t)); v.x *= k; v.z *= k; }); } return macio(g.scale(1, 1, sz).translate(x, y, z), c, f); };
export const ovo = (rx, ry, rz, x, y, z, c, f = 0.18, n = 12) => macio(new T.SphereGeometry(1, n, Math.max(6, (n * 0.7) | 0)).scale(rx, ry, rz).translate(x, y, z), c, f);
const bola = (r, x, y, z, c, e = [1, 1, 1]) => ovo(r * e[0], r * e[1], r * e[2], x, y, z, c, 0.2, 10);
/** Membro com pontas redondas, do ombro (y=0) para baixo. */
const membro = (r1, r0, h, c, m = 0.12) => torno([[0.001, -h - r0 * 0.7], [r0 * 0.8, -h - r0 * 0.3], [r0, -h], [r0 + (r1 - r0) * 0.45 + m * r1, -h * 0.62], [r1 * (1 + m * 0.6), -h * 0.28], [r1, 0], [r1 * 0.75, r1 * 0.6], [0.001, r1 * 0.85]], c, { n: 10 });
let sombraMat = null, sombraGeo = null;

/** Cabeça modelada: crânio, maxilar, nariz, sobrolho, olhos, orelhas e boca. */
function cabeca(d, pele) {
  const l = [], larg = d.rosto ?? 1, pelo = d.pelo ?? 0x3b2a1d;
  l.push(macio(molda(new T.SphereGeometry(1, 18, 14), (v) => { const b = Math.max(0, -v.y); v.x *= 1 - 0.36 * b ** 1.3; if (v.z > 0) { v.z *= 1 - 0.1 * (1 - abs(v.x)); v.z += b * 0.16 * (1 - abs(v.x)); } else v.z *= 1.08; if (v.y < -0.75) v.y = -0.75 + (v.y + 0.75) * 0.4; }).scale(0.122 * larg, 0.155, 0.135).translate(0, 0.165, 0), pele, 0.12));
  l.push(ovo(0.0185, 0.042, 0.026, 0, 0.158, 0.132, pele, 0.05, 8), ovo(0.026, 0.017, 0.022, 0, 0.133, 0.136, pele, 0.1, 8)); for (const s of [-1, 1]) l.push(ovo(0.016, 0.036, 0.024, s * 0.121 * larg, 0.165, -0.005, pele, 0.3, 7), ovo(0.03, 0.02, 0.012, s * 0.06 * larg, 0.14, 0.098, pele, 0.05, 8));
  if (!d.olhos) for (const s of [-1, 1]) l.push(ovo(0.021, 0.0125, 0.012, s * 0.046, 0.184, 0.112, 0xe9e2d2, 0, 8), ovo(0.0105, 0.0115, 0.008, s * 0.045, 0.184, 0.1205, d.iris ?? 0x2b1d12, 0, 6), caixa(0.046, 0.011, 0.02, s * 0.047, 0.21, 0.118, pelo, s * (d.zanga ?? 0.12)));
  l.push(caixa(0.046, 0.008, 0.012, 0, 0.098, 0.119, 0x6b3226)); if (d.labios) l.push(ovo(0.024, 0.009, 0.01, 0, 0.093, 0.119, d.labios, 0, 8));
  if (d.barba) { const c = d.barba; l.push(macio(molda(new T.SphereGeometry(1, 16, 10), (v) => { if (v.y > 0.15) { v.y = 0.15 + (v.y - 0.15) * 0.35; if (v.z > 0.25) v.z *= 0.86; } if (v.y < -0.3) v.x *= 0.78; v.multiplyScalar(1 + 0.05 * sin(v.x * 17) * sin(v.y * 9)); }).scale(0.122 * larg, 0.12 * (d.barbaL ?? 1), 0.115).translate(0, 0.075 - 0.05 * ((d.barbaL ?? 1) - 1), 0.03), c, 0.3)); for (const s of [-1, 1]) l.push(macio(new T.CapsuleGeometry(0.013, 0.045, 3, 7).rotateZ(PI / 2 + s * 0.4).translate(s * 0.034, 0.113, 0.13), c, 0)); }
  if (d.cabelo) { const [t, c] = d.cabelo, topo = (y, r = 1) => macio(molda(new T.SphereGeometry(1, 16, 10), (v) => { if (v.z > 0.35 && v.y < 0.55) v.z = 0.35; if (v.y < -0.45) v.y = -0.45; v.multiplyScalar(1 + 0.035 * sin(v.x * 21 + v.z * 9)); }).scale(0.134 * r * larg, 0.15, 0.147 * r).translate(0, y, -0.012), c, 0.35);
    if (t !== 'calvo') l.push(topo(0.19)); if (t === 'calvo' || t === 'tonsura') l.push(macio(new T.TorusGeometry(0.118, 0.028, 7, 16, 4).rotateX(PI / 2).rotateY(-2.55).scale(larg, 1.5, 1.05).translate(0, 0.17, -0.012), c, 0.2)); if (t === 'longo') l.push(ovo(0.135, 0.2, 0.07, 0, 0.06, -0.105, c, 0.3)); if (t === 'tranca') for (let i = 0; i < 6; i++) l.push(ovo(0.04 - i * 0.003, 0.05, 0.036, 0.1 - i * 0.004, 0.06 - i * 0.068, -0.06 + i * 0.026, i === 5 ? 0x9c3a2c : c, 0.35, 8)); }
  return l;
}
/** Chapéus, já no referencial da cabeça. */
const CHAPEU = {
  elmo: (c) => [torno([[0.255, 0.205], [0.262, 0.212], [0.17, 0.252], [0.158, 0.262], [0.156, 0.3], [0.13, 0.36], [0.075, 0.402], [0.001, 0.415]], c, { n: 20, f: 0.3 }), torno([[0.16, 0.262], [0.166, 0.268], [0.16, 0.276]], 0x5c4a2e, { n: 20 }), caixa(0.022, 0.02, 0.27, 0, 0.405, 0, c), tubo(0.012, 0.012, 0.2, -0.108, 0.1, 0.03, 0x3a2a1c, 5), tubo(0.012, 0.012, 0.2, 0.108, 0.1, 0.03, 0x3a2a1c, 5)],
  capuz: (c) => [macio(molda(new T.SphereGeometry(0.19, 18, 12, PI / 2 + 0.75, 2 * PI - 1.5), (v) => { if (v.z < -0.05 && v.y > 0) { v.z -= v.y * 0.5; } }).translate(0, 0.17, -0.01), c, 0.35), macio(new T.TorusGeometry(0.135, 0.028, 7, 18).scale(0.95, 1.25, 1).translate(0, 0.17, 0.1), c, 0.2), torno([[0.29, -0.13], [0.25, -0.05], [0.17, 0.02], [0.13, 0.06]], c, { n: 18, sz: 0.85, f: 0.35 })],
  palha: (c) => [torno([[0.36, 0.215], [0.365, 0.222], [0.19, 0.275], [0.15, 0.36], [0.06, 0.4], [0.001, 0.402]], c, { n: 20, f: 0.35 }), torno([[0.192, 0.276], [0.185, 0.3]], 0x6b3a2a, { n: 20 })],
  touca: (c) => [macio(molda(new T.SphereGeometry(0.168, 16, 10), (v) => { if (v.z > 0.05 && v.y < 0.09) v.z = 0.05; if (v.y < -0.09) { v.y = -0.09 - (v.y + 0.09) * -0.6; } }).translate(0, 0.185, -0.015), c, 0.3)],
  barrete: (c) => [torno([[0.15, 0.24], [0.165, 0.26], [0.155, 0.29], [0.19, 0.33], [0.17, 0.37], [0.06, 0.39], [0.001, 0.385]], c, { n: 16, f: 0.35, z: -0.01 })],
  cabelo: (c) => [macio(molda(new T.SphereGeometry(0.163, 14, 10), (v) => { if (v.z > 0.06 && v.y < 0.08) v.z = 0.06; if (v.y < -0.08) v.y = -0.08; }).translate(0, 0.18, -0.01), c, 0.35)],
  pena: (c) => [torno([[0.15, 0.235], [0.17, 0.25], [0.165, 0.275], [0.14, 0.34], [0.07, 0.385], [0.001, 0.39]], c, { n: 16, f: 0.35 }), macio(new T.ConeGeometry(0.17, 0.2, 12, 1, true).scale(1, 1, 0.5).rotateX(PI / 2 + 0.06).translate(0, 0.25, 0.14), c, 0.2), macio(molda(new T.SphereGeometry(1, 8, 8), (v) => { v.x *= 1 - v.y * 0.4; }).scale(0.028, 0.17, 0.006).rotateX(-0.9).rotateZ(-0.35).translate(0.15, 0.36, -0.1), 0xd8d2bd, 0.6)],
  bacinete: (c) => [macio(molda(new T.SphereGeometry(0.172, 20, 14), (v) => { if (v.y > 0) { v.y *= 1.55; v.z -= v.y * 0.12; } else if (v.y < -0.12) v.y = -0.12; if (v.z > 0.05 && v.y < 0.085) v.y = 0.085; }).translate(0, 0.17, -0.008), c, 0.35), torno([[0.235, -0.09], [0.2, -0.03], [0.165, 0.03], [0.158, 0.075]], 0x70797a, { n: 18, sz: 0.85, z: -0.02, f: 0.45 }), ...[-1, 1].map((s) => ovo(0.026, 0.026, 0.014, s * 0.165, 0.2, 0.03, 0x8a6a35, 0, 7))],
  celada: (c) => [macio(molda(new T.SphereGeometry(0.178, 20, 14), (v) => { if (v.z < -0.04 && v.y < 0.02) { v.z -= (0.02 - v.y) * 0.9; v.y = Math.max(v.y, -0.1); } if (v.z > 0.03 && v.y < 0.055) v.y = 0.055; if (v.y < -0.1) v.y = -0.1; v.y *= 1.12; }).translate(0, 0.18, -0.01), c, 0.35), caixa(0.02, 0.03, 0.3, 0, 0.375, -0.02, c), caixa(0.24, 0.016, 0.02, 0, 0.245, 0.155, 0x20262a)],
  coroa: (c) => [torno([[0.152, 0.215], [0.163, 0.222], [0.16, 0.275], [0.15, 0.275]], c, { n: 22, f: 0.1 }), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 2 * PI; return macio(new T.ConeGeometry(0.022, i % 3 ? 0.075 : 0.14, 5).translate(sin(a) * 0.155, 0.275 + (i % 3 ? 0.035 : 0.065), cos(a) * 0.155), c, 0.1); }), ...[0, 3, 6].map((i) => ovo(0.018, 0.024, 0.012, sin((i / 9) * 2 * PI) * 0.165, 0.248, cos((i / 9) * 2 * PI) * 0.165, 0x8fdcff, 0, 7))],
  chifres: (c) => [torno([[0.166, 0.225], [0.172, 0.235], [0.158, 0.3], [0.12, 0.37], [0.06, 0.4], [0.001, 0.405]], c, { n: 20, f: 0.35 }), caixa(0.028, 0.15, 0.02, 0, 0.19, 0.165, c), ...[-1, 1].flatMap((s) => [[0.045, 0.036, 0.13, 0.19, 0.29, 1.15], [0.036, 0.024, 0.13, 0.28, 0.37, 0.6], [0.024, 0.004, 0.14, 0.325, 0.48, 0.12]].map(([a, b, h, x, y, z]) => macio(new T.CylinderGeometry(b, a, h, 8).rotateZ(-s * z).translate(s * x, y, 0), 0xb9b098, 0.3)))],
};
/** Chapéu solto, para as miniaturas. */
export const chapeu = (t, c) => CHAPEU[t](c);

/** Corpo articulado com 11 juntas. As poses são alvos; as juntas perseguem-nos, por isso tudo se mistura sem clipes. */
export class Figura {
  constructor(d) {
    const e = d.h / 1.8, mg = d.magro ?? 1; this.no = new T.Group(); this.corpo = new T.Group(); this.corpo.scale.set(e * (d.largo ?? 1), e, e * (d.largo ?? 1)); this.no.add(this.corpo);
    this.mat = materia({ figura: true }); this.j = {}; this.alvo = {}; this.fase = Math.random() * 6; this.brilho = 0; this.capaV = 0;
    const pele = d.pele ?? 0xc99a76, r = d.roupa, r2 = d.roupa2 ?? 0x3d3329, junta = (n, pai, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); pai.add(g); this.j[n] = g; this.alvo[n] = [0, 0, 0]; return g; };
    const malha = (pai, l) => { const m = new T.Mesh(funde(l), this.mat); m.castShadow = !!d.sombra; m.receiveShadow = false; pai.add(m); return m; };
    const q = junta('q', this.corpo, 0, 0.92, 0), tr = junta('tr', q, 0, 0.03, 0), cab = junta('cab', tr, 0, 0.56, 0);
    const ba = d.barriga ?? 0.19, om = d.ombros ?? 1, anca = [torno([[0.001, -0.12], [0.12, -0.11], [0.175, -0.03], [ba * 0.97, 0.06], [ba * 0.9, 0.1]], r2, { sz: 0.78 })];
    if (d.saia) { const g = d.saia > 0.7 ? 0.34 : 0.28; anca.push(torno([[g * 0.97, -d.saia + 0.06], [g, -d.saia + 0.07], [g * 0.86, -d.saia * 0.55], [ba * 1.05, 0.02], [ba * 0.98, 0.08]], r, { sz: 0.84, dobras: 0.09, f: 0.38 })); if (d.barra) anca.push(torno([[g * 1.015, -d.saia + 0.065], [g * 1.0, -d.saia + 0.12]], d.barra, { sz: 0.84, dobras: 0.09 })); } if (d.anca) anca.push(...d.anca()); malha(q, anca);
    const t = [torno([[ba * 0.93, 0], [ba * 0.97, 0.06], [Math.max(ba * 0.96, 0.18), 0.16], [0.212 * om, 0.3], [0.217 * om, 0.37], [0.185 * om, 0.45], [0.1, 0.5], [0.07, 0.52]], r, { sz: 0.72, n: 18, f: 0.25 }), torno([[0.068, 0.46], [0.056, 0.54], [0.058, 0.6]], pele, { n: 10 }), torno([[0.1, 0.475], [0.105, 0.5], [0.075, 0.53]], d.gola ?? r2, { sz: 0.85 }), torno([[ba * 1.03, 0.015], [ba * 1.06, 0.03], [ba * 1.06, 0.065], [ba * 1.03, 0.08]], 0x33241a, { sz: 0.76, n: 18 }), caixa(0.062, 0.062, 0.02, 0, 0.047, ba * 0.8, 0xb89a55), ovo(0.045, 0.055, 0.035, ba * 0.8, -0.01, ba * 0.45, 0x553a25)];
    for (const s of [-1, 1]) { t.push(ovo(0.082 * mg, 0.08, 0.085 * mg, s * 0.2 * om, 0.42, 0, r)); if (d.ombro) t.push(torno([[0.118, -0.05], [0.122, -0.04], [0.105, 0.02], [0.06, 0.065], [0.001, 0.08]], d.ombro, { x: s * 0.232 * om, y: 0.42, n: 12, f: 0.4 }), torno([[0.112, -0.1], [0.116, -0.09], [0.11, -0.04]], d.ombro, { x: s * 0.245 * om, y: 0.42, n: 12, f: 0.4 })); } if (d.tronco) t.push(...d.tronco()); malha(tr, t);
    const c = cabeca(d, pele); if (d.chapeu) c.push(...CHAPEU[d.chapeu[0]](d.chapeu[1])); if (d.cabeca) c.push(...d.cabeca()); malha(cab, c);
    if (d.olhos) { const m = new T.Mesh(funde([-1, 1].map((s) => pinta(new T.SphereGeometry(0.02, 6, 5).translate(s * 0.047, 0.183, 0.118), d.olhos))), new T.MeshBasicMaterial({ vertexColors: true })); cab.add(m); }
    for (const [L, s] of [['D', -1], ['E', 1]]) {
      const b = junta(`b${L}`, tr, s * 0.25 * om, 0.42, 0), a = junta(`a${L}`, b, 0, -0.29, 0), p = junta(`p${L}`, q, s * 0.1, -0.02, 0), k = junta(`c${L}`, p, 0, -0.43, 0), pu = d.punho ?? d.manga ?? r, lu = d.luva ?? pele, bo = d.bota ?? 0x33271c;
      malha(b, [membro(0.07 * mg, 0.054 * mg, 0.28, d.manga ?? r)]);
      const mao = [membro(0.053 * mg, 0.036 * mg, 0.23, pu), torno([[0.041 * mg, -0.25], [0.05 * mg, -0.245], [0.055 * mg, -0.17], [0.049 * mg, -0.16]], d.manguito ?? pu, { n: 10 }), ovo(0.034, 0.052, 0.042, 0, -0.285, 0.004, lu, 0.2, 9)];
      if (d.garras) for (const i of [-1, 0, 1]) mao.push(macio(new T.ConeGeometry(0.012, 0.15, 5).rotateX(PI + 0.15).translate(i * 0.022, -0.385, 0.02), 0xcfd6bd)); else { for (const i of [-1.5, -0.5, 0.5, 1.5]) mao.push(macio(new T.CapsuleGeometry(0.0115, 0.035, 2, 6).rotateX(-0.5).translate(-s * 0.012, -0.32 + abs(i) * 0.004, i * 0.019 + 0.012), lu, 0.1)); mao.push(macio(new T.CapsuleGeometry(0.0125, 0.032, 2, 6).rotateX(-0.6).translate(-s * 0.022, -0.29, 0.046), lu, 0.1)); } malha(a, mao);
      malha(p, [membro(0.088 * mg, 0.062 * mg, 0.42, d.calca ?? r2, 0.06)]);
      malha(k, [membro(0.062 * mg, 0.042 * mg, 0.38, d.calca ?? r2), torno([[0.047, -0.4], [0.054 * mg, -0.34], [0.069 * mg, -0.2], [0.074 * mg, -0.1], [0.08 * mg, -0.095], [0.08 * mg, -0.055], [0.07 * mg, -0.05]], bo, { n: 12 }), macio(molda(new T.SphereGeometry(1, 12, 8), (v) => { if (v.y < -0.45) v.y = -0.45; if (v.z < 0) v.z *= 0.75; }).scale(0.054, 0.078, 0.145).translate(0, -0.428, 0.045), bo, 0.3), caixa(0.1, 0.022, 0.235, 0, -0.468, 0.055, 0x1d1510)]);
    }
    if (d.mao) { this.arma = new T.Group(); this.arma.position.set(0, -0.3, 0.01); this.j.aD.add(this.arma); malha(this.arma, d.mao()); }
    if (d.lanterna) { const g = new T.Group(); g.position.set(0, -0.33, 0.02); this.j.aE.add(g); g.rotation.x = 1.3; malha(g, [tubo(0.05, 0.06, 0.03, 0, -0.3, 0, 0x2f3434), tubo(0.02, 0.07, 0.06, 0, -0.1, 0, 0x2f3434)]); const v = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.16, 6).translate(0, -0.2, 0), new T.MeshBasicMaterial({ color: d.lanterna })), h = brilhoDe(d.lanterna, 1.3); h.position.y = -0.2; g.add(v, h); this.temLanterna = true; }
    if (d.capa) { this.capa = []; this.capaMat = materia({ figura: true, side: T.DoubleSide }); this.capaMat.userData.est = this.mat.userData.est; let pai = tr, y = 0.45, z = -0.13; for (let i = 0; i < 3; i++) { const g = new T.Group(); g.position.set(0, y, z); pai.add(g); const m = malha(g, [macio(molda(new T.CylinderGeometry(0.21 + i * 0.045, 0.255 + i * 0.045, 0.36, 24, 3, true, 1.7, 2.9), (v) => { const a = Math.atan2(v.x, v.z), k = 1 + sin(a * 11) * (0.03 + i * 0.022 + (0.18 - v.y) * 0.05); v.x *= k; v.z *= k; }).scale(1, 1, 0.42).translate(0, -0.17, 0.05), d.capa, 0.1 + i * 0.06)]); m.material = this.capaMat; this.capa.push(g); pai = g; y = -0.33; z = 0; } }
    if (!d.sombra) { sombraGeo ??= new T.CircleGeometry(0.4, 14).rotateX(-Math.PI / 2); sombraMat ??= new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }); this.mancha = new T.Mesh(sombraGeo, sombraMat); this.mancha.position.y = 0.045; this.mancha.scale.setScalar(e * (d.largo ?? 1)); this.no.add(this.mancha); }
    this.h = d.h; this.estilo = d.estilo ?? 'gente'; this.rumo = null; this.anda(0, 0); for (const n of JUNTAS) this.j[n].rotation.set(...this.alvo[n]);
  }
  põe(o) { for (const n in o) { const a = o[n], b = this.alvo[n]; for (let i = 0; i < 3; i++) b[i] = a[i] ?? 0; } }
  /** Marcha: amplitude e cadência seguem a velocidade real, para os pés não patinarem. */
  anda(dt, v) {
    const e = this.h / 1.8, vn = v / e, c = vn > 3.4, amp = prende(vn * 0.2, 0, c ? 0.95 : 0.62); this.fase += (dt * vn) / Math.max(0.35, amp * 0.9) * 0.9; const s = Math.sin(this.fase), co = Math.cos(this.fase), r = Math.sin(this.fase * 0 + performance.now() * 0.0016 + this.h * 9) * 0.03, dob = c ? 1.5 : 0.95;
    this.qy = 0.92 - amp * 0.07 + Math.abs(co) * amp * 0.06; const pern = { pD: [-s * amp], cD: [prende(co, 0, 1) * amp * dob + 0.06], pE: [s * amp], cE: [prende(-co, 0, 1) * amp * dob + 0.06], q: [0, s * amp * 0.12] };
    if (this.estilo === 'heroi') this.põe({ ...pern, tr: [0.05 + (c ? 0.2 : 0.02) + r * 0.5, -0.12 - s * amp * 0.12], cab: [-0.05, 0.12], bD: [-0.42 + s * amp * 0.25, 0, -0.16], aD: [-1.05, 0, 0], bE: [0.05 - s * amp * 0.8, 0, 0.14], aE: [-0.35 - amp * 0.6] });
    else if (this.estilo === 'gente') this.põe({ ...pern, tr: [0.05 + amp * 0.12 + r, -s * amp * 0.12], cab: [0.02 - r, 0], bD: [s * amp * 0.7, 0, -0.1], aD: [-0.25 - amp * 0.4], bE: this.temLanterna ? [-0.95, 0, 0.12] : [-s * amp * 0.7, 0, 0.1], aE: [this.temLanterna ? -0.35 : -0.25 - amp * 0.4] });
    else if (this.estilo === 'carro') this.põe({ ...pern, tr: [0.32], cab: [-0.25], bD: [-0.95, 0, -0.05], aD: [-0.25], bE: [-0.95, 0, 0.05], aE: [-0.25] });
    else if (this.estilo === 'morto') this.põe({ ...pern, tr: [0.38 + r * 2, s * 0.12, Math.sin(this.fase * 0.5) * 0.1], cab: [-0.2, 0, Math.sin(this.fase * 0.7) * 0.2], bD: [-0.75 + s * 0.2, 0, -0.1], aD: [-0.55], bE: [-0.95 - s * 0.2, 0, 0.12], aE: [-0.4] });
    else if (this.estilo === 'quatro') { this.qy = 0.52; this.põe({ q: [0, 0, s * 0.08], tr: [1.42, 0, co * 0.12], cab: [-1.15], bD: [-1.5 + s * 0.6, 0, -0.35], aD: [-0.35 + prende(-co, 0, 1) * -0.6], bE: [-1.5 - s * 0.6, 0, 0.35], aE: [-0.35 + prende(co, 0, 1) * -0.6], pD: [-1.25 - s * 0.5, 0, -0.3], cD: [1.7], pE: [-1.25 + s * 0.5, 0, 0.3], cE: [1.7] }); }
    else if (this.estilo === 'vara') this.põe({ ...pern, tr: [0.16 + r, -s * 0.1], cab: [0.1], bD: [-0.7, 0, -0.2], aD: [-0.85], bE: [-0.35 + s * amp * 0.4, 0, 0.15], aE: [-0.6] });
  }
  /** Ações: k vai de 0 a 1 ao longo do gesto. */
  age(nome, k) {
    const r = prende((k - 0.25) / 0.3, 0, 1), s = r * r * (3 - 2 * r);
    if (nome === 'golpe0' || nome === 'golpe1') { const l = nome === 'golpe0' ? 1 : -1; this.põe({ tr: [0.18, l * (-1.15 + 2.35 * s)], cab: [0, l * (0.6 - 1.2 * s)], bD: [-0.75 - s * 0.35, 0, -0.35 + s * 0.3], aD: [0.0 - (1 - s) * 0.25], bE: [-0.95, 0, -0.45], aE: [-0.5], pD: [0.35 - s * 0.6], cD: [0.3], pE: [-0.4 + s * 0.6], cE: [0.35] }); }
    else if (nome === 'golpe2') this.põe({ tr: [-0.28 + 0.85 * s, 0.1], cab: [0.1], bD: [-2.75 + 2.1 * s, 0, -0.1], aD: [-0.7 + 0.65 * s], bE: [-2.55 + 1.9 * s, 0, -0.25], aE: [-0.7 + 0.5 * s], pD: [0.4], cD: [0.35], pE: [-0.75 * s], cE: [0.7 * s] });
    else if (nome === 'empurrar') { const f = Math.sin(prende(k * 1.5, 0, 1) * Math.PI); this.põe({ tr: [0.1 + f * 0.25, 0.75 * f], cab: [0, -0.6 * f], bE: [-1.45 * f - 0.1, 0, -0.1], aE: [-1.2 + f * 1.05], bD: [0.2, 0, -0.3], aD: [-1.3], pE: [-0.85 * f], cE: [0.75 * f], pD: [0.55 * f], cD: [0.25] }); }
    else if (nome === 'esquiva') this.põe({ tr: [0.85], cab: [-0.5], bD: [0.35, 0, -0.3], aD: [-0.8], bE: [0.7, 0, 0.3], aE: [-0.8], pD: [-1.2], cD: [1.5], pE: [0.6], cE: [0.9] });
    else if (nome === 'salto') { const s = prende(k, -1, 1); this.põe({ tr: [0.2 - s * 0.12, -0.15], cab: [-0.15], bD: [-0.75 - s * 0.35, 0, -0.45], aD: [-0.8], bE: [-0.6 - s * 0.7, 0, 0.6], aE: [-0.6], pD: [-1.05 - s * 0.25], cD: [1.35 + s * 0.2], pE: [0.3 - s * 0.35], cE: [0.75 + s * 0.35] }); }
    else if (nome === 'habil') { const a = prende(k / 0.4, 0, 1), b = prende((k - 0.4) / 0.2, 0, 1); this.põe({ tr: [-0.3 * a + 0.95 * b, 0.1], cab: [0.1], bD: [-2.9 * a + 2.0 * b, 0, -0.15], aD: [-0.5 + 0.4 * b], bE: [-2.7 * a + 1.9 * b, 0, -0.2], aE: [-0.5 + 0.3 * b], pD: [-0.5 * b], cD: [0.9 * b + 0.2], pE: [0.6 * b], cE: [0.8 * b] }); this.qy = 0.92 - 0.2 * b; }
    else if (nome === 'estocada') this.põe({ tr: [0.55, -0.7], cab: [-0.35, 0.6], bD: [-1.35, 0, -0.05], aD: [-0.1], bE: [-0.4, 0, 0.5], aE: [-0.7], pD: [0.75], cD: [0.25], pE: [-0.95], cE: [0.95] });
    else if (nome === 'ferido') this.põe({ tr: [-0.35, 0.3], cab: [0.4], bD: [-0.4, 0, -0.6], aD: [-0.9], bE: [-0.4, 0, 0.6], aE: [-0.9] });
    else if (nome === 'agarra') { const a = k < 0.55 ? k / 0.55 : 1 - prende((k - 0.55) / 0.12, 0, 1), b = this.estilo === 'quatro'; this.põe(b ? { tr: [1.42 - a * 0.9], cab: [-0.9], bD: [-1.6 - a * 1, 0, -0.3], bE: [-1.6 - a * 1, 0, 0.3] } : { tr: [0.6 - a * 0.95, 0], cab: [a * 0.3 - 0.3], bD: [-1 - a * 1.75, 0, -0.2], aD: [-0.2 - a * 0.4], bE: [-1 - a * 1.6, 0, 0.2], aE: [-0.2 - a * 0.5] }); }
    else if (nome === 'morto') { this.qy = 0.92 - prende(k * 1.6, 0, 1) ** 2 * 0.74; this.põe({ q: [-1.45 * prende(k * 1.5, 0, 1)], tr: [-0.05, 0.2], cab: [0.1, 0.5], bD: [-0.4, 0, -1.1], aD: [-0.3], bE: [0.1, 0, 0.9], aE: [-0.5], pD: [-0.3, 0, -0.15], cD: [0.6], pE: [0.05, 0, 0.1], cE: [0.1] }); }
    else if (nome === 'manivela') { const c = performance.now() * 0.006; this.põe({ tr: [0.35 + Math.sin(c) * 0.15], bD: [-1.2 + Math.sin(c) * 0.4], aD: [-0.5], bE: [-1.2 - Math.sin(c) * 0.4], aE: [-0.5] }); }
    else if (nome === 'monta') this.põe({ tr: [0.06 + k * 0.3, -0.1], cab: [-0.05 - k * 0.2, 0.1], bD: [-0.5, 0, -0.2], aD: [-1], bE: [-0.75 - k * 0.25, 0, 0.05], aE: [-0.75] });
    else if (nome === 'besta') this.põe({ tr: [0.05, -0.3], cab: [0, 0.3], bD: [-1.35, 0, 0.1], aD: [-0.3], bE: [-1.3, 0, -0.3], aE: [-0.25] });
  }
  anima(dt, p, rumo, ritmo = 13) {
    this.rumo = this.rumo === null ? rumo : vira(this.rumo, rumo, 12 * dt); this.no.position.set(p.x, p.y, p.z); this.no.rotation.y = this.rumo; const k = 1 - Math.exp(-ritmo * dt);
    for (const n of JUNTAS) { const r = this.j[n].rotation, a = this.alvo[n]; r.x += (a[0] - r.x) * k; r.y += (a[1] - r.y) * k; r.z += (a[2] - r.z) * k; } this.j.q.position.y += (this.qy - this.j.q.position.y) * k;
    if (this.capa) { const v = this.no.userData.v ?? 0; this.capaV += (Math.min(v * 0.13, 0.85) + Math.sin(performance.now() * 0.002) * 0.04 - this.capaV) * (1 - Math.exp(-6 * dt)); this.capa.forEach((c, i) => { c.rotation.x = this.capaV * (0.75 - i * 0.12) + 0.05 - (i ? 0 : this.j.tr.rotation.x * 0.7); }); }
    if (this.brilho > 0) { this.brilho = Math.max(0, this.brilho - dt * 5); this.mat.emissive.setRGB(0.6 * this.brilho, 0.2 * this.brilho, 0.1 * this.brilho); }
  }
}
let _halo = null; function halo() { if (_halo) return _halo; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.25, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (_halo = new T.CanvasTexture(c)); }

export const chapa = (l, esp, c) => { const f = new T.Shape(V2(l)); return macio(new T.ExtrudeGeometry(f, { depth: esp, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1 }).translate(0, 0, -esp / 2).rotateY(-PI / 2), c, 0.12); }; // perfil em (z, y)
export const haste = (z0, z1, c = 0x6b4b2e, r = 0.021) => macio(new T.CylinderGeometry(r, r * 1.1, z1 - z0, 8).rotateX(PI / 2).translate(0, 0, (z0 + z1) / 2), c, 0.3);
export const aro = (z, c, r = 0.03, h = 0.05) => macio(new T.CylinderGeometry(r, r, h, 10).rotateX(PI / 2).translate(0, 0, z), c, 0.3);
const ACO = 0xc4ccc8;
/** Armas da Sentinela: a haste corre ao longo de +z da mão. */
export const alabarda = () => [haste(-0.65, 1.7), chapa([[1.32, -0.03], [1.26, -0.24], [1.36, -0.31], [1.5, -0.33], [1.63, -0.27], [1.6, -0.03]], 0.008, ACO), chapa([[1.4, 0.03], [1.43, 0.09], [1.36, 0.22], [1.5, 0.1], [1.54, 0.03]], 0.008, ACO), macio(new T.ConeGeometry(0.03, 0.42, 4).rotateX(PI / 2).translate(0, 0, 1.88), ACO, 0), aro(1.3, 0x3a4040), aro(1.62, 0x3a4040), aro(-0.64, 0x3a4040), caixa(0.012, 0.26, 0.09, 0, -0.14, 1.2, 0xa8382a, 0, 0, 0.2)];
export const martelo = () => [haste(-0.45, 1.15, 0x55391f, 0.027), macio(new T.CylinderGeometry(0.085, 0.085, 0.24, 8).translate(0, -0.13, 1.2), 0x8b9494, 0.4), macio(new T.CylinderGeometry(0.1, 0.1, 0.05, 8).translate(0, -0.25, 1.2), 0xaab3b2, 0.2), macio(new T.ConeGeometry(0.06, 0.28, 6).translate(0, 0.17, 1.2), ACO, 0), caixa(0.1, 0.11, 0.17, 0, 0, 1.2, 0x4a5050), macio(new T.ConeGeometry(0.028, 0.16, 6).rotateX(PI / 2).translate(0, 0, 1.36), ACO, 0), aro(0.98, 0x3a4040, 0.035), aro(-0.42, 0x3a4040, 0.035), ...[0.05, 0.12, 0.19, 0.26].map((z) => aro(z - 0.2, 0x2b1c10, 0.032, 0.04))];
export const lanca = () => [haste(-0.8, 2, 0x7a5a36, 0.018), macio(molda(new T.SphereGeometry(1, 8, 10), (v) => { v.x *= 1 - abs(v.z) * 0.3; v.y *= v.z > 0 ? 1 - v.z * 0.55 : 1; }).scale(0.012, 0.055, 0.24).translate(0, 0, 2.18), ACO, 0), aro(1.94, 0x3a4040, 0.026, 0.12), caixa(0.02, 0.2, 0.025, 0, 0, 1.92, 0x3a4040), ...[-1, 0, 1].map((i) => macio(new T.ConeGeometry(0.02, 0.2, 5).rotateX(PI + i * 0.25).translate(i * 0.02, -0.11, 1.82), [0x9c3a2c, 0xd8d2bd, 0x9c3a2c][i + 1], 0.2))];
export const cajado = () => [haste(-0.7, 1.55, 0x4d3521, 0.026), macio(new T.TorusGeometry(0.13, 0.022, 7, 16, 4.4).rotateY(PI / 2).rotateX(-0.7).translate(0, -0.02, 1.66), 0x4d3521, 0.2), aro(1.5, 0xb89a55, 0.033), aro(-0.2, 0x2b1c10, 0.031, 0.2), ...[-1, 1].map((s) => caixa(0.13, 0.13, 0.016, 0, -0.02, 1.66 + s * 0.085, 0x4b3c1f))];
/** Halo aditivo para lanternas. */
export const brilhoDe = (c, e) => { const h = new T.Sprite(new T.SpriteMaterial({ map: halo(), color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 })); h.scale.setScalar(e); return h; };
const algas = (n, h) => () => Array.from({ length: n }, () => { const a = sorte(0, 6.28); return caixa(0.035, sorte(0.15, h), 0.02, Math.cos(a) * 0.23, sorte(0.1, 0.42) - h / 3, Math.sin(a) * 0.17, escolhe([0x4c5f33, 0x5f7040, 0x37492c]), sorte(-0.3, 0.3)); });
const FORMA = {
  afogado: () => ({ h: sorte(1.65, 1.85), pele: escolhe([0x8fa69a, 0x7f988f, 0x9aa893]), roupa: escolhe([0x4b5a50, 0x5b5546, 0x44545c]), roupa2: 0x3b4038, magro: 0.82, saia: 0.36, olhos: 0xd9ffe0, garras: true, estilo: 'morto', tronco: algas(9, 0.45), chapeu: escolhe([null, ['cabelo', 0x2d3a2f], ['touca', 0x5c6357], null]), bota: 0x7f958b }),
  rastejo: () => ({ h: 1.7, pele: 0x9fb0a0, roupa: 0x87998b, roupa2: 0x5a665a, magro: 0.7, olhos: 0xffe9a0, garras: true, estilo: 'quatro', tronco: () => Array.from({ length: 6 }, (_, i) => pinta(new T.ConeGeometry(0.035, 0.17, 4).rotateX(-1.7).translate(0, 0.08 + i * 0.075, -0.2), 0xd0d6be)), bota: 0x8b9c8e }),
  sineiro: () => ({ h: 2.1, pele: 0x6f857e, roupa: 0x33403f, roupa2: 0x232c2c, saia: 0.9, olhos: 0x9dfff0, chapeu: ['capuz', 0x2b3737], estilo: 'vara', mao: () => [pinta(new T.CylinderGeometry(0.025, 0.03, 2, 5).rotateX(Math.PI / 2).translate(0, 0, 0.45), 0x4a3b2c), caixa(0.05, 0.42, 0.05, 0, -0.18, 1.4, 0x4a3b2c), pinta(new T.CylinderGeometry(0.07, 0.19, 0.32, 8).rotateX(Math.PI / 2).translate(0, -0.36, 1.18), 0x7c6a35)] }),
  casco: () => ({ h: 2.3, largo: 1.35, barriga: 0.34, pele: 0x7d8f84, roupa: 0x53483a, roupa2: 0x3b352b, olhos: 0xffc27a, garras: true, estilo: 'morto', saia: 0.4, tronco: () => [pinta(new T.CylinderGeometry(0.31, 0.33, 0.5, 9).scale(1, 1, 0.85).translate(0, 0.22, -0.02), 0x6b5239, 0.09), pinta(new T.TorusGeometry(0.33, 0.022, 4, 10).rotateX(Math.PI / 2).scale(1, 1, 0.85).translate(0, 0.36, 0), 0x3a4040), pinta(new T.TorusGeometry(0.34, 0.022, 4, 10).rotateX(Math.PI / 2).scale(1, 1, 0.85).translate(0, 0.08, 0), 0x3a4040), ...Array.from({ length: 12 }, () => { const a = sorte(0, 6.28); return pinta(new T.ConeGeometry(0.045, 0.07, 5).translate(Math.cos(a) * 0.3, sorte(0.1, 0.5), Math.sin(a) * 0.26), 0xc5c4a8); })], bota: 0x5c6a60 }),
  enforcado: () => ({ h: sorte(1.85, 2.05), pele: escolhe([0x8a8f80, 0x7c8579]), roupa: escolhe([0x57503f, 0x4a4a40, 0x5c4638]), roupa2: 0x35302a, magro: 0.78, saia: 0.3, olhos: 0xffd9a0, garras: true, estilo: 'morto', tronco: () => [macio(new T.TorusGeometry(0.085, 0.022, 6, 14).rotateX(PI / 2 + 0.25).translate(0, 0.53, 0), 0xa8946a), caixa(0.03, 0.42, 0.03, 0.09, 0.36, 0.17, 0xa8946a, 0.1), ovo(0.03, 0.05, 0.03, 0.1, 0.56, 0.07, 0xa8946a)], chapeu: escolhe([null, ['touca', 0x6b624c], ['cabelo', 0x2a241d]]), bota: 0x7c8579 }),
  lanceiro: () => ({ h: 1.92, pele: 0x7f948b, roupa: 0x4b5355, roupa2: 0x2c3134, saia: 0.4, ombro: 0x5d6a6b, manguito: 0x5d6a6b, gola: 0x5d6a6b, olhos: 0xbfffe8, chapeu: ['elmo', 0x55605f], estilo: 'heroi', mao: lanca, tronco: algas(7, 0.4), capa: 0x34231f }),
  abade: () => ({ h: 2.8, largo: 1.05, barriga: 0.25, pele: 0x2a2d2b, roupa: 0x4a2426, roupa2: 0x2a1718, saia: 0.95, barra: 0xa88a45, manga: 0x4a2426, gola: 0xa88a45, olhos: 0xffb347, estilo: 'vara', capa: 0x35191c, cabeca: () => [macio(new T.ConeGeometry(0.17, 0.52, 4, 1, true).scale(1, 1, 0.62).translate(0, 0.55, 0), 0xb8a47a, 0.3), macio(new T.SphereGeometry(0.16, 16, 12).scale(0.9, 1.15, 0.95).translate(0, 0.17, 0.02), 0x8f8a78, 0.4), caixa(0.02, 0.24, 0.02, 0, 0.55, 0.11, 0x6e2320), caixa(0.14, 0.02, 0.02, 0, 0.58, 0.11, 0x6e2320)], tronco: () => [caixa(0.13, 0.5, 0.02, 0, 0.18, 0.17, 0xa88a45), ...algas(6, 0.5)()], mao: () => [haste(-0.9, 1.6, 0x4d3521, 0.03), macio(new T.TorusGeometry(0.2, 0.035, 7, 18, 4.8).rotateY(PI / 2).translate(0, 0, 1.8), 0xb89a55, 0.3), macio(new T.CylinderGeometry(0.06, 0.17, 0.26, 10).rotateX(PI / 2).translate(0, -0.05, 1.66), 0x7c6a35, 0.4)] }),
  alcaide: () => ({ h: 2.6, largo: 1.16, ombros: 1.12, barriga: 0.24, pele: 0x6d807b, roupa: 0x3b4347, roupa2: 0x22282b, saia: 0.5, barra: 0x6e2320, ombro: 0x6a7679, manguito: 0x6a7679, luva: 0x4a5255, gola: 0x6a7679, bota: 0x3f474a, olhos: 0x9dfff0, chapeu: ['elmo', 0x5c686a], capa: 0x5a1c1c, estilo: 'heroi', cabeca: () => [torno([[0.158, 0.02], [0.17, 0.1], [0.165, 0.2], [0.15, 0.26]], 0x5c686a, { n: 16, f: 0.3 }), caixa(0.2, 0.03, 0.03, 0, 0.185, 0.155, 0x0b0d0d), ...[-1, 1].map((s) => macio(new T.ConeGeometry(0.035, 0.34, 7).rotateZ(-s * 0.9).translate(s * 0.24, 0.42, 0), 0xb9b098, 0.4))], tronco: () => [macio(torno([[0.235, 0.06], [0.262, 0.2], [0.266, 0.34], [0.2, 0.46]], 0x5c686a, { sz: 0.8, n: 18, f: 0.35 }), 0x5c686a, 0.35), ...algas(8, 0.4)()], mao: () => [haste(-0.3, 0.2, 0x2b1c10, 0.03), caixa(0.05, 0.5, 0.07, 0, 0, 0.24, 0x8b9494), macio(molda(new T.BoxGeometry(0.022, 0.17, 1.75, 1, 1, 6), (v) => { v.y *= v.z > 0.7 ? 1 - (v.z - 0.7) * 5 : 1; }).translate(0, 0, 1.12), 0xaab6b4, 0.2)] }),
  mae: () => ({ h: 3.1, magro: 0.82, pele: 0x55604f, roupa: 0x2a2f22, roupa2: 0x1d2018, saia: 0.95, olhos: 0xffe25a, garras: true, estilo: 'morto', cabelo: ['longo', 0x1a1d15], capa: 0x23281c, tronco: algas(26, 0.9), cabeca: () => [macio(new T.ConeGeometry(0.03, 0.22, 7).rotateX(PI / 2 + 0.3).translate(0, 0.12, 0.2), 0x55604f), ...[-1, 1].flatMap((s) => [[0, 0, 0.55, 0.45], [0.2, 0.28, 0.3, 1.1], [0.12, 0.2, 0.26, -0.2], [0.3, 0.42, 0.22, 0.2]].map(([x, y, h, a]) => macio(new T.CylinderGeometry(0.008, 0.026, h, 6).translate(0, h / 2, 0).rotateZ(-s * a).translate(s * (0.08 + x), 0.29 + y, -0.02), 0x6b5a42, 0.2)))] }),
  barqueiro: () => ({ h: 3.5, largo: 1.1, barriga: 0.25, pele: 0x59706c, roupa: 0x2b2f33, roupa2: 0x1c2023, saia: 0.95, olhos: 0xff6a3a, chapeu: ['palha', 0x6a6242], barba: 0x4c5f42, estilo: 'vara', tronco: algas(22, 0.7), lanterna: 0x7dffc0, capa: 0x23282b, mao: () => [pinta(new T.CylinderGeometry(0.028, 0.03, 2.5, 6).rotateX(Math.PI / 2).translate(0, 0, 0.55), 0x5a4632), pinta(new T.BoxGeometry(0.05, 0.26, 0.8).translate(0, 0, 2), 0x66503a, 0.08)] }),
};

/** Bestas do paul. Preferem o escuro: à luz andam devagar e sofrem mais. */
export class Bestas {
  constructor(jogo) { this.jogo = jogo; this.l = []; this.livres = {}; for (const [t, n] of [['afogado', 6], ['rastejo', 3], ['sineiro', 1], ['casco', 1], ['barqueiro', 1], ['enforcado', 3], ['lanceiro', 3], ['abade', 1], ['alcaide', 1], ['mae', 1]]) this.livres[t] = Array.from({ length: n }, () => this.#faz(t)); }
  #faz(t) { const f = new Figura(FORMA[t]()); f.no.visible = false; this.jogo.cena.s.add(f.no); return f; }
  get vivas() { return this.l.filter((b) => b.hp > 0); }
  limpa() { for (const b of this.l) { b.f.no.visible = false; this.livres[b.t].push(b.f); } this.l = []; }
  tira(i) { const b = this.l[i]; b.f.no.visible = false; this.livres[b.t].push(b.f); this.l.splice(i, 1); }
  /** Sobe da água na berma, ou aparece ao fundo da calçada. Com `casa` é uma besta do ermo: guarda um sítio e só persegue até certa distância. */
  nasce(t, x, z, daAgua = true, casa = null) {
    if (t !== 'barqueiro' && !N.bestas[t].nome && this.vivas.filter((b) => !b.casa === !casa).length >= (casa ? N.maxErmo : N.maxBestas)) return null; const y0 = casa ? alt(x, z) : 0; let c = N.bestas[t]; const f = this.livres[t].pop() ?? this.#faz(t); f.no.visible = true; f.rumo = null; f.brilho = 0; f.mat.emissive.setRGB(0, 0, 0); f.corpo.position.y = 0; f.corpo.scale.y = f.h / 1.8;
    const elite = casa?.elite ?? null, base = c, nv = casa?.nv ?? 1 + this.jogo.p.noite * 0.75, kh = (1 + (nv - 1) * N.ermo.nivelHp) * (elite ? N.ermo.elite.hp : 1), kd = (1 + (nv - 1) * N.ermo.nivelDano) * (elite ? N.ermo.elite.dano : 1); c = { ...base, hp: base.hp * kh, dano: base.dano * kd, h: base.h * (elite ? N.ermo.elite.h : 1), recuo: base.recuo * (elite ? 0.55 : 1), alcance: base.alcance * (elite ? 1.1 : 1) }; f.no.scale.setScalar(elite ? N.ermo.elite.h : 1); f.mat.color.set(elite ? 0xffb9a0 : 0xffffff); this.#aura(f, elite);
    const b = { t, c, f, elite, nv, hp: c.hp, casa, p: { x, y: daAgua ? y0 - 1.7 : y0, z, raio: c.raio }, rumo: casa ? sorte(0, 6.28) : Math.PI, pod: N.ermo.poder * 0.6, inv: 0, est: daAgua ? 'sobe' : 'anda', k: 0, esp: sorte(0.2, 1), kx: 0, kz: 0, alvo: null, pensa: 0, v: 0, lado: sorte(-1, 1), badala: 5, desv: 0, vira: Math.random() < 0.5 ? 1 : -1, presa: 0, rel: 0, ux: x, uz: z };
    this.l.push(b); if (daAgua) this.jogo.diz('salpico', { p: b.p }); return b;
  }
  /** As bestas com nome trazem uma brasa por cima da cabeça. */
  #aura(f, on) { if (on && !f.aura) { f.aura = brilhoDe(0xff5a2a, 0.9); f.aura.position.y = f.h * 1.02 + 0.2; f.no.add(f.aura); } if (f.aura) f.aura.visible = !!on; }
  aLuz(p) { const g = this.jogo.p.fogos; for (let i = 1; i < 5; i++) if (g[i] > 0 && Math.hypot(FOGOS[i].x - p.x, FOGOS[i].z - p.z) < N.fogo.raio) return true; if (p.z > 20 || p.z < 0) for (const f of this.jogo.cena.ermos) if (f.k > 0.5 && Math.hypot(f.x - p.x, f.z - p.z) < N.fogo.raio) return true; return false; }
  fere(b, dano, o, forca, tipo = 'golpe', certeiro = false) {
    if (b.hp <= 0 || b.est === 'sobe') return false; b.zanga = 12; const luz = this.aLuz(b.p); const tira = (dano + (luz && tipo !== 'empurrao' && dano < 90 ? 0.8 + dano * 0.2 : 0)) * (certeiro ? 2 : 1); b.hp -= tira; b.visto = 5; if (tira > 0 && tira < 90) this.jogo.diz('dano', { b, n: Math.round(tira * 10), certeiro }); b.f.brilho = 1; const d = Math.max(0.2, longe(b.p, o)), k = forca * b.c.recuo; b.kx += ((b.p.x - o.x) / d) * k; b.kz += ((b.p.z - o.z) / d) * k;
    if (b.hp > 0) { if (b.c.recuo > 0.5 || (tipo === 'empurrao' && b.c.recuo > 0)) { b.est = 'tonta'; b.k = tipo === 'empurrao' ? 0.75 : 0.36; } this.jogo.diz('acerto', { p: b.p, luz, tipo }); } else this.#morre(b, 'golpe'); return true;
  }
  #morre(b, como) { b.hp = 0; b.est = 'morta'; b.k = 0; b.como = como; this.jogo.p.abates++; this.jogo.diz('morre', { b, p: b.p, como }); this.jogo.saque.morreu(b); this.jogo.ermo.morreu(b); }
  passo(dt) {
    const j = this.jogo, P = j.p; if (this.l.some((b) => b.pisado > 0)) for (const b of this.l) b.pisado = Math.max(0, (b.pisado ?? 0) - dt); this.atacam = this.batem = 0; for (const b of this.l) if (b.est === 'arma') b.alvo === 'heroi' ? this.atacam++ : this.batem++;
    for (const b of this.l) if (b.hp > 0) this.#vive(b, dt, j, P);
    const v = this.vivas; for (let i = 0; i < v.length; i++) for (let k = i + 1; k < v.length; k++) { const a = v[i].p, b = v[k].p, dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), r = a.raio + b.raio; if (d < r && d > 1e-4 && Math.abs(a.y - b.y) < 1.5) { const q = ((r - d) / d) * 0.3; a.x += dx * q; a.z += dz * q; b.x -= dx * q; b.z -= dz * q; } }
    for (let i = this.l.length - 1; i >= 0; i--) { const b = this.l[i]; if (b.est !== 'morta') continue; b.k += dt; if (b.como === 'agua') { b.p.x += b.kx * dt; b.vy = (b.vy ?? 2) - 16 * dt; b.p.y += b.vy * dt; if (b.p.y < -0.75 && !b.ch) { b.ch = true; j.diz('salpico', { p: b.p, forte: true }); } } else if (b.k > 1.6) b.p.y -= dt * 0.7; if (b.k > 3) { b.f.no.visible = false; this.livres[b.t].push(b.f); this.l.splice(i, 1); } }
  }
  #pensa(b, j, P) {
    const h = j.heroi, c = j.caravana, dh = longe(b.p, h.p), perto = Math.abs(b.p.y - h.p.y) < (b.casa ? 2.6 : 1.5) && h.hp > 0, dentro = b.p.z < -0.4;
    if (b.casa) { const fc = longe(b.casa, b.p); b.alvo = perto && fc < N.ermo.persegue && dh < (b.zanga > 0 || b.alvo === 'heroi' ? 26 : N.ermo.vista * (h.sela ? 1.3 : 1)) && !j.vigilia.desmaio ? 'heroi' : 'casa'; return; }
    if (dentro) { b.alvo = perto && dh < 6.5 && h.p.z < 1 ? 'heroi' : 'abrigo'; return; }
    if (b.t === 'sineiro') { let m = 99; b.fogo = 0; for (let i = 1; i < 5; i++) { const d = Math.hypot(FOGOS[i].x - b.p.x, FOGOS[i].z - b.p.z); if (P.fogos[i] > 0 && d < m) { m = d; b.fogo = i; } } if (b.fogo && !(perto && dh < 2.6)) { b.alvo = 'fogo'; return; } }
    if (c.exposta && longe(b.p, c.p) < 10 && !(perto && dh < 3) && b.t !== 'barqueiro') { b.alvo = 'caravana'; return; }
    b.alvo = perto && dh < (b.t === 'casco' ? 5 : b.t === 'barqueiro' ? 9 : 10) && (h.p.z > 0.4 || P.gradeAlt > 0.6) ? 'heroi' : 'grade';
  }
  #meta(b, j, P) {
    const h = j.heroi, c = j.caravana;
    if (b.alvo === 'heroi') return { x: h.p.x, z: h.p.z, r: b.c.alcance, faz: () => { const d = longe(b.p, h.p); if (d < b.c.alcance + 0.75 && Math.abs(h.p.y - b.p.y) < 2) h.sofre(b.c.dano, b.p, b.t === 'barqueiro' || b.c.nome ? 12 : 6); } };
    if (b.alvo === 'casa') { if (!b.passeio || (b.pt = (b.pt ?? 0) - 0.016) < 0) { b.pt = sorte(3, 8); const a = sorte(0, 6.28), r = sorte(0, b.casa.r); b.passeio = { x: b.casa.x + Math.cos(a) * r, z: b.casa.z + Math.sin(a) * r }; } return { ...b.passeio, r: 0.8, lento: 0.45 }; }
    if (b.alvo === 'caravana') { const a = c.maisPerto(b.p); return a && { x: a.p.x, z: a.p.z, r: b.c.alcance, faz: () => { if (longe(b.p, a.p) < b.c.alcance + 0.8) c.perde(a); } }; }
    if (b.alvo === 'fogo') { const f = FOGOS[b.fogo]; return { x: f.x, z: f.z, r: 2.4, faz: () => { P.fogos[b.fogo] = Math.max(0, P.fogos[b.fogo] - b.c.apaga); j.diz('badalada', { p: b.p }); if (P.fogos[b.fogo] === 0) j.diz('apagou', { i: b.fogo }); } }; }
    if (b.alvo === 'abrigo') return { x: ABRIGO.x + b.lado * 2.4, z: ABRIGO.z + 0.4, r: 0.7, olha: Math.PI, faz: () => j.vigilia.atacamAbrigo(b.t === 'casco' || b.t === 'barqueiro' ? 2 : 1) };
    if (P.gradeAlt > 0.6 || P.gradeHp <= 0) return b.p.z > 2.8 && Math.abs(b.p.x) > 1.6 ? { x: b.lado, z: 2.4, r: 0.3 } : { x: b.lado * 1.2, z: -4, r: 0.4 };
    return { x: b.lado * 1.9, z: 0.55 + b.c.raio * 0.5, r: 0.75, olha: Math.PI, faz: () => j.vigilia.batemNaGrade(b.c.grade) };
  }
  #vive(b, dt, j, P) {
    const p = b.p; b.esp -= dt; b.v = 0; b.k = Math.max(0, b.k - dt); if (b.visto > 0) b.visto -= dt;
    if (b.est === 'sobe' && b.casa) { p.y += dt * 1.7; b.rumo = Math.atan2(j.heroi.p.x - p.x, j.heroi.p.z - p.z); if (p.y >= alt(p.x, p.z)) { p.y = alt(p.x, p.z); b.est = 'anda'; } return; }
    b.zanga = Math.max(0, (b.zanga ?? 0) - dt); if (b.c.poder && this.#poder(b, dt, j)) return;
    if (b.est === 'sobe') { p.y += dt * 1.5; const alvo = Math.sign(p.x) * (CM - 0.7); if (p.y > -0.4) p.x += (alvo - p.x) * dt * 4; b.rumo = p.x > 0 ? -Math.PI / 2 : Math.PI / 2; if (p.y >= 0) { p.y = 0; b.est = 'anda'; } return; }
    const luz = this.aLuz(p) || longe(p, j.heroi.p) < j.heroi.a.luz; if (luz && Math.random() < dt * 5) j.cena.solta(p.x, p.y + b.c.h * 0.6, p.z, 1, [0.75, 0.85, 0.8], { f: 0.5, tam: 0.3, vida: 0.9, sobe: 2.5, g: -0.5, a: 0.16 });
    b.pensa -= dt; if (b.pensa <= 0 && b.est !== 'arma') { b.pensa = 0.3; this.#pensa(b, j, P); }
    if (b.est === 'tonta') { if (b.k <= 0) b.est = 'anda'; }
    else if (b.est === 'arma') { b.g += dt; const a = b.c.aviso; if (!b.deu && b.g >= a) { b.deu = true; this.#meta(b, j, P)?.faz?.(); if (b.t === 'barqueiro' || b.c.nome) j.diz('estrondo', { p }); } if (b.g > a * 1.7) b.est = 'anda'; }
    else {
      const m = this.#meta(b, j, P);
      if (m) {
        const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz);
        if (d <= m.r) { b.rumo = m.olha ?? Math.atan2(dx, dz); if (m.faz && b.esp <= 0 && (b.t === 'barqueiro' || b.c.nome || (b.alvo === 'heroi' ? this.atacam < N.atacantes : this.batem < N.batedores))) { b.est = 'arma'; b.g = 0; b.deu = false; b.esp = b.c.ritmo; b.alvo === 'heroi' ? this.atacam++ : this.batem++; j.diz('ameaca', { b, p }); } }
        else { let a = Math.atan2(dx, dz); if (b.desv > 0) { b.desv -= dt; a += b.vira * 1.25; } b.rumo = a; b.v = b.c.vel * (m.lento ?? 1) * (b.casa ? 1 : 1 - N.ermo.sino.vel * (P.ermo?.sinos.length ?? 0)) * (luz ? 0.62 : 1) * (b.t === 'rastejo' && d > 5 ? 1.15 : 1); const ax = p.x, az = p.z; p.x += Math.sin(a) * b.v * dt; p.z += Math.cos(a) * b.v * dt; if (b.casa && j.cena.sol.limita(p, ax, az)) b.desv = b.desv > 0 ? b.desv : 0.6; b.rel += dt; if (b.rel > 1) { if (Math.hypot(p.x - b.ux, p.z - b.uz) < 0.4) { if (b.presa++ % 2) b.vira = -b.vira; b.desv = 0.8 * Math.min(5, b.presa + 1); } else if (b.desv <= 0) b.presa = 0; b.rel = 0; b.ux = p.x; b.uz = p.z; } }
      }
    }
    p.x += b.kx * dt; p.z += b.kz * dt; const f = Math.exp(-4.5 * dt); b.kx *= f; b.kz *= f;
    // Fora da berma: só um empurrão forte atira ao paul; a andar não caem.
    if (!b.casa && p.z > 1.3 && Math.abs(p.x) > CM - 0.1) { if (Math.abs(b.kx) > 2.2 && Math.sign(b.kx) === Math.sign(p.x)) { b.kx = Math.sign(p.x) * 4; this.#morre(b, 'agua'); return; } p.x = Math.sign(p.x) * (CM - 0.1); }
    j.cena.sol.afasta(p); const s = j.cena.sol.chao(p); p.y += (s - p.y) * Math.min(1, dt * 14);
  }
  /** Poderes dos três senhores do ermo: chamar afogados, investir em linha ou abrir raízes debaixo dos pés. */
  #poder(b, dt, j) {
    const p = b.p, h = j.heroi, d = longe(p, h.p);
    if (b.inv > 0) { b.inv -= dt; const ax = p.x, az = p.z; p.x += Math.sin(b.rumo) * 12 * dt; p.z += Math.cos(b.rumo) * 12 * dt; b.v = 9; if (j.cena.sol.limita(p, ax, az)) b.inv = 0; j.cena.sol.afasta(p); p.y = j.cena.sol.chao(p); if (!b.pisou && longe(p, h.p) < 1.9) { b.pisou = true; h.sofre(b.c.dano, p, 14); } return true; }
    if (b.marca) { b.marca.t -= dt; if (b.marca.t <= 0) { j.diz('raizes', { p: b.marca }); if (longe(b.marca, h.p) < 2.5 && !h.noAr) h.sofre(b.c.dano, b.marca, 8); b.marca = null; } }
    if (b.alvo !== 'heroi' || b.est !== 'anda' || (b.pod -= dt) > 0 || d > 18) return false; b.pod = N.ermo.poder * (b.hp < b.c.hp / 2 ? 0.65 : 1);
    if (b.c.poder === 'invoca') { let n = 0; for (let i = 0; i < 2; i++) { const a = sorte(0, 6.28); if (this.nasce('afogado', p.x + Math.cos(a) * 3, p.z + Math.sin(a) * 3, true, b.casa)) n++; } if (n) j.diz('badalada', { p }); } else if (b.c.poder === 'investe' && d > 4) { b.rumo = Math.atan2(h.p.x - p.x, h.p.z - p.z); b.inv = 0.85; b.pisou = false; j.diz('impulso', { p }); } else if (b.c.poder === 'raizes') { b.marca = { x: h.p.x, y: h.p.y, z: h.p.z, t: 1.15 }; j.diz('marca', { p: b.marca }); }
    return false;
  }
  anima(dt) {
    const o = this.jogo.heroi.p; for (const b of this.l) {
      const f = b.f, ve = longe(b.p, o) < 130; f.no.visible = ve; if (!ve) continue; if (b.inv > 0) f.age('empurrar', 0.35); else if (b.est === 'morta') f.age('morto', b.k); else if (b.est === 'arma') { f.age('agarra', b.g / (b.c.aviso * 1.7)); } else if (b.est === 'tonta') f.age('ferido', 0); else f.anda(dt, b.est === 'sobe' ? 1.5 : b.v);
      if (f.mancha) f.mancha.visible = b.casa ? b.est !== 'sobe' : b.p.y > -0.2; f.no.userData.v = b.v; f.anima(dt, b.p, b.rumo, b.est === 'arma' ? 16 : 10);
    }
  }
}

/** Cavalo da Portagem: corpo macio, pernas de duas juntas, crina e cauda; passo, trote e galope seguem a velocidade. */
export class Cavalo {
  constructor() {
    this.no = new T.Group(); this.mat = materia({ figura: true }); const pelo = 0x64402a, crina = 0x1f1611, couro = 0x5a3320, j = (pai, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); pai.add(g); return g; }, malha = (pai, l) => { const m = new T.Mesh(funde(l), this.mat); m.castShadow = true; pai.add(m); return m; };
    const c = (this.c = j(this.no, 0, 1.18, 0)); malha(c, [macio(molda(new T.SphereGeometry(1, 20, 14), (v) => { const z = v.z; v.x *= 1 + 0.12 * cos((z - 0.75) * 3) + 0.1 * cos((z + 0.7) * 3); v.y *= 1 + 0.12 * z * z; if (v.y > 0) v.y -= 0.12 * Math.exp(-((z * 2.4) ** 2)); else v.y *= 1 - 0.18 * Math.max(0, -z); }).scale(0.255, 0.31, 0.82), pelo, 0.4), ovo(0.27, 0.3, 0.32, 0, 0.03, -0.52, pelo, 0.2), ovo(0.235, 0.29, 0.28, 0, 0.0, 0.52, pelo, 0.25),
      macio(molda(new T.SphereGeometry(1, 18, 10), (v) => { if (v.y < -0.1) v.y = -0.1 - (v.y + 0.1) * -1.1; }).scale(0.305, 0.31, 0.36).translate(0, 0.055, -0.03), 0x8c2f28, 0.3), macio(molda(new T.SphereGeometry(1, 14, 8), (v) => { v.y += 0.5 * v.z * v.z; }).scale(0.18, 0.085, 0.27).translate(0, 0.34, -0.03), couro, 0.3), ovo(0.04, 0.07, 0.04, 0, 0.42, 0.18, couro), macio(new T.TorusGeometry(0.29, 0.02, 6, 20).scale(0.96, 1.08, 1).translate(0, 0.01, 0.12), 0x33241a, 0), macio(new T.TorusGeometry(0.265, 0.018, 6, 20).rotateX(PI / 2 - 0.35).scale(0.98, 1, 1.1).translate(0, 0.02, 0.52), 0x33241a, 0), ...[-1, 1].flatMap((s) => [ovo(0.09, 0.14, 0.2, s * 0.27, 0.02, -0.42, 0x6b4a2c), tubo(0.008, 0.008, 0.34, s * 0.31, 0.02, 0.05, 0x33241a, 5), macio(new T.TorusGeometry(0.05, 0.01, 5, 12).rotateY(PI / 2).translate(s * 0.31, -0.18, 0.05), 0x8d979b, 0)])]);
    const p = (this.p = j(c, 0, 0.14, 0.62)); malha(p, [macio(new T.CylinderGeometry(0.105, 0.2, 0.78, 14, 4).scale(0.78, 1, 1.15).rotateX(0.62).translate(0, 0.28, 0.2), pelo, 0.25), ...Array.from({ length: 9 }, (_, i) => ovo(0.024, 0.085, 0.06, (i % 2 ? 1 : -1) * 0.018, 0.12 + i * 0.062, -0.11 + i * 0.054, crina, 0.2, 7))]);
    const h = (this.h = j(p, 0, 0.6, 0.43)); malha(h, [macio(molda(new T.SphereGeometry(1, 16, 12), (v) => { const k = 1 - 0.34 * Math.max(0, v.z + 0.15); v.x *= k; v.y *= k; }).scale(0.105, 0.135, 0.3).rotateX(0.72).translate(0, -0.06, 0.13), pelo, 0.2), ovo(0.062, 0.062, 0.07, 0, -0.235, 0.305, 0x3a241a, 0.1), ovo(0.026, 0.13, 0.012, 0, -0.02, 0.235, 0xe6dcc8, 0), ...[-1, 1].flatMap((s) => [macio(new T.ConeGeometry(0.032, 0.13, 7).rotateZ(-s * 0.2).translate(s * 0.06, 0.13, 0.0), pelo, 0.3), ovo(0.014, 0.022, 0.024, s * 0.088, 0.0, 0.12, 0x120c08, 0, 7), macio(new T.TorusGeometry(0.02, 0.006, 4, 8).rotateY(PI / 2).translate(s * 0.066, -0.2, 0.28), 0xb89a55, 0)]), ovo(0.03, 0.09, 0.05, 0, 0.1, 0.06, crina), macio(new T.TorusGeometry(0.1, 0.01, 5, 16).scale(0.86, 1, 1).rotateX(-0.75).translate(0, -0.12, 0.19), 0x33241a, 0), macio(new T.TorusGeometry(0.125, 0.01, 5, 16).scale(0.86, 1.1, 1).rotateX(-0.3).translate(0, 0.01, 0.05), 0x33241a, 0)]);
    this.cauda = [j(c, 0, 0.16, -0.78)]; malha(this.cauda[0], [ovo(0.045, 0.2, 0.05, 0, -0.14, -0.03, crina, 0.1)]); this.cauda.push(j(this.cauda[0], 0, -0.28, -0.03)); malha(this.cauda[1], [ovo(0.06, 0.26, 0.06, 0, -0.17, 0, crina, 0.2)]);
    this.pn = [[-0.13, 0.5], [0.13, 0.5], [-0.14, -0.55], [0.14, -0.55]].map(([x, z], i) => { const f = i < 2, a = j(c, x, -0.1, z), b = j(a, 0, -0.5, 0); malha(a, [membro(f ? 0.1 : 0.135, 0.052, 0.5, pelo, 0.1)]); malha(b, [torno([[0.036, -0.46], [0.03, -0.3], [0.036, -0.14], [0.055, 0], [0.04, 0.05]], i === 1 ? 0xd9cfbd : 0x4a2b1a, { n: 10 }), torno([[0.001, -0.58], [0.062, -0.58], [0.05, -0.49], [0.04, -0.44]], 0x1d1510, { n: 10 })]); return { a, b, f }; });
    this.f = 0; this.v = 0; this.empina = 0; this.t = Math.random() * 9;
  }
  anima(dt, p, rumo, v) {
    this.t += dt; this.v += (v - this.v) * (1 - Math.exp(-8 * dt)); const V = this.v, gal = prende((V - 4.5) / 2, 0, 1), amp = prende(V * 0.13, 0, 0.4) + gal * 0.35; this.f += dt * (V > 0.1 ? 3.2 + V * 1.05 : 0); this.empina = Math.max(0, this.empina - dt * 1.1); const em = sin(prende(this.empina, 0, 1) * PI), L = 1 - Math.exp(-16 * dt);
    const fases = gal > 0.5 ? [0, 0.7, 2.7, 3.4] : [0, PI, PI * 1.5, PI * 0.5]; this.pn.forEach((q, i) => { const s = sin(this.f + fases[i]), k = cos(this.f + fases[i]), ax = -s * amp - (q.f ? em * 1.1 : -em * 0.35), bx = (q.f ? 1 : -1) * 0 + prende(k, 0, 1) * amp * 1.7 + (q.f ? em * 1.5 : 0); q.a.rotation.x += (ax + (q.f ? 0 : 0.08) - q.a.rotation.x) * L; q.b.rotation.x += (bx - (q.f ? 0 : 0.08) - q.b.rotation.x) * L; });
    const g = sin(this.f + 1.2); this.c.position.y = 1.18 + abs(sin(this.f)) * amp * 0.06 + gal * g * 0.05 + em * 0.12; this.c.rotation.x = -gal * g * 0.055 - em * 0.6; this.p.rotation.x = 0.05 + gal * (0.28 + g * 0.1) + sin(this.f * 2) * amp * 0.06 + (V < 0.3 ? (sin(this.t * 0.35) > 0.55 ? 0.75 : 0.02) * (this.montado ? 0 : 1) : 0) * 1; this.h.rotation.x += (-0.1 - gal * 0.35 + sin(this.t * 0.9) * 0.05 - this.h.rotation.x) * L; this.cauda[0].rotation.x = 0.12 + gal * 0.85 + V * 0.03; this.cauda[0].rotation.z = sin(this.t * 1.9) * 0.14; this.cauda[1].rotation.x = gal * 0.35; this.cauda[1].rotation.z = sin(this.t * 1.9 - 0.7) * 0.2;
    this.no.position.set(p.x, p.y, p.z); this.no.rotation.y = rumo;
  }
}

export const GENTE = {
  campones: () => ({ h: sorte(1.65, 1.82), roupa: escolhe([0x8a5a3c, 0x6b6a45, 0x57616b]), roupa2: 0x4d4030, saia: 0.4, chapeu: ['palha', 0xc2a462], barba: escolhe([null, 0x5a4330]) }), camponesa: () => ({ h: sorte(1.58, 1.7), roupa: escolhe([0x8f4f42, 0x5f6f58, 0x7a5d75]), saia: 0.82, cabelo: ['longo', 0x4a3220], labios: 0xa65a4c, chapeu: ['touca', 0xd8cdb4] }),
  crianca: () => ({ h: 1.15, roupa: escolhe([0xb08a4a, 0x6c7f84]), saia: 0.45, chapeu: ['cabelo', 0x4a3524] }), mercador: () => ({ h: 1.78, barriga: 0.29, roupa: 0x7b2f35, roupa2: 0x3c2a2a, saia: 0.5, chapeu: ['barrete', 0x2f3f4a], barba: 0x6d4a2c, estilo: 'carro' }),
  febril: () => ({ h: sorte(1.6, 1.75), pele: 0xd9b7a0, roupa: escolhe([0xa39a80, 0x8d8b77]), saia: 0.85, chapeu: ['capuz', 0x857f68] }), monja: () => ({ h: 1.66, roupa: 0x4a5a46, saia: 0.9, chapeu: ['capuz', 0xd9d3bd] }),
  soldado: () => ({ h: 1.82, roupa: 0x54606a, roupa2: 0x33383c, ombro: 0x8d979b, saia: 0.36, chapeu: ['elmo', 0x7d878a], mao: alabarda, estilo: 'heroi' }), cortejo: () => ({ h: 1.76, pele: 0x9fb3a6, roupa: 0x3f4a4a, saia: 0.92, chapeu: ['capuz', 0x343e3f], magro: 0.85 }),
};
const LANTERNA = { quente: 0xffb45a, fria: 0x86ffd0 };

/** Uma caravana à espera no marco. Só avança quando a chamam; depois é preciso escoltá-la. */
export class Caravana {
  constructor(jogo) { this.jogo = jogo; this.g = []; this.livres = {}; this.fase = 'nada'; this.p = { x: 0, y: 0, z: 99 }; this.gentes = []; this.mortos = []; this.carro = this.#carroca(); }
  #carroca() { const l = [caixa(1.1, 0.12, 1.7, 0, 0.72, 0, 0x6d5136), caixa(0.08, 0.4, 1.7, -0.55, 0.95, 0, 0x5c432c), caixa(0.08, 0.4, 1.7, 0.55, 0.95, 0, 0x5c432c), caixa(0.07, 0.07, 1, -0.4, 0.85, 1.3, 0x5c432c), caixa(0.07, 0.07, 1, 0.4, 0.85, 1.3, 0x5c432c)]; for (let i = 0; i < 6; i++) l.push(bola(0.27, (i % 2) * 0.44 - 0.22, 1, -0.55 + Math.floor(i / 2) * 0.5, escolhe([0xb59f74, 0x9a8558, 0x7f8b67]), [1, 1.1, 0.9], 0)); for (const s of [-1, 1]) l.push(pinta(new T.TorusGeometry(0.4, 0.06, 4, 10).rotateY(Math.PI / 2).translate(s * 0.68, 0.45, 0), 0x3f2f20), caixa(0.05, 0.75, 0.06, s * 0.68, 0.45, 0, 0x3f2f20), caixa(0.05, 0.06, 0.75, s * 0.68, 0.45, 0, 0x3f2f20)); const m = this.jogo.cena.junta(l); m.matrixAutoUpdate = true; m.visible = false; return m; }
  #tira(t, luz) { const k = t + (luz ?? ''); let f = this.livres[k]?.pop(); if (!f) { f = new Figura({ ...GENTE[t](), ...(luz ? { lanterna: LANTERNA[luz], estilo: 'gente' } : {}) }); this.jogo.cena.s.add(f.no); } f.k = k; f.no.visible = true; f.rumo = null; f.qy = 0.92; f.j.q.position.y = 0.92; return f; }
  #poe(f) { f.no.visible = false; (this.livres[f.k] ??= []).push(f); }
  limpa(tudo = true) { for (const a of this.g) this.#poe(a.f); this.g = []; this.carro.visible = false; this.fase = 'nada'; this.d = null; if (tudo) { for (const a of [...this.gentes, ...this.mortos]) this.#poe(a.f); this.gentes = []; this.mortos = []; } }
  chega(d) { this.limpa(false); this.d = d; this.fase = 'vem'; this.p = { x: 0, y: 0, z: N.caravana.inicio }; this.espera = N.caravana.espera; this.visto = 0; this.g = d.gente.map((t, i) => ({ i, f: this.#tira(t, i === (d.carro ? 1 : 0) ? d.luz : null), dx: d.carro && !i ? 0 : i % 2 ? 0.9 : -0.9, dz: i * 0.75 + (d.carro && !i ? 0 : 0.4), p: { x: 0, y: 0, z: this.p.z + i }, v: 0 })); this.carro.visible = !!d.carro; }
  /** Partida retomada: a caravana volta ao sítio onde estava, só com quem ainda lá ia. */
  repoe(d, o) { this.chega(d); Object.assign(this, { fase: o.fase, espera: o.espera, visto: o.visto, trevas: o.trevas ?? 0 }); this.p.z = o.z; const fica = new Map(o.g.map((a) => [a[0], a])); for (const a of this.g) { const q = fica.get(a.i); if (q) { a.p.x = q[1]; a.p.z = q[2]; } else this.#poe(a.f); } this.g = this.g.filter((a) => fica.has(a.i)); }
  /** Quem já tinha entrado volta ao pátio. */
  recolhe(ks) { for (const k of ks) { const [t] = Object.keys(GENTE).filter((q) => k.startsWith(q)).sort((a, b) => b.length - a.length); if (!t) continue; const luz = LANTERNA[k.slice(t.length)] ? k.slice(t.length) : null; this.g = [{ f: this.#tira(t, luz), p: { x: 0, y: 0, z: 0 }, v: 0 }]; const antes = this.gentes.length; this.acolhe(true); const a = this.gentes[antes]; if (a) Object.assign(a.p, { x: a.casa.x, z: a.casa.z }); } }
  get exposta() { if (!this.d || this.d.falsa || this.p.z < -0.5) return false; return this.fase === 'anda' || this.fase === 'porta' || (this.fase === 'marco' && this.jogo.p.fogos[4] <= 0 && this.espera < N.caravana.medo); }
  get chamavel() { return this.fase === 'marco'; }
  maisPerto(p) { let r = null, m = 1e9; for (const a of this.g) { const d = longe(a.p, p); if (d < m) { m = d; r = a; } } return r; }
  perde(a) { if ((this.trevas ?? 0) > 0 || !this.exposta) return; const i = this.g.indexOf(a); if (i < 0) return; this.trevas = N.caravana.folga; this.g.splice(i, 1); a.k = 0; this.mortos.push(a); this.jogo.diz('perdeu', { p: a.p }); if (!this.g.length) this.jogo.vigilia.fecha('perdida'); }
  passo(dt) {
    this.trevas = Math.max(0, (this.trevas ?? 0) - dt); const C = N.caravana, P = this.jogo.p, aberto = P.gradeAlt > 0.85 || P.gradeHp <= 0; let v = 0;
    if (this.fase === 'vem') { v = -C.vel * 1.2; if (this.p.z <= C.marco) { this.fase = 'marco'; this.jogo.diz('marco', {}); } }
    else if (this.fase === 'marco') { this.espera -= dt; if (this.espera <= 0) this.jogo.vigilia.recusa(true); }
    else if (this.fase === 'anda') { v = -C.vel; if (this.p.z < 3.4 && !aberto) this.fase = 'porta'; if (this.p.z < -5) return this.jogo.vigilia.fecha('entrou'); }
    else if (this.fase === 'porta') { if (aberto) this.fase = 'anda'; }
    else if (this.fase === 'volta') { v = C.vel; if (this.p.z > 74) return this.jogo.vigilia.fecha('foi'); }
    this.p.z += v * dt; const perto = this.p.z < 6 ? 0.75 : 1;
    for (const a of this.g) { const x = a.dx * perto, z = this.p.z + a.dz * (v > 0 ? -1 : 1), dx = x - a.p.x, dz = z - a.p.z, d = Math.hypot(dx, dz), s = Math.min(C.vel * 1.6, d * 5); if (d > 0.02) { a.p.x += (dx / d) * s * dt; a.p.z += (dz / d) * s * dt; } a.v = v ? Math.abs(v) : s; a.rumo = v > 0 ? 0 : Math.PI; }
    for (const a of this.gentes) { const q = a.via ?? a.casa, dx = q.x - a.p.x, dz = q.z - a.p.z, d = Math.hypot(dx, dz); if (d > 0.3) { a.p.x += (dx / d) * 2.2 * dt; a.p.z += (dz / d) * 2.2 * dt; a.rumo = Math.atan2(dx, dz); a.v = 2.2; } else if (a.via) a.via = null; else { a.v = 0; a.rumo = a.casa.r; } }
    for (let i = this.mortos.length - 1; i >= 0; i--) { const a = this.mortos[i]; a.k += dt; if (a.k > 9) { this.#poe(a.f); this.mortos.splice(i, 1); } }
  }
  /** Quem entra fica no pátio, à volta do abrigo. */
  acolhe() { for (const a of this.g) { const i = this.gentes.length; if (i >= 9) { this.#poe(a.f); continue; } a.casa = { x: [-3, 3.2, -5, 5.6, -6.6, 7, -2, 2.2, -8][i], z: -15.6 + (i % 3) * 0.8, r: [0.4, -0.4, 0.7, -0.7, 1, -1, 0, 0, 1][i] }; this.gentes.push(a); } this.g = []; this.carro.visible = false; }
  anima(dt) { for (const a of [...this.g, ...this.gentes]) { a.f.anda(dt, a.v); a.f.anima(dt, a.p, a.rumo ?? Math.PI); } for (const a of this.mortos) { a.f.age('morto', a.k); a.f.anima(dt, a.p, a.rumo ?? 0); } if (this.carro.visible && this.g[0]) { this.carro.position.set(this.g[0].p.x, 0, this.g[0].p.z - 1.45); this.carro.rotation.y = Math.PI; } }
}

/** A gente da Portagem: anda pelas ruas de dia, recolhe-se à noite. Quem tem ofício fica no seu posto e fala. */
const VIZINHOS = ['campones', 'camponesa', 'campones', 'crianca', 'camponesa', 'monja', 'campones', 'mercador', 'camponesa', 'soldado', 'crianca', 'campones'];
export const OFICIOS = {
  ferreira: { nome: 'Urraca, a ferreira', p: { x: 13.7, z: -17.1, r: -PI / 2 }, forma: () => ({ h: 1.74, ombros: 1.05, pele: 0xb07a55, cabelo: ['tranca', 0x3a2216], roupa: 0x6a4a35, roupa2: 0x33291f, saia: 0.5, manga: 0xb07a55, manguito: 0x4d3120, mao: martelo, tronco: () => [macio(new T.CylinderGeometry(0.19, 0.235, 0.42, 14, 1, true, -1.05, 2.1).scale(1, 1, 0.8).translate(0, 0.22, 0.012), 0x59402c, 0.35)] }) },
  boticaria: { nome: 'Irmã Aldonça, boticária', p: { x: -13.7, z: -17.1, r: PI / 2 }, forma: () => ({ h: 1.64, roupa: 0x4a5a46, saia: 0.9, chapeu: ['capuz', 0xd9d3bd], lanterna: 0x86ffd0 }) },
  deao: { nome: 'O deão da Sé', p: { x: 2.6, z: -83.4, r: 0 }, forma: () => ({ h: 1.78, pele: 0xd9b08f, cabelo: ['tonsura', 0xb8b2a6], barba: 0xc9c4b8, barbaL: 1.5, roupa: 0x5a1f22, roupa2: 0x2a1718, saia: 0.95, barra: 0xa88a45, gola: 0xa88a45, mao: cajado }) },
  taberneiro: { nome: 'Tomé, da taberna', p: { x: -9.6, z: -50.2, r: 0.6 }, forma: () => ({ h: 1.72, barriga: 0.31, pele: 0xd0956e, barba: 0x5a3520, cabelo: ['calvo', 0x5a3520], roupa: 0x8a6a3a, roupa2: 0x3b3027, saia: 0.4 }) },
};
export class Povo {
  constructor(jogo) {
    this.jogo = jogo; const s = jogo.cena.s; this.l = VIZINHOS.map((t, i) => { const f = new Figura({ ...GENTE[t](), ...(i % 4 === 1 ? { lanterna: LANTERNA.quente } : {}) }), n = (i * 5 + 2) % RUAS.n.length; s.add(f.no); return { f, p: { x: RUAS.n[n].x + sorte(-1, 1), y: 0, z: RUAS.n[n].z + sorte(-1, 1) }, n, vai: n, d: [sorte(-1.4, 1.4), sorte(-1.4, 1.4)], v: 0, esp: sorte(0, 6), rumo: 0, vel: t === 'crianca' ? 2.4 : sorte(1.05, 1.5) }; });
    this.oficios = Object.entries(OFICIOS).map(([k, o]) => { const f = new Figura(o.forma()); s.add(f.no); const p = { x: o.p.x, y: 2, z: o.p.z, raio: 0.3 }; p.y = jogo.cena.sol.chao(p); return { k, f, p, r: o.p.r }; });
  }
  get recolhidos() { const f = this.jogo.p.fase; return f === 'noite' || f === 'fim'; }
  passo(dt) {
    if (this.recolhidos || this.jogo.heroi.p.z > 60) return; for (const a of this.l) {
      if (a.esp > 0) { a.esp -= dt; a.v = 0; continue; } const o = RUAS.n[a.vai], dx = o.x + a.d[0] - a.p.x, dz = o.z + a.d[1] - a.p.z, d = Math.hypot(dx, dz); if (d < 0.5) { const vz = RUAS.viz[a.vai], q = vz.length > 1 ? vz.filter((n) => n !== a.n) : vz; a.n = a.vai; a.vai = escolhe(q); if (Math.random() < 0.22) a.esp = sorte(2, 9); continue; }
      const h = this.jogo.heroi.p, perto = Math.hypot(h.x - a.p.x, h.z - a.p.z) < 1.1; a.v = perto ? 0 : a.vel * (this.jogo.p.fase === 'preparo' ? 1.5 : 1); a.rumo = Math.atan2(dx, dz); a.p.x += (dx / d) * a.v * dt; a.p.z += (dz / d) * a.v * dt; const nx = a.p.x, nz = a.p.z; a.p.raio = 0.35; this.jogo.cena.sol.afasta(a.p); if (Math.hypot(a.p.x - nx, a.p.z - nz) > a.v * dt * 0.9) { a.preso = (a.preso ?? 0) + dt; if (a.preso > 2.5) { a.preso = 0; a.p.x = o.x; a.p.z = o.z; } } else a.preso = 0;
    }
  }
  anima(dt) {
    const o = this.jogo.heroi.p, menu = this.jogo.p.fase === 'menu'; for (const a of this.l) { const ve = !menu && !this.recolhidos && longe(a.p, o) < 62; a.f.no.visible = ve; if (ve) { a.f.anda(dt, a.v); a.f.anima(dt, a.p, a.rumo); } }
    for (const a of this.oficios) { const d = longe(a.p, o), ve = !menu && d < 62; a.f.no.visible = ve; if (ve) { a.f.anda(dt, 0); a.f.anima(dt, a.p, d < 5 ? Math.atan2(o.x - a.p.x, o.z - a.p.z) : a.r); } }
  }
}

/** O porteiro no cabrestante e as besteiras da muralha. */
export class Guarnicao {
  constructor(jogo) { this.jogo = jogo; const c = jogo.cena.s; this.porteiro = new Figura({ h: 1.72, barriga: 0.26, roupa: 0x5e6b4d, roupa2: 0x3b3428, saia: 0.4, barba: 0xb9b1a0, chapeu: ['touca', 0x8a4a35] }); c.add(this.porteiro.no); const arco = () => [caixa(0.05, 0.07, 0.7, 0, 0, 0.25, 0x5a4129), caixa(0.75, 0.04, 0.04, 0, 0, 0.52, 0x8d979b)]; this.b = [0, 1].map(() => { const f = new Figura({ h: 1.7, roupa: 0x9a7a35, roupa2: 0x3b3428, saia: 0.38, chapeu: ['elmo', 0x7d878a], mao: arco }); c.add(f.no); return { f, t: 1, r: 0 }; }); const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)); this.risco = new T.Line(g, new T.LineBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0 })); this.risco.frustumCulled = false; c.add(this.risco); }
  passo(dt) {
    const j = this.jogo, P = j.p; this.risco.material.opacity = Math.max(0, this.risco.material.opacity - dt * 5); if (!P.melhorias.has('besta') || P.fogos[0] <= 0 || P.fase !== 'noite') return;
    this.b.forEach((b, i) => { b.t -= dt; if (b.t > 0) return; const o = { x: i ? 9 : -9, y: N.muro.h + 1.4, z: -0.9 }; let a = null, m = 24; for (const x of j.bestas.vivas) { if (x.est === 'sobe' || x.p.z < 1) continue; const d = longe(o, x.p); if (d < m) { m = d; a = x; } } if (!a) { b.t = 0.4; return; } b.t = 3.4; b.r = Math.atan2(a.p.x - o.x, a.p.z - o.z); const v = this.risco.geometry.attributes.position; v.setXYZ(0, o.x, o.y, o.z); v.setXYZ(1, a.p.x, 1.2, a.p.z); v.needsUpdate = true; this.risco.material.opacity = 0.9; j.bestas.fere(a, 1, o, 2); j.diz('virote', { p: o }); });
  }
  anima(dt) { const P = this.jogo.p, mexe = Math.abs(P.gradeAlvo - P.gradeAlt) > 0.02, f = this.porteiro; f.anda(dt, 0); if (mexe) f.age('manivela', 0); f.anima(dt, { x: 4.6, y: 0, z: -4.35 }, 0); const on = P.melhorias.has('besta'); this.b.forEach((b, i) => { b.f.no.visible = on; if (on) { b.f.anda(dt, 0); b.f.age('besta', 0); b.f.anima(dt, { x: i ? 9 : -9, y: N.muro.h, z: -1 }, b.r); } }); }
}
