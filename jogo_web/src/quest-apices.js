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
  risco: [1, (C) => { const g = new T.PlaneGeometry(1, 1, 120, 2); return luzida(C, g, '', 'float n=rd(vec2(v.x*60.-t*5.,v.y*4.)),d=abs(v.y-.5)*2.;float vis=step(v.x,q);float miolo=smoothstep(.34,.0,d),bordo=smoothstep(1.,.2,d+(n-.5)*.7);vec3 h=c*(bordo*(.35+n*.9))+vec3(2.4,1.9,1.1)*miolo;float ponta=smoothstep(.06,.0,abs(v.x-q))*3.;gl_FragColor=vec4(h*(1.+ponta)*vis*k*bordo,1.);'); }],
  astro: [1, (C) => { const g = comUv(new T.IcosahedronGeometry(1, 5)); return luzida(C, g, 'float s=1.+.05*sin(p.x*7.+t*5.)*sin(p.y*6.-t*4.)*sin(p.z*8.+t*3.);p*=s;', 'float a=rd(w.xy*3.+vec2(t*.5,-t*.3)),d=rd(w.yz*5.-vec2(t*.4,t*.7)),veia=smoothstep(.16,.0,abs(a-d));vec3 h=mix(vec3(1.3,.28,.03),vec3(2.6,1.2,.25),a*d*1.6)+vec3(3.,2.2,.9)*veia+vec3(2.4,.8,.15)*pow(1.-b,2.);gl_FragColor=vec4(h*(.55+.45*k),1.);', { solido: true }); }],
};
const tinge = (q, c) => { q.m.material.uniforms.c.value.set(c[0], c[1], c[2]); return q; };
const forte = (q, k, qq = 1) => { q.m.material.uniforms.k.value = k; q.m.material.uniforms.q.value = qq; };

