// world-geologia.js — o kitbash da terra: falésias, esporões, arcos, lajes e pedregulhos meio enterrados, e a pedra em camadas que eles partilham com o chão.
// Regra de pivô, para um dia trocar cada peça por um .glb: origem ao centro da base e ao nível do terreno, +y para cima, +z para o lado de fora da encosta, 1 unidade = 1 metro. O que está abaixo de y = 0 fica enterrado.
import * as T from 'three';
import { pinta as crua, funde as funde2, molda, cose, comAr, RUIDO_T, RUT, TEMPO } from './world-oficina.js';
import { MAPA, LUGARES, ESTRADAS, alt, aEstrada, semente, ruido, naCidade, sitio, PASSOS, noMiolo, zona, eBreu, regiao } from './core-mapa.js';
import { VIAS, longeEm } from './core-longe.js';
import { rioEm } from './core-rios.js';
import { trilhoEm } from './core-trilhos.js';
import { recantoEm, RECANTOS } from './core-recantos.js';
import { colegioEm } from './core-colegios.js';

/** Pedra em camadas, igual no chão e nas peças: bancadas quase horizontais que ondulam, com juntas escuras, lascas finas e veios claros. Devolve cor e, em `q`, a altura para o relevo fino. */
export const ESTRATOS = `float triN(vec3 p,vec3 a,float k){return mix(rd(p.xy*k)*a.z+rd(p.zy*k+3.)*a.x,rd(p.xz*k),smoothstep(.45,.8,a.y));}
vec3 estratos(vec3 p,vec3 n,float ds,out float q){vec3 a=abs(n)+.02;float f1=smoothstep(170.,60.,ds),f2=smoothstep(60.,18.,ds),on=rd(p.xz*.021)*8.+rd(p.xz*.075)*2.2;a.xz/=a.x+a.z;
float y=p.y*.55+on,b1=rd(vec2(y*.42,3.7)),b2=mix(.5,rd(vec2(y*1.5,9.))*.65+(rd(vec2(p.x*.31,p.y*.8))*a.z+rd(vec2(p.z*.31+7.,p.y*.8))*a.x)*.35,f1),b3=mix(.5,rd(vec2(p.x*.9,p.y*2.6+on*3.))*a.z+rd(vec2(p.z*.9+5.,p.y*2.6+on*3.))*a.x,f2),
gr=mix(.5,(rd(p.xy*3.7)*a.z+rd(p.zy*3.7+3.)*a.x)*(1.-a.y*.6)+rd(p.xz*3.7)*a.y*.6,f2),ju=smoothstep(.13,.03,abs(rd(vec2(y*.95,21.))-.5))*f1*.5,fe=smoothstep(.06,.0,abs(rd(vec2(p.x*.36+on,p.y*.1))*a.z+rd(vec2(p.z*.36+on,p.y*.1+5.))*a.x-.5))*f1*smoothstep(.4,.7,rd(p.xz*.07+p.y*.05))*.6;
float lo=smoothstep(620.,260.,ds),re=rd(vec2(p.x*.12+on*.35,p.y*.021))*a.z+rd(vec2(p.z*.12+on*.35+9.,p.y*.021))*a.x,fz=fract(y*.27+rd(p.xz*.043)*1.3),pr=(smoothstep(.0,.13,fz)*(1.-.3*fz)*smoothstep(1.,.93,fz)*1.12-.72)*smoothstep(.3,.6,rd(p.xz*.024+p.y*.013));q=b2*.6+b3*.4-ju*.5-fe*.3+pr*.5+(re-.5)*.5;vec3 c=mix(vec3(.078,.072,.066),vec3(.15,.14,.124),b1*.5+b2*.5);c=mix(c,vec3(.178,.152,.116),smoothstep(.58,.8,b1)*.6);c*=(.62+.5*b3+.3*gr)*(1.-.62*ju)*(1.-.55*fe);c*=1.+lo*(.95*(smoothstep(.22,.78,re)-.52)+.62*pr);
float f3=smoothstep(30.,8.,ds);if(f3>.01){float f4=smoothstep(13.,4.,ds),f5=smoothstep(6.,2.,ds),g1=triN(p,a,1.7),g2=mix(.5,triN(p+g1*.12,a,5.3),f4),g3=mix(.5,triN(p,a,15.),f5),li=smoothstep(.58,.8,triN(p,a,.9))*smoothstep(.4,.7,g1);q+=((g1-.5)*.4+(g2-.5)*.22)*f3;c*=mix(1.,.62+.34*g1+.28*g2+.16*g3,f3);c=mix(c,vec3(.15,.16,.12),li*.3*f3);}return c;}`;

