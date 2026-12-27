// entities-feiticos.js — os oito feitiços da Casa do Fundo: o que fazem, quanto demoram a voltar e o que se vê quando saem da mão.
import { APURO, apuros } from './quest-escolas.js';
import { longe, prende } from './core.js';
import { CORES } from './entities-magia.js';

export const jornadaNova = () => ({ sabe: {}, uso: null, dentro: 0, visto: 0, amigos: {}, ativos: [], cerco: 0, ausenda: 0, frascos: {} });
const LUAR = [1.7, 1.8, 2.6], MAR = [0.35, 1.9, 1.5];
/** `aula` é a sala onde se aprende, `n` a ordem, `espera` em segundos. O segundo de cada aula pede nível e moedas. */
export const FEITICOS = {
  centelha: { nome: 'Centelha', aula: 'brasa', n: 1, cor: 0xff8a3c, luz: CORES.fogo, espera: 6, diz: 'Três brasas que perseguem o alvo e lhe pegam fogo.' },
  estilha: { nome: 'Estilha', aula: 'geada', n: 1, cor: 0x9fdcff, luz: CORES.gelo, espera: 8, diz: 'Um leque de sete lascas de gelo que atravessam tudo.' },
  mare: { nome: 'Maré', aula: 'fundo', n: 1, cor: 0x3fe0b8, luz: MAR, espera: 9, diz: 'Uma onda que varre o caminho e parte guardas.' },
  veu: { nome: 'Véu', aula: 'luar', n: 1, cor: 0xe4e6ff, luz: LUAR, espera: 20, diz: 'Durante 7 segundos devolve o que te atiram e corta o dano.' },
  roda: { nome: 'Roda de Brasa', curto: 'Roda', aula: 'brasa', n: 2, cor: 0xff6a24, luz: CORES.fogo, espera: 18, nivel: 6, ouro: 90, diz: 'Um anel de fogo à tua volta, que fica a arder.' },
  vidro: { nome: 'Chão de Vidro', curto: 'Vidro', aula: 'geada', n: 2, cor: 0xcff2ff, luz: CORES.gelo, espera: 19, nivel: 7, ouro: 110, diz: 'O chão gela à tua frente e prende quem lá estiver.' },
  sorve: { nome: 'Sorvedouro', curto: 'Sorve', aula: 'fundo', n: 2, cor: 0x1fb89a, luz: MAR, espera: 22, nivel: 8, ouro: 130, diz: 'Um remoinho que puxa as bestas para o meio e as esmaga.' },
  lua: { nome: 'Lua Cheia', curto: 'Lua', aula: 'luar', n: 2, cor: 0xffffff, luz: LUAR, espera: 26, nivel: 9, ouro: 150, diz: 'Uma coluna de luar cai seis vezes sobre o alvo.' },
};
const ARTE = { brasa: 0, geada: 1, fundo: 2, luar: 3 }, ORDEM = Object.keys(FEITICOS);

export class Feiticos {
  constructor(jogo) {
    this.j = jogo; this.volta = {}; this.l = [];
    this.luzT = 0; this.luzP = { x: 0, y: -90, z: 0 }; this.brasa = jogo.cena.poeBrasa(0, -90, 0, 0xffffff, 95, 14, () => this.luzT);
  }
  get J() { return this.j.p.jornada; }
  get sabidos() { if (this.j.isTrainingArea) return ORDEM; const s = this.J?.sabe ?? {}; return ORDEM.filter((k) => s[k]); }
  get uso() { const J = this.J; return J && (J.sabe[J.uso] || (this.j.isTrainingArea && FEITICOS[J.uso])) ? J.uso : null; }
  get pronto() { const k = this.uso; return !!k && !(this.volta[k] > 0); }
  /** De 1 (acabado de lançar) a 0 (pronto). */
  falta(k = this.uso) { return k ? prende((this.volta[k] ?? 0) / FEITICOS[k].espera, 0, 1) : 0; }
  aprende(k) { const J = this.J; J.sabe[k] = 1; J.uso = k; this.volta[k] = 0; this.j.diz('feiticoNovo', { k, nome: FEITICOS[k].nome }); }
  troca(k = null) { const l = this.sabidos; if (l.length < 2 && !k) return; const J = this.J; J.uso = k ?? l[(l.indexOf(J.uso) + 1) % l.length]; this.j.diz('trocaFeitico', { k: J.uso }); }
  limpa() { this.l = []; this.j.cena.mag.limpa(); this.j.heroi.veu = 0; this.luzT = 0; this.j.cena.arc.larga(this.fio); this.fio = null; }

