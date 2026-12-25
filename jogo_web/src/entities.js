// entities.js — figuras articuladas feitas em código, as bestas do paul, as caravanas e a gente da Portagem.
import * as T from 'three';
import { N, FOGOS, prende, longe, sorte, vira, escolhe } from './core.js';
import { pinta, caixa, tubo, funde, ABRIGO } from './world.js';

const CM = N.calcada.meia, JUNTAS = ['q', 'tr', 'cab', 'bD', 'aD', 'bE', 'aE', 'pD', 'cD', 'pE', 'cE'];
const bola = (r, x, y, z, c, e = [1, 1, 1], d = 1) => pinta(new T.IcosahedronGeometry(r, d).scale(...e).translate(x, y, z), c, 0.03);
let sombraMat = null, sombraGeo = null;

/** Cabeças e chapéus. Cada um devolve geometrias já no referencial da cabeça. */
const CHAPEU = {
  elmo: (c) => [pinta(new T.SphereGeometry(0.155, 9, 5, 0, 6.3, 0, 1.6).translate(0, 0.2, 0), c), pinta(new T.CylinderGeometry(0.17, 0.27, 0.05, 11).translate(0, 0.21, 0), c), caixa(0.03, 0.12, 0.3, 0, 0.33, 0, c)],
  capuz: (c) => [pinta(new T.SphereGeometry(0.19, 8, 6, 0.55, 5.2).rotateY(Math.PI / 2).translate(0, 0.16, -0.02), c), pinta(new T.ConeGeometry(0.13, 0.28, 6).rotateX(-1.1).translate(0, 0.27, -0.16), c), pinta(new T.CylinderGeometry(0.15, 0.27, 0.16, 8).translate(0, 0, 0), c)],
  palha: (c) => [pinta(new T.ConeGeometry(0.34, 0.2, 10).translate(0, 0.32, 0), c)],
  touca: (c) => [pinta(new T.SphereGeometry(0.165, 8, 6, 0, 6.3, 0, 1.9).rotateX(-0.45).translate(0, 0.17, -0.02), c)],
  barrete: (c) => [pinta(new T.CylinderGeometry(0.12, 0.16, 0.13, 8).translate(0, 0.31, 0), c), pinta(new T.CylinderGeometry(0.2, 0.2, 0.03, 9).translate(0, 0.26, 0), c)],
  cabelo: (c) => [pinta(new T.SphereGeometry(0.16, 8, 6, 0, 6.3, 0, 1.75).rotateX(-0.5).translate(0, 0.17, -0.01), c)],
};

