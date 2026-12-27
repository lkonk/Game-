// quest-ceu.js — O Contrapeso: a barca do Cais do Céu, a vila que subiu quando outra se afundou, e as três amarras que a seguram.
import * as T from 'three';
import { alt } from './core-mapa.js';
import { sorte, prende, longe } from './core.js';
import { Figura } from './entities.js';
import { comTraje } from './entities-guarda-roupa.js';
import { gera } from './quest-itens.js';
import { barca, CEU, rota } from './world-ceu.js';

const V = new T.Vector3(), W = 2.5, D = 3.5, DURA = 23, em = (dx, dz) => ({ x: CEU.x + dx, y: CEU.y, z: CEU.z + dz });
/** Pedras de lastro caídas em redor do cais, no alto do cabeço. */
const LASTRO = [[1437, 4990], [1474, 4996], [1455, 4974]];
const GUARDA = [[['gargula', 2], ['arqueiro', 1]], [['gargula', 2], ['vulto', 2]], [['gargula', 3], ['draco', 1]]];
const pessoa = (k, d) => () => comTraje(d, k), GENTE = {
  nicasia: { nome: 'Nicásia, a barqueira', p: { x: 1446.9, y: 31.06, z: 5026 }, r: 1.6, f: pessoa('camponesa', { mulher: true, h: 1.66, pele: 0xb98a66, cabelo: ['tranca', 0x8a8478], roupa: 0x3c4c5a }) },
  telo: { nome: 'Mestre Telo, o sineiro', p: em(3.4, 4.6), r: 0.6, f: pessoa('monja', { h: 1.72, pele: 0xc99a76, cabelo: ['curto', 0xc8c2b4], barba: 0xc8c2b4, roupa: 0x4a3c30 }) },
  alda: { nome: 'Alda, que nasceu cá em cima', p: em(-6.6, 7), r: 2.2, f: pessoa('crianca', { h: 1.22, pele: 0xd6a684, cabelo: ['longo', 0x6a4626], roupa: 0x7a4a34 }) },
  brás: { nome: 'Brás, o do moinho', p: em(11.6, -12), r: -0.8, f: pessoa('campones', { h: 1.78, pele: 0xb98a66, cabelo: ['curto', 0x2a1c12], barba: 0x2a1c12, roupa: 0x5e2f2a }) },
  iria: { nome: 'Iria, viúva de baixo', p: em(-9.4, -8.2), r: 0.9, f: pessoa('camponesa', { mulher: true, h: 1.6, pele: 0xd6a684, cabelo: ['longo', 0x9a9488], roupa: 0x5a4668 }) },
};
/** O que cada um diz quando não há pergunta por fazer. */
const RESTO = {
  alda: ['A minha avó diz que lá em baixo a água fica quieta no chão. Deve ser mentira.', 'Se deitares uma pedra pela borda e contares até sete, ouve-se alguém responder.'],
  brás: ['O vento aqui sopra de baixo. Mói bem, mas leva o chapéu a quem se distrai.', 'Quem se debruça demais não cai: desce. O vento segura, e depois é preciso apanhar a barca outra vez.'],
  iria: ['A minha casa foi a última a subir. A do meu irmão foi a que se afundou para isso.', 'No Paul há um telhado à flor da água com um galo de ferro. É o par do meu.'],
};
export const ceuNovo = () => ({ n: 0, lastro: 0, amarras: 0, fim: null });

