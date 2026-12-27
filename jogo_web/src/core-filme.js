// core-filme.js — as cenas de cinema: planos com câmara própria, legendas, título e passagem a negro. A partida fica parada enquanto correm.
import * as T from 'three';
import { alt } from './core-mapa.js';
import { SOMBRA } from './core-cenas-fio.js';

const suave = (t) => t * t * (3 - 2 * t), PASSA = 0.55;
const el = (t, i, c) => { const e = document.createElement(t); if (i) e.id = i; if (c) e.className = c; return e; };
/** Ponto com a altura contada a partir do chão. Com `true` no fim, a altura é a do mundo. */
const ponto = ([x, y, z, mundo], v) => v.set(x, mundo ? y : Math.max(alt(x, z), -0.75) + y, z);

/**
 * Plano: `t` segundos, `de`/`ate` da câmara, `olha`/`olhaAte`, `ceu` (nome da paleta), `fase` e `noite` do céu, `foco` [x, z] que o mundo ergue, `perto` aproxima a lente, `grade` põe a grade a uma altura (0 em baixo),
 * `fala` e `quem` da legenda, `titulo` e `sub`, `antes(j)` uma vez, `segue(j, t, dt)` a cada quadro.
 */
export class Filme {
  constructor(jogo, cam, muda = () => {}) {
    this.j = jogo; this.cam = cam; this.muda = muda; this.l = null; this.a = new T.Vector3(); this.b = new T.Vector3(); this.o = new T.Vector3(); this.q = new T.Vector3(); this.foco = { x: 0, y: 0, z: 0 };
    const s = (this.dom = el('section', 'filme')); s.hidden = true; s.setAttribute('aria-label', 'Cena'); this.preto = el('div', 'fpr'); this.tit = el('div', 'fti'); this.tit.append(el('b'), el('span')); this.leg = el('p', 'fle'); this.leg.setAttribute('aria-live', 'polite'); this.leg.append(el('b'), el('span')); const bt = el('button', 'fsa', 's'); bt.textContent = 'Saltar'; bt.onclick = () => this.salta(); s.append(el('i', 'fb1'), el('i', 'fb2'), this.preto, this.tit, this.leg, bt); document.body.append(s); this.bt = bt;
  }
  get corre() { return !!this.l; }
  /** Uma cena do passado: quem vive hoje no sítio sai do plano. */
  get so() { return !!this.l?.so; }
  /** Começa uma cena. `fim` corre quando acaba ou é saltada; `calma` deixa a câmara parada em cada plano. */
  toca(planos, fim, calma = false) { if (this.l) this.#acaba(); this.l = planos; this.i = -1; this.j.cena.semVeu = true; this.fim = fim; this.calma = calma; this.ceuAntes = this.j.cena.nomePal; const h = this.j.heroi; this.voltaA = { x: h.p.x, y: h.p.y, z: h.p.z, r: h.rumo }; this.preto.style.opacity = 1; this.dom.hidden = false; this.muda(true); this.#plano(0); this.bt.focus({ preventScroll: true }); }
  salta() { if (this.l) this.#acaba(); }
  #plano(i) {
    const P = this.l[i]; this.i = i; this.t = 0; this.espera = 5; const j = this.j; if (!P) return this.#acaba(); this.l[i - 1]?.depois?.(j); this.p = { ...j.p, fase: P.fase ?? j.p.fase, noite: P.noite ?? j.p.noite, fogos: P.fogos ?? j.p.fogos, gradeAlt: P.grade ?? j.p.gradeAlt }; this.#lente(P.perto ?? 1); const f = P.foco ?? [P.olha[0], P.olha[2]]; this.foco = { x: f[0], y: Math.max(alt(f[0], f[1]), 0), z: f[1] }; P.antes?.(j); if (P.ceu !== undefined) j.cena.paleta(P.ceu, true); this.#olha(P, 0); j.cena.cidade.pressa = 8;
    for (let n = 0; n < 2; n++) j.cena.anima(2.4, this.cam, this.foco, this.p); this.leg.classList.remove('v'); this.tit.classList.remove('v'); if (P.titulo) { this.tit.children[0].textContent = P.titulo; this.tit.children[1].textContent = P.sub ?? ''; } this.leg.children[0].textContent = P.quem ?? ''; this.leg.children[1].textContent = P.fala ?? '';
  }
  /** Aproxima a imagem sem mexer a câmara. Ao alto há menos largura: aproxima menos. */
  #lente(z) { const c = this.cam, q = c.aspect < 1 ? 1 + (z - 1) * 0.3 : z; if (c.zoom !== q) { c.zoom = q; c.updateProjectionMatrix(); } }
  #olha(P, t) { const k = this.calma ? 0.5 : P.reto ? t : suave(t) * 0.6 + t * 0.4; ponto(P.de, this.a).lerp(ponto(P.ate ?? P.de, this.q), k); this.a.y = Math.max(this.a.y, alt(this.a.x, this.a.z) + 0.35); ponto(P.olha, this.o).lerp(ponto(P.olhaAte ?? P.olha, this.q), k); this.cam.position.copy(this.a); this.cam.up.set(0, 1, 0); this.cam.lookAt(this.o); }
  /** Um quadro da cena: substitui a câmara do jogo. */
  passo(dt) {
    const P = this.l?.[this.i]; if (!P) return; if (this.espera > 0) { this.espera--; this.#olha(P, 0); P.segue?.(this.j, 0, dt); return; } this.t += Math.min(dt, 0.08); const f = Math.min(this.t / PASSA, (P.t - this.t) / PASSA, 1), ult = this.i === this.l.length - 1; this.preto.style.opacity = 1 - suave(Math.max(0, f)); this.#olha(P, Math.min(1, this.t / P.t)); P.segue?.(this.j, this.t, dt);
    this.leg.classList.toggle('v', !!P.fala && this.t > 0.7 && this.t < P.t - 0.6); this.tit.classList.toggle('v', !!P.titulo && this.t > 0.9 && (ult || this.t < P.t - 0.6)); if (this.t >= P.t) this.#plano(this.i + 1);
  }
  #acaba() { const f = this.fim, h = this.j.heroi, v = this.voltaA; this.l[Math.min(this.i, this.l.length - 1)]?.depois?.(this.j); this.l = this.p = this.fim = null; this.#lente(1); this.j.cena.semVeu = false; h.p.x = v.x; h.p.y = v.y; h.p.z = v.z; h.rumo = v.r; h.f.rumo = null; this.j.cena.paleta(this.ceuAntes, true); this.j.camara.renova(h.rumo); this.dom.hidden = true; this.leg.classList.remove('v'); this.tit.classList.remove('v'); this.j.cena.cidade.pressa = 8; this.muda(false); for (let n = 0; n < 2; n++) this.j.cena.anima(2.4, this.cam, h.p, this.j.p); f?.(); }
}

const CHEIOS = [90, 90, 90, 90, 90];
/** A abertura de uma partida nova. */
export function abertura(j) {
  const marcha = [];
  return [
    { t: 7.5, fase: 'dia', ceu: 'dia2', foco: [-786, 1262], de: [-744, 3.2, 1231], ate: [-750, 2.2, 1238], olha: [-788, 2.2, 1266], olhaAte: [-790, 4, 1270], fala: 'Houve uma casa no fundo da água onde se ensinava o lume a quem não tinha medo do escuro.' },
    { t: 7.5, fase: 'noite', noite: 3, ceu: 3, foco: [84, 1390], de: [66, 2.6, 1316], ate: [68, 4.6, 1322], olha: [86, 13, 1390], olhaAte: [85, 17, 1390], fala: 'Ausenda era a mestra dos mestres. Quando a filha se afogou, tocou o sino do fundo para a chamar de volta.' },
    { t: 7, fase: 'preparo', noite: 4, ceu: 'dia4', foco: [40, 542], de: [84, 3, 496], ate: [70, 1.4, 510], olha: [38, 2, 545], olhaAte: [36, 6, 552], fala: 'Quem respondeu foi o mar. E trouxe todos os que tinha.' },
    { t: 8, fase: 'noite', noite: 3, ceu: 3, fogos: [90, 90, 90, 0, 0], foco: [0, 44], de: [1.3, 0.9, 46.5], ate: [-1.2, 2.1, 49], olha: [0, 1.4, 20], olhaAte: [0, 3.4, 5], fala: 'Caíram as torres, as aldeias, as estradas. Ficou uma porta.',
      antes: () => { Object.assign(j.heroi.p, { x: 0, y: 0, z: 7 }); j.heroi.rumo = 0; for (let i = 0; i < 7; i++) { const b = j.bestas.nasce(['afogado', 'afogado', 'enforcado', 'rastejo'][i % 4], (i % 3 - 1) * 1.9 + (i % 2) * 0.5, 42 - i * 3.4, false); if (b) { b.rumo = Math.PI; b.f.rumo = Math.PI; marcha.push(b); } } }, segue: (_, t, dt) => { for (const b of marcha) { b.p.z -= 0.9 * dt; b.v = 0.9; b.rumo = Math.PI; b.f.anda?.(dt, 0.9); } }, depois: () => { while (marcha.length) { const i = j.bestas.l.indexOf(marcha.pop()); if (i >= 0) j.bestas.tira(i); } } },
    { t: 7, fase: 'noite', noite: 3, ceu: 3, fogos: CHEIOS, foco: [0, 8], de: [1.5, 1.2, 14.2], ate: [1.1, 1.65, 12.4], olha: [-0.1, 1.3, 9], olhaAte: [0, 1.55, 9], fala: 'E tu, a guardá-la, com uma vela que nunca se apaga.', antes: () => { const h = j.heroi; Object.assign(h.p, { x: 0, y: 0, z: 9 }); h.rumo = 0; h.f.rumo = 0; } },
    { t: 7, fase: 'noite', noite: 3, ceu: 3, fogos: CHEIOS, foco: [0, 8], de: [-1.1, 1.62, 11.4], ate: [-0.7, 1.68, 10.7], olha: [0, 1.56, 9], olhaAte: [0, 1.58, 9], fala: SOMBRA[j.heroi.quem] },
    { t: 6.5, fase: 'noite', noite: 4, ceu: 4, fogos: CHEIOS, foco: [0, 60], de: [0, 5, 104], ate: [0, 12, 118], olha: [0, 9, 0], olhaAte: [0, 20, 0], titulo: 'A Calçada dos Afogados', sub: 'A jornada da vela' },
  ];
}