/** Corpo articulado com 11 juntas. As poses são alvos; as juntas perseguem-nos, por isso tudo se mistura sem clipes. */
export class Figura {
  constructor(d) {
    const e = d.h / 1.8; this.no = new T.Group(); this.corpo = new T.Group(); this.corpo.scale.set(e * (d.largo ?? 1), e, e * (d.largo ?? 1)); this.no.add(this.corpo);
    this.mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }); this.j = {}; this.alvo = {}; this.fase = Math.random() * 6; this.brilho = 0; this.capaV = 0;
    const pele = d.pele ?? 0xc99a76, r = d.roupa, r2 = d.roupa2 ?? 0x3d3329, junta = (n, pai, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); pai.add(g); this.j[n] = g; this.alvo[n] = [0, 0, 0]; return g; };
    const malha = (pai, l) => { const m = new T.Mesh(funde(l), this.mat); m.castShadow = !!d.sombra; m.receiveShadow = false; pai.add(m); return m; };
    const q = junta('q', this.corpo, 0, 0.92, 0), tr = junta('tr', q, 0, 0.03, 0), cab = junta('cab', tr, 0, 0.56, 0);
    const barriga = d.barriga ?? 0.2, anca = [pinta(new T.CylinderGeometry(barriga, 0.18, 0.16, 8).scale(1, 1, 0.75), r2)];
    if (d.saia) anca.push(pinta(new T.CylinderGeometry(barriga * 0.95, d.saia > 0.7 ? 0.36 : 0.29, d.saia, 9, 1, true).scale(1, 1, 0.82).translate(0, -d.saia / 2 + 0.06, 0), r, 0.05)); malha(q, anca);
    const t = [pinta(new T.CylinderGeometry(0.235, barriga * 0.98, 0.46, 8).scale(1, 1, 0.66).translate(0, 0.26, 0), r, 0.04), tubo(0.075, 0.09, 0.12, 0, 0.53, 0, pele, 6), caixa(barriga * 2.02, 0.06, 0.3, 0, 0.05, 0, 0x2b2119)];
    for (const s of [-1, 1]) t.push(bola(0.095, s * 0.225, 0.42, 0, d.ombro ?? r, [1, 0.9, 0.95])); if (d.tronco) t.push(...d.tronco()); malha(tr, t);
    const c = [bola(0.135, 0, 0.16, 0, pele, [0.9, 1.08, 0.98]), pinta(new T.ConeGeometry(0.026, 0.07, 4).rotateX(1.35).translate(0, 0.145, 0.145), pele)]; if (d.barba) c.push(pinta(new T.ConeGeometry(0.1, 0.2, 6).rotateX(Math.PI).translate(0, 0.02, 0.07), d.barba));
    if (!d.olhos) for (const s of [-1, 1]) c.push(caixa(0.028, 0.02, 0.015, s * 0.05, 0.185, 0.125, 0x1b1512)); if (d.chapeu) c.push(...CHAPEU[d.chapeu[0]](d.chapeu[1])); if (d.cabeca) c.push(...d.cabeca()); malha(cab, c);
    if (d.olhos) { const m = new T.Mesh(funde([-1, 1].map((s) => pinta(new T.SphereGeometry(0.024, 5, 4).translate(s * 0.052, 0.18, 0.125), d.olhos))), new T.MeshBasicMaterial({ vertexColors: true })); cab.add(m); }
    for (const [L, s] of [['D', -1], ['E', 1]]) {
      const b = junta(`b${L}`, tr, s * 0.25, 0.42, 0), a = junta(`a${L}`, b, 0, -0.29, 0), p = junta(`p${L}`, q, s * 0.1, -0.02, 0), k = junta(`c${L}`, p, 0, -0.43, 0), mg = d.magro ?? 1;
      malha(b, [tubo(0.075 * mg, 0.058 * mg, 0.3, 0, -0.14, 0, d.manga ?? r, 6)]); malha(a, [tubo(0.057 * mg, 0.042 * mg, 0.26, 0, -0.12, 0, d.punho ?? d.manga ?? r, 6), bola(0.052, 0, -0.28, 0, d.luva ?? pele, [0.8, 1.15, 1], 0), ...(d.garras ? [-1, 0, 1].map((i) => pinta(new T.ConeGeometry(0.012, 0.13, 3).rotateX(Math.PI).translate(i * 0.025, -0.37, 0.02), 0xcfd6bd)) : [])]);
      malha(p, [tubo(0.09 * mg, 0.066 * mg, 0.44, 0, -0.21, 0, d.calca ?? r2, 6)]); malha(k, [tubo(0.066 * mg, 0.048 * mg, 0.42, 0, -0.21, 0, d.bota ?? 0x33271c, 6), caixa(0.1, 0.08, 0.24, 0, -0.435, 0.05, d.bota ?? 0x33271c)]);
    }
    if (d.mao) { this.arma = new T.Group(); this.arma.position.set(0, -0.28, 0); this.j.aD.add(this.arma); malha(this.arma, d.mao()); }
    if (d.lanterna) { const g = new T.Group(); g.position.set(0, -0.33, 0.02); this.j.aE.add(g); g.rotation.x = 1.3; malha(g, [tubo(0.05, 0.06, 0.03, 0, -0.3, 0, 0x2f3434), tubo(0.02, 0.07, 0.06, 0, -0.1, 0, 0x2f3434)]); const v = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.16, 6).translate(0, -0.2, 0), new T.MeshBasicMaterial({ color: d.lanterna })), h = new T.Sprite(new T.SpriteMaterial({ map: halo(), color: d.lanterna, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 })); h.position.y = -0.2; h.scale.setScalar(1.3); g.add(v, h); this.temLanterna = true; }
    if (d.capa) { this.capa = []; let pai = tr, y = 0.45, z = -0.15; for (let i = 0; i < 3; i++) { const g = new T.Group(); g.position.set(0, y, z); pai.add(g); malha(g, [pinta(new T.CylinderGeometry(0.22 + i * 0.045, 0.265 + i * 0.05, 0.36, 7, 1, true, 1.75, 2.8).scale(1, 1, 0.4).translate(0, -0.17, 0.06), d.capa, 0.05)]); g.children[0].material = this.capaMat ??= Object.assign(this.mat.clone(), { side: T.DoubleSide }); this.capa.push(g); pai = g; y = -0.33; z = 0; } }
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
    else if (nome === 'ferido') this.põe({ tr: [-0.35, 0.3], cab: [0.4], bD: [-0.4, 0, -0.6], aD: [-0.9], bE: [-0.4, 0, 0.6], aE: [-0.9] });
    else if (nome === 'agarra') { const a = k < 0.55 ? k / 0.55 : 1 - prende((k - 0.55) / 0.12, 0, 1), b = this.estilo === 'quatro'; this.põe(b ? { tr: [1.42 - a * 0.9], cab: [-0.9], bD: [-1.6 - a * 1, 0, -0.3], bE: [-1.6 - a * 1, 0, 0.3] } : { tr: [0.6 - a * 0.95, 0], cab: [a * 0.3 - 0.3], bD: [-1 - a * 1.75, 0, -0.2], aD: [-0.2 - a * 0.4], bE: [-1 - a * 1.6, 0, 0.2], aE: [-0.2 - a * 0.5] }); }
    else if (nome === 'morto') { this.qy = 0.92 - prende(k * 1.6, 0, 1) ** 2 * 0.74; this.põe({ q: [-1.45 * prende(k * 1.5, 0, 1)], tr: [-0.05, 0.2], cab: [0.1, 0.5], bD: [-0.4, 0, -1.1], aD: [-0.3], bE: [0.1, 0, 0.9], aE: [-0.5], pD: [-0.3, 0, -0.15], cD: [0.6], pE: [0.05, 0, 0.1], cE: [0.1] }); }
    else if (nome === 'manivela') { const c = performance.now() * 0.006; this.põe({ tr: [0.35 + Math.sin(c) * 0.15], bD: [-1.2 + Math.sin(c) * 0.4], aD: [-0.5], bE: [-1.2 - Math.sin(c) * 0.4], aE: [-0.5] }); }
    else if (nome === 'besta') this.põe({ tr: [0.05, -0.3], cab: [0, 0.3], bD: [-1.35, 0, 0.1], aD: [-0.3], bE: [-1.3, 0, -0.3], aE: [-0.25] });
  }
  anima(dt, p, rumo, ritmo = 13) {
    this.rumo = this.rumo === null ? rumo : vira(this.rumo, rumo, 12 * dt); this.no.position.set(p.x, p.y, p.z); this.no.rotation.y = this.rumo; const k = 1 - Math.exp(-ritmo * dt);
    for (const n of JUNTAS) { const r = this.j[n].rotation, a = this.alvo[n]; r.x += (a[0] - r.x) * k; r.y += (a[1] - r.y) * k; r.z += (a[2] - r.z) * k; } this.j.q.position.y += (this.qy - this.j.q.position.y) * k;
    if (this.capa) { const v = this.no.userData.v ?? 0; this.capaV += (v * 0.13 + Math.sin(performance.now() * 0.002) * 0.04 - this.capaV) * (1 - Math.exp(-6 * dt)); this.capa.forEach((c, i) => { c.rotation.x = this.capaV * (0.75 - i * 0.12) + 0.05 - (i ? 0 : this.j.tr.rotation.x * 0.7); }); }
    if (this.brilho > 0) { this.brilho = Math.max(0, this.brilho - dt * 5); this.mat.emissive.setRGB(0.9 * this.brilho, 0.35 * this.brilho, 0.18 * this.brilho); }
  }
}
let _halo = null; function halo() { if (_halo) return _halo; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.25, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (_halo = new T.CanvasTexture(c)); }

