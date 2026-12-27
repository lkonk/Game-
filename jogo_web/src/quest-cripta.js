// quest-cripta.js — a descida à cripta: velas dos mortos, salas que acordam, espigões, arcas e o Bispo Emparedado. Uma descida por dia; lá em baixo o relógio para.
import * as T from 'three';
import { N, escolhe, longe, sorte, ceuDe } from './core.js';
import { CAVE, semente } from './core-mapa.js';
import { planta, ergue, G, L } from './world-cripta.js';
import { gera, XP } from './quest-itens.js';
import { Obra } from './world-oficina.js';

const CICLO = 3.4, FORA = 1.1, DENTES = 28;
/** Quem dorme em cada andar. O último par de cada lista só aparece na sala do tesouro. */
const GENTE = [null, [['afogado', 'afogado', 'enforcado'], ['rastejo', 'rastejo', 'afogado'], ['enforcado', 'arqueiro', 'afogado'], ['escudeiro', 'afogado', 'arqueiro']], [['escudeiro', 'arqueiro', 'enforcado', 'afogado'], ['carpideira', 'enforcado', 'escudeiro'], ['gelado', 'gelado', 'rastejo', 'rastejo'], ['brasido', 'escudeiro', 'arqueiro', 'afogado']], [['escudeiro', 'escudeiro', 'carpideira', 'arqueiro']]];
const NOMES = ['', 'Os Degraus dos Mortos', 'O Jardim Sem Sol', 'A Nave Emparedada'], GUARDIOES = ['O Sacristão', 'A Prioresa Muda', 'O Coveiro da Sé', 'O Irmão Sem Boca'];
export const ENTRADA = { x: -11, z: -79.6 };

export class Cripta {
  constructor(jogo) {
    this.j = jogo; this.o = null; this.pl = null; this.t = 0; const o = new Obra(semente(17)), C = jogo.cena, { x, z } = ENTRADA, y = (this.yE = C.sol.chao({ x, y: 4, z })); o.em(x, y, z); // Boca da cripta, encostada à Sé.
    for (const s of [-1, 1]) { o.bloco(0.5, 1.1, 3, s * 1.25, 0.5, 0, 0x7c776a, 1); C.sol.por(x + s * 1.25 - 0.25, x + s * 1.25 + 0.25, y - 1, y + 1.05, z - 1.5, z + 1.5, { cam: false }); } o.bloco(3, 1.1, 0.5, 0, 0.5, -1.5, 0x7c776a, 1); C.sol.por(x - 1.5, x + 1.5, y - 1, y + 1.05, z - 1.75, z - 1.25, { cam: false }); o.bloco(2, 0.06, 2.7, 0, 0.03, 0.1, 0x040405); for (let i = 0; i < 4; i++) o.bloco(2, 0.08, 0.5, 0, 0.1 - i * 0.022, 1.2 - i * 0.5, 0x5f5a50, 1); for (const s of [-1, 1]) { o.bloco(0.36, 1.7, 0.36, s * 1.25, 1.6, 1.4, 0x5f5a50, 1); o.forma(new T.SphereGeometry(0.17, 9, 7).translate(s * 1.25, 2.6, 1.4), 0xbdb397); }
    o.fim(C); const a = new Obra(semente(9)), caixa = (tampa) => { const q = new Obra(semente(9)); if (tampa) { q.bloco(1.06, 0.2, 0.66, 0, 0.1, 0.33, 0x3f3446, 4); for (const v of [-0.4, 0.4]) q.bloco(0.1, 0.24, 0.7, v, 0.1, 0.33, 0xa88a45, 11); q.bloco(0.16, 0.2, 0.06, 0, 0.02, 0.68, 0xd8b458, 11); } else { q.bloco(1, 0.52, 0.62, 0, 0.26, 0, 0x352b3b, 4); for (const v of [-0.4, 0.4]) q.bloco(0.1, 0.54, 0.66, v, 0.27, 0, 0xa88a45, 11); } const m = q.fim(C); m.removeFromParent(); m.matrixAutoUpdate = true; return m; }; this.base = caixa(false); this.tampa = caixa(true); this.arcas = []; void a;
  }
  get E() { return this.j.p.ermo?.cripta; }
  get dentro() { return !!this.o; }
  get titulo() { return 'Cripta da Sé'; }
  get legenda() { return `Andar ${this.E.andar} de 3. ${this.E.andar < 3 ? `Velas acesas: ${this.velas} de 3.` : ''} O dia espera lá em cima.`; }
  hora() { return `Cripta, andar ${this.E.andar} de 3`; }
  get velas() { const E = this.E; return this.o ? this.o.pontos.velas.filter((v) => E.velas[v.i]).length : 0; }
  aberta() { const P = this.j.p; return P.fase === 'dia' && this.E?.dia !== P.noite; }

