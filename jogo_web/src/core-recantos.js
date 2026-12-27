// core-recantos.js — onde ficam os recantos: pequenos achados ao longo de todas as estradas. Só contas; as peças estão em world-recantos.js. A semente é fixa, por isso o mundo é igual em todas as partidas.
import { regiao, terreno } from './core-mapa.js';
import './core-longe.js';
import { RECANTOS_FIXOS } from './core-recantos-fixos.js';

/** Raio que cada peça ocupa. */
const RAIO = { aqueduto: 25, arcada: 14, carvalho: 9, torre: 9, casa: 8, campas: 9, queda: 11, poco: 4, alminha: 3.4, guia: 3, acampa: 6, carroca: 5, runa: 6, fogo: 5, estatua: 6, pendoes: 6 };
/** Terras secas: as peças levam pedra e pano sem hera. */
const SECOS = new Set(['brasa', 'ossario', 'olhos', 'penedia', 'cinza', 'lancas', 'laminas']);
/** Os que guardam uma arca, e o que lá está. */
const ARCA = { torre: [0, -1.6], casa: [1.2, -1.2], carvalho: [3.1, -2.4], queda: [-4.6, 1.5], runa: [0.1, -3.4] };

/** Já escolhidos: a lista vem de core-recantos-fixos.js, para o relevo poder mudar sem mexer nas arcas. */
export const RECANTOS = RECANTOS_FIXOS.map(([k, x, z, ry], n) => { const y = terreno(x, z), re = regiao(x, z), o = { k, x, z, ry, y, r: RAIO[k], re, neve: re === 'neve' || re === 'geada', seco: SECOS.has(re), n }, A = ARCA[k]; if (A) { const cs = Math.cos(ry), sn = Math.sin(ry); o.arca = [x + A[0] * cs + A[1] * sn, z - A[0] * sn + A[1] * cs]; } return o; });
const CASAS = new Map(); for (const o of RECANTOS) for (let i = Math.floor((o.x - o.r) / 32); i <= Math.floor((o.x + o.r) / 32); i++) for (let k = Math.floor((o.z - o.r) / 32); k <= Math.floor((o.z + o.r) / 32); k++) { const c = i * 8192 + k; (CASAS.get(c) ?? CASAS.set(c, []).get(c)).push(o); }
/** O recanto que ocupa este ponto, se houver: aí não nascem árvores. */
export const recantoEm = (x, z) => { for (const o of CASAS.get(Math.floor(x / 32) * 8192 + Math.floor(z / 32)) ?? []) if (Math.hypot(o.x - x, o.z - z) < o.r * (o.k === 'aqueduto' ? 0.4 : 1)) return o; return null; };
/** Arcas escondidas nos recantos, no feitio das outras: [lugar, dx, dz, prémio]. Ficam sempre no fim da lista, para as partidas antigas não trocarem de arca. */
export const ARCAS_RECANTO = RECANTOS.filter((o) => o.arca).slice(0, 60).map((o, i) => [{ id: 'recanto', x: o.arca[0], z: o.arca[1], y: o.y, fogo: [Math.sin(o.ry) * 6, Math.cos(o.ry) * 6] }, 0, 0, [{ ouro: 35 + (i % 5) * 12, ervas: 2 }, { ferro: 3 + (i % 4), ouro: 20 }, { pao: 3, ouro: 30, turfa: 4 }][i % 3]]);
