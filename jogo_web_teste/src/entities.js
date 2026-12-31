// entities.js — figuras articuladas feitas em código, as bestas do paul, as caravanas e a gente da Portagem.
import * as T from 'three';
import { chega, vive, gesto } from './entities-acolhidos.js';
import { N, FOGOS, prende, longe, sorte, vira, escolhe } from './core.js';
import { alt, RUAS, aEstrada } from './core-mapa.js';
import { pinta, macio, molda, materia, caixa, tubo, funde, ABRIGO } from './world.js';
import { Barro, esculpe, inscreve, PANO, COURO, METAL, PELO } from './entities-escultor.js';
import { corpo, capa as capaDe, tom, cabeleira, pesoCabelo } from './entities-corpo.js';
import { veste, capuz, tinge } from './entities-trajes.js';
import { TRAJES, comTraje } from './entities-guarda-roupa.js';
import { CHAPEU } from './entities-chapeus.js';
import { cabeca, pescoco } from './entities-rostos.js';

const CM = N.calcada.meia, JUNTAS = ['q', 'tr', 'cab', 'bD', 'aD', 'bE', 'aE', 'pD', 'cD', 'pE', 'cE'];
const V2 = (l) => l.map(([x, y]) => new T.Vector2(x, y)), { abs, sin, cos, PI } = Math;
/** Peças macias. `torno` roda um perfil [raio, altura] de baixo para cima; `ovo` é uma esfera esticada. */
export const torno = (l, c, { n = 14, sz = 1, x = 0, y = 0, z = 0, f = 0.18, dobras = 0 } = {}) => { const g = new T.LatheGeometry(V2(l), dobras ? 30 : n); if (dobras) { const t = l[0][1], u = l.at(-1)[1]; molda(g, (v) => { const a = Math.atan2(v.x, v.z), k = 1 + sin(a * 9) * dobras * ((u - v.y) / (u - t)); v.x *= k; v.z *= k; }); } return macio(g.scale(1, 1, sz).translate(x, y, z), c, f); };
export const ovo = (rx, ry, rz, x, y, z, c, f = 0.18, n = 12) => macio(new T.SphereGeometry(1, n, Math.max(6, (n * 0.7) | 0)).scale(rx, ry, rz).translate(x, y, z), c, f);
const bola = (r, x, y, z, c, e = [1, 1, 1]) => ovo(r * e[0], r * e[1], r * e[2], x, y, z, c, 0.2, 10);
/** Membro com pontas redondas, do ombro (y=0) para baixo. */
export const membro = (r1, r0, h, c, m = 0.12) => torno([[0.001, -h - r0 * 0.7], [r0 * 0.8, -h - r0 * 0.3], [r0, -h], [r0 + (r1 - r0) * 0.45 + m * r1, -h * 0.62], [r1 * (1 + m * 0.6), -h * 0.28], [r1, 0], [r1 * 0.75, r1 * 0.6], [0.001, r1 * 0.85]], c, { n: 10 });
let sombraMat = null, sombraGeo = null;
const MOLDES = new Map(), ESFERA = new T.Sphere(new T.Vector3(0, 0.9, 0), 2.4);

/** Chapéu solto, para as miniaturas. */
export const chapeu = (t, c) => (t === 'capuz' ? capuz(c, { rebuco: false })(null, null)[0][1] : CHAPEU[t](c));

