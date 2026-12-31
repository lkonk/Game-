// player-duelo.js — a esgrima a fundo: aprumo que se parte, golpe de misericórdia, bestas atiradas ao ar, reações entre elementos e o Fulgor que paga os dons.
import { prende, longe, sorte } from './core.js';
import { CORES } from './entities-magia.js';

/** Quanto cada pancada tira ao aprumo de uma besta (de 0 a 1), antes do peso dela. */
const ABALA = { golpe: 0.1, pesado: 0.3, empurrao: 0.17, tiro: 0.06, fogo: 0.09, gelo: 0.12, magia: 0.1, raio: 0.16 };
/** Fulgor ganho por cada coisa bem feita. Três medidas cheias, no máximo. */
const LUME = { acerto: 0.045, certeiro: 0.09, aparou: 0.4, esquivou: 0.34, morre: 0.1, final: 0.3, reage: 0.16 };
export const FULGOR = 3;
const RAIO = [1.5, 1.9, 3.2];

export class Duelo {
  constructor(jogo) { this.j = jogo; this.final = null; this.perto = null; this.dica = 0; }
  get f() { return this.j.p.dons?.f ?? 0; }
  set f(v) { if (this.j.p.dons) this.j.p.dons.f = prende(v, 0, FULGOR); }
  /** Sinais do jogo que enchem o Fulgor. */
  ouve(n, d) { if (n === 'acerto') { if (d.tipo !== 'empurrao') this.f += (d.certeiro ? LUME.certeiro : LUME.acerto) * (this.j.ares?.fulgor ?? 1); } else if (n in LUME) { this.f += LUME[n]; if (n === 'aparou' && d.b?.hp > 0) this.abala(d.b, 'pesado', 1.35); } }

  // ---------- Aprumo ----------
  /** Um senhor aprende: cada vez que verga, a próxima custa mais. */
  resiste(b) { return b.c.nome ? 3.4 * (1 + 0.35 * (b.vergou ?? 0)) : b.elite ? 1.9 : 0.75 + Math.min(1.1, (b.c.h - 1.6) * 0.9 + (b.c.escudo ? 0.3 : 0)); }
  /** Uma pancada passou. Cheio o aprumo, a besta verga e fica à mercê. */
  abala(b, tipo, k = 1) {
    if (b.hp <= 0 || b.verg > 0 || b.inv > 0 || b.some || b.m?.canta || b.est === 'sobe') return; b.apr = (b.apr ?? 0) + ((ABALA[tipo] ?? 0.08) * k * (1 + (this.j.heroi.a.recuo ?? 0) * 0.25 + (this.j.heroi.a.verga ?? 0))) / this.resiste(b); b.aprT = b.c.nome ? 4 : 2.6; if (b.apr < 1) return;
    b.apr = 1; b.vergou = (b.vergou ?? 0) + 1; b.verg = b.c.nome ? 3.8 : 3.6; const t = b.verg; this.j.bestas.atordoa(b, t); b.zanga = 14; this.j.diz('verga', { p: b.p, b }); if (!this.j.p.rpg.dicas.verga) { this.j.p.rpg.dicas.verga = 1; this.j.vigilia.avisa('Perdeu o aprumo. Golpeia de perto para o golpe de misericórdia.'); }
  }
  /** Atira a besta ao ar. As pesadas e as que voam não saem do chão. */
  ergue(b, v = 7.4) { if (b.hp <= 0 || b.c.nome || (b.voa > 0.1 && !b.sus) || b.c.recuo < 0.3 || b.c.h > 2.7 || b.est === 'sobe' || b.inv > 0) return false; b.sus = true; b.sv = Math.max(b.sv ?? 0, v / Math.max(1, b.c.h / 1.9)); b.voa = Math.max(b.voa ?? 0, 0.02); b.est = 'tonta'; b.k = 1; b.ato = null; b.magia = null; b.afunda = 0; if (this.j.heroi.preso?.b === b) this.j.heroi.solta(); this.j.diz('levanta', { p: b.p, b }); return true; }
  /** Um golpe dado a quem está no ar segura-o mais um pouco. */
  malha(b, forte) { if (!b.sus) return; if (forte) { b.sv = -13; b.crava = true; } else b.sv = Math.max(b.sv, 2.7); }
  /** Besta que não manda no próprio corpo: no ar ou vergada. Devolve verdadeiro se o passo dela acaba aqui. */
  segura(b, dt) {
    if (b.aprT > 0) b.aprT -= dt; else if (b.apr > 0 && !(b.verg > 0)) b.apr = Math.max(0, b.apr - dt * 0.22); if (b.molha > 0) b.molha -= dt; if (b.veia > 0) b.veia -= dt; if (b.eco > 0 && (b.ecoT -= dt) <= 0) b.eco = 0; if (b.medida?.sangue > 0) b.medida.sangue = Math.max(0, b.medida.sangue - dt * 0.035);
    if (b.sus) { b.sv -= 15 * dt; b.voa += b.sv * dt; b.v = 0; b.k = 0.7; b.est = 'tonta'; if (b.voa <= 0) { b.voa = 0; b.sus = false; const f = b.crava; b.crava = false; b.sv = 0; this.j.diz('tomba', { p: b.p, b, forte: f }); if (f) { this.j.cena.rastos.poe(b.p, 1.7, 'fenda', 9, [0.5, 0.4, 0.3]); for (const x of this.j.bestas.vivas) if (x !== b && longe(x.p, b.p) < 2.6) this.j.bestas.fere(x, 1, b.p, 8, 'empurrao'); this.j.bestas.fere(b, 1.6 + this.j.heroi.a.dano * 0.7, this.j.heroi.p, 0, 'pesado'); } } return true; }
    if (b.verg > 0) { b.verg -= dt; b.v = 0; b.est = 'tonta'; b.k = Math.max(b.k, 0.12); b.aberta = Math.max(b.aberta ?? 0, 0.1); if (b.voa > 0) b.voa = Math.max(0, b.voa - dt * 7); if (b.verg <= 0) { b.apr = 0; b.esp = Math.max(b.esp, 0.7); } return true; }
    return false;
  }

