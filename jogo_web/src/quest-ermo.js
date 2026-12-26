// quest-ermo.js — o mundo aberto em jogo: lugares guardados, fogueiras de vigia, arcas, gente perdida, ofícios da cidade e os três badalos da Sé.
import * as T from 'three';
import { N, longe, sorte, escolhe, prende } from './core.js';
import { LUGARES, LUGAR, REGIOES, MAPA, alt, aEstrada, bosque, regiao, semente, naCidade, naCave } from './core-mapa.js';
import { Figura, OFICIOS, GENTE } from './entities.js';
import { Obra } from './world-oficina.js';
import { MELHORIAS } from './quest.js';
import { gera, RARIDADES, REFORCO, ENCOMENDAS, VETERANOS, PERIGO, XP, ESPACOS } from './quest-itens.js';
import { RUNAS } from './quest-talentos.js';

export const ermoNovo = () => ({ cripta: null, caminho: null, loja: null, marca: null, acesos: {}, vistos: {}, limpos: {}, arcas: {}, salvos: {}, colhidos: {}, cavados: {}, celas: {}, grelha: 64, boatos: {}, badalos: [], sinos: [], ferro: 0, ouro: 0, ultimo: null, falou: false });
/** Quem guarda cada lugar; `chefe` traz um badalo. */
const GUARDAS = {
  cruz: [['enforcado', 2]], moinho: [['afogado', 2], ['rastejo', 1]], areal: [['afogado', 4], ['rastejo', 1]], valas: [['afogado', 3], ['rastejo', 2]], carvao: [['enforcado', 2], ['rastejo', 1]], lancas: [['lanceiro', 3], ['casco', 1]],
  dentes: [['enforcado', 3], ['lanceiro', 1]], nau: [['afogado', 3], ['casco', 1]], ermida: [['rastejo', 3]], breu: [['mae', 1], ['enforcado', 3]], abadia: [['abade', 1], ['afogado', 3]], torre: [['alcaide', 1], ['lanceiro', 3]],
  estalagem: [['arqueiro', 2], ['afogado', 2]], farol: [['afogado', 3], ['carpideira', 1]], lumes: [['rastejo', 3], ['carpideira', 1], ['afogado', 1]], mina: [['escudeiro', 2], ['arqueiro', 2]], colosso: [['escudeiro', 2], ['casco', 1], ['arqueiro', 2]], corvos: [['enforcado', 3], ['arqueiro', 2]],
  aldeia: [['afogado', 4], ['carpideira', 1]], gigante: [['gelado', 3], ['lanceiro', 2]], brasal: [['brasido', 3], ['escudeiro', 2]], convento: [['viuva', 1], ['gelado', 3]], fornalha: [['fundidor', 1], ['brasido', 3]], reis: [['rei', 1], ['escudeiro', 2], ['arqueiro', 2]],
};
/** Senhores de longe: não têm badalo, mas guardam runas e relíquias. Só se vencem uma vez. */
const SEDE = { convento: [0, 1], fornalha: [0, -1], reis: [0, 2] };
export const BADALOS = { abadia: { nome: 'badalo da Penitência', p: [0, 8.6] }, breu: { nome: 'badalo da Colheita', p: [0, -1.5] }, torre: { nome: 'badalo da Guerra', p: [-5, -4] } };
const senhor = (id) => id in BADALOS || id in SEDE;
/** Bestas que se juntam a quem anda de noite, por região. */
const RONDA = { breu: ['enforcado', 'enforcado', 'carpideira'], lancas: ['lanceiro', 'arqueiro', 'afogado'], neve: ['gelado', 'gelado', 'rastejo'], brasa: ['brasido', 'brasido', 'escudeiro'], lumes: ['rastejo', 'carpideira', 'afogado'], reis: ['escudeiro', 'arqueiro', 'enforcado'], serra: ['enforcado', 'lanceiro', 'arqueiro'], costa: ['afogado', 'afogado', 'arqueiro'] };
const ARCAS = [['cruz', -6, 5, { turfa: 4, pao: 2 }], ['moinho', 9, 5, { pao: 4 }], ['areal', 13, 13, { ferro: 2, turfa: 5 }], ['areal', -16, -8, { pao: 3, ervas: 1 }], ['valas', -8, 6, { ferro: 2, ervas: 1 }], ['breu', 7, 12, { ervas: 3, ferro: 1 }], ['carvao', 6, 7, { turfa: 12 }], ['lancas', 10, 12, { ferro: 3 }], ['lancas', -22, -6, { ferro: 2, pao: 2 }], ['abadia', 4, 11.8, { ervas: 3, ferro: 1 }], ['abadia', 22, 14, { pao: 3 }], ['torre', -8, 3, { ferro: 4 }], ['torre', 13, -13, { turfa: 8, pao: 2 }], ['dentes', 4, -3, { ervas: 2, ferro: 2 }], ['nau', 6, 5, { turfa: 6, pao: 4 }], ['ermida', 5, 3, { ervas: 2, pao: 2 }],
  ['estalagem', -8, 7.4, { pao: 5, ouro: 25 }], ['farol', 0, -2.95, { ferro: 3, ouro: 60 }, 19.17], ['farol', 5, 7, { turfa: 6, ouro: 20 }], ['lumes', 4, 12, { ervas: 5, ouro: 30 }], ['mina', 3.6, 6.8, { ferro: 6, ouro: 40 }], ['mina', 6, -4, { ferro: 3, ouro: 15 }], ['colosso', 1, 16, { ferro: 3, ouro: 50 }], ['colosso', -18, 4, { ouro: 45 }], ['corvos', 0, 5, { ouro: 55, ervas: 1 }], ['aldeia', 14, 5.2, { pao: 4, ouro: 40 }, 0.82], ['aldeia', -3, -8.4, { ouro: 35, ervas: 2 }, 0.82],
  ['gigante', 0, -20, { ferro: 4, ouro: 50 }], ['brasal', 9, 17, { ferro: 5, ouro: 60 }], ['brasal', -20, 10, { ouro: 45 }], ['convento', -8, -8, { ervas: 4, ouro: 60 }], ['convento', 9, 3, { ouro: 70 }], ['fornalha', -8.5, 2.4, { ferro: 8, ouro: 70 }], ['reis', -4, 24, { ouro: 120 }, 1.86], ['reis', 16, -22, { ferro: 3, ouro: 50 }]];
