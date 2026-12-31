// quest-escola.js — a Casa do Fundo em jogo: descer pelo poço, os quatro mestres e as aulas de lume, a defesa do salão e o Coro Submerso. Lá em baixo o relógio para.
import { comTraje } from './entities-guarda-roupa.js';
import * as T from 'three';
import { N, longe, sorte, prende, escolhe, ceuDe } from './core.js';
import { semente, SITIOS, alt } from './core-mapa.js';
import { ESCOLAS, precoApuro } from './quest-escolas.js';
import { POCOS } from './world-marca.js';
import { ESCOLA, CORO, AULAS, ergueEscola, ergueCoro, sino } from './world-escola.js';
import { ergueColegio } from './world-colegios.js';
import { Obra } from './world-oficina.js';
import { Figura, martelo, cajado } from './entities.js';
import { FEITICOS } from './entities-feiticos.js';
import { CORES } from './entities-magia.js';
import { cenaDescida, cenaCoro, cenaFim } from './quest-jornada.js';

export const POCO = { x: 9.5, z: -52 };
const MX = 10.4, MZ = 22.3, PI = Math.PI;
/** Os mestres: afogaram-se com a casa e continuaram a dar aula. */
export const MESTRES = {
  brasa: { nome: 'Tição, mestre da Brasa', k: ['centelha', 'roda'], forma: () => ({ h: 1.9, largo: 1.08, ombros: 1.08, pele: 0xc08a68, barba: 0x3a2a22, barbaL: 1.5, cabelo: ['solto', 0x3a2a22], roupa: 0x6a2a1a, roupa2: 0x32201a, manguito: 0x4a3626, saia: 0.6, barra: 0xd8782c, mao: martelo }), ola: 'Entra, entra. Pinga à vontade, aqui já ninguém repara. O fogo não morre debaixo de água: só fica teimoso.' },
  geada: { nome: 'Nívea, mestra da Geada', k: ['estilha', 'vidro'], forma: () => ({ mulher: true, h: 1.76, magro: 0.94, pele: 0xd8d0c8, cabelo: ['longo', 0xe8f0f4], roupa: 0x8fb0c4, roupa2: 0x4a6478, saia: 0.95, barra: 0xdff2fa, gola: 0xdff2fa, capa: 0x5a7a90, labios: 0x8a7a80 }), ola: 'Falas baixo e pisas com cuidado. Bom. O gelo é só água que resolveu ficar quieta. Aprende com ela.' },
  fundo: { nome: 'Lodo, mestre do Fundo', k: ['mare', 'sorve'], forma: () => ({ h: 1.7, largo: 1.12, barriga: 0.26, pele: 0xa89a7a, barba: 0x6a7a5a, barbaL: 2, roupa: 0x1f5248, roupa2: 0x18302c, saia: 0.95, barra: 0x8fb06a, chapeu: ['capuz', 0x1a443c], mao: cajado }), ola: 'Eu dizia-lhes sempre: a maré não empurra, pede licença muito depressa. Ninguém tomava nota.' },
  luar: { nome: 'Alva, mestra do Luar', k: ['veu', 'lua'], forma: () => ({ mulher: true, h: 1.68, pele: 0xb08868, cabelo: ['longo', 0x2a2630], roupa: 0xb8b4d4, roupa2: 0x5a5678, saia: 0.98, barra: 0xf0ecff, gola: 0xf0ecff, capa: 0x6a6690, labios: 0x8a4a4a }), ola: 'Ausenda era minha irmã. Antes de lhe chamares monstro, aprende a proteger-te do que ela sente.' },
};
for (const k in MESTRES) { const f = MESTRES[k].forma; MESTRES[k].forma = () => comTraje(f(), k); }
/** O que cada aula pede: quatro alvos, ou aguentar a mestra. */
const PROVA = { brasa: { n: 4, t: 'Acende as quatro velas com a Centelha' }, geada: { n: 4, t: 'Gela os quatro repuxos com a Estilha' }, fundo: { n: 4, t: 'Faz tocar os quatro sinos com a Maré' }, luar: { n: 5, t: 'Devolve cinco luas à mestra com o Véu' } };
const ONDAS = [[['afogado', 3], ['gelado', 1]], [['carpideira', 1], ['escudeiro', 2], ['rastejo', 2]], [['examinador', 1]]];

/** Corpo de aparição: aceso nas margens e a desfazer-se pelo meio. */
const fantasma = (m, c) => { const antes = m.onBeforeCompile, chave = m.customProgramCacheKey.call(m); m.onBeforeCompile = (s, r) => { antes.call(m, s, r); s.uniforms.fanC = { value: c }; s.fragmentShader = `uniform vec3 fanC;\n${s.fragmentShader.replace('#include <opaque_fragment>', 'float fanF = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 1.8); outgoingLight = outgoingLight * .7 + fanC * (.05 + .85 * fanF); diffuseColor.a *= .62 + .38 * fanF;\n#include <opaque_fragment>')}`; }; m.customProgramCacheKey = () => `${chave}fantasma`; m.needsUpdate = true; };

