// world-rastos.js — o que a luta deixa no chão: fendas com brasa, queimado, geada, sangue, raízes e crateras, moldados ao terreno.
import * as T from 'three';
import { RUIDO } from './world-oficina.js';

const N = 7, TIPOS = { fenda: 0, queimado: 1, geada: 2, sangue: 3, runa: 4, limo: 5 };
/** Um conjunto fixo de panos com 7 × 7 pontos. Cada um cola-se ao chão quando aparece e nunca mais se mexe. */
export class Rastos {
  constructor(cena, n = 26) {
    this.cena = cena; this.i = 0; const ix = []; for (let a = 0; a < N - 1; a++) for (let b = 0; b < N - 1; b++) { const q = a * N + b; ix.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); } const uv = new Float32Array(N * N * 2); for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) uv.set([(b / (N - 1)) * 2 - 1, (a / (N - 1)) * 2 - 1], (a * N + b) * 2);
    const fs = `varying vec2 v;uniform vec4 o;uniform vec3 cor;uniform float t;${RUIDO}
      float gretas(vec2 p){float m=9.;vec2 c=floor(p),f=fract(p);float a=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+vec2(h2(c+g),h2(c+g+7.3))-f;float d=dot(r,r);if(d<a){m=a;a=d;}else if(d<m)m=d;}return sqrt(m)-sqrt(a);}
      void main(){float r=length(v),k=o.x,q=o.y,s=o.w,a=atan(v.y,v.x);if(r>1.)discard;vec2 p=v*3.+s*13.;float n=rd(p*1.3),m=rd(p*4.1+3.);float borda=smoothstep(1.,.45,r+(n-.5)*.55);vec3 c=vec3(0.);float al=0.;
      if(o.z<.5){float raio=abs(sin(a*3.5+n*5.+s*9.))*.35;float g=gretas(p*1.5);float f=smoothstep(.11+.08*(1.-r),.015,g)*smoothstep(1.,.2,r+raio);c=mix(vec3(.018,.014,.012),cor*2.6,f*q*q*(.7+.3*sin(t*5.+n*20.)));al=max(f*.95,borda*.32*smoothstep(.7,.1,r));}
      else if(o.z<1.5){float e=smoothstep(.62,.7,m)*q;c=mix(vec3(.016,.012,.01),vec3(3.,.75,.12)*(.6+.4*sin(t*7.+m*30.)),e);al=borda*(.78+.2*m);}
      else if(o.z<2.5){float g=gretas(p*2.2);c=mix(vec3(.07,.12,.18),vec3(.34,.52,.68),smoothstep(.1,.0,g)*.8+m*.12);al=borda*(.4+.4*m);}
      else if(o.z<3.5){float b=smoothstep(.52,.6,n*.75+(1.-r)*.55+.04);c=cor*(.55+.5*m);al=b*.86;}
      else if(o.z<4.5){float an=smoothstep(.035,.0,abs(r-.93))+smoothstep(.02,.0,abs(r-.8))+smoothstep(.03,.0,abs(r-.42));float se=floor((a+3.1416)/6.2832*12.+t*.12),lo=fract((a+3.1416)/6.2832*12.+t*.12);float gx=floor((lo-.24)/.52*4.),gy=floor((r-.822)/.086*5.);float gl=step(.46,h2(vec2(se*7.+min(gx,3.-gx),gy+floor(s*50.))))*step(.822,r)*step(r,.908)*step(.24,lo)*step(lo,.76);float es=smoothstep(.03,.0,abs(sin(a*3.+t*.3)*.42-r+.3))*step(r,.8);c=cor*(.62+.16*sin(t*3.))*(.75+.5*n);al=clamp(an*.8+gl*.85+es*.5,0.,1.)*q*(.7+.5*m);}
      else{float g=rd(p*2.+t*.1);c=mix(cor*.35,cor,smoothstep(.45,.7,g));al=borda*(.5+.4*g);}
      gl_FragColor=vec4(c,al*k);if(gl_FragColor.a<.012)discard;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`;
    this.l = Array.from({ length: n }, () => { const g = new T.BufferGeometry(), u = { o: { value: new T.Vector4() }, cor: { value: new T.Vector3() }, t: cena.u.t }; g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * N * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix); const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: fs })); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; cena.s.add(m); return { m, u, t: 0, d: 1 }; });
  }
  /** Marca o chão. `cor` pinta a brasa das fendas, o sangue ou a runa. */
  poe(p, r, tipo = 'fenda', dur = 14, cor = [2.2, 0.8, 0.2]) {
    const K = this.cena.campo; K?.marca(p, r, tipo, dur); if (r > 1.4 && (tipo === 'fenda' || (tipo === 'queimado' && r > 2.4))) K?.estilhaca(p, r, Math.min(20, r * 3.2), Math.min(1.35, 0.7 + r * 0.09));
    const e = this.l[(this.i = (this.i + 1) % this.l.length)], P = e.m.geometry.attributes.position, sol = this.cena.sol, y0 = (p.y ?? 0) + 0.6, g = Math.random() * 6.28, s = Math.sin(g), c = Math.cos(g), q = { x: 0, y: y0, z: 0 };
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const u = (b / (N - 1)) * 2 - 1, w = (a / (N - 1)) * 2 - 1; q.x = p.x + (u * c - w * s) * r; q.z = p.z + (u * s + w * c) * r; let y = sol.chao(q); if (Math.abs(y - (p.y ?? 0)) > 0.9) y = p.y ?? 0; P.setXYZ(a * N + b, q.x, y + 0.035, q.z); }
    P.needsUpdate = true; e.t = e.d = dur; e.u.o.value.set(0, 1, TIPOS[tipo], Math.random()); e.u.cor.value.set(...cor); e.m.visible = true; return e;
  }
  passo(dt) { for (const e of this.l) { if (e.t <= 0) continue; e.t -= dt; const o = e.u.o.value, f = e.d - e.t; o.x = Math.min(1, f * 7, e.t * 0.5); o.y = Math.max(0, 1 - f / Math.min(4.5, e.d)); if (o.z === 4) o.y = 1; if (e.t <= 0) e.m.visible = false; } }
  limpa() { for (const e of this.l) { e.t = 0; e.m.visible = false; } }
}