  #alvo(h, r) { const e = this.j.escola, marcas = e?.dentro ? e.alvos.filter((x) => !x.on) : [], a = h.alvo; if (a?.hp > 0 && !a.m?.canta && longe(a.p, h.p) < r + 6) return a; let q = null, m = 1e9; for (const b of marcas.length ? marcas : this.j.bestas.vivas) { const d = longe(b.p, h.p); if (d > r || b.est === 'sobe' || b.some || Math.abs(b.p.y - h.p.y) > 5) continue; const g = Math.atan2(b.p.x - h.p.x, b.p.z - h.p.z) - h.rumo, n = d + Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) * 6; if (n < m) { m = n; q = b; } } return q; }
  #brilha(p, c, k = 1) { const b = this.brasa; b.x = p.x; b.y = p.y + 1.6; b.z = p.z; b.c = c; this.luzT = Math.max(this.luzT, k); this.j.cena.focoT = 0; }
  /** O gesto começa: a luz junta-se na mão, uma fita desenha o caminho dela e o selo da arte abre-se no chão. */
  prepara(h) {
    const k = this.uso; if (!k) return; const A = this.j.cena.arc, F = FEITICOS[k], c = F.luz; this.j.cena.mag.ato('mao', { m: () => h.maoLivre(), p: { ...h.p }, cor: c, n: ARTE[F.aula] }); A.larga(this.fio); this.fio = A.fita(c, 0.13, 0.36); this.fioT = 0.6;
  }
  /** Sai da mão a meio do gesto. */
  solta(h) {
    const j = this.j, k = this.uso; if (!k) return; const F = FEITICOS[k], B = j.bestas, efe = j.cena.efe, p = h.p, dx = Math.sin(h.rumo), dz = Math.cos(h.rumo), ap = apuros(this.J, k), f = (1 + h.a.dano * 0.6 + (j.p.rpg.nivel - 1) * 0.07) * (1 + ap * APURO) * (1 + (h.a.magia ?? 0)) * (h.laco ?? 1), m = { x: p.x + dx * 0.8, y: p.y + 1.45, z: p.z + dz * 0.8 }; this.volta[k] = j.livreDeCusto ? 0 : F.espera * (1 - ap * 0.05) * (this.treino ? 0.16 : (h.a.recarga ?? 1) * (h.a.recargaF ?? 1)); j.diz('feitico', { p, k }); this.#brilha(m, F.cor);
    const a = this.#alvo(h, 20), g = j.cena.mag, X = { p, m, dx, dz, r: h.rumo }; g.ato('boca', { ...X, cor: F.luz });
    if (k === 'centelha') { g.ato(k, X); for (let i = -1; i <= 1; i++) { const r = h.rumo + i * 0.5; g.ato('voo', { t: B.tiros.atira('orbe', m, { x: m.x + Math.sin(r) * 10, y: m.y + 0.6 - Math.abs(i) * 0.4, z: m.z + Math.cos(r) * 10 }, { amigo: true, persegue: a, guia: a ? 5.5 : 0, vel: 15, dano: 1.25 * f, cor: CORES.fogo, efe: 'fogo', malha: 'fogo', vida: 2.6, fio: 3, feitico: k }), mt: 'fogo' }); } }
    else if (k === 'estilha') { X.r = a ? Math.atan2(a.p.x - p.x, a.p.z - p.z) : h.rumo; X.dx = Math.sin(X.r); X.dz = Math.cos(X.r); g.ato(k, X); for (let i = -3; i <= 3; i++) { const r = X.r + i * 0.12; g.ato('voo', { t: B.tiros.atira('estilhaco', m, { x: m.x + Math.sin(r) * 10, y: m.y - 0.35, z: m.z + Math.cos(r) * 10 }, { amigo: true, fura: true, vel: 22, dano: 1.1 * f, vida: 0.95, feitico: k }), mt: 'gelo' }); } }
    else if (k === 'mare') { const r = a && longe(a.p, p) < 12 ? Math.atan2(a.p.x - p.x, a.p.z - p.z) : h.rumo, o = { x: p.x, y: p.y, z: p.z, g: r, foi: new Set() }, sx = Math.sin(r), sz = Math.cos(r); this.vaga = o; g.ato('mare1', { o, r }); this.l.push({ t: 0, dur: 1.15, passo: (dt) => { const v = 13 * dt; o.x += sx * v; o.z += sz * v; o.y = j.cena.sol.chao({ x: o.x, y: o.y + 1, z: o.z }); for (const b of B.vivas) { const x = b.p.x - o.x, z = b.p.z - o.z, u = x * sx + z * sz, l = x * sz - z * sx; if (o.foi.has(b) || Math.abs(u) > 1.5 + b.c.raio || Math.abs(l) > 3.2 + b.c.raio || Math.abs(b.p.y - o.y) > 2.6) continue; o.foi.add(b); b.molha = 9; B.fere(b, 1.9 * f, { x: b.p.x - sx, z: b.p.z - sz }, 15, 'pesado'); } }, fim: () => { this.vaga = null; } }); }
    else if (k === 'veu') { h.veu = 7; g.ato(k, { p }); }
    else if (k === 'roda') { g.ato(k, X); for (let i = 0; i < 6; i++) { const r = (i / 6) * 6.283; B.zonas.poe('fogo', { x: p.x + Math.sin(r) * 3.4, y: p.y, z: p.z + Math.cos(r) * 3.4 }, 1.7, 6, { amiga: true }); } for (const b of B.vivas) if (longe(b.p, p) < 4.8 + b.c.raio && Math.abs(b.p.y - p.y) < 2.5) { B.fere(b, 1.7 * f, p, 9, 'fogo'); if (b.hp > 0) B.pega(b, 'fogo', 1); } }
    else if (k === 'vidro') { const c = { x: p.x + dx * 4.4, z: p.z + dz * 4.4 }; c.y = j.cena.sol.chao({ ...c, y: p.y + 0.8 }); B.zonas.poe('gelo', c, 4.8, 7, { amiga: true }); this.gelou = { ...c, r: 4.8, t: 0.4 }; g.ato(k, { ...X, c }); for (const b of B.vivas) if (longe(b.p, c) < 5 + b.c.raio) { B.fere(b, 1.2 * f, c, 1, 'gelo'); if (b.hp > 0) B.pega(b, 'gelo', 1.2); } }
    else if (k === 'sorve') { const c = a ? { x: a.p.x, z: a.p.z } : { x: p.x + dx * 6, z: p.z + dz * 6 }; c.y = j.cena.sol.chao({ ...c, y: p.y + 1 }); let bate = 0; j.cena.campo.marca(c, 4.2, 'agua', 11); j.cena.campo.levanta(j.cena.campo.puxa({ ...c, y: c.y + 0.5 }, 7, 0.85, { dur: 4.5, giro: 1.2 }), 8); g.ato(k, { ...X, c }); this.l.push({ t: 0, dur: 4.6, passo: (dt) => { bate -= dt; const ja = bate <= 0; if (ja) bate = 0.5; for (const b of B.vivas) { const d = longe(b.p, c); if (d > 5.4 + b.c.raio || Math.abs(b.p.y - c.y) > 2.6) continue; if (!b.c.nome && d > 0.5) { const v = Math.min(d, 4.6 * dt * (b.c.recuo > 0.3 ? 1 : 0.5)); b.p.x += ((c.x - b.p.x) / d) * v; b.p.z += ((c.z - b.p.z) / d) * v; } if (ja) B.fere(b, 0.55 * f, c, 0, 'magia'); } }, fim: () => { j.diz('salpico', { p: c, forte: true }); for (const b of B.vivas) if (longe(b.p, c) < 4 + b.c.raio) B.fere(b, 1.8 * f, c, 7, 'pesado'); } }); }
    else if (k === 'lua') { const q = a?.p, c = { x: q?.x ?? p.x + dx * 7, z: q?.z ?? p.z + dz * 7 }; c.y = j.cena.sol.chao({ ...c, y: p.y + 1 }); let n = 0; g.ato(k, { ...X, c }); this.l.push({ t: 0, dur: 3, passo: (dt, t) => { if (a?.hp > 0) { const d = longe(a.p, c); if (d > 0.1) { const v = Math.min(d, 2.6 * dt); c.x += ((a.p.x - c.x) / d) * v; c.z += ((a.p.z - c.z) / d) * v; } } if (t > 0.35 + n * 0.42 && n < 6) { n++; this.#brilha(c, F.cor); j.diz('luar', { p: c }); for (const b of B.vivas) if (longe(b.p, c) < 3.5 + b.c.raio) B.fere(b, 1.15 * f, c, 2, 'magia'); } } }); }
    j.saque.conta?.('feitico');
  }
  passo(dt) { for (const k in this.volta) if (this.volta[k] > 0) this.volta[k] -= dt; const h = this.j.heroi; if (h.veu > 0) h.veu -= dt; if (h.veuBate > 0) { h.veuBate = 0; this.j.cena.mag.ato('veuBate', { p: h.p }); } if (this.gelou && (this.gelou.t -= dt) <= 0) this.gelou = null; for (let i = this.l.length - 1; i >= 0; i--) { const q = this.l[i]; q.t += dt; q.passo(dt, q.t); if (q.t >= q.dur || h.hp <= 0) { q.fim?.(); this.l.splice(i, 1); } } }
  anima(dt) { this.luzT = Math.max(0, this.luzT - dt * 1.7); if (this.fio) { const A = this.j.cena.arc; if ((this.fioT -= dt) <= 0) { A.larga(this.fio); this.fio = null; } else { const m = this.j.heroi.maoLivre(); A.leva(this.fio, m.x, m.y, m.z); } } }
}