const PERDIDOS = {
  moinho: { p: [3, -7], g: ['campones'], n: 2, diz: 'O moleiro cego e a filha saem do sótão.' }, areal: { p: [2, 9], g: ['camponesa', 'crianca'], n: 2, diz: 'Mãe e filho seguem pela estrada, sem olhar para trás.' }, carvao: { p: [3, 7], g: ['campones', 'campones'], n: 2, diz: 'Dois carvoeiros pegam nos machados e vão para a Portagem.' },
  lancas: { p: [16, 4], g: ['soldado', 'soldado'], n: 2, diz: 'Dois besteiros da guarda velha voltam para a muralha.', besta: true }, ermida: { p: [-4.6, -4], g: ['monja'], n: 1, diz: 'A irmã leva o relicário e o que resta das ervas.', ervas: 2 }, nau: { p: [-7, 4], g: ['mercador'], n: 1, diz: 'O piloto da nau promete ferro a quem o acolher.', ferro: 2 },
  estalagem: { p: [6, 7], g: ['camponesa', 'campones'], n: 2, diz: 'Os criados da estalagem levam o que resta da despensa.', pao: 3 }, farol: { p: [5, -5], g: ['campones'], n: 1, diz: 'O ajudante do faroleiro ainda sabe acender uma luz.', ouro: 25 }, mina: { p: [-7, 4], g: ['campones', 'campones'], n: 2, diz: 'Dois mineiros saem para a luz com os sacos cheios.', ferro: 4 },
  colosso: { p: [8, -9], g: ['mercador'], n: 1, diz: 'O canteiro diz que a estátua ainda não acabou de cair.', ouro: 40 }, corvos: { p: [5, -4], g: ['soldado'], n: 1, diz: 'O vigia do passo desce, com os olhos ainda no céu.', besta: true }, brasal: { p: [8, -10], g: ['camponesa', 'crianca', 'camponesa'], n: 3, diz: 'Três de Brasal deixam as cinzas para trás.' }, gigante: { p: [9, -9], g: ['monja'], n: 1, diz: 'A eremita dos ossos aceita, por fim, um teto.', ervas: 3 },
};
const NOMES = { turfa: 'turfa', pao: 'pão', ervas: 'ervas', ferro: 'ferro', ouro: 'moedas' };

