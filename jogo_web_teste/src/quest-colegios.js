// quest-colegios.js — os treze colégios de campo: quem ensina, o que se prova em cada um e o que fica para sempre. A planta está em world-campos.js; os números em core-colegios.js.
import * as T from 'three';
import { sorte, longe, escolhe } from './core.js';
import { semente } from './core-mapa.js';
import { Figura } from './entities.js';
import { comTraje } from './entities-guarda-roupa.js';
import { segunda, gera } from './quest-itens.js';
import { Obra } from './world-oficina.js';
import { sino } from './world-escola.js';
import { COLEGIOS, colegioEm } from './core-colegios.js';
import { MARCAS, noColegio } from './world-campos.js';
import { PERIGO_LONGE } from './quest-longe.js';

const PI = Math.PI, OURO = [1.7, 1.25, 0.55];
/** Onde está quem ensina, em medidas do colégio. */
const LUGAR = { mare: [0, 0.34, -5.2], osso: [0, 0.24, -13], palpebra: [0, 0.16, -4], barro: [0.4, 0, 3.4], fuso: [4.6, 0, 18.4], gume: [0, 0.84, -12.6], levada: [6.6, 0, 6.6], claustro: [0, 0, 5.4], vao: [-7.6, 0, 11], prumo: [0, 0, 12.4], folego: [0, 0, 2.4], vento: [-4.4, 0, 5], lanterna: [3.4, 0, -3.6] };
/** O que cada mestre sabe de Lia e da mãe: treze pedaços da mesma história. */
const LIA = {
  mare: 'A pequena veio cá uma vez, com a mãe. Perguntou-me se a maré ficava triste quando ia embora. Ausenda riu-se. Foi a última vez que a ouvi rir.',
  osso: 'Lia deitou-se dentro da caveira e disse que se ouvia o mar. Estamos a três dias do mar. Fui lá escutar, depois de ela morrer. Ouve-se.',
  palpebra: 'Um dos olhos lá de fora abriu-se no dia em que ela nasceu e fechou-se no dia em que se afogou. Nunca mais o vi abrir. Tenho-lhe tapado a chuva.',
  barro: 'Fez-me uma tigela torta e deu-ma. Guardei-a. Quando o sino tocou naquela noite, rachou de um lado ao outro, e a água lá dentro não caiu.',
  fuso: 'Ausenda pediu-me uma linha que chegasse ao fundo do Paul. Eu fiei-lha. Não lhe perguntei para quê. Devia ter perguntado.',
  gume: 'O pai da menina treinou aqui. Bom braço, pouca paciência. Partiu para a guerra dos três reis e a mulher ficou a tocar o sino para ele achar o caminho.',
  levada: 'Dizem que foi a água que a levou. A água não leva ninguém, Sentinela. A água vai para onde a mandam. Alguém abriu as comportas do Paul nessa noite.',
  claustro: 'Ela queria um jardim que não morresse no inverno. Plantei-o depois. Todos os anos nasce ali uma flor que eu não semeei.',
  vao: 'Passou a ponte grande a correr, de olhos fechados. A mãe gritou-lhe. Ela respondeu: se eu cair, tu tocas o sino e eu acho o caminho. Foi essa frase que estragou tudo.',
  prumo: 'O monólito parou de balançar na noite do sino. Está à espera. Se a nota voltar a tocar, ou cai de vez ou volta a andar.',
  folego: 'Ausenda subiu até aqui depois do enterro, sem capa. Ficou três noites a ouvir a neve. Desceu com uma nota na cabeça que eu nunca lhe ensinei.',
  vento: 'Os que subiram para Contrapeso acham que voam. Não voam. É a menina, do outro lado da balança, que ainda não pousou o pé no fundo.',
  lanterna: 'Acendo sete lanternas todas as noites. Seis são para os que andam perdidos. A sétima pediu-ma Ausenda, e nunca me disse o nome. Mas eu sei contar até sete anos.',
};
const APRENDIZ = ['O mestre diz que ainda não estou pronto. Diz isso todos os dias.', 'Falhei a prova quatro vezes. À quinta já nem me aleijei.', 'Vim de longe para aprender isto. Ainda não sei o que é isto.', 'Cuidado com a voz do mestre quando fala baixinho. É aí que conta.', 'Aqui dorme-se bem. As bestas não gostam de casas onde se estuda.', 'A minha irmã está na Casa ao lado. São só dois dias de caminho.'];
const ALUNOS = [() => comTraje({ h: 1.34, pele: 0xd6a684, cabelo: ['curto', 0x5a3a22], roupa: 0x5a4a34 }, 'crianca'), () => comTraje({ mulher: true, h: 1.56, pele: 0x9a6a4a, cabelo: ['tranca', 0x1c1410], roupa: 0x6a4a3a }, 'camponesa')];

