// core-cena-arte.js — a cena de cada Arte: o corpo toma pose, o olhar chega-se, o mundo escurece e abranda, a forma nasce e rebenta. Dura de um a três segundos e salta-se com um toque.
import * as T from 'three';
import { prende, sorte } from './core.js';
import { ARTES } from './quest-artes.js';
import { posaCena } from './entities-gestos.js';

const { sin, cos, min, max, hypot, PI } = Math, suave = (x) => x * x * (3 - 2 * x), sai = (x) => 1 - (1 - x) ** 3;
const el = (t, i, c) => { const e = document.createElement(t); if (i) e.id = i; if (c) e.className = c; return e; };
/** Ponto à volta de `o`: ângulo contado da frente de quem lança, distância e altura. */
const volta = (o, a, d, y) => [o.x + sin(a) * d, o.y + y, o.z + cos(a) * d];

/**
 * Enquadramentos. Recebem `u` de 0 a 1 e o contexto {p: quem lança, g: rumo, c: onde a Arte acontece, s: lado, h: altura do que nasce}; devolvem [olho, para onde olha].
 */
const PLANOS = {
  rosto: (u, X) => [volta(X.p, X.g + X.s * (0.72 - 0.42 * u), 2.75 - 0.8 * u, 1.05 + 0.3 * u + X.y), [X.p.x, X.p.y + 1.42 + X.y, X.p.z]],
  baixo: (u, X) => [volta(X.p, X.g + X.s * (0.5 - 0.15 * u), 3.5 - 0.5 * u, 0.3 + 0.2 * u), [X.p.x, X.p.y + 1.25 + 0.45 * u + X.y, X.p.z]],
  roda: (u, X) => [volta(X.p, X.g + X.s * (2.3 - 1.75 * sai(u)), 3.7 - 0.9 * u, 0.85 + 0.55 * u), [X.p.x, X.p.y + 1.25, X.p.z]],
  maos: (u, X) => [volta(X.p, X.g + X.s * (1.3 - 0.35 * u), 2.15 - 0.4 * u, 1.35 - 0.1 * u), [X.p.x + sin(X.g) * 0.35, X.p.y + 1.2, X.p.z + cos(X.g) * 0.35]],
  ombro: (u, X) => [volta(X.p, X.g + PI - X.s * 0.42, 3.4 + 2 * sai(u), 1.35 + 0.55 * u), [X.c.x, X.c.y + X.h * 0.55, X.c.z]],
  longe: (u, X) => { const mx = X.p.x * 0.45 + X.c.x * 0.55, mz = X.p.z * 0.45 + X.c.z * 0.55; return [volta({ x: mx, y: X.c.y, z: mz }, X.g + X.s * (1.75 - 0.35 * u), 8.2 + X.h * 0.5 + 1.8 * sai(u), 1.1 + 0.9 * u), [mx, X.c.y + X.h * 0.5, mz]]; },
  ceu: (u, X) => { const q = suave(prende(u * 1.25 - 0.1, 0, 1)); return [volta(X.p, X.g + PI - X.s * 0.5, 3.2 + 1.6 * u, 0.55 + 0.5 * u), [X.c.x, X.c.y + X.h * (1.05 - 0.75 * q), X.c.z]]; },
  gira: (u, X) => [volta(X.p, X.g + X.s * (1.05 - 0.8 * u), 5.2 + X.h * 0.35 + 1.3 * sai(u), 0.55 + 0.9 * u), [X.p.x, X.p.y + X.h * 0.42, X.p.z]],
  alto: (u, X) => [volta(X.c, X.g + PI + X.s * 0.35, 6.8 - 0.8 * u, 8.4 - 1.6 * u), [X.c.x, X.c.y + 0.2, X.c.z]],
};
/** Cada Arte: pose, planos da invocação [nome, segundos], planos do que nasce [nome, segundos, passo do tempo], altura do que nasce e a que distância. */
const CENAS = {
  singular: ['palma', [['maos', 0.62], ['roda', 0.75]], [['longe', 1.35, 0.8]], 3.4, 6], olhar: ['aponta', [['baixo', 0.75]], [['ceu', 1.2, 0.8]], 13, 9], gravidade: ['ergue', [['baixo', 0.95]], [['longe', 1.25, 0.75]], 4.2, 5],
  sentenca: ['crava', [['rosto', 0.9]], [['ceu', 1.0, 0.55]], 7, 5], leviata: ['crava', [['baixo', 0.9]], [['longe', 1.2, 0.7]], 2.6, 8], elo: ['aponta', [['rosto', 0.8]], [['ombro', 0.9, 0.8]], 2, 7],
  calice: ['reza', [['rosto', 0.95]], [['gira', 1.15, 0.85]], 2.4, 0], aegis: ['varre', [['maos', 0.8]], [['gira', 1.0, 0.75]], 3.2, 0], inverno: ['varre', [['rosto', 0.8]], [['longe', 1.1, 0.65]], 3, 4],
  relogio: ['reza', [['rosto', 0.95]], [['ceu', 1.6, 0.9]], 6, 8], selo: ['aponta', [['maos', 0.75]], [['alto', 1.75, 1.05]], 2, 7], asas: ['reza', [['baixo', 0.95]], [['gira', 1.4, 0.8]], 4, 0],
  zenite: ['ergue', [['rosto', 0.7]], [['baixo', 1.1, 1.35], ['longe', 1.15, 0.72]], 4.5, 9], serpes: ['ergue', [['baixo', 0.9]], [['alto', 0.7, 0.8], ['longe', 0.95, 0.7]], 4, 5], fenda: ['aponta', [['rosto', 0.75]], [['ceu', 1.35, 1.5], ['longe', 1.2, 0.75]], 6, 11],
  vendaval: ['varre', [['roda', 0.9]], [['ombro', 1.0, 0.7]], 6, 5], coro: ['ergue', [['rosto', 0.9]], [['alto', 0.75, 0.8], ['longe', 0.7, 0.8]], 2.2, 6], corvos: ['ergue', [['roda', 0.95]], [['gira', 1.1, 0.7]], 3.6, 0],
  lancas: ['aponta', [['baixo', 0.9]], [['ceu', 1.5, 0.75]], 9, 8], mare: ['varre', [['maos', 0.85]], [['longe', 1.15, 0.65]], 3.2, 6], sino: ['reza', [['rosto', 0.8]], [['gira', 1.3, 0.8]], 7.5, 0],
  cometa: ['aponta', [['baixo', 0.9]], [['ceu', 1.35, 0.9]], 14, 10], aurora: ['reza', [['rosto', 0.9]], [['gira', 1.15, 0.8]], 5, 0],
};
const ENTRA = 0.16, VOLTA = 0.42;

