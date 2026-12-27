// quest-loba.js — Geada: uma loba presa num ferro de caçadores a nascente de Penhalta. Não se vence, amansa-se: anda-se quando ela sossega, pára-se quando ela rosna. E o guarda-arnês: que montada se leva e o que ela veste.
import { alt } from './core-mapa.js';
import { prende, longe, vira } from './core.js';
import { TOCA } from './core-toca.js';
import { BARDAS } from './entities-barda.js';
import { ferro } from './world-toca.js';

const cs = Math.cos(TOCA.ry), sn = Math.sin(TOCA.ry), noTerreiro = (x, z) => { const X = TOCA.x + x * cs + z * sn, Z = TOCA.z - x * sn + z * cs; return { x: X, y: alt(X, Z), z: Z, raio: 0.6 }; };
const CAMA = noTerreiro(0.3, -2.6), PATA = noTerreiro(0.44, -2.22), GUARDAS = [['gelado', -4, 3], ['gelado', 4.6, 4.4], ['arqueiro', 0, 7.4]];
export const montNova = () => ({ quem: 'cavalo', b: 0, tem: {}, lobo: false });

export class Loba {
  constructor(jogo) { this.j = jogo; this.conf = 0; this.t = 0; this.humor = 'calma'; this.ht = 3; this.r = TOCA.ry; this.uiva = 4; this.guardas = null; this.ferro = ferro(); this.ferro.position.set(PATA.x, PATA.y + 0.02, PATA.z); this.ferro.rotation.y = TOCA.ry + 2.4; this.ferro.visible = false; jogo.cena.s.add(this.ferro); }
  get E() { return (this.j.p.geada ??= { n: 0 }); }
  /** O que a partida sabe da montada; no ensaio há de tudo. */
  get M() { const M = (this.j.p.mont ??= montNova()); M.tem ??= {}; return M; }
  get livre() { return this.j.isTrainingArea; }
  tem(k) { return k === 0 || this.livre || !!this.M.tem[k]; }
  get perto() { return this.d < 90 && !this.j.dentro && !this.livre; }

  // ---------- Montada e bardas ----------
  /** Compra a barda `k`: serve às duas montadas. */
  compra(k) { const E = this.j.p.ermo, B = BARDAS[k]; if (this.tem(k) || E.ferro < B.ferro || E.ouro < B.ouro) return false; E.ferro -= B.ferro; E.ouro -= B.ouro; this.M.tem[k] = 1; this.M.b = k; this.j.cavalo.acerta(); this.j.diz('forja', { p: this.j.heroi.p }); return true; }
  veste(k) { if (!this.tem(k)) return; this.M.b = k; this.j.cavalo.acerta(); this.j.diz('monta', { p: this.j.heroi.p }); }
  leva(quem) { if ((quem === 'lobo' && !this.M.lobo && !this.livre) || this.j.heroi.sela) return; this.M.quem = quem; const c = this.j.cavalo; c.acerta(); this.j.diz(c.voz(), { p: this.j.heroi.p }); }
  /** O que a ferreira mostra. */
  oficina(volta) {
    const E = this.j.p.ermo, o = []; for (let k = 1; k < 4; k++) { const B = BARDAS[k], ja = this.tem(k); o.push({ t: ja ? (this.M.b === k ? `${B.nome}: já a leva vestida` : `Vestir: ${B.nome.toLowerCase()}`) : `Mandar fazer: ${B.nome.toLowerCase()}`, sub: ja ? B.diz : `${B.diz} Custa ${B.ferro} de ferro e ${B.ouro} moedas; tens ${E.ferro} e ${E.ouro}.`, ok: ja ? this.M.b !== k : E.ferro >= B.ferro && E.ouro >= B.ouro, f: () => { if (ja) this.veste(k); else this.compra(k); return this.oficina(volta); } }); }
    if (this.M.b) o.push({ t: 'Tirar a barda', sub: 'Mais leve, mais rápido, mais assustadiço.', ok: true, f: () => { this.veste(0); return this.oficina(volta); } }); o.push({ t: 'Outra coisa', ok: true, f: volta }); return { nome: 'Ferreira', texto: 'Ponho ferro num cavalo como o ponho num homem: onde dói. Mas o que o guarda também lhe pesa.', o };
  }

