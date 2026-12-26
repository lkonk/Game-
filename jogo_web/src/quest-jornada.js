// quest-jornada.js — a Jornada da Vela: do poço da praça ao Coro Submerso, capítulo a capítulo, com quem se junta pelo caminho e as cenas que a contam.
import * as T from 'three';
import { longe, sorte } from './core.js';
import { LUGAR, alt, naCave, semente } from './core-mapa.js';
import { Obra } from './world-oficina.js';
import { sino, ESCOLA, CORO } from './world-escola.js';
import { Figura } from './entities.js';
import { AMIGOS } from './entities-companhia.js';
import { FEITICOS } from './entities-feiticos.js';
import { XP } from './quest-itens.js';

const NOTAS = [{ id: 'ermida', dx: 7, dz: 6, t: 'a primeira nota' }, { id: 'moinho', dx: -8, dz: 7, t: 'a segunda nota' }, { id: 'dentes', dx: 3, dz: -4, t: 'a terceira nota' }];
const LA = { bastiao: { id: 'valas', dx: 7, dz: 8 }, nuno: { id: 'farol', dx: -9, dz: 8 } }, POCO = { x: 9.5, z: -52 };
export const CAPITULOS = ['O poço que canta', 'A última aluna', 'A primeira lição', 'As três notas', 'O coveiro', 'O falcoeiro', 'Três artes', 'O exame', 'O Coro Submerso'];
const DIZ = ['Descobre o que canta no poço da praça', 'Fala com Iria, no salão', 'Aprende um feitiço com um dos mestres', 'Escuta as três notas do sino', 'Fala com Bastião, nas Valas da Peste', 'Fala com Nuno, no Farol Cego', 'Aprende feitiços de três mestres', 'Toca o sino do salão e defende a escola', 'Entra no coro e cala o sino de Ausenda'];

