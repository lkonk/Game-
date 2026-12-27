// player-cavalo.js — o corpo e a vontade do cavalo. Quem monta pede, com o rumo e as esporas; ele é que corre: pesa, derrapa, escolhe por onde passar e recusa o que o mata.
import * as T from 'three';
import { N, prende, longe, vira } from './core.js';
import { aEstrada, aguaEm } from './core-mapa.js';
import { PASSA } from './core-rios.js';
import { Cavalo, CAVALO } from './entities-cavalo.js';
import { LOBO } from './entities-lobo.js';
import { BARDAS } from './entities-barda.js';

const C = N.cavalo, { sin, cos, abs, max, min, hypot, atan2, exp, PI } = Math, meio = (a) => atan2(sin(a), cos(a)), VISTAS = [0.32, -0.32, 0.64, -0.64, 1.05, -1.05];

export class Montada {
  constructor(jogo) { this.jogo = jogo; this.f = new Cavalo(); this.fs = { cavalo: this.f }; jogo.cena.s.add(this.f.no); this.p = { x: 0, y: 0, z: 0, raio: C.raio }; const q = { x: 0, y: 0, z: 0 }; this.f.chao = this.piso = (x, z, y) => { q.x = x; q.z = z; q.y = y; return jogo.cena.sol.chao(q); }; this.renova(); }
  /** Que bicho é e o que traz vestido: vem da partida (`P.mont`), que é o que se guarda. */
  get lobo() { return this.f.E.k === 'lobo'; }
  get nome() { return this.lobo ? 'a loba' : 'o cavalo'; }
  get barda() { return BARDAS[this.f.barda] ?? null; }
  /** O corpo de cada espécie molda-se na primeira vez que faz falta. */
  corpo(k, barda) { let f = this.fs[k]; if (!f) { f = this.fs[k] = new Cavalo(k === 'lobo' ? LOBO : CAVALO, barda ?? (k === 'lobo' ? -1 : 0)); f.chao = this.piso; f.no.visible = false; this.jogo.cena.s.add(f.no); } return f; }
  /** Troca o corpo sem mexer no sítio nem no rumo. A loba só se molda quando alguém a tem. */
  troca(k, barda = 0) { const f = this.corpo(k, barda); if (f !== this.f) { this.f.no.visible = false; f.maos = null; this.f = f; } f.veste(barda); return f; }
  /** Põe a montada de acordo com a partida aberta. */
  acerta() { const M = this.jogo.p.mont, k = M?.quem === 'lobo' && (M.lobo || this.jogo.isTrainingArea) ? 'lobo' : 'cavalo', n = M?.b ?? 0; if (k !== this.f.E.k || n !== this.f.barda) this.troca(k, n); }
  voz() { return this.lobo ? 'rosnado' : 'relincho'; }
  renova() { this.poe(C.casa.x, C.casa.z, C.casa.r); this.est = 'casa'; }
  poe(x, z, r) { Object.assign(this.p, { x, y: this.jogo.cena.sol.alt(x, z), z }); this.rumo = r; this.est = 'solto'; this.para(); this.brio = 1; }
  para() { this.v = this.w = this.vx = this.vz = this.desvio = 0; this.derrapa = false; this.saltos = 0; this.nega = this.nega ?? 0; this.esp = 0; }
  /** Assobio: se estiver longe demais aparece fora de vista, atrás de quem o chama. */
  chama() {
    const h = this.jogo.heroi, sol = this.jogo.cena.sol, o = h.p; if (this.est === 'montado') return; this.jogo.diz('assobio', { p: o }); if (o.z < 0 && o.z > -4 && h.noAlto) return;
    if ((longe(this.p, o) > 45 || (o.z < 0) !== (this.p.z < 0) || sol.vista({ x: this.p.x, y: this.p.y + 1.3, z: this.p.z }, { x: o.x, y: o.y + 1.3, z: o.z }) < 1) && !this.#surge()) { if (o.z > 0 && o.z < 80) this.poe(0, max(3, o.z - 9), 0); else return this.jogo.vigilia.avisa(`${this.lobo ? 'A loba' : 'O cavalo'} não chega aqui.`); }
    this.est = 'vem'; this.vt = 0; this.dm = 99; this.dt = 0;
  }
  /** Aparece num sítio livre atrás de quem o chamou, com caminho aberto até lá. */
  #surge() {
    const j = this.jogo, sol = j.cena.sol, o = j.heroi.p, yaw = j.camara.yaw + PI; for (let i = 0; i < 48; i++) { const n = i % 24, a = yaw + (n % 2 ? 1 : -1) * n * 0.13, d = i > 23 ? 5 : o.z < 0 ? 9 : n < 12 ? 20 : 9, x = o.x + sin(a) * d, z = o.z + cos(a) * d, y = sol.alt(x, z), q = { x, y, z, raio: 1 }; if (y < aguaEm(x, z) - 0.1 || (o.z < 2) !== (z < 2) || abs(y - o.y) > 6) continue; sol.afasta(q); if (hypot(q.x - x, q.z - z) > 0.05 || sol.chao(q) - y > 0.2 || (d < 12 && sol.vista({ x, y: y + 1.3, z }, { x: o.x, y: o.y + 1.3, z: o.z }) < 1)) continue; this.poe(x, z, a + PI); return true; }
    return false;
  }