  // ---------- Golpe de misericórdia ----------
  /** Quem está vergado e à mão. */
  aMerce(h) { if (h.noAr || h.sela || this.final) return null; let r = null, m = 9; for (const b of this.j.bestas.vivas) { if (!(b.verg > 0.15) || this.final?.b === b) continue; const d = longe(b.p, h.p) - b.c.raio; if (d < 2.3 && d < m && Math.abs(b.p.y - h.p.y) < 2) { m = d; r = b; } } return r; }
  remata(h, b) {
    const j = this.j, dx = b.p.x - h.p.x, dz = b.p.z - h.p.z; this.final = { b, t: 0, deu: false }; h.rumo = Math.atan2(dx, dz); h.imune = Math.max(h.imune, 1.7); b.verg = Math.max(b.verg, 1.8); b.rumo = Math.atan2(-dx, -dz); j.camara.duelo?.(h, b, 1.5); j.diz('finalComeca', { p: b.p, b });
  }
  /** O instante em que o ferro entra. */
  #crava() {
    const j = this.j, { b } = this.final, h = j.heroi; if (b.hp <= 0) return; b.aberta = 0; b.verg = 0; b.apr = 0; const forte = b.c.nome ? b.c.hp * 0.12 + 3 + h.a.dano * 2 : b.elite ? b.c.hp * 0.42 + 4 : 999; j.lento = Math.max(j.lento ?? 0, 0.55); j.pausaDeImpacto = 0.13; j.diz('final', { p: b.p, b });
    if (forte > 200) j.bestas.fere(b, forte, h.p, 7, 'pesado'); else { b.hp -= Math.min(b.hp - 0.01, forte * 0.6); j.diz('dano', { b, n: Math.round(forte * 6), certeiro: true }); j.bestas.fere(b, forte * 0.2, h.p, 6, 'pesado'); if (b.hp > 0) j.bestas.atordoa(b, 1.2); }
    h.folego = h.a.folego; h.hp = Math.min(h.max, h.hp + h.max * 0.07); this.f += LUME.final; j.saque.conta?.('final');
  }

  // ---------- Elementos ----------
  /** Um elemento pegou numa besta que já trazia outro. Devolve verdadeiro se os dois se gastaram. */
  reage(b, e) {
    const s = b.estado ?? {}, j = this.j, B = j.bestas, f = 1 + j.heroi.a.dano * 0.45 + (j.p.rpg.nivel - 1) * 0.06; let n = null, r = 3, d = 0;
    if ((e === 'fogo' && (s.gelo > 0 || b.preso > 0)) || (e === 'gelo' && s.fogo > 0)) { n = 'Choque térmico'; d = 2.2; s.fogo = s.gelo = 0; b.preso = 0; } else if ((e === 'fogo' && s.veneno > 0) || (e === 'veneno' && s.fogo > 0)) { n = 'Deflagração'; d = 2.6; r = 3.8; s.veneno = 0; }
    if (!n) return false; j.diz('reage', { p: { ...b.p }, b, n, e, r }); this.abala(b, 'pesado', 1.6); for (const x of [...B.vivas]) if (longe(x.p, b.p) < r + x.c.raio && Math.abs(x.p.y - b.p.y) < 2.5) { B.fere(x, d * f * (x === b ? 1 : 0.7), b.p, x === b ? 2 : 8, 'magia'); if (x.hp > 0 && n === 'Deflagração' && x !== b) { (x.estado ??= {}).fogo = 4; } }
    return n === 'Choque térmico';
  }
  encharcada(b) { const c = this.j.cena.clima; return b.molha > 0 || (!this.j.dentro && c.chuva > 0.4) || (b.casa && !this.j.dentro && b.p.y < -0.8); }
  /** Raio que salta de besta em besta; as molhadas levam mais e ficam presas ao chão. */
  raio(o, b, dano, n = 4, foi = new Set()) {
    const j = this.j, B = j.bestas; let de = o, k = 0; const l = []; while (b && k < n + (this.encharcada(b) ? 2 : 0)) { foi.add(b); l.push(b); const m = this.encharcada(b), a = { x: b.p.x, y: b.p.y + b.c.h * 0.6, z: b.p.z }; j.cena.efe.relampeja(de, a, RAIO); B.fere(b, dano * (m ? 1.7 : 1) * 0.82 ** k, de, 2, 'raio'); if (b.hp > 0 && !b.c.nome) B.atordoa(b, m ? 1.5 : 0.6); j.diz('descarga', { p: a, b, m }); if (m) j.diz('reage', { p: { ...b.p }, b, n: 'Descarga', e: 'raio', r: 1.5 }); de = a; k++; b = B.vivas.filter((x) => !foi.has(x) && longe(x.p, de) < 7.5).sort((x, y) => longe(x.p, de) - longe(y.p, de))[0]; } return l;
  }

  passo(dt) {
    const h = this.j.heroi; this.perto = h.hp > 0 && !h.acao?.startsWith('final') ? this.aMerce(h) : null; const F = this.final; if (F) { F.t += dt; const { b } = F, d = Math.max(0.1, longe(b.p, h.p)), quer = b.c.raio + 1.15; if (F.t < 0.45 && d > quer) { const v = Math.min(d - quer, 7 * dt); h.p.x += ((b.p.x - h.p.x) / d) * v; h.p.z += ((b.p.z - h.p.z) / d) * v; } if (!F.deu && F.t >= 0.52) { F.deu = true; this.#crava(); } if (F.t > 1.15 || h.hp <= 0) this.final = null; }
    if (this.f > 0 && !this.j.bestas.vivas.some((b) => b.alvo === 'heroi')) this.f -= dt * 0.006;
  }
  limpa() { this.final = null; this.perto = null; }
}