export class Jornada {
  constructor(jogo) { this.j = jogo; this.fig = {}; this.sinos = []; this.luta = null; this.t = 0; }
  get J() { return this.j.p.jornada; }
  get cap() { return this.J?.cap ?? 0; }
  get segue() { return this.j.p.cron?.segue === 'jornada'; }
  linha() { const c = this.cap; return { k: 'jornada', nome: 'A Jornada da Vela', i: c, n: CAPITULOS.length, fim: c >= CAPITULOS.length, t: c >= CAPITULOS.length ? 'O sino do fundo calou-se. A casa voltou a ensinar.' : `${CAPITULOS[c]}. ${DIZ[c]}.`, segue: this.segue }; }
  avanca(n) { const J = this.J; if (n <= this.cap) return; J.cap = n; const C = this.j.p.cron; if (!C.segue) C.segue = 'jornada'; this.j.saque.xp(70); if (n < CAPITULOS.length) this.j.diz('cronica', { nome: CAPITULOS[n], t: DIZ[n], novo: false }); }
  aprendeu() { if (this.cap === 2) { this.j.companhia.entra('iria'); this.avanca(3); } this.revê(); }
  #artes() { return ['centelha', 'estilha', 'mare', 'veu'].filter((k) => this.J.sabe[k] === 1).length; }
  revê() { const J = this.J; if (this.cap === 3 && Object.keys(J.notas ?? {}).length >= 3) this.avanca(4); if (this.cap === 4 && J.amigos.bastiao) this.avanca(5); if (this.cap === 5 && J.amigos.nuno) this.avanca(6); if (this.cap === 6 && this.#artes() >= 3) this.avanca(7); if (this.cap === 7 && J.cerco) this.avanca(8); if (this.cap === 8 && J.fim) this.avanca(9); }
  podeDefender() { return this.cap === 7; }
  acaba() { const j = this.j, J = this.J, P = j.p; if (J.fim) return; J.fim = 1; P.rpg.pontos += 3; P.rpg.lume += 2; j.ermo.ganha({ ouro: 300 }); j.saque.xp(XP.cronica * 1.5); j.diz('ganho', { texto: '+3 pontos' }); this.revê(); j.diz('cronicaFim', { nome: 'A Jornada da Vela' }); j.vigilia.avisa('Sem o sino, os afogados da noite vêm mais fracos.'); }

  // ---------- Onde ----------
  #sitio(q) { const L = LUGAR[q.id], k = q.id; return ((this.chaos ??= {})[k] ??= (() => { const p = { x: L.x + q.dx, z: L.z + q.dz, raio: 0.9 }; p.y = alt(p.x, p.z); this.j.cena.sol.afasta(p); return { x: p.x, y: this.j.cena.sol.chao({ x: p.x, y: alt(p.x, p.z) + 0.6, z: p.z }), z: p.z }; })()); }
  rumo() { const c = this.cap, J = this.J, h = this.j.heroi.p; if (!J || c >= 9) return null; let p = POCO; if (c === 3) p = NOTAS.filter((n) => !J.notas?.[n.id]).map((n) => this.#sitio(n)).sort((a, b) => longe(a, h) - longe(b, h))[0] ?? POCO; else if (c === 4) p = this.#sitio(LA.bastiao); else if (c === 5) p = this.#sitio(LA.nuno); const f = c === 3 ? ` (${Object.keys(J.notas ?? {}).length} de 3)` : c === 6 ? ` (${this.#artes()} de 3)` : ''; return { t: DIZ[c] + f, x: p.x, z: p.z }; }
  rumoDentro(o) { const c = this.cap; if (c === 1) return { t: DIZ[1], x: ESCOLA.x - 2.4, z: ESCOLA.z - 13 }; if (c === 2 || c === 6) { const J = this.J, k = [['brasa', 'centelha'], ['geada', 'estilha'], ['fundo', 'mare'], ['luar', 'veu']].find(([, f]) => J.sabe[f] !== 1), m = k && this.j.escola.pontoMestre(k[0]); return m ? { t: `${DIZ[c]}${c === 6 ? ` (${this.#artes()} de 3)` : ''}`, x: m.x, z: m.z } : null; } if (c === 7) return { t: DIZ[7], x: o.sino.x, z: o.sino.z }; if (c === 8) return { t: DIZ[8], x: o.coro.x, z: o.coro.z }; return { t: 'Sobe pelo poço', x: o.volta.x, z: o.volta.z }; }
  marcas() { const r = this.J && this.cap < 9 ? this.rumo() : null; return r ? [{ k: 'jornada', nome: 'A Jornada da Vela', t: DIZ[this.cap], x: r.x, z: r.z, nova: this.cap === 0 }] : []; }

  // ---------- Em jogo ----------
  passo(dt) {
    const J = this.J, j = this.j; if (!J || j.p.fase === 'menu' || (this.t -= dt) > 0) return; this.t = 0.3; if (this.cap === 0 && j.escola.dentro && !j.escola.casa) this.avanca(1); if (this.cap === 0 && !this.dito && j.p.fase === 'dia' && !j.guia.espera && !j.filme.corre && !naCave(j.heroi.p.x) && (this.ouve = (this.ouve ?? 0) + 0.3) > 14) { this.dito = true; j.vigilia.avisa('Alguém canta no fundo do poço da praça.'); j.diz('nota', { p: { x: POCO.x, y: 1, z: POCO.z }, n: 3 }); } this.revê(); const L = this.luta; if (L && !L.b.some((b) => b.hp > 0)) { this.luta = null; if (!J.amigos[L.k]) { j.companhia.entra(L.k); this.revê(); } } if (L && longe(L.p, j.heroi.p) > 70) { for (const b of L.b) { const i = j.bestas.l.indexOf(b); if (i >= 0) j.bestas.tira(i); } this.luta = null; }
  }
  retoma() { this.luta = null; for (const k in this.fig) this.fig[k].f.no.visible = false; }
  #ataca(k, lista) { const j = this.j, p = this.#sitio(LA[k]), l = []; for (const [t, n, el] of lista) for (let i = 0; i < n; i++) { let x = p.x, z = p.z; for (let q = 0; q < 14; q++) { const a = sorte(0, 6.28), d = sorte(7, 11); x = p.x + Math.cos(a) * d; z = p.z + Math.sin(a) * d; if (Math.abs(alt(x, z) - p.y) < 2.2) break; } const b = j.bestas.nasce(t, x, z, true, { id: 'cron', x: p.x, z: p.z, r: 9, nv: 1.5 + j.p.noite * 0.6, elite: el && !i ? { nome: el } : null }); if (b) { b.zanga = 40; l.push(b); } } this.luta = { k, b: l, p }; j.diz('trompa', {}); }
  fala(k) {
    const j = this.j; if (k === 'iria') return { nome: 'Iria', texto: 'Trazes uma vela acesa e molhada. Então é verdade, há alguém vivo lá em cima. Eu fechei a porta por dentro na noite em que ela tocou o sino. Fui a única que não respondeu à chamada.', o: [{ t: 'Quem é ela?', sub: 'Ausenda. A mestra. Ainda está no coro, atrás daquela porta.', ok: true, f: () => ({ nome: 'Iria', texto: 'Tocou para chamar a filha, e o mar mandou-lhe todos menos ela. Desde aí não para. Cada noite, os teus afogados são a voz dela. Para a calar precisas de lume a sério. Os mestres ainda ensinam. É só o que sabem fazer.', o: [{ t: 'Quero aprender', sub: 'Escolhe um dos quatro mestres, nas salas dos lados.', ok: true, f: () => { this.avanca(2); return null; } }] }) }] };
    if (k === 'bastiao') return { nome: 'Bastião', texto: 'Não pises aí. Nem aí. Enterrei quatrocentos sozinho e agora querem todos sair ao mesmo tempo. Se me ajudas a convencê-los a ficar, fico-te a dever um braço. Tenho dois.', o: [{ t: 'Vamos a isso', sub: 'As covas vão abrir.', ok: true, f: () => { this.#ataca('bastiao', [['enforcado', 2], ['afogado', 2], ['escudeiro', 1, 'O Primeiro Enterrado']]); return null; } }] };
    return { nome: 'Nuno', texto: 'Chiu. A Faísca não volta ao punho há três dias: há uma coisa no farol que lhe imita o assobio. Eu acerto-lhe, se alguém a fizer descer.', o: [{ t: 'Eu faço-a descer', sub: 'Uma gárgula velha, com a voz do teu amigo.', ok: true, f: () => { this.#ataca('nuno', [['gargula', 1, 'O Assobio do Farol'], ['arqueiro', 2]]); return null; } }] };
  }
  /** Quem está à vista: Iria no salão, os outros onde vivem. */
  #quem() { const c = this.cap, d = this.j.escola.dentro && !this.j.escola.coro && !this.j.escola.casa, l = []; if (d && (c === 1 || c === 2)) l.push(['iria', { x: ESCOLA.x - 2.4, y: 0, z: ESCOLA.z - 13 }]); if (!naCave(this.j.heroi.p.x)) for (const k of ['bastiao', 'nuno']) if (!this.J.amigos[k] && c >= (k === 'nuno' ? 5 : 4)) l.push([k, this.#sitio(LA[k])]); return l; }
  sugere(h, poe, l) {
    const J = this.J; if (!J || h.sela) return; const antes = (n) => { if (l.length > n) l.at(-1).antes = 1; }; if (!this.luta) for (const [k, p] of this.#quem()) { if (k === 'iria' && this.cap === 2) continue; const n = l.length; poe(p, 2.8, `Falar: ${AMIGOS[k].nome}`, () => this.j.diz('fala', this.fala(k))); antes(n); }
    if (this.cap === 3 && !naCave(h.p.x)) for (const q of NOTAS) if (!J.notas?.[q.id]) { const p = this.#sitio(q), n = l.length; if (longe(p, h.p) > 6) continue; poe(p, 2.6, 'Tocar o sino e escutar', () => { (J.notas ??= {})[q.id] = 1; this.j.diz('nota', { p, n: Object.keys(J.notas).length }); this.j.cena.efe.onda(p, 9, [0.5, 1.9, 1.6], 1); this.j.vigilia.avisa(`Guardaste ${q.t}.`); this.j.saque.xp(40); for (let i = 0; i < 3; i++) { const a = sorte(0, 6.28), x = p.x + Math.cos(a) * 8, z = p.z + Math.sin(a) * 8, b = Math.abs(alt(x, z) - p.y) < 3 && this.j.bestas.nasce(['afogado', 'rastejo', 'afogado'][i], x, z, true, { id: 'cron', x: p.x, z: p.z, r: 9, nv: 1 + this.j.p.noite * 0.6 }); if (b) b.zanga = 25; } this.revê(); }); antes(n); }
  }
  anima(dt) {
    const j = this.j, J = this.J, h = j.heroi.p, menu = j.p.fase === 'menu'; if (!J) return; const vis = new Map(menu ? [] : this.#quem()); for (const k in AMIGOS) { let f = this.fig[k]; const p = vis.get(k), on = p && longe(p, h) < 75; if (!on) { if (f) f.f.no.visible = false; continue; } if (!f) { f = this.fig[k] = { f: new Figura(AMIGOS[k].forma()) }; j.cena.s.add(f.f.no); } f.f.no.visible = true; f.f.anda(dt, 0); if (this.luta?.k === k) f.f.age(k === 'nuno' ? 'besta' : 'guarda', 0.5); f.f.anima(dt, p, Math.atan2(h.x - p.x, h.z - p.z)); }
    // Os três sinos das notas.
    if (menu || this.cap !== 3 || naCave(h.x)) { for (const s of this.sinos) s.g.visible = false; return; } NOTAS.forEach((n, i) => { const p = this.#sitio(n), perto = longe(p, h) < 90; let s = this.sinos[i]; if (perto && !s) { const g = new T.Group(), o = new Obra(semente(12)), q = new Obra(semente(8)); for (const e of [-1, 1]) { o.bloco(0.18, 2.3, 0.2, e * 0.8, 1.15, 0, 0x5b625e, 12, 0, 0, -e * 0.09); o.bloco(0.5, 0.3, 0.5, e * 0.86, 0.12, 0, 0x5b625e, 1); } o.bloco(1.9, 0.24, 0.3, 0, 2.35, 0, 0x5b625e, 1); q.forma(sino(0.44).translate(0, -0.78, 0), 0x8a6a30, 11, 3, 2); const a = o.fim(j.cena), b = q.fim(j.cena); a.removeFromParent(); b.removeFromParent(); b.matrixAutoUpdate = true; b.position.y = 2.2; g.add(a, b); g.position.set(p.x, p.y, p.z); j.cena.s.add(g); s = this.sinos[i] = { g, b, v: 0 }; j.cena.poeBrasa(p.x, p.y + 1.6, p.z, 0x5fe0c8, 40, 12, () => (g.visible && !this.J.notas?.[n.id] ? 0.8 : 0)); } if (s) { s.g.visible = perto; s.b.rotation.x = Math.sin(j.cena.t * (J.notas?.[n.id] ? 6 : 1.3)) * 0.18; if (perto && !J.notas?.[n.id] && Math.random() < 0.12) j.cena.solta(p.x + sorte(-0.6, 0.6), p.y + 0.6, p.z + sorte(-0.6, 0.6), 1, [0.4, 1.6, 1.3], { f: 0.2, tam: 0.1, sobe: 1.2, g: -0.2, vida: 1.4 }); } });
  }
}

// ---------- Cenas ----------
const E = (x, y, z) => [ESCOLA.x + x, y, ESCOLA.z + z, true], K = (x, y, z) => [CORO.x + x, y, CORO.z + z, true];
export function cenaDescida(j) {
  const h = j.heroi, base = { ceu: 'escola', foco: [ESCOLA.x, ESCOLA.z] }; return [
    { ...base, t: 6.5, de: E(0, 11.6, -20), ate: E(0, 9.4, -9), olha: E(0, 13, 4), olhaAte: E(0, 5, 18), fala: 'Do outro lado da água não havia fundo. Havia um teto.' },
    { ...base, t: 6, de: E(8, 2.1, -4), ate: E(4.6, 2.5, 3), olha: E(-13, 3, -9), olhaAte: E(-13, 3, 8), fala: 'Quatro salas com a luz acesa. Alguém continuava a dar aula.' },
    { ...base, t: 5.5, de: E(-3.6, 1.5, -22.2), ate: E(-1.6, 1.9, -21.6), olha: E(1, 2.2, -8), olhaAte: E(0, 4, 18), titulo: 'A Casa do Fundo', sub: 'Capítulo I. O poço que canta', antes: () => { h.p.x = ESCOLA.x; h.p.z = ESCOLA.z - 17; h.rumo = 0; h.f.rumo = 0; } },
  ];
}
const comAusenda = (j, pose) => { let f = null; return { antes: () => { f = (j.bestas.livres.ausenda ??= []).pop() ?? j.bestas.molde('ausenda'); f.no.visible = true; f.rumo = null; f.estado(0, 0, 0, 0); f.mat.color?.set(0xffffff); }, segue: (_, t, dt) => { const q = pose(t); f.anda(dt || 0.016, 0); if (q.age) f.age(...q.age); f.anima(dt || 0.016, { x: CORO.x + q.x, y: q.y ?? 0, z: CORO.z + q.z }, q.r); }, depois: () => { if (f) { f.no.visible = false; j.bestas.livres.ausenda.push(f); f = null; } } }; };
export function cenaCoro(j) {
  const base = { ceu: 'coro', foco: [CORO.x, CORO.z] }; return [
    { ...base, t: 6.5, de: K(-15, 1.1, -14), ate: K(-9, 2.6, -15.5), olha: K(4, 6, 12), olhaAte: K(3, 15, 26), fala: 'Quinhentas cadeiras. Todos a olhar para o mesmo sítio, como na noite do exame.' },
    { ...base, t: 7, de: K(2.6, 1.7, 3.2), ate: K(1.7, 2, 4.6), olha: K(0, 2.4, 9), olhaAte: K(0, 2.7, 9), quem: 'Ausenda', fala: 'Ouviste? Uma voz a menos na chamada. É sempre a dela que falta.', ...comAusenda(j, () => ({ x: 0, z: 9, r: Math.PI + 0.9 })) },
    { ...base, t: 6.5, de: K(-1.1, 1.3, -10.5), ate: K(-0.4, 1.6, -13), olha: K(0, 2.6, 9), olhaAte: K(0, 3.6, 9), quem: 'Ausenda', fala: 'Senta-te. Ou canta. Ninguém sai antes de ela responder.', titulo: '', ...comAusenda(j, (t) => ({ x: 0, z: 9, r: Math.PI, age: t > 1.6 ? ['conjura', Math.min(1, (t - 1.6) * 0.8)] : null })) },
  ];
}
export function cenaFim(j) {
  const base = { ceu: 'coro', foco: [CORO.x, CORO.z] }, luz = [0.9, 1.5, 1.7], iria = new Figura(AMIGOS.iria.forma()); iria.no.visible = false; j.cena.s.add(iria.no); return [
    { ...base, t: 7, de: K(3.4, 1.2, 2.4), ate: K(2.4, 1.5, 3.4), olha: K(0, 1.7, 7), olhaAte: K(0, 1.8, 7), quem: 'Ausenda', fala: 'Eu tocava para ela voltar. Nunca me lembrei de ir eu.', ...comAusenda(j, () => ({ x: 0, y: -0.35, z: 7, r: Math.PI - 0.5, age: ['ferido', 0.5] })) },
    { ...base, t: 7.5, de: K(-4, 1, -6), ate: K(-3, 3, -9), olha: K(0, 3, 7), olhaAte: K(0, 14, 16), fala: 'Uma por uma, as vozes do coro calaram-se. A última era de criança, e ria.', segue: () => { for (let i = 0; i < 3; i++) { const a = sorte(0, 6.28), r = sorte(0, 6); j.cena.efe.solta(CORO.x + Math.cos(a) * r, 0.3, CORO.z + 7 + Math.sin(a) * r, 1, luz, { f: 0.3, tam: 0.2, vida: 2.2, sobe: 5, g: -1.6, forma: 1 }); } } },
    { ...base, t: 6.5, de: K(1.9, 1.5, -5.2), ate: K(1.3, 1.55, -6), olha: K(0, 1.3, -9.4), olhaAte: K(0, 1.35, -9), quem: 'Iria', fala: 'O sino está quieto. Acho que amanhã temos aulas.', antes: () => { iria.no.visible = true; }, segue: (_, t, dt) => { iria.anda(dt || 0.016, t < 2.2 ? 1.1 : 0); iria.anima(dt || 0.016, { x: CORO.x, y: 0, z: CORO.z - 11.6 + Math.min(t, 2.2) * 1.1 }, 0.25); }, depois: () => iria.no.removeFromParent() },
    { t: 8, fase: 'dia', ceu: 'dia2', foco: [0, 60], de: [0, 5, 96], ate: [0, 11, 112], olha: [0, 8, 0], olhaAte: [0, 18, 0], titulo: 'A Jornada da Vela', sub: 'O mar já não responde. A porta continua tua.' },
  ];
}
void FEITICOS;
