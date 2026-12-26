// quest-obras.js — as obras da Portagem: o que se pode erguer, o que custa, de que precisa e a conversa com o mestre de obras.
import { NOMES } from './quest-ermo.js';

export const obrasNovas = () => ({ quartel: 0, estacas: 0, catapulta: 0, azeite: 0, enfermaria: 0, linha: 0 });
/** `niveis` tem um degrau por nível: o que faz, o custo e quanta gente a cidade precisa de ter. */
export const OBRAS = {
  estacas: { nome: 'Estacas na berma', niveis: [{ d: 'Ferem o que sobe do paul junto à porta.', c: { turfa: 8, ferro: 3 }, g: 4 }, { d: 'Chegam ao terceiro fogo e ferem mais.', c: { ferro: 7, ouro: 40 }, g: 8 }, { d: 'Cobrem a calçada quase toda.', c: { ferro: 12, ouro: 110 }, g: 12 }] },
  quartel: { nome: 'Quartel', niveis: [{ d: '2 soldados guardam a porta contigo de noite.', c: { ferro: 6, ouro: 50 }, g: 7 }, { d: '4 soldados, com melhor ferro.', c: { ferro: 12, ouro: 130 }, g: 11 }, { d: '6 soldados e um capitão que parte escudos.', c: { ferro: 18, ouro: 260 }, g: 16 }] },
  enfermaria: { nome: 'Enfermaria', niveis: [{ d: 'Se caíres de noite, levantam-te uma vez. Os soldados feridos voltam logo.', c: { ervas: 5, ouro: 60 }, g: 8 }, { d: 'Cura-te aos poucos sempre que estás dentro da cidade.', c: { ervas: 9, ouro: 140 }, g: 13 }] },
  azeite: { nome: 'Caldeiro de azeite', niveis: [{ d: 'Entorna-lo da muralha e a porta fica a arder.', c: { ferro: 8, turfa: 14 }, g: 9 }, { d: 'Aquece mais depressa e entorna-se sozinho num aperto.', c: { ferro: 14, ouro: 120 }, g: 14 }] },
  catapulta: { nome: 'Catapulta', niveis: [{ d: 'Atira pedra em brasa para onde houver mais bestas. Da muralha dás a ordem.', c: { ferro: 14, ouro: 110 }, g: 10 }, { d: 'Uma segunda, com os planos da Legião. Carregam mais depressa.', c: { ferro: 20, ouro: 240 }, g: 15, feito: ['planos', 'os planos da Legião'] }] },
};
export class Obras {
  constructor(jogo) { this.j = jogo; }
  tem(k) { const P = this.j.p, E = P.ermo; return k === 'ferro' || k === 'ouro' ? E[k] : P[k]; }
  /** O que ainda falta para o nível seguinte: lista de frases, vazia se já se pode erguer. */
  falta(id) { const P = this.j.p, n = OBRAS[id].niveis[P.obras[id]], l = []; if (!n) return l; if (P.gente < n.g) l.push(`${n.g} pessoas`); if (n.feito && !P.cron.feito[n.feito[0]]) l.push(n.feito[1]); for (const k in n.c) if (this.tem(k) < n.c[k]) l.push(`${n.c[k] - this.tem(k)} de ${NOMES[k]}`); return l; }
  custo(n) { return Object.entries(n.c).map(([k, v]) => `${v} de ${NOMES[k]}`).join(', '); }
  ergue(id) { const P = this.j.p, n = OBRAS[id].niveis[P.obras[id]]; if (!n || this.falta(id).length) return false; for (const k in n.c) if (k === 'ferro' || k === 'ouro') P.ermo[k] -= n.c[k]; else P[k] -= n.c[k]; P.obras[id]++; this.j.tropa.forma(); this.j.diz('obra', { id, nome: OBRAS[id].nome, n: P.obras[id], p: this.j.heroi.p }); return true; }
  fala() {
    const nome = 'Mestre Bento, das obras', P = this.j.p, o = []; let altas = 0; for (const id in OBRAS) { const n = OBRAS[id].niveis[P.obras[id]]; altas += P.obras[id]; if (!n) continue; const f = this.falta(id); o.push({ t: `${OBRAS[id].nome}${P.obras[id] ? `, nível ${P.obras[id] + 1}` : ''}`, sub: `${n.d} ${f.length ? `Falta: ${f.join(', ')}.` : `Custa ${this.custo(n)}.`}`, ok: !f.length, f: () => { this.ergue(id); return this.fala(); } }); }
    return { nome, texto: !altas ? 'De noite és só tu. Traz ferro, moedas e gente, e eu faço desta porta um castelo.' : o.length ? 'Está de pé. O que vem a seguir?' : 'Não há mais nada para erguer. Agora dorme quem nunca dormia.', o };
  }
}
