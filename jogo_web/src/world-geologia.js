// world-geologia.js — o kitbash da terra: falésias, esporões, arcos, lajes e pedregulhos meio enterrados, e a pedra em camadas que eles partilham com o chão.
// Regra de pivô, para um dia trocar cada peça por um .glb: origem ao centro da base e ao nível do terreno, +y para cima, +z para o lado de fora da encosta, 1 unidade = 1 metro. O que está abaixo de y = 0 fica enterrado.
import * as T from 'three';
import { pinta as crua, molda, cose, comAr, RUIDO_T, RUT, TEMPO } from './world-oficina.js';
import { MAPA, LUGARES, ESTRADAS, alt, aEstrada, semente, ruido, naCidade, sitio, PASSOS, noMiolo } from './core-mapa.js';
import { VIAS, longeEm } from './core-longe.js';
import { recantoEm, RECANTOS } from './core-recantos.js';

/** Pedra em camadas, igual no chão e nas peças: bancadas quase horizontais que ondulam, com juntas escuras, lascas finas e veios claros. Devolve cor e, em `q`, a altura para o relevo fino. */
export const ESTRATOS = `float triN(vec3 p,vec3 a,float k){return mix(rd(p.xy*k)*a.z+rd(p.zy*k+3.)*a.x,rd(p.xz*k),smoothstep(.45,.8,a.y));}
vec3 estratos(vec3 p,vec3 n,float ds,out float q){vec3 a=abs(n)+.02;float f1=smoothstep(170.,60.,ds),f2=smoothstep(60.,18.,ds),on=rd(p.xz*.021)*8.+rd(p.xz*.075)*2.2;a.xz/=a.x+a.z;
float y=p.y*.55+on,b1=rd(vec2(y*.42,3.7)),b2=mix(.5,rd(vec2(y*1.5,9.))*.65+(rd(vec2(p.x*.31,p.y*.8))*a.z+rd(vec2(p.z*.31+7.,p.y*.8))*a.x)*.35,f1),b3=mix(.5,rd(vec2(p.x*.9,p.y*2.6+on*3.))*a.z+rd(vec2(p.z*.9+5.,p.y*2.6+on*3.))*a.x,f2),
gr=mix(.5,(rd(p.xy*3.7)*a.z+rd(p.zy*3.7+3.)*a.x)*(1.-a.y*.6)+rd(p.xz*3.7)*a.y*.6,f2),ju=smoothstep(.13,.03,abs(rd(vec2(y*.95,21.))-.5))*f1*.5,fe=smoothstep(.06,.0,abs(rd(vec2(p.x*.36+on,p.y*.1))*a.z+rd(vec2(p.z*.36+on,p.y*.1+5.))*a.x-.5))*f1*smoothstep(.4,.7,rd(p.xz*.07+p.y*.05))*.6;
q=b2*.6+b3*.4-ju*.5-fe*.3;vec3 c=mix(vec3(.078,.072,.066),vec3(.15,.14,.124),b1*.5+b2*.5);c=mix(c,vec3(.178,.152,.116),smoothstep(.58,.8,b1)*.6);c*=(.62+.5*b3+.3*gr)*(1.-.62*ju)*(1.-.55*fe);
float f3=smoothstep(30.,8.,ds);if(f3>.01){float f4=smoothstep(13.,4.,ds),f5=smoothstep(6.,2.,ds),g1=triN(p,a,1.7),g2=mix(.5,triN(p+g1*.12,a,5.3),f4),g3=mix(.5,triN(p,a,15.),f5),li=smoothstep(.58,.8,triN(p,a,.9))*smoothstep(.4,.7,g1);q+=((g1-.5)*.4+(g2-.5)*.22)*f3;c*=mix(1.,.62+.34*g1+.28*g2+.16*g3,f3);c=mix(c,vec3(.15,.16,.12),li*.3*f3);}return c;}`;

