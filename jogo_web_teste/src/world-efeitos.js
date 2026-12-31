// world-efeitos.js — o que voa e brilha: partículas com forma, avisos no chão, projéteis e fumo. Os desenhos grandes vêm de world-arcano.js.
import * as T from 'three';
import { sorte } from './core.js';
import { RUIDO } from './world-oficina.js';
import { Arcano } from './world-arcano.js';
import { Magia } from './world-magia.js';

const EX = new T.Vector3();
/** `forma` das partículas: 0 bola macia, 1 faísca esticada na direção em que voa, 2 fumo, 3 pedaço sólido. */
export class Efeitos {
  /** `cota` é quantas partículas novas cabem num quadro; `sobra`, as que ainda restam neste. */
  cota = 320; sobra = 320;
  constructor(cena) { this.cena = cena; this.densa = 1; this.arc = cena.arc = new Arcano(cena); this.mag = cena.mag = new Magia(cena); this.#particulas(); this.#ondas(); this.#projeteis(); this.#linhas(); }
  #particulas() {
    const n = (this.n = 1500), g = (this.g = new T.BufferGeometry()); this.P = new Float32Array(n * 3); this.V = new Float32Array(n * 3); this.C = new Float32Array(n * 4); this.L = new Float32Array(n * 4); this.G = new Float32Array(n * 3); this.i = 0; for (const [k, a, t] of [['position', this.P, 3], ['vel', this.V, 3], ['c', this.C, 4], ['l', this.L, 4]]) g.setAttribute(k, new T.BufferAttribute(a, t).setUsage(T.DynamicDrawUsage));
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: this.cena.uf, transparent: true, depthWrite: false, vertexShader: `attribute vec4 c,l;attribute vec3 vel;varying vec4 v;varying vec3 f;uniform float esc;
      void main(){v=c;float q=clamp(l.x/max(l.y,.001),0.,1.);v.a*=l.w>1.5&&l.w<2.5?min(1.,q*1.6)*min(1.,(1.-q)*5.):clamp(q*2.,0.,1.);vec4 p=modelViewMatrix*vec4(position+vec3(0.,l.w>1.5&&l.w<2.5?l.z*.5*(1.6-q):0.,0.),1.);if(l.w>1.5&&l.w<2.5)p.z+=l.z*.4;vec3 w=(viewMatrix*vec4(vel,0.)).xyz;f=vec3(l.w,w.xy+vec2(0.,1e-4));float s=l.z*(l.w>1.5&&l.w<2.5?1.+(1.-q)*2.2:1.)*(l.w>.5&&l.w<1.5?1.+min(length(w.xy)*.28,3.):1.);gl_PointSize=l.x>0.?s*esc/max(.4,-p.z):0.;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec4 v;varying vec3 f;uniform float t;${RUIDO}
      void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float a;vec3 c=v.rgb;if(f.x<.5){float r=length(p),z=max(c.r,max(c.g,c.b));if(z>.9){vec2 w=normalize(f.yz);float e=dot(p,w)*.55;float q=length(vec2(dot(p,vec2(-w.y,w.x)),e*1.6));float mi=smoothstep(.3,.04,q);a=mi+pow(max(0.,1.-r),2.6)*.42;c=mix(c,vec3(z*1.25),mi*.6);}else a=smoothstep(1.,.2,r)*(.55+.45*rd(p*2.2+f.yz));}else if(f.x<1.5){vec2 d=normalize(f.yz);float u=dot(p,d),w=dot(p,vec2(-d.y,d.x)),q=1.+min(length(f.yz)*.28,3.);a=smoothstep(1.,.2,abs(u))*smoothstep(1.,.25,abs(w)*q*1.5);c*=1.+a;}else if(f.x<2.5){float n=rd(p*1.7+v.rg*9.+f.yz*.3+t*.35),m=rd(p*4.6-v.rg*5.-t*.5),r=length(p);a=smoothstep(1.05,.1,r+(n*.65+m*.35-.4)*1.15)*smoothstep(1.,.62,r)*(.35+.8*n);c*=.72+.5*n+.22*p.y;}else{float g=atan(f.z,f.y)+t*(3.+f.y*.4),cg=cos(g),sg=sin(g);vec2 r=vec2(p.x*cg-p.y*sg,(p.x*sg+p.y*cg)*1.55);r.x+=r.y*.35;a=1.-smoothstep(.6,.7,max(abs(r.x)+abs(r.y)*.55,abs(r.y)));c*=r.x*.7+r.y<.05?1.25:.62;}
      a*=v.a;if(a<.02)discard;c/=1.+max(c.r,max(c.g,c.b))*.22;gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 9; this.cena.s.add(m);
  }
  /** Solta `n` partículas. cor em rgb linear (acima de 1 brilha); `sobe` positivo contraria a gravidade; `rumo` [x,z] empurra o molho para um lado. */
  solta(x, y, z, n, c, { f = 3, tam = 0.12, vida = 0.6, sobe = 1, g = 8, a = 1, forma = 0, trava = 0, rumo = null, luz = 1, turva = null } = {}) {
    if (this.densa < 1 && n > 2) n = Math.max(2, Math.round(n * this.densa)); if (n > 1 && n > this.sobra) n = Math.max(1, this.sobra); this.sobra -= n; for (let k = 0; k < n; k++) { const i = (this.i = (this.i + 1) % this.n), q = sorte(0, 6.28), v = f * sorte(0.25, 1); this.P.set([x, y, z], i * 3); this.V.set([Math.cos(q) * v + (rumo ? rumo[0] * v * 1.6 : 0), sobe * f * sorte(0.2, 1), Math.sin(q) * v + (rumo ? rumo[1] * v * 1.6 : 0)], i * 3); this.C.set([c[0] * luz, c[1] * luz, c[2] * luz, a], i * 4); const d = vida * sorte(0.6, 1.3); this.L.set([d, d, tam * sorte(0.6, 1.4), forma], i * 4); this.G.set([g, trava, turva ?? (forma < 2 && g <= 1.2 ? 1 : 0)], i * 3); }
  }

  /** `b` e `p` são a base e a ponta da arma no mundo; `viva` diz se o golpe está a cortar. */
  corta(dt, b, p, viva, cor = null, { dura = 0.16, fita = 0 } = {}) { this.arc.corta(0, dt, b, p, viva, cor, fita, dura * 1.25); }

  #ondas() {
    const g = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), f = `varying vec2 v;uniform vec4 cor;uniform float k,tipo,t;${RUIDO}
      void main(){vec2 p=v*2.-1.;float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x),n=rd(vec2(a*3.,r*5.-t*2.));float o,al=0.;vec3 c=cor.rgb;if(tipo<.5){float w=k,z=1.-k,m=rd(vec2(a*21.+3.,r*2.2));float q=smoothstep(w-.55,w,r)*step(r,w);o=(q*pow(m,2.2)*1.5+smoothstep(.07,.0,abs(r-w+n*.05))*(.3+n))*z*z*.9;}
      else{float g=9.;for(int i=0;i<3;i++){float h=float(i)*2.0944+t*.5;g=min(g,abs(dot(p,vec2(cos(h),sin(h)))-.42));}float br=rd(p*4.+7.),de=step(r,k*.98);o=smoothstep(.035,.0,abs(r-.965))*(.7+.6*n)+smoothstep(.05,.0,abs(r-k*.965))*1.1+smoothstep(.012,.0,abs(r-.86))*.5+smoothstep(.018,.0,g)*step(r,.86)*.4+de*smoothstep(.45,.8,br)*.3+de*.05;float ti=step(.5,fract((a/6.2832+t*.03)*36.))*step(.88,r)*step(r,.94);o+=ti*.35;o*=.7+.3*sin(t*(9.+16.*k));o*=1.+smoothstep(.85,1.,k)*1.4;al=.42*smoothstep(1.,.9,r)*(.4+.6*k);}if(o+al<.01)discard;vec3 q=c*o;q/=1.+max(0.,max(q.r,max(q.g,q.b))-.45)*.95;gl_FragColor=vec4(q,al);
      #include <colorspace_fragment>
      }`; this.discos = Array.from({ length: 14 }, () => { const u = { cor: { value: new T.Vector4() }, k: { value: 0 }, tipo: { value: 0 }, t: this.cena.u.t }, m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -4, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: f })); m.visible = false; m.renderOrder = 7; this.cena.s.add(m); return { m, u, t: 0, d: 1 }; });
  }
  #disco(p, r, dur, cor, tipo) { const d = this.discos.find((q) => q.t <= 0) ?? this.discos[0]; d.t = d.d = dur; d.tipo = tipo; d.u.tipo.value = tipo; d.u.cor.value.set(...cor, 1); d.u.k.value = 0; d.m.scale.setScalar(r); d.m.position.set(p.x, (p.y ?? 0) + 0.09, p.z); d.m.rotation.y = Math.random() * 6.28; d.m.visible = true; return d; }
  /** Onda que se abre: uma parede baixa de luz a correr pelo chão, com o rasto por dentro. As grandes fazem tremer o ar. */
  onda(p, r, cor = [2, 1.3, 0.6], dur = 0.5) { this.arc.parede(p, r, 0.16 + Math.min(1.5, r * 0.13), cor, dur, 0); if (r > 4) this.arc.abana({ x: p.x, y: (p.y ?? 0) + 0.5, z: p.z }, r, Math.min(1, r * 0.1), dur); return this.#disco(p, r, dur, cor.map((v) => v * 0.34), 0); }
  /** Círculo que se enche: é ali que vai cair o golpe. */
  avisa(p, r, dur, cor = [1.6, 0.35, 0.12]) { return this.#disco(p, r, dur, cor, 1); }

  /** Projéteis das bestas e runas: só o aspeto; quem os move é entities-feras.js. */
  #projeteis() { const b = new T.SphereGeometry(1, 10, 8), h = new T.CylinderGeometry(0.02, 0.02, 0.9, 5).rotateX(Math.PI / 2), c = new T.ConeGeometry(0.09, 0.7, 5).rotateX(Math.PI / 2); this.tiros = { orbe: [b, 0.17], fogo: [b, 0.2], virote: [h, 1], estilhaco: [c, 1], teia: [new T.IcosahedronGeometry(0.16, 0), 1], pedra: [new T.IcosahedronGeometry(0.34, 1), 1], corte: [new T.TorusGeometry(0.8, 0.05, 4, 18, 2.4).rotateZ(-1.2).rotateX(Math.PI / 2).rotateY(-Math.PI / 2), 1] }; this.livres = []; this.voa = new Set(); }
  /** Cada tiro traz corpo, miolo de energia e uma fita que lhe segue o caminho. */
  tiro(tipo, cor) {
    const [g, e] = this.tiros[tipo], m = this.livres.pop() ?? new T.Mesh(g, new T.MeshBasicMaterial({ fog: false })), A = this.arc, luz = tipo === 'orbe' || tipo === 'fogo', u = m.userData, corte = tipo === 'corte'; m.geometry = g; m.scale.setScalar(luz ? e * 0.55 : e); if (luz) m.material.color.setRGB(cor[0] + 1.4, cor[1] + 1.4, cor[2] + 1.4); else m.material.color.setRGB(...cor); m.material.visible = !corte; m.visible = true; m.position.set(0, -500, 0); if (!m.parent) this.cena.s.add(m);
    u.n = luz ? A.q('nucleo', m.position, { w: tipo === 'fogo' ? 1.5 : 1.15, cor, dur: 9, g0: 1, segue: () => m.position }) : corte ? A.q('talho', m.position, { w: 1.1, h: 3.4, cor, dur: 2.6, g0: 1, x: 0.7, segue: (q) => { EX.set(1, 0, 0).applyQuaternion(m.quaternion); q.dx = EX.x; q.dy = EX.y; q.dz = EX.z; return m.position; } }) : null; if (u.n) { u.n.t = 0.12; u.id = u.n.s; }
    u.f = tipo === 'teia' ? null : A.fita(tipo === 'pedra' ? [0.5, 0.32, 0.18] : cor, { fogo: 0.34, orbe: 0.24, estilhaco: 0.13, virote: 0.07, pedra: 0.4, corte: 0.16 }[tipo] ?? 0.2, { fogo: 0.34, orbe: 0.42, virote: 0.16 }[tipo] ?? 0.26); this.voa.add(m); return m;
  }
  poupa(m) { const u = m.userData; m.visible = false; if (u.n && u.n.s === u.id) u.n.d = 0; this.arc.larga(u.f); u.n = u.f = null; this.voa.delete(m); this.livres.push(m); }

  /** Raio quebrado entre dois pontos: um tronco e um ramo, durante um piscar de olhos. */
  relampeja(a, b, cor = [1.5, 1.9, 3.2]) { this.arc.relampago(a, b, cor, Math.min(2.4, 0.7 + Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) * 0.1)); this.solta(b.x, b.y, b.z, 14, cor, { f: 6, tam: 0.05, forma: 1, vida: 0.35 }); }

  /** Cordas, teias, miras e correntes: fitas viradas para a câmara entre dois pontos. Quem as quer à vista chama `linha` a cada passo, com a mesma `chave`. */
  #linhas() {
    const N = 14, g = new T.BufferGeometry(), u = [], ix = []; for (let i = 0; i <= N; i++) u.push(i / N, -1, 0, i / N, 1, 0); for (let i = 0; i < N; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new T.Float32BufferAttribute(u, 3)); g.setIndex(ix); this.gl = g; this.linhas = [];
  }
  linha(chave, a, b, { cor = [1, 0.3, 0.2], w = 0.03, cai = 0, luz = false, fio = 0 } = {}) {
    let l = this.linhas.find((q) => q.chave === chave) ?? this.linhas.find((q) => q.t <= 0); if (!l) { if (this.linhas.length > 70) return; const un = { a: { value: new T.Vector3() }, b: { value: new T.Vector3() }, cor: { value: new T.Vector3() }, o: { value: new T.Vector4() }, t: this.cena.u.t }; l = { u: un, t: 0, m: new T.Mesh(this.gl, new T.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `uniform vec3 a,b;uniform vec4 o;varying vec2 v;varying float K;void main(){float k=position.x;K=k;vec3 p=mix(a,b,k);p.y-=o.y*4.*k*(1.-k);vec3 q=mix(a,b,k+.02);q.y-=o.y*4.*(k+.02)*(.98-k);vec4 x=modelViewMatrix*vec4(p,1.),y=modelViewMatrix*vec4(q,1.);vec2 d=normalize(y.xy/-y.z-x.xy/-x.z+1e-6);x.xy+=vec2(-d.y,d.x)*position.y*o.x;v=vec2(k*length(b-a),position.y);gl_Position=projectionMatrix*x;}`,
      fragmentShader: `uniform vec3 cor;uniform vec4 o;uniform float t;varying vec2 v;varying float K;void main(){float s=1.-abs(v.y);vec3 c=cor;float al=1.;if(o.z>.5){al=s*s*(.7+.3*sin(v.x*5.-t*20.));}else if(o.w>.5){float z=fract(v.x*3.)*2.-1.,e=abs(length(vec2(z*.95,v.y*1.15))-.68),q=smoothstep(.3,.12,e),w=smoothstep(.62,.78,abs(z))*smoothstep(.42,.2,abs(v.y));c*=(.35+.75*smoothstep(.3,0.,e))*(.7+.4*v.y);al=max(q,w);}else al=smoothstep(0.,.5,s)*.8*smoothstep(0.,.3,K)*smoothstep(1.,.7,K);c/=1.+max(0.,max(c.r,max(c.g,c.b))-.6)*.7;if(al<.02)discard;gl_FragColor=vec4(c,al);
      #include <colorspace_fragment>
      }` })) }; l.m.frustumCulled = false; l.m.renderOrder = 8; this.cena.s.add(l.m); this.linhas.push(l); }
    l.chave = chave; l.t = 0.06; l.m.visible = true; l.u.a.value.set(a.x, a.y, a.z); l.u.b.value.set(b.x, b.y, b.z); l.u.cor.value.set(...cor); l.u.o.value.set(w, cai, luz ? 1 : 0, fio);
  }

  /** Risco de luz que se vê um instante: cortes cruzados, estocadas. */
  risca(a, b, cor, w = 0.06, dur = 0.2) { this.arc.q('talho', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }, { w: w * 9, h: Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) * 1.25, dir: [b.x - a.x, b.y - a.y, b.z - a.z], cor, dur: dur * 1.3, x: 0.12, g0: 0.8 }); }
  passo(dt) {
    this.sobra = this.cota;
    for (const m of this.voa) if (m.position.y > -400) this.arc.leva(m.userData.f, m.position.x, m.position.y, m.position.z); this.arc.passo(dt); this.mag.passo(dt);
    for (const l of this.linhas) if (l.t > 0 && (l.t -= dt) <= 0) { l.m.visible = false; l.chave = null; }
    const { P, V, L, G } = this; for (let i = 0; i < this.n; i++) if (L[i * 4] > 0) { const j = i * 3; L[i * 4] -= dt; V[j + 1] -= G[i * 3] * dt; const f = G[i * 3 + 1] ? Math.exp(-G[i * 3 + 1] * dt) : 1; if (G[i * 3 + 2]) { const q = G[i * 3 + 2] * 7 * dt, x = P[j] * 1.9, y = P[j + 1] * 1.7, z = P[j + 2] * 1.9, w = this.cena.t * 1.3; V[j] += (Math.sin(y * 1.3 + w) + Math.cos(z * 0.9 - w)) * q; V[j + 1] += Math.sin(x * 0.8 + z + w) * q * 0.6; V[j + 2] += (Math.cos(y * 1.1 - w) + Math.sin(x * 1.2 + w)) * q; } for (let c = 0; c < 3; c++) { V[j + c] *= f; P[j + c] += V[j + c] * dt; } } for (const k of ['position', 'vel', 'c', 'l']) this.g.attributes[k].needsUpdate = true;
    for (const d of this.discos) if (d.t > 0) { d.t -= dt; const q = 1 - Math.max(0, d.t) / d.d; d.u.k.value = d.tipo ? q : 1 - (1 - q) ** 2.4; if (d.t <= 0) d.m.visible = false; }
  }
}