export class Ermo {
  constructor(jogo) { this.j = jogo; this.grupos = {}; this.t = 0; this.emb = 10; this.reg = 'portagem'; this.fig = {}; this.#planta(); }
  get E() { return this.j.p.ermo; }

  /** Arcas, badalos, ervas e turfeiras: o que se apanha. */
  #planta() {
    const s = this.j.cena.s, caixa = (tampa) => { const o = new Obra(semente(9)); if (tampa) { o.bloco(1.06, 0.2, 0.66, 0, 0.1, 0.33, 0x6b4a2e, 4); for (const x of [-0.4, 0.4]) o.bloco(0.1, 0.24, 0.7, x, 0.1, 0.33, 0x3a4040); o.bloco(0.16, 0.2, 0.06, 0, 0.02, 0.68, 0xb89a55); } else { o.bloco(1, 0.52, 0.62, 0, 0.26, 0, 0x5c3f27, 4); for (const x of [-0.4, 0.4]) o.bloco(0.1, 0.54, 0.66, x, 0.27, 0, 0x3a4040); } const m = o.fim(this.j.cena); m.removeFromParent(); m.matrixAutoUpdate = true; return m; }, base = caixa(false), tampa = caixa(true);
    this.arcas = ARCAS.map(([id, dx, dz, premio, dy], i) => { const l = LUGAR[id], x = l.x + dx, z = l.z + dz, y = dy ? l.y + dy : alt(x, z), g = new T.Group(), a = base.clone(), b = tampa.clone(); b.position.set(0, 0.52, -0.33); g.add(a, b); g.position.set(x, y - 0.04, z); g.rotation.y = Math.atan2(l.x + l.fogo[0] - x, l.z + l.fogo[1] - z); s.add(g); this.j.cena.sol.por(x - 0.45, x + 0.45, y - 1, y + 0.7, z - 0.4, z + 0.4, { cam: false }); return { i, id, g, b, premio, x, y, z }; });
    this.badalos = Object.entries(BADALOS).map(([id, b]) => { const l = LUGAR[id], o = new Obra(semente(3)); o.tubo(0.05, 0.06, 0.9, 0, 0.45, 0, 0x8a6a35); o.forma(new T.SphereGeometry(0.2, 14, 10).scale(1, 1.25, 1), 0xb89a55); const m = o.fim(this.j.cena); m.matrixAutoUpdate = true; const x = l.x + b.p[0], z = l.z + b.p[1], h = new T.Mesh(new T.RingGeometry(0.5, 0.62, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffc870, transparent: true, opacity: 0.8 })); h.position.y = -0.75; m.add(h); const q = { id, m, x, y: alt(x, z), z, nome: b.nome }; this.j.cena.poeBrasa(x, q.y + 1.2, z, 0xffc870, 26, 10, () => (m.visible ? 0.8 : 0)); return q; });
    const r = semente(505), margem = (x, z) => aEstrada(x, z) > 7 && aEstrada(x, z) < 42 && alt(x, z) > 0.4 && alt(x, z) < 40 && bosque(x, z) > 0.02;
    this.ervas = []; for (let i = 0; this.ervas.length < 110 && i < 20000; i++) { const x = (r() - 0.5) * 900, z = r() * 700 + 90; if (margem(x, z)) this.ervas.push({ x, z, y: alt(x, z) }); } this.turfeiras = []; for (let i = 0; this.turfeiras.length < 18 && i < 9000; i++) { const x = (r() - 0.5) * 300, z = r() * 86 + 4, y = alt(x, z); if (y > -0.62 && y < 0.35 && Math.abs(x) > 13 && LUGARES.every((l) => Math.hypot(l.x - x, l.z - z) > l.r * 0.9) && this.turfeiras.every((t) => Math.hypot(t.x - x, t.z - z) > 16)) this.turfeiras.push({ x, y, z }); }
    const im = (o, l) => { const m = o.fim(this.j.cena, { sombra: false }); m.removeFromParent(); const g = new T.InstancedMesh(m.geometry, m.material, l.length); g.frustumCulled = false; s.add(g); return g; }, f = new Obra(semente(1)), t = new Obra(semente(2)); for (let i = 0; i < 6; i++) { const a = i * 1.05; f.bloco(0.05, 0.5, 0.02, Math.cos(a) * 0.14, 0.24, Math.sin(a) * 0.14, 0x44563a, 0, 0.3 * Math.sin(a), 0, -0.3 * Math.cos(a)); f.forma(new T.OctahedronGeometry(0.075).translate(Math.cos(a) * 0.24, 0.53, Math.sin(a) * 0.24), 0xb8f0d8); } for (let i = 0; i < 9; i++) t.bloco(0.5, 0.22, 0.32, ((i % 3) - 1) * 0.54, 0.12 + ((i / 3) | 0) * 0.22, (i % 2) * 0.12, 0x33231a, 0, 0, (i % 2) * 0.12);
    this.mErvas = im(f, this.ervas); this.mTurfa = im(t, this.turfeiras); this.#arruma();
  }
  /** Põe à vista só o que ainda não foi levado. */
  #arruma() {
    const E = this.j.p.ermo ?? ermoNovo(), m = new T.Matrix4(), k = (im, l, levado) => { l.forEach((o, i) => im.setMatrixAt(i, m.makeRotationY(i * 1.7).scale(new T.Vector3().setScalar(levado[i] ? 0 : 1)).setPosition(o.x, o.y - 0.03, o.z))); im.instanceMatrix.needsUpdate = true; }; k(this.mErvas, this.ervas, E.colhidos); k(this.mTurfa, this.turfeiras, E.cavados);
    for (const b of this.badalos) b.m.visible = !!E.limpos[b.id] && !E.badalos.includes(b.id) && !E.sinos.includes(b.id); for (const a of this.arcas) a.b.rotation.x = E.arcas[a.i] ? -1.9 : 0;
  }
  /** Começo de cada dia: as ervas voltam a nascer e os lugares sem senhor tornam a encher-se. */
  novoDia(repetida) { const E = this.E; if (!repetida) { E.colhidos = {}; E.cavados = {}; for (const id in E.limpos) if (!senhor(id)) delete E.limpos[id]; this.j.p.rpg.bencao = null; this.j.heroi.recalcula(); } this.limpa(); this.j.caminho?.novoDia(repetida); }
  limpa() { for (const id in this.grupos) for (const b of this.grupos[id]) b.fora = true; const B = this.j.bestas; for (let i = B.l.length - 1; i >= 0; i--) if (B.l[i].casa) B.tira(i); this.j.saque?.recolhe(); this.grupos = {}; this.chefe = null; this.#arruma(); this.emb = 12; }

  ganha(q) { const P = this.j.p, t = []; for (const k in q) { if (k === 'ferro' || k === 'ouro') P.ermo[k] += q[k]; else P[k] += q[k]; t.push(`+${q[k]} ${NOMES[k]}`); } this.j.diz('ganho', { texto: t.join(', ') }); }
  morreu(b) {
    if (!b.casa) return; const E = this.E, id = b.casa.id, s = Math.random(); if (id === 'cripta') return this.j.cripta.morreu(b); if (this.j.caminho?.morreu(b)) return; if (b.t === 'lanceiro' && s < 0.5) this.ganha({ ferro: 1 }); else if (b.t === 'enforcado' && s < 0.3) this.ganha({ ervas: 1 }); else if (b.t === 'casco') this.ganha({ ferro: 1, turfa: 2 }); if (!id || !this.grupos[id]) return;
    if (b.c.nome) { this.chefe = null; E.limpos[id] = 1; for (const x of this.grupos[id]) if (x.hp > 0) this.j.bestas.fere(x, 99, b.p, 3); this.j.diz('senhorCaiu', { p: b.p }); this.j.vigilia.avisa(`${b.c.nome} caiu.${BADALOS[id] ? ' O badalo ficou no chão.' : ''}`); if (SEDE[id]) this.j.saque.xp(XP.limpo * 4); this.j.saque.conta('limpou'); this.#arruma(); return; }
    if (!E.limpos[id] && this.grupos[id].every((x) => x.hp <= 0)) { E.limpos[id] = 1; this.j.vigilia.avisa(`${LUGAR[id].nome}: lugar limpo.`); this.j.diz('limpo', {}); this.j.saque.xp(XP.limpo * PERIGO[id]); this.j.saque.conta('limpou'); }
  }

  passo(dt) {
    const j = this.j, P = j.p, E = P.ermo, h = j.heroi, p = h.p; if (P.fase === 'menu' || !E) return; this.t -= dt;
    if (this.t <= 0) {
      this.t = 0.4; const cave = naCave(p.x), r = regiao(p.x, p.z); if (r !== this.reg) { this.reg = r; this.regT = cave ? 0 : 1.2; }
      if (!cave && !naCidade(p.x, p.z)) { const i = ((p.x - MAPA.x0) / 32) | 0, k = ((p.z - MAPA.z0) / 32) | 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) E.celas[(k + b) * MAPA.celas + i + a] = 1; }
      if (!cave) for (const l of LUGARES) {
        const d = Math.hypot(l.x - p.x, l.z - p.z), g = this.grupos[l.id]; if (d < l.r + N.ermo.descobre && !E.vistos[l.id]) { E.vistos[l.id] = 1; this.regT = 0; j.diz('lugar', { nome: l.nome, novo: true, perigo: PERIGO[l.id] }); j.saque.xp(XP.lugar); j.saque.revê(); }
        if (!g && !E.limpos[l.id] && d < N.ermo.acorda + l.r * 0.5) this.#acorda(l); else if (g && d > N.ermo.dorme + l.r * 0.5) { for (let i = j.bestas.l.length - 1; i >= 0; i--) if (j.bestas.l[i].casa?.id === l.id) j.bestas.tira(i); delete this.grupos[l.id]; if (this.chefe?.casa.id === l.id) this.chefe = null; }
      }
      if (this.chefe && (this.chefe.hp <= 0 || longe(this.chefe.p, p) > 60)) this.chefe = null; if (!this.chefe) this.chefe = j.bestas.vivas.find((b) => b.c.nome && b.alvo === 'heroi') ?? null;
      if (this.chefe && !this.chefe.surgiu) { this.chefe.surgiu = true; if (longe(this.chefe.p, p) < 30) j.diz('chefeSurge', { b: this.chefe }); }
    }
    if (this.regT > 0 && (this.regT -= dt) <= 0) j.diz('lugar', { nome: REGIOES[this.reg] }); this.#emboscadas(dt, P, h);
  }
  /** Povoa um lugar. O senhor fica no seu posto; os outros espalham-se à volta, longe da fogueira. */
  #acorda(l) {
    const g = (this.grupos[l.id] = []), B = this.j.bestas, sede = BADALOS[l.id]?.p ?? SEDE[l.id] ?? [0, 0]; for (const [t, n] of GUARDAS[l.id] ?? []) for (let i = 0; i < n; i++) {
      const c = !!N.bestas[t].nome, elite = !c && !i && VETERANOS[l.id] && t === GUARDAS[l.id][0][0] ? { nome: VETERANOS[l.id] } : null, cx = l.x + (c ? sede[0] : 0), cz = l.z + (c ? sede[1] : 0); let x = cx, z = cz, y = alt(x, z);
      for (let k = 0; k < 30; k++) { const a = sorte(0, 6.28), r = c ? k * 0.12 : sorte(5, l.r * 0.85), q = { raio: c ? 1.2 : 0.8 }; x = cx + Math.cos(a) * r; z = cz + Math.sin(a) * r; q.x = x; q.z = z; y = q.y = alt(x, z); if (y < -1.4) continue; this.j.cena.sol.afasta(q); if (Math.hypot(q.x - x, q.z - z) < 0.05 && Math.hypot(l.x + l.fogo[0] - x, l.z + l.fogo[1] - z) > 6) break; }
      const b = B.nasce(t, x, z, false, { id: l.id, elite, nv: this.j.saque.perigo(l.id), x: c ? x : l.x, z: c ? z : l.z, r: c ? 3 : l.r * 0.7 }); if (b) g.push(b);
    } if (!g.length) delete this.grupos[l.id];
  }
  /** Fora da estrada ou de noite, o ermo não deixa ninguém em paz. */
  #emboscadas(dt, P, h) {
    const p = h.p, noite = P.fase === 'noite' || (P.fase === 'preparo' && P.resta < 25), paul = this.reg === 'paul' && Math.abs(p.x) > 11; if (h.hp <= 0 || naCave(p.x) || naCidade(p.x, p.z) || (!noite && !paul) || (p.z < 95 && Math.abs(p.x) < 11)) return; if ((this.emb -= dt * (noite ? 1 : 0.55)) > 0) return; this.emb = N.ermo.emboscada * sorte(0.7, 1.4);
    if (this.j.cena.ermos.some((f) => f.k > 0.5 && longe(f, p) < 16)) return; const n = noite && Math.random() < 0.4 ? 2 : 1; for (let i = 0; i < n; i++) { const a = sorte(0, 6.28), d = sorte(10, 15), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (alt(x, z) < -1.6 || Math.abs(alt(x, z) - p.y) > 3 || z < 3) continue; const b = this.j.bestas.nasce(escolhe(RONDA[this.reg] ?? ['afogado', 'afogado', 'rastejo']), x, z, true, { x: p.x, z: p.z, r: 8 }); if (b) b.zanga = 14; }
  }

  // ---------- O que se pode fazer com as mãos ----------
  sugere(h, poe, l) {
    const j = this.j, P = j.p, E = P.ermo, c = j.cena; if (!E || h.hp <= 0) return; j.cripta.sugere(h, poe, l); if (naCave(h.p.x)) return; j.caminho.sugere(h, poe, l); const antes = () => { const u = l.at(-1); if (u) u.antes = 1; };
    for (const f of c.ermos) if (!E.acesos[f.id]) poe(f, 2.6, h.bolsa ? 'Acender a fogueira de vigia' : 'Falta turfa para acender', () => { h.bolsa--; E.acesos[f.id] = 1; E.ultimo = f.id; E.vistos[f.id] = 1; const L = LUGAR[f.id], i = ((L.x - MAPA.x0) / 32) | 0, k = ((L.z - MAPA.z0) / 32) | 0; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b < 12) E.celas[(k + b) * MAPA.celas + i + a] = 1; j.diz('fogo', { novo: true, p: f }); j.vigilia.avisa('Fogueira acesa. Podes viajar entre fogueiras pelo mapa.'); j.saque.xp(XP.fogo); j.saque.revê(); }, h.bolsa > 0);
    for (const a of this.arcas) if (!E.arcas[a.i]) { const n = l.length; poe(a, 2, 'Abrir a arca', () => { E.arcas[a.i] = 1; j.diz('arca', { p: a }); this.ganha(a.premio); const nv = PERIGO[a.id], sv = j.saque; sv.xp(XP.arca); for (let i = 0; i < (nv > 2 ? 2 : 1); i++) sv.larga({ x: a.x, y: a.y + 0.4, z: a.z }, gera(P.rpg, sv.perigo(a.id), { min: nv > 2 && !i ? 1 : 0, sorte: h.a.sorte + 0.2 })); }); if (l.length > n) antes(); }
    for (const b of this.badalos) if (b.m.visible) { const n = l.length; poe(b, 2.2, `Apanhar o ${b.nome}`, () => { E.badalos.push(b.id); b.m.visible = false; j.diz('badalo', { p: b }); j.vigilia.avisa(`Tens o ${b.nome}. Leva-o ao deão da Sé.`); }); if (l.length > n) antes(); }
    if (!h.sela) this.ervas.forEach((o, i) => { if (!E.colhidos[i] && Math.abs(o.x - h.p.x) < 2.2) poe(o, 1.8, 'Colher ervas', () => { E.colhidos[i] = 1; this.#arruma(); this.ganha({ ervas: 1 }); j.diz('colhe', { p: o }); j.saque.conta('erva'); }); }); this.turfeiras.forEach((o, i) => { if (!E.cavados[i] && Math.abs(o.x - h.p.x) < 3) { const cheia = h.bolsa >= h.cabeBolsa; poe(o, 2.2, cheia ? 'Já não cabe mais' : 'Carregar turfa', () => { const n = h.cabeBolsa - h.bolsa; h.bolsa = h.cabeBolsa; E.cavados[i] = 1; this.#arruma(); if (n < 6) this.ganha({ turfa: 6 - n }); j.diz('turfa', { p: o }); }, !cheia); } });
    for (const id in PERDIDOS) { const q = this.fig[id], L = LUGAR[id]; if (!q || E.salvos[id]) continue; const o = { x: L.x + PERDIDOS[id].p[0], z: L.z + PERDIDOS[id].p[1], y: q.y }, livre = E.limpos[id]; const n = l.length; poe(o, 2.6, livre ? 'Mandar para a Portagem' : 'Há bestas por perto', () => { const S = PERDIDOS[id]; E.salvos[id] = 1; P.gente += S.n; P.entraram += S.n; if (S.besta) P.melhorias.add('besta'); const g = {}; for (const k of ['ervas', 'ferro', 'ouro', 'pao']) if (S[k]) g[k] = S[k]; j.vigilia.avisa(S.diz); this.j.diz('salvou', { p: o }); this.ganha(g); this.j.diz('ganho', { texto: `+${S.n} pessoas` }); j.saque.xp(XP.salvou); j.saque.revê(); }, livre); if (l.length > n && livre) antes(); }
    if (P.fase !== 'noite') for (const o of j.povo.oficios) { const n = l.length; poe({ ...o.p }, 2.6, `Falar: ${OFICIOS[o.k].nome}`, () => j.diz('fala', this.fala(o.k))); if (l.length > n) antes(); }
  }

  // ---------- Conversas ----------
  fala(k) {
    const j = this.j, P = j.p, E = P.ermo, o = [], nome = OFICIOS[k].nome, vende = (ms) => { for (const m of ms) if (!P.melhorias.has(m)) { const [q, n] = N.ermo.custos[m], tem = q === 'ferro' ? E.ferro : P[q]; o.push({ t: MELHORIAS[m][0], sub: `${MELHORIAS[m][1]} Custa ${n} de ${NOMES[q]}; tens ${tem}.`, ok: tem >= n, f: () => { if (q === 'ferro') E.ferro -= n; else P[q] -= n; P.melhorias.add(m); j.heroi.recalcula(); if (m === 'grade') P.gradeHp = j.vigilia.gradeMax; j.diz('forja', { p: j.heroi.p }); return this.fala(k); } }); } }, S = j.saque, R = P.rpg;
    // Encomendas: quem as dá mostra também o que falta.
    for (const id in ENCOMENDAS) { const q = ENCOMENDAS[id]; if (q.de !== k || R.feitas[id]) continue; if (id in R.enc) o.push({ t: `Encomenda: ${q.t}`, sub: `${q.d} Vais em ${S.progresso(id)} de ${q.n}.`, ok: false }); else o.push({ t: `Aceitar: ${q.t}`, sub: `${q.d} Paga ${this.paga(q)}.`, ok: true, f: () => { S.aceita(id); return R.feitas[id] ? this.fala(k) : { nome, texto: 'Fica combinado. Sabes onde me encontrar.', o: [] }; } }); }
    if (k === 'ferreira') { o.push({ t: 'Forjar uma peça nova', sub: `Rara ou melhor, à sorte. Custa ${N.ermo.forja} de ferro; tens ${E.ferro}.`, ok: E.ferro >= N.ermo.forja, f: () => { const i = S.forja(); return i ? { nome, texto: `${i.n}. ${RARIDADES[i.r].nome}. Está na tua mochila.`, o: this.fala(k).o } : this.fala(k); } });
      for (const e of ['arma', 'peito', 'elmo']) { const i = R.eq[e]; if (i && i.m < REFORCO) { const n = S.custoReforco(i); o.push({ t: `Reforçar: ${i.n}${i.m ? ` +${i.m}` : ''}`, sub: `${ESPACOS[e]}. Custa ${n} de ferro; tens ${E.ferro}.`, ok: E.ferro >= n, f: () => { S.reforca(e); return this.fala(k); } }); } }
      for (const e in RUNAS) if (R.runas[e] && R.eq.arma && R.eq.arma.e !== e) o.push({ t: `Gravar ${RUNAS[e][0].toLowerCase()} na arma`, sub: `${RUNAS[e][1]} Gasta 1 das ${R.runas[e]} que tens${R.eq.arma.e ? ' e apaga a runa que lá está' : ''}.`, ok: true, f: () => { S.grava(e); return { nome, texto: `Ficou gravada: ${R.eq.arma.n}.`, o: this.fala(k).o }; } });
      vende(['gume', 'cota', 'grade']); return { nome, texto: o.length ? 'Traz-me ferro do Campo das Lanças ou da Torre. Eu faço o resto.' : 'Não tenho mais nada para te bater. Agora é contigo.', o }; }
    if (k === 'mercador') return j.caminho.loja(k);
    if (k === 'boticaria') { if (j.heroi.hp < j.heroi.max - 1) o.push({ t: 'Curar tudo', sub: `Custa 1 erva; tens ${P.ervas}.`, ok: P.ervas > 0, f: () => { P.ervas--; j.heroi.hp = j.heroi.max; j.diz('cura', { p: j.heroi.p }); return this.fala(k); } }); vende(['cesto', 'oleo']); return { nome, texto: 'As flores claras nascem à beira dos caminhos. Colhe-as antes que a noite as apague.', o }; }
    if (k === 'taberneiro') {
      const falta = LUGARES.filter((l) => !E.vistos[l.id] && !E.boatos[l.id]); if (falta.length && P.fase === 'dia') o.push({ t: 'Ouvir um boato', sub: 'Marca um lugar no mapa.', ok: true, f: () => { const l = falta.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0]; E.boatos[l.id] = 1; return { nome, texto: `Dizem que há coisa que valha a pena em ${l.nome}. Marquei-to no mapa.`, o: [] }; } });
      if (P.fase === 'dia') o.push({ t: 'Descansar até ao entardecer', sub: 'Recuperas a vida e o dia acaba.', ok: true, f: () => { j.heroi.hp = j.heroi.max; j.vigilia.apressa(); return null; } }); return { nome, texto: 'Senta-te. O lume é de graça, a conversa também.', o };
    }
    E.falou = true; const n = E.sinos.length; if (j.cripta.aberta()) o.push({ t: 'Descer à cripta da Sé', sub: 'Três andares e o que lá está fechado. O dia espera por ti. Só uma vez por dia.', ok: true, f: () => { j.cripta.desce(); return null; } }); if (E.badalos.length) o.push({ t: E.badalos.length > 1 ? 'Entregar os badalos' : 'Entregar o badalo', sub: 'O sino volta a tocar. Os afogados andam mais devagar e o Barqueiro enfraquece.', ok: true, f: () => { E.sinos.push(...E.badalos); E.badalos = []; j.diz('sinoTocou', { n: E.sinos.length }); return this.fala(k); } });
    return { nome, texto: n === 3 ? 'Ouves? Os três sinos. Agora o Barqueiro sabe que esta terra ainda tem dono.' : E.badalos.length ? 'Trouxeste-o. Deixa-me pôr-lhe as mãos.' : n ? `Tocam ${n} de 3. Falta quem guarda ${Object.keys(BADALOS).filter((b) => !E.sinos.includes(b)).map((b) => LUGAR[b].nome).join(' e ')}.` : 'Os três sinos da Sé estão mudos: levaram-lhes os badalos. Um está na Abadia de Santa Cinza, outro na Clareira do Breu, o último na Torre do Alcaide. Sem eles, na quinta noite o Barqueiro entra.', o };
  }

  /** O pagamento de uma encomenda por palavras. */
  paga(q) { const l = Object.entries(q.ganha).map(([k, n]) => `${n} de ${NOMES[k]}`); l.push(`${{ arma: 'uma arma', peito: 'uma armadura', elmo: 'um elmo', amuleto: 'um amuleto' }[q.item.s] ?? 'uma peça'} ${q.item.min > 1 ? 'nobre' : 'rara'}`); return l.join(' e '); }
  /** Lugar que vale a pena agora: o senhor seguinte se já houver força para ele, senão o mais perto por limpar. */
  #proximo() {
    const P = this.j.p, E = P.ermo, p = this.j.heroi.p, apto = 1 + (P.rpg.nivel - 1) / 2, d = (l) => Math.hypot(l.x - p.x, l.z - p.z), b = ['breu', 'abadia', 'torre'].find((k) => !E.sinos.includes(k)); if (b && PERIGO[b] <= apto) return LUGAR[b];
    const l = LUGARES.filter((q) => !BADALOS[q.id] && (!E.acesos[q.id] || !E.limpos[q.id])); return l.filter((q) => PERIGO[q.id] <= apto).sort((a, c) => d(a) - d(c))[0] ?? (b ? LUGAR[b] : l.sort((a, c) => d(a) - d(c))[0]);
  }
  /** Para onde aponta a bússola. */
  rumo() {
    const P = this.j.p, E = P.ermo, p = this.j.heroi.p; if (!E) return null; if (this.j.cripta.dentro) return this.j.cripta.rumo(); if (P.fase === 'noite' || P.fase === 'preparo') return p.z > 70 || Math.abs(p.x) > 12 && p.z > 2 ? { t: 'Volta à Portagem', x: 0, z: 2 } : null; if (P.fase !== 'dia') return null;
    if (E.badalos.length) return { t: 'Leva o badalo ao deão da Sé', x: 2.6, z: -83 }; if (!E.falou && naCidade(p.x, p.z)) return { t: 'Fala com o deão, à porta da Sé', x: 2.6, z: -83 }; const b = Object.keys(BADALOS).find((k) => E.limpos[k] && !E.sinos.includes(k)); if (b) return { t: `Apanha o ${BADALOS[b].nome}`, x: LUGAR[b].x + BADALOS[b].p[0], z: LUGAR[b].z + BADALOS[b].p[1] }; const l = this.#proximo(); if (l && E.limpos[l.id] && !E.acesos[l.id]) return { t: 'Acende a fogueira de vigia', x: l.x + l.fogo[0], z: l.z + l.fogo[1] }; return l ? { t: `${l.nome}, perigo ${PERIGO[l.id]}`, x: l.x, z: l.z } : { t: 'A terra está limpa. Volta à Portagem', x: 0, z: 2 };
  }

  // ---------- Viagem e desmaio ----------
  get junto() { const p = this.j.heroi.p; return Math.hypot(p.x, p.z + 12) < 16 || this.j.cena.ermos.some((f) => this.E.acesos[f.id] && longe(f, p) < 7); }
  podeViajar(id = null) { const P = this.j.p; if (this.j.cripta.dentro) return 'Da cripta só se sai a pé.'; if (id && P.fase === 'noite') return 'De noite só se viaja para a Portagem.'; if (!this.junto) return 'Só se viaja junto de uma fogueira acesa ou da porta.'; if (this.j.bestas.vivas.some((b) => longe(b.p, this.j.heroi.p) < 14)) return 'Há bestas demasiado perto.'; return ''; }
  leva(id) {
    const j = this.j; j.cripta.sai(false); const h = j.heroi, f = j.cena.ermos.find((o) => o.id === id), q = f ? { x: f.x - 2.2, z: f.z + 1.6 } : { x: 0, z: -8 }; if (h.sela) h.desmonta(); this.limpa(); h.p.x = q.x; h.p.z = q.z; h.p.y = alt(q.x, q.z); j.cena.sol.afasta(h.p, true); h.kx = h.kz = 0; h.f.rumo = null; j.cavalo.poe(f ? q.x - 3 : N.cavalo.casa.x, f ? q.z + 1 : N.cavalo.casa.z, f ? 0.6 : N.cavalo.casa.r); j.camara.renova(f ? Math.atan2(f.x - q.x, f.z - q.z) : 0);
  }
  viaja(id) { const m = this.podeViajar(id); if (m) return m; this.leva(id); this.j.p.resta = Math.max(1, this.j.p.resta - 8); this.j.diz('viagem', {}); return ''; }
  acorda() { const j = this.j, P = j.p, id = P.ermo.ultimo; j.heroi.renova(true); this.leva(id && P.ermo.acesos[id] ? id : null); j.heroi.hp = j.heroi.max * 0.6; P.resta = Math.max(2, P.resta - 35); j.vigilia.avisa(id ? `Acordas junto à fogueira. Perdeste a turfa e parte do dia.` : 'Trouxeram-te para a Portagem. Perdeste parte do dia.'); }

  anima(dt) {
    const P = this.j.p, E = P.ermo, o = this.j.heroi.p; if (!E) return; const t = this.j.cena.t; for (const a of this.arcas) { const v = longe(a, o) < 75; a.g.visible = v; if (v) { const q = E.arcas[a.i] ? -1.9 : 0; a.b.rotation.x += (q - a.b.rotation.x) * Math.min(1, dt * 5); } }
    for (const b of this.badalos) if (b.m.visible) { b.m.position.set(b.x, b.y + 0.85 + Math.sin(t * 1.6) * 0.1, b.z); b.m.rotation.y = t * 0.7; }
    for (const id in PERDIDOS) { const L = LUGAR[id], S = PERDIDOS[id], perto = !E.salvos[id] && P.fase !== 'menu' && Math.hypot(L.x - o.x, L.z - o.z) < 80; let q = this.fig[id]; if (perto && !q) q = this.fig[id] = { y: 0, f: S.g.map((g) => { const f = new Figura(GENTE[g]()); this.j.cena.s.add(f.no); return f; }) }; if (q) q.f.forEach((f, i) => { f.no.visible = perto; if (perto) { const x = L.x + S.p[0] + i * 0.9, z = L.z + S.p[1] + i * 0.3, y = (q.y = alt(x, z)); f.anda(dt, 0); if (!E.limpos[id]) f.põe({ tr: [0.5], cab: [0.3], bD: [-1.1, 0, 0.3], bE: [-1.1, 0, -0.3], aD: [-1.6], aE: [-1.6] }); f.anima(dt, { x, y, z }, Math.atan2(o.x - x, o.z - z)); } }); }
  }
}
