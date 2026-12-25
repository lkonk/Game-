// core.js — dados, EventBus, Vida, máquina de estados, colisão e entrada. Sem Three.js nem DOM de jogo.

/** Números do jogo num só sítio (equivale a res://data/). Distâncias em metros, tempos em segundos. */
export const CFG = {
  preparo: 45,
  horas: 6,
  duracaoHora: 50,
  metaAlmas: 6,
  muro: { altura: 5, meiaLargura: 1.6, extremo: 24, vaoPortao: 2.2, alturaVao: 3.9 },
  portao: { hp: 80, reparo: 20, custoReconstruir: 3 },
  chama: { hp: 100, cura: 25, traicao: 45 },
  braseiro: { x: [-19, -5, 5, 19], z: 0.75, porLenha: 60, max: 120, gasto: 100 / 80, custoVerter: 45, danoVerter: 3, raioVerter: 5 },
  lenha: { inicial: 46, bolsa: 6 },
  vigia: {
    hp: 100, vigor: 100, vel: 6, raio: 0.4, alcance: 2.3, arco: 0.1, duracaoGolpe: 0.46, janela: 0.35,
    custoGolpe: 13, custoEsquiva: 22, recuperacao: 30, esquiva: 0.38, velEsquiva: 11.5,
  },
  inimigos: {
    carnical: { modelo: 'carnical', altura: 1.75, hp: 2, vel: 3.2, dano: 8, intervalo: 1.9, alcance: 1.5, preparo: 0.45, portao: 2, chama: 3, raio: 0.4, escala: true },
    espectro: { modelo: 'espectro', altura: 1.95, hp: 2, vel: 2.6, dano: 8, intervalo: 2.2, alcance: 1.5, preparo: 0.5, portao: 1, chama: 3, raio: 0.4, apaga: 16 },
    bruto: { modelo: 'bruto', altura: 2.3, hp: 6, vel: 1.9, dano: 16, intervalo: 2.6, alcance: 1.9, preparo: 0.7, portao: 6, chama: 7, raio: 0.6, firme: true },
    arauto: { modelo: 'elite', altura: 2.7, hp: 12, vel: 2.1, dano: 18, intervalo: 2.3, alcance: 2.2, preparo: 0.65, portao: 8, chama: 9, raio: 0.6, firme: true },
  },
  maxInimigos: 14,
  atacantesSimultaneos: 2,
  visitante: { vel: 3, paciencia: 32, inicioZ: 42, paragemZ: 10 },
};

