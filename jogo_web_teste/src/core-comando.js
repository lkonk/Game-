// core-comando.js — comandos (GameSir, Switch, Xbox, PlayStation): lê o aparelho, traduz para ações do jogo, escolhe os símbolos certos e anda pelos menus.
// O navegador entrega os botões por posição (0 = o de baixo). O perfil só muda o nome que se mostra; quem tiver o rótulo trocado liga "Trocar A com B".

/** Botão físico, por posição, para ação lógica. O 7 (gatilho direito) é correr, lido à parte. */
export const BOTAO = { 0: 'usar', 1: 'esquivar', 2: 'golpe', 3: 'saltar', 4: 'defender', 5: 'habil', 6: 'empurrar', 7: 'correr', 8: 'mapa', 9: 'pausa', 10: 'cavalo', 11: 'alvo', 12: 'curar', 13: 'mochila', 14: 'cruzE', 15: 'cruzD' };
const NOMES = {
  switch: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'L3', 'R3', '↑', '↓', '←', '→'],
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', '⧉', '☰', 'LS', 'RS', '↑', '↓', '←', '→'],
  ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→'],
};
const CORES = { xbox: ['#8fd67a', '#f08a7a', '#8ab8f5', '#f3d469'], ps: ['#9fb8f0', '#f09a9a', '#e6a6da', '#8fdcc0'] };
const VOLTA = '.x,#b2,#ox,#trx,#mx,#b9,#inx', TROCA = [1, 0, 3, 2];
/** Que perfil é este aparelho, pelo nome que ele dá de si. */
export const perfilDe = (id = '') => (/054c|dualshock|dualsense|playstation|^wireless controller/i.test(id) ? 'ps' : /057e|nintendo|switch|joy-?con|pro controller|gamesir|3537|nova/i.test(id) ? 'switch' : 'xbox');