/** O desenho de cada feitio de pedra. `bri` é luz própria (gelo, cristal) e `lim` quanto musgo leva. */
export const FEITIOS = `vec3 pedraDe(int f,vec3 p,vec3 n,float ds,vec4 R,vec3 V,vec3 ceu,out float q,inout vec3 bri,inout float lim){
vec3 a=abs(n)+.02;float g=triN(p,a,3.1),h=triN(p,a,.7),fi=1.-smoothstep(10.,45.,ds);q=g*.5;
if(f==0){vec3 c=estratos(p,n,ds,q);return mix(vec3(dot(c,vec3(.333)))*.62+.044,c,R.a)*R.rgb/vec3(.107,.102,.089);}
if(f==1){float v=rd(vec2(p.x*2.3+p.z*2.9,p.y*.16)),j=smoothstep(.05,.0,abs(rd(vec2(floor(p.x*1.1)+floor(p.z*1.1),p.y*.9))-.5));q=v*.6+g*.4-j*.4;return R.rgb*(.5+.55*v+.4*(g-.5)*fi)*(1.-.45*j)*mix(1.,1.5,smoothstep(.6,.9,n.y));}
if(f==2){float l=rd(vec2((p.y*.78+(p.x+p.z)*.36)*5.5,3.)),l2=rd(vec2((p.y*.78+(p.x+p.z)*.36)*17.,8.));q=l*.6+l2*.4*fi;bri+=R.rgb*pow(1.-max(dot(n,V),0.),4.)*.5;return R.rgb*(.45+.62*l+.35*(l2-.5)*fi)*mix(vec3(1.),vec3(1.25,.98,.8),smoothstep(.62,.8,h)*.6);}
if(f==3){float ra=smoothstep(.05,.0,abs(rd(vec2(p.x*.5+p.y*.3,p.z*.5-p.y*.6))-.5))+.6*smoothstep(.04,.0,abs(rd(vec2(p.x*1.4-p.y*.8,p.z*1.4+p.y))-.5))*fi,fr=pow(1.-max(dot(n,V),0.),3.);vec3 c=mix(vec3(.1,.24,.33),vec3(.36,.52,.6),h*.6+.4*smoothstep(-.4,.9,n.y));c=mix(c,vec3(.72,.78,.82),smoothstep(.45,.8,n.y+(g-.5)*.5));c=mix(c,vec3(.6,.72,.78),ra*.6);bri+=ceu*vec3(.35,.6,.75)*(fr*.8+.16);q=ra;return c;}
if(f==4){lim=1.;vec3 c=R.rgb*(.55+.6*h+.4*(g-.5)*fi)*mix(1.,.6,smoothstep(.55,.75,triN(p,a,1.9)));q=g;return c;}
if(f==5){float fr=pow(1.-max(dot(n,V),0.),2.),z=rd(vec2(p.y*1.7+p.x,p.z*1.7));vec3 k=R.rgb/max(max(R.r,R.g),max(R.b,.02));bri+=k*(fr*.5+.07+.22*smoothstep(.55,.9,z)*fi)*(.35+.65*smoothstep(.0,.5,ceu.b));q=0.;return k*(.13+.16*z);}
if(f==6){float es=rd(vec2(p.x*1.5+p.z*1.2,p.y*.12)),co=smoothstep(.66,.8,triN(p,a,1.25));q=g*.4-co*.7;return R.rgb*(.72+.42*h+.3*(g-.5)*fi)*(1.-.42*smoothstep(.55,.85,es)*(1.-n.y*.6))*(1.-.62*co);}
if(f==7){float po=smoothstep(.6,.74,triN(p,a,5.2))*fi;q=-po;return R.rgb*(.55+.75*h)*(1.-.6*po)*mix(vec3(1.),vec3(.45,.42,.42),smoothstep(.5,.75,triN(p,a,.42)));}
float y=p.y*1.25+rd(p.xz*.09)*3.,b1=rd(vec2(y,4.)),b2=rd(vec2(y*4.2,9.));q=b1*.6+b2*.4;return R.rgb*(.55+.7*b1+.3*(b2-.5)+.25*(g-.5)*fi)*mix(vec3(1.),vec3(1.25,1.45,1.6),smoothstep(.62,.72,b1)*.7);}`;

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
const PEDRA = 0xb8b4aa, TERRA = 0x9a9184, PI2 = Math.PI / 2, PI6 = Math.PI / 6;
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


