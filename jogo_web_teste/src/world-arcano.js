// world-arcano.js — a oficina dos efeitos: clarões, talhos, jorros, selos, chamas, raios, fitas, paredes de choque, cristais e o ar que treme.
import * as T from 'three';
import { prende, sorte } from './core.js';
import { RUIDO_T as RUIDO_M, RUT } from './world-oficina.js';

/** O que cada quadro desenha. */
export const Q = { clarao: 0, talho: 1, jorro: 2, selo: 3, chama: 4, nuvem: 5, anel: 6, raio: 7, coluna: 8, nucleo: 9, vortice: 10 };
/** De frente para a câmara, esticado ao longo de `dir`, ou deitado com a normal em `dir`. */
const FACE = 0, EIXO = 1, PLANO = 2, NQ = 120, NF = 22, PF = 18, NG = 6, SG = 30, NC = 56;
const MODO = [FACE, EIXO, EIXO, PLANO, EIXO, FACE, PLANO, EIXO, EIXO, FACE, FACE], DUR = [0.22, 0.26, 0.5, 0.8, 0.55, 1.1, 0.45, 0.2, 0.4, 0.5, 0.5];
/** O ruído sem os níveis de longe da textura, que faziam quadrados nas chamas. */
const RUIDO_T = RUIDO_M.replaceAll('texture2D(', 'textureLod(').replaceAll('/256.)', '/256.,0.)');
/** Luz dobrada antes de sair: a cor fica, o branco estourado não. */
export const DOBRA = '{float M=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));gl_FragColor.rgb/=1.+max(0.,M-.55)*.72;}';
const FIM = DOBRA + '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', PRE = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
const sai = (x) => 1 - (1 - x) ** 3, VEM = new T.Vector3(), LADO = new T.Vector3(), COR = new T.Color();

