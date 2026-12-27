// entities-zonas.js — o chão que faz mal: fogo que fica, gelo que escorrega, pólen que adormece, veneno e teia. Cada mancha tem desenho e regra.
import * as T from 'three';
import { longe, sorte } from './core.js';
import { alt } from './core-mapa.js';
import { RUIDO } from './world-oficina.js';
import { CORES } from './entities-magia.js';

const TIPO = { fogo: 0, gelo: 1, polen: 2, veneno: 3, teia: 4 }, SOLTA = { fogo: [CORES.fogo, 26, 3], gelo: [CORES.gelo, 5, 0.6], polen: [[1.5, 0.75, 1.7], 16, 0.7], veneno: [CORES.veneno, 12, 1], teia: [[0.9, 0.9, 1], 0, 0] };
export class Zonas {
  constructor(jogo) {
    this.j = jogo; this.l = []; const g = new T.PlaneGeometry(2, 2, 8, 8).rotateX(-Math.PI / 2), fs = `varying vec2 v;uniform float tipo,k,t,sem;${RUIDO}
      void main(){vec2 p=v*2.-1.;float r=length(p),a=atan(p.y,p.x),n=rd(p*3.+sem),m=rd(p*7.-sem+vec2(t*.6,-t*.9)),b=smoothstep(1.,.72,r+(n-.5)*.5)*k;vec4 c;
      if(tipo<.5){float f=smoothstep(.35,.9,m+(1.-r)*.45);c=vec4(mix(vec3(.05,.02,.01),mix(vec3(1.15,.22,.03),vec3(1.75,.85,.2),f*f),f),b*(.55+.45*f));}
      else if(tipo<1.5){float e=abs(sin(a*5.+n*4.)*.5+rd(p*9.+sem)-.7);c=vec4(mix(vec3(.55,.8,.95),vec3(1.1,1.25,1.3),smoothstep(.09,.0,e)),b*(.5+.35*smoothstep(.1,.0,e)));}
      else if(tipo<2.5){c=vec4(mix(vec3(.5,.22,.55),vec3(1.1,.6,1.2),m),b*(.18+.4*m));}
      else if(tipo<3.5){float q=smoothstep(.62,.7,rd(p*6.+vec2(0.,t*.35)+sem));c=vec4(mix(vec3(.12,.3,.05),vec3(.7,1.5,.3),q),b*.75);}
      else{float s=min(abs(fract(a*1.2732*1.)-.5)*r*1.6,abs(fract(r*5.+.12*cos(a*8.))-.5)*.5);c=vec4(vec3(.82,.84,.9),smoothstep(.045,.0,s)*b*.9+b*.12);}
      if(c.a<.02)discard;gl_FragColor=c;
      #include <colorspace_fragment>
      }`; this.g0 = g; this.m = Array.from({ length: 18 }, () => { const u = { tipo: { value: 0 }, k: { value: 0 }, sem: { value: sorte(0, 40) }, t: jogo.cena.u.t }, m = new T.Mesh(g.clone(), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: fs })); m.visible = false; m.renderOrder = 6; m.frustumCulled = false; jogo.cena.s.add(m); return { m, u, livre: true }; });
  }
  limpa() { for (const z of this.l) this.#larga(z); this.l = []; }
  #larga(z) { z.d.m.visible = false; z.d.livre = true; }
  /** Nova mancha. Perto de outra igual, só a renova. `amiga` não fere quem joga. */
  poe(tipo, p, r, t, o = {}) {
    const ig = this.l.find((z) => z.tipo === tipo && !!z.amiga === !!o.amiga && longe(z, p) < r * 0.55 && z.r >= r * 0.9); if (ig) { ig.t = Math.max(ig.t, t); return ig; } if (tipo === 'gelo') for (const z of this.l) if (z.tipo === 'fogo' && longe(z, p) < r + z.r * 0.5) z.t = 0.2;
    let d = this.m.find((q) => q.livre); if (!d) { const v = this.l.shift(); d = v.d; } d.livre = false; const y0 = p.y ?? alt(p.x, p.z), P = d.m.geometry.attributes.position, O = this.g0.attributes.position; for (let i = 0; i < P.count; i++) { const x = O.getX(i) * r, z = O.getZ(i) * r, h = alt(p.x + x, p.z + z); P.setXYZ(i, x, Math.abs(h - y0) < 1.6 ? h - y0 + 0.05 : 0.05, z); } P.needsUpdate = true; d.m.position.set(p.x, y0, p.z); d.m.visible = true; d.u.tipo.value = TIPO[tipo]; d.u.k.value = 0; d.u.sem.value = sorte(0, 40); const z = { tipo, x: p.x, y: y0, z: p.z, r, t, t0: t, d, q: 0, ...o }; this.l.push(z); if (tipo === 'fogo' || tipo === 'gelo') this.j.cena.campo?.marca({ x: p.x, y: y0, z: p.z }, r, tipo, t + 5); return z;
  }
  /** O pólen pega fogo de uma vez: rebenta e passa às manchas vizinhas. */
  acende(p, r = 1) { for (const z of this.l) if (z.tipo === 'polen' && z.t > 0.15 && !z.pavio && longe(z, p) < z.r + r) z.pavio = 0.12 + longe(z, p) * 0.03; }
  passo(dt) {
    const j = this.j, h = j.heroi, B = j.bestas, efe = j.cena.efe;
    for (let i = this.l.length - 1; i >= 0; i--) {
      const z = this.l[i]; z.t -= dt; z.q += dt; if (z.tipo === 'fogo') this.acende(z, z.r * 0.6);
      if (z.pavio && (z.pavio -= dt) <= 0) { z.t = 0; j.diz('explode', { p: z, pequena: true }); efe.onda(z, z.r * 1.3, CORES.fogo, 0.45); for (const b of B.vivas) if (longe(b.p, z) < z.r + b.c.raio) { B.fere(b, 2.4, z, 7, 'fogo'); if (b.hp > 0) B.pega(b, 'fogo', 1); } if (longe(h.p, z) < z.r && Math.abs(h.p.y - z.y) < 2) h.sofre(14, z, 8, { chao: true, efe: 'fogo' }); this.poe('fogo', z, z.r * 0.7, 3); }
      if (z.t <= 0) { this.#larga(z); const k = this.l.indexOf(z); if (k >= 0) this.l.splice(k, 1); continue; } z.d.u.k.value = Math.min(1, z.q * 4, z.t * 1.5); const [c, n, s] = SOLTA[z.tipo]; if (longe(z, h.p) < 40 && Math.random() < dt * n * Math.min(2, z.r / 2)) { const a = sorte(0, 6.28), q = Math.sqrt(Math.random()) * z.r * 0.8; efe.solta(z.x + Math.cos(a) * q, z.y + 0.15 + (z.tipo === 'polen' ? sorte(0, 1.4) : 0), z.z + Math.sin(a) * q, 1, c, { f: 0.5, tam: z.tipo === 'fogo' ? 0.26 : 0.09, vida: z.tipo === 'polen' ? 1.8 : 0.7, sobe: s, g: 0, a: 0.8, forma: z.tipo === 'fogo' ? 2 : 0 }); }
      const dentro = (p) => longe(z, p) < z.r * 0.85 && Math.abs(p.y - z.y) < 1.3; if (!z.amiga && h.hp > 0 && !h.sela && dentro(h.p)) { if (z.tipo === 'fogo' && !h.noAr && h.imune <= 0) h.arde = Math.max(h.arde, 1.1); else if (z.tipo === 'gelo' && !h.noAr) h.desliza = 0.25; else if (z.tipo === 'polen') h.sono = Math.min(1.05, h.sono + dt * 0.42); else if (z.tipo === 'veneno' && !h.noAr) h.veneno = Math.max(h.veneno, 1.6); else if (z.tipo === 'teia' && !h.noAr) h.teia = Math.max(h.teia, 0.4); }
      if (z.amiga || z.tipo === 'fogo') { z.b = (z.b ?? 0) - dt; if (z.b <= 0) { z.b = 0.5; for (const b of B.vivas) if (b.c.toque !== z.tipo && b !== z.dono && dentro(b.p)) { if (z.tipo === 'fogo') B.pega(b, 'fogo', z.amiga ? 0.5 : 0.16); else if (z.tipo === 'gelo') B.pega(b, 'gelo', 0.4); } } }
    }
  }
}
