// world-vento.js — o vento que se vê: folhas que rolam e assentam, riscos de ar nas rajadas, neblina e areia rente ao chão, e os bichos que levantam voo ou fogem quando alguém se chega.
import * as T from 'three';
import { prende, sorte } from './core.js';
import { CAVE, MAPA, alt, aEstrada } from './core-mapa.js';
import { AR, RUIDO } from './world-oficina.js';
import { ARRASTA, CAMPO } from './world-campo.js';

const { x0: X0, z0: Z0, passo: PS } = MAPA, { sin, cos, max, min, hypot, atan2, exp, PI } = Math;
/** Para onde sopra: o mesmo rumo a que a erva, as árvores e a chuva já se inclinam. */
export const RUMO = [0.94, 0.34];
const ALTURA = `uniform highp sampler2D altT;float altura(vec2 p){vec2 g=(p-vec2(${X0}.,${Z0}.))/${PS}.;ivec2 i=ivec2(floor(g));vec2 f=fract(g);float a=texelFetch(altT,i&511,0).r,b=texelFetch(altT,(i+ivec2(1,0))&511,0).r,c=texelFetch(altT,(i+ivec2(0,1))&511,0).r,d=texelFetch(altT,(i+ivec2(1,1))&511,0).r;return f.x+f.y<=1.?a+f.x*(b-a)+f.y*(c-a):d+(1.-f.x)*(c-d)+(1.-f.y)*(b-d);}`;
/** O que o vento leva em cada terra: cores, tamanho, quanto há e quanto se levanta do chão. */
const FOLHAS = {
  verde: { a: 0x7a6a26, b: 0x9c4f1c, t: 0.13, n: 0.75, l: 1 }, breu: { a: 0x3c3216, b: 0x5e4420, t: 0.15, n: 1, l: 0.8 }, outono: { a: 0xb4481a, b: 0xd08a2a, t: 0.16, n: 1, l: 1.3 }, papoila: { a: 0xa81e18, b: 0xd8543c, t: 0.09, n: 1, l: 1.5 }, rosa: { a: 0xc98aa2, b: 0xe8c4c8, t: 0.08, n: 1, l: 1.5 },
  cinza: { a: 0x55504c, b: 0x8a837c, t: 0.07, n: 1, l: 1.7 }, brasa: { a: 0x2c2624, b: 0x6a4034, t: 0.08, n: 1, l: 1.9 }, neve: { a: 0xc4d2e2, b: 0xe8f0f8, t: 0.05, n: 1, l: 1.3 }, palha: { a: 0xa88a4a, b: 0xcaa862, t: 0.1, n: 0.8, l: 0.9 }, lua: { a: 0x7886a8, b: 0xb8c4dc, t: 0.09, n: 0.7, l: 1.4 }, roxo: { a: 0x4c2c5c, b: 0x8a58a0, t: 0.11, n: 0.9, l: 1.2 },
};
const FOLHA_DE = { breu: 'breu', bruma: 'breu', pontes: 'breu', outono: 'outono', penedia: 'outono', papoila: 'papoila', fontes: 'rosa', roxo: 'roxo', cinza: 'cinza', olhos: 'cinza', sorvedouro: 'roxo', brasa: 'brasa', neve: 'neve', geada: 'neve', lancas: 'palha', ossario: 'palha', reis: 'palha', laminas: 'palha', serra: 'palha', portagem: 'palha', costa: 'palha', lua: 'lua', prumo: 'lua' };
/** O que corre rente ao chão: cor, altura, opacidade, velocidade e quanto se estica. `noite`: só ao escurecer ou com o céu fechado. */
const RASTEIRA = {
  bafo: { c: 0xa9b8bc, h: 1, o: 0.3, v: 0.5, e: 0, noite: 1 }, paul: { c: 0x9fb2a4, h: 1.15, o: 0.46, v: 0.4, e: 0 }, breu: { c: 0x7f9490, h: 1.1, o: 0.42, v: 0.35, e: 0 }, campa: { c: 0xa8b0b8, h: 0.95, o: 0.42, v: 0.45, e: 0 }, lumes: { c: 0x5c9c9c, h: 1.1, o: 0.4, v: 0.4, e: 0 }, roxo: { c: 0x8a6cae, h: 1, o: 0.2, v: 0.5, e: 0 }, agua: { c: 0xc4dce0, h: 1.2, o: 0.36, v: 0.6, e: 0 },
  areia: { c: 0xd8b078, h: 0.6, o: 0.5, v: 3.6, e: 1 }, cinza: { c: 0x8c8580, h: 0.62, o: 0.46, v: 2.8, e: 1 }, neve: { c: 0xe4eef8, h: 0.62, o: 0.6, v: 4, e: 1 }, fumo: { c: 0x4a3630, h: 0.8, o: 0.3, v: 1.6, e: 0.6 },
};
const RASTO_DE = { paul: 'paul', lagoa: 'paul', breu: 'breu', bruma: 'campa', lancas: 'campa', reis: 'campa', cinza: 'cinza', olhos: 'cinza', lumes: 'lumes', roxo: 'roxo', sorvedouro: 'roxo', cascatas: 'agua', costa: 'agua', ilhas: 'agua', azul: 'agua', ossario: 'areia', penedia: 'areia', brasa: 'fumo', neve: 'neve', geada: 'neve' };
/** Quem anda por ali de dia. `chao` são os que pousam e fogem; `ceu` os que rodam lá no alto; `flor` os que andam de volta das flores. */
const BICHO = {
  corvo: { a: 0x15151a, b: 0x23232b, t: 0.62, bate: 11, v: 9 }, pombo: { a: 0x5c6068, b: 0x8a8f98, t: 0.46, bate: 17, v: 10.5 }, estorninho: { a: 0x2a2620, b: 0x5a4a34, t: 0.34, bate: 21, v: 9.5 }, gaivota: { a: 0xc8ccd0, b: 0xeef0f2, t: 0.8, bate: 7, v: 8 }, branca: { a: 0xb8c2cc, b: 0xe8eef4, t: 0.55, bate: 12, v: 9 },
  morcego: { a: 0x14100f, b: 0x2a201e, t: 0.42, bate: 26, v: 7 }, azul: { a: 0x20242c, b: 0x4a7ac8, t: 0.12, bate: 24, v: 1.2 }, amarela: { a: 0x2c2418, b: 0xd8a83a, t: 0.11, bate: 26, v: 1.2 }, rubra: { a: 0x201414, b: 0xb84a2c, t: 0.12, bate: 24, v: 1.2 },
};
const CHAO_DE = { breu: 'corvo', lancas: 'corvo', cinza: 'corvo', reis: 'corvo', ossario: 'corvo', olhos: 'corvo', laminas: 'corvo', bruma: 'corvo', costa: 'gaivota', lagoa: 'gaivota', ilhas: 'gaivota', portagem: 'pombo', arcos: 'pombo', pontes: 'pombo', neve: 'branca', geada: 'branca', lua: 'branca', lumes: null, brasa: null, sorvedouro: null }, FLOR_DE = { ermo: 'azul', fontes: 'amarela', papoila: 'amarela', azul: 'azul', cascatas: 'azul', outono: 'rubra', arcos: 'amarela', ilhas: 'amarela' }, LEBRE_DE = new Set(['ermo', 'papoila', 'outono', 'arcos', 'fontes', 'cascatas', 'serra', 'penedia', 'lancas', 'ilhas', 'lua', 'azul']);

