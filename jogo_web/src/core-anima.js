// core-anima.js — movimento da interface com GSAP: ecrãs que entram e saem, contadores, avisos e botões. Só mexe em transformações e opacidade.

const FONTE = 'https://cdn.jsdelivr.net/npm/gsap@3.15.1/index.js';

export class Anima {
  /** `calmo`: quem pede menos movimento vê tudo no sítio, sem animação. Sem GSAP o jogo funciona igual. */
  constructor(calmo) { this.calmo = calmo; this.g = null; this.saida = null; }
  async liga() { if (this.calmo) return; try { this.g = (await import(FONTE)).gsap; this.g.config({ nullTargetWarn: false }); this.#botoes(); } catch { this.g = null; } }
  /** Um ecrã entra: o título primeiro, o resto em escada. */
  entra(e) { const g = this.g; if (!g || !e) return; if (this.saida?.e === e) this.#larga(); const l = [...e.children].filter((x) => !x.hidden && x.tagName !== 'CANVAS'); if (!l.length) return; g.killTweensOf(l); g.fromTo(l, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.34, ease: 'power3.out', stagger: { amount: 0.16 }, clearProps: 'transform,opacity' }); }
  /** O ecrã que fecha apaga-se por cima do jogo, já sem receber toques: a lógica trata-o logo como fechado. */
  sai(e) { const g = this.g; if (!g || !e) return; this.#larga(); e.classList.add('sai'); this.saida = { e, t: g.to(e, { opacity: 0, duration: 0.2, ease: 'power2.in', onComplete: () => this.#larga() }) }; }
  #larga() { const s = this.saida; if (!s) return; this.saida = null; s.t.kill(); s.e.classList.remove('sai'); this.g.set(s.e, { clearProps: 'opacity' }); }
  /** O HUD volta das margens quando se retoma a partida. */
  hud(raiz) { const g = this.g; if (!g) return; const de = [['#cima', { y: -18 }], ['#dd', { x: 26 }], ['#ee', { x: -26 }]]; for (const [s, v] of de) { const e = raiz.querySelector(s); if (e) g.fromTo(e, { ...v, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.38, ease: 'power3.out', clearProps: 'transform,opacity', overwrite: true }); } }
  /** Um número do HUD que mudou salta: dourado quando sobe, vermelho quando desce. */
  pulso(e, sobe) { const g = this.g; if (!g || !e || e.offsetParent === null) return; g.fromTo(e, { scale: 1.55, color: sobe ? '#ffd98a' : '#ff8a70' }, { scale: 1, color: '#e9dfc6', duration: 0.55, ease: 'back.out(2.2)', clearProps: 'transform,color', overwrite: true }); }
  /** Conta de zero até ao valor. O texto final é sempre o verdadeiro, mesmo que a animação seja cortada. */
  conta(e, v, i = 0) { const g = this.g, diz = (n) => { e.textContent = Math.round(n).toLocaleString('pt-BR'); }; if (!g || !(v > 0)) return diz(v); const o = { n: 0 }; diz(0); g.to(o, { n: v, duration: Math.min(1.3, 0.45 + v / 900), delay: 0.2 + i * 0.05, ease: 'power2.out', onUpdate: () => diz(o.n), onComplete: () => diz(v), onInterrupt: () => diz(v) }); }
  /** Um cartão ou aviso que aparece de lado. */
  chega(e, x = -22) { this.g?.fromTo(e, { x, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3, ease: 'back.out(1.5)', clearProps: 'transform,opacity', overwrite: true }); }
  #botoes() { const g = this.g; if (!g) return; const alvo = (e) => e.target.closest?.('.pg button:not(:disabled)'); let b = null; const solta = () => { if (b) g.to(b, { scale: 1, duration: 0.36, ease: 'back.out(2.6)', clearProps: 'transform', overwrite: 'auto' }); b = null; }; addEventListener('pointerdown', (e) => { solta(); b = alvo(e); if (b) g.to(b, { scale: 0.95, duration: 0.08, ease: 'power2.out', overwrite: 'auto' }); }, { passive: true, capture: true }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, solta, { passive: true, capture: true }); }
}
