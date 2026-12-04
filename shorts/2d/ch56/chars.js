// Módulo 3 · elenco em blocos, com roupa da época (URSS, 1986).
import { cutout } from '../hib2/lib.js';
const suit = { top: ['', '#27323f'], legs: ['', '#27323f'], sleeve: ['', '#27323f'], front: true, patch: '#c8302a', mask: true, gloves: true, noCap: true, boots: ['', '#14110d'] };
export function makeCast() {
  const AL = cutout(civ(5, { ...suit, hat: 'hard', hatC: '#e0b030', hair: { c: '#5a3a1e', style: 'short' } }), 1.76, 1);
  const VA = cutout(civ(8, { ...suit, hat: 'hard', hatC: '#c8c4b8', hair: { c: '#141010', style: 'curly' } }), 1.83, 1);
  const BO = cutout(civ(11, { ...suit, hat: 'hard', hatC: '#d89a2a', hair: { c: '#8a8a8a', style: 'short' }, stubble: true }), 1.72, 1);
  // os mesmos três em roupa de trabalho (antes de vestir o traje)
  const work = [[5, 1.76, '#5a5a48', { c: '#5a3a1e', style: 'short' }], [8, 1.83, '#4a5260', { c: '#141010', style: 'curly' }], [11, 1.72, '#6a5a44', { c: '#8a8a8a', style: 'short' }]]
    .map(([n, h, col, hair]) => cutout(civ(n, { top: ['', col], legs: ['', '#3a3a3c'], hair, noCap: true, stubble: n === 11 }), h, 1));
  const fire = Array.from({ length: 4 }, (_, i) => cutout(civ(14 + i, { top: ['', '#3e3e34'], legs: ['', '#3e3e34'], front: true, bands: '#d8c84a', gloves: true, hat: 'fire', hatC: '#55595c', noCap: true }), 1.7 + (i % 2) * 0.06, 1));
  const sci = Array.from({ length: 4 }, (_, i) => cutout(civ(20 + i, { top: ['', '#f0f0e8'], legs: ['', '#3a3a3e'], longCoat: true, noCap: true }), 1.66 + (i % 3) * 0.05, 1));
  const civs = Array.from({ length: 8 }, (_, i) => cutout(civ(30 + i, i % 3 === 1 ? { hat: 'scarf', hatC: '#a84a4a' } : { noCap: i % 2 === 0 }), 1.58 + (i % 3) * 0.08, 1));
  const kids = Array.from({ length: 3 }, (_, i) => cutout(civ(40 + i, { kid: 1 }), 1.08, 1));
  return { AL, VA, BO, work, fire, sci, civs, kids, three: [AL, VA, BO] };
}
