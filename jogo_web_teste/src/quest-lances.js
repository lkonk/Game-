// quest-lances.js — os passos de história que mexem: escolta, cerco, seguir uma luz, senhor com história e a corrida na calçada; e a luz de Lia, que corre à frente dos afogados todas as noites.
import * as T from 'three';
import { longe, sorte, prende } from './core.js';
import { alt, naCave, semente } from './core-mapa.js';
import { Obra } from './world-oficina.js';
import { alma, ator, ELENCO, QUENTE } from './core-cenas-fio.js';
import { Figura } from './entities.js';
import { CRONICAS_FIO } from './quest-fio.js';

const TEAL = [0.35, 1.5, 1.35], NOME = { velho: 'O mais velho', mae: 'Uma mulher', mae2: 'A outra mulher', menino: 'O pequeno', tome: 'Tomé', carro: 'O carro' }, FUNDO = 76, PORTA = 12;
const vivo = (g) => g.est !== 'caido';

/** O carro do sal: caixa, varais, sacas; as rodas são à parte, para rodarem. */
function carro(c) {
  const g = new T.Group(), o = new Obra(semente(31)), rodas = []; o.bloco(1.3, 0.1, 2, 0, 0.72, 0, 0x5e4228, 4); for (const s of [-1, 1]) { o.bloco(0.07, 0.4, 2, s * 0.64, 0.94, 0, 0x6b4a2e, 4); o.forma(new T.CylinderGeometry(0.035, 0.045, 1.7, 6).rotateX(Math.PI / 2).translate(s * 0.42, 0.72, 1.8), 0x5e4228, 4); }
  for (let i = 0; i < 7; i++) o.forma(new T.SphereGeometry(0.27, 10, 8).scale(1, 0.78, 1.25).translate((i % 2 - 0.5) * 0.56 + (i === 6 ? 0.28 : 0), 1 + (i === 6 ? 0.3 : 0), -0.7 + (i >> 1) * 0.55), 0xb9ae92, 0);
  const m = o.fim(c); m.removeFromParent(); g.add(m); for (const s of [-1, 1]) { const q = new Obra(semente(7)); q.forma(new T.TorusGeometry(0.5, 0.055, 7, 20).rotateY(Math.PI / 2), 0x4d3521, 4); for (let i = 0; i < 4; i++) q.forma(new T.BoxGeometry(0.05, 0.96, 0.06).rotateX(i * 0.785), 0x5e4228, 4); q.forma(new T.CylinderGeometry(0.09, 0.09, 0.16, 8).rotateZ(Math.PI / 2), 0x3a4040, 11); const r = q.fim(c); r.removeFromParent(); r.matrixAutoUpdate = true; r.position.set(s * 0.78, 0.5, -0.1); g.add(r); rodas.push(r); }
  g.visible = false; c.s.add(g); return { g, rodas };
}