/** Feitios de pedra: o número vai na cor da peça e o material escolhe o desenho. 0 camadas, 1 basalto, 2 ardósia, 3 gelo, 4 musgo, 5 cristal, 6 calcário, 7 escória, 8 arenito. */
const feitio = (n, f) => (r, fim) => { const g = f(r, fim), a = g.attributes.color, v = a.data.array, p = a.data.stride; for (let i = 0; i < a.count; i++) v[i * p + 2] = Math.round(n * 6553.5); return g; };
const prisma = (n, R, h, x, z, tx = 0, tz = 0, topo = 1, ry = 0) => new T.CylinderGeometry(R * topo, R, h, n, 1).rotateY(ry).translate(0, h / 2, 0).rotateX(tx).rotateZ(tz).translate(x, 0, z);
/** Lasca de ardósia: tábua de rocha de aresta partida, inclinada. */
const lasca = (r, w, h, d, inc, x, z, ry, fim) => { const s = r() * 40; return molda(new T.BoxGeometry(w, h, d, fim ? 2 : 5, fim ? 2 : 5, 1), (v) => { const t = v.y / h + 0.5, u = v.x / w; v.x *= 1 - 0.42 * t * ruido(t * 2 + s, 1.3); v.y -= t * h * (0.5 * Math.abs(u) * ruido(u * 3 + s, 7) + 0.3 * ruido(u * 6 + s, 2)); v.z *= 1 - 0.55 * t; v.z += (ruido(u * 3 + s, t * 3) - 0.5) * d * 0.5; v.y += h * 0.5 - 0.9; }).rotateX(inc).rotateY(ry).translate(x, 0, z); };
/** Agulha de calcário: fuste canelado pela chuva, às cintas, cheio de covas. */
const cana = (r, R, h, x, z, fim) => { const s = r() * 60; return molda(new T.CylinderGeometry(1, 1, 1, fim ? 8 : 18, fim ? 5 : 16), (v) => { const t = v.y + 0.5, a = Math.atan2(v.z, v.x), c = Math.hypot(v.x, v.z), k = R * (1.25 - 0.95 * t ** 1.5) * (0.78 + 0.5 * ruido(Math.cos(a) * 1.3 + s, t * h * 0.55 + Math.sin(a) * 1.3)) * (1 - 0.12 * Math.abs(Math.sin(a * 4.5 + s))) * c; v.set(Math.cos(a) * k + x + (ruido(t * 2 + s, 4) - 0.5) * R * 0.9, t * (h + 1.4) - 1.4 + (c < 0.5 && t > 0.9 ? 0.3 : 0), Math.sin(a) * k + z); }); };
/** Pilar de arenito com chapéu: camadas duras avançam, as moles recuam. */
const chapeu = (r, R, h, x, z, fim) => { const s = r() * 60; return molda(new T.CylinderGeometry(1, 1, 1, fim ? 8 : 15, fim ? 8 : 20), (v) => { const t = v.y + 0.5, a = Math.atan2(v.z, v.x), c = Math.hypot(v.x, v.z), q = Math.floor(t * 9 + s), k = R * (t > 0.84 ? 1.42 : (0.98 - 0.42 * Math.sin(Math.min(1, t * 1.15) * 2.6)) + (ruido(q * 5.3, s) - 0.5) * 0.42) * (0.84 + 0.32 * ruido(Math.cos(a) * 1.2 + s, Math.sin(a) * 1.2 + q)) * c; v.set(Math.cos(a) * k + x, t * (h + 1.2) - 1.2 + (t > 0.98 && c < 0.5 ? 0.35 : 0), Math.sin(a) * k + z); }); };
/** Bloco de gelo de faces lisas, tombado. */
const bloco = (r, w, h, d, x, z, tomba, fim) => molda(new T.IcosahedronGeometry(1, fim ? 0 : 1), (v) => { const e = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)); v.multiplyScalar(0.55 + 0.45 / e * 0.62 + (ruido(v.x * 3 + x, v.z * 3 + v.y) - 0.5) * 0.18); v.set(v.x * w, (v.y + 0.62) * h, v.z * d); }).rotateZ(tomba).rotateY(r() * 6).translate(x, -0.6, z);
Object.assign(PECAS, {
  /** Colunas de basalto: prismas de seis faces, encostados, mais altos ao meio. */
  colunas: feitio(1, (r, f) => { const l = [], R = f ? 1.05 : 0.62, n = f ? 2 : 3; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const x = (a + (b & 1) * 0.5) * R * 1.75, z = b * R * 1.53, d = Math.hypot(x, z) / (n * R * 1.7); if (d > 1.12) continue; const h = 1.2 + 6.4 * Math.max(0, 1 - d) ** 0.8 + r() * 1.5; l.push(pinta(prisma(6, R * 0.985, h + 1.5, x, z, 0, 0, 1, PI6).translate(0, -1.5, 0), PEDRA)); } return cose(l); }),
  /** Troços de coluna caídos. */
  tombadas: feitio(1, (r, f) => { const l = []; for (let i = 0; i < (f ? 3 : 6); i++) { const h = 1.1 + r() * 1.6; l.push(pinta(new T.CylinderGeometry(0.5, 0.5, h, 6).rotateZ(PI2 - 0.1 + r() * 0.3).rotateY(r() * 6).translate((r() - 0.5) * 3.4, 0.28, (r() - 0.5) * 3.2), PEDRA)); } l.push(pinta(prisma(6, 0.52, 1.6, 0.2, 0.3, 0.14, 0.2, 1).translate(0, -0.7, 0), PEDRA)); return cose(l); }),
  /** Lâminas de ardósia, todas inclinadas para o mesmo lado. */
  laminas: feitio(2, (r, f) => { const l = []; for (let i = 0; i < (f ? 4 : 8); i++) l.push(pinta(lasca(r, 1.4 + r() * 2, 2.4 + r() * 4.6, 0.34 + r() * 0.3, -0.3 - r() * 0.12, (r() - 0.5) * 3, (i - (f ? 1.5 : 3.5)) * (f ? 1.1 : 0.58), (r() - 0.5) * 0.24, f), PEDRA)); return cose(l); }),
  /** Lousas: pilha baixa de placas partidas. */
  lousas: feitio(2, (r, f) => { const l = []; for (let i = 0; i < (f ? 3 : 7); i++) l.push(pinta(lasca(r, 1.6 + r() * 1.4, 1.5 + r() * 1.1, 0.2 + r() * 0.12, -1.18 - r() * 0.26, (r() - 0.5) * 1.8, (r() - 0.3) * 1.4, (r() - 0.5) * 1.2, f).translate(0, 0.62 + i * 0.12, 0), PEDRA)); return cose(l); }),
  /** Seracs: blocos de gelo azul rachados e tombados. */
  serac: feitio(3, (r, f) => cose([[0, 0, 1.9, 4.6, 1.6, 0.16], [2.1, 0.7, 1.4, 3, 1.4, -0.3], [-2, 0.4, 1.5, 3.5, 1.3, 0.34], [0.6, 1.9, 1.2, 1.7, 1.2, 0.5], [-1.1, -1.7, 1.4, 2.5, 1.2, -0.2]].slice(0, f ? 3 : 5).map(([x, z, w, h, d, t]) => pinta(bloco(r, w, h * 0.62, d, x, z, t, f), PEDRA)))),
  /** Matacões redondos cobertos de musgo, uns por cima dos outros. */
  matacao: feitio(4, (r, f) => { const bola = (R, k) => { const s = r() * 9; return molda(new T.IcosahedronGeometry(1, f ? 1 : 4), (v) => { v.multiplyScalar(0.82 + 0.36 * ruido(v.x * 1.1 + s, v.z * 1.1 + v.y) + (f ? 0 : 0.05 * ruido(v.x * 5 + s, v.z * 5 + v.y * 4))); v.x *= R; v.y *= R * k; v.z *= R * 0.92; }); }, l = [pinta(bola(2, 0.78).translate(0, 0.75, 0), PEDRA)]; if (!f) l.push(pinta(bola(1.15, 0.8).translate(2.2, 0.4, 0.7), PEDRA), pinta(bola(0.95, 0.74).translate(-1.5, 0.3, 1.6), PEDRA), pinta(bola(0.85, 0.7).translate(0.7, 2.3, -0.2), PEDRA)); return cose(l); }),
  /** Drusa: cristais de seis faces a sair do mesmo pé. */
  drusa: feitio(5, (r, f) => { const l = [pinta(penedo(r, true, 1.3, 0.5, 1.2), TERRA)], n = f ? 5 : 11; for (let i = 0; i < n; i++) { const a = i * 2.4, k = i / n, h = (i ? 1.3 + r() * 1.5 : 4.2) * (1.2 - 0.5 * k), R = 0.17 + h * 0.075, t = i ? 0.25 + k * 0.62 : 0.06, g = funde2([new T.CylinderGeometry(R * 0.92, R, h * 0.78, 6, 1).translate(0, h * 0.39, 0), new T.ConeGeometry(R * 0.92, h * 0.24, 6).translate(0, h * 0.9, 0)]); l.push(pinta(g.rotateX(t).rotateY(a).translate(Math.sin(a) * k * 0.7, 0, Math.cos(a) * k * 0.7), PEDRA)); } return cose(l); }),
  /** Agulhas de calcário (carso). */
  agulhao: feitio(6, (r, f) => cose([[0, 0, 1.7, 8.4], [2.3, 0.6, 1.2, 5], [-2, 1, 1.05, 4], [0.7, -2.1, 1.2, 5.9]].slice(0, f ? 3 : 4).map(([x, z, R, h]) => pinta(cana(r, R, h, x, z, f), PEDRA)))),
  /** Lapiás: chão de calcário corroído em lâminas baixas. */
  lapias: feitio(6, (r, f) => { const l = []; for (let i = 0; i < (f ? 4 : 9); i++) { const a = i * 2.4, d = 0.62 * Math.sqrt(i) * 1.15; l.push(pinta(cana(r, 0.72 + r() * 0.3, 0.8 + r() * 1.1, Math.cos(a) * d, Math.sin(a) * d, true), PEDRA)); } return cose(l); }),
  /** Escória: pedra vermelha cheia de bolhas, em montes. */
  escoria: feitio(7, (r, f) => { const l = [], um = (R, x, y, z) => { const s = r() * 40; l.push(pinta(molda(new T.IcosahedronGeometry(1, f ? 1 : 3), (v) => { const b = f ? 0 : Math.max(0, ruido(v.x * 3.4 + s, v.z * 3.4 + v.y * 2.7) - 0.56) * 1.5; v.multiplyScalar(0.8 + 0.4 * ruido(v.x * 1.6 + s, v.z * 1.6 + v.y) - b); v.multiplyScalar(R); }).translate(x, y, z), PEDRA)); }; um(1.5, 0, 0.5, 0); um(1, 1.7, 0.25, 0.7); if (!f) { um(0.7, -1.4, 0.2, 1); um(0.55, 0.5, 0.15, -1.6); } return cose(l); }),
  /** Chaminés de arenito com chapéu. */
  chamine: feitio(8, (r, f) => cose([[0, 0, 1.15, 7.2], [2.5, 0.8, 0.85, 4.7], [-1.9, 1.5, 0.75, 3.4]].slice(0, f ? 2 : 3).map(([x, z, R, h]) => pinta(chapeu(r, R, h, x, z, f), PEDRA)))),
  /** Mesa baixa de arenito, às camadas. */
  mesa: feitio(8, (r, f) => cose([[0, 0, 2.5, 1.7], [2.6, 1.1, 1.4, 1]].map(([x, z, R, h]) => pinta(chapeu(r, R * 0.8, h, x, z, f), PEDRA)))),
  /** Menir liso e claro, ligeiramente curvo. */
  menir: feitio(6, (r, f) => cose([[0, 0, 0.62, 4.4], [1.8, 0.8, 0.42, 2.3]].slice(0, f ? 1 : 2).map(([x, z, R, h]) => pinta(molda(new T.CylinderGeometry(1, 1, 1, f ? 7 : 12, f ? 3 : 8), (v) => { const t = v.y + 0.5, k = R * (1.1 - 0.55 * t * t) * (0.9 + 0.2 * ruido(v.x * 1.5 + x, t * 4 + v.z)); v.set(v.x * k + x + 0.35 * t * t, t * (h + 1) - 1, v.z * k * 0.72 + z); }), PEDRA)))),
});
for (const k of ['falesia', 'esporao', 'laje', 'pedregulho', 'arco']) PECAS[k] = feitio(0, PECAS[k]);
/** Caixas de cada peça, em unidades dela: x, z, meio lado e altura. As que não estão aqui não travam. */
const CAIXAS = { colunas: [[0, 0, 1.5, 5.4], [1.9, 0, 0.9, 2.6], [-1.9, 0, 0.9, 2.6], [0, 1.9, 0.9, 2.6], [0, -1.9, 0.9, 2.6]], tombadas: [[0, 0, 1.3, 0.62]], laminas: [[0, -1.2, 1, 3.4], [0, 0, 1.1, 3.4], [0, 1.2, 1, 3.4]], lousas: [[0, 0.2, 1.1, 0.66]], serac: [[0, 0, 1.4, 3.6], [2, 0.7, 1, 2.4], [-1.9, 0.4, 1.1, 2.6]], matacao: [[0, 0, 1.55, 2.2], [2.2, 0.7, 0.8, 1.2], [-1.5, 1.6, 0.65, 0.95]], drusa: [[0, 0, 0.75, 2.6]], agulhao: [[0, 0, 1.25, 7.5], [2.3, 0.6, 0.85, 4.4], [-2, 1, 0.75, 3.4], [0.7, -2.1, 0.85, 5.2]], lapias: [[0, 0, 1.2, 0.68]], escoria: [[0, 0, 1.15, 1.6], [1.7, 0.7, 0.7, 0.9]], chamine: [[0, 0, 0.95, 6.8], [2.5, 0.8, 0.7, 4.3], [-1.9, 1.5, 0.6, 3]], mesa: [[0, 0, 1.7, 1.65], [2.6, 1.1, 0.95, 0.95]], menir: [[0.1, 0, 0.5, 4], [1.8, 0.8, 0.32, 2]], esporao: [[0, 0, 1.25, 5]], pedregulho: [[0, 0, 1.45, 1.75]], laje: [[0, 0, 1.75, 0.62]] };
/** Pedra de cada terra: o que faz as paredes, as cristas e o que fica solto; `d` é quanta há em campo aberto. */
const LITO = {
  '': { par: ['falesia'], cri: ['esporao', 'laje'], sol: ['pedregulho', 'pedregulho', 'laje'], d: 0.5 }, breu: { par: ['falesia'], cri: ['matacao'], sol: ['matacao'], d: 0.8 }, neve: { par: ['falesia'], cri: ['esporao', 'serac'], sol: ['pedregulho', 'serac'], d: 0.5 }, brasa: { par: ['colunas'], cri: ['colunas'], sol: ['tombadas', 'escoria'], d: 0.8 }, lumes: { par: ['falesia'], cri: ['drusa'], sol: ['drusa', 'pedregulho'], d: 0.8 }, reis: { par: [], cri: ['menir'], sol: ['laje'], d: 0.16 },
  roxo: { par: ['laminas'], cri: ['laminas'], sol: ['lousas'], d: 0.34 }, papoila: { par: ['falesia'], cri: ['lapias'], sol: ['lapias'], d: 0.14 }, azul: { par: ['falesia'], cri: ['matacao'], sol: ['matacao'], d: 0.9 }, lua: { par: ['falesia'], cri: ['menir'], sol: ['menir', 'lapias'], d: 0.3 }, outono: { par: ['falesia'], cri: ['matacao', 'esporao'], sol: ['matacao', 'laje'], d: 0.55 },
  arcos: { par: ['falesia'], cri: ['lapias'], sol: ['lapias', 'pedregulho'], d: 0.3 }, ossario: { par: [], cri: [], sol: ['mesa'], d: 0.08 }, olhos: { par: ['falesia'], cri: ['escoria'], sol: ['escoria'], d: 0.7 }, penedia: { par: ['falesia'], cri: ['chamine', 'chamine', 'mesa'], sol: ['mesa', 'chamine', 'pedregulho'], d: 0.5 }, sorvedouro: { par: ['falesia'], cri: ['drusa'], sol: ['drusa', 'laje'], d: 0.45 }, laminas: { par: ['laminas'], cri: ['laminas'], sol: ['laminas', 'lousas'], d: 0.7 }, cascatas: { par: ['falesia'], cri: ['matacao'], sol: ['matacao', 'laje'], d: 0.7 },
  fontes: { par: ['falesia'], cri: ['lapias'], sol: ['matacao'], d: 0.16 }, pontes: { par: ['falesia'], cri: ['laje', 'esporao'], sol: ['laje', 'pedregulho'], d: 0.45 }, prumo: { par: ['colunas'], cri: ['colunas'], sol: ['tombadas'], d: 0.6 }, geada: { par: ['falesia'], cri: ['serac'], sol: ['serac', 'pedregulho'], d: 0.6 }, ilhas: { par: ['agulhao'], cri: ['agulhao'], sol: ['lapias', 'agulhao'], d: 0.4 }, bruma: { par: ['falesia'], cri: ['laminas', 'esporao'], sol: ['lousas', 'pedregulho'], d: 0.45 },
};
/** Cor da pedra e quanto se lhe veem as camadas; abaixo de 0,2 a encosta é areia ou terra, sem rocha à vista. */
export const COR_PEDRA = { '': [0x5c5a54, 0.95], breu: [0x4a5048, 0.75], neve: [0x687078, 0.85], brasa: [0x2e2b2c, 0.5], lumes: [0x3c4a54, 0.6], reis: [0x746a54, 0.5], roxo: [0x565064, 1], papoila: [0x8a806a, 0.55], azul: [0x384a4c, 0.6], lua: [0x7c8288, 0.4], outono: [0x6e5e4a, 0.95], arcos: [0x9a9078, 1], ossario: [0xac885c, 0.05], olhos: [0x6e362a, 0.5], penedia: [0xa0502e, 1], sorvedouro: [0x443a58, 0.6], laminas: [0x46505c, 1], cascatas: [0x4e5c4e, 0.8], fontes: [0x8c8676, 0.45], pontes: [0x5e5e66, 1], prumo: [0x3e4450, 0.35], geada: [0x7c8e9e, 0.55], ilhas: [0x908e7c, 0.7], bruma: [0x525e60, 0.9] };

