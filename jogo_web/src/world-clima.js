// world-clima.js — o tempo que faz: caminho do sol, chuva, trovoada, bruma, neve, cinza, estrelas e o que anda no ar em cada região.
import * as T from 'three';
import { N, ceuDe, prende, sorte } from './core.js';
import { MAPA } from './core-mapa.js';
import { AR, RUIDO } from './world-oficina.js';

const { x0: X0, z0: Z0, passo: PS, n: NN } = MAPA;
/** O que anda no ar: queda e deriva (m/s), tamanho, duas cores, quantos têm a segunda, brilho a piscar e opacidade. */
const NOAR = {
  po: { v: [0.25, -0.05, 0.1], tam: 0.022, a: 0xd8c8a0, b: 0xffe2a8, q: 0.4, g: 1.1, p: 0.5, o: 0.4 }, folhas: { v: [0.7, -0.75, 0.3], tam: 0.075, a: 0x3a2a14, b: 0x5a4320, q: 0.5, g: 1, p: 0, o: 0.85 },
  pirilampos: { v: [0.15, 0.02, 0.1], tam: 0.055, a: 0x9dff7a, b: 0xd8ff8a, q: 0.5, g: 7, p: 3.2, o: 0.9 }, neve: { v: [0.9, -1.5, 0.35], tam: 0.05, a: 0xdfe8f2, b: 0xffffff, q: 0.5, g: 0.95, p: 0, o: 0.9 },
  fundo: { v: [0.04, 0.12, 0.03], tam: 0.03, a: 0x8fe8dc, b: 0xffd89a, q: 0.42, g: 1.9, p: 0.5, o: 0.8 }, cinza: { v: [0.55, -0.45, 0.2], tam: 0.05, a: 0x6a625c, b: 0xff6a1c, q: 0.24, g: 5, p: 1.6, o: 0.9 }, esporos: { v: [0.12, 0.28, 0.08], tam: 0.06, a: 0x4fe0d0, b: 0x9a8aff, q: 0.4, g: 3.6, p: 1.2, o: 0.8 }, petalas: { v: [1.1, -0.3, 0.5], tam: 0.07, a: 0x7a1414, b: 0xc8301c, q: 0.4, g: 1.1, p: 0, o: 0.9 }, gotas: { v: [0.05, 0.45, 0.02], tam: 0.05, a: 0x5a9ad8, b: 0xa8e0ff, q: 0.45, g: 3.2, p: 1.1, o: 0.75 }, prata: { v: [0.1, -0.22, 0.12], tam: 0.045, a: 0x8a96b8, b: 0xdfe8ff, q: 0.4, g: 4.6, p: 2.2, o: 0.85 }, fulvas: { v: [1.3, -0.6, 0.6], tam: 0.095, a: 0x6a2c0c, b: 0xb8641a, q: 0.5, g: 1.05, p: 0, o: 0.92 }, polvora: { v: [0.35, 0.1, 0.15], tam: 0.05, a: 0x3a2c40, b: 0xb060d8, q: 0.16, g: 3.4, p: 1.4, o: 0.65 }, oiro: { v: [0.12, 0.05, 0.08], tam: 0.03, a: 0x9a7a3a, b: 0xffd070, q: 0.3, g: 2.4, p: 0.9, o: 0.6 },
  cripta: { v: [0.03, -0.04, 0.02], tam: 0.024, a: 0xbfae90, b: 0xffb060, q: 0.3, g: 1.4, p: 0.4, o: 0.5 },
};
const DE = { marca: 'neve', neve: 'neve', brasa: 'cinza', lumes: 'esporos', breu: 'folhas', cinza: 'cinza', lancas: 'folhas', cripta: 'cripta', papoila: 'petalas', azul: 'gotas', lua: 'prata', outono: 'fulvas', roxo: 'polvora', reis: 'oiro' };
/** Peso de cada tempo durante o dia, por terra. */
const COMUM = { limpo: 5, nuvens: 3, bruma: 1.6, chuva: 2.2, trovoada: 1.4, vendaval: 1.2 }, TEMPOS = { paul: { bruma: 3, chuva: 3, nuvens: 2, limpo: 2, trovoada: 1 }, reis: { nuvens: 3, limpo: 3, trovoada: 1.5, bruma: 1.5 }, papoila: { limpo: 4, vendaval: 2.4, nuvens: 2, trovoada: 1 }, lumes: { bruma: 3, limpo: 2, chuva: 2 }, brasa: { cinzas: 4, vendaval: 1.4, limpo: 1.4 }, cinza: { cinzas: 3, nuvens: 2, vendaval: 1 }, roxo: { bruma: 2, trovoada: 2.4, nuvens: 2.4, limpo: 1 }, neve: { nevao: 3.4, limpo: 2, nuvens: 2, vendaval: 1.2 }, lua: { estrelas: 4, limpo: 1.4, bruma: 1.4 }, azul: { limpo: 3, chuva: 2.4, bruma: 2, trovoada: 1.2 }, outono: { vendaval: 3.4, limpo: 3, nuvens: 2, chuva: 1.6 } };
/** Chuva (ou neve), bruma, nuvens e vento a mais. */
const EFEITO = { limpo: [0, 0, 0, 0], nuvens: [0, 0, 0.55, 0.1], bruma: [0, 1, 0.3, -0.2], chuva: [0.8, 0.3, 0.85, 0.1], trovoada: [1, 0.35, 1, 0.3], vendaval: [0, 0, 0.4, 1], nevao: [1, 0.3, 0.9, 0.8], cinzas: [0, 0.25, 0.7, 0.25], estrelas: [0, 0, 0, 0] };