export class CenaArte {
  constructor(jogo, calmo) {
    this.j = jogo; this.calmo = calmo; this.modo = 'sempre'; this.forca = false; this.l = null; this.w = 0; this.sai = 0; this.a = new T.Vector3(); this.b = new T.Vector3(); this.q = new T.Quaternion(); this.m = new T.Matrix4(); this.cima = new T.Vector3(0, 1, 0);
    const s = (this.dom = el('section', 'cearte')); s.hidden = true; s.setAttribute('aria-hidden', 'true'); this.nome = el('b'); s.append(el('i'), el('i'), this.nome); document.body.append(s); s.addEventListener('pointerdown', (e) => { e.preventDefault(); this.salta(); });
  }
  get corre() { return !!this.l; }
  /** Verdadeiro enquanto a força se junta: o mundo está quase parado e só quem lança se mexe. */
  get junta() { return !!this.l && !this.l[this.i]?.solta; }
  /** Toma conta do lançamento. `larga` solta a Arte a meio da cena. Devolve falso quando não há cena a fazer. */
  abre(h, k, larga) {
    const C = CENAS[k], j = this.j; if (this.solto || !C || this.modo === 'nunca' || this.calmo || (j.manual && !this.forca) || h.sela || h.noAr || h.hp <= 0 || this.l || j.filme.corre || j.parado || j.p.fase === 'menu') return false;
    const [pose, A, B, alto, d] = C, curto = this.modo === 'curtas', p = h.p, alvo = h.alvo?.hp > 0 && hypot(h.alvo.p.x - p.x, h.alvo.p.z - p.z) < 16 ? h.alvo : null, c = d ? (alvo ? { x: alvo.p.x, z: alvo.p.z } : { x: p.x + sin(h.rumo) * d, z: p.z + cos(h.rumo) * d }) : { x: p.x, z: p.z }; c.y = j.cena.sol.chao({ ...c, y: p.y + 1.4 }); if (alvo) h.rumo = Math.atan2(c.x - p.x, c.z - p.z);
    this.l = [...(curto ? [[A.at(-1)[0], 0.5]] : A).map(([n, t]) => ({ n, t, v: 0.55, s: 0.03 })), ...(curto ? B.slice(-1) : B).map(([n, t, v]) => ({ n, t: curto ? min(t, 0.8) : t, v, s: v, solta: true }))];
    this.k = k; this.pose = pose; this.larga = larga; this.tA = this.l.reduce((n, q) => n + (q.solta ? 0 : q.t), 0); this.tB = this.l.reduce((n, q) => n + (q.solta ? q.t : 0), 0); this.X = { p, g: h.rumo, c, s: 1, h: alto, y: pose === 'reza' ? -0.42 : 0 }; this.t = this.tt = 0; this.i = -1; this.fez = false; this.sai = 0; this.w = 0; this.luz = ARTES[k].luz; this.cor = ARTES[k].cor;
    const m = max(...this.luz) || 1; this.tom = this.luz.map((v) => 0.1 + 0.16 * (v / m)); this.nome.textContent = ARTES[k].nome; this.dom.hidden = false; void this.dom.offsetWidth; this.dom.classList.add('v'); document.body.classList.add('emcena'); this.#plano(0);
    j.cena.arc.q('selo', { x: p.x, y: p.y + 0.12, z: p.z }, { w: 4.6, dir: [0, 1, 0], x: 3, cor: this.luz, dur: this.tA * 0.62 + 0.25, vr: 1.4 }); this.F = j.cena.campo.puxa({ x: p.x, y: p.y + 1.6, z: p.z }, 6.5, 0.32, { dur: this.tA + 0.05, giro: 0.7, sobe: 0.35, treme: 0.45 }); j.cena.campo.levanta(this.F, 9); j.diz('cenaArte', { p, k, t: this.tA }); return true;
  }
  /** Escolhe o lado de onde se vê melhor e começa o plano. */
  #plano(i) {
    const P = this.l[i], X = this.X, sol = this.j.cena.sol; this.i = i; this.t = 0; if (P.solta && !this.fez) this.#solta();
    const v = [1, -1].map((s) => { X.s = s; let n = 1; for (const u of [0.1, 0.9]) { const [a, b] = PLANOS[P.n](u, X); n = min(n, sol.vista({ x: b[0], y: max(b[1], X.p.y + 0.9), z: b[2] }, { x: a[0], y: a[1], z: a[2] })); } return n; }); X.s = v[1] > v[0] + 0.08 ? -1 : 1; this.corta = true;
  }
  #solta() { if (this.fez) return; this.fez = true; const j = this.j, V = j.cena.veu, L = this.luz, m = max(...L) || 1; if (this.F?.on) this.F.on = false; V.fr = (L[0] / m) * 0.22; V.fg = (L[1] / m) * 0.22; V.fb = (L[2] / m) * 0.22; this.solto = true; try { this.larga?.(); j.diz('cenaSolta', { p: this.X.p, k: this.k }); } finally { this.solto = false; } this.larga = null; }
  /** Passa à frente: a Arte sai na mesma, a câmara volta a quem joga. */
  salta(ja = false) { if (!this.l || (!ja && this.tt < 0.2)) return; this.#solta(); this.#acaba(); }
  #acaba() { this.l = null; this.sai = VOLTA; this.dom.classList.remove('v'); document.body.classList.remove('emcena'); setTimeout(() => { if (!this.l) this.dom.hidden = true; }, 260); if (this.F) this.F.on = false; }
  limpa() { if (this.l) { this.larga = null; this.fez = true; this.#acaba(); } this.sai = 0; }
  /** Um quadro da cena, no tempo verdadeiro. Devolve a que passo anda a partida (`s`) e o que se vê (`v`). */
  passo(dt) {
    const j = this.j, h = j.heroi, P = this.l[this.i], X = this.X; this.t += dt; this.tt += dt; h.imune = max(h.imune, 0.25); if (h.hp <= 0) { this.limpa(); return { s: 1, v: 1 }; }
    const V = j.cena.veu, f = P.solta ? 0.34 * (1 - min(1, (this.tt - this.tA) / this.tB)) : 0.8 * min(1, this.tt * 4); if (f > V.k) { V.k = f; [V.r, V.g, V.b] = this.tom; }
    if (!P.solta) this.#junta(dt, min(1, this.tt / this.tA)); 
    if (this.t >= P.t) { if (this.i + 1 < this.l.length) this.#plano(this.i + 1); else { this.#acaba(); return { s: 1, v: 1 }; } } return this.l[this.i];
  }
  /** Luz a correr para as mãos, pó a subir, o chão a brilhar. */
  #junta(dt, u) {
    const j = this.j, h = j.heroi, e = j.cena.efe, L = this.luz, p = h.p, m = h.maoLivre(); j.artes.luze({ x: p.x + sin(h.rumo) * 1.3, y: p.y - 0.9, z: p.z + cos(h.rumo) * 1.3 }, this.cor, 0.32 + u * 0.34);
    this.fx = (this.fx ?? 0) + dt * (40 + 70 * u); while (this.fx > 1) { this.fx--; const a = sorte(0, 6.28), r = sorte(0.8, 1.9), y = sorte(-0.8, 0.8); e.solta(m.x + cos(a) * r, m.y + y, m.z + sin(a) * r, 1, L, { f: r * 4.2, tam: 0.045 + 0.03 * u, forma: 1, vida: 0.26, g: 0, sobe: -y * 0.4, rumo: [-cos(a), -sin(a)], trava: 0 }); }
    if (Math.random() < dt * 34) { const a = sorte(0, 6.28), r = sorte(0.6, 2.3); e.solta(p.x + cos(a) * r, p.y + 0.05, p.z + sin(a) * r, 1, Math.random() < 0.55 ? L : [0.2, 0.18, 0.15], { f: 0.15, tam: sorte(0.03, 0.08), vida: 1.1, sobe: 2.6, g: -0.6, forma: Math.random() < 0.5 ? 1 : 3 }); }
    if ((this.nu = (this.nu ?? 0) - dt) <= 0) { this.nu = 0.075; j.cena.arc.q('nucleo', m, { w: 0.18 + 0.36 * u, cor: L, a: 0.5, dur: 0.12, segue: () => h.maoLivre() }); if (u > 0.72 && !this.an) { this.an = true; j.cena.arc.q('anel', { x: p.x, y: p.y + 1.1, z: p.z }, { w: 7, cor: L, dur: 0.2, g0: 1, modo: 0 }); } } if (u < 0.1) this.an = false;
  }
  posa(f) { if (this.l) { const B = this.l[this.i].solta; posaCena(f, this.pose, B ? 1 : 0, B ? (this.tt - this.tA) / this.tB : this.tt / this.tA); return true; } return false; }
  /** Leva a câmara do jogo para o enquadramento da cena, e devolve-a no fim sem salto. */
  filma(cam, dt) {
    const X = this.X; if (!this.l && this.sai <= 0) return; if (this.l) { const P = this.l[this.i], sol = this.j.cena.sol, [a, b] = PLANOS[P.n](prende(this.t / P.t, 0, 1), X), o = { x: b[0], y: max(b[1], X.p.y + 0.9), z: b[2] }, v = sol.vista(o, { x: a[0], y: a[1], z: a[2] }), q = v < 1 ? max(0.12, v * 0.94) : 1; this.a.set(o.x + (a[0] - o.x) * q, o.y + (a[1] - o.y) * q, o.z + (a[2] - o.z) * q); this.a.y = max(this.a.y, sol.alt(this.a.x, this.a.z) + 0.24); this.b.set(...b); this.w = this.i > 0 ? 1 : min(1, this.w + dt / ENTRA); } else { this.sai -= dt; this.w = max(0, this.sai / VOLTA); }
    const e = suave(this.w), t = this.j.camara, k = (t.abalo ?? 0) ** 2 * (t.treme ?? 1) * 0.1; this.q.setFromRotationMatrix(this.m.lookAt(this.a, this.b, this.cima)); cam.position.lerp(this.a, e); if (k > 0) { cam.position.x += sorte(-k, k); cam.position.y += sorte(-k, k); } cam.quaternion.slerp(this.q, e); const fov = (t.fovB ?? 56) - 8 * e; if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
}
export const TEM_CENA = (k) => k in CENAS;