/** Material das peças: a pedra do chão, com a tinta, a neve e a brasa da terra em que estão. `u` são os uniformes do chão. */
export function materialDaTerra(u, X0, Z0, L) {
  const m = new T.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { ruT: RUT, tv: TEMPO, chao: u.chao, reg: u.reg, pedra: u.pedra }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG,vN;varying float vB;').replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 mI=modelMatrix;
      #ifdef USE_INSTANCING
      mI=mI*instanceMatrix;
      #endif
      vG=(mI*vec4(position,1.)).xyz;vN=normalize(mat3(mI)*objectNormal);vB=vG.y-mI[3].y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG,vN;varying float vB;uniform sampler2D chao,reg,pedra;${RUIDO_T}${ESTRATOS}${FEITIOS}`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 n=normalize(vN);float q,ds=length(vViewPosition),d=rd(vG.xz*2.3+vG.y),b=rd(vG.xz*.31);vec2 ur=(vG.xz-vec2(${X0}.,${Z0}.))/${L}.+.5/512.;vec4 Q=texture2D(chao,ur),W=texture2D(reg,ur);vec4 R=texture2D(pedra,ur);int fe=int(vColor.b*10.+.5);vec3 bri=vec3(0.),V=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);float lim=0.;vec3 c=pedraDe(fe,vG,n,ds,R,V,fogColor,q,bri,lim);
      c*=.44+.42*vColor.r;float cima=smoothstep(.52-.5*lim,.86-.36*lim,n.y+(b-.5)*.35+(d-.5)*.2)*(fe==3||fe==5?0.:1.);
      // Musgo e erva pousados nos degraus; perto do pé, terra que sobe e sombra de contacto.
      c=mix(c,mix(vec3(.062,.082,.028),Q.rgb*.62,Q.a*.7)*(.6+.8*d),cima*(.45+.4*b)*(1.-smoothstep(.2,.5,max(W.r,W.g))));
      if(W.r>.02){c=mix(c,vec3(.13,.14,.155)*(.7+.5*b),W.r*.7);c=mix(c,vec3(.56,.62,.7)*(.86+.2*d),smoothstep(.3,.62,W.r+(b-.5)*.4)*smoothstep(.35,.7,n.y+(d-.5)*.2));}
      if(W.g>.02)c=mix(c,vec3(.036,.031,.03)*(.7+b),smoothstep(.25,.6,W.g)*.8);
      float pe=smoothstep(1.5,-.15,vB+(b-.5)*.8);c*=1.-.52*pe;c=mix(c,vec3(.082,.067,.045)*(.7+.6*d),pe*.4);
      c*=1.-molha*.34;altF=q*2.;altK=.05*(1.-smoothstep(12.,40.,ds));totalEmissiveRadiance+=c*fogColor*.42*(1.-.5*pe)+bri*(1.-.7*pe);brilhaF=.045*(1.-cima);diffuseColor.rgb=c; }`); comAr(s);
  }; m.customProgramCacheKey = () => 'geologia'; return m;
}