  // ---------- Entrar, mudar de andar e sair ----------
  desce() { const P = this.j.p; P.ermo.cripta = { dia: P.noite, semente: (Math.random() * 1e6) | 0, andar: 0, abertas: {}, velas: {}, arcas: {}, feito: 0 }; this.#andar(1); }
  #andar(n) { const j = this.j, E = this.E; this.#desfaz(); Object.assign(E, { andar: n, abertas: {}, velas: {}, arcas: {}, dentro: true }); if (j.heroi.sela) j.heroi.desmonta(true); j.ermo.limpa(); this.ergue(); const s = this.o.pontos.subida; this.#poe(s.x, s.z + 1.6, 0); j.cavalo.poe(N.cavalo.casa.x, N.cavalo.casa.z, N.cavalo.casa.r); j.diz('cripta', { andar: n }); j.diz('viagem', {}); j.diz('lugar', { nome: NOMES[n], sub: n < 3 ? `Andar ${n} de 3. Acende as velas dos mortos.` : 'Alguém bate do lado de dentro da parede.' }); }
  #poe(x, z, r) { const j = this.j, h = j.heroi; h.p.x = x; h.p.z = z; h.p.y = j.cena.sol.alt(x, z); h.p.y = j.cena.sol.chao({ x, y: h.p.y + 0.3, z }); h.kx = h.kz = 0; h.rumo = r; h.f.rumo = null; j.camara.renova(r); }
  /** Constrói o andar que está em `E`. Também serve para retomar uma partida salva a meio. */
  ergue() {
    const j = this.j, E = this.E, C = j.cena; this.pl = planta(E.semente, E.andar); this.o = ergue(C, this.pl); this.t = 0; this.selo = E.andar < 3 && this.velas >= this.o.pontos.velas.length ? 1 : 0; C.paleta('cripta', true); this.arcas = this.o.pontos.arcas.map((a) => { const g = new T.Group(), b = this.base.clone(), t = this.tampa.clone(); t.position.set(0, 0.52, -0.33); g.add(b, t); g.position.set(a.x, 0, a.z); g.rotation.y = a.r; g.visible = !a.senhor || !!E.feito; if (E.arcas[a.i]) t.rotation.x = -1.9; C.s.add(g); return { ...a, y: 0, g, t, c: C.sol.por(a.x - 0.55, a.x + 0.55, -1, 0.7, a.z - 0.45, a.z + 0.45, { cam: false, on: g.visible }) }; });
    this.luzes = this.o.pontos.velas.map((v) => { const q = { v, k: E.velas[v.i] ? 1 : 0 }; q.b = C.poeBrasa(v.x, 2.2, v.z, 0xffd08a, 58, 17, () => q.k * (0.9 + 0.1 * Math.sin(C.t * 8 + v.x))); q.m = C.poeTochas(Array.from({ length: 5 }, (_, i) => ({ x: v.x + Math.cos(i * 1.26) * 0.26 * (i ? 1 : 0), y: 1.4 + (i % 3) * 0.13, z: v.z + Math.sin(i * 1.26) * 0.26 * (i ? 1 : 0), forca: 0.42 }))); q.m.visible = q.k > 0; return q; });
  }
  #desfaz() { if (!this.o) return; const C = this.j.cena; for (const a of this.arcas) { a.g.removeFromParent(); C.sol.tira(a.c); } const q = new Set(this.luzes.map((l) => l.b)); C.brasas = C.brasas.filter((b) => !q.has(b)); for (const l of this.luzes) { l.m.removeFromParent(); l.m.geometry.dispose(); } this.o.desfaz(); this.o = this.pl = null; this.arcas = []; this.luzes = []; }
  /** Volta à luz do dia, ao lado da Sé. */
  sai(poe = true) { if (!this.o) return; const j = this.j; j.ermo.limpa(); this.#desfaz(); this.E.dentro = false; j.cena.paleta(`dia${ceuDe(j.p.noite)}`, true); if (poe) { this.#poe(ENTRADA.x, ENTRADA.z + 3.2, 0); j.diz('viagem', {}); } }
  /** Outra partida ou outro dia: desmonta sem mexer em quem joga. */
  limpa() { this.#desfaz(); if (this.E) this.E.dentro = false; }
  retoma() { this.#desfaz(); if (this.E?.dentro && this.E.andar) this.ergue(); }

  // ---------- Em jogo ----------
  passo(dt) {
    if (!this.o) return; this.t += dt; const j = this.j, h = j.heroi, E = this.E, B = j.bestas; for (const s of this.pl.S) if (!E.abertas[s.i] && Math.abs(h.p.x - s.x) < s.mx - 0.6 && Math.abs(h.p.z - s.z) < s.mz - 0.6) { E.abertas[s.i] = 1; this.#acorda(s); }
    // Espigões: um segundo de aviso, meio segundo de ferro.
    for (const q of this.pl.armas) { const f = (this.t + q.t) % CICLO; if (f > FORA && f - dt <= FORA && longe(q, h.p) < 16) j.diz('espigao', { p: { x: q.x, y: 0, z: q.z } }); if (f > FORA && f < FORA + 0.35) { const dentro = (p) => Math.abs(p.x - q.x) < (q.h ? 1 : 2) && Math.abs(p.z - q.z) < (q.h ? 2 : 1) && p.y < 0.6; if (dentro(h.p) && h.hp > 0) h.sofre(16, { x: h.p.x - Math.sin(h.rumo), z: h.p.z - Math.cos(h.rumo) }, 2, { chao: true }); if (f - dt <= FORA + 0.1 && f > FORA + 0.1) for (const b of B.vivas) if (dentro(b.p)) B.fere(b, 2.4, { x: q.x, z: q.z }, 1, 'fogo'); } }
    if (this.selo > 0 && this.selo < 1) this.selo = Math.min(1, this.selo + dt * 0.35);
  }
  /** Há chão da planta neste ponto? */
  pisa(x, z) { return !!this.pl.g[Math.floor((z - CAVE.oz) / L + G / 2) * G + Math.floor((x - CAVE.ox) / L + G / 2)]; }
  /** Nenhuma besta sai do chão da masmorra: se um passo, um empurrão ou um salto a leva para dentro da pedra, volta ao último sítio bom. */
  segura(b) {
    const p = b.p, u = (b.bom ??= { x: b.casa?.x ?? p.x, z: b.casa?.z ?? p.z }), n = Math.ceil(Math.hypot(p.x - u.x, p.z - u.z) / 0.5); let ok = this.pisa(p.x, p.z); if (b.solta) for (let i = 1; ok && i < n; i++) ok = this.pisa(u.x + ((p.x - u.x) * i) / n, u.z + ((p.z - u.z) * i) / n); b.solta = 1;
    if (ok) { u.x = p.x; u.z = p.z; } else { p.x = u.x; p.z = u.z; b.kx = b.kz = 0; }
  }
  #limpa(i) { return !!this.E.abertas[i] && !this.j.bestas.vivas.some((b) => b.casa?.sala === i); }
  #acorda(s) {
    const j = this.j, E = this.E, a = E.andar, nv = 1 + a + j.p.noite * 0.6, poe = (t, x, z, o = {}) => j.bestas.nasce(t, x, z, true, { id: 'cripta', sala: s.i, x: s.x, z: s.z, r: s.mx * 0.7, y: 0, nv, ...o }); if (s.tipo === 'subida') return;
    if (s.tipo === 'senhor') { if (E.feito) return; const b = j.bestas.nasce('bispo', s.x, s.z + 5, false, { id: 'cripta', sala: s.i, x: s.x, z: s.z + 3, r: 4, y: 0, nv: nv + 0.5 }); if (b) b.zanga = 30; return; }
    const l = [...escolhe(GENTE[a])], tes = s.tipo === 'tesouro'; if (s.tipo === 'descida') l.pop(); l.forEach((t, i) => { let x = s.x, z = s.z; for (let k = 0; k < 24; k++) { const q = { x: s.x + sorte(-1, 1) * (s.mx - 1.6), y: 0, z: s.z + sorte(-1, 1) * (s.mz - 1.6), raio: 0.7 }, u = q.x, v = q.z; j.cena.sol.afasta(q); if (Math.hypot(q.x - u, q.z - v) < 0.05 && longe(q, j.heroi.p) > 4.5) { x = u; z = v; break; } } const b = poe(t, x, z, { elite: tes && !i ? { nome: GUARDIOES[(E.semente + a) % 4] } : null }); if (b) b.zanga = 20; });
  }
  /** Chamado quando cai qualquer besta: a última de uma sala dá sinal. */
  morreu(b) {
    const i = b.casa?.sala, E = this.E; if (!this.o || i === undefined) return; if (b.t === 'bispo') { E.feito = 1; for (const x of this.j.bestas.vivas) if (x !== b && x.casa?.id === 'cripta') this.j.bestas.fere(x, 99, b.p, 3); for (const a of this.arcas) if (a.senhor) { a.g.visible = a.c.on = true; } this.j.diz('senhorCaiu', { p: b.p }); this.j.vigilia.avisa('A parede calou-se. A luz mostra por onde se sobe.'); return; }
    if (this.#limpa(i)) { const s = this.pl.S[i]; this.j.diz('limpo', {}); this.j.saque.xp(XP.limpo * 0.6 * E.andar); if (s.vela && !E.velas[i]) this.j.vigilia.avisa('A sala sossegou. Acende a vela.'); }
  }
  sugere(h, poe, l) {
    const j = this.j; if (!this.o) { if (longe(ENTRADA, h.p) < 4 && !h.sela && j.p.fase !== 'noite') { const a = this.aberta(); poe({ x: ENTRADA.x, y: this.yE, z: ENTRADA.z + 1.6 }, 2.6, a ? 'Descer à cripta da Sé' : j.p.fase === 'dia' ? 'Só se desce uma vez por dia' : 'A cripta fecha ao entardecer', () => this.desce(), a); } return; }
    const E = this.E, o = this.o.pontos, antes = (n) => { if (l.length > n) l.at(-1).antes = 1; };
    for (const v of o.velas) if (!E.velas[v.i]) { const ok = this.#limpa(v.i), n = l.length; poe(v, 2.4, ok ? 'Acender a vela dos mortos' : 'Há bestas nesta sala', () => { E.velas[v.i] = 1; const f = o.velas.length - this.velas; j.diz('fogo', { novo: true, p: { x: v.x, y: 0.4, z: v.z } }); j.saque.xp(XP.fogo); if (f) j.vigilia.avisa(`${f === 1 ? 'Falta uma vela' : `Faltam ${f} velas`} para abrir a descida.`); else { this.selo = 0.01; j.vigilia.avisa('O selo da descida afundou-se.'); j.diz('selo', { p: o.descida }); } }, ok); if (ok) antes(n); }
    for (const a of this.arcas) if (a.g.visible && !E.arcas[a.i]) { const ok = a.senhor || this.#limpa(a.sala), n = l.length; poe(a, 2, ok ? 'Abrir a arca' : 'Há bestas nesta sala', () => { E.arcas[a.i] = 1; a.abre = true; const P = j.p, S = j.saque, nv = 1 + E.andar + P.noite * 0.5; j.diz('arca', { p: a }); j.ermo.ganha({ ouro: Math.round((a.senhor ? 60 : 14) * E.andar ** 0.5 * sorte(0.8, 1.3)), ...(Math.random() < 0.5 ? { ervas: 1 } : { ferro: 1 + E.andar }) }); S.xp(XP.arca * 2); for (let i = 0; i < (a.senhor ? 3 : 1); i++) S.larga({ x: a.x, y: 0.5, z: a.z }, gera(P.rpg, nv, { min: a.senhor && !i ? 2 : 1, sorte: h.a.sorte + 0.3 })); if (a.senhor || Math.random() < 0.3) S.runa(escolhe(['fogo', 'gelo', 'veneno', 'sangue'])); }, ok); if (ok) antes(n); }
    if (o.descida) { const falta = o.velas.length - this.velas; poe(o.descida, 3, falta > 0 ? `Selada. Velas acesas: ${this.velas} de ${o.velas.length}` : `Descer ao andar ${E.andar + 1}`, () => this.#andar(E.andar + 1), falta <= 0 && this.selo >= 1); }
    if (o.subida && longe(o.subida, h.p) < 3) poe(o.subida, 3, 'Voltar à superfície', () => j.diz('fala', { nome: 'Os degraus', texto: 'Se subires agora, a cripta fecha-se até amanhã.', o: [{ t: 'Subir para a Sé', sub: 'O que apanhaste fica contigo.', ok: true, f: () => { this.sai(); return null; } }] })); if (o.saida && E.feito) poe(o.saida, 2.6, 'Subir pela luz', () => this.sai());
  }
  rumo() { const E = this.E, h = this.j.heroi.p, o = this.o.pontos, perto = (q) => q.sort((a, b) => longe(a, h) - longe(b, h))[0]; if (E.andar === 3) return E.feito ? { t: 'Sobe pela luz', ...o.saida } : { t: 'A Nave Emparedada', x: this.pl.S[2].x, z: this.pl.S[2].z }; const v = perto(o.velas.filter((q) => !E.velas[q.i])); return v ? { t: `Velas dos mortos: ${this.velas} de ${o.velas.length}`, x: v.x, z: v.z } : { t: 'Desce ao andar seguinte', x: o.descida.x, z: o.descida.z }; }

  anima(dt) {
    if (!this.o) return; const E = this.E, o = this.o; for (const a of this.arcas) { const q = E.arcas[a.i] ? -1.9 : 0; a.t.rotation.x += (q - a.t.rotation.x) * Math.min(1, dt * 5); } for (const l of this.luzes) { const v = E.velas[l.v.i] ? 1 : 0; l.k += (v - l.k) * Math.min(1, dt * 2); l.m.visible = l.k > 0.05; } if (o.selo) { o.selo.position.y = 0.3 - this.selo * 2.4; o.selo.visible = this.selo < 1; } o.raio.visible = E.andar === 3 && !!E.feito; if (o.raio.visible) o.raio.position.set(o.pontos.saida.x, 0, o.pontos.saida.z);
    if (o.ferros) { const m = (this.m4 ??= new T.Matrix4()); this.pl.armas.forEach((q, a) => { const f = (this.t + q.t) % CICLO, y = f < FORA - 0.45 ? -1.2 : f < FORA ? -1.05 + Math.sin(f * 60) * 0.03 : f < FORA + 0.5 ? -0.05 : -0.05 - Math.min(1.15, (f - FORA - 0.5) * 2); for (let i = 0; i < DENTES; i++) o.ferros.setMatrixAt(a * DENTES + i, m.makeTranslation(q.x + (((i % 7) - 3) / 3.6) * (q.h ? 0.9 : 1.9), y, q.z + ((((i / 7) | 0) - 1.5) / 1.6) * (q.h ? 1.9 : 0.9))); }); o.ferros.instanceMatrix.needsUpdate = true; }
  }
  /** Planta do andar no pergaminho: só as salas por onde já se passou. */
  desenha(x, lado) {
    const { g, S } = this.pl, E = this.E, q = lado / G, X = (a) => lado - ((a - CAVE.ox) / L + G / 2) * q, Z = (b) => lado - ((b - CAVE.oz) / L + G / 2) * q, vista = (i, k) => S.some((s) => (E.abertas[s.i] || s.i === 0) && Math.abs(i - s.cx) <= s.a + 5 && Math.abs(k - s.cz) <= s.b + 5); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#3b3024'; x.fillRect(0, 0, lado, lado);
    for (let k = 0; k < G; k++) for (let i = 0; i < G; i++) if (g[k * G + i] && vista(i, k)) { x.fillStyle = g[k * G + i] === 1 ? '#cdb98c' : '#b09c70'; x.fillRect(lado - (i + 1) * q, lado - (k + 1) * q, q + 0.6, q + 0.6); }
    const marca = (p, c, r) => { x.fillStyle = c; x.beginPath(); x.arc(X(p.x), Z(p.z), r, 0, 7); x.fill(); }; for (const v of this.o.pontos.velas) if (E.abertas[v.i]) marca(v, E.velas[v.i] ? '#e8781e' : '#5b4a33', lado * 0.012); if (this.o.pontos.subida) marca(this.o.pontos.subida, '#4a6f8a', lado * 0.012); const d = this.o.pontos.descida, sd = S.find((s) => s.tipo === 'descida'); if (d && E.abertas[sd.i]) marca(d, '#1c1712', lado * 0.016); return [X, Z];
  }
}
