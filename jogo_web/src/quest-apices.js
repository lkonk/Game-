// quest-apices.js — as seis Artes Maiores: poderes grandes em quatro tempos (juntar, erguer, rebentar, deixar marca), abertas pelo nível.
import * as T from 'three';
import { longe, prende, sorte } from './core.js';
import { junta as somaAbalo } from './core-impacto.js';
import { cano, comUv, junta, luzida } from './quest-cantos.js';

const OURO = [2.3, 1.55, 0.45], BRASA = [2.8, 0.9, 0.2], MARE = [0.4, 1.15, 2.1], SOL = [3, 1.35, 0.3], BREU = [1.5, 0.35, 2.6], FUNDO = [2.8, 1.5, 0.8];
/** `nivel` é o nível que as desperta. */
export const APICES = {
  relogio: { nome: 'Engrenagens do Afogado', curto: 'Relógio', reg: 'pontes', cor: 0xffc860, luz: OURO, espera: 36, nivel: 2, dur: 0.7, quando: 0.45, pose: 'conjura', diz: 'Rodas de ouro erguem-se atrás de ti e quase param o tempo. Quando se partem, tudo o que prenderam paga de uma vez.' },
  selo: { nome: 'Selo de Brasa', curto: 'Selo', reg: 'brasa', cor: 0xff7a2a, luz: BRASA, espera: 30, nivel: 3, dur: 0.7, quando: 0.4, pose: 'conjura', diz: 'Riscas no chão uma runa viva com um fio de luz. Fechado o risco, a terra rebenta por ele.' },
  asas: { nome: 'Asas da Maré', curto: 'Asas', reg: 'cascatas', cor: 0x54b8ff, luz: MARE, espera: 38, nivel: 4, dur: 0.6, quando: 0.45, pose: 'habil', montado: true, diz: 'Duas asas de água abrem-se nas tuas costas: guardam-te, curam-te e fecham-se numa vaga.' },
  zenite: { nome: 'Sol Enterrado', curto: 'Sol', reg: 'serra', cor: 0xffa030, luz: SOL, espera: 40, nivel: 5, dur: 0.9, quando: 0.3, pose: 'conjura', diz: 'Juntas um astro sobre a cabeça e atira-lo. Onde cai, estilhaça tudo em redor.' },
  serpes: { nome: 'Serpes do Breu', curto: 'Serpes', reg: 'breu', cor: 0xa050ff, luz: BREU, espera: 34, nivel: 6, dur: 0.6, quando: 0.45, pose: 'habil', diz: 'Sete serpes de sombra rompem o chão, mordem quem se chega e enrolam-se num remoinho final.' },
  fenda: { nome: 'O Olho do Fundo', curto: 'Fenda', reg: 'olhos', cor: 0xffb080, luz: FUNDO, espera: 55, nivel: 8, dur: 1, quando: 0.45, pose: 'conjura', diz: 'O céu rasga-se, o mundo apaga-se e um só fio de luz escolhe onde tudo vai arder.' },
};
export const ORDEM_APICES = Object.keys(APICES);
for (const k of ORDEM_APICES) { APICES[k].apice = true; APICES[k].via = 'nivel'; }

const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), S3 = new T.Vector3(), P3 = new T.Vector3(), E3 = new T.Euler(), B = [1, 1, 1];
const poeN = (m, i, x, y, z, sx, sy = sx, ry = 0, rz = 0) => m.setMatrixAt(i, M4.compose(P3.set(x, y, z), Q4.setFromEuler(E3.set(0, ry, rz, 'YXZ')), S3.set(Math.max(1e-4, sx), Math.max(1e-4, sy), Math.max(1e-4, sx))));
const tudo = (l) => junta(l);

/** Uma roda dentada de raio 1, de pé. */
function roda() {
  const l = [new T.TorusGeometry(1, 0.045, 6, 56), new T.TorusGeometry(0.8, 0.02, 5, 48), new T.TorusGeometry(0.2, 0.05, 6, 20)];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832; l.push(new T.BoxGeometry(0.1, 0.15, 0.07).translate(0, 1.1, 0).rotateZ(a)); }
  for (let i = 0; i < 6; i++) l.push(new T.BoxGeometry(0.035, 0.6, 0.03).translate(0, 0.5, 0).rotateZ((i / 6) * 6.2832));
  return tudo(l);
}
/** Uma serpe de 3 m, com a cabeça virada para +z. */
function serpe() {
  const c = [[0, -0.3, -0.1, 0.26], [0, 0.5, -0.05, 0.22], [0, 1.3, -0.16, 0.18], [0, 2.1, -0.08, 0.15], [0, 2.7, 0.18, 0.13], [0, 2.9, 0.55, 0.2, 0.75], [0, 2.82, 0.9, 0.12, 0.6], [0, 2.7, 1.12, 0.02]];
  const l = [cano(c, 8)];
  for (const s of [-1, 1]) l.push(cano([[s * 0.1, 3, 0.45, 0.06], [s * 0.3, 3.28, 0.22, 0.03], [s * 0.42, 3.42, -0.08, 0.004]], 5));
  for (let i = 1; i < 6; i++) { const [, y, z, r] = c[i]; l.push(new T.ConeGeometry(0.06, 0.34, 4).rotateX(-1.1).translate(0, y, z - r - 0.08)); }
  return tudo(l);
}

