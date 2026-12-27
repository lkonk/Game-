// quest-ares.js — o tempo que faz pesa na luta: a chuva molha, o raio procura quem está de pé, o vento desvia tiros, a neve cansa, a cinza atiça.
import { longe, prende, sorte } from './core.js';
import { CAVE, alt } from './core-mapa.js';

/** Nome, conselho dado uma vez, força de cada elemento, fôlego, alcance da vista das bestas e ganho de Fulgor. */
export const ARES = {
  limpo: { t: 'Céu limpo' }, nuvens: { t: 'Nublado' },
  bruma: { t: 'Bruma', d: 'Com bruma as bestas veem mal. Chega-te por trás.', vista: 0.6 },
  chuva: { t: 'Chuva', d: 'A chuva molha as bestas: gelo e raio pegam melhor, o fogo pega pior.', gelo: 1.3, fogo: 0.6 },
  trovoada: { t: 'Trovoada', d: 'O raio procura quem está de pé. Sai do círculo, ou leva lá as bestas.', gelo: 1.3, fogo: 0.55 },
  vendaval: { t: 'Vendaval', d: 'O vento desvia flechas e virotes.' },
  nevao: { t: 'Nevão', d: 'O nevão gela o fôlego. Junto a uma fogueira recupera-se.', gelo: 1.5, fogo: 0.8, folego: 0.65, vista: 0.8 },
  cinzas: { t: 'Chuva de cinza', d: 'A cinza ainda arde: o fogo pega muito mais depressa.', fogo: 1.6, gelo: 0.75 },
  estrelas: { t: 'Noite de estrelas', d: 'Sob estas estrelas o Fulgor enche mais depressa.', fulgor: 1.6 },
};

export class Ares {
  constructor(jogo) { this.j = jogo; this.raio = null; this.t = 9; this.rajada = 0; this.rT = 5; this.ultimo = null; }
  get fora() { const j = this.j; return j.p.fase === 'dia' && !j.dentro; }
  get nome() { return this.fora ? this.j.cena.clima.nome : 'limpo'; }
  get a() { return ARES[this.nome] ?? ARES.limpo; }
  elemento(e) { return this.a[e] ?? 1; }
  get folego() { const j = this.j, f = this.a.folego ?? 1; return f < 1 && j.bestas.aLuz(j.heroi.p) ? 1 : f; }
  get vista() { return this.a.vista ?? 1; }
  get fulgor() { return this.a.fulgor ?? 1; }
  limpa() { this.raio = null; }
  passo(dt) {
    const j = this.j, C = j.cena.clima, n = this.nome, h = j.heroi, dica = j.p.rpg?.dicas; if (n !== this.ultimo) { this.ultimo = n; if (this.a.d && dica) { j.diz('ar', { n, t: this.a.t }); if (!dica[`ar-${n}`] && !j.filme?.corre) { dica[`ar-${n}`] = 1; j.vigilia.avisa(this.a.d); } } }
    // Rajadas: curtas, com sentido certo; quem estiver a disparar que conte com elas.
    const forte = n === 'vendaval' || n === 'nevao'; if ((this.rT -= dt) <= 0) { this.rT = forte ? sorte(4, 8) : sorte(8, 17); this.rajada = 1; if (h.p.x < CAVE.x) j.diz('rajada', { p: h.p, k: forte ? 1 : 0.25 }); } this.rajada = Math.max(0, this.rajada - dt * 0.45); const s = this.rajada * (forte ? 1 : 0.35); C.sopro = Math.sin(Math.PI * prende(1 - this.rajada, 0, 1)) * (this.rajada > 0 ? 1 : 0) * (forte ? 1 : 0.6);
    if (n === 'vendaval') for (const t of j.bestas.tiros.l) if (!t.guia) { t.vx += (5 + s * 11) * dt; t.vz += (2 + s * 4) * dt; }
    if (n === 'trovoada') this.#raios(dt, h); else this.raio = null;
  }
  #raios(dt, h) {
    const j = this.j, r = this.raio; if (!r) { if ((this.t -= dt) > 0 || h.hp <= 0 || Math.hypot(h.p.x, h.p.z) < 110) return; const l = j.bestas.vivas.filter((b) => longe(b.p, h.p) < 22 && b.casa), b = l.length && Math.random() < 0.7 ? l[(Math.random() * l.length) | 0] : null, a = sorte(0, 6.28), d = b ? sorte(0, 1.2) : sorte(1.5, 6), o = b ? b.p : h.p, p = { x: o.x + Math.cos(a) * d, z: o.z + Math.sin(a) * d }; p.y = alt(p.x, p.z); if (Math.abs(p.y - h.p.y) > 4) { this.t = 2; return; } this.raio = { p, t: 1.5 }; j.cena.efe.avisa(p, 2.7, 1.5, [0.8, 1.2, 2.2]); j.diz('raioAvisa', { p }); return; }
    if (Math.random() < dt * 30) { const a = sorte(0, 6.28); j.cena.efe.solta(r.p.x + Math.cos(a) * 1.6, r.p.y + 0.1, r.p.z + Math.sin(a) * 1.6, 1, [1.5, 1.9, 3.2], { f: 0.3, tam: 0.05, sobe: 2.4, g: -0.5, vida: 0.5, forma: 1 }); } if ((r.t -= dt) > 0) return;
    this.raio = null; this.t = sorte(8, 17); const p = r.p, C = j.cena, topo = { x: p.x + sorte(-2, 2), y: p.y + 26, z: p.z + sorte(-2, 2) }; C.efe.relampeja(topo, p, [2.4, 3, 5]); C.efe.relampeja(topo, p, [1.5, 1.9, 3.2]); C.clima.fla = 1; C.clima.fT = 0.12; C.rastos.poe(p, 1.9, 'queimado', 14); j.diz('raioCai', { p, do: 'ceu' });
    for (const b of [...j.bestas.vivas]) if (longe(b.p, p) < 2.9 + b.c.raio) { j.bestas.fere(b, 7 + j.p.rpg.nivel * 0.8, p, 7, 'raio'); if (b.hp > 0) j.bestas.atordoa(b, 1); } if (longe(h.p, p) < 2.5 && Math.abs(h.p.y - p.y) < 2) h.sofre(22, p, 9, { chao: true });
  }
}