export class Clima {
  constructor(cena) {
    this.cena = cena; this.nome = 'limpo'; this.t = 60; this.chuva = this.bruma = this.nuvens = this.neve = 0; this.vento = 0.4; this.fla = 0; this.fT = 1; this.raioT = 8; this.deriva = new T.Vector2(); this.tipo = 'po'; this.forca = 0; this.c = new T.Color(); this.quente = new T.Color(0xffa45c); this.v = new T.Vector3(); this.aoTrovejar = () => {}; this.#noAr(); this.#chuva(); this.#salpicos(); this.#raio();
  }
  #noAr() {
    const n = 520, r = new Float32Array(n * 3), q = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { r[i] = Math.random(); q[i] = Math.random(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(r, 3)); g.setAttribute('q', new T.BufferAttribute(q, 3));
    this.uA = { t: this.cena.u.t, cam: { value: new T.Vector3() }, vel: { value: new T.Vector3() }, tam: { value: 0.05 }, ca: { value: new T.Color() }, cb: { value: new T.Color() }, k: { value: new T.Vector4(0.5, 1, 0, 0) }, esc: this.cena.uf.esc };
    this.ar = new T.Points(g, new T.ShaderMaterial({ uniforms: this.uA, transparent: true, depthWrite: false, vertexShader: `attribute vec3 q;uniform vec3 cam,vel,ca,cb;uniform float t,tam,esc;uniform vec4 k;varying vec4 c;
      void main(){vec3 B=vec3(26.,13.,26.);vec3 p=position*B+vel*t*(.7+.6*q.x)+vec3(sin(t*.9+q.y*40.),sin(t*.7+q.z*40.)*.4,cos(t*.8+q.x*40.))*.45;p=mod(p-cam,B)-B*.5+cam;vec4 m=viewMatrix*vec4(p,1.);float b=step(q.x,k.x),pi=k.z>0.?.35+.65*pow(.5+.5*sin(t*k.z+q.y*50.),3.):1.;
      c=vec4(b>.5?cb*(k.y>2.?k.y*pi:k.y):ca*(k.y>2.&&k.x>.35?k.y*pi:1.),k.w*smoothstep(13.,8.5,length(p-cam))*smoothstep(.5,1.6,-m.z));gl_PointSize=max(1.4,tam*(.6+.8*q.z)*esc/max(.4,-m.z));gl_Position=projectionMatrix*m;}`,
      fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.3,d)*c.a;if(a<.02)discard;gl_FragColor=vec4(c.rgb,a);\n#include <colorspace_fragment>\n}' })); this.ar.frustumCulled = false; this.ar.renderOrder = 9; this.cena.s.add(this.ar);
  }
  #chuva() {
    const n = 1500, r = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; r.set(a, i * 6); r.set(a, i * 6 + 3); e[i * 2 + 1] = 1; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(r, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1)); this.nG = n;
    this.uC = { t: this.cena.u.t, cam: this.uA.cam, vt: { value: new T.Vector3(1.4, -18, 0.6) }, o: { value: 0 }, cor: { value: new T.Color(0xaab8d0) } };
    this.gotas = new T.LineSegments(g, new T.ShaderMaterial({ uniforms: this.uC, transparent: true, depthWrite: false, vertexShader: 'attribute float e;uniform vec3 cam,vt;uniform float t;varying float a;void main(){vec3 B=vec3(24.,14.,24.);vec3 p=mod(position*B+vt*t*(.85+.3*fract(position.x*17.))-cam,B)-B*.5+cam;a=smoothstep(12.,6.,length((p-cam).xz))*(1.-e*.85);p+=vt*.032*e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: 'varying float a;uniform float o;uniform vec3 cor;void main(){gl_FragColor=vec4(cor,a*o);\n#include <colorspace_fragment>\n}' })); this.gotas.frustumCulled = false; this.gotas.renderOrder = 9; this.gotas.visible = false; this.cena.s.add(this.gotas);
  }
  /** Anéis onde as gotas batem no chão, à altura do terreno. */
  #salpicos() {
    const n = 340, i = new Float32Array(n * 3); for (let k = 0; k < n; k++) i.set([k, Math.random(), Math.random()], k * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(i, 3));
    this.uS = { t: this.cena.u.t, cam: this.uA.cam, foco: { value: new T.Vector3() }, altT: { value: null }, o: { value: 0 }, esc: this.cena.uf.esc, agua: { value: -0.75 } };
    this.sal = new T.Points(g, new T.ShaderMaterial({ uniforms: this.uS, transparent: true, depthWrite: false, vertexShader: `uniform highp sampler2D altT;uniform vec3 foco,cam;uniform float t,esc,agua;varying float f;${RUIDO}
      float altura(vec2 p){vec2 g=clamp((p-vec2(${X0}.,${Z0}.))/${PS}.,0.,${NN - 1}.-.01);ivec2 i=ivec2(floor(g));vec2 f=fract(g);float a=texelFetch(altT,i,0).r,b=texelFetch(altT,i+ivec2(1,0),0).r,c=texelFetch(altT,i+ivec2(0,1),0).r,d=texelFetch(altT,i+ivec2(1,1),0).r;return f.x+f.y<=1.?a+f.x*(b-a)+f.y*(c-a):d+(1.-f.x)*(c-d)+(1.-f.y)*(b-d);}
      void main(){float q=t*2.2+position.y*9.,c=floor(q);f=fract(q);vec2 p=foco.xz+(vec2(h2(vec2(position.x,c)),h2(vec2(c,position.x+3.)))-.5)*26.;float y=max(altura(p),agua)+.05;if(abs(p.x)<60.&&p.y<80.)y=max(y,.05);vec4 m=viewMatrix*vec4(p.x,y,p.y,1.);gl_PointSize=(.1+.3*f)*esc/max(.6,-m.z);gl_Position=projectionMatrix*m;}`,
      fragmentShader: 'varying float f;uniform float o;void main(){vec2 p=(gl_PointCoord-.5)*2.;p.y*=2.6;float d=length(p);float a=smoothstep(.25,.0,abs(d-.75))*(1.-f)*o;if(a<.02)discard;gl_FragColor=vec4(vec3(.62,.7,.78),a);\n#include <colorspace_fragment>\n}' })); this.sal.frustumCulled = false; this.sal.renderOrder = 9; this.sal.visible = false; this.cena.s.add(this.sal);
  }
  #raio() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * 6 * 22), 3)); this.faisca = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(7, 8.5, 12), side: T.DoubleSide, fog: false, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); this.faisca.frustumCulled = false; this.faisca.visible = false; this.cena.s.add(this.faisca); }
  /** Um raio à vista de quem joga; o trovão chega depois, conforme a distância. */
  relampago(cam, foco, perto = 0) {
    const y = Math.atan2(foco.x - cam.position.x, foco.z - cam.position.z) + sorte(-0.75, 0.75), d = perto || sorte(70, 150), bx = foco.x + Math.sin(y) * d, bz = foco.z + Math.cos(y) * d, p = this.faisca.geometry.attributes.position, lx = Math.cos(y), lz = -Math.sin(y); let x = bx + sorte(-9, 9), z = bz, k = 0; const chao = this.cena.sol.alt(bx, bz), topo = chao + 62; let w = d * 0.0075;
    for (let i = 0; i < 22; i++) { const h0 = topo - (i / 22) * (topo - chao), h1 = topo - ((i + 1) / 22) * (topo - chao), q = (i + 1) / 22, nx = x + (bx - x) * q * 0.5 + sorte(-2.6, 2.6) * (1 - q * 0.6), nz = z + sorte(-1, 1); for (const [a, b, c] of [[x - lx * w, h0, z - lz * w], [x + lx * w, h0, z + lz * w], [nx + lx * w, h1, nz + lz * w], [x - lx * w, h0, z - lz * w], [nx + lx * w, h1, nz + lz * w], [nx - lx * w, h1, nz - lz * w]]) p.setXYZ(k++, a, b, c); x = nx; z = nz; w *= 0.965; } p.needsUpdate = true;
    this.fla = 1; this.fT = 0; this.trovao = d / 90; this.dT = d;
  }
  /** Novo tempo para o dia; a noite e o entardecer mandam no seu. */
  muda(nome = null) { if (!nome) { const L = Object.entries(TEMPOS[this.reg] ?? COMUM); let s = Math.random() * L.reduce((a, b) => a + b[1], 0); for (const [n, p] of L) if ((s -= p) <= 0) { nome = n; break; } } this.nome = nome ?? 'limpo'; this.t = sorte(70, 140) * (this.nome === 'trovoada' ? 0.7 : 1); }

  /** Junta o sol da hora e o tempo à paleta já misturada `P`. */
  passo(dt, cam, foco, p, P, reg) {
    const dia = p.fase === 'dia', dentro = foco.x > 1400 && reg !== 'marca', k = 1 - Math.exp(-dt * 0.35), E = EFEITO[dia ? this.nome : 'limpo']; if (dia && !dentro && reg !== this.reg) { this.reg = reg; if (!((TEMPOS[reg] ?? COMUM)[this.nome])) this.t = Math.min(this.t, 5); } if (dia && (this.t -= dt) <= 0) this.muda(); if (this.fase !== p.fase + p.noite) { this.fase = p.fase + p.noite; if (dia) { this.muda(p.noite ? null : 'nuvens'); } }
    const marca = reg === 'marca', furia = marca && p.fase === 'noite' && p.noite === 4, frio = reg === 'neve' || marca, seco = reg === 'brasa', ch = dentro ? 0 : Math.max(E[0], P.chuva); this.chuva += ((frio || seco ? 0 : ch) - this.chuva) * k; this.neve += ((frio ? (furia ? 0 : marca ? 0.3 : 0.55) + ch * 0.45 : 0) - this.neve) * k; this.bruma += ((dentro ? 0 : E[1]) - this.bruma) * k; this.nuvens += ((dentro ? 0 : E[2]) - this.nuvens) * k; this.vento += ((dentro ? 0 : 0.35 + ch * 0.6 + (E[3] ?? 0) + (frio ? 0.35 : 0) + (this.sopro ?? 0) * 0.8) - this.vento) * k;
    // Caminho do sol: nasce a leste (-x), passa a norte e põe-se a oeste. No quinto dia o eclipse fica onde está.
    if (dia && ceuDe(p.noite) !== 4) { const q = prende(1 - p.resta / N.dia, 0, 1), s = Math.sin(Math.PI * (0.08 + q * 0.86)); this.v.set(-1 + 2 * q, 0.14 + 0.62 * s, 0.75); P.dir.copy(this.v).normalize(); P.foco.copy(P.dir).multiplyScalar(21); this.s = s; } else this.s = 1;
    if (this.fla > 0) { this.fT += dt; const f = this.fT; this.fla = f < 0.07 ? 1 : f < 0.12 ? 0.15 : f < 0.2 ? 0.85 : Math.max(0, 0.7 - (f - 0.2) * 2); this.faisca.visible = f < 0.24 && !(f > 0.07 && f < 0.11); } if (this.trovao > 0 && (this.trovao -= dt) <= 0) this.aoTrovejar(this.dT);
    if (!dentro && ch > 0.75 && !frio && !seco && (this.nome === 'trovoada' || !dia) && (this.raioT -= dt) <= 0) { this.raioT = sorte(6, 19); this.relampago(cam, foco); }
    this.uA.cam.value.copy(cam.position); this.uS.foco.value.copy(foco); this.uC.o.value = this.chuva * 0.42; this.gotas.visible = this.chuva > 0.03; this.gotas.geometry.setDrawRange(0, ((this.nG * this.densa * this.chuva) | 0) * 2); this.uC.vt.value.set(1 + this.vento * 3, -18, 0.5 + this.vento); this.sal.visible = this.chuva > 0.1; this.uS.o.value = this.chuva * 0.7; this.uS.agua.value = this.cena.agua.position.y;
    const quer = reg === 'cripta' ? 'cripta' : dentro ? 'fundo' : furia ? 'cinza' : DE[reg] ?? ((p.fase === 'noite' || p.fase === 'preparo') && (reg === 'paul' || reg === 'ermo' || reg === 'lagoa') ? 'pirilampos' : 'po'), some = quer !== this.tipo || (this.chuva > 0.4 && quer !== 'cinza' && quer !== 'esporos' && quer !== 'gotas'); this.forca = prende(this.forca + (some ? -dt : dt) * 0.9, 0, 1); if (quer !== this.tipo && this.forca <= 0) { this.tipo = quer; } const A = NOAR[this.tipo], u = this.uA; u.vel.value.set(A.v[0] * (0.5 + this.vento * 1.3), A.v[1], A.v[2]); u.tam.value = A.tam; u.ca.value.setHex(A.a); u.cb.value.setHex(A.b); u.k.value.set(A.q, A.g, A.p, A.o * this.forca); this.ar.visible = this.forca > 0.02;
    this.deriva.x += dt * 0.012 * (0.5 + this.vento); this.deriva.y += dt * 0.006 * (0.5 + this.vento); AR.sopra.value = dentro ? 0 : Math.max(0, this.vento - 0.45) * 0.55 + (this.sopro ?? 0) * 0.75; AR.nuv.value.set(this.deriva.x, this.deriva.y, dentro ? 0 : (dia ? 0.42 : 0.2) * (1 - this.nuvens * 0.8)); AR.molha.value += ((dentro ? 0.22 : this.chuva) - AR.molha.value) * (1 - Math.exp(-dt * (this.chuva > AR.molha.value ? 0.25 : 0.06)));
  }
  qualidade(n) { this.densa = [0.35, 0.65, 1][n]; this.ar.geometry.setDrawRange(0, [160, 320, 520][n]); this.sal.geometry.setDrawRange(0, [90, 200, 340][n]); }
}
