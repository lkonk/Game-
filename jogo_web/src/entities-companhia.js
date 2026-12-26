// entities-companhia.js — quem vai contigo: Iria, Bastião e Nuno. Seguem, lutam à sua maneira, caem e levantam-se. Só dois de cada vez.
import { comTraje } from './entities-guarda-roupa.js';
import { longe, sorte, prende, vira } from './core.js';
import { alt, naCave } from './core-mapa.js';
import { Figura, haste, martelo } from './entities.js';
import { ARMAS } from './entities-armas.js';
import { CORES } from './entities-magia.js';
import { caixa } from './world.js';
import * as T from 'three';
import { macio } from './world-oficina.js';

const arco = () => [macio(new T.TorusGeometry(0.62, 0.016, 6, 22, 2.5).rotateZ(-1.25).rotateY(Math.PI / 2).translate(0, 0, -0.42), 0x5a3a22, 0.2), caixa(0.02, 0.2, 0.05, 0, 0, 0.19, 0x2b1c10)];
/** `r` é a distância a que luta, `espera` o descanso entre ataques, `junto` onde fica no poço quando não vai. */
export const AMIGOS = {
  iria: { nome: 'Iria', papel: 'última aluna da Casa do Fundo', hp: 78, r: 13, espera: 2.1, dano: 1.25, junto: [3.6, 1.6], forma: () => ({ mulher: true, h: 1.62, pele: 0xb98562, cabelo: ['tranca', 0x4a2a1c], roupa: 0x2a5258, roupa2: 0x2c2620, saia: 0.62, barra: 0xc8a050, capa: 0x7a3022, capaL: 0.9, bota: 0x3a281c, labios: 0x9a544a, mao: () => ARMAS.cajado(1) }) },
  bastiao: { nome: 'Bastião', papel: 'coveiro das Valas', hp: 150, r: 2.2, espera: 1.7, dano: 2.1, junto: [-3.7, 1.4], forma: () => ({ h: 1.96, largo: 1.14, ombros: 1.12, barriga: 0.24, pele: 0xa8785a, barba: 0x2a221c, barbaL: 1.1, roupa: 0x4c4538, roupa2: 0x2c2722, ombro: 0x70746c, manguito: 0x5a4632, gola: 0x3a332a, saia: 0.44, chapeu: ['elmo', 0x5f645e], bota: 0x2a2018, estilo: 'heroi', mao: martelo }) },
  nuno: { nome: 'Nuno', papel: 'falcoeiro do Farol Cego', hp: 88, r: 20, espera: 1.5, dano: 1.05, junto: [0.4, 4], forma: () => ({ h: 1.76, magro: 0.92, pele: 0xc79874, cabelo: ['solto', 0x8a5a2c], barba: 0x8a5a2c, barbaL: 0.5, roupa: 0x4c5a34, roupa2: 0x33302a, manguito: 0x5a3e28, gola: 0x3a4428, capa: 0x3a4a30, capaL: 0.95, saia: 0.4, bota: 0x3a281c, mao: arco }) },
};
for (const k in AMIGOS) { const f = AMIGOS[k].forma; AMIGOS[k].forma = () => comTraje(f(), k); }
const VAGA = [[-1.7, -1.9], [1.8, -2.1]];

