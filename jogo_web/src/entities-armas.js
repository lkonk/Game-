// entities-armas.js — formas das armas e armaduras que se encontram. Só geometria: os números estão em quest-itens.js.
import * as T from 'three';
import { macio, molda, caixa, tubo } from './world.js';
import { alabarda, martelo, lanca, cajado, haste, chapa, aro, torno, ovo, brilhoDe } from './entities.js';

const PI = Math.PI, LAM = [0x98a19e, 0xc4ccc8, 0xe2e8e2, 0xbdeaff], GUARDA = [0x4a4038, 0x7a6238, 0xc9993f, 0xf0c860], PUNHO = [0x4d3120, 0x5a2a20, 0x2b2f45, 0x3a1626];
/** Cor do brilho das relíquias, por arma. */
export const LUME = 0x8fdcff;

const lamina = (l, larg, z0, c, esp = 0.016, ponta = 0.22) => macio(molda(new T.BoxGeometry(esp, larg, l, 1, 2, 9).translate(0, 0, l / 2), (v) => { const q = Math.max(0, (v.z - (l - ponta)) / ponta); v.y *= (1 - q * 0.96) * (1 - 0.22 * (v.z / l)); v.x *= Math.abs(v.y) > larg * 0.3 ? 0.35 : 1; }).translate(0, 0, z0), c, 0.1);
const punho = (z0, z1, r) => [haste(z0, z1, PUNHO[r], 0.017), aro(z0 - 0.015, GUARDA[r], 0.03, 0.045)];
const pinhas = (z, r) => (r > 1 ? [aro(z, GUARDA[r], 0.032, 0.03), aro(z + 0.05, GUARDA[r], 0.029, 0.02)] : []);

/** Cada arma corre ao longo de +z a partir da mão. `r` é a raridade, de 0 a 3. */
export const ARMAS = {
  espada: (r) => [...punho(-0.1, 0.12, r), caixa(0.035, 0.26, 0.035, 0, 0, 0.14, GUARDA[r]), lamina(0.92, 0.072, 0.155, LAM[r]), caixa(0.02, 0.014, 0.6, 0, 0, 0.45, r > 1 ? GUARDA[r] : 0x7d8683), ...(r > 1 ? [ovo(0.024, 0.024, 0.024, 0, 0, 0.14, r > 2 ? LUME : 0xa8382a, 0, 8), ovo(0.022, 0.03, 0.022, 0, 0.14, 0.14, GUARDA[r], 0, 7), ovo(0.022, 0.03, 0.022, 0, -0.14, 0.14, GUARDA[r], 0, 7)] : [])],
  montante: (r) => [...punho(-0.32, 0.16, r), caixa(0.045, 0.42, 0.045, 0, 0, 0.19, GUARDA[r]), caixa(0.03, 0.2, 0.035, 0, 0, 0.36, GUARDA[r]), lamina(1.5, 0.105, 0.2, LAM[r], 0.022, 0.26), caixa(0.026, 0.02, 0.95, 0, 0, 0.72, r > 1 ? GUARDA[r] : 0x7d8683), aro(-0.08, 0x2b1c10, 0.024, 0.05)],
  machado: (r) => [haste(-0.38, 0.92, PUNHO[r], 0.022), chapa([[0.68, -0.02], [0.6, -0.2], [0.56, -0.34], [0.76, -0.38], [0.96, -0.33], [0.9, -0.18], [0.84, -0.02]], 0.014, LAM[r]), chapa([[0.7, 0.02], [0.72, 0.1], [0.76, 0.2], [0.8, 0.1], [0.82, 0.02]], 0.016, LAM[r]), caixa(0.06, 0.08, 0.2, 0, 0, 0.77, GUARDA[r]), aro(-0.38, GUARDA[r], 0.03), ...pinhas(0.55, r)],
  maca: (r) => [haste(-0.3, 0.62, PUNHO[r], 0.02), ...Array.from({ length: 7 }, (_, i) => macio(new T.BoxGeometry(0.014, 0.1, 0.2, 1, 1, 2).translate(0, 0.085, 0).rotateZ((i / 7) * 2 * PI).translate(0, 0, 0.74), LAM[r], 0.2)), macio(new T.CylinderGeometry(0.05, 0.05, 0.24, 10).rotateX(PI / 2).translate(0, 0, 0.74), GUARDA[r], 0.2), macio(new T.ConeGeometry(0.035, 0.1, 7).rotateX(PI / 2).translate(0, 0, 0.9), LAM[r], 0), aro(-0.3, GUARDA[r], 0.032), ...pinhas(0.5, r)],
  alabarda: (r) => [...alabarda(), ...pinhas(1.1, r), ...(r ? [chapa([[1.34, -0.31], [1.28, -0.38], [1.5, -0.4], [1.62, -0.33], [1.5, -0.31]], 0.006, LAM[r])] : [])],
  martelo: (r) => [...martelo(), ...pinhas(0.8, r), ...(r ? [aro(1.2, GUARDA[r], 0.075, 0.06)] : [])],
  lanca: (r) => [...lanca(), ...pinhas(1.6, r), ...(r ? [-1, 1].map((s) => macio(new T.ConeGeometry(0.02, 0.26, 5).rotateX(PI / 2 - s * 0.5).translate(0, s * 0.1, 2.02), LAM[r], 0)) : [])],
  cajado: (r) => [...cajado(), ...pinhas(1.2, r), ...(r ? [0, 1, 2, 3].map((i) => macio(new T.ConeGeometry(0.018, 0.1, 5).rotateX(PI / 2 - i * 0.9 + 0.8).translate(0, -0.02 + Math.sin(i * 0.9 - 0.4) * 0.17, 1.66 + Math.cos(i * 0.9 - 0.4) * 0.17), GUARDA[r], 0)) : [])],
};
/** Onde brilha cada arma quando é relíquia: distâncias ao longo da haste. */
const PONTA = { espada: [0.5, 0.9], montante: [0.7, 1.2, 1.6], machado: [0.78], maca: [0.76], alabarda: [1.45, 1.85], martelo: [1.2], lanca: [2.05, 2.3], cajado: [1.66] };

