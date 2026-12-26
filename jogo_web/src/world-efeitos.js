// world-efeitos.js — o que voa e brilha: partículas com forma, rasto do gume, ondas de choque, avisos no chão, projéteis e fumo.
import * as T from 'three';
import { prende, sorte } from './core.js';
import { RUIDO } from './world-oficina.js';

/** `forma` das partículas: 0 bola macia, 1 faísca esticada na direção em que voa, 2 fumo, 3 pedaço sólido. */
export class Efeitos {
  constructor(cena) { this.cena = cena; this.#particulas(); this.#rasto(); this.#ondas(); this.#projeteis(); this.#linhas(); }
  #particulas() {
    const n = (this.n = 1500), g = (this.g = new T.BufferGeometry()); this.P = new Float32Array(n * 3); this.V = new Float32Array(n * 3); this.C = new Float32Array(n * 4); this.L = new Float32Array(n * 4); this.G = new Float32Array(n * 2); this.i = 0; for (const [k, a, t] of [['position', this.P, 3], ['vel', this.V, 3], ['c', this.C, 4], ['l', this.L, 4]]) g.setAttribute(k, new T.BufferAttribute(a, t).setUsage(T.DynamicDrawUsage));
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: this.cena.uf, transparent: true, depthWrite: false, vertexShader: `attribute vec4 c,l;attribute vec3 vel;varying vec4 v;varying vec3 f;uniform float esc;
      void main(){v=c;float q=clamp(l.x/max(l.y,.001),0.,1.);v.a*=l.w>1.5&&l.w<2.5?min(1.,q*1.6)*min(1.,(1.-q)*5.):clamp(q*2.,0.,1.);vec4 p=modelViewMatrix*vec4(position+vec3(0.,l.w>1.5&&l.w<2.5?l.z*.5*(1.6-q):0.,0.),1.);if(l.w>1.5&&l.w<2.5)p.z+=l.z*.4;vec3 w=(viewMatrix*vec4(vel,0.)).xyz;f=vec3(l.w,w.xy+vec2(0.,1e-4));float s=l.z*(l.w>1.5&&l.w<2.5?1.+(1.-q)*2.2:1.)*(l.w>.5&&l.w<1.5?1.+min(length(w.xy)*.28,3.):1.);gl_PointSize=l.x>0.?s*esc/max(.4,-p.z):0.;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec4 v;varying vec3 f;uniform float t;${RUIDO}
      void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float a;vec3 c=v.rgb;if(f.x<.5){float r=length(p);a=smoothstep(1.,.2,r);c*=.7+.55*smoothstep(.9,.0,length(p-vec2(-.25,.3)));}else if(f.x<1.5){vec2 d=normalize(f.yz);float u=dot(p,d),w=dot(p,vec2(-d.y,d.x)),q=1.+min(length(f.yz)*.28,3.);a=smoothstep(1.,.2,abs(u))*smoothstep(1.,.25,abs(w)*q*1.5);c*=1.+a;}else if(f.x<2.5){float n=rd(p*1.7+v.rg*9.+f.yz*.3+t*.35),m=rd(p*4.6-v.rg*5.-t*.5),r=length(p);a=smoothstep(1.05,.1,r+(n*.65+m*.35-.4)*1.15)*smoothstep(1.,.62,r)*(.35+.8*n);c*=.72+.5*n+.22*p.y;}else{float g=atan(f.z,f.y)+t*(3.+f.y*.4),cg=cos(g),sg=sin(g);vec2 r=vec2(p.x*cg-p.y*sg,(p.x*sg+p.y*cg)*1.55);r.x+=r.y*.35;a=1.-smoothstep(.6,.7,max(abs(r.x)+abs(r.y)*.55,abs(r.y)));c*=r.x*.7+r.y<.05?1.25:.62;}
      a*=v.a;if(a<.02)discard;c/=1.+max(c.r,max(c.g,c.b))*.22;gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 9; this.cena.s.add(m);
  }
  /** Solta `n` partículas. cor em rgb linear (acima de 1 brilha); `sobe` positivo contraria a gravidade; `rumo` [x,z] empurra o molho para um lado. */
  solta(x, y, z, n, c, { f = 3, tam = 0.12, vida = 0.6, sobe = 1, g = 8, a = 1, forma = 0, trava = 0, rumo = null, luz = 1 } = {}) {
    for (let k = 0; k < n; k++) { const i = (this.i = (this.i + 1) % this.n), q = sorte(0, 6.28), v = f * sorte(0.25, 1); this.P.set([x, y, z], i * 3); this.V.set([Math.cos(q) * v + (rumo ? rumo[0] * v * 1.6 : 0), sobe * f * sorte(0.2, 1), Math.sin(q) * v + (rumo ? rumo[1] * v * 1.6 : 0)], i * 3); this.C.set([c[0] * luz, c[1] * luz, c[2] * luz, a], i * 4); const d = vida * sorte(0.6, 1.3); this.L.set([d, d, tam * sorte(0.6, 1.4), forma], i * 4); this.G.set([g, trava], i * 2); }
  }

  /** Fita entre a guarda e a ponta da arma: as últimas posições reais, a apagarem-se. */
  #rasto() {
    const n = (this.nr = 44), g = (this.rg = new T.BufferGeometry()), idx = []; this.rp = new Float32Array(n * 6); this.ra = new Float32Array(n * 2); for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const e = new Float32Array(n * 2); for (let i = 0; i < n; i++) e[i * 2 + 1] = 1; g.setAttribute('position', new T.BufferAttribute(this.rp, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('a', new T.BufferAttribute(this.ra, 1).setUsage(T.DynamicDrawUsage)); g.setAttribute('e', new T.BufferAttribute(e, 1)); g.setIndex(idx); this.rc = { value: new T.Color(1, 0.9, 0.7) }; this.rf = { value: 0 };
    this.fita = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { cor: this.rc, fita: this.rf, t: this.cena.u.t }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'attribute float a,e;varying vec2 v;void main(){v=vec2(a,e);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform vec3 cor;uniform float fita,t;${RUIDO}void main(){float a=v.x,e=v.y,k;vec3 c=cor;float fio=.45+.75*rd(vec2(e*34.,a*1.6)),pt=smoothstep(1.,.95,e)*smoothstep(1.,.93,a);if(fita<.5)k=a*a*pt*(smoothstep(.25,.95,e)*.3*fio+smoothstep(.8,.96,e)*.85);else if(fita<1.5)k=a*(smoothstep(.06,0.,abs(e-.95))*1.7+smoothstep(.04,0.,abs(e-.62))*.8+smoothstep(.2,1.,e)*.16);else if(fita<2.5)k=sqrt(a)*a*pt*(.16+.8*smoothstep(.62,.97,e))*smoothstep(0.,.5,e)*fio;else if(fita<3.5){float n=rd(vec2(e*9.,a*7.));k=smoothstep(.62-a*.7,.7,n)*a*smoothstep(.1,.8,e)*1.5;}else if(fita<4.5){k=a*a*smoothstep(.55,.85,e)*smoothstep(1.02,.94,e)*(1.1+.6*rd(vec2(e*12.,a*5.)));}else{float n=rd(vec2(e*5.-t*2.,a*6.+t*5.));k=smoothstep(.95-a,1.25-a*.8,n+.35*e)*(1.4*a+.2);c=mix(cor,vec3(2.6,2.,1.),smoothstep(.5,1.,k)*a);}gl_FragColor=vec4(c*k,1.);\n#include <colorspace_fragment>\n}` })); this.fita.frustumCulled = false; this.fita.renderOrder = 8; this.fita.visible = false; this.cena.s.add(this.fita); this.hist = [];
  }
  /** `b` e `p` são a base e a ponta da arma no mundo; `viva` diz se o golpe está a cortar. */
  corta(dt, b, p, viva, cor = null, { dura = 0.16, fita = 0 } = {}) { this.rf.value = fita;
    if (cor) this.rc.value.setRGB(...cor); for (const h of this.hist) h.t -= dt; while (this.hist.length && (this.hist.at(-1).t <= 0 || this.hist.length >= 18)) this.hist.pop(); if (viva) this.hist.unshift({ b: b.clone(), p: p.clone(), t: dura }); const n = this.hist.length; this.fita.visible = n > 1; if (n < 2) return;
    // As poses guardadas são poucas: uma curva suave passa por todas, para o arco nunca parecer dobrado.
    const H = this.hist, cr = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u), ate = Math.max(...H.map((h, i) => (h.t > 0 ? i : 0)));
    for (let i = 0; i < this.nr; i++) { const s = (i / (this.nr - 1)) * ate, k = Math.min(n - 1, s | 0), u = s - k, A = H[Math.max(0, k - 1)], B = H[k], C = H[Math.min(n - 1, k + 1)], D = H[Math.min(n - 1, k + 2)], v = i * 6; for (const [q, o] of [['b', 0], ['p', 3]]) { this.rp[v + o] = cr(A[q].x, B[q].x, C[q].x, D[q].x, u); this.rp[v + o + 1] = cr(A[q].y, B[q].y, C[q].y, D[q].y, u); this.rp[v + o + 2] = cr(A[q].z, B[q].z, C[q].z, D[q].z, u); } this.ra[i * 2] = this.ra[i * 2 + 1] = prende((B.t + (C.t - B.t) * u) / dura, 0, 1) * (1 - i / this.nr); } this.rg.attributes.position.needsUpdate = this.rg.attributes.a.needsUpdate = true;
  }

  #ondas() {
    const g = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), f = `varying vec2 v;uniform vec4 cor;uniform float k,tipo,t;${RUIDO}
      void main(){vec2 p=v*2.-1.;float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x),n=rd(vec2(a*3.,r*5.-t*2.));float o;if(tipo<.5){float w=k;float z=1.-k;o=smoothstep(.045,.0,abs(r-w))*z*(.35+.9*n)+smoothstep(.2,.0,w-r)*step(r,w)*z*z*.32*smoothstep(.25,.75,rd(vec2(a*9.,r*3.)))+smoothstep(.012,.0,abs(r-w*.86))*z*.3;o*=.62;}
      else{o=smoothstep(.05,.0,abs(r-.96))*.9+step(r,k*.96)*(.2+.25*n)+smoothstep(.04,.0,abs(r-k*.96))*.8;o*=.75+.25*sin(t*18.);}if(o<.01)discard;gl_FragColor=vec4(cor.rgb*o,1.);
      #include <colorspace_fragment>
      }`; this.discos = Array.from({ length: 14 }, () => { const u = { cor: { value: new T.Vector4() }, k: { value: 0 }, tipo: { value: 0 }, t: this.cena.u.t }, m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: f })); m.visible = false; m.renderOrder = 7; this.cena.s.add(m); return { m, u, t: 0, d: 1 }; });
  }
  #disco(p, r, dur, cor, tipo) { const d = this.discos.find((q) => q.t <= 0) ?? this.discos[0]; d.t = d.d = dur; d.tipo = tipo; d.u.tipo.value = tipo; d.u.cor.value.set(...cor, 1); d.u.k.value = 0; d.m.scale.setScalar(r); d.m.position.set(p.x, (p.y ?? 0) + 0.09, p.z); d.m.visible = true; return d; }
  /** Anel que se abre no chão. */
  onda(p, r, cor = [2, 1.3, 0.6], dur = 0.5) { return this.#disco(p, r, dur, cor, 0); }
  /** Círculo que se enche: é ali que vai cair o golpe. */
  avisa(p, r, dur, cor = [1.6, 0.35, 0.12]) { return this.#disco(p, r, dur, cor, 1); }

  /** Projéteis das bestas e runas: só o aspeto; quem os move é entities-feras.js. */
  #projeteis() { const b = new T.SphereGeometry(1, 10, 8), h = new T.CylinderGeometry(0.02, 0.02, 0.9, 5).rotateX(Math.PI / 2), c = new T.ConeGeometry(0.09, 0.7, 5).rotateX(Math.PI / 2); this.tiros = { orbe: [b, 0.17], fogo: [b, 0.2], virote: [h, 1], estilhaco: [c, 1], teia: [new T.IcosahedronGeometry(0.16, 0), 1], pedra: [new T.IcosahedronGeometry(0.34, 1), 1], corte: [new T.TorusGeometry(0.8, 0.05, 4, 18, 2.4).rotateZ(-1.2).rotateX(Math.PI / 2).rotateY(-Math.PI / 2), 1] }; this.livres = []; }
  tiro(tipo, cor) { const [g, e] = this.tiros[tipo], m = this.livres.pop() ?? new T.Mesh(g, new T.MeshBasicMaterial({ fog: false })); m.geometry = g; m.scale.setScalar(e); m.material.color.setRGB(...cor); m.visible = true; if (!m.parent) this.cena.s.add(m); return m; }
  poupa(m) { m.visible = false; this.livres.push(m); }

  /** Raio quebrado entre dois pontos: um tronco e um ramo, durante um piscar de olhos. */
  relampeja(a, b, cor = [1.5, 1.9, 3.2]) { const L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), n = Math.max(3, Math.min(7, (L / 1.3) | 0)), d = L * 0.07 + 0.08, m = (k) => ({ x: a.x + (b.x - a.x) * k + sorte(-d, d), y: a.y + (b.y - a.y) * k + sorte(-d, d), z: a.z + (b.z - a.z) * k + sorte(-d, d) }); let p = a; for (let i = 1; i <= n; i++) { const q = i === n ? b : m(i / n); this.risca(p, q, cor, 0.05, 0.16); if (i === (n >> 1)) { const r = { x: q.x + sorte(-1, 1), y: q.y + sorte(-0.8, 0.8), z: q.z + sorte(-1, 1) }; this.risca(q, r, cor, 0.025, 0.12); } p = q; } this.solta(b.x, b.y, b.z, 14, cor, { f: 6, tam: 0.05, forma: 1, vida: 0.35 }); }

  /** Cordas, teias, miras e correntes: fitas viradas para a câmara entre dois pontos. Quem as quer à vista chama `linha` a cada passo, com a mesma `chave`. */
  #linhas() {
    const N = 14, g = new T.BufferGeometry(), u = [], ix = []; for (let i = 0; i <= N; i++) u.push(i / N, -1, 0, i / N, 1, 0); for (let i = 0; i < N; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new T.Float32BufferAttribute(u, 3)); g.setIndex(ix); this.gl = g; this.linhas = [];
  }
  linha(chave, a, b, { cor = [1, 0.3, 0.2], w = 0.03, cai = 0, luz = false, fio = 0 } = {}) {
    let l = this.linhas.find((q) => q.chave === chave) ?? this.linhas.find((q) => q.t <= 0); if (!l) { if (this.linhas.length > 70) return; const un = { a: { value: new T.Vector3() }, b: { value: new T.Vector3() }, cor: { value: new T.Vector3() }, o: { value: new T.Vector4() }, t: this.cena.u.t }; l = { u: un, t: 0, m: new T.Mesh(this.gl, new T.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `uniform vec3 a,b;uniform vec4 o;varying vec2 v;void main(){float k=position.x;vec3 p=mix(a,b,k);p.y-=o.y*4.*k*(1.-k);vec3 q=mix(a,b,k+.02);q.y-=o.y*4.*(k+.02)*(.98-k);vec4 x=modelViewMatrix*vec4(p,1.),y=modelViewMatrix*vec4(q,1.);vec2 d=normalize(y.xy/-y.z-x.xy/-x.z+1e-6);x.xy+=vec2(-d.y,d.x)*position.y*o.x;v=vec2(k*length(b-a),position.y);gl_Position=projectionMatrix*x;}`,
      fragmentShader: `uniform vec3 cor;uniform vec4 o;uniform float t;varying vec2 v;void main(){float s=1.-abs(v.y);vec3 c=cor;float al=1.;if(o.z>.5){al=s*s*(.7+.3*sin(v.x*5.-t*20.));}else if(o.w>.5){float z=fract(v.x*9.+v.y*.35);c*=.55+.6*smoothstep(0.,.5,z)*s;al=smoothstep(0.,.25,s);}else al=smoothstep(0.,.5,s)*.8;gl_FragColor=vec4(c,al);
      #include <colorspace_fragment>
      }` })) }; l.m.frustumCulled = false; l.m.renderOrder = 8; this.cena.s.add(l.m); this.linhas.push(l); }
    l.chave = chave; l.t = 0.06; l.m.visible = true; l.u.a.value.set(a.x, a.y, a.z); l.u.b.value.set(b.x, b.y, b.z); l.u.cor.value.set(...cor); l.u.o.value.set(w, cai, luz ? 1 : 0, fio);
  }

  /** Risco de luz que se vê um instante: cortes cruzados, estocadas. */
  risca(a, b, cor, w = 0.06, dur = 0.2) { this.linha(`r${(this.nrisco = (this.nrisco ?? 0) + 1)}`, a, b, { cor, w, luz: true }); const l = this.linhas.find((q) => q.chave === `r${this.nrisco}`); if (l) l.t = dur; }
  passo(dt) {
    for (const l of this.linhas) if (l.t > 0 && (l.t -= dt) <= 0) { l.m.visible = false; l.chave = null; }
    const { P, V, L, G } = this; for (let i = 0; i < this.n; i++) if (L[i * 4] > 0) { const j = i * 3; L[i * 4] -= dt; V[j + 1] -= G[i * 2] * dt; const f = G[i * 2 + 1] ? Math.exp(-G[i * 2 + 1] * dt) : 1; for (let c = 0; c < 3; c++) { V[j + c] *= f; P[j + c] += V[j + c] * dt; } } for (const k of ['position', 'vel', 'c', 'l']) this.g.attributes[k].needsUpdate = true;
    for (const d of this.discos) if (d.t > 0) { d.t -= dt; const q = 1 - Math.max(0, d.t) / d.d; d.u.k.value = d.tipo ? q : 1 - (1 - q) ** 2.4; if (d.t <= 0) d.m.visible = false; }
  }
}
