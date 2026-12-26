// player.js — a Sentinela: andar, correr, saltar, golpes, habilidade, equipamento, cavalo e a câmara.
import * as T from 'three';
import { N, FOGOS, prende, longe, vira } from './core.js';
import { Figura, Cavalo, alabarda, martelo, lanca, cajado, brilhoDe } from './entities.js';
import { comEquipamento, acende } from './entities-armas.js';
import { atributos, rpgNovo, HABIL } from './quest-itens.js';
import { AGUA } from './core-mapa.js';
import { CORES } from './entities-magia.js';
import { DONS } from './quest-dons.js';
import { TURFEIRA, caixa, macio, tubo } from './world.js';
import * as V from './entities-trajes.js';
import { gestoDoHeroi } from './entities-gestos.js';
import { OFICIOS, GUMES, corDoRasto, sangra } from './player-oficio.js';

const H = N.heroi, MH = N.muro.h, C = N.cavalo;
/** Quem se pode escolher: retrato em palavras e figura. Os números estão em `N.sentinelas`. */
export const SENTINELAS = {
  brites: { nome: 'Brites', papel: 'Alabarda', dom: 'Recupera o fôlego depressa.', forma: () => ({ mulher: true, h: 1.76, pele: 0xc4987a, pelo: 0x4a2a18, cabelo: ['tranca', 0x5e3018], iris: 0x3f5a3a, labios: 0x96544a, zanga: 0.06, rosto: 0.95, roupa: 0x5a1c18, roupa2: 0x2e2822, chapeu: ['elmo', 0x767e80], mao: alabarda, capa: 0x541612, capaL: 1.02, capaBarra: 0x8a6a35, capaLado: 1, fato: {
    pernas: [V.calcas(0x2e2822, { folga: 0.35 }), V.grevas(0x6c7476, { coxa: false, orla: 0x8a7444 })], tronco: [V.malha(0x5c6264, { L: 0.42, mangas: false }), V.couraca(0x727a7c, { orla: 0x8a7444, pd: V.GRAVADO, ate: 0.43 }), V.escarcela(0x6c7476, { n: 3, orla: 0x8a7444, placas: true }), V.gorjal(0x727a7c, { orla: 0x8a7444, pd: V.GRAVADO })],
    bracos: [V.manga(0x4a1613, { r: 1.08, tufo: 0.3, ate: -0.37 }), V.bracais(0x6c7476, { orla: 0x8a7444 }), V.ombreiras(0x727a7c, { n: 4, orla: 0x8a7444, r: 1.02, pd: V.GRAVADO })], saia: [V.tabardo(0x54181a, { L: 0.62, w: 0.17, de: 0.03, o: 0.075, barra: 0x7a5a28, pd: V.BROCADO, bico: 0.05 })], cinto: [V.cinto(0x33221a, { o: 0.052, y: 0.055 }), V.PENDURA.bolsa(0x3f2b1c, -1.15), V.PENDURA.chaves(1.25)] } }) },
  fernao: { nome: 'Fernão', papel: 'Martelo', dom: 'Bate mais forte, aguenta mais e é lento.', forma: () => ({ h: 1.86, largo: 1.06, pele: 0xa87452, pelo: 0x241710, cabelo: ['calvo', 0x2a1b13], barba: 0x2e1e16, barbaL: 1.45, zanga: 0.2, rosto: 1.05, barriga: 0.215, ombros: 1.1, roupa: 0x7c7462, roupa2: 0x33291f, manga: 0xa87452, luva: 0x3a281c, mao: martelo, fato: {
    pernas: [V.calcas(0x33291f, { folga: 0.9 }), V.botas(0x2a1d14, { cano: 0.3, virola: 0x4a3422, correias: 0x17100a })], tronco: [V.tunica(0x7c7462, { peito: 0x5e5646, atilho: 0x2a1c12 })], bracos: [V.manga(0x7c7462, { ate: -0.27, r: 1.12, punho: null }), V.manguito(0x3a281c), V.ombreiras(0x4a4d4c, { n: 4, lados: 'E', r: 1.06, orla: 0x6e5a38 })],
    saia: [V.saia(0x6a6352, { L: 0.36, roda: 0.7 }), V.tabardo(0x4a3222, { L: 0.56, w: 0.3, w1: 0.4, de: 0.37, o: 0.034, m: 2, roda: 1.7, barra: null, suja: 0.8 })], ombros: [V.banda(0x33221a, { s: -1, o: 0.034 }), V.capelina(0x2e251c, { L: 0.17, peles: 0x4e3e2e, abre: 0.7, suja: 0 })], cinto: [V.cinto(0x261a12, { h: 0.075, o: 0.05, ponta: 0.16, placas: 0x6e6a5c }), V.PENDURA.punhal(-1.2), V.PENDURA.bolsa(0x3a281c, 1.2), V.PENDURA.chaves(0.75)] } }) },
  mecia: { nome: 'Mécia', papel: 'Lança', dom: 'Rápida e frágil.', forma: () => ({ mulher: true, h: 1.7, magro: 0.92, pele: 0x7c4f35, pelo: 0x17100c, cabelo: ['longo', 0x1c1410], iris: 0x1c120b, labios: 0x6a352c, zanga: 0.1, rosto: 0.94, ombros: 0.94, roupa: 0x36442c, roupa2: 0x2e271d, luva: 0x3a281c, chapeu: ['pena', 0x3c2a1c], mao: lanca, capa: 0x26331f, capaL: 0.95, rasgo: 0.09, fato: {
    pernas: [V.calcas(0x383024, { folga: 0.3 }), V.botas(0x3a2718, { cano: 0.4, virola: 0x5a4028, correias: 0x1c130c })], tronco: [V.saia(0x36442c, { L: 0.62, abre: 0.9, barra: 0x6a5228, roda: 0.75, rasgo: 0.05, forro: 0x4a3a26 }), V.tunica(0x4a3524, { pd: V.LOSANGO, gola: 0x5a5644, pregas: 0.5 })], bracos: [V.manga(0x8a8068, { r: 1.12 }), V.ligaduras(0x9a9076, { onde: 'bracos' }), V.ombreiras(0x4a3424, { n: 3, m: 2, orla: 0x6e5a38, pd: V.PESPONTO })],
    ombros: [V.capelina(0x2c3a24, { L: 0.17, abre: 0.5, barra: 0x6a5228, rasgo: 0.03 }), V.capuzCaido(0x2c3a24)], cinto: [V.cinto(0x33221a, { h: 0.06, o: 0.034 }), V.cinto(0x3a281c, { h: 0.032, o: 0.05, inc: 0.05, y: 0.0, ponta: 0 }), V.PENDURA.punhal(-1.1), V.PENDURA.frascos(), V.PENDURA.bolsa(0x3f2b1c, 1.15), V.PENDURA.pergaminhos()] } }) },
  gaspar: { nome: 'Frei Gaspar', papel: 'Cajado', dom: 'A lanterna trava os afogados.', forma: () => ({ h: 1.78, pele: 0xc9a07f, pelo: 0xa8a296, cabelo: ['tonsura', 0xa8a296], barba: 0xb4aea0, barbaL: 1.3, iris: 0x4a6a80, zanga: -0.08, barriga: 0.205, roupa: 0x4a3524, roupa2: 0x33261a, mao: cajado, fato: {
    pernas: [V.calcas(0x33261a), V.botas(0x3a281a, { cano: 0.14 })], tronco: [V.tunica(0x4a3524), V.saia(0x4a3524, { L: 0.84, roda: 1.05, n: 13, suja: 0.8, rasgo: 0.04 })], bracos: [V.manga(0x4a3524, { sino: 0.9, r: 1.1, barra: 0x5e4526 }), V.ligaduras(0x8c8068, { onde: 'bracos' })], saia: [V.tabardo(0x3a2a1e, { L: 0.72, w: 0.21, de: 0.44, o: 0.03, barra: 0x6e5228, suja: 0.7 }), V.tabardo(0x3a2a1e, { L: 0.7, w: 0.21, de: 0.44, o: 0.03, tras: true })],
    ombros: [V.capelina(0x3f2d1f, { L: 0.24, abre: 0, n: 11 }), V.capuzCaido(0x3f2d1f, 1.1), V.rosario()], cinto: [V.PENDURA.corda(), V.PENDURA.livro(0x4a241c, 1.2), V.PENDURA.bolsa(0x4a3422, -1.1), V.PENDURA.manta(0x5a4c3a)] } }) },
};

