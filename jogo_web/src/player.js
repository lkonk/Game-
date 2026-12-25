// player.js — a Sentinela: movimento, alabarda, empurrão, esquiva, turfa e a câmara.
import * as T from 'three';
import { N, FOGOS, prende, longe, vira } from './core.js';
import { Figura, alabarda } from './entities.js';
import { TURFEIRA } from './world.js';

const H = N.heroi, MH = N.muro.h;

export class Sentinela {
  constructor(jogo) {
    this.jogo = jogo; this.p = { x: 0, y: 0, z: -7, raio: H.raio };
    this.f = new Figura({ h: 1.84, sombra: true, estilo: 'heroi', roupa: 0xb8892f, roupa2: 0x463a2c, ombro: 0x8f999b, saia: 0.4, manga: 0x7c6a45, punho: 0x7d878a, luva: 0x4a3524, capa: 0x8c2f28, chapeu: ['elmo', 0x9aa5a6], barba: null, mao: alabarda, tronco: () => [new T.BoxGeometry(0.1, 0.36, 0.02).translate(0, 0.28, 0.165), new T.BoxGeometry(0.28, 0.09, 0.02).translate(0, 0.33, 0.165)].map((g) => tinta(g)) }); jogo.cena.s.add(this.f.no);
    this.luz = new T.PointLight(0xffc48a, 7, 8, 1.5); jogo.cena.s.add(this.luz);
    // Rasto do gume: um setor de anel que se apaga depressa.
    this.rasto = new T.Mesh(new T.RingGeometry(1.5, 2.75, 22, 1, 0, 2.5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe9c4, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); jogo.cena.s.add(this.rasto);
    this.renova();
  }
  renova() { const P = this.jogo.p; this.max = H.hp + (P?.melhorias.has('cota') ? 35 : 0); Object.assign(this, { hp: this.max, folego: H.folego, bolsa: 0, vy: 0, rumo: 0, acao: null, k: 0, deu: true, serie: 0, serieT: 0, imune: 0, kx: 0, kz: 0, pas: 0, espera: 0, sugestao: null, v: 0, guarda: null }); Object.assign(this.p, { x: 0, y: 0, z: -7 }); this.f.rumo = null; this.f.qy = 0.92; }
  get noAlto() { return this.p.y > MH - 0.4; }
  get cabeBolsa() { return N.bolsa + (this.jogo.p.melhorias.has('cesto') ? 3 : 0); }
  passo(dt, e, yaw) {
    const p = this.p, j = this.jogo; for (const k of ['imune', 'serieT', 'espera']) this[k] = Math.max(0, this[k] - dt); this.v = 0;
    if (this.hp <= 0) { this.k += dt / 1.2; this.#cai(dt); return; }
    const s = Math.sin(yaw), c = Math.cos(yaw), fx = s * e.z - c * e.x, fz = c * e.z + s * e.x, m = Math.hypot(fx, fz); let vx = 0, vz = 0; if (!this.acao) this.folego = Math.min(H.folego, this.folego + H.recupera * dt);
    for (const a of ['esquivar', 'empurrar', 'golpe']) if (e.pediu(a)) this.guarda = { a, t: 0.22 }; if (this.guarda && (this.guarda.t -= dt) < 0) this.guarda = null; // tolera carregar um pouco cedo
    const livre = !this.acao || (this.acao.startsWith('golpe') && this.k > 0.62), g = this.guarda?.a;
    if (g === 'esquivar' && this.acao !== 'esquiva' && this.folego >= H.custoEsquiva) { this.folego -= H.custoEsquiva; this.#age('esquiva'); this.imune = H.esquiva; if (m > 0.2) this.rumo = Math.atan2(fx, fz); j.diz('esquiva', { p }); }
    else if (g === 'empurrar' && livre && this.folego >= H.custoEmpurrao) { this.folego -= H.custoEmpurrao; this.#mira(fx, fz, m, 2.6); this.#age('empurrar'); j.diz('impulso', { p }); }
    else if (g === 'golpe' && livre && this.folego >= H.custoGolpe) { this.folego -= H.custoGolpe; this.serie = this.serieT > 0 ? (this.serie + 1) % 3 : 0; this.serieT = 1.05; this.#mira(fx, fz, m, 4); this.#age(`golpe${this.serie}`); j.diz('corte', { p, n: this.serie }); }
    if (this.acao) {
      const dur = this.acao === 'esquiva' ? H.esquiva : this.acao === 'empurrar' ? H.empurrao : H.golpe * (this.serie === 2 ? 1.25 : 1); this.k += dt / dur; const q = this.k, dx = Math.sin(this.rumo), dz = Math.cos(this.rumo);
      if (this.acao === 'esquiva') { const v = H.velEsquiva * (1.25 - q * 0.8); vx = dx * v; vz = dz * v; } else { const a = q > 0.2 && q < 0.55 ? 3.2 : 0; vx = dx * a + fx * 1.2; vz = dz * a + fz * 1.2; if (!this.deu && q >= (this.acao === 'empurrar' ? 0.3 : H.janela)) { this.deu = true; this.#acerta(dx, dz); } }
      if (this.k >= 1) this.acao = null;
    } else if (m > 0.05) { vx = fx * H.vel; vz = fz * H.vel; this.rumo = vira(this.rumo, Math.atan2(fx, fz), 12 * dt); this.v = m * H.vel; this.pas += this.v * dt; if (this.pas > 1.75) { this.pas = 0; j.diz('passo', { p, pedra: this.noAlto ? 2 : p.z > 0 ? 1 : 0 }); } }
    // Junto de um fogo aceso recupera-se devagar, até dois terços da vida.
    if (this.hp < this.max * 0.66 && FOGOS.some((o, i) => j.p.fogos[i] > 0 && longe(o, p) < 4 && Math.abs(o.y - p.y) < 1)) this.hp += H.calor * dt;
    p.x += (vx + this.kx) * dt; p.z += (vz + this.kz) * dt; this.#usa(e); this.#cai(dt);
  }
  #age(a) { this.acao = a; this.k = 0; this.deu = false; this.guarda = null; }
  #cai(dt) { const p = this.p, f = Math.exp(-7 * dt); this.kx *= f; this.kz *= f; this.jogo.cena.sol.afasta(p, true); const h = this.jogo.cena.sol.chao(p); if (p.y - h > 0.45) { this.vy -= 24 * dt; p.y = Math.max(h, p.y + this.vy * dt); if (p.y === h) { this.vy = 0; this.jogo.diz('queda', { p }); } } else { p.y += (h - p.y) * Math.min(1, dt * 18); this.vy = 0; } }
  /** Vira o golpe para quem está mais à mão; no telemóvel é o que dispensa mira. */
  #mira(fx, fz, m, r) { if (m > 0.2) this.rumo = Math.atan2(fx, fz); let a = null, n = r; for (const b of this.jogo.bestas.vivas) { const d = longe(b.p, this.p) - b.c.raio - (m > 0.2 ? Math.max(0, Math.cos(Math.atan2(b.p.x - this.p.x, b.p.z - this.p.z) - this.rumo)) : 0); if (Math.abs(b.p.y - this.p.y) < 1.4 && d < n) { n = d; a = b; } } if (a) this.rumo = Math.atan2(a.p.x - this.p.x, a.p.z - this.p.z); }
  #acerta(dx, dz) {
    const emp = this.acao === 'empurrar', al = emp ? H.alcanceEmpurrao : H.alcance, dano = (this.serie === 2 ? 2 : 1) + (this.jogo.p.melhorias.has('gume') ? 1 : 0); let n = 0;
    for (const b of this.jogo.bestas.vivas) { const x = b.p.x - this.p.x, z = b.p.z - this.p.z, d = Math.hypot(x, z); if (d > al + b.c.raio || Math.abs(b.p.y - this.p.y) > 1.5 || (d > 0.7 && (x * dx + z * dz) / d < (emp ? 0.35 : 0.05))) continue; const o = emp ? { x: b.p.x - dx, z: b.p.z - dz } : this.p; if (this.jogo.bestas.fere(b, emp ? 0 : dano, o, emp ? 13 : this.serie === 2 ? 7 : 3.5, emp ? 'empurrao' : 'golpe')) n++; }
    if (n) this.jogo.pausaDeImpacto = emp || this.serie === 2 ? 0.07 : 0.04;
  }
  sofre(dano, o, forca = 6) { if (this.imune > 0 || this.hp <= 0) return; this.hp = Math.max(0, this.hp - dano); this.imune = 0.5; const d = Math.max(0.2, longe(this.p, o)); this.kx = ((this.p.x - o.x) / d) * forca; this.kz = ((this.p.z - o.z) / d) * forca; this.f.brilho = 1; this.ferT = 0.28; this.jogo.diz('ferida', { p: this.p, dano }); if (this.hp <= 0) { this.acao = 'morto'; this.k = 0; this.jogo.vigilia.perde('caiu'); } }

  /** Uma só sugestão de cada vez: a ação útil mais próxima. */
  #sugere() {
    const P = this.jogo.p, c = this.jogo.caravana, l = [], poe = (o, r, t, f, ok = true) => { const d = longe(this.p, o); if (d < r && Math.abs(this.p.y - (o.y ?? 0)) < 1.2) l.push({ d, t, f, ok }); };
    FOGOS.forEach((f, i) => { if (P.fogos[i] < N.fogo.max - 22) poe(f, 2, this.bolsa ? (P.fogos[i] > 0 ? 'Alimentar o fogo' : 'Acender o fogo') : 'Falta turfa', () => { this.bolsa--; this.jogo.vigilia.alimenta(i); }, this.bolsa > 0); });
    const cheia = this.bolsa >= this.cabeBolsa; if (!this.noAlto) poe(TURFEIRA, 3.1, cheia ? 'Já não cabe mais' : P.turfa ? 'Carregar turfa' : 'Não há mais turfa', () => { const n = Math.min(P.turfa, this.cabeBolsa - this.bolsa); P.turfa -= n; this.bolsa += n; this.jogo.diz('turfa', { p: this.p }); }, !cheia && P.turfa > 0);
    if (c.chamavel && c.visto < 2) { if (this.noAlto && Math.abs(this.p.x) < 11) l.push({ d: 1.5, t: 'Observar a caravana', f: () => this.jogo.vigilia.observa(P.fogos[4] > 0), ok: c.visto < (P.fogos[4] > 0 ? 2 : 1) }); else if (longe(this.p, c.p) < 7) l.push({ d: 1.5, t: 'Falar com eles', f: () => this.jogo.vigilia.observa(true), ok: true }); }
    if (this.hp < this.max - 1 && P.ervas > 0 && P.fase !== 'livro') poe({ x: 0, y: 0, z: -17.5 }, 3, 'Tratar as feridas (1 erva)', () => { P.ervas--; this.hp = Math.min(this.max, this.hp + 55); this.jogo.diz('cura', { p: this.p }); });
    return l.sort((a, b) => b.ok - a.ok || a.d - b.d)[0] ?? null;
  }
  #usa(e) {
    this.sugestao = this.#sugere(); if (e.pediu('usar') && this.espera <= 0 && this.sugestao) { this.espera = 0.25; if (this.sugestao.ok) this.sugestao.f(); else this.jogo.diz('nao', {}); }
    this.ouve = longe(this.p, { x: 0, z: 0 }) < N.grade.voz; if (e.pediu('grade')) { if (this.ouve) this.jogo.vigilia.ordenaGrade(); else this.jogo.vigilia.avisa('Daqui o porteiro não te ouve.'); }
    if (e.pediu('chamar')) this.jogo.vigilia.chama(); if (e.pediu('recusar')) this.jogo.vigilia.recusa();
  }
  anima(dt) {
    this.ferT = Math.max(0, (this.ferT ?? 0) - dt); if (this.acao) this.f.age(this.acao, this.k); else if (this.ferT > 0) this.f.age('ferido', 0); else this.f.anda(dt, this.v); this.f.no.userData.v = this.acao === 'esquiva' ? 9 : this.v; this.f.anima(dt, this.p, this.rumo, this.acao ? 26 : 13);
    const p = this.p; this.luz.position.set(p.x + Math.sin(this.rumo) * 0.7, p.y + 1.8, p.z + Math.cos(this.rumo) * 0.7);
    const r = this.rasto, a = this.acao?.startsWith('golpe') && this.serie < 2 ? prende((this.k - 0.3) / 0.25, 0, 1) : 0; r.material.opacity = a > 0 && this.k < 0.85 ? 0.3 * Math.sin(a * Math.PI * 0.5) * (1 - prende((this.k - 0.55) / 0.3, 0, 1)) : 0; r.visible = r.material.opacity > 0.01; r.position.set(p.x, p.y + 1.15, p.z); r.rotation.set(0.08, this.rumo - Math.PI / 2 - 1.25, 0);
  }
}
function tinta(g) { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); const c = new T.Color(0x8c2f28), a = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) c.toArray(a, i); n.setAttribute('color', new T.BufferAttribute(a, 3)); return n; }

export class Camara {
  constructor(cam, sol) { this.c = cam; this.sol = sol; this.o = new T.Vector3(); this.tmp = new T.Vector3(); this.renova(); }
  renova() { this.yaw = 0; this.alt = 0.3; this.d = 6; this.abalo = 0; this.nova = true; this.foco = null; this.m = 0; }
  /** Aproxima o olhar de um ponto distante durante uns segundos, sem parar a partida. */
  espreita(p, t) { this.foco = { p, t }; }
  passo(dt, e, h) {
    this.yaw -= e.ox; this.alt = prende(this.alt + e.oy, -0.3, 1.1); e.ox = e.oy = 0; const k = this.nova ? 1 : 1 - Math.exp(-13 * dt), o = this.o, p = h.p; this.nova = false; o.x += (p.x - o.x) * k; o.z += (p.z - o.z) * k; o.y += (p.y + 1.7 - o.y) * k;
    const D = (this.c.aspect < 1 ? 7.6 : 6.3) + (h.noAlto ? 1.2 : 0), c = Math.cos(this.alt), s = Math.sin(this.alt), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); let f = this.sol.vista(o, { x: o.x - sy * c * D, y: o.y + s * D, z: o.z - cy * c * D }); if (s < 0) f = Math.min(f, (o.y - 0.35) / (-s * D));
    const q = Math.max(1.4, D * f - (f < 1 ? 0.2 : 0)); this.d += (q - this.d) * (q < this.d ? 1 : 1 - Math.exp(-4 * dt)); this.abalo = Math.max(0, this.abalo - dt * 1.7); const a = this.abalo ** 2 * 0.3, r = () => (Math.random() - 0.5) * a;
    this.c.position.set(o.x - sy * c * this.d + r(), o.y + s * this.d + r(), o.z - cy * c * this.d); this.tmp.set(o.x, o.y, o.z);
    if (this.foco && (this.foco.t -= dt) <= 0) this.foco = null; if (this.foco) { const z = this.foco.p.z; this.e = [new T.Vector3(1.2, 3.1, Math.max(4, z - 7.5)), new T.Vector3(0, 1.15, z)]; } this.m += ((this.foco ? 1 : 0) - this.m) * (1 - Math.exp(-4.5 * dt));
    if (this.m > 0.01 && this.e) { this.c.position.lerp(this.e[0], this.m); this.tmp.lerp(this.e[1], this.m); } this.c.lookAt(this.tmp);
  }
}
