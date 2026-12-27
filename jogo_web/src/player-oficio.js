// player-oficio.js — o que distingue cada Sentinela e cada arma: a mecânica própria de quem luta e o rasto, o som e o remate de cada ferro.
import { longe, prende, sorte } from './core.js';
import { CORES } from './entities-magia.js';
import { LIVRES } from './player-armas.js';

const OURO = [2.4, 1.6, 0.5], FORJA = [3, 1.05, 0.2], PAUL = [0.5, 1.7, 0.75], LUME = [2.6, 1.5, 0.5], PO = [0.42, 0.37, 0.29], LASCA = [0.5, 0.36, 0.2];
const frente = (h, dx, dz, k, y = 1) => ({ x: h.p.x + dx * k, y: h.p.y + y, z: h.p.z + dz * k });
const perto = (h, r, f) => { let n = 0; for (const b of h.jogo.bestas.vivas) if (longe(b.p, h.p) < r + b.c.raio && Math.abs(b.p.y - h.p.y) < 2.4 && b.est !== 'sobe') { f(b); n++; } return n; };

/**
 * Mecânica de cada Sentinela. `h.brio` é a medida que se enche a lutar.
 * `golpe` devolve quanto vale o golpe naquela besta e se é certeiro; os outros reagem ao que a Sentinela faz.
 */
