// quest-fundos.js — os fundos em jogo: achar a boca, ler a pedra, vencer o enigma e o guardião, e beber da fonte que dá o dom da terra.
import * as T from 'three';
import { N, longe, sorte, prende, escolhe, ceuDe } from './core.js';
import { CAVE, BOCAS, REGIOES } from './core-mapa.js';
import { G, L } from './world-cripta.js';
import { FUNDOS, ergueFundo, ergueBocas } from './world-fundos.js';
import { DOM_DE, DONS } from './quest-dons.js';
import { gera, XP } from './quest-itens.js';

export const fundosNovos = () => ({ vistos: {}, feitos: {}, em: null, st: {} });
const CICLO = 3.4, FORA = 1.1, DENTES = 28, JUNTO = 15, OLHO = 44;
const novo = () => ({ abertas: {}, enigma: 0, guarda: 0, parede: 0, arcas: {}, lido: 0 });
const DIZ = { sinos: 'Toca a pedra do meio e repete os sinos pela ordem', tochas: 'Acende as cinco taças antes que a primeira se apague', lajes: 'Chega ao pedestal pisando só as lajes que se acendem', espelhos: 'Roda os espelhos e leva a luz à pedra apagada' };

export class Fundos {
  constructor(jogo) { this.j = jogo; this.o = null; this.t = 0; this.fio = 0; this.arcas = []; ergueBocas(jogo.cena); }
  get D() { return this.j.p.fundos; }
  get S() { return (this.D.st[this.reg] ??= novo()); }
  get dentro() { return !!this.o; }
  get titulo() { return FUNDOS[this.reg].nome; }
  get legenda() { const S = this.S; return `${S.guarda ? 'O guardião caiu. A fonte espera.' : S.enigma ? 'O portão abriu. Alguém guarda a fonte.' : DIZ[FUNDOS[this.reg].enigma]} O dia espera lá em cima.`; }
  get feitos() { return Object.keys(this.D?.feitos ?? {}).length; }
  hora() { return this.titulo; }

