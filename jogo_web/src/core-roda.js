// core-roda.js — a roda de escolha: feitiços no anel de dentro, dons no do meio e artes no de fora. Abre-se mantendo «trocar» e escolhe-se com o dedo, o rato ou o manípulo.
import { icone } from './core-iluminura.js';
import { FEITICOS } from './entities-feiticos.js';
import { DONS, ORDEM } from './quest-dons.js';
import { ORDEM_ARTES } from './quest-artes.js';

/** Raio dos ícones e limites de cada anel, com dois e com três anéis. */
const DOIS = { r: [58, 101], b: [36, 79, 124] }, TRES = { r: [43, 75, 107], b: [26, 59, 91, 124] }, ABRE = 0.24;
const cor = (c) => `#${c.toString(16).padStart(6, '0')}`;
export class Roda {
  constructor(jogo) {
    this.j = jogo; this.aberta = false; this.t = 0; this.x = this.y = 0; this.e = null; const d = (this.dom = document.createElement('div')); d.id = 'roda'; d.hidden = true; d.innerHTML = '<div class="ro"><svg viewBox="-128 -128 256 256" aria-hidden="true"><circle r="124" class="f"/><g class="an"></g><path class="s" d=""/></svg><div class="ri"></div></div><div class="rt"><b></b><i></i><span></span></div>'; document.querySelector('#hud').append(d); this.seta = d.querySelector('.s'); this.ics = d.querySelector('.ri'); this.tx = d.querySelector('.rt');
  }
  #monta() {
    const V = this.j.feiticos, D = this.j.dons, W = this.j.artes; this.A = W.sabidos.length ? TRES : DOIS; this.dom.classList.toggle('tres', this.A === TRES); this.dom.querySelector('.an').innerHTML = this.A.b.slice(0, -1).map((r, i) => `<circle r="${r}" class="${i ? 'm' : 'c'}"/>`).reverse().join(''); this.l = []; const S = V.sabidos, poe = (k, F, anel, i, n, sabe) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2, r = this.A.r[anel], e = document.createElement('div'); e.className = sabe ? '' : 'nao'; e.style.cssText = `left:${128 + Math.cos(a) * r}px;top:${128 + Math.sin(a) * r}px;--c:${cor(F.cor)}`; e.innerHTML = sabe ? icone(F.icone ?? k) : ''; this.ics.append(e); this.l.push({ k, F, anel, a, n, e, sabe }); };
    this.ics.textContent = ''; S.forEach((k, i) => poe(k, FEITICOS[k], 0, i, S.length, true)); ORDEM.forEach((k, i) => poe(k, DONS[k], 1, i, ORDEM.length, D.sabe(k))); if (this.A === TRES) ORDEM_ARTES.forEach((k, i) => poe(k, DONS[k], 2, i, ORDEM_ARTES.length, W.sabe(k)));
  }
  passo(dt, e) {
    const j = this.j, tem = e.segura.has('trocar') || (e.segura.has('cruzD') && !j.caravana.chamavel), pode = j.heroi.hp > 0 && !j.parado && !j.filme.corre && j.feiticos.sabidos.length + j.dons.sabidos.length + j.artes.sabidos.length > 1;
    if (tem) { this.t += dt; if (!this.aberta && this.t > ABRE && pode) { this.aberta = true; this.x = this.y = 0; this.e = null; this.#monta(); this.dom.hidden = false; j.diz('rodaAbre', {}); this.#mostra(this.l.find((q) => !q.anel && q.k === j.feiticos.uso) ?? this.l.find((q) => q.k === j.dons.uso), true); } } else { if (this.aberta) this.#fecha(); else if (this.t > 0 && this.t <= ABRE + 0.1) e.pedidos.add('trocarJa'); this.t = 0; }
    if (!this.aberta) return; if (!pode) return this.#fecha(true); this.x += e.ox * 210; this.y += e.oy * 250; e.ox = e.oy = 0; this.#escolhe();
  }
  /** Arrastar o dedo a partir do botão, em pontos do ecrã. */
  puxa(dx, dy) { this.x = dx * 1.35; this.y = dy * 1.35; }
  #escolhe() {
    let r = Math.hypot(this.x, this.y); if (r > 124) { this.x *= 124 / r; this.y *= 124 / r; r = 124; } if (r < (this.A === TRES ? 15 : 18)) return; const a = Math.atan2(this.y, this.x); let q = null, m = 9; const B = this.A.b; let anel = 0; while (anel < B.length - 2 && r > B[anel + 1]) anel++; if (!this.l.some((o) => o.anel === anel && o.sabe)) anel = [1, 2, 0].find((i) => this.l.some((o) => o.anel === i && o.sabe)) ?? 0; for (const o of this.l) { if (o.anel !== anel || !o.sabe) continue; const d = Math.abs(Math.atan2(Math.sin(o.a - a), Math.cos(o.a - a))); if (d < m) { m = d; q = o; } } if (q && (m < 0.7 || !q.anel) && q !== this.e) { this.#mostra(q); this.j.diz('rodaPassa', {}); }
  }
  #mostra(q, so = false) {
    if (!q) return; if (!so) this.e = q; for (const o of this.l) o.e.classList.toggle('e', o === q); const w = Math.PI / q.n, r0 = this.A.b[q.anel] + 1, r1 = this.A.b[q.anel + 1] - 1, P = (r, a) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`, g = Math.min(w, 1.5) - 0.02; this.seta.setAttribute('d', `M${P(r0, q.a - g)}L${P(r1, q.a - g)}A${r1} ${r1} 0 ${g > 1.57 ? 1 : 0} 1 ${P(r1, q.a + g)}L${P(r0, q.a + g)}A${r0} ${r0} 0 ${g > 1.57 ? 1 : 0} 0 ${P(r0, q.a - g)}Z`); this.seta.style.fill = cor(q.F.cor);
    const [b, i, s] = this.tx.children; b.textContent = q.F.nome; i.textContent = q.F.arte ? `Arte. Volta em ${Math.round(q.F.espera * (this.j.artes.ressoa(q.k) ? 0.7 : 1))} s${this.j.artes.ressoa(q.k) ? ', em ressonância' : ''}` : q.anel ? `Dom. Gasta ${q.F.custo} de Fulgor` : `Feitiço. Volta em ${q.F.espera} s`; s.textContent = q.F.diz;
  }
  #fecha(nada = false) { this.aberta = false; this.dom.hidden = true; const q = this.e; this.e = null; if (!nada && q) q.anel ? this.j.dons.escolhe(q.k) : this.j.feiticos.troca(q.k); }
}