export class Escola {
  constructor(jogo) {
    this.j = jogo; this.o = null; this.casa = 0; this.mestres = {}; this.alvos = []; this.t = 0; this.aula = null; this.cerco = null; const C = jogo.cena, { x, z } = POCO, y = (this.yP = C.sol.chao({ x, y: 3, z })), o = new Obra(semente(61));
    // O poço da praça: ninguém se lembra de o ter aberto.
    o.em(x, y, z); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; o.bloco(0.78, 0.95, 0.5, Math.sin(a) * 1.55, 0.42, Math.cos(a) * 1.55, i % 3 ? 0x6e746c : 0x5b625e, 1, 0, a); o.bloco(0.84, 0.16, 0.66, Math.sin(a) * 1.55, 0.95, Math.cos(a) * 1.55, 0x8a8f86, 12, 0, a); } o.forma(new T.CircleGeometry(1.4, 24).rotateX(-PI / 2).translate(0, 0.62, 0), 0x5fe0c8, 10); for (const s of [-1, 1]) { o.bloco(0.26, 3.5, 0.26, s * 1.75, 1.75, 0, 0x43352b, 4); o.bloco(0.18, 0.95, 0.18, s * 1.4, 3, 0, 0x43352b, 4, 0, 0, s * 0.8); } o.bloco(4.3, 0.3, 0.34, 0, 3.55, 0, 0x43352b, 4); o.forma(sino(0.5).translate(0, 2.4, 0), 0x7a6238, 11, 3, 2); o.tubo(0.03, 0.03, 0.4, 0, 3.3, 0, 0x2c3436, 11, 5); o.fim(C); C.sol.por(x - 1.6, x + 1.6, y - 1, y + 1, z - 1.6, z + 1.6, { cam: false }); C.poeBrasa(x, y + 1.5, z, 0x5fe0c8, 34, 12, () => 0.7 + 0.3 * Math.sin(C.t * 1.7));
  }
  get J() { return this.j.p.jornada; }
  get dentro() { return !!this.o; }
  get coro() { return this.onde === 2; }
  get titulo() { return this.coro ? 'O Coro Submerso' : ESCOLAS[this.casa].nome; }
  get legenda() { return this.coro ? 'Os cantores de pedra ainda esperam pelo sinal. O dia espera lá em cima.' : `Feitiços aprendidos: ${this.j.feiticos.sabidos.length} de 8.${this.casa ? ` Apuros desta casa: ${Object.keys(this.J.apuro?.[this.casa] ?? {}).length} de 4.` : ''} O dia espera lá em cima.`; }
  hora() { return this.titulo; }
  aberta() { return this.j.p.fase === 'dia' && !(this.j.marca.dentro && this.j.marca.M.fase !== 'dia'); }

  // ---------- Entrar e sair ----------
  entra(filme = true, casa = 0) { const j = this.j, J = this.J; this.casa = J.casa = casa; if (casa) j.marca.R.dentro = 0; if (j.heroi.sela) j.heroi.desmonta(true); j.ermo.limpa(); this.ergue(1); const s = this.o.pontos.chega; this.#poe(s.x, s.z, 0); if (!casa) j.cavalo.poe(N.cavalo.casa.x, N.cavalo.casa.z, N.cavalo.casa.r); j.companhia?.junta(); j.diz('cripta', { escola: true }); j.diz('viagem', {}); const nova = !J.visto && !casa, E = ESCOLAS[casa]; if (!casa) J.visto = 1; if (nova && filme && !j.manual) j.filme.toca(cenaDescida(j), () => j.diz('lugar', { nome: E.nome, sub: E.sub })); else j.diz('lugar', { nome: E.nome, sub: E.sub }); }
  entraCoro() { const j = this.j; this.#desfaz(); this.ergue(2); const s = this.o.pontos.chega; this.#poe(s.x, s.z, 0); j.companhia?.junta(); j.diz('cripta', { escola: true }); j.diz('viagem', {}); if (!this.J.ausenda) { const vai = () => { this.#poe(s.x, s.z + 3, 0); this.#ausenda(); }; if (j.manual) vai(); else j.filme.toca(cenaCoro(j), vai); } }
  #poe(x, z, r) { const j = this.j, h = j.heroi; Object.assign(h.p, { x, z, y: 0 }); h.kx = h.kz = h.vxS = h.vzS = 0; h.rumo = r; h.f.rumo = null; j.camara.renova(r); }
  ergue(onde) { const j = this.j; this.#desfaz(); this.onde = onde; this.J.dentro = onde; this.o = onde === 2 ? ergueCoro(j.cena) : this.casa ? ergueColegio(j.cena, this.casa, ESCOLAS[this.casa].pedra, ESCOLAS[this.casa].tom) : ergueEscola(j.cena); j.cena.brumaDaCasa(this.casa); j.cena.paleta(onde === 2 ? 'coro' : this.casa ? `escola${this.casa}` : 'escola', true); this.k = 0; if (onde === 1) { for (const k in MESTRES) this.mestres[k] = this.#mestre(k); if (this.J.cerco && !this.casa) this.o.porta.value = 1; } }
  #mestre(k) { const F = MESTRES[k].forma(), n = this.casa; if (n) { const T0 = [0xc89a7c, 0x8a5a3c, 0xb98a6c, 0xd8c0b0, 0x9a6a4a], H = [0x2a1c14, 0x8a8076, 0x5a2a16, 0x16202c, 0xb8a078], q = 'brasa geada fundo luar'.split(' ').indexOf(k); F.pele = T0[(n + q * 2) % 5]; F.h *= 0.95 + ((n * 3 + q) % 5) * 0.025; if (F.cabelo) F.cabelo = [F.cabelo[0], H[(n * 2 + q) % 5]]; if (F.barba) F.barba = H[(n * 2 + q) % 5]; } const f = new Figura(F), c = new T.Color(AULAS[k].cor); f.mat.transparent = true; f.mat.opacity = 0.86; f.mat.emissive.copy(c).multiplyScalar(0.1); fantasma(f.mat, c); this.j.cena.s.add(f.no); const q = AULAS[k], p = { x: ESCOLA.x + q.x * (MX + 1.5), y: 0.14, z: ESCOLA.z + q.z + 1.1 }; return { k, f, p, r: -q.x * PI / 2, gesto: 0, c }; }
  #desfaz() { if (!this.o) return; this.j.bestas.limpa(); this.#fimAula(); for (const k in this.mestres) { const f = this.mestres[k].f; f.no.removeFromParent(); f.no.traverse((m) => { if (m.isMesh && !m.geometry.userData.fica && m !== f.mancha) m.geometry.dispose(); }); f.osso.dispose(); f.ossoC?.dispose(); } this.mestres = {}; this.cerco = null; this.canta = null; this.cantou = false; this.chefe = null; this.fimT = 0; this.o.desfaz(); this.o = null; this.j.feiticos.limpa(); }
  sai(poe = true) { if (!this.o) return; const j = this.j; j.ermo.limpa(); this.#desfaz(); this.J.dentro = 0; j.cena.paleta(`dia${ceuDe(j.p.noite)}`, true); if (poe) { const S = SITIOS[this.casa - 1]; if (S) { const x = S.x + POCOS.x, z = S.z + POCOS.z + 3.2; this.#poe(x, z, 0); j.heroi.p.y = alt(x, z); j.marca.perto(true); } else { this.#poe(POCO.x, POCO.z + 3.4, 0); j.heroi.p.y = this.yP; } j.companhia?.junta(); j.diz('viagem', {}); } }
  limpa() { this.#desfaz(); if (this.J) this.J.dentro = 0; }
  /** Partida salva lá dentro: o salão volta; o coro recomeça à porta. */
  retoma() { this.#desfaz(); this.casa = this.J?.casa ?? 0; if (this.J?.dentro) this.ergue(1); }
  aposRetoma() { if (!this.o) return; const h = this.j.heroi.p; if (Math.abs(h.x - ESCOLA.x) > MX + 7 || Math.abs(h.z - ESCOLA.z) > MZ) this.#poe(this.o.pontos.chega.x, this.o.pontos.chega.z, 0); }

  // ---------- Aulas ----------
  comeca(k, apuro = false) {
    const j = this.j, A = AULAS[k], s = A.x, X = ESCOLA.x, Z = ESCOLA.z, f = MESTRES[k].k[0]; this.#fimAula(); this.J.uso = f; this.J.sabe[f] = this.J.sabe[f] || 0.5; j.feiticos.treino = true; j.feiticos.volta = {}; const P = PROVA[k]; this.aula = { k, f, apuro, n: 0, t: 0, pausa: 1.5 }; this.mestres[k].gesto = 1;
    if (k !== 'luar') [[-3.4, -13.2], [3.6, -5.6], [-4, 2.9], [3.8, 11.6]].forEach(([x, z], i) => this.alvos.push(this.#alvo(k, X + x, Z + z + (k === 'fundo' ? 0.6 : 0), i))); j.vigilia.avisa(P.t); j.diz('aula', { k }); void s;
  }
  /** Um alvo de aula: castiçal, repuxo ou sino. Serve de alvo aos feitiços como se fosse uma besta. */
  #alvo(k, x, z, i) {
    const C = this.j.cena, g = new T.Group(), o = new Obra(semente(3)), a = { k, i, g, p: { x, y: 0, z }, hp: 1, c: { raio: 0.5, h: 1.9 }, v: 0, on: false }; if (k === 'brasa') { o.tubo(0.12, 0.42, 0.18, 0, 0.09, 0, 0x7a6238, 11, 10); o.tubo(0.06, 0.09, 1.2, 0, 0.75, 0, 0x7a6238, 11, 8); o.tubo(0.26, 0.1, 0.16, 0, 1.36, 0, 0x7a6238, 11, 12); o.tubo(0.13, 0.15, 0.42, 0, 1.62, 0, 0xd8ccb0, 0, 10); }
    else if (k === 'geada') { for (let q = 0; q < 9; q++) { const b = (q / 9) * PI * 2; o.bloco(0.5, 0.36, 0.26, Math.sin(b) * 0.66, 0.18, Math.cos(b) * 0.66, 0x8a9694, 1, 0, b); } o.forma(new T.CircleGeometry(0.6, 18).rotateX(-PI / 2).translate(0, 0.26, 0), 0x2a7a80, 10); }
    else { for (const s of [-1, 1]) o.bloco(0.12, 1.9, 0.12, s * 0.62, 0.95, 0, 0x43352b, 4); o.bloco(1.5, 0.14, 0.16, 0, 1.92, 0, 0x43352b, 4); }
    const m = o.fim(C); m.removeFromParent(); g.add(m); if (k === 'geada') { a.agua = new T.Mesh(new T.CylinderGeometry(0.1, 0.24, 2, 12, 5, true).translate(0, 1.2, 0), new T.MeshBasicMaterial({ color: 0x7fe8e0, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); const q = new Obra(semente(8)); for (let n = 0; n < 7; n++) q.forma(new T.ConeGeometry(0.16 + (n % 3) * 0.05, 1.3 + (n % 4) * 0.35, 5).translate(0, 0.6 + (n % 4) * 0.16, 0).rotateZ((n - 3) * 0.13).rotateY(n * 0.9), 0xcff2ff, 9); a.gelo = q.fim(C); a.gelo.removeFromParent(); a.gelo.visible = false; g.add(a.agua, a.gelo); } if (k === 'fundo') { const q = new Obra(semente(8)); q.forma(sino(0.42).translate(0, -0.72, 0), 0xa8843c, 11, 3, 2); a.sino = q.fim(C); a.sino.removeFromParent(); a.sino.matrixAutoUpdate = true; a.sino.position.y = 1.86; g.add(a.sino); }
    if (k === 'brasa') { a.fogo = C.poeTochas([{ x, y: 1.95, z, forca: 0.9 }]); a.fogo.visible = false; } a.luz = C.poeBrasa(x, 2, z, AULAS[k].cor, 60, 12, () => a.v); g.position.set(x, 0, z); C.s.add(g); a.col = C.sol.por(x - 0.35, x + 0.35, -1, k === 'geada' ? 0.4 : 1.6, z - 0.35, z + 0.35, { cam: false }); return a;
  }
  #fimAula() { const C = this.j.cena; for (const a of this.alvos) { a.g.removeFromParent(); a.g.traverse((m) => m.geometry?.dispose()); a.fogo?.removeFromParent(); a.fogo?.geometry.dispose(); C.brasas = C.brasas.filter((b) => b !== a.luz); C.sol.tira(a.col); } if (this.alvos.length) C.focoT = 0; this.alvos = []; if (this.aula) { const f = this.aula.f, J = this.J; if (J.sabe[f] === 0.5) { delete J.sabe[f]; J.uso = this.j.feiticos.sabidos[0] ?? null; } } this.aula = null; this.j.feiticos.treino = false; }
  #acerta(a) { if (a.on) return; a.on = true; a.hp = 0; const A = this.aula ?? this.canta, j = this.j, q = { x: a.p.x, y: 1.4, z: a.p.z }, F = FEITICOS[A.f]; A.n++; if (a.fogo) a.fogo.visible = true; if (a.gelo) { a.gelo.visible = true; a.agua.visible = false; } a.bal = 1; j.cena.efe.onda(a.p, 2, F.luz, 0.5); j.cena.efe.solta(q.x, q.y + 0.4, q.z, 30, F.luz, { f: 3, tam: 0.12, vida: 0.8, sobe: 2, forma: 1 }); j.diz('alvoAula', { p: a.p, k: A.k, n: A.n }); }
  #ensina(dt) {
    const A = this.aula, j = this.j, h = j.heroi, B = j.bestas, V = j.feiticos; A.t += dt;
    if (A.k === 'brasa' || A.k === 'geada') { for (const t of B.tiros.l) if (t.amigo && t.feitico === A.f) for (const a of this.alvos) if (!a.on && Math.hypot(t.x - a.p.x, t.z - a.p.z) < 0.95 && t.y < 3) this.#acerta(a); }
    else if (A.k === 'fundo') { const o = V.vaga; if (o) for (const a of this.alvos) if (!a.on && longe(a.p, o) < 2.9) this.#acerta(a); }
    else if ((A.pausa -= dt) <= 0) { A.pausa = 1.5; const m = this.mestres.luar; m.gesto = 1; const o = { x: m.p.x - 1, y: 1.9, z: m.p.z }; B.tiros.atira('orbe', o, { x: h.p.x, y: h.p.y + 1.1, z: h.p.z }, { dano: 2, guia: 1.6, vel: 8, cor: [1.7, 1.8, 2.6], dono: null }); j.diz('conjura', { p: m.p }); }
    if (A.n >= PROVA[A.k].n && A.apuro) { const J = this.J, k = A.k, f = A.f; this.#fimAula(); j.p.ermo.ouro = Math.max(0, j.p.ermo.ouro - precoApuro(this.casa)); ((J.apuro ??= {})[this.casa] ??= {})[k] = 1; J.uso = f; j.feiticos.volta = {}; j.saque.xp(90 + this.casa * 40); this.mestres[k].gesto = 1.5; j.diz('feiticoNovo', { k: f, nome: `Apuro de ${SITIOS[this.casa - 1].nome}: ${AULAS[k].nome}` }); return; }
    if (A.n >= PROVA[A.k].n) { const f = A.f, k = A.k; this.J.sabe[f] = 1; this.#fimAula(); j.feiticos.aprende(f); j.saque.xp(60); this.mestres[k].gesto = 1.5; j.jornada?.aprendeu(f); }
  }
  /** A meio do combate, Ausenda canta e nada lhe toca: é preciso responder-lhe com os três sinos do coro. */
  #coroCanta(dt) {
    const j = this.j, b = this.chefe, h = j.heroi, V = j.feiticos, K = this.canta; if (!b) return;
    if (!K) { if (b.hp > 0 && !this.cantou && b.furia) { this.cantou = true; b.m.canta = true; b.m.dito = 0; this.canta = { k: 'fundo', f: 'mare', n: 0, t: 0 }; for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; this.alvos.push(this.#alvo('fundo', CORO.x + Math.sin(a) * 13, CORO.z + Math.cos(a) * 13, i)); } j.vigilia.avisa('Ela canta. Toca os três sinos do coro para lhe partir a voz.', true); j.diz('cantoBoss', { p: b.p }); } return; }
    if (b.m.canta) b.pod += dt * 0.6; if ((b.m.dito = (b.m.dito ?? 0) - dt * 0.3) < 0) b.m.dito = 0; if ((K.t += dt) > 4 && K.n < 3) { K.t = 0; j.diz('cantoBoss', { p: b.p }); }
    const lanca = /^(golpe|forte)/.test(h.acao ?? '') && h.deu, dx = Math.sin(h.rumo), dz = Math.cos(h.rumo); for (const a of this.alvos) { if (a.on) continue; const x = a.p.x - h.p.x, z = a.p.z - h.p.z, d = Math.hypot(x, z); if ((lanca && d < 2.9 && x * dx + z * dz > 0) || (V.vaga && longe(a.p, V.vaga) < 2.9) || j.bestas.tiros.l.some((t) => t.amigo && Math.hypot(t.x - a.p.x, t.z - a.p.z) < 1.1 && t.y < 3.4)) this.#acerta(a); }
    if (K.n >= 3) { if (!K.fim) { K.fim = 1.1; b.m.canta = false; if (b.hp > 0) j.bestas.atordoa(b, 5); j.cena.efe.onda(b.p, 9, [0.4, 1.8, 1.5], 0.9); j.diz('estilhaca', { p: b.p }); j.vigilia.avisa('A voz partiu-se. Agora!'); } else if ((K.fim -= dt) <= 0) { this.canta = null; this.#fimAula(); } }
  }
  /** O Véu devolveu um tiro: na aula de Alva é isso que conta. */
  refletiu() { const A = this.aula; if (A?.k === 'luar') { A.n++; this.j.diz('alvoAula', { p: this.j.heroi.p, k: 'luar', n: A.n }); } }
  fala(k) {
    const j = this.j, M = MESTRES[k], [a, b] = M.k, J = this.J, P = j.p, casa = this.casa, meu = casa ? ESCOLAS[casa].mestres[k] : null, Fa = FEITICOS[a], Fb = FEITICOS[b], sabe = J.sabe[a] === 1, o = []; if (!sabe) o.push({ t: `Aprender ${Fa.nome}`, sub: Fa.diz, ok: true, f: () => { this.comeca(k); return null; } });
    else { if (J.sabe[b]) { for (const f of [a, b]) o.push({ t: J.uso === f ? `${FEITICOS[f].nome} está pronto na mão` : `Preparar ${FEITICOS[f].nome}`, sub: FEITICOS[f].diz, ok: J.uso !== f, f: () => { j.feiticos.troca(f); return null; } }); } else { const nv = P.rpg.nivel >= Fb.nivel, oo = P.ermo.ouro >= Fb.ouro; o.push({ t: `Aprender ${Fb.nome}`, sub: nv && oo ? `${Fb.diz} Custa ${Fb.ouro} moedas.` : `${Fb.diz} Pede nível ${Fb.nivel} e ${Fb.ouro} moedas.`, ok: nv && oo, f: () => { P.ermo.ouro -= Fb.ouro; j.feiticos.aprende(b); this.mestres[k].gesto = 1.5; j.saque.xp(80); return null; } }); } if (casa) { const c = precoApuro(casa), tem = J.apuro?.[casa]?.[k], q = { t: `${tem ? 'Já sabes o' : 'Aprender o'} apuro de ${SITIOS[casa - 1].nome}`, sub: tem ? `${Fa.nome} e ${Fb.nome} batem mais forte para sempre.` : `${Fa.nome} e ${Fb.nome}: mais 16 % de força e recarga mais curta. Custa ${c} moedas.`, ok: !tem && P.ermo.ouro >= c, f: () => { this.comeca(k, true); return null; } }; if (tem) o.push(q); else o.unshift(q); } o.push({ t: 'Repetir a aula', sub: 'Só para afinar a mão.', ok: true, f: () => { this.comeca(k); return null; } }); }
    return { nome: meu?.[0] ?? M.nome, texto: meu ? meu[1] : sabe ? { brasa: 'Outra vez tu! Já queimaste as sobrancelhas? Não? Então ainda não praticaste.', geada: 'A tua mão já não treme. A minha demorou onze anos.', fundo: 'Ouve o tanque. Está a contar as tuas passadas. Gosta de ti, coisa rara.', luar: J.ausenda ? 'O sino calou-se. Obrigada por não teres mentido à minha irmã.' : 'Ela sabe que estás aqui. Tocou uma nota fora do sítio.' }[k] : M.ola, o };
  }

  // ---------- A noite do exame: o salão é atacado ----------
  defende() { const j = this.j; this.#fimAula(); this.cerco = { i: -1, t: 2.5 }; j.vigilia.avisa('Os vidros rangem. Ela mandou-os entrar.', true); j.diz('badalada', { p: j.heroi.p }); }
  #cerca(dt) {
    const c = this.cerco, j = this.j, B = j.bestas, h = j.heroi; if (B.vivas.length || B.l.some((b) => b.est === 'morta' && b.c.nome)) return; if ((c.t -= dt) > 0) return; c.i++; c.t = 2.2;
    if (c.i >= ONDAS.length) { this.cerco = null; this.J.cerco = 1; j.saque.xp(180); j.saque.runa(escolhe(['fogo', 'gelo'])); j.vigilia.avisa('O salão aguentou. A porta do coro acendeu-se.'); j.diz('selo', { p: this.o.pontos.coro }); j.jornada?.revê(); return; } j.diz('trompa', {}); const nv = 2 + j.p.noite * 0.7 + j.p.rpg.nivel * 0.18;
    for (const [t, n] of ONDAS[c.i]) for (let i = 0; i < n; i++) { let x = 0, z = 0; for (let q = 0; q < 30; q++) { x = ESCOLA.x + sorte(-5.6, 5.6); z = ESCOLA.z + (t === 'examinador' ? 9 : sorte(-15, 13)); if (Math.hypot(x - ESCOLA.x, z - ESCOLA.z) > 4.6 && Math.hypot(x - h.p.x, z - h.p.z) > 5) break; } const b = B.nasce(t, x, z, t !== 'examinador', { id: 'escola', x: ESCOLA.x, z: ESCOLA.z, r: 9, y: 0, nv }); if (b) { b.zanga = 40; j.cena.efe.solta(x, 3, z, 26, [0.4, 1, 0.95], { f: 2, tam: 0.24, vida: 0.9, sobe: -2 }); } if (b && t === 'examinador') j.diz('chefeSurge', { b }); } j.diz('estilhaca', { p: h.p }); if (c.i < 2) j.vigilia.avisa(c.i ? 'Segunda chamada.' : 'Primeira chamada.', true);
  }
  #ausenda() { const j = this.j, d = this.o.pontos.dona, b = j.bestas.nasce('ausenda', d.x, d.z, false, { id: 'escola', x: d.x, z: d.z, r: 6, y: 0, nv: 2.5 + j.p.rpg.nivel * 0.22 }); if (!b) return; b.c.hp *= 1.5; b.hp = b.c.hp; b.zanga = 999; this.chefe = b; j.ermo.chefe = b; j.diz('chefeSurge', { b }); }
  morreu(b) { if (!this.o) return; if (b.t === 'ausenda' && !this.J.ausenda) { const j = this.j; this.J.ausenda = 1; for (const x of j.bestas.vivas) if (x !== b) j.bestas.fere(x, 999, b.p, 1); j.diz('senhorCaiu', { p: b.p }); this.fimT = 3.4; } }
  /** As bestas ficam dentro do salão ou do coro. */
  segura(b) { const p = b.p; if (this.coro) { const d = Math.hypot(p.x - CORO.x, p.z - CORO.z), r = CORO.r - 0.8; if (d > r) { p.x = CORO.x + ((p.x - CORO.x) / d) * r; p.z = CORO.z + ((p.z - CORO.z) / d) * r; b.kx = b.kz = 0; } } else { p.x = prende(p.x, ESCOLA.x - MX, ESCOLA.x + MX); p.z = prende(p.z, ESCOLA.z - MZ, ESCOLA.z + MZ); } }

  passo(dt) {
    if (!this.o) return; this.t += dt; const h = this.j.heroi, p = h.p; if (this.coro) { const d = Math.hypot(p.x - CORO.x, p.z - CORO.z), r = CORO.r - 0.5; if (d > r) { p.x = CORO.x + ((p.x - CORO.x) / d) * r; p.z = CORO.z + ((p.z - CORO.z) / d) * r; } this.#coroCanta(dt); if (this.fimT > 0 && (this.fimT -= dt) <= 0) this.#venceu(); } if (this.aula) this.#ensina(dt); if (this.cerco) this.#cerca(dt);
  }
  #venceu() { const j = this.j, fim = () => { j.jornada?.acaba(); }; j.bestas.limpa(); if (j.manual) fim(); else j.filme.toca(cenaFim(j), fim); }
  sugere(h, poe, l) {
    const j = this.j, antes = (n) => { if (l.length > n) l.at(-1).antes = 2; }; if (!this.o) { if (longe(POCO, h.p) < 5 && !h.sela) { const a = this.aberta(), n = l.length; poe({ x: POCO.x, y: this.yP, z: POCO.z }, 3.4, a ? 'Descer ao poço' : 'O poço só abre de dia', () => this.entra(), a); antes(n); } const m = j.marca; if (m.o && !h.sela) { const S = SITIOS[m.k], p = { x: S.x + POCOS.x, y: 0, z: S.z + POCOS.z }; if (longe(p, h.p) < 5) { const a = this.aberta(), n = l.length, E = ESCOLAS[m.k + 1]; poe(p, 3.4, a ? `Descer: ${E.nome}` : 'A escola só abre de dia', () => this.entra(true, m.k + 1), a); antes(n); } } return; }
    const o = this.o.pontos, luta = j.bestas.vivas.length > 0; if (this.coro) { if (!luta && !(this.fimT > 0)) poe(o.volta, 3, 'Voltar ao salão', () => { this.ergue(1); this.#poe(this.o.pontos.coro.x, this.o.pontos.coro.z - 5.5, PI); j.heroi.p.y = 0.9; j.companhia?.junta(); j.diz('viagem', {}); }); return; }
    if (this.cerco) return; if (this.aula) { for (const k in this.mestres) { const m = this.mestres[k]; if (m.k === this.aula.k) poe(m.p, 2.4, 'Deixar a aula', () => this.#fimAula()); } return; }
    for (const k in this.mestres) { const m = this.mestres[k], n = l.length; poe(m.p, 2.8, `Falar: ${this.casa ? ESCOLAS[this.casa].mestres[k][0] : MESTRES[k].nome}`, () => j.diz('fala', this.fala(k))); antes(n); } poe(o.volta, 3.2, 'Subir pelo poço', () => this.sai()); const J = this.J; if (this.casa) return; if (J.cerco) poe({ ...o.coro, y: 0.9 }, 3, J.ausenda ? 'Entrar no Coro Submerso' : 'Entrar no Coro. Ausenda espera', () => this.entraCoro()); else if (longe(o.coro, h.p) < 4) poe({ ...o.coro, y: 0.9 }, 3, 'A porta do coro está apagada', () => {}, false); if (j.jornada?.podeDefender()) poe({ x: ESCOLA.x, y: 0.9, z: ESCOLA.z + 17.2 }, 2.6, 'Tocar o sino e chamar o exame', () => this.defende());
  }
  rumo() {
    const o = this.o.pontos, A = this.aula, h = this.j.heroi.p; if (this.coro) { const b = this.chefe, K = this.canta, s = K && K.n < 3 && this.alvos.filter((q) => !q.on).sort((x, y) => longe(x.p, h) - longe(y.p, h))[0]; return s ? { t: `Toca os sinos do coro: ${K.n} de 3`, x: s.p.x, z: s.p.z } : b?.hp > 0 ? { t: 'Cala o sino de Ausenda', x: b.p.x, z: b.p.z } : { t: 'Volta ao salão', ...o.volta }; } if (A) { const a = this.alvos.filter((q) => !q.on).sort((x, y) => longe(x.p, h) - longe(y.p, h))[0], m = this.mestres[A.k].p; return { t: `${PROVA[A.k].t}: ${A.n} de ${PROVA[A.k].n}`, x: a?.p.x ?? m.x, z: a?.p.z ?? m.z }; } if (this.cerco) { const b = this.j.bestas.vivas[0]; return { t: 'Defende o salão', x: b?.p.x ?? o.tanque.x, z: b?.p.z ?? o.tanque.z }; }
    if (this.casa) { const k = Object.keys(MESTRES).find((q) => !this.J.apuro?.[this.casa]?.[q]), m = k && this.mestres[k]?.p; return m ? { t: `Aprende o apuro desta casa: ${ESCOLAS[this.casa].mestres[k][0]}`, x: m.x, z: m.z } : { t: 'Sobe pelo poço', x: o.volta.x, z: o.volta.z }; }
    return this.j.jornada?.rumoDentro(o) ?? null;
  }
  pontoMestre(k) { return this.mestres[k]?.p ?? null; }

  anima(dt) {
    const o = this.o; if (!o) return; const t = this.j.cena.t, h = this.j.heroi.p; if (o.porta) o.porta.value += ((this.J.cerco && !this.casa ? 1 : 0) - o.porta.value) * Math.min(1, dt * 0.8);
    for (const k in this.mestres) { const m = this.mestres[k], perto = longe(m.p, h) < 8; m.gesto = Math.max(0, m.gesto - dt); m.f.anda(dt, 0); if (m.gesto > 0) m.f.age('conjura', Math.min(1, m.gesto * 1.6)); m.f.no.userData.v = 0.7; m.f.anima(dt, { x: m.p.x, y: m.p.y + Math.sin(t * 1.3 + m.p.z) * 0.05, z: m.p.z }, perto ? Math.atan2(h.x - m.p.x, h.z - m.p.z) : m.r, 6); m.f.mat.emissive.copy(m.c).multiplyScalar(0.09 + 0.03 * Math.sin(t * 2 + m.p.x) + m.gesto * 0.16); if (m.gesto > 0.2 && Math.random() < 0.5) this.j.cena.efe.solta(m.p.x + sorte(-0.4, 0.4), 2.3, m.p.z + sorte(-0.4, 0.4), 1, FEITICOS[MESTRES[k].k[0]].luz, { f: 0.6, tam: 0.12, vida: 0.8, sobe: 1.5, forma: 1 }); }
    for (const a of this.alvos) { a.v += ((a.on ? 1 : 0.22) - a.v) * Math.min(1, dt * 3); if (a.agua?.visible) { a.agua.scale.set(1 + Math.sin(t * 9 + a.i) * 0.12, 0.9 + Math.sin(t * 5 + a.i) * 0.14, 1 + Math.cos(t * 8 + a.i) * 0.12); if (Math.random() < 0.4) this.j.cena.efe.solta(a.p.x, 2, a.p.z, 1, [0.5, 1.2, 1.1], { f: 0.9, tam: 0.1, vida: 0.6, sobe: 1.4 }); } if (a.sino) { a.bal = Math.max(0, (a.bal ?? 0) - dt * 0.35); a.sino.rotation.x = Math.sin(t * 7) * 0.7 * a.bal; } }
  }
  /** Planta no pergaminho. */
  desenha(x, lado) {
    const c = this.coro, O = c ? CORO : ESCOLA, k = lado / (c ? 58 : 62), X = (a) => lado / 2 - (a - O.x) * k, Z = (b) => lado / 2 - (b - O.z) * k, cor = (a) => { x.fillStyle = a; }, ret = (x0, x1, z0, z1) => x.fillRect(X(O.x + x1), Z(O.z + z1), (x1 - x0) * k, (z1 - z0) * k), bola = (p, q, r) => { cor(q); x.beginPath(); x.arc(X(p.x), Z(p.z), r * k, 0, 7); x.fill(); }; x.globalCompositeOperation = 'source-over'; cor('#24343a'); x.fillRect(0, 0, lado, lado);
    if (c) { bola(O, '#6b7f7c', 28); bola(O, '#c2b48c', 22); bola(O, '#8fa39a', 9); } else { cor('#c2b48c'); ret(-11, 11, -23, 23); for (const a in AULAS) { const q = AULAS[a]; cor('#a89868'); ret(q.x > 0 ? 11 : -18.4, q.x > 0 ? 18.4 : 11 * -1, q.z - 3.3, q.z + 3.3); bola({ x: O.x + q.x * 15, z: O.z + q.z }, `#${q.cor.toString(16).padStart(6, '0')}`, 1.3); } cor('#5b4a33'); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) bola({ x: O.x + s * 7.2, z: O.z - 17.5 + i * 5.667 }, '#5b4a33', 0.7); bola(O, '#4a8a88', 3.2); cor('#8a7a52'); ret(-6, 6, 15, 23); bola({ x: O.x, z: O.z + 22 }, '#2b3a40', 1.6); } bola(this.o.pontos.volta, '#4a6f8a', 0.9); return [X, Z];
  }
}
void CORES;
