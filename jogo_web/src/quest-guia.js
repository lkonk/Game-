// quest-guia.js — o guia do primeiro dia: aprende-se a mexer no terreiro, com o estafermo. O relógio espera e pode saltar-se quando se quiser.
import * as T from 'three';
import { semente } from './core-mapa.js';
import { Obra } from './world-oficina.js';

/** O boneco de treino: gira quando leva. Fica no terreiro para sempre. */
export const ESTAFERMO = { x: 6.4, z: -47.5 };
const ESPERA = 210;
/** `meta` é quanto falta fazer; `conta` diz o que cada sinal soma; `b` é o botão do ecrã que se acende. */
const PASSOS = [
  { k: 'anda', d: 'Puxa o lado esquerdo do ecrã para andares.', t: 'Anda com W, A, S e D.', meta: 6 },
  { k: 'olha', d: 'Arrasta o lado direito para olhares à volta.', t: 'Mexe o rato para olhares à volta.', meta: 2.4 },
  { k: 'salta', d: 'Corre e salta duas vezes.', t: 'Corre com Shift e salta duas vezes com Espaço.', meta: 2, b: ['#e1', '#d6'] },
  { k: 'bate', d: 'Bate três vezes no estafermo.', t: 'Bate três vezes no estafermo com o botão esquerdo.', meta: 3, b: ['#d1'], la: 1 },
  { k: 'forte', d: 'Mantém Golpe carregado e larga: bate muito mais.', t: 'Mantém o botão esquerdo e larga: bate muito mais.', meta: 1, b: ['#d1'], la: 1 },
  { k: 'defende', d: 'Mantém Defender. No último instante, apara o golpe.', t: 'Mantém o botão direito para defender. No último instante, apara o golpe.', meta: 1.2, b: ['#d8'] },
  { k: 'esquiva', d: 'Usa a Esquiva enquanto andas.', t: 'Carrega em Q enquanto andas para te esquivares.', meta: 1, b: ['#d2'] },
  { k: 'mochila', d: 'Abre a mochila e vê o que trazes vestido.', t: 'Abre a mochila com I e vê o que trazes vestido.', meta: 1, b: ['#bi'] },
  { k: 'cavalo', d: 'Chama o cavalo e monta.', t: 'Assobia com H e monta com E.', meta: 1, b: ['#d4'] },
  { k: 'mapa', d: 'Abre o mapa. Toca no chão para deixares uma marca.', t: 'Abre o mapa com M. Clica no chão para deixares uma marca.', meta: 1, b: ['#bm'] },
];

/** As mesmas lições para quem joga com comando; `g` dá o símbolo do botão. */
const CMD = { anda: () => 'Anda com o analógico esquerdo.', olha: () => 'Mexe o analógico direito para olhares à volta.', salta: (g) => `Corre com ${g('correr')} e salta duas vezes com ${g('saltar')}.`, bate: (g) => `Bate três vezes no estafermo com ${g('golpe')}.`, forte: (g) => `Mantém ${g('golpe')} e larga: bate muito mais.`, defende: (g) => `Mantém ${g('defender')} para defender. No último instante, apara o golpe.`, esquiva: (g) => `Carrega em ${g('esquivar')} enquanto andas para te esquivares.`, mochila: (g) => `Abre a mochila com ${g('mochila')} e vê o que trazes vestido.`, cavalo: (g) => `Chama o cavalo com ${g('cavalo')} e monta com ${g('usar')}.`, mapa: (g) => `Abre o mapa com ${g('mapa')}.` };

