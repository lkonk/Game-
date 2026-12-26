// core.js — regras base sem gráficos: números do jogo, colisão por caixas, entrada e utilidades.

/** Metros e segundos. Afinar aqui; os outros módulos não têm números de equilíbrio. */
export const N = {
  noites: 5, dia: 270, preparo: 55, duracaoNoite: 200, tolerancia: 60,
  gente: 4, pao: 5, turfa: 24, metaGente: 18, bolsa: 4,
  muro: { h: 4.4, z0: -2.6, z1: 0, x: 17, vao: 2.4, alto: 3.5 },
  calcada: { meia: 3.7, fim: 66 },
  fogo: { raio: 8.5, porTurfa: 55, max: 110, dura: 95, chuva: 1.35 },
  grade: { hp: 120, subir: 3.2, cair: 0.35, reparo: 2, refazer: 14, voz: 24 },
  abrigo: { porta: 24, entre: 8 },
  heroi: { hp: 120, folego: 100, vel: 5.8, raio: 0.42, alcance: 2.9, golpe: 0.5, janela: 0.42, custoGolpe: 12, calor: 2.5, custoEmpurrao: 20, custoEsquiva: 18, recupera: 30, empurrao: 0.42, alcanceEmpurrao: 2.1, esquiva: 0.36, velEsquiva: 12, corre: 1.5, custoCorre: 13, custoPasseio: 4, salto: 7.3, custoSalto: 10, queda: 14.5 },
  gravidade: 22,
  /** Quem guarda a porta. `bolsa` e `dano` somam ao normal, `luz` é o raio que trava os afogados. Alcance e cadência vêm da arma (quest-itens.js). */
  sentinelas: {
    brites: { hp: 120, vel: 5.8, dano: 0, bolsa: 0, recupera: 1.25, calor: 1, ervas: 0, luz: 0 },
    fernao: { hp: 145, vel: 5.2, dano: 0.5, bolsa: 0, recupera: 1, calor: 1, ervas: 0, luz: 0 },
    mecia: { hp: 100, vel: 6.5, dano: 0, bolsa: 0, recupera: 1, calor: 1, ervas: 0, luz: 0 },
    gaspar: { hp: 112, vel: 5.6, dano: 0, bolsa: 2, recupera: 1, calor: 1.8, ervas: 1, luz: 4.5 },
  },
  cavalo: { vel: 11.5, galope: 1.28, custoGalope: 5, salto: 8.2, carga: 15, acelera: 7, trava: 13, custoCarga: 34, tempoCarga: 0.9, pisa: 5.2, raio: 0.62, casa: { x: -4.7, z: -8.4, r: 0.5 } },
  bestas: {
    afogado: { h: 1.75, hp: 3, vel: 2.1, dano: 8, ritmo: 2, alcance: 1.5, aviso: 0.5, grade: 3, raio: 0.42, recuo: 1 },
    rastejo: { h: 1.0, hp: 2, vel: 4.1, dano: 7, ritmo: 1.7, alcance: 1.6, aviso: 0.38, grade: 1, raio: 0.45, recuo: 1.25 },
    sineiro: { h: 2.1, hp: 5, vel: 1.6, dano: 10, ritmo: 2.6, alcance: 1.7, aviso: 0.6, grade: 3, raio: 0.45, recuo: 0.8, apaga: 34 },
    casco: { h: 2.3, hp: 9, vel: 1.45, dano: 12, ritmo: 2.7, alcance: 2.1, aviso: 0.8, grade: 9, raio: 0.7, recuo: 0.3 },
    enforcado: { h: 1.95, hp: 4, vel: 3.3, dano: 9, ritmo: 1.9, alcance: 1.7, aviso: 0.42, grade: 2, raio: 0.42, recuo: 1.1 },
    lanceiro: { h: 1.9, hp: 6, vel: 2.5, dano: 12, ritmo: 2.3, alcance: 2.7, aviso: 0.62, grade: 4, raio: 0.45, recuo: 0.7 },
    abade: { h: 2.8, hp: 46, vel: 1.9, dano: 15, ritmo: 2.8, alcance: 3.1, aviso: 0.85, grade: 9, raio: 0.7, recuo: 0, nome: 'O Abade Sem Rosto', poder: 'invoca' },
    alcaide: { h: 2.6, hp: 58, vel: 2.6, dano: 18, ritmo: 2.5, alcance: 3.2, aviso: 0.72, grade: 9, raio: 0.7, recuo: 0, nome: 'O Alcaide Afogado', poder: 'investe' },
    mae: { h: 3.1, hp: 48, vel: 2.8, dano: 14, ritmo: 2.2, alcance: 2.8, aviso: 0.6, grade: 9, raio: 0.75, recuo: 0, nome: 'A Mãe do Breu', poder: 'raizes' },
    barqueiro: { h: 3.5, hp: 26, vel: 1.35, dano: 16, ritmo: 3.4, alcance: 3.4, aviso: 1.15, grade: 16, raio: 0.9, recuo: 0 },
  },
  praca: -53,
  maxBestas: 15, maxErmo: 9, atacantes: 2, batedores: 2,
  /** Mundo aberto: distâncias a que os sítios acordam e adormecem, preços e prémios. */
  ermo: { acorda: 62, dorme: 105, vista: 15, persegue: 46, descobre: 16, emboscada: 13, poder: 8, forja: 10, nivelHp: 0.24, nivelDano: 0.17, elite: { hp: 2.3, dano: 1.25, h: 1.18 }, custos: { gume: ['ferro', 4], cota: ['ferro', 4], grade: ['ferro', 5], cesto: ['ervas', 2], oleo: ['ervas', 3] }, sino: { vel: 0.05, ritmo: 0.09, barqueiro: 0.22 } },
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

/** Mundo de caixas alinhadas sobre um terreno `alt(x,z)`; os corpos são cilindros que sobem degraus baixos sozinhos. */
export class Solidos {
  constructor(alt = () => 0) { this.l = []; this.alt = alt; this.g = new Map(); this.vez = 0; }
  por(x0, x1, y0, y1, z0, z1, o = {}) { const c = { x0, x1, y0, y1, z0, z1, on: true, cam: true, v: 0, ...o }; this.l.push(c); for (let i = Math.floor(x0 / 8); i <= Math.floor(x1 / 8); i++) for (let k = Math.floor(z0 / 8); k <= Math.floor(z1 / 8); k++) { const n = i * 4096 + k; (this.g.get(n) ?? this.g.set(n, []).get(n)).push(c); } return c; }
  /** Caixas que tocam o retângulo dado, sem repetir. */
  perto(x0, x1, z0, z1) { const r = [], v = ++this.vez; for (let i = Math.floor(x0 / 8); i <= Math.floor(x1 / 8); i++) for (let k = Math.floor(z0 / 8); k <= Math.floor(z1 / 8); k++) { const g = this.g.get(i * 4096 + k); if (g) for (const c of g) if (c.v !== v) { c.v = v; r.push(c); } } return r; }
  /** Empurra o corpo para fora do que o bloqueia. `heroi` também respeita as caixas `soHeroi`. */
  afasta(p, heroi = false) {
    const l = this.perto(p.x - 1.5, p.x + 1.5, p.z - 1.5, p.z + 1.5); if (!l.length) return;
    for (let volta = 0; volta < 3; volta++) {
      let mexeu = false;
      for (const c of l) {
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
  /** Trava quem tenta subir encostas a pique, entrar no mar fundo ou sair do mapa. Devolve verdadeiro se travou. */
  limita(p, ax, az, fundo = -1.75) {
    const mau = (x, z) => { const h = this.alt(x, z), d = Math.hypot(x - ax, z - az); return (x < 1400 && (Math.abs(x) > 503 || z > 865)) || (h < fundo && h < this.alt(ax, az)) || (d > 1e-4 && p.y - h < 1.5 && (h - this.alt(ax, az)) / d > 1.15); };
    if (!mau(p.x, p.z)) return false; if (!mau(p.x, az)) p.z = az; else if (!mau(ax, p.z)) p.x = ax; else { p.x = ax; p.z = az; } return true;
  }
  chao(p) { let h = this.alt(p.x, p.z); for (const c of this.perto(p.x, p.x, p.z, p.z)) if (c.on && c.y1 > h && c.y1 <= p.y + 0.7 && p.x >= c.x0 && p.x <= c.x1 && p.z >= c.z0 && p.z <= c.z1) h = c.y1; return h; }
  /** Fração desimpedida do segmento a→b (câmara). */
  vista(a, b) {
    let f = 1; const e = 0.25;
    for (const c of this.perto(Math.min(a.x, b.x) - e, Math.max(a.x, b.x) + e, Math.min(a.z, b.z) - e, Math.max(a.z, b.z) + e)) {
      if (!c.on || !c.cam) continue;
      let t0 = 0, t1 = 1;
      for (const [o, d, lo, hi] of [[a.x, b.x - a.x, c.x0, c.x1], [a.y, b.y - a.y, c.y0, c.y1], [a.z, b.z - a.z, c.z0, c.z1]]) {
        if (Math.abs(d) < 1e-6) { if (o < lo - e || o > hi + e) t1 = -1; continue; }
        const u = (lo - e - o) / d, v = (hi + e - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
      }
      if (t0 <= t1 && t0 > 0 && t0 < f) f = t0;
    }
    for (let i = 1; i <= 6; i++) { const t = (i / 6) * f; if (a.y + (b.y - a.y) * t < this.alt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) + 0.3) { f = Math.min(f, ((i - 1) / 6) * f + 0.02); break; } }
    return f;
  }
}

const TECLA = { KeyJ: 'golpe', KeyK: 'empurrar', Space: 'saltar', KeyQ: 'esquivar', KeyF: 'habil', KeyR: 'curar', KeyI: 'mochila', KeyB: 'mochila', KeyE: 'usar', KeyG: 'grade', KeyC: 'chamar', KeyX: 'recusar', KeyP: 'pausa', KeyM: 'mapa', Tab: 'mapa', KeyH: 'assobio', Escape: 'pausa', Enter: 'ok' };
const BOTAO = { 0: 'usar', 1: 'esquivar', 2: 'golpe', 3: 'saltar', 4: 'empurrar', 5: 'habil', 6: 'grade', 8: 'mapa', 9: 'pausa', 10: 'assobio', 11: 'mochila', 12: 'curar', 13: 'mochila', 14: 'recusar', 15: 'chamar' };
/** Quanto se tem de puxar o manípulo do ecrã para correr sem carregar no botão. */
const PUXA = 82;

/** Teclado, rato, toque e comando reduzidos a: andar (x,z), correr, olhar (ox,oy) e pedidos de ação. */
export class Entrada {
  constructor(tela) {
    this.tela = tela; this.t = new Set(); this.pedidos = new Set(); this.antes = {}; this.x = this.z = this.ox = this.oy = 0; this.pau = null; this.dedo = null; this.corre = this.trancaCorre = false;
    this.toque = matchMedia('(pointer:coarse)').matches; this.aoSoltar = () => {};
    addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat && TECLA[e.code]) this.pedidos.add(TECLA[e.code]); this.t.add(e.code); });
    addEventListener('keyup', (e) => this.t.delete(e.code));
    addEventListener('blur', () => { this.t.clear(); this.trancaCorre = false; this.pau = this.dedo = null; });
    addEventListener('pointerdown', (e) => { this.toque = e.pointerType === 'touch'; }, true);
    tela.addEventListener('contextmenu', (e) => e.preventDefault());
    tela.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') { this.pedidos.add(e.button === 2 ? 'empurrar' : 'golpe'); if (!this.preso) { this.dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.prender(); } return; }
      const d = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
      if (e.clientX < innerWidth * 0.45 && !this.pau) this.pau = d; else if (!this.dedo) this.dedo = d;
    });
    addEventListener('pointermove', (e) => {
      if (this.preso) { this.ox += e.movementX * 0.0026; this.oy += e.movementY * 0.0021; return; }
      if (this.pau?.id === e.pointerId) { const dx = e.clientX - this.pau.x, dy = e.clientY - this.pau.y, r = Math.hypot(dx, dy), m = Math.max(50, r); this.pau.longe = r > PUXA; this.pau.dx = dx / m; this.pau.dy = dy / m; }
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
    if (this.pau) { x += this.pau.dx; z -= this.pau.dy; } let corre = !!k('ShiftLeft', 'ShiftRight') || !!this.pau?.longe;
    const g = [...(navigator.getGamepads?.() ?? [])].find((c) => c?.connected);
    if (g) {
      corre ||= !!g.buttons[7]?.pressed;
      const e = (i) => (Math.abs(g.axes[i] ?? 0) > 0.18 ? g.axes[i] : 0); x += e(0); z -= e(1); this.ox += e(2) * dt * 2.8; this.oy += e(3) * dt * 1.8;
      for (const [i, a] of Object.entries(BOTAO)) { const on = !!g.buttons[i]?.pressed; if (on && !this.antes[i]) { this.pedidos.add(a); if (a === 'usar') this.pedidos.add('ok'); } this.antes[i] = on; }
    }
    const m = Math.max(1, Math.hypot(x, z)); this.x = x / m; this.z = z / m; if (Math.hypot(x, z) < 0.2) this.parou = (this.parou ?? 0) + dt; else this.parou = 0; if (this.parou > 0.6) this.trancaCorre = false; this.corre = corre || this.trancaCorre;
  }
  pediu(a) { return this.pedidos.delete(a); }
  limpa() { this.pedidos.clear(); }
}
