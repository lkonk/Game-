// quest-marca.js — as cidades a defender depois da Portagem, uma a seguir à outra e todas no mapa do mundo. Chega-se a pé, a cavalo ou com o estafeta. Cada uma tem noites, inimigos, senhor e defesas próprias, e a vitória abre a terra da cidade seguinte. Dentro de uma cidade por salvar, o dia da Portagem fica parado.
import * as T from 'three';
import { N, longe, sorte, vira, escolhe, prende, ceuDe } from './core.js';
import { PENHA, SITIOS, alt, naCave, naCidade, sitio, REGIOES } from './core-mapa.js';
import { CIDADES, SENHORES, noiteDe } from './quest-cidades.js';
import { PORTAS, COLUNAS, FAROL, SOCOS, MURO, POCOS, erguePenha } from './world-marca.js';
import { Figura, lanca } from './entities.js';
import { comTraje } from './entities-guarda-roupa.js';
import { SOLDADO } from './entities-tropa.js';
import { gera, atraso, perda, custoTempera } from './quest-itens.js';
import { partidaNova } from './quest.js';
import './entities-hoste.js';

const { sin, cos, abs, max, min, hypot, PI, atan2 } = Math, BRASA = [2.2, 0.8, 0.2], AVISO = [2, 0.4, 0.12];
/** Meio da muralha da cidade em jogo. */
let X = PENHA.x, Z = PENHA.z;
export const DIA = 170, PREPARO = 22, TETO = 330;
/** Onde o estafeta espera, na praça da Portagem. */
export const ESTAFETA = { x: -9.5, z: -47 };
export const marcaNova = (cidade = 0, feitas = []) => ({ cidade, feitas, visto: 0, dentro: 0, noite: 0, fase: 'dia', resta: DIA, livre: 0, defesas: {}, portoes: [1, 1, 1], farol: 1, tabuas: 12, arcas: {}, pilhas: {}, limpas: {}, melhor: 0, salvo: null });

/** Sítio de cada patrulha no campo. Quem a compõe está em `CIDADES`. */
const PATRULHAS = [[-32, 48], [29, 43], [31, 80], [-24, 84]];
/** Defesas que se compram com tábuas (e ferro, no segundo nível). */
export const DEFESAS = {
  balistas: { n: 'Balistas da muralha', d: ['Duas balistas disparam sozinhas a quem se aproxima.', 'Armação de ferro: disparam mais depressa e furam couraças.'], c: [[10, 0], [16, 4]] },
  breu: { n: 'Caldeirão de breu', d: ['Entorna fogo sobre quem se junta ao portão.', 'Enche-se no dobro do tempo e queima durante mais tempo.'], c: [[8, 0], [14, 3]] },
  estacas: { n: 'Estacas nos três caminhos', d: ['Ferem e travam quem desce o campo.', 'Uma segunda linha, mais acima.'], c: [[8, 0], [12, 0]] },
  sino: { n: 'Sino de gelo', d: ['Toca quando a Hoste chega à muralha e gela os que lá estão.', 'Toca mais vezes e chega mais longe.'], c: [[12, 2], [18, 5]] },
  guarda: { n: 'Guarda da muralha', d: ['Dois soldados nas brechas.', 'Quatro soldados, com melhor ferro.'], c: [[12, 0], [18, 4]] },
};
const HP = [120, 180, 120], HPF = 170, POSTOS = [[-15, -3.4], [15, -3.4], [-1.6, -4], [1.6, -4]];
const PELE = [0xb98a6c, 0x9a6a4a, 0xc89a7c, 0x7a5038, 0xb07a58], CABELO = [['tranca', 0x8a8076], ['solto', 0x3a2016], ['tranca', 0x2a4a50], ['longo', 0x1a1c2c], ['tranca', 0x6a3418]], CASTELA = (k) => comTraje({ mulher: true, h: 1.74, pele: PELE[k], cabelo: CABELO[k], labios: 0x8a4a42, mao: lanca, capa: CIDADES[k].capa, estilo: 'heroi' }, 'capitao'), MOCO = () => comTraje({ h: 1.72, pele: 0xc4987a, cabelo: ['solto', 0x3a2616], capa: 0x2f4a62, estilo: 'gente' }, 'soldado');
const larga = (f) => { f.no.removeFromParent(); f.no.traverse((m) => { if (m.isMesh && !m.geometry.userData.fica && m !== f.mancha) m.geometry.dispose(); }); f.osso?.dispose(); f.ossoC?.dispose(); };

export class Marca {
  constructor(jogo) { this.j = jogo; this.o = null; this.guarda = []; this.barris = []; this.pedras = []; this.setas = []; this.fila = []; this.t = 0; this.tempestade = false; this.moco = null; }
  /** Estado guardado da campanha e o da cidade que está erguida: uma cidade salva, ou que ainda não chamou, vive em paz. */
  get R() { return (this.j.p.marca ??= marcaNova()); }
  get ativa() { return !!this.o && this.aberta && this.k === this.R.cidade; }
  get M() { return this.o && !this.ativa ? this.paz : this.R; }
  /** Só conta como estar lá dentro quando a cidade está por defender. */
  get dentro() { return this.ativa && !!this.R.dentro; }
  get S() { return SITIOS[this.o ? this.k : this.R.cidade]; }
  get cid() { return CIDADES[this.o ? this.k : this.R.cidade]; }
  get noites() { return this.cid.noites.length; }
  get titulo() { return this.S.nome; }
  get no() { return noiteDe(this.k ?? this.R.cidade, this.M.noite); }
  get nv() { const M = this.R; return max(4.6, 1 + (this.j.p.rpg.nivel - 1) * 0.42) + M.cidade * 0.8 + min(M.noite, 14) * 0.38 - (M.quedas ?? 0) * 0.55; }
  hora() { const M = this.M, s = Math.ceil(max(0, M.resta)), r = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, d = M.noite < this.noites ? `${M.noite + 1} de ${this.noites}` : `${M.noite + 1}`; return M.fase === 'dia' ? `Dia ${d}, ${r}` : M.fase === 'preparo' ? `Entardecer, ${r}` : `Noite ${d}, vaga ${min(this.vaga ?? 0, this.no.v.length)} de ${this.no.v.length}`; }
  /** O céu daqui não é o da Portagem: o mundo recebe esta vista da partida. */
  vista(P) { if (!this.dentro) return P; const M = this.M, v = Object.create(P); Object.defineProperties(v, { fase: { value: M.fase === 'dia' ? 'dia' : M.fase === 'preparo' ? 'preparo' : 'noite' }, noite: { value: min(M.noite, 6) }, resta: { value: M.fase === 'dia' ? (M.resta / DIA) * N.dia : M.resta } }); return v; }
  get aberta() { return !!this.j.p.livre; }

