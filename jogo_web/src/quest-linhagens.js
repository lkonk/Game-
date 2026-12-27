// quest-linhagens.js — as seis linhagens do ferro: cada uma muda a forma da arma, o que ela faz ao bater e o atributo que a alimenta. É daqui que nascem as builds.
import { longe } from './core.js';

const frente = (h, dx, dz, k, y = 1) => ({ x: h.p.x + dx * k, y: h.p.y + y, z: h.p.z + dz * k });
/** Quanto cada ponto do atributo vale no dano, pela letra que se mostra. */
export const LETRA = { S: 0.2, A: 0.16, B: 0.11, C: 0.07 };
/**
 * `escala`: atributo e letra. `faz` mexe nos atributos de quem a traz. `golpe` devolve um multiplicador para aquela besta;
 * `bateu` corre uma vez por pancada que acerta, `terceiro` no remate, `forte` no carregado, `troco` no contra-golpe.
 */
export const LINHAGENS = {
  farpa: {
    nome: 'Farpada', cor: '#e0524a', luz: [1.9, 0.18, 0.14], escala: [['destreza', 'A'], ['forca', 'C']], diz: 'Dentes que rasgam. Cada pancada enche a medida de sangue; cheia, a besta tem uma hemorragia e perde parte da vida toda.',
    faz(a) { a.sangue += 0.3; a.dano -= 0.08; }, golpe: (h, b, q) => (q.fo && b.veia > 0 ? 1.4 : 1),
  },
  colosso: {
    nome: 'Colossal', cor: '#d8b27a', luz: [1.7, 1.1, 0.5], escala: [['forca', 'S']], diz: 'Pesada e lenta. Não te interrompem enquanto bates, verga as bestas depressa e o terceiro golpe abre o chão.',
    faz(a) { a.golpe *= 1.28; a.custo *= 1.25; a.dano += 0.72; a.recuo += 0.5; a.alcance += 0.2; a.firme = true; a.verga += 0.7; },
    terceiro(h, q) { const j = h.jogo, c = frente(h, q.dx, q.dz, 2, 0); c.y = j.cena.sol.chao({ ...c, y: c.y + 0.8 }); j.diz('forteBate', { p: c, k: 0.8, n: q.n }); for (const b of j.bestas.vivas) if (!q.l.includes(b) && longe(b.p, c) < 3.4 + b.c.raio && Math.abs(b.p.y - c.y) < 2) j.bestas.fere(b, q.dano * 0.45, c, 9, 'pesado'); },
  },
  vendaval: {
    nome: 'do Vendaval', cor: '#a8e6e0', luz: [0.8, 1.7, 1.6], escala: [['destreza', 'A'], ['forca', 'C']], diz: 'Leve como cana. O terceiro golpe solta uma lâmina de vento, e bater logo depois de esquivar sai como um corte corrido.',
    faz(a) { a.golpe *= 0.87; a.custo *= 0.85; a.dano -= 0.14; a.critico += 0.04; }, golpe: (h) => (h.rasante ? 1.5 : 1),
    terceiro(h, q) { const j = h.jogo, a = Math.atan2(q.dx, q.dz); j.bestas.tiros.atira('corte', frente(h, q.dx, q.dz, 1.1), { x: h.p.x + Math.sin(a) * 12, y: h.p.y + 1, z: h.p.z + Math.cos(a) * 12 }, { amigo: true, fura: true, dano: q.dano * 0.55, vel: 22, vida: 0.7, raio: 1.3, cor: [0.7, 1.7, 1.6], fio: 4 }); j.diz('meiaLua', { p: h.p }); },
  },
  eco: {
    nome: 'do Eco', cor: '#9fb4ff', luz: [0.8, 1.05, 2.6], escala: [['fe', 'S']], diz: 'Cristal que guarda palavras. Cada pancada deixa um eco na besta, até três; o feitiço ou a arte seguinte rebenta-os todos.',
    faz(a) { a.magia += 0.15; a.dano -= 0.1; }, golpe(h, b, q) { if (q.emp) return 1; b.eco = Math.min(3, (b.eco ?? 0) + 1); b.ecoT = 8; return 1; },
  },
  baluarte: {
    nome: 'do Baluarte', cor: '#e8d8a0', luz: [2, 1.6, 0.8], escala: [['vigor', 'A'], ['forca', 'C']], diz: 'Feita para aguentar. Defender custa menos, há mais tempo para aparar e o contra-golpe bate muito mais forte e fecha feridas.',
    faz(a) { a.bloqueio += 0.3; a.apara *= 1.35; a.defesa += 0.05; a.troco += 0.7; }, troco(h, q) { if (q.n) h.hp = Math.min(h.max, h.hp + h.max * 0.06); },
  },
  sede: {
    nome: 'da Sede', cor: '#c98aff', luz: [1.5, 0.5, 2.1], escala: [['fe', 'B'], ['destreza', 'B']], diz: 'Osso que bebe. Cada pancada devolve-te vida; o golpe carregado custa-te sangue e bate com o dobro da fome. Quanto menos vida, mais forte.',
    faz(a) { a.bebe += 1.1; }, golpe: (h, b, q) => (1 + 0.35 * Math.max(0, 1 - h.hp / h.max / 0.6)) * (q.fo ? 1.5 : 1), forte(h) { h.hp = Math.max(1, h.hp - h.max * 0.05); h.jogo.diz('padece', { p: h.p, e: 'sangue' }); },
  },
};
export const ORDEM_LINHAGENS = Object.keys(LINHAGENS);
const PT = { forca: 'Força', destreza: 'Destreza', vigor: 'Vigor', fe: 'Fé' };
export const escalaDe = (l) => LINHAGENS[l].escala.map(([k, x]) => `${PT[k]} ${x}`).join(', ');
/** Ferro e moedas para reforjar a arma que se traz numa linhagem já conhecida. */
export const CUSTO_LINHAGEM = [5, 40];
/** Sem linhagem, a força é que manda, como sempre foi. */
export function escala(R, i) { const L = LINHAGENS[i?.l]; if (!L) return (R.forca ?? 0) * 0.15 + (R.destreza ?? 0) * 0.05; let d = (R.forca ?? 0) * 0.05; for (const [k, x] of L.escala) d += (R[k] ?? 0) * LETRA[x] * (k === 'vigor' ? 0.8 : 1); return d; }