/** Pinta e alisa: faces vizinhas partilham a luz, e só fica aresta viva onde a pedra parte mesmo (mais de 37 graus). */
function pinta(g, c) {
  g = crua(g, c); const p = g.attributes.position.array, N = g.attributes.normal.array, n = p.length / 3, casas = new Map(), out = new Float32Array(n * 3), peso = new Float32Array(n);
  for (let i = 0; i < n; i += 3) { const a = i * 3, ux = p[a + 3] - p[a], uy = p[a + 4] - p[a + 1], uz = p[a + 5] - p[a + 2], vx = p[a + 6] - p[a], vy = p[a + 7] - p[a + 1], vz = p[a + 8] - p[a + 2]; peso[i] = peso[i + 1] = peso[i + 2] = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) + 1e-6; }
  for (let i = 0; i < n; i++) { const k = `${Math.round(p[i * 3] * 400)},${Math.round(p[i * 3 + 1] * 400)},${Math.round(p[i * 3 + 2] * 400)}`, q = casas.get(k); if (q) q.push(i); else casas.set(k, [i]); }
  for (const l of casas.values()) for (const i of l) { const x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2]; let a = 0, b = 0, d = 0; for (const j of l) { const u = N[j * 3], v = N[j * 3 + 1], w = N[j * 3 + 2]; if (u * x + v * y + w * z < 0.8) continue; a += u * peso[j]; b += v * peso[j]; d += w * peso[j]; } const L = Math.hypot(a, b, d) || 1; out[i * 3] = a / L; out[i * 3 + 1] = b / L; out[i * 3 + 2] = d / L; }
  N.set(out); return g;
}
/** Perfil das bancadas: quanto a pedra avança a esta altura. Cada camada tem o seu recuo e uma junta funda por cima. */
const bancada = (y, h, s) => { const v = y / 1.25 + ruido(h * 0.22 + s, 2.2) * 1.5, q = Math.floor(v), f = v - q; return (ruido(q * 7.31 + s, h * 0.1) - 0.5) * 1.2 + (ruido(h * 0.55 + q * 3.7, s + q) - 0.5) * 0.7 - 0.5 * Math.max(0, f - 0.72) / 0.28 - 0.22 * Math.max(0, 0.16 - f) / 0.16; };
/** Fuste de rocha: um tronco de secção partida (planos ao acaso, com quinas vivas), cortado em bancadas que avançam e recuam. É sempre um volume fechado: nunca mostra o avesso nem uma aba no ar. `fundo` é o que fica enterrado. */
function fuste(id, leve, w, h, d, topo, incl, fundo) {
  const r = semente(id * 977 + 13), s = r() * 90, L = 6, pl = Array.from({ length: L }, (_, i) => [((i + r() * 0.75) / L) * Math.PI * 2, 0.76 + r() * 0.24]), nB = Math.max(3, Math.round((h + fundo) / 1.7)), alturas = [0]; for (let i = 0; i < nB; i++) alturas.push(alturas[i] + 0.55 + r() * 0.9); const tot = alturas[nB];
  const cam = Array.from({ length: nB + 1 }, () => [(r() - 0.5) * 0.17, (r() - 0.5) * 0.15, 0.84 + r() * 0.26, (r() - 0.5) * 0.3]), m = leve ? nB : nB * 2, g = new T.CylinderGeometry(1, 1, 1, leve ? 7 : 12, m, false);
  return molda(g, (v) => {
    const k0 = Math.round((v.y + 0.5) * m), fim = k0 === m, q = leve ? Math.min(nB - 1, k0) : Math.min(nB - 1, k0 >> 1), junta = !leve && k0 & 1, a = Math.atan2(v.z, v.x), c = Math.hypot(v.x, v.z), base = fim ? alturas[nB] : alturas[q] + (junta ? (alturas[q + 1] - alturas[q]) * 0.84 : 0), t = base / tot, y0 = t * (h + fundo) - fundo, [ox, oz, k, ex] = cam[q];
    let R = 9; for (const [e, D] of pl) { const x = Math.cos(a - e - ex); if (x > 0.12) R = Math.min(R, D / x); } const pe = Math.max(0, 0.45 - t) * 0.5; R = Math.min(R, 1.22) * (k + pe) * (1 - (1 - topo) * t ** 1.4) * (junta ? 1.03 : 0.96) * (0.93 + 0.15 * ruido(a * 2.2 + s, y0 * 0.7)); if (fim && c > 0.5) R *= 0.82;
    const ond = (Math.cos(a + s) * 0.22 + (ruido(a * 1.4 + s, q * 3.1) - 0.5) * 0.5) * Math.min(1, w / 4) * c;
    v.set((Math.cos(a) * R * c + ox) * w * 0.5 + y0 * incl * 0.5, y0 + (k0 ? ond : 0) + (fim && c < 0.5 ? 0.25 : 0), (Math.sin(a) * R * c + oz) * d * 0.5);
  });
}
const PEDRA = 0xb8b4aa, TERRA = 0x9a9184;
/** Penedo arredondado com faces partidas. */
const penedo = (r, fim, sx, sy, sz) => { const s = r() * 9, cortes = Array.from({ length: fim ? 2 : 5 }, () => new T.Vector4(r() - 0.5, r() * 0.7 - 0.1, r() - 0.5, 0)).map((v) => { const n = Math.hypot(v.x, v.y, v.z); return v.set(v.x / n, v.y / n, v.z / n, 0.62 + r() * 0.2); }); return molda(new T.IcosahedronGeometry(1, fim ? 1 : 3), (v) => { v.multiplyScalar(0.8 + 0.34 * ruido(v.x * 1.7 + s, v.z * 1.7 + v.y * 1.3)); for (const c of cortes) { const d = v.x * c.x + v.y * c.y + v.z * c.z - c.w; if (d > 0) { v.x -= c.x * d * 0.9; v.y -= c.y * d * 0.9; v.z -= c.z * d * 0.9; } } if (!fim) v.multiplyScalar(1 + (ruido(v.x * 5 + s, v.y * 5 + v.z * 4) - 0.5) * 0.07); v.x *= sx; v.y *= sy; v.z *= sz; }); };