export class Sentinela {
  constructor(jogo) {
    this.jogo = jogo; this.p = { x: 0, y: 0, z: -7, raio: H.raio }; this.figs = {};
    for (const k in SENTINELAS) { const f = (this.figs[k] = new Figura({ sombra: true, estilo: 'heroi', ...SENTINELAS[k].forma() })); jogo.cena.s.add(f.no); if (k === 'gaspar') this.#chama(f); }
    this.luz = new T.PointLight(0xffcf9e, 7, 8, 1.5); jogo.cena.s.add(this.luz);
    this.lumes = Array.from({ length: 4 }, () => { const h = brilhoDe(0xffb050, 0.6); h.visible = false; jogo.cena.s.add(h); return h; });
    this.pa = new T.Vector3(); this.pb = new T.Vector3(); this.pm = new T.Vector3(); this.mov = { x: 0, z: 0 };
    this.veste('brites'); this.renova();
  }
  /** Troca de sentinela: figura e números. */
  veste(k) { this.quem = k; this.nome = SENTINELAS[k].nome; this.s = N.sentinelas[k]; this.#despe(); this.f = this.figs[k]; for (const n in this.figs) this.figs[n].no.visible = n === k; this.a = atributos(k, rpgNovo(k)); }
  #chama(f) { const v = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), new T.MeshBasicMaterial({ color: 0xffc56a })), h = brilhoDe(0xffa040, 1.5); v.position.z = h.position.z = 1.66; v.position.y = h.position.y = -0.02; f.arma.add(v, h); }
  #despe() { if (!this.traje) return; const f = this.traje; f.no.removeFromParent(); f.no.traverse((o) => o.isMesh && !o.geometry.userData.fica && o.geometry.dispose()); f.osso.dispose(); f.ossoC?.dispose(); f.mat.dispose(); f.capaMat?.dispose(); this.traje = null; this.aspeto = ''; }
  /** Refaz contas e figura depois de mexer no equipamento, nos pontos ou nas melhorias. A figura só se refaz se o aspeto mudou. */
  recalcula() {
    const R = this.jogo.p.rpg, eq = R.eq, m = this.max || 1, novo = atributos(this.quem, R, this.jogo.p.melhorias); this.a = novo; this.max = novo.vida; if (this.hp > 0) this.hp = prende(this.hp + Math.max(0, this.max - m), 1, this.max); this.folego = Math.min(this.folego ?? 0, novo.folego);
    const base = eq.arma.r === 0 && eq.arma.id === 1 && !eq.elmo && !eq.peito, asp = base ? 'base' : [eq.arma, eq.elmo, eq.peito].map((i) => (i ? i.t + i.r : '-')).join(); if (asp === this.aspeto) return; const velha = this.f; this.#despe(); this.aspeto = asp;
    if (base) this.f = this.figs[this.quem]; else { const f = (this.traje = new Figura({ sombra: true, estilo: 'heroi', ...comEquipamento(SENTINELAS[this.quem].forma(), eq) })); acende(f, eq.arma); if (this.quem === 'gaspar' && eq.arma.t === 'cajado') this.#chama(f); this.jogo.cena.s.add(f.no); this.f = f; }
    for (const n in this.figs) this.figs[n].no.visible = this.figs[n] === this.f; this.f.rumo = velha.rumo; this.f.fase = velha.fase; this.f.qy = velha.qy; for (const n in this.f.j) this.f.j[n].rotation.copy(velha.j[n].rotation); this.f.no.position.copy(velha.no.position); this.f.no.rotation.copy(velha.no.rotation);
  }
  /** Menu: as quatro na calçada, com a escolhida um passo à frente. */
  posa(dt) { if (this.traje || !this.f) this.veste(this.quem); let i = 0; for (const k in this.figs) { const f = this.figs[k], eu = k === this.quem; f.no.visible = true; const m = (f.m ??= { x: 0, y: 0, z: 13 }), a = eu ? 1 : 0; m.x = (1.5 - i) * 1.12; m.z += (13.2 - a * 1.25 + Math.abs(i - 1.5) * 0.12 - m.z) * Math.min(1, dt * 6); f.anda(dt, 0); f.no.userData.v = 0.6; f.anima(dt, m, Math.PI + (i - 1.5) * 0.12); if (eu) Object.assign(this.p, { x: m.x, y: 0, z: m.z }); i++; } this.luz.position.set(this.p.x - 1.2, 2.3, this.p.z - 2.2); this.luz.intensity = 3.5; }
  renova(fica = false) { const P = this.jogo.p; this.sela = false; this.carga = 0; this.p.raio = H.raio; this.hp = 0; if (P?.rpg) this.recalcula(); else this.max = this.s.hp; Object.assign(this, { hp: this.max, folego: this.a.folego, noAr: false, corre: false, cansada: false, picado: false, giro: 0, habT: 0, bolsa: 0, vy: 0, rumo: 0, acao: null, k: 0, deu: true, serie: 0, serieT: 0, imune: 0, kx: 0, kz: 0, pas: 0, espera: 0, sugestao: null, v: 0, guarda: null, defende: false, aparaT: 0, aparaC: 0, contra: 0, partida: 0, bate: 0, carr: 0, frio: 0, arde: 0, veneno: 0, tique: 0, alvo: null, danca: 0, preso: null, teia: 0, sono: 0, desliza: 0, cadeia: 0, semArma: 0, circulo: null, embate: null, brio: 0, brioT: 0, vxS: 0, vzS: 0 }); if (!fica) Object.assign(this.p, { x: 0, y: 0, z: -7 }); this.f.rumo = null; this.f.qy = 0.92; }
  /** Mecânica de quem está em jogo e tipo da arma que traz na mão. */
  get oficio() { return OFICIOS[this.quem]; }
  get arma() { return this.jogo.p.rpg?.eq.arma?.t ?? 'espada'; }
  get noAlto() { return this.p.y > MH - 0.4 && this.p.z > -3.2 && this.p.z < 0.6 && Math.abs(this.p.x) < 17.2; }
  /** Dentro de água anda-se devagar. */
  get molhado() { return this.p.y < AGUA - 0.12; }
  get cabeBolsa() { return N.bolsa + this.s.bolsa + (this.jogo.p.melhorias.has('cesto') ? 3 : 0); }
  passo(dt, e, yaw) {
    const p = this.p, j = this.jogo; for (const k of ['imune', 'serieT', 'espera', 'habT', 'aparaT', 'aparaC', 'contra', 'partida', 'bate', 'frio', 'arde', 'veneno', 'danca', 'ultima', 'teia', 'desliza', 'brioT', 'semArma']) this[k] = Math.max(0, this[k] - dt); this.v = 0;
    if (this.hp <= 0) { this.k += dt / 1.2; this.defende = false; this.alvo = null; this.#cai(dt); return; } this.#padece(dt); if (this.hp <= 0) return;
    // A cruz do comando responde à caravana quando há uma à espera; senão é dos feitiços.
    if (e.pediu('cruzE')) e.pedidos.add(j.caravana.chamavel ? 'recusar' : 'feitico'); if (e.pediu('cruzD')) { if (j.caravana.chamavel) e.pedidos.add('chamar'); };
    this.oficio.passo?.(this, dt); sangra(j.bestas, dt); this.sono = Math.max(0, this.sono - dt * 0.16); if (this.sono >= 1) { this.sono = 0; this.partida = 1.7; this.acao = null; j.diz('adormece', { p }); } if (this.preso) return this.#luta(dt, e);
    const s = Math.sin(yaw), c = Math.cos(yaw), fx = s * e.z - c * e.x, fz = c * e.z + s * e.x, m = Math.hypot(fx, fz); let vx = 0, vz = 0; if (!this.acao && !this.corre) this.folego = Math.min(this.a.folego, this.folego + H.recupera * this.a.recupera * (this.jogo.ares?.folego ?? 1) * (this.defende ? 0.3 : 1) * dt); if (this.folego < 2) this.cansada = true; else if (this.folego > 30) this.cansada = false; if (e.pediu('curar')) this.cura();
    const cerco = j.bestas.vivas.some((b) => b.alvo === 'heroi' && longe(b.p, p) < 18); this.corre = e.corre && this.teia <= 0 && m > 0.55 && !this.cansada && !this.molhado && !this.acao && !this.defende && !(this.sela && this.carga > 0); if (this.corre) this.folego = Math.max(0, this.folego - (this.sela ? C.custoGalope : cerco ? H.custoCorre : H.custoPasseio) * dt);
    e.pediu('trocar'); if (e.pediu('trocarJa')) j.feiticos.troca(); for (const a of ['esquivar', 'empurrar', 'golpe', 'saltar', 'habil', 'feitico', 'dom']) if (e.pediu(a)) this.guarda = { a, t: 0.22 }; if (this.guarda && (this.guarda.t -= dt) < 0) this.guarda = null; // tolera carregar um pouco cedo
    this.#trava(e, yaw); if (this.sela) { this.defende = false; return this.#cavalga(dt, e, fx, fz, m); } this.#defende(e, fx, fz, m);
    const livre = this.partida <= 0 && (!this.acao || (this.acao.startsWith('golpe') && this.k > 0.62) || this.acao === 'carrega'), g = this.guarda?.a, chao = !this.noAr, HB = HABIL[this.quem];
    if (g === 'golpe' && j.duelo.perto && chao && (livre || this.acao.startsWith('golpe'))) { j.duelo.remata(this, j.duelo.perto); this.#age('final'); }
    else if (g === 'dom' && chao && livre && j.dons.uso) { if (j.dons.pronto) { const D = DONS[j.dons.uso]; this.#mira(fx, fz, m, 14); this.#age('dom'); this.domD = D; j.diz('domGesto', { p, k: j.dons.uso }); } else { this.guarda = null; j.diz('semFulgor', { p }); } }
    else if (g === 'saltar' && chao && (livre || this.acao === 'esquiva') && this.folego >= H.custoSalto) { this.folego -= H.custoSalto; this.acao = null; this.guarda = null; this.vy = H.salto; this.noAr = true; p.y += 0.02; j.diz('salto', { p }); }
    else if (g === 'habil' && chao && livre && this.habT <= 0) { this.habT = HB.espera * this.a.recarga; this.#mira(fx, fz, m, 6); this.#age('habil'); this.imune = Math.max(this.imune, HB.corre ? HB.dur : 0.3); this.passou = new Set(); j.diz('habil', { p, quem: this.quem }); }
    else if (g === 'feitico' && chao && livre && j.feiticos.pronto) { this.#mira(fx, fz, m, 16); this.#age('feitico'); j.feiticos.prepara(this); j.diz('conjura', { p }); }
    else if (g === 'esquivar' && chao && (this.acao !== 'esquiva' || (this.oficio.dupla && this.k > 0.45 && !this.dobrou)) && this.teia <= 0 && this.folego >= H.custoEsquiva) { const dobra = this.acao === 'esquiva'; this.dobrou = dobra; this.folego -= H.custoEsquiva * (dobra ? 0.5 : 1); this.#age('esquiva'); this.oficio.esquiva?.(this, dobra); this.imune = Math.max(this.imune, this.oficio.livre ?? H.livre); if (m > 0.2) this.rumo = Math.atan2(fx, fz); j.diz('esquiva', { p }); }
    else if (g === 'empurrar' && chao && livre && this.folego >= H.custoEmpurrao) { this.folego -= H.custoEmpurrao; this.#mira(fx, fz, m, 2.6); this.#age('empurrar'); j.diz('impulso', { p }); }
    else if (g === 'golpe' && livre && this.acao !== 'carrega' && this.folego >= Math.min(this.a.custo, this.a.folego)) this.#golpeia(fx, fz, m);
    if (this.acao === 'carrega') { const v = this.#carrega(dt, e, fx, fz, m); vx = v[0]; vz = v[1]; }
    else if (this.acao) {
      const dur = this.acao === 'final' ? 1.18 : this.acao === 'dom' ? this.domD.dur : this.acao === 'esquiva' ? H.esquiva : this.acao === 'habil' ? HB.dur : this.acao === 'feitico' ? 0.6 : this.acao === 'empurrar' ? H.empurrao : this.acao === 'forte' ? H.forte : this.acao === 'apara' ? 0.34 : this.acao === 'ressalto' ? 0.4 : this.a.golpe * (this.serie === 2 ? 1.25 : 1) * (this.danca > 0 ? 0.82 : 1) * (1 - (this.oficio.ritmo ?? 0) * this.cadeia); this.k += dt / dur; const q = this.k, dx = Math.sin(this.rumo), dz = Math.cos(this.rumo);
      if (this.acao === 'esquiva') { const v = H.velEsquiva * (1.25 - q * 0.8); vx = dx * v; vz = dz * v; } else if (this.acao === 'habil') { if (HB.corre) { vx = dx * HB.corre; vz = dz * HB.corre; this.#habilita(HB); } else if (!this.deu && q >= HB.bate) { this.deu = true; this.#habilita(HB); } this.giro = this.quem === 'brites' ? prende((q - 0.15) / 0.7, 0, 1) * Math.PI * 2 : 0; } else if (this.acao === 'feitico') { vx = fx * 1.6; vz = fz * 1.6; if (!this.deu && q >= 0.4) { this.deu = true; j.feiticos.solta(this); } } else if (this.acao === 'final') { vx = vz = 0; } else if (this.acao === 'dom') { if (!this.deu && q >= this.domD.quando) { this.deu = true; j.dons.solta(this); if (!this.acao) this.acao = 'dom'; } const sp = this.domD.pose === 'sopro'; vx = fx * (sp ? 1.4 : 0.8); vz = fz * (sp ? 1.4 : 0.8); if (sp) { const w = this.#paraOnde(); if (w !== null) this.rumo = vira(this.rumo, w, 3.4 * dt); else if (m > 0.2) this.rumo = vira(this.rumo, Math.atan2(fx, fz), 2.8 * dt); } } else if (this.acao === 'apara' || this.acao === 'ressalto') { vx = fx; vz = fz; } else { const a = q > 0.2 && q < 0.55 ? (this.acao === 'forte' ? 5.5 : 3.2) : 0; vx = dx * a + fx * 1.2; vz = dz * a + fz * 1.2; if (!this.deu && q >= (this.acao === 'empurrar' || this.acao === 'forte' ? 0.3 : H.janela)) { this.deu = true; this.#acerta(dx, dz); } }
      if (this.k >= 1) { const eraGolpe = this.acao.startsWith('golpe'); this.acao = null; this.giro = 0; if (eraGolpe && !this.noAr && e.segura.has('golpe') && this.folego > 6) { this.#age('carrega'); this.carr = 0; this.cheio = false; j.diz('carregaComeca', { p }); } }
    } else if (m > 0.05) { const va = this.a.vel * this.lento * (this.molhado ? 0.62 : this.defende ? H.velGuarda : this.corre ? H.corre : 1), mira = this.#paraOnde(); vx = fx * va; vz = fz * va; this.rumo = vira(this.rumo, mira ?? Math.atan2(fx, fz), (this.noAr ? 5 : 12) * dt); this.v = m * va; if (!this.noAr) this.pas += this.v * dt; if (this.pas > (this.corre ? 2.5 : 1.75)) { this.pas = 0; j.diz(this.molhado ? 'chapinha' : 'passo', { p, chao: j.cena.piso(p, this.noAlto), corre: this.corre }); } } else { const q = this.#paraOnde(); if (q !== null) this.rumo = vira(this.rumo, q, 12 * dt); } this.mov.x = vx; this.mov.z = vz;
    // Junto de um fogo aceso recupera-se devagar, até dois terços da vida.
    if (this.hp < this.max * 0.66 && (FOGOS.some((o, i) => j.p.fogos[i] > 0 && longe(o, p) < 4 && Math.abs(o.y - p.y) < 1) || j.cena.ermos.some((o) => o.k > 0.5 && longe(o, p) < 4.5))) this.hp += H.calor * this.s.calor * this.a.calor * dt;
    if (this.teia > 0 && this.acao?.startsWith('golpe') && this.k > 0.4) this.teia = Math.max(0, this.teia - dt * 5);
    // Peso: o corpo não muda de rumo de repente. No gelo quase não trava; num salto só corrige um pouco.
    const seg = this.desliza > 0 ? 1.7 : this.noAr ? 4.5 : this.acao ? 26 : m > 0.05 ? (this.corre ? 9 : 13) : 16, q0 = 1 - Math.exp(-seg * dt); this.vxS += (vx - this.vxS) * q0; this.vzS += (vz - this.vzS) * q0;
    const ax = p.x, az = p.z; p.x += (this.vxS + this.kx) * dt; p.z += (this.vzS + this.kz) * dt; if (j.cena.sol.limita(p, ax, az)) { this.vxS *= 0.6; this.vzS *= 0.6; } this.#usa(e); this.#cai(dt);
  }
  /** Para onde se vira quem tem um alvo preso ou a guarda levantada. */
  #paraOnde() { const a = this.alvo; if (a && !this.corre) return Math.atan2(a.p.x - this.p.x, a.p.z - this.p.z); if (this.defende) { let q = null, n = 9; for (const b of this.jogo.bestas.vivas) { const d = longe(b.p, this.p) - (b.est === 'arma' ? 4 : 0); if (d < n) { n = d; q = b; } } if (q) return Math.atan2(q.p.x - this.p.x, q.p.z - this.p.z); } return null; }
  get lento() { return (this.frio > 0 ? 0.62 : 1) * (this.teia > 0 ? 0.42 : 1) * (1 - this.sono * 0.35); }
  /** A ficha de quem está em jogo, com o que traz vestido. É dela que o reflexo se faz. */
  ficha() { return comEquipamento(SENTINELAS[this.quem].forma(), this.jogo.p.rpg.eq); }
  /** Alguém ou alguma coisa a segura. Sai-se carregando depressa em qualquer ação. */
  agarra(b, tipo) { if (this.sela) this.desmonta(true); this.preso = { b, tipo, q: 1, t: 0 }; this.acao = null; this.defende = false; this.corre = false; this.jogo.diz('agarrada', { p: this.p, tipo }); }
  solta(livre = false) { const q = this.preso; if (!q) return; this.preso = null; this.imune = Math.max(this.imune, livre ? 0.6 : 0.15); if (livre) { this.jogo.diz('soltou', { p: this.p, tipo: q.tipo }); if (q.b.hp > 0 && q.tipo !== 'raiz') this.jogo.bestas.atordoa(q.b, 1.5); } }
  /** Dano de quem aperta: não empurra nem se defende. */
  aperta(n, b) { this.hp = Math.max(this.jogo.p.fase !== 'noite' ? 1 : 0, this.hp - Math.max(1, Math.round(n * (1 - this.a.defesa)))); this.f.brilho = 1; this.jogo.diz('ferida', { p: this.p, dano: n, o: b?.p }); if (this.hp <= 0) { this.preso = null; this.#tomba(); } }
  #luta(dt, e) { const q = this.preso; q.t += dt; q.q = Math.min(1, q.q + dt * 0.09); for (const a of ['golpe', 'esquivar', 'empurrar', 'saltar', 'habil', 'defender', 'usar']) if (e.pediu(a)) { q.q -= 0.17 + this.jogo.p.rpg.forca * 0.01; this.jogo.diz('debate', { p: this.p }); } if (q.q <= 0 || q.b.hp <= 0 || q.t > 6) this.solta(q.q <= 0); this.v = 0; this.mov.x = this.mov.z = 0; this.kx = this.kz = 0; this.#cai(dt); }
  /** Prende o olhar a uma besta; tocar outra vez larga. Troca sozinho quando ela cai. */
  #trava(e, yaw) {
    const p = this.p, longa = 26, melhor = (fora) => { let r = null, m = 1e9; for (const b of this.jogo.bestas.vivas) { if (b === fora || b.est === 'sobe' || Math.abs(b.p.y - p.y) > 6) continue; const d = longe(b.p, p); if (d > 22) continue; const a = Math.abs(Math.atan2(Math.sin(Math.atan2(b.p.x - p.x, b.p.z - p.z) - yaw), Math.cos(Math.atan2(b.p.x - p.x, b.p.z - p.z) - yaw))), n = d + a * 7; if (n < m) { m = n; r = b; } } return r; };
    if (this.alvo && (this.alvo.hp <= 0 || !this.jogo.bestas.l.includes(this.alvo) || longe(this.alvo.p, p) > longa)) { this.alvo = this.alvo.hp <= 0 ? melhor(this.alvo) : null; if (this.alvo && longe(this.alvo.p, p) > 12) this.alvo = null; } if (e.pediu('alvo')) { this.alvo = this.alvo ? null : melhor(null); this.jogo.diz(this.alvo ? 'alvo' : 'nao', { p }); }
  }
  /** Guarda: segurar defende; levantá-la mesmo antes do golpe devolve-o. */
  #defende(e, fx, fz, m) {
    const pode = !this.noAr && this.partida <= 0 && (!this.acao || (this.acao.startsWith('golpe') && this.k > 0.55) || this.acao === 'carrega') && this.folego > 1; if (e.pediu('defender') && pode) { this.aparaT = this.aparaC > 0 ? this.a.apara * 0.45 : this.a.apara; this.aparaC = 0.55; this.poeT = 0.26; this.acao = null; this.jogo.diz('guarda', { p: this.p }); }
    this.poeT = Math.max(0, (this.poeT ?? 0) - 1 / 60); this.defende = pode && (e.segura.has('defender') || this.poeT > 0) && this.acao !== 'carrega';
  }
  /** Golpe carregado: enche enquanto se segura e sai quando se larga. */
  #carrega(dt, e, fx, fz, m) {
    const p = this.p, efe = this.jogo.cena.efe, T = H.carrega * this.a.carrega; this.carr = Math.min(1, this.carr + dt / T); this.k = this.carr; const q = this.#paraOnde(); if (q !== null) this.rumo = vira(this.rumo, q, 10 * dt); else if (m > 0.1) this.rumo = vira(this.rumo, Math.atan2(fx, fz), 7 * dt);
    if (Math.random() < dt * 30) { const a = Math.random() * 6.28, r = 1.3; efe.solta(p.x + Math.cos(a) * r, p.y + 0.4 + Math.random() * 1.6, p.z + Math.sin(a) * r, 1, this.corGume(0.8), { f: 0.01, tam: 0.07, vida: 0.4, g: -1, trava: 2 }); } if (this.carr >= 1 && !this.cheio) { this.cheio = true; this.jogo.diz('carregou', { p }); efe.onda(p, 1.6, this.corGume(1), 0.3); }
    if (!e.segura.has('golpe')) { if (this.carr < 0.3) this.acao = null; else { this.folego = Math.max(0, this.folego - H.custoForte); this.#mira(fx, fz, m, 5); this.#age('forte'); this.jogo.diz('corteForte', { p, k: this.carr, arma: this.arma }); } } const v = this.a.vel * 0.42 * this.lento; return [fx * v, fz * v];
  }
  /** A arma bateu num escudo: fica-se um instante sem ação. */
  ressalta() { if (this.acao?.startsWith('golpe')) { this.ressaltou = true; } }
  abateu(b) { if (this.a.danca) this.danca = 5; if (this.alvo === b) this.alvo = b; }
  /** Cor do gume: o elemento da runa ou o ferro limpo. */
  corGume(k = 1) { return (this.a.elem ? CORES[this.a.elem] : this.acao === 'forte' || this.acao === 'carrega' ? [2, 1.25, 0.55] : [0.95, 0.85, 0.68]).map((v) => v * k); }
  /** Fogo, gelo e veneno em quem joga. */
  #padece(dt) { if (this.arde <= 0 && this.veneno <= 0) return; if (this.molhado) this.arde = 0; if ((this.tique += dt) < 0.5) return; this.tique = 0; const d = (this.arde > 0 ? 2 : 0) + (this.veneno > 0 ? 1 : 0); this.hp = Math.max(this.a.persiste || this.jogo.p.fase !== 'noite' ? 1 : 0, this.hp - d); this.jogo.diz('padece', { p: this.p, e: this.arde > 0 ? 'fogo' : 'veneno' }); if (this.hp <= 0) this.#tomba(); }

  /** Golpe normal, terceiro golpe pesado, ou golpe em queda se for dado no ar. */
  #golpeia(fx, fz, m) { this.folego = Math.max(0, this.folego - this.a.custo); this.picado = this.noAr && !this.sela; if (this.picado) this.vy = Math.min(this.vy, -4); this.cadeia = this.serieT > 0 ? Math.min(5, this.cadeia + 1) : 0; this.serie = this.picado ? 2 : this.serieT > 0 ? (this.serie + 1) % 3 : 0; this.serieT = 1.05; this.#mira(fx, fz, m, this.oficio.mira ?? 4); if (this.picado) this.oficio.mergulha?.(this); this.#age(`golpe${this.serie}`); this.jogo.diz('corte', { p: this.p, n: this.serie, arma: this.arma }); }
  /** O efeito da habilidade: à volta de quem a usa ou, na estocada, em tudo o que se atravessa. */
  #habilita(HB) {
    const j = this.jogo, p = this.p; let n = 0; for (const b of j.bestas.vivas) { if (this.passou.has(b) || longe(b.p, p) > HB.raio + b.c.raio || Math.abs(b.p.y - p.y) > 2.4) continue; this.passou.add(b); if (j.bestas.fere(b, (1 + this.a.dano) * HB.dano, p, HB.forca, 'pesado', this.#certeiro())) { n++; if (this.a.habFogo) j.bestas.pega(b, 'fogo', 1); if (HB.tonta && b.hp > 0 && b.c.recuo > 0) { b.est = 'tonta'; b.k = HB.tonta; } } } if (HB.cura) this.hp = Math.min(this.max, this.hp + HB.cura); if (n) j.pausaDeImpacto = 0.06; if (!HB.corre || n) j.diz('habilBate', { p, quem: this.quem, raio: HB.raio });
  }
  #certeiro() { if (this.contra > 0) { this.contra = 0; return true; } return Math.random() < this.a.critico; }
  /** Uma erva bebe-se em qualquer lado, mesmo no meio da luta. */
  cura() { const P = this.jogo.p; if (this.hp <= 0 || this.hp >= this.max - 1 || P.ervas <= 0 || (this.bebeu ?? 0) > performance.now()) return; this.bebeu = performance.now() + 700; P.ervas--; this.hp = Math.min(this.max, this.hp + 50 * (1 + this.a.cura)); this.veneno = 0; this.jogo.diz('cura', { p: this.p }); }
  /** Montada: o cavalo tem inércia, pisa quem apanha a trote largo e a esquiva passa a desmontar. */
  #cavalga(dt, e, fx, fz, m) {
    const j = this.jogo, c = j.cavalo, p = this.p, g = this.guarda?.a, livre = !this.acao || this.k > 0.62;
    if (g === 'esquivar') { this.guarda = null; this.desmonta(); return; } if (g === 'dom' && !this.noAr) { const k = j.artes.montada; if (k && j.artes.pronta(k)) j.artes.solta(this, k); else j.diz('semFulgor', { p }); } if (g === 'habil' || g === 'feitico' || g === 'dom') this.guarda = null; if (g === 'saltar' && !this.noAr && c.v > 2 && this.folego >= H.custoSalto) { this.guarda = null; this.folego -= H.custoSalto; this.vy = C.salto; this.noAr = true; j.diz('salto', { p, cavalo: true }); }
    if (g === 'empurrar' && this.carga <= 0 && this.folego >= C.custoCarga) { this.guarda = null; this.folego -= C.custoCarga; this.carga = C.tempoCarga; j.diz('carga', { p }); } else if (g === 'golpe' && livre && this.folego >= Math.min(this.a.custo, this.a.folego)) this.#golpeia(fx, fz, m);
    this.carga = Math.max(0, this.carga - dt); const quer = m > 0.05 ? Math.atan2(fx, fz) : c.rumo, dif = Math.atan2(Math.sin(quer - c.rumo), Math.cos(quer - c.rumo)), va = (this.molhado ? 0.45 : 1) * (this.carga > 0 ? C.carga : m * C.vel * (this.corre ? C.galope : 1) * Math.max(m > 0.05 && Math.abs(dif) > 1.6 ? 0 : 0.25, Math.cos(dif)));
    c.rumo += prende(dif, -1, 1) * Math.min(Math.abs(dif), (4.4 - c.v * 0.17) * dt) / Math.max(0.001, Math.min(1, Math.abs(dif))); c.v += prende(va - c.v, -C.trava * dt, C.acelera * (this.carga > 0 ? 3 : 1) * dt);
    const dx = Math.sin(c.rumo), dz = Math.cos(c.rumo), ax = p.x, az = p.z; p.x += dx * c.v * dt; p.z += dz * c.v * dt; j.cena.sol.limita(p, ax, az, -1.5); j.cena.sol.afasta(p, true); let h = j.cena.sol.chao(p); if (h - p.y > 0.45 + c.v * dt * 1.2 || (p.z < 1 && h > 0.25 && j.cena.sol.alt(p.x, p.z) < 0.2)) { p.x = ax; p.z = az; c.v *= 0.5; h = j.cena.sol.chao(p); } const andou = Math.hypot(p.x - ax, p.z - az); if (andou < c.v * dt * 0.4) c.v *= 0.9; if (this.noAr) { this.vy -= N.gravidade * dt; p.y += this.vy * dt; if (p.y <= h && this.vy < 0) { p.y = h; this.vy = 0; this.noAr = false; j.diz('queda', { p }); } } else p.y += (h - p.y) * Math.min(1, dt * 14); this.v = c.v;
    if (!this.noAr) this.pas += andou; if (this.pas > 1.1 + c.v * 0.1) { this.pas = 0; j.diz(this.molhado ? 'chapinha' : 'trote', { p, pedra: p.z < 80 && p.y > -0.1, v: c.v }); }
    if (c.v > C.pisa) for (const b of j.bestas.vivas) { const x = b.p.x - p.x, z = b.p.z - p.z, d = Math.hypot(x, z); if (b.pisado > 0 || Math.abs(b.p.y - p.y) > 1.6 || d > 1.25 + b.c.raio || (x * dx + z * dz) / Math.max(d, 0.01) < 0.3) continue; b.pisado = 0.9; const lado = Math.sign(x * dz - z * dx) || 1, o = { x: b.p.x - dx - dz * lado * 1.3, z: b.p.z - dz + dx * lado * 1.3 }; j.bestas.fere(b, this.carga > 0 ? 2 : 1, o, this.carga > 0 ? 14 : 9, 'empurrao'); if (b.c.recuo < 0.5) { c.f.empina = 1; c.v = 0; this.sofre(6, b.p, 7); return; } c.v *= this.carga > 0 ? 0.9 : 0.7; }
    if (this.acao) { this.k += dt / (this.a.golpe * (this.serie === 2 ? 1.25 : 1)); if (!this.deu && this.k >= H.janela) { this.deu = true; this.#acerta(Math.sin(this.rumo), Math.cos(this.rumo)); if (this.acao === 'ressalto') this.acao = null; } if (this.k >= 1) this.acao = null; } else this.rumo = c.rumo;
    Object.assign(c.p, { x: p.x, y: p.y, z: p.z }); this.#usa(e);
  }
  monta() { const c = this.jogo.cavalo; this.sela = true; this.noAr = false; this.vy = 0; this.giro = 0; this.acao = null; c.est = 'montado'; c.v = 0; Object.assign(this.p, { x: c.p.x, y: c.p.y, z: c.p.z, raio: C.raio }); this.rumo = c.rumo; this.jogo.diz('monta', { p: this.p }); }
  desmonta(queda = false) { if (!this.sela) return; const c = this.jogo.cavalo, l = this.p.x > 0 && this.p.z > 0 && this.p.z < 80 ? -1 : 1; this.sela = false; this.noAr = false; this.vy = 0; this.acao = null; this.carga = 0; this.p.raio = H.raio; c.est = queda ? 'foge' : 'solto'; c.v = 0; this.rumo = c.rumo; this.p.x += Math.cos(c.rumo) * 0.95 * l; this.p.z -= Math.sin(c.rumo) * 0.95 * l; this.jogo.cena.sol.afasta(this.p, true); if (queda) this.jogo.diz('relincho', { p: this.p }); }
  #age(a) { this.acao = a; this.k = 0; this.deu = false; this.guarda = null; if (a === 'esquiva') this.perfeita = false; }
  #cai(dt) { const p = this.p, f = Math.exp(-7 * dt); this.kx *= f; this.kz *= f; this.jogo.cena.sol.afasta(p, true); const h = this.jogo.cena.sol.chao(p); if (this.noAr || p.y - h > 0.6) {
      this.noAr = true; this.vy -= N.gravidade * dt; p.y += this.vy * dt; if (p.y > h || this.vy > 0) return; const q = -this.vy; p.y = h; this.vy = 0; this.noAr = false; this.jogo.diz('queda', { p, forte: q > 9 }); if (q > H.queda && this.hp > 0 && !(this.jogo.artes?.leve > 0)) this.sofre((q - H.queda) * 5, { x: p.x, z: p.z - 0.3 }, 0.1);
    } else { p.y += (h - p.y) * Math.min(1, dt * 18); this.vy = 0; } }
  /** Vira o golpe para quem está mais à mão; no telemóvel é o que dispensa mira. */
  #mira(fx, fz, m, r) { const f = this.alvo; if (f && longe(f.p, this.p) < r + 5) { this.rumo = Math.atan2(f.p.x - this.p.x, f.p.z - this.p.z); return; } if (m > 0.2) this.rumo = Math.atan2(fx, fz); let a = null, n = r; for (const b of this.jogo.bestas.vivas) { const d = longe(b.p, this.p) - b.c.raio - (m > 0.2 ? Math.max(0, Math.cos(Math.atan2(b.p.x - this.p.x, b.p.z - this.p.z) - this.rumo)) : 0); if (Math.abs(b.p.y - this.p.y) < 2 && d < n) { n = d; a = b; } } if (a) this.rumo = Math.atan2(a.p.x - this.p.x, a.p.z - this.p.z); }
  #acerta(dx, dz) {
    const j = this.jogo, emp = this.acao === 'empurrar', fo = this.acao === 'forte', A = this.a, al = emp ? H.alcanceEmpurrao : A.alcance + (this.sela ? 0.6 : 0) + (fo ? 0.5 : 0), dano = (1 + A.dano) * (fo ? H.danoForte[0] + (H.danoForte[1] - H.danoForte[0]) * this.carr : this.picado ? 2.2 : this.serie === 2 ? 1.7 : 1), k = 1 + A.recuo, tipo = emp ? 'empurrao' : fo || this.picado || (this.oficio.quebra && this.serie === 2) ? 'pesado' : 'golpe', of = this.oficio, Q = { al, fo, emp, dx, dz, dano, l: [], n: 0 }; let n = 0; this.ressaltou = false; if (emp) of.empurra?.(this, dx, dz);
    for (const b of j.bestas.vivas) {
      const x = b.p.x - this.p.x, z = b.p.z - this.p.z, d = Math.hypot(x, z); if (d > al + b.c.raio || Math.abs(b.p.y - this.p.y) > 2 || (d > 0.7 && (x * dx + z * dz) / d < (emp ? 0.35 : fo ? -0.1 : 0.05))) continue; const o = emp ? { x: b.p.x - dx, z: b.p.z - dz } : this.p, mata = fo && A.executa && !b.c.nome && b.hp < b.c.hp * 0.3;
      Q.d = d; const m = emp ? null : of.golpe?.(this, b, Q);
      if (j.bestas.fere(b, emp ? 0 : mata ? 80 : dano * (m?.k ?? 1) * (b.aberta > 0 ? 1 + A.aberta : 1), o, (emp ? 13 : fo ? 9 : this.serie === 2 ? 7 : 3.5) * k, tipo, !emp && (m?.certo || this.#certeiro()))) { n++; Q.l.push(b); if (b.hp > 0) { if (fo && this.carr > 0.92) j.duelo.ergue(b); else if (b.sus && !emp) j.duelo.malha(b, this.picado); else if (this.picado) j.duelo.abala(b, 'pesado', 0.6); } if (!emp && b.hp > 0) { if (m?.fogo) j.bestas.pega(b, 'fogo', m.fogo); if (A.elem) j.bestas.pega(b, A.elem, N.estados[A.elem].enche * (fo ? 2.2 : 1)); if (A.brasa && Math.random() < A.brasa) j.bestas.pega(b, 'fogo', 1); } }
    }
    Q.n = n; if (!n && !emp && !fo && !this.picado && !this.sela && !this.ressaltou) of.longe?.(this, Q); if (n && !emp) { of.bateu?.(this, Q); j.diz('ferro', { p: { x: this.p.x + dx * 1.5, y: this.p.y + 1.1, z: this.p.z + dz * 1.5 }, arma: this.arma, k: fo ? 1.4 : this.serie === 2 ? 1.2 : 1 }); } if (!emp && !fo && this.serie === 2 && !this.ressaltou) GUMES[this.arma]?.remate(this, Q); if (fo) of.forte?.(this, Q);
    if (n) j.pausaDeImpacto = fo ? 0.11 : emp || this.serie === 2 ? 0.07 : 0.045; if (this.ressaltou) { this.acao = 'ressalto'; this.k = 0; this.deu = true; this.kx -= dx * 3; this.kz -= dz * 3; }
    if (fo) { j.diz('forteBate', { p: { x: this.p.x + dx * 1.6, y: this.p.y, z: this.p.z + dz * 1.6 }, k: this.carr, n }); if (A.onda && this.carr > 0.9) j.bestas.tiros.atira('lume', { x: this.p.x + dx, y: this.p.y + 0.9, z: this.p.z + dz }, { x: this.p.x + dx * 10, y: this.p.y + 0.9, z: this.p.z + dz * 10 }, { dano: dano * 0.5 }); }
  }
  /** Um golpe chega à Sentinela. Devolve 'aparou', 'defendeu', 'passou' (esquivado) ou verdadeiro se doeu. `q.chao` não se defende. */
  sofre(dano, o, forca = 6, q = {}) {
    if (this.hp <= 0) return 'passou'; const j = this.jogo, d = Math.max(0.2, longe(this.p, o)), p = this.p; dano *= j.artes?.escudo ?? 1;
    if (this.veu > 0) { if (q.tiro) { this.veuBate = 1; j.escola.refletiu(); j.diz('veuBate', { p }); return 'aparou'; } dano *= 0.35; forca *= 0.4; this.veuBate = 0.6; }
    if (this.imune > 0) { if (this.acao === 'esquiva' && this.k < 0.7 && !this.perfeita && q.b) { this.perfeita = true; this.contra = H.contra; j.lento = Math.max(j.lento ?? 0, 0.22); j.diz('esquivou', { p }); } return 'passou'; }
    const frente = ((o.x - p.x) * Math.sin(this.rumo) + (o.z - p.z) * Math.cos(this.rumo)) / d > 0.05 || d < 0.6;
    if (this.defende && frente && !q.chao) {
      const meio = { x: p.x + Math.sin(this.rumo) * 0.7, y: p.y + 1.25, z: p.z + Math.cos(this.rumo) * 0.7 };
      if (this.aparaT > 0) { this.imune = 0.4; this.aparaT = 0; this.aparaC = 0; this.folego = Math.min(this.a.folego, this.folego + 24); this.contra = H.contra; this.#age('apara'); this.deu = true; if (q.b && !q.tiro) { j.bestas.atordoa(q.b, q.b.c.nome || q.b.t === 'barqueiro' ? 1.1 : 1.9); if (this.a.contragolpe) for (const b of j.bestas.vivas) if (b !== q.b && longe(b.p, p) < 4) j.bestas.fere(b, 0.6 + this.a.dano * 0.4, p, 10, 'empurrao'); } j.lento = 0.34; j.saque.conta('aparou'); this.oficio.apara?.(this, true); j.diz('aparou', { p: meio, b: q.b }); return 'aparou'; }
      this.folego -= dano * H.gasta * (1 - this.a.bloqueio); if (this.folego > 0) { this.imune = 0.12; this.bate = 0.28; this.kx = ((p.x - o.x) / d) * forca * 0.45; this.kz = ((p.z - o.z) / d) * forca * 0.45; this.oficio.apara?.(this, false); j.diz('defendeu', { p: meio }); return 'defendeu'; }
      this.folego = 0; this.cansada = true; this.partida = 0.9; this.defende = false; dano *= 0.6; j.diz('guardaPartida', { p: meio });
    }
    const firme = this.oficio.firme && !this.sela && (this.acao?.startsWith('golpe') || this.acao === 'forte' || this.acao === 'carrega'); if (firme) { dano *= 0.7; forca *= 0.12; this.brio = Math.min(1, this.brio + 0.08); this.brioT = 3.2; } if (this.sela) this.desmonta(true); dano = Math.max(1, Math.round(dano * (1 - this.a.defesa))); this.hp = Math.max(0, this.hp - dano); if (this.hp <= 0 && this.a.persiste && (this.ultima ?? 0) <= 0) { this.hp = Math.round(this.max * 0.25); this.ultima = 150; this.imune = 2; j.lento = 0.5; j.diz('persiste', { p }); } else this.imune = 0.5;
    if (q.efe === 'gelo') this.frio = 2.6; else if (q.efe === 'fogo') this.arde = 2.6; else if (q.efe === 'veneno') this.veneno = 5; else if (q.efe === 'teia') { this.teia = 3.4; j.diz('enredada', { p }); } else if (q.efe === 'sono') this.sono = Math.min(1.05, this.sono + 0.3); this.kx = ((p.x - o.x) / d) * forca; this.kz = ((p.z - o.z) / d) * forca; this.f.brilho = 1; this.f.tranco((p.x - o.x) / d, (p.z - o.z) / d, prende(forca * 0.7, 1, 6)); if (!firme) { this.ferT = 0.28; if (this.acao === 'carrega') this.acao = null; } j.diz('ferida', { p, dano, o }); if (this.hp <= 0) this.#tomba(); return true;
  }
  #tomba() { if (this.sela) this.desmonta(true); this.acao = 'morto'; this.k = 0; this.giro = 0; this.defende = false; this.jogo.vigilia.perde('caiu'); }

  /** Uma só sugestão de cada vez: a ação útil mais próxima. */
  #sugere() {
    const P = this.jogo.p, c = this.jogo.caravana, l = [], cv = this.jogo.cavalo, poe = (o, r, t, f, ok = true) => { const d = longe(this.p, o); if (d < r + (this.sela ? 0.9 : 0) && Math.abs(this.p.y - (o.y ?? 0)) < 1.2 + (this.p.z > 5 ? d * 0.5 : 0)) l.push({ d, t, f, ok }); };
    FOGOS.forEach((f, i) => { if (P.fogos[i] < N.fogo.max - 22) poe(f, 2, this.bolsa ? (P.fogos[i] > 0 ? 'Alimentar o fogo' : 'Acender o fogo') : 'Falta turfa', () => { this.bolsa--; this.jogo.vigilia.alimenta(i); }, this.bolsa > 0); });
    const cheia = this.bolsa >= this.cabeBolsa; if (!this.noAlto) poe(TURFEIRA, 3.1, cheia ? 'Já não cabe mais' : P.turfa ? 'Carregar turfa' : 'Não há mais turfa', () => { const n = Math.min(P.turfa, this.cabeBolsa - this.bolsa); P.turfa -= n; this.bolsa += n; this.jogo.diz('turfa', { p: this.p }); }, !cheia && P.turfa > 0);
    if (c.chamavel && c.visto < 2) { if (this.noAlto && Math.abs(this.p.x) < 11) l.push({ d: 1.5, t: 'Observar a caravana', f: () => this.jogo.vigilia.observa(P.fogos[4] > 0), ok: c.visto < (P.fogos[4] > 0 ? 2 : 1) }); else if (longe(this.p, c.p) < 7) l.push({ d: 1.5, t: 'Falar com eles', f: () => this.jogo.vigilia.observa(true), ok: true }); }
    this.jogo.ermo.sugere(this, poe, l); if (!this.sela && cv.v < 1) poe(cv.p, 2.7, 'Montar', () => this.monta());
    
    return l.sort((a, b) => b.ok - a.ok || (b.antes ?? 0) - (a.antes ?? 0) || a.d - b.d)[0] ?? null;
  }
  #usa(e) {
    this.sugestao = this.#sugere(); if (e.pediu('usar') && this.espera <= 0 && this.sugestao) { this.espera = 0.25; if (this.sugestao.ok) this.sugestao.f(); else this.jogo.diz('nao', {}); }
    this.ouve = longe(this.p, { x: 0, z: 0 }) < N.grade.voz; if (e.pediu('cavalo')) e.pedidos.add(this.ouve ? 'grade' : 'assobio'); if (e.pediu('grade')) { if (this.ouve) this.jogo.vigilia.ordenaGrade(); else this.jogo.vigilia.avisa('Daqui o porteiro não te ouve.'); }
    if (e.pediu('assobio') && (!this.jogo.dentro || this.jogo.dentro.ativa && this.jogo.dentro.M.fase === 'dia')) this.jogo.cavalo.chama(); if (e.pediu('chamar')) this.jogo.vigilia.chama(); if (e.pediu('recusar')) this.jogo.vigilia.recusa();
  }
  anima(dt) {
    this.f.terra = !this.noAr && !this.noAlto && !this.sela && this.p.z > 1 && !this.preso;
    if (this.sela) { this.ferT = 0; const c = this.jogo.cavalo, k = c.v / C.vel; if (this.acao && !this.#gesto(this.acao, this.k)) this.f.age(this.acao, this.k); else if (!this.acao) this.f.age('monta', k); this.f.volta = this.f.salto = this.f.cambalhota = 0; const cv = this.jogo.cavalo; cv.anima(dt, true); const pt = -cv.pitch; { const t = this.f.alvo.tr; t[0] = prende(t[0] + pt * 0.65, -0.5, 1.1); } this.f.põe({ q: [0, 0, 0], pD: [-0.95, 0, -0.62], cD: [1.15], pE: [-0.95, 0, 0.62], cE: [1.15] }); this.f.qy = 0.92; this.f.no.userData.v = c.v; this.f.rumo = c.rumo; this.f.montada = true; this.f.anima(dt, this.p, c.rumo, this.acao ? 26 : 13); cv.senta(this.f, -0.06); this.naSela = true; this.#luzes(0.7); this.#gume(dt); return; }
    if (this.naSela) { this.naSela = false; this.f.montada = false; this.f.no.rotation.set(0, this.rumo, 0); } this.ferT = Math.max(0, (this.ferT ?? 0) - dt); if (this.preso) { const t = this.jogo.cena.t; this.f.age('ferido', 0); this.f.soma?.({ tr: [0.45, Math.sin(t * 17) * 0.25], bD: [-0.3 + Math.sin(t * 13) * 0.3], bE: [-0.3 - Math.sin(t * 13) * 0.3] }); } else if (this.acao === 'habil') { if (this.quem === 'brites') { this.#gesto('roda', 0.5); if (this.f.rumo !== null) this.f.rumo = this.rumo + this.giro; } else if (this.quem === 'mecia') this.#gesto('estocada', this.k); else this.f.age('habil', this.k); } else if (this.acao === 'feitico' || this.acao === 'final') this.#gesto(this.acao, this.k); else if (this.acao === 'dom') { if (this.noAr && this.domD.pose === 'salto') this.f.age(this.vy > 0 ? 'salto' : 'esmaga', this.vy > 0 ? this.vy / H.salto : 0.55); else this.f.age(this.domD.pose, this.k); } else if (this.acao && this.#gesto(this.acao, this.k)) {} else if (this.acao) this.f.age(this.acao === 'ressalto' ? 'ferido' : this.acao, this.k); else if (this.partida > 0) this.f.age('ferido', 0); else if (this.ferT > 0) this.f.age('ferido', 0); else if (this.noAr) this.f.age('salto', this.vy / H.salto); else { this.f.anda(dt, this.v); if (this.defende) this.#emGuarda(); else if (this.alvo && this.v > 0.3 && !this.corre) this.#deLado(); } this.f.no.userData.v = this.acao === 'esquiva' ? 9 : this.v; this.f.anima(dt, this.p, this.rumo + this.giro, this.acao ? 26 : 13);
    this.f.no.visible = !this.some; if (this.f.arma) this.f.arma.visible = this.semArma <= 0; this.#luzes(0); this.#gume(dt); const q = this.hp <= 0 ? prende((this.k - 1.1) / 2, 0, 0.0) : 0; this.f.estado(q, this.arde > 0 ? 0.55 : 0, this.frio > 0 ? 0.6 : 0, this.veneno > 0 ? 0.6 : 0);
  }
  #gesto(n, k) { this.f.age('nada', 0); return gestoDoHeroi(this.f, this, n, k); }
  /** Onde está a mão que lança os feitiços. */
  maoLivre() { const e = this.f.j.aE; if (!e) return this.p; return this.pm.set(0, -0.32, 0.02).applyMatrix4(e.matrixWorld); }
  /** Tronco em guarda, pernas a andar. */
  #emGuarda() { const a = this.f.alvo, l = {}; for (const n of ['pD', 'cD', 'pE', 'cE']) l[n] = [...a[n]]; const y = this.f.qy; this.f.age(this.bate > 0 ? 'bloqueia' : 'guarda', 1 - this.bate / 0.28); if (this.v > 0.3) { this.f.põe(l); this.f.qy = y; } }
  /** Com o alvo preso anda-se de lado: a anca segue o passo, o tronco fica virado para a besta. */
  #deLado() { let d = Math.atan2(this.mov.x, this.mov.z) - this.rumo; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 1.75) d -= Math.sign(d) * Math.PI; d = prende(d, -1.1, 1.1); const t = this.f.alvo.tr, q = this.f.alvo.q; q[1] += d * 0.8; t[1] -= d * 0.8; }
  /** Fita de luz atrás da ponta da arma. */
  #gume(dt) {
    const f = this.f, viva = !!f.arma && ((this.acao?.startsWith('golpe') && this.k > 0.31 && this.k < 0.66) || (this.acao === 'forte' && this.k > 0.13 && this.k < 0.58) || (this.acao === 'habil' && this.k > 0.15 && this.k < 0.9) || (this.acao === 'final' && ((this.k > 0.37 && this.k < 0.5) || (this.k > 0.63 && this.k < 0.88))) || (this.acao === 'apara' && this.k < 0.6)); if (f.arma) { f.arma.updateWorldMatrix(true, false); const L = this.a.ponta; this.pa.set(0, 0, L * 0.4).applyMatrix4(f.arma.matrixWorld); this.pb.set(0, 0, L).applyMatrix4(f.arma.matrixWorld); } this.jogo.cena.efe.corta(dt, this.pa, this.pb, viva, corDoRasto(this, this.acao === 'forte'), GUMES[this.arma] ?? GUMES.espada); this.#brio(dt, viva);
    if (this.a.elem && Math.random() < dt * (viva ? 60 : 9)) { const k = 0.5 + Math.random() * 0.5; this.jogo.cena.efe.solta(this.pa.x + (this.pb.x - this.pa.x) * k, this.pa.y + (this.pb.y - this.pa.y) * k, this.pa.z + (this.pb.z - this.pa.z) * k, 1, CORES[this.a.elem], { f: 0.25, tam: 0.08, vida: 0.5, sobe: this.a.elem === 'gelo' ? -1 : 2, g: 0 }); }
  }
  /** A medida do ofício vê-se na própria arma: brasas, marcas de ouro ou lumes a rodar. */
  #brio(dt, viva) {
    const efe = this.jogo.cena.efe, o = this.oficio, k = this.brio / o.max, vivo = this.hp > 0; this.lumes.forEach((s, i) => { s.visible = vivo && this.quem === 'gaspar' && i < this.brio; if (s.visible) { const a = this.voltaL + i * 1.571, r = 0.72 + Math.sin(this.voltaL * 1.7 + i) * 0.08; s.position.set(this.p.x + Math.cos(a) * r, this.p.y + 1.35 + Math.sin(this.voltaL * 2.3 + i * 2) * 0.16, this.p.z + Math.sin(a) * r); if (Math.random() < dt * 8) efe.solta(s.position.x, s.position.y, s.position.z, 1, o.luz, { f: 0.1, tam: 0.07, vida: 0.4, sobe: 1, g: 0 }); } });
    if (!vivo || k <= 0 || this.quem === 'gaspar' || this.quem === 'mecia') return; if (Math.random() < dt * (viva ? 70 : 26) * k) { const q = 0.35 + Math.random() * 0.65; efe.solta(this.pa.x + (this.pb.x - this.pa.x) * q, this.pa.y + (this.pb.y - this.pa.y) * q, this.pa.z + (this.pb.z - this.pa.z) * q, 1, o.luz, { f: 0.3, tam: this.quem === 'fernao' ? 0.1 : 0.06, vida: 0.45, sobe: 1.6, g: -0.4, forma: this.quem === 'fernao' ? 0 : 1 }); }
  }
  #luzes(alto) {
    const p = this.p; this.luz.position.set(p.x + Math.sin(this.rumo) * 0.7, p.y + 2.3 + alto, p.z + Math.cos(this.rumo) * 0.7); this.luz.intensity = (this.a.luz ? 12 + this.a.luz * 1.8 : 7) * (0.12 + 0.88 * this.jogo.cena.escuro); this.luz.distance = this.a.luz ? 6.5 + this.a.luz : 8;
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
    if ((longe(this.p, o) > 45 || (o.z < 0) !== (this.p.z < 0) || sol.vista({ x: this.p.x, y: this.p.y + 1.3, z: this.p.z }, { x: o.x, y: o.y + 1.3, z: o.z }) < 1) && !this.#surge()) { if (o.z > 0 && o.z < 80) this.poe(0, Math.max(3, o.z - 9), 0); else return this.jogo.vigilia.avisa('O cavalo não chega aqui.'); }
    this.est = 'vem'; this.vt = 0; this.dm = 99; this.dt = 0;
  }
  /** Aparece num sítio livre atrás de quem o chamou, com caminho aberto até lá. */
  #surge() {
    const j = this.jogo, sol = j.cena.sol, o = j.heroi.p, yaw = j.camara.yaw + Math.PI; for (let i = 0; i < 48; i++) { const n = i % 24, a = yaw + (n % 2 ? 1 : -1) * n * 0.13, d = i > 23 ? 5 : o.z < 0 ? 9 : n < 12 ? 20 : 9, x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d, y = sol.alt(x, z), q = { x, y, z, raio: 1 }; if (y < -0.6 || (o.z < 2) !== (z < 2) || Math.abs(y - o.y) > 6) continue; sol.afasta(q); if (Math.hypot(q.x - x, q.z - z) > 0.05 || sol.chao(q) - y > 0.2 || (d < 12 && sol.vista({ x, y: y + 1.3, z }, { x: o.x, y: o.y + 1.3, z: o.z }) < 1)) continue; this.poe(x, z, a + Math.PI); return true; }
    return false;
  }
  passo(dt) {
    if (this.est === 'montado') return; const p = this.p, j = this.jogo, sol = j.cena.sol, h = j.heroi, fera = j.bestas.vivas.find((b) => longe(b.p, p) < 6);
    if ((this.est === 'solto' || this.est === 'vem') && p.z > 0 && fera) { this.est = 'foge'; this.ft = 4; j.diz('relincho', { p }); } if (this.est !== 'foge' && this.est !== 'vem') { this.v = Math.max(0, this.v - 12 * dt); p.y += (sol.chao(p) - p.y) * Math.min(1, dt * 12); return; }
    const naPorta = Math.abs(p.x) < 4.5 && p.z < 80 && p.z > -26 && this.est === 'foge', ax = p.x, az = p.z; let x, z, vm = 4.2;
    if (naPorta) {
      const aberto = j.p.gradeAlt > 0.6 || j.p.gradeHp <= 0, casa = C.casa, fora = p.z > -3.4; x = casa.x; z = casa.z; if (fora) { const alinhado = Math.abs(p.x) < 1.1; x = 0; z = p.z > 3 ? (aberto || p.z > 6 ? p.z - 5 : 3) : alinhado && (aberto || p.z < -0.8) ? -4.5 : 3; vm = p.z > 8 ? 9.5 : 4.2; if (!aberto && p.z > 0 && p.z < 3.4) { this.v = 0; return; } }
      if (!fora && Math.hypot(x - p.x, z - p.z) < 0.5) { this.est = 'casa'; this.v = 0; this.rumo = casa.r; return; }
    } else if (this.est === 'foge') { this.ft -= dt; if (this.ft <= 0) { this.est = 'solto'; return; } const a = fera ? Math.atan2(p.x - fera.p.x, p.z - fera.p.z) : this.rumo; x = p.x + Math.sin(a) * 6; z = p.z + Math.cos(a) * 6; vm = 9; }
    else { x = h.p.x; z = h.p.z; const d = longe(p, h.p); vm = d > 7 ? 10 : 4; if (d < 2.3 || (this.vt += dt) > 9) { this.est = 'solto'; return; } if (d < this.dm - 0.5) { this.dm = d; this.dt = 0; } else if ((this.dt += dt) > 0.9) { this.dt = 0; this.dm = 99; this.#surge(); this.est = 'vem'; } }
    this.rumo = vira(this.rumo, Math.atan2(x - p.x, z - p.z), 5 * dt); this.v += prende(vm - this.v, -12 * dt, 9 * dt); p.x += Math.sin(this.rumo) * this.v * dt; p.z += Math.cos(this.rumo) * this.v * dt; if (naPorta && p.z < -3.4) { p.y = 0; return; } if (sol.limita(p, ax, az, -1.4) && this.est === 'foge') this.rumo += 1.2; sol.afasta(p, true); p.y += (sol.chao(p) - p.y) * Math.min(1, dt * 14);
  }
  /** Quanto o dorso está inclinado: negativo quando o cavalo levanta a frente. */
  get pitch() { return this.f.no.rotation.x + this.f.c.rotation.x; }
  /** Assenta uma figura no dorso, já com a inclinação, o galope e o empinar deste quadro. `z` é a distância ao meio da sela. */
  senta(f, z = 0) {
    const F = this.f; F.no.updateMatrix(); F.c.updateMatrix(); (this.M ??= new T.Matrix4()).multiplyMatrices(F.no.matrix, F.c.matrix); f.no.position.set(0, 0.42 - 0.92 * (f.h / 1.8), z).applyMatrix4(this.M); f.no.quaternion.setFromRotationMatrix(this.M); f.no.updateMatrixWorld(true);
  }
  /** `ja`: quem o monta pede a pose antes de se sentar; a volta normal do quadro não a repete. */
  anima(dt, ja = false) {
    if (!ja && this.posto) { this.posto = false; return; } this.posto = ja;
    this.f.montado = this.est === 'montado'; if (this.jogo.p.fase === 'menu') return this.f.anima(dt, { x: -3.1, y: 0, z: 14.6 }, 2.55, 0); const p = this.p, ve = longe(p, this.jogo.heroi.p) < 170; this.f.no.visible = ve; if (!ve) return;
    this.f.anima(dt, p, this.rumo, this.v); const a = this.jogo.cena.sol.alt, s = Math.sin(this.rumo), c = Math.cos(this.rumo), i = p.z < 80 && p.y > -0.3 ? 0 : Math.atan2(a(p.x - s, p.z - c) - a(p.x + s, p.z + c), 2); this.incl = (this.incl ?? 0) + (i - (this.incl ?? 0)) * Math.min(1, dt * 6); this.f.no.rotation.order = 'YXZ'; this.f.no.rotation.x = this.incl;
  }
}

export class Camara {
  constructor(cam, sol) { this.c = cam; this.sol = sol; this.o = new T.Vector3(); this.tmp = new T.Vector3(); this.renova(); }
  renova(yaw = 0) { this.du = null; this.yaw = yaw; this.alt = 0.3; this.d = 6; this.abalo = 0; this.ix = this.iz = this.iy = this.vx = this.vz = this.vy = 0; this.nova = true; this.foco = null; this.m = 0; this.larga = 0; }
  /** Vira o olhar para uma besta durante uns segundos: a entrada dos senhores. */
  /** Golpe de misericórdia: o olhar baixa e fica de lado para os dois. */
  duelo(h, b, t) { const dx = b.p.x - h.p.x, dz = b.p.z - h.p.z, n = Math.max(0.1, Math.hypot(dx, dz)), y = h.p.y + 1, X = (h.p.x + b.p.x) / 2, Z = (h.p.z + b.p.z) / 2, D = 3 + b.c.h * 0.55, cx = -Math.sin(this.yaw), cz = -Math.cos(this.yaw), la = (s) => ({ x: X + ((dz * s) / n) * D - (dx / n) * D * 0.35, z: Z - ((dx * s) / n) * D - (dz / n) * D * 0.35 }), q = [1, -1].map((s) => { const c = la(s); return { ...c, v: this.sol.vista({ x: X, y, z: Z }, { x: c.x, y: y + 0.2, z: c.z }), e: (c.x - X) * cx + (c.z - Z) * cz }; }).sort((a, c) => c.v - a.v || c.e - a.e)[0]; if (q.v < 0.6) return; this.du = { x: X + (q.x - X) * q.v * 0.96, y: y + 0.15 + b.c.h * 0.08, z: Z + (q.z - Z) * q.v * 0.96, ax: X, ay: h.p.y + 0.75 + b.c.h * 0.24, az: Z, t, d: t }; }
  /** Pancada com direção: empurra o olhar para (dx, dz) e uma mola trá-lo de volta, sem perder o alvo. */
  golpe(dx, dz, n) { const k = Math.min(1.4, n) * 3.4; this.vx = prende(this.vx + dx * k, -5, 5); this.vz = prende(this.vz + dz * k, -5, 5); this.vy = prende(this.vy - k * 0.3, -2, 2); }
  #mola(dt) { for (const [i, v] of [['ix', 'vx'], ['iz', 'vz'], ['iy', 'vy']]) { this[v] += (-260 * this[i] - 19 * this[v]) * dt; this[i] += this[v] * dt; } }
  mostra(b, t) { this.cine = { b, t, d: t }; }
  /** Aproxima o olhar de um ponto distante durante uns segundos, sem parar a partida. */
  espreita(p, t) { this.foco = { p, t }; }
  passo(dt, e, h) {
    if (h.alvo && !h.sela) { this.yaw = vira(this.yaw, Math.atan2(h.alvo.p.x - h.p.x, h.alvo.p.z - h.p.z), Math.min(1, dt * 60) * 5 * dt); this.alt += (prende(0.3 - (h.alvo.p.y - h.p.y) * 0.03 - (h.alvo.c.h > 2.6 ? 0.12 : 0), 0.05, 0.5) - this.alt) * Math.min(1, dt * 2.5); e.ox *= 0.25; }
    this.yaw -= e.ox; this.alt = prende(this.alt + (e.inverte ? -e.oy : e.oy), -0.3, 1.1); e.ox = e.oy = 0; const k = this.nova ? 1 : 1 - Math.exp(-13 * dt), o = this.o, p = h.p; this.nova = false; o.x += (p.x - o.x) * k; o.z += (p.z - o.z) * k; o.y += (p.y + (h.sela ? 2.25 : 1.7) - o.y) * k;
    const D = (this.c.aspect < 1 ? 7.6 : 6.3) + (h.noAlto ? 1.2 : 0) + (h.sela ? 1.5 : 0) + (this.larga += ((h.corre ? 0.9 : 0) - this.larga) * Math.min(1, dt * 4)), c = Math.cos(this.alt), s = Math.sin(this.alt), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); let f = this.sol.vista(o, { x: o.x - sy * c * D, y: o.y + s * D, z: o.z - cy * c * D }); if (s < 0 && o.z < 80) f = Math.min(f, Math.max(0.1, (o.y + (h.molhado ? 0.5 : -0.35)) / (-s * D)));
    const q = Math.max(1.4, D * f - (f < 1 ? 0.2 : 0)); this.d += (q - this.d) * (q < this.d ? 1 : 1 - Math.exp(-4 * dt)); this.abalo = Math.max(0, this.abalo - dt * 1.7); const tr = this.treme ?? 1, a = this.abalo ** 2 * 0.22 * tr, r = () => (Math.random() - 0.5) * a; for (let q = Math.min(dt, 0.1); q > 0; q -= 1 / 120) this.#mola(Math.min(q, 1 / 120)); const gx = this.ix * tr, gy = this.iy * tr, gz = this.iz * tr;
    this.c.position.set(o.x - sy * c * this.d + r() + gx, Math.max(o.y + s * this.d + r() + gy, this.sol.alt(o.x - sy * c * this.d, o.z - cy * c * this.d) + 0.32, h.p.z > -2 && o.y < 1.4 ? -0.5 : -9), o.z - cy * c * this.d + gz); this.tmp.set(o.x + gx * 0.35, o.y + gy * 0.35, o.z + gz * 0.35);
    if (this.cine) { const q = this.cine, b = q.b; q.t -= dt; if (q.t <= 0 || b.hp <= 0) { this.cine = null; this.nova = true; } else { const k = Math.min(1, (q.d - q.t) * 2.2, q.t * 2.6), dx = h.p.x - b.p.x, dz = h.p.z - b.p.z, n = Math.max(0.1, Math.hypot(dx, dz)), D0 = b.c.h * 1.45 + 1.3, e2 = k * k * (3 - 2 * k), g = Math.sin((q.d - q.t) * 0.5) * 0.3 + (n < D0 + 1.5 ? 0.55 : 0), y0 = b.p.y + b.c.h * 0.6, D = Math.max(1.6, D0 * this.sol.vista({ x: b.p.x, y: y0, z: b.p.z }, { x: b.p.x + ((dx * Math.cos(g) - dz * Math.sin(g)) / n) * D0, y: y0, z: b.p.z + ((dz * Math.cos(g) + dx * Math.sin(g)) / n) * D0 }) - 0.2), X = b.p.x + ((dx * Math.cos(g) - dz * Math.sin(g)) / n) * D, Z = b.p.z + ((dz * Math.cos(g) + dx * Math.sin(g)) / n) * D; this.v2 ??= new T.Vector3(); this.v2.set(X, Math.max(b.p.y + b.c.h * 0.42, this.sol.alt(X, Z) + 0.5), Z); this.c.position.lerp(this.v2, e2); this.v2.set(b.p.x, b.p.y + b.c.h * 0.58, b.p.z); this.tmp.lerp(this.v2, e2); this.c.lookAt(this.tmp); return; } }
    { const F0 = this.fovB ?? 56, du = this.du, quer = du ? -9 : h.sela && h.corre ? 11 : h.corre ? 6.5 : h.acao === 'carrega' ? -4 * h.carr : h.acao === 'esquiva' ? 3 : 0; this.fk = (this.fk ?? 0) + (quer - (this.fk ?? 0)) * (1 - Math.exp(-(du ? 9 : 5) * dt)); const v = F0 + this.fk * (this.calma ? 0 : 1); if (Math.abs(v - this.c.fov) > 0.04) { this.c.fov = v; this.c.updateProjectionMatrix(); } if (du) { du.t -= dt; if (du.t <= 0) this.du = null; else { const k = Math.min(1, (du.d - du.t) * 5, du.t * 3.4), e2 = k * k * (3 - 2 * k); this.v2 ??= new T.Vector3(); this.c.position.lerp(this.v2.set(du.x + r(), Math.max(du.y + r(), this.sol.alt(du.x, du.z) + 0.4), du.z + r()), e2); this.tmp.lerp(this.v2.set(du.ax, du.ay, du.az), e2); } } }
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
