// player.js — o Vigia: movimento, vigor, golpe, esquiva, bolsa de lenha, interações e câmara.
import * as THREE from 'three';
import { CFG, Vida, Fase, limitar, dist2, rodar } from './core.js';
import { Rig } from './entities.js';

const C = CFG.vigia, H = CFG.muro.altura;

export class Vigia {
  constructor(jogo) {
    this.jogo = jogo; this.p = { x: 0, y: 0, z: -9, raio: C.raio };
    this.rig = new Rig(jogo.recursos, 'vigia', 1.85, true); jogo.cena.add(this.rig.no);
    this.vida = new Vida(C.hp, () => { this.rig.tocar('dead', 1.2); jogo.bus.emit('vigia_morto'); });
    this.lanterna = new THREE.PointLight(0xffb070, 9, 9, 1.6); jogo.cena.add(this.lanterna);
    this.reiniciar();
  }
  reiniciar() {
    Object.assign(this.p, { x: 0, y: 0, z: -9 }); this.vy = 0; this.rumo = 0; this.vida.reiniciar(); this.vigor = C.vigor; this.lenha = 0;
    this.golpe = 0; this.acertou = true; this.combo = 0; this.comboT = 0; this.esquiva = 0; this.imune = 0; this.espera = 0; this.kx = this.kz = 0; this.passos = 0; this.contexto = null; this.trabalho = 0;
    this.rig.reiniciar();
  }
  get naMuralha() { return this.p.y > H - 0.4; }
  get invulneravel() { return this.imune > 0 || !this.vida.viva; }