/** Peças do kitbash: `(sorteio, versão leve) => geometria`, todas com o mesmo pivô. */
export const PECAS = {
  /** Falésia de ~11 × 7 m: contrafortes encostados uns aos outros, os de trás mais altos, a morrer na encosta, com pedras caídas ao pé. */
  falesia: (r, f) => { const l = [[-0.4, 0.5, 4.6, 5.2, 4.4], [-3.6, -0.2, 3.9, 4.1, 4.2], [3.3, 0, 4.2, 4.6, 4.4], [1.3, -1.9, 5.2, 7, 4.6], [-2.4, -2.1, 4.6, 6.1, 4.4], [5.6, -1, 2.8, 2.8, 3.4], [-5.8, -1.2, 2.6, 2.5, 3.2]].map(([x, z, w, h, d], i) => { const q = semente(i + 71); return pinta(fuste(i, f, w, h, d, 0.88, 0, 4).rotateX(-0.12 - q() * 0.08).rotateY((q() - 0.5) * 0.5).translate(x, 0, z), PEDRA); }); if (!f) for (let i = 0; i < 5; i++) l.push(pinta(penedo(r, true, 0.4 + r() * 0.6, 0.35 + r() * 0.35, 0.45 + r() * 0.4).rotateY(r() * 6).translate((r() - 0.5) * 9, -0.9, 3.4 + r() * 1.4), TERRA)); return cose(l); },
  /** Esporão: um dente alto de camadas inclinadas, com três menores a segui-lo. */
  esporao: (r, f) => cose([[0, 0, 9, 3.9, 0.2], [2.4, 0.7, 5.6, 2.9, 0.27], [-2, 1, 3.4, 2.5, 0.12], [4.1, 1.6, 2.4, 2, 0.36]].slice(0, f ? 3 : 4).map(([x, z, h, w, t], i) => pinta(fuste(20 + i, f, w, h, w * 0.8, 0.36, 0.1, 2).rotateY(i * 1.3).rotateZ(-t).translate(x, 0, z), PEDRA))),
  /** Laje deitada, meio saída do chão, com a camada à vista. */
  laje: (r, f) => { const chata = (w, h, d, n) => { const s = r() * 50; return molda(new T.CylinderGeometry(1, 1.04, 1, n, f ? 1 : 3), (v) => { const a = Math.atan2(v.z, v.x), c = Math.hypot(v.x, v.z), k = 0.74 + 0.5 * ruido(Math.cos(a) * 1.8 + s, Math.sin(a) * 1.8) + (c > 0.5 ? (ruido(v.y * 5 + s, a) - 0.5) * 0.14 : 0); v.set(v.x * w * 0.5 * k, (v.y + 0.5) * h - 0.8 * (v.y < -0.4 ? 1 : 0) + (ruido(v.x * 2 + s, v.z * 2) - 0.5) * 0.16, v.z * d * 0.5 * k); }); }, l = [pinta(chata(5.6, 0.9, 4, f ? 7 : 15).rotateX(0.15).rotateZ(0.1), PEDRA)]; if (!f) l.push(pinta(chata(2.9, 0.6, 2.4, 11).rotateZ(-0.12).translate(3, 0, 1.7), TERRA)); return cose(l); },
  /** Pedregulho enterrado a um terço, com um ou dois filhos. */
  pedregulho: (r, f) => { const l = [pinta(penedo(r, f, 2.1, 1.75, 1.8).translate(0, 0.62, 0), PEDRA)]; if (!f) l.push(pinta(penedo(r, true, 0.8, 0.62, 0.7).translate(2.1, 0.12, 0.9), TERRA), pinta(penedo(r, true, 0.5, 0.42, 0.55).translate(-1.7, 0.08, 1.5), TERRA)); return cose(l); },
  /** Arco natural: vão livre de 11 m e 7 m de altura, pés a ±7,4 m. A estrada passa em z. */
  arco: (r, f) => { const s = r() * 60, n = f ? 14 : 38, m = f ? 7 : 13, g = new T.CylinderGeometry(1, 1, 1, m, n, true); molda(g, (v) => { const t = v.y + 0.5, a = (t * 1.16 - 0.08) * Math.PI, b = Math.atan2(v.z, v.x), si = Math.sin(a), gr = 2.7 - 1.35 * Math.max(0, si) + 0.9 * (ruido(t * 7 + s, 3) - 0.5), cx = Math.cos(a) * 7.7, cy = Math.sign(si) * Math.abs(si) ** 0.72 * 8.6 - 0.4, y0 = cy + Math.cos(b) * gr * si, k = gr * (0.84 + 0.4 * ruido(Math.cos(b) * 1.4 + s, Math.sin(b) * 1.4 + t * 9)) + bancada(y0, t * 8 + b, s) * 0.4; v.set(cx + Math.cos(b) * k * Math.cos(a), cy + Math.cos(b) * k * si, Math.sin(b) * k * 0.9); }); const l = [pinta(g, PEDRA)]; if (!f) for (const q of [-1, 1]) for (let i = 0; i < 4; i++) l.push(pinta(penedo(r, true, 0.6 + r() * 0.8, 0.5 + r() * 0.4, 0.7).translate(q * (10 + r() * 1.8), 0, (r() - 0.5) * 6), TERRA)); return cose(l); },
};