/** Hub de sinais: a simulação emite, a apresentação (HUD, som, partículas) só ouve. */
export class EventBus {
  #ouvintes = new Map();
  on(sinal, fn) {
    if (!this.#ouvintes.has(sinal)) this.#ouvintes.set(sinal, []);
    this.#ouvintes.get(sinal).push(fn);
  }
  emit(sinal, dados = {}) { for (const fn of this.#ouvintes.get(sinal) ?? []) fn(dados); }
}

/** Única fonte de verdade da vida de algo. `aoMorrer` corre uma só vez por vida. */
export class Vida {
  constructor(max, aoMorrer = () => {}) { this.aoMorrer = aoMorrer; this.reiniciar(max); }
  reiniciar(max = this.max) { this.max = max; this.hp = max; }
  get viva() { return this.hp > 0; }
  get fracao() { return this.hp / this.max; }
  ferir(n) {
    if (!this.viva || n <= 0) return false;
    this.hp = Math.max(0, this.hp - n);
    if (!this.viva) this.aoMorrer();
    return true;
  }
  curar(n) { this.hp = Math.min(this.max, this.hp + n); }
}

export const Fase = { MENU: 'menu', PREPARO: 'preparo', VIGIA: 'vigia', VITORIA: 'vitoria', DERROTA: 'derrota' };
const TRANSICOES = {
  menu: ['preparo'],
  preparo: ['vigia', 'derrota', 'preparo', 'menu'],
  vigia: ['vitoria', 'derrota', 'preparo', 'menu'],
  vitoria: ['preparo', 'menu'],
  derrota: ['preparo', 'menu'],
};
/** Máquina de estados autoritativa; recusa transições que não existem. */
export class EstadoJogo {
  constructor(bus) { this.bus = bus; this.fase = Fase.MENU; }
  mudar(nova) {
    if (!TRANSICOES[this.fase].includes(nova)) return false;
    this.fase = nova;
    this.bus.emit('fase', { fase: nova });
    return true;
  }
  get aJogar() { return this.fase === Fase.PREPARO || this.fase === Fase.VIGIA; }
}

export const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const baralhar = (lista) => {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
};
/** Roda `atual` para `alvo` pelo lado mais curto, no máximo `passo` radianos. */
export const rodar = (atual, alvo, passo) => {
  const d = Math.atan2(Math.sin(alvo - atual), Math.cos(alvo - atual));
  return atual + limitar(d, -passo, passo);
};

/** Colisão por caixas alinhadas. Um corpo é um cilindro {x,y,z,raio}; degraus até PASSO sobem-se sozinhos. */
const PASSO = 0.7;
const ALTURA_CORPO = 1.6;
export class Colisao {
  constructor() { this.caixas = []; }
  /** opções: camara=false deixa a câmara atravessar; soVigia=true ignora inimigos. */
  caixa(x0, x1, y0, y1, z0, z1, opcoes = {}) {
    const c = { x0, x1, y0, y1, z0, z1, ativa: true, camara: true, soVigia: false, ...opcoes };
    this.caixas.push(c);
    return c;
  }
  /** Empurra o corpo para fora das caixas que o bloqueiam. Devolve true se tocou em alguma. */
  resolver(p, eVigia = false) {
    let tocou = false;
    for (let volta = 0; volta < 2; volta++) {
      let mexeu = false;
      for (const c of this.caixas) {
        if (!c.ativa || (c.soVigia && !eVigia) || c.y1 <= p.y + PASSO || c.y0 >= p.y + ALTURA_CORPO) continue;
        const cx = limitar(p.x, c.x0, c.x1), cz = limitar(p.z, c.z0, c.z1);
        const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
        if (d >= p.raio) continue;
        if (d > 1e-5) { p.x = cx + (dx / d) * p.raio; p.z = cz + (dz / d) * p.raio; } else {
          const s = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], m = Math.min(...s);
          if (m === s[0]) p.x = c.x0 - p.raio; else if (m === s[1]) p.x = c.x1 + p.raio;
          else if (m === s[2]) p.z = c.z0 - p.raio; else p.z = c.z1 + p.raio;
        }
        mexeu = tocou = true;
      }
      if (!mexeu) break;
    }
    return tocou;
  }
  /** Altura do chão por baixo do ponto, contando com o que se consegue subir. */
  chao(x, y, z) {
    let h = 0;
    for (const c of this.caixas) {
      if (c.ativa && c.y1 > h && c.y1 <= y + PASSO && x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1) h = c.y1;
    }
    return h;
  }
  /** Fração livre (0..1) do segmento a→b, para a câmara. */
  livre(a, b, folga = 0.25) {
    let melhor = 1;
    for (const c of this.caixas) {
      if (!c.ativa || !c.camara) continue;
      let t0 = 0, t1 = 1, ok = true;
      for (const [o, d, lo, hi] of [[a.x, b.x - a.x, c.x0, c.x1], [a.y, b.y - a.y, c.y0, c.y1], [a.z, b.z - a.z, c.z0, c.z1]]) {
        if (Math.abs(d) < 1e-6) { if (o < lo - folga || o > hi + folga) { ok = false; break; } continue; }
        let u = (lo - folga - o) / d, v = (hi + folga - o) / d;
        if (u > v) [u, v] = [v, u];
        t0 = Math.max(t0, u); t1 = Math.min(t1, v);
        if (t0 > t1) { ok = false; break; }
      }
      // t0 = 0: a origem já está encostada à caixa, não serve para medir.
      if (ok && t0 > 0 && t0 < melhor) melhor = t0;
    }
    return melhor;
  }
}

const TECLAS = {
  KeyJ: 'atacar', Space: 'esquivar', KeyE: 'usar', KeyF: 'verter', KeyR: 'recusar', KeyP: 'pausa', Escape: 'pausa', Enter: 'confirmar',
};
const BOTOES = { 0: 'usar', 1: 'esquivar', 2: 'atacar', 3: 'verter', 4: 'recusar', 9: 'pausa' };

/** Junta teclado, rato, toque e comando em: mover (mx,mz), câmara (cx,cy) e ações de um só toque. */
export class Entrada {
  constructor(tela) {
    this.tela = tela;
    this.teclas = new Set(); this.acoes = new Set(); this.botoesAntes = {};
    this.mx = 0; this.mz = 0; this.cx = 0; this.cy = 0;
    this.manche = null; this.olhar = null; this.toque = matchMedia('(pointer:coarse)').matches; this.aoBloquear = () => {};
    addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat && TECLAS[e.code]) this.acoes.add(TECLAS[e.code]);
      this.teclas.add(e.code);
    });
    addEventListener('keyup', (e) => this.teclas.delete(e.code));
    addEventListener('blur', () => { this.teclas.clear(); this.manche = this.olhar = null; });
    // Com toque nunca se captura o rato: a captura estragaria as coordenadas dos dedos.
    addEventListener('pointerdown', (e) => { this.toque = e.pointerType === 'touch'; }, true);
    tela.addEventListener('contextmenu', (e) => e.preventDefault());
    tela.addEventListener('pointerdown', (e) => this.#baixo(e));
    addEventListener('pointermove', (e) => this.#move(e));
    for (const s of ['pointerup', 'pointercancel']) addEventListener(s, (e) => this.#cima(e));
    document.addEventListener('pointerlockchange', () => this.aoBloquear(this.presa));
  }
  get presa() { return document.pointerLockElement === this.tela; }
  prender() {
    if (this.toque || this.presa) return;
    try { this.tela.requestPointerLock()?.catch?.(() => {}); } catch { /* sem captura: arrasta-se com o rato */ }
  }
  soltar() { if (this.presa) document.exitPointerLock(); }
  #baixo(e) {
    if (e.pointerType === 'mouse') {
      if (e.button === 0) this.acoes.add('atacar');
      if (!this.presa) { this.olhar = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.prender(); }
      return;
    }
    const ponto = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    if (e.clientX < innerWidth * 0.45 && !this.manche) this.manche = ponto;
    else if (!this.olhar) this.olhar = ponto;
  }
  #move(e) {
    if (this.presa) { this.cx += e.movementX * 0.0026; this.cy += e.movementY * 0.0022; return; }
    if (this.manche?.id === e.pointerId) {
      const dx = e.clientX - this.manche.x, dy = e.clientY - this.manche.y, d = Math.max(52, Math.hypot(dx, dy));
      this.manche.dx = dx / d; this.manche.dy = dy / d;
    } else if (this.olhar?.id === e.pointerId) {
      this.cx += (e.clientX - this.olhar.x) * 0.006; this.cy += (e.clientY - this.olhar.y) * 0.005;
      this.olhar.x = e.clientX; this.olhar.y = e.clientY;
    }
  }
  #cima(e) {
    if (this.manche?.id === e.pointerId) this.manche = null;
    if (this.olhar?.id === e.pointerId) this.olhar = null;
  }
  /** Uma vez por quadro, antes da simulação. */
  ler(dt) {
    const t = this.teclas, sim = (...k) => (k.some((c) => t.has(c)) ? 1 : 0);
    let x = sim('KeyD') - sim('KeyA'), z = sim('KeyW') - sim('KeyS');
    this.cx += (sim('ArrowRight') - sim('ArrowLeft')) * dt * 2.2;
    this.cy += (sim('ArrowDown') - sim('ArrowUp')) * dt * 1.4;
    if (this.manche) { x += this.manche.dx; z -= this.manche.dy; }
    const g = [...(navigator.getGamepads?.() ?? [])].find((c) => c?.connected);
    if (g) {
      const eixo = (i) => (Math.abs(g.axes[i] ?? 0) > 0.18 ? g.axes[i] : 0);
      x += eixo(0); z -= eixo(1); this.cx += eixo(2) * dt * 2.8; this.cy += eixo(3) * dt * 1.8;
      for (const [i, acao] of Object.entries(BOTOES)) {
        const on = !!g.buttons[i]?.pressed;
        if (on && !this.botoesAntes[i]) { this.acoes.add(acao); if (acao === 'usar') this.acoes.add('confirmar'); }
        this.botoesAntes[i] = on;
      }
    }
    const m = Math.max(1, Math.hypot(x, z));
    this.mx = x / m; this.mz = z / m;
  }
  consumir(acao) { return this.acoes.delete(acao); }
  /** Descarta o que ficou por usar, para um toque antigo não disparar mais tarde. */
  limpar() { this.acoes.clear(); this.cx = this.cy = 0; }
}
