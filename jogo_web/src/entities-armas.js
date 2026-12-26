// entities-armas.js — formas das armas e armaduras que se encontram. Só geometria: os números estão em quest-itens.js.
import * as T from 'three';
import * as V from './entities-trajes.js';
import { macio, molda, caixa, tubo } from './world.js';
import { alabarda, martelo, lanca, cajado, haste, chapa, aro, torno, ovo, brilhoDe } from './entities.js';

const PI = Math.PI, LAM = [0x6a706e, 0x868e8c, 0x9ea6a4, 0x98bccc], GUARDA = [0x3a322c, 0x5c4a2e, 0x7a5c2c, 0x94722f], PUNHO = [0x4d3120, 0x5a2a20, 0x2b2f45, 0x3a1626];
/** Cor do brilho das relíquias, por arma. */
export const LUME = 0x8fdcff;

const lamina = (l, larg, z0, c, esp = 0.016, ponta = 0.22) => macio(molda(new T.BoxGeometry(esp, larg, l, 1, 2, 9).translate(0, 0, l / 2), (v) => { const q = Math.max(0, (v.z - (l - ponta)) / ponta); v.y *= (1 - q * 0.96) * (1 - 0.22 * (v.z / l)); v.x *= Math.abs(v.y) > larg * 0.3 ? 0.35 : 1; }).translate(0, 0, z0), c, 0.1);
/** Guarda de cruz: dois braços que afilam e tombam para a lâmina, com botão no meio. */
const guarda = (z, w, r) => [...[-1, 1].flatMap((s) => [macio(molda(new T.CylinderGeometry(0.009, 0.017, w, 8, 4).translate(0, w / 2, 0), (v) => { v.z += (v.y / w) ** 2 * 0.045; }).scale(1, s, 1).translate(0, 0, z), GUARDA[r], 0.1), ovo(0.014, 0.017, 0.014, 0, s * w, z + 0.045, GUARDA[r], 0, 8)]), ovo(0.026, 0.034, 0.024, 0, 0, z, GUARDA[r], 0, 10)];
const punho = (z0, z1, r) => [haste(z0, z1, PUNHO[r], 0.017), ovo(0.03, 0.034, 0.024, 0, 0, z0 - 0.02, GUARDA[r], 0, 10), ...[0.25, 0.5, 0.75].map((q) => aro(z0 + (z1 - z0) * q, 0x8a7448, 0.0185, 0.006))];
const pinhas = (z, r) => (r > 1 ? [aro(z, GUARDA[r], 0.032, 0.03), aro(z + 0.05, GUARDA[r], 0.029, 0.02)] : []);

