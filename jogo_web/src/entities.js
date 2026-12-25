// entities.js — Rig animado, reserva (pool) de inimigos com direção central e grupos de viajantes.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { CFG, Vida, Fase, dist2, rodar, limitar } from './core.js';

const H = CFG.muro.altura, L = CFG.muro.meiaLargura;
const alturas = new Map();
let texSombra = null;

/** Apresentação de um personagem .glb: não sabe de vida nem dano. */
export class Rig {
  constructor(rec, nome, altura, sombra = false) {
    const g = rec.modelos[nome]; this.no = new THREE.Group(); this.corpo = clone(g.scene); this.no.add(this.corpo);
    if (!alturas.has(nome)) alturas.set(nome, new THREE.Box3().setFromObject(g.scene).getSize(new THREE.Vector3()).y);
    this.escala = altura / alturas.get(nome); this.corpo.scale.setScalar(this.escala); this.altura = altura; this.mats = [];
    this.corpo.traverse((m) => {
      if (!m.isMesh) return;
      m.castShadow = sombra; m.frustumCulled = false; m.material = m.material.clone();
      m.material.userData.e = m.material.emissive.clone(); m.material.userData.i = m.material.emissiveIntensity; this.mats.push(m.material);
    });
    if (!sombra) {
      if (!texSombra) { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32); texSombra = new THREE.CanvasTexture(c); }
      this.mancha = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false })); this.mancha.position.y = 0.05; this.no.add(this.mancha);
    }
    this.mixer = new THREE.AnimationMixer(this.corpo); this.acoes = {};
    for (const a of g.animations) this.acoes[a.name] = this.mixer.clipAction(a);
    for (const n of ['attack', 'hurt', 'dead']) { this.acoes[n].setLoop(THREE.LoopOnce); this.acoes[n].clampWhenFinished = true; }
    this.reiniciar();
  }
  reiniciar() { this.mixer.stopAllAction(); this.atual = null; this.preso = 0; this.brilho = 0; this.rumo = null; this.afundar = 0; this.no.visible = true; this.corpo.position.y = 0; this.corpo.rotation.x = 0; this.#trocar('idle', 1); this.#cor(); }
  #trocar(nome, vel, mistura = 0.12) {
    const a = this.acoes[nome]; a.timeScale = vel; if (this.atual === a) return;
    a.reset(); a.timeScale = vel; a.play(); if (this.atual) a.crossFadeFrom(this.atual, mistura, false); this.atual = a;
  }
  /** Clipe único esticado para `dur` segundos; bloqueia a locomoção até acabar. */
  tocar(nome, dur, recomecar = false) {
    if (recomecar && this.atual === this.acoes[nome]) this.atual = null;
    this.#trocar(nome, this.acoes[nome].getClip().duration / dur, 0.06); this.preso = nome === 'dead' ? Infinity : dur;
  }
  /** Velocidade em m/s: o passo segue a passada do modelo, sem deslizar. */
  locomocao(v) {
    if (this.preso > 0) return; const e = this.altura / 1.8;
    if (v < 0.25) this.#trocar('idle', 1); else if (v > 2.7 * e) this.#trocar('run', v / (3.7 * e)); else this.#trocar('move', v / (1.55 * e));
  }
  clarao() { this.brilho = 1; }
  #cor() { for (const m of this.mats) { m.emissive.copy(m.userData.e); m.emissiveIntensity = m.userData.i; } }
  animar(dt, p, rumo, inclina = 0) {
    if (this.preso > 0) this.preso -= dt;
    this.rumo = this.rumo === null ? rumo : rodar(this.rumo, rumo, 14 * dt);
    this.no.position.set(p.x, p.y, p.z); this.no.rotation.y = this.rumo; this.corpo.position.y = -this.afundar;
    this.corpo.rotation.x += (inclina - this.corpo.rotation.x) * Math.min(1, dt * 14);
    if (this.brilho > 0) {
      this.brilho = Math.max(0, this.brilho - dt * 5);
      if (this.brilho > 0) for (const m of this.mats) { m.emissive.setRGB(1, 0.35, 0.2); m.emissiveIntensity = this.brilho * 0.9; } else this.#cor();
    }
    this.mixer.update(dt);
  }
}