const BIPEDE = new Set(['heroi', 'gente', 'morto', 'vara']), INV = new T.Matrix4(), PE = new T.Vector3();
/** Parte do ciclo em que cada pé apoia, e duração do ciclo em segundos, para a velocidade `v` de um corpo de 1,8 m. */
const apoioDe = (v) => (v < 5.8 ? 0.62 - 0.38 * prende((v - 1.5) / 4.3, 0, 1) : 0.24 - 0.04 * prende((v - 5.8) / 2.9, 0, 1)), cicloDe = (v) => prende(0.32 + 0.14 * v, 0.3, 0.78) / (Math.max(v, 0.3) * apoioDe(v));
/** Corpo articulado com 11 juntas. As poses são alvos; as juntas perseguem-nos, por isso tudo se mistura sem clipes. */
export class Figura {
  constructor(d) {
    if (d.chapeu?.[0] === 'cabelo') d = { ...d, cabelo: d.cabelo ?? ['solto', d.chapeu[1]], chapeu: null };
    const e = d.h / 1.8; this.no = new T.Group(); this.corpo = new T.Group(); this.corpo.scale.set(e * (d.largo ?? 1), e, e * (d.largo ?? 1)); this.no.add(this.corpo);
    this.mat = materia({ figura: true }); { const c = this.mat.userData.cara, mo = d.raca === 'afogado'; c.iris.value.set(d.iris ?? (mo ? 0xa8b4a8 : 0x2e1d12)); c.pelo.value.set(d.pelo ?? d.barba ?? d.cabelo?.[1] ?? 0x33241a); const L = new T.Color(d.pele ?? 0xc99a76).lerp(new T.Color(d.labios ?? (mo ? 0x3a2a34 : 0x7a332a)), d.mulher ? 0.8 : 0.42); c.labio.value.set(L.r, L.g, L.b, d.mulher ? 1 : 0.75); c.olho.value.set(d.abre ?? (d.mulher ? 1.3 : 1), 0, mo ? 0.15 : 1, d.zanga ?? (d.mulher ? -0.05 : 0.08)); c.boca.value = mo ? 0.004 : 0; if (d.olhos && (!d.raca || d.raca === 'gente' || mo)) c.fulgor.value.set(d.olhos); } this.j = {}; this.alvo = {}; this.fase = Math.random() * 6; this.brilho = 0; this.volta = this.salto = this.cambalhota = this.vg = this.hs = 0; this.capaV = 0;
    const pele = d.pele ?? 0xc99a76, r = d.roupa, r2 = d.roupa2 ?? 0x3d3329, junta = (n, pai, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); pai.add(g); this.j[n] = g; this.alvo[n] = [0, 0, 0]; return g; };
    const malha = (pai, l) => { const m = new T.Mesh(funde(forja(l)), this.mat); m.castShadow = !!d.sombra; m.receiveShadow = false; pai.add(m); return m; }, om = d.ombros ?? 1, mg0 = d.magro ?? 1;
    const q = junta('q', this.corpo, 0, 0.92, 0), tr = junta('tr', q, 0, 0.03, 0), cab = junta('cab', tr, 0, d.nu ? 0.545 : d.mulher ? 0.498 : 0.508, 0.006); cab.scale.setScalar(d.cabecaK ?? 0.87); for (const [L, s] of [['D', -1], ['E', 1]]) { const b0 = junta(`b${L}`, tr, s * (d.nu ? 0.25 : d.mulher ? 0.2 : 0.222) * om, 0.42, -0.004); junta(`a${L}`, b0, 0, -0.29, 0); const p = junta(`p${L}`, q, s * 0.1, -0.02, 0); junta(`c${L}`, p, 0, -0.43, 0); }
    // Molde: braços e pernas abertos, para o barro não colar os braços ao tronco. Depois a pele dobra com as juntas.
    this.j.bD.rotation.z = -0.75; this.j.bE.rotation.z = 0.75; this.j.pD.rotation.z = -0.13; this.j.pE.rotation.z = 0.13; const guarda = this.corpo.scale.clone(); this.corpo.scale.set(1, 1, 1); this.no.updateMatrixWorld(true); const J = {}; for (const n of JUNTAS) J[n] = this.j[n].matrixWorld.clone();
    let geo = d.chave && MOLDES.get(d.chave); if (!geo) { const b = new Barro(J, JUNTAS); corpo(b, d, pele); d.barro?.(b, d); const rijas = d.nu && !d.fato ? [] : veste(d); if (d.anca) rijas.push(['q', d.anca()]);
      if (d.tronco) rijas.push(['tr', d.tronco()]); const cc = []; if (d.chapeu && d.chapeu[0] !== 'capuz') { const l = CHAPEU[d.chapeu[0]](d.chapeu[1], d.chapeu[2]); if (['elmo', 'palha', 'pena', 'bruxa'].includes(d.chapeu[0])) for (const g of l) g.translate(0, -0.2, 0).rotateX(-0.11).translate(0, 0.214, 0); cc.push(...l); } if (d.cabeca) cc.push(...d.cabeca()); const humana = !d.raca || d.raca === 'gente' || d.raca === 'afogado'; if (humana) { rijas.push(...cabeca(d.raca === 'afogado' ? { macilento: 1, boca: 0.55, ...d } : d, pele)); if (!d.nu) rijas.push(pescoco(d, pele)); } if (d.cabelo && (humana || d.raca === 'fera')) rijas.push(['cab', cabeleira(d), PELO, pesoCabelo]); if (cc.length) rijas.push(['cab', cc]); d.pecas?.(rijas, d); if (d.tinge) tinge(rijas, ...d.tinge);
      geo = esculpe(b, rijas, { fino: d.fino ?? 1 }); if (d.chave) { geo.userData.fica = true; MOLDES.set(d.chave, geo); } }
    const m = (this.pele = new T.SkinnedMesh(geo, this.mat)); m.castShadow = !!d.sombra; m.boundingSphere = ESFERA; this.corpo.add(m); inscreve(this.no, m, d.h * (d.sombra && d.estilo === 'heroi' ? 1.7 : 1)); m.updateMatrixWorld(true); this.osso = new T.Skeleton(JUNTAS.map((n) => this.j[n])); m.bind(this.osso); for (const n of ['bD', 'bE', 'pD', 'pE']) this.j[n].rotation.z = 0; this.corpo.scale.copy(guarda);
    if (d.olhos && !(!d.raca || d.raca === 'gente' || d.raca === 'afogado')) { const [x, y, z, r] = d.raca === 'fera' ? [0.0425, 0.19, 0.104, 0.0105] : d.raca === 'caveira' ? [0.041, 0.187, 0.096, 0.0095] : [0.034, 0.19, 0.086, 0.0085], o = new T.Mesh(funde([-1, 1].map((s) => pinta(new T.SphereGeometry(r, 8, 6).scale(1.25, 0.72, 0.8).rotateZ(s * 0.18).translate(s * x, y, z), d.olhos))), new T.MeshBasicMaterial({ vertexColors: true })); o.material.color.setScalar(2.2); cab.add(o); }
    if (d.mao) { this.pulso = [0, 0, 0]; this.arma = new T.Group(); this.arma.position.set(0.012, -0.305, 0.01); this.j.aD.add(this.arma); malha(this.arma, d.mao()); }
    if (d.escudo) { this.escudo = new T.Group(); this.escudo.position.set(0.07, -0.2, 0.03); this.j.aE.add(this.escudo); malha(this.escudo, d.escudo()); }
    if (d.lanterna) { const g = new T.Group(); g.position.set(0, -0.33, 0.02); this.j.aE.add(g); g.rotation.x = 1.3; malha(g, [tubo(0.05, 0.06, 0.03, 0, -0.3, 0, 0x2f3434), tubo(0.02, 0.07, 0.06, 0, -0.1, 0, 0x2f3434), ...[0, 1, 2, 3].map((i) => tubo(0.006, 0.006, 0.2, cos(i * 1.57) * 0.05, -0.2, sin(i * 1.57) * 0.05, 0x2f3434, 4)), macio(new T.TorusGeometry(0.03, 0.006, 5, 12).translate(0, -0.04, 0), 0x2f3434, 0)]); const v = new T.Mesh(new T.CylinderGeometry(0.036, 0.036, 0.15, 6).translate(0, -0.2, 0), new T.MeshBasicMaterial({ color: d.lanterna })), h = brilhoDe(d.lanterna, 1.3); h.position.y = -0.2; g.add(v, h); this.temLanterna = true; }
    if (d.capa) { // Um pano só, com quatro juntas em corrente: cada uma persegue a de cima, com atraso e vento.
      this.capaMat = materia({ figura: true, side: T.DoubleSide }); this.capaMat.userData.est = this.mat.userData.est; const L = d.capaL ?? 1.12, g = capaDe(d), P = g.attributes.position, si = [], sw = []; for (let i = 0; i < P.count; i++) { const t = prende(-P.getY(i) / L, 0, 1) * 4 - 0.5, a = prende(Math.floor(t), 0, 3), f = prende(t - a, 0, 1); si.push(a, Math.min(3, a + 1), 0, 0); sw.push(1 - f, f, 0, 0); } g.setAttribute('mt', new T.Uint8BufferAttribute(new Uint8Array(P.count * 4).map((_, i) => (i % 4 ? 0 : 255)), 4, true)); g.setAttribute('skinIndex', new T.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
      const raiz = (this.capaR = new T.Group()); raiz.position.set(0, 0.455, -0.034); tr.add(raiz); this.capa = []; let pai = raiz; for (let i = 0; i < 4; i++) { const k = new T.Group(); k.position.y = i ? -L / 4 : 0; pai.add(k); pai = k; this.capa.push(k); } const c = new T.SkinnedMesh(g, this.capaMat); c.castShadow = !!d.sombra; c.boundingSphere = ESFERA; raiz.add(c); this.no.updateMatrixWorld(true); this.ossoC = new T.Skeleton(this.capa); c.bind(this.ossoC); this.capaF = this.capa.map(() => ({ x: 0.05, v: 0, z: 0, w: 0 })); }
    if (!d.sombra) { sombraGeo ??= new T.CircleGeometry(0.4, 14).rotateX(-Math.PI / 2); sombraMat ??= new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }); this.mancha = new T.Mesh(sombraGeo, sombraMat); this.mancha.position.y = 0.045; this.mancha.scale.setScalar(e * (d.largo ?? 1)); this.no.add(this.mancha); }
    this.h = d.h; this.estilo = d.estilo ?? 'gente'; this.rumo = null; this.anda(0, 0); for (const n of JUNTAS) this.j[n].rotation.set(...this.alvo[n]);
  }
  /** Estados à vista: desfeita, a arder, gelada e envenenada, de 0 a 1. */
  estado(x, y, z, w) { this.mat.userData.est.value.set(x, y, z, w); }
  põe(o) { for (const n in o) { const a = o[n], b = this.alvo[n]; for (let i = 0; i < 3; i++) b[i] = a[i] ?? 0; } }
  soma(o) { for (const n in o) { const a = o[n], b = this.alvo[n]; for (let i = 0; i < 3; i++) b[i] += a[i] ?? 0; } }
  /** Marcha: amplitude e cadência seguem a velocidade real, para os pés não patinarem. */
  anda(dt, v) { this.#larga();
    const e = this.h / 1.8, vn = v / e, c = vn > 3.4, amp = prende(vn * 0.2, 0, c ? 0.95 : 0.62); this.marcha = BIPEDE.has(this.estilo); const real = this.marcha && (this.vReal ?? 0) > 0.3 ? this.vReal / e : 0; this.fase += real ? (dt * 2 * Math.PI) / cicloDe(real) : (dt * vn) / Math.max(0.35, amp * 0.9) * 0.9; const s = Math.sin(this.fase), co = Math.cos(this.fase), r = Math.sin(this.fase * 0 + performance.now() * 0.0016 + this.h * 9) * 0.03, dob = c ? 1.5 : 0.95;
    this.qy = 0.92 - amp * 0.07 + Math.abs(co) * amp * 0.06; const pern = { pD: [-s * amp], cD: [prende(co, 0, 1) * amp * dob + 0.06], pE: [s * amp], cE: [prende(-co, 0, 1) * amp * dob + 0.06], q: [0, s * amp * 0.12] };
    if (this.estilo === 'heroi') { // a andar o corpo sobe quando passa por cima do pé; a correr abate aí e voa entre passadas
      const g = prende((vn - 3.6) / 3, 0, 1), la = (S, C) => { const ap = prende(-C, 0, 1) * g * 0.36; return [[-S * amp * (S > 0 ? 1 : 1 - 0.2 * g) - 0.1 * g - ap * 0.5], [prende(C, 0, 1) * amp * dob * (1 + 0.18 * g) + 0.06 + ap]]; }, [pD, cD] = la(s, co), [pE, cE] = la(-s, -co), ab = Math.abs;
      this.qy = (0.92 - amp * 0.07 + ab(co) * amp * 0.06) * (1 - g) + (0.895 - amp * 0.075 + ab(s) * amp * 0.075) * g;
      this.põe({ pD, cD, pE, cE, q: [g * 0.06, s * amp * (0.12 + 0.12 * g), co * amp * 0.06], tr: [0.07 + g * 0.2 + r * 0.5 + ab(co) * g * 0.05, -0.12 * (1 - g) - s * amp * (0.14 + 0.24 * g), -co * amp * 0.07], cab: [-0.05 - g * 0.16, 0.12 * (1 - g) + s * amp * 0.16 * g], bD: [-0.42 + g * 0.3 + s * amp * (0.25 + 0.2 * g), 0, -0.16 - g * 0.12], aD: [-1.05 - g * 0.15, 0, 0], bE: this.escudo ? [-0.42 - s * amp * 0.2, 0, 0.22] : [0.05 - s * amp * (0.8 + 0.25 * g), 0, 0.14 + g * 0.05], aE: [this.escudo ? -1.15 : -0.35 - amp * (0.6 + 0.55 * g)] }); }
    else if (this.estilo === 'gente') this.põe({ ...pern, tr: [0.05 + amp * 0.12 + r, -s * amp * 0.12], cab: [0.02 - r, 0], bD: [s * amp * 0.7, 0, -0.1], aD: [-0.25 - amp * 0.4], bE: this.temLanterna ? [-0.95, 0, 0.12] : [-s * amp * 0.7, 0, 0.1], aE: [this.temLanterna ? -0.35 : -0.25 - amp * 0.4] });
    else if (this.estilo === 'carro') this.põe({ ...pern, tr: [0.32], cab: [-0.25], bD: [-0.95, 0, -0.05], aD: [-0.25], bE: [-0.95, 0, 0.05], aE: [-0.25] });
    else if (this.estilo === 'morto') this.põe({ ...pern, tr: [0.38 + r * 2, s * 0.12, Math.sin(this.fase * 0.5) * 0.1], cab: [-0.2, 0, Math.sin(this.fase * 0.7) * 0.2], bD: [-0.75 + s * 0.2, 0, -0.1], aD: [-0.55], bE: [-0.95 - s * 0.2, 0, 0.12], aE: [-0.4] });
    else if (this.estilo === 'quatro') { this.qy = 0.52; this.põe({ q: [0, 0, s * 0.08], tr: [1.42, 0, co * 0.12], cab: [-1.15], bD: [-1.5 + s * 0.6, 0, -0.35], aD: [-0.35 + prende(-co, 0, 1) * -0.6], bE: [-1.5 - s * 0.6, 0, 0.35], aE: [-0.35 + prende(co, 0, 1) * -0.6], pD: [-1.25 - s * 0.5, 0, -0.3], cD: [1.7], pE: [-1.25 + s * 0.5, 0, 0.3], cE: [1.7] }); }
    else if (this.estilo === 'vara') this.põe({ ...pern, tr: [0.16 + r, -s * 0.1], cab: [0.1], bD: [-0.7, 0, -0.2], aD: [-0.85], bE: [-0.35 + s * amp * 0.4, 0, 0.15], aE: [-0.6] });
  }
  /** Ações: k vai de 0 a 1 ao longo do gesto. */
  age(nome, k) { this.#larga(); this.marcha = false;
    const r = prende((k - 0.25) / 0.3, 0, 1), s = r * r * (3 - 2 * r);
    if (nome === 'golpe0' || nome === 'golpe1') { const l = nome === 'golpe0' ? 1 : -1; this.põe({ tr: [0.18, l * (-1.15 + 2.35 * s)], cab: [0, l * (0.6 - 1.2 * s)], bD: [-0.75 - s * 0.35, 0, -0.35 + s * 0.3], aD: [0.0 - (1 - s) * 0.25], bE: [-0.95, 0, -0.45], aE: [-0.5], pD: [0.35 - s * 0.6], cD: [0.3], pE: [-0.4 + s * 0.6], cE: [0.35] }); }
    else if (nome === 'golpe2') this.põe({ tr: [-0.28 + 0.85 * s, 0.1], cab: [0.1], bD: [-2.75 + 2.1 * s, 0, -0.1], aD: [-0.7 + 0.65 * s], bE: [-2.55 + 1.9 * s, 0, -0.25], aE: [-0.7 + 0.5 * s], pD: [0.4], cD: [0.35], pE: [-0.75 * s], cE: [0.7 * s] });
    else if (nome === 'empurrar') { const f = Math.sin(prende(k * 1.5, 0, 1) * Math.PI); this.põe({ tr: [0.1 + f * 0.25, 0.75 * f], cab: [0, -0.6 * f], bE: [-1.45 * f - 0.1, 0, -0.1], aE: [-1.2 + f * 1.05], bD: [0.2, 0, -0.3], aD: [-1.3], pE: [-0.85 * f], cE: [0.75 * f], pD: [0.55 * f], cD: [0.25] }); }
    else if (nome === 'esquiva') this.põe({ tr: [0.85], cab: [-0.5], bD: [0.35, 0, -0.3], aD: [-0.8], bE: [0.7, 0, 0.3], aE: [-0.8], pD: [-1.2], cD: [1.5], pE: [0.6], cE: [0.9] });
    else if (nome === 'salto') { const s = prende(k, -1, 1); this.põe({ tr: [0.2 - s * 0.12, -0.15], cab: [-0.15], bD: [-0.75 - s * 0.35, 0, -0.45], aD: [-0.8], bE: [-0.6 - s * 0.7, 0, 0.6], aE: [-0.6], pD: [-1.05 - s * 0.25], cD: [1.35 + s * 0.2], pE: [0.3 - s * 0.35], cE: [0.75 + s * 0.35] }); }
    else if (nome === 'habil') { const a = prende(k / 0.4, 0, 1), b = prende((k - 0.4) / 0.2, 0, 1); this.põe({ tr: [-0.3 * a + 0.95 * b, 0.1], cab: [0.1], bD: [-2.9 * a + 2.0 * b, 0, -0.15], aD: [-0.5 + 0.4 * b], bE: [-2.7 * a + 1.9 * b, 0, -0.2], aE: [-0.5 + 0.3 * b], pD: [-0.5 * b], cD: [0.9 * b + 0.2], pE: [0.6 * b], cE: [0.8 * b] }); this.qy = 0.92 - 0.2 * b; }
    else if (nome === 'feitico') { const a = prende(k / 0.34, 0, 1), b = prende((k - 0.34) / 0.16, 0, 1), c = prende((k - 0.72) / 0.28, 0, 1); this.põe({ tr: [-0.12 * a + 0.3 * b - 0.18 * c, 0.75 * a - 1.35 * b + 0.6 * c], cab: [-0.05, -0.5 * a + 0.85 * b - 0.35 * c], bE: [0.5 * a - 2.05 * b + 0.6 * c, 0, 0.75 * a - 0.75 * b], aE: [-1.5 * a + 1.35 * b - 0.3 * c], bD: [0.15 + 0.3 * b, 0, -0.45], aD: [-0.9], pD: [0.3 * a + 0.2 * b], cD: [0.3], pE: [-0.25 * a - 0.35 * b], cE: [0.4 + 0.15 * b] }); this.qy = 0.92 - 0.06 * b; }
    else if (nome === 'estocada') this.põe({ tr: [0.55, -0.7], cab: [-0.35, 0.6], bD: [-1.35, 0, -0.05], aD: [-0.1], bE: [-0.4, 0, 0.5], aE: [-0.7], pD: [0.75], cD: [0.25], pE: [-0.95], cE: [0.95] });
    else if (nome === 'verga') { const t = Math.sin(performance.now() * 0.004 + this.h * 5) * 0.05; this.põe({ tr: [0.72 + t, 0.1], cab: [0.55 - t, 0.2], bD: [-0.15 + t, 0, -0.35], aD: [-0.35], bE: [-0.55, 0, 0.12], aE: [-0.9], pD: [-1.25], cD: [1.5], pE: [0.25], cE: [1.75] }); this.qy = 0.55; }
    else if (nome === 'sopro') { const t = Math.sin(performance.now() * 0.03) * 0.04, a = prende(k * 7, 0, 1); this.põe({ tr: [-0.35 + 0.75 * a + t], cab: [-0.35 * a + t], bD: [0.55 * a, 0, -0.95], aD: [-0.5], bE: [0.55 * a, 0, 0.95], aE: [-0.5], pD: [0.5], cD: [0.35], pE: [-0.65], cE: [0.7] }); this.qy = 0.84; }
    else if (nome === 'ferido') this.põe({ tr: [-0.35, 0.3], cab: [0.4], bD: [-0.4, 0, -0.6], aD: [-0.9], bE: [-0.4, 0, 0.6], aE: [-0.9] });
    else if (nome === 'agarra') { const a = k < 0.55 ? k / 0.55 : 1 - prende((k - 0.55) / 0.12, 0, 1), b = this.estilo === 'quatro'; this.põe(b ? { tr: [1.42 - a * 0.9], cab: [-0.9], bD: [-1.6 - a * 1, 0, -0.3], bE: [-1.6 - a * 1, 0, 0.3] } : { tr: [0.6 - a * 0.95, 0], cab: [a * 0.3 - 0.3], bD: [-1 - a * 1.75, 0, -0.2], aD: [-0.2 - a * 0.4], bE: [-1 - a * 1.6, 0, 0.2], aE: [-0.2 - a * 0.5] }); }
    else if (nome === 'morto') { this.qy = 0.92 - prende(k * 1.6, 0, 1) ** 2 * 0.74; this.põe({ q: [-1.45 * prende(k * 1.5, 0, 1)], tr: [-0.05, 0.2], cab: [0.1, 0.5], bD: [-0.4, 0, -1.1], aD: [-0.3], bE: [0.1, 0, 0.9], aE: [-0.5], pD: [-0.3, 0, -0.15], cD: [0.6], pE: [0.05, 0, 0.1], cE: [0.1] }); }
    else if (nome === 'manivela') { const c = performance.now() * 0.006; this.põe({ tr: [0.35 + Math.sin(c) * 0.15], bD: [-1.2 + Math.sin(c) * 0.4], aD: [-0.5], bE: [-1.2 - Math.sin(c) * 0.4], aE: [-0.5] }); }
    else if (nome === 'monta') this.põe({ tr: [0.06 + k * 0.3, -0.1], cab: [-0.05 - k * 0.2, 0.1], bD: [-0.5, 0, -0.2], aD: [-1], bE: [-0.75 - k * 0.25, 0, 0.05], aE: [-0.75] });
    else if (nome === 'guarda') { const s = Math.sin(performance.now() * 0.003) * 0.03; this.põe({ tr: [0.2 + s, 0.5], cab: [-0.1, -0.45], bD: [-1.35, 0, -0.5], aD: [-1.25 + s, 0, 0.5], bE: [-1.5, 0, -0.35], aE: [-0.75], pD: [0.35], cD: [0.4], pE: [-0.55], cE: [0.5] }); this.qy = 0.86; }
    else if (nome === 'escudo') this.põe({ tr: [0.16, -0.35], cab: [0, 0.35], bE: [-1.25, 0, -0.3], aE: [-0.8], bD: [0.1, 0, -0.3], aD: [-0.9] });
    else if (nome === 'bloqueia') { const f = Math.sin(prende(k, 0, 1) * Math.PI); this.põe({ tr: [0.2 - f * 0.4, 0.5 - f * 0.3], cab: [-0.1, -0.45], bD: [-1.35 - f * 0.4, 0, -0.5], aD: [-1.25, 0, 0.5], bE: [-1.5 - f * 0.4, 0, -0.35], aE: [-0.75], pD: [0.45], cD: [0.4], pE: [-0.4], cE: [0.6] }); this.qy = 0.84; }
    else if (nome === 'apara') { const f = Math.sin(prende(k * 1.2, 0, 1) * Math.PI); this.põe({ tr: [0.1, 0.5 - f * 1.5], cab: [0, 0.5 * f - 0.3], bD: [-1.6 - f * 0.3, 0, -0.5 - f * 0.9], aD: [-0.6 + f * 0.3], bE: [-0.9, 0, 0.3 * f], aE: [-0.8], pD: [0.5], cD: [0.2], pE: [-0.7], cE: [0.6] }); }
    else if (nome === 'carrega') { const t = Math.sin(performance.now() * 0.05) * 0.03 * k; this.põe({ tr: [0.05 - 0.2 * k + t, -1.0 * k - 0.15], cab: [0.05, 0.85 * k + 0.1], bD: [-1.1 - 1.35 * k + t, 0, -0.5], aD: [-0.75], bE: [-1.5 - 0.7 * k, 0, -0.75], aE: [-0.7], pD: [0.55 * k], cD: [0.45], pE: [-0.5 * k], cE: [0.55] }); this.qy = 0.92 - 0.1 * k; }
    else if (nome === 'forte') { const b = prende((k - 0.12) / 0.26, 0, 1), e = b * b * (3 - 2 * b); this.põe({ tr: [-0.15 + 0.95 * e, -1.1 + 1.75 * e], cab: [0.05 - 0.3 * e, 0.8 - 1.2 * e], bD: [-2.45 + 1.9 * e, 0, -0.5 + 0.35 * e], aD: [-0.75 + 0.7 * e], bE: [-2.2 + 1.5 * e, 0, -0.6], aE: [-0.7 + 0.45 * e], pD: [0.55 - 1.25 * e], cD: [0.45 + 0.35 * e], pE: [-0.5 + 1.3 * e], cE: [0.55] }); this.qy = 0.86 - 0.12 * e; }
    else if (nome === 'conjura') { const t = Math.sin(performance.now() * 0.02) * 0.06, s = Math.min(1, k * 2); this.põe({ tr: [-0.25 * s, 0], cab: [-0.35 * s], bD: [-2.5 * s + t, 0, -0.55], aD: [-0.35], bE: [-2.5 * s - t, 0, 0.55], aE: [-0.35], pD: [0.1], cD: [0.1], pE: [-0.1], cE: [0.1] }); }
    else if (nome === 'esmaga') { const b = prende((k - 0.62) / 0.2, 0, 1); this.põe({ tr: [-0.35 + 1.15 * b], cab: [-0.2], bD: [-2.95 + 2.2 * b, 0, -0.15], aD: [-0.45 + 0.4 * b], bE: [-2.85 + 2.1 * b, 0, 0.1], aE: [-0.45 + 0.4 * b], pD: [0.35 - 0.7 * b], cD: [0.2 + 0.6 * b], pE: [-0.35 + 0.7 * b], cE: [0.4] }); this.qy = 0.92 - 0.15 * b; }
    else if (nome === 'besta') this.põe({ tr: [0.05, -0.3], cab: [0, 0.3], bD: [-1.35, 0, 0.1], aD: [-0.3], bE: [-1.3, 0, -0.3], aE: [-0.25] });
  }
  /** O que os gestos mexem além das juntas: o pulso, a volta do corpo e o salto. */
  #larga() { if (this.pulso) this.pulso[0] = this.pulso[1] = this.pulso[2] = 0; this.volta = this.salto = this.cambalhota = 0; }
  /** Uma pancada que faz o corpo dobrar para onde vai a força. */
  tranco(dx, dz, k) { const F = this.fis; if (!F || this.rumo === null) return; const s = sin(this.rumo), c = cos(this.rumo); F.fv += (dx * s + dz * c) * k; F.lv -= (dx * c - dz * s) * k; }
  #tiraPeso() { const O = this.fis?.o; if (!O) return; const J = this.j; J.q.rotation.x -= O.f * 0.4; J.tr.rotation.x -= O.f * 0.6; J.q.rotation.z -= O.l * 0.4; J.tr.rotation.z -= O.l * 0.6; J.q.position.y -= O.y; J.pD.rotation.x += O.d; J.cD.rotation.x -= O.d * 2; J.pE.rotation.x += O.e; J.cE.rotation.x -= O.e * 2; }
  /** Peso: o corpo inclina-se com a aceleração, abate quando pousa e assenta cada pé no declive. Soma-se por cima da pose. */
  #peso(dt, p) {
    const F = (this.fis ??= { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, f: 0, fv: 0, l: 0, lv: 0, b: 0, bv: 0, s: 0, sv: 0, hd: 0, he: 0, o: { f: 0, l: 0, y: 0, d: 0, e: 0 } }), O = F.o, D = prende(dt, 0.001, 0.033), e = this.h / 1.8, s = sin(this.rumo), c = cos(this.rumo);
    let vx = (p.x - F.x) / D, vz = (p.z - F.z) / D, vy = (p.y - F.y) / D; F.x = p.x; F.y = p.y; F.z = p.z; if (abs(vx) + abs(vz) + abs(vy) > 60) { vx = F.vx; vz = F.vz; vy = 0; } const k = 1 - Math.exp(-11 * D), ax = (vx - F.vx) * k / D, az = (vz - F.vz) * k / D; F.vx += (vx - F.vx) * k; F.vz += (vz - F.vz) * k;
    if (F.vy < -3.5 && vy > -1) { F.bv += F.vy * 0.24; F.sv += F.vy * 0.3; } else if (vy > 3 && F.vy < 1.5) F.sv += 1.9; // pousar achata, saltar estica: um instante, e a mola devolve
    F.sv += (-F.s * 320 - F.sv * 20) * D; F.s = prende(F.s + F.sv * D, -0.075, 0.06); if (this.montada) F.s = F.sv = 0; if (Math.abs(F.s) > 0.0008 || this.esticou) { const q = (this.esticou = Math.abs(F.s) > 0.0008) ? F.s : 0; const L = (this.largo ??= this.corpo.scale.x / this.corpo.scale.y); this.corpo.scale.set(e * L * (1 - q * 0.55), e * (1 + q), e * L * (1 - q * 0.55)); } F.vy = vy; const tf = prende((ax * s + az * c) * 0.0085, -0.2, 0.24), tl = prende(-(ax * c - az * s) * (0.0085 + Math.min(0.005, Math.hypot(vx, vz) * 0.0006)), -0.26, 0.26); F.fv += ((tf - F.f) * 130 - F.fv * 13) * D; F.f = prende(F.f + F.fv * D, -0.5, 0.55); F.lv += ((tl - F.l) * 130 - F.lv * 13) * D; F.l = prende(F.l + F.lv * D, -0.4, 0.4); F.bv += (-F.b * 210 - F.bv * 17) * D; F.b = prende(F.b + F.bv * D, -0.3, 0.05); if (this.montada) F.b = F.bv = F.hd = F.he = 0;
    let d = 0, q = 0; if (this.terra) { const h0 = p.y, pe = (lado, r) => { const fr = -sin(r) * 0.8 * e; return prende((alt(p.x + c * lado * 0.1 * e + s * fr, p.z - s * lado * 0.1 * e + c * fr) - h0) / e, -0.24, 0.3); }; d = pe(-1, this.j.pD.rotation.x); q = pe(1, this.j.pE.rotation.x); } const m = 1 - Math.exp(-18 * D); F.hd += (d - F.hd) * m; F.he += (q - F.he) * m;
    const cai = Math.min(F.hd, F.he, 0) + F.b, dob = (x) => Math.acos(1 - prende(x, 0, 0.42) / 0.86); O.f = F.f; O.l = F.l; O.y = cai; O.d = dob(F.hd - cai); O.e = dob(F.he - cai); const J = this.j; J.q.rotation.x += O.f * 0.4; J.tr.rotation.x += O.f * 0.6; J.q.rotation.z += O.l * 0.4; J.tr.rotation.z += O.l * 0.6; J.q.position.y += O.y; J.pD.rotation.x -= O.d; J.cD.rotation.x += O.d * 2; J.pE.rotation.x -= O.e; J.cE.rotation.x += O.e * 2;
  }
  /**
   * Pés presos ao chão. Enquanto um pé apoia fica no ponto do mundo onde pousou; no ar segue para onde o corpo vai estar.
   * A perna resolve-se com duas juntas. Se o apoio fica fora do alcance (curva fechada, empurrão), larga-se e dá-se outro passo.
   */
  #finca(dt, p) {
    const F = this.fis, L = (this.pe ??= { w: 0, l: [{ s: -1 }, { s: 1 }] }); this.vReal = F ? Math.hypot(F.vx, F.vz) : 0; const e = this.h / 1.8, v = this.vReal / e, on = this.marcha && !this.montada && v > 0.45 && !(this.voo > 0) && Math.abs(F.vy) < 3;
    L.w = prende(L.w + (on ? dt * 9 : -dt * 7), 0, 1); if (!on) L.l[0].fixo = L.l[1].fixo = false; if (L.w <= 0 || !on) return;
    const T0 = cicloDe(v), be = apoioDe(v), S = v * be * T0, g = prende((v - 3.4) / 3, 0, 1), q = this.j.q, A0 = alt(p.x, p.z), desce = Math.max(0, q.position.y - Math.sqrt(0.7225 - (0.43 * S) ** 2) - 0.06 - 0.06 * g * sin(this.fase) ** 2) * L.w; // a anca baixa o que for preciso para a passada caber na perna
    q.position.y -= desce; F.o.y -= desce; q.updateWorldMatrix(true, false); INV.copy(q.matrixWorld).invert(); const mx = F.vx / this.vReal, mz = F.vz / this.vReal, c = cos(this.rumo), sn = sin(this.rumo), w = L.w * L.w * (3 - 2 * L.w);
    for (const f of L.l) {
      const D = f.s < 0, u = (((this.fase - (D ? PI : 0)) / (2 * PI) + be / 2) % 1 + 1) % 1, lado = 0.1 - 0.035 * g, bx = p.x + c * f.s * lado * e, bz = p.z - sn * f.s * lado * e, chao = (x, z) => p.y + (Math.abs(p.y - A0) < 0.4 ? prende(alt(x, z) - A0, -0.3, 0.3) : 0) + 0.04 * e;
      if (u < be) {
        const k = (0.5 - u / be) * S * e; if (!f.fixo) { f.fixo = true; f.x = bx + mx * k; f.z = bz + mz * k; f.y = chao(f.x, f.z); } else if (Math.hypot(f.x - bx - mx * k, f.z - bz - mz * k) > 0.3 * e) { f.x += (bx + mx * k - f.x) * Math.min(1, dt * 14); f.z += (bz + mz * k - f.z) * Math.min(1, dt * 14); f.y = chao(f.x, f.z); }
        PE.set(f.x, f.y + Math.max(0, u / be - 0.72) * 0.3 * e, f.z);
      } else {
        const t = (u - be) / (1 - be); if (f.fixo || f.dx === undefined) { f.dx = (f.x ?? bx) - bx; f.dz = (f.z ?? bz) - bz; f.fixo = false; } const m = t * t * (3 - 2 * t), x = bx + f.dx * (1 - m) + mx * S * 0.5 * e * m, z = bz + f.dz * (1 - m) + mz * S * 0.5 * e * m; f.x = x; f.z = z;
        PE.set(x, chao(x, z) + e * ((0.1 + 0.05 * Math.min(v, 3.4) / 3.4) * (1 - g) + 0.36 * g) * sin(PI * t ** 0.8), z);
      }
      PE.applyMatrix4(INV); const J = this.j[D ? 'pD' : 'pE'], K = this.j[D ? 'cD' : 'cE'], x = PE.x - f.s * 0.1, y = PE.y + 0.02, z = PE.z, R = prende(Math.hypot(x, y, z), 0.25, 0.856), kn = 2 * Math.acos(R / 0.86), h2 = R * cos(kn / 2), ab = Math.asin(prende(x / h2, -0.5, 0.5)), y1 = -h2 * cos(ab), z1 = -R * sin(kn / 2);
      let ph = Math.atan2(z, y) - Math.atan2(z1, y1); ph -= 2 * PI * Math.round(ph / (2 * PI)); J.rotation.x += (ph - J.rotation.x) * w; J.rotation.z += (ab - J.rotation.z) * w; K.rotation.x += (kn - K.rotation.x) * w;
    }
    F.o.d *= 1 - w; F.o.e *= 1 - w;
  }
  anima(dt, p, rumo, ritmo = 13) {
    if (!this.viu) this.corpo.visible = this.viu = !!this.pele.geometry.userData.pronta;
    this.rumo = this.rumo === null ? rumo : vira(this.rumo, rumo, 12 * dt); this.no.position.set(p.x, p.y, p.z); this.no.rotation.y = this.rumo; const k = 1 - Math.exp(-ritmo * dt);
    this.#tiraPeso(); for (const n of JUNTAS) { const r = this.j[n].rotation, a = this.alvo[n]; r.x += (a[0] - r.x) * k; r.y += (a[1] - r.y) * k; r.z += (a[2] - r.z) * k; } this.j.q.position.y += (this.qy - this.j.q.position.y) * k; if (this.arma && this.pulso) { const r = this.arma.rotation, a = this.pulso; r.x += (a[0] - r.x) * k; r.y += (a[1] - r.y) * k; r.z += (a[2] - r.z) * k; } this.#peso(dt, p);
    if (this.usou || this.girou) { const c = this.corpo, g = this.volta ?? 0, e = this.h / 1.8, f = this.cambalhota ?? 0, al = 0.5 * e; this.vg = g ? this.vg + (g - this.vg) * Math.min(1, k * 1.3) || g : 0; this.hs = (this.hs ?? 0) + ((this.salto ?? 0) - (this.hs ?? 0)) * k; c.rotation.set(f, this.vg, 0); c.position.set(0, al - al * Math.cos(f) + this.hs * e, -al * Math.sin(f)); this.girou = !!g || !!f || this.hs > 0.004; if (!this.girou) { c.rotation.set(0, 0, 0); c.position.set(0, 0, 0); this.vg = this.hs = 0; } this.usou = false; }
    this.#finca(dt, p);
    if (this.capa) { const v = this.no.userData.v ?? 0, t = performance.now() * 0.001, gx = (this.rumo - (this.rumoA ?? this.rumo)) / Math.max(dt, 0.001); this.rumoA = this.rumo; const D = Math.min(dt, 0.033), inc = this.j.tr.rotation.x + this.j.q.rotation.x, vy = prende(((this.yA ?? p.y) - p.y) / Math.max(dt, 0.001), -6, 9); this.yA = p.y; let px = 0, pz = 0; this.capa.forEach((c, i) => { const q = this.capaF[i], ax = (i ? 0 : -inc * 0.85) + Math.min(v * 0.115, 0.72) * (i ? 0.42 : 1) + Math.max(0, vy) * 0.08 + sin(t * 2.3 - i * 0.9 + this.h * 5) * (0.025 + Math.min(v, 9) * 0.013) + (i ? 0 : 0.04), az = prende(-gx * 0.05, -0.5, 0.5) + sin(t * 1.7 - i * 0.8 + this.h) * 0.025; q.v += ((ax - q.x) * (70 - i * 11) - q.v * (8 - i * 0.9)) * D; q.x += q.v * D; q.w += ((az - q.z) * (60 - i * 9) - q.w * 7) * D; q.z += q.w * D; c.rotation.x = prende(q.x, i ? -0.25 : -0.05, 1.7); c.rotation.z = prende(q.z, -0.7, 0.7); }); }
    if (this.brilho > 0) { this.brilho = Math.max(0, this.brilho - dt * 6.5); { const q = this.brilho * this.brilho; this.mat.emissive.setRGB(1.5 * q, 0.62 * q, 0.3 * q); }; }
  }
}
/** Dá matéria às armas e escudos pela cor de cada peça: aço e latão refletem o céu, a madeira e o couro não. */
export function forja(l) {
  return l.map((g) => {
    if (g.index) g = g.toNonIndexed(); if (g.attributes.uv) g.deleteAttribute('uv'); const n = g.attributes.position.count, c = g.attributes.color.array, u = new Float32Array(n * 3), m = new Uint8Array(n * 4), o = g.attributes.pd?.array; let r = 0, v = 0, b = 0; for (let i = 0; i < c.length; i += 3) { r += c[i]; v += c[i + 1]; b += c[i + 2]; } r /= n; v /= n; b /= n;
    const M = Math.max(r, v, b), f = (M - Math.min(r, v, b)) / M, k = f < 0.3 && M < 0.62 && M > 0.03 ? 2 : r > v && v / r > 0.53 && f > 0.55 && r < 0.45 ? 2 : r < 0.16 && r > b ? 1 : 0; for (let i = 0; i < n; i++) { if (k) m[i * 4 + k] = 255; if (o) { u[i * 3] = o[i * 3] * 2000; u[i * 3 + 1] = o[i * 3 + 1] * 2000; u[i * 3 + 2] = o[i * 3 + 2]; } }
    const N = g.attributes.normal; for (let i = 0; i < n; i++) if (!(Math.abs(N.getX(i)) + Math.abs(N.getY(i)) + Math.abs(N.getZ(i)) > 1e-4)) N.setXYZ(i, 0, 1, 0); g.setAttribute('pd', new T.BufferAttribute(u, 3)); g.setAttribute('mt', new T.BufferAttribute(m, 4, true)); return g;
  });
}
let _halo = null; function halo() { if (_halo) return _halo; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.25, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (_halo = new T.CanvasTexture(c)); }