/** Cada arma corre ao longo de +z a partir da mão. `r` é a raridade, de 0 a 3. */
export const ARMAS = {
  espada: (r) => [...punho(-0.1, 0.12, r), ...guarda(0.135, 0.13, r), lamina(0.92, 0.072, 0.155, LAM[r]), caixa(0.02, 0.014, 0.6, 0, 0, 0.45, 0x4a5050), ...(r > 1 ? [-1, 1].map((s) => ovo(0.01, 0.014, 0.014, s * 0.022, 0, 0.135, r > 2 ? LUME : 0x8a2c22, 0, 8)) : [])],
  montante: (r) => [...punho(-0.32, 0.16, r), ...guarda(0.18, 0.21, r), ...guarda(0.36, 0.085, r), lamina(1.5, 0.105, 0.2, LAM[r], 0.022, 0.26), caixa(0.026, 0.02, 0.95, 0, 0, 0.72, 0x4a5050), aro(-0.08, 0x2b1c10, 0.024, 0.05)],
  machado: (r) => [haste(-0.38, 0.92, PUNHO[r], 0.022), chapa([[0.68, -0.02], [0.6, -0.2], [0.56, -0.34], [0.76, -0.38], [0.96, -0.33], [0.9, -0.18], [0.84, -0.02]], 0.014, LAM[r]), chapa([[0.7, 0.02], [0.72, 0.1], [0.76, 0.2], [0.8, 0.1], [0.82, 0.02]], 0.016, LAM[r]), caixa(0.06, 0.08, 0.2, 0, 0, 0.77, GUARDA[r]), aro(-0.38, GUARDA[r], 0.03), ...pinhas(0.55, r)],
  maca: (r) => [haste(-0.3, 0.62, PUNHO[r], 0.02), ...Array.from({ length: 7 }, (_, i) => macio(new T.BoxGeometry(0.014, 0.1, 0.2, 1, 1, 2).translate(0, 0.085, 0).rotateZ((i / 7) * 2 * PI).translate(0, 0, 0.74), LAM[r], 0.2)), macio(new T.CylinderGeometry(0.05, 0.05, 0.24, 10).rotateX(PI / 2).translate(0, 0, 0.74), GUARDA[r], 0.2), macio(new T.ConeGeometry(0.035, 0.1, 7).rotateX(PI / 2).translate(0, 0, 0.9), LAM[r], 0), aro(-0.3, GUARDA[r], 0.032), ...pinhas(0.5, r)],
  alabarda: (r) => [...alabarda(), ...pinhas(1.1, r), ...(r ? [chapa([[1.34, -0.31], [1.28, -0.38], [1.5, -0.4], [1.62, -0.33], [1.5, -0.31]], 0.006, LAM[r])] : [])],
  martelo: (r) => [...martelo(), ...pinhas(0.8, r), ...(r ? [aro(1.2, GUARDA[r], 0.075, 0.06)] : [])],
  lanca: (r) => [...lanca(), ...pinhas(1.6, r), ...(r ? [-1, 1].map((s) => macio(new T.ConeGeometry(0.02, 0.26, 5).rotateX(PI / 2 - s * 0.5).translate(0, s * 0.1, 2.02), LAM[r], 0)) : [])],
  cajado: (r) => [...cajado(), ...pinhas(1.2, r), ...(r ? [0, 1, 2, 3].map((i) => macio(new T.ConeGeometry(0.018, 0.1, 5).rotateX(PI / 2 - i * 0.9 + 0.8).translate(0, -0.02 + Math.sin(i * 0.9 - 0.4) * 0.17, 1.66 + Math.cos(i * 0.9 - 0.4) * 0.17), GUARDA[r], 0)) : [])],
};
/** Onde brilha cada arma quando é relíquia: distâncias ao longo da haste. */
const PONTA = { espada: [0.5, 0.9], montante: [0.7, 1.2, 1.6], machado: [0.78], maca: [0.76], alabarda: [1.45, 1.85], martelo: [1.2], lanca: [2.05, 2.3], cajado: [1.66] };

const ORO = [0x4a3c26, 0x6a5230, 0x8a6a30, 0xa07c38];
/** Escudo de amêndoa, na mão esquerda: chapa abaulada, pintada, com orla de ferro, umbo e golpes. A face aponta para +z quando o braço está dobrado. */
export const escudo = (c, orla, h = 1, torre = false) => () => { const L = (v) => torre ? 0.3 * h : 0.3 * h * (v < 0.42 ? 0.94 + 0.06 * Math.sin(v * 3.7) : Math.max(0.035, Math.max(0, Math.cos(((v - 0.42) / 0.58) * PI * 0.5)) ** 0.72)), S = (u, v, o = 0) => { const x = (u - 0.5) * 2 * L(v), y = (0.46 - v * 1.06) * h; return [x, y, 0.05 - x * x * 1.1 - (v - 0.4) ** 2 * 0.1 + o, 0.62 + 0.4 * Math.abs(Math.sin(u * 7 + v * 11)) + 0.1 * Math.sin(v * 40)]; }, E = { eixo: [0, -0.05, -1] }, l = [...V.grelha(14, 16, S, c, { ...E, pd: V.BROCADO, esc: [0.5, 1], suja: 0.25, forro: 0x2c1f14 }), ...V.rebordo((t) => { const q = t * 2; return q < 1 ? S(0, 1 - q, 0.002) : S(1, q - 1, 0.002); }, 46, 0.014, orla, false, [0, 0, -1]), ...V.rebordo((t) => S(t, 0, 0.002), 14, 0.014, orla, false, [0, 0, -1]), macio(new T.SphereGeometry(0.07, 14, 7, 0, 6.3, 0, 1.5).rotateX(PI / 2).scale(1, 1, 0.8).translate(0, 0.1, 0.045), orla, 0.2), ...Array.from({ length: 8 }, (_, i) => macio(new T.SphereGeometry(0.009, 5, 4).translate(Math.sin(i * 0.785) * 0.088, 0.1 + Math.cos(i * 0.785) * 0.088, 0.046), orla, 0))]; return l.map((q) => q.rotateX(PI / 2 + 0.25).translate(0, -0.205, 0.185)); };
const NOBRE = [0x5a4c34, 0x33402a, 0x4a1c22, 0x1e2f40], ESCURO = [0x565c5c, 0x666e70, 0x767e80, 0x8c9aa2];
/**
 * Armaduras: o traje que troca o de quem as veste. Cada raridade acrescenta peças, orlas e gravação:
 * 0 gasta, 1 de ofício, 2 de fidalgo, 3 relíquia.
 */