export const PECAS_APICE = {
  rodas: [1, (C) => luzida(C, roda(), 'float a=t*(mod(n0,2.)<.5?.9:-1.4)/(1.+n0*.25);p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;', 'float n=rd(vec2(atan(w.y,w.x)*4.+n0*3.,length(w.xy)*9.-t*.6));vec3 h=c*(.1+.4*pow(1.-b,2.)+pow(n,4.)*.8);gl_FragColor=vec4(h*k*.6,1.);', { n: 5 })],
  mostrador: [1, (C) => luzida(C, new T.CircleGeometry(1, 72).rotateX(-Math.PI / 2), '', 'vec2 p=w.xz;float r=length(p),a=atan(p.x,p.y);float an=smoothstep(.012,.0,abs(r-.97))+smoothstep(.006,.0,abs(r-.88))+smoothstep(.006,.0,abs(r-.45));float tic=step(.86,cos(a*60.))*step(.88,r)*step(r,.95)+step(.9,cos(a*12.))*step(.7,r)*step(r,.86);float h1=smoothstep(.025,.0,abs(sin((a-t*2.2)*.5))*r)*step(r,.74),h2b=smoothstep(.045,.0,abs(sin((a+t*.4)*.5))*r)*step(r,.5);float m=(an+tic+h1*1.4+h2b)*step(r,q);gl_FragColor=vec4(c*m*k+c*.05*step(r,q)*k,1.);')],
  risco: [1, (C) => { const g = new T.PlaneGeometry(1, 1, 120, 2); return luzida(C, g, '', 'float n=rd(vec2(v.x*60.-t*5.,v.y*4.)),d=abs(v.y-.5)*2.;float vis=step(v.x,q);float miolo=smoothstep(.34,.0,d),bordo=smoothstep(1.,.2,d+(n-.5)*.7);vec3 h=c*(bordo*(.35+n*.9))+vec3(2.4,1.9,1.1)*miolo;float ponta=smoothstep(.06,.0,abs(v.x-q))*3.;gl_FragColor=vec4(h*(1.+ponta)*vis*k*bordo,1.);'); }],
  asas: [1, (C) => luzida(C, new T.PlaneGeometry(2, 1, 56, 14), 'float x=p.x,s=abs(x),u=uv.y;float corda=mix(1.,.04,pow(s,.8));float bate=sin(t*2.7-s*2.4);p.x=x*3.7*q;p.y=(sin(s*2.2)*.9+bate*s*s*1.15)*q+(u-.5)*corda*1.5+pow(s,3.)*.5;p.z=-.55-s*s*1.9+(u-.5)*corda*.7+cos(t*2.7-s*2.4)*s*.35;', 'float s=abs(v.x-.5)*2.;float n=rd(vec2(v.x*26.-t*.4,v.y*5.+t*1.9)),m=rd(vec2(v.x*70.,v.y*14.+t*3.));float bordo=smoothstep(.22,.0,1.-v.y)+smoothstep(.12,.0,v.y)*.5;float nerv=smoothstep(.09,.0,abs(fract(s*7.-v.y*1.6)-.5))*.5;vec3 h=c*(.12+pow(n,3.)*.9+nerv*.7)+vec3(.9,1.6,2.2)*(bordo*.8+pow(m,7.)*1.4);float a=(1.-smoothstep(.9,1.,s))*smoothstep(.02,.12,s+v.y*.1);gl_FragColor=vec4(h*a*k*.42*smoothstep(.0,.28,s),1.);')],
  astro: [1, (C) => { const g = comUv(new T.IcosahedronGeometry(1, 5)); return luzida(C, g, 'float s=1.+.05*sin(p.x*7.+t*5.)*sin(p.y*6.-t*4.)*sin(p.z*8.+t*3.);p*=s;', 'float a=rd(w.xy*3.+vec2(t*.5,-t*.3)),d=rd(w.yz*5.-vec2(t*.4,t*.7)),veia=smoothstep(.16,.0,abs(a-d));vec3 h=mix(vec3(1.3,.28,.03),vec3(2.6,1.2,.25),a*d*1.6)+vec3(3.,2.2,.9)*veia+vec3(2.4,.8,.15)*pow(1.-b,2.);gl_FragColor=vec4(h*(.55+.45*k),1.);', { solido: true }); }],
  halo: [1, (C) => luzida(C, new T.SphereGeometry(1, 32, 20), '', 'float n=rd(vec2(atan(w.z,w.x)*5.+t,w.y*5.-t*2.));float m=pow(b,1.6);gl_FragColor=vec4(c*m*(.25+pow(n,2.)*.8)*k,1.);', { lado: T.FrontSide })],
  serpes: [1, (C) => luzida(C, serpe(), 'float y=max(0.,p.y);p.x+=sin(y*2.1-t*4.2+n0*1.7)*.24*min(1.,y);p.z+=cos(y*1.6-t*3.1+n0*2.3)*.14*min(1.,y);', 'float n=rd(vec2(w.x*7.+n0*3.,w.y*5.-t*2.5));float borda=pow(1.-b,1.8);vec3 h=vec3(.025,.006,.05)+c*(borda*1.1+pow(n,5.)*1.2)+vec3(1.8,1.2,2.6)*pow(borda,4.)+c*smoothstep(2.6,3.1,w.y)*.35;gl_FragColor=vec4(h,1.);', { n: 7, solido: true })],
  olho: [1, (C) => { const m = luzida(C, new T.PlaneGeometry(2, 2), '', 'vec2 p=v*2.-1.;float n=rd(vec2(p.x*7.,p.y*3.-t*.8)),m=rd(vec2(p.x*19.+t,p.y*9.));float al=q*(1.-p.x*p.x*.8)*.34;float d=abs(p.y-sin(p.x*2.6)*.05+(n-.5)*.07);float boca=smoothstep(al+.03,al*.4,d);float labio=smoothstep(.09,.0,abs(d-al))*step(.02,q);float fios=pow(rd(vec2(atan(p.y,p.x)*14.,length(p)*3.-t*1.4)),4.)*smoothstep(1.,.15,length(p*vec2(1.,2.2)))*q;float nu=smoothstep(.2,.0,length(p*vec2(1.,1.7)))*q;vec3 h=c*(labio*1.1+fios*.8)+mix(c*.07,vec3(1.3,.95,.6),nu)*boca*(.25+m*m*1.3);h*=.5*(1.-smoothstep(.75,1.,abs(p.x)))*(1.-smoothstep(.7,1.,abs(p.y)));gl_FragColor=vec4(h*k,1.);'); m.material.depthTest = false; return m; }],
  nova: [1, (C) => luzida(C, new T.SphereGeometry(1, 40, 24), '', 'float n=rd(vec2(atan(w.z,w.x)*6.,w.y*7.-t*3.)),m=rd(vec2(atan(w.z,w.x)*15.+t*2.,w.y*16.));float r=pow(1.-b,1.3);gl_FragColor=vec4((c*(r*1.3+pow(n,3.)*.9)+vec3(2.,1.6,1.1)*pow(m,6.))*k,1.);', { lado: T.FrontSide })],
};
const tinge = (q, c) => { q.m.material.uniforms.c.value.set(c[0], c[1], c[2]); return q; };
const forte = (q, k, qq = 1) => { q.m.material.uniforms.k.value = k; q.m.material.uniforms.q.value = qq; };

