// quest-terras.js — as terras fechadas: o que cada uma pede para abrir, o véu que a tapa e a conta que se faz a cada instante.
import { FECHAVEIS, LUGAR, LUGARES, REGIOES, zona, naCave } from './core-mapa.js';

const nivel = (n) => ({ t: `nível ${n}`, ok: (P) => P.rpg.nivel >= n });
const sinos = (n) => ({ t: n > 1 ? `${n} sinos na Sé` : 'um sino na Sé', ok: (P) => P.ermo.sinos.length >= n });
const fogueira = (id) => ({ t: `fogueira acesa: ${LUGAR[id].nome}`, ok: (P) => !!P.ermo.acesos[id] });
const dito = (t, k) => ({ t, ok: (P) => !!P.cron?.feito?.[k] });
/** `pede` tem de se cumprir por inteiro; `porque` é a razão que a gente da terra dá para o véu. */
export const TERRAS = {
  lumes: { pede: [nivel(3)], porque: 'O pó dos cogumelos cega quem ainda não sabe respirar devagar.' },
  reis: { pede: [nivel(4), sinos(1)], porque: 'Os reis só deixam passar quem traz notícia de um sino.' },
  roxo: { pede: [nivel(4), fogueira('mina')], porque: 'A bruma roxa abre com o fumo da Mina da Fome.' },
  brasa: { pede: [nivel(5)], porque: 'O chão queima quem lá entra antes do tempo.' },
  papoila: { pede: [nivel(6), fogueira('reis')], porque: 'A Legião só reconhece quem velou os reis.' },
  neve: { pede: [nivel(6), sinos(2)], porque: 'O vento da serra só cala com dois sinos a tocar.' },
  azul: { pede: [nivel(7), dito('a carta do mago, com o deão', 'carta')], porque: 'A floresta esquece os caminhos a quem não foi chamado.' },
  lua: { pede: [nivel(8), fogueira('corvos')], porque: 'A lua só desce a quem a esperou no Passo dos Corvos.' },
  outono: { pede: [nivel(9), dito('uma das histórias: a princesa ou o mago', 'grande')], porque: 'O Carvalho-Rei só ouve quem já mudou a sorte de alguém.' },
};

export class Terras {
  constructor(jogo) { this.j = jogo; this.t = 0; this.calaT = 0; jogo.cena.sol.veda = (x, z, ax, az) => this.#veda(x, z, ax, az); }
  get A() { return this.j.p.ermo.abertas; }
  aberta(q) { return !q || !!this.A[q]; }
  /** Pode-se ir a este lugar? */
  chega(l) { return this.aberta(zona(l.x, l.z)); }
  falta(q) { return TERRAS[q].pede.filter((r) => !r.ok(this.j.p)).map((r) => r.t); }
  /** O véu só segura quem vem de fora: quem já lá está dentro anda à vontade. */
  #veda(x, z, ax, az) {
    const q = zona(x, z); if (!q || this.j.p.fase === 'menu' || this.A?.[q] || zona(ax, az) === q) return false; const h = this.j.heroi.p;
    if (this.calaT <= 0 && Math.hypot(ax - h.x, az - h.z) < 1.2) { this.calaT = 5; this.j.diz('fechada', { q, p: { x: (x + ax) / 2, y: h.y, z: (z + az) / 2 } }); this.j.vigilia.avisa(`${REGIOES[q]}. Falta: ${this.falta(q).join('; ')}.`); } return true;
  }
  /** Ao carregar uma partida: as antigas não sabiam de véus, por isso fica aberto onde já se pisou. */
  retoma() { const E = this.j.p.ermo; if (!E.abertas) { E.abertas = {}; for (const l of LUGARES) { const q = zona(l.x, l.z); if (q && (E.acesos[l.id] || E.vistos[l.id])) E.abertas[q] = 1; } } this.j.cena.veus.acerta(E.abertas, true); this.t = 0.5; }
  passo(dt) {
    this.calaT -= dt; if ((this.t -= dt) > 0 || naCave(this.j.heroi.p.x)) return; this.t = 0.7; const A = this.A;
    for (const q of FECHAVEIS) if (!A[q] && !this.falta(q).length) { A[q] = 1; this.j.cena.veus.acerta(A); this.j.diz('terraAbre', { q, nome: REGIOES[q] }); this.t = 4; break; }
  }
}
