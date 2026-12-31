// world-campo.js — o mundo que responde: forças que dobram erva, árvores, folhas e chuva, o chão que arde, molha e gela, e as pedras soltas que os poderes levantam.
import * as T from 'three';
import { prende, sorte } from './core.js';
import { CAVE, alt } from './core-mapa.js';

const { hypot, max, min, exp, cos, sin, abs, PI } = Math, NF = 4, NP = 128, LADO = 64;
const papel = new Uint8Array(NP * NP * 4), folha = new T.DataTexture(papel, NP, NP); folha.wrapS = folha.wrapT = T.RepeatWrapping; folha.minFilter = folha.magFilter = T.LinearFilter; folha.needsUpdate = true;
/** O que os materiais leem. fcA: x, z, raio, força (positiva puxa, negativa empurra). fcB: altura, giro, tremor, quanto levanta. mzT: ardido, brasa, água e geada, 2 casas por metro. */
export const CAMPO = { fcA: { value: Array.from({ length: NF }, () => new T.Vector4()) }, fcB: { value: Array.from({ length: NF }, () => new T.Vector4()) }, mzT: { value: folha }, mzF: { value: new T.Vector3(0, 0, 0) } };
/** Desvio de um ponto preso ao chão por uma haste de altura `h`. */
export const DOBRA = `uniform vec4 fcA[${NF}],fcB[${NF}];vec3 dobra(vec3 w,float h,float t){vec3 o=vec3(0.);for(int i=0;i<${NF};i++){vec4 A=fcA[i],B=fcB[i];if(A.w==0.&&B.z==0.)continue;vec2 d=A.xy-w.xz;float l=length(d);if(l>A.z||abs(B.x-w.y)>12.)continue;float q=1.-l/A.z;q*=q*(3.-2.*q);vec2 n=d/max(l,.08),g=vec2(-n.y,n.x);float s=B.z*sin(t*31.+l*2.3+w.x*3.);o.xz+=(n*(A.w+s*.35)+g*(B.y+s*.4))*q*h;o.y+=B.w*q*h;}float k=length(o.xz);o.xz*=min(1.,h*1.7/max(k,1e-4));o.y-=min(k,h*1.6)*.42;return o;}`;
/** Desvio do que anda solto no ar: corre para o centro às voltas, ou foge dele. */
export const ARRASTA = `uniform vec4 fcA[${NF}],fcB[${NF}];vec3 arrasta(vec3 p,float s,float t){for(int i=0;i<${NF};i++){vec4 A=fcA[i],B=fcB[i];if(A.w==0.)continue;vec3 c=vec3(A.x,B.x,A.y),d=c-p;float l=length(d),R=A.z*1.25;if(l>R)continue;float q=1.-l/R;if(A.w>0.){float f=fract(t*(.35+.4*s)+s*7.)*min(1.,A.w)*smoothstep(0.,.35,q);f*=f;float a=f*(3.+4.*s)*(B.y<0.?-1.:1.);vec2 e=-d.xz*(1.-f);e=mat2(cos(a),sin(a),-sin(a),cos(a))*e;p=vec3(c.x+e.x,mix(p.y,c.y,f),c.z+e.y);}else p-=d/max(l,.2)*q*(-A.w)*(1.2+s*1.6)*vec3(1.,.4,1.)-vec3(0.,-A.w*q*s*1.4,0.);}return p;}`;
/** Marcas do chão à volta de quem joga; fora do alcance devolve zero. */
export const MARCAS = `uniform sampler2D mzT;uniform vec3 mzF;vec4 marcas(vec2 p){float k=smoothstep(31.,27.,max(abs(p.x-mzF.x),abs(p.y-mzF.y)))*mzF.z;return k>0.?texture2D(mzT,p/${LADO}.)*k:vec4(0.);}`;

const ELEM = { queimado: [1, 1, 0, 0], fenda: [0.55, 0.3, 0, 0], geada: [0, 0, 0, 1], limo: [0, 0, 0.8, 0], agua: [0, 0, 1, 0], fogo: [1, 1, 0, 0], gelo: [0, 0, 0, 1] };
const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), X = new T.Vector3(), C = new T.Color(), ND = 72;