/** Material das peças: a pedra do chão, com a tinta, a neve e a brasa da terra em que estão. `u` são os uniformes do chão. */
export function materialDaTerra(u, X0, Z0, L) {
  const m = new T.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { ruT: RUT, tv: TEMPO, chao: u.chao, reg: u.reg }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG,vN;varying float vB;').replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 mI=modelMatrix;
      #ifdef USE_INSTANCING
      mI=mI*instanceMatrix;
      #endif
      vG=(mI*vec4(position,1.)).xyz;vN=normalize(mat3(mI)*objectNormal);vB=vG.y-mI[3].y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG,vN;varying float vB;uniform sampler2D chao,reg;${RUIDO_T}${ESTRATOS}`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 n=normalize(vN);float q,ds=length(vViewPosition),d=rd(vG.xz*2.3+vG.y),b=rd(vG.xz*.31);vec2 ur=(vG.xz-vec2(${X0}.,${Z0}.))/${L}.+.5/512.;vec4 Q=texture2D(chao,ur),W=texture2D(reg,ur);vec3 c=estratos(vG,n,ds,q)*mix(vec3(1.),Q.rgb*vec3(6.4,6.8,7.6),smoothstep(.88,.95,Q.a)*.85);
      c*=.44+.42*vColor.r;float cima=smoothstep(.52,.86,n.y+(b-.5)*.35+(d-.5)*.2);
      // Musgo e erva pousados nos degraus; perto do pé, terra que sobe e sombra de contacto.
      c=mix(c,mix(vec3(.062,.082,.028),Q.rgb*.62,Q.a*.7)*(.6+.8*d),cima*(.45+.4*b)*(1.-smoothstep(.2,.5,max(W.r,W.g))));
      if(W.r>.02){c=mix(c,vec3(.13,.14,.155)*(.7+.5*b),W.r*.7);c=mix(c,vec3(.56,.62,.7)*(.86+.2*d),smoothstep(.3,.62,W.r+(b-.5)*.4)*smoothstep(.35,.7,n.y+(d-.5)*.2));}
      if(W.g>.02)c=mix(c,vec3(.036,.031,.03)*(.7+b),smoothstep(.25,.6,W.g)*.8);
      float pe=smoothstep(1.5,-.15,vB+(b-.5)*.8);c*=1.-.52*pe;c=mix(c,vec3(.082,.067,.045)*(.7+.6*d),pe*.4);
      c*=1.-molha*.34;altF=q*2.;altK=.05*(1.-smoothstep(12.,40.,ds));totalEmissiveRadiance+=c*fogColor*.42*(1.-.5*pe);brilhaF=.045*(1.-cima);diffuseColor.rgb=c; }`); comAr(s);
  }; m.customProgramCacheKey = () => 'geologia'; return m;
}

