// Elenco em blocos (URSS, 1986). Todos com a mesma altura base (STYLE_LOCK.HUMAN_HEIGHT) e criados só quando o ato precisa.
import { cutout, THREE, M } from '../hib2/lib.js';
const H = () => window.STYLE_LOCK.HUMAN_HEIGHT;
const suit = { top: ['', '#27323f'], legs: ['', '#27323f'], sleeve: ['', '#27323f'], front: true, patch: '#c8302a', mask: true, gloves: true, noCap: true, boots: ['', '#14110d'] };
const memo = {};
// lanterna de capacete (a luz sai da lente; a lente acende/apaga junto com o holofote do porão)
function headlamp(p) { const R = p.R, head = R.head; R.root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(head), top = head.worldToLocal(new THREE.Vector3(0, bb.max.y, bb.max.z));
  const g = new THREE.Group(); g.position.set(0, top.y - 0.13, top.z + 0.015); head.add(g); const body = M({ color: '#2a2c2a', roughness: 0.5, metalness: 0.4 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.07, 14), body); c.rotation.x = Math.PI / 2; c.position.z = 0.03; c.castShadow = true; g.add(c);
  const lens = new THREE.MeshBasicMaterial({ color: '#3a3a30' }); lens.userData.noInk = true; const l = new THREE.Mesh(new THREE.CircleGeometry(0.03, 14), lens); l.position.z = 0.0665; g.add(l);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.02), body); strap.position.z = -0.003; g.add(strap);
  p.lamp = { g, set(k) { lens.color.set(k > 0.5 ? '#fff6dc' : k > 0 ? '#8a8270' : '#3a3a30'); } }; return p; }
const once = (k, f) => () => (memo[k] ??= f());
export const cast = {
  // os três do porão: traje de mergulho, respirador e capacete do início ao fim (nada é removido em cena)
  trio: once('trio', () => [
    cutout(civ(5, { ...suit, hat: 'hard', hatC: '#e0b030', hair: { c: '#5a3a1e', style: 'short' } }), H(), 1),
    cutout(civ(8, { ...suit, hat: 'hard', hatC: '#c8c4b8', hair: { c: '#141010', style: 'curly' } }), H(), 1),
    cutout(civ(11, { ...suit, hat: 'hard', hatC: '#d89a2a', hair: { c: '#8a8a8a', style: 'short' }, stubble: true }), H(), 1)].map(headlamp)),
  // bombeiros de 1986: lona, capacete com aba de nuca, sem máscara
  fire: once('fire', () => Array.from({ length: 3 }, (_, i) => cutout(civ(14 + i, { top: ['', '#3e3e34'], legs: ['', '#3e3e34'], front: true, bands: '#d8c84a', gloves: true, hat: 'fire', hatC: '#55595c', noCap: true }), H(), 1))),
  // cientistas da comissão: jaleco branco longo
  sci: once('sci', () => Array.from({ length: 4 }, (_, i) => cutout(civ(20 + i, { top: ['', '#f0f0e8'], legs: ['', '#3a3a3e'], longCoat: true, noCap: true }), H(), 1))),
};
