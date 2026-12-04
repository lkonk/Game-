// Folha dos personagens em blocos (Bloco HQ): um personagem por quadro, estúdio com luz quente e contorno.
import { THREE, scene, camera, renderer, composer, bokeh, bloom, grade, V, cutout, drawPerson, people, rbox, M, plane } from './lib.js';
scene.background = new THREE.Color('#2a2430');
const key = new THREE.DirectionalLight('#ffe2c0', 2.6); key.position.set(3, 5, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); scene.add(key);
const rim = new THREE.DirectionalLight('#9cc8ff', 1.6); rim.position.set(-4, 3, -3); scene.add(rim);
scene.add(new THREE.HemisphereLight('#c8d4e8', '#3a2a22', 0.7));
const floor = plane(scene, 40, 40, M({ color: '#5a4a44', roughness: 0.9 }), 0, 0, 0, -Math.PI / 2);
const wall = plane(scene, 40, 20, M({ color: '#4a3e48', roughness: 1 }), 0, 10, -4);
const HEROO = { ...HERO }, C = [
  [HEROO, 1.78, { turn: 0.25, look: [0.3, 0.1], brow: 0.6, mouth: 'line', cape: 0.4, hR: [130, -215], hL: [-110, -200] }],
  [civ(30, { hat: 'cap', hatC: '#3a4a5a' }), 1.7, { turn: -0.3, look: [-0.4, 0], brow: 0.2, mouth: 'smile' }],
  [civ(31, { hat: 'scarf', hatC: '#a84a4a' }), 1.62, { turn: 0.3, look: [0.5, 0.2], browUp: 1, mouth: 'o', hR: [60, -300], hL: [-60, -300] }],
  [civ(40, { kid: 1 }), 1.1, { turn: -0.2, look: [-0.2, 0.3], mouth: 'smile', hR: [150, -330] }],
  [civ(33), 1.72, { turn: 0.5, look: [0.6, 0], mouth: 'line', ...walkP(0.4) }],
  [civ(41), 1.64, { turn: -0.35, look: [-0.5, 0.1], brow: 0.3, mouth: 'line', hR: [40, -240] }],
];
const P = C.map(([O, h]) => cutout(O, h, 1));
const EXP = [{ mouth: 'o', brow: 1, sweat: 1, look: [-0.6, 0.2] }, { mouth: 'smile', brow: -0.3, hR: [150, -330], hL: [-150, -330], look: [0, 0.2] }, { mouth: 'line', brow: 1.2, look: [0.5, -0.1] }];
window.renderAt = (i) => { for (const p of people) p.m.visible = false;
  if (i < C.length) { const p = P[i], [, h, pose] = C[i]; p.m.position.set(0, 0, 0); p.m.visible = true; p.P = pose; const H = h * 1.12;
    camera.position.set(0.9 * H / 1.8, H * 0.62, 3.6 * H / 1.8); camera.lookAt(0, H * 0.5, 0); camera.fov = 38; }
  else { const p = P[0], e = EXP[i - C.length]; p.m.position.set(0, 0, 0); p.m.visible = true; p.P = { turn: 0.15, cape: 0.4, ...e };
    camera.position.set(0.4, 1.42, 1.9); camera.lookAt(0, 1.36, 0); camera.fov = 34; }
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  for (const p of people) if (p.m.visible) { p.m.rotation.y = Math.atan2(camera.position.x, camera.position.z); drawPerson(p, 1.3); }
  bokeh.uniforms.aperture.value = 0.0; bloom.strength = 0.25; bloom.threshold = 0.9; grade.uniforms.t.value = i; composer.render(); };
window.DURATION = 9; window.ready = Promise.resolve(true);