/** Alabarda: haste ao longo de +z da mão, lâmina na ponta. */
export const alabarda = () => [pinta(new T.CylinderGeometry(0.022, 0.024, 2.3, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5), 0x6b4b2e), pinta(new T.ConeGeometry(0.035, 0.42, 4).rotateX(Math.PI / 2).translate(0, 0, 1.84), 0xc9d2cc), pinta(new T.CylinderGeometry(0.21, 0.13, 0.03, 3, 1).rotateZ(Math.PI / 2).rotateX(0.3).scale(1, 1, 1.25).translate(0, -0.15, 1.45), 0xc9d2cc), pinta(new T.ConeGeometry(0.045, 0.2, 4).translate(0, 0.12, 1.48), 0x9ea8a2), caixa(0.07, 0.07, 0.26, 0, 0, 1.45, 0x3a4040), caixa(0.05, 0.3, 0.02, 0.0, -0.17, 1.18, 0xb8472f)];
const algas = (n, h) => () => Array.from({ length: n }, () => { const a = sorte(0, 6.28); return caixa(0.035, sorte(0.15, h), 0.02, Math.cos(a) * 0.23, sorte(0.1, 0.42) - h / 3, Math.sin(a) * 0.17, escolhe([0x4c5f33, 0x5f7040, 0x37492c]), sorte(-0.3, 0.3)); });
const FORMA = {
  afogado: () => ({ h: sorte(1.65, 1.85), pele: escolhe([0x8fa69a, 0x7f988f, 0x9aa893]), roupa: escolhe([0x4b5a50, 0x5b5546, 0x44545c]), roupa2: 0x3b4038, magro: 0.82, saia: 0.36, olhos: 0xd9ffe0, garras: true, estilo: 'morto', tronco: algas(9, 0.45), chapeu: escolhe([null, ['cabelo', 0x2d3a2f], ['touca', 0x5c6357], null]), bota: 0x7f958b }),
  rastejo: () => ({ h: 1.7, pele: 0x9fb0a0, roupa: 0x87998b, roupa2: 0x5a665a, magro: 0.7, olhos: 0xffe9a0, garras: true, estilo: 'quatro', tronco: () => Array.from({ length: 6 }, (_, i) => pinta(new T.ConeGeometry(0.035, 0.17, 4).rotateX(-1.7).translate(0, 0.08 + i * 0.075, -0.2), 0xd0d6be)), bota: 0x8b9c8e }),
  sineiro: () => ({ h: 2.1, pele: 0x6f857e, roupa: 0x33403f, roupa2: 0x232c2c, saia: 0.9, olhos: 0x9dfff0, chapeu: ['capuz', 0x2b3737], estilo: 'vara', mao: () => [pinta(new T.CylinderGeometry(0.025, 0.03, 2, 5).rotateX(Math.PI / 2).translate(0, 0, 0.45), 0x4a3b2c), caixa(0.05, 0.42, 0.05, 0, -0.18, 1.4, 0x4a3b2c), pinta(new T.CylinderGeometry(0.07, 0.19, 0.32, 8).rotateX(Math.PI / 2).translate(0, -0.36, 1.18), 0x7c6a35)] }),
  casco: () => ({ h: 2.3, largo: 1.35, barriga: 0.34, pele: 0x7d8f84, roupa: 0x53483a, roupa2: 0x3b352b, olhos: 0xffc27a, garras: true, estilo: 'morto', saia: 0.4, tronco: () => [pinta(new T.CylinderGeometry(0.31, 0.33, 0.5, 9).scale(1, 1, 0.85).translate(0, 0.22, -0.02), 0x6b5239, 0.09), pinta(new T.TorusGeometry(0.33, 0.022, 4, 10).rotateX(Math.PI / 2).scale(1, 1, 0.85).translate(0, 0.36, 0), 0x3a4040), pinta(new T.TorusGeometry(0.34, 0.022, 4, 10).rotateX(Math.PI / 2).scale(1, 1, 0.85).translate(0, 0.08, 0), 0x3a4040), ...Array.from({ length: 12 }, () => { const a = sorte(0, 6.28); return pinta(new T.ConeGeometry(0.045, 0.07, 5).translate(Math.cos(a) * 0.3, sorte(0.1, 0.5), Math.sin(a) * 0.26), 0xc5c4a8); })], bota: 0x5c6a60 }),
  barqueiro: () => ({ h: 3.5, largo: 1.1, barriga: 0.25, pele: 0x59706c, roupa: 0x2b2f33, roupa2: 0x1c2023, saia: 0.95, olhos: 0xff6a3a, chapeu: ['palha', 0x6a6242], barba: 0x4c5f42, estilo: 'vara', tronco: algas(22, 0.7), lanterna: 0x7dffc0, capa: 0x23282b, mao: () => [pinta(new T.CylinderGeometry(0.028, 0.03, 2.5, 6).rotateX(Math.PI / 2).translate(0, 0, 0.55), 0x5a4632), pinta(new T.BoxGeometry(0.05, 0.26, 0.8).translate(0, 0, 2), 0x66503a, 0.08)] }),
};

