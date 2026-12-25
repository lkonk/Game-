// core.js — regras base sem gráficos: números do jogo, colisão por caixas, entrada e utilidades.

/** Metros e segundos. Afinar aqui; os outros módulos não têm números de equilíbrio. */
export const N = {
  noites: 3, preparo: 42, duracaoNoite: 200, tolerancia: 60,
  gente: 4, pao: 5, turfa: 24, metaGente: 10, bolsa: 4,
  muro: { h: 4.4, z0: -2.6, z1: 0, x: 17, vao: 2.4, alto: 3.5 },
  calcada: { meia: 3.7, fim: 66 },
  fogo: { raio: 8.5, porTurfa: 55, max: 110, dura: 95, chuva: 1.35 },
  grade: { hp: 90, subir: 3.2, cair: 0.35, reparo: 2, refazer: 14, voz: 24 },
  heroi: { hp: 120, folego: 100, vel: 5.8, raio: 0.42, alcance: 2.9, golpe: 0.5, janela: 0.42, custoGolpe: 12, calor: 2.5, custoEmpurrao: 20, custoEsquiva: 18, recupera: 30, empurrao: 0.42, alcanceEmpurrao: 2.1, esquiva: 0.36, velEsquiva: 12 },
  /** Quem guarda a porta. `golpe` em segundos, `bolsa` e `dano` somam ao normal, `luz` é o raio que trava os afogados. */
  sentinelas: {
    brites: { hp: 120, vel: 5.8, alcance: 2.9, golpe: 0.5, custo: 12, dano: 0, bolsa: 0, recupera: 1.25, calor: 1, ervas: 0, luz: 0 },
    fernao: { hp: 145, vel: 5.2, alcance: 2.5, golpe: 0.64, custo: 16, dano: 1, bolsa: 0, recupera: 1, calor: 1, ervas: 0, luz: 0 },
    mecia: { hp: 100, vel: 6.5, alcance: 3.5, golpe: 0.44, custo: 11, dano: 0, bolsa: 0, recupera: 1, calor: 1, ervas: 0, luz: 0 },
    gaspar: { hp: 112, vel: 5.6, alcance: 2.8, golpe: 0.52, custo: 12, dano: 0, bolsa: 2, recupera: 1, calor: 1.8, ervas: 1, luz: 4.5 },
  },
  cavalo: { vel: 9.6, carga: 13, acelera: 7, trava: 13, custoCarga: 34, tempoCarga: 0.9, pisa: 5.2, raio: 0.62, casa: { x: -4.7, z: -8.4, r: 0.5 } },
  bestas: {
    afogado: { h: 1.75, hp: 3, vel: 2.1, dano: 8, ritmo: 2, alcance: 1.5, aviso: 0.5, grade: 3, raio: 0.42, recuo: 1 },
    rastejo: { h: 1.0, hp: 2, vel: 4.1, dano: 7, ritmo: 1.7, alcance: 1.6, aviso: 0.38, grade: 1, raio: 0.45, recuo: 1.25 },
    sineiro: { h: 2.1, hp: 5, vel: 1.6, dano: 10, ritmo: 2.6, alcance: 1.7, aviso: 0.6, grade: 3, raio: 0.45, recuo: 0.8, apaga: 34 },
    casco: { h: 2.3, hp: 9, vel: 1.45, dano: 12, ritmo: 2.7, alcance: 2.1, aviso: 0.8, grade: 9, raio: 0.7, recuo: 0.3 },
    barqueiro: { h: 3.5, hp: 26, vel: 1.35, dano: 16, ritmo: 3.4, alcance: 3.4, aviso: 1.15, grade: 16, raio: 0.9, recuo: 0 },
  },
  maxBestas: 15, atacantes: 2,
  caravana: { inicio: 78, marco: 50, vel: 2.9, espera: 42, folga: 3.5, medo: 28 },
};

/** Posição das cinco fogueiras: a da muralha e quatro ao longo da calçada. */
export const FOGOS = [
  { x: -4.6, y: N.muro.h, z: -0.9, nome: 'da muralha' }, { x: 3, y: 0, z: 5, nome: 'da porta' }, { x: -3, y: 0, z: 18, nome: 'do meio' },
  { x: 3, y: 0, z: 31, nome: 'da curva' }, { x: -3, y: 0, z: 45, nome: 'do marco' },
];

export const prende = (v, a, b) => (v < a ? a : v > b ? b : v);
export const longe = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const sorte = (a, b) => a + Math.random() * (b - a);
export const escolhe = (l) => l[(Math.random() * l.length) | 0];
export const mistura = (l) => l.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
export const vira = (de, para, passo) => de + prende(Math.atan2(Math.sin(para - de), Math.cos(para - de)), -passo, passo);

