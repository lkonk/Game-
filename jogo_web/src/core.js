// core.js — regras base sem gráficos: números do jogo, colisão por caixas, entrada e utilidades.
import { BOTAO, Comando } from './core-comando.js';

/** Metros e segundos. Afinar aqui; os outros módulos não têm números de equilíbrio. */
export const N = {
  noites: 7, dia: 480, preparo: 55, duracaoNoite: 200, tolerancia: 60,
  gente: 4, pao: 5, turfa: 24, metaGente: 24, bolsa: 4,
  muro: { h: 4.4, z0: -2.6, z1: 0, x: 17, vao: 2.4, alto: 3.5 },
  calcada: { meia: 3.7, fim: 66 },
  fogo: { raio: 8.5, porTurfa: 55, max: 110, dura: 95, chuva: 1.35 },
  grade: { hp: 120, subir: 3.2, cair: 0.35, reparo: 2, refazer: 14, voz: 24 },
  abrigo: { porta: 24, entre: 8 },
  heroi: { hp: 120, folego: 100, vel: 5.8, raio: 0.42, alcance: 2.9, golpe: 0.5, janela: 0.42, custoGolpe: 12, calor: 2.5, custoEmpurrao: 20, custoEsquiva: 18, recupera: 30, empurrao: 0.42, alcanceEmpurrao: 2.1, esquiva: 0.48, livre: 0.38, velEsquiva: 9.6, corre: 1.5, custoCorre: 13, custoPasseio: 4, salto: 7.3, custoSalto: 10, queda: 14.5,
    /** Guarda e golpe carregado. `apara` é a janela em segundos para devolver um golpe; `gasta` é o fôlego que custa cada ponto de dano defendido. */
    apara: 0.24, gasta: 1.5, velGuarda: 0.5, contra: 2.2, carrega: 0.75, forte: 0.62, custoForte: 20, danoForte: [1.5, 3.4] },
  /** Dificuldades: vida e dano das bestas e experiência ganha. */
  dificuldades: [{ nome: 'Peregrino', diz: 'Para conhecer a terra. As bestas são mais fracas.', hp: 0.75, dano: 0.55, xp: 1 }, { nome: 'Sentinela', diz: 'A vigia como foi pensada.', hp: 1, dano: 1, xp: 1 }, { nome: 'Mártir', diz: 'Mais vida e mais dano nas bestas, e mais experiência.', hp: 1.35, dano: 1.5, xp: 1.3 }],
  /** Fogo, gelo e veneno: segundos, dano por meio segundo e quanto cada golpe enche a medida. */
  estados: { fogo: { t: 4, dano: 0.3, enche: 0.4 }, gelo: { t: 3.5, dano: 0, enche: 0.36, preso: 1.5 }, veneno: { t: 7, dano: 0.2, enche: 0.34 }, /** O sangue não fica: enche e rebenta. As partes são da vida toda da besta. */ sangue: { t: 0, dano: 0, enche: 0.24, parte: 0.2, elite: 0.1, senhor: 0.055 } },
  gravidade: 22,
  /** Quem guarda a porta. `bolsa` e `dano` somam ao normal, `luz` é o raio que trava os afogados. Alcance e cadência vêm da arma (quest-itens.js). */
  sentinelas: {
    brites: { hp: 120, vel: 5.8, dano: 0, bolsa: 0, recupera: 1.25, calor: 1, ervas: 0, luz: 0 },
    fernao: { hp: 145, vel: 5.2, dano: 0.5, bolsa: 0, recupera: 1, calor: 1, ervas: 0, luz: 0 },
    mecia: { hp: 100, vel: 6.5, dano: 0, bolsa: 0, recupera: 1, calor: 1, ervas: 0, luz: 0 },
    gaspar: { hp: 112, vel: 5.6, dano: 0, bolsa: 2, recupera: 1, calor: 1.8, ervas: 1, luz: 4.5 },
  },
  cavalo: { vel: 10.6, galope: 1.45, custoGalope: 5, salto: 8.6, salto2: 7.4, carga: 17.5, acelera: 7, trava: 13, custoCarga: 34, tempoCarga: 0.9, pisa: 5.2, raio: 0.62, casa: { x: -4.7, z: -8.4, r: 0.5 } },
  bestas: {
    afogado: { h: 1.75, hp: 3, vel: 2.1, dano: 8, ritmo: 2, alcance: 1.5, aviso: 0.5, grade: 3, raio: 0.42, recuo: 1 },
    rastejo: { h: 1.0, hp: 2, vel: 4.1, dano: 7, ritmo: 1.7, alcance: 1.6, aviso: 0.38, grade: 1, raio: 0.45, recuo: 1.25 },
    sineiro: { h: 2.1, hp: 5, vel: 1.6, dano: 10, ritmo: 2.6, alcance: 1.7, aviso: 0.6, grade: 3, raio: 0.45, recuo: 0.8, apaga: 34 },
    casco: { h: 2.3, hp: 9, vel: 1.45, dano: 12, ritmo: 2.7, alcance: 2.1, aviso: 0.8, grade: 9, raio: 0.7, recuo: 0.3 },
    enforcado: { h: 1.95, hp: 4, vel: 3.3, dano: 9, ritmo: 1.9, alcance: 1.7, aviso: 0.42, grade: 2, raio: 0.42, recuo: 1.1 },
    lanceiro: { h: 1.9, hp: 6, vel: 2.5, dano: 12, ritmo: 2.3, alcance: 2.7, aviso: 0.62, grade: 4, raio: 0.45, recuo: 0.7 },
    arqueiro: { h: 1.8, hp: 3.5, vel: 2.8, dano: 9, ritmo: 2.8, alcance: 17, aviso: 0.9, grade: 2, raio: 0.4, recuo: 1.15, tiro: { tipo: 'virote', vel: 23, perto: 6.5 } },
    escudeiro: { h: 1.95, hp: 8, vel: 2.3, dano: 13, ritmo: 2.3, alcance: 2.3, aviso: 0.6, grade: 5, raio: 0.5, recuo: 0.45, escudo: true },
    brasido: { h: 1.72, hp: 3, vel: 3.7, dano: 22, ritmo: 6, alcance: 2.2, aviso: 0.9, grade: 12, raio: 0.45, recuo: 1, estoura: 3.4, toque: 'fogo' },
    carpideira: { h: 1.9, hp: 4.5, vel: 2.4, dano: 9, ritmo: 3.1, alcance: 14, aviso: 0.85, grade: 2, raio: 0.4, recuo: 1, tiro: { tipo: 'orbe', vel: 7.5, perto: 7, guia: 1.6 } },
    gelado: { h: 2.05, hp: 7, vel: 2.1, dano: 12, ritmo: 2.3, alcance: 2.1, aviso: 0.62, grade: 5, raio: 0.5, recuo: 0.6, toque: 'gelo' },
    lobo: { h: 1.1, hp: 3.2, vel: 5.2, dano: 9, ritmo: 2, alcance: 1.5, aviso: 0.4, grade: 1, raio: 0.45, recuo: 1.1 },
    tecedeira: { h: 1.2, hp: 5, vel: 3.4, dano: 9, ritmo: 1.6, alcance: 1.8, aviso: 0.42, grade: 2, raio: 0.65, recuo: 0.9, toque: 'veneno' },
    vulto: { h: 2, hp: 5, vel: 3, dano: 11, ritmo: 2.2, alcance: 1.9, aviso: 0.62, grade: 3, raio: 0.42, recuo: 0.8 },
    semeador: { h: 1.9, hp: 7, vel: 1.7, dano: 10, ritmo: 2.6, alcance: 1.8, aviso: 0.7, grade: 4, raio: 0.5, recuo: 0.7, toque: 'veneno' },
    gargula: { h: 1.95, hp: 8, vel: 4.4, dano: 15, ritmo: 1.8, alcance: 2.1, aviso: 0.55, grade: 6, raio: 0.55, recuo: 0.35 },
    ramudo: { h: 2.6, hp: 11, vel: 1.7, dano: 14, ritmo: 2.6, alcance: 2.5, aviso: 0.8, grade: 9, raio: 0.65, recuo: 0.25 },
    draco: { h: 1.3, hp: 6, vel: 4, dano: 11, ritmo: 2, alcance: 1.6, aviso: 0.5, grade: 3, raio: 0.6, recuo: 0.6, toque: 'fogo' },
    alferes: { h: 2, hp: 7, vel: 3, dano: 9, ritmo: 2.6, alcance: 2.4, aviso: 0.6, grade: 3, raio: 0.45, recuo: 0.8 },
    examinador: { h: 2.75, hp: 40, vel: 3, dano: 11, ritmo: 2.2, alcance: 3, aviso: 0.6, grade: 8, raio: 0.6, recuo: 0, nome: 'O Examinador', poderes: ['cortes', 'sombra', 'estilhacos', 'orbes'] },
    ausenda: { h: 3, hp: 124, vel: 2.4, dano: 8.5, ritmo: 2.4, alcance: 3.4, aviso: 0.8, grade: 9, raio: 0.7, recuo: 0, nome: 'Ausenda, a Mestra Afogada', poderes: ['sinos', 'estrelas', 'maos', 'orbes', 'sombra'] },
    serpe: { h: 3.4, hp: 78, vel: 2.9, dano: 14, ritmo: 2.4, alcance: 4.6, aviso: 0.75, grade: 20, raio: 1.5, recuo: 0, nome: 'Urrasca, a Serpe do Castelo', poderes: ['sopro', 'cauda', 'rasante', 'investe'], toque: 'fogo' },
    reflexo: { h: 1.85, hp: 46, vel: 4.6, dano: 13, ritmo: 1.3, alcance: 2.8, aviso: 0.42, grade: 5, raio: 0.45, recuo: 0, nome: 'O Teu Reflexo', poderes: ['cortes', 'espelha', 'sombra', 'investe'] },
    centuriao: { h: 2.75, hp: 58, vel: 2.8, dano: 14, ritmo: 2.2, alcance: 3.6, aviso: 0.65, grade: 12, raio: 0.7, recuo: 0, escudo: true, nome: 'O Centurião das Papoilas', poderes: ['salva', 'investe', 'invoca'], chama: 'lanceiro' },
    lenhador: { h: 3.5, hp: 72, vel: 2.4, dano: 16, ritmo: 2.7, alcance: 3.8, aviso: 0.85, grade: 18, raio: 0.95, recuo: 0, nome: 'O Lenhador Oco', poderes: ['tronco', 'raizes', 'seiva', 'investe'], chama: 'ramudo' },
    cavaleiro: { h: 1.98, hp: 26, vel: 3.5, dano: 14, ritmo: 1.7, alcance: 2.8, aviso: 0.5, grade: 5, raio: 0.5, recuo: 0.25, escudo: true, nome: 'O Cavaleiro sem Senhor', poderes: ['investe'] },
    viuva: { h: 2.9, hp: 50, vel: 2.6, dano: 10, ritmo: 2.6, alcance: 3, aviso: 0.7, grade: 9, raio: 0.7, recuo: 0, nome: 'A Viúva Branca', poderes: ['estilhacos', 'nevasca', 'invoca'], chama: 'gelado', toque: 'gelo' },
    fundidor: { h: 3.3, hp: 54, vel: 2.1, dano: 11, ritmo: 2.7, alcance: 3.5, aviso: 0.85, grade: 16, raio: 0.95, recuo: 0, nome: 'O Fundidor', poderes: ['braseiro', 'anel', 'investe'], chama: 'brasido', toque: 'fogo' },
    rei: { h: 3.5, hp: 62, vel: 2.7, dano: 11, ritmo: 2.4, alcance: 3.7, aviso: 0.72, grade: 16, raio: 0.9, recuo: 0, nome: 'O Rei Debaixo', poderes: ['anel', 'orbes', 'investe', 'invoca'], chama: 'escudeiro' },
    bispo: { h: 3, hp: 48, vel: 2.3, dano: 12, ritmo: 2.6, alcance: 3.1, aviso: 0.75, grade: 9, raio: 0.7, recuo: 0, nome: 'O Bispo Emparedado', poderes: ['sombra', 'orbes', 'anel', 'invoca'], chama: 'enforcado' },
    abade: { h: 2.8, hp: 46, vel: 1.9, dano: 15, ritmo: 2.8, alcance: 3.1, aviso: 0.85, grade: 9, raio: 0.7, recuo: 0, nome: 'O Abade Sem Rosto', poderes: ['invoca', 'orbes'], chama: 'afogado' },
    alcaide: { h: 2.6, hp: 52, vel: 2.6, dano: 15, ritmo: 2.5, alcance: 3.2, aviso: 0.72, grade: 9, raio: 0.7, recuo: 0, nome: 'O Alcaide Afogado', poderes: ['investe', 'anel'] },
    mae: { h: 3.1, hp: 44, vel: 2.8, dano: 13, ritmo: 2.2, alcance: 2.8, aviso: 0.6, grade: 9, raio: 0.75, recuo: 0, nome: 'A Mãe do Breu', poderes: ['raizes', 'espinhos'], toque: 'veneno' },
    barqueiro: { h: 3.5, hp: 26, vel: 1.35, dano: 16, ritmo: 3.4, alcance: 3.4, aviso: 1.15, grade: 16, raio: 0.9, recuo: 0, poderes: ['anel'] },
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
  constructor(alt = () => 0) { this.alt = alt; this.g = new Map(); this.vez = 0; }
  por(x0, x1, y0, y1, z0, z1, o = {}) { if (this.mudo) return {}; const c = { x0, x1, y0, y1, z0, z1, on: true, cam: true, v: 0, ...o }; for (let i = Math.floor(x0 / 8); i <= Math.floor(x1 / 8); i++) for (let k = Math.floor(z0 / 8); k <= Math.floor(z1 / 8); k++) { const n = i * 4096 + k; (this.g.get(n) ?? this.g.set(n, []).get(n)).push(c); } return c; }
  /** Tira uma caixa posta antes: a masmorra refaz-se a cada descida. */
  tira(c) { for (let i = Math.floor(c.x0 / 8); i <= Math.floor(c.x1 / 8); i++) for (let k = Math.floor(c.z0 / 8); k <= Math.floor(c.z1 / 8); k++) { const n = i * 4096 + k, q = this.g.get(n), a = q ? q.indexOf(c) : -1; if (a < 0) continue; q.splice(a, 1); if (!q.length) this.g.delete(n); } }
  /** Alguma caixa ocupa este ponto? */
  dentro(x, y, z) { for (const c of this.perto(x, x, z, z)) if (c.on && y > c.y0 && y < c.y1 && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return true; return false; }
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
    // Um degrau baixo com chão manso logo a seguir (a entrada de uma ponte, uma laje) sobe-se a andar.
    const lancil = (x, z, h, d) => { const b = this.alt(ax, az); return h - b < 0.55 && this.alt(ax + ((x - ax) / d) * 0.9, az + ((z - az) / d) * 0.9) - b < 0.8; };
    const mau = (x, z) => { const h = this.alt(x, z), d = Math.hypot(x - ax, z - az); return (x < 7400 && (Math.abs(x) > 3034 || z > 5444)) || this.veda?.(x, z, ax, az) || this.guarda?.(x, z, ax, az, p.y) || (h < fundo && h < this.alt(ax, az)) || (d > 1e-4 && p.y - h < 1.5 && (h - this.alt(ax, az)) / d > 1.15 && !lancil(x, z, h, d)); };
    if (!mau(p.x, p.z)) return false; if (!mau(p.x, az)) p.z = az; else if (!mau(ax, p.z)) p.x = ax; else {
      // Canto a pique na diagonal: desliza pela curva de nível em vez de colar.
      const e = 0.4, gx = this.alt(ax + e, az) - this.alt(ax - e, az), gz = this.alt(ax, az + e) - this.alt(ax, az - e), g = Math.hypot(gx, gz) || 1, tx = -gz / g, tz = gx / g, dx = p.x - ax, dz = p.z - az, m = dx * tx + dz * tz, k = Math.sign(m || 1) * Math.max(Math.abs(m), Math.hypot(dx, dz) * 0.35); p.x = ax; p.z = az;
      for (const [q, f] of [[k, 0], [k, 0.45], [-k, 0], [-k, 0.45]]) { const x = ax + tx * q - (gx / g) * Math.abs(q) * f, z = az + tz * q - (gz / g) * Math.abs(q) * f; if (!mau(x, z)) { p.x = x; p.z = z; break; } }
    } return true;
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

const TECLA = { KeyJ: 'golpe', KeyV: 'defender', KeyL: 'defender', KeyT: 'alvo', ControlLeft: 'defender', KeyK: 'empurrar', Space: 'saltar', KeyQ: 'esquivar', KeyF: 'habil', KeyZ: 'feitico', KeyN: 'trocar', KeyU: 'dom', KeyY: 'dom', KeyR: 'curar', KeyO: 'segunda', Digit1: 'segunda', KeyI: 'mochila', KeyB: 'mochila', KeyE: 'usar', KeyG: 'grade', KeyC: 'chamar', KeyX: 'recusar', KeyP: 'pausa', KeyM: 'mapa', Tab: 'mapa', KeyH: 'assobio', Escape: 'pausa', Enter: 'ok' };
/** Pedidos que também contam enquanto se mantém o botão carregado. */
const MANTEM = new Set(['golpe', 'defender', 'trocar', 'cruzD']);
/** Quanto se tem de puxar o manípulo do ecrã para correr sem carregar no botão. */
const PUXA = 82;

/** Teclado, rato, toque e comando reduzidos a: andar (x,z), correr, olhar (ox,oy) e pedidos de ação. */
export class Entrada {
  constructor(tela) {
    this.tela = tela; this.t = new Set(); this.pedidos = new Set(); this.segura = new Set(); this.sens = 1; this.antes = {}; this.x = this.z = this.ox = this.oy = 0; this.pau = null; this.dedo = null; this.corre = this.trancaCorre = false; this.comando = new Comando();
    this.toque = matchMedia('(pointer:coarse)').matches; this.aoSoltar = () => {};
    addEventListener('keydown', (e) => { this.comando.ativa(false); if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault(); if (!e.repeat && TECLA[e.code]) this.carrega(TECLA[e.code]); this.t.add(e.code); });
    addEventListener('keyup', (e) => { this.t.delete(e.code); if (TECLA[e.code]) this.segura.delete(TECLA[e.code]); });
    addEventListener('blur', () => { this.t.clear(); this.segura.clear(); this.trancaCorre = false; this.pau = this.dedo = null; });
    addEventListener('pointerdown', (e) => { this.toque = e.pointerType === 'touch'; this.comando.ativa(false); }, true);
    tela.addEventListener('contextmenu', (e) => e.preventDefault());
    tela.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') { this.carrega(e.button === 2 ? 'defender' : e.button === 1 ? 'alvo' : 'golpe'); if (!this.preso) { this.dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.prender(); } return; }
      const d = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
      if (e.clientX < innerWidth * 0.45 && !this.pau) this.pau = d; else if (!this.dedo) this.dedo = d;
    });
    addEventListener('pointermove', (e) => {
      if (this.preso) { this.ox += e.movementX * 0.0026 * this.sens; this.oy += e.movementY * 0.0021 * this.sens; return; }
      if (this.pau?.id === e.pointerId) { const dx = e.clientX - this.pau.x, dy = e.clientY - this.pau.y, r = Math.hypot(dx, dy), m = Math.max(50, r); this.pau.longe = r > PUXA; this.pau.dx = dx / m; this.pau.dy = dy / m; }
      else if (this.dedo?.id === e.pointerId) { this.ox += (e.clientX - this.dedo.x) * 0.006 * this.sens; this.oy += (e.clientY - this.dedo.y) * 0.005 * this.sens; this.dedo.x = e.clientX; this.dedo.y = e.clientY; }
    });
    for (const s of ['pointerup', 'pointercancel']) addEventListener(s, (e) => { if (this.pau?.id === e.pointerId) this.pau = null; if (this.dedo?.id === e.pointerId) this.dedo = null; if (e.pointerType === 'mouse') this.segura.delete(e.button === 2 ? 'defender' : 'golpe'); });
    document.addEventListener('pointerlockchange', () => { if (!this.preso) this.aoSoltar(); });
  }
  get preso() { return document.pointerLockElement === this.tela; }
  prender() { if (this.toque || this.preso) return; try { this.tela.requestPointerLock()?.catch?.(() => {}); } catch { /* fica o arrastar */ } }
  soltar() { this.segura.clear(); if (this.preso) document.exitPointerLock(); }
  ler(dt) {
    const k = (...c) => (c.some((v) => this.t.has(v)) ? 1 : 0); let x = k('KeyD') - k('KeyA'), z = k('KeyW') - k('KeyS');
    this.ox += (k('ArrowRight') - k('ArrowLeft')) * dt * 2.2; this.oy += (k('ArrowDown') - k('ArrowUp')) * dt * 1.4;
    if (this.pau) { x += this.pau.dx; z -= this.pau.dy; } let corre = !!k('ShiftLeft', 'ShiftRight') || !!this.pau?.longe;
    const g = this.comando.le(); if (g) {
      corre ||= g.b[7]; x += g.lx; z -= g.ly; this.ox += g.rx * dt * 2.8 * this.sens; this.oy += g.ry * dt * 1.8 * this.sens;
      for (const i in BOTAO) { const a = BOTAO[i]; if (a === 'correr') continue; if (g.novo(i)) { this.carrega(this.segura.has('defender') ? { habil: 'dom', cruzD: 'segunda' }[a] ?? a : a); if (a === 'usar') this.pedidos.add('ok'); } else if (g.largou(i)) this.segura.delete(a); }
    }
    const m = Math.max(1, Math.hypot(x, z)); this.x = x / m; this.z = z / m; if (Math.hypot(x, z) < 0.2) this.parou = (this.parou ?? 0) + dt; else this.parou = 0; if (this.parou > 0.6) this.trancaCorre = false; this.corre = corre || this.trancaCorre;
  }
  /** Um botão desce: fica o pedido e, se for dos que se mantêm, fica seguro até o largarem. */
  carrega(a) { this.pedidos.add(a); if (MANTEM.has(a)) this.segura.add(a); }
  larga(a) { this.segura.delete(a); }
  pediu(a) { return this.pedidos.delete(a); }
  limpa() { this.pedidos.clear(); }
}
/** Que céu tem cada noite (e o seu dia): a última é sempre a do Barqueiro; depois dela os céus vão rodando. */
export const ceuDe = (n) => [0, 1, 2, 3, 5, 6, 4][n] ?? [2, 5, 3, 6][n % 4];