export class Colegios {
  constructor(jogo) {
    this.j = jogo; this.c = null; this.fig = {}; this.al = []; this.alvos = []; this.prova = null; this.t = 0; this.dito = 0;
    const m = new T.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.14, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }), g = new T.CylinderGeometry(0.5, 0.75, 7, 20, 1, true).translate(0, 3.5, 0), q = g.attributes.position, c = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) c.fill(q.getY(i) > 3 ? 0 : 1, i * 3, i * 3 + 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); m.vertexColors = true;
    this.pilar = new T.Mesh(g, m); this.pilar.visible = false; const a = new T.Mesh(new T.RingGeometry(0.95, 1.2, 34).rotateX(-PI / 2).translate(0, 0.08, 0), new T.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, fog: false })); this.pilar.add(a); jogo.cena.s.add(this.pilar);
  }
  get L() { return (this.j.p.rpg.lic ??= {}); }
  get feitas() { return COLEGIOS.filter((c) => this.L[c.k]).length; }
  /** O que o HUD mostra durante uma prova: frase, contagem e tempo que resta de 0 a 1. */
  get hud() { const p = this.prova; return p ? { t: p.c.prova.diz, n: p.t === 'vagas' ? `${Math.max(1, p.i + 1)}/${p.de}` : `${p.n}/${p.de}`, k: p.s ? Math.max(0, p.resta / p.s) : null, s: p.s ? Math.ceil(p.resta) : null } : null; }

  // ---------- Provas ----------
  comeca(c) {
    this.fim(); const P = c.prova, j = this.j, m = MARCAS[c.k] ?? [], p = (this.prova = { c, t: P.t, s: P.s ?? 0, resta: P.s ?? 0, n: 0, i: -1, pausa: P.t === 'vagas' ? 1.6 : 0, de: P.t === 'alvos' ? P.n : P.t === 'corrida' ? m.length : P.w.length, b: [] }); if (P.t === 'alvos') { this.alvos = m.slice(0, P.n).map((q, i) => this.#alvo(c, q, i)); if (P.ordem) p.ordem = m.slice(0, P.n).map((_, i) => i).sort(() => Math.random() - 0.5); }
    j.vigilia.avisa(c.mestre.prova); j.diz('aula', { k: 'fundo' }); this.fig[c.k] && (this.fig[c.k].gesto = 1);
  }
  /** Uma peça da prova. Cada casa tem a sua: sino, olho, comporta, flor, peso ou lanterna. */
  #alvo(c, [x, y, z], i) {
    const C = this.j.cena, o = new Obra(semente(5 + i)), q = new Obra(semente(9 + i)), g = new T.Group(), k = c.prova.peca, p = noColegio(c, x, y, z), junta = (O, pai) => { const m = O.fim(C); m.removeFromParent(); m.matrixAutoUpdate = true; pai.add(m); return m; }; const a = { i, g, k, p, on: false, bal: 0, abre: k === 'olho' ? 0 : 1, f: i * 1.7 }; let mov = true;
    if (k === 'sino') { for (const s of [-1, 1]) o.bloco(0.13, 2.2, 0.13, s * 0.66, 1.1, 0, 0x5a4a34, 4); o.bloco(1.7, 0.16, 0.18, 0, 2.2, 0, 0x5a4a34, 4); q.forma(sino(0.46).translate(0, -0.8, 0), 0xa8843c, 11, 3, 2); a.y = 2.12; }
    else if (k === 'olho') { q.forma(new T.SphereGeometry(0.5, 16, 11), 0xc8b8a4, 0); q.forma(new T.SphereGeometry(0.26, 12, 8).scale(1, 1, 0.5).translate(0, 0, 0.42), 0xff7a30, 10); q.forma(new T.SphereGeometry(0.11, 8, 6).scale(0.6, 1.4, 0.5).translate(0, 0, 0.54), 0x080404, 0); a.y = 1.72;}
    else if (k === 'comporta') { q.bloco(1.7, 1.5, 0.12, 0, 0, 0, 0x5a4632, 4); for (const s of [-0.5, 0.5]) q.bloco(1.8, 0.14, 0.2, 0, s, 0, 0x34383a, 11); q.forma(new T.TorusGeometry(0.26, 0.05, 6, 14).translate(0, 0.96, 0.1), 0x7a3a24, 11); a.y = 0.95; }
    else if (k === 'flor') { o.tubo(0.05, 0.09, 1, 0, 0.5, 0, 0x36502c, 0, 6); for (const s of [-1, 1]) o.forma(new T.SphereGeometry(0.34, 8, 5).scale(1.4, 0.16, 0.5).rotateZ(s * 0.5).translate(s * 0.36, 0.42, 0), 0x36502c, 0); for (let n = 0; n < 7; n++) q.forma(new T.SphereGeometry(0.3, 8, 6).scale(0.5, 1.3, 0.24).translate(0, 0.3, 0.17).rotateX(0.24).rotateY(n * 0.9), n % 2 ? 0xc05a8a : 0xd88ab0, 0); q.forma(new T.SphereGeometry(0.16, 8, 6).translate(0, 0.24, 0), 0xffd070, 10); a.y = 1; }
    else if (k === 'peso') { q.tubo(0.03, 0.03, 2.6, 0, -1.3, 0, 0x34383a, 11, 5); q.forma(new T.LatheGeometry([[0, -0.8], [0.2, -0.4], [0.42, 0], [0.36, 0.26], [0.12, 0.36], [0, 0.4]].map(([u, v]) => new T.Vector2(u, v)), 6).translate(0, -2.7, 0), 0x4a525c, 12, 2, 2); a.y = 4; }
    else { o.tubo(0.3, 0.42, 0.24, 0, 0.12, 0, 0x6a706c, 1, 6); o.tubo(0.13, 0.17, 0.9, 0, 0.6, 0, 0x6a706c, 1, 6); o.tubo(0.36, 0.2, 0.16, 0, 1.12, 0, 0x6a706c, 1, 6); for (let n = 0; n < 4; n++) o.bloco(0.09, 0.42, 0.09, (n & 1 ? 1 : -1) * 0.2, 1.4, (n & 2 ? 1 : -1) * 0.2, 0x525854, 1); o.forma(new T.ConeGeometry(0.56, 0.36, 6).translate(0, 1.78, 0), 0x525854, 1); q.forma(new T.SphereGeometry(0.17, 9, 7), 0xffc860, 10); a.y = 1.38; mov = false; }
    if (o.n) junta(o, g); a.m = junta(q, g); a.m.position.y = a.y; if (!mov) a.m.visible = false; g.position.set(p.x, p.y, p.z); g.rotation.y = k === 'olho' ? Math.atan2(c.x - p.x, c.z - p.z) : k === 'peso' ? Math.atan2(p.x - c.x, p.z - c.z) : c.ry; C.s.add(g); return a;
  }
  /** Acaba a prova em curso, com `texto` se foi por não ter corrido bem. */
  fim(texto) { for (const a of this.alvos) { a.g.removeFromParent(); a.g.traverse((m) => m.geometry?.dispose()); } this.alvos = []; const p = this.prova; this.prova = null; this.pilar.visible = false; if (p && texto) { for (const b of p.b) if (b.hp > 0 && !b.fora) this.j.bestas.fere(b, 9999, { x: b.p.x, z: b.p.z - 1 }, 0.4, 'fogo', false); this.j.vigilia.avisa(texto); } }
  #acerta(a) {
    if (a.on) return; const j = this.j, p = this.prova, E = j.cena.efe; if (a.k === 'olho' && a.abre < 0.5) { if ((a.nao ?? 0) < performance.now()) { a.nao = performance.now() + 900; j.diz('defendeu', { p: { x: a.p.x, y: a.p.y + 0.6, z: a.p.z } }); } return; }
    if (p.ordem && p.ordem[p.n] !== a.i) return; a.on = true; a.bal = 1; p.n++; if (a.k === 'lanterna') a.m.visible = true; E.onda({ x: a.p.x, y: a.p.y + 0.2, z: a.p.z }, 2.2, OURO, 0.5); E.solta(a.p.x, a.p.y + 1.6, a.p.z, 26, OURO, { f: 3, tam: 0.11, vida: 0.8, sobe: 2, forma: 1 }); j.diz('alvoAula', { p: a.p, k: 'fundo', n: p.n }); if (p.n >= p.de) this.#vence();
  }
  #vence() {
    const p = this.prova, c = p.c, j = this.j, P = j.p, L = this.L, novo = !L[c.k]; j.cena.efe.onda(j.heroi.p, 7, OURO, 0.9); for (const a of this.alvos) a.on = true; this.fig[c.k] && (this.fig[c.k].gesto = 1.6); const s = p.s ? p.s - p.resta : 0; p.fim = 1.6; if (!novo) { j.vigilia.avisa(s ? `Prova feita em ${s.toFixed(1).replace('.', ',')} segundos.` : 'Prova feita outra vez.'); j.saque.xp(20); return; }
    L[c.k] = 1; j.heroi.recalcula(); j.saque.xp(110); const [t, n] = c.arma, nv = Math.min(6, 2 + (P.noite >> 1)); j.saque.guarda(segunda(P.rpg, t, n, { r: 2, nv, x: [['critico', 0.04]] })); j.diz('feiticoNovo', { k: 'mare', nome: `Lição: ${c.licao.nome}` }); setTimeout(() => j.vigilia.avisa(`${c.licao.diz} Ganhaste também: ${n}.`), 2600);
    if (this.feitas === COLEGIOS.length) { j.saque.guarda(gera(P.rpg, 9, { min: 3, sorte: 1, s: 'amuleto' })); j.ermo.ganha({ ouro: 400 }); setTimeout(() => j.vigilia.avisa('Treze casas, treze lições. Ninguém tinha feito a volta inteira desde a mãe de Lia.', true), 6500); }
  }
  #vaga() {
    const p = this.prova, j = this.j, c = p.c, nv = Math.min(PERIGO_LONGE[c.b] ?? 5, 1.6 + j.p.rpg.nivel * 0.28 + p.i * 0.3), o = noColegio(c, 0, 0, c.k === 'osso' ? 13 : 8); p.b = []; j.diz('trompa', {}); if (p.i) j.vigilia.avisa(p.i === p.de - 1 ? 'Última leva.' : 'Vem outra leva.', true);
    for (const [t, n] of c.prova.w[p.i]) for (let k = 0; k < n; k++) { const a = sorte(0, 6.28), r = sorte(5, 8), b = j.bestas.nasce(t, o.x + Math.sin(a) * r, o.z + Math.cos(a) * r, true, { id: 'colegio', x: o.x, z: o.z, r: 12, nv }); if (b) { b.zanga = 60; p.b.push(b); } }
  }
  #corre(dt) {
    const p = this.prova, j = this.j, h = j.heroi, c = p.c; if (p.fim !== undefined) { if ((p.fim -= dt) <= 0) this.fim(); return; } if (h.hp <= 0) return this.fim(); if (Math.hypot(h.p.x - c.x, h.p.z - c.z) > 46) return this.fim('Afastaste-te da casa. A prova fica para outra vez.');
    if (p.s && (p.resta -= dt) <= 0) return this.fim(escolhe(['Acabou o tempo. Respira e tenta outra vez.', 'Tarde de mais. O mestre nem levantou os olhos.', 'Quase. Volta a falar com quem ensina.']));
    if (p.t === 'vagas') { if (p.b.some((b) => b.hp > 0 && !b.fora && b.est !== 'morta')) return; if ((p.pausa -= dt) > 0) return; p.pausa = 1.8; if (++p.i >= p.de) { p.i = p.de - 1; p.n = p.de; this.#vence(); } else this.#vaga(); return; }
    if (p.t === 'corrida') { const q = MARCAS[c.k][p.n], a = noColegio(c, ...q); this.pilar.visible = true; this.pilar.position.set(a.x, a.y, a.z); if (Math.hypot(h.p.x - a.x, h.p.z - a.z) < 1.7 && Math.abs(h.p.y - a.y) < 1.9) { p.n++; j.cena.efe.onda({ x: a.x, y: a.y + 0.2, z: a.z }, 2, OURO, 0.4); j.diz('alvoAula', { p: a, k: 'luar', n: p.n }); if (p.n >= p.de) { this.pilar.visible = false; this.#vence(); } } return; }
    const lanca = /^(golpe|forte)/.test(h.acao ?? '') && h.deu, dx = Math.sin(h.rumo), dz = Math.cos(h.rumo), V = j.feiticos.vaga; if (p.ordem) { const a = this.alvos[p.ordem[p.n]]; this.pilar.visible = true; this.pilar.position.set(a.p.x, a.p.y, a.p.z); }
    for (const a of this.alvos) { if (a.k === 'olho' && !a.on) a.abre = Math.max(0, Math.min(1, Math.sin((p.s - p.resta) * 1.5 + a.f) * 2.2 + 0.5)); if (a.on) continue; const q = a.pt ?? a.p, x = q.x - h.p.x, z = q.z - h.p.z, d = Math.hypot(x, z); if (Math.abs(h.p.y - a.p.y) < 2.6 && ((lanca && d < Math.max(2.9, h.a.alcance + 0.4) && (x * dx + z * dz > 0 || d < 0.8)) || (V && longe(q, V) < 2.9))) this.#acerta(a); else if (j.bestas.tiros.l.some((t) => t.amigo && Math.hypot(t.x - q.x, t.z - q.z) < 1.15 && t.y < a.p.y + 4)) this.#acerta(a); if (this.prova?.fim !== undefined) return; }
  }

  // ---------- Conversa ----------
  #conversa(c) {
    const feito = !!this.L[c.k], n = c.mestre.nome, o = [], P = c.prova, volta = (texto) => ({ nome: n, texto, o: [{ t: 'Voltar', ok: true, f: () => this.#conversa(c) }] }); o.push({ t: feito ? 'Repetir a prova' : 'Quero aprender', sub: feito ? 'Só para afinar a mão.' : `${P.diz}${P.s ? `, em ${P.s} segundos` : ''}. Lição: ${c.licao.nome}. ${c.licao.diz}`, ok: true, f: () => { this.comeca(c); return null; } });
    o.push({ t: 'Conheceste Ausenda?', ok: true, f: () => { (this.j.p.rpg.lia ??= {})[c.k] = 1; return volta(LIA[c.k]); } }); o.push({ t: 'Há outras casas como esta?', ok: true, f: () => { const f = COLEGIOS.filter((q) => q !== c && !this.L[q.k]).sort((a, b) => longe(a, c) - longe(b, c))[0]; return volta(f ? `Treze ao todo, uma em cada terra. Já fizeste ${this.feitas}. A mais perto que te falta é a ${f.nome}: ${f.sub.replace('O colégio', 'o colégio')}. Está no teu mapa.` : 'Treze. E fizeste-as todas. Agora és tu quem devia estar sentado aqui.'); } });
    return { nome: n, texto: feito ? `${c.licao.nome}. Já a tens no corpo. ${escolhe(['Não a gastes com pressa.', 'Volta quando te esqueceres.', 'Ensina-a a alguém. É assim que não morre.'])}` : c.mestre.ola, o };
  }
  sugere(h, poe, l) {
    const j = this.j, c = this.c; if (!c || j.dentro || j.isTrainingArea || this.prova) return; const bravo = j.bestas.vivas.some((b) => b.alvo === 'heroi' && longe(b.p, h.p) < 13), f = this.fig[c.k]; let n = l.length; const antes = () => { if (l.length > n) l.at(-1).antes = 1; };
    if (f?.on) { poe({ ...f.p }, 2.8, bravo ? 'Há bestas demasiado perto' : `Falar: ${c.mestre.nome}`, () => j.diz('fala', this.#conversa(c)), !bravo && !h.sela); antes(); } for (const a of this.al) if (a.on) { n = l.length; poe({ ...a.p }, 2, 'Falar: aprendiz', () => j.diz('fala', { nome: 'Aprendiz', texto: APRENDIZ[(this.dito = (this.dito + 1) % APRENDIZ.length)], o: [] }), !bravo); antes(); }
  }
  marcas() { if (this.j.dentro) return []; const L = this.L; return COLEGIOS.map((c) => ({ nome: c.nome, x: c.x, z: c.z, feito: !!L[c.k], diz: L[c.k] ? `Lição aprendida: ${c.licao.nome}. ${c.licao.diz}` : `${c.sub}. Quem lá ensina guarda a lição «${c.licao.nome}».` })); }
  passo(dt) {
    const j = this.j, p = j.heroi.p; if (this.prova) this.#corre(dt); if ((this.t -= dt) > 0) return; this.t = 0.4; const c = j.dentro || j.isTrainingArea ? null : colegioEm(p.x, p.z, 45); if (c !== this.c) { if (this.prova && !c) this.fim(); this.c = c; }
    if (c && Math.hypot(p.x - c.x, p.z - c.z) < 27) { const V = (j.p.rpg.casas ??= {}); if (!V[c.k]) { V[c.k] = 1; j.diz('lugar', { nome: c.nome, sub: c.sub }); j.saque.xp(25); } }
    // Nenhuma besta de passagem entra numa casa onde se estuda.
    if (c) for (const b of j.bestas.vivas) if (b.casa && b.casa.id !== 'colegio' && !b.c.nome) { const x = b.p.x - c.x, z = b.p.z - c.z, d = Math.hypot(x, z) || 1; if (d < 26) { b.kx += (x / d) * 3; b.kz += (z / d) * 3; b.zanga = 0; } }
  }
  #poe(c) { const [x, y, z] = LUGAR[c.k], f = new Figura(comTraje(c.mestre.f, c.mestre.traje)), p = noColegio(c, x, y, z); this.j.cena.s.add(f.no); return { f, p, r: c.ry, gesto: 0 }; }
  anima(dt) {
    const j = this.j, h = j.heroi.p, c = j.p.fase === 'menu' || j.dentro ? null : this.c; for (const k in this.fig) { const f = this.fig[k]; f.on = c?.k === k; f.f.no.visible = f.on; } if (c) {
      const f = (this.fig[c.k] ??= this.#poe(c)); f.on = true; f.f.no.visible = true; const d = Math.hypot(f.p.x - h.x, f.p.z - h.z); f.gesto = Math.max(0, f.gesto - dt); f.f.anda(dt, 0); f.f.anima(dt, f.p, d < 9 ? Math.atan2(h.x - f.p.x, h.z - f.p.z) : f.r);
      if (this.al.length < 2) { const i = this.al.length, g = new Figura(ALUNOS[i]()); j.cena.s.add(g.no); this.al.push({ f: g, p: { x: 0, y: 0, z: 0 }, i }); } if (this.alC !== c.k && this.al.length === 2) { this.alC = c.k; const [x, y, z] = LUGAR[c.k]; this.al.forEach((a, i) => { const s = i ? 1 : -1; Object.assign(a.p, noColegio(c, x + s * 2.6, y, z + 1.7 + i * 0.5)); a.r = Math.atan2(f.p.x - a.p.x, f.p.z - a.p.z); }); }
    }
    for (const a of this.al) { a.on = !!c && this.alC === c.k; a.f.no.visible = a.on; if (a.on) { a.f.anda(dt, 0); a.f.anima(dt, a.p, Math.hypot(a.p.x - h.x, a.p.z - h.z) < 4 ? Math.atan2(h.x - a.p.x, h.z - a.p.z) : a.r); } }
    const p = this.prova; for (const a of this.alvos) { a.bal = Math.max(0, a.bal - dt * 0.5); const t = performance.now() / 1000; if (a.k === 'sino') a.m.rotation.x = Math.sin(t * 9) * a.bal * 0.7; else if (a.k === 'olho') { const o = a.on ? 0.02 : 0.14 + a.abre * 0.86; a.m.scale.set(1, o, a.on ? 0.6 : 1); } else if (a.k === 'comporta') { const y = a.y + (a.on ? 1.15 : 0); a.m.position.y += (y - a.m.position.y) * Math.min(1, dt * 4); } else if (a.k === 'flor') { const s = a.on ? 1.35 : p?.ordem?.[p.n] === a.i ? 0.95 + Math.sin(t * 6) * 0.08 : 0.55; a.m.scale.x += (s - a.m.scale.x) * Math.min(1, dt * 6); a.m.scale.z = a.m.scale.x; a.m.scale.y = 0.6 + a.m.scale.x * 0.4; } else if (a.k === 'peso') { const w = a.on ? 0.06 : 0.6, r = Math.sin(t * 2.1 + a.f) * w; a.m.rotation.z = r; const s = Math.sin(r) * 2.7, y = a.g.rotation.y; a.pt = { x: a.p.x + Math.cos(y) * s, z: a.p.z - Math.sin(y) * s }; } }
    if (this.pilar.visible) { this.pilar.rotation.y += dt; this.pilar.material.opacity = 0.13 + Math.sin(performance.now() / 220) * 0.04; }
  }
}
