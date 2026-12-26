// core-depura.js — modo de depuração: quadros por segundo, custo do desenho, entidades vivas e os volumes onde os golpes acertam.
import * as T from 'three';

/** Muda para `true` para abrir o jogo já em depuração. Também se liga em Definições, Imagem, ou com ?debug no endereço. */
export const DEBUG = false;
const MAX = 40, CORES = { heroi: 0x7fe0ff, besta: 0xff5a44, vergada: 0xffd24a, gente: 0x86e08a };

export class Depura {
  constructor(jogo, r, caixa) { this.j = jogo; this.r = r; this.caixa = caixa; this.on = false; this.t = 0; this.q = 0; this.ms = 0; this.pior = 0; }
  liga(on) { if (this.on === on) return; this.on = on; this.caixa.hidden = !on; this.r.info.autoReset = !on; if (on && !this.g) this.#faz(); if (this.g) this.g.visible = on; }
  /** Um cilindro de linhas por corpo, com o raio e a altura que o combate usa mesmo. */
  #faz() {
    const p = [], N = 20; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2; for (const y of [0, 1]) p.push(Math.cos(a), y, Math.sin(a), Math.cos(b), y, Math.sin(b)); if (i % 5 === 0) p.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 1, Math.sin(a)); } p.push(0, 0.5, 0, 0, 0.5, 1.6);
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)); this.m = Object.fromEntries(Object.entries(CORES).map(([k, c]) => [k, new T.LineBasicMaterial({ color: c, depthTest: false, transparent: true, fog: false })])); this.g = new T.Group(); this.l = Array.from({ length: MAX }, () => { const x = new T.LineSegments(g, this.m.besta); x.frustumCulled = false; x.renderOrder = 20; x.visible = false; this.g.add(x); return x; }); this.j.cena.s.add(this.g);
  }
  /** Antes de desenhar: põe cada volume no corpo a que pertence. */
  antes() {
    if (!this.on) return; this.r.info.reset(); const j = this.j, h = j.heroi; let i = 0; const poe = (p, r, a, rumo, m) => { const x = this.l[i++]; if (!x) return; x.visible = true; x.material = this.m[m]; x.position.set(p.x, p.y ?? 0, p.z); x.scale.set(r, a, r); x.rotation.y = rumo ?? 0; };
    poe(h.p, h.p.raio ?? 0.3, 1.8, h.rumo, 'heroi'); for (const b of j.bestas.vivas) if (Math.hypot(b.p.x - h.p.x, b.p.z - h.p.z) < 45) poe(b.p, b.c.raio, b.c.h, b.rumo, b.verg > 0 ? 'vergada' : 'besta'); for (; i < MAX; i++) this.l[i].visible = false;
  }
  /** Depois de desenhar: junta os tempos e escreve o quadro duas vezes por segundo. */
  depois(dt, extra) {
    if (!this.on) return; this.q++; this.ms += dt * 1000; this.pior = Math.max(this.pior, dt * 1000); if ((this.t += dt) < 0.5) return; const j = this.j, B = j.bestas, R = this.r.info, E = j.cena.efe; let part = 0; for (let i = 0; i < E.n; i++) if (E.L[i * 4] > 0) part++; const livres = Object.values(B.livres).reduce((a, l) => a + l.length, 0), p = j.heroi.p;
    this.caixa.textContent = [`${Math.round(this.q / this.t)} fps   média ${(this.ms / this.q).toFixed(1)} ms   pior ${this.pior.toFixed(0)} ms`, extra, `${R.render.calls} chamadas   ${(R.render.triangles / 1000).toFixed(0)} mil triângulos`, `inimigos ${B.vivas.length}   à espera ${livres}   partículas ${part}/${E.n}`, `geometrias ${R.memory.geometries}   texturas ${R.memory.textures}`, `fase ${j.p.fase}${j.parado ? ' (pausa)' : ''}   ação ${j.heroi.acao ?? 'nenhuma'}`, `x ${p.x.toFixed(1)}  y ${p.y.toFixed(1)}  z ${p.z.toFixed(1)}`].join('\n'); this.t = this.q = this.ms = this.pior = 0;
  }
}