  // ---------- Com alguém na sela ----------
  /** Metros livres numa direção, até `R`: paredes, árvores, encostas a pique, buracos e água funda. Guarda em `baixo` a distância a um obstáculo que se salta. */
  #livre(a, R) {
    const sol = this.jogo.cena.sol, p = this.p, sx = sin(a), sz = cos(a), l = sol.perto(min(p.x, p.x + sx * R) - 1, max(p.x, p.x + sx * R) + 1, min(p.z, p.z + sz * R) - 1, max(p.z, p.z + sz * R) + 1).filter((c) => c.on && c.y1 > p.y - 3); let y = p.y; this.baixo = 0;
    for (let d = 1.2; d <= R; d += 1.2) { const x = p.x + sx * d, z = p.z + sz * d, h = sol.alt(x, z), dy = h - y; if (dy > 1.25 || dy < -2.4 || h < -1.45) return d - 0.6; y = h; for (const c of l) { if (x < c.x0 - 0.62 || x > c.x1 + 0.62 || z < c.z0 - 0.62 || z > c.z1 + 0.62) continue; if (c.y1 <= y + 0.5 && c.y1 >= y - 0.4) { y = max(y, c.y1); continue; } if (c.y1 <= y + 0.62 || c.y0 >= y + 1.9) continue; if (c.y1 < y + 1.35 && min(c.x1 - c.x0, c.z1 - c.z0) < 1.6) { this.baixo ||= d; continue; } return d - 0.6; } } return R;
  }
  /** O cavalo olha em frente e inclina-se para o lado que tem saída, para a estrada, e trava sozinho no que não passa. */
  #vontade(dt, dif, solto) {
    const j = this.jogo, p = this.p, V = this.v; let quer = 0; this.vez = (this.vez ?? 0) + 1; if (V < 1.8 || this.derrapa) { this.desvio *= exp(-6 * dt); return; }
    if (this.vez % 2 === 0) return; const R = 3 + V * 0.62, a0 = this.rumo + prende(dif, -0.35, 0.35), L0 = this.#livre(a0, R), baixo = this.baixo;
    if (baixo && L0 > baixo + 1.5 && V > 5.6 && baixo < V * 0.3 && !j.heroi.noAr) { this.jogo.heroi.pulaCavalo(true); return; }
    if (L0 < R) { let m = L0 - 0.6, q = 0; for (const a of VISTAS) { const l = this.#livre(a0 + a, R), n = l - abs(a) * 3 - (this.desvio && Math.sign(a) !== Math.sign(this.desvio) ? 1.6 : 0); if (n > m) { m = n; q = a; } } this.saida = max(L0, m + abs(q) * 3); quer = q * prende(1.25 - L0 / R, 0.25, 1); if (this.saida < 1.7 + V * 0.17 && V > 4.5 && this.nega <= 0 && !this.jogo.heroi.noAr) return this.#recusa(); }
    else if (V > 3 && abs(dif) < 0.5 && p.x < 7400) { const D = 7, e = (a) => aEstrada(p.x + sin(this.rumo + a) * D, p.z + cos(this.rumo + a) * D), m = e(0); if (m > 1.1 && m < (solto ? 12 : 7)) quer = prende((e(-0.3) - e(0.3)) * 0.16, -1, 1) * (solto ? 0.42 : 0.2); }
    this.desvio += (quer - this.desvio) * min(1, dt * 2 * (L0 < R ? 8 : 3));
  }
  /** Um precipício, uma parede: finca as mãos, senta-se e levanta-se. */
  #recusa() { this.derrapa = true; this.nega = 2.4; this.f.empina = max(this.f.empina, 0.72); this.jogo.diz(this.voz(), { p: this.p }); this.jogo.diz('derrapa', { p: this.p, v: this.v }); }
  /** Um passo do corpo. `m` é quanto se puxa o manípulo, `h.corre` são as esporas. */
  conduz(dt, h, fx, fz, m, redea) {
    const j = this.jogo, sol = j.cena.sol, p = h.p, c = this, V = c.v, quer = m > 0.05 ? atan2(fx, fz) : c.rumo, dif = meio(quer - c.rumo), solto = m <= 0.05; Object.assign(this.p, { x: p.x, y: p.y, z: p.z }); c.nega = max(0, c.nega - dt); c.brio = min(1, c.brio + dt * 0.11);
    if (h.corre && !c.corria && !solto) { c.esp = 0.55; if (V > 1) c.v += 1.1; j.diz('espora', { p, v: V }); } c.corria = h.corre; c.esp = max(0, c.esp - dt);
    // Puxar para trás a correr: derrapa, assenta nos posteriores e roda.
    if (!h.noAr && !c.derrapa && V > 5.2 && ((m > 0.4 && abs(dif) > 2.15) || (redea && V > 7))) { c.derrapa = true; j.diz('derrapa', { p, v: V }); } if (c.derrapa && (V < 1.1 || h.noAr || (!redea && c.nega <= 0 && abs(dif) < 1.2))) c.derrapa = false; if (redea && !h.noAr && V < 0.5 && !c.redeaA) { c.f.empina = 1; j.diz(this.voz(), { p }); this.#assusta(); } c.redeaA = redea;
    if (!h.noAr) this.#vontade(dt, solto ? 0 : dif, solto);
    // Ritmo: o manípulo escolhe passo, trote ou cânter; as esporas soltam o galope.
    const s = sin(c.rumo), k = cos(c.rumo), ld = (sol.alt(p.x + s, p.z + k) - sol.alt(p.x - s, p.z - k)) / 2, B = c.barda, vk = (B?.vel ?? 1) * (c.lobo ? 1.04 : 1), base = solto || redea ? 0 : m < 0.42 ? 1.9 : m < 0.78 ? 4.6 : C.vel * vk * (h.corre ? C.galope : 1); let va = (h.molhado ? 0.42 : 1) * (h.carga > 0 ? max(C.carga, base * 1.06) : base) * (1 - prende(ld, -0.08, 0.55) * 0.75) * (abs(dif) < 2.15 ? 1 - 0.42 * min(1, abs(dif)) : V > 1.5 ? 0 : 0.3);
    if (c.desvio && c.saida !== undefined && abs(c.desvio) > 0.25) va = min(va, max(3.4, va * 0.8)); const ac = c.derrapa ? -16 : va > V ? min((va - V) / dt, (C.acelera * (c.lobo ? 1.25 : 1) * (1 - 0.72 * prende(V / (C.vel * C.galope), 0, 1)) + (c.esp > 0 ? 5 : 0)) * (h.carga > 0 ? 2.6 : 1)) : -min((V - va) / dt, redea ? C.trava : solto ? 1.9 + V * 0.12 : 5.5); if (!h.noAr) c.v = max(0, c.v + ac * dt);
    // Volta: quanto mais corre, mais larga. O corpo leva tempo a entrar na curva e a sair dela.
    const wm = c.derrapa ? 0.9 : h.noAr ? 2.4 : V < 1.4 ? 4.4 : (4.7 / (1 + V * 0.165)) * (B?.volta ?? 1) * (c.lobo ? 1.2 : 1), alvoW = prende((solto ? 0 : dif * (V < 2 ? 5 : 3.4)) + c.desvio * 2.6, -wm, wm); c.w += (alvoW - c.w) * (1 - exp(-(V < 2 ? 12 : 6.5) * dt)); if (solto && V < 0.3) c.w = 0; c.rumo += c.w * dt;
    // A massa segue em frente um instante antes de obedecer ao rumo novo.
    const dx = sin(c.rumo), dz = cos(c.rumo), piso = (j.cena.clima?.chuva ?? 0) > 0.3 ? 0.65 : 1, ag = 1 - exp(-(h.noAr ? 2.6 : c.derrapa ? 3.2 : 15) * piso * dt); c.vx += (dx * c.v - c.vx) * ag; c.vz += (dz * c.v - c.vz) * ag; const ax = p.x, az = p.z, ia = hypot(c.vx, c.vz); p.x += c.vx * dt; p.z += c.vz * dt; PASSA.y = p.y + 0.6; sol.limita(p, ax, az, -1.5); sol.afasta(p, true); let y = sol.chao(p); if (y - p.y > 0.45 + c.v * dt * 1.2 || (p.z < 1 && p.z > -200 && y > 0.25 && sol.alt(p.x, p.z) < 0.2)) { p.x = ax; p.z = az; c.v *= 0.5; y = sol.chao(p); }
    const andou = hypot(p.x - ax, p.z - az); if (ia > 0.3 && andou < ia * dt * 0.4) { if (c.v > 7.5 && !h.noAr) { c.f.bate = 0.8; j.diz('queda', { p }); c.v *= 0.3; } else c.v *= 0.9; c.vx *= 0.5; c.vz *= 0.5; }
    if (h.noAr) { h.vy -= N.gravidade * (h.vy < 0 ? 0.92 : 1) * dt; p.y += h.vy * dt; if (p.y <= y && h.vy < 0) { const q = -h.vy; p.y = y; h.vy = 0; h.noAr = false; c.saltos = 0; c.v *= 0.94; j.diz('queda', { p, forte: q > 9, cavalo: true }); } } else if (p.y - y > 0.55 && V > 4) { h.noAr = true; h.vy = 0.6; c.saltos = 0; } else p.y += (y - p.y) * min(1, dt * 14);
    h.v = c.v; this.vento = c.derrapa; Object.assign(this.p, { x: p.x, y: p.y, z: p.z }); return [dx, dz];
  }
  /** Aguentar uma pancada sem ir ao chão: os golpes pesados deitam logo abaixo, os leves gastam-lhe a coragem. */
  leva(dano, forca) { this.brio -= (forca * 0.034 + dano * 0.012) * (this.barda?.brio ?? 1) * (this.lobo ? 1.15 : 1); if (forca >= 13 || this.brio <= 0) { this.brio = 1; this.f.empina = 1; return true; } this.f.bate = max(this.f.bate, 0.5); if (Math.random() < 0.4) this.jogo.diz(this.voz(), { p: this.p }); return false; }
  /** Empinado, os cascos afastam as bestas leves que estão à frente. */
  #assusta() { const j = this.jogo, p = this.p, s = sin(this.rumo), c = cos(this.rumo); this.cascos = { t: 0.5, faz: () => { const q = { x: p.x + s * 1.7, y: p.y, z: p.z + c * 1.7 }; j.diz('cascos', { p: q }); for (const b of j.bestas.vivas) if (longe(b.p, q) < 2.6 + b.c.raio && abs(b.p.y - p.y) < 1.8) j.bestas.fere(b, 1.4, p, 12, 'pesado'); } }; }

  // ---------- Sozinho ----------
  passo(dt) {
    if (this.cascos && (this.cascos.t -= dt) <= 0) { this.cascos.faz(); this.cascos = null; } this.acerta(); if (this.est === 'montado') { if (this.lobo) this.#morde(dt); return; } const p = this.p, j = this.jogo, sol = j.cena.sol, h = j.heroi, fera = j.bestas.vivas.find((b) => longe(b.p, p) < 6);
    if ((this.est === 'solto' || this.est === 'vem') && p.z > 0 && fera) { this.est = 'foge'; this.ft = 4; this.f.empina = 0.9; j.diz(this.voz(), { p }); }
    if (this.est !== 'foge' && this.est !== 'vem') { if (this.v > 0.05) { const ax = p.x, az = p.z; this.v = max(0, this.v - 6.5 * dt); p.x += sin(this.rumo) * this.v * dt; p.z += cos(this.rumo) * this.v * dt; sol.limita(p, ax, az, -1.4); sol.afasta(p, true); } p.y += (sol.chao(p) - p.y) * min(1, dt * 12); return; }
    const naPorta = abs(p.x) < 4.5 && p.z < 80 && p.z > -26 && this.est === 'foge', ax = p.x, az = p.z; let x, z, vm = 4.2;
    if (naPorta) {
      const aberto = j.p.gradeAlt > 0.6 || j.p.gradeHp <= 0, casa = C.casa, fora = p.z > -3.4; x = casa.x; z = casa.z; if (fora) { const alinhado = abs(p.x) < 1.1; x = 0; z = p.z > 3 ? (aberto || p.z > 6 ? p.z - 5 : 3) : alinhado && (aberto || p.z < -0.8) ? -4.5 : 3; vm = p.z > 8 ? 9.5 : 4.2; if (!aberto && p.z > 0 && p.z < 3.4) { this.v = 0; return; } }
      if (!fora && hypot(x - p.x, z - p.z) < 0.5) { this.est = 'casa'; this.v = 0; this.rumo = casa.r; return; }
    } else if (this.est === 'foge') { this.ft -= dt; if (this.ft <= 0) { this.est = 'solto'; return; } const a = fera ? atan2(p.x - fera.p.x, p.z - fera.p.z) : this.rumo; x = p.x + sin(a) * 6; z = p.z + cos(a) * 6; vm = 10; }
    else { x = h.p.x; z = h.p.z; const d = longe(p, h.p); vm = d > 7 ? 11 : d > 4 ? 4 : 2.2; if (d < 2.3 || (this.vt += dt) > 9) { this.est = 'solto'; return; } if (d < this.dm - 0.5) { this.dm = d; this.dt = 0; } else if ((this.dt += dt) > 0.9) { this.dt = 0; this.dm = 99; this.#surge(); this.est = 'vem'; } }
    this.rumo = vira(this.rumo, atan2(x - p.x, z - p.z), (this.v > 6 ? 3.2 : 5) * dt); this.v += prende(vm - this.v, -11 * dt, 8 * dt); p.x += sin(this.rumo) * this.v * dt; p.z += cos(this.rumo) * this.v * dt; if (naPorta && p.z < -3.4) { p.y = 0; return; } if (sol.limita(p, ax, az, -1.4) && this.est === 'foge') this.rumo += 1.2; sol.afasta(p, true); p.y += (sol.chao(p) - p.y) * min(1, dt * 14);
  }
  /** Com alguém na sela, a loba morde sozinha o que lhe passa à frente da boca, e a mordida abre ferida. */
  #morde(dt) { this.fome = (this.fome ?? 0) - dt; if (this.fome > 0) return; const j = this.jogo, p = this.p, s = sin(this.rumo), c = cos(this.rumo), q = { x: p.x + s * 1.5, y: p.y, z: p.z + c * 1.5 }; for (const b of j.bestas.vivas) if (longe(b.p, q) < 1.35 + b.c.raio && abs(b.p.y - p.y) < 1.7) { this.fome = 1.1; this.f.bote = 1; j.diz('rosnado', { p: q }); j.bestas.fere(b, 1.1 + (this.f.barda > 0 ? 0.25 : 0), p, 6, 'golpe'); return; } }
  /** Quanto o dorso está inclinado: negativo quando o cavalo levanta a frente. */
  get pitch() { return this.f.no.rotation.x + this.f.c.rotation.x; }
  /** Assenta uma figura no dorso, já com a inclinação, o galope e o empinar deste quadro. `z` é a distância ao meio da sela, `alto` quanto se levanta nos estribos. */
  senta(f, z = 0, alto = 0) {
    const F = this.f; F.no.updateMatrix(); F.c.updateMatrix(); (this.M ??= new T.Matrix4()).multiplyMatrices(F.no.matrix, F.c.matrix); f.no.position.set(0, F.E.assento + alto - 0.92 * (f.h / 1.8), z).applyMatrix4(this.M); f.no.quaternion.setFromRotationMatrix(this.M); f.no.updateMatrixWorld(true);
  }
  /** Onde a mão da rédea ficou, para o couro lá ir ter. */
  segura(mao) { const v = (this.mv ??= new T.Vector3()); if (!mao) { this.f.maos = null; return; } mao.localToWorld(v.set(0, -0.3, 0.02)); this.MI = (this.MI ?? new T.Matrix4()).copy(this.M).invert(); v.applyMatrix4(this.MI); const q = (this.f.maos ??= [{}, {}]); for (const o of q) { o.x = v.x; o.y = v.y; o.z = v.z; } }
  /** `ja`: quem o monta pede a pose antes de se sentar; a volta normal do quadro não a repete. */
  anima(dt, ja = false) {
    if (!ja && this.posto) { this.posto = false; return; } this.posto = ja; const F = this.f, j = this.jogo; F.montado = this.est === 'montado'; if (!F.montado) F.maos = null; if (j.p.fase === 'menu') { F.ar = false; return F.anima(dt, { x: -3.1, y: 0, z: 14.6 }, 2.55, 0); }
    const p = this.p, ve = longe(p, j.heroi.p) < 170; F.no.visible = ve; if (!ve) return; const h = j.heroi, A = j.cena.clima; F.ar = F.montado && h.noAr; F.vy = h.vy; F.vento = A?.vento ?? 0.3; const l = F.mat.userData.cav.lama, chove = (A?.chuva ?? 0) > 0.3; l.value += ((chove && this.v > 4 ? 0.95 : 0.3) - l.value) * min(1, dt * (chove ? 0.05 : 0.012)); F.anima(dt, p, this.rumo, this.v);
    const b = F.batida; if (b && this.v > 0.5 && longe(p, h.p) < 24) { const chao = j.cena.piso(b, false); j.diz(b.y < aguaEm(b.x, b.z) - 0.05 ? 'chapinha' : 'casco', { p: b, chao, pata: this.lobo, pedra: chao === 'pedra' || chao === 'madeira', v: this.v, meu: F.montado, r: this.rumo }); }
    // Bafo: depois de correr, ou no frio, vê-se a respiração.
    this.bafo = (this.bafo ?? 1) - dt; if (this.bafo <= 0) { this.bafo = 1.9 - F.cansa * 1.1; if ((F.cansa > 0.35 || j.cena.reg === 'neve') && this.v < 9) { const v = F.j.cab.localToWorld((this.bv ??= new T.Vector3()).set(0, -0.36, 0.5)); j.cena.solta(v.x, v.y, v.z, 3, [0.62, 0.64, 0.66], { f: 0.5, tam: 0.24, forma: 2, a: 0.16, vida: 0.9, sobe: 0.25, g: -0.15, trava: 2 }); } }
  }
}