export function apice(k, X) {
  const { h, j, efe, ra, sol, B: bestas, D, p, dx, dz, R, f, A, pega, larga, perto, frente, brilha, trava, poe } = X, arc = j.cena.arc, K = j.cena.campo, L = A.luz, chao = (x, z, y) => sol.chao({ x, y: y + 1.6, z });
  const calmo = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, V = j.cena.veu;
  const veu = (forca, cor) => { if (!V) return; V.r = cor[0]; V.g = cor[1]; V.b = cor[2]; V.k = Math.max(V.k, forca); };
  const clarao = (r, g, b) => { if (!V || calmo) return; V.fr = r * 0.2; V.fg = g * 0.2; V.fb = b * 0.2; };
  const abala = (n) => { if (!calmo) j.camara.abalo = somaAbalo(j.camara.abalo, n); };
  const bate = (b, dano, o, emp, tipo = 'magia') => { bestas.fere(b, dano * f, o, emp, tipo); return b.hp > 0; };
  /** Juntar: luz que corre de fora para o ponto `c`. */
  const suga = (c, cor, r, n = 3) => { for (let i = 0; i < n; i++) { const a = sorte(0, 6.28), e = sorte(-0.6, 1); const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, y = c.y + e * r * 0.6; efe.solta(x, y, z, 1, cor, { f: r * 1.7, tam: 0.09, forma: 1, vida: 0.42, g: 0, sobe: -e * 0.5, rumo: [-Math.cos(a), -Math.sin(a)] }); } };

  if (k === 'relogio') {
    const m = pega('rodas'), d = pega('mostrador'), dur = 6, c = { x: p.x, y: p.y, z: p.z }, g = h.rumo, r = 13 * Math.sqrt(R), foi = new Set(); tinge(m, L); tinge(d, L);
    const RODAS = [[0, 3.6, 8.5, 3], [-4.3, 2.2, 7.6, 1.5], [4.2, 4.8, 7.8, 1.6], [3.6, 1.3, 7, 0.9], [-3.4, 5.6, 8, 1.1]]; let tique = 0, partiu = false;
    m.m.position.set(c.x, c.y, c.z); m.m.rotation.set(0, g, 0); d.m.position.set(c.x, c.y + 0.12, c.z); arc.q('coluna', c, { w: 2.2, h: 9, cor: L, dur: 0.6 }); efe.onda(c, r, L, 0.7);
    poe({ k, dur, passo: (dt, t) => {
      const fim = prende((dur - t) * 2.5, 0, 1); RODAS.forEach(([x, y, z, s], i) => { const u = prende((t - i * 0.14) * 2.2, 0, 1), e = 1 - (1 - u) ** 3; poeN(m.m, i, x, y * e, z, s * e * (t > dur - 0.4 ? 1 + (0.4 - (dur - t)) * 0.7 : 1)); }); m.m.instanceMatrix.needsUpdate = true; forte(m, Math.min(1, t * 2) * (0.55 + 0.45 * fim)); d.m.scale.setScalar(r); forte(d, fim * 0.8, Math.min(1, t * 1.4));
      veu(0.66 * Math.min(1, t * 2) * fim, [0.5, 0.36, 0.2]); brilha(c, A.cor, 1.3);
      for (const b of perto(c, r, 8)) { trava(b, b.c.nome ? 0.55 : 0.1, 0.3); foi.add(b); if (b.ato && !b.c.nome) b.k = Math.max(b.k, 0.2); }
      for (const q of bestas.tiros.l) if (!q.amigo && longe(q, c) < r) { const e = Math.exp(-6 * dt); q.vx *= e; q.vy *= e; q.vz *= e; }
      if ((tique -= dt) <= 0 && t < dur - 0.5) { tique = 0.75; efe.onda(c, r * 0.95, [1.2, 0.85, 0.3], 0.6); abala(0.18); j.diz('escudo', { p: c }); }
      if (Math.random() < dt * 26) { const a = sorte(0, 6.28), q = sorte(1, r); efe.solta(c.x + Math.cos(a) * q, c.y + sorte(0.2, 4), c.z + Math.sin(a) * q, 1, L, { f: 0.1, tam: 0.07, forma: 1, vida: 1.6, g: 0, sobe: 0.2 }); }
      if (!partiu && t > dur - 0.42) { partiu = true; suga({ x: c.x, y: c.y + 3, z: c.z }, L, 9, 40); }
    }, fim: (seco) => { larga(m, d); if (seco) return; clarao(1.6, 1.05, 0.35); abala(1.5); j.pausaDeImpacto = 0.14; const fx = Math.cos(g), fz = -Math.sin(g);
      for (const [x, y, z, s] of RODAS) { const o = { x: c.x + x * fx + z * Math.sin(g), y: c.y + y, z: c.z + x * fz + z * Math.cos(g) }; efe.solta(o.x, o.y, o.z, Math.round(20 * s), L, { f: 7 + s, tam: 0.16, forma: 1, vida: 1.2, g: 11 }); arc.q('anel', o, { w: s * 3.4, cor: L, dur: 0.45, modo: 0 }); }
      efe.onda(c, r, [2.8, 2, 0.7], 0.6); ra.poe(c, 5, 'fenda', 12, [1.6, 1, 0.2]); j.diz('domCai', { p: c }); for (const b of perto(c, r, 8)) if (foi.has(b) && bate(b, 3.6, c, 9, 'pesado')) D.abala(b, 'pesado', 1); } });
  } else if (k === 'selo') {
    const m = pega('risco'), dur = 4.2, t1 = 1.7, o = frente(h, 7), n = 121, pts = []; tinge(m, L);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), a = u * 12.566 + h.rumo + Math.PI, r = 0.7 + u * 4.6 * Math.sqrt(R), x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r; pts.push({ x, z, y: chao(x, z, o.y) + 0.18, a }); }
    const P = m.m.geometry.attributes.position; for (let v = 0; v < 3; v++) for (let i = 0; i < n; i++) { const s = pts[i], l = (v - 1) * 0.34; P.setXYZ(v * n + i, s.x + Math.sin(s.a) * l, s.y, s.z + Math.cos(s.a) * l); } P.needsUpdate = true; m.m.position.set(0, 0, 0); let i0 = 0, acesa = false, passos = 0, risca = 0;
    poe({ k, dur, passo: (dt, t) => {
      const u = prende(t / t1, 0, 1), i = Math.round(u * (n - 1)), s = pts[i]; forte(m, prende((dur - t) * 1.2, 0, 1), u); veu(0.45 * prende((t1 + 0.5 - t) * 3, 0, 1), [0.45, 0.25, 0.2]);
      if (t < t1) { const de = { x: p.x + dx * 0.3, y: p.y + 1.75, z: p.z + dz * 0.3 }; efe.linha('selo', de, s, { cor: [3, 1.5, 0.5], w: 0.13, luz: true }); efe.linha('selo2', de, s, { cor: BRASA, w: 0.34, luz: true }); efe.solta(s.x, s.y + 0.1, s.z, 5, L, { f: 3.6, tam: 0.08, forma: 1, vida: 0.5, g: 9 }); brilha(s, A.cor, 1.3); if ((risca -= dt) <= 0) { risca = 0.17; K.marca(s, 0.9, 'fogo', 6); }
        for (; i0 < i; i0 += 3) for (const b of perto(pts[i0], 1.3)) bate(b, 0.55, pts[i0], 2, 'fogo'); }
      else { if (!acesa) { acesa = true; abala(0.4); arc.q('selo', { x: o.x, y: o.y + 0.15, z: o.z }, { w: 12, dir: [0, 1, 0], x: 1, cor: L, dur: 1 }); }
        while (passos < 24 && t > t1 + 0.35 + passos * 0.028) { const q = pts[passos * 5]; arc.q('chama', q, { w: 1.1, h: sorte(2.4, 3.8), dir: [0, 1, 0], cor: L, dur: 0.75 }); if (passos % 4 === 0) { efe.solta(q.x, q.y, q.z, 14, L, { f: 5, tam: 0.14, forma: 1, vida: 0.9, g: 12, sobe: 2 }); abala(0.25); } for (const b of perto(q, 1.6)) if (bate(b, 0.8, q, 3, 'fogo')) D.ergue(b, 5); passos++;
          if (passos === 24) { const c = { x: o.x, y: o.y + 0.4, z: o.z }; clarao(1.4, 0.6, 0.15); abala(1.6); j.pausaDeImpacto = 0.12; arc.rebenta(c, 4.6, L, 'fogo'); arc.bate(o, 7, [0.16, 0.1, 0.07], L); arc.q('coluna', o, { w: 3.6, h: 12, cor: L, dur: 0.8 }); ra.poe(o, 5.6, 'queimado', 16); j.diz('domCai', { p: o }); for (const b of perto(o, 6.4, 6)) if (bate(b, 3, o, 10, 'fogo')) D.abala(b, 'pesado', 1); } } }
    }, fim: () => larga(m) });
  } else if (k === 'asas') {
    const m = pega('asas'), dur = 9 * R, ja = new Map(); tinge(m, L); let fecho = false; const F = K.puxa(p, 5.5, -0.4, { dur, giro: 0.5, treme: 0.15 }); efe.onda(p, 4.4, L, 0.6); arc.q('coluna', p, { w: 2.4, h: 7, cor: L, dur: 0.6 });
    poe({ k, dur, passo: (dt, t) => {
      const g = h.sela ? j.cavalo.rumo : h.rumo, abre = Math.min(1, t * 1.8), junta = prende((dur - t) * 1.6, 0, 1); m.m.position.set(p.x, p.y + (h.sela ? 2.8 : 1.75), p.z); m.m.rotation.set(0, g, 0); forte(m, Math.min(1, t * 3) * Math.max(0.25, junta), (1 - (1 - abre) ** 3) * (0.35 + 0.65 * junta));
      veu(0.34 * abre * junta, [0.3, 0.42, 0.62]); brilha(p, A.cor, 1.1); if (F.on) Object.assign(F, { x: p.x, y: p.y, z: p.z }); j.artes.escudo = 0.5; h.arde = 0; if (h.hp > 0) h.hp = Math.min(h.max, h.hp + h.max * 0.022 * dt);
      for (const q of bestas.tiros.l) if (!q.amigo && longe(q, p) < 3.4 && Math.abs(q.y - p.y - 1.2) < 2.6) { q.t = 99; efe.solta(q.x, q.y, q.z, 12, L, { f: 4, tam: 0.11, vida: 0.5, g: 8 }); }
      for (const b of perto(p, 4.6)) if (t > (ja.get(b) ?? 0)) { ja.set(b, t + 1.1); b.molha = 6; if (bate(b, 0.7, p, 9)) D.abala(b, 'pesado', 0.35); arc.q('talho', { x: b.p.x, y: b.p.y + 1, z: b.p.z }, { w: 1.2, h: 3, dir: [dz, 0.4, -dx], cor: L, dur: 0.3, x: 0.3 }); }
      for (let i = 0; i < 4; i++) { const a = t * (1.3 + i * 0.22) + i * 1.57, r = 1.5 + 0.4 * Math.sin(t * 2 + i); efe.solta(p.x + Math.cos(a) * r, p.y + 0.9 + 0.7 * Math.sin(t * 2.4 + i * 2), p.z + Math.sin(a) * r, 1, [2.6, 1.9, 0.7], { f: 0.15, tam: 0.11, forma: 1, vida: 0.34, g: 0, sobe: 0 }); }
      if (Math.random() < dt * 30) { const s = sorte(-4.6, 4.6); efe.solta(p.x + Math.cos(g) * s, p.y + sorte(1.2, 2.8), p.z - Math.sin(g) * s, 1, L, { f: 0.5, tam: 0.09, vida: 0.9, g: 6 }); }
      if (!fecho && t > dur - 0.55) { fecho = true; const gx = Math.sin(g), gz = Math.cos(g); abala(1); clarao(0.25, 0.7, 1.2); for (let i = 1; i <= 4; i++) { const c = { x: p.x + gx * i * 2.8, z: p.z + gz * i * 2.8 }; c.y = chao(c.x, c.z, p.y); K.marca(c, 1.4 + i * 0.6, 'agua', 12); K.empurra(c, 3 + i, 1.3, 1.1); arc.q('anel', c, { w: 3 + i * 1.4, dir: [0, 1, 0], cor: L, dur: 0.55, at: i * 0.07 }); efe.solta(c.x, c.y + 0.3, c.z, 24, L, { f: 6, tam: 0.18, forma: 1, vida: 0.9, g: 10, sobe: 1.6 }); for (const b of perto(c, 2 + i * 0.6)) if (!ja.has('f' + b.ux + b.uz)) { if (bate(b, 2.2, p, 14)) D.ergue(b, 6); } } j.diz('salpico', { p }); }
    }, fim: () => larga(m) });
  } else if (k === 'zenite') {
    const m = pega('astro'), hl = pega('halo'), dur = 3, t1 = 1.55, t2 = 2.15, o = frente(h, 9), de = { x: p.x, y: p.y + 4, z: p.z }, at = { x: p.x, y: p.y + 4, z: p.z }; tinge(hl, L); let caiu = false, solo = 0; const F = K.puxa(p, 10, 0.55, { dur: t1 + 0.1, giro: 0.4, sobe: 0.35, treme: 0.3 }); efe.avisa(o, 6, t2, L);
    poe({ k, dur, passo: (dt, t) => {
      if (caiu) { const u = prende((t - t2) / 0.6, 0, 1); hl.m.position.set(o.x, o.y + 1, o.z); hl.m.scale.setScalar(2 + u * 8); forte(hl, (1 - u) ** 2 * 0.6); veu(0.3 * (1 - u), [0.5, 0.3, 0.2]); return; }
      const u = prende(t / t1, 0, 1), v = prende((t - t1) / (t2 - t1), 0, 1), r = (0.2 + 1.3 * u * u) * Math.sqrt(R);
      if (t < t1) { at.x = p.x; at.y = p.y + 2.5 + r + u * 0.3; at.z = p.z; Object.assign(de, at); if (F.on) Object.assign(F, { x: p.x, y: at.y, z: p.z, k: 0.2 + 0.5 * u }); if ((solo -= dt) <= 0) { solo = 0.1; K.levanta(F, 1); } suga(at, L, r * 2.6, 4); abala(0.1 * u * dt * 30); }
      else { const e = v * v; at.x = de.x + (o.x - de.x) * e; at.z = de.z + (o.z - de.z) * e; at.y = de.y + (o.y + 1 - de.y) * e + Math.sin(v * Math.PI) * 2.6; efe.solta(at.x, at.y, at.z, 8, L, { f: 2.5, tam: 0.55, forma: 2, a: 0.4, vida: 0.6, g: -0.5 }); }
      m.m.position.set(at.x, at.y, at.z); m.m.scale.setScalar(r); m.m.rotation.set(t * 0.8, t * 1.3, 0); forte(m, u); hl.m.position.copy(m.m.position); hl.m.scale.setScalar(r * 1.55 + Math.sin(t * 19) * 0.05); forte(hl, u); veu(0.55 * u, [0.4, 0.22, 0.16]); brilha(at, A.cor, 1.8);
      if (v >= 1) { caiu = true; m.m.visible = false; const c = { x: o.x, y: o.y + 0.8, z: o.z }; clarao(2.2, 1.2, 0.35); abala(2.2); j.pausaDeImpacto = 0.16; arc.rebenta(c, 4.5, L, 'fogo'); arc.bate(o, 9.5, [0.18, 0.11, 0.06], L); efe.onda(o, 10, [3, 1.6, 0.4], 0.55); efe.solta(c.x, c.y, c.z, 110, L, { f: 16, tam: 0.3, forma: 1, vida: 1.5, g: 14, sobe: 1.3 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832, q = { x: o.x + Math.cos(a) * sorte(2, 4), z: o.z + Math.sin(a) * sorte(2, 4) }; q.y = chao(q.x, q.z, o.y); arc.cristal(q, sorte(1.4, 2.8), [Math.cos(a) * 0.7, Math.sin(a) * 0.7], 2.2, i * 0.012); } K.empurra(o, 15, 1.7, 2); K.estilhaca(o, 6, 26, 1.5); ra.poe(o, 7, 'queimado', 18); ra.poe(o, 4, 'fenda', 14, [2, 0.7, 0.1]); j.diz('domCai', { p: o }); j.diz('estrondo', { p: o }); for (const b of perto(o, 8.5, 8)) if (bate(b, 5.5 - Math.min(2.5, longe(b.p, o) * 0.3), o, 13, 'fogo')) D.abala(b, 'pesado', 1); }
    }, fim: () => larga(m, hl) });
  } else if (k === 'serpes') {
    const m = pega('serpes'), dur = 6.6, c = frente(h, 5); tinge(m, L); m.m.position.set(0, 0, 0); let fecho = false, F = null;
    const S = Array.from({ length: 7 }, (_, i) => { const a = i * 0.8976 + h.rumo, r = (i % 2 ? 3 : 5) * Math.sqrt(R), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; return { x, z, y: chao(x, z, c.y), g: a, bote: 0, e: sorte(0.95, 1.3), espera: 0.5 + i * 0.13 }; });
    ra.poe(c, 6.4, 'runa', dur, L); efe.onda(c, 7, L, 0.6); j.diz('estrondo', { p: c });
    poe({ k, dur, passo: (dt, t) => {
      const fim = prende((dur - t) * 1.6, 0, 1), rod = prende((t - (dur - 1.5)) / 1.1, 0, 1); veu(0.55 * Math.min(1, t * 1.6) * fim, [0.3, 0.18, 0.45]); brilha(c, A.cor, 1.1);
      S.forEach((s, i) => { const u = prende((t - i * 0.09) * 2.4, 0, 1); if (u > 0 && !s.saiu) { s.saiu = true; K.estilhaca(s, 1.5, 4, 0.85); K.empurra(s, 3, 1.1, 0.9); efe.solta(s.x, s.y + 0.2, s.z, 16, L, { f: 4, tam: 0.2, forma: 1, vida: 0.8, g: 11, sobe: 1.7 }); arc.q('anel', s, { w: 3.4, dir: [0, 1, 0], cor: L, dur: 0.4 }); abala(0.25); }
        const alvo = rod > 0 ? null : bestas.vivas.filter((b) => b.est !== 'sobe' && longe(b.p, s) < 7).sort((a, q) => longe(a.p, s) - longe(q.p, s))[0];
        const quer = alvo ? Math.atan2(alvo.p.x - s.x, alvo.p.z - s.z) : Math.atan2(c.x - s.x, c.z - s.z); s.g += Math.atan2(Math.sin(quer - s.g), Math.cos(quer - s.g)) * Math.min(1, dt * 7); s.espera -= dt; s.bote = Math.max(0, s.bote - dt * 2.4);
        if (alvo && s.espera <= 0 && u >= 1) { s.espera = sorte(0.8, 1.15); s.bote = 1; const d = longe(alvo.p, s); if (d < 4.6 && bate(alvo, 0.95, s, 3)) trava(alvo, 0.45, 0.8); if (d < 4.6) { arc.q('clarao', { x: alvo.p.x, y: alvo.p.y + 1, z: alvo.p.z }, { w: 2.2, cor: L, dur: 0.18 }); efe.solta(alvo.p.x, alvo.p.y + 1, alvo.p.z, 10, L, { f: 5, tam: 0.09, forma: 1, vida: 0.4 }); } }
        if (rod > 0) { const a = Math.atan2(s.x - c.x, s.z - c.z) + dt * 4.5 * rod, r = longe(s, c) * (1 - dt * 1.6 * rod); s.x = c.x + Math.sin(a) * r; s.z = c.z + Math.cos(a) * r; }
        const e = 1 - (1 - u) ** 3; poeN(m.m, i, s.x, s.y - 3 * (1 - e) * s.e - 3.4 * (1 - fim), s.z, s.e * (u > 0 ? 1 : 0), s.e, s.g, 0); if (s.bote > 0) { m.m.getMatrixAt(i, M4); M4.decompose(P3, Q4, S3); Q4.setFromEuler(E3.set(Math.sin(s.bote * Math.PI) * 0.75, s.g, 0, 'YXZ')); m.m.setMatrixAt(i, M4.compose(P3, Q4, S3)); }
        if (Math.random() < dt * 5) efe.solta(s.x, s.y + sorte(0.2, 2.6), s.z, 1, L, { f: 0.4, tam: 0.4, forma: 2, a: 0.3, vida: 0.9, g: -0.4 }); }); m.m.instanceMatrix.needsUpdate = true;
      if (rod > 0) { F ??= K.puxa({ ...c, y: c.y + 1.5 }, 9.5, 0.9, { dur: 1.2, giro: 1.1, sobe: 0.2 }); K.levanta(F, 1); for (const b of perto(c, 6.5, 5)) { const X2 = c.x - b.p.x, Z = c.z - b.p.z, q = Math.hypot(X2, Z); if (!b.c.nome && q > 0.6) { const ax = b.p.x, az = b.p.z; b.p.x += (X2 / q) * dt * 5; b.p.z += (Z / q) * dt * 5; sol.limita(b.p, ax, az); sol.afasta(b.p); } } if (Math.random() < dt * 14) arc.q('anel', { x: c.x, y: c.y + sorte(0.3, 2.6), z: c.z }, { w: sorte(4, 9) * (1 - rod * 0.6), dir: [sorte(-0.25, 0.25), 1, sorte(-0.25, 0.25)], cor: [1.9, 1.6, 2.6], dur: 0.3 }); suga({ x: c.x, y: c.y + 1.4, z: c.z }, L, 6, 3); }
      if (!fecho && t > dur - 0.45) { fecho = true; const o = { x: c.x, y: c.y + 1.2, z: c.z }; clarao(0.9, 0.5, 1.6); abala(1.4); j.pausaDeImpacto = 0.1; arc.rebenta(o, 4, L, 'magia'); arc.q('coluna', c, { w: 3, h: 10, cor: L, dur: 0.6 }); efe.onda(c, 8, L, 0.45); j.diz('domCai', { p: c }); for (const b of perto(c, 6.5, 5)) if (bate(b, 2.6, c, 12)) D.abala(b, 'pesado', 1); }
    }, fim: () => larga(m) });
  } else if (k === 'fenda') {
    const o = pega('olho'), nv = pega('nova'), dur = 5.4, c = frente(h, 11), t1 = 1.5, t2 = 2.7; tinge(o, L); tinge(nv, L); nv.m.visible = false; let caiu = false, avisou = false, solo = 0; const F = K.puxa({ ...c, y: c.y + 4 }, 15, 0.5, { dur: t2, giro: 0.35, sobe: 0.7, treme: 0.5 });
    const ax = c.x - p.x, az = c.z - p.z, ad = Math.hypot(ax, az) || 1, ceu = { x: c.x + (ax / ad) * 9, y: c.y + 4.6, z: c.z + (az / ad) * 9 };
    poe({ k, dur, passo: (dt, t) => {
      const abre = prende(t / t1, 0, 1), fecha = prende((t - t2) * 3, 0, 1); o.m.position.set(ceu.x, ceu.y, ceu.z); o.m.scale.set(9, 5.5, 1); o.m.lookAt(j.camara.c.position); o.m.visible = t < t2 + 0.4; forte(o, Math.min(1, t * 2) * (1 - fecha), abre * (1 - fecha) * (t > t1 ? 0.6 + 0.4 * prende((t2 - t) * 2, 0, 1) : 1));
      if (t < t2 && (solo -= dt) <= 0) { solo = 0.09; K.levanta(F, 1); }
      if (t < t1) { veu(0.62 * abre, [0.2, 0.13, 0.16]); suga(ceu, L, 9, 4); }
      else if (t < t2) { const u = prende((t - t1) * 4, 0, 1); veu(0.62 + 0.3 * u, [0.08, 0.05, 0.08]); const fim = { x: ceu.x + (c.x - ceu.x) * u, y: ceu.y + (c.y + 0.3 - ceu.y) * u, z: ceu.z + (c.z - ceu.z) * u }; efe.linha('fenda', ceu, fim, { cor: [3, 2.6, 2], w: 0.09 + 0.05 * Math.sin(t * 40), luz: true }); efe.linha('fenda2', ceu, fim, { cor: L, w: 0.5, luz: true }); if (u >= 1) { if (!avisou) { avisou = true; efe.avisa(c, 8, t2 - t, L); } suga({ x: c.x, y: c.y + 0.6, z: c.z }, L, 6, 3); brilha(c, A.cor, 2); } }
      else { if (!caiu) { caiu = true; nv.m.visible = true; const e = { x: c.x, y: c.y + 1, z: c.z }; clarao(1.6, 1.1, 0.65); abala(2.6); j.pausaDeImpacto = 0.16; arc.rebenta(e, 5, L, 'fogo'); arc.bate(c, 14, [0.2, 0.13, 0.09], L); efe.onda(c, 17, L, 0.8); efe.solta(e.x, e.y, e.z, 130, L, { f: 22, tam: 0.2, forma: 1, vida: 1.4, g: 4 }); F.on = false; K.empurra(c, 20, 1.7, 2.2); K.estilhaca(c, 8, 34, 1.7); ra.poe(c, 9, 'queimado', 20); ra.poe(c, 6, 'fenda', 16, [2.4, 0.9, 0.3]); j.diz('domCai', { p: c }); j.diz('estrondo', { p: c }); for (const b of perto(c, 15, 12)) if (bate(b, 7.5 - Math.min(4, longe(b.p, c) * 0.3), c, 15, 'fogo')) D.abala(b, 'pesado', 1); }
        const u = prende((t - t2) / (dur - t2), 0, 1); nv.m.position.set(c.x, c.y, c.z); nv.m.scale.setScalar(2 + 15 * (1 - (1 - u) ** 3)); forte(nv, (1 - u) ** 2 * 0.55); veu(0.4 * (1 - u), [0.5, 0.3, 0.2]); if (u < 0.6 && Math.random() < dt * 30) { const a = sorte(0, 6.28), q = sorte(0, 9); efe.solta(c.x + Math.cos(a) * q, c.y + 0.2, c.z + Math.sin(a) * q, 1, L, { f: 0.3, tam: 0.1, vida: 2, g: -0.6, sobe: 2 }); } }
    }, fim: () => larga(o, nv) });
  }
}
