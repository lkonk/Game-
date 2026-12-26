// player.js — a Sentinela: andar, correr, saltar, golpes, habilidade, equipamento, cavalo e a câmara.
import * as T from 'three';
import { N, FOGOS, prende, longe, vira } from './core.js';
import { Figura, Cavalo, alabarda, martelo, lanca, cajado, brilhoDe } from './entities.js';
import { comEquipamento, acende } from './entities-armas.js';
import { atributos, rpgNovo, HABIL } from './quest-itens.js';
import { AGUA } from './core-mapa.js';
import { TURFEIRA, caixa, macio, tubo } from './world.js';

const H = N.heroi, MH = N.muro.h, C = N.cavalo;
const correia = (c, s = 1) => Array.from({ length: 9 }, (_, i) => { const x = s * (-0.17 + i * 0.041); return caixa(0.05, 0.062, 0.016, x, 0.1 + i * 0.043, 0.735 * Math.sqrt(Math.max(0, 0.044 - x * x)) + 0.004, c, s * -0.8, x * 3.2); });
const pelame = (c, n = 26) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.28, q = i % 2; return macio(new T.ConeGeometry(0.055, 0.2, 5).rotateX(Math.PI + 0.55).rotateY(a).translate(Math.sin(a) * (0.2 + q * 0.04), 0.43 - q * 0.06, Math.cos(a) * (0.13 + q * 0.03)), c, 0.5); });

/** Quem se pode escolher: retrato em palavras e figura. Os números estão em `N.sentinelas`. */
export const SENTINELAS = {
  brites: { nome: 'Brites', papel: 'Alabardeira da porta', dom: 'Recupera o fôlego depressa.', forma: () => ({ h: 1.76, pele: 0xd2a27e, pelo: 0x5a2f17, cabelo: ['tranca', 0x7a3f1c], iris: 0x3f5a3a, labios: 0xa85a4b, zanga: 0.06, rosto: 0.95, ombros: 0.95, roupa: 0x9a6f26, roupa2: 0x3f3529, barra: 0x8c2f28, ombro: 0x7f8b8c, saia: 0.44, manga: 0x7a2c26, punho: 0x8b9698, manguito: 0x9aa5a6, luva: 0x4a3221, gola: 0x8a9496, capa: 0x8c2f28, chapeu: ['elmo', 0x7f8b8a], mao: alabarda, tronco: () => [caixa(0.045, 0.3, 0.014, 0, 0.27, 0.156, 0x8c2f28), caixa(0.17, 0.045, 0.014, 0, 0.32, 0.158, 0x8c2f28), ...correia(0x3a2718)] }) },
  fernao: { nome: 'Fernão', papel: 'Ferreiro', dom: 'Bate mais forte e aguenta mais. É lento.', forma: () => ({ h: 1.86, largo: 1.08, pele: 0xb97f58, pelo: 0x2a1a12, cabelo: ['calvo', 0x2d1d14], barba: 0x33211a, barbaL: 1.45, zanga: 0.22, rosto: 1.07, barriga: 0.22, ombros: 1.1, roupa: 0x5b6468, roupa2: 0x3a2d22, saia: 0.36, manga: 0x5b6468, punho: 0xb97f58, manguito: 0x4d3120, luva: 0x4d3120, gola: 0x4a3a2a, mao: martelo, tronco: () => [macio(new T.CylinderGeometry(0.19, 0.235, 0.42, 14, 1, true, -1.05, 2.1).scale(1, 1, 0.8).translate(0, 0.22, 0.012), 0x59402c, 0.35), caixa(0.04, 0.2, 0.02, -0.13, 0.45, 0.1, 0x4d3120, 0.2, 0, -0.5), caixa(0.04, 0.2, 0.02, 0.13, 0.45, 0.1, 0x4d3120, -0.2, 0, -0.5), ...pelame(0x4b3a2b)], anca: () => [macio(new T.CylinderGeometry(0.245, 0.3, 0.5, 14, 1, true, -0.95, 1.9).scale(1, 1, 0.85).translate(0, -0.2, 0.02), 0x59402c, 0.35), tubo(0.014, 0.014, 0.24, -0.23, -0.05, 0.08, 0x8b9494, 6)] }) },
  mecia: { nome: 'Mécia', papel: 'Batedora do paul', dom: 'Corre mais e chega mais longe. É frágil.', forma: () => ({ h: 1.7, magro: 0.92, pele: 0x8a5a3c, pelo: 0x17100c, cabelo: ['longo', 0x1c1410], iris: 0x1c120b, labios: 0x7a3d32, zanga: 0.1, rosto: 0.94, ombros: 0.92, roupa: 0x4d6138, roupa2: 0x5a4631, saia: 0.3, barra: 0xb08a3c, manga: 0xc8b68e, punho: 0xc8b68e, manguito: 0x5d3f28, luva: 0x8a5a3c, gola: 0x2f4a33, bota: 0x5a3b24, capa: 0x2f4a33, chapeu: ['pena', 0x6b3b25], mao: lanca, tronco: () => [...correia(0x5d3f28, -1), macio(new T.CylinderGeometry(0.055, 0.045, 0.42, 10).rotateZ(0.5).translate(-0.05, 0.25, -0.2), 0x5d3f28, 0.3)] }) },
  gaspar: { nome: 'Frei Gaspar', papel: 'Guardião da chama', dom: 'A lanterna trava os afogados. Leva mais turfa.', forma: () => ({ h: 1.78, pele: 0xd9b08f, pelo: 0xb8b2a6, cabelo: ['tonsura', 0xb8b2a6], barba: 0xc9c4b8, barbaL: 1.2, iris: 0x4a6a80, zanga: -0.08, barriga: 0.225, roupa: 0x6b4c33, roupa2: 0x4a3524, saia: 0.86, manga: 0x6b4c33, punho: 0x7a583b, manguito: 0x5b3f2a, gola: 0x54391f, bota: 0x5a3b24, mao: cajado, tronco: () => [macio(new T.TorusGeometry(0.17, 0.055, 8, 20).rotateX(Math.PI / 2).scale(1.12, 1.1, 0.85).translate(0, 0.47, -0.01), 0x54391f, 0.4), tubo(0.012, 0.012, 0.2, 0, 0.32, 0.165, 0x2b1c10, 5), caixa(0.03, 0.1, 0.02, 0, 0.21, 0.165, 0xb89a55), caixa(0.075, 0.025, 0.02, 0, 0.225, 0.166, 0xb89a55)], anca: () => [tubo(0.013, 0.013, 0.42, 0.07, -0.16, 0.23, 0xcbb98d, 5), macio(new T.SphereGeometry(0.024, 7, 6).translate(0.07, -0.38, 0.23), 0xcbb98d)] }) },
};