const ACO2 = [0x7f8987, 0x9aa5a6, 0xb4bfc0, 0xcfe0e6], ORO = [0x5c4a2e, 0x8a6a35, 0xc9993f, 0xf0c860];
const rebites = (b, c, linhas = 4) => Array.from({ length: linhas * 6 }, (_, i) => { const a = -0.95 + (i % 6) * 0.38, y = 0.1 + ((i / 6) | 0) * 0.1, k = (y < 0.2 ? b + 0.02 : 0.225); return ovo(0.011, 0.011, 0.008, Math.sin(a) * k, y, Math.cos(a) * k * 0.74, c, 0, 5); });
const placa = (b, om, c, f = 0.35) => torno([[b * 1.05 + 0.02, 0.07], [Math.max(b, 0.2) + 0.035, 0.18], [0.242 * om, 0.3], [0.238 * om, 0.38], [0.18 * om, 0.47]], c, { sz: 0.8, n: 20, f });

/** Armaduras: o que muda na figura de quem as veste. Recebem a forma de base, para respeitarem o corpo. */
export const PEITOS = {
  gibao: (r, d) => { const c = [0x7a6a4c, 0x4d6138, 0x7a2c3a, 0x2c4a63][r], b = d.barriga ?? 0.19; return { roupa: c, manga: c, punho: d.punho, ombro: r > 1 ? ACO2[r] : undefined, gola: ORO[r], saia: Math.max(d.saia ?? 0, 0.42), barra: ORO[r], tronco: () => [...Array.from({ length: 9 }, (_, i) => { const a = -1.2 + i * 0.3, k = Math.max(b, 0.2); return caixa(0.007, 0.32, 0.01, Math.sin(a) * (k + 0.012), 0.24, Math.cos(a) * (k + 0.012) * 0.74, 0x2b2218, 0, a); }), ...[0.12, 0.21, 0.3, 0.39].map((y) => ovo(0.014, 0.014, 0.01, 0, y, 0.172, ORO[r], 0, 7))], anca: undefined }; },
  malha: (r, d) => { const c = [0x666e6c, 0x7d8688, 0x96a2a4, 0xb4c8d0][r], b = d.barriga ?? 0.19; return { roupa: c, manga: c, punho: c, manguito: ACO2[r], gola: c, saia: 0.5, barra: ORO[r], ombro: r ? ACO2[r] : undefined, tronco: () => [...Array.from({ length: 8 }, (_, i) => torno([[(i < 3 ? b * 1.01 : 0.214) + 0.006, 0.09 + i * 0.045], [(i < 3 ? b * 1.01 : 0.214) + 0.012, 0.1 + i * 0.045], [(i < 3 ? b * 1.01 : 0.214) + 0.006, 0.112 + i * 0.045]], c, { sz: 0.74, n: 18, f: 0.4 })), caixa(0.17, 0.42, 0.014, 0, 0.23, b * 0.74 + 0.035, [0x5b4632, 0x8c2f28, 0x2c4a63, 0x3a1626][r]), caixa(0.03, 0.2, 0.018, 0, 0.27, b * 0.74 + 0.038, ORO[r]), caixa(0.1, 0.03, 0.018, 0, 0.3, b * 0.74 + 0.038, ORO[r])], anca: undefined }; },
  brigantina: (r, d) => { const c = [0x4d3a28, 0x5a2a22, 0x23384a, 0x3a1a3a][r], b = d.barriga ?? 0.19; return { roupa: c, manga: d.roupa2 ?? 0x3f3529, ombro: ACO2[r], manguito: ACO2[r], gola: ACO2[r], saia: 0.34, barra: ORO[r], tronco: () => rebites(b, ORO[r]), anca: () => [-1, 0, 1].map((i) => macio(new T.BoxGeometry(0.13, 0.24, 0.02).rotateX(-0.12).translate(i * 0.15, -0.14, 0.22 - Math.abs(i) * 0.05).rotateY(0), c, 0.35)) }; },
  couraca: (r, d) => { const c = ACO2[r], b = d.barriga ?? 0.19, om = d.ombros ?? 1; return { roupa: [0x4a4338, 0x54382c, 0x6e2320, 0x1f2f45][r], manga: 0x4a5052, punho: c, ombro: c, manguito: c, luva: 0x565f60, gola: c, bota: 0x4a5052, saia: 0.36, barra: ORO[r], tronco: () => [placa(b, om, c), caixa(0.012, 0.3, 0.03, 0, 0.26, Math.max(b, 0.2) * 0.8 + 0.02, r > 1 ? ORO[r] : c), torno([[b * 1.06 + 0.03, 0.055], [b * 1.08 + 0.045, 0.07], [b * 1.04 + 0.03, 0.095]], ORO[r], { sz: 0.8, n: 20 }), ...(r > 1 ? [ovo(0.04, 0.05, 0.02, 0, 0.33, 0.19, r > 2 ? LUME : ORO[r], 0, 9)] : [])], anca: () => [-1, 1].map((s) => macio(molda(new T.CylinderGeometry(0.11, 0.13, 0.26, 10, 1, true, -1.1, 2.2), () => {}).translate(s * 0.11, -0.13, 0.08), c, 0.35)) }; },
};
/** Elmos: tipo de chapéu e cor. */
export const ELMOS = {
  capuz: (r) => ({ chapeu: ['capuz', [0x5a4a35, 0x3f5236, 0x4a2430, 0x20304a][r]], cabelo: undefined }), ferro: (r) => ({ chapeu: ['elmo', ACO2[r]] }),
  bacinete: (r) => ({ chapeu: ['bacinete', ACO2[r]] }), celada: (r) => ({ chapeu: ['celada', ACO2[r]] }), coroa: () => ({ chapeu: ['coroa', 0xd9ae4a] }), chifres: (r) => ({ chapeu: ['chifres', ACO2[r]] }),
};
/** Junta à figura de base o que está equipado. */
export function comEquipamento(base, eq) {
  let d = { ...base }; if (eq.peito) d = { ...d, ...PEITOS[eq.peito.t](eq.peito.r, base) }; if (eq.elmo) { const e = ELMOS[eq.elmo.t](eq.elmo.r); d = { ...d, ...e, cabelo: 'cabelo' in e ? e.cabelo : d.cabelo }; } if (eq.arma) d.mao = () => ARMAS[eq.arma.t](eq.arma.r); return d;
}
/** Brilho das relíquias, agarrado à mão da figura. */
export function acende(f, arma) { if (arma?.r !== 3) return; for (const z of PONTA[arma.t]) { const h = brilhoDe(LUME, 0.5); h.material.opacity = 0.45; h.position.set(0, 0, z); f.arma.add(h); } }
/** Peças soltas para as miniaturas da mochila. */
export const amuleto = (cor, r) => [macio(new T.TorusGeometry(0.2, 0.012, 6, 26, 4.4).rotateZ(-0.63).translate(0, 0.16, 0), ORO[r], 0), macio(new T.TorusGeometry(0.1, 0.022, 7, 20).translate(0, -0.12, 0), ORO[r], 0.2), macio(new T.OctahedronGeometry(0.085).scale(1, 1.25, 0.6).translate(0, -0.12, 0), cor, 0), tubo(0.012, 0.012, 0.05, 0, -0.01, 0, ORO[r], 6)];