export class Comando {
  constructor() { this.escolha = 'auto'; this.troca = false; this.zona = 0.19; this.treme = true; this.ativo = false; this.antes = []; this.agora = []; this.id = ''; this.aoMudar = () => {}; this.rep = 0; this.foi = ''; addEventListener('gamepadconnected', (e) => { this.id = e.gamepad.id; this.aoMudar('liga'); }); addEventListener('gamepaddisconnected', () => { this.ativa(false); this.aoMudar('desliga'); }); }
  get perfil() { return this.escolha === 'auto' ? perfilDe(this.id) : this.escolha; }
  /** Passa a mostrar símbolos do comando, ou volta ao teclado e ao toque. */
  ativa(v) { if (this.ativo === v) return; this.ativo = v; document.body.classList.toggle('comando', v); this.aoMudar(v ? 'usa' : 'larga'); }
  /** Zona morta redonda, com o resto esticado: o andar começa em zero e não aos solavancos. */
  #pau(x = 0, y = 0, curva = 1) { const m = Math.hypot(x, y); if (m <= this.zona) return [0, 0]; const k = Math.min(1, (m - this.zona) / (0.96 - this.zona)) ** curva / m; return [x * k, y * k]; }
  /** Uma leitura por quadro; null sem comando. */
  le() {
    const g = [...(navigator.getGamepads?.() ?? [])].find((c) => c?.connected); if (!g) return null; if (g.id !== this.id) { this.id = g.id; this.aoMudar('liga'); } this.g = g; const A = g.axes, padrao = g.mapping === 'standard', b = []; for (let i = 0; i < 16; i++) { const q = g.buttons[this.troca && i < 4 ? TROCA[i] : i]; b[i] = !!q && (q.pressed || q.value > 0.35); }
    if (!padrao && A.length > 9 && Math.abs(A[9]) <= 1.01) { const h = Math.round(((A[9] + 1) * 7) / 2) % 8; b[12] ||= h === 7 || h < 2; b[15] ||= h > 0 && h < 4; b[13] ||= h > 2 && h < 6; b[14] ||= h > 4; }
    const [lx, ly] = this.#pau(A[0], A[1]), [rx, ry] = this.#pau(A[2], padrao || A.length < 6 ? A[3] : A[5], 1.5); this.antes = this.agora; this.agora = b; this.lx = lx; this.ly = ly; if (lx || ly || rx || ry || b.some(Boolean)) this.ativa(true); return { lx, ly, rx, ry, b, novo: (i) => b[i] && !this.antes[i], largou: (i) => !b[i] && this.antes[i] };
  }
  /** Nome do botão que faz esta ação neste comando. */
  glifo(a) { if (a === 'dom') return `${this.glifo('defender')}+${this.glifo('habil')}`; if (a === 'segunda') return `${this.glifo('defender')}+${this.glifo('trocar')}`; if (a === 'feitico' || a === 'recusar') a = 'cruzE'; else if (a === 'chamar' || a === 'trocar') a = 'cruzD'; else if (a === 'ok') a = 'usar'; else if (a === 'andar') return 'L'; let i = Object.keys(BOTAO).find((k) => BOTAO[k] === a); if (i === undefined) return ''; i = +i; if (this.troca && i < 4) i = TROCA[i]; return NOMES[this.perfil][i]; }
  cor(a) { let i = +(Object.keys(BOTAO).find((k) => BOTAO[k] === (a === 'ok' ? 'usar' : a)) ?? 9); if (this.troca && i < 4) i = TROCA[i]; return CORES[this.perfil]?.[i] ?? ''; }
  /** Escreve em cada `kbd[data-a]` a tecla ou o símbolo do comando. */
  rotula(raiz = document) { for (const k of raiz.querySelectorAll('kbd[data-a]')) { k.dataset.t ??= k.textContent; const t = this.ativo ? this.glifo(k.dataset.a) : k.dataset.t; if (k.textContent !== t) k.textContent = t; k.style.color = this.ativo ? this.cor(k.dataset.a) : ''; } }
  vibra(forte, fraco, ms) { if (!this.treme || !this.ativo) return; try { this.g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, forte), weakMagnitude: Math.min(1, fraco) })?.catch?.(() => {}); } catch { /* sem motor */ } }
  /** Menus: a cruz ou o manípulo levam o foco ao botão mais próximo nessa direção; em baixo carrega, à direita volta. Devolve true se tratou do quadro. */
  navega(dt, e, ecra) {
    if (!this.ativo || !ecra) { this.foi = ''; return false; } const b = this.agora, dir = b[12] || this.ly < -0.55 ? 'c' : b[13] || this.ly > 0.55 ? 'b' : b[14] || this.lx < -0.55 ? 'e' : b[15] || this.lx > 0.55 ? 'd' : ''; const l = [...ecra.querySelectorAll('button,input[type=range]')].filter((q) => !q.disabled && q.offsetParent && q.tabIndex >= 0), f = ecra.contains(document.activeElement) ? document.activeElement : null;
    if (dir !== this.foi) { this.foi = dir; this.rep = 0.38; } else if (dir && (this.rep -= dt) > 0) { if (!this.#novo(0) && !this.#novo(1)) return true; } else if (dir) this.rep = 0.12; const anda = dir && (this.rep === 0.38 || this.rep === 0.12);
    if (anda && l.length) { if (f?.type === 'range' && (dir === 'e' || dir === 'd')) { f.value = +f.value + (dir === 'd' ? 5 : -5); f.dispatchEvent(new Event('input')); } else if (!f || !l.includes(f)) l[0].focus(); else { const a = f.getBoundingClientRect(), cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2, V = { c: [0, -1], b: [0, 1], e: [-1, 0], d: [1, 0] }[dir]; let m = 1e9, o = null; for (const q of l) { if (q === f) continue; const r = q.getBoundingClientRect(), dx = Math.max(r.left - a.right, a.left - r.right, 0) * Math.sign(r.left + r.right - 2 * cx), dy = Math.max(r.top - a.bottom, a.top - r.bottom, 0) * Math.sign(r.top + r.bottom - 2 * cy), ux = (r.left + r.right) / 2 - cx, uy = (r.top + r.bottom) / 2 - cy, fr = ux * V[0] + uy * V[1]; if (fr < 4 || (V[0] ? Math.abs(dy) > Math.abs(ux) : Math.abs(dx) > Math.abs(uy) * 3)) continue; const c = fr + (V[0] ? Math.abs(uy) : Math.abs(dx) + Math.abs(ux) * 0.15) * 2.2; if (c < m) { m = c; o = q; } } o?.focus(); o?.scrollIntoView({ block: 'nearest' }); } }
    if (this.#novo(0)) { const q = l.includes(f) ? f : l.find((q) => q.classList.contains('p')) ?? l[0]; q?.focus(); q?.click(); } else if (this.#novo(1)) [...ecra.querySelectorAll(VOLTA)].find((q) => q.offsetParent)?.click(); for (const a of [...e.pedidos]) if (!['pausa', 'mapa', 'mochila'].includes(a)) e.pedidos.delete(a); return true;
  }
  #novo(i) { return this.agora[i] && !this.antes[i]; }
}