const G = { x: 0, z: 0, inc: 0 };
/** Encosta média num raio de 3 m: para onde desce e quanto. */
export const encosta = (x, z) => { const gx = (alt(x + 3, z) - alt(x - 3, z)) / 6, gz = (alt(x, z + 3) - alt(x, z - 3)) / 6; G.inc = Math.hypot(gx, gz); G.x = -gx; G.z = -gz; return G; };
/** Chão que não se pode ocupar: estradas, praças, cidades, achados e água. */
const ocupado = (x, z, r, agua = false) => (!agua && alt(x, z) < 0.9) || aEstrada(x, z) < r + 6 || trilhoEm(x, z, r + 2.2) || (z < 96 && Math.abs(x) < 190) || naCidade(x, z) || sitio(x, z, 14 + r) || recantoEm(x, z) || colegioEm(x, z, r + 2) || recantoEm(x + r, z) || recantoEm(x - r, z) || recantoEm(x, z + r) || recantoEm(x, z - r) || (noMiolo(x, z) ? LUGARES.some((l) => Math.hypot(l.x - x, l.z - z) < l.r * 1.12 + r) : !!longeEm(x, z, r + 4));

/** Que pedra tem este ponto. */
const litoDe = (x, z) => { const k = noMiolo(x, z) ? zona(x, z) ?? (eBreu(x, z) > 0.45 ? 'breu' : '') : regiao(x, z); return LITO[k] ?? LITO['']; };
/** Uma pedra solta desta terra, das que cabem na palma de um campo. */
export const soltaDe = (x, z, r) => { const l = litoDe(x, z).sol.filter((t) => t !== 'drusa' && t !== 'serac' && t !== 'menir' && t !== 'chamine' && t !== 'agulhao' && t !== 'laminas'); return l.length ? l[(r() * l.length) | 0] : 'pedregulho'; };
/** Espalha as peças de uma parcela. `poe(tipo, x, z, escala, y, rumo, altura)` planta; `sol(x, z, meio, y0, y1)` põe a colisão.
 *  A pedra só aparece onde há razão para ela: paredes nas encostas a pique, blocos caídos ao pé delas, afloramentos nas cristas, seixos nas margens. Em campo aberto é rara. Estradas e trilhos ficam livres. */
