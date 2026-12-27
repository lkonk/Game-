// entities-magia.js — projéteis, poderes dos senhores, anéis de choque e os estados de fogo, gelo e veneno.
import { Vector3 } from 'three';
import { N, prende, longe, sorte } from './core.js';
import { alt } from './core-mapa.js';

/** Cor linear de cada elemento, para partículas, anéis e gumes. */
export const CORES = { mar: [0.35, 1.9, 1.5], luar: [1.7, 1.8, 2.6], fogo: [2.4, 0.9, 0.22], gelo: [0.6, 1.4, 2.3], veneno: [0.7, 1.9, 0.4], sangue: [1.9, 0.16, 0.12], sombra: [1.1, 0.45, 2.3], ferro: [1.5, 1.25, 0.9] };
const TIPOS = {
  virote: { vel: 23, raio: 0.32, vida: 1.6, cor: CORES.ferro, fio: 0 }, orbe: { vel: 7.5, raio: 0.42, vida: 5.5, cor: CORES.sombra, fio: 2, guia: 1.6 }, espinho: { vel: 15, raio: 0.36, vida: 1.7, cor: CORES.veneno, efe: 'veneno', fio: 1, malha: 'estilhaco' },
  estilhaco: { vel: 16, raio: 0.36, vida: 1.7, cor: CORES.gelo, efe: 'gelo', fio: 1 }, teia: { vel: 15, raio: 0.5, vida: 1.6, cor: [1.1, 1.1, 1.2], efe: 'teia', fio: 0, malha: 'teia', chao: ['teia', 1.5, 8] }, esporo: { vel: 9, raio: 0.4, vida: 4, cor: [1.5, 0.7, 1.7], efe: 'sono', fio: 1, estoura: 0.8, arco: 14, malha: 'orbe', chao: ['polen', 2.4, 7] }, corte: { vel: 15, raio: 0.8, vida: 1.1, cor: CORES.gelo, fio: 1, malha: 'corte' }, pedra: { vel: 21, raio: 0.6, vida: 6, cor: [0.4, 0.38, 0.35], fio: 1, estoura: 3.6, arco: 15, malha: 'pedra', amigo: true, chao: ['fogo', 2.2, 5] },
  fogo: { vel: 11, raio: 0.45, vida: 4, cor: CORES.fogo, efe: 'fogo', fio: 2, estoura: 2.5, arco: 15 }, lume: { vel: 17, raio: 0.9, vida: 0.75, cor: CORES.fogo, efe: 'fogo', fio: 3, malha: 'fogo', fura: true, amigo: true },
};