export const OFICIOS = {
  /** Brites luta à distância certa: acertar com a ponta marca a lâmina; com três marcas o golpe carregado solta uma meia-lua. */
  brites: {
    nome: 'Três marcas', diz: 'Luta à distância. Acertar com a ponta dói mais e marca a lâmina; com três marcas, o golpe carregado solta uma meia-lua. Aparar a tempo devolve uma estocada.', cor: '#f0c860', max: 3, luz: OURO,
    passo(h, dt) { if (h.brio > 0 && h.brioT <= 0) { h.brio--; h.brioT = 3; } },
    golpe(h, b, q) { if (q.emp || q.d < q.al * 0.56) return null; q.ponta = true; return { k: 1.35 }; },
    /** Contra-ponta: aparar a tempo devolve logo uma estocada em linha e deixa uma marca. */
    apara(h, certo) {
      if (!certo) return; const j = h.jogo, dx = Math.sin(h.rumo), dz = Math.cos(h.rumo), a = frente(h, dx, dz, 0.7, 1.15); j.cena.efe.risca(a, frente(h, dx, dz, 5, 1.05), [2.4, 1.6, 0.5], 0.1, 0.26);
      for (const b of j.bestas.vivas) { const x = b.p.x - h.p.x, z = b.p.z - h.p.z, l = x * dx + z * dz; if (l > 0 && l < 5 && Math.abs(x * dz - z * dx) < 0.6 + b.c.raio && Math.abs(b.p.y - h.p.y) < 2) j.bestas.fere(b, (1 + h.a.dano) * 1.1, h.p, 6, 'pesado'); }
      h.brioT = 9; if (h.brio < 3) { h.brio++; j.diz('marcaLamina', { p: frente(h, dx, dz, 2.4, 1.2), n: h.brio }); }
    },
    bateu(h, q) { if (!q.ponta || h.sela) return; h.brioT = 9; if (h.brio < 3 && !q.fo) { h.brio++; h.jogo.diz('marcaLamina', { p: frente(h, q.dx, q.dz, 2.4, 1.2), n: h.brio }); } },
    forte(h, q) { if (h.brio < 3 || h.carr < 0.6) return; h.brio = 0; const a = Math.atan2(q.dx, q.dz); for (const e of h.a.onda ? [-0.3, 0, 0.3] : [0]) h.jogo.bestas.tiros.atira('corte', frente(h, q.dx, q.dz, 1.2), { x: h.p.x + Math.sin(a + e) * 12, y: h.p.y + 1, z: h.p.z + Math.cos(a + e) * 12 }, { amigo: true, fura: true, dano: q.dano * 0.85, vel: 19, vida: 0.95, raio: 1.5, cor: OURO, fio: 4 }); h.jogo.diz('meiaLua', { p: h.p }); },
  },
  /** Fernão aquece o ferro a bater: em brasa pega fogo; ao rubro, o golpe carregado abre o chão. */
  fernao: {
    nome: 'Ferro em brasa', diz: 'Não se deixa interromper enquanto bate, e em vez de rolar avança com o ombro. Cada pancada aquece o martelo: em brasa queima, ao rubro o golpe carregado rebenta o chão.', cor: '#ff8a3c', max: 1, luz: FORJA, firme: true, quebra: true, livre: 0.24,
    esquiva(h) { h.embate = new Set(); h.jogo.diz('impulso', { p: h.p }); },
    passo(h, dt) { if (h.acao === 'esquiva' && h.embate) { const dx = Math.sin(h.rumo), dz = Math.cos(h.rumo); for (const b of h.jogo.bestas.vivas) if (!h.embate.has(b) && longe(b.p, h.p) < 1.25 + b.c.raio && Math.abs(b.p.y - h.p.y) < 1.8) { h.embate.add(b); h.jogo.bestas.fere(b, (1 + h.a.dano) * 0.45, { x: b.p.x - dx, z: b.p.z - dz }, 13, 'empurrao'); h.jogo.pausaDeImpacto = 0.05; h.brio = Math.min(1, h.brio + 0.1); h.brioT = 3.2; } } else h.embate = null; if (h.brioT <= 0) h.brio = Math.max(0, h.brio - dt * (h.molhado ? 0.5 : 0.07)); if (h.molhado && h.brio > 0.3 && Math.random() < dt * 14) h.jogo.cena.solta(h.p.x, h.p.y + 0.8, h.p.z, 1, [0.7, 0.75, 0.8], { f: 0.6, tam: 0.7, forma: 2, sobe: 2, g: -0.6, a: 0.4, vida: 1 }); },
    golpe(h, b, q) { return q.emp ? null : { k: 1 + h.brio * 0.25, fogo: h.brio > 0.5 ? 0.24 + h.brio * 0.3 : 0 }; },
    bateu(h, q) { const era = h.brio; h.brio = Math.min(1, h.brio + (q.fo ? 0.24 : 0.12) + (q.n - 1) * 0.04); h.brioT = 3.2; if (era < 0.5 !== h.brio < 0.5 || (era < 1 && h.brio >= 1)) h.jogo.diz('ferroQuente', { p: frente(h, q.dx, q.dz, 1.6, 1.1), k: h.brio }); },
    forte(h, q) { if (h.brio < 0.98 || h.carr < 0.6) return; h.brio = 0; const j = h.jogo, c = frente(h, q.dx, q.dz, 1.7, 0), T = 4.4; c.y = j.cena.sol.chao({ ...c, y: c.y + 0.6 }); for (const b of j.bestas.vivas) if (longe(b.p, c) < T + b.c.raio) { j.bestas.fere(b, q.dano * 0.7, c, 12, 'pesado', false); if (b.hp > 0) j.bestas.pega(b, 'fogo', 1); } j.bestas.zonas.poe('fogo', c, 3, 5, { amiga: true }); j.diz('forjaRebenta', { p: c, r: T }); },
  },
  /** Mécia passa através das bestas: quem ela atravessa fica marcado e o golpe seguinte pelas costas é certeiro. */
  mecia: {
    nome: 'Vulto do paul', diz: 'Golpes seguidos saem cada vez mais depressa. Esquiva-se duas vezes, marca as bestas que atravessa e fura-lhes as costas. O golpe carregado arremessa a lança; no ar, mergulha.', cor: '#7fe0a0', max: 3, luz: PAUL, dupla: true, ritmo: 0.06,
    /** Mergulho: o golpe no ar leva-a para a frente e marca quem apanha. */
    mergulha(h) { h.kx += Math.sin(h.rumo) * 11; h.kz += Math.cos(h.rumo) * 11; h.jogo.diz('vultoSai', { p: { ...h.p }, dobra: true, r: h.rumo }); },
    bateu(h, q) { if (h.picado) for (const b of q.l) if (b.hp > 0) { b.marca = 5; h.jogo.diz('marcada', { p: b.p, b }); } },
    /** Arremesso: a lança atravessa tudo em linha e volta à mão. */
    forte(h, q) { if (h.sela) return; h.semArma = 0.5; const t = h.jogo.bestas.tiros.atira('virote', frente(h, q.dx, q.dz, 0.9, 1.35), { x: h.p.x + q.dx * 14, y: h.p.y + 1, z: h.p.z + q.dz * 14 }, { amigo: true, fura: true, dano: q.dano * 0.75, vel: 27, vida: 0.62, raio: 0.6, cor: [0.7, 1.9, 1], fio: 5 }); t?.m.scale.set(1.9, 1.9, 2.6); h.jogo.diz('meiaLua', { p: h.p }); },
    passo(h, dt) { let n = 0; for (const b of h.jogo.bestas.vivas) if (b.marca > 0) { b.marca -= dt; n++; if (Math.random() < dt * 9) h.jogo.cena.solta(b.p.x + sorte(-0.2, 0.2), b.p.y + b.c.h + 0.25, b.p.z + sorte(-0.2, 0.2), 1, PAUL, { f: 0.15, tam: 0.12, vida: 0.7, sobe: 1, g: 0 }); } h.brio = Math.min(3, n); if (h.acao !== 'esquiva') return; for (const b of h.jogo.bestas.vivas) if (!(b.marca > 4) && longe(b.p, h.p) < 1.15 + b.c.raio && Math.abs(b.p.y - h.p.y) < 1.8) { b.marca = 5; b.zonza = 0.7; h.jogo.diz('marcada', { p: b.p, b }); } },
    golpe(h, b, q) { if (q.emp || !(b.marca > 0)) return null; const s = Math.sin(b.rumo), c = Math.cos(b.rumo), tras = ((h.p.x - b.p.x) * s + (h.p.z - b.p.z) * c) / Math.max(0.2, q.d) < 0.25; if (!tras && b.marca < 4.2) return null; b.marca = 0; h.folego = Math.min(h.a.folego, h.folego + 26); h.jogo.diz('punhalada', { p: b.p, b }); return { k: 1.3, certo: true }; },
    esquiva(h, dobra) { h.jogo.diz('vultoSai', { p: { ...h.p }, dobra, r: h.rumo }); },
  },
  /** Gaspar guarda na lanterna o que lhe atiram: cada golpe defendido acende um lume; o empurrão solta-os. */
  gaspar: {
    nome: 'Lumes guardados', diz: 'Luta de longe: cada golpe atira uma chama que procura a besta. O golpe carregado abre um círculo de lume que as queima e o cura. Defender guarda lumes; empurrar solta-os.', cor: '#ffcf7a', max: 4, luz: LUME, mira: 14,
    /** Sem ninguém ao alcance do cajado, o golpe sai em chama. */
    longe(h, q) {
      const j = h.jogo, a = Math.atan2(q.dx, q.dz); let m = null, n = 15; for (const b of j.bestas.vivas) { const x = b.p.x - h.p.x, z = b.p.z - h.p.z, d = Math.hypot(x, z); if (d < n && b.est !== 'sobe' && (x * q.dx + z * q.dz) / Math.max(d, 0.1) > 0.72) { n = d; m = b; } }
      for (const e of h.serie === 2 ? [-0.22, 0, 0.22] : [0]) j.bestas.tiros.atira('orbe', frente(h, Math.sin(a + e), Math.cos(a + e), 1, 1.35), { x: h.p.x + Math.sin(a + e) * 10, y: m ? m.p.y + 1.1 : h.p.y + 1.1, z: h.p.z + Math.cos(a + e) * 10 }, { amigo: true, dano: q.dano * (h.serie === 2 ? 0.27 : 0.62), vel: 17, vida: 0.95, guia: 5, persegue: m, cor: LUME, fio: 2 }); j.diz('fogoSai', { p: frente(h, q.dx, q.dz, 1, 1.3) });
    },
    forte(h) { if (h.carr < 0.6 || h.sela) return; const p = { x: h.p.x, y: h.p.y, z: h.p.z }; h.circulo = { ...p, t: 6 }; for (let i = 0; i < 5; i++) { const g = i * 1.2566 + h.rumo; h.jogo.bestas.zonas.poe('fogo', { x: p.x + Math.sin(g) * 2.5, y: p.y, z: p.z + Math.cos(g) * 2.5 }, 1.5, 6, { amiga: true }); } h.jogo.diz('lumesSoltos', { p, n: 0 }); },
    passo(h, dt) { h.voltaL = (h.voltaL ?? 0) + dt * 2.2; const c = h.circulo; if (c) { if ((c.t -= dt) <= 0) h.circulo = null; else if (longe(c, h.p) < 3.2) h.hp = Math.min(h.max, h.hp + dt * 2.5); } },
    apara(h, certo) { const n = Math.min(4, h.brio + (certo ? 2 : 1)); if (n > h.brio) { h.brio = n; h.jogo.diz('lumeGuarda', { p: { x: h.p.x, y: h.p.y + 1.6, z: h.p.z }, n }); } },
    bateu(h, q) { if (q.fo && h.brio < 4) { h.brio++; h.jogo.diz('lumeGuarda', { p: { x: h.p.x, y: h.p.y + 1.6, z: h.p.z }, n: h.brio }); } },
    empurra(h, dx, dz) { if (!h.brio) return; const j = h.jogo, l = j.bestas.vivas.filter((b) => longe(b.p, h.p) < 16 && b.est !== 'sobe').sort((a, b) => longe(a.p, h.p) - longe(b.p, h.p)), n = h.brio; h.brio = 0; for (let i = 0; i < n; i++) { const a = Math.atan2(dx, dz) + (i - (n - 1) / 2) * 0.45, o = frente(h, Math.sin(a), Math.cos(a), 0.7, 1.4); j.bestas.tiros.atira('orbe', o, { x: h.p.x + Math.sin(a) * 9, y: h.p.y + 1.7, z: h.p.z + Math.cos(a) * 9 }, { amigo: true, dano: 1 + h.a.dano * 0.6, vel: 12, vida: 2.4, guia: 7, persegue: l[i % Math.max(1, l.length)], cor: LUME, efe: 'fogo', fio: 3 }); } j.diz('lumesSoltos', { p: h.p, n }); },
  },
};