export class Guia {
  constructor(jogo) {
    this.j = jogo; this.liga = true; this.giro = 0; this.vg = 0; this.bate = 0; const C = jogo.cena, { x, z } = ESTAFERMO, y = (this.y = C.sol.alt(x, z)), r = semente(41), pe = new Obra(r); pe.em(x, y, z); pe.tubo(0.09, 0.12, 1.5, 0, 0.75, 0, 0x5c442c, 4, 8); for (const a of [0, 1]) pe.bloco(1.3, 0.12, 0.14, 0, 0.06, 0, 0x4d3826, 4, 0, a * 1.57); pe.fim(C); C.sol.por(x - 0.24, x + 0.24, y, y + 2, z - 0.24, z + 0.24, { cam: false });
    const o = new Obra(r); o.tubo(0.2, 0.25, 0.8, 0, 0, 0, 0x9a7f52, 0, 10); o.forma(new T.SphereGeometry(0.19, 10, 8).translate(0, 0.62, 0), 0xa88b5a); o.bloco(1.7, 0.1, 0.1, 0, 0.28, 0, 0x5c442c, 4); o.forma(new T.CylinderGeometry(0.36, 0.36, 0.06, 14).rotateX(Math.PI / 2).translate(0.82, 0.16, 0.08), 0x7a2f24, 4); o.forma(new T.SphereGeometry(0.08, 8, 6).translate(0.82, 0.16, 0.13), 0xa88a45, 11); o.forma(new T.SphereGeometry(0.15, 8, 7).scale(1, 1.3, 1).translate(-0.82, -0.12, 0), 0x6e5636); o.bloco(0.03, 0.36, 0.03, -0.82, 0.16, 0, 0x8a7a58); for (const s of [-0.18, 0.12]) o.forma(new T.TorusGeometry(0.235, 0.022, 5, 14).rotateX(Math.PI / 2).translate(0, s, 0), 0x4d3826);
    this.m = o.fim(C); this.m.matrixAutoUpdate = true; this.m.position.set(x, y + 1.55, z);
  }
  get G() { return this.j.p.guia; }
  get passoAtual() { return this.G ? PASSOS[this.G.i] : null; }
  /** Enquanto se aprende, o dia não anda; mas não espera para sempre. */
  get espera() { return !!this.G && this.G.t < ESPERA; }
  comeca() { this.j.p.guia = { i: 0, v: 0, t: 0 }; this.o = null; }
  salta() { if (!this.G) return; this.j.p.guia = null; this.j.diz('guia', { fim: true }); this.j.vigilia.avisa('O deão espera-te à porta da Sé.'); }
  #soma(n) {
    const G = this.G, p = PASSOS[G.i]; G.v += n; if (G.v < p.meta) return this.j.diz('guia', { n: G.v }); G.i++; G.v = 0; this.j.diz('guia', { certo: true }); if (G.i < PASSOS.length) return;
    this.j.p.guia = null; this.j.diz('guia', { fim: true }); this.j.ermo.ganha({ ouro: 15, ervas: 1 }); this.j.saque.xp(30); this.j.vigilia.avisa('Estás pronto. O deão espera-te à porta da Sé.');
  }
  /** Sinais do jogo que contam para o passo em que se está. */
  ouve(n, d) {
    if (n === 'corte' || n === 'corteForte') { this.bate = n === 'corte' ? 0.16 : 0.3; this.forca = n === 'corte' ? 1 : 2; return; } const p = this.passoAtual; if (!p) return; const S = { salto: 'salta', esquivou: 'esquiva', esquiva: 'esquiva', monta: 'cavalo', mochila: 'mochila', mapa: 'mapa' }[n]; if (S === p.k) this.#soma(1);
  }
  passo(dt) {
    const j = this.j, h = j.heroi, G = this.G; if (this.bate > 0 && (this.bate -= dt) <= 0) { const dx = ESTAFERMO.x - h.p.x, dz = ESTAFERMO.z - h.p.z, d = Math.hypot(dx, dz); if (d < 2.9 && Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - h.rumo), Math.cos(Math.atan2(dx, dz) - h.rumo))) < 1.2) { this.vg += (Math.sin(h.rumo) * dz - Math.cos(h.rumo) * dx > 0 ? 1 : -1) * 7 * this.forca; j.diz('madeira', { p: { x: ESTAFERMO.x, y: this.y + 1.5, z: ESTAFERMO.z }, k: this.forca }); const p = this.passoAtual; if (p && (p.k === 'bate' || (p.k === 'forte' && this.forca > 1))) this.#soma(1); } }
    this.giro += this.vg * dt; this.vg *= Math.exp(-dt * 1.5); if (!G) return; G.t += dt; const p = PASSOS[G.i], o = this.o ?? { x: h.p.x, z: h.p.z, y: j.camara.yaw }; if (p.k === 'anda') { const d = Math.hypot(h.p.x - o.x, h.p.z - o.z); if (d < 1) this.#soma(d); } else if (p.k === 'olha') { const a = Math.abs(Math.atan2(Math.sin(j.camara.yaw - o.y), Math.cos(j.camara.yaw - o.y))); if (a < 0.6) this.#soma(a); } else if (p.k === 'defende' && h.defende) this.#soma(dt); this.o = { x: h.p.x, z: h.p.z, y: j.camara.yaw };
    if (j.p.fase !== 'dia' || h.p.z > 6) { j.p.guia = null; j.diz('guia', { fim: true }); }
  }
  rumo() { const p = this.passoAtual; return p?.la ? { t: 'O estafermo do terreiro', ...ESTAFERMO } : null; }
  /** O que o ecrã mostra: texto, avanço e botões a acender. */
  mostra(toque, cmd) { const p = this.passoAtual; return p && { t: toque ? p.d : cmd ? CMD[p.k]((a) => cmd.glifo(a)) : p.t, i: this.G.i + 1, n: PASSOS.length, v: this.G.v / p.meta, b: toque ? p.b ?? [] : [] }; }
  anima(dt) { this.m.rotation.y = this.giro; this.m.rotation.z = Math.sin(this.giro * 2) * Math.min(0.12, Math.abs(this.vg) * 0.012); }
}