export class Lances {
  constructor(jogo) { this.j = jogo; this.v = null; this.gente = {}; this.luz = { t: 99, x: 0, z: 0, on: false }; this.brasa = jogo.cena.poeBrasa(0, -90, 0, 0xffb45a, 34, 11, () => (this.brilha ? 0.9 : 0)); this.brilha = false; }
  get C() { return this.j.p.cron; }
  passoS(k) { return this.j.cronicas.atual(k); }
  limpa() { const v = this.v; if (v) for (const b of v.b ?? []) { const i = this.j.bestas.l.indexOf(b); if (i >= 0) this.j.bestas.tira(i); } this.v = null; for (const q in this.gente) this.#some(q); if (this.carr) this.carr.g.visible = false; }
  #some(q) { const f = this.gente[q]; if (f) { f.no.visible = false; } }
  #chao(p) { return this.j.cena.sol.chao({ x: p.x, y: (p.y ?? alt(p.x, p.z)) + 0.5, z: p.z }); }
  #limpo(p) { const q = { x: p.x, y: alt(p.x, p.z), z: p.z, raio: 0.5 }; this.j.cena.sol.afasta(q); q.y = this.#chao(q); return q; }
  /** Onde está o passo: para o rumo e o mapa. */
  onde(k, s) { const v = this.v?.k === k ? this.v : null; if (s.tipo === 'escolta') { const g = v?.g.find(vivo); return g ? g.p : s.de; } if (s.tipo === 'siga') return v ? v.p : { x: s.via[0][0], z: s.via[0][1] }; if (s.tipo === 'corre') return v ? { x: 0, z: v.volta ? PORTA : FUNDO } : s.p; if (s.tipo === 'chefe' && v?.chefe) return v.chefe.p; return s.p; }
  /** O que o rumo acrescenta ao texto do passo. */
  diz(k, s) { const v = this.v?.k === k ? this.v : null; if (!v) return s.t; if (s.tipo === 'escolta') return `${s.t} (${v.g.filter(vivo).length} de ${v.g.length} de pé)`; if (s.tipo === 'cerco') return v.fora ? 'Volta para dentro do círculo' : `Aguenta: ${Math.max(0, Math.ceil(s.dur - v.t))} s`; if (s.tipo === 'corre') return v.volta ? 'Volta à porta, sem parar' : 'Corre até ao fundo da calçada, sem parar'; return s.t; }
  /** Quem as bestas podem atacar em vez de ti. */
  perto(p, r) { if (this.v?.tipo !== 'escolta') return null; let m = r, q = null; for (const g of this.v.g) if (vivo(g)) { const d = longe(g.p, p); if (d < m) { m = d; q = g; } } return q; }
  sofre(g, n, o) { if (!vivo(g)) return; g.hp -= (n * 0.5) / g.vida; g.f?.tranco?.((g.p.x - o.x) * 0.5, (g.p.z - o.z) * 0.5, 3); if (g.f) g.f.brilho = 1; this.j.diz('soldadoFerido', { p: g.p }); if (g.hp <= 0) { g.est = 'caido'; g.k = 0; this.j.diz('soldadoCai', { p: g.p }); const v = this.v, s = this.passoS(v.k); if (g.q === s.precisa) this.#falha(s.cai); else this.j.vigilia.avisa(`${NOME[g.q] ?? 'Alguém'} ficou pelo caminho.`, true); } }
  #falha(t) { this.j.vigilia.avisa(t, true); this.limpa(); }
  #legenda([nome, texto]) { this.j.diz('legenda', { nome, texto, dur: 4.6 }); }
  /** Uma vaga à volta de um ponto. */
  #vaga(l, p, { r = 9, nome = null, forca = 0 } = {}) {
    const j = this.j, v = this.v, nv = Math.min(1 + j.p.noite * 0.5, 9) + forca, feitas = []; v.b ??= []; for (const [t, n] of l) for (let i = 0; i < n; i++) { let x = p.x, z = p.z; for (let q = 0; q < 16; q++) { const a = sorte(0, 6.28), d = sorte(r * 0.8, r * 1.25); x = p.x + Math.cos(a) * d; z = p.z + Math.sin(a) * d; if (Math.abs(alt(x, z) - alt(p.x, p.z)) < 2.4) break; } const b = j.bestas.nasce(t, x, z, true, { id: 'cron', x: p.x, z: p.z, r: 8, nv, elite: nome && !i ? { nome } : null }); if (b) { b.zanga = 60; v.b.push(b); feitas.push(b); } } j.diz('trompa', {}); return feitas;
  }
  #acaba(k) { const v = this.v; this.v = null; for (const g of v.g ?? []) this.#some(g.q); if (this.carr) this.carr.g.visible = false; if (v.g) this.C.feito[`${k}Vivos`] = v.g.filter(vivo).length; this.j.cronicas.avanca(k); }

  // ---------- Começar ----------
  sugere(h, poe, l, k, s) {
    if (this.v) return; const j = this.j, bravo = j.bestas.vivas.some((b) => b.alvo === 'heroi' && longe(b.p, h.p) < 13), p = this.#limpo(s.tipo === 'escolta' ? s.de : s.p ?? s.de), dia = j.p.fase === 'dia', n = l.length; if (longe(p, h.p) > 7) return;
    poe(p, 3.4, !dia && s.tipo !== 'chefe' ? 'Volta de dia' : bravo ? 'Há bestas demasiado perto' : s.acao, () => this.comeca(k), (dia || s.tipo === 'chefe') && !bravo); if (l.length > n) l.at(-1).antes = 1;
  }
  comeca(k) {
    const j = this.j, s = this.passoS(k); this.limpa(); if (j.heroi.sela && s.tipo === 'corre') return; const v = (this.v = { k, tipo: s.tipo, t: 0, i: 0, dito: {}, b: [] });
    if (s.tipo === 'escolta') { const p = this.#limpo(s.de); v.g = s.quem.map((q, i) => { const c = { x: p.x - i * 0.9, y: p.y, z: p.z - i * 0.7, raio: q === 'carro' ? 0.9 : 0.35 }; j.cena.sol.afasta(c); return { q, k: 'lance', p: c, r: 0, v: 0, hp: 1, vida: q === 'carro' ? s.vida * 1.8 : s.vida, est: 'anda' }; }); }
    if (s.tipo === 'cerco') { v.p = this.#limpo(s.p); j.cena.efe.onda(v.p, s.r, TEAL, 1.2); }
    if (s.tipo === 'chefe') { const p = this.#limpo(s.p); [v.chefe] = this.#vaga([[s.b, 1]], p, { r: 4, nome: s.nome, forca: s.forca }); if (!v.chefe) { this.v = null; return; } v.max = v.chefe.hp; j.cena.efe.onda(p, 9, [2.6, 0.9, 0.3], 1); j.diz('badalada', { p }); }
    if (s.tipo === 'corre') { v.p = { x: 0, y: 0, z: 22 }; v.volta = false; v.paga = 0; v.mao = 1.2; v.maos = []; v.para = 0; this.#legenda(['Lia', 'Até ao fundo e volta! Quem parar, paga!']); }
    if (s.falas && !Array.isArray(s.falas) && s.tipo === 'escolta' && s.falas[0]) { v.dito[0] = 1; this.#legenda(s.falas[0]); }
  }

  // ---------- Em jogo ----------
  passo(dt) {
    const j = this.j, P = j.p; if (P.fase === 'menu') return; if (P.cron?.feito.fim === 'lista') j.heroi.nome = 'Sentinela'; let v = this.v; const h = j.heroi;
    if (!v) { if (naCave(h.p.x) || P.fase !== 'dia') return; if ((this.pT = (this.pT ?? 0) - dt) > 0) return; this.pT = 0.4; for (const k in CRONICAS_FIO) { const s = j.cronicas.vive(k) ? this.passoS(k) : null; if (s?.tipo === 'siga' && Math.hypot(h.p.x - s.via[0][0], h.p.z - s.via[0][1]) < 16) { this.v = { k, tipo: 'siga', t: 0, i: 0, dito: {}, b: [], p: { x: s.via[0][0], y: alt(...s.via[0]), z: s.via[0][1] }, r: 0, v: 0 }; j.vigilia.avisa('Uma luz pequena espera por ti. Não a percas de vista.'); } } return; }
    const s = this.passoS(v.k); if (!s || s.tipo !== v.tipo) return this.limpa(); if (h.hp <= 0) return this.#falha('Tens de começar outra vez.'); if (naCave(h.p.x)) return this.limpa(); if (P.fase !== 'dia' && v.tipo !== 'chefe') return this.#falha('Anoitece. Isto fica para amanhã.');
    v.t += v.tipo === 'cerco' && longe(h.p, v.p) > s.r ? 0 : dt; this[`_${v.tipo}`](v, s, dt, h, j);
  }
  _escolta(v, s, dt, h, j) {
    const vivos = v.g.filter(vivo), lider = vivos[0]; for (const g of v.g) if (!vivo(g)) g.k += dt; if (!lider) return this.#falha(s.cai); if (longe(lider.p, h.p) > 90) return this.#falha(s.cai);
    const perigo = v.b.some((b) => b.hp > 0 && longe(b.p, lider.p) < 15), espera = longe(lider.p, h.p) > 19;
    vivos.forEach((g, n) => {
      const a = n ? vivos[n - 1].p : { x: s.via[v.i][0], z: s.via[v.i][1] }, d = longe(g.p, a), quer = n ? (d > (vivos[n - 1].q === 'carro' ? 2.2 : 1.5) ? Math.min(s.vel * 1.35, d * 1.4) : 0) : perigo || espera ? 0 : s.vel; g.v += (quer - g.v) * Math.min(1, dt * 5); g.medo = perigo;
      if (g.v > 0.08) { const r = Math.atan2(a.x - g.p.x, a.z - g.p.z); g.r += Math.atan2(Math.sin(r - g.r), Math.cos(r - g.r)) * Math.min(1, dt * 6); g.p.x += Math.sin(g.r) * g.v * dt; g.p.z += Math.cos(g.r) * g.v * dt; j.cena.sol.afasta(g.p); } g.p.y = this.#chao(g.p); g.hp = Math.min(1, g.hp + (perigo ? 0 : dt * 0.02));
    });
    const [x, z] = s.via[v.i]; if (Math.hypot(lider.p.x - x, lider.p.z - z) < 2) { v.i++; const n = v.i; if (n >= s.via.length) return this.#acaba(v.k); if (s.falas?.[n] && !v.dito[n]) { v.dito[n] = 1; this.#legenda(s.falas[n]); } }
    const e = s.emb?.[v.i], a = v.i ? s.via[v.i - 1] : [s.de.x, s.de.z]; if (e && !v.dito[`e${v.i}`] && Math.hypot(lider.p.x - a[0], lider.p.z - a[1]) > Math.hypot(x - a[0], z - a[1]) * 0.45) { v.dito[`e${v.i}`] = 1; this.#vaga(e, lider.p); j.vigilia.avisa('Emboscada! Não os deixes chegar a eles.', true); }
  }
  _cerco(v, s, dt, h, j) {
    const d = longe(h.p, v.p); v.fora = d > s.r; if (d > s.r + 22) return this.#falha('Abandonaste o lugar. Tens de começar outra vez.'); s.vagas.forEach(([t, l], i) => { if (v.t >= t && !v.dito[`v${i}`]) { v.dito[`v${i}`] = 1; this.#vaga(l, v.p, { r: s.r + 1 }); } }); for (const t in s.falas ?? {}) if (v.t >= +t && !v.dito[`f${t}`]) { v.dito[`f${t}`] = 1; this.#legenda(s.falas[t]); }
    if ((v.an = (v.an ?? 0) - dt) <= 0) { v.an = 1.4; j.cena.efe.avisa({ ...v.p, y: v.p.y }, s.r, 1.5, v.fora ? [1.6, 0.4, 0.15] : TEAL.map((c) => c * 0.5)); } if (v.t >= s.dur) { for (const b of v.b) if (b.hp > 0) j.bestas.fere(b, 9999, v.p, 3); j.cena.efe.onda(v.p, s.r + 4, TEAL, 1.4); this.#acaba(v.k); }
  }
  _siga(v, s, dt, h, j) {
    const d = longe(v.p, h.p); if (d > 60) { this.v = null; return; } const [x, z] = s.via[Math.min(v.i, s.via.length - 1)], q = Math.hypot(x - v.p.x, z - v.p.z), anda = d < 13 && q > 0.3; v.v += ((anda ? s.vel : 0) - v.v) * Math.min(1, dt * 4); if (q > 0.3) { v.r = Math.atan2(x - v.p.x, z - v.p.z); v.p.x += Math.sin(v.r) * v.v * dt; v.p.z += Math.cos(v.r) * v.v * dt; } v.p.y = this.#chao(v.p); if (q < 1.2) { if (s.falas?.[v.i] && !v.dito[v.i]) { v.dito[v.i] = 1; this.#legenda(s.falas[v.i]); } if (v.i >= s.via.length - 1) { if (d < 9) this.#acaba(v.k); } else v.i++; }
  }
  _chefe(v, s, dt, h, j) {
    const b = v.chefe, f = Math.max(0, b.hp) / v.max; if (longe(h.p, s.p) > 80) return this.#falha(`${s.nome} voltou a adormecer.`); s.falas.forEach((q, i) => { if (f <= q[0] && !v.dito[`f${i}`] && (i || v.t > 0.8)) { v.dito[`f${i}`] = 1; this.#legenda([q[1], q[2]]); if (i) { b.furia = true; j.cena.efe.onda(b.p, 7, [2.6, 0.9, 0.3], 0.8); j.diz('badalada', { p: b.p }); } } }); (s.vagas ?? []).forEach(([q, l], i) => { if (f <= q && f > 0 && !v.dito[`v${i}`]) { v.dito[`v${i}`] = 1; this.#vaga(l, b.p); } }); if (b.hp <= 0) { for (const o of v.b) if (o.hp > 0) j.bestas.fere(o, 9999, b.p, 3); this.#acaba(v.k); }
  }
  /** A calçada pede o nome: mãos que se fecham à tua frente. Ser apanhado, parar ou bater conta como pagar; à terceira recomeça-se. */
  _corre(v, s, dt, h, j) {
    const p = h.p, alvo = v.volta ? PORTA : FUNDO, dir = v.volta ? -1 : 1, vx = (p.x - (v.ox ?? p.x)) / dt, vz = (p.z - (v.oz ?? p.z)) / dt, m = Math.hypot(vx, vz); v.ox = p.x; v.oz = p.z; if (Math.abs(p.x) > 12 || p.z > 100 || p.z < -4) return this.#falha('Saíste da calçada. Volta à porta e corre outra vez.');
    const paga = (t) => { v.paga++; v.para = 0; v.livre = 1.4; h.kx *= 0.2; h.kz *= 0.2; h.folego = Math.max(0, h.folego - 12); j.cena.efe.onda({ ...p }, 3, [0.3, 1.2, 1.3], 0.6); j.diz('salpico', { p, forte: true }); j.diz('estrondo', { p }); if (v.paga >= 3) { this.#falha('A calçada ficou com o teu nome três vezes. Volta à porta e corre outra vez.'); return true; } this.#legenda(['A calçada', t]); };
    v.livre = (v.livre ?? 2.5) - dt; if (v.livre <= 0) { v.para = m < 2.2 ? v.para + dt : 0; if (v.para > 0.9 && paga('Paraste. Deixa o nome.')) return; if (/golpe|forte|habil|esmaga/.test(h.acao ?? '') && paga('Quem bate também paga. Deixa o nome.')) return; }
    if ((v.mao -= dt) <= 0 && Math.abs(alvo - p.z) > 6) { v.mao = sorte(0.5, 0.8); const q = { x: prende(p.x + vx * 0.8 + sorte(-1.4, 1.4), -4, 4), z: prende(p.z + vz * 0.85 + sorte(-1, 1), 6, 82), t: 0.85, r: 1.35 }; q.y = this.#chao(q); v.maos.push(q); j.cena.efe.avisa(q, q.r, q.t, [0.3, 1.5, 1.5]); }
    for (let i = v.maos.length - 1; i >= 0; i--) { const q = v.maos[i]; if ((q.t -= dt) > 0) continue; v.maos.splice(i, 1); for (let n = 0; n < 9; n++) { const a = n * 0.7; j.cena.solta(q.x + Math.cos(a) * q.r * 0.8, q.y + 0.1, q.z + Math.sin(a) * q.r * 0.8, 1, [0.3, 1, 1.1], { f: 0.5, tam: 0.16, sobe: 4.2, g: 9, vida: 0.6 }); } j.cena.campo?.marca?.({ x: q.x, y: q.y, z: q.z }, q.r, 'agua', 3); if (v.livre <= 0 && Math.hypot(p.x - q.x, p.z - q.z) < q.r && p.y - q.y < 0.7 && h.acao !== 'esquiva' && paga(['', 'O nome. Só o primeiro.', 'Deixa o nome e passas.'][v.paga + 1] || 'O nome.')) return; }
    // Lia corre sempre um bocado à frente.
    const L = v.p, lz = prende(p.z + dir * (v.volta ? 3.4 : 6), PORTA, FUNDO + 2); v.v = Math.min(9, Math.abs(lz - L.z) * 3); L.z += Math.sign(lz - L.z) * Math.min(Math.abs(lz - L.z), v.v * dt); L.x += (Math.sin(v.t * 0.9) * 1.6 - L.x) * Math.min(1, dt * 2); L.y = this.#chao(L); v.r = v.v > 0.5 ? (lz > L.z ? 0 : Math.PI) : Math.atan2(p.x - L.x, p.z - L.z);
    if (!v.volta && p.z > FUNDO) { v.volta = true; v.mao = 1; v.livre = 1.6; this.#legenda(['Lia', 'Agora é a volta! Nunca fiz a volta!']); j.cena.efe.onda({ x: 0, y: this.#chao({ x: 0, z: FUNDO }), z: FUNDO }, 12, [1.8, 1.2, 0.5], 1.2); } else if (v.volta && p.z < PORTA + 1.4) { j.cena.efe.onda({ x: 0, y: 0, z: PORTA }, 12, [1.8, 1.2, 0.5], 1.2); this.#acaba(v.k); }
  }

  // ---------- Desenho ----------
  #figura(q) { return (this.gente[q] ??= (() => { const f = new Figura({ sombra: false, ...ELENCO[q.replace(/\d$/, '')]() }); f.no.visible = false; this.j.cena.s.add(f.no); return f; })()); }
  /** Lia, da cor da memória, com a lanterna acesa. */
  #lia(dt, p, r, v, k = 0.7) { const f = ator(this.j, 'lia'), c = this.j.cena; f.no.visible = true; alma(f, k, QUENTE); f.anda(dt, v); f.anima(dt, p, r); this.liaOn = true; this.#lume(p); if (Math.random() < 0.3) c.solta(p.x + sorte(-0.2, 0.2), p.y + 0.6, p.z + sorte(-0.2, 0.2), 1, [2, 1.2, 0.4], { f: 0.2, tam: 0.06, sobe: 0.7, g: -0.2, vida: 1.1 }); }
  #lume(p) { const b = this.brasa; b.x = p.x; b.y = p.y + 0.9; b.z = p.z; this.brilha = true; }
  anima(dt) {
    const j = this.j, P = j.p, v = this.v, h = j.heroi.p, F = P.cron?.feito ?? {}; this.brilha = false; const filme = j.filme?.corre, tinha = this.liaOn; this.liaOn = false;
    if (P.fase !== 'menu' && !filme) {
      if (v?.tipo === 'escolta') { for (const g of v.g) { if (g.q === 'carro') { this.carr ??= carro(j.cena); const c = this.carr; c.g.visible = true; c.g.position.set(g.p.x, g.p.y, g.p.z); c.g.rotation.set(vivo(g) ? 0 : 0.2, g.r, vivo(g) ? Math.sin(v.t * 7) * 0.012 * g.v : 1.1); for (const r of c.rodas) r.rotation.x += (g.v / 0.5) * dt; continue; } const f = (g.f ??= this.#figura(g.q)), viva = vivo(g); f.no.visible = viva || g.k < 4; if (viva || g.k < 4) { alma(f, viva ? (P.cron.i.sal !== undefined && v.k === 'sal' ? 0 : 0.72) : Math.max(0.02, 0.72 * (1 - g.k / 4))); f.anda(dt, viva ? g.v : 0); if (!viva) f.age('morto', Math.min(1, g.k * 1.3)); else if (g.medo && g.v < 0.4) f.age('ferido', 0.3); f.anima(dt, g.p, g.r); } if (viva && g.q === 'tome') this.#lume(g.p); } }
      else if (v?.tipo === 'siga' || v?.tipo === 'corre') this.#lia(dt, v.p, v.tipo === 'siga' && v.v < 0.6 ? Math.atan2(h.x - v.p.x, h.z - v.p.z) : v.r, v.v);
      if (v?.tipo === 'cerco' && this.passoS(v.k)?.carro) { this.carr ??= carro(j.cena); this.carr.g.visible = true; this.carr.g.position.set(v.p.x, v.p.y, v.p.z); this.carr.g.rotation.set(0, 0.6, 0.16); }
      if (P.fase === 'noite' && !F.fim?.match(/volta|lista/) && !naCave(h.x) && Math.hypot(h.x, h.z) < 130) this.#noite(dt, P, F, j); else this.luz.on = false;
    }
    if (tinha && !this.liaOn && !filme) ator(j, 'lia').no.visible = false;
  }
  /** De noite, uma luz pequena corre à frente dos afogados até à porta. Só depois da sexta lembrança se percebe quem é. */
  #noite(dt, P, F, j) {
    const L = this.luz, foge = F.fim === 'sino'; L.t += dt; if (!L.on) { if (L.t < 16) return; if (!j.bestas.vivas.some((b) => !b.casa && b.p.z > 30)) return; Object.assign(L, { on: true, t: 0, x: sorte(-1.5, 1.5), z: foge ? 14 : 80 }); if (!this.avisou) { this.avisou = true; j.vigilia.avisa('Uma luz pequena corre à frente deles.'); } }
    const v = 6.4, d = foge ? 1 : -1; L.z += d * v * dt; const p = { x: L.x + Math.sin(L.z * 0.13) * 1.3, z: L.z }; p.y = this.#chao(p); if (foge ? L.z > 82 : L.z < 9) { L.on = false; L.t = 0; j.cena.solta(p.x, p.y + 0.8, p.z, 14, [2, 1.2, 0.4], { f: 2, tam: 0.08, sobe: 1.6, g: 1, vida: 0.9 }); return; }
    if ((this.C.i.fio ?? -1) >= 6) this.#lia(dt, p, foge ? 0 : Math.PI, v, 0.6); else { this.#lume(p); j.cena.solta(p.x, p.y + 0.85, p.z, 1, [2.6, 1.5, 0.5], { f: 0.1, tam: 0.2, sobe: 0.3, g: 0, vida: 0.4 }); }
  }
}