/** Mundo de caixas alinhadas; os corpos são cilindros que sobem degraus baixos sozinhos. */
export class Solidos {
  constructor() { this.l = []; }
  por(x0, x1, y0, y1, z0, z1, o = {}) { const c = { x0, x1, y0, y1, z0, z1, on: true, cam: true, ...o }; this.l.push(c); return c; }
  /** Empurra o corpo para fora do que o bloqueia. `heroi` também respeita as caixas `soHeroi`. */
  afasta(p, heroi = false) {
    for (let volta = 0; volta < 3; volta++) {
      let mexeu = false;
      for (const c of this.l) {
        if (!c.on || (c.soHeroi && !heroi) || c.y1 <= p.y + 0.7 || c.y0 >= p.y + 1.6) continue;
        const qx = prende(p.x, c.x0, c.x1), qz = prende(p.z, c.z0, c.z1), dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
        if (d >= p.raio) continue;
        if (d > 1e-5) { p.x = qx + (dx / d) * p.raio; p.z = qz + (dz / d) * p.raio; } else {
          const s = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], k = s.indexOf(Math.min(...s));
          if (k === 0) p.x = c.x0 - p.raio; else if (k === 1) p.x = c.x1 + p.raio; else if (k === 2) p.z = c.z0 - p.raio; else p.z = c.z1 + p.raio;
        }
        mexeu = true;
      }
      if (!mexeu) return;
    }
  }
  chao(p) { let h = 0; for (const c of this.l) if (c.on && c.y1 > h && c.y1 <= p.y + 0.7 && p.x >= c.x0 && p.x <= c.x1 && p.z >= c.z0 && p.z <= c.z1) h = c.y1; return h; }
  /** Fração desimpedida do segmento a→b (câmara). */
  vista(a, b) {
    let f = 1; const e = 0.25;
    for (const c of this.l) {
      if (!c.on || !c.cam) continue;
      let t0 = 0, t1 = 1;
      for (const [o, d, lo, hi] of [[a.x, b.x - a.x, c.x0, c.x1], [a.y, b.y - a.y, c.y0, c.y1], [a.z, b.z - a.z, c.z0, c.z1]]) {
        if (Math.abs(d) < 1e-6) { if (o < lo - e || o > hi + e) t1 = -1; continue; }
        const u = (lo - e - o) / d, v = (hi + e - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
      }
      if (t0 <= t1 && t0 > 0 && t0 < f) f = t0;
    }
    return f;
  }
}

const TECLA = { KeyJ: 'golpe', KeyK: 'empurrar', Space: 'esquivar', KeyE: 'usar', KeyG: 'grade', KeyC: 'chamar', KeyX: 'recusar', KeyP: 'pausa', Escape: 'pausa', Enter: 'ok' };
const BOTAO = { 0: 'usar', 1: 'esquivar', 2: 'golpe', 3: 'empurrar', 4: 'recusar', 5: 'chamar', 6: 'grade', 7: 'grade', 9: 'pausa' };

/** Teclado, rato, toque e comando reduzidos a: andar (x,z), olhar (ox,oy) e pedidos de ação. */
export class Entrada {
  constructor(tela) {
    this.tela = tela; this.t = new Set(); this.pedidos = new Set(); this.antes = {}; this.x = this.z = this.ox = this.oy = 0; this.pau = null; this.dedo = null;
    this.toque = matchMedia('(pointer:coarse)').matches; this.aoSoltar = () => {};
    addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat && TECLA[e.code]) this.pedidos.add(TECLA[e.code]); this.t.add(e.code); });
    addEventListener('keyup', (e) => this.t.delete(e.code));
    addEventListener('blur', () => { this.t.clear(); this.pau = this.dedo = null; });
    addEventListener('pointerdown', (e) => { this.toque = e.pointerType === 'touch'; }, true);
    tela.addEventListener('contextmenu', (e) => e.preventDefault());
    tela.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') { this.pedidos.add(e.button === 2 ? 'empurrar' : 'golpe'); if (!this.preso) { this.dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.prender(); } return; }
      const d = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
      if (e.clientX < innerWidth * 0.45 && !this.pau) this.pau = d; else if (!this.dedo) this.dedo = d;
    });
    addEventListener('pointermove', (e) => {
      if (this.preso) { this.ox += e.movementX * 0.0026; this.oy += e.movementY * 0.0021; return; }
      if (this.pau?.id === e.pointerId) { const dx = e.clientX - this.pau.x, dy = e.clientY - this.pau.y, m = Math.max(50, Math.hypot(dx, dy)); this.pau.dx = dx / m; this.pau.dy = dy / m; }
      else if (this.dedo?.id === e.pointerId) { this.ox += (e.clientX - this.dedo.x) * 0.006; this.oy += (e.clientY - this.dedo.y) * 0.005; this.dedo.x = e.clientX; this.dedo.y = e.clientY; }
    });
    for (const s of ['pointerup', 'pointercancel']) addEventListener(s, (e) => { if (this.pau?.id === e.pointerId) this.pau = null; if (this.dedo?.id === e.pointerId) this.dedo = null; });
    document.addEventListener('pointerlockchange', () => { if (!this.preso) this.aoSoltar(); });
  }
  get preso() { return document.pointerLockElement === this.tela; }
  prender() { if (this.toque || this.preso) return; try { this.tela.requestPointerLock()?.catch?.(() => {}); } catch { /* fica o arrastar */ } }
  soltar() { if (this.preso) document.exitPointerLock(); }
  ler(dt) {
    const k = (...c) => (c.some((v) => this.t.has(v)) ? 1 : 0); let x = k('KeyD') - k('KeyA'), z = k('KeyW') - k('KeyS');
    this.ox += (k('ArrowRight') - k('ArrowLeft')) * dt * 2.2; this.oy += (k('ArrowDown') - k('ArrowUp')) * dt * 1.4;
    if (this.pau) { x += this.pau.dx; z -= this.pau.dy; }
    const g = [...(navigator.getGamepads?.() ?? [])].find((c) => c?.connected);
    if (g) {
      const e = (i) => (Math.abs(g.axes[i] ?? 0) > 0.18 ? g.axes[i] : 0); x += e(0); z -= e(1); this.ox += e(2) * dt * 2.8; this.oy += e(3) * dt * 1.8;
      for (const [i, a] of Object.entries(BOTAO)) { const on = !!g.buttons[i]?.pressed; if (on && !this.antes[i]) { this.pedidos.add(a); if (a === 'usar') this.pedidos.add('ok'); } this.antes[i] = on; }
    }
    const m = Math.max(1, Math.hypot(x, z)); this.x = x / m; this.z = z / m;
  }
  pediu(a) { return this.pedidos.delete(a); }
  limpa() { this.pedidos.clear(); }
}