/**
 * Cada arma: cor e desenho do rasto (`fita`: 0 fio limpo, 1 fio duplo, 2 pano largo, 3 rasgão, 4 só a cabeça, 5 chama), duração, som do balanço e da pancada, e `remate`, o que faz o terceiro golpe.
 */
export const GUMES = {
  foice: { cor: [0.95, 0.75, 1.5], fita: 2, dura: 0.26, vento: [240, 1700, 0.4, 1.3], bate: ['metal', 380, 0.2], remate(h, q) { const j = h.jogo; for (let i = -7; i <= 7; i++) { const a = Math.atan2(q.dx, q.dz) + i * 0.2; j.cena.solta(h.p.x + Math.sin(a) * 2.8, h.p.y + 0.3, h.p.z + Math.cos(a) * 2.8, 2, [1.1, 0.7, 2], { f: 1.2, tam: 0.08, forma: 1, sobe: 1.2, vida: 0.45 }); } } },
  adagas: { cor: [1.5, 0.75, 0.75], fita: 1, dura: 0.1, vento: [1700, 6200, 0.11, 3], bate: ['fura', 1900, 0.2], remate(h, q) { for (const b of q.l) if (b.hp > 0) b.sangra = 2.4; } },
  arco: { cor: [0.9, 0.8, 0.6], fita: 0, dura: 0.01, vento: [500, 1500, 0.12, 1.2], bate: ['fura', 900, 0.2], remate() {} },
  vara: { cor: [0.8, 1.4, 2.4], fita: 5, dura: 0.2, vento: [600, 2400, 0.2, 1.4], bate: ['chama', 0, 0.2], remate(h, q) { h.jogo.cena.efe.onda({ ...frente(h, q.dx, q.dz, 1.6, 0.9) }, 1.8, [0.8, 1.4, 2.5], 0.3); } },
  espada: { cor: [0.9, 1, 1.15], fita: 1, dura: 0.15, vento: [900, 4200, 0.2, 2.6], bate: ['metal', 760, 0.1], remate(h, q) { const j = h.jogo, a = Math.atan2(q.dx, q.dz); for (const s of [-1, 1]) { const c = frente(h, q.dx, q.dz, 1.8, 1.1), e = 1.1; j.cena.efe.risca({ x: c.x + Math.cos(a) * e * s, y: c.y + 0.7, z: c.z - Math.sin(a) * e * s }, { x: c.x - Math.cos(a) * e * s, y: c.y - 0.6, z: c.z + Math.sin(a) * e * s }, [1.2, 1.5, 1.9], 0.07, 0.2); } for (const b of q.l) if (b.hp > 0) b.sangra = 3; } },
  montante: { cor: [1.1, 1.05, 0.95], fita: 2, dura: 0.24, vento: [180, 1500, 0.42, 1.2], bate: ['metal', 300, 0.22], remate(h, q) { const j = h.jogo; for (let i = -5; i <= 5; i++) { const a = Math.atan2(q.dx, q.dz) + i * 0.24, x = h.p.x + Math.sin(a) * 2.7, z = h.p.z + Math.cos(a) * 2.7; j.cena.solta(x, h.p.y + 0.1, z, 3, [2.4, 1.7, 0.8], { f: 3, tam: 0.06, forma: 1, sobe: 1.4, vida: 0.35 }); } } },
  machado: { cor: [1.5, 0.75, 0.45], fita: 3, dura: 0.17, vento: [320, 1900, 0.28, 1.6], bate: ['racha', 210, 0.4], remate(h, q) { for (const b of q.l) if (b.hp > 0 && !b.c.nome) { b.aberta = Math.max(b.aberta ?? 0, 0.9); h.jogo.cena.solta(b.p.x, b.p.y + b.c.h * 0.6, b.p.z, 12, LASCA, { f: 5, tam: 0.1, forma: 3, g: 13, rumo: [q.dx, q.dz] }); } } },
  maca: { cor: [1, 0.9, 0.7], fita: 4, dura: 0.12, vento: [260, 1100, 0.2, 1.4], bate: ['baque', 74, 0.8], remate(h, q) { for (const b of q.l) if (b.hp > 0 && b.c.recuo > 0) { b.est = 'tonta'; b.k = Math.max(b.k, 1.1); h.jogo.cena.efe.onda({ x: b.p.x, y: b.p.y + 0.1, z: b.p.z }, 1.6, [1.6, 1.4, 0.8], 0.3); } } },
  alabarda: { cor: [1.35, 1.05, 0.55], fita: 0, dura: 0.2, vento: [420, 2300, 0.3, 1.8], bate: ['metal', 520, 0.14], remate(h, q) { const c = frente(h, q.dx, q.dz, 2, 0.05); h.jogo.cena.efe.onda({ ...c, y: h.p.y + 0.05 }, 2.4, [1.6, 1.2, 0.5], 0.32); for (const b of q.l) if (b.hp > 0) { b.kx += q.dx * 4 * b.c.recuo; b.kz += q.dz * 4 * b.c.recuo; } } },
  martelo: { cor: [1.6, 0.8, 0.35], fita: 4, dura: 0.2, vento: [130, 800, 0.4, 1], bate: ['baque', 46, 1], remate(h, q) { const j = h.jogo, c = frente(h, q.dx, q.dz, 1.7, 0.05); j.cena.efe.onda(c, 3, [1.5, 1, 0.5], 0.4); j.cena.solta(c.x, c.y + 0.1, c.z, 20, PO, { f: 4, sobe: 1.8, tam: 0.15, forma: 3, g: 14, vida: 0.9 }); j.camara.abalo = Math.max(j.camara.abalo, 0.5); for (const b of j.bestas.vivas) if (!q.l.includes(b) && longe(b.p, c) < 2.7 + b.c.raio) j.bestas.fere(b, q.dano * 0.35, c, 6, 'empurrao'); } },
  lanca: { cor: [0.8, 1.2, 0.85], fita: 0, dura: 0.12, vento: [1300, 5200, 0.16, 3.4], bate: ['fura', 1500, 0.3], remate(h, q) { const j = h.jogo, a = frente(h, q.dx, q.dz, 0.8, 1.15), b = frente(h, q.dx, q.dz, 6, 1); j.cena.efe.risca(a, b, [0.9, 1.7, 1], 0.09, 0.22); for (const x of j.bestas.vivas) { if (q.l.includes(x)) continue; const px = x.p.x - h.p.x, pz = x.p.z - h.p.z, l = px * q.dx + pz * q.dz; if (l > 0.5 && l < 6 && Math.abs(px * q.dz - pz * q.dx) < 0.6 + x.c.raio) j.bestas.fere(x, q.dano * 0.6, h.p, 4, 'golpe'); } } },
  cajado: { cor: [2, 1.1, 0.35], fita: 5, dura: 0.26, vento: [360, 1200, 0.22, 1], bate: ['chama', 0, 0.26], remate(h, q) { if (!q.l.length) return; const o = frente(h, q.dx, q.dz, 1, 1.3); h.jogo.bestas.tiros.atira('lume', o, frente(h, q.dx, q.dz, 9, 1), { dano: q.dano * 0.4, vida: 0.4 }); h.jogo.diz('fogoSai', { p: o }); } },
};

/** Cor do rasto: runa, depois o ofício cheio, depois o ferro da própria arma. */
export function corDoRasto(h, forte) { const g = GUMES[h.arma] ?? GUMES.espada, e = h.a.elem; if (e) return CORES[e]; const o = h.oficio, k = prende(h.brio / o.max, 0, 1), q = h.quem === 'mecia' && !h.segunda ? 0 : k * k; const c = forte ? [2, 1.25, 0.55] : g.cor; return c.map((v, i) => v + (o.luz[i] - v) * q); }
/** Sangrar é da espada: dano miúdo a cada meio segundo. */
export function sangra(B, dt) { for (const b of B.vivas) if (b.sangra > 0) { const a = Math.floor(b.sangra * 2); b.sangra -= dt; if (Math.floor(b.sangra * 2) < a) { b.hp -= 0.12; b.visto = 3; B.jogo.cena.solta(b.p.x, b.p.y + b.c.h * 0.55, b.p.z, 2, [0.3, 0.05, 0.05], { f: 0.6, tam: 0.07, g: 9 }); if (b.hp <= 0) { b.hp = 0.01; B.fere(b, 0.1, { x: b.p.x, z: b.p.z + 1 }, 0, 'golpe'); } } } }