const FRAG = `varying vec2 v;varying vec4 K,C;varying float Tp;uniform float t;${RUIDO_T}
float li(float d,float w){return smoothstep(w,w*.25,abs(d));}
float po(vec2 p,float n,float g){float a=atan(p.x,p.y)+g,s=6.28318/n;return cos(floor(.5+a/s)*s-a)*length(p);}
void main(){vec2 p=v*2.-1.;float k=K.x,s=K.y,x=K.z,r=length(p),g=atan(p.y,p.x),y=v.y,al=0.;vec3 c=C.rgb,o=vec3(0.);
if(Tp<.5){float e=rd(vec2(g*3.5+s*31.,s*17.));e=.16+pow(e,3.2)*1.5;float f=(1.-k)*(1.-k),R=r/(e*(.55+.6*sqrt(k)));float a=pow(max(0.,1.-R),1.6)*f;float n=pow(max(0.,1.-r*(2.2+k*5.)),2.)*f;o=c*a*2.6+vec3(1.)*n*3.;al=0.;}
else if(Tp<1.5){float w=pow(max(0.,1.-p.y*p.y),1.4)*pow(1.-k,.8)*.8,d=abs(p.x+(p.y*p.y-.35)*x);float cab=smoothstep(k*6.+.02,k*6.-.35,y),n=rd(vec2(y*7.+s*9.,p.x*3.+s));float b=smoothstep(w,w*.2,d)*cab*smoothstep(k*1.2-.35,k*1.2-.05,n),q=smoothstep(w*.34,0.,d)*cab*(1.-k);o=c*b*.9+vec3(1.)*q*2.6;al=b*.55*(1.-k);}
else if(Tp<2.5){float f=1.-pow(1.-k,3.),W=.1+y*.9,d=abs(p.x)/W;float n=rd(vec2(p.x/W*4.+s*23.,y*3.2-k*2.4)),m=rd(vec2(p.x/W*11.+s*7.,y*9.-k*5.));float a=smoothstep(.5+k*.42+y*.12+d*.22,.6+k*.42+y*.12+d*.22,n*.72+m*.42)*smoothstep(f+.04,f-.12,y)*smoothstep(1.,.7,d)*smoothstep(0.,.05,y);vec3 q=c*(.55+.75*m);o=q*a;al=a*x;}
else if(Tp<3.5){float vi=smoothstep(0.,.06,k)*smoothstep(1.,.72,k),ab=1.-pow(1.-min(1.,k*3.2),3.),G=(g+3.14159)/6.28318;float rev=smoothstep(ab+.02,ab-.04,fract(G+.25));float a=li(r-.94,.02)+li(r-.88,.008)+li(r-.62,.012);
 float gi=t*(.5+x*.12)+s*6.;float cel=(G+gi*.05)*18.,id=floor(cel),lo=fract(cel);vec2 q=vec2((lo-.5)*2.5,(r-.75)/.072);float h=h2(vec2(id,x*11.+2.)),j=h2(vec2(id*3.+1.,x*7.+5.));float ru=min(abs(q.x+(h>.5?.34:-.34)),min(abs(q.y-(j*1.2-.6)-q.x*(h-.5)*2.6),abs(q.y+.45-q.x*(j>.5?1.3:-1.3))));a+=smoothstep(.2,.07,ru)*step(abs(q.x),.62)*step(abs(q.y),1.)*.85;
 if(x<.5){a+=li(po(p,3.,gi*.4)-.3,.014)+li(po(p,3.,-gi*.4+3.14)-.3,.014)+li(r-.2-.05*sin(g*9.-t*7.),.014);}
 else if(x<1.5){a+=li(po(p,6.,gi*.3)-.53,.012)+li(po(p,3.,gi*.3)-.265,.012)+li(po(p,3.,gi*.3+3.1416)-.265,.012);float z=abs(sin(g*3.+gi*.9));a+=li(z*r,.014)*step(r,.26);}
 else if(x<2.5){a+=li(sin(g*2.+r*13.-t*4.)*.12*r,.014)*step(r,.6)+li(r-.33-.03*sin(g*5.+t*3.),.014);}
 else{a+=li(length(p-vec2(cos(gi),sin(gi))*.2)-.36,.014)+li(r-.5,.012);for(int i=0;i<5;i++){float h=float(i)*1.2566-gi*.5;a+=smoothstep(.055,.03,length(p-vec2(cos(h),sin(h))*.5));}}
 float n=rd(p*5.+s*9.);a=min(1.4,a)*rev*vi*smoothstep(k*1.6-.95,k*1.6-.7,n);float au=smoothstep(1.,.2,r)*vi*.1*(.6+n);o=c*(a*1.05+au)+vec3(1.)*a*.12;al=0.;}
else if(Tp<4.5){if(c.r>c.b*2.)c*=vec3(1.,.72,.55);float n=rd(vec2(p.x*2.2+s*13.,y*1.9-t*2.6-s*5.)),m=rd(vec2(p.x*5.3-s*7.,y*4.6-t*4.8));float e=n*.68+m*.42,vi=smoothstep(0.,.12,k)*(1.-smoothstep(.45,1.,k));float f=e+.42-y*(.85+(1.-vi)*.9)-abs(p.x)*(.4+y*.5)-p.x*p.x*p.x*p.x*1.25-y*y*y*y*.75-(1.-smoothstep(0.,.42,y))*abs(p.x)*2.6-(1.-vi)*.3;float a=smoothstep(.0,.16,f)*smoothstep(0.,.3,y);float q=smoothstep(.1,.42,f);o=mix(c*vec3(.4,.22,.2),c,smoothstep(.02,.24,f))*a*.85+vec3(1.,.85,.6)*c*q*q*.4;al=a*(.92-.3*q);}
else if(Tp<5.5){float n=rd(p*1.5+s*19.+vec2(0.,-t*.35)),m=rd(p*4.2-s*11.+t*.25);float a=smoothstep(.95,.15,r+(n*.7+m*.35-.45)*1.05)*smoothstep(1.,.7,r)*smoothstep(0.,.08,k)*pow(1.-k,1.3);float lu=.5+.6*n+.35*p.y;float br=smoothstep(.6,.78,m)*pow(1.-k,3.)*x;o=(c*lu+vec3(3.,.9,.18)*br)*a;al=a*.92;}
else if(Tp<6.5){float n=rd(vec2(g*4.+s*9.,s*3.)),m=rd(vec2(g*17.+s*5.,r*2.-k));float R=.84+(n-.5)*.16;float a=smoothstep(.035+.03*n,0.,abs(r-R))*(.35+.9*m)+smoothstep(R-.24,R,r)*step(r,R)*pow(m,3.)*.42;a*=pow(1.-k,2.2)*smoothstep(.25,.6,n+m*.5);o=c*a*.8+vec3(1.)*smoothstep(.014,0.,abs(r-R))*pow(1.-k,4.)*.35;al=a*.15;}
else if(Tp<7.5){float q=floor(t*26.),e=(rd(vec2(y*5.+s*9.,q))-.5)*.75+(rd(vec2(y*17.+s*3.,q+5.))-.5)*.28;e*=smoothstep(0.,.14,y)*smoothstep(1.,.88,y);float d=abs(p.x-e),f=1.-k;float a=smoothstep(.05,0.,d)*2.6+smoothstep(.5,0.,d)*smoothstep(.5,0.,d)*.42;float e2=e+max(0.,y-.45)*(s-.5)*2.6;a+=smoothstep(.03,0.,abs(p.x-e2+(rd(vec2(y*13.,q+9.))-.5)*.2*step(.45,y)))*step(.45,y)*1.1;a*=f*(.6+.4*h2(vec2(q,s)));o=c*a+vec3(1.)*smoothstep(.028,0.,d)*2.4*f;al=0.;}
else if(Tp<8.5){float vi=smoothstep(0.,.1,k)*pow(1.-k,1.4),w=mix(.7,.2,k),d=abs(p.x)/w,n=rd(vec2(p.x*9.+s*9.,y*3.+t*7.)),m=rd(vec2(p.x*24.,y*1.4+t*11.));float a=smoothstep(1.,.1,d)*(.35+.8*n*n+.5*pow(m,3.))*smoothstep(1.,.35,y)*vi;o=c*a*1.5+vec3(1.)*smoothstep(.3,0.,d)*vi*smoothstep(1.,.2,y)*1.4;al=0.;}
else if(Tp<9.5){float z=log(r+.03),n=rd(vec2(g*2.+z*3.2-t*7.+s*9.,z*2.3+t*2.)),m=rd(vec2(g*5.-z*5.+t*9.,z*3.));float vi=smoothstep(0.,.25,k)*smoothstep(1.,.8,k);float a=pow(max(0.,1.-r),2.)*(.35+1.5*n*m*2.);float q=smoothstep(.3+.07*sin(t*31.+s*9.),.05,r);o=(c*a*2.2+vec3(1.)*q*1.1)*vi;al=0.;}
else{float z=log(r+.04),n=rd(vec2(g*3.+z*4.5+t*6.+s*7.,z*2.6+t*3.4)),m=rd(vec2(g*9.55+z*9.+t*11.,z*2.+t*4.));float vi=smoothstep(0.,.2,k)*smoothstep(1.,.75,k);float a=smoothstep(.56,.9,n*.75+m*.4)*smoothstep(1.,.55,r)*smoothstep(.06,.25,r)*vi;o=c*a*1.7;al=a*x;}
float A=C.a;o*=A;al*=A;if(max(max(o.r,o.g),o.b)+al<.006)discard;gl_FragColor=vec4(o,clamp(al,0.,1.));${FIM}}`;