  // ---------- Chegar e partir ----------
  /** Leva quem joga ao portão do sul da cidade `k`. É o que fazem o estafeta e o mapa. */
  leva(k = this.R.cidade, filme = true) {
    const j = this.j, h = j.heroi; if (h.sela) h.desmonta(true); j.ermo.limpa(); if (this.o && this.k !== k) this.#desfaz(); if (!this.o) this.ergue(k); this.R.dentro = 0; this.#poe(X, Z - 31, 0); j.cavalo.poe(X + 6, Z - 45, 0); j.companhia?.junta(); j.diz('viagem', {}); if (this.ativa) this.#chega(filme); else j.diz('lugar', { nome: this.S.nome, sub: this.cid.sub });
  }
  /** Passou o portão de uma cidade por defender: a partir daqui conta o relógio dela. */
  #chega(filme = true) {
    const j = this.j, M = this.R, nova = !M.visto; M.dentro = 1; M.visto = 1; j.ermo.limpa(); if (M.fase !== 'dia') { M.fase = 'dia'; M.resta = max(60, M.resta); } this.#patrulhas(); this.#ceu(); this.#arruma(); j.vigilia.salva(true);
    const diz = () => { j.diz('lugar', { nome: this.S.nome, sub: M.livre ? this.cid.sub : `${['Três', 'Quatro', 'Cinco'][this.noites - 3]} noites contra ${this.cid.hoste}` }); if (nova) j.vigilia.avisa(`Fala com ${this.cid.dona}, ${this.cid.cargo}, ao pé do farol. Ergue defesas com tábuas.`); }; if (nova && filme && !j.manual) j.filme.toca(this.#chegada(), diz); else diz();
  }
  /** De dia pode-se sair a pé: a cidade fica à espera, e o dia da Portagem volta a andar. */
  #parte() { const j = this.j; this.R.dentro = 0; for (let i = j.bestas.l.length - 1; i >= 0; i--) if (j.bestas.l[i].casa?.id?.startsWith?.('marca')) j.bestas.tira(i); j.cena.paleta(`dia${ceuDe(j.p.noite)}`); j.vigilia.avisa(`${this.S.nome} espera por ti. Volta antes que te esqueças do caminho.`); }
  /** Ergue a cidade que estiver perto e desmonta a que ficou para trás: só há uma de cada vez. */
  perto(ja = false, dt = 0) {
    if (!ja && (this.pT = (this.pT ?? 0) - dt) > 0) return; this.pT = 0.5; const j = this.j, p = j.heroi.p; if (j.p.fase === 'menu') return; if (naCave(p.x)) { if (this.o && !this.R.dentro) this.#desfaz(); return; }
    if (this.o) { if (!this.dentro && hypot(p.x - X, p.z - Z - 40) > 330) this.#desfaz(); return; } const k = SITIOS.findIndex((q) => hypot(p.x - q.x, p.z - q.z - 40) < (ja ? 330 : 280)); if (k >= 0) this.ergue(k);
  }
  #poe(x, z, r) { const j = this.j, h = j.heroi; Object.assign(h.p, { x, z, y: max(0, alt(x, z)) }); h.kx = h.kz = h.vxS = h.vzS = 0; h.noAr = false; h.vy = 0; h.rumo = r; h.f.rumo = null; j.camara.renova(r); }
  ergue(k = this.R.cidade) {
    const j = this.j; this.#desfaz(); this.k = k; this.o = erguePenha(j.cena, k); X = PENHA.x; Z = PENHA.z; this.paz = { ...marcaNova(k), resta: Infinity, livre: 1, defesas: { balistas: 1, breu: 1, sino: 1, guarda: 2 }, arcas: [1, 1, 1, 1], pilhas: [1, 1, 1, 1, 1, 1], limpas: [1, 1, 1, 1] }; this.castela = { f: new Figura(CASTELA(k)), p: { x: X + 3.6, y: 0, z: Z - 15.4 }, r: 0 }; j.cena.s.add(this.castela.f.no); this.vaga = 0; this.clock = 0; this.balT = [2, 3.4]; this.breuT = 0; this.sinoT = 4; this.repT = 0; this.o.portas.forEach((q, i) => { q.i = i; }); this.#arruma(); this.#forma();
  }
  #desfaz() { if (!this.o) return; const j = this.j; if (this.dentro) j.bestas.limpa(); for (const s of this.guarda) larga(s.f); this.guarda = []; larga(this.castela.f); this.castela = null; this.barris = []; this.pedras = []; this.setas = []; this.fila = []; this.chefe = null; this.tempestade = false; this.fimT = 0; this.o.desfaz(); this.o = null; }
  limpa() { this.#desfaz(); if (this.j.p.marca) this.j.p.marca.dentro = 0; }
  retoma() { this.#desfaz(); if (this.aberta && this.R.dentro) this.ergue(); else this.R.dentro = 0; }
  /** Uma noite guardada a meio recomeça ao entardecer; de dia, tudo volta ao sítio. */
  aposRetoma() { if (!this.dentro) { this.perto(true); return; } const j = this.j, h = j.heroi.p, g = j.ermo.grupos; j.bestas.limpa(); for (const k in g) if (k.startsWith('marca')) delete g[k]; if (this.M.fase === 'noite') this.repete(); else { if (abs(h.x - X) > 46 || h.z < Z - 36 || h.z > Z + 118) this.#poe(X, Z - 31, 0); if (this.M.fase === 'dia') this.#patrulhas(); this.#ceu(true); } }
  /** Volta ao entardecer desta noite, com o que havia então. */
  repete() { const j = this.j, M = this.M; j.saque.limpa(); if (M.salvo) Object.assign(M, structuredClone(M.salvo)); j.bestas.limpa(); j.heroi.renova(true); M.farol = 1; this.#limpaNoite(); this.#poe(X, Z - 12, 0); j.companhia?.junta(); if (M.fase === 'noite') M.fase = 'preparo'; if (M.fase === 'preparo') { M.resta = PREPARO; j.diz('preparo', {}); j.vigilia.avisa(`${this.no.nome}. Prepara-te.`); } else this.#patrulhas(); this.#arruma(); this.#forma(); this.#ceu(true); }
  acorda() { const M = this.M, j = this.j; j.heroi.renova(true); if (M.fase === 'dia') { M.resta = max(10, M.resta - 25); this.#poe(X, Z - 26, 0); j.vigilia.avisa('Trouxeram-te para dentro das muralhas. Perdeste parte do dia.'); } else { M.quedas = min(3, (M.quedas ?? 0) + 1); this.repete(); j.vigilia.avisa(this.caiu ? 'O farol apagou-se. Volta ao entardecer.' : 'Levantaram-te. A noite recomeça ao entardecer.', true); this.caiu = false; } }
  #limpaNoite() { this.vaga = 0; this.clock = 0; this.fila = []; this.chefe = null; this.tempestade = false; this.fimT = 0; this.barris = []; this.pedras = []; this.setas = []; if (this.o) for (const m of [...this.o.barris, ...this.o.pedregulhos]) m.visible = false; }
  #ceu(ja = false) { const M = this.M; this.j.cena.paleta(M.fase === 'dia' ? 'marcaDia' : M.fase === 'preparo' ? 'marcaTarde' : this.no.ceu, ja); }

  // ---------- Fortaleza ----------
  /** Mostra o que está construído, de pé ou em baixo. */
  #arruma() { const o = this.o, M = this.M, D = M.defesas; if (!o) return; o.colGrade.on = M.fase !== 'dia'; o.balistas.forEach((b) => { b.pe.visible = b.arma.visible = !!D.balistas; }); o.breu.visible = !!D.breu; o.estacas.forEach((m, i) => { m.visible = (D.estacas ?? 0) > i; }); o.sino.visible = o.colSino.on = !!D.sino; o.arcas.forEach((a) => { a.m.visible = !M.arcas[a.i]; }); o.pilhas.forEach((a) => { a.m.visible = !M.pilhas[a.i]; }); o.portas.forEach((q) => { const v = M.portoes[q.i] > 0; q.viva.visible = v; q.rota.visible = !v; q.fechada = v && M.fase !== 'dia'; q.col.on = q.fechada; }); }
  #forma() { const n = [0, 2, 4][this.M.defesas.guarda ?? 0], nv = this.M.defesas.guarda ?? 0; for (const s of this.guarda.splice(0)) larga(s.f); for (let i = 0; i < n; i++) { const f = new Figura(SOLDADO(i)); this.j.cena.s.add(f.no); const [x, z] = POSTOS[i]; this.guarda.push({ k: `M${i}`, i, f, p: { x: X + x, y: 0, z: Z + z, raio: 0.35 }, rumo: 0, hp: 60 + nv * 40, max: 60 + nv * 40, dano: 1.6 + nv * 0.8, est: 'posto', a: 0, k0: 0, esp: sorte(0, 1), v: 0, deu: true, alma: false }); } }
  porta(i) { return this.o?.portas[i] ?? null; }
  aoPe(p) { return this.o?.portas.find((q) => abs(p.x - X - q.x) < q.m + 1.6 && p.z > Z + 1 && p.z < Z + 7) ?? null; }
  bate(i, n, forte = false) { const M = this.M, q = this.o.portas[i]; if (!q?.fechada) return; M.portoes[i] = max(0, M.portoes[i] - n / HP[i] / (1 + min(M.noite, 12) * 0.06)); const p = { x: X + q.x, y: 0.6, z: Z + 2.6 }; q.abala = 1; this.j.diz('madeira', { p, k: forte ? 1.6 : 0.8 }); this.j.cena.solta(p.x, 1.4, p.z, forte ? 22 : 8, [0.5, 0.36, 0.2], { f: 3, tam: 0.1, sobe: 2, g: 9, forma: 3 }); if (M.portoes[i] <= 0) { this.#arruma(); this.j.diz('portaRompe', { p }); this.j.vigilia.avisa(`${q.nome}: caiu!`, true); } }
  fereFarol(n) { const M = this.M; if (M.farol <= 0 || M.fase !== 'noite') return; M.farol = max(0, M.farol - n / HPF / (1 + min(M.noite, 12) * 0.06)); const p = { x: X + FAROL.x, y: 4.4, z: Z + FAROL.z }; this.j.diz('farolFerido', { p }); if (this.t - (this.avF ?? -9) > 9) { this.avF = this.t; this.j.vigilia.avisa('Estão a apagar o farol!', true); } if (M.farol <= 0) { this.caiu = true; this.j.vigilia.desmaio = 2.4; this.j.diz('farolCai', { p }); this.j.vigilia.avisa('O farol apagou-se.', true); } }
  arranja(i) { const M = this.M; if (M.tabuas < 1) return; M.tabuas--; const antes = M.portoes[i]; M.portoes[i] = min(1, antes + 0.3); this.#arruma(); this.j.diz('martela', { p: { x: X + PORTAS[i].x, y: 0.5, z: Z + 1.4 } }); if (antes <= 0) this.#empurra(i); }
  /** Quem estiver debaixo da porta quando ela se levanta fica de um dos lados. */
  #empurra(i) { const q = this.o.portas[i]; for (const b of [...this.j.bestas.vivas, this.j.heroi]) if (abs(b.p.x - X - q.x) < q.m + 0.5 && b.p.z > Z + 0.6 && b.p.z < Z + 3.2) b.p.z = b === this.j.heroi || b.p.z < Z + 1.8 ? Z + 0.6 : Z + 3.4; }
  tabuas(n, p) { this.M.tabuas += n; this.j.diz('ganho', { texto: `+${n} tábua${n > 1 ? 's' : ''}` }); if (p) this.j.diz('madeira', { p, k: 0.3 }); }

  // ---------- Bestas ----------
  #patrulhas() { const M = this.M; if (M.fase !== 'dia') return; PATRULHAS.forEach(([px, pz], i) => { if (M.limpas[i]) return; const q = { x: px, z: pz, l: this.cid.patrulhas[i] }; q.l.slice(0, M.noite ? 3 : 2).forEach((t, k) => { const a = k * 2.1, x = X + q.x + sin(a) * 2.6, z = Z + q.z + cos(a) * 2.6; this.j.bestas.nasce(t, x, z, false, { id: `marcaP${i}`, x: X + q.x, z: Z + q.z, r: 5, nv: this.nv - 0.4 }); }); }); }
  poeBesta(t, p, col = 1) { const b = this.j.bestas.nasce(t, prende(p.x, X - 40, X + 40), prende(p.z, Z - 33, Z + 116), false, { id: 'marca', col, x: X, z: Z, r: 6, nv: this.nv }); if (b) { b.via = p.via ?? 0; if (!p.via) while (b.via < 4 && COLUNAS[col][b.via][1] > b.p.z - Z) b.via++; b.rumo = PI; this.j.cena.efe.solta(b.p.x, b.p.y + 0.8, b.p.z, 10, [0.5, 0.3, 0.18], { f: 1.6, tam: 0.5, sobe: 1, forma: 2, a: 0.5 }); } return b; }
  /** Decide a quem se vira uma besta da vaga: só vê quem joga se não houver muralha pelo meio. */
  pensa(b, h, dh) {
    const L = b.p.z - Z, H = h.p.z - Z, cima = h.p.y > 2.6 && H > -2.4 && H < 3.2, fora = L > 1.4, mesmo = (H > 1.4 && !cima) === fora || this.o.portas.some((q) => !q.fechada && abs(b.p.x - X - q.x) < 6 && abs(L) < 9); let s = null, D = 5; for (const g of this.guarda) if (g.est !== 'caido') { const d = longe(g.p, b.p); if (d < D && ((g.p.z < Z + 1.4) !== fora || d < 2.6)) { D = d; s = g; } }
    const v = SENHORES.includes(b.t) ? 60 : b.c.nome ? 15 : b.zanga > 0 ? 19 : 9.5; if (h.hp > 0 && !this.j.vigilia.desmaio && dh < v && mesmo && abs(h.p.y - b.p.y) < 2.8 && !(s && D < dh - 0.4)) { b.alvo = 'heroi'; return; } if (s && !b.c.nome) { b.alvo = 'tropa'; b.sold = s; return; } b.alvo = 'casa';
  }
  /** Caminho da vaga: desce a sua coluna, parte a sua porta e vai ao farol. */
  meta(b) {
    const L = b.p.z - Z, x = b.p.x - X, col = b.casa.col ?? 1, q = this.o.portas[col], g = b.c.grade * (b.pressa > 0 ? 1.2 : 1); if (L < 0.6) { if (L > -2.6 && abs(x - q.x) < 5) return { x: X + q.x, z: Z - 4, r: 0.6 }; return { x: X + FAROL.x, z: Z + FAROL.z, r: FAROL.r + 0.5 + b.c.raio, faz: () => this.fereFarol(g) }; }
    const c = COLUNAS[col]; b.via ??= 1; while (b.via < c.length && (L < c[b.via][1] + 1 || hypot(x - c[b.via][0], L - c[b.via][1]) < 3)) b.via++; if (b.via < c.length) return { x: X + c[b.via][0] + b.lado * 1.8, z: Z + c[b.via][1], r: 0.8 };
    if (abs(x - q.x) > q.m + 0.4 && L < 5.6) return { x: X + q.x, z: Z + 6.4, r: 0.5 }; if (q.fechada) return { x: X + q.x + b.lado * (q.m - 0.8), z: Z + 3 + b.c.raio, r: 1, olha: PI, faz: () => this.bate(col, g) }; return { x: X + q.x, z: Z - 3.4, r: 0.5 };
  }
  segura(b) { const p = b.p, x = p.x, z = p.z; p.x = prende(p.x, X - 44, X + 44); p.z = prende(p.z, Z - 35, Z + 119); if (p.x !== x || p.z !== z) b.kx = b.kz = 0; }
  morreu(b) {
    if (!this.dentro) return; const id = b.casa?.id ?? '', M = this.M; if (!id.startsWith('marca')) return; if (id === 'marca') { if (Math.random() < 0.3) this.tabuas(1); if (b.c.nome) { this.tabuas(8); if (this.chefe === b) this.chefe = null; this.j.diz('senhorCaiu', { p: b.p }); if (SENHORES.includes(b.t)) { this.tempestade = false; this.fimT = 3.6; this.fila = []; for (const x of this.j.bestas.vivas) if (x !== b) this.j.bestas.fere(x, 999, b.p, 1); } } return; }
    const i = +id.slice(6); if (!this.j.bestas.vivas.some((x) => x !== b && x.casa?.id === id)) { M.limpas[i] = 1; this.tabuas(4); this.j.saque.xp(60 + M.noite * 20); this.j.diz('limpo', { p: b.p }); this.j.vigilia.avisa('Patrulha vencida. A arca é tua.'); }
  }

  // ---------- Armas da Hoste ----------
  alvoPedra(b) { const l = this.o.portas.filter((q) => q.fechada), q = l.length ? escolhe(l) : null; void b; return q ? { x: X + q.x, z: Z + 3 } : { x: X + FAROL.x, z: Z + FAROL.z + 2.4 }; }
  /** Projétil em arco com o sítio da queda marcado no chão. */
  lanca(de, para, { r = 3, dano = 10, b = null, T = 1.4, fogo = 0, lamina = 0, todos = 0 } = {}) { const j = this.j, h = j.heroi.p, y = longe(para, h) < 7 && h.y > 1 ? h.y : max(alt(para.x, para.z), -1.2), m = lamina || !this.o ? null : this.o.pedregulhos.find((q) => !q.visible) ?? null; if (m) { m.visible = true; m.scale.setScalar(fogo ? 0.42 : 1); m.position.set(de.x, de.y, de.z); } const q = { de, para: { ...para, y }, r, dano, b, T, t: 0, fogo, lamina, todos, m, k: `ped${(this.nP = (this.nP ?? 0) + 1) % 40}` }; this.pedras.push(q); j.cena.efe.avisa({ x: para.x, y: y + 0.03, z: para.z }, r, T, AVISO); }
  #cai(q) {
    const j = this.j, h = j.heroi, p = q.para, B = j.bestas; if (q.m) q.m.visible = false; if (q.fogo) { j.diz('explode', { p, pequena: true }); B.zonas.poe('fogo', { x: p.x, z: p.z }, q.r * 0.7, 3); } else j.diz(q.lamina ? 'laminaCai' : 'pedraCai', { p }); j.cena.efe.onda(p, q.r, BRASA, 0.35);
    if (longe(h.p, p) < q.r * 0.92 && abs(h.p.y - p.y) < 2.4) h.sofre(q.dano, p, q.lamina ? 5 : 11, { b: q.b?.hp > 0 ? q.b : undefined, chao: true, tiro: true, efe: q.fogo ? 'fogo' : undefined }); for (const s of this.guarda) if (s.est !== 'caido' && longe(s.p, p) < q.r) j.tropa.sofre(s, q.dano, p); if (q.todos) for (const x of B.vivas) if (longe(x.p, p) < q.r) B.fere(x, 5, p, 8, 'fogo');
    if (this.o && !q.lamina) { for (const g of this.o.portas) if (g.fechada && hypot(p.x - X - g.x, p.z - Z - 2) < q.r + 0.8) this.bate(g.i, q.fogo ? 12 : 26, true); if (hypot(p.x - X - FAROL.x, p.z - Z - FAROL.z) < q.r + 1.4) this.fereFarol(14); }
  }
  poeBarril(p, col, b) { const m = this.o.barris.find((x) => !x.visible); if (!m) return; const y = alt(p.x, p.z); m.visible = true; m.position.set(p.x, y, p.z); this.barris.push({ x: p.x, y, z: p.z, t: 6.5, m, col, dano: b?.c.dano ?? 14 }); this.j.diz('rastilho', { p: { x: p.x, y, z: p.z } }); this.j.vigilia.avisa(`Barril aceso: ${PORTAS[col].nome}!`, true); }
  #barril(q, dt) { const j = this.j; q.t -= dt; if (Math.random() < dt * 40) j.cena.solta(q.x, q.y + 1.3, q.z, 1, [2.6, 1.6, 0.4], { f: 1.6, tam: 0.07, vida: 0.4, sobe: 1.4, g: 6, forma: 1 }); if ((q.s = (q.s ?? 0) - dt) <= 0) { q.s = max(0.12, q.t * 0.12); j.diz('pavio', { p: q }); } if (q.t > 0) return true; q.m.visible = false; j.diz('explode', { p: q }); j.cena.efe.onda(q, 5, BRASA, 0.5); const h = j.heroi; if (longe(h.p, q) < 4.2 && abs(h.p.y - q.y) < 2.6) h.sofre(q.dano * 2, q, 15, { chao: true, efe: 'fogo' }); for (const b of j.bestas.vivas) if (longe(b.p, q) < 4) j.bestas.fere(b, 9, q, 12, 'fogo'); this.bate(q.col, 95, true); return false; }

  // ---------- Defesas ----------
  #defende(dt) {
    const j = this.j, B = j.bestas, M = this.M, D = M.defesas, o = this.o, f = 1 + this.nv * 0.16, v = B.vivas.filter((b) => b.casa?.id === 'marca'), L = (b) => b.p.z - Z;
    if (D.balistas) o.balistas.forEach((q, i) => { this.balT[i] -= dt; const a = v.filter((b) => L(b) > 5 && L(b) < 62 && !(b.afunda > 0.5)).sort((x, y) => (y.c.nome ? 1 : 0) - (x.c.nome ? 1 : 0) || longe(x.p, q) - longe(y.p, q))[0]; if (a) { const y = atan2(a.p.x - q.x, a.p.z - q.z), d = longe(a.p, q); q.arma.rotation.order = 'YXZ'; q.arma.rotation.y = vira(q.arma.rotation.y, y, 3 * dt); q.arma.rotation.x = atan2(q.y - a.p.y - a.c.h * 0.5, d); if (this.balT[i] <= 0) { this.balT[i] = D.balistas > 1 ? 2.9 : 4.4; this.setas.push({ de: { x: q.x, y: q.y, z: q.z }, b: a, t: 0, T: max(0.12, d / 70), dano: (D.balistas > 1 ? 3.6 : 2.6) * f, k: `bal${i}` }); j.diz('balista', { p: q }); } } });
    if (D.breu && (this.breuT -= dt) <= 0) { const l = v.filter((b) => abs(b.p.x - X) < 4.4 && L(b) > 2 && L(b) < 9.5); if (l.length > 1 || l.some((b) => b.c.nome || b.t === 'carneiro')) this.entorna(); }
    if (D.estacas) for (const b of v) { const n = L(b) > 12.6 && L(b) < 15 ? 1 : D.estacas > 1 && L(b) > 24.6 && L(b) < 27 ? 2 : 0; if (n && !(b.voa > 0.4) && !(b.afunda > 0.4) && !((b.picou ?? 0) & n)) { b.picou = (b.picou ?? 0) | n; B.fere(b, 2 * f, { x: b.p.x, z: b.p.z - 1 }, 3, 'estaca'); j.diz('estaca', { p: b.p }); } }
    if (D.sino && (this.sinoT -= dt) <= 0) { const R = D.sino > 1 ? 20 : 13, l = v.filter((b) => L(b) < R); if (l.length > 1 || l.some((b) => L(b) < 0)) { this.sinoT = D.sino > 1 ? 16 : 25; const p = { x: X + SOCOS.sino.x, y: 3, z: Z + SOCOS.sino.z }; j.diz('sinoGelo', { p }); for (const b of l) { B.fere(b, 0.8 * f, p, 0, 'fogo'); if (b.hp > 0) B.pega(b, 'gelo', 1.2); } } else this.sinoT = 0.6; }
    for (let i = this.setas.length - 1; i >= 0; i--) { const s = this.setas[i], b = s.b; s.t += dt; const k = min(1, s.t / s.T), a = { x: b.p.x, y: b.p.y + b.c.h * 0.55, z: b.p.z }, em = (q) => ({ x: s.de.x + (a.x - s.de.x) * q, y: s.de.y + (a.y - s.de.y) * q + sin(q * PI) * 0.6, z: s.de.z + (a.z - s.de.z) * q }); j.cena.efe.linha(s.k, em(max(0, k - 0.14)), em(k), { cor: [1.5, 1.2, 0.8], w: 0.07 }); if (k >= 1) { this.setas.splice(i, 1); if (b.hp > 0) { B.fere(b, s.dano, s.de, 5, 'balista'); j.diz('balistaBate', { p: a }); } } }
    for (const s of this.guarda) this.#soldado(s, dt, v);
  }
  entorna() { const j = this.j, D = this.M.defesas.breu; this.breuT = D > 1 ? 12 : 24; const p = { x: X, z: Z + 6 }; j.diz('azeite', { p: { ...p, y: 0 } }); for (const x of [-2.2, 2.2]) j.bestas.zonas.poe('fogo', { x: X + x, z: p.z }, 3, D > 1 ? 8 : 5, { amiga: true }); for (const b of j.bestas.vivas) if (hypot(b.p.x - p.x, b.p.z - p.z) < 5) { j.bestas.fere(b, (D > 1 ? 4.6 : 3) * (1 + this.nv * 0.14), p, 3, 'fogo'); if (b.hp > 0) j.bestas.pega(b, 'fogo', 1.4); } }
  #soldado(s, dt, v) {
    const p = s.p, j = this.j; s.k0 += dt; s.v = 0; if (s.est === 'caido') return; s.esp -= dt; const [ox, oz] = [X + POSTOS[s.i][0], Z + POSTOS[s.i][1]]; let q = null, D = 7.5; for (const b of v) { const d = longe(b.p, p); if (d < D && b.p.z < Z + 0.8 && hypot(b.p.x - ox, b.p.z - oz) < 13 && b.p.y < 1.6 && !(b.voa > 0.6)) { D = d; q = b; } }
    const anda = (x, z, vel) => { const dx = x - p.x, dz = z - p.z, d = hypot(dx, dz); if (d < 0.2) return true; s.v = min(vel, d / max(dt, 0.001)); s.rumo = atan2(dx, dz); p.x += (dx / d) * s.v * dt; p.z += (dz / d) * s.v * dt; j.cena.sol.afasta(p); return false; };
    if (s.a > 0) { s.a -= dt; if (!s.deu && s.a < 0.24) { s.deu = true; if (s.q?.hp > 0 && longe(s.q.p, p) < 2.8 + s.q.c.raio) { j.bestas.fere(s.q, s.dano * (1 + this.nv * 0.14), p, 3.2, 'golpe'); j.diz('guardaBate', { p: s.q.p }); } } if (s.q) s.rumo = atan2(s.q.p.x - p.x, s.q.p.z - p.z); return; } if (q) { if (D > 1.7 + q.c.raio) anda(q.p.x, q.p.z, 3.6); else { s.rumo = atan2(q.p.x - p.x, q.p.z - p.z); if (s.esp <= 0) { s.a = 0.62; s.deu = false; s.q = q; s.esp = 1.5 + sorte(0, 0.5); } } } else if (anda(ox, oz, 2.6)) s.rumo = 0;
  }

  // ---------- Relógio ----------
  passo(dt) {
    const j = this.j, M = this.M, h = j.heroi, p = h.p, C = j.cena; this.perto(false, dt); if (!this.dentro) { if (this.ativa && j.p.fase === 'dia' && !j.guia.espera && abs(p.x - X) < 43 && p.z > Z - 35 && p.z < Z + 117) this.#chega(); else this.#carta(dt); return; } this.t += dt; if (M.fase === 'dia') { if (!(this.fimT > 0) && !sitio(p.x, p.z, 3)) { this.#parte(); return; } } else { if (h.sela) h.desmonta(true); const x = p.x, z = p.z; p.x = prende(p.x, X - 45, X + 45); p.z = prende(p.z, Z - 35.4, Z + 118); if (x !== p.x || z !== p.z) h.kx = h.kz = 0; } if (j.vigilia.desmaio > 0 || h.hp <= 0) return;
    for (let i = this.pedras.length - 1; i >= 0; i--) { const q = this.pedras[i]; q.t += dt; const k = min(1, q.t / q.T), y = q.de.y + (q.para.y - q.de.y) * k + (q.lamina ? 0 : sin(k * PI) * (4 + q.T * 4)), a = { x: q.de.x + (q.para.x - q.de.x) * k, y, z: q.de.z + (q.para.z - q.de.z) * k }; if (q.m) { q.m.position.set(a.x, a.y, a.z); q.m.rotation.set(q.t * 5, q.t * 3, 0); if (Math.random() < dt * 30) C.solta(a.x, a.y, a.z, 1, q.fogo ? BRASA : [0.4, 0.36, 0.32], { f: 0.4, tam: 0.3, forma: 2, a: 0.5, vida: 0.7 }); } else if (q.lamina) C.efe.linha(q.k, a, { x: a.x, y: a.y + 1.7, z: a.z + 0.4 }, { cor: [1.7, 0.8, 0.4], w: 0.14 }); if (k >= 1) { this.pedras.splice(i, 1); this.#cai(q); } }
    this.barris = this.barris.filter((q) => this.#barril(q, dt)); if (this.tempestade && (this.tT = (this.tT ?? 2) - dt) <= 0) { this.tT = 1.5; const v = h.mov ?? { x: 0, z: 0 }, a = { x: p.x + sorte(-4, 4) + v.x, z: p.z + sorte(-4, 4) + v.z }; this.lanca({ x: a.x, y: p.y + 18, z: a.z + 4 }, a, { r: 1.9, dano: 13 + this.nv, b: this.chefe, T: 1.15, lamina: 1 }); }
    if (this.fimT > 0) { if ((this.fimT -= dt) <= 0) this.#vence(); return; }
    if (M.fase === 'dia') { if (j.guia.espera) return; if ((M.resta -= dt) <= 0) this.#entardece(); return; } if (M.fase === 'preparo') { if ((M.resta -= dt) <= 0) this.#anoitece(); return; }
    this.clock += dt; const v = j.bestas.vivas.filter((b) => b.casa?.id === 'marca'), no = this.no; this.#defende(dt);
    // As vagas seguem o relógio, mas adiantam-se se o campo já estiver limpo.
    const w = no.v[this.vaga]; if (w && (this.clock >= w[0] || (!v.length && !this.fila.length && this.clock > 5 && (this.folga = (this.folga ?? 0) + dt) > 4))) { this.folga = 0; this.clock = max(this.clock, w[0]); this.vaga++; if (this.vaga > 1) h.hp = min(h.max, h.hp + h.max * 0.15); for (const [t, c, n] of w[1]) for (let i = 0; i < n; i++) this.fila.push([t, c > 2 ? (Math.random() * 3) | 0 : c]); j.diz('trompaHoste', {}); if (this.vaga > 1) j.vigilia.avisa(this.vaga === no.v.length ? 'Última vaga.' : `Vaga ${this.vaga}.`, true); }
    if (this.fila.length && (this.nasceT = (this.nasceT ?? 0) - dt) <= 0 && v.length < 13) { this.nasceT = 0.9; const [t, c] = this.fila.shift(), l = COLUNAS[c], q = t === 'trabuco' ? [l[0][0], 102] : SENHORES.includes(t) ? [0, 56] : t === 'portatorre' ? [0, 72] : [l[1][0] + sorte(-3, 3), 80 + sorte(-3, 5)], b = this.poeBesta(t, { x: X + q[0], z: Z + q[1] }, c); if (b?.c.nome) { this.chefe = b; b.zanga = 30; j.diz('chefeSurge', { b }); } }
    if (this.clock > no.v.at(-1)[0] + TETO - 130) { if (!this.sol) { this.sol = true; C.paleta('marcaTarde'); j.vigilia.avisa('O dia nasce e a luz queima-os.'); } for (const b of v) if (b.hp > 0) b.hp > b.c.hp * 0.05 * dt + 0.05 ? (b.hp -= b.c.hp * 0.05 * dt) : j.bestas.fere(b, 99, { x: b.p.x, z: b.p.z - 1 }, 1, 'fogo'); }
    for (const b of v) this.#preso(b, dt); if (this.vaga >= no.v.length && !this.fila.length && !v.length && !(this.chefe?.hp > 0) && !j.bestas.vivas.some((b) => b.hp > 0 && b.casa?.id === 'marca') && !this.fimT) { this.fimT = 2; }
  }
  /** Besta que não consegue andar: volta a pô-la no caminho, para nenhuma noite ficar à espera dela. */
  #preso(b, dt) { if (b.alvo !== 'casa' || b.t === 'trabuco' || b.ato || b.est !== 'anda') { b.pr = 0; return; } const m = this.meta(b); if (longe(b.p, m) <= m.r + 0.6) { b.pr = 0; return; } if (!b.prP || longe(b.p, b.prP) > 1.2) { b.prP = { x: b.p.x, z: b.p.z }; b.pr = 0; return; } if ((b.pr = (b.pr ?? 0) + dt) > 7) { b.pr = 0; const q = { x: b.p.x + (m.x - b.p.x) * 0.5, z: b.p.z + (m.z - b.p.z) * 0.5 }; this.j.diz('desperta', { p: b.p }); b.p.x = q.x; b.p.z = q.z; b.p.y = max(alt(q.x, q.z), -1.2); this.j.cena.sol.afasta(b.p); } }
  #entardece() { const M = this.M, j = this.j; M.fase = 'preparo'; M.resta = PREPARO; for (const b of j.bestas.vivas) if (b.casa?.id?.startsWith('marcaP')) { j.diz('some', { p: b.p }); b.est = 'morta'; b.hp = 0; b.k = 9; } M.salvo = structuredClone({ fase: 'preparo', noite: M.noite, portoes: M.portoes, farol: 1, tabuas: M.tabuas, defesas: M.defesas, limpas: M.limpas, arcas: M.arcas, pilhas: M.pilhas }); M.farol = 1; this.#limpaNoite(); this.#arruma(); for (let i = 0; i < 3; i++) this.#empurra(i); this.#ceu(); j.diz('trompa', {}); j.diz('portasFecham', { p: { x: X, y: 0, z: Z + 2 } }); const f = j.heroi.p.z > Z + 3; j.vigilia.avisa(f ? 'As portas fecharam. Entra pela portinhola do portão.' : `${this.no.nome}. ${this.no.diz}`); j.vigilia.salva(true); }
  #anoitece() { const M = this.M, j = this.j; M.fase = 'noite'; M.resta = 0; this.sol = false; this.#limpaNoite(); this.#ceu(); j.diz('trompaHoste', {}); j.vigilia.avisa(`Noite ${M.noite + 1}: ${this.no.nome.toLowerCase()}.`, true); }
  /** Fecho único de cada noite: prémio, amanhecer e, na última, a cidade salva e a seguinte chamada. */
  #vence() {
    const M = this.R, j = this.j, k = this.k, n = M.noite, ult = n === this.noites - 1 && !M.livre; this.fimT = 0; j.bestas.limpa(); this.#limpaNoite(); M.noite++; M.quedas = 0; M.melhor = max(M.melhor, M.noite); M.fase = 'dia'; M.resta = DIA; M.farol = 1; M.limpas = {}; M.pilhas = {}; M.salvo = null; M.portoes = M.portoes.map((v) => min(1, max(0.35, v + 0.35))); const h = j.heroi; h.hp = min(h.max, h.hp + h.max * 0.5);
    j.dons.aprende('raio'); this.tabuas(8 + min(n, 8) * 2); j.ermo.ganha({ ouro: 50 + n * 25 + k * 40, ferro: 2 + (n >> 1) + k }); j.saque.xp(160 + n * 70 + k * 90); const R = j.p.rpg; for (let i = 0; i < (ult ? 3 : 1); i++) j.saque.larga({ x: X + 1.6 + i * 1.2, y: 0.6, z: Z - 12.6 }, gera(R, this.nv + 1, { min: ult ? 2 : 1, sorte: 0.4 })); if (n % 2 || ult) j.saque.runa(escolhe(['fogo', 'gelo'])); this.#arruma(); this.#forma(); j.diz('amanhece', {});
    if (!ult) { this.#patrulhas(); this.#ceu(true); j.diz('lugar', { nome: `Noite ${n + 1} vencida`, sub: `Amanhã: ${this.no.nome.toLowerCase()}` }); j.vigilia.salva(true); return; }
    const S = SITIOS[k], filme = this.#fim(), prox = SITIOS[k + 1]; M.feitas = [...new Set([...M.feitas, k])]; j.saque.runa('fogo'); j.saque.runa('gelo'); if (prox) { j.p.marca = { ...marcaNova(k + 1, M.feitas), melhor: M.melhor, tabuas: 12 + (M.tabuas >> 1), anun: M.anun }; this.paz.defesas = { ...M.defesas, guarda: 2 }; this.#arruma(); this.#forma(); j.cena.paleta(`dia${ceuDe(j.p.noite)}`, true); } else { M.livre = 1; this.#patrulhas(); this.#ceu(true); } j.vigilia.salva(true);
    const fim = () => { this.#poe(X, Z - 12, 0); j.diz('lugar', { nome: `${S.nome} está livre`, sub: prox ? `${k + 2} de ${SITIOS.length + 1} cidades de pé` : 'Seis cidades, seis faróis' }); if (prox) this.#anuncia(); else j.vigilia.avisa('As seis cidades estão de pé. As noites seguintes são para quem quiser provar mais.'); }; if (j.manual) fim(); else j.filme.toca(filme, fim);
  }
  /** A cidade seguinte pede ajuda: a terra dela abre-se e fica marcada no mapa. */
  #anuncia() { const R = this.R, j = this.j, S = SITIOS[R.cidade], A = j.p.ermo.abertas, novas = S.abre.filter((q) => !A[q]); R.anun = R.cidade + 1; for (const q of S.abre) A[q] = 1; j.cena.veus.acerta(A); if (novas.length) j.diz('terraAbre', { q: S.terra, nome: REGIOES[S.terra] }); j.diz('trompa', {}); j.vigilia.avisa(`${S.nome} pede ajuda. Está no mapa: vai pela estrada ou fala com o estafeta na praça da Portagem.`); j.vigilia.salva(true); }

  // ---------- O estafeta, na Portagem ----------
  #carta(dt) { const j = this.j, R = this.R; if (!this.aberta || j.p.fase !== 'dia' || j.dentro || j.filme.corre || (this.cT = (this.cT ?? 2) - dt) > 0) return; this.cT = 3; if ((R.anun ?? 0) <= R.cidade && !R.livre) this.#anuncia(); }
  rumoCidade() { const R = this.R, s = SITIOS[R.cidade], P = this.j.p, h = this.j.heroi.p; if (!this.aberta || R.livre || P.fase !== 'dia' || P.cron.segue) return null; if (naCidade(h.x, h.z)) return { t: `Fala com o estafeta de ${s.nome}, na praça`, x: ESTAFETA.x, z: ESTAFETA.z }; return { t: `${R.visto ? 'Volta a' : 'Vai a'} ${s.nome}: ${s.nome === 'Penhalta' ? 'segue a estrada para o frio' : `fica em ${REGIOES[s.terra]}`}`, x: s.x, z: s.z - 43 }; }
  #ir(k) { const S = SITIOS[k], R = this.R, at = k === R.cidade; return { t: `${at ? 'Partir para' : 'Visitar'} ${S.nome}`, sub: at ? (R.livre ? 'Vigias sem fim. O dia aqui espera por ti.' : `${R.noite ? `${R.noite} de ${CIDADES[k].noites.length} noites feitas` : `${CIDADES[k].noites.length} noites`}. Inimigos de nível ${Math.round(this.nv * 2 - 1)} ou mais.`) : CIDADES[k].sub, ok: true, f: () => { this.leva(k); return null; } }; }
  #estafeta() { const R = this.R, C = CIDADES[R.cidade], S = SITIOS[R.cidade]; return { nome: 'Lopo, o estafeta', texto: R.livre ? 'Seis faróis, e eu a correr entre eles. Há sempre lugar para ti na muralha.' : R.visto ? `${S.nome} aguentou-se. Faltam ${C.noites.length - R.noite} noites.` : C.pede, o: [this.#ir(R.cidade), ...R.feitas.filter((k) => k !== R.cidade).map((k) => this.#ir(k))] }; }
  /** Temperar para a terra em que se está o que se traz vestido e perdeu força. */
  #tempera(volta) { const j = this.j, R = j.p.rpg, E = j.p.ermo; return Object.values(R.eq).filter((i) => i && atraso(R, i) > 0).map((i) => { const [f, m] = custoTempera(R, i); return { t: `Temperar: ${i.n}`, sub: `Perde ${Math.round(perda(R, i) * 100)} % da força nesta terra. Custa ${f} de ferro e ${m} moedas.`, ok: E.ferro >= f && E.ouro >= m, f: () => { E.ferro -= f; E.ouro -= m; i.o = R.etapa ?? 0; j.heroi.recalcula(); j.diz('martela', { p: this.castela.p }); return volta(); } }; }); }
  #calma() { const S = this.S, C = this.cid, R = this.R, k = this.k, salva = R.feitas.includes(k), o = this.#tempera(() => this.#calma()); if (salva) { if (!this.R.livre) o.push(this.#ir(R.cidade)); o.push({ t: 'Voltar já para a Portagem', sub: 'Lopo conhece o atalho.', ok: true, f: () => { this.j.ermo.leva(null); this.j.diz('viagem', {}); return null; } }); } return { nome: `${C.dona}, ${C.cargo} de ${S.nome}`, texto: salva ? C.paz : `Ainda não é a nossa vez, mas há de ser. ${this.aberta ? `Agora quem te chama é ${SITIOS[R.cidade].nome}.` : 'Segura primeiro a Portagem.'}`, o }; }
  #fala() {
    const M = this.M, P = this.j.p, E = P.ermo, o = []; if (M.fase === 'dia') o.push({ t: 'Tocar a trompa: que venham já', sub: `Salta para o entardecer. ${this.no.nome}: ${this.no.diz}`, ok: true, f: () => { M.resta = 0; return null; } }); for (const k in DEFESAS) { const d = DEFESAS[k], n = M.defesas[k] ?? 0; if (n >= 2) continue; const [t, f] = d.c[n]; o.push({ t: `${n ? 'Melhorar' : 'Erguer'}: ${d.n}`, sub: `${d.d[n]} Custa ${t} tábuas${f ? ` e ${f} de ferro` : ''}.`, ok: M.tabuas >= t && E.ferro >= f, f: () => { M.tabuas -= t; E.ferro -= f; M.defesas[k] = n + 1; this.#arruma(); if (k === 'guarda') this.#forma(); this.j.diz('martela', { p: this.castela.p }); return this.#fala(); } }); }
    o.push(...this.#tempera(() => this.#fala())); if (M.fase === 'dia' && !this.j.vigilia.ensaio) o.push({ t: 'Voltar já para a Portagem', sub: `${this.S.nome} espera por ti neste mesmo dia.`, ok: true, f: () => { this.j.ermo.leva(null); this.j.diz('viagem', {}); return null; } });
    return { nome: `${this.cid.dona}, ${this.cid.cargo} de ${this.S.nome}`, texto: `Tens ${M.tabuas} tábuas e ${E.ferro} de ferro. ${M.livre ? this.cid.paz : M.noite ? 'Mais uma manhã. Há madeira no campo e eles escondem arcas nas ruínas.' : this.cid.ola}`, o };
  }

  // ---------- Mãos ----------
  sugere(h, poe, l) {
    const j = this.j, M = this.M, antes = (n) => { if (l.length > n) l.at(-1).antes = 2; }; if (!this.dentro) { if (this.aberta && j.p.fase === 'dia' && longe(ESTAFETA, h.p) < 5 && !h.sela) { const n = l.length; poe({ x: ESTAFETA.x, y: 0, z: ESTAFETA.z }, 2.8, 'Falar: Lopo, o estafeta', () => j.diz('fala', this.#estafeta())); antes(n); } if (this.o && longe(this.castela.p, h.p) < 4) { const n = l.length; poe(this.castela.p, 2.8, `Falar: ${this.cid.dona}, ${this.cid.cargo}`, () => j.diz('fala', this.#calma())); antes(n); } return; }
    for (const q of this.barris) { const n = l.length; poe(q, 3.6, 'Apagar o rastilho!', () => { q.t = 99; q.m.visible = false; this.barris = this.barris.filter((x) => x !== q); this.tabuas(2, q); j.diz('chia', { p: q }); }); antes(n); }
    const H = h.p.z - Z; for (const q of this.o.portas) { const i = q.i, v = M.portoes[i], x = h.p.x - X - q.x; if (abs(x) > q.m + 1.4 || H < -3 || H > 6.4 || h.p.y > 2.4) continue; const p = { x: h.p.x, y: h.p.y, z: h.p.z }, n = l.length, mau = j.bestas.vivas.some((b) => hypot(b.p.x - X - q.x, b.p.z - Z - 2) < 3.2); if (v < 0.98 && H < 1.8) { poe(p, 2, M.tabuas ? (mau && v <= 0 ? 'Há inimigos na abertura' : `Arranjar: ${q.nome} (1 tábua)`) : 'Faltam tábuas para arranjar', () => this.arranja(i), M.tabuas > 0 && !(mau && v <= 0)); antes(n); } else if (q.fechada && (H > 2 || H < 1.8)) poe(p, 2, H > 2 ? 'Entrar pela portinhola' : 'Sair pela portinhola', () => { h.p.z = Z + (H > 2 ? 0.8 : 3.3); h.p.x = prende(h.p.x, X + q.x - q.m + 0.5, X + q.x + q.m - 0.5); h.p.y = max(alt(h.p.x, h.p.z), 0) + 0.02; j.diz('madeira', { p: h.p, k: 0.5 }); j.companhia?.junta(); }); }
    if (M.fase === 'noite') { if (M.farol < 0.9 && M.tabuas > 0 && longe(h.p, { x: X, z: Z + FAROL.z }) < 4) poe({ ...h.p }, 2, 'Alimentar o farol (1 tábua)', () => { M.tabuas--; M.farol = min(1, M.farol + 0.2); j.diz('farolAceso', { p: { x: X, y: 5, z: Z + FAROL.z } }); }); return; }
    if (longe(this.castela.p, h.p) < 4) { const n = l.length; poe(this.castela.p, 2.8, `Falar: ${this.cid.dona}, ${this.cid.cargo}`, () => j.diz('fala', this.#fala())); antes(n); } if (H < -31 && j.vigilia.ensaio) poe({ x: X, y: 0, z: Z - 34 }, 3.4, 'Acabar o ensaio', () => { this.limpa(); j.diz('fimEnsaio', {}); });
    for (const a of this.o.pilhas) if (!M.pilhas[a.i]) poe(a, 2.2, 'Apanhar tábuas', () => { M.pilhas[a.i] = 1; a.m.visible = false; this.tabuas(4, a); }); for (const a of this.o.arcas) if (!M.arcas[a.i]) { const n = l.length; poe(a, 2.2, 'Abrir a arca da Hoste', () => { M.arcas[a.i] = 1; a.m.visible = false; j.diz('arca', { p: a }); this.tabuas(3); j.ermo.ganha({ ouro: 40, ferro: 2 }); for (let i = 0; i < 2; i++) j.saque.larga({ x: a.x + i, y: a.y + 0.4, z: a.z }, gera(j.p.rpg, this.nv + 1, { min: i ? 1 : 2, sorte: 0.3 })); }); antes(n); }
  }
  rumo() {
    const M = this.M, h = this.j.heroi.p, v = this.j.bestas.vivas, perto = (l) => l.sort((a, b) => longe(a, h) - longe(b, h))[0]; if (this.barris.length) { const q = perto([...this.barris]); return { t: `Apaga o rastilho: ${Math.ceil(q.t)} s`, x: q.x, z: q.z }; } if (M.fase === 'preparo') return { t: 'Escolhe o teu posto', x: X, z: Z - 3 };
    if (M.fase === 'noite') { const i = M.portoes.findIndex((q) => q <= 0); if (i >= 0 && M.tabuas) return { t: `Caiu: ${PORTAS[i].nome}`, x: X + PORTAS[i].x, z: Z + 0.6 }; const b = this.chefe?.hp > 0 ? this.chefe : v.filter((x) => x.casa?.id === 'marca').sort((a, c) => longe(a.p, { x: X, z: Z + FAROL.z }) - longe(c.p, { x: X, z: Z + FAROL.z }))[0]; return b ? { t: this.chefe?.hp > 0 ? `Derruba: ${this.chefe.c.nome}` : b.t === 'trabuco' ? 'Sobe ao campo e cala o trabuco' : 'Defende o farol', x: b.p.x, z: b.p.z } : { t: 'Espera por eles', x: X, z: Z + 6 }; }
    if (!Object.keys(M.defesas).length) return { t: `Fala com ${this.cid.dona}`, x: this.castela.p.x, z: this.castela.p.z }; const q = perto([...this.o.pilhas.filter((a) => !M.pilhas[a.i])]) ?? perto(this.o.arcas.filter((a) => !M.arcas[a.i])); return q ? { t: this.o.arcas.includes(q) ? 'Uma arca da Hoste' : 'Junta tábuas', x: q.x, z: q.z } : { t: `Pede a ${this.cid.dona} que toque a trompa`, x: this.castela.p.x, z: this.castela.p.z };
  }

  // ---------- Quadro ----------
  anima(dt) {
    const j = this.j, C = j.cena, h = j.heroi.p; { const on = this.aberta && (j.p.fase === 'dia' || j.p.fase === 'preparo') && !j.dentro && longe(ESTAFETA, h) < 60; if (on && !this.moco) { this.moco = new Figura(MOCO()); C.s.add(this.moco.no); } if (this.moco) { this.moco.no.visible = on; if (on) { this.moco.anda(dt, 0); this.moco.anima(dt, { x: ESTAFETA.x, y: C.sol.chao({ x: ESTAFETA.x, y: 1, z: ESTAFETA.z }), z: ESTAFETA.z }, longe(ESTAFETA, h) < 9 ? atan2(h.x - ESTAFETA.x, h.z - ESTAFETA.z) : 0); } } if (!this.o) return; }
    const o = this.o, M = this.M, k = min(1, dt * 3), c = this.castela, n = M.fase !== 'dia'; c.f.anda(dt, 0); c.f.anima(dt, c.p, longe(c.p, h) < 9 ? atan2(h.x - c.p.x, h.z - c.p.z) : 0); for (const q of o.portas) { q.abala = max(0, (q.abala ?? 0) - dt * 3); const y = q.fechada ? 0 : q.i === 1 ? 3.45 : -2.75; q.viva.position.y += (y - q.viva.position.y) * k; q.viva.position.z = sin(C.t * 60) * 0.05 * q.abala; } o.grade.position.y += ((o.colGrade.on ? 0 : 4.9) - o.grade.position.y) * k; o.fogo.k += ((n ? 0.25 + 0.75 * M.farol : 0.7) - o.fogo.k) * k;
    if (M.defesas.breu && this.breuT > 0) o.breu.rotation.x = 0; for (const s of this.guarda) { const f = s.f; f.anda(dt, s.v); if (s.est === 'caido') { f.age('morto', min(1, s.k0)); f.no.visible = s.k0 < 9; } else if (s.a > 0) f.age('golpe0', 1 - s.a / 0.62); f.anima(dt, { x: s.p.x, y: 0, z: s.p.z }, s.rumo); }
    const so = !!j.filme?.so; if (so || this.so) { this.so = so; c.f.no.visible = !so; for (const s of this.guarda) s.f.no.visible = !so && s.est !== 'caido'; }
  }
  /** Barras da faixa do topo: três entradas e o farol. */
  barras() { const M = this.M; return [M.portoes[0], M.portoes[1], M.portoes[2], M.farol]; }
  #chegada() {
    const C = this.cid, p = (x, y, z) => [X + x, y, Z + z]; return [
      { t: 7, ceu: 'marcaTarde', fase: 'preparo', noite: 4, foco: [X, Z + 40], de: p(-22, 9, 62), ate: p(-12, 7, 50), olha: p(0, 6, 0), olhaAte: p(0, 5, -4), fala: C.chega[0] },
      { t: 7.5, ceu: 'marcaNoite', fase: 'noite', noite: 3, foco: [X, Z + 96], de: p(-6, 1.4, 84), ate: p(5, 2.2, 88), olha: p(0, 2, 104), olhaAte: p(0, 3, 106), fala: C.chega[1], antes: (j) => { this.cine = []; for (let i = 0; i < 7; i++) { const b = j.bestas.nasce(C.cena[i], X + (i % 4 - 1.5) * 2.7, Z + 101 + ((i / 4) | 0) * 3.4, false, { id: 'marcaC', x: X, z: Z + 100, r: 1, nv: 5 }); if (b) { b.rumo = b.f.rumo = PI; this.cine.push(b); } } }, segue: (_, t, dt) => { for (const b of this.cine ?? []) { b.p.z -= 0.8 * dt; b.p.y = alt(b.p.x, b.p.z); b.v = 0.8; b.rumo = PI; } }, depois: (j) => { for (const b of this.cine ?? []) { const i = j.bestas.l.indexOf(b); if (i >= 0) j.bestas.tira(i); } this.cine = null; } },
      { t: 6.5, ceu: 'marcaDia', fase: 'dia', foco: [X, Z - 16], de: p(9, 2, -30), ate: p(6, 3.4, -28), olha: p(0, 3.4, -17), olhaAte: p(0, 6, -10), titulo: this.S.nome, sub: C.sub }];
  }
  #fim() {
    const C = this.cid, k = this.k, p = (x, y, z) => [X + x, y, Z + z]; return [
      { t: 7, ceu: 'marcaTarde', fase: 'preparo', noite: 2, foco: [X, Z + 30], de: p(4, 1.2, 40), ate: p(1, 2.4, 34), olha: p(0, 4, 0), olhaAte: p(0, 7, -10), fala: C.fim[0] },
      { t: 7.5, ceu: 'marcaDia', fase: 'dia', foco: [X, Z - 10], de: p(-7, 2.2, -8), ate: p(-5, 2, -9.4), olha: p(0, 4.6, -17), olhaAte: p(1, 5.4, -17), fala: C.fim[1], quem: C.dona },
      { t: 7, ceu: 'marcaDia', fase: 'dia', foco: [X, Z + 20], de: p(0, 9, 46), ate: p(0, 20, 74), olha: p(0, 6, 0), olhaAte: p(0, 9, -10), titulo: `${this.S.nome} está livre`, sub: `${['Duas', 'Três', 'Quatro', 'Cinco', 'Seis'][k]} portas guardadas. Uma vela para cada uma.` }];
  }
  // ---------- Ensaio ----------
  /** Experimentar uma cidade (`k`) sem ter chegado lá: a partida guardada não é tocada. `novo` larga a Sentinela à porta de um fundo com todos os dons e a terra aberta; sem ele, vai à cidade. */
  ensaia(novo = false, k = 0) {
    this.limpa(); const j = this.j, v = j.vigilia, g = v.cofre.le(), P0 = g ? g.vivo?.p ?? g.p : null; if (g) j.heroi.veste(g.quem); v.ensaio = true; const P = { ...partidaNova(), ...(P0 ? structuredClone(P0) : {}) }; P.melhorias = new Set(P0?.melhorias ?? []); P.dif = j.dif ?? 1; Object.assign(P, { fase: 'dia', livre: true, marca: { ...marcaNova(k, [0, 1, 2, 3].slice(0, k)), anun: k + 1 }, noite: max(P.noite, 7) }); const alvo = 12 + k * 3, R = P.rpg, antes = P0 ? R.nivel : 0; if (!P0) R.quem = j.heroi.quem;
    if (R.nivel < alvo) { R.pontos += alvo - R.nivel; R.nivel = alvo; } P.ermo.ferro = max(P.ermo.ferro, 14); P.marca.tabuas = 26; P.ervas = max(P.ervas, 4); P.jornada.dentro = 0; if (P.cripta) P.cripta = null; v.guardada = P; v.plano ??= []; v.repete(); j.p.rpg.etapa = k; if (antes < alvo) for (const s of ['arma', 'peito', 'elmo', 'amuleto']) { const i = gera(j.p.rpg, 6.5 + k * 0.6, { min: 2, s }); j.saque.calado = true; j.saque.guarda(i); j.saque.equipa(i.id); j.saque.calado = false; } j.terras.retoma(); j.heroi.recalcula(); j.heroi.hp = j.heroi.max; if (!novo) { for (let i = 0; i <= k; i++) for (const q of SITIOS[i].abre) j.p.ermo.abertas[q] = 1; j.terras.retoma(); return this.leva(k); }
    const Q = j.p, b = j.cena.bocas.find((q) => q.reg === 'papoila'); for (const q of j.cena.bocas) { Q.fundos.vistos[q.reg] = 1; Q.ermo.abertas[q.reg] = 1; } Object.assign(Q.dons, { uso: 'singular', f: 3 }); Q.jornada.uso ??= 'centelha'; Q.acasos.prox = 14; j.terras.retoma();
    const x = b.p.x + Math.sin(b.ry) * 5, z = b.p.z + Math.cos(b.ry) * 5, h = j.heroi; Object.assign(h.p, { x, z, y: j.cena.sol.alt(x, z) }); h.rumo = b.ry + Math.PI; h.f.rumo = null; j.camara.renova(h.rumo); j.diz('legenda', { nome: 'Ensaio', texto: 'Em Poderes escolhes qualquer um; na mochila trocas a linhagem da arma. A boca à tua frente desce a um fundo.', dur: 9 });
  }
}
void T; void MURO; void sin;