const G = { x: 0, z: 0, inc: 0 };
/** Encosta média num raio de 3 m: para onde desce e quanto. */
const encosta = (x, z) => { const gx = (alt(x + 3, z) - alt(x - 3, z)) / 6, gz = (alt(x, z + 3) - alt(x, z - 3)) / 6; G.inc = Math.hypot(gx, gz); G.x = -gx; G.z = -gz; return G; };
/** Chão que não se pode ocupar: estradas, praças, cidades, achados e água. */
const ocupado = (x, z, r) => alt(x, z) < 0.9 || aEstrada(x, z) < r + 5 || (z < 96 && Math.abs(x) < 190) || naCidade(x, z) || sitio(x, z, 14 + r) || recantoEm(x, z) || recantoEm(x + r, z) || recantoEm(x - r, z) || recantoEm(x, z + r) || recantoEm(x, z - r) || (noMiolo(x, z) ? LUGARES.some((l) => Math.hypot(l.x - x, l.z - z) < l.r * 1.12 + r) : !!longeEm(x, z, r + 4));

/** Espalha as peças de uma parcela. `poe(tipo, x, z, escala, y, rumo, altura)` planta; `sol(x, z, meio, y0, y1)` põe a colisão. */
export function semeiaRocha(x0, z0, lado, n, poe, sol) {
  const r = semente(n * 104729 + 7), C = 10.7; for (let z = z0; z < z0 + lado; z += C) for (let x = x0; x < x0 + lado; x += C) {
    const a = x + r() * C, b = z + r() * C, q = r(), e0 = r(), g0 = r(), t0 = r(); if (a >= x0 + lado || b >= z0 + lado) continue; const g = encosta(a, b), inc = g.inc, rumo = Math.atan2(g.x, g.z), h = alt(a, b), mata = ruido(a / 72 + 60, b / 72 + 3);
    if (inc > 0.62) {
      // Encosta: pano de falésia virado para fora, enterrado na subida e mais inclinado quanto mais suave o lance.
      if (q > 0.34 + 0.5 * Math.min(1, inc - 0.62) || inc > 1.9 || ocupado(a, b, 4)) continue; const e = 0.72 + e0 * 0.55 + Math.min(0.5, (inc - 0.6) * 0.3), cs = Math.cos(rumo), sn = Math.sin(rumo), X = a - sn * 1.1, Z = b - cs * 1.1, y = alt(X, Z) - 0.5 - inc * 0.9 * e, ey = Math.min(1.3, (4.4 * inc * e + 1.6 + t0 * 0.9) / 6.6); poe('falesia', X, Z, e, y, rumo + (g0 - 0.5) * 0.2, ey);
      for (const [u, v, m, k] of [[-3.7, 0, 1.75, 4], [0, 0.4, 2.1, 4.8], [3.5, 0, 1.85, 4.3], [-2.2, -2.3, 2.1, 5.6], [1.6, -2.2, 2.2, 6.4], [5.6, -0.9, 1.15, 2.6], [-5.7, -1.1, 1.05, 2.3]]) sol(X + (cs * u + sn * v) * e, Z + (cs * v - sn * u) * e, m * e, y - 1, y + k * ey); continue;
    }
    if (inc > 0.42 || mata < 0.5) { if (q > 0.93 && inc < 0.8 && !ocupado(a, b, 3)) { const e = 0.5 + e0 * 0.8; poe('laje', a, b, e, h - 0.25 - inc * 1.1, rumo + (g0 - 0.5) * 0.8, e); } continue; }
    // Campo de pedra: pedregulhos, lajes e, de longe a longe, um esporão.
    const k = (mata - 0.5) * 1.7; if (q > k || ocupado(a, b, 4)) continue; if (t0 < 0.13 && mata > 0.62) { const e = 0.8 + e0 * 0.7; poe('esporao', a, b, e, h - 0.6, g0 * 6.28, e); sol(a, b, 1.25 * e, h - 2, h + 5 * e); } else if (t0 < 0.6) { const e = 0.35 + e0 ** 2 * 1.25; poe('pedregulho', a, b, e, h - 0.3 * e - inc, g0 * 6.28, e); if (e > 0.42) sol(a, b, 1.5 * e, h - 2, h + 1.9 * e); } else { const e = 0.5 + e0 * 0.8; poe('laje', a, b, e, h - 0.2 - inc * 1.1, g0 * 6.28, e); }
  }
}