export class Campo {
  constructor(cena) {
    this.cena = cena; this.f = Array.from({ length: NF }, () => ({ on: false, prio: 0 })); this.m = []; this.sujo = false; this.pt = 0; this.t = 0; this.qual = 1; this.calmo = false; this.bn = { on: 0, x: 0, y: 0, z: 0, r: 1 };
    const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const h = sin(v.x * 5.1 + v.z * 3.7) * 0.16 + sin(v.y * 6.3 + v.x * 2.9) * 0.14; v.multiplyScalar(0.86 + h); p.setXYZ(i, v.x, v.y * 0.72, v.z); } const s = g; s.computeVertexNormals();
    this.mesh = new T.InstancedMesh(s, new T.MeshLambertMaterial({ color: 0xffffff }), ND); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.visible = false; for (let i = 0; i < ND; i++) this.mesh.setColorAt(i, C.setHex(0x3a342c)); cena.s.add(this.mesh);
    this.d = Array.from({ length: ND }, () => ({ est: 0, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, t: 0, r: 0.1, a: 0, w: 0, ex: 1, ez: 0, k: 1 })); this.i = 0;
  }
  // ---------- Forças ----------
  #vaga(prio) { let q = this.f.find((f) => !f.on); if (!q) q = this.f.reduce((a, b) => (a.prio < b.prio || (a.prio === b.prio && a.t > b.t) ? a : b)); if (q.on && q.prio > prio) return null; return q; }
  /** Pancada de ar: tudo dobra para fora e volta, a baloiçar. */
  empurra(p, r = 5, k = 1, dur = 1.3) { if (r < 1.2) return null; const q = this.#vaga(0); if (!q) return null; return Object.assign(q, { on: true, prio: 0, modo: 'onda', t: 0, dur, x: p.x, y: p.y ?? 0, z: p.z, r: r * 1.35, k: min(1.7, k), giro: 0, sobe: 0, treme: 0 }); }
  /** Força que dura enquanto o dono a renova: devolve o punho, para mexer em `k`, `giro`, `sobe`, `x`, `z`. */
  puxa(p, r = 8, k = 1, o = {}) { const q = this.#vaga(2); if (!q) return { morto: true }; return Object.assign(q, { on: true, prio: 2, modo: 'puxa', t: 0, dur: o.dur ?? 4, x: p.x, y: p.y ?? 0, z: p.z, r, k, giro: 0, sobe: 0, treme: 0, ...o }); }
  // ---------- Chão ----------
  /** Deixa o elemento no chão: `queimado`, `fenda`, `geada`, `agua`, `limo`. Água apaga brasa, fogo derrete geada. */
  marca(p, r, tipo, dur = 12) {
    const e = ELEM[tipo]; if (!e || p.x > CAVE.x) return; if (e[2] || e[3]) for (const q of this.m) if (q.e[1] && hypot(q.x - p.x, q.z - p.z) < q.r * 0.6 + r) { if (!q.apagou && q.t < 5) this.cena.efe?.solta?.(q.x, p.y + 0.2, q.z, 10, [0.6, 0.62, 0.66], { f: 0.9, tam: 0.7, forma: 2, a: 0.3, vida: 1.4, sobe: 1.4, g: -0.3 }); q.apagou = true; }
    if (e[1]) for (const q of this.m) if (q.e[3] && hypot(q.x - p.x, q.z - p.z) < q.r + r) q.dur = min(q.dur, q.t + 1.2);
    this.m.push({ x: p.x, y: p.y ?? 0, z: p.z, r: r * 1.12, e, dur: max(6, dur) * (e[0] ? 2.2 : 1.5), t: 0, s: Math.random() * 9, arde: tipo === 'queimado' || tipo === 'fogo' ? 1 : 0, ft: 0 }); if (this.m.length > 36) this.m.shift(); this.sujo = true;
  }
  #pinta(foco) {
    papel.fill(0); const E = LADO / NP; CAMPO.mzF.value.set(foco.x, foco.z, 1);
    for (const m of this.m) {
      if (abs(m.x - foco.x) > 32 + m.r || abs(m.z - foco.z) > 32 + m.r) continue; const vai = min(1, m.t * 5) * min(1, (m.dur - m.t) * 0.35), quente = m.apagou ? 0 : max(0, 1 - m.t / 6.5), R = m.r, n = Math.ceil(R / E), cx = Math.round(m.x / E), cz = Math.round(m.z / E);
      for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const x = (cx + a) * E, z = (cz + b) * E, d = hypot(x - m.x, z - m.z) / R, bor = 0.82 + 0.18 * sin(Math.atan2(z - m.z, x - m.x) * 5 + m.s) * sin(d * 7 + m.s), k = prende((bor - d) * 3.2, 0, 1) * vai; if (k <= 0) continue; const o = ((((cz + b) % NP) + NP) % NP * NP + (((cx + a) % NP) + NP) % NP) * 4, v = k * 255; papel[o] = max(papel[o], v * m.e[0]); papel[o + 1] = max(papel[o + 1], v * m.e[1] * quente); papel[o + 2] = max(papel[o + 2], v * m.e[2]); papel[o + 3] = max(papel[o + 3], v * m.e[3]); }
    }
    folha.needsUpdate = true;
  }
  // ---------- Pedras soltas ----------
  #nasce(x, z, y, r) { const d = this.d[(this.i = (this.i + 1) % ND)], a = Math.random() * 6.28; Object.assign(d, { x, y, z, r, t: 0, a: Math.random() * 6, w: sorte(-9, 9), ex: cos(a), ez: sin(a), k: 1, vx: 0, vy: 0, vz: 0, est: 1, fc: null }); const g = Math.random(); this.mesh.setColorAt(this.d.indexOf(d), C.setHex(g < 0.45 ? 0x3b3026 : g < 0.8 ? 0x4a463f : 0x5c564c).multiplyScalar(sorte(0.75, 1.15))); this.mesh.instanceColor.needsUpdate = true; return d; }
  /** Rebentamento: torrões e pedras saem do chão e caem à volta. */
  estilhaca(p, r = 4, n = 12, forca = 1) { if (p.x > CAVE.x || this.qual < 0) return; n = Math.round(n * (this.qual > 0 ? 1 : 0.6)); for (let i = 0; i < n; i++) { const a = sorte(0, 6.28), q = Math.sqrt(Math.random()) * r * 0.6, x = p.x + cos(a) * q, z = p.z + sin(a) * q, d = this.#nasce(x, z, max(alt(x, z), (p.y ?? 0) - 1) + 0.1, sorte(0.05, 0.17) * (Math.random() < 0.14 ? 2 : 1)), v = sorte(2.5, 6.5) * forca; d.vx = cos(a) * v; d.vz = sin(a) * v; d.vy = sorte(4, 9.5) * forca ** 0.6; } }
  /** Levanta pedras do chão dentro de uma força que puxa ou que tira o peso. */
  levanta(f, n = 3) { if (f.morto || f.x > CAVE.x || this.qual < 0) return; for (let i = 0; i < n; i++) { const a = sorte(0, 6.28), q = f.r * sorte(0.25, 0.95), x = f.x + cos(a) * q, z = f.z + sin(a) * q, d = this.#nasce(x, z, alt(x, z) + 0.05, sorte(0.05, 0.2)); d.est = 2; d.fc = f; d.vy = sorte(0.4, 1.4); } }
  #pedras(dt) {
    let ha = false; const chao = (d) => alt(d.x, d.z) + d.r * 0.45;
    this.d.forEach((d, i) => {
      if (!d.est) return; ha = true; d.t += dt;
      if (d.est === 2) { const f = d.fc; if (!f?.on || f.modo !== 'puxa') { d.est = 1; const X0 = d.x - (f?.x ?? d.x), Z0 = d.z - (f?.z ?? d.z), l = hypot(X0, Z0) || 1; d.vx += (X0 / l) * sorte(3, 9); d.vz += (Z0 / l) * sorte(3, 9); d.vy += sorte(1, 5); }
        else if (f.k > 0.05) { const cy = f.y, X0 = f.x - d.x, Y0 = cy - d.y, Z0 = f.z - d.z, l = max(0.3, Math.sqrt(X0 * X0 + Y0 * Y0 + Z0 * Z0)), g = (9 + 46 / (l + 0.6)) * f.k, s = (f.giro < 0 ? -1 : 1) * min(9, 3 + 12 / (l + 0.5)); d.vx += ((X0 / l) * g + (-Z0 / l) * s) * dt; d.vz += ((Z0 / l) * g + (X0 / l) * s) * dt; d.vy += ((Y0 / l) * g + 1.5) * dt; const a = exp(-dt * 0.9); d.vx *= a; d.vy *= a; d.vz *= a; d.k = min(1, l / 1.6); if (l < 0.55) { d.est = 0; d.y = -99; } }
        else { d.vy += ((cos(d.t * 1.7 + d.a) * 0.25 + (f.y + 1.2 + (d.r * 97) % 2.4 - d.y) * 0.9) - d.vy) * min(1, dt * 2.2); d.vx *= exp(-dt); d.vz *= exp(-dt); } }
      else if (d.est === 1) { d.vy -= 19 * dt; const y = chao(d); if (d.y < y && d.vy < 0) { d.y = y; if (d.vy < -2.4) { d.vy *= -0.32; d.vx *= 0.55; d.vz *= 0.55; d.w *= 0.5; } else { d.est = 3; d.t = 0; d.vx = d.vz = d.vy = d.w = 0; } } }
      else if (d.est === 3 && d.t > 7) { d.k -= dt * 0.8; if (d.k <= 0) { d.est = 0; d.y = -99; } }
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.a += d.w * dt; if (d.est === 2) d.y = max(d.y, alt(d.x, d.z) + d.r * 0.3);
      M.compose(P.set(d.x, d.y, d.z), Q.setFromAxisAngle(X.set(d.ex, 0.3, d.ez).normalize(), d.a), S.setScalar(d.est ? d.r * d.k : 0)); this.mesh.setMatrixAt(i, M);
    }); if (ha || this.mesh.visible) this.mesh.instanceMatrix.needsUpdate = true; this.mesh.visible = ha;
  }
  // ---------- Quadro ----------
  passo(dt, foco) {
    this.t += dt; const dentro = foco.x > CAVE.x;
    this.f.forEach((f, i) => { const A = CAMPO.fcA.value[i], B = CAMPO.fcB.value[i]; if (!f.on || dentro) { if (dentro) f.on = false; A.w = B.z = 0; return; } f.t += dt; if (f.t >= f.dur) { f.on = false; A.w = B.z = 0; return; }
      if (f.modo === 'onda') { const q = f.t / f.dur, e = exp(-f.t * 3.1); A.set(f.x, f.z, f.r * min(1, 0.45 + f.t * 5), -f.k * e * cos(f.t * 8.5) * 1.35); B.set(f.y, 0, f.k * e * 0.3 * (1 - q), 0); }
      else { const q = min(1, f.t * 3.5, (f.dur - f.t) * 5); A.set(f.x, f.z, f.r, f.k * q); B.set(f.y, f.giro * q, f.treme * q, f.sobe * q); } });
    for (let i = this.m.length - 1; i >= 0; i--) { const m = this.m[i]; m.t += dt; if (m.t > m.dur) { this.m.splice(i, 1); this.sujo = true; continue; } if (m.arde && !m.apagou && m.t < 5.5 && (m.ft -= dt) <= 0 && hypot(m.x - foco.x, m.z - foco.z) < 40) { m.ft = 0.09 + m.t * 0.05; const a = sorte(0, 6.28), q = m.r * min(1, 0.35 + m.t * 0.4) * Math.sqrt(Math.random()), x = m.x + cos(a) * q, z = m.z + sin(a) * q; if (alt(x, z) > -0.7) this.#lavra(x, max(alt(x, z), m.y - 0.6), z, 1 - m.t / 6.5); } }
    this.pt -= dt; if ((this.m.length || this.sujo) && this.pt <= 0) { this.pt = this.qual > 0 ? 0.1 : 0.18; this.sujo = false; this.#pinta(foco); if (!this.m.length) CAMPO.mzF.value.z = 0; }
    this.#pedras(min(dt, 0.05));
  }
  /** Labareda no capim: uma língua curta, faúlhas e um fio de fumo. */
  #lavra(x, y, z, k) { const A = this.cena.arc, e = this.cena.efe; A?.q?.('jorro', { x, y: y - 0.05, z }, { w: sorte(0.35, 0.7) * (0.6 + k), h: sorte(0.6, 1.25) * (0.5 + k), dir: [sorte(-0.2, 0.3), 1, sorte(-0.2, 0.2)], cor: [2.4, 0.8, 0.16], dur: sorte(0.3, 0.55) }); if (Math.random() < 0.55) e?.solta?.(x, y + 0.25, z, 1, [2.6, 0.9, 0.2], { f: 0.5, tam: 0.05, forma: 1, vida: 1.3, sobe: 1.9, g: -0.5 }); if (Math.random() < 0.3) e?.solta?.(x, y + 0.6, z, 1, [0.06, 0.055, 0.05], { f: 0.3, tam: 0.8, forma: 2, a: 0.28, vida: 1.8, sobe: 1.3, g: -0.3 }); }
  limpa() { for (const f of this.f) f.on = false; this.m.length = 0; this.sujo = true; for (const d of this.d) { d.est = 0; d.y = -99; } this.mesh.visible = false; this.bn.on = 0; for (let i = 0; i < NF; i++) CAMPO.fcA.value[i].w = CAMPO.fcB.value[i].z = 0; }
}
