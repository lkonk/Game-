// core-opcoes.js — definições de quem joga: imagem, som, câmara, botões e dificuldade. Ficam guardadas neste aparelho.
import { N } from './core.js';

const CHAVE = 'teste-calcada-opcoes', el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
/** `faixa` vai de 0 a 100; `lista` escolhe um valor; `liga` é sim ou não. */
export const OPCOES = {
  dif: { g: 'Jogo', t: 'Dificuldade', lista: N.dificuldades.map((d, i) => [i, d.nome]), v: 1, diz: (v) => N.dificuldades[v].diz },
  guia: { g: 'Jogo', t: 'Guia no primeiro dia', liga: 1, v: true },
  botoes: { g: 'Jogo', t: 'Tamanho dos botões', faixa: 1, v: 50 },
  mini: { g: 'Jogo', t: 'Minimapa', liga: 1, v: true },
  numeros: { g: 'Jogo', t: 'Números de dano', liga: 1, v: true },
  sens: { g: 'Câmara', t: 'Sensibilidade', faixa: 1, v: 40 },
  inverte: { g: 'Câmara', t: 'Inverter vertical', liga: 1, v: false },
  mira: { g: 'Câmara', t: 'Câmara com a mira presa', lista: [['suave', 'Livre'], ['firme', 'Segue o alvo'], ['marca', 'Só marca']], v: 'suave', diz: (v) => ({ suave: 'Você manda na câmera; ela só acompanha quando o alvo sai da vista.', firme: 'O alvo fica sempre no centro.', marca: 'A câmera nunca vira sozinha.' })[v] },
  treme: { g: 'Câmara', t: 'Tremor nos golpes', faixa: 1, v: 100 },
  cenas: { g: 'Câmara', t: 'Cenas dos poderes', lista: [['sempre', 'Completas'], ['curtas', 'Curtas'], ['nunca', 'Desligadas']], v: 'sempre', diz: (v) => ({ sempre: 'Cada Arte abre com uma cena de até três segundos. Toque na tela para saltar.', curtas: 'Só um instante antes e depois de soltar.', nunca: 'A Arte sai logo, sem mudar a câmera.' })[v] },
  comando: { g: 'Controle', t: 'Símbolos', lista: [['auto', 'Automático'], ['switch', 'Switch / GameSir'], ['xbox', 'Xbox'], ['ps', 'PlayStation']], v: 'auto', diz: (v) => ({ auto: 'Reconhece o controle pelo nome.', switch: 'Nintendo Switch e GameSir Nova Lite.', xbox: 'A, B, X, Y com LB e RB.', ps: 'Cruz, bola, quadrado e triângulo.' })[v] },
  troca: { g: 'Controle', t: 'Trocar A com B e X com Y', liga: 1, v: false },
  zona: { g: 'Controle', t: 'Zona morta dos analógicos', faixa: 1, v: 35 },
  vibra: { g: 'Controle', t: 'Vibração', liga: 1, v: true },
  quali: { g: 'Imagem', t: 'Qualidade', lista: [['auto', 'Automática'], [2, 'Alta'], [1, 'Média'], [0, 'Baixa'], [-1, 'Mínima']], v: 'auto' },
  leve: { g: 'Imagem', t: 'Modo de gravação', liga: 1, v: false },
  fps: { g: 'Imagem', t: 'Contador de imagens', liga: 1, v: false },
  depura: { g: 'Imagem', t: 'Depuração (caixas de acerto)', liga: 1, v: false },
  som: { g: 'Som', t: 'Som', liga: 1, v: true },
  mestre: { g: 'Som', t: 'Volume geral', faixa: 1, v: 90 },
  musica: { g: 'Som', t: 'Música', faixa: 1, v: 80 },
  efeitos: { g: 'Som', t: 'Efeitos', faixa: 1, v: 90 },
  ambiente: { g: 'Som', t: 'Ambiente', faixa: 1, v: 80 },
};

export class Opcoes {
  /** `muda(k, valor)` aplica cada escolha no jogo. */
  constructor(raiz, muda) {
    this.raiz = raiz; this.muda = muda; this.v = Object.fromEntries(Object.entries(OPCOES).map(([k, o]) => [k, o.v])); let g = null; try { g = JSON.parse(localStorage.getItem(CHAVE)); const q = localStorage.getItem('teste-calcada-qualidade'); if (!g && q && q !== 'auto') g = { quali: +q }; } catch { /* sem armazenamento */ }
    for (const k in g ?? {}) if (k in OPCOES && this.#vale(k, g[k])) this.v[k] = g[k]; this.#planta();
  }
  #vale(k, v) { const o = OPCOES[k]; return o.faixa ? Number.isFinite(v) && v >= 0 && v <= 100 : o.liga ? typeof v === 'boolean' : o.lista.some(([q]) => q === v); }
  aplica() { for (const k in this.v) this.muda(k, this.v[k]); }
  poe(k, v) { if (!this.#vale(k, v)) return; this.v[k] = v; this.muda(k, v); this.#mostra(k); clearTimeout(this.t); this.t = setTimeout(() => { try { localStorage.setItem(CHAVE, JSON.stringify(this.v)); } catch { /* sem armazenamento */ } }, 250); }
  #planta() {
    this.m = {}; const grupos = {}; for (const [k, o] of Object.entries(OPCOES)) {
      const g = (grupos[o.g] ??= this.raiz.appendChild(el('div', 'og'))); if (!g.firstChild) g.append(el('h2', '', o.g)); const l = el('div', 'ol'), t = el('span', '', o.t); t.id = `op-${k}`; l.append(t);
      if (o.faixa) { const i = el('input'); i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.setAttribute('aria-labelledby', t.id); i.oninput = () => this.poe(k, +i.value); l.append(i); this.m[k] = () => { i.value = this.v[k]; i.style.setProperty('--v', `${this.v[k]}%`); }; }
      else if (o.liga) { const b = el('button', 'lg'); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-labelledby', t.id); b.onclick = () => this.poe(k, !this.v[k]); l.append(b); this.m[k] = () => b.setAttribute('aria-checked', this.v[k]); }
      else { const c = el('div', 'ls'); c.setAttribute('role', 'radiogroup'); c.setAttribute('aria-labelledby', t.id); for (const [v, n] of o.lista) { const b = el('button', '', n); b.type = 'button'; b.setAttribute('role', 'radio'); b.onclick = () => this.poe(k, v); b.v = v; c.append(b); } l.classList.add('lt'); l.append(c); const d = o.diz && l.appendChild(el('p')); this.m[k] = () => { for (const b of c.children) b.setAttribute('aria-checked', b.v === this.v[k]); if (d) d.textContent = o.diz(this.v[k]); }; }
      g.append(l); this.#mostra(k);
    }
  }
  #mostra(k) { this.m[k]?.(); }
}