/** Arcos de pedra por cima das estradas: poucos, longe uns dos outros e de tudo o que já existe. */
export const ARCOS = (() => {
  const l = []; for (const [vias, m] of [[ESTRADAS, 4], [VIAS, 3]]) for (const e of vias) for (let i = 14; i < e.length - 14; i += m) {
    const [x, z] = e[i], [a, b] = e[i - 2], [c, d] = e[i + 2], tx = c - a, tz = d - b, L = Math.hypot(tx, tz) || 1; if (z < 170 && Math.abs(x) < 300) continue; if (e[i][3] > 0.2 || ruido(x / 130 + 5, z / 130) < 0.52) continue; const [u, v] = e[i - 7], [p, q] = e[i + 7]; if (((x - u) * (p - x) + (z - v) * (q - z)) / (Math.hypot(x - u, z - v) * Math.hypot(p - x, q - z)) < 0.965) continue;
    if (l.some((o) => Math.hypot(o.x - x, o.z - z) < 330) || LUGARES.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 34) || longeEm(x, z, 40) || PASSOS.some((o) => Math.hypot(o.x - x, o.z - z) < 34) || sitio(x, z, 60) || RECANTOS.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 14)) continue;
    const y = alt(x, z), px = tz / L, pz = -tx / L, pes = [-1, 1].map((s) => alt(x + px * s * 7.6, z + pz * s * 7.6)); if (pes.some((h) => Math.abs(h - y) > 2.6) || y < 1) continue; l.push({ x, z, y: Math.min(y, ...pes), ry: Math.atan2(tx, tz), px, pz });
  } return l;
})();