export class Companhia {
  constructor(jogo) { this.j = jogo; this.l = {}; this.puxa = 0; void haste; }
  get J() { return this.j.p.jornada; }
  tem(k) { return !!this.J?.amigos[k]; }
  vai(k) { return !!this.J?.ativos.includes(k); }
  entra(k) { const J = this.J; J.amigos[k] = 1; if (J.ativos.length < 2 && !J.ativos.includes(k)) J.ativos.push(k); this.j.diz('amigo', { nome: AMIGOS[k].nome, sub: J.ativos.includes(k) ? `${AMIGOS[k].papel}. Vai contigo.` : 'Espera por ti junto ao poço da praça.' }); }
  leva(k) { const J = this.J; if (J.ativos.length >= 2) J.ativos.shift(); J.ativos.push(k); }
  deixa(k) { const J = this.J; J.ativos = J.ativos.filter((q) => q !== k); const c = this.l[k]; if (c) c.p = null; }
  limpa() { for (const k in this.l) { this.l[k].p = null; this.l[k].f.no.visible = false; } }
  #corpo(k) { return (this.l[k] ??= (() => { const f = new Figura(AMIGOS[k].forma()); this.j.cena.s.add(f.no); return { k, f, p: null, r: 0, v: 0, hp: 1, est: 'segue', a: 0, k0: 0, deu: true, alvo: null, pensa: 0 }; })()); }
  /** Põe quem vai contigo à tua volta: usado a cada mudança de sítio. */
  junta() { const h = this.j.heroi; (this.J?.ativos ?? []).forEach((k, i) => { const c = this.#corpo(k); this.#poe(c, i, h); }); }
  #poe(c, i, h) { const s = Math.sin(h.rumo), q = Math.cos(h.rumo), [x, z] = VAGA[i % 2]; c.p = { x: h.p.x + q * x + s * z, y: h.p.y, z: h.p.z - s * x + q * z, raio: 0.36 }; this.j.cena.sol.afasta(c.p); c.p.y = this.j.cena.sol.chao({ ...c.p, y: h.p.y + 0.5 }); c.f.rumo = null; c.r = h.rumo; c.v = 0; }
  /** Quem está de pé mais perto de uma besta. */
  perto(p, r) { let q = null; for (const k of this.J?.ativos ?? []) { const c = this.l[k]; if (!c?.p || c.est === 'caido' || c.longe) continue; const d = longe(c.p, p) - (k === 'bastiao' ? 1.6 : 0); if (d < r && Math.abs(c.p.y - p.y) < 2) { r = d; q = c; } } return q; }
  sofre(c, n, o) { if (c.est === 'caido') return; c.hp -= (n * 0.55 * this.j.artes.guarda(c)) / AMIGOS[c.k].hp; const d = Math.max(0.2, longe(c.p, o)); c.f.tranco?.((c.p.x - o.x) / d, (c.p.z - o.z) / d, 4); c.f.brilho = 1; this.j.diz('soldadoFerido', { p: c.p }); if (c.hp <= 0) { c.est = 'caido'; c.k0 = 0; c.a = 0; this.j.diz('soldadoCai', { p: c.p }); this.j.vigilia.avisa(`${AMIGOS[c.k].nome} caiu. Levanta-se daqui a pouco.`, true); } }

  passo(dt) {
    const j = this.j, J = this.J, h = j.heroi; if (!J || j.p.fase === 'menu') return; J.ativos.forEach((k, i) => {
      const c = this.#corpo(k), A = AMIGOS[k]; if (!c.p) this.#poe(c, i, h); const p = c.p; c.longe = !!h.sela && (h.v > 5.5 || c.longe) && longe(p, h.p) > 7; if (c.longe) { c.sela = true; return; } if (c.sela && !h.sela) { c.sela = false; this.#poe(c, i, h); }
      if (c.est === 'caido') { c.k0 += dt; if (c.k0 > 12) { c.est = 'segue'; c.hp = 0.55; j.diz('cura', { p }); } return; } if (longe(p, h.p) > 26 || Math.abs(p.y - h.p.y) > 5) this.#poe(c, i, h);
      c.a -= dt; if ((c.pensa -= dt) <= 0) { c.pensa = 0.35; let m = 1e9; c.alvo = null; for (const b of j.bestas.vivas) { if (b.est === 'sobe' || b.some || b.m.dorme || (b.casa && b.alvo === 'casa' && longe(b.p, h.p) > 9) || Math.abs(b.p.y - p.y) > 4) continue; const d = longe(b.p, p) * 0.6 + longe(b.p, h.p) * 0.6 - (b === h.alvo ? 6 : 0); if (longe(b.p, h.p) < 19 && d < m) { m = d; c.alvo = b; } } } if (c.alvo && c.alvo.hp <= 0) c.alvo = null; if (!c.alvo && c.hp < 1) c.hp = Math.min(1, c.hp + dt * 0.05);
      if (c.est === 'ataca') { c.k0 += dt / 0.62; if (!c.deu && c.k0 > 0.45) { c.deu = true; this.#bate(c, A); } if (c.k0 >= 1) c.est = 'segue'; if (c.alvo) c.r = vira(c.r, Math.atan2(c.alvo.p.x - p.x, c.alvo.p.z - p.z), dt * 10); this.#assenta(c); c.v = 0; return; }
      let x = 0, z = 0, r = 0.7; const b = c.alvo, lado = VAGA[i % 2]; if (b) { const d = longe(b.p, p), al = A.r + (k === 'bastiao' ? b.c.raio : 0); if (d < al && c.a <= 0 && j.cena.sol.vista({ x: p.x, y: p.y + 1.3, z: p.z }, { x: b.p.x, y: b.p.y + 1, z: b.p.z }) > 0.9) { c.est = 'ataca'; c.k0 = 0; c.deu = false; c.a = A.espera * sorte(0.85, 1.2); return; } if (k === 'bastiao') { x = b.p.x; z = b.p.z; r = al * 0.8; } else if (d < 4.2) { x = p.x * 2 - b.p.x; z = p.z * 2 - b.p.z; r = 0.2; } else if (d > al) { x = b.p.x; z = b.p.z; r = al * 0.9; } else { x = p.x; z = p.z; } }
      else { const s = Math.sin(h.rumo), q = Math.cos(h.rumo); x = h.p.x + q * lado[0] + s * lado[1]; z = h.p.z - s * lado[0] + q * lado[1]; r = c.v > 0.4 ? 0.5 : 1.8; }
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), quer = d > r ? prende(d * 1.6, 1.4, b ? 5.4 : 8.6) : 0; c.v += (quer - c.v) * Math.min(1, dt * 7); if (c.v > 0.15) { const g = Math.atan2(dx, dz); c.r = vira(c.r, g, dt * 9); const ax = p.x, az = p.z; p.x += (dx / Math.max(d, 0.01)) * c.v * dt; p.z += (dz / Math.max(d, 0.01)) * c.v * dt; j.cena.sol.afasta(p); if (Math.hypot(p.x - ax, p.z - az) < c.v * dt * 0.25) { c.preso = (c.preso ?? 0) + dt; if (c.preso > 1.6) { c.preso = 0; if (!b) this.#poe(c, i, h); } } else c.preso = 0; } else if (b) c.r = vira(c.r, Math.atan2(b.p.x - p.x, b.p.z - p.z), dt * 7); this.#assenta(c);
      for (const q of J.ativos) { const o = this.l[q]; if (o === c || !o?.p) continue; const e = longe(o.p, p); if (e < 0.9 && e > 0.01) { p.x += ((p.x - o.p.x) / e) * dt * 2; p.z += ((p.z - o.p.z) / e) * dt * 2; } } const e = longe(h.p, p); if (e < 0.9 && e > 0.01 && !h.sela) { p.x += ((p.x - h.p.x) / e) * dt * 3; p.z += ((p.z - h.p.z) / e) * dt * 3; }
    });
  }
  #assenta(c) { const p = c.p; p.y += (this.j.cena.sol.chao({ x: p.x, y: p.y + 0.5, z: p.z }) - p.y) * 0.35; }
  #bate(c, A) {
    const j = this.j, b = c.alvo, B = j.bestas, p = c.p; if (!b || b.hp <= 0) return; const f = A.dano * (1 + (j.p.rpg.nivel - 1) * 0.09), o = { x: p.x + Math.sin(c.r) * 0.6, y: p.y + 1.4, z: p.z + Math.cos(c.r) * 0.6 }, m = { x: b.p.x, y: b.p.y + b.c.h * 0.6, z: b.p.z };
    if (c.k === 'iria') { B.tiros.atira('orbe', o, m, { amigo: true, persegue: b, guia: 4, vel: 13, dano: f, cor: CORES.fogo, efe: 'fogo', malha: 'fogo', vida: 2.4, fio: 2 }); j.diz('conjura', { p }); } else if (c.k === 'nuno') { const d = longe(p, m); B.tiros.atira('virote', o, { ...m, y: m.y + d * 0.01 }, { amigo: true, dano: f, vel: 32, cor: [1.4, 1.3, 0.8], fio: 1 }); j.diz('virote', { p }); } else { j.diz('corte', { p, n: 2, arma: 'martelo' }); for (const q of B.vivas) if (longe(q.p, p) < A.r + 0.9 + q.c.raio && Math.abs(q.p.y - p.y) < 2) B.fere(q, f, p, 9, q === b ? 'pesado' : 'golpe'); j.cena.efe.onda({ x: b.p.x, y: b.p.y, z: b.p.z }, 1.8, CORES.ferro, 0.3); }
  }
  fala(k) {
    const A = AMIGOS[k], v = this.vai(k), J = this.J, t = { iria: ['Se for para descer outra vez, eu vou à frente. Desta vez não fico à porta.', 'Diz.'], bastiao: ['As covas estão quietas. Dá-me nervos. Precisas de um martelo?', 'Hm.'], nuno: ['A Faísca viu três barcos sem ninguém ao leme. Vamos ou ficamos a olhar?', 'Estou a ouvir. Ela também.'] }[k];
    return { nome: `${A.nome}, ${A.papel}`, texto: t[v ? 1 : 0], o: v ? [{ t: 'Fica junto ao poço', sub: 'Espera por ti na praça.', ok: true, f: () => { this.deixa(k); return null; } }] : [{ t: 'Vem comigo', sub: J.ativos.length >= 2 ? `${AMIGOS[J.ativos[0]].nome} fica na praça.` : 'Luta ao teu lado.', ok: true, f: () => { this.leva(k); this.l[k].p = null; return null; } }] };
  }
  sugere(h, poe, l) { if (!this.J || naCave(h.p.x)) return; const bravo = this.j.bestas.vivas.some((b) => b.alvo === 'heroi' && longe(b.p, h.p) < 13); if (bravo || h.sela) return; for (const k in AMIGOS) { if (!this.tem(k) || this.vai(k)) continue; const c = this.l[k], n = l.length; if (!c?.p) continue; poe({ ...c.p }, 2.4, `Falar: ${AMIGOS[k].nome}`, () => this.j.diz('fala', this.fala(k))); if (l.length > n) l.at(-1).antes = 1; } }

  anima(dt) {
    const j = this.j, J = this.J, h = j.heroi, menu = j.p.fase === 'menu'; if (!J) return; for (const k in AMIGOS) {
      const vai = !menu && this.vai(k), espera = !menu && !vai && this.tem(k) && !naCave(h.p.x) && Math.hypot(h.p.x - 9.5, h.p.z + 52) < 70; let c = this.l[k]; if (!vai && !espera) { if (c) c.f.no.visible = false; continue; } c = this.#corpo(k); if (espera && (!c.p || c.casa !== 1)) { const [x, z] = AMIGOS[k].junto; c.p = { x: 9.5 + x, y: 0, z: -52 + z, raio: 0.36 }; j.cena.sol.afasta(c.p); c.p.y = j.cena.sol.chao({ ...c.p, y: 1 }); c.f.rumo = null; c.casa = 1; } if (vai) c.casa = 0; if (!c.p) continue; const f = c.f; f.no.visible = !c.longe; if (c.longe) continue;
      if (espera) { f.anda(dt, 0); f.anima(dt, c.p, longe(c.p, h.p) < 7 ? Math.atan2(h.p.x - c.p.x, h.p.z - c.p.z) : Math.atan2(9.5 - c.p.x, -52 - c.p.z)); continue; }
      f.anda(dt, c.v); if (c.est === 'caido') f.age('morto', Math.min(1, c.k0 * 1.4) * (c.k0 > 11.3 ? prende((12 - c.k0) / 0.7, 0, 1) : 1)); else if (c.est === 'ataca') f.age(k === 'iria' ? 'conjura' : k === 'nuno' ? 'besta' : 'golpe2', c.k0); f.no.userData.v = c.v; f.anima(dt, c.p, c.r);
    } void alt;
  }
}