/** Um inimigo: simulação leve; quem decide é o diretor em Inimigos.decidir(). */
class Inimigo {
  constructor(jogo, tipo) {
    this.jogo = jogo; this.tipo = tipo; this.cfg = CFG.inimigos[tipo]; this.p = { x: 0, y: 0, z: 0, raio: this.cfg.raio };
    this.rig = new Rig(jogo.recursos, this.cfg.modelo, this.cfg.altura); jogo.cena.add(this.rig.no); this.vida = new Vida(this.cfg.hp);
  }
}

const POR_QUADRO = 4;
/** Reserva de inimigos e diretor central: decide por lotes e limita quantos atacam o Vigia ao mesmo tempo. */
export class Inimigos {
  constructor(jogo) { this.jogo = jogo; this.reserva = {}; this.todos = []; this.vivos = []; this.cursor = 0; this.id = 0; }
  /** Cria à partida os modelos previstos, para não haver soluços a meio da noite. */
  aquecer() { for (const [t, n] of [['carnical', 6], ['espectro', 2], ['bruto', 1], ['arauto', 1]]) { this.reserva[t] = Array.from({ length: n }, () => { const e = new Inimigo(this.jogo, t); e.rig.no.visible = false; return e; }); } }
  reiniciar() { for (const e of [...this.todos]) this.#guardar(e); this.vivos.length = 0; this.todos.length = 0; }
  #guardar(e) { e.rig.no.visible = false; (this.reserva[e.tipo] ??= []).push(e); }
  criar(tipo, x, z, y = 0) {
    if (this.vivos.length >= CFG.maxInimigos) return null;
    const e = this.reserva[tipo]?.pop() ?? new Inimigo(this.jogo, tipo);
    Object.assign(e.p, { x, y, z }); e.vida.reiniciar(); e.rig.reiniciar();
    Object.assign(e, { id: ++this.id, rumo: z > 0 ? Math.PI : 0, vy: 0, kx: 0, kz: 0, golpe: 0, bateu: true, espera: Math.random(), atordoado: 0, morteT: 0, alvo: null, modo: 'avancar', desvio: 0, desvioLado: 1, parado: 0, ux: x, uz: z, relogio: 0, fatia: (Math.random() - 0.5) * 3 });
    this.vivos.push(e); this.todos.push(e); this.decidir(e); return e;
  }
  ferir(e, dano, origem, recuo = 5) {
    if (!e.vida.ferir(dano)) return;
    const bus = this.jogo.bus, d = Math.max(0.2, dist2(e.p, origem)), k = e.cfg.firme ? 0.25 : 1;
    e.kx = ((e.p.x - origem.x) / d) * recuo * k; e.kz = ((e.p.z - origem.z) / d) * recuo * k; e.rig.clarao();
    if (e.vida.viva) { if (!e.cfg.firme) { e.atordoado = 0.4; e.golpe = 0; e.bateu = true; e.rig.tocar('hurt', 0.4, true); } bus.emit('inimigo_ferido', { e }); } else {
      e.golpe = 0; e.modo = 'morto'; e.morteT = 0; e.rig.tocar('dead', 1); this.vivos.splice(this.vivos.indexOf(e), 1); bus.emit('inimigo_morto', { e });
    }
  }
  queimarZona(c, raio, dano) { for (const e of [...this.vivos]) if (e.p.y < 3 && e.p.z > 0.5 && dist2(e.p, c) < raio) this.ferir(e, dano, { x: c.x, z: 0 }, 6); }

  /** Escolhe alvo e intenção. Barato, mas corre só para POR_QUADRO inimigos em cada passo. */
  decidir(e) {
    const { mundo: w, vigia: v, vigilia: q } = this.jogo, p = e.p, dv = dist2(p, v.p), mesmoPiso = Math.abs(p.y - v.p.y) < 1.7;
    if (e.modo === 'escalar') return;
    const fora = p.z > L - 0.3 && p.y < 2;
    if (fora) {
      if (v.vida.viva && mesmoPiso && dv < 6 && v.p.z > 1) { e.alvo = 'vigia'; return; }
      const g = q.grupo; if (g && g.exposto && dist2(p, g.p) < 11 && !e.cfg.apaga) { e.alvo = 'grupo'; return; }
      if (e.cfg.apaga) { const b = this.#braseiro(e, true); if (b) { e.alvo = 'parede'; e.bx = b.x + (e.id % 2 ? 1.1 : -1.1); return; } }
      // A luz afasta quem escala: só sobem onde o braseiro está apagado.
      if (e.cfg.escala && e.id % 3 !== 0 && !w.passagemLivre) { const b = this.#braseiro(e, false); if (b) { e.alvo = 'parede'; e.bx = b.x + e.fatia * 0.6; return; } }
      e.alvo = w.passagemLivre ? 'entrar' : 'portao'; return;
    }
    if (p.y > H - 1) {
      if (e.cfg.apaga) { const b = this.#braseiro(e, true); if (b) { e.alvo = 'braseiro'; e.b = b; return; } }
      e.alvo = v.vida.viva && mesmoPiso && dv < 13 ? 'vigia' : 'descer'; return;
    }
    if (Math.abs(p.x) < CFG.muro.vaoPortao && p.z > -L - 0.8) { e.alvo = v.vida.viva && mesmoPiso && dv < 3 ? 'vigia' : 'entrar'; return; }
    e.alvo = v.vida.viva && mesmoPiso && dv < (e.cfg.firme ? 5 : 8) ? 'vigia' : 'chama';
  }
  #braseiro(e, aceso) { let r = null, m = Infinity; for (const b of this.jogo.mundo.braseiros) { if (b.aceso !== aceso) continue; const d = Math.abs(b.x - e.p.x) + (b.i * 7 + e.id * 5) % 9; if (d < m) { m = d; r = b; } } return r; }

  tick(dt) {
    const n = Math.min(POR_QUADRO, this.vivos.length);
    for (let i = 0; i < n; i++) { this.cursor = (this.cursor + 1) % this.vivos.length; this.decidir(this.vivos[this.cursor]); }
    this.atacantes = this.vivos.reduce((s, e) => s + (e.golpe > 0 && e.alvo === 'vigia' ? 1 : 0), 0);
    for (const e of [...this.vivos]) this.#mover(e, dt);
    // Afastamento entre corpos.
    for (let i = 0; i < this.vivos.length; i++) for (let j = i + 1; j < this.vivos.length; j++) {
      const a = this.vivos[i].p, b = this.vivos[j].p; if (Math.abs(a.y - b.y) > 1.5) continue;
      const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), r = a.raio + b.raio + 0.1; if (d >= r || d < 1e-4) continue;
      const k = ((r - d) / d) * 0.25; a.x += dx * k; a.z += dz * k; b.x -= dx * k; b.z -= dz * k;
    }
    for (let i = this.todos.length - 1; i >= 0; i--) {
      const e = this.todos[i]; if (e.modo !== 'morto') continue;
      e.morteT += dt; if (e.p.y > 0) { const c = this.jogo.mundo.col.chao(e.p.x, e.p.y, e.p.z); e.p.y = Math.max(c, e.p.y - 9 * dt); }
      if (e.morteT > 1.8) e.rig.afundar += dt * 0.9; if (e.morteT > 3.2) { this.todos.splice(i, 1); this.#guardar(e); }
    }
  }
  /** Ponto a perseguir e o que acontece quando o golpe acerta. */
  #destino(e) {
    const { mundo: w, vigia: v, vigilia: q } = this.jogo;
    switch (e.alvo) {
      case 'vigia': return { x: v.p.x, z: v.p.z, r: e.cfg.alcance, bater: () => { if (dist2(e.p, v.p) < e.cfg.alcance + 0.7 && Math.abs(e.p.y - v.p.y) < 1.7) v.receberGolpe(e.cfg.dano, e.p); } };
      case 'grupo': return q.grupo ? { x: q.grupo.p.x, z: q.grupo.p.z, r: 1.9, bater: () => { if (q.grupo && dist2(e.p, q.grupo.p) < 3.2) q.grupo.ferir(e.p); } } : null;
      case 'portao': return { x: limitar(e.fatia, -1.7, 1.7), z: 2 + e.cfg.raio * 0.4, r: 0.8, olhar: Math.PI, bater: () => { w.golpearPortao(e.cfg.portao); w.fumo = 1; } };
      case 'entrar': return e.p.z > 2.6 && Math.abs(e.p.x) > 1.4 ? { x: 0, z: 3.4, r: 0.3 } : { x: limitar(e.fatia * 0.6, -1, 1), z: -5, r: 0.5 };
      case 'chama': { const a = e.id * 1.9, R = 2.6; return { x: Math.cos(a) * R, z: -17 + Math.abs(Math.sin(a)) * R, r: 0.7, bater: () => w.golpearChama(e.cfg.chama), olharPara: w.chamaPos }; }
      case 'parede': return { x: e.bx, z: L + 0.45 + e.cfg.raio, r: 0.45, chegou: () => { e.modo = 'escalar'; e.p.x = e.bx; this.jogo.bus.emit('escalada', { e }); } };
      case 'braseiro': return { x: e.b.x, z: 0, r: 1, drenar: e.b };
      case 'descer': return { x: e.p.x, z: -L - 1.2, r: 0.2 };
      default: return null;
    }
  }
  #mover(e, dt) {
    const w = this.jogo.mundo, p = e.p, c = e.cfg; e.espera -= dt; let v = 0;
    if (e.modo === 'escalar') {
      p.y += dt * 1.9; p.z = L + 0.4; e.rumo = Math.PI;
      if (p.y >= H + 0.9) { p.y = H; p.z = -0.3; e.modo = 'avancar'; this.jogo.bus.emit('muralha_invadida', { e }); this.decidir(e); }
      return;
    }
    if (e.atordoado > 0) e.atordoado -= dt;
    else if (e.golpe > 0) {
      e.golpe -= dt; if (!e.bateu && e.golpe <= c.preparo * 0.5) { e.bateu = true; this.#destino(e)?.bater?.(); this.jogo.bus.emit('inimigo_bateu', { e }); }
    } else {
      const d = this.#destino(e);
      if (d) {
        const dx = d.x - p.x, dz = d.z - p.z, r = Math.hypot(dx, dz);
        if (r <= d.r) {
          e.rumo = d.olhar ?? (d.olharPara ? Math.atan2(d.olharPara.x - p.x, d.olharPara.z - p.z) : Math.atan2(dx, dz)); d.chegou?.();
          if (d.drenar) { d.drenar.gastar(c.apaga * dt); e.drena = true; }
          const vez = e.alvo !== 'vigia' || this.atacantes < CFG.atacantesSimultaneos;
          if (d.bater && e.espera <= 0 && vez) { e.golpe = c.preparo * 1.5; e.bateu = false; e.espera = c.intervalo; e.rig.tocar('attack', c.preparo * 1.7, true); if (e.alvo === 'vigia') this.atacantes++; this.jogo.bus.emit('inimigo_prepara', { e }); }
        } else {
          let a = Math.atan2(dx, dz); if (e.desvio > 0) { e.desvio -= dt; a += e.desvioLado * 1.3; }
          e.rumo = a; v = c.vel * (this.jogo.estado.fase === Fase.VIGIA ? 1 : 0.6); p.x += Math.sin(a) * v * dt; p.z += Math.cos(a) * v * dt;
          // Encravado: contorna o obstáculo por um lado e depois pelo outro.
          e.relogio += dt; if (e.relogio > 1) { if (Math.hypot(p.x - e.ux, p.z - e.uz) < 0.5) { e.desvio = 0.8; e.desvioLado *= -1; } e.relogio = 0; e.ux = p.x; e.uz = p.z; }
        }
      }
    }
    p.x += e.kx * dt; p.z += e.kz * dt; e.kx *= Math.exp(-7 * dt); e.kz *= Math.exp(-7 * dt);
    w.col.resolver(p); const chao = w.col.chao(p.x, p.y, p.z);
    if (p.y > chao + 0.35) { e.vy -= 22 * dt; p.y = Math.max(chao, p.y + e.vy * dt); } else { p.y = chao; e.vy = 0; }
    e.rig.locomocao(v);
  }
  animar(dt) { for (const e of this.todos) e.rig.animar(dt, e.p, e.rumo, e.modo === 'escalar' ? -0.35 : 0); }
}

/** Grupo que pede abrigo. Cada pessoa é uma vida: um golpe leva uma. */
export class Grupo {
  constructor(jogo, dados) {
    this.jogo = jogo; this.dados = dados; this.p = { x: 0, y: 0, z: CFG.visitante.inicioZ }; this.fase = 'chega'; this.paciencia = CFG.visitante.paciencia; this.observado = false; this.ferT = 0;
    this.pessoas = dados.pessoas.map((m, i, l) => {
      const r = jogo.viajantes.tirar(m); const col = i % 2 ? 0.8 : -0.8, lin = Math.floor(i / 2) * 1.2;
      return { m, rig: r, p: { x: col, y: 0, z: this.p.z + lin }, dx: l.length === 1 ? 0 : col, dz: lin, rumo: Math.PI };
    });
  }
  get exposto() { return !this.dados.falso && this.p.z > 1.5 && (this.fase === 'chega' || this.fase === 'espera'); }
  get almas() { return this.pessoas.length; }
  ferir(origem) {
    if (this.ferT > 0 || !this.exposto) return; this.ferT = 1.2; const x = this.pessoas.pop(); if (!x) return;
    x.rig.tocar('dead', 1); this.jogo.viajantes.cair(x); this.jogo.bus.emit('alma_perdida', { p: x.p, origem });
    if (!this.pessoas.length) this.jogo.vigilia.fecharGrupo('morto');
  }
  tick(dt) {
    this.ferT = Math.max(0, this.ferT - dt); const V = CFG.visitante, livre = this.jogo.mundo.passagemLivre; let vz = 0;
    if (this.fase === 'chega') { vz = -V.vel; if (this.p.z <= V.paragemZ) { this.fase = 'espera'; this.jogo.bus.emit('grupo_chegou', { g: this }); } }
    else if (this.fase === 'espera') { this.paciencia -= dt; if (livre) this.fase = 'entra'; else if (this.paciencia <= 0) this.jogo.vigilia.recusar(true); }
    else if (this.fase === 'entra') { if (!livre && this.p.z > 1.2) this.fase = 'espera'; else { vz = -V.vel * 1.25; if (this.p.z < -5.5) this.jogo.vigilia.fecharGrupo('dentro'); } }
    else if (this.fase === 'parte') { vz = V.vel; if (this.p.z > 36) this.jogo.vigilia.fecharGrupo('partiu'); }
    this.p.z += vz * dt;
    for (const x of this.pessoas) {
      const ax = this.fase === 'entra' ? x.dx * 0.8 : x.dx, dz = this.p.z + (vz > 0 ? -x.dz : x.dz) - x.p.z, dx = this.p.x + ax - x.p.x, d = Math.hypot(dx, dz), v = Math.min(V.vel * 1.5, d * 4);
      if (d > 0.03) { x.p.x += (dx / d) * v * dt; x.p.z += (dz / d) * v * dt; }
      x.rumo = vz > 0 ? 0 : Math.PI; x.rig.locomocao(vz ? Math.abs(vz) : v);
    }
  }
  animar(dt) { for (const x of this.pessoas) x.rig.animar(dt, x.p, x.rumo); }
}

/** Reserva de rigs de viajantes e os acolhidos que ficam à volta da Chama. */
export class Viajantes {
  constructor(jogo) { this.jogo = jogo; this.reserva = {}; this.acolhidos = []; this.caidos = []; }
  tirar(m) { let r = this.reserva[m]?.pop(); if (r) r.reiniciar(); else { r = new Rig(this.jogo.recursos, m, m === 'aldeao_menina' ? 1.25 : 1.75); this.jogo.cena.add(r.no); } return r; }
  guardar(x) { x.rig.no.visible = false; (this.reserva[x.m] ??= []).push(x.rig); }
  reiniciar() { for (const x of [...this.acolhidos, ...this.caidos]) this.guardar(x); this.acolhidos = []; this.caidos = []; }
  cair(x) { x.t = 0; this.caidos.push(x); }
  acolher(x) { const i = this.acolhidos.length, a = Math.PI * (1.12 + 0.11 * (i % 8)), r = 4.2 + Math.floor(i / 8) * 1.3; x.alvo = { x: Math.cos(a) * r * (i % 2 ? -1 : 1), z: -17 + Math.sin(a) * r * 0.9 }; if (x.alvo.z < -24) x.alvo.z = -24; x.via = { x: x.alvo.x < 0 ? -5 : 5, z: -14 }; this.acolhidos.push(x); }
  tick(dt) {
    for (const x of this.acolhidos) {
      const d0 = x.via ?? x.alvo, dx = d0.x - x.p.x, dz = d0.z - x.p.z, d = Math.hypot(dx, dz);
      if (d > 0.25) { x.p.x += (dx / d) * 2.6 * dt; x.p.z += (dz / d) * 2.6 * dt; x.rumo = Math.atan2(dx, dz); x.rig.locomocao(2.6); }
      else if (x.via) x.via = null; else { x.rumo = Math.atan2(-x.p.x, -17 - x.p.z); x.rig.locomocao(0); }
    }
    for (let i = this.caidos.length - 1; i >= 0; i--) { const x = this.caidos[i]; x.t += dt; if (x.t > 6) x.rig.afundar += dt * 0.6; if (x.t > 8) { this.caidos.splice(i, 1); this.guardar(x); } }
  }
  animar(dt) { for (const x of this.acolhidos) x.rig.animar(dt, x.p, x.rumo); for (const x of this.caidos) x.rig.animar(dt, x.p, x.rumo); }
}
