// player-armas.js — a segunda arma: sete famílias que qualquer Sentinela pode trazer às costas e trocar a meio da luta. Cada uma tem o seu ritmo, a sua medida e o seu golpe carregado. A arma de sempre continua a ser a do ofício.
import { longe, prende } from './core.js';
import { CORES } from './entities-magia.js';

const frente = (h, dx, dz, k, y = 1) => ({ x: h.p.x + dx * k, y: h.p.y + y, z: h.p.z + dz * k }), PI = Math.PI;
const roda = (h, r, f) => { let n = 0; for (const b of h.jogo.bestas.vivas) if (longe(b.p, h.p) < r + b.c.raio && Math.abs(b.p.y - h.p.y) < 2.4 && b.est !== 'sobe') { f(b); n++; } return n; };
const enche = (h, n, t) => { const M = h.oficio.max, a = h.brio; h.brio = prende(h.brio + n, 0, M); h.brioT = t; if (h.brio >= M && a < M) h.jogo.diz('marcaLamina', { p: frente(h, Math.sin(h.rumo), Math.cos(h.rumo), 1.4, 1.2), n: 3 }); };
const murcha = (h, t) => { if (h.brio > 0 && h.brioT <= 0) { h.brio--; h.brioT = t; } };
const pelasCostas = (h, b, d) => ((h.p.x - b.p.x) * Math.sin(b.rumo) + (h.p.z - b.p.z) * Math.cos(b.rumo)) / Math.max(0.2, d) < -0.2;
/** Seta: sai da corda, desce um nada e crava-se. `q.fura` atravessa. */
const seta = (h, a, dano, o = {}) => h.jogo.bestas.tiros.atira('virote', frente(h, Math.sin(a), Math.cos(a), 0.8, 1.42), { x: h.p.x + Math.sin(a) * 24, y: o.y ?? h.p.y + 1, z: h.p.z + Math.cos(a) * 24 }, { amigo: true, dano, vel: 34, vida: 1.05, raio: 0.42, cor: h.a.elem ? CORES[h.a.elem] : [1.5, 1.25, 0.8], fio: 3, ...o });