export function apice(k, X) {
  const { h, j, efe, ra, sol, B: bestas, D, p, dx, dz, R, f, A, pega, larga, perto, frente, brilha, trava, poe } = X, K = j.cena.campo, L = A.luz, chao = (x, z, y) => sol.chao({ x, y: y + 1.6, z });
  const calmo = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, mag = j.cena.mag;
  const abala = (n) => { if (!calmo) j.camara.abalo = somaAbalo(j.camara.abalo, n); };
  const bate = (b, dano, o, emp, tipo = 'magia') => { bestas.fere(b, dano * f, o, emp, tipo); return b.hp > 0; };

  if (k === 'relogio') {
    const m = pega('rodas'), dur = 6, c = { x: p.x, y: p.y, z: p.z }, g = h.rumo, r = 13 * Math.sqrt(R), foi = new Set(); tinge(m, L);
    const RODAS = [[0, 3.6, 8.5, 3], [-4.3, 2.2, 7.6, 1.5], [4.2, 4.8, 7.8, 1.6], [3.6, 1.3, 7, 0.9], [-3.4, 5.6, 8, 1.1]]; let tique = 0;
    m.m.position.set(c.x, c.y, c.z); m.m.rotation.set(0, g, 0); mag.ato(k, { c, r, dur }); 
    poe({ k, dur, passo: (dt, t) => {
      const fim = prende((dur - t) * 2.5, 0, 1); RODAS.forEach(([x, y, z, s], i) => { const u = prende((t - i * 0.14) * 2.2, 0, 1), e = 1 - (1 - u) ** 3; poeN(m.m, i, x, y * e, z, s * e * (t > dur - 0.4 ? 1 + (0.4 - (dur - t)) * 0.7 : 1)); }); m.m.instanceMatrix.needsUpdate = true; forte(m, Math.min(1, t * 2) * (0.55 + 0.45 * fim));
      brilha(c, A.cor, 1.3);
      for (const b of perto(c, r, 8)) { trava(b, b.c.nome ? 0.55 : 0.1, 0.3); foi.add(b); if (b.ato && !b.c.nome) b.k = Math.max(b.k, 0.2); }
      for (const q of bestas.tiros.l) if (!q.amigo && longe(q, c) < r) { const e = Math.exp(-6 * dt); q.vx *= e; q.vy *= e; q.vz *= e; }
      if ((tique -= dt) <= 0 && t < dur - 0.5) { tique = 0.75; abala(0.18); j.diz('escudo', { p: c }); }
    }, fim: (seco) => { larga(m); if (seco) return; const fx = Math.cos(g), fz = -Math.sin(g); mag.ato('relogioFim', { c, r, rodas: RODAS.map(([x, y, z]) => [c.x + x * fx + z * Math.sin(g), c.y + y, c.z + x * fz + z * Math.cos(g)]) }); abala(1.5); j.pausaDeImpacto = 0.14; ra.poe(c, 5, 'fenda', 12, [1.6, 1, 0.2]); j.diz('domCai', { p: c }); for (const b of perto(c, r, 8)) if (foi.has(b) && bate(b, 3.6, c, 9, 'pesado')) D.abala(b, 'pesado', 1); } });
  } else if (k === 'selo') {
    const m = pega('risco'), dur = 4.2, t1 = 1.7, o = frente(h, 7), n = 121, pts = []; tinge(m, L);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), a = u * 12.566 + h.rumo + Math.PI, r = 0.7 + u * 4.6 * Math.sqrt(R), x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r; pts.push({ x, z, y: chao(x, z, o.y) + 0.18, a }); }
    const P = m.m.geometry.attributes.position; for (let v = 0; v < 3; v++) for (let i = 0; i < n; i++) { const s = pts[i], l = (v - 1) * 0.34; P.setXYZ(v * n + i, s.x + Math.sin(s.a) * l, s.y, s.z + Math.cos(s.a) * l); } P.needsUpdate = true; m.m.position.set(0, 0, 0); mag.ato(k, { o, dur, t1, R }); let i0 = 0, acesa = false, passos = 0, risca = 0, fio = 0;
    poe({ k, dur, passo: (dt, t) => {
      const u = prende(t / t1, 0, 1), i = Math.round(u * (n - 1)), s = pts[i]; forte(m, prende((dur - t) * 1.2, 0, 1), u); 
      if (t < t1) { if ((fio -= dt) <= 0) { fio = 0.03; mag.ato('seloRisca', { de: h.maoLivre(), s }); } brilha(s, A.cor, 1.3); if ((risca -= dt) <= 0) { risca = 0.17; K.marca(s, 0.9, 'fogo', 6); }
        for (; i0 < i; i0 += 3) for (const b of perto(pts[i0], 1.3)) bate(b, 0.55, pts[i0], 2, 'fogo'); }
      else { if (!acesa) { acesa = true; abala(0.4); }
        while (passos < 24 && t > t1 + 0.35 + passos * 0.028) { const q = pts[passos * 5]; mag.ato('seloChama', { q }); if (passos % 4 === 0) { abala(0.25); } for (const b of perto(q, 1.6)) if (bate(b, 0.8, q, 3, 'fogo')) D.ergue(b, 5); passos++;
          if (passos === 24) { mag.ato('seloFim', { o }); abala(1.6); j.pausaDeImpacto = 0.12; ra.poe(o, 5.6, 'queimado', 16); j.diz('domCai', { p: o }); for (const b of perto(o, 6.4, 6)) if (bate(b, 3, o, 10, 'fogo')) D.abala(b, 'pesado', 1); } } }
    }, fim: () => larga(m) });
  } else if (k === 'asas') {
    const dur = 9 * R, ja = new Map(); let fecho = false; const F = K.puxa(p, 5.5, -0.4, { dur, giro: 0.5, treme: 0.15 }), rumo = () => (h.sela ? j.cavalo.rumo : h.rumo); mag.ato(k, { p, dur, rumo, alto: () => (h.sela ? 2.8 : 1.6) }); 
    poe({ k, dur, passo: (dt, t) => {
      const g = rumo();
       brilha(p, A.cor, 1.1); if (F.on) Object.assign(F, { x: p.x, y: p.y, z: p.z }); j.artes.escudo = 0.5; h.arde = 0; if (h.hp > 0) h.hp = Math.min(h.max, h.hp + h.max * 0.022 * dt);
      for (const q of bestas.tiros.l) if (!q.amigo && longe(q, p) < 3.4 && Math.abs(q.y - p.y - 1.2) < 2.6) { q.t = 99; mag.po(q, 16, { cor: L, f: 4, vida: 0.5, g: 8 }); }
      for (const b of perto(p, 4.6)) if (t > (ja.get(b) ?? 0)) { ja.set(b, t + 1.1); b.molha = 6; if (bate(b, 0.7, p, 9)) D.abala(b, 'pesado', 0.35); mag.ato('corvoFere', { q: { x: b.p.x, y: b.p.y + 1, z: b.p.z }, cor: L }); }
      if (!fecho && t > dur - 0.55) { fecho = true; mag.ato('asasFim', { p, rumo }); const gx = Math.sin(g), gz = Math.cos(g); abala(1); for (let i = 1; i <= 4; i++) { const c = { x: p.x + gx * i * 2.8, z: p.z + gz * i * 2.8 }; c.y = chao(c.x, c.z, p.y); K.marca(c, 1.4 + i * 0.6, 'agua', 12); K.empurra(c, 3 + i, 1.3, 1.1); for (const b of perto(c, 2 + i * 0.6)) if (!ja.has('f' + b.ux + b.uz)) { if (bate(b, 2.2, p, 14)) D.ergue(b, 6); } } j.diz('salpico', { p }); }
    }, fim: () => {} });
  } else if (k === 'zenite') {
    const m = pega('astro'), dur = 3, t1 = 1.55, t2 = 2.15, o = frente(h, 9), de = { x: p.x, y: p.y + 4, z: p.z }, at = { x: p.x, y: p.y + 4, z: p.z }; let caiu = false, solo = 0; const F = K.puxa(p, 10, 0.55, { dur: t1 + 0.1, giro: 0.4, sobe: 0.35, treme: 0.3 }); mag.ato(k, { p, at, o, t1, t2, R }); 
    poe({ k, dur, passo: (dt, t) => {
      if (caiu) { return; }
      const u = prende(t / t1, 0, 1), v = prende((t - t1) / (t2 - t1), 0, 1), r = (0.2 + 1.3 * u * u) * Math.sqrt(R);
      if (t < t1) { at.x = p.x; at.y = p.y + 2.5 + r + u * 0.3; at.z = p.z; Object.assign(de, at); if (F.on) Object.assign(F, { x: p.x, y: at.y, z: p.z, k: 0.2 + 0.5 * u }); if ((solo -= dt) <= 0) { solo = 0.1; K.levanta(F, 1); } abala(0.1 * u * dt * 30); }
      else { const e = v * v; at.x = de.x + (o.x - de.x) * e; at.z = de.z + (o.z - de.z) * e; at.y = de.y + (o.y + 1 - de.y) * e + Math.sin(v * Math.PI) * 2.6; }
      m.m.position.set(at.x, at.y, at.z); m.m.scale.setScalar(r); m.m.rotation.set(t * 0.8, t * 1.3, 0); forte(m, u); brilha(at, A.cor, 1.8);
      if (v >= 1) { caiu = true; m.m.visible = false; mag.ato('zeniteFim', { o }); abala(2.2); j.pausaDeImpacto = 0.16; K.empurra(o, 15, 1.7, 2); K.estilhaca(o, 6, 26, 1.5); ra.poe(o, 7, 'queimado', 18); ra.poe(o, 4, 'fenda', 14, [2, 0.7, 0.1]); j.diz('domCai', { p: o }); j.diz('estrondo', { p: o }); for (const b of perto(o, 8.5, 8)) if (bate(b, 5.5 - Math.min(2.5, longe(b.p, o) * 0.3), o, 13, 'fogo')) D.abala(b, 'pesado', 1); }
    }, fim: () => larga(m) });
  } else if (k === 'serpes') {
    const dur = 6.6, c = frente(h, 5); let fecho = false, F = null;
    const S = Array.from({ length: 7 }, (_, i) => { const a = i * 0.8976 + h.rumo, r = (i % 2 ? 3 : 5) * Math.sqrt(R), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; return { x, z, y: chao(x, z, c.y), g: a, bote: 0, e: sorte(0.95, 1.3), espera: 0.5 + i * 0.13 }; });
    mag.ato(k, { c, S, dur }); j.diz('estrondo', { p: c });
    poe({ k, dur, passo: (dt, t) => {
      const rod = prende((t - (dur - 1.5)) / 1.1, 0, 1); brilha(c, A.cor, 1.1);
      S.forEach((s, i) => { const u = prende((t - i * 0.09) * 2.4, 0, 1); if (u > 0 && !s.saiu) { s.saiu = true; K.estilhaca(s, 1.5, 4, 0.85); K.empurra(s, 3, 1.1, 0.9); abala(0.25); }
        const alvo = rod > 0 ? null : bestas.vivas.filter((b) => b.est !== 'sobe' && longe(b.p, s) < 7).sort((a, q) => longe(a.p, s) - longe(q.p, s))[0];
        const quer = alvo ? Math.atan2(alvo.p.x - s.x, alvo.p.z - s.z) : Math.atan2(c.x - s.x, c.z - s.z); s.g += Math.atan2(Math.sin(quer - s.g), Math.cos(quer - s.g)) * Math.min(1, dt * 7); s.espera -= dt; s.bote = Math.max(0, s.bote - dt * 2.4);
        if (alvo && s.espera <= 0 && u >= 1) { s.espera = sorte(0.8, 1.15); s.bote = 1; const d = longe(alvo.p, s); if (d < 4.6 && bate(alvo, 0.95, s, 3)) trava(alvo, 0.45, 0.8); if (d < 4.6) { mag.ato('corvoFere', { q: { x: alvo.p.x, y: alvo.p.y + 1, z: alvo.p.z } }); } }
        if (rod > 0) { const a = Math.atan2(s.x - c.x, s.z - c.z) + dt * 4.5 * rod, r = longe(s, c) * (1 - dt * 1.6 * rod); s.x = c.x + Math.sin(a) * r; s.z = c.z + Math.cos(a) * r; }
      });
      if (rod > 0) { F ??= K.puxa({ ...c, y: c.y + 1.5 }, 9.5, 0.9, { dur: 1.2, giro: 1.1, sobe: 0.2 }); K.levanta(F, 1); for (const b of perto(c, 6.5, 5)) { const X2 = c.x - b.p.x, Z = c.z - b.p.z, q = Math.hypot(X2, Z); if (!b.c.nome && q > 0.6) { const ax = b.p.x, az = b.p.z; b.p.x += (X2 / q) * dt * 5; b.p.z += (Z / q) * dt * 5; sol.limita(b.p, ax, az); sol.afasta(b.p); } } }
      if (!fecho && t > dur - 0.45) { fecho = true; mag.ato('serpesFim', { c }); abala(1.4); j.pausaDeImpacto = 0.1; j.diz('domCai', { p: c }); for (const b of perto(c, 6.5, 5)) if (bate(b, 2.6, c, 12)) D.abala(b, 'pesado', 1); }
    }, fim: () => {} });
  } else if (k === 'fenda') {
    const dur = 5.4, c = frente(h, 11), t1 = 1.5, t2 = 2.7; let caiu = false, solo = 0; const F = K.puxa({ ...c, y: c.y + 4 }, 15, 0.5, { dur: t2, giro: 0.35, sobe: 0.7, treme: 0.5 });
    const ax = c.x - p.x, az = c.z - p.z, ad = Math.hypot(ax, az) || 1, ceu = { x: c.x + (ax / ad) * 9, y: c.y + 4.6, z: c.z + (az / ad) * 9 };
    mag.ato(k, { ceu, c, t1, t2, vista: () => Math.atan2(j.camara.c.position.x - ceu.x, j.camara.c.position.z - ceu.z) }); poe({ k, dur, passo: (dt, t) => {
      if (t < t2 && (solo -= dt) <= 0) { solo = 0.09; K.levanta(F, 1); }
      if (t < t2) {  if (t > t1) brilha(c, A.cor, 2); }
      else { if (!caiu) { caiu = true; mag.ato('fendaFim', { c }); abala(2.6); j.pausaDeImpacto = 0.16; F.on = false; K.empurra(c, 20, 1.7, 2.2); K.estilhaca(c, 8, 34, 1.7); ra.poe(c, 9, 'queimado', 20); ra.poe(c, 6, 'fenda', 16, [2.4, 0.9, 0.3]); j.diz('domCai', { p: c }); j.diz('estrondo', { p: c }); for (const b of perto(c, 15, 12)) if (bate(b, 7.5 - Math.min(4, longe(b.p, c) * 0.3), c, 15, 'fogo')) D.abala(b, 'pesado', 1); }
 }
    }, fim: () => {} });
  }
}