export function semeiaRocha(x0, z0, lado, n, poe, sol) {
  const r = semente(n * 104729 + 7), C = 10.7, um = (l) => l[(r() * l.length) | 0]; const planta = (t, x, z, e, y, g, ey = e) => { poe(t, x, z, e, y, g, ey); const cs = Math.cos(g), sn = Math.sin(g); if (e > 0.3) for (const [u, v, m, k] of CAIXAS[t] ?? []) sol(x + (cs * u + sn * v) * e, z + (cs * v - sn * u) * e, m * e, y - 1.5, y + k * ey); };
  for (let z = z0; z < z0 + lado; z += C) for (let x = x0; x < x0 + lado; x += C) {
    const a = x + r() * C, b = z + r() * C, q = r(), e0 = r(), g0 = r(), t0 = r(); if (a >= x0 + lado || b >= z0 + lado) continue; const L = litoDe(a, b), g = encosta(a, b), inc = g.inc, dx = g.x / (inc || 1), dz = g.z / (inc || 1), rumo = Math.atan2(g.x, g.z), h = alt(a, b);
    // Margem: seixos redondos, meio dentro de água.
    const R = rioEm(a, b); if (R && R.d < R.w + 5) { if (R.r.tipo !== 'lava' && R.d > R.w * 0.72 && q < 0.42 && !ocupado(a, b, 2, true)) { const e = 0.3 + e0 * 0.55; planta(L.sol[0] === 'matacao' ? 'matacao' : 'pedregulho', a, b, e, h - 0.25 * e, g0 * 6.28); } continue; }
    if (inc > 0.62) {
      if (!L.par.length || q > 0.34 + 0.5 * Math.min(1, inc - 0.62) || inc > 1.9 || ocupado(a, b, 4)) continue; const t = um(L.par), e = 0.72 + e0 * 0.55 + Math.min(0.5, (inc - 0.6) * 0.3); 
      // Pano de falésia: nasce onde a parede encontra o chão, virado para fora, com a altura do lance que tem atrás. A meio da parede não há nada pendurado; só na crista a rocha volta a romper.
      let X = a, Z = b, pe = 0; for (let k = 0; k < 7; k++) { const f = encosta(X, Z); if (f.inc < 0.46) { pe = 1; break; } X += (f.x / f.inc) * 1.9; Z += (f.z / f.inc) * 1.9; } if (!pe) { X = a; Z = b; for (let k = 0; k < 4; k++) { const f = encosta(X, Z); if (f.inc < 0.4) { pe = 2; break; } X -= (f.x / f.inc) * 1.9; Z -= (f.z / f.inc) * 1.9; } } if (!pe || ocupado(X, Z, 5.8 * e)) continue;
      if (t !== 'falesia') { planta(t, X, Z, e, alt(X, Z) - 0.5 - Math.min(1, encosta(X, Z).inc) * e, rumo + (g0 - 0.5) * 0.3, e * (0.9 + 0.4 * t0)); continue; }
      const cs = Math.cos(rumo), sn = Math.sin(rumo); if (pe === 1) { X -= sn * 2.6 * e; Z -= cs * 2.6 * e; } const lance = alt(X - sn * 7, Z - cs * 7) - alt(X, Z), y = alt(X, Z) - (pe === 1 ? 0.9 : 3.2) - Math.min(1.6, encosta(X, Z).inc) * e, ey = pe === 1 ? Math.min(1.5, Math.max(0.5, (lance * 0.95 + 1.4 + t0) / 6.6)) : 0.62 + t0 * 0.2; poe('falesia', X, Z, e, y, rumo + (g0 - 0.5) * 0.2, ey);
      for (const [u, v, m, k] of [[-3.7, 0, 1.75, 4], [0, 0.4, 2.1, 4.8], [3.5, 0, 1.85, 4.3], [-2.2, -2.3, 2.1, 5.6], [1.6, -2.2, 2.2, 6.4], [5.6, -0.9, 1.15, 2.6], [-5.7, -1.1, 1.05, 2.3]]) sol(X + (cs * u + sn * v) * e, Z + (cs * v - sn * u) * e, m * e, y - 1, y + k * ey); continue;
    }
    // Ao pé de uma parede: o que dela caiu, maior quanto mais perto.
    if (inc < 0.5 && L.sol.length) { const s1 = alt(a - dx * 9, b - dz * 9) - h, s2 = alt(a - dx * 17, b - dz * 17) - h; if (inc > 0.05 && (s1 > 5.6 || s2 > 12)) { if (q < 0.5 && !ocupado(a, b, 3)) { const e = (s1 > 5.6 ? 0.45 : 0.3) + e0 ** 2 * 0.7; planta(um(L.sol), a, b, e, h - 0.25 * e - inc * 0.8, g0 * 6.28); } continue; } }
    // Crista: a rocha rompe a terra no ponto mais alto.
    if (L.cri.length && inc < 0.6) { const m = (alt(a + 13, b) + alt(a - 13, b) + alt(a, b + 13) + alt(a, b - 13)) / 4; if (h - m > 2.3) { if (q < 0.3 && !ocupado(a, b, 4)) { const e = 0.55 + e0 * 0.65; planta(um(L.cri), a, b, e, h - 0.4 * e - inc, rumo + (g0 - 0.5) * 0.8); } continue; } }
    // Campo aberto: manchas raras, sempre em grupo.
    const mata = ruido(a / 72 + 60, b / 72 + 3); if (inc < 0.42 && L.sol.length && mata > 0.64 && q < (mata - 0.64) * 3 * L.d && !ocupado(a, b, 4)) { const e = 0.4 + e0 ** 2 * 0.95; planta(um(L.sol), a, b, e, h - 0.25 * e - inc, g0 * 6.28); }
  }
}