/** Tudo o que voa: virotes, orbes, estilhaços e bolas de fogo. Podem defender-se e, aparados a tempo, voltam para trás. */
export class Tiros {
  constructor(jogo) { this.j = jogo; this.l = []; this.aneis = []; }
  limpa() { while (this.l.length) this.#tira(this.l.length - 1); this.aneis = []; }
  /** `de` e `para` são pontos {x,y,z}. Com `arco`, cai em cima do alvo. */
  atira(tipo, de, para, o = {}) {
    if (this.l.length > 40) return null; const q = { ...TIPOS[tipo], tipo, dano: 8, dono: null, ...o }, dx = para.x - de.x, dy = para.y - de.y, dz = para.z - de.z, d = Math.max(0.5, Math.hypot(dx, dz)), t = { ...q, x: de.x, y: de.y, z: de.z, t: 0, foi: new Set(), m: this.j.cena.efe.tiro(q.malha ?? tipo, q.cor) };
    if (q.arco) { const T = prende(d / q.vel, 0.7, 1.6); t.vx = dx / T; t.vz = dz / T; t.vy = dy / T + q.arco * T * 0.5; this.j.cena.efe.avisa({ x: para.x, y: alt(para.x, para.z) > para.y - 1 ? alt(para.x, para.z) : para.y - 1, z: para.z }, q.estoura, T); } else { const n = Math.hypot(d, dy); t.vx = (dx / n) * q.vel; t.vy = (dy / n) * q.vel; t.vz = (dz / n) * q.vel; }
    this.l.push(t); return t;
  }
  #tira(i) { this.j.cena.efe.poupa(this.l[i].m); this.l.splice(i, 1); }
  /** Onda de choque que se abre pelo chão: salta-se ou esquiva-se. */
  anel(p, r, dano, dono, cor = CORES.ferro) { const dur = r / 11; this.aneis.push({ p: { x: p.x, y: p.y, z: p.z }, r, dano, dono, t: 0, dur, deu: false }); this.j.cena.efe.onda(p, r, cor, dur); this.j.diz('estrondo', { p }); }
  passo(dt) {
    const j = this.j, h = j.heroi, sol = j.cena.sol, efe = j.cena.efe;
    for (let i = this.aneis.length - 1; i >= 0; i--) { const a = this.aneis[i], q0 = 1 - (1 - prende(a.t / a.dur, 0, 1)) ** 2.4; a.t += dt; const q = 1 - (1 - prende(a.t / a.dur, 0, 1)) ** 2.4, d = longe(a.p, h.p); if (!a.deu && d > q0 * a.r - 0.5 && d < q * a.r + 0.35 && Math.abs(h.p.y - a.p.y) < 1.1) { if (h.noAr && h.p.y - sol.chao(h.p) > 0.22) a.deu = true; else { a.deu = true; h.sofre(a.dano, a.p, 9, { chao: true, b: a.dono }); } } if (a.t >= a.dur) this.aneis.splice(i, 1); }
    for (let i = this.l.length - 1; i >= 0; i--) {
      const t = this.l[i]; t.t += dt; const alvo = t.amigo ? t.persegue : h;
      if (t.guia && alvo?.hp > 0) { const y = alvo.p.y + 1.1, dx = alvo.p.x - t.x, dy = y - t.y, dz = alvo.p.z - t.z, n = Math.max(0.1, Math.hypot(dx, dy, dz)), k = Math.min(1, t.guia * dt), v = Math.hypot(t.vx, t.vy, t.vz); t.vx += ((dx / n) * v - t.vx) * k; t.vy += ((dy / n) * v - t.vy) * k; t.vz += ((dz / n) * v - t.vz) * k; }
      if (t.arco) t.vy -= t.arco * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt;
      if (t.fio && Math.random() < t.fio * 14 * dt) efe.solta(t.x, t.y, t.z, 1, t.cor, { f: 0.8, tam: 0.06, vida: 0.8, sobe: 0.6, g: -0.3, forma: 1, turva: 1.6 });
      let fim = t.t > t.vida; const chao = alt(t.x, t.z);
      if (t.y < chao + 0.06 || sol.dentro(t.x, t.y, t.z)) fim = true;
      else if (t.amigo) { for (const b of j.bestas.vivas) if (!t.foi.has(b) && b !== t.meu && Math.hypot(b.p.x - t.x, b.p.z - t.z) < t.raio + b.c.raio && t.y > b.p.y - 0.4 && t.y < b.p.y + b.c.h + 0.5) { t.foi.add(b); if (t.feitico === 'estilha' || t.tipo === 'estilhaco') { for (let q = 0; q < 3; q++) { const g = Math.atan2(t.vx, t.vz) + (q - 1) * 0.8; j.cena.arc.cristal({ x: b.p.x + Math.sin(g) * b.c.raio, y: b.p.y, z: b.p.z + Math.cos(g) * b.c.raio }, sorte(0.8, 1.5), [Math.sin(g) * 0.5, Math.cos(g) * 0.5], 1.1); } j.cena.arc.q('clarao', t, { w: 1.6, cor: t.cor }); } j.bestas.fere(b, t.dano, { x: t.x - t.vx, z: t.z - t.vz }, 5, 'tiro', !!t.volta); if (t.efe) j.bestas.pega(b, t.efe, 1); if (!t.fura) { fim = true; break; } } }
      else if (h.hp > 0 && Math.hypot(h.p.x - t.x, h.p.z - t.z) < t.raio + 0.4 && t.y > h.p.y - 0.1 && t.y < h.p.y + (h.sela ? 2.9 : 1.95)) {
        const r = h.sofre(t.dano, { x: t.x - t.vx * 0.2, z: t.z - t.vz * 0.2 }, 4, { b: t.dono, tiro: t, efe: t.efe });
        if (r === 'aparou') { const v = Math.hypot(t.vx, t.vz) * 1.5, d = t.dono?.hp > 0 ? Math.max(0.5, Math.hypot(t.dono.p.x - t.x, t.dono.p.z - t.z)) : 0; Object.assign(t, { amigo: true, volta: true, arco: 0, guia: 5, persegue: t.dono, dano: 2.4 + h.a.dano * 1.4, t: 0, vida: 3, vx: d ? ((t.dono.p.x - t.x) / d) * v : -t.vx, vz: d ? ((t.dono.p.z - t.z) / d) * v : -t.vz, vy: 0.4 }); continue; }
        if (r !== 'passou') fim = true;
      }
      if (fim) { this.#estoura(t); this.#tira(i); continue; }
      t.m.position.set(t.x, t.y, t.z); if (t.malha === 'estilhaco' || t.tipo === 'corte' || t.tipo === 'estilhaco' || t.tipo === 'virote') t.m.lookAt(t.x + t.vx, t.y + t.vy, t.z + t.vz); if (t.tipo === 'lume') { t.m.scale.setScalar(0.12); if (Math.random() < dt * 40) j.cena.arc.q('chama', { x: t.x, y: t.y - 0.4, z: t.z }, { w: 0.8 + t.t * 1.3, h: 1 + t.t * 1.4 + Math.random() * 0.5, dir: [t.vx * 0.05 + sorte(-0.35, 0.35), 1, t.vz * 0.05 + sorte(-0.35, 0.35)], cor: t.cor, dur: 0.45 }); }
    }
  }
  #estoura(t) {
    const j = this.j; if (t.chao) { const [k, r, d] = t.chao; j.bestas.zonas.poe(k, { x: t.x, y: j.cena.sol.chao({ x: t.x, y: t.y + 0.5, z: t.z }), z: t.z }, r, d, { dono: t.dono, amiga: !!t.amigo }); } else if (t.chama) j.bestas.zonas.poe('fogo', { x: t.x, y: j.cena.sol.chao({ x: t.x, y: t.y + 0.5, z: t.z }), z: t.z }, 1.7, 4, { dono: t.dono }); const efe = j.cena.efe, p = { x: t.x, y: t.y, z: t.z }; efe.solta(p.x, p.y, p.z, t.tipo === 'virote' ? 4 : 14, t.cor, { f: 4.6, tam: 0.06, vida: 0.5, forma: 1, sobe: 0.8 }); if (t.tipo !== 'virote' && t.tipo !== 'pedra' && t.tipo !== 'teia') j.cena.arc.rebenta(p, t.estoura ? Math.max(1, t.estoura * 0.75) : t.amigo ? 1.25 : 0.9, t.cor, t.efe === 'fogo' ? 'fogo' : t.efe === 'gelo' || t.tipo === 'estilhaco' ? 'gelo' : 'luz'); else if (t.tipo === 'pedra') j.cena.arc.bate({ x: p.x, y: Math.max(alt(t.x, t.z), p.y - 0.4), z: p.z }, 3, undefined, CORES.fogo); j.diz('tiroBate', { p, tipo: t.tipo }); if (!t.estoura) return;
    const c = { x: t.x, y: Math.max(alt(t.x, t.z), t.y - 0.6), z: t.z }; efe.onda(c, t.estoura * 1.2, t.cor, 0.45); efe.solta(c.x, c.y + 0.3, c.z, 14, [0.07, 0.06, 0.055], { f: 1.6, tam: 0.7, vida: 1.2, forma: 2, sobe: 1.4, g: -0.6, a: 0.5 }); j.diz('explode', { p: c, pequena: true });
    if (t.amigo) { for (const b of j.bestas.vivas) if (!t.foi.has(b) && longe(b.p, c) < t.estoura + b.c.raio) { j.bestas.fere(b, t.dano * 0.7, c, 5, 'tiro'); if (t.efe) j.bestas.pega(b, t.efe, 1); } } else if (longe(j.heroi.p, c) < t.estoura + 0.3 && Math.abs(j.heroi.p.y - c.y) < 2) j.heroi.sofre(t.dano, c, 7, { b: t.dono, efe: t.efe, tiro: t });
  }
}

const BOCA = new Vector3();
/** Ponto de onde a besta lança: à altura do peito, meio metro à frente. */
const mao = (b) => ({ x: b.p.x + Math.sin(b.rumo) * (b.c.raio + 0.4), y: b.p.y + b.c.h * 0.68, z: b.p.z + Math.cos(b.rumo) * (b.c.raio + 0.4) });
const peito = (h) => ({ x: h.p.x, y: h.p.y + (h.sela ? 1.9 : 1.05), z: h.p.z });
const leque = (o, ang) => ({ x: o.x + Math.sin(ang) * 10, y: o.y - 0.4, z: o.z + Math.cos(ang) * 10 });

/**
 * Poderes dos senhores. `pode(d, b)` diz se vale a pena, `aviso` é o tempo de preparação em segundos, `faz` lança-o. Com `dura`, `segue(B, b, h, t, dt)` corre enquanto durar.
 * Na segunda metade da vida (`b.furia`) cada poder tem mais um tempo.
 */
export const PODERES = {
  invoca: { pode: (d, b, B) => B.vivas.length < 7, aviso: 0.9, faz(B, b) { let n = 0; for (let i = 0; i < (b.furia ? 3 : 2); i++) { const a = sorte(0, 6.28), r = b.c.raio + 2.4; if (B.nasce(b.c.chama ?? 'afogado', b.p.x + Math.cos(a) * r, b.p.z + Math.sin(a) * r, true, b.casa && { ...b.casa, elite: null })) n++; } if (n) B.jogo.diz('badalada', { p: b.p }); } },
  investe: { pode: (d) => d > 4, aviso: 0.55, faz(B, b, h) { b.rumo = Math.atan2(h.p.x - b.p.x, h.p.z - b.p.z); b.inv = 0.85; b.pisou = false; b.repete = b.furia && !b.repete; B.jogo.diz('impulso', { p: b.p }); } },
  raizes: { pode: () => true, aviso: 0.35, dura: 1.7, faz(B, b, h) { b.marcas = []; }, segue(B, b, h, t) { const n = b.furia ? 3 : 1; if (b.marcas.length < n && t > b.marcas.length * 0.4) { const m = { x: h.p.x, y: h.p.y, z: h.p.z, t: 1.05 }; b.marcas.push(m); B.jogo.cena.efe.avisa(m, 2.5, 1.05, [1.3, 0.9, 0.2]); B.jogo.diz('marca', { p: m }); } } },
  nevasca: { pode: () => true, aviso: 0.6, dura: 2, faz(B, b, h) { b.marcas = []; }, segue(B, b, h, t) { const n = b.furia ? 5 : 3; if (b.marcas.length < n && t > b.marcas.length * 0.28) { const a = sorte(0, 6.28), r = b.marcas.length ? sorte(1, 4) : 0, m = { x: h.p.x + Math.cos(a) * r, y: h.p.y, z: h.p.z + Math.sin(a) * r, t: 1.1, gelo: true }; b.marcas.push(m); B.jogo.cena.efe.avisa(m, 2.3, 1.1, [0.3, 0.8, 1.6]); B.jogo.diz('marca', { p: m }); } } },
  anel: { pode: (d) => d < 9, aviso: 0.95, faz(B, b) { B.tiros.anel(b.p, 11, b.c.dano, b, b.c.toque ? CORES[b.c.toque] : CORES.ferro); if (b.furia) b.eco = 0.55; } },
  orbes: { pode: (d) => d > 3, aviso: 0.7, dura: 1.5, faz(B, b) { b.n = 0; }, segue(B, b, h, t) { const n = b.furia ? 6 : 4; if (b.n < n && t > b.n * 0.24) { const o = mao(b), a = b.rumo + (b.n % 2 ? 1 : -1) * (0.5 + b.n * 0.12); b.n++; B.tiros.atira('orbe', { ...o, y: o.y + 0.5 }, leque(o, a), { dano: b.c.dano * 0.55, dono: b, guia: 2 }); B.jogo.diz('conjura', { p: b.p }); } } },
  estilhacos: { pode: (d) => d > 3, aviso: 0.7, dura: 0.9, faz(B, b) { b.n = 0; }, segue(B, b, h, t) { if (b.n < (b.furia ? 2 : 1) && t > b.n * 0.55) { const o = mao(b), a = Math.atan2(h.p.x - o.x, h.p.z - o.z); for (let i = -3; i <= 3; i++) if (!b.n || i % 2) B.tiros.atira('estilhaco', o, leque(o, a + i * 0.17), { dano: b.c.dano * 0.5, dono: b }); b.n++; B.jogo.diz('gelo', { p: b.p }); } } },
  espinhos: { pode: (d) => d > 3, aviso: 0.6, faz(B, b, h) { const o = mao(b), a = Math.atan2(h.p.x - o.x, h.p.z - o.z), n = b.furia ? 3 : 2; for (let i = -n; i <= n; i++) B.tiros.atira('espinho', o, leque(o, a + i * 0.2), { dano: b.c.dano * 0.45, dono: b }); B.jogo.diz('corte', { p: b.p, n: 2 }); } },
  braseiro: { pode: (d) => d > 3.5, aviso: 0.75, dura: 1.4, faz(B, b) { b.n = 0; }, segue(B, b, h, t) { const n = b.furia ? 6 : 4; if (b.n < n && t > b.n * 0.22) { const o = mao(b), a = sorte(0, 6.28), r = b.n ? sorte(1.2, 4.2) : 0; b.n++; B.tiros.atira('fogo', { ...o, y: o.y + 0.7 }, { x: h.p.x + Math.cos(a) * r, y: h.p.y + 1, z: h.p.z + Math.sin(a) * r }, { dano: b.c.dano * 0.7, dono: b }); B.jogo.diz('fogoSai', { p: b.p }); } } },
  // Ausenda.
  sinos: { pode: () => true, aviso: 0.8, dura: 2.3, faz(B, b) { b.n = 0; }, segue(B, b, h, t) { if (b.n < (b.furia ? 4 : 3) && t > b.n * 0.62) { b.n++; B.tiros.anel(b.p, 21, b.c.dano * 0.8, b, CORES.mar); B.jogo.diz('sinoGrande', { p: b.p }); } } },
  estrelas: { pode: () => true, aviso: 0.7, dura: 2.8, faz(B, b) { b.n = 0; }, segue(B, b, h, t) { const n = b.furia ? 20 : 13; if (b.n < n && t > b.n * (b.furia ? 0.13 : 0.2)) { const a = sorte(0, 6.28), r = b.n % 3 ? sorte(1.5, 7) : 0, q = { x: h.p.x + Math.cos(a) * r, y: h.p.y + 1, z: h.p.z + Math.sin(a) * r }; b.n++; B.tiros.atira('orbe', { x: q.x + 2, y: q.y + 13, z: q.z + 3 }, q, { arco: 7, vel: 12, estoura: 1.6, dano: b.c.dano * 0.7, dono: b, cor: CORES.luar, vida: 4, fio: 2 }); } } },
  maos: { pode: () => true, aviso: 0.5, dura: 2.4, faz(B, b) { b.marcas = []; }, segue(B, b, h, t) { if (b.marcas.length < (b.furia ? 6 : 4) && t > b.marcas.length * 0.38) { const m = { x: h.p.x + (h.mov?.x ?? 0) * 0.35, y: h.p.y, z: h.p.z + (h.mov?.z ?? 0) * 0.35, t: 0.95, mao: true }; b.marcas.push(m); B.jogo.cena.efe.avisa(m, 2.1, 0.95, CORES.mar); B.jogo.diz('marca', { p: m }); } } },
  // Dragão.
  sopro: { pode: (d) => d < 13, aviso: 0.85, dura: 1.7, faz(B, b, h) { b.n = 0; b.g0 = b.rumo - 0.55; B.jogo.diz('soproFogo', { p: b.p }); }, segue(B, b, h, t, dt) { b.rumo = b.g0 + (t / 1.7) * 1.1 + (b.furia ? Math.sin(t * 7) * 0.12 : 0); const M = b.f.boca?.(BOCA) ?? BOCA.set(b.p.x, b.p.y + 2, b.p.z), sx = Math.sin(b.rumo), cx = Math.cos(b.rumo); for (let i = 0; i < 3; i++) B.jogo.cena.efe.solta(M.x, M.y, M.z, 1, CORES.fogo, { f: 0.8, tam: 0.75, vida: 0.75, sobe: -0.6, g: 1.5, forma: 2, rumo: [sx * 9, cx * 9] }); if (t > b.n * 0.2) { b.n++; const r = 3 + ((b.n * 5) % 8), q = { x: b.p.x + sx * r, z: b.p.z + cx * r }; q.y = B.jogo.cena.sol.chao({ ...q, y: b.p.y + 0.6 }); if (Math.abs(q.y - b.p.y) < 2.5) B.zonas.poe('fogo', q, 1.6, b.furia ? 6 : 4, { dono: b }); const d = longe(b.p, h.p); if (d < 11 && ((h.p.x - b.p.x) * sx + (h.p.z - b.p.z) * cx) / d > 0.93) h.sofre(b.c.dano * 0.5, b.p, 5, { b, efe: 'fogo' }); } } },
  cauda: { pode: (d) => d < 6, aviso: 0.55, dura: 0.7, faz(B, b, h) { B.jogo.cena.efe.onda(b.p, 6.4, CORES.ferro, 0.45); B.jogo.diz('impulso', { p: b.p }); if (longe(b.p, h.p) < 6 && h.p.y - b.p.y < 0.9 && !h.noAr) h.sofre(b.c.dano * 0.9, b.p, 15, { b, chao: true }); } },
  rasante: { pode: (d) => d > 5, aviso: 0.6, dura: 3.4, faz(B, b, h) { b.n = 0; B.jogo.diz('asas', { p: b.p }); }, segue(B, b, h, t, dt) { b.voa = t < 0.7 ? t * 8 : t > 2.8 ? Math.max(0, (3.4 - t) * 9) : 5.6; if (t < 0.7) { b.rumo = Math.atan2(h.p.x - b.p.x, h.p.z - b.p.z); return; } const p = b.p, x = p.x, z = p.z; p.x += Math.sin(b.rumo) * 12 * dt; p.z += Math.cos(b.rumo) * 12 * dt; if (B.jogo.cena.sol.limita({ ...p, y: 99 }, x, z) || (b.casa && longe(p, b.casa) > 34)) { p.x = x; p.z = z; b.rumo += dt * 3; } if (longe(p, h.p) > 9) { const q = Math.atan2(h.p.x - p.x, h.p.z - p.z); b.rumo += Math.atan2(Math.sin(q - b.rumo), Math.cos(q - b.rumo)) * dt * 1.5; } if (t > 0.7 + b.n * 0.17 && t < 2.8) { b.n++; const q = { x: p.x + Math.sin(b.rumo) * 1.6, z: p.z + Math.cos(b.rumo) * 1.6 }; q.y = alt(q.x, q.z); B.zonas.poe('fogo', q, 1.8, 5, { dono: b }); if (longe(q, h.p) < 2) h.sofre(b.c.dano * 0.6, q, 6, { b, efe: 'fogo' }); if (b.n % 3 === 0) B.jogo.diz('asas', { p }); } } },
  // Reflexo.
  espelha: { pode: (d, b, B) => B.vivas.filter((x) => x.t === 'vulto').length < 2, aviso: 0.6, faz(B, b) { for (const s of b.furia ? [-1, 1, 0] : [-1, 1]) { const x = B.nasce('vulto', b.p.x + s * 2.4, b.p.z + 1.4, false, b.casa && { ...b.casa, elite: null }); if (x) x.p.y = b.p.y; } B.jogo.diz('some', { p: b.p }); } },
  cortes: { pode: (d) => d > 2.5, aviso: 0.4, dura: 0.9, faz(B, b) { b.n = 0; }, segue(B, b, h, t) { if (b.n < (b.furia ? 4 : 2) && t > b.n * 0.24) { const o = mao(b); b.rumo = Math.atan2(h.p.x - b.p.x, h.p.z - b.p.z); b.n++; B.tiros.atira('corte', o, { x: h.p.x, y: h.p.y + 1, z: h.p.z }, { dano: b.c.dano * 0.6, dono: b }); B.jogo.diz('corte', { p: b.p, n: 2 }); } } },
  // Centurião.
  salva: { pode: (d) => d > 3, aviso: 0.7, dura: 1.5, faz(B, b) { b.n = 0; B.jogo.diz('trompa', {}); }, segue(B, b, h, t) { const n = b.furia ? 14 : 9; if (b.n < n && t > b.n * 0.1) { const a = sorte(0, 6.28), r = b.n % 4 ? sorte(0.8, 4.6) : 0, q = { x: h.p.x + Math.cos(a) * r, y: h.p.y + 1, z: h.p.z + Math.sin(a) * r }; b.n++; B.tiros.atira('virote', { x: q.x - Math.sin(b.rumo) * 9, y: q.y + 11, z: q.z - Math.cos(b.rumo) * 9 }, q, { arco: 9, vel: 15, estoura: 0.7, dano: b.c.dano * 0.5, dono: b, vida: 4 }); } } },
  // Lenhador.
  tronco: { pode: (d) => d > 3, aviso: 0.9, dura: 0.5, faz(B, b, h) { const o = mao(b), a = Math.atan2(h.p.x - b.p.x, h.p.z - b.p.z); for (const e of b.furia ? [-0.28, 0, 0.28] : [0]) B.tiros.atira('corte', { ...o, y: b.p.y + 0.9 }, { x: o.x + Math.sin(a + e) * 10, y: b.p.y + 0.9, z: o.z + Math.cos(a + e) * 10 }, { dano: b.c.dano * 0.8, dono: b, cor: [2, 1, 0.3], vel: 13 }); B.tiros.anel(b.p, 8, b.c.dano * 0.7, b, [1.6, 0.9, 0.3]); } },
  seiva: { pode: (d, b) => b.hp < b.c.hp * 0.75, aviso: 0.6, dura: 3, faz(B, b) { B.jogo.diz('finca', { p: b.p }); B.jogo.diz('aviso', { texto: 'O Lenhador bebe a seiva. Golpe carregado ou fogo param-no.' }); }, segue(B, b, h, t, dt) { b.hp = Math.min(b.c.hp, b.hp + b.c.hp * 0.03 * dt); if (Math.random() < dt * 20) { const a = sorte(0, 6.28); B.jogo.cena.efe.solta(b.p.x + Math.cos(a) * 1.6, b.p.y + 0.1, b.p.z + Math.sin(a) * 1.6, 1, [2, 1.2, 0.3], { f: 0.3, sobe: 9, g: -1, tam: 0.12, vida: 1.1 }); } } },
  sombra: { pode: (d) => d > 2, aviso: 0.55, dura: 0.7, faz(B, b, h) { b.some = 1; B.jogo.diz('some', { p: b.p }); b.saltou = false; }, segue(B, b, h, t) { if (!b.saltou && t > 0.45) { b.saltou = true; if (B.salta(b, h.p, h.rumo + Math.PI, 2.4, 3)) b.p.y = B.jogo.cena.sol.chao({ x: b.p.x, y: h.p.y + 0.4, z: b.p.z }); b.rumo = Math.atan2(h.p.x - b.p.x, h.p.z - b.p.z); b.some = 0; b.esp = 0.12; B.jogo.diz('some', { p: b.p }); } } },
};

/** Um passo dos poderes. Devolve verdadeiro se a besta está ocupada com um. */
export function conjura(B, b, dt, j) {
  const p = b.p, h = j.heroi, d = longe(p, h.p), sol = j.cena.sol;
  if (b.marcas?.length) for (const m of b.marcas) if (m.t > 0 && (m.t -= dt) <= 0) { j.diz(m.gelo ? 'geleira' : m.mao ? 'maos' : 'raizes', { p: m }); if (m.gelo) j.cena.efe.onda(m, 2.8, CORES.gelo, 0.4); if (longe(m, h.p) < 2.4 && Math.abs(h.p.y - m.y) < 1.4 && !h.noAr) h.sofre(b.c.dano * 0.85, m, 8, { chao: true, b, efe: m.gelo ? 'gelo' : b.c.toque }); }
  if (b.eco > 0 && (b.eco -= dt) <= 0) B.tiros.anel(p, 11, b.c.dano, b, b.c.toque ? CORES[b.c.toque] : CORES.ferro);
  if (b.inv > 0) { b.inv -= dt; const ax = p.x, az = p.z; p.x += Math.sin(b.rumo) * 12.5 * dt; p.z += Math.cos(b.rumo) * 12.5 * dt; b.v = 9; if (sol.limita(p, ax, az)) b.inv = 0; const x = p.x, z = p.z; sol.afasta(p); if (Math.hypot(p.x - x, p.z - z) > 0.1) { b.inv = 0; b.est = 'tonta'; b.k = 1.1; j.diz('estrondo', { p }); } p.y = sol.chao(p); if (!b.pisou && longe(p, h.p) < b.c.raio + 1.05 && Math.abs(p.y - h.p.y) < 1.6) { b.pisou = true; if (h.sofre(b.c.dano, p, 14, { b }) === 'aparou') b.inv = 0; } if (b.inv <= 0 && b.repete) b.magia = { n: 'investe', t: 0.35, deu: false }; return true; }
  const m = b.magia; if (m) {
    const M = PODERES[m.n]; if (!m.deu) { b.rumo = Math.atan2(h.p.x - p.x, h.p.z - p.z); if ((m.t -= dt) <= 0) { m.deu = true; m.k = 0; M.faz(B, b, h); if (!M.dura) b.magia = null; } return true; }
    m.k += dt; M.segue?.(B, b, h, m.k, dt); if (m.k >= M.dura) b.magia = null; return true;
  }
  if (b.alvo !== 'heroi' || b.est !== 'anda' || (b.pod -= dt) > 0 || d > 19 || h.hp <= 0) return false; const l = b.c.poderes.filter((n) => n !== b.ultimo && PODERES[n].pode(d, b, B)); const n = l[(Math.random() * l.length) | 0] ?? null; b.pod = N.ermo.poder * (b.furia ? 0.5 : 0.8); if (!n) { b.ultimo = null; return false; }
  b.ultimo = n; b.magia = { n, t: PODERES[n].aviso, t0: PODERES[n].aviso, deu: false }; j.diz('conjuraComeca', { p, b, n }); return true;
}

/** Enche a medida de um elemento; cheia, o estado pega. Os senhores não gelam por inteiro. */
export function pega(B, b, e, k = N.estados[e].enche) {
  if (b.hp <= 0 || b.c.toque === e) return; const m = (b.medida ??= {}); m[e] = (m[e] ?? 0) + k * (B.jogo.ares?.elemento(e) ?? 1) * (1 + (B.jogo.heroi?.a.mal ?? 0)) * (b.molha > 0 ? (e === 'gelo' ? 1.6 : e === 'fogo' ? 0.55 : 1) : 1) * (b.c.nome ? 0.45 : b.elite ? 0.7 : 1); if (m[e] < 1) return; m[e] = 0; if (e === 'sangue') return hemorragia(B, b); if (B.jogo.duelo?.reage(b, e) || b.hp <= 0) return; const E = N.estados[e], s = (b.estado ??= {}); s[e] = E.t; if (e === 'gelo' && !b.c.nome) { b.est = 'tonta'; b.k = E.preso; b.preso = E.preso; } if (e === 'fogo') s.gelo = 0; if (e === 'gelo') s.fogo = 0; B.jogo.diz('pegou', { p: b.p, b, e });
}
/** A medida de sangue encheu: a besta perde de uma vez parte da vida toda. */
function hemorragia(B, b) {
  const j = B.jogo, h = j.heroi, A = h.a, S = N.estados.sangue, n = Math.min(46, b.c.hp * (b.c.nome ? S.senhor : b.elite ? S.elite : S.parte)) + 0.8 + A.dano * 0.45; b.veia = 6; b.sangra = 3; j.diz('hemorragia', { p: { ...b.p }, b }); if (A.festim) h.festim = 8; if (A.bebeSangue) { h.hp = Math.min(h.max, h.hp + h.max * 0.05); h.folego = Math.min(A.folego, h.folego + A.folego * 0.5); }
  if (A.contagio) for (const x of B.vivas) if (x !== b && longe(x.p, b.p) < 4.5) (x.medida ??= {}).sangue = Math.min(0.95, (x.medida.sangue ?? 0) + 0.4); B.sangra(b, n, 'sangue'); if (b.hp > 0) j.duelo.abala(b, 'pesado', 0.8);
}
/** Dano contínuo e travões. Devolve o fator de velocidade. */
export function sente(B, b, dt) {
  const s = b.estado; if (!s) return 1; b.tique = (b.tique ?? 0) + dt; const bate = b.tique >= 0.5; if (bate) b.tique = 0; b.preso = Math.max(0, (b.preso ?? 0) - dt); const forca = 1 + B.jogo.heroi.a.dano * 0.45 + b.c.hp * 0.004;
  for (const e in s) { if (s[e] <= 0) continue; s[e] -= dt; if (bate && N.estados[e].dano) B.sangra(b, N.estados[e].dano * forca, e); if (b.hp <= 0) return 0; if (Math.random() < dt * 14) { const y = b.p.y + sorte(0.2, b.c.h), a = sorte(0, 6.28), r = b.c.raio; B.jogo.cena.efe.solta(b.p.x + Math.cos(a) * r, y, b.p.z + Math.sin(a) * r, 1, CORES[e], { f: 0.4, tam: e === 'fogo' ? 0.22 : 0.12, vida: 0.6, sobe: e === 'fogo' ? 3 : e === 'gelo' ? -1 : 1, g: 0, a: 0.8, forma: e === 'fogo' ? 2 : 0 }); } }
  return s.gelo > 0 ? 0.5 : 1;
}
/** Sítio de onde sai um tiro e para onde vai, para quem dispara de longe. */
export function dispara(B, b, h) { const t = b.c.tiro, o = mao(b), a = peito(h), d = longe(b.p, h.p), av = Math.min(0.5, d / t.vel) * 0.55, v = h.mov ?? { x: 0, z: 0 }; B.tiros.atira(t.tipo, o, { x: a.x + v.x * av, y: a.y, z: a.z + v.z * av }, { vel: t.vel, dano: b.c.dano, dono: b, ...(t.guia ? { guia: t.guia } : {}), efe: b.c.toque }); B.jogo.diz(t.tipo === 'virote' ? 'virote' : 'conjura', { p: b.p }); }