  tick(dt, ent, yaw) {
    const p = this.p, col = this.jogo.mundo.col;
    this.imune = Math.max(0, this.imune - dt); this.espera = Math.max(0, this.espera - dt); this.comboT = Math.max(0, this.comboT - dt); this.trabalho = Math.max(0, this.trabalho - dt);
    if (this.vida.viva) {
      if (this.golpe <= 0 && this.esquiva <= 0) this.vigor = Math.min(C.vigor, this.vigor + C.recuperacao * dt);
      // Direção pedida, relativa à câmara.
      const s = Math.sin(yaw), c = Math.cos(yaw), fx = s * ent.mz - c * ent.mx, fz = c * ent.mz + s * ent.mx, m = Math.hypot(fx, fz);
      let vx = 0, vz = 0;
      if (ent.consumir('esquivar') && this.esquiva <= 0 && this.vigor >= C.custoEsquiva) {
        this.vigor -= C.custoEsquiva; this.esquiva = C.esquiva; this.imune = C.esquiva; this.golpe = 0;
        if (m > 0.2) this.rumo = Math.atan2(fx, fz);
        this.rig.tocar('run', C.esquiva * 1.2, true); this.jogo.bus.emit('esquiva', { p });
      }
      if (ent.consumir('atacar') && this.esquiva <= 0 && this.golpe < C.duracaoGolpe * 0.35 && this.vigor >= C.custoGolpe) this.#atacar(fx, fz, m);
      if (this.esquiva > 0) {
        this.esquiva -= dt; const v = C.velEsquiva * (0.45 + this.esquiva / C.esquiva); vx = Math.sin(this.rumo) * v; vz = Math.cos(this.rumo) * v;
      } else if (this.golpe > 0) {
        this.golpe -= dt; const feito = 1 - this.golpe / C.duracaoGolpe;
        if (feito > 0.15 && feito < 0.5) { vx = Math.sin(this.rumo) * 2.6; vz = Math.cos(this.rumo) * 2.6; }
        vx += fx * 1.4; vz += fz * 1.4;
        if (!this.acertou && feito >= C.janela) { this.acertou = true; this.#impacto(); }
      } else if (m > 0.05) {
        vx = fx * C.vel; vz = fz * C.vel; this.rumo = rodar(this.rumo, Math.atan2(fx, fz), 13 * dt);
        this.passos += m * C.vel * dt;
        if (this.passos > 1.9) { this.passos = 0; this.jogo.bus.emit('passo', { p }); }
      }
      this.rig.locomocao(this.golpe > 0 || this.esquiva > 0 ? 0 : Math.hypot(vx, vz));
      p.x += (vx + this.kx) * dt; p.z += (vz + this.kz) * dt;
      this.#interagir(ent);
    }
    this.kx *= Math.exp(-8 * dt); this.kz *= Math.exp(-8 * dt);
    col.resolver(p, true);
    // Gravidade: saltar da muralha para o pátio é um atalho válido.
    const chao = col.chao(p.x, p.y, p.z);
    if (p.y > chao + 0.02 && p.y - chao > 0.35) { this.vy -= 24 * dt; p.y = Math.max(chao, p.y + this.vy * dt); if (p.y === chao) { this.jogo.bus.emit('aterrou', { p }); this.vy = 0; } } else { p.y += (chao - p.y) * Math.min(1, dt * 18); this.vy = 0; }
  }
  #atacar(fx, fz, m) {
    this.vigor -= C.custoGolpe; this.golpe = C.duracaoGolpe; this.acertou = false;
    this.combo = this.comboT > 0 ? (this.combo + 1) % 3 : 0; this.comboT = 0.95;
    if (m > 0.2) this.rumo = Math.atan2(fx, fz);
    // Ajuda de mira: vira-se para o inimigo mais próximo que esteja à frente ou encostado.
    let alvo = null, md = 3.6;
    for (const e of this.jogo.inimigos.vivos) { const d = dist2(e.p, this.p); if (Math.abs(e.p.y - this.p.y) < 1.6 && d < md) { md = d; alvo = e; } }
    if (alvo) this.rumo = Math.atan2(alvo.p.x - this.p.x, alvo.p.z - this.p.z);
    this.rig.tocar('attack', C.duracaoGolpe, true); this.jogo.bus.emit('golpe', { p: this.p, forte: this.combo === 2 });
  }
  #impacto() {
    const dir = { x: Math.sin(this.rumo), z: Math.cos(this.rumo) }, dano = this.combo === 2 ? 2 : 1;
    for (const e of [...this.jogo.inimigos.vivos]) {
      const dx = e.p.x - this.p.x, dz = e.p.z - this.p.z, d = Math.hypot(dx, dz);
      if (d > C.alcance + e.cfg.raio || Math.abs(e.p.y - this.p.y) > 1.8) continue;
      if (d > 0.6 && (dx * dir.x + dz * dir.z) / d < C.arco) continue;
      this.jogo.inimigos.ferir(e, dano, this.p, dano === 2 ? 9 : 5);
    }
  }
  receberGolpe(dano, origem) {
    if (this.invulneravel) return false;
    this.vida.ferir(dano); this.imune = 0.45;
    const d = Math.max(0.1, dist2(this.p, origem)); this.kx = ((this.p.x - origem.x) / d) * 6; this.kz = ((this.p.z - origem.z) / d) * 6;
    if (this.vida.viva && this.golpe <= 0) this.rig.tocar('hurt', 0.35, true);
    this.rig.clarao(); this.jogo.bus.emit('vigia_ferido', { dano, p: this.p }); return true;
  }

  // ---------- Interações ----------
  /** Descobre a ação de contexto mais próxima; o HUD mostra `contexto.texto`. */
  #contexto() {
    const { mundo: w, vigilia: q } = this.jogo, p = this.p, op = [], bolsaCheia = this.lenha >= CFG.lenha.bolsa;
    const no = (alvo, raio, texto, fn, ativo = true) => { const d = dist2(p, alvo); if (d < raio && Math.abs(p.y - (alvo.y ?? 0)) < 1) op.push({ d, texto, fn, ativo }); };
    if (this.naMuralha) {
      const b = w.braseiroMaisProximo(p, 1.9);
      if (b && b.combustivel < CFG.braseiro.max - 20) no({ x: b.x, y: H, z: b.z }, 1.9, this.lenha ? (b.aceso ? 'Alimentar braseiro' : 'Acender braseiro') : 'Sem lenha na bolsa', () => { this.lenha--; b.alimentar(); }, this.lenha > 0);
      if (q.podeObservar) no({ x: limitar(p.x, -9, 9), y: H, z: 1.2 }, 2.6, 'Observar o grupo', () => q.observar());
    } else {
      no(w.pilha, 2.9, bolsaCheia ? 'Bolsa cheia' : w.lenha ? 'Apanhar lenha' : 'A pilha acabou', () => { const n = Math.min(w.lenha, CFG.lenha.bolsa - this.lenha); w.lenha -= n; this.lenha += n; this.jogo.bus.emit('lenha', { n }); }, !bolsaCheia && w.lenha > 0);
      if (w.portao.viva) no(w.cabrestante, 2.2, w.aberto ? 'Fechar o portão' : 'Abrir o portão', () => w.alternarPortao());
      const custo = w.portao.viva ? 1 : CFG.portao.custoReconstruir, gasto = w.portao.fracao < 0.99;
      if (gasto && !w.aberto) no({ x: 0, z: -1.6 }, 2.7, this.lenha >= custo ? `${w.portao.viva ? 'Reforçar' : 'Reerguer'} o portão (${custo} lenha)` : `Portão: falta lenha (${custo})`, () => { this.lenha -= custo; w.repararPortao(); this.trabalho = 0.7; }, this.lenha >= custo && this.trabalho <= 0);
      if (this.vida.fracao < 0.99 || w.chama.fracao < 0.99) no({ x: 0, z: -17 }, 3.6, this.lenha ? 'Avivar a Chama (1 lenha)' : 'Chama: falta lenha', () => { this.lenha--; this.vida.curar(CFG.chama.cura); w.chama.curar(10); this.jogo.bus.emit('chama_avivada'); }, this.lenha > 0);
    }
    op.sort((a, b) => b.ativo - a.ativo || a.d - b.d);
    return op[0] ?? null;
  }
  #interagir(ent) {
    const { mundo: w, vigilia: q, estado } = this.jogo; this.contexto = estado.aJogar ? this.#contexto() : null;
    const usar = ent.consumir('usar'), b = w.braseiroMaisProximo(this.p, 2.4);
    if (usar && this.contexto && this.espera <= 0) {
      if (this.contexto.ativo) { this.contexto.fn(); this.espera = 0.25; this.jogo.bus.emit('interagiu', { p: this.p }); } else this.jogo.bus.emit('negado');
    }
    this.podeVerter = !!b && b.combustivel > CFG.braseiro.custoVerter && b.verteu <= 0 && estado.fase === Fase.VIGIA;
    if (ent.consumir('verter')) {
      if (this.podeVerter) { b.verteu = 1.2; b.gastar(CFG.braseiro.custoVerter); w.efeitoVerter(b); this.jogo.inimigos.queimarZona(b.alvo, CFG.braseiro.raioVerter, CFG.braseiro.danoVerter); this.jogo.bus.emit('verteu', { b }); } else this.jogo.bus.emit('negado');
    }
    this.podeRecusar = q.podeRecusar && Math.abs(this.p.x) < 10 && this.p.z > -6;
    if (ent.consumir('recusar') && this.podeRecusar) q.recusar();
  }
  animar(dt) {
    this.rig.animar(dt, this.p, this.rumo, this.esquiva > 0 ? 0.45 : 0);
    const n = this.p; this.lanterna.position.set(n.x + Math.sin(this.rumo) * 0.6, n.y + 1.7, n.z + Math.cos(this.rumo) * 0.6);
    // Ao observar com o portão iluminado, a luz chega aos rostos lá em baixo.
    const f = this.jogo.camara.foco, claro = f && this.jogo.mundo.portaoIluminado;
    if (claro) this.lanterna.position.set(f.p.x + 1, 3, f.p.z - 2.5);
    this.lanterna.intensity = claro ? 26 : 9; this.lanterna.distance = claro ? 13 : 9;
  }
}