export const chapa = (l, esp, c) => { const f = new T.Shape(V2(l)); return macio(new T.ExtrudeGeometry(f, { depth: esp, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1 }).translate(0, 0, -esp / 2).rotateY(-PI / 2), c, 0.12); }; // perfil em (z, y)
export const haste = (z0, z1, c = 0x4a3220, r = 0.019) => macio(new T.CylinderGeometry(r, r * 1.1, z1 - z0, 8).rotateX(PI / 2).translate(0, 0, (z0 + z1) / 2), c, 0.3);
export const aro = (z, c, r = 0.03, h = 0.05) => macio(new T.CylinderGeometry(r, r, h, 10).rotateX(PI / 2).translate(0, 0, z), c, 0.3);
const ACO = 0x8e9694;
/** Armas da Sentinela: a haste corre ao longo de +z da mão. */
export const alabarda = () => [haste(-0.65, 1.7), chapa([[1.32, -0.03], [1.26, -0.24], [1.36, -0.31], [1.5, -0.33], [1.63, -0.27], [1.6, -0.03]], 0.008, ACO), chapa([[1.4, 0.03], [1.43, 0.09], [1.36, 0.22], [1.5, 0.1], [1.54, 0.03]], 0.008, ACO), macio(new T.ConeGeometry(0.03, 0.42, 4).rotateX(PI / 2).translate(0, 0, 1.88), ACO, 0), aro(1.3, 0x3a4040), aro(1.62, 0x3a4040), aro(-0.64, 0x3a4040), caixa(0.012, 0.26, 0.09, 0, -0.14, 1.2, 0xa8382a, 0, 0, 0.2)];
export const martelo = () => [haste(-0.45, 1.15, 0x4a3220, 0.024), macio(new T.CylinderGeometry(0.056, 0.064, 0.19, 8).translate(0, -0.11, 1.2), 0x5a605e, 0.4), macio(new T.CylinderGeometry(0.066, 0.074, 0.045, 8).translate(0, -0.21, 1.2), 0x7a817f, 0.2), macio(new T.TorusGeometry(0.062, 0.008, 5, 12).rotateX(PI / 2).translate(0, -0.08, 1.2), 0x6e5a34, 0), macio(new T.ConeGeometry(0.042, 0.24, 6).translate(0, 0.15, 1.2), 0x7a817f, 0), caixa(0.08, 0.1, 0.13, 0, 0, 1.2, 0x3a4040), macio(new T.ConeGeometry(0.028, 0.16, 6).rotateX(PI / 2).translate(0, 0, 1.36), ACO, 0), aro(0.98, 0x3a4040, 0.035), aro(-0.42, 0x3a4040, 0.035), ...[0.05, 0.12, 0.19, 0.26].map((z) => aro(z - 0.2, 0x2b1c10, 0.032, 0.04))];
export const lanca = () => [haste(-0.8, 2, 0x4e3824, 0.018), macio(molda(new T.SphereGeometry(1, 8, 10), (v) => { v.x *= 1 - abs(v.z) * 0.3; v.y *= v.z > 0 ? 1 - v.z * 0.55 : 1; }).scale(0.012, 0.055, 0.24).translate(0, 0, 2.18), ACO, 0), aro(1.94, 0x3a4040, 0.026, 0.12), caixa(0.02, 0.2, 0.025, 0, 0, 1.92, 0x3a4040), ...[-1, 0, 1].map((i) => macio(new T.ConeGeometry(0.02, 0.2, 5).rotateX(PI + i * 0.25).translate(i * 0.02, -0.11, 1.82), [0x9c3a2c, 0xd8d2bd, 0x9c3a2c][i + 1], 0.2))];
export const cajado = () => [haste(-0.7, 1.55, 0x4d3521, 0.026), macio(new T.TorusGeometry(0.13, 0.022, 7, 16, 4.4).rotateY(PI / 2).rotateX(-0.7).translate(0, -0.02, 1.66), 0x4d3521, 0.2), aro(1.5, 0xb89a55, 0.033), aro(-0.2, 0x2b1c10, 0.031, 0.2), ...[-1, 1].map((s) => caixa(0.13, 0.13, 0.016, 0, -0.02, 1.66 + s * 0.085, 0x4b3c1f))];
/** Halo aditivo para lanternas. */
export const brilhoDe = (c, e) => { const h = new T.Sprite(new T.SpriteMaterial({ map: halo(), color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 })); h.scale.setScalar(e); return h; };
export const GENTE = {
  campones: () => ({ h: sorte(1.65, 1.82), roupa: escolhe([0x8a5a3c, 0x6b6a45, 0x57616b]), roupa2: 0x4d4030, saia: 0.4, chapeu: ['palha', 0x8a7848], barba: escolhe([null, 0x5a4330]), cabelo: [escolhe(['calvo', 'solto']), 0x4a3624] }), camponesa: () => ({ mulher: true, h: sorte(1.58, 1.7), roupa: escolhe([0x8f4f42, 0x5f6f58, 0x7a5d75]), saia: 0.82, cabelo: ['longo', 0x4a3220], labios: 0xa65a4c, chapeu: ['touca', 0xd8cdb4] }),
  crianca: () => ({ h: 1.15, roupa: escolhe([0xb08a4a, 0x6c7f84]), saia: 0.45, chapeu: ['cabelo', 0x4a3524] }), mercador: () => ({ h: 1.78, barriga: 0.245, roupa: 0x7b2f35, roupa2: 0x3c2a2a, saia: 0.5, chapeu: ['barrete', 0x2f3f4a], barba: 0x6d4a2c, estilo: 'carro' }),
  febril: () => ({ h: sorte(1.6, 1.75), pele: 0xd9b7a0, roupa: escolhe([0xa39a80, 0x8d8b77]), saia: 0.85, chapeu: ['capuz', 0x857f68] }), monja: () => ({ mulher: true, h: 1.66, roupa: 0x4a5a46, saia: 0.9, chapeu: ['capuz', 0xd9d3bd] }),
  soldado: () => ({ h: 1.82, roupa: 0x54606a, roupa2: 0x33383c, ombro: 0x8d979b, saia: 0.36, chapeu: ['elmo', 0x7d878a], mao: alabarda, estilo: 'heroi' }), cortejo: () => ({ h: 1.76, pele: 0x9fb3a6, roupa: 0x3f4a4a, saia: 0.92, chapeu: ['capuz', 0x343e3f], magro: 0.85 }),
};
for (const t in GENTE) { const f = GENTE[t]; GENTE[t] = () => comTraje(f(), t); }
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
  recolhe(ks) { for (const k of ks) { const [t] = Object.keys(GENTE).filter((q) => k.startsWith(q)).sort((a, b) => b.length - a.length); if (!t) continue; const luz = LANTERNA[k.slice(t.length)] ? k.slice(t.length) : null; this.g = [{ f: this.#tira(t, luz), p: { x: 0, y: 0, z: 0 }, v: 0 }]; const antes = this.gentes.length; this.acolhe(true); const a = this.gentes[antes]; if (a) chega(a, antes, true); } }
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
    if (this.jogo.heroi.p.z < 60) for (const a of this.gentes) vive(a, dt, this.jogo);
    for (let i = this.mortos.length - 1; i >= 0; i--) { const a = this.mortos[i]; a.k += dt; if (a.k > 9) { this.#poe(a.f); this.mortos.splice(i, 1); } }
  }
  /** Quem entra passa a viver na cidade: aquece-se e depois procura o que fazer. Mostram-se 14; os outros ficam dentro de casa. */
  acolhe() { for (const a of this.g) { const i = this.gentes.length; if (i >= 14) { this.#poe(a.f); continue; } a.i = i; a.t = Object.keys(GENTE).filter((q) => a.f.k.startsWith(q)).sort((x, y) => y.length - x.length)[0]; chega(a, i); this.gentes.push(a); } this.g = []; this.carro.visible = false; }
  /** Gente salva no ermo: entra pela porta como os outros. */
  traz(l) { const g = this.g, c = this.carro.visible; this.g = l.map((t, i) => ({ f: this.#tira(t), p: { x: i - l.length / 2, y: 0, z: -4 - i * 0.7 }, v: 0 })); this.acolhe(); this.g = g; this.carro.visible = c; }
  anima(dt) { this.t = (this.t ?? 0) + dt; const o = this.jogo.heroi.p; for (const a of this.g) { a.f.anda(dt, a.v); a.f.anima(dt, a.p, a.rumo ?? Math.PI); } for (const a of this.gentes) { const ve = !a.dentro && longe(a.p, o) < 62; a.f.no.visible = ve; if (ve) { a.f.anda(dt, a.v); gesto(a, this.t); a.f.anima(dt, a.p, a.rumo ?? Math.PI); } } for (const a of this.mortos) { a.f.age('morto', a.k); a.f.anima(dt, a.p, a.rumo ?? 0); } if (this.carro.visible && this.g[0]) { this.carro.position.set(this.g[0].p.x, 0, this.g[0].p.z - 1.45); this.carro.rotation.y = Math.PI; } }
}

/** A gente da Portagem: anda pelas ruas de dia, recolhe-se à noite. Quem tem ofício fica no seu posto e fala. */
const VIZINHOS = ['campones', 'camponesa', 'campones', 'crianca', 'camponesa', 'monja', 'campones', 'mercador', 'camponesa', 'soldado', 'crianca', 'campones'];
export const OFICIOS = {
  ferreira: { nome: 'Urraca, a ferreira', p: { x: 13.7, z: -17.1, r: -PI / 2 }, forma: () => ({ mulher: true, h: 1.74, ombros: 1.05, pele: 0xb07a55, cabelo: ['tranca', 0x3a2216], roupa: 0x6a4a35, roupa2: 0x33291f, saia: 0.5, manga: 0xb07a55, manguito: 0x4d3120, mao: martelo, tronco: () => [macio(new T.CylinderGeometry(0.19, 0.235, 0.42, 14, 1, true, -1.05, 2.1).scale(1, 1, 0.8).translate(0, 0.22, 0.012), 0x59402c, 0.35)] }) },
  boticaria: { nome: 'Irmã Aldonça, boticária', p: { x: -13.7, z: -17.1, r: PI / 2 }, forma: () => ({ mulher: true, h: 1.64, roupa: 0x4a5a46, saia: 0.9, chapeu: ['capuz', 0xd9d3bd], lanterna: 0x86ffd0 }) },
  deao: { nome: 'O deão da Sé', p: { x: 2.6, z: -83.4, r: 0 }, forma: () => ({ h: 1.78, pele: 0xd9b08f, cabelo: ['tonsura', 0xb8b2a6], barba: 0xc9c4b8, barbaL: 1.5, roupa: 0x5a1f22, roupa2: 0x2a1718, saia: 0.95, barra: 0xa88a45, gola: 0xa88a45, mao: cajado }) },
  mercador: { nome: 'Mestre Gil, mercador', p: { x: 9.6, z: -52, r: -0.8 }, forma: () => ({ h: 1.7, pele: 0xb98a64, barba: 0x6b4a30, barbaL: 0.8, chapeu: ['capuz', 0x4a2430], roupa: 0x5a2a34, roupa2: 0x2c2028, saia: 0.8, barra: 0xb8953f, gola: 0xb8953f }) },
  mestre: { nome: 'Mestre Bento, das obras', p: { x: 11.4, z: -9.4, r: -0.7 }, forma: () => ({ h: 1.76, ombros: 1.12, barriga: 0.23, pele: 0xb07a58, barba: 0x8a8478, barbaL: 0.9, cabelo: ['calvo', 0x8a8478], roupa: 0x8a6a48, roupa2: 0x3a3028, saia: 0.42, manguito: 0x4d3120, mao: martelo, tronco: () => [macio(new T.CylinderGeometry(0.2, 0.25, 0.44, 14, 1, true, -1.05, 2.1).scale(1, 1, 0.85).translate(0, 0.2, 0.02), 0x6a4a30, 0.35)] }) },
  taberneiro: { nome: 'Tomé, da taberna', p: { x: -9.6, z: -50.2, r: 0.6 }, forma: () => ({ h: 1.72, barriga: 0.25, pele: 0xc08a68, barba: 0x5a3520, cabelo: ['calvo', 0x5a3520], roupa: 0x8a6a3a, roupa2: 0x3b3027, saia: 0.4 }) },
};
{ const quem = { mercador: 'gil', mestre: 'bento', taberneiro: 'tome' }; for (const k in OFICIOS) { const f = OFICIOS[k].forma; OFICIOS[k].forma = () => comTraje(f(), quem[k] ?? k); } }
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
  constructor(jogo) { this.jogo = jogo; const c = jogo.cena.s; this.porteiro = new Figura(comTraje({ h: 1.72, barriga: 0.24, barba: 0xa49c8c }, 'porteiro')); c.add(this.porteiro.no); const arco = () => [caixa(0.05, 0.07, 0.7, 0, 0, 0.25, 0x5a4129), caixa(0.75, 0.04, 0.04, 0, 0, 0.52, 0x8d979b)]; this.b = [0, 1].map(() => { const f = new Figura(comTraje({ h: 1.7, mao: arco }, 'besteiro')); c.add(f.no); return { f, t: 1, r: 0 }; }); const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)); this.risco = new T.Line(g, new T.LineBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0 })); this.risco.frustumCulled = false; c.add(this.risco); }
  passo(dt) {
    const j = this.jogo, P = j.p; this.risco.material.opacity = Math.max(0, this.risco.material.opacity - dt * 5); if (!P.melhorias.has('besta') || P.fogos[0] <= 0 || P.fase !== 'noite') return;
    this.b.forEach((b, i) => { b.t -= dt; if (b.t > 0) return; const o = { x: i ? 9 : -9, y: N.muro.h + 1.4, z: -0.9 }; let a = null, m = 24; for (const x of j.bestas.vivas) { if (x.est === 'sobe' || x.p.z < 1) continue; const d = longe(o, x.p); if (d < m) { m = d; a = x; } } if (!a) { b.t = 0.4; return; } b.t = 3.4; b.r = Math.atan2(a.p.x - o.x, a.p.z - o.z); const v = this.risco.geometry.attributes.position; v.setXYZ(0, o.x, o.y, o.z); v.setXYZ(1, a.p.x, 1.2, a.p.z); v.needsUpdate = true; this.risco.material.opacity = 0.9; j.bestas.fere(a, 1, o, 2); j.diz('virote', { p: o }); });
  }
  anima(dt) { const P = this.jogo.p, mexe = Math.abs(P.gradeAlvo - P.gradeAlt) > 0.02, f = this.porteiro; f.anda(dt, 0); if (mexe) f.age('manivela', 0); f.anima(dt, { x: 4.6, y: 0, z: -4.35 }, 0); const on = P.melhorias.has('besta'); this.b.forEach((b, i) => { b.f.no.visible = on; if (on) { b.f.anda(dt, 0); b.f.age('besta', 0); b.f.anima(dt, { x: i ? 9 : -9, y: N.muro.h, z: -1 }, b.r); } }); }
}