  // ---------- Entrar e sair ----------
  entra(reg) { const j = this.j; if (j.heroi.sela) j.heroi.desmonta(true); j.ermo.limpa(); this.ergue(reg); const s = this.o.pontos.subida; this.#poe(s.x, s.z + 1.6, 0); j.cavalo.poe(N.cavalo.casa.x, N.cavalo.casa.z, N.cavalo.casa.r); j.companhia?.junta(); j.diz('cripta', { fundo: reg }); j.diz('viagem', {}); j.diz('lugar', { nome: FUNDOS[reg].nome, sub: FUNDOS[reg].sub }); }
  #poe(x, z, r) { const j = this.j, h = j.heroi; Object.assign(h.p, { x, z }); h.p.y = j.cena.sol.chao({ x, y: j.cena.sol.alt(x, z) + 0.4, z }); h.kx = h.kz = h.vxS = h.vzS = 0; h.rumo = r; h.f.rumo = null; j.camara.renova(r); }
  ergue(reg) {
    const j = this.j, C = j.cena; this.#desfaz(); this.reg = reg; this.D.em = reg; const S = this.S; this.o = ergueFundo(C, reg); this.t = 0; this.chefe = null; C.paleta(`fundo-${reg}`, true); if (!S.guarda) delete S.abertas[this.o.P.guarda.i];
    const cr = j.cripta; this.arcas = this.o.pontos.arcas.map((a) => { const g = new T.Group(), t = cr.tampa.clone(); t.position.set(0, 0.52, -0.33); g.add(cr.base.clone(), t); g.position.set(a.x, 0, a.z); g.rotation.y = a.r; if (S.arcas[a.i]) t.rotation.x = -1.9; C.s.add(g); return { ...a, y: 0, g, t, c: C.sol.por(a.x - 0.55, a.x + 0.55, -1, 0.7, a.z - 0.45, a.z + 0.45, { cam: false }) }; });
    if (S.enigma) this.#abre(0, true); if (S.guarda) { this.#abre(1, true); this.o.agua.value = 1; } if (S.parede) this.#cai(true); this.jogoE = { fila: [], n: 0, mostra: 0, toca: 0, ronda: 0, luz: 0, cedo: 0, espera: 0 };
  }
  #desfaz() { if (!this.o) return; const C = this.j.cena; this.j.bestas.limpa(); for (const a of this.arcas) { a.g.removeFromParent(); C.sol.tira(a.c); } this.arcas = []; this.o.desfaz(); this.o = null; this.chefe = null; this.j.dons.limpa(); this.j.feiticos.limpa(); C.rastos.limpa(); }
  sai(poe = true) { if (!this.o) return; const j = this.j, b = j.cena.bocas.find((q) => q.reg === this.reg); j.ermo.limpa(); this.#desfaz(); this.D.em = null; j.cena.paleta(`dia${ceuDe(j.p.noite)}`, true); if (poe) { this.#poe(b.p.x + Math.sin(b.ry) * 1.4, b.p.z + Math.cos(b.ry) * 1.4, b.ry); j.companhia?.junta(); j.diz('viagem', {}); } }
  limpa() { this.#desfaz(); if (this.D) this.D.em = null; }
  retoma() { this.#desfaz(); if (this.D?.em && FUNDOS[this.D.em]) this.ergue(this.D.em); }
  #abre(i, ja = false) { const q = this.o.portoes[i]; if (q.aberto) return; q.aberto = 1; if (ja) q.k = 1; else this.j.diz('fundoAbre', { p: q }); this.o.tira(q.c); }
  #cai(ja = false) { const f = this.o.falsa; if (f.foi) return; f.foi = 1; f.m.visible = false; this.o.tira(f.c); this.S.parede = 1; if (!ja) this.j.diz('paredeFalsa', { p: { x: f.x, y: 1.4, z: f.z }, cor: FUNDOS[this.reg].tom.p }); }

  // ---------- Em jogo ----------
  passo(dt) {
    if (!this.o) return this.#fora(dt); this.t += dt; const j = this.j, h = j.heroi, S = this.S, B = j.bestas, o = this.o, P = o.P;
    for (const s of P.S) if (!S.abertas[s.i] && Math.abs(h.p.x - s.x) < s.mx - 0.6 && Math.abs(h.p.z - s.z) < s.mz - 0.6) { S.abertas[s.i] = 1; this.#acorda(s); }
    for (const q of P.armas) { const f = (this.t + q.t) % CICLO; if (f > FORA && f - dt <= FORA && longe(q, h.p) < 16) j.diz('espigao', { p: { x: q.x, y: 0, z: q.z } }); if (f > FORA && f < FORA + 0.35 && Math.abs(h.p.x - q.x) < (q.h ? 1 : 2) && Math.abs(h.p.z - q.z) < (q.h ? 2 : 1) && h.p.y < 0.6 && h.hp > 0) h.sofre(16, { x: h.p.x - Math.sin(h.rumo), z: h.p.z - Math.cos(h.rumo) }, 2, { chao: true }); }
    const f = o.falsa; if (!f.foi && longe(f, h.p) < 3.1 && h.deu && (h.acao === 'golpe' || h.acao === 'forte' || h.acao === 'empurrao' || h.acao === 'habil')) this.#cai();
    if (o.agua.value < 1 && S.guarda) o.agua.value = Math.min(1, o.agua.value + dt * 0.5); if (!S.enigma) this.#enigma(dt);
    if (this.chefe && this.chefe.hp > 0 && this.chefe.hp < this.chefe.c.hp * 0.5 && !this.chefe.furia) { this.chefe.furia = true; j.diz('furia', { p: this.chefe.p, b: this.chefe }); }
  }
  pisa(x, z) { return !!this.o.P.g[Math.floor((z - CAVE.oz) / L + G / 2) * G + Math.floor((x - CAVE.ox) / L + G / 2)] && !this.o.portoes.some((q) => !q.aberto && Math.abs(z - q.z) < 0.7) && !(!this.o.falsa.foi && Math.abs(x - this.o.falsa.x) < 0.7); }
  segura(b) { const p = b.p, u = (b.bom ??= { x: b.casa?.x ?? p.x, z: b.casa?.z ?? p.z }), n = Math.ceil(Math.hypot(p.x - u.x, p.z - u.z) / 0.5); let ok = this.pisa(p.x, p.z); if (b.solta) for (let i = 1; ok && i < n; i++) ok = this.pisa(u.x + ((p.x - u.x) * i) / n, u.z + ((p.z - u.z) * i) / n); b.solta = 1; if (ok) { u.x = p.x; u.z = p.z; } else { p.x = u.x; p.z = u.z; b.kx = b.kz = 0; } }
  get nv() { const j = this.j; return 1 + (j.p.rpg.nivel - 1) * 0.35 + ({ paul: 0, reis: 1, lumes: 1, brasa: 1.5, neve: 1.5 }[this.reg] ?? 2.5); }
  #limpa(i) { return !!this.S.abertas[i] && !this.j.bestas.vivas.some((b) => b.casa?.sala === i); }
  #nasce(t, s, o = {}) { const j = this.j; let x = s.x, z = s.z; for (let k = 0; k < 26; k++) { const q = { x: s.x + sorte(-1, 1) * (s.mx - 1.8), y: 0, z: s.z + sorte(-1, 1) * (s.mz - 1.8), raio: 0.7 }, u = q.x, v = q.z; j.cena.sol.afasta(q); if (Math.hypot(q.x - u, q.z - v) < 0.05 && longe(q, j.heroi.p) > 4.5) { x = u; z = v; break; } } const b = j.bestas.nasce(t, x, z, true, { id: 'fundo', sala: s.i, x: s.x, z: s.z, r: s.mx * 0.7, y: 0, nv: this.nv, ...o }); if (b) b.zanga = 20; return b; }
  #acorda(s) {
    const j = this.j, F = FUNDOS[this.reg], S = this.S; if (s.tipo === 'combate') { for (const t of F.gente) this.#nasce(t, s); } else if (s.tipo === 'tesouro') { this.#nasce(escolhe(F.gente), s, { elite: { nome: 'Quem Não Quis Sair' } }); }
    else if (s.tipo === 'enigma') { if (!S.enigma) j.vigilia.avisa(`${DIZ[F.enigma]}.`); } else if (s.tipo === 'guarda' && !S.guarda) {
      const q = F.guarda, b = j.bestas.nasce(q.t, s.x, s.z + 5, false, { id: 'fundo', sala: s.i, x: s.x, z: s.z + 2, r: 5, y: 0, nv: this.nv, elite: { nome: q.nome } }); if (!b) return; { const k = q.k ?? 1.45, c = b.c; b.f.no.scale.setScalar(k); b.f.mat.color.set(q.cor ?? 0xffffff); if (b.f.aura) b.f.aura.visible = false; c.h *= k; c.raio *= k ** 0.7; c.alcance *= k ** 0.6; } b.c.nome = q.nome; b.c.poderes = q.poderes; b.c.hp = (52 + this.nv * 15) * [0.75, 1, 1.3][j.p.dif ?? 1]; b.hp = b.c.hp; b.zanga = 40; b.pod = 3; b.rumo = Math.PI; this.chefe = j.ermo.chefe = b; }
  }
  morreu(b) {
    const i = b.casa?.sala; if (!this.o || i === undefined) return; const j = this.j, S = this.S, s = this.o.P.S[i];
    if (b === this.chefe || (s.tipo === 'guarda' && b.c.nome)) { S.guarda = 1; this.chefe = null; for (const x of j.bestas.vivas) if (x !== b) j.bestas.fere(x, 99, b.p, 3); j.diz('senhorCaiu', { p: b.p }); this.#abre(1); j.vigilia.avisa('O segundo portão subiu. Ouve-se água.'); j.saque.larga({ x: b.p.x, y: 0.6, z: b.p.z }, gera(j.p.rpg, this.nv + 1, { min: 2, sorte: j.heroi.a.sorte + 0.4 })); return; }
    if (this.#limpa(i)) { j.diz('limpo', {}); j.saque.xp(XP.limpo * 0.8); }
  }

  // ---------- Enigmas ----------
  #enigma(dt) {
    const j = this.j, h = j.heroi, E = this.o.enigma, J = this.jogoE, q = E.pecas; if (!this.S.abertas[this.o.P.enigma.i]) return;
    if (E.tipo === 'sinos') { if (J.espera > 0 && (J.espera -= dt) <= 0) this.#repete(); if (J.mostra > 0) { J.mostra -= dt; const n = J.fila.length, k = n - Math.ceil(J.mostra / 0.62); if (k !== J.k && k >= 0 && k < n) { J.k = k; this.#toca(q[J.fila[k]]); } } }
    else if (E.tipo === 'tochas') { let on = 0; for (const e of q) if (e.t > 0) { e.t -= dt; if (e.t <= 0) { j.diz('apaga', { p: e }); } else { on++; if (e.t < 3 && Math.random() < dt * 8) j.cena.efe.solta(e.x, 1.6, e.z, 2, [0.2, 0.2, 0.22], { f: 0.5, tam: 0.3, forma: 2, vida: 0.9, g: -1 }); } } if (on === q.length) this.#certo(); }
    else if (E.tipo === 'lajes') {
      J.luz -= dt; if (J.luz <= 0) { J.luz = 6.5; J.vez = 0; for (const e of q) e.v = 0; } const vis = 6.5 - J.luz; let n = 0; for (const e of q) { if (e.ok) { const d = Math.abs(e.x - E.x) + Math.abs(e.z - E.z); e.k = prende(1 - Math.abs(vis - 0.5 - d * 0.16) * 1.5, 0, 1) * (vis < 3.4 ? 1 : 0); n++; } }
      if (h.p.y < 0.35 && !h.noAr) for (const e of q) { const em = Math.abs(h.p.x - e.x) < e.w && Math.abs(h.p.z - e.z) < e.w; if (em && !e.ok && !(e.cai > 0)) { e.cai = 1.3; J.ponta = e; J.pt = 0; j.diz('espigao', { p: { x: e.x, y: 0, z: e.z } }); h.sofre(13 + this.nv * 2, { x: E.x, z: E.z }, 9, { chao: true }); } if (em && e.ok) e.k = Math.max(e.k, 0.8); } for (const e of q) if (e.cai > 0) e.cai -= dt; if (J.ponta) J.pt += dt;
    } else { const r = E.caminho(); J.pts = r.pts; const k = r.certo ? 1 : 0; E.k += (k - E.k) * Math.min(1, dt * 5); if (r.certo) { J.cedo += dt; if (J.cedo > 0.7) this.#certo(); } else J.cedo = 0; }
  }
  #toca(e) { e.v = 1; e.a = 1; this.j.diz('fundoNota', { p: e, i: e.i, cor: e.cor }); }
  #certo() { if (this.S.enigma) return; this.S.enigma = 1; const j = this.j, E = this.o.enigma; j.diz('fundoCerto', { p: { x: E.x, y: 0, z: E.z } }); this.#abre(0); j.saque.xp(XP.arca * 3); j.vigilia.avisa('O portão subiu.'); }
  #erra() { const j = this.j, J = this.jogoE; J.n = 0; J.ronda = Math.max(0, J.ronda - 1); J.fila = []; j.diz('fundoErro', { p: this.o.enigma }); this.#nasce(this.o.F.gente[0], this.o.P.enigma); j.vigilia.avisa('Fora de ordem. Alguém acordou.', true); }
  #repete() { const J = this.jogoE; J.n = 0; J.k = -1; if (J.fila.length < 3 + J.ronda) while (J.fila.length < 3 + J.ronda) { const x = (Math.random() * 4) | 0; if (x !== J.fila.at(-1)) J.fila.push(x); } J.mostra = J.fila.length * 0.62 + 0.3; }
  #bate(e) { const J = this.jogoE; this.#toca(e); if (J.mostra > 0 || !J.fila.length) return; if (J.fila[J.n] !== e.i) return this.#erra(); if (++J.n < J.fila.length) return; if (++J.ronda >= 3) return this.#certo(); J.fila = []; this.j.vigilia.avisa(`Certo. Faltam ${3 - J.ronda}.`); J.espera = 1.1; }

  // ---------- À superfície ----------
  #fora(dt) {
    const j = this.j, D = this.D, h = j.heroi; if (!D || CAVE.x < h.p.x) return; let a = null, m = OLHO; for (const b of j.cena.bocas) { const d = longe(b, h.p); if (d < m) { m = d; a = b; } } this.junto = a; if (!a || D.feitos[a.reg]) return; const c = new T.Color(FUNDOS[a.reg].brilho), v = [c.r * 1.8 + 0.1, c.g * 1.8 + 0.1, c.b * 1.8 + 0.1];
    // Lumes que saem de quem passa e vão morrer à boca.
    this.fio -= dt; if (this.fio <= 0) { this.fio = 0.16; const k = Math.random() ** 1.4, x = a.x + (h.p.x - a.x) * k * 0.85 + sorte(-0.9, 0.9), z = a.z + (h.p.z - a.z) * k * 0.85 + sorte(-0.9, 0.9), y = j.cena.sol.alt(x, z) + sorte(0.4, 1.3); j.cena.efe.solta(x, y, z, 1, v, { f: 0.25, tam: 0.085, vida: 2.2, sobe: 0.7, g: -0.12 }); }
    if (!D.vistos[a.reg]) { if (this.ouviu !== a.reg) { this.ouviu = a.reg; j.diz('sussurro', { p: a }); j.vigilia.avisa('Há lumes baixos no ar, todos a ir para o mesmo lado.'); } if (m < JUNTO) { D.vistos[a.reg] = 1; j.diz('lugar', { nome: 'Uma boca na terra', sub: `${REGIOES[a.reg]}. ${this.feitos} de 10 fundos vencidos.` }); j.diz('descobre', { id: `fundo-${a.reg}` }); j.saque.xp(XP.arca); } }
  }
  /** Para o mapa: só as bocas que já se viram. */
  marcas() { const D = this.D; return D ? this.j.cena.bocas.filter((b) => D.vistos[b.reg]).map((b) => ({ nome: FUNDOS[b.reg].nome, x: b.x, z: b.z, feito: !!D.feitos[b.reg], diz: D.feitos[b.reg] ? 'A fonte já te deu o que tinha.' : `Lá em baixo: ${DONS[DOM_DE[b.reg]].nome}.` })) : []; }

  sugere(h, poe, l) {
    const j = this.j, antes = (n) => { if (l.length > n) l.at(-1).antes = 1; };
    if (!this.o) { const b = this.junto; if (!b || longe(b.p, h.p) > 3 || h.sela) return; const F = FUNDOS[b.reg], dia = j.p.fase === 'dia', ok = dia; poe({ x: b.x, y: b.y, z: b.z }, 3.6, !dia ? 'Só se desce de dia' : this.D.feitos[b.reg] ? `Voltar a ${F.nome}` : `Descer: ${F.nome}`, () => this.entra(b.reg), ok); return; }
    const o = this.o, S = this.S, p = o.pontos, E = o.enigma, J = this.jogoE, F = o.F, so = this.#limpa(o.P.enigma.i);
    if (longe(p.epitafio, h.p) < 2.6) { const n = l.length; poe(p.epitafio, 2.6, 'Ler a pedra', () => { S.lido = 1; j.diz('fala', { nome: F.nome, texto: F.pedra, o: [{ t: 'Fechar', ok: true, f: () => null }] }); }, true); antes(n); }
    if (!o.falsa.foi && longe(o.falsa, h.p) < 3) { const n = l.length; poe({ ...o.falsa, y: 0 }, 3, 'Empurrar a parede rachada', () => this.#cai(), true); antes(n); }
    if (!S.enigma && S.abertas[o.P.enigma.i]) {
      const n = l.length; if (E.tipo === 'sinos') { if (longe(E, h.p) < 2.3) poe({ x: E.x, y: 0, z: E.z }, 2.3, J.fila.length ? 'Ouvir outra vez' : 'Tocar na pedra', () => this.#repete(), !(J.mostra > 0)); for (const e of E.pecas) if (longe(e, h.p) < 2.6) poe(e, 2.6, 'Tocar o sino', () => this.#bate(e), !(J.mostra > 0)); }
      else if (E.tipo === 'tochas') { for (const e of E.pecas) if (e.t <= 0 && longe(e, h.p) < 2.3) poe(e, 2.3, 'Acender a taça', () => { const on = E.pecas.filter((q) => q.t > 0).length; e.t = 14.5; j.diz('fogo', { novo: true, p: { x: e.x, y: 1.4, z: e.z } }); if (on === 1 && !J.onda) { J.onda = 1; this.#nasce(F.gente[0], o.P.enigma); } }, true); }
      else if (E.tipo === 'lajes') { if (longe(E, h.p) < 1.7) poe({ x: E.x, y: 0, z: E.z }, 1.7, 'Rodar a pedra do pedestal', () => this.#certo(), true); }
      else for (const e of E.pecas) if (longe(e, h.p) < 2) poe(e, 2, 'Rodar o espelho', () => { e.o ^= 1; j.diz('espelhoRoda', { p: e }); }, true); antes(n); void so;
    }
    for (const a of this.arcas) if (!S.arcas[a.i]) { const ok = this.#limpa(a.sala), n = l.length; poe(a, 2, ok ? 'Abrir a arca' : 'Há bestas nesta sala', () => { S.arcas[a.i] = 1; j.diz('arca', { p: a }); j.ermo.ganha({ ouro: Math.round(24 * sorte(0.8, 1.4)), ferro: 2, ervas: 1 }); j.saque.xp(XP.arca * 2); j.saque.larga({ x: a.x, y: 0.5, z: a.z }, gera(j.p.rpg, this.nv, { min: 1, sorte: h.a.sorte + 0.5 })); if (Math.random() < 0.5) j.saque.runa(escolhe(['fogo', 'gelo', 'veneno', 'sangue'])); j.acasos?.pagina?.(true); }, ok); if (ok) antes(n); }
    if (S.guarda) { const k = DOM_DE[this.reg], n = l.length; if (!this.D.feitos[this.reg] && longe(p.fonte, h.p) < 3.4) { poe(p.fonte, 3.4, `Beber da fonte: ${DONS[k].nome}`, () => this.#bebe(k), true); antes(n); } if (this.D.feitos[this.reg] && longe(p.saida, h.p) < 2.4) poe(p.saida, 2.4, 'Subir pela luz', () => this.sai()); }
    if (longe(p.subida, h.p) < 3) poe(p.subida, 3, 'Voltar à superfície', () => this.sai());
  }
  #bebe(k) { const j = this.j, h = j.heroi; this.D.feitos[this.reg] = 1; h.hp = h.max; j.dons.aprende(k); j.saque.xp(XP.cronica * 0.7); j.ermo.ganha({ ouro: 40 }); j.acasos?.pagina?.(true); j.diz('fundoFonte', { p: this.o.pontos.fonte }); }
  rumo() { const o = this.o, S = this.S, p = o.pontos, F = o.F; if (!S.enigma) return { t: S.abertas[o.P.enigma.i] ? DIZ[F.enigma] : F.nome, x: o.P.enigma.x, z: o.P.enigma.z }; if (!S.guarda) return { t: F.guarda.nome, x: o.P.guarda.x, z: o.P.guarda.z }; return this.D.feitos[this.reg] ? { t: 'Sobe pela luz', ...p.saida } : { t: 'Bebe da fonte', x: p.fonte.x, z: p.fonte.z }; }

  anima(dt) {
    if (!this.o) return; const o = this.o, S = this.S, E = o.enigma, J = this.jogoE, C = this.j.cena; for (const a of this.arcas) { const q = S.arcas[a.i] ? -1.9 : 0; a.t.rotation.x += (q - a.t.rotation.x) * Math.min(1, dt * 5); } for (const q of o.portoes) { if (q.aberto) q.k = Math.min(1, q.k + dt * 0.55); q.m.position.y = q.k * q.k * (3 - 2 * q.k) * 4.1; q.m.visible = q.k < 1; } o.raio.visible = !!this.D.feitos[this.reg]; if (o.raio.visible) o.raio.position.set(o.pontos.saida.x, 0, o.pontos.saida.z);
    if (o.ferros) { const m = (this.m4 ??= new T.Matrix4()); o.P.armas.forEach((q, a) => { const f = (this.t + q.t) % CICLO, y = f < FORA - 0.45 ? -1.2 : f < FORA ? -1.05 + Math.sin(f * 60) * 0.03 : f < FORA + 0.5 ? -0.05 : -0.05 - Math.min(1.15, (f - FORA - 0.5) * 2); for (let i = 0; i < DENTES; i++) o.ferros.setMatrixAt(a * DENTES + i, m.makeTranslation(q.x + (((i % 7) - 3) / 3.6) * (q.h ? 0.9 : 1.9), y, q.z + ((((i / 7) | 0) - 1.5) / 1.6) * (q.h ? 1.9 : 0.9))); }); o.ferros.instanceMatrix.needsUpdate = true; }
    if (E.tipo === 'sinos') for (const e of E.pecas) { e.v = Math.max(0, e.v - dt * 1.5); e.k = S.enigma ? 0.45 : e.v; e.a = Math.max(0, e.a - dt * 0.35); e.m.rotation.x = Math.sin(C.t * 6.5) * e.a * 0.4; }
    else if (E.tipo === 'tochas') for (const e of E.pecas) { const v = S.enigma ? 1 : e.t > 0 ? Math.min(1, 0.45 + e.t / 9) : 0; e.k += (v - e.k) * Math.min(1, dt * 6); e.m.visible = e.k > 0.05; }
    else if (E.tipo === 'lajes') { for (const e of E.pecas) { const k = S.enigma ? (e.ok ? 0.5 : 0) : e.k; e.m.position.y = 0.02 - (e.cai > 0 ? 0.08 : 0); (this.cor ??= new T.Color()).set(o.F.brilho).multiplyScalar(k * 0.85); E.brilho.setColorAt(e.n, this.cor); } E.brilho.instanceColor.needsUpdate = true; const q = E.pontas; q.visible = !!J.ponta && J.pt < 1.1; if (q.visible) { const m = (this.m4 ??= new T.Matrix4()), y = J.pt < 0.08 ? J.pt * 12 - 1 : J.pt < 0.6 ? 0 : -(J.pt - 0.6) * 2.4; for (let i = 0; i < 9; i++) q.setMatrixAt(i, m.makeTranslation(J.ponta.x + ((i % 3) - 1) * 0.5, y, J.ponta.z + (((i / 3) | 0) - 1) * 0.5)); q.instanceMatrix.needsUpdate = true; } }
    else { const c = new T.Color(o.F.brilho); for (const e of E.pecas) { const r = e.o ? -Math.PI / 4 : Math.PI / 4; e.r += (r - e.r) * Math.min(1, dt * 7); e.m.rotation.y = e.r; } const r = J.pts ?? E.caminho().pts; for (let i = 1; i < r.length; i++) { const a = { x: r[i - 1].x, y: 1.5, z: r[i - 1].z }, b = { x: r[i].x, y: 1.5, z: r[i].z }; C.efe.linha(`raio${i}`, a, b, { cor: [c.r * 2.4 + 0.2, c.g * 2.4 + 0.2, c.b * 2.4 + 0.2], w: 0.1, luz: true }); } if (S.enigma) E.k = 1; }
  }
  desenha(x, lado) {
    const { g, S } = this.o.P, E = this.S, q = lado / G, X = (a) => lado - ((a - CAVE.ox) / L + G / 2) * q, Z = (b) => lado - ((b - CAVE.oz) / L + G / 2) * q, vista = (i, k) => S.some((s) => (E.abertas[s.i] || s.i === 0) && Math.abs(i - s.cx) <= s.a + 5 && Math.abs(k - s.cz) <= s.b + 5); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#3b3024'; x.fillRect(0, 0, lado, lado); for (let k = 0; k < G; k++) for (let i = 0; i < G; i++) if (g[k * G + i] && vista(i, k)) { x.fillStyle = g[k * G + i] === 1 ? '#cdb98c' : '#b09c70'; x.fillRect(lado - (i + 1) * q, lado - (k + 1) * q, q + 0.6, q + 0.6); }
    const marca = (p, c) => { x.fillStyle = c; x.beginPath(); x.arc(X(p.x), Z(p.z), lado * 0.013, 0, 7); x.fill(); }; marca(this.o.pontos.subida, '#4a6f8a'); if (E.abertas[this.o.P.enigma.i]) marca(this.o.enigma, E.enigma ? '#2f8a6a' : '#e8781e'); if (E.guarda) marca(this.o.pontos.fonte, '#3b9aa8'); return [X, Z];
  }
}