  // ---------- A toca ----------
  get hud() { if (!this.amansa) return null; const a = this.humor === 'alerta'; return { t: this.conf >= 1 ? 'Ela deixa. Abre o ferro.' : a ? 'Ela rosna. Não te mexas.' : 'Ela sossega. Aproxima-te devagar.', n: `${Math.round(this.conf * 100)} %`, k: this.conf, manso: true }; }
  sugere(h, poe, l) { if (this.E.n !== 1 || !this.perto) return; const n = l.length; poe(CAMA, 3, this.conf >= 1 ? 'Abrir o ferro' : 'Ainda não te deixa chegar', () => this.#abre(), this.conf >= 1 && !h.sela); if (l.length > n) l.at(-1).antes = 1; }
  marcas() { if (this.j.dentro) return []; const n = this.E.n; return n === 2 ? [{ nome: 'A toca de Geada', x: TOCA.x, z: TOCA.z, feito: true, diz: 'A sela já não está na travessa.' }] : (this.j.p.rpg?.nivel ?? 1) >= 3 || this.E.viu ? [{ nome: 'Um uivo na neve', x: TOCA.x, z: TOCA.z, diz: 'Um uivo curto, sempre do mesmo sítio, a nascente de Penhalta. Os caçadores não voltaram para o calar.' }] : []; }
  #abre() {
    const j = this.j, fim = () => { this.E.n = 2; this.amansa = false; this.M.lobo = true; this.M.quem = 'lobo'; const c = j.cavalo; if (j.heroi.sela) j.heroi.desmonta(); c.acerta(); c.poe(CAMA.x, CAMA.z, this.r); c.f.empina = 0.9; this.ferro.userData.poe(0); j.diz('cordas', { p: PATA, forte: true }); j.diz('uivo', { p: CAMA }); j.diz('lugar', { nome: 'Geada', sub: 'A loba de Lia' }); j.saque.xp(120); j.vigilia.avisa('Geada vem quando assobiares. Na mochila, em Montada, escolhes entre ela e o cavalo.', true); return null; };
    j.diz('fala', { nome: 'A coleira', texto: 'Debaixo do pelo há uma coleira de criança, já apertada de mais. Alguém riscou nela um nome com a ponta de um prego: «Geada». E por baixo, em letras que não cabiam: «é da Lia, devolver».', o: [{ t: 'Alargar a coleira e abrir o ferro', sub: 'Ela esperou por alguém que cheirasse ao Paul.', ok: true, f: fim }] });
  }
  passo(dt) {
    const j = this.j, h = j.heroi, p = h.p, E = this.E; this.d = Math.hypot(p.x - TOCA.x, p.z - TOCA.z); if (!this.perto) { this.amansa = false; if (this.d > 130 && this.guardas && E.n === 0) this.guardas = null; return; }
    if (E.n === 2) return; if ((this.uiva -= dt) <= 0 && this.humor !== 'alerta') { this.uiva = 9 + Math.random() * 6; j.diz('uivo', { p: CAMA }); }
    if (!E.viu && this.d < 60) { E.viu = 1; j.vigilia.avisa('Um uivo curto, sempre do mesmo sítio. Há fumo frio e ferro na neve.', true); }
    if (E.n === 0) { if (!this.guardas && this.d < 24) { this.guardas = GUARDAS.map(([t, x, z]) => { const q = noTerreiro(x, z), b = j.bestas.nasce(t, q.x, q.z, true, { id: 'toca', x: TOCA.x, z: TOCA.z, r: 10, nv: 4 }); if (b) b.zanga = 14; return b; }).filter(Boolean); j.diz('aviso', {}); j.vigilia.avisa('Os caçadores gelaram à volta do que apanharam. Ainda o guardam.'); } if (this.guardas?.some((b) => b.hp > 0 && !j.bestas.l.includes(b))) this.guardas = null; if (this.guardas?.length && this.guardas.every((b) => b.hp <= 0)) { E.n = 1; this.conf = 0; j.vigilia.avisa('A loba está presa pela pata. Anda quando ela sossega, pára quando ela rosna.', true); } return; }
    // Amansar: a confiança cresce com a proximidade e com a calma, e perde-se de uma vez.
    const d = longe(p, CAMA), bravo = j.bestas.vivas.some((b) => b.alvo === 'heroi' && longe(b.p, p) < 14); this.amansa = d < 11 && !bravo; if (!this.amansa) { this.conf = Math.max(0, this.conf - dt * 0.05); return; }
    const V = h.sela ? 9 : Math.hypot(p.x - (this.px ?? p.x), p.z - (this.pz ?? p.z)) / Math.max(dt, 0.004); this.px = p.x; this.pz = p.z; this.va = (this.va ?? 0) + (V - (this.va ?? 0)) * Math.min(1, dt * 10); this.ht -= dt; if (this.conf >= 1) { this.humor = 'calma'; if (d > 6) this.conf = 0.9; return; }
    if (this.ht <= 0) { this.humor = this.humor === 'calma' ? 'alerta' : 'calma'; this.ht = this.humor === 'calma' ? 2.4 + Math.random() * 1.6 : 1.5 + Math.random() * 0.9; if (this.humor === 'alerta') { this.graca = 0.45; j.diz('rosnado', { p: CAMA }); } } if (this.humor === 'alerta') this.graca -= dt;
    const bate = h.acao && /golpe|forte|empurrar|arrasta/.test(h.acao); if (bate || (this.humor === 'alerta' && this.graca <= 0 && this.va > 0.7) || (this.va > 4.6 && d < 8)) { if ((this.susto ?? 0) <= 0) { this.susto = 1.4; this.conf = Math.max(0, this.conf - (bate ? 1 : 0.34)); this.humor = 'alerta'; this.ht = 1.8; this.graca = 0.9; j.cavalo.corpo('lobo').bote = 1; j.diz('rosnado', { p: CAMA, forte: true }); if (d < 3.6) h.sofre(7, CAMA, 8); } }
    this.susto = Math.max(0, (this.susto ?? 0) - dt); if (this.humor === 'calma') { const teto = 1 - prende((d - 2.7) / 9, 0, 0.8); if (this.conf < teto) this.conf = Math.min(teto, this.conf + dt * (0.09 + 0.12 * (1 - d / 11))); if (d < 3 && this.conf > 0.995) { this.conf = 1; j.diz('ganho', { texto: 'Ela baixa as orelhas' }); } }
  }
  anima(dt) {
    const j = this.j, E = this.E, ve = this.perto && E.n < 2 && j.p.fase !== 'menu' && !j.filme.corre; this.ferro.visible = this.perto && this.d < 70 && E.n < 3; if (E.n < 2 && this.ferro.visible) this.ferro.userData.poe(0.86); if (j.cavalo.lobo) return; const f = ve ? j.cavalo.corpo('lobo') : j.cavalo.fs.lobo; if (!f) return; f.no.visible = ve && this.d < 80; if (!f.no.visible) return; f.veste(-1);
    const p = j.heroi.p, alvo = this.d < 26 ? Math.atan2(p.x - CAMA.x, p.z - CAMA.z) : TOCA.ry, dr = Math.atan2(Math.sin(alvo - TOCA.ry), Math.cos(alvo - TOCA.ry)); this.r = vira(this.r, TOCA.ry + prende(dr, -0.7, 0.7), dt * 1.2); const a = this.amansa && this.humor === 'alerta' && this.conf < 1; f.montado = true; f.maos = null; f.ar = false; f.vento = j.cena.clima?.vento ?? 0.3; if (a) { f.bate = Math.max(f.bate, 0.62); f.trava = Math.max(f.trava, 0.4); } f.anima(dt, CAMA, this.r, 0);
  }
}