export const PEITOS = {
  gibao: (r) => { const c = NOBRE[r], o = ORO[r]; return { fato: { tronco: [V.tunica(c, { pd: r > 1 ? V.BROCADO : V.LOSANGO, pregas: 0.4, gola: V.tom(c, 1.5), atilho: r ? null : 0x2a1c12 })], saia: [V.saia(c, { L: 0.4 + r * 0.05, abre: r > 1 ? 0.7 : 0, barra: r ? o : null, roda: 0.75, pd: r > 1 ? 0 : V.LOSANGO, rasgo: r ? 0 : 0.05 })], bracos: [V.manga(r > 1 ? c : 0x7a705a, { r: 1.08, tufo: r > 1 ? 0.4 : 0, fendas: r > 1 ? o : null }), V.manguito(0x3a281c), r ? V.ombreiras(0x3a281c, { n: 2 + r, m: 2, orla: o, pd: V.PESPONTO }) : null], ombros: [r > 1 ? V.capelina(V.tom(c, 0.7), { L: 0.16, abre: 0.6, barra: o }) : V.banda(0x33221a), r > 2 ? V.joias(o, LUME, 1) : null] } }; },
  malha: (r) => { const c = [0x4c5252, 0x5c6466, 0x6e777a, 0x84929a][r], o = ORO[r], p = [0x3f3020, 0x54201c, 0x20364a, 0x2c1230][r]; return { fato: { tronco: [V.malha(c, { L: 0.44, mangas: false }), V.tabardo(p, { L: 0.56, w: 0.22, de: 0.42, o: 0.034, barra: r ? o : null, pd: r > 1 ? V.BROCADO : 0, rasgo: r ? 0 : 0.08, bico: r > 1 ? 0.05 : 0 }), V.tabardo(p, { L: 0.5, w: 0.22, de: 0.42, o: 0.034, tras: true })], saia: null, bracos: [V.manga(c, { r: 1.04, pd: V.MALHA, m: 3, ate: -0.4 }), V.bracais(ESCURO[r], { orla: o, cotovelo: r > 0 }), r ? V.ombreiras(ESCURO[r], { n: 2 + r, orla: o, pd: r > 1 ? V.GRAVADO : 0 }) : null], ombros: [V.capelina(c, { L: 0.1, abre: 0, pd: V.MALHA, m: 3, fundo: 0.4, barra: r > 1 ? o : null }), r > 2 ? V.joias(o, LUME, 1) : null] } }; },
  brigantina: (r) => { const c = [0x3c2c1e, 0x44201a, 0x1c2c3a, 0x2c1430][r], o = ORO[r]; return { fato: { tronco: [V.malha(0x4c5252, { L: 0.42, mangas: false }), V.couraca(c, { m: 2, orla: o, pd: V.ESCAMA, quilha: 0.3, ate: 0.43 }), V.escarcela(c, { n: 3 + (r > 1), m: 2, orla: o, pd: V.ESCAMA }), r ? V.gorjal(ESCURO[r], { orla: o, pd: r > 1 ? V.GRAVADO : 0 }) : null], saia: null, bracos: [V.manga(V.tom(c, 0.8), { r: 1.05, ate: -0.4 }), V.bracais(ESCURO[r], { orla: o }), V.ombreiras(r > 1 ? ESCURO[r] : c, { n: 3 + r, orla: o, m: r > 1 ? 3 : 2, pd: r > 1 ? V.GRAVADO : V.ESCAMA })], ombros: [V.banda(0x2c1d13, { s: -1, o: 0.046 }), r > 2 ? V.joias(o, LUME, 1) : null] } }; },
  couraca: (r) => { const c = ESCURO[r], o = ORO[r], p = [0x33291f, 0x44221a, 0x4a1614, 0x182238][r]; return { fato: { pernas: [V.calcas(0x24201c, { folga: 0.2 }), V.grevas(c, { orla: o, coxa: r > 0, pd: r > 1 ? V.GRAVADO : 0, bico: 0.02 + r * 0.012 })], tronco: [V.malha(0x4c5252, { L: 0.42, mangas: false }), V.couraca(c, { orla: o, pd: r > 1 ? V.GRAVADO : r ? V.ESTRIAS : 0, ate: 0.43 }), V.escarcela(c, { n: 3 + r, orla: o, pd: r > 1 ? V.GRAVADO : 0 }), V.gorjal(c, { orla: o, pd: r > 1 ? V.GRAVADO : 0, alto: 0.06 + r * 0.008 })], bracos: [V.manga(p, { ate: -0.38 }), V.bracais(c, { orla: o, braco: r > 1, pd: r > 1 ? V.GRAVADO : 0 }), V.ombreiras(c, { n: 3 + r, r: 1 + r * 0.05, orla: o, pd: r > 1 ? V.GRAVADO : 0, espinhos: r > 2 ? 3 : 0 })], saia: r ? [V.tabardo(p, { L: 0.5 + r * 0.06, w: 0.18, de: 0.02, o: 0.078, pd: r > 1 ? V.BROCADO : 0, barra: o, bico: 0.05 })] : null, ombros: r > 2 ? [V.joias(o, LUME, 1)] : null } }; },
};
/** Elmos: tipo de chapéu e cor. As relíquias levam penacho ou véu. */
export const ELMOS = {
  capuz: (r) => ({ chapeu: ['capuz', NOBRE[r]] }), ferro: (r) => ({ chapeu: ['elmo', ESCURO[r]] }),
  bacinete: (r) => ({ chapeu: ['bacinete', ESCURO[r]] }), celada: (r) => ({ chapeu: ['celada', ESCURO[r]], elmo: r > 1 ? [V.penacho([0, 0, 0x5a1a18, 0x24406a][r], { n: 14, h: 0.3 })] : null }), coroa: () => ({ chapeu: ['coroa', 0x9a7a3a] }), chifres: (r) => ({ chapeu: ['chifres', V.tom(ESCURO[r], 0.75)] }),
};
/** Junta à figura de base o que está equipado. */
export function comEquipamento(base, eq) {
  let d = { ...base }; if (eq.peito) { const p = PEITOS[eq.peito.t](eq.peito.r, base); d = { ...d, ...p, manga: undefined, fato: { ...base.fato, ...p.fato } }; } if (eq.elmo) { const { elmo, ...e } = ELMOS[eq.elmo.t](eq.elmo.r); d = { ...d, ...e, cabelo: 'cabelo' in e ? e.cabelo : d.cabelo, fato: { ...d.fato, elmo } }; } if (eq.arma) d.mao = () => ARMAS[eq.arma.t](eq.arma.r); return d;
}
/** Brilho das relíquias, agarrado à mão da figura. */
export function acende(f, arma) { if (arma?.r !== 3) return; for (const z of PONTA[arma.t]) { const h = brilhoDe(LUME, 0.5); h.material.opacity = 0.45; h.position.set(0, 0, z); f.arma.add(h); } }
/** Peças soltas para as miniaturas da mochila. */
export const amuleto = (cor, r) => [macio(new T.TorusGeometry(0.2, 0.012, 6, 26, 4.4).rotateZ(-0.63).translate(0, 0.16, 0), ORO[r], 0), macio(new T.TorusGeometry(0.1, 0.022, 7, 20).translate(0, -0.12, 0), ORO[r], 0.2), macio(new T.OctahedronGeometry(0.085).scale(1, 1.25, 0.6).translate(0, -0.12, 0), cor, 0), tubo(0.012, 0.012, 0.05, 0, -0.01, 0, ORO[r], 6)];