/** Bestas do paul. Preferem o escuro: à luz andam devagar e sofrem mais. */
export class Bestas {
  constructor(jogo) { this.jogo = jogo; this.l = []; this.livres = {}; for (const [t, n] of [['afogado', 6], ['rastejo', 3], ['sineiro', 1], ['casco', 1], ['barqueiro', 1]]) this.livres[t] = Array.from({ length: n }, () => this.#faz(t)); }
  #faz(t) { const f = new Figura(FORMA[t]()); f.no.visible = false; this.jogo.cena.s.add(f.no); return f; }
  get vivas() { return this.l.filter((b) => b.hp > 0); }
  limpa() { for (const b of this.l) { b.f.no.visible = false; this.livres[b.t].push(b.f); } this.l = []; }
  /** Sobe da água na berma, ou aparece ao fundo da calçada. */
  nasce(t, x, z, daAgua = true) {
    if (this.vivas.length >= N.maxBestas && t !== 'barqueiro') return null; const c = N.bestas[t], f = this.livres[t].pop() ?? this.#faz(t); f.no.visible = true; f.rumo = null; f.brilho = 0; f.mat.emissive.setRGB(0, 0, 0); f.corpo.position.y = 0; f.corpo.scale.y = f.h / 1.8;
    const b = { t, c, f, hp: c.hp, p: { x, y: daAgua ? -1.7 : 0, z, raio: c.raio }, rumo: Math.PI, est: daAgua ? 'sobe' : 'anda', k: 0, esp: sorte(0.2, 1), kx: 0, kz: 0, alvo: null, pensa: 0, v: 0, lado: sorte(-1, 1), badala: 5, desv: 0, rel: 0, ux: x, uz: z };
    this.l.push(b); if (daAgua) this.jogo.diz('salpico', { p: b.p }); return b;
  }
  aLuz(p) { const g = this.jogo.p.fogos; for (let i = 1; i < 5; i++) if (g[i] > 0 && Math.hypot(FOGOS[i].x - p.x, FOGOS[i].z - p.z) < N.fogo.raio) return true; return false; }
  fere(b, dano, o, forca, tipo = 'golpe') {
    if (b.hp <= 0 || b.est === 'sobe') return false; const luz = this.aLuz(b.p); b.hp -= dano + (luz && tipo !== 'empurrao' ? 1 : 0); b.f.brilho = 1; const d = Math.max(0.2, longe(b.p, o)), k = forca * b.c.recuo; b.kx += ((b.p.x - o.x) / d) * k; b.kz += ((b.p.z - o.z) / d) * k;
    if (b.hp > 0) { if (b.c.recuo > 0.5 || (tipo === 'empurrao' && b.c.recuo > 0)) { b.est = 'tonta'; b.k = tipo === 'empurrao' ? 0.75 : 0.36; } this.jogo.diz('acerto', { p: b.p, luz, tipo }); } else this.#morre(b, 'golpe'); return true;
  }
  #morre(b, como) { b.hp = 0; b.est = 'morta'; b.k = 0; b.como = como; this.jogo.p.abates++; this.jogo.diz('morre', { b, p: b.p, como }); }
  passo(dt) {
    const j = this.jogo, P = j.p; this.atacam = this.l.reduce((s, b) => s + (b.est === 'arma' && b.alvo === 'heroi' ? 1 : 0), 0);
    for (const b of this.l) if (b.hp > 0) this.#vive(b, dt, j, P);
    const v = this.vivas; for (let i = 0; i < v.length; i++) for (let k = i + 1; k < v.length; k++) { const a = v[i].p, b = v[k].p, dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), r = a.raio + b.raio; if (d < r && d > 1e-4 && Math.abs(a.y - b.y) < 1) { const q = ((r - d) / d) * 0.3; a.x += dx * q; a.z += dz * q; b.x -= dx * q; b.z -= dz * q; } }
    for (let i = this.l.length - 1; i >= 0; i--) { const b = this.l[i]; if (b.est !== 'morta') continue; b.k += dt; if (b.como === 'agua') { b.p.x += b.kx * dt; b.vy = (b.vy ?? 2) - 16 * dt; b.p.y += b.vy * dt; if (b.p.y < -0.75 && !b.ch) { b.ch = true; j.diz('salpico', { p: b.p, forte: true }); } } else if (b.k > 1.6) b.p.y -= dt * 0.7; if (b.k > 3) { b.f.no.visible = false; this.livres[b.t].push(b.f); this.l.splice(i, 1); } }
  }
  #pensa(b, j, P) {
    const h = j.heroi, c = j.caravana, dh = longe(b.p, h.p), perto = Math.abs(b.p.y - h.p.y) < 1.5 && h.hp > 0, dentro = b.p.z < -0.4;
    if (dentro) { b.alvo = perto && dh < 6.5 && h.p.z < 1 ? 'heroi' : 'abrigo'; return; }
    if (b.t === 'sineiro') { let m = 99; b.fogo = 0; for (let i = 1; i < 5; i++) { const d = Math.hypot(FOGOS[i].x - b.p.x, FOGOS[i].z - b.p.z); if (P.fogos[i] > 0 && d < m) { m = d; b.fogo = i; } } if (b.fogo && !(perto && dh < 2.6)) { b.alvo = 'fogo'; return; } }
    if (c.exposta && longe(b.p, c.p) < 10 && !(perto && dh < 3) && b.t !== 'barqueiro') { b.alvo = 'caravana'; return; }
    b.alvo = perto && dh < (b.t === 'casco' ? 5 : b.t === 'barqueiro' ? 9 : 10) && (h.p.z > 0.4 || P.gradeAlt > 0.6) ? 'heroi' : 'grade';
  }
  #meta(b, j, P) {
    const h = j.heroi, c = j.caravana;
    if (b.alvo === 'heroi') return { x: h.p.x, z: h.p.z, r: b.c.alcance, faz: () => { const d = longe(b.p, h.p); if (d < b.c.alcance + 0.75 && Math.abs(h.p.y - b.p.y) < 1.5) h.sofre(b.c.dano, b.p, b.t === 'barqueiro' ? 13 : 6); } };
    if (b.alvo === 'caravana') { const a = c.maisPerto(b.p); return a && { x: a.p.x, z: a.p.z, r: b.c.alcance, faz: () => { if (longe(b.p, a.p) < b.c.alcance + 0.8) c.perde(a); } }; }
    if (b.alvo === 'fogo') { const f = FOGOS[b.fogo]; return { x: f.x, z: f.z, r: 2.4, faz: () => { P.fogos[b.fogo] = Math.max(0, P.fogos[b.fogo] - b.c.apaga); j.diz('badalada', { p: b.p }); if (P.fogos[b.fogo] === 0) j.diz('apagou', { i: b.fogo }); } }; }
    if (b.alvo === 'abrigo') return { x: ABRIGO.x + b.lado * 2.4, z: ABRIGO.z + 0.4, r: 0.7, olha: Math.PI, faz: () => j.vigilia.atacamAbrigo(b.t === 'casco' || b.t === 'barqueiro' ? 2 : 1) };
    if (P.gradeAlt > 0.6 || P.gradeHp <= 0) return b.p.z > 2.8 && Math.abs(b.p.x) > 1.6 ? { x: b.lado, z: 2.4, r: 0.3 } : { x: b.lado * 1.2, z: -4, r: 0.4 };
    return { x: b.lado * 1.9, z: 0.55 + b.c.raio * 0.5, r: 0.75, olha: Math.PI, faz: () => j.vigilia.batemNaGrade(b.c.grade) };
  }
  #vive(b, dt, j, P) {
    const p = b.p; b.esp -= dt; b.v = 0; b.k = Math.max(0, b.k - dt);
    if (b.est === 'sobe') { p.y += dt * 1.5; const alvo = Math.sign(p.x) * (CM - 0.7); if (p.y > -0.4) p.x += (alvo - p.x) * dt * 4; b.rumo = p.x > 0 ? -Math.PI / 2 : Math.PI / 2; if (p.y >= 0) { p.y = 0; b.est = 'anda'; } return; }
    const luz = this.aLuz(p); if (luz && Math.random() < dt * 5) j.cena.solta(p.x, p.y + b.c.h * 0.6, p.z, 1, [0.75, 0.85, 0.8], { f: 0.5, tam: 0.3, vida: 0.9, sobe: 2.5, g: -0.5, a: 0.16 });
    b.pensa -= dt; if (b.pensa <= 0 && b.est !== 'arma') { b.pensa = 0.3; this.#pensa(b, j, P); }
    if (b.est === 'tonta') { if (b.k <= 0) b.est = 'anda'; }
    else if (b.est === 'arma') { b.g += dt; const a = b.c.aviso; if (!b.deu && b.g >= a) { b.deu = true; this.#meta(b, j, P)?.faz?.(); if (b.t === 'barqueiro') j.diz('estrondo', { p }); } if (b.g > a * 1.7) b.est = 'anda'; }
    else {
      const m = this.#meta(b, j, P);
      if (m) {
        const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz);
        if (d <= m.r) { b.rumo = m.olha ?? Math.atan2(dx, dz); if (m.faz && b.esp <= 0 && (b.alvo !== 'heroi' || this.atacam < N.atacantes || b.t === 'barqueiro')) { b.est = 'arma'; b.g = 0; b.deu = false; b.esp = b.c.ritmo; if (b.alvo === 'heroi') this.atacam++; j.diz('ameaca', { b, p }); } }
        else { let a = Math.atan2(dx, dz); if (b.desv > 0) { b.desv -= dt; a += b.vira * 1.25; } b.rumo = a; b.v = b.c.vel * (luz ? 0.62 : 1) * (b.t === 'rastejo' && d > 5 ? 1.15 : 1); p.x += Math.sin(a) * b.v * dt; p.z += Math.cos(a) * b.v * dt; b.rel += dt; if (b.rel > 1) { if (Math.hypot(p.x - b.ux, p.z - b.uz) < 0.4) { b.desv = 0.8; b.vira = -(b.vira ?? 1); } b.rel = 0; b.ux = p.x; b.uz = p.z; } }
      }
    }
    p.x += b.kx * dt; p.z += b.kz * dt; const f = Math.exp(-4.5 * dt); b.kx *= f; b.kz *= f;
    // Fora da berma: só um empurrão forte atira ao paul; a andar não caem.
    if (p.z > 1.3 && Math.abs(p.x) > CM - 0.1) { if (Math.abs(b.kx) > 2.2 && Math.sign(b.kx) === Math.sign(p.x)) { b.kx = Math.sign(p.x) * 4; this.#morre(b, 'agua'); return; } p.x = Math.sign(p.x) * (CM - 0.1); }
    j.cena.sol.afasta(p); const s = j.cena.sol.chao(p); p.y += (s - p.y) * Math.min(1, dt * 14);
  }
  anima(dt) {
    for (const b of this.l) {
      const f = b.f; if (b.est === 'morta') f.age('morto', b.k); else if (b.est === 'arma') { f.age('agarra', b.g / (b.c.aviso * 1.7)); } else if (b.est === 'tonta') f.age('ferido', 0); else f.anda(dt, b.est === 'sobe' ? 1.5 : b.v);
      if (f.mancha) f.mancha.visible = b.p.y > -0.2; f.no.userData.v = b.v; f.anima(dt, b.p, b.rumo, b.est === 'arma' ? 16 : 10);
    }
  }
}

const GENTE = {
  campones: () => ({ h: sorte(1.65, 1.82), roupa: escolhe([0x8a5a3c, 0x6b6a45, 0x57616b]), roupa2: 0x4d4030, saia: 0.4, chapeu: ['palha', 0xc2a462], barba: escolhe([null, 0x5a4330]) }), camponesa: () => ({ h: sorte(1.58, 1.7), roupa: escolhe([0x8f4f42, 0x5f6f58, 0x7a5d75]), saia: 0.82, chapeu: ['touca', 0xd8cdb4] }),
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
  chega(d) { this.limpa(false); this.d = d; this.fase = 'vem'; this.p = { x: 0, y: 0, z: N.caravana.inicio }; this.espera = N.caravana.espera; this.visto = 0; this.g = d.gente.map((t, i) => ({ f: this.#tira(t, i === (d.carro ? 1 : 0) ? d.luz : null), dx: d.carro && !i ? 0 : i % 2 ? 0.9 : -0.9, dz: i * 0.75 + (d.carro && !i ? 0 : 0.4), p: { x: 0, y: 0, z: this.p.z + i }, v: 0 })); this.carro.visible = !!d.carro; }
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

/** O porteiro no cabrestante e as besteiras da muralha. */
export class Guarnicao {
  constructor(jogo) { this.jogo = jogo; const c = jogo.cena.s; this.porteiro = new Figura({ h: 1.72, barriga: 0.26, roupa: 0x5e6b4d, roupa2: 0x3b3428, saia: 0.4, barba: 0xb9b1a0, chapeu: ['touca', 0x8a4a35] }); c.add(this.porteiro.no); const arco = () => [caixa(0.05, 0.07, 0.7, 0, 0, 0.25, 0x5a4129), caixa(0.75, 0.04, 0.04, 0, 0, 0.52, 0x8d979b)]; this.b = [0, 1].map(() => { const f = new Figura({ h: 1.7, roupa: 0x9a7a35, roupa2: 0x3b3428, saia: 0.38, chapeu: ['elmo', 0x7d878a], mao: arco }); c.add(f.no); return { f, t: 1, r: 0 }; }); const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)); this.risco = new T.Line(g, new T.LineBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0 })); this.risco.frustumCulled = false; c.add(this.risco); }
  passo(dt) {
    const j = this.jogo, P = j.p; this.risco.material.opacity = Math.max(0, this.risco.material.opacity - dt * 5); if (!P.melhorias.has('besta') || P.fogos[0] <= 0 || P.fase !== 'noite') return;
    this.b.forEach((b, i) => { b.t -= dt; if (b.t > 0) return; const o = { x: i ? 9 : -9, y: N.muro.h + 1.4, z: -0.9 }; let a = null, m = 24; for (const x of j.bestas.vivas) { if (x.est === 'sobe' || x.p.z < 1) continue; const d = longe(o, x.p); if (d < m) { m = d; a = x; } } if (!a) { b.t = 0.4; return; } b.t = 3.4; b.r = Math.atan2(a.p.x - o.x, a.p.z - o.z); const v = this.risco.geometry.attributes.position; v.setXYZ(0, o.x, o.y, o.z); v.setXYZ(1, a.p.x, 1.2, a.p.z); v.needsUpdate = true; this.risco.material.opacity = 0.9; j.bestas.fere(a, 1, o, 2); j.diz('virote', { p: o }); });
  }
  anima(dt) { const P = this.jogo.p, mexe = Math.abs(P.gradeAlvo - P.gradeAlt) > 0.02, f = this.porteiro; f.anda(dt, 0); if (mexe) f.age('manivela', 0); f.anima(dt, { x: 4.6, y: 0, z: -4.35 }, 0); const on = P.melhorias.has('besta'); this.b.forEach((b, i) => { b.f.no.visible = on; if (on) { b.f.anda(dt, 0); b.f.age('besta', 0); b.f.anima(dt, { x: i ? 9 : -9, y: N.muro.h, z: -1 }, b.r); } }); }
}