export class Sentinela {
  constructor(jogo) {
    this.jogo = jogo; this.p = { x: 0, y: 0, z: -7, raio: H.raio }; this.figs = {};
    for (const k in SENTINELAS) { const f = (this.figs[k] = new Figura({ sombra: true, estilo: 'heroi', ...SENTINELAS[k].forma() })); jogo.cena.s.add(f.no); if (k === 'gaspar') this.#chama(f); }
    this.luz = new T.PointLight(0xffcf9e, 7, 8, 1.5); jogo.cena.s.add(this.luz);
    // Rasto do gume: um setor de anel que se apaga depressa.
    this.rasto = new T.Mesh(new T.RingGeometry(1.5, 2.75, 22, 1, 0, 2.5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe9c4, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); jogo.cena.s.add(this.rasto);
    this.veste('brites'); this.renova();
  }
  /** Troca de sentinela: figura e números. */
  veste(k) { this.quem = k; this.nome = SENTINELAS[k].nome; this.s = N.sentinelas[k]; this.#despe(); this.f = this.figs[k]; for (const n in this.figs) this.figs[n].no.visible = n === k; this.a = atributos(k, rpgNovo(k)); }
  #chama(f) { const v = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), new T.MeshBasicMaterial({ color: 0xffc56a })), h = brilhoDe(0xffa040, 1.5); v.position.z = h.position.z = 1.66; v.position.y = h.position.y = -0.02; f.arma.add(v, h); }
  #despe() { if (!this.traje) return; const f = this.traje; f.no.removeFromParent(); f.no.traverse((o) => o.isMesh && o.geometry.dispose()); f.mat.dispose(); f.capaMat?.dispose(); this.traje = null; this.aspeto = ''; }
  /** Refaz contas e figura depois de mexer no equipamento, nos pontos ou nas melhorias. A figura só se refaz se o aspeto mudou. */
  recalcula() {
    const R = this.jogo.p.rpg, eq = R.eq, m = this.max || 1, novo = atributos(this.quem, R, this.jogo.p.melhorias); this.a = novo; this.max = novo.vida; if (this.hp > 0) this.hp = prende(this.hp + Math.max(0, this.max - m), 1, this.max); this.folego = Math.min(this.folego ?? 0, novo.folego);
    const base = eq.arma.r === 0 && eq.arma.id === 1 && !eq.elmo && !eq.peito, asp = base ? 'base' : [eq.arma, eq.elmo, eq.peito].map((i) => (i ? i.t + i.r : '-')).join(); if (asp === this.aspeto) return; const velha = this.f; this.#despe(); this.aspeto = asp;
    if (base) this.f = this.figs[this.quem]; else { const f = (this.traje = new Figura({ sombra: true, estilo: 'heroi', ...comEquipamento(SENTINELAS[this.quem].forma(), eq) })); acende(f, eq.arma); if (this.quem === 'gaspar' && eq.arma.t === 'cajado') this.#chama(f); this.jogo.cena.s.add(f.no); this.f = f; }
    for (const n in this.figs) this.figs[n].no.visible = this.figs[n] === this.f; this.f.rumo = velha.rumo; this.f.fase = velha.fase; this.f.qy = velha.qy; for (const n in this.f.j) this.f.j[n].rotation.copy(velha.j[n].rotation); this.f.no.position.copy(velha.no.position); this.f.no.rotation.copy(velha.no.rotation);
  }
  /** Menu: as quatro na calçada, com a escolhida um passo à frente. */
  posa(dt) { if (this.traje || !this.f) this.veste(this.quem); let i = 0; for (const k in this.figs) { const f = this.figs[k], eu = k === this.quem; f.no.visible = true; const m = (f.m ??= { x: 0, y: 0, z: 13 }), a = eu ? 1 : 0; m.x = (1.5 - i) * 1.12; m.z += (13.2 - a * 1.25 + Math.abs(i - 1.5) * 0.12 - m.z) * Math.min(1, dt * 6); f.anda(dt, 0); f.no.userData.v = 0.6; f.anima(dt, m, Math.PI + (i - 1.5) * 0.12); if (eu) Object.assign(this.p, { x: m.x, y: 0, z: m.z }); i++; } this.luz.position.set(this.p.x - 1.2, 2.3, this.p.z - 2.2); this.luz.intensity = 3.5; this.rasto.visible = false; }
  renova(fica = false) { const P = this.jogo.p; this.sela = false; this.carga = 0; this.p.raio = H.raio; this.hp = 0; if (P?.rpg) this.recalcula(); else this.max = this.s.hp; Object.assign(this, { hp: this.max, folego: this.a.folego, noAr: false, corre: false, cansada: false, picado: false, giro: 0, habT: 0, bolsa: 0, vy: 0, rumo: 0, acao: null, k: 0, deu: true, serie: 0, serieT: 0, imune: 0, kx: 0, kz: 0, pas: 0, espera: 0, sugestao: null, v: 0, guarda: null }); if (!fica) Object.assign(this.p, { x: 0, y: 0, z: -7 }); this.f.rumo = null; this.f.qy = 0.92; }
  get noAlto() { return this.p.y > MH - 0.4 && this.p.z > -3.2 && this.p.z < 0.6 && Math.abs(this.p.x) < 17.2; }
  /** Dentro de água anda-se devagar. */
  get molhado() { return this.p.y < AGUA - 0.12; }
  get cabeBolsa() { return N.bolsa + this.s.bolsa + (this.jogo.p.melhorias.has('cesto') ? 3 : 0); }
  passo(dt, e, yaw) {
    const p = this.p, j = this.jogo; for (const k of ['imune', 'serieT', 'espera', 'habT']) this[k] = Math.max(0, this[k] - dt); this.v = 0;
    if (this.hp <= 0) { this.k += dt / 1.2; this.#cai(dt); return; }
    const s = Math.sin(yaw), c = Math.cos(yaw), fx = s * e.z - c * e.x, fz = c * e.z + s * e.x, m = Math.hypot(fx, fz); let vx = 0, vz = 0; if (!this.acao && !this.corre) this.folego = Math.min(this.a.folego, this.folego + H.recupera * this.a.recupera * dt); if (this.folego < 2) this.cansada = true; else if (this.folego > 30) this.cansada = false; if (e.pediu('curar')) this.cura();
    const cerco = j.bestas.vivas.some((b) => b.alvo === 'heroi' && longe(b.p, p) < 18); this.corre = e.corre && m > 0.55 && !this.cansada && !this.molhado && !this.acao && !(this.sela && this.carga > 0); if (this.corre) this.folego = Math.max(0, this.folego - (this.sela ? C.custoGalope : cerco ? H.custoCorre : H.custoPasseio) * dt);
    for (const a of ['esquivar', 'empurrar', 'golpe', 'saltar', 'habil']) if (e.pediu(a)) this.guarda = { a, t: 0.22 }; if (this.guarda && (this.guarda.t -= dt) < 0) this.guarda = null; // tolera carregar um pouco cedo
    if (this.sela) return this.#cavalga(dt, e, fx, fz, m);
    const livre = !this.acao || (this.acao.startsWith('golpe') && this.k > 0.62), g = this.guarda?.a, chao = !this.noAr, HB = HABIL[this.quem];
    if (g === 'saltar' && chao && (livre || this.acao === 'esquiva') && this.folego >= H.custoSalto) { this.folego -= H.custoSalto; this.acao = null; this.guarda = null; this.vy = H.salto; this.noAr = true; p.y += 0.02; j.diz('salto', { p }); }
    else if (g === 'habil' && chao && livre && this.habT <= 0) { this.habT = HB.espera * (j.p.rpg.nivel >= 5 ? 0.75 : 1); this.#mira(fx, fz, m, 6); this.#age('habil'); this.imune = Math.max(this.imune, HB.corre ? HB.dur : 0.3); this.passou = new Set(); j.diz('habil', { p, quem: this.quem }); }
    else if (g === 'esquivar' && chao && this.acao !== 'esquiva' && this.folego >= H.custoEsquiva) { this.folego -= H.custoEsquiva; this.#age('esquiva'); this.imune = H.esquiva; if (m > 0.2) this.rumo = Math.atan2(fx, fz); j.diz('esquiva', { p }); }
    else if (g === 'empurrar' && chao && livre && this.folego >= H.custoEmpurrao) { this.folego -= H.custoEmpurrao; this.#mira(fx, fz, m, 2.6); this.#age('empurrar'); j.diz('impulso', { p }); }
    else if (g === 'golpe' && livre && this.folego >= Math.min(this.a.custo, this.a.folego)) this.#golpeia(fx, fz, m);
    if (this.acao) {
      const dur = this.acao === 'esquiva' ? H.esquiva : this.acao === 'habil' ? HB.dur : this.acao === 'empurrar' ? H.empurrao : this.a.golpe * (this.serie === 2 ? 1.25 : 1); this.k += dt / dur; const q = this.k, dx = Math.sin(this.rumo), dz = Math.cos(this.rumo);
      if (this.acao === 'esquiva') { const v = H.velEsquiva * (1.25 - q * 0.8); vx = dx * v; vz = dz * v; } else if (this.acao === 'habil') { if (HB.corre) { vx = dx * HB.corre; vz = dz * HB.corre; this.#habilita(HB); } else if (!this.deu && q >= HB.bate) { this.deu = true; this.#habilita(HB); } this.giro = this.quem === 'brites' ? prende((q - 0.15) / 0.7, 0, 1) * Math.PI * 2 : 0; } else { const a = q > 0.2 && q < 0.55 ? 3.2 : 0; vx = dx * a + fx * 1.2; vz = dz * a + fz * 1.2; if (!this.deu && q >= (this.acao === 'empurrar' ? 0.3 : H.janela)) { this.deu = true; this.#acerta(dx, dz); } }
      if (this.k >= 1) { this.acao = null; this.giro = 0; }
    } else if (m > 0.05) { const va = this.a.vel * (this.molhado ? 0.62 : this.corre ? H.corre : 1); vx = fx * va; vz = fz * va; this.rumo = vira(this.rumo, Math.atan2(fx, fz), (this.noAr ? 5 : 12) * dt); this.v = m * va; if (!this.noAr) this.pas += this.v * dt; if (this.pas > (this.corre ? 2.5 : 1.75)) { this.pas = 0; j.diz(this.molhado ? 'chapinha' : 'passo', { p, pedra: this.noAlto ? 2 : p.z < 80 && p.y > -0.1 ? 1 : 0 }); } }
    // Junto de um fogo aceso recupera-se devagar, até dois terços da vida.
    if (this.hp < this.max * 0.66 && (FOGOS.some((o, i) => j.p.fogos[i] > 0 && longe(o, p) < 4 && Math.abs(o.y - p.y) < 1) || j.cena.ermos.some((o) => o.k > 0.5 && longe(o, p) < 4.5))) this.hp += H.calor * this.s.calor * dt;
    const ax = p.x, az = p.z; p.x += (vx + this.kx) * dt; p.z += (vz + this.kz) * dt; j.cena.sol.limita(p, ax, az); this.#usa(e); this.#cai(dt);
  }
  /** Golpe normal, terceiro golpe pesado, ou golpe em queda se for dado no ar. */
  #golpeia(fx, fz, m) { this.folego = Math.max(0, this.folego - this.a.custo); this.picado = this.noAr && !this.sela; if (this.picado) this.vy = Math.min(this.vy, -4); this.serie = this.picado ? 2 : this.serieT > 0 ? (this.serie + 1) % 3 : 0; this.serieT = 1.05; this.#mira(fx, fz, m, 4); this.#age(`golpe${this.serie}`); this.jogo.diz('corte', { p: this.p, n: this.serie }); }
  /** O efeito da habilidade: à volta de quem a usa ou, na estocada, em tudo o que se atravessa. */
  #habilita(HB) {
    const j = this.jogo, p = this.p; let n = 0; for (const b of j.bestas.vivas) { if (this.passou.has(b) || longe(b.p, p) > HB.raio + b.c.raio || Math.abs(b.p.y - p.y) > 2.4) continue; this.passou.add(b); if (j.bestas.fere(b, (1 + this.a.dano) * HB.dano, p, HB.forca, 'golpe', this.#certeiro())) { n++; if (HB.tonta && b.hp > 0 && b.c.recuo > 0) { b.est = 'tonta'; b.k = HB.tonta; } } } if (HB.cura) this.hp = Math.min(this.max, this.hp + HB.cura); if (n) j.pausaDeImpacto = 0.06; if (!HB.corre || n) j.diz('habilBate', { p, quem: this.quem, raio: HB.raio });
  }
  #certeiro() { return Math.random() < this.a.critico; }
  /** Uma erva bebe-se em qualquer lado, mesmo no meio da luta. */
  cura() { const P = this.jogo.p; if (this.hp <= 0 || this.hp >= this.max - 1 || P.ervas <= 0 || (this.bebeu ?? 0) > performance.now()) return; this.bebeu = performance.now() + 700; P.ervas--; this.hp = Math.min(this.max, this.hp + 50 * (1 + this.a.cura)); this.jogo.diz('cura', { p: this.p }); }
  /** Montada: o cavalo tem inércia, pisa quem apanha a trote largo e a esquiva passa a desmontar. */
  #cavalga(dt, e, fx, fz, m) {
    const j = this.jogo, c = j.cavalo, p = this.p, g = this.guarda?.a, livre = !this.acao || this.k > 0.62;
    if (g === 'esquivar') { this.guarda = null; this.desmonta(); return; } if (g === 'habil') this.guarda = null; if (g === 'saltar' && !this.noAr && c.v > 2 && this.folego >= H.custoSalto) { this.guarda = null; this.folego -= H.custoSalto; this.vy = C.salto; this.noAr = true; j.diz('salto', { p, cavalo: true }); }
    if (g === 'empurrar' && this.carga <= 0 && this.folego >= C.custoCarga) { this.guarda = null; this.folego -= C.custoCarga; this.carga = C.tempoCarga; j.diz('carga', { p }); } else if (g === 'golpe' && livre && this.folego >= Math.min(this.a.custo, this.a.folego)) this.#golpeia(fx, fz, m);
    this.carga = Math.max(0, this.carga - dt); const quer = m > 0.05 ? Math.atan2(fx, fz) : c.rumo, dif = Math.atan2(Math.sin(quer - c.rumo), Math.cos(quer - c.rumo)), va = (this.molhado ? 0.45 : 1) * (this.carga > 0 ? C.carga : m * C.vel * (this.corre ? C.galope : 1) * Math.max(m > 0.05 && Math.abs(dif) > 1.6 ? 0 : 0.25, Math.cos(dif)));
    c.rumo += prende(dif, -1, 1) * Math.min(Math.abs(dif), (4.4 - c.v * 0.17) * dt) / Math.max(0.001, Math.min(1, Math.abs(dif))); c.v += prende(va - c.v, -C.trava * dt, C.acelera * (this.carga > 0 ? 3 : 1) * dt);
    const dx = Math.sin(c.rumo), dz = Math.cos(c.rumo), ax = p.x, az = p.z; p.x += dx * c.v * dt; p.z += dz * c.v * dt; j.cena.sol.limita(p, ax, az, -1.5); j.cena.sol.afasta(p, true); let h = j.cena.sol.chao(p); if (h - p.y > 0.45 + c.v * dt * 1.2 || (p.z < 1 && h > 0.25 && j.cena.sol.alt(p.x, p.z) < 0.2)) { p.x = ax; p.z = az; c.v *= 0.5; h = j.cena.sol.chao(p); } const andou = Math.hypot(p.x - ax, p.z - az); if (andou < c.v * dt * 0.4) c.v *= 0.9; if (this.noAr) { this.vy -= N.gravidade * dt; p.y += this.vy * dt; if (p.y <= h && this.vy < 0) { p.y = h; this.vy = 0; this.noAr = false; j.diz('queda', { p }); } } else p.y += (h - p.y) * Math.min(1, dt * 14); this.v = c.v;
    if (!this.noAr) this.pas += andou; if (this.pas > 1.1 + c.v * 0.1) { this.pas = 0; j.diz(this.molhado ? 'chapinha' : 'trote', { p, pedra: p.z < 80 && p.y > -0.1, v: c.v }); }
    if (c.v > C.pisa) for (const b of j.bestas.vivas) { const x = b.p.x - p.x, z = b.p.z - p.z, d = Math.hypot(x, z); if (b.pisado > 0 || Math.abs(b.p.y - p.y) > 1.6 || d > 1.25 + b.c.raio || (x * dx + z * dz) / Math.max(d, 0.01) < 0.3) continue; b.pisado = 0.9; const lado = Math.sign(x * dz - z * dx) || 1, o = { x: b.p.x - dx - dz * lado * 1.3, z: b.p.z - dz + dx * lado * 1.3 }; j.bestas.fere(b, this.carga > 0 ? 2 : 1, o, this.carga > 0 ? 14 : 9, 'empurrao'); if (b.c.recuo < 0.5) { c.f.empina = 1; c.v = 0; this.sofre(6, b.p, 7); return; } c.v *= this.carga > 0 ? 0.9 : 0.7; }
    if (this.acao) { this.k += dt / (this.a.golpe * (this.serie === 2 ? 1.25 : 1)); if (!this.deu && this.k >= H.janela) { this.deu = true; this.#acerta(Math.sin(this.rumo), Math.cos(this.rumo)); } if (this.k >= 1) this.acao = null; } else this.rumo = c.rumo;
    Object.assign(c.p, { x: p.x, y: p.y, z: p.z }); this.#usa(e);
  }
  monta() { const c = this.jogo.cavalo; this.sela = true; this.noAr = false; this.vy = 0; this.giro = 0; this.acao = null; c.est = 'montado'; c.v = 0; Object.assign(this.p, { x: c.p.x, y: c.p.y, z: c.p.z, raio: C.raio }); this.rumo = c.rumo; this.jogo.diz('monta', { p: this.p }); }
  desmonta(queda = false) { if (!this.sela) return; const c = this.jogo.cavalo, l = this.p.x > 0 && this.p.z > 0 && this.p.z < 80 ? -1 : 1; this.sela = false; this.noAr = false; this.vy = 0; this.acao = null; this.carga = 0; this.p.raio = H.raio; c.est = queda ? 'foge' : 'solto'; c.v = 0; this.rumo = c.rumo; this.p.x += Math.cos(c.rumo) * 0.95 * l; this.p.z -= Math.sin(c.rumo) * 0.95 * l; this.jogo.cena.sol.afasta(this.p, true); if (queda) this.jogo.diz('relincho', { p: this.p }); }
  #age(a) { this.acao = a; this.k = 0; this.deu = false; this.guarda = null; }
  #cai(dt) { const p = this.p, f = Math.exp(-7 * dt); this.kx *= f; this.kz *= f; this.jogo.cena.sol.afasta(p, true); const h = this.jogo.cena.sol.chao(p); if (this.noAr || p.y - h > 0.6) {
      this.noAr = true; this.vy -= N.gravidade * dt; p.y += this.vy * dt; if (p.y > h || this.vy > 0) return; const q = -this.vy; p.y = h; this.vy = 0; this.noAr = false; this.jogo.diz('queda', { p, forte: q > 9 }); if (q > H.queda && this.hp > 0) this.sofre((q - H.queda) * 5, { x: p.x, z: p.z - 0.3 }, 0.1);
    } else { p.y += (h - p.y) * Math.min(1, dt * 18); this.vy = 0; } }
  /** Vira o golpe para quem está mais à mão; no telemóvel é o que dispensa mira. */
  #mira(fx, fz, m, r) { if (m > 0.2) this.rumo = Math.atan2(fx, fz); let a = null, n = r; for (const b of this.jogo.bestas.vivas) { const d = longe(b.p, this.p) - b.c.raio - (m > 0.2 ? Math.max(0, Math.cos(Math.atan2(b.p.x - this.p.x, b.p.z - this.p.z) - this.rumo)) : 0); if (Math.abs(b.p.y - this.p.y) < 2 && d < n) { n = d; a = b; } } if (a) this.rumo = Math.atan2(a.p.x - this.p.x, a.p.z - this.p.z); }
  #acerta(dx, dz) {
    const emp = this.acao === 'empurrar', al = emp ? H.alcanceEmpurrao : this.a.alcance + (this.sela ? 0.6 : 0), dano = (1 + this.a.dano) * (this.picado ? 2.2 : this.serie === 2 ? 1.7 : 1), k = 1 + this.a.recuo; let n = 0;
    for (const b of this.jogo.bestas.vivas) { const x = b.p.x - this.p.x, z = b.p.z - this.p.z, d = Math.hypot(x, z); if (d > al + b.c.raio || Math.abs(b.p.y - this.p.y) > 2 || (d > 0.7 && (x * dx + z * dz) / d < (emp ? 0.35 : 0.05))) continue; const o = emp ? { x: b.p.x - dx, z: b.p.z - dz } : this.p; if (this.jogo.bestas.fere(b, emp ? 0 : dano, o, (emp ? 13 : this.serie === 2 ? 7 : 3.5) * k, emp ? 'empurrao' : 'golpe', !emp && this.#certeiro())) n++; }
    if (n) this.jogo.pausaDeImpacto = emp || this.serie === 2 ? 0.07 : 0.04;
  }
  sofre(dano, o, forca = 6) { if (this.imune > 0 || this.hp <= 0) return; if (this.sela) this.desmonta(true); dano = Math.max(1, Math.round(dano * (1 - this.a.defesa))); this.hp = Math.max(0, this.hp - dano); this.imune = 0.5; const d = Math.max(0.2, longe(this.p, o)); this.kx = ((this.p.x - o.x) / d) * forca; this.kz = ((this.p.z - o.z) / d) * forca; this.f.brilho = 1; this.ferT = 0.28; this.jogo.diz('ferida', { p: this.p, dano }); if (this.hp <= 0) { this.acao = 'morto'; this.k = 0; this.giro = 0; this.jogo.vigilia.perde('caiu'); } }

  /** Uma só sugestão de cada vez: a ação útil mais próxima. */
  #sugere() {
    const P = this.jogo.p, c = this.jogo.caravana, l = [], cv = this.jogo.cavalo, poe = (o, r, t, f, ok = true) => { const d = longe(this.p, o); if (d < r + (this.sela ? 0.9 : 0) && Math.abs(this.p.y - (o.y ?? 0)) < 1.2) l.push({ d, t, f, ok }); };
    FOGOS.forEach((f, i) => { if (P.fogos[i] < N.fogo.max - 22) poe(f, 2, this.bolsa ? (P.fogos[i] > 0 ? 'Alimentar o fogo' : 'Acender o fogo') : 'Falta turfa', () => { this.bolsa--; this.jogo.vigilia.alimenta(i); }, this.bolsa > 0); });
    const cheia = this.bolsa >= this.cabeBolsa; if (!this.noAlto) poe(TURFEIRA, 3.1, cheia ? 'Já não cabe mais' : P.turfa ? 'Carregar turfa' : 'Não há mais turfa', () => { const n = Math.min(P.turfa, this.cabeBolsa - this.bolsa); P.turfa -= n; this.bolsa += n; this.jogo.diz('turfa', { p: this.p }); }, !cheia && P.turfa > 0);
    if (c.chamavel && c.visto < 2) { if (this.noAlto && Math.abs(this.p.x) < 11) l.push({ d: 1.5, t: 'Observar a caravana', f: () => this.jogo.vigilia.observa(P.fogos[4] > 0), ok: c.visto < (P.fogos[4] > 0 ? 2 : 1) }); else if (longe(this.p, c.p) < 7) l.push({ d: 1.5, t: 'Falar com eles', f: () => this.jogo.vigilia.observa(true), ok: true }); }
    this.jogo.ermo.sugere(this, poe, l); if (!this.sela && cv.v < 1) poe(cv.p, 2.7, 'Montar', () => this.monta());
    
    return l.sort((a, b) => b.ok - a.ok || (b.antes ?? 0) - (a.antes ?? 0) || a.d - b.d)[0] ?? null;
  }
  #usa(e) {
    this.sugestao = this.#sugere(); if (e.pediu('usar') && this.espera <= 0 && this.sugestao) { this.espera = 0.25; if (this.sugestao.ok) this.sugestao.f(); else this.jogo.diz('nao', {}); }
    this.ouve = longe(this.p, { x: 0, z: 0 }) < N.grade.voz; if (e.pediu('grade')) { if (this.ouve) this.jogo.vigilia.ordenaGrade(); else this.jogo.vigilia.avisa('Daqui o porteiro não te ouve.'); }
    if (e.pediu('assobio')) this.jogo.cavalo.chama(); if (e.pediu('chamar')) this.jogo.vigilia.chama(); if (e.pediu('recusar')) this.jogo.vigilia.recusa();
  }
  anima(dt) {
    if (this.sela) { this.ferT = 0; const c = this.jogo.cavalo, k = c.v / C.vel; if (this.acao) this.f.age(this.acao, this.k); else this.f.age('monta', k); this.f.põe({ q: [0, 0, 0], pD: [-0.95, 0, -0.62], cD: [1.15], pE: [-0.95, 0, 0.62], cE: [1.15] }); this.f.qy = 0.92; this.f.no.userData.v = c.v; const s = { x: this.p.x - Math.sin(c.rumo) * 0.06, y: c.p.y + 0.68 + (c.f.c.position.y - 1.18), z: this.p.z - Math.cos(c.rumo) * 0.06 }; this.f.rumo = c.rumo; this.f.anima(dt, s, c.rumo, this.acao ? 26 : 13); this.#luzes(0.7); return; }
    this.ferT = Math.max(0, (this.ferT ?? 0) - dt); if (this.acao === 'habil') { if (this.quem === 'brites') { this.f.age('golpe0', 0.5); if (this.f.rumo !== null) this.f.rumo = this.rumo + this.giro; } else this.f.age(this.quem === 'mecia' ? 'estocada' : 'habil', this.k); } else if (this.acao) this.f.age(this.acao, this.k); else if (this.ferT > 0) this.f.age('ferido', 0); else if (this.noAr) this.f.age('salto', this.vy / H.salto); else this.f.anda(dt, this.v); this.f.no.userData.v = this.acao === 'esquiva' ? 9 : this.v; this.f.anima(dt, this.p, this.rumo + this.giro, this.acao ? 26 : 13);
    this.#luzes(0);
  }
  #luzes(alto) {
    const p = this.p; this.luz.position.set(p.x + Math.sin(this.rumo) * 0.7, p.y + 2.3 + alto, p.z + Math.cos(this.rumo) * 0.7); this.luz.intensity = (this.a.luz ? 12 + this.a.luz * 1.8 : 7) * (0.12 + 0.88 * this.jogo.cena.escuro); this.luz.distance = this.a.luz ? 6.5 + this.a.luz : 8;
    const r = this.rasto, roda = this.acao === 'habil' && this.quem === 'brites', a = roda ? 1 : this.acao?.startsWith('golpe') && this.serie < 2 ? prende((this.k - 0.3) / 0.25, 0, 1) : 0; r.material.opacity = a > 0 && this.k < 0.85 ? 0.3 * Math.sin(a * Math.PI * 0.5) * (1 - prende((this.k - 0.55) / 0.3, 0, 1)) : 0; r.visible = r.material.opacity > 0.01; r.position.set(p.x, p.y + 1.15 + alto, p.z); r.scale.setScalar((this.a.alcance / 2.9) * (roda ? 1.3 : 1)); r.rotation.set(roda ? 0 : 0.08, this.rumo + this.giro - Math.PI / 2 - 1.25, 0);
  }
}
/** O cavalo quando ninguém o monta: espera, foge das bestas e vem quando o assobiam. Junto à porta sabe voltar sozinho à prisão. */
export class Montada {
  constructor(jogo) { this.jogo = jogo; this.f = new Cavalo(); jogo.cena.s.add(this.f.no); this.p = { x: 0, y: 0, z: 0, raio: C.raio }; this.renova(); }
  renova() { this.poe(C.casa.x, C.casa.z, C.casa.r); this.est = 'casa'; }
  poe(x, z, r) { Object.assign(this.p, { x, y: this.jogo.cena.sol.alt(x, z), z }); this.rumo = r; this.v = 0; this.est = 'solto'; }
  /** Assobio: se estiver longe demais aparece fora de vista, atrás de quem o chama. */
  chama() {
    const h = this.jogo.heroi, sol = this.jogo.cena.sol, o = h.p; if (this.est === 'montado') return; this.jogo.diz('assobio', { p: o }); if (o.z < 0 && o.z > -4 && h.noAlto) return;
    if (longe(this.p, o) > 45 || (o.z < 0) !== (this.p.z < 0)) { const yaw = this.jogo.camara.yaw + Math.PI; let feito = false; for (let i = 0; i < 24 && !feito; i++) { const a = yaw + (i % 2 ? 1 : -1) * i * 0.13, d = o.z < 0 ? 9 : i < 12 ? 20 : 9, x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d, y = sol.alt(x, z), q = { x, y, z, raio: 1 }; if (y < -0.6 || (o.z < 2) !== (z < 2) || Math.abs(y - o.y) > 6) continue; sol.afasta(q); if (Math.hypot(q.x - x, q.z - z) > 0.05 || sol.chao(q) - y > 0.2) continue; this.poe(x, z, a + Math.PI); feito = true; } if (!feito) { if (o.z > 0 && o.z < 80) this.poe(0, Math.max(3, o.z - 9), 0); else return this.jogo.vigilia.avisa('O cavalo não chega aqui.'); } }
    this.est = 'vem'; this.vt = 0;
  }
  passo(dt) {
    if (this.est === 'montado') return; const p = this.p, j = this.jogo, sol = j.cena.sol, h = j.heroi, fera = j.bestas.vivas.find((b) => longe(b.p, p) < 6);
    if ((this.est === 'solto' || this.est === 'vem') && p.z > 0 && fera) { this.est = 'foge'; this.ft = 4; j.diz('relincho', { p }); } if (this.est !== 'foge' && this.est !== 'vem') { this.v = Math.max(0, this.v - 12 * dt); p.y += (sol.chao(p) - p.y) * Math.min(1, dt * 12); return; }
    const naPorta = Math.abs(p.x) < 4.5 && p.z < 80 && p.z > -26 && this.est === 'foge', ax = p.x, az = p.z; let x, z, vm = 4.2;
    if (naPorta) {
      const aberto = j.p.gradeAlt > 0.6 || j.p.gradeHp <= 0, casa = C.casa, fora = p.z > -3.4; x = casa.x; z = casa.z; if (fora) { const alinhado = Math.abs(p.x) < 1.1; x = 0; z = p.z > 3 ? (aberto || p.z > 6 ? p.z - 5 : 3) : alinhado && (aberto || p.z < -0.8) ? -4.5 : 3; vm = p.z > 8 ? 9.5 : 4.2; if (!aberto && p.z > 0 && p.z < 3.4) { this.v = 0; return; } }
      if (!fora && Math.hypot(x - p.x, z - p.z) < 0.5) { this.est = 'casa'; this.v = 0; this.rumo = casa.r; return; }
    } else if (this.est === 'foge') { this.ft -= dt; if (this.ft <= 0) { this.est = 'solto'; return; } const a = fera ? Math.atan2(p.x - fera.p.x, p.z - fera.p.z) : this.rumo; x = p.x + Math.sin(a) * 6; z = p.z + Math.cos(a) * 6; vm = 9; }
    else { x = h.p.x; z = h.p.z; const d = longe(p, h.p); vm = d > 7 ? 10 : 4; if (d < 2.3 || (this.vt += dt) > 7) { this.est = 'solto'; return; } }
    this.rumo = vira(this.rumo, Math.atan2(x - p.x, z - p.z), 5 * dt); this.v += prende(vm - this.v, -12 * dt, 9 * dt); p.x += Math.sin(this.rumo) * this.v * dt; p.z += Math.cos(this.rumo) * this.v * dt; if (naPorta && p.z < -3.4) { p.y = 0; return; } if (sol.limita(p, ax, az, -1.4) && this.est === 'foge') this.rumo += 1.2; sol.afasta(p, true); p.y += (sol.chao(p) - p.y) * Math.min(1, dt * 14);
  }
  anima(dt) {
    this.f.montado = this.est === 'montado'; if (this.jogo.p.fase === 'menu') return this.f.anima(dt, { x: -3.1, y: 0, z: 14.6 }, 2.55, 0); const p = this.p, ve = longe(p, this.jogo.heroi.p) < 170; this.f.no.visible = ve; if (!ve) return;
    this.f.anima(dt, p, this.rumo, this.v); const a = this.jogo.cena.sol.alt, s = Math.sin(this.rumo), c = Math.cos(this.rumo), i = p.z < 80 && p.y > -0.3 ? 0 : Math.atan2(a(p.x - s, p.z - c) - a(p.x + s, p.z + c), 2); this.incl = (this.incl ?? 0) + (i - (this.incl ?? 0)) * Math.min(1, dt * 6); this.f.no.rotation.order = 'YXZ'; this.f.no.rotation.x = this.incl;
  }
}

export class Camara {
  constructor(cam, sol) { this.c = cam; this.sol = sol; this.o = new T.Vector3(); this.tmp = new T.Vector3(); this.renova(); }
  renova(yaw = 0) { this.yaw = yaw; this.alt = 0.3; this.d = 6; this.abalo = 0; this.nova = true; this.foco = null; this.m = 0; this.larga = 0; }
  /** Aproxima o olhar de um ponto distante durante uns segundos, sem parar a partida. */
  espreita(p, t) { this.foco = { p, t }; }
  passo(dt, e, h) {
    this.yaw -= e.ox; this.alt = prende(this.alt + e.oy, -0.3, 1.1); e.ox = e.oy = 0; const k = this.nova ? 1 : 1 - Math.exp(-13 * dt), o = this.o, p = h.p; this.nova = false; o.x += (p.x - o.x) * k; o.z += (p.z - o.z) * k; o.y += (p.y + (h.sela ? 2.25 : 1.7) - o.y) * k;
    const D = (this.c.aspect < 1 ? 7.6 : 6.3) + (h.noAlto ? 1.2 : 0) + (h.sela ? 1.5 : 0) + (this.larga += ((h.corre ? 0.9 : 0) - this.larga) * Math.min(1, dt * 4)), c = Math.cos(this.alt), s = Math.sin(this.alt), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); let f = this.sol.vista(o, { x: o.x - sy * c * D, y: o.y + s * D, z: o.z - cy * c * D }); if (s < 0 && o.z < 80) f = Math.min(f, Math.max(0.1, (o.y + (h.molhado ? 0.5 : -0.35)) / (-s * D)));
    const q = Math.max(1.4, D * f - (f < 1 ? 0.2 : 0)); this.d += (q - this.d) * (q < this.d ? 1 : 1 - Math.exp(-4 * dt)); this.abalo = Math.max(0, this.abalo - dt * 1.7); const a = this.abalo ** 2 * 0.3, r = () => (Math.random() - 0.5) * a;
    this.c.position.set(o.x - sy * c * this.d + r(), Math.max(o.y + s * this.d + r(), this.sol.alt(o.x - sy * c * this.d, o.z - cy * c * this.d) + 0.32, h.p.z > -2 && o.y < 1.4 ? -0.5 : -9), o.z - cy * c * this.d); this.tmp.set(o.x, o.y, o.z);
    if (this.foco && (this.foco.t -= dt) <= 0) this.foco = null; if (this.foco) { const z = this.foco.p.z; this.e = [new T.Vector3(1.2, 3.1, Math.max(4, z - 7.5)), new T.Vector3(0, 1.15, z)]; } this.m += ((this.foco ? 1 : 0) - this.m) * (1 - Math.exp(-4.5 * dt));
    if (this.m > 0.01 && this.e) { this.c.position.lerp(this.e[0], this.m); this.tmp.lerp(this.e[1], this.m); } this.c.lookAt(this.tmp);
  }
  /** Mochila: de frente para a Sentinela, encostada à esquerda do ecrã. */
  espelho(dt, h) {
    const c = this.c, w = innerWidth, a = innerHeight, em = c.aspect < 1, o = h.p, y = o.y + (h.sela ? 1.9 : 0.98); this.va = (this.va ?? 0) + dt * 0.25; let r = h.rumo + 0.35, f = 0; for (const q of [0.35, -0.5, 1.1, -1.2, 1.9, 2.8]) { const D = 3.1, v = this.sol.vista({ x: o.x, y, z: o.z }, { x: o.x + Math.sin(h.rumo + q) * D, y: y + 0.3, z: o.z + Math.cos(h.rumo + q) * D }); if (v > f + 0.05) { f = v; r = h.rumo + q; } if (v > 0.95) break; }
    r += Math.sin(this.va) * 0.25; const D = Math.max(1.5, 3.1 * f - 0.1); c.position.set(o.x + Math.sin(r) * D, y + 0.25, o.z + Math.cos(r) * D); c.lookAt(o.x, y, o.z); em ? c.setViewOffset(w, a, 0, a * 0.3, w, a) : c.setViewOffset(w, a, w * 0.355, 0, w, a);
  }
  /** Menu: perto das quatro sentinelas, com o texto a ocupar o outro lado do ecrã. */
  retrato(dt, h) { const c = this.c, w = innerWidth, a = innerHeight, em = c.aspect < 1, k = 1 - Math.exp(-4 * dt), t = (this.g = (this.g ?? 0) + dt); this.px = (this.px ?? h.p.x) + (h.p.x - (this.px ?? h.p.x)) * k; c.position.set(this.px * 0.72 + Math.sin(t * 0.25) * 0.12, 1.5, em ? 6.9 : 8.1); c.lookAt(this.px * 0.72, em ? 1.35 : 1.28, 13); em ? c.setViewOffset(w, a, 0, a * 0.2, w, a) : c.setViewOffset(w, a, -w * 0.235, 0, w, a); }
}