/** Arcos de pedra por cima das estradas: poucos, longe uns dos outros e de tudo o que já existe. */
export const ARCOS = (() => {
  const l = []; for (const [vias, m] of [[ESTRADAS, 4], [VIAS, 3]]) for (const e of vias) for (let i = 14; i < e.length - 14; i += m) {
    const [x, z] = e[i], [a, b] = e[i - 2], [c, d] = e[i + 2], tx = c - a, tz = d - b, L = Math.hypot(tx, tz) || 1; if (z < 170 && Math.abs(x) < 300) continue; if (e[i][3] > 0.2 || ruido(x / 130 + 5, z / 130) < 0.52) continue; const [u, v] = e[i - 7], [p, q] = e[i + 7]; if (((x - u) * (p - x) + (z - v) * (q - z)) / (Math.hypot(x - u, z - v) * Math.hypot(p - x, q - z)) < 0.965) continue;
    if (l.some((o) => Math.hypot(o.x - x, o.z - z) < 330) || LUGARES.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 34) || longeEm(x, z, 40) || PASSOS.some((o) => Math.hypot(o.x - x, o.z - z) < 34) || sitio(x, z, 60) || colegioEm(x, z, 22) || RECANTOS.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 14)) continue;
    const y = alt(x, z), px = tz / L, pz = -tx / L, pes = [-1, 1].map((s) => alt(x + px * s * 7.6, z + pz * s * 7.6)); if (pes.some((h) => Math.abs(h - y) > 2.6) || y < 1) continue; l.push({ x, z, y: Math.min(y, ...pes), ry: Math.atan2(tx, tz), px, pz });
  } return l;
})();
