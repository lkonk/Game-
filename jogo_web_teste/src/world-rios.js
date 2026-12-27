// world-rios.js — a água dos rios e as pontes que os passam. O traçado e o leito estão em core-rios.js; aqui só o que se vê.
import * as T from 'three';
import { MAPA, regiao, semente, terreno } from './core-mapa.js';
import { RIOS, PONTES } from './core-rios.js';
import { RUIDO_T } from './world-oficina.js';
import { Kit } from './world-longe.js';
import { hera } from './world-casas.js';

const PI = Math.PI;
/** Cor da água por terra: turva no paul, leitosa no gelo, funda na floresta. */
const COR = { geada: [0.1, 0.2, 0.24], neve: [0.1, 0.2, 0.24], ossario: [0.05, 0.13, 0.11], penedia: [0.12, 0.06, 0.03], olhos: [0.1, 0.05, 0.04], azul: [0.02, 0.07, 0.09], breu: [0.03, 0.045, 0.025], roxo: [0.05, 0.05, 0.1], sorvedouro: [0.03, 0.05, 0.08] }, AGUAS = [0.035, 0.07, 0.062];

/** Fitas de água: troços de ~200 m, para só se desenhar o que está à vista. `aF` leva através, ao longo, declive e meia largura. */
export function ergueRios(cena) {
  const base = `varying vec3 w;varying vec4 f;varying vec3 cr;varying vec2 dir;uniform vec3 alto,baixo,nev,olho,sol,luzc;uniform float t,astro,veu,ini,chu;uniform highp sampler2D altT;${RUIDO_T}
      float fundo(vec2 p){vec2 q=(p-vec2(${MAPA.x0}.,${MAPA.z0}.))/${MAPA.passo}.;ivec2 i=ivec2(floor(q));vec2 r=fract(q);float a=texelFetch(altT,i&511,0).r,b=texelFetch(altT,(i+ivec2(1,0))&511,0).r,c=texelFetch(altT,(i+ivec2(0,1))&511,0).r,d=texelFetch(altT,(i+1)&511,0).r;return mix(mix(a,b,r.x),mix(c,d,r.x),r.y);}
      vec3 longe(vec3 c,float D,vec3 v,out float ne){float ve=max(0.,D-ini)*veu;ne=1.-exp(-ve*ve);return mix(c,nev+luzc*astro*pow(max(dot(-v,normalize(sol)),0.),5.)*.28,ne);}`;
  const vs = 'attribute vec4 aF;attribute vec3 aC;attribute vec2 aD;varying vec3 w;varying vec4 f;varying vec3 cr;varying vec2 dir;void main(){w=position;f=aF;cr=aC;dir=aD;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
  const agua = new T.ShaderMaterial({ uniforms: cena.u, transparent: true, depthWrite: false, vertexShader: vs, fragmentShader: `${base}
      float on(vec2 q,float v){return rd(vec2(q.x*1.1,q.y*.42-t*v*.42))+.5*rd(vec2(q.x*2.7+3.,q.y*1.05-t*v*1.05))+.25*rd(vec2(q.x*6.3,q.y*3.1-t*v*3.1));}
      void main(){vec3 v=normalize(olho-w);float D=length(olho-w),pr=w.y-fundo(w.xz),S=smoothstep(.035,.3,f.z),vel=.9+f.z*9.;vec2 q=vec2(f.x*f.w,f.y);
      float e=.16,a=on(q,vel),b=on(q+vec2(e,0.),vel),c0=on(q+vec2(0.,e),vel),k=mix(.42,.9,S)*smoothstep(150.,8.,D)+.04;vec2 g=vec2(a-b,a-c0)*k;vec3 n=normalize(vec3(g.x*dir.y+g.y*dir.x,1.,-g.x*dir.x+g.y*dir.y));
      float fr=.03+.97*pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 ce=mix(mix(baixo,alto,pow(smoothstep(0.,.6,r.y),.6)),nev,smoothstep(.12,.0,r.y)*.7);
      float luz=.25+.9*dot(luzc,vec3(.33));vec3 leito=mix(vec3(.11,.095,.06),vec3(.05,.055,.04),rd(w.xz*1.7));vec3 fu=mix(leito*(.35+luz*.8),cr*(.45+luz),smoothstep(.05,1.,pr));fu+=alto*.07*smoothstep(.3,1.2,pr);vec3 c=mix(fu,ce*.9,fr*.86);
      float br=max(dot(r,normalize(sol)),0.);c+=min(luzc*astro*(pow(br,70.)*.22+pow(br,420.)*1.6),vec3(.75));
      float fio=rd(vec2(q.x*2.1,q.y*.35-t*vel*.35))*.6+rd(vec2(q.x*5.2,q.y*.9-t*vel*.9))*.4,mar=smoothstep(.34,.02,pr+(rd(q*vec2(1.6,1.3)-vec2(0.,t*.5))-.5)*.32);
      float es=clamp(S*.82*smoothstep(.6-.2*S,.84-.08*S,fio+.12*(rd(q*vec2(3.1,1.4)-vec2(0.,t*vel*1.4))-.5))+mar*.42*smoothstep(.35,.75,fio)+smoothstep(.03,.12,f.z)*.5*smoothstep(.6,.75,fio),0.,1.);
      c=mix(c,mix(cr*3.2+.1,vec3(.58,.64,.64),.35+.65*es)*luz*(.55+.5*fio),es*.84);float A=clamp(smoothstep(-.01,.5,pr)*.8+fr*.5+es*.6,0.,.98)*smoothstep(-.05,.03,pr),ne;c=longe(c,D,v,ne);gl_FragColor=vec4(c,max(A,ne*step(0.,pr)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const lava = new T.ShaderMaterial({ uniforms: cena.u, vertexShader: vs, fragmentShader: `${base}
      void main(){vec3 v=normalize(olho-w);float D=length(olho-w);vec2 q=vec2(f.x*f.w,f.y-t*.35);q+=(vec2(rd(q*.5),rd(q*.5+7.))-.5)*1.6;float a=rd(q*.55),b=rd(q*1.7+3.),c0=rd(q*4.6),cr0=smoothstep(.42,.6,a*.55+b*.3+c0*.15+abs(f.x)*.13),fe=1.-smoothstep(.0,.09,abs(b-.5));vec3 c=mix(mix(vec3(2.4,.62,.06),vec3(1.5,.22,.02),c0),vec3(.035,.022,.02)*(1.+c0),cr0)+vec3(1.7,.32,.03)*fe*cr0*.5;c*=.86+.14*sin(t*1.3+q.y*.6);float ne;c=longe(c,D,v,ne);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const G = new T.Group(); cena.s.add(G); cena.rios = G;
  for (const r of RIOS) {
    // Pontos a ~6,5 m por Catmull-Rom, para as curvas não quebrarem.
    const P = r.pts, q = [], c = (i) => P[Math.max(0, Math.min(P.length - 1, i))]; for (let i = 0; i < P.length - 1; i++) { const [a, b, d, e] = [c(i - 1), c(i), c(i + 1), c(i + 2)]; for (const t of [0, 0.5]) { const f = (j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t ** 3); q.push([f(0), f(1), b[2] + (d[2] - b[2]) * t, b[3] + (d[3] - b[3]) * t]); } } q.push(P.at(-1));
    let L = 0; const N = 32, X = 8; for (let s = 0; s < q.length - 1; s += N) {
      const m = Math.min(q.length - 1, s + N) - s + 1, pos = [], F = [], C = [], Dd = [], I = []; let l = L; for (let i = 0; i < m; i++) {
        const o = q[s + i], a = q[Math.max(0, s + i - 1)], b = q[Math.min(q.length - 1, s + i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1, W = o[3] + 1.4, dc = Math.max(0, a[2] - b[2]) / d, cor = COR[regiao(o[0], o[1])] ?? AGUAS; if (i) l += Math.hypot(o[0] - q[s + i - 1][0], o[1] - q[s + i - 1][1]);
        for (let j = 0; j <= X; j++) { const u = (j / X) * 2 - 1; pos.push(o[0] - (dz / d) * u * W, o[2], o[1] + (dx / d) * u * W); F.push(u, l, dc, W); C.push(...cor); Dd.push(dx / d, dz / d); if (i && j) { const v = i * (X + 1) + j; I.push(v - X - 2, v - X - 1, v - 1, v - X - 1, v, v - 1); } }
      } L = l; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aF', new T.Float32BufferAttribute(F, 4)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aD', new T.Float32BufferAttribute(Dd, 2)); g.setIndex(I); g.computeBoundingSphere(); const M = new T.Mesh(g, r.tipo === 'lava' ? lava : agua); M.renderOrder = -1; M.matrixAutoUpdate = false; M.userData.tipo = r.tipo; G.add(M);
    }
  }
}
/** Só os troços ao alcance da vista. */
export function vigiaRios(G, x, z, longe = 950) { for (const m of G.children) { const s = m.geometry.boundingSphere; m.visible = Math.hypot(s.center.x - x, s.center.z - z) < longe + s.radius; } }

const PEDRAS = { ossario: 0xa8906c, penedia: 0x9a6248, olhos: 0x7a5a50, brasa: 0x4e4544, geada: 0x9aa4ac, neve: 0x9aa4ac, arcos: 0xa8a18c, papoila: 0xa09478 }, DE_PAU = new Set(['azul', 'breu', 'paul', 'roxo', 'outono', 'bruma', 'laminas', 'lua']);
/** Pontes: tabuleiro, guardas e, por baixo, arcos de pedra sobre pegões ou estacas de madeira, conforme a terra. */
export function erguePontes(cena) {
  const C = cena.cidade; for (const p of PONTES) {
    const v = p.v, a = v[0], b = v.at(-1), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]), re = regiao(x, z), chao = v.map((q) => terreno(q[0], q[1])), alta = Math.max(...v.map((q, i) => q[2] - chao[i])), pau = DE_PAU.has(re) && alta < 9; p.tipo = pau ? 'madeira' : 'pedra';
    C.obra((o) => { o.chao = null;
      const k = new Kit(C, o, { x, y: 0, z, n: p.n }), r = semente(p.n * 71 + 5), c = PEDRAS[re] ?? 0x8e887a, pad = re === 'neve' || re === 'geada' ? 13 : 16, W = p.l;
      for (let i = 1; i < v.length; i++) {
        const [ax, az, ay] = v[i - 1], [bx, bz, by] = v[i], l = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), rx = -Math.atan2(by - ay, l), my = (ay + by) / 2; o.em((ax + bx) / 2, my, (az + bz) / 2, ry);
        if (pau) {
          const n = Math.round(l / 0.42); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n - 0.5; o.bloco(W * 2 + 0.3 + r() * 0.3, 0.11, 0.37, (r() - 0.5) * 0.14, t * (by - ay) - 0.05, t * l, r() < 0.2 ? 0x57422e : 0x6e533a, 4, 0, (r() - 0.5) * 0.05); }
          for (const s of [-1, 1]) { o.bloco(0.26, 0.34, l + 0.3, s * (W - 0.4), -0.28, 0, 0x4a3624, 4, rx); o.bloco(0.12, 0.12, l + 0.1, s * (W + 0.12), 0.98, 0, 0x5b4330, 4, rx); o.bloco(0.1, 0.1, l + 0.1, s * (W + 0.12), 0.52, 0, 0x5b4330, 4, rx); }
        } else { o.bloco(W * 2 + 0.7, 0.5, l + 0.35, 0, -0.26, 0, c, pad, rx); for (const s of [-1, 1]) { o.bloco(0.42, 0.82, l + 0.2, s * (W + 0.15), 0.4, 0, c, pad, rx); o.bloco(0.56, 0.16, l + 0.25, s * (W + 0.15), 0.86, 0, 0xa49c84, pad, rx); } }
      }
      // Apoios: um em cada dois pontos nos vãos curtos, mais espaçados quando a ponte é alta.
      const e = pau ? 1 : alta > 14 ? 3 : 2, S = [0]; for (let i = e; i < v.length - 1 - (e >> 1); i += e) S.push(i); S.push(v.length - 1);
      S.forEach((i, n) => { const q = v[i], u = v[Math.max(0, i - 1)], w = v[Math.min(v.length - 1, i + 1)], ry = Math.atan2(w[0] - u[0], w[1] - u[1]), y0 = Math.min(chao[i], q[2] - 1) - 1.4, H = q[2] - y0; o.em(q[0], q[2], q[1], ry);
        if (pau) { for (const s of [-1, 1]) { o.tubo(0.16, 0.2, H + 1.15, s * (W + 0.12), (1.15 - H) / 2, 0, 0x4a3624, 4, 7); o.tubo(0.21, 0.21, 0.1, s * (W + 0.12), 1.18, 0, 0x33261a, 4, 7); } o.bloco(W * 2 + 0.5, 0.26, 0.26, 0, -0.5, 0, 0x4a3624, 4); if (H > 3) o.bloco(W * 2.1, 0.16, 0.16, 0, -H * 0.4, 0.16, 0x4a3624, 4, 0, 0, 0.5); }
        else { const t = alta > 14 ? 2.6 : 1.7; o.bloco(W * 2 + 0.4, H, t, 0, -H / 2 - 0.3, 0, c, pad); if (alta > 14) { o.bloco(W * 2 + 1.6, H * 0.5, t + 1, 0, -H * 0.75, 0, c, pad); o.bloco(W * 2 + 1, 0.5, t + 0.6, 0, -H * 0.5, 0, 0xa49c84, pad); } if (n && n < S.length - 1) for (const s of [-1, 1]) o.bloco(1.25, Math.min(H, 3.4), 1.25, s * (W + 0.3), -H + Math.min(H, 3.4) / 2, 0, c, pad, 0, PI / 4); for (const s of [-1, 1]) { o.bloco(0.8, 1.35, 0.8, s * (W + 0.15), 0.6, 0, c, pad); o.bloco(0.98, 0.2, 0.98, s * (W + 0.15), 1.34, 0, 0xa49c84, pad); if ((n === 0 || n === S.length - 1) && s === 1) { o.tubo(0.05, 0.07, 1.6, s * (W + 0.15), 2.2, 0, 0x34383a, 11, 6); o.bloco(0.3, 0.4, 0.3, s * (W + 0.15), 3, 0, 0xffffff, 5); } } if (pad === 16 && r() < 0.6 && !PEDRAS[re]) hera(o, (r() < 0.5 ? -1 : 1) * (W + 0.42), -0.6, 0, 1.4, Math.min(3, H * 0.6), PI / 2); }
        if (!pau && n) { const j = S[n - 1], g = v[j], cx = q[0] - g[0], cz = q[1] - g[1], l = Math.hypot(cx, cz), t = alta > 14 ? 2.6 : 1.7, V = l - t, yy = Math.min(q[2], g[2]), fundo = yy - Math.min(...chao.slice(j, i + 1)); if (V > 1.5) { const sobe = Math.min(V / 2, Math.max(0.35, fundo - 0.75)), mm = Math.max(6, Math.round(V / 0.9)); o.em((q[0] + g[0]) / 2, (q[2] + g[2]) / 2, (q[1] + g[1]) / 2, Math.atan2(cx, cz)); for (let h = 0; h < mm; h++) { const uu = ((h + 0.5) / mm) * 2 - 1, ya = -0.95 - sobe + sobe * Math.sqrt(1 - uu * uu); o.bloco(W * 2 + 0.36, -0.4 - ya, V / mm + 0.03, 0, (-0.4 + ya) / 2, (uu * V) / 2, h % 2 ? c : 0x9b9480, pad); } } } });
    }, x, z, L / 2 + 6, 420);
  }
}