/** Todos os efeitos de uma cena, com número certo de peças feitas à partida: nada se cria durante a luta. */
export class Arcano {
  constructor(cena) { this.cena = cena; this.em = []; this.treme = Array.from({ length: 4 }, () => ({ t: 0, d: 1, x: 0, y: 0, z: 0, r: 1, k: 0 })); this.#quadros(); this.#fitas(); this.#gumes(); this.#paredes(); this.#cristais(); }

  // ---------- Quadros ----------
  #quadros() {
    const g = new T.InstancedBufferGeometry(), b = new T.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); this.qa = {}; for (const n of ['iP', 'iS', 'iD', 'iC', 'iK']) g.setAttribute(n, (this.qa[n] = new T.InstancedBufferAttribute(new Float32Array(NQ * 4), 4).setUsage(T.DynamicDrawUsage)));
    this.l = []; this.livres = Array.from({ length: NQ }, () => ({})); g.instanceCount = 0; this.qg = g; const m = (this.qm = new T.Mesh(g, new T.ShaderMaterial({ ...PRE, uniforms: { t: this.cena.u.t, ruT: RUT }, fragmentShader: FRAG, vertexShader: `attribute vec4 iP,iS,iD,iC,iK;varying vec2 v;varying vec4 K,C;varying float Tp;
      void main(){v=uv2();K=iK;C=iC;Tp=iS.w;vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec2 q=position.xy;float c=cos(iP.w),s=sin(iP.w);
      if(iS.z>1.5){vec3 n=normalize(iD.xyz);X=normalize(abs(n.y)>.98?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),n));Y=cross(n,X);}else if(iS.z>.5){Y=normalize(iD.xyz);X=normalize(cross(Y,cameraPosition-iP.xyz)+vec3(1e-4));if(abs(Tp-1.)>.5)q.y+=.5;c=1.;s=0.;}
      vec2 e=vec2(q.x*c-q.y*s,q.x*s+q.y*c);if(iS.z>.5&&iS.z<1.5)e=q;vec3 w=iP.xyz+X*e.x*iS.x+Y*e.y*iS.y;if(abs(Tp-2.)<.5)w.y-=q.y*q.y*iK.x*iK.x*iS.y*.75;vec4 V=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*V;if(iS.z>1.5&&iD.y>.7){V.z=min(-.2,V.z+min(.9,iS.x*.09));vec4 B=projectionMatrix*V;gl_Position.z=B.z/B.w*gl_Position.w;}}`.replace('uv2()', 'position.xy+.5') }))); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; this.cena.s.add(m);
  }
  /** Põe um quadro. `g0` é o tamanho com que nasce, `x` afina cada desenho, `segue` leva-o atrás de um ponto, `at` atrasa-o. */
  q(tipo, p, o = {}) {
    if (o.at > 0) { const { at, ...r } = o; this.depois(at, () => this.q(tipo, p, r)); return null; } let e = this.livres.pop(); if (!e) e = this.l.shift(); const w = o.w ?? 1, d = o.dir ?? [0, 1, 0];
    e.T = Q[tipo]; e.m = o.modo ?? MODO[e.T]; e.x = p.x; e.y = p.y; e.z = p.z; e.w = w; e.h = o.h ?? w; e.dx = d[0]; e.dy = d[1]; e.dz = d[2]; e.c = o.cor ?? [2, 1.6, 1]; e.a = o.a ?? 1; e.d = o.dur ?? DUR[e.T]; e.t = 0; e.g0 = o.g0 ?? 0.35; e.e = o.x ?? 0; e.s = Math.random(); e.r = o.r ?? 0; e.vr = o.vr ?? 0; e.vy = o.vy ?? 0; e.v = o.v ?? null; e.segue = o.segue ?? null; if (e.m === 2 && d[1] > 0.99 && w > 1.2) this.#assenta(e); this.l.push(e); return e;
  }
  /** O que se desenha no chão deita-se pela encosta, para o relevo não o cortar ao meio. */
  #assenta(e) {
    const A = this.cena.sol?.alt; if (!A) return; const S = this.cena.sol, y = S.alt(e.x, e.z); if (Math.abs(e.y - y) > 0.7) return; const r = e.w * 0.36, k = 0.45, a = S.alt(e.x + r, e.z), b = S.alt(e.x - r, e.z), c = S.alt(e.x, e.z + r), d = S.alt(e.x, e.z - r);
    const sx = Math.max(-k, Math.min(k, (a - b) / (2 * r))), sz = Math.max(-k, Math.min(k, (c - d) / (2 * r))); e.dx = -sx; e.dz = -sz; e.y += Math.max(0, Math.min(0.35, (a + b + c + d) / 4 - y));
  }
  /** Marca uma camada para daqui a `t` segundos. */
  depois(t, f) { this.em.push({ t, f }); }

  // ---------- Fitas: o rasto de tudo o que voa ----------
  #fitas() {
    const n = NF * PF * 2, g = new T.BufferGeometry(), ix = []; for (const [k, s] of [['position', 3], ['v', 2], ['c', 4]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * s), s).setUsage(T.DynamicDrawUsage)); for (let f = 0; f < NF; f++) for (let i = 0; i < PF - 1; i++) { const a = (f * PF + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); this.fg = g; this.f = Array.from({ length: NF }, () => ({ on: false, h: [], t: 0 }));
    const m = (this.fm = new T.Mesh(g, new T.ShaderMaterial({ ...PRE, uniforms: { t: this.cena.u.t, ruT: RUT }, vertexShader: 'attribute vec2 v;attribute vec4 c;varying vec2 u;varying vec4 C;void main(){u=v;C=c;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;varying vec4 C;uniform float t;${RUIDO_T}void main(){float a=u.x,y=u.y,b=1.-a;float n=rd(vec2(a*5.-t*5.,y*1.8+C.a*9.)),m=rd(vec2(a*13.-t*9.,y*4.));float s1=abs(y-sin(a*11.-t*17.)*.62*b),s2=abs(y+sin(a*8.-t*13.+1.7)*.5*b);float w=1.-abs(y);float co=smoothstep(.62,0.,abs(y)+b*.5)*a;float fi=(smoothstep(.13,0.,s1)+smoothstep(.09,0.,s2)*.7)*a;float bo=w*w*smoothstep(b*.9,b*.9+.35,n*.7+m*.45)*a;vec3 o=C.rgb*(bo*.9+fi*1.1)+vec3(1.)*co*co*2.2;float al=bo*.28;if(max(max(o.r,o.g),o.b)<.01)discard;gl_FragColor=vec4(o,al);${FIM}}` }))); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; this.cena.s.add(m);
  }
  /** Começa uma fita. Quem a tem na mão chama `leva` a cada passo e `larga` no fim. */
  fita(cor, w = 0.2, dura = 0.32) { const f = this.f.find((q) => !q.on && q.h.length === 0); if (!f) return null; f.on = true; f.cor = cor; f.w = w; f.dura = dura; f.s = Math.random(); f.vida = 9; return f; }
  leva(f, x, y, z) { if (!f?.on) return; const h = f.h[0]; f.vida = 0.3; if (h && Math.hypot(h.x - x, h.y - y, h.z - z) < 0.05) return; if (f.h.length >= PF) f.h.pop(); f.h.unshift({ x, y, z, t: f.dura }); }
  larga(f) { if (f) f.on = false; }

  // ---------- Gumes: o ar cortado ----------
  #gumes() {
    const n = NG * SG * 2, g = new T.BufferGeometry(), ix = []; for (const [k, s] of [['position', 3], ['v', 3], ['c', 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * s), s).setUsage(T.DynamicDrawUsage)); for (let f = 0; f < NG; f++) for (let i = 0; i < SG - 1; i++) { const a = (f * SG + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); this.gg = g; this.gu = Array.from({ length: NG }, () => ({ h: [], de: null }));
    const m = (this.gm = new T.Mesh(g, new T.ShaderMaterial({ ...PRE, uniforms: { t: this.cena.u.t, ruT: RUT }, vertexShader: 'attribute vec3 v,c;varying vec3 u,C;void main(){u=v;C=c;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 u,C;uniform float t;${RUIDO_T}void main(){float a=u.x,e=u.y,S=u.z;float n=rd(vec2(e*(S<1.5?9.:6.),a*1.6+S*7.)),m=rd(vec2(e*52.,a*3.)),q=rd(vec2(e*6.+3.,a*9.));float fr=smoothstep(1.,.96,a),pt=smoothstep(1.,.975,e);float ro=smoothstep(1.-a-.12,1.-a+.3,n*.55+q*.3+e*.22);float bo=smoothstep(.28,.98,e)*pow(a,1.6)*ro*pt*fr;bo*=.18+.82*smoothstep(.4,.72,rd(vec2(e*24.,a*.9+S*7.)));float fio=smoothstep(.9,.975,e)*pt*a*a*fr;vec3 o;float al;
      if(S<2.5){float cr=smoothstep(.3,1.,e)*bo;o=C*(bo*(.14+.3*n)+cr*(.3+.45*m*n+.1))+mix(C,vec3(1.),.6)*fio*1.9+C*smoothstep(.8,.98,a)*fr*smoothstep(.35,.95,e)*pt*.6;al=bo*(.16+.22*n);}
      else if(S<4.5){float z=smoothstep(.5,.75,q*.6+n*.5);o=C*bo*(.22+.8*z)+C*fio*1.9+vec3(3.,1.1,.3)*step(.86,m)*bo*a*1.2;al=bo*(.55+.3*z);}
      else{float f=rd(vec2(e*4.-t*3.,a*5.+t*6.));float z=smoothstep(1.05-a,1.35-a,f+.4*e);o=C*z*a*1.4+vec3(2.6,2.,1.1)*smoothstep(.6,1.,z*a)*e;al=z*a*.25;}
      if(max(max(o.r,o.g),o.b)+al<.01)discard;gl_FragColor=vec4(o,al);${FIM}}` }))); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; this.cena.s.add(m);
  }
  /** `i` 0 é da Sentinela; os outros emprestam-se às bestas por `dono`. `b` e `p` são a base e a ponta do ferro no mundo. */
  corta(i, dt, b, p, viva, cor, estilo = 0, dura = 0.2) { const G = this.gu[i], H = G.h; G.cor = cor ?? G.cor; G.s = estilo; G.dura = dura; for (const h of H) h.t -= dt; while (H.length && (H.at(-1).t <= 0 || H.length >= 20)) H.pop(); if (viva) H.unshift({ bx: b.x, by: b.y, bz: b.z, px: p.x, py: p.y, pz: p.z, t: dura }); }
  /** Um instante do golpe de uma besta. Apaga-se sozinho. */
  fere(dono, b, p, cor, estilo) { const i = this.gumeDe(dono); if (i > 0) this.corta(i, 0, b, p, true, cor, estilo, 0.22); }
  gumeDe(dono) { let i = this.gu.findIndex((g, n) => n && g.de === dono); if (i < 0) i = this.gu.findIndex((g, n) => n && !g.h.length); if (i > 0) this.gu[i].de = dono; return i; }

  // ---------- Paredes de choque ----------
  #paredes() {
    const g = new T.CylinderGeometry(1, 1, 1, 56, 5, true).translate(0, 0.5, 0); this.pa = Array.from({ length: 6 }, () => { const u = { t: this.cena.u.t, ruT: RUT, k: { value: 0 }, c: { value: new T.Vector4() }, s: { value: 0 } }, m = new T.Mesh(g, new T.ShaderMaterial({ ...PRE, uniforms: u, vertexShader: `uniform float k,s;varying vec2 v;varying float b;void main(){v=uv;vec3 p=position;float y=p.y;p.xz*=1.+y*.1-(1.-y)*0.;p.y=y*(.72+.28*sin(uv.x*75.4+s*9.)*sin(uv.x*31.4+s*5.))-.06;vec4 q=modelViewMatrix*vec4(p,1.);b=abs(normalize(normalMatrix*vec3(position.x,0.,position.z)).z);gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying vec2 v;varying float b;uniform float t,k,s;uniform vec4 c;${RUIDO_T}void main(){float y=v.y,n=rd(vec2(v.x*42.,y*1.7-k*3.5+s*9.)),m=rd(vec2(v.x*110.,y*4.-k*7.));float e=n*.7+m*.4;float f=e+.36-y*1.05-k*.62;float a=smoothstep(0.,.2,f)*smoothstep(0.,.03,y+.02);float q=smoothstep(.16,.5,f)*(1.-k);vec3 o=c.rgb*a*(.35+.55*m)*(1.-k*.55)+c.rgb*q*.8+vec3(1.)*q*q*.5*(1.-c.a);float al=a*(.25+.6*c.a)*(1.-k);o*=(1.-k*k)*.55;gl_FragColor=vec4(o,al);if(al+o.r+o.g+o.b<.01)discard;${FIM}}` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 7; this.cena.s.add(m); return { m, u, t: 0, d: 1, r: 1, h: 1 }; });
  }
  /** Parede que se abre pelo chão. `terra` de 0 (luz) a 1 (pó que tapa). */
  parede(p, r, h, cor, dur = 0.5, terra = 0) { const e = this.pa.find((q) => q.t <= 0) ?? this.pa[0]; e.t = e.d = dur; e.r = r; e.h = h; e.u.c.value.set(cor[0], cor[1], cor[2], terra); e.u.s.value = Math.random(); e.u.k.value = 0; e.m.position.set(p.x, p.y ?? 0, p.z); e.m.scale.set(0.2, 0.2, 0.2); e.m.visible = true; return e; }

  // ---------- Cristais ----------
  #cristais() {
    const g = new T.ConeGeometry(0.2, 1, 6, 1).translate(0, 0.5, 0).toNonIndexed(); g.computeVertexNormals(); const m = (this.cm = new T.InstancedMesh(g, new T.ShaderMaterial({ uniforms: { t: this.cena.u.t }, transparent: true, vertexShader: 'varying vec3 n,e;varying float y;void main(){y=position.y;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);e=-p.xyz;n=normalMatrix*mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec3 n,e;varying float y;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));float l=.35+.65*max(0.,dot(normalize(n),normalize(vec3(.3,.8,.5))));vec3 c=mix(vec3(.05,.13,.2),vec3(.42,.72,.95),l*l*(.35+.65*y))+vec3(.4,.75,1.15)*pow(f,2.4)*.75+vec3(.4,.75,1.1)*pow(y,5.)*.4;gl_FragColor=vec4(c,.62+.38*f);${FIM}}` }), NC)); m.frustumCulled = false; m.renderOrder = 6; m.count = 0; m.visible = false; this.cena.s.add(m); this.cr = []; this.O = new T.Object3D(); this.cA = new T.Vector3(0, 1, 0);
  }
  /** Um cristal que rompe do chão inclinado para `inc` (x,z), dura e estilhaça. */
  cristal(p, h, inc = [0, 0], dur = 1.4, at = 0) { if (this.cr.length >= NC) this.cr.shift(); this.cr.push({ x: p.x, y: p.y, z: p.z, h, e: h * sorte(0.75, 1.15), ix: inc[0], iz: inc[1], g: sorte(0, 6.28), t: -at, d: dur, saiu: false }); }

  /** O ar treme à volta de um ponto: a lente lê esta lista e dobra a imagem. */
  abana(p, r = 3, k = 1, dur = 0.4) { this.cena.campo?.empurra(p, r * 1.15, k * 1.05); let e = this.treme[0]; for (const q of this.treme) if (q.t < e.t) e = q; e.t = e.d = dur; e.x = p.x; e.y = p.y; e.z = p.z; e.r = r; e.k = k; }

  // ---------- Frases feitas: vários desenhos num só gesto ----------
  /** Ferro em carne: clarão, talho a atravessar o corpo e o jorro do lado de lá. */
  golpe(p, d, { cor = [1.9, 1.7, 1.4], sangue = [0.2, 0.012, 0.01], forca = 1, lado = 1, tapa = 1 } = {}) {
    const x = d[0], z = d[1], a = 0.55 + Math.random() * 0.5, i = [z * lado * Math.cos(a), Math.sin(a) * (Math.random() < 0.3 ? -1 : 1), -x * lado * Math.cos(a)], o = { x: p.x - x * 0.15, y: p.y, z: p.z - z * 0.15 };
    this.q('clarao', o, { w: 1.5 * forca, cor, dur: 0.16 + forca * 0.04, g0: 0.6 }); this.q('talho', o, { w: 0.5 * forca, h: 2.7 * forca, dir: i, cor, x: 0.18, dur: 0.24 }); for (let n = 0; n < (forca > 1.2 ? 3 : 2); n++) this.q('jorro', p, { w: sorte(0.9, 1.4) * forca, h: sorte(1.2, 2) * forca, dir: [x + i[0] * (n ? 0.7 : -0.25), sorte(0.15, 0.75), z + i[2] * (n ? 0.7 : -0.25)], cor: sangue, x: tapa, dur: sorte(0.4, 0.62) }); if (forca > 1.2) { this.q('anel', o, { w: 2.6 * forca, dir: [x, 0.15, z], cor, dur: 0.32 }); this.abana(o, 2.2 * forca, 0.8, 0.28); }
  }
  /** Rebentamento de um elemento, com chamas, fumo e o ar a tremer. */
  rebenta(p, r, cor, tipo = 'fogo') {
    this.q('clarao', p, { w: r * 2.4, cor, dur: 0.24, g0: 0.5 }); this.abana(p, r * 1.6, 1.1, 0.42);
    if (tipo === 'fogo') { const n = r > 2 ? 8 : 5; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + sorte(-0.3, 0.3), b = sorte(0.5, 1.6); this.q('chama', { x: p.x, y: p.y - 0.1, z: p.z }, { w: r * sorte(0.5, 0.75), h: r * sorte(0.9, 1.5), dir: [Math.cos(a), b, Math.sin(a)], cor, dur: sorte(0.34, 0.6), g0: 0.3 }); } for (let i = 0; i < 4; i++) this.q('nuvem', { x: p.x + sorte(-0.4, 0.4) * r, y: p.y + 0.2, z: p.z + sorte(-0.4, 0.4) * r }, { w: r * sorte(0.9, 1.5), cor: [0.06, 0.045, 0.04], x: 1, dur: sorte(0.9, 1.5), vy: 1.2, vr: sorte(-0.6, 0.6), g0: 0.4, at: 0.05 + i * 0.03 }); }
    else if (tipo === 'gelo') { for (let i = 0; i < 5; i++) { const a = i * 1.256 + Math.random(); this.q('jorro', p, { w: r * 0.8, h: r * sorte(0.9, 1.4), dir: [Math.cos(a), sorte(0.2, 0.9), Math.sin(a)], cor: [0.75, 1.15, 1.5], x: 0.5, dur: 0.5 }); } for (let i = 0; i < 2; i++) this.q('nuvem', p, { w: r * 1.7, cor: [0.42, 0.55, 0.66], a: 0.5, dur: 1.2, g0: 0.5, vr: sorte(-0.4, 0.4) }); }
    else { this.q('anel', p, { w: r * 2.3, dir: [sorte(-0.4, 0.4), 1, sorte(-0.4, 0.4)], cor, dur: 0.4 }); this.q('anel', p, { w: r * 1.8, dir: [sorte(-1, 1), 0.3, sorte(-1, 1)], cor, dur: 0.34 }); for (let i = 0; i < 4; i++) { const a = i * 1.57 + Math.random(); this.q('jorro', p, { w: r * 0.6, h: r * sorte(0.8, 1.3), dir: [Math.cos(a), sorte(-0.1, 0.9), Math.sin(a)], cor, x: 0.15, dur: 0.4 }); } }
  }
  /** Terra que salta quando algo pesado bate no chão. */
  bate(p, r, cor = [0.2, 0.17, 0.13], luz = null) {
    this.parede(p, r, r * 0.42 + 0.35, cor, 0.55, 1); if (luz) this.parede(p, r * 0.8, r * 0.3 + 0.2, luz, 0.4, 0); const n = Math.min(8, 4 + Math.round(r)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + sorte(-0.3, 0.3), q = r * 0.28; this.q('jorro', { x: p.x + Math.cos(a) * q, y: p.y - 0.05, z: p.z + Math.sin(a) * q }, { w: r * sorte(0.3, 0.5), h: r * sorte(0.45, 0.85), dir: [Math.cos(a) * 0.55, 1.1, Math.sin(a) * 0.55], cor, x: 1, dur: sorte(0.5, 0.8) }); } this.abana({ x: p.x, y: p.y + 0.4, z: p.z }, r * 1.5, 1.1, 0.4);
  }
  relampago(a, b, cor, w = 1.1) { const d = [a.x - b.x, a.y - b.y, a.z - b.z], h = Math.hypot(...d); for (let i = 0; i < 3; i++) this.q('raio', b, { w: w * (1 - i * 0.22), h, dir: d, cor, dur: 0.2 + i * 0.08, g0: 1, at: i * 0.045 }); this.q('clarao', b, { w: w * 3, cor, dur: 0.22 }); }

  passo(dt) {
    for (let i = this.em.length - 1; i >= 0; i--) { const e = this.em[i]; if ((e.t -= dt) <= 0) { this.em.splice(i, 1); e.f(); } }
    const A = this.qa, P = A.iP.array, S = A.iS.array, D = A.iD.array, C = A.iC.array, K = A.iK.array; let n = 0;
    for (let i = this.l.length - 1; i >= 0; i--) { const e = this.l[i]; e.t += dt; if (e.t >= e.d) { this.l.splice(i, 1); this.livres.push(e); continue; } if (e.segue) { const q = e.segue(e); if (q) { e.x = q.x; e.y = q.y; e.z = q.z; } } if (e.v) { e.x += e.v[0] * dt; e.y += e.v[1] * dt; e.z += e.v[2] * dt; } e.y += e.vy * dt; e.r += e.vr * dt; }
    for (const e of this.l) { const k = e.t / e.d, g = e.g0 + (1 - e.g0) * sai(Math.min(1, k * 1.6)), j = n++ * 4; P[j] = e.x; P[j + 1] = e.y; P[j + 2] = e.z; P[j + 3] = e.r; S[j] = e.w * g; S[j + 1] = e.h * g; S[j + 2] = e.m; S[j + 3] = e.T; D[j] = e.dx; D[j + 1] = e.dy; D[j + 2] = e.dz; C[j] = e.c[0]; C[j + 1] = e.c[1]; C[j + 2] = e.c[2]; C[j + 3] = e.a; K[j] = k; K[j + 1] = e.s; K[j + 2] = e.e; }
    this.qg.instanceCount = n; this.qm.visible = n > 0; if (n) for (const a in A) { A[a].clearUpdateRanges(); A[a].addUpdateRange(0, n * 4); A[a].needsUpdate = true; }
    for (const e of this.pa) if (e.t > 0) { e.t -= dt; const k = 1 - Math.max(0, e.t) / e.d, r = Math.max(0.15, e.r * (1 - (1 - k) ** 2.4)); e.u.k.value = k; e.m.scale.set(r, e.h * Math.min(1, 0.35 + k * 3) * (1 - k * 0.35), r); if (e.t <= 0) e.m.visible = false; }
    for (const e of this.treme) if (e.t > 0) e.t -= dt; this.#cresce(dt); this.#desfia(dt); this.#afia(dt);
  }
  #cresce(dt) {
    const m = this.cm; if (!this.cr.length) { m.visible = false; return; } let n = 0; for (let i = this.cr.length - 1; i >= 0; i--) { const e = this.cr[i]; e.t += dt; if (e.t >= e.d) { this.cr.splice(i, 1); this.cena.efe.solta(e.x + e.ix * e.h * 0.4, e.y + e.h * 0.45, e.z + e.iz * e.h * 0.4, 5, [0.6, 1, 1.4], { f: 3, tam: 0.11, forma: 3, g: 12, vida: 0.6 }); continue; } }
    for (const e of this.cr) { if (e.t < 0) continue; if (!e.saiu) { e.saiu = true; this.cena.efe.solta(e.x, e.y + 0.1, e.z, 3, [0.7, 0.95, 1.2], { f: 2.4, tam: 0.08, forma: 3, g: 10, vida: 0.5, sobe: 2 }); } const q = Math.min(1, e.t * 9), s = q < 1 ? sai(q) * 1.12 : 1 + 0.12 * Math.exp(-(e.t - 0.11) * 16), O = this.O; O.position.set(e.x, e.y - 0.12, e.z); O.quaternion.setFromUnitVectors(this.cA, VEM.set(e.ix, 1, e.iz).normalize()); O.rotateY(e.g); O.scale.set(e.e * (0.7 + 0.3 * s), e.h * s, e.e * (0.7 + 0.3 * s)); O.updateMatrix(); m.setMatrixAt(n++, O.matrix); } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true;
  }
  #desfia(dt) {
    let vivo = false; const g = this.fg, P = g.attributes.position.array, Vv = g.attributes.v.array, C = g.attributes.c.array, cam = this.cena.u.olho.value; this.f.forEach((f, i) => {
      const H = f.h, o = i * PF * 2; if (!f.on && !H.length) { if (f.suja) { P.fill(0, o * 3, (o + PF * 2) * 3); f.suja = false; vivo = true; } return; } if (f.on && (f.vida -= dt) < 0) f.on = false; for (const h of H) h.t -= dt; while (H.length && H.at(-1).t <= 0) H.pop(); vivo = true; f.suja = true; const n = H.length;
      for (let k = 0; k < PF; k++) { const h = H[Math.min(k, n - 1)], a = H[Math.min(Math.max(0, k - 1), n - 1)], b = H[Math.min(k + 1, n - 1)], q = (o + k * 2) * 3; if (!h || n < 2) { P.fill(0, q, q + 6); continue; } const X = a.x - b.x, Y = a.y - b.y, Z = a.z - b.z, x = cam.x - h.x, y = cam.y - h.y, z = cam.z - h.z; let lx = Y * z - Z * y, ly = Z * x - X * z, lz = X * y - Y * x; const L = Math.hypot(lx, ly, lz) || 1, fr = k >= n ? 0 : Math.max(0, h.t / f.dura), w = (f.w * (0.45 + 0.55 * fr)) / L; lx *= w; ly *= w; lz *= w; P[q] = h.x + lx; P[q + 1] = h.y + ly; P[q + 2] = h.z + lz; P[q + 3] = h.x - lx; P[q + 4] = h.y - ly; P[q + 5] = h.z - lz; const v = (o + k * 2) * 2; Vv[v] = Vv[v + 2] = fr; Vv[v + 1] = -1; Vv[v + 3] = 1; const c = (o + k * 2) * 4; for (let e = 0; e < 8; e += 4) { C[c + e] = f.cor[0]; C[c + e + 1] = f.cor[1]; C[c + e + 2] = f.cor[2]; C[c + e + 3] = f.s; } }
    }); this.fm.visible = vivo; if (vivo) for (const k of ['position', 'v', 'c']) g.attributes[k].needsUpdate = true;
  }
  /** Uma curva suave passa por todas as poses guardadas, para o arco nunca parecer dobrado. */
  #afia(dt) {
    let vivo = false; const g = this.gg, P = g.attributes.position.array, Vv = g.attributes.v.array, C = g.attributes.c.array, cr = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
    this.gu.forEach((G, i) => { if (i) { for (const h of G.h) h.t -= dt; while (G.h.length && G.h.at(-1).t <= 0) G.h.pop(); }
      const H = G.h, o = i * SG * 2, n = H.length; if (n < 2) { if (G.suja) { P.fill(0, o * 3, (o + SG * 2) * 3); G.suja = false; vivo = true; } return; } vivo = true; G.suja = true;
      for (let j = 0; j < SG; j++) { const s = (j / (SG - 1)) * (n - 1), k = Math.min(n - 2, s | 0), u = s - k, a = H[Math.max(0, k - 1)], b = H[k], c = H[k + 1], d = H[Math.min(n - 1, k + 2)], q = (o + j * 2) * 3; P[q] = cr(a.bx, b.bx, c.bx, d.bx, u); P[q + 1] = cr(a.by, b.by, c.by, d.by, u); P[q + 2] = cr(a.bz, b.bz, c.bz, d.bz, u); P[q + 3] = cr(a.px, b.px, c.px, d.px, u); P[q + 4] = cr(a.py, b.py, c.py, d.py, u); P[q + 5] = cr(a.pz, b.pz, c.pz, d.pz, u); const fr = prende((b.t + (c.t - b.t) * u) / G.dura, 0, 1) * (1 - (j / SG) * 0.6); Vv[q] = Vv[q + 3] = fr; Vv[q + 1] = 0; Vv[q + 4] = 1; Vv[q + 2] = Vv[q + 5] = G.s; for (let e = 0; e < 6; e += 3) { C[q + e] = G.cor[0]; C[q + e + 1] = G.cor[1]; C[q + e + 2] = G.cor[2]; } }
    }); this.gm.visible = vivo; if (vivo) for (const k of ['position', 'v', 'c']) g.attributes[k].needsUpdate = true;
  }
  limpa() { this.em = []; for (const e of this.l) this.livres.push(e); this.l = []; this.cr = []; for (const f of this.f) { f.on = false; f.h = []; } for (const g of this.gu) g.h = []; for (const e of this.pa) { e.t = 0; e.m.visible = false; } for (const e of this.treme) e.t = 0; }
  get malhas() { return [this.qm, this.fm, this.gm, this.cm, ...this.pa.map((e) => e.m)]; }
}