const NR = 12, NB = 15, NE = 40;
export class Vento {
  constructor(cena) { this.cena = cena; this.t = 0; this.forca = 0; this.diz = () => {}; this.C = new T.Color(); this.uL = { value: new T.Color(1, 1, 1) }; this.r = null; this.#folhas(); this.#riscos(); this.#rasteira(); this.#aves(); this.#lebres(); this.qualidade(1); }

  // ---------- Folhas ----------
  #folhas() {
    const n = 340, g = new T.InstancedBufferGeometry(), q = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) q[i] = Math.random();
    const V = [[0, 0, -0.5], [-0.2, 0.06, -0.16], [-0.19, 0.07, 0.14], [0, 0, 0.52], [0.2, 0.06, -0.16], [0.17, 0.07, 0.16]], I = [0, 1, 2, 0, 2, 3, 0, 3, 5, 0, 5, 4]; g.setAttribute('position', new T.Float32BufferAttribute(I.flatMap((i) => V[i]), 3)); g.setAttribute('q', new T.InstancedBufferAttribute(q, 4));
    this.uF = { altT: { value: null }, foco: { value: new T.Vector3() }, cam: { value: new T.Vector3() }, des: { value: new T.Vector2() }, gira: { value: 0 }, sopro: { value: 0 }, lev: { value: 1 }, tam: { value: 0.1 }, k: { value: 1 }, ca: { value: new T.Color() }, cb: { value: new T.Color() }, luz: this.uL, t: this.cena.u.t, fcA: CAMPO.fcA, fcB: CAMPO.fcB };
    this.folhas = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.uF, side: T.DoubleSide, vertexShader: `attribute vec4 q;uniform vec3 foco,cam,ca,cb,luz;uniform vec2 des;uniform float gira,sopro,lev,tam,k,t;varying vec3 c;${ARRASTA}${ALTURA}
      void main(){float L=26.,sp=(12.+floor(q.w*15.99))/20.;vec2 o=mod(q.xy*L+des*sp-foco.xz,L)-L*.5+foco.xz;o+=vec2(sin(t*.7+q.z*40.),cos(t*.6+q.x*40.))*.35*sopro;
      float h=altura(o),R=length(o-foco.xz)/(L*.5),alto=pow(q.z,1.4)*lev*(.2+5.*sopro)*step(.22,q.w+sopro),bal=abs(sin(gira*(1.+q.x)+q.y*30.))*.35*sopro;float y=alto*(.6+.4*sin(t*(.8+q.x)+q.y*20.))+bal+.035;float ar=smoothstep(.06,.4,y);
      float a=q.x*31.+gira*(1.2+q.y*2.)*(q.w>.5?1.:-1.),b=ar*(gira*(1.8+q.w*2.)+sin(t*2.+q.z*30.)*.8);vec3 p=position*tam*1.5*(.6+.8*q.y)*(1.-smoothstep(.82,1.,R))*k;float cb0=cos(b),sb=sin(b);p.yz=mat2(cb0,sb,-sb,cb0)*p.yz;float ca0=cos(a),sa=sin(a);p.xz=mat2(ca0,sa,-sa,ca0)*p.xz;
      vec3 P=vec3(o.x,h+y,o.y)+p;if(h<-.72)P.y=max(P.y,-.7);P=arrasta(P,q.z,t);P=mix(P,vec3(0.,-99.,0.),step(distance(cam,P),.9));vec3 N=normalize(vec3(sa*sb,cb0,ca0*sb)+1e-3);c=mix(ca,cb,fract(q.x*7.+q.w*3.))*luz*(.62+.5*abs(N.y))*(.7+.6*q.z);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
      fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); this.folhas.frustumCulled = false; this.cena.s.add(this.folhas); this.nF = n;
  }
  // ---------- Riscos de ar ----------
  #riscos() {
    const S = 22, p = [], i = []; for (let r = 0; r < NR; r++) for (let k = 0; k <= S; k++) for (const l of [-1, 1]) { p.push(r, k / S, l); } for (let r = 0; r < NR; r++) for (let k = 0; k < S; k++) { const a = r * (S + 1) * 2 + k * 2; i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(i);
    this.uR = { o: { value: Array.from({ length: NR }, () => new T.Vector4()) }, d: { value: Array.from({ length: NR }, () => new T.Vector4()) }, cor: { value: new T.Color() }, cam: this.uF.cam }; this.lr = Array.from({ length: NR }, () => ({ t: 0, d: 1 }));
    // o = origem e fase; d = rumo (xz), idade 0..1 e feitio (0 solto e às voltas, 1 a direito com a corrida)
    this.riscos = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.uR, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `uniform vec4 o[${NR}],d[${NR}];uniform vec3 cam;varying float a;varying float l;
      vec3 rasto(vec4 O,vec4 D,float s){vec2 f=D.xy,n=vec2(-f.y,f.x);if(D.w>.5)return O.xyz+vec3(f.x*s,.04*sin(s+O.w),f.y*s);float w=clamp((s-6.-O.w*.7)/3.6,0.,1.);w=w*w*(3.-2.*w)*6.2832;float R=.42+.2*sin(O.w*5.);return O.xyz+vec3(f.x,0.,f.y)*(s+sin(w)*R)+vec3(n.x,0.,n.y)*(sin(s*.55+O.w)*.85)+vec3(0.,sin(s*.47+O.w*2.)*.42+(1.-cos(w))*R*step(2.5,O.w),0.);}
      void main(){int i=int(position.x+.5);vec4 O=o[i],D=d[i];float u=position.y,q=D.z;a=0.;l=position.z;if(q<=0.||q>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}float c=D.w>.5?1.5:4.6,s=(D.w>.5?0.:q*17.)-u*c;vec3 p=rasto(O,D,s),e=rasto(O,D,s+.12)-p,v=cam-p;float dist=length(v);vec3 lado=normalize(cross(e,v)+1e-5);p+=lado*position.z*(D.w>.5?.004+dist*.0009:.012+dist*.0022)*sin(3.1416*min(1.,u*1.1+.02));a=sin(3.1416*q)*sin(3.1416*u)*smoothstep(1.,3.,dist)*smoothstep(34.,18.,dist)*(D.w>.5?.26:.3);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: 'varying float a;varying float l;uniform vec3 cor;void main(){float k=a*(1.-l*l);if(k<.004)discard;gl_FragColor=vec4(cor,k);\n#include <colorspace_fragment>\n}' })); this.riscos.frustumCulled = false; this.riscos.renderOrder = 9; this.cena.s.add(this.riscos);
  }
  // ---------- Rente ao chão ----------
  #rasteira() {
    const n = 26, g = new T.InstancedBufferGeometry(), q = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) q[i] = Math.random(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('q', new T.InstancedBufferAttribute(q, 4)); this.nB = n;
    this.uB = { altT: this.uF.altT, foco: this.uF.foco, cam: this.uF.cam, des: { value: new T.Vector2() }, h: { value: 1 }, o: { value: 0 }, e: { value: 0 }, cor: { value: new T.Color() }, t: this.cena.u.t };
    this.bruma = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.uB, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `attribute vec4 q;uniform vec3 foco,cam;uniform vec2 des;uniform float h,e;varying vec4 v;varying float a;${ALTURA}
      void main(){float L=84.,sp=(14.+floor(q.w*11.99))/20.;vec2 b=mod(q.xy*L+des*sp-foco.xz,L)-L*.5+foco.xz;vec2 c=normalize(cam.xz-b),s=vec2(-c.y,c.x);float w=(5.5+5.*q.z)*(1.+e*.7);vec2 P=b+s*position.x*w;float y0=altura(b),y=altura(P);y=mix(y,y0,.25);if(y0<-.75)y=max(y,-.75);float D=distance(cam.xz,b);v=vec4(position.xy,q.x*40.,q.z);a=smoothstep(5.,13.,D)*smoothstep(41.,28.,length(b-foco.xz));gl_Position=projectionMatrix*viewMatrix*vec4(P.x,y-.25+position.y*(h*(1.+.6*q.z)+.25),P.y,1.);}`,
      fragmentShader: `varying vec4 v;varying float a;uniform float o,e,t;uniform vec3 cor;${RUIDO}
      void main(){vec2 p=v.xy;float x=1.-p.x*p.x;vec2 u=vec2(p.x*mix(2.2,1.3,e)+v.z-t*mix(.12,1.5,e),p.y*mix(1.6,5.,e)+v.z);float n=rd(u)*.6+rd(u*2.3+t*.1)*.4,k=x*x*smoothstep(.17,.52,p.y)*smoothstep(1.,.15,p.y+(n-.5)*.7)*smoothstep(.2,.7,n)*a*min(.66,o*2.5);if(k<.006)discard;gl_FragColor=vec4(cor,k);\n#include <colorspace_fragment>\n}` })); this.bruma.frustumCulled = false; this.bruma.renderOrder = 4; this.cena.s.add(this.bruma);
  }
  // ---------- Aves e borboletas ----------
  #aves() {
    const g = new T.InstancedBufferGeometry(), p = [], w = [], tri = (a, b, c, k) => { for (const v of [a, b, c]) p.push(v[0], v[1], v[2]); w.push(...k); }, corpo = [[0, 0.09, 0.34], [0.115, 0.05, 0.1], [0, 0.16, 0.08], [-0.115, 0.05, 0.1], [0, -0.09, 0.06], [0.04, 0.03, -0.3], [-0.04, 0.03, -0.3], [0.1, 0.02, -0.56], [-0.1, 0.02, -0.56], [0, 0.1, 0.62], [0.062, 0.13, 0.4], [0, 0.205, 0.38], [-0.062, 0.13, 0.4], [0, 0.07, 0.38], [0, 0.13, 0.27]];
    const T0 = [[0, 1, 2], [0, 2, 3], [0, 4, 1], [0, 3, 4], [1, 5, 2], [2, 6, 3], [2, 5, 6], [4, 5, 1], [4, 3, 6], [4, 6, 5], [5, 7, 8], [5, 8, 6], [9, 10, 11], [9, 11, 12], [9, 13, 10], [9, 12, 13], [14, 11, 10], [14, 12, 11], [14, 10, 13], [14, 13, 12]]; for (const t of T0) tri(corpo[t[0]], corpo[t[1]], corpo[t[2]], [0, 0, 0]);
    for (const s of [-1, 1]) { const A = [0.04 * s, 0.06, 0.2], B = [0.04 * s, 0.05, -0.14], C = [0.46 * s, 0.06, 0.26], D = [0.44 * s, 0.05, -0.12], E = [0.98 * s, 0.05, 0]; tri(A, C, B, [0, 1, 0]); tri(B, C, D, [0, 1, 1]); tri(C, E, D, [1, 2, 1]); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('asa', new T.Float32BufferAttribute(w, 1));
    const m = (n, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(NE * n), n).setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.aP = m(4, 'P'); this.aR = m(4, 'R'); this.aC = m(3, 'cA'); this.aD = m(3, 'cB'); g.instanceCount = NE;
    this.aves = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { luz: this.uL, nev: this.cena.u.nev }, side: T.DoubleSide, vertexShader: `attribute float asa;attribute vec4 P,R;attribute vec3 cA,cB;uniform vec3 luz,nev;varying vec3 c;
      // R: rumo, subida, inclinação e bater da asa (acima de 9 a asa está fechada)
      void main(){vec3 p=position;float s=sign(p.x);if(asa>.5){if(R.w>9.){p.x=s*(.1+.03*sin(asa*2.));p.y=.13-.05*asa+.04*step(0.,position.z);p.z=.16-asa*.3-.1*step(position.z,0.);}else{float b=R.w,h=abs(p.x);p.y+=b*(h*.75)+(asa>1.5?b*.25-abs(b)*.12:0.);p.x*=1.-.22*abs(b);p.z-=asa>1.5?.16+.1*b:0.;}}
      float cr=cos(R.z),sr=sin(R.z);p.xy=mat2(cr,sr,-sr,cr)*p.xy;float cy=cos(R.y),sy=sin(R.y);p.yz=mat2(cy,sy,-sy,cy)*p.yz;float a=R.x,ca=cos(a),sa=sin(a);p=vec3(p.x*ca+p.z*sa,p.y,-p.x*sa+p.z*ca)*P.w+P.xyz;vec4 v=viewMatrix*vec4(p,1.);c=mix(mix(cA,cB,min(1.,asa))*luz*(asa>.5?.85+.3*step(0.,position.z):.8),nev,smoothstep(60.,420.,-v.z)*.75);gl_Position=P.w>0.?projectionMatrix*v:vec4(2.,2.,2.,1.);}`,
      fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); this.aves.frustumCulled = false; this.cena.s.add(this.aves);
    // Três grupos: os do chão, os que rodam no alto e as borboletas (de noite, morcegos).
    const faz = (i0, n, k) => ({ i0, n, k, est: 'nada', t: 0, x: 0, y: 0, z: 0, l: Array.from({ length: n }, () => ({ f: Math.random() * 6.28, q: Math.random(), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, d: 0 })) }); this.gr = [faz(0, 16, 'chao'), faz(16, 12, 'ceu'), faz(28, 12, 'flor')];
  }
  #pinta(G, nome) { const B = BICHO[nome]; G.b = B; G.nome = nome; for (let i = 0; i < G.n; i++) { this.C.setHex(B.a); this.aC.setXYZ(G.i0 + i, this.C.r, this.C.g, this.C.b); this.C.setHex(B.b); this.aD.setXYZ(G.i0 + i, this.C.r, this.C.g, this.C.b); } this.aC.needsUpdate = this.aD.needsUpdate = true; }
  #some(G) { G.est = 'nada'; G.t = sorte(3, 8); for (let i = 0; i < G.n; i++) this.aP.setXYZW(G.i0 + i, 0, -99, 0, 0); }
  /** Um sítio plano, fora de água, à frente de quem anda mas longe do olhar de perto. */
  #sitio(o, rumo, d0, d1, abre = 0.9) { for (let i = 0; i < 9; i++) { const a = rumo + sorte(-abre, abre), d = sorte(d0, d1), x = o.x + sin(a) * d, z = o.z + cos(a) * d, y = alt(x, z); if (y > 0 && Math.abs(alt(x + 2, z) - y) < 0.8 && Math.abs(alt(x, z + 2) - y) < 0.8 && Math.abs(y - o.y) < 16 && !this.cena.sol.perto(x - 2.5, x + 2.5, z - 2.5, z + 2.5).some((c) => c.on)) return { x, y, z }; } return null; }
  #bandos(dt, o, h, noite, chove, reg) {
    const P = this.aP, R = this.aR, vh = hypot(h.vx, h.vz), rumo = vh > 1 ? atan2(h.vx, h.vz) : h.yaw, W = this.forca;
    for (const G of this.gr) {
      const quer = G.k === 'chao' ? (noite || chove ? null : reg in CHAO_DE ? CHAO_DE[reg] : 'estorninho') : G.k === 'flor' ? (noite ? (chove ? null : 'morcego') : chove || W > 0.75 ? null : FLOR_DE[reg] ?? null) : noite || chove ? null : reg === 'costa' || reg === 'lagoa' || reg === 'ilhas' ? 'gaivota' : 'corvo';
      if (G.est === 'nada') { if (!quer || (G.t -= dt) > 0) continue; const s = G.k === 'chao' ? this.#sitio(o, rumo, 30, 52) : { x: o.x + sin(rumo) * sorte(4, 30), y: o.y, z: o.z + cos(rumo) * sorte(4, 30) }; if (!s) { G.t = 1.5; continue; } this.#pinta(G, quer); Object.assign(G, s); G.est = G.k === 'chao' ? 'pousado' : 'anda'; G.t = 0; for (const b of G.l) { const a = b.f, d = G.k === 'chao' ? 0.6 + b.q * 3.4 : 3 + b.q * 12; b.x = s.x + sin(a) * d; b.z = s.z + cos(a) * d; b.y = G.k === 'chao' ? alt(b.x, b.z) : s.y; b.vx = b.vy = b.vz = 0; b.r = a * 3; b.d = 0; } }
      const longe = hypot(G.x - o.x, G.z - o.z), B = G.b; G.t += dt;
      if (G.k === 'chao') {
        if (G.est === 'pousado') { if (longe > 75 || !quer) { this.#some(G); G.t = 0.6; continue; } if (longe < 8 + vh * 0.95 || W > 0.92) { G.est = 'voa'; G.t = 0; const a = atan2(G.x - o.x, G.z - o.z) * 1 + sorte(-0.5, 0.5); G.a = a; for (const b of G.l) { b.d = b.q * 0.55; } this.diz('asas', { p: { x: G.x, y: G.y, z: G.z }, k: G.nome }); } }
        else if (G.t > 11) { this.#some(G); G.t = sorte(5, 12); continue; }
        G.l.forEach((b, i) => {
          let bate = 10, sobe = 0, incl = 0; const te = G.t - b.d;
          if (G.est === 'pousado' || te < 0) { const q = (this.t * 0.5 + b.f) % 3, pica = q < 0.7 ? sin(q * 13) ** 2 : 0; sobe = -0.42 + pica * 0.95; if (q > 2.2 && q < 2.45) { b.r += dt * 5 * (b.q - 0.5); b.x += sin(b.r) * dt * 1.1; b.z += cos(b.r) * dt * 1.1; b.y = alt(b.x, b.z) + sin((q - 2.2) * 12.6) * 0.07; } }
          else { const ac = min(1, te * 1.6), a = G.a + sin(b.f + te * 0.7) * 0.6, v = B.v * (0.75 + 0.35 * b.q); b.vx += (sin(a) * v + RUMO[0] * W * 3 - b.vx) * min(1, dt * 2.4); b.vz += (cos(a) * v + RUMO[1] * W * 3 - b.vz) * min(1, dt * 2.4); b.vy += ((te < 2.2 ? 5.4 - te : 1.1 + sin(te * 2 + b.f)) * ac - b.vy) * min(1, dt * 4); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const nr = atan2(b.vx, b.vz); incl = prende(Math.atan2(sin(nr - b.r), cos(nr - b.r)) * -1.4, -0.8, 0.8); b.r = nr; sobe = -b.vy * 0.075; bate = te > 3 && sin(te * 1.3 + b.f) > 0.55 ? 0.18 : sin(this.t * B.bate * (0.9 + b.q * 0.25) + b.f) * (0.95 - min(0.35, te * 0.08)); }
          P.setXYZW(G.i0 + i, b.x, b.y + (bate > 9 ? B.t * 0.3 : 0), b.z, B.t * (0.85 + b.q * 0.3) * (G.est === 'voa' ? prende(11 - G.t, 0, 1) : min(1, G.t * 3))); R.setXYZW(G.i0 + i, b.r, sobe, incl, bate);
        });
      } else if (G.k === 'ceu') { // rodam devagar por cima de qualquer coisa que lá em baixo já não se mexe
        if (longe > 260 || !quer) { this.#some(G); G.t = 0.6; continue; } G.l.forEach((b, i) => { const v = b.q > 0.6 ? 1 : 0, r = 16 + b.q * 26, a = this.t * (0.16 + 0.05 * (1 - b.q)) + b.f, x = G.x + sin(a) * r, z = G.z + cos(a) * r, y = G.y + 34 + b.q * 16 + sin(this.t * 0.4 + b.f) * 2.5; P.setXYZW(G.i0 + i, x, y, z, i > 6 ? 0 : B.t * 1.5 * min(1, G.t)); R.setXYZW(G.i0 + i, a + PI / 2, 0, 0.32, sin(this.t * 0.6 + b.f * 3) > 0.7 ? sin(this.t * 7 + b.f) * 0.55 : 0.1 + 0.05 * v); });
      } else { const mor = G.nome === 'morcego'; if (longe > (mor ? 34 : 26) || !quer || (quer !== G.nome)) { this.#some(G); G.t = 0.5; continue; }
        G.l.forEach((b, i) => { const t = this.t * (mor ? 1.5 : 0.55) + b.f * 7, k = mor ? 9 : 2.2, x = b.x + sin(t) * k + sin(t * 2.3 + b.f) * k * 0.4, z = b.z + cos(t * 0.83 + b.q * 5) * k + cos(t * 1.9) * k * 0.3, y = alt(x, z) + (mor ? 4.5 + b.q * 3 + sin(t * 1.7) * 1.4 : 0.55 + b.q * 0.6 + sin(t * 4.1) * 0.22), dx = x - (b.ax ?? x), dz = z - (b.az ?? z); b.ax = x; b.az = z; if (dx * dx + dz * dz > 1e-7) b.r = atan2(dx, dz); const fora = !mor && (aEstrada(b.x, b.z) < 2 || alt(b.x, b.z) < 0.2); P.setXYZW(G.i0 + i, x, y, z, fora || (mor && i > 7) ? 0 : B.t * min(1, G.t)); R.setXYZW(G.i0 + i, b.r, 0, 0, sin(this.t * B.bate + b.f) * 1.25); }); }
    }
    P.needsUpdate = R.needsUpdate = true;
  }
  // ---------- Lebres ----------
  #lebres() {
    const l = [], E = (x, y, z, a, b, c, h, rx = 0) => { const g = new T.SphereGeometry(1, 8, 6).scale(a, b, c).rotateX(rx).translate(x, y, z).toNonIndexed(), n = g.attributes.position.count, q = this.C.setHex(h), k = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const e = 0.72 + 0.4 * prende(g.attributes.position.getY(i) * 2.6, 0, 1); k.set([q.r * e, q.g * e, q.b * e], i * 3); } g.setAttribute('color', new T.BufferAttribute(k, 3)); g.deleteAttribute('uv'); l.push(g); };
    E(0, 0.17, -0.05, 0.1, 0.115, 0.2, 0x6e5538, -0.15); E(0, 0.15, -0.17, 0.105, 0.125, 0.12, 0x664e34); E(0, 0.27, 0.17, 0.058, 0.06, 0.085, 0x74593a, 0.2); for (const s of [-1, 1]) { E(0.028 * s, 0.4, 0.1, 0.017, 0.1, 0.028, 0x5a432c, -0.4); E(0.06 * s, 0.05, 0.12, 0.022, 0.07, 0.03, 0x6a5136); E(0.085 * s, 0.05, -0.14, 0.032, 0.05, 0.1, 0x5e4830); } E(0, 0.2, -0.28, 0.04, 0.045, 0.04, 0xcfc4b0);
    const n = l.reduce((a, g) => a + g.attributes.position.count, 0), G = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const A = new Float32Array(n * 3); let o = 0; for (const g of l) { A.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } G.setAttribute(k, new T.BufferAttribute(A, 3)); }
    this.leb = new T.InstancedMesh(G, new T.MeshLambertMaterial({ vertexColors: true }), 3); this.leb.frustumCulled = false; this.leb.castShadow = false; this.cena.s.add(this.leb); this.ll = Array.from({ length: 3 }, () => ({ est: 0, t: sorte(2, 7), x: 0, y: -99, z: 0, r: 0, f: 0, v: 0, k: 0 })); this.O = new T.Object3D(); this.O.rotation.order = 'YXZ';
  }
  #corre(dt, o, h, reg, noite) {
    const vh = hypot(h.vx, h.vz), rumo = vh > 1 ? atan2(h.vx, h.vz) : h.yaw, vive = LEBRE_DE.has(reg), O = this.O; this.ll.forEach((b, i) => {
      const d = hypot(b.x - o.x, b.z - o.z); if (!b.est) { if (vive && (b.t -= dt) <= 0) { const s = this.#sitio(o, rumo, 22, 40, 0.8); b.t = 3; if (s && aEstrada(s.x, s.z) > 3) { Object.assign(b, s); b.est = 1; b.r = sorte(0, 6.28); b.v = 0; b.k = 0; } } }
      else if (b.est === 1) { b.k = min(1, b.k + dt * 2); if (d > 60 || !vive) b.est = 3; if (d < 7 + vh * 0.8) { b.est = 2; b.t = 0; b.r = atan2(b.x - o.x, b.z - o.z) + sorte(-0.8, 0.8); } else if (sin(this.t * 0.7 + i * 2) > 0.94) { b.v = 1.1; } else b.v = max(0, b.v - dt * 3); }
      else if (b.est === 2) { b.t += dt; b.v += (9.5 - b.v) * min(1, dt * 5); const foge = atan2(b.x - o.x, b.z - o.z); b.r += Math.atan2(sin(foge - b.r), cos(foge - b.r)) * dt * 0.8 + sin(b.t * 3.1 + i) * dt * 2.6; if (b.t > 4.5 || d > 48) b.est = 3; } else { b.k -= dt * 2.5; if (b.k <= 0) { b.est = 0; b.t = sorte(6, 16); b.y = -99; } }
      const pul = b.v > 0.4; if (pul) { b.f += dt * (1.6 + b.v * 0.27); b.x += sin(b.r) * b.v * dt; b.z += cos(b.r) * b.v * dt; } if (b.est) { const y = alt(b.x, b.z); if (y < -0.1) b.est = 3; b.y = y; } const s = pul ? Math.abs(sin(b.f * PI)) : 0; O.position.set(b.x, b.y + s * (0.05 + b.v * 0.03), b.z); O.rotation.set(pul ? cos(b.f * PI * 2) * -0.34 * min(1, b.v / 5) : sin(this.t * 0.4 + i) > 0.6 ? -0.42 : 0.05, b.r, 0); O.scale.set(1, 1 + s * -0.12, 1 + s * 0.3).multiplyScalar(max(0.001, b.k) * 1.15); O.updateMatrix(); this.leb.setMatrixAt(i, O.matrix); }); this.leb.instanceMatrix.needsUpdate = true; this.leb.visible = this.ll.some((b) => b.est);
  }

  // ---------- Quadro ----------
  /** `h`: velocidade e olhar de quem joga (vx, vz, yaw, cav: quanto corre a cavalo, 0 a 1). */
  passo(dt, cam, foco, p, reg, h) {
    const C = this.cena.clima, fora = foco.x < CAVE.x, u = this.uF, W = this.cena, noite = p.fase === 'noite' || p.fase === 'preparo'; this.t += dt; for (const m of [this.folhas, this.riscos, this.bruma, this.aves]) m.visible = fora; if (!fora) { this.leb.visible = false; this.forca = 0; return; }
    u.altT.value ??= W.terra.u.altT.value; const S = prende(0.05 + (C.sopro ?? 0) * 0.85 + max(0, C.vento - 0.42) * 0.6, 0, 1.25); this.forca += (S - this.forca) * (1 - exp(-dt * 2.2)); const F = this.forca; u.foco.value.copy(foco); u.cam.value.copy(cam.position); const vel = 0.25 + F * 11; u.des.value.x = (u.des.value.x + RUMO[0] * vel * dt) % 520; u.des.value.y = (u.des.value.y + RUMO[1] * vel * dt) % 520; u.gira.value = (u.gira.value + dt * (0.15 + F * 5)) % 6283.18; u.sopro.value = F;
    { const a = W.amb, l = W.luz; this.uL.value.copy(a.color).multiplyScalar(a.intensity / PI); this.C.copy(l.color).multiplyScalar((l.intensity * 0.5) / PI); this.uL.value.add(this.C); }
    const nf = FOLHA_DE[reg] ?? 'verde'; if (nf !== this.nf) { this.kF = max(0, (this.kF ?? 0) - dt * 2); if (this.kF <= 0) this.nf = nf; } else this.kF = min(1, (this.kF ?? 0) + dt * 1.2); const A = FOLHAS[this.nf ?? 'verde']; u.k.value = this.kF; u.ca.value.setHex(A.a); u.cb.value.setHex(A.b); u.tam.value = A.t; u.lev.value = A.l; this.folhas.geometry.instanceCount = (this.maxF * A.n) | 0;
    // Riscos: os do vento nascem com a rajada; os da corrida, dos lados de quem vai a galope.
    const cav = h.cav, Q = this.uR; Q.cor.value.copy(W.nevoa).lerp(this.C.set(0xffffff), noite ? 0.2 : 0.55); this.rt = (this.rt ?? 0) - dt; const quer = F > 0.24 || cav > 0.35; if (quer && this.rt <= 0) { const i = this.lr.findIndex((r) => r.t <= 0); if (i >= 0) { const r = this.lr[i], cor = cav > 0.35 && (F < 0.3 || Math.random() < 0.7), a = cor ? h.yaw + (Math.random() < 0.5 ? -1 : 1) * sorte(0.18, 0.62) : h.yaw + sorte(-0.75, 0.75), d = cor ? sorte(9, 17) : sorte(7, 20), x = cam.position.x + sin(a) * d - (cor ? 0 : RUMO[0] * 9), z = cam.position.z + cos(a) * d - (cor ? 0 : RUMO[1] * 9); Q.o.value[i].set(x, max(foco.y, alt(x, z)) + (cor ? sorte(0.5, 3.4) : sorte(0.8, 3.8)), z, sorte(0, 5)); if (cor) Q.d.value[i].set(sin(h.rumo), cos(h.rumo), 0, 1); else { const g = sorte(-0.18, 0.18), c = cos(g), s = sin(g); Q.d.value[i].set(RUMO[0] * c - RUMO[1] * s, RUMO[0] * s + RUMO[1] * c, 0, 0); } r.t = r.d = cor ? 0.42 : sorte(1.5, 2.2); this.rt = cor ? 0.07 / cav : sorte(0.12, 0.5) / (0.3 + F); } }
    let vivos = 0; this.lr.forEach((r, i) => { if (r.t <= 0) { Q.d.value[i].z = 0; return; } r.t -= dt; vivos++; Q.d.value[i].z = prende(1 - r.t / r.d, 0.001, 1); }); this.riscos.visible = vivos > 0;
    // Rente ao chão.
    const nb = RASTO_DE[reg] ?? 'bafo'; if (nb !== this.nb) { this.kB = max(0, (this.kB ?? 0) - dt * 1); if (this.kB <= 0) this.nb = nb; } else this.kB = min(1, (this.kB ?? 0) + dt * 0.6); const B = RASTEIRA[this.nb ?? 'bafo'], U = this.uB, umido = max(noite ? 1 : 0, C.bruma, p.fase === 'dia' ? (1 - (C.s ?? 1)) * 1.3 : 0.6), qO = B.e ? 0.25 + 0.95 * F : B.noite ? umido : 0.55 + 0.45 * umido; U.o.value = B.o * qO * this.kB * (1 - 0.6 * (B.e ? 0 : F)); U.h.value = B.h; U.e.value = B.e; U.cor.value.setHex(B.c).multiply(this.C.copy(this.uL.value).multiplyScalar(0.9)); if (!B.e) U.cor.value.lerp(W.nevoa, 0.5); const vb = B.v * (0.4 + F * 2.4); U.des.value.x = (U.des.value.x + RUMO[0] * vb * dt) % 1680; U.des.value.y = (U.des.value.y + RUMO[1] * vb * dt) % 1680; this.bruma.visible = U.o.value > 0.02;
    const cidade = reg === 'marca'; if (!cidade) { this.#bandos(min(dt, 0.05), foco, h, noite, C.chuva > 0.35, reg); this.#corre(min(dt, 0.05), foco, h, reg, noite); } else { this.aves.visible = false; this.leb.visible = false; }
  }
  qualidade(n) { this.maxF = [70, 120, 220, 340][n + 1]; this.bruma.geometry.instanceCount = [8, 13, 20, 26][n + 1]; }
}