/** Câmara em terceira pessoa com recuo automático quando há parede no caminho. */
export class Camara {
  constructor(cam, mundo) { this.cam = cam; this.mundo = mundo; this.alvo = new THREE.Vector3(); this.reiniciar(); }
  reiniciar() { this.yaw = 0; this.pitch = 0.3; this.d = 6; this.tremor = 0; this.pronta = false; this.foco = null; this.mix = 0; }
  /** Espreita por cima das ameias durante `t` segundos, sem parar o jogo. */
  focar(p, t) { this.foco = { p, t }; }
  tick(dt, ent, p) {
    this.yaw -= ent.cx; this.pitch = limitar(this.pitch + ent.cy, -0.35, 1.15); ent.cx = ent.cy = 0;
    const k = this.pronta ? 1 - Math.exp(-14 * dt) : 1; this.pronta = true;
    this.alvo.x += (p.x - this.alvo.x) * k; this.alvo.z += (p.z - this.alvo.z) * k; this.alvo.y += (p.y + 1.75 - this.alvo.y) * k;
    const D = this.cam.aspect < 1 ? 7.4 : 6, c = Math.cos(this.pitch), s = Math.sin(this.pitch);
    const o = this.alvo, longe = { x: o.x - Math.sin(this.yaw) * c * D, y: o.y + s * D, z: o.z - Math.cos(this.yaw) * c * D };
    let f = this.mundo.col.livre(o, longe); if (s < 0) f = Math.min(f, (o.y - 0.3) / (-s * D));
    const alvoD = Math.max(1.3, D * f - (f < 1 ? 0.15 : 0)); this.d += (alvoD - this.d) * (alvoD < this.d ? 1 : 1 - Math.exp(-4 * dt));
    this.tremor = Math.max(0, this.tremor - dt * 1.6); const t = this.tremor * this.tremor * 0.35;
    this.cam.position.set(o.x - Math.sin(this.yaw) * c * this.d + (Math.random() - 0.5) * t, o.y + s * this.d + (Math.random() - 0.5) * t, o.z - Math.cos(this.yaw) * c * this.d);
    if (this.foco && (this.foco.t -= dt) <= 0) this.foco = null;
    this.mix += ((this.foco ? 1 : 0) - this.mix) * (1 - Math.exp(-6 * dt));
    if (this.foco) this.olho = { x: o.x * 0.6, y: H + 1.9, z: 2.1, ax: this.foco.p.x, az: this.foco.p.z };
    if (this.mix > 0.01 && this.olho) {
      const e = this.olho, k = this.mix; this.cam.position.lerp(new THREE.Vector3(e.x, e.y, e.z), k);
      this.cam.lookAt(o.x + (e.ax - o.x) * k, o.y + (1.1 - o.y) * k, o.z + (e.az - o.z) * k);
    } else this.cam.lookAt(o.x, o.y, o.z);
  }
}