export class Ceu {
  constructor(jogo) {
    this.j = jogo; this.m = barca(jogo.cena); this.u = 0; this.vai = 0; this.v = 0; this.sol = []; this.fig = {}; this.t = 0; this.guardas = {}; this.dito = {}; this.conta = 0; this.pos = V.copy(rota(0)).clone();
    const g = new T.IcosahedronGeometry(0.46, 1); this.pedras = LASTRO.map(([x, z]) => { const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0xa8a290, emissive: 0x1c3a40 })); m.castShadow = true; m.position.set(x, alt(x, z) + 0.3, z); m.visible = false; jogo.cena.s.add(m); return m; }); this.#assenta();
  }
  get E() { return (this.j.p.ceu ??= ceuNovo()); }
  get longe() { const h = this.j.heroi.p; return Math.hypot(h.x - 1560, h.z - 4890) > 380; }
  /** Convés e amuradas mudam de sítio com a barca; as pontas só fecham em viagem. */
  #assenta() {
    const S = this.j.cena.sol, { x, y, z } = this.pos, anda = this.vai !== 0; for (const c of this.sol) S.tira(c); const por = (...a) => S.por(...a, { cam: false }); this.sol = [por(x - W, x + W, y - 1.2, y, z - D, z + D), por(x - W - 0.2, x - W + 0.2, y, y + 1.1, z - D, z + D), por(x + W - 0.2, x + W + 0.2, y, y + 1.1, z - D, z + D), por(x - 0.2, x + 0.2, y, y + 4, z - 1.4, z - 1)];
    this.sol.push(por(x - W, x + W, y, y + 1.1, z + D - 0.15, z + D + 0.2)); if (anda) this.sol.push(por(x - W, x + W, y, y + 1.6, z - D - 0.2, z - D + 0.1)); this.m.position.set(x, y, z);
  }
  bordo(p) { const q = this.pos; return Math.abs(p.x - q.x) < W && Math.abs(p.z - q.z) < D + 0.1 && Math.abs(p.y - q.y) < 1.4; }
  #parte(d) { this.vai = d; this.v = 0; this.#assenta(); this.j.diz('cordas', { p: this.pos }); this.cheia = this.bordo(this.j.heroi.p); this.frase = 0; }
  #fala(nome, texto, o = []) { return { nome, texto, o: o.map(([t, f, sub]) => ({ t, sub, ok: true, f })) }; }
  #conversa(q) {
    const E = this.E, G = GENTE[q], j = this.j, F = (t, o) => this.#fala(G.nome, t, o);
    if (q === 'nicasia') {
      if (E.n === 0) return F('Aquilo lá em cima não é uma ilha. É uma vila. Subiu na noite em que a do Paul se afundou: uma ia para baixo, a outra veio para cima. Chamam-lhe Contrapeso.', [['Leva-me lá', () => { E.n = 1; j.vigilia.avisa('Encontra três pedras de lastro à volta do cais. Estão marcadas no mapa.', true); return F('Levava, se a barca me obedecesse. Roubaram-lhe o lastro, e sem peso ela só sabe subir. Traz-me as três pedras. As gárgulas gostam de se sentar em cima delas.'); }], ['Quem lá vive?', () => F('Gente que se deitou em terra e acordou no ar. Alguns ainda acham que foi sonho e não chegam à janela.', [['Leva-me lá', () => { E.n = 1; j.vigilia.avisa('Encontra três pedras de lastro à volta do cais.', true); return F('Traz-me primeiro as três pedras do lastro. Sem elas a barca sobe e não volta.'); }]])]]);
      if (E.n === 1) return F(`Faltam ${3 - this.#bits(E.lastro)} pedras. São claras e frias, e pesam mais do que parecem.`); return F(E.fim ? 'Vai e vem quando quiseres. A barca já te conhece o peso.' : 'O lastro está posto. Entra na barca e solta a corda. E não te debruces.');
    }
    if (q === 'telo') {
      if (E.n < 4) { return F('Contaram-te que fomos salvos? Não fomos. Na noite em que Ausenda tocou o sino para chamar a filha, a nota pediu um preço. A vila do Paul desceu. E para o mundo não pender, a nossa subiu.', [['Quem está lá em baixo?', () => { E.n = 4; j.vigilia.avisa('Atravessa as três pontes e aperta as amarras nos cabrestantes.', true); return F('Os pares de cada um de nós. Cada casa daqui tem outra igual debaixo de água. Quando um morto de lá sossega, a corda alivia, e nós subimos mais um palmo. Já faltam três palmos para o ar acabar. Aperta-me as três amarras, Sentinela, antes que o vento as parta.'); }]]); }
      if (E.n === 4) return F(`Faltam ${3 - this.#bits(E.amarras)} amarras. As pontes ficam a nascente, a norte e a poente. Se alguma besta cair da borda, melhor.`);
      if (E.n === 5) return F('Estão presas. Agora escolhe por nós, que nós não sabemos: há quem queira descer e há quem não saiba viver onde a água fica no chão.', [['Desçam comigo para a Portagem', () => { this.#fim('desce'); return F('Então vão nove. Os outros ficam a segurar a corda. Diz-lhes que lá em baixo também se dorme.'); }, 'Nove pessoas juntam-se à tua cidade.'], ['Fiquem. Alguém tem de fazer o contrapeso', () => { this.#fim('fica'); return F('Era o que ela dizia, a pequena Lia, quando brincava aos pesos na praça: alguém tem de ficar do outro lado. Leva isto. Era do sino.'); }, 'Recebes uma peça rara da vila e 160 moedas.']]);
      return F(E.fim === 'desce' ? 'As casas vazias rangem menos. Vê lá tu: a vila desceu meio palmo.' : 'Hoje ninguém subiu. É a melhor notícia que há por cá.');
    }
    const l = RESTO[q], i = (this.dito[q] = ((this.dito[q] ?? -1) + 1) % l.length); return F(l[i]);
  }
  #bits(n) { return (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1); }
  #fim(k) { const E = this.E, j = this.j, P = j.p; E.n = 6; E.fim = k; if (k === 'desce') { P.gente += 9; P.entraram = (P.entraram ?? 0) + 9; j.ermo.ganha({ ouro: 60 }); } else { j.ermo.ganha({ ouro: 160 }); j.saque.guarda(gera(P.rpg, 8, { min: 2, sorte: 1 })); } j.saque.xp(90); j.diz('lugar', { nome: 'O Contrapeso', sub: k === 'desce' ? 'Nove desceram contigo' : 'A vila fica onde está' }); }
  #apanha(i) { const E = this.E, j = this.j, m = this.pedras[i]; E.lastro |= 1 << i; j.diz('objeto', { p: m.position, obj: 'pedra' }); j.cena.efe.onda(m.position, 1.6, [0.5, 1.2, 1.3], 0.4); if (this.#bits(E.lastro) === 3) { E.n = 2; j.vigilia.avisa('Tens o lastro. A barca do Cais do Céu já pode partir.', true); } else j.vigilia.avisa(`Lastro: ${this.#bits(E.lastro)} de 3.`); }
  #aperta(i) { const E = this.E, j = this.j, q = CEU.ilheus[i]; E.amarras |= 1 << i; j.diz('cordas', { p: q, forte: true }); j.cena.efe.onda({ x: q.x, y: q.y + 0.4, z: q.z }, 6, [0.6, 1.4, 1.5], 0.7); j.duelo?.abala; if (this.#bits(E.amarras) === 3) { E.n = 5; j.vigilia.avisa('As três amarras estão apertadas. Volta a falar com Mestre Telo, na praça.', true); } else j.vigilia.avisa(`${q.nome} apertada. ${this.#bits(E.amarras)} de 3.`); }
  sugere(h, poe, l) {
    const j = this.j; if (this.longe || j.dentro || j.isTrainingArea) return; const E = this.E, bravo = j.bestas.vivas.some((b) => b.alvo === 'heroi' && longe(b.p, h.p) < 13), antes = (n) => { if (l.length > n) l.at(-1).antes = 1; }; let n = l.length;
    for (const q in this.fig) { const f = this.fig[q]; if (f.on) { n = l.length; poe({ ...f.p }, 2.8, bravo ? 'Há bestas demasiado perto' : `Falar: ${GENTE[q].nome}`, () => j.diz('fala', this.#conversa(q)), !bravo); antes(n); } }
    if (E.n === 1) this.pedras.forEach((m, i) => { if (m.visible) { n = l.length; poe(m.position, 2.4, 'Levantar a pedra de lastro', () => this.#apanha(i)); antes(n); } });
    if (E.n === 4) CEU.ilheus.forEach((q, i) => { if (E.amarras & (1 << i)) return; n = l.length; const vivas = (this.guardas[i] ?? []).some((b) => b.hp > 0 && !b.fora); poe({ x: q.x, y: q.y, z: q.z }, 3, vivas ? 'Primeiro as gárgulas' : 'Apertar a amarra', () => this.#aperta(i), !vivas && !!this.guardas[i]); antes(n); });
    if (!this.vai) { const cima = this.u > 0.5, d = this.bordo(h.p); if (d) { n = l.length; const ok = E.n >= 2 && !h.sela && !bravo; l.push({ d: 1, t: h.sela ? 'Montada não entra na barca' : E.n < 2 ? 'Falta lastro à barca' : cima ? 'Soltar a corda e descer' : 'Soltar a corda e subir', f: () => this.#parte(cima ? -1 : 1), ok }); antes(n); } else { const o = h.p.y > 50 ? CEU.vila : CEU.cais; if (E.n >= 2 && Math.hypot(h.p.x - o.x, h.p.z - o.z) < 8 && (h.p.y > 50) !== cima) l.push({ d: 2, t: 'Chamar a barca', f: () => this.#parte(cima ? -1 : 1), ok: true, antes: 1 }); } }
  }
  marcas() { const E = this.j.p.ceu; if (!E || this.j.dentro) return []; const l = []; if (E.n === 0 || E.n === 2 || E.n === 6) l.push({ nome: E.n === 6 ? 'Barca do Contrapeso' : 'A barca de pedra', x: 1450, z: 5030, feito: E.n === 6, diz: E.n === 0 ? 'Uma barqueira espera no fim do cais, por baixo de uma vila que não devia ali estar.' : 'A barca sobe daqui para Contrapeso.' }); if (E.n === 1) LASTRO.forEach(([x, z], i) => { if (!(E.lastro & (1 << i))) l.push({ nome: 'Pedra de lastro', x, z, diz: 'A barca não anda sem ela.' }); }); if (E.n === 3 || E.n === 5) l.push({ nome: 'Mestre Telo', x: CEU.x, z: CEU.z, diz: 'O sineiro de Contrapeso, na praça lá em cima.' }); if (E.n === 4) CEU.ilheus.forEach((q, i) => { if (!(E.amarras & (1 << i))) l.push({ nome: q.nome, x: q.x, z: q.z, diz: 'O cabrestante precisa de ser apertado.' }); }); return l; }
  passo(dt) {
    const j = this.j, h = j.heroi, p = h.p, E = this.E; if (this.vai) {
      const cheia = this.bordo(p), alvo = this.cheia ? 1 : 3.4, a = { x: this.pos.x, y: this.pos.y, z: this.pos.z }; this.v += (alvo - this.v) * Math.min(1, dt * 0.8); const f = Math.min(1, 0.18 + 5 * Math.min(this.u, 1 - this.u)); this.u = prende(this.u + (this.vai * dt * this.v * f) / DURA, 0, 1); rota(this.u, V); this.pos.copy(V); if (cheia) { p.x += V.x - a.x; p.y += V.y - a.y; p.z += V.z - a.z; h.noAr = h.noAr && h.vy > 0; }
      if (this.u === 0 || this.u === 1) { this.vai = 0; j.diz('cordas', { p: this.pos, fim: true }); if (this.u === 1 && E.n === 2) { E.n = 3; j.diz('lugar', { nome: 'Contrapeso', sub: 'A vila que subiu quando outra se afundou' }); } } this.#assenta();
      if (cheia && this.vai > 0 && E.n === 2) { const L = [[0.1, 'Uma ia para baixo, a outra veio para cima.'], [0.36, 'Olha o Paul, lá ao fundo. Cada casa daqui tem outra igual debaixo daquela água.'], [0.68, 'Dizem que a nota do sino ainda se ouve cá em cima, quando não há vento.']][this.frase]; if (L && this.u > L[0]) { this.frase++; j.vigilia.avisa(`Nicásia grita do cais: «${L[1]}»`, true); } }
    }
    if (this.longe || j.dentro) { return; } if ((this.t -= dt) > 0) { this.#ampara(dt); return; } this.t = 0.3;
    if (E.n === 0 && !E.viu && Math.hypot(p.x - 1450, p.z - 5010) < 40) { E.viu = 1; j.vigilia.avisa('Há uma barca de pedra amarrada no fim do cais, e uma vila no céu por cima dela.', true); }
    this.pedras.forEach((m, i) => { m.visible = E.n === 1 && !(E.lastro & (1 << i)); if (m.visible && !this.guardas[`p${i}`] && Math.hypot(p.x - m.position.x, p.z - m.position.z) < 22) { this.guardas[`p${i}`] = [1]; const b = j.bestas.nasce('gargula', m.position.x + 2, m.position.z + 1, true, { id: 'ceu', x: m.position.x, z: m.position.z, r: 9, nv: 7 }); if (b) b.zanga = 10; } });
    if (E.n === 4) CEU.ilheus.forEach((q, i) => { if (E.amarras & (1 << i) || this.guardas[i] || p.y < 55 || Math.hypot(p.x - q.x, p.z - q.z) > q.r + 5) return; const l = (this.guardas[i] = []); for (const [t, n] of GUARDA[this.#bits(E.amarras)]) for (let k = 0; k < n; k++) { const a = sorte(0, 6.28), b = j.bestas.nasce(t, q.x + Math.sin(a) * 4.6, q.z + Math.cos(a) * 4.6, true, { id: 'ceu', x: q.x, y: q.y, z: q.z, r: q.r - 2, nv: 7 + this.#bits(E.amarras) }); if (b) { b.p.y = q.y; b.zanga = 20; l.push(b); } } j.diz('aviso', {}); });
    // Quem é atirado da borda não volta a subir.
    for (const b of j.bestas.vivas) if (b.casa?.id === 'ceu' && b.casa.y > 50 && b.p.y < 50) { b.p.y = b.p.y; j.bestas.fere(b, 999, { x: b.p.x, z: b.p.z - 1 }, 1, 'pesado', false); } this.#ampara(dt);
  }
  /** O vento de baixo segura quem cai da vila: desce devagar e sem se magoar. */
  #ampara() { const h = this.j.heroi, p = h.p; if (!h.noAr || h.vy > -8.5 || p.y > CEU.y + 12 || Math.hypot(p.x - CEU.x, p.z - CEU.z) > 100 || p.y - alt(p.x, p.z) > 90) return; if (p.y - alt(p.x, p.z) > 6 || this.pairou) { h.vy = -8.5; if (!this.pairou) { this.pairou = true; this.j.vigilia.avisa('O vento de Contrapeso segura quem cai.'); setTimeout(() => (this.pairou = false), 6000); } if (Math.random() < 0.4) this.j.cena.efe.solta(p.x + sorte(-1, 1), p.y - 1, p.z + sorte(-1, 1), 1, [0.6, 0.8, 0.85], { f: 0.3, tam: 0.12, vida: 0.7, sobe: 6, g: 0, a: 0.4 }); } }
  anima(dt) {
    const j = this.j, h = j.heroi.p, menu = j.p.fase === 'menu', fora = this.longe || menu || j.dentro; for (const q in GENTE) { const g = GENTE[q]; let f = this.fig[q]; const d = Math.hypot(g.p.x - h.x, g.p.z - h.z), on = !fora && d < 60 && Math.abs(g.p.y - h.y) < 26 && !(q === 'iria' && this.E.fim === 'desce'); if (!f) { if (!on || this.fez) continue; this.fez = 1; f = this.fig[q] = { f: new Figura(g.f()), p: { ...g.p } }; j.cena.s.add(f.f.no); } f.on = on; f.f.no.visible = on; if (!on) continue; f.f.anda(dt, 0); f.f.anima(dt, f.p, d < 8 ? Math.atan2(h.x - g.p.x, h.z - g.p.z) : g.r); } this.fez = 0;
    this.m.visible = !this.longe; if (this.m.visible && !this.vai) this.m.position.y = this.pos.y; for (const m of this.pedras) if (m.visible) m.rotation.y += dt * 0.4;
  }
}