/** `max` é a medida que se vê junto à vida; `golpe`, `bateu`, `forte`, `apara`, `esquiva`, `passo` e `empurra` respondem ao que se faz; `atira` troca a pancada por um tiro; `largo` abre o arco do golpe. */
export const LIVRES = {
  espada: {
    nome: 'Fio corrido', papel: 'Espada', diz: 'Golpes seguidos afiam-se uns aos outros. Aparar a tempo dá dois fios. Com cinco, o golpe carregado solta três cortes cruzados.', cor: '#bcd4e8', max: 5, luz: [1.3, 1.6, 2], ritmo: 0.03,
    passo(h) { murcha(h, 1.2); }, golpe: (h, b, q) => (q.emp ? null : { k: 0.92 + h.brio * 0.04 }), bateu(h, q) { if (!q.fo) enche(h, 1, 3.4); }, apara(h, certo) { if (certo) enche(h, 2, 4.5); },
    forte(h, q) { if (h.brio < 5 || h.carr < 0.6) return; h.brio = 0; const a = Math.atan2(q.dx, q.dz); for (const e of [-0.42, 0, 0.42]) h.jogo.bestas.tiros.atira('corte', frente(h, Math.sin(a + e), Math.cos(a + e), 1), { x: h.p.x + Math.sin(a + e) * 10, y: h.p.y + 1, z: h.p.z + Math.cos(a + e) * 10 }, { amigo: true, fura: true, dano: q.dano * 0.5, vel: 23, vida: 0.6, raio: 1.2, cor: [1, 1.5, 2.2], fio: 4 }); h.jogo.diz('meiaLua', { p: h.p }); },
  },
  montante: {
    nome: 'Embalo', papel: 'Montante', diz: 'Não te param enquanto rodas o ferro. Cada volta dá-lhe mais peso, mesmo que não acerte. Com embalo cheio, o golpe carregado varre tudo em redor.', cor: '#e8d0a0', max: 4, luz: [2, 1.5, 0.8], firme: true, quebra: true, largo: -0.2,
    passo(h) { murcha(h, 0.9); }, golpe: (h, b, q) => (q.emp ? null : { k: 1 + h.brio * 0.09 }), bateu(h, q) { if (!q.fo) enche(h, 1, 2.6); }, longe(h) { enche(h, 1, 2.2); },
    forte(h, q) { if (h.brio < 4 || h.carr < 0.6) return; h.brio = 0; const j = h.jogo; roda(h, 4.6, (b) => { if (!q.l.includes(b)) j.bestas.fere(b, q.dano * 0.8, h.p, 11, 'pesado', false); }); j.cena.efe.onda({ x: h.p.x, y: h.p.y + 0.1, z: h.p.z }, 4.6, [2, 1.5, 0.8], 0.45); j.diz('forjaRebenta', { p: { ...h.p }, r: 3.4 }); },
  },
  machado: {
    nome: 'Racha', papel: 'Machado', diz: 'Cada machadada abre a mesma fenda: até cinco, cada uma a doer mais. O golpe carregado atira o machado, que corta à ida e à volta.', cor: '#d89a6a', max: 5, luz: [1.8, 0.9, 0.45], quebra: true,
    golpe(h, b, q) { if (q.emp) return null; b.racha = Math.min(5, (b.racha ?? 0) + 1); b.rachaT = 7; h.brio = b.racha; h.brioT = 5; return { k: 0.82 + b.racha * 0.08 }; },
    passo(h, dt) { murcha(h, 0.8); for (const b of h.jogo.bestas.vivas) if (b.racha && (b.rachaT -= dt) <= 0) b.racha = 0; const v = h.machadoV; if (!v || (v.t -= dt) > 0) return; h.machadoV = null; const dx = h.p.x - v.x, dz = h.p.z - v.z, d = Math.hypot(dx, dz) || 1; const t = h.jogo.bestas.tiros.atira('corte', { x: v.x, y: v.y, z: v.z }, { x: h.p.x, y: h.p.y + 1.1, z: h.p.z }, { amigo: true, fura: true, dano: v.dano, vel: 24, vida: prende(d / 24, 0.12, 0.7), raio: 1.1, cor: [1.9, 1, 0.5], fio: 4 }); void t; },
    forte(h, q) { if (h.sela || h.carr < 0.35) return; const L = 9 + h.carr * 5; h.semArma = 1; h.jogo.bestas.tiros.atira('corte', frente(h, q.dx, q.dz, 0.9, 1.2), { x: h.p.x + q.dx * L, y: h.p.y + 1, z: h.p.z + q.dz * L }, { amigo: true, fura: true, dano: q.dano * 0.6, vel: 24, vida: L / 24, raio: 1.1, cor: [1.9, 1, 0.5], fio: 4 }); h.machadoV = { t: L / 24 + 0.05, x: h.p.x + q.dx * L, y: h.p.y + 1.1, z: h.p.z + q.dz * L, dano: q.dano * 0.6 }; h.jogo.diz('meiaLua', { p: h.p }); },
  },
  foice: {
    nome: 'Ceifa', papel: 'Foice', diz: 'O arco apanha tudo à tua volta. Cada besta que cai guarda-se na lâmina e fecha-te feridas. O golpe carregado puxa-as todas para ti e gasta o que guardaste.', cor: '#b8a0e0', max: 6, luz: [1.1, 0.7, 2], largo: -0.55,
    golpe: (h, b, q) => (q.emp ? null : { k: b.hp < b.c.hp * 0.35 ? 1.4 : 1 }), bateu(h, q) { const n = q.l.filter((b) => b.hp <= 0).length; if (!n) return; enche(h, n, 12); h.hp = Math.min(h.max, h.hp + h.max * 0.035 * n); }, passo(h) { murcha(h, 4); },
    forte(h, q) { if (h.carr < 0.5) return; const j = h.jogo, n = h.brio; h.brio = 0; roda(h, 7.5, (b) => { const d = Math.max(0.3, longe(b.p, h.p)), k = Math.min(1, b.c.recuo || 0.25) * Math.max(0, d - 1.6) * 6.4; b.kx += ((h.p.x - b.p.x) / d) * k; b.kz += ((h.p.z - b.p.z) / d) * k; if (!q.l.includes(b)) j.bestas.fere(b, q.dano * (0.3 + n * 0.09), b.p, 0, 'pesado', false); }); j.cena.efe.onda({ x: h.p.x, y: h.p.y + 0.12, z: h.p.z }, 7, [1.1, 0.7, 2.1], 0.55); j.diz('meiaLua', { p: h.p }); },
  },
  adagas: {
    nome: 'Duas mãos', papel: 'Adagas', diz: 'As mais rápidas. Esquivas-te duas vezes, abres veias e, pelas costas, todo o golpe é certeiro. O golpe carregado passa através das bestas.', cor: '#e08a8a', max: 4, luz: [1.9, 0.4, 0.4], dupla: true, ritmo: 0.06, livre: 0.4,
    passo(h, dt) { murcha(h, 1.4); if (!(h.passaT > 0)) return; h.passaT -= dt; for (const b of h.jogo.bestas.vivas) if (!h.passaL.has(b) && longe(b.p, h.p) < 1.5 + b.c.raio && Math.abs(b.p.y - h.p.y) < 2) { h.passaL.add(b); h.jogo.bestas.fere(b, h.passaD, h.p, 2, 'pesado', true); h.jogo.diz('punhalada', { p: b.p, b }); } },
    golpe(h, b, q) { if (q.emp) return null; if (b.hp > 0 && h.brio >= 2) h.jogo.bestas.pega(b, 'sangue', 0.05 + h.brio * 0.03); return pelasCostas(h, b, q.d) ? { k: 1.35, certo: true } : { k: 1 }; }, bateu(h, q) { if (!q.fo) enche(h, 1, 2.4); }, esquiva(h, dobra) { h.jogo.diz('vultoSai', { p: { ...h.p }, dobra, r: h.rumo }); },
    forte(h, q) { if (h.sela || h.carr < 0.35) return; h.passaT = 0.34; h.passaL = new Set(q.l); h.passaD = q.dano * (0.7 + h.brio * 0.1); h.brio = 0; h.kx += q.dx * (17 + h.carr * 7); h.kz += q.dz * (17 + h.carr * 7); h.imune = Math.max(h.imune, 0.36); h.jogo.diz('vultoSai', { p: { ...h.p }, dobra: true, r: h.rumo }); },
  },
  arco: {
    nome: 'Pontaria', papel: 'Arco', diz: 'Luta de longe. Parado, a pontaria enche e a seta dói mais. O terceiro tiro sai em leque, o carregado atravessa tudo e o empurrão dá-te um salto para trás.', cor: '#d8c080', max: 3, luz: [1.7, 1.4, 0.8], mira: 26,
    passo(h, dt) { if (h.sela || (h.v > 0.4 && !h.acao) || h.acao === 'esquiva') { h.miraT = 0; murcha(h, 0.8); return; } h.miraT = (h.miraT ?? 0) + dt; if (h.miraT > 0.55 && h.brio < 3) { h.miraT = 0; enche(h, 1, 2); } },
    atira(h, q) { const m = h.alvo ?? h.presa, y = m?.hp > 0 ? m.p.y + m.c.h * 0.55 : undefined, a = m?.hp > 0 && longe(m.p, h.p) < 34 ? Math.atan2(m.p.x - h.p.x, m.p.z - h.p.z) : Math.atan2(q.dx, q.dz), d = m ? longe(m.p, h.p) : 24, alto = y === undefined ? undefined : h.p.y + 1.42 + ((y - h.p.y - 1.42) * 24) / Math.max(2, d), k = 1 + h.brio * 0.14; h.brio = Math.max(0, h.brio - 1); h.brioT = 2; if (q.fo) seta(h, a, q.dano * 0.95 * k, { y: alto, fura: true, vel: 46, raio: 0.6, fio: 6, cor: [2.2, 1.7, 0.8] }); else for (const e of h.serie === 2 && !h.picado ? [-0.13, 0, 0.13] : [0]) seta(h, a + e, q.dano * (h.serie === 2 ? 0.42 : 0.92) * k, { y: alto, persegue: m, guia: 1.6 }); h.jogo.diz('setaSai', { p: h.p, fo: q.fo }); },
    empurra(h, dx, dz) { h.kx -= dx * 12; h.kz -= dz * 12; h.imune = Math.max(h.imune, 0.2); },
  },
  vara: {
    nome: 'Eco do lume', papel: 'Cetro', diz: 'Ferro de quem reza e de quem ensina. Atira estilhaços de luz, dá força aos feitiços e cada pancada encurta-lhes a recarga. Cheio, o golpe carregado abre uma estrela.', cor: '#9fd0ff', max: 4, luz: [0.8, 1.4, 2.4], mira: 16,
    passo(h) { murcha(h, 3); }, ecoa(h) { for (const f in h.jogo.feiticos.volta) h.jogo.feiticos.volta[f] = Math.max(0, h.jogo.feiticos.volta[f] - 0.6); enche(h, 1, 7); }, bateu(h) { this.ecoa(h); },
    longe(h, q) { const j = h.jogo, a = Math.atan2(q.dx, q.dz); let m = null, n = 17; for (const b of j.bestas.vivas) { const x = b.p.x - h.p.x, z = b.p.z - h.p.z, d = Math.hypot(x, z); if (d < n && b.est !== 'sobe' && (x * q.dx + z * q.dz) / Math.max(d, 0.1) > 0.72) { n = d; m = b; } } for (const e of h.serie === 2 ? [-0.16, 0.16] : [0]) j.bestas.tiros.atira('orbe', frente(h, Math.sin(a + e), Math.cos(a + e), 1, 1.35), { x: h.p.x + Math.sin(a + e) * 10, y: m ? m.p.y + 1.1 : h.p.y + 1.1, z: h.p.z + Math.cos(a + e) * 10 }, { amigo: true, dano: q.dano * (h.serie === 2 ? 0.36 : 0.55) * (1 + h.a.magia), vel: 19, vida: 0.9, guia: 5, persegue: m, cor: [0.8, 1.5, 2.6], fio: 2 }); if (m) this.ecoa(h); j.diz('fogoSai', { p: frente(h, q.dx, q.dz, 1, 1.3) }); },
    forte(h, q) { if (h.brio < 4 || h.carr < 0.6) return; h.brio = 0; for (let i = 0; i < 8; i++) { const a = h.rumo + (i * PI) / 4; h.jogo.bestas.tiros.atira('orbe', frente(h, Math.sin(a), Math.cos(a), 0.9, 1.3), { x: h.p.x + Math.sin(a) * 9, y: h.p.y + 1.1, z: h.p.z + Math.cos(a) * 9 }, { amigo: true, dano: q.dano * 0.4 * (1 + h.a.magia), vel: 14, vida: 0.9, guia: 4, cor: [0.8, 1.5, 2.6], fio: 2 }); } h.jogo.diz('lumesSoltos', { p: h.p, n: 4 }); },
  },
};
export const FAMILIAS = Object.keys(LIVRES);
/** O que cada Sentinela traz às costas quando ainda não achou melhor. */
export const PRIMEIRA = { brites: ['espada', 'Espada da guarda'], fernao: ['machado', 'Machado de rachar'], mecia: ['arco', 'Arco de caça'], gaspar: ['foice', 'Foice do mosteiro'] };
