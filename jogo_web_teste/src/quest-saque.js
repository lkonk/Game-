// quest-saque.js — recompensas em jogo: o que cai das bestas, a mochila, a experiência, os níveis e as encomendas.
import * as T from 'three';
import { N, longe, sorte } from './core.js';
import { alt } from './core-mapa.js';
import { gera, tesouro, atributos, melhor, falta, rpgNovo, TIPOS, TESOUROS, RARIDADES, SACO, REFORCO, XP, ENCOMENDAS, PERIGO, RUNA_DE, valor, paraMao, casaDe } from './quest-itens.js';
import { funde, macio } from './world.js';
import { podeAprender, RUNAS } from './quest-talentos.js';
import { LINHAGENS, CUSTO_LINHAGEM } from './quest-linhagens.js';

/** Probabilidade de cada besta deixar uma peça. */
const CAI = { afogado: 0.035, rastejo: 0.04, enforcado: 0.1, lanceiro: 0.2, sineiro: 0.4, casco: 0.5, arqueiro: 0.14, escudeiro: 0.24, brasido: 0.08, carpideira: 0.18, gelado: 0.18, lobo: 0.06, tecedeira: 0.16, vulto: 0.18, semeador: 0.18, gargula: 0.24, ramudo: 0.24, draco: 0.2, alferes: 0.4, ferrugento: 0.2, escalador: 0.12, sapador: 0.22, tambor: 0.4, carneiro: 0.4, trabuco: 0.45, arpoeiro: 0.22 };
/** Moedas que cada besta traz nos bolsos. */
const BOLSO = { afogado: 0.35, enforcado: 0.5, lanceiro: 0.8, casco: 1, arqueiro: 0.7, escudeiro: 0.9, carpideira: 0.6, gelado: 0.7, sineiro: 1, alferes: 1.4, vulto: 0.8, gargula: 0.6, ferrugento: 0.9, escalador: 0.6, sapador: 0.9, tambor: 1.2, carneiro: 1.2, trabuco: 1.3, arpoeiro: 0.9 };

export class Saque {
  constructor(jogo) {
    this.j = jogo; this.l = []; this.calado = false; const sacoG = funde([macio(new T.SphereGeometry(0.2, 12, 9).scale(1, 0.85, 1).translate(0, 0.16, 0), 0x7a5a3a, 0.4), macio(new T.ConeGeometry(0.1, 0.16, 9).rotateX(Math.PI).translate(0, 0.38, 0), 0x7a5a3a, 0.2), macio(new T.TorusGeometry(0.065, 0.016, 5, 12).rotateX(Math.PI / 2).translate(0, 0.33, 0), 0xc9993f, 0)]), mat = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1c10 });
    const raio = new T.CylinderGeometry(0.1, 0.3, 3.4, 18, 1, true).translate(0, 1.7, 0), facho = (c = { value: new T.Color() }) => Object.assign(new T.ShaderMaterial({ uniforms: { c, t: jogo.cena.u.t }, vertexShader: 'varying float y,b;varying vec3 w;void main(){y=uv.y;w=position;vec4 p=modelViewMatrix*vec4(position,1.);b=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float y,b;varying vec3 w;uniform vec3 c;uniform float t;void main(){float f=.7+.3*sin(atan(w.x,w.z)*5.+t*1.6+w.y*2.);gl_FragColor=vec4(c*pow(b,2.6)*(1.-y)*(1.-y)*f*.75,1.);\n#include <colorspace_fragment>\n}', transparent: true, depthWrite: false, blending: T.AdditiveBlending }), { color: c.value });
    this.livres = Array.from({ length: 10 }, () => { const g = new T.Group(), luz = new T.Mesh(raio, facho()), anel = new T.Mesh(new T.RingGeometry(0.3, 0.42, 22).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false })); anel.position.y = 0.04; const s = new T.Mesh(sacoG, mat); g.add(s, luz, anel); g.visible = false; jogo.cena.s.add(g); return { g, luz, anel, s }; });
  }
  get R() { return this.j.p.rpg; }
  /** Perigo de onde se está, com o peso dos dias. */
  perigo(id) { return (id ? PERIGO[id] ?? 1 : 1) + this.j.p.noite * (id ? 0.5 : 0.75); }

  // ---------- Bestas abatidas ----------
  morreu(b) {
    if (this.calado) return; const j = this.j, id = b.casa?.id, nv = b.casa?.nv ?? this.perigo(id), h = j.heroi, elite = !!b.elite, chefe = !!b.c.nome || b.t === 'barqueiro'; this.xp(XP[b.t] * (elite ? 3 : 1) * (1 + (nv - 1) * 0.12)); this.conta(b.t); if (elite) this.conta('elite');
    if (Math.random() < (BOLSO[b.t] ?? (chefe ? 1 : 0))) j.ermo.ganha({ ouro: Math.round((chefe ? 45 : elite ? 14 : 2) * nv ** 0.7 * sorte(0.8, 1.4)) }); if (RUNA_DE[b.t]) this.runa(RUNA_DE[b.t]); if (h.a.sorve && h.hp > 0) h.hp = Math.min(h.max, h.hp + h.a.sorve); const s = h.a.sorte;
    if (chefe) { if (TESOUROS[b.t]) this.larga(b.p, tesouro(this.R, b.t, Math.round(nv))); this.larga(b.p, gera(this.R, nv, { min: 2, sorte: s, s: 'peito' })); this.larga(b.p, gera(this.R, nv, { min: 1, sorte: s })); }
    else if (elite) { this.larga(b.p, gera(this.R, nv + 1, { min: 1, sorte: s + 0.4 })); j.ermo.ganha({ ferro: 2 }); } else { const R = this.R, z = (R.azar = (R.azar ?? 0) + 1), q = CAI[b.t] * (1 + s) + Math.max(0, z - 12) * 0.02; if (Math.random() < q) { R.azar = 0; this.larga(b.p, gera(R, nv, { sorte: s, min: z > 25 ? 1 : 0 })); } } // depois de doze bestas sem nada, a sorte sobe até cair
  }
  runa(e) { this.R.runas[e]++; this.j.diz('runa', { e }); this.j.diz('ganho', { texto: `+1 ${RUNAS[e][0].toLowerCase()}` }); }
  /** Grava uma runa na arma que se traz; a antiga perde-se. */
  grava(e) { const R = this.R; if (!R.runas[e] || !R.eq.arma || R.eq.arma.e === e) return false; R.runas[e]--; R.eq.arma.e = e; this.j.heroi.recalcula(); this.j.diz('forja', { p: this.j.heroi.p }); return true; }
  /** Reforja a arma que se traz numa linhagem conhecida. Na área de ensaio não custa nada. */
  reforja(l) { const R = this.R, E = this.j.p.ermo, a = R.eq.arma, livre = this.j.isTrainingArea; if (!a || a.l === l || (!livre && (!R.lin[l] || E.ferro < CUSTO_LINHAGEM[0] || E.ouro < CUSTO_LINHAGEM[1]))) return false; if (!livre) { E.ferro -= CUSTO_LINHAGEM[0]; E.ouro -= CUSTO_LINHAGEM[1]; } R.eq.arma = { ...a, l }; this.j.heroi.recalcula(); this.j.diz('forja', { p: this.j.heroi.p }); return true; }
  aprende(id) { const R = this.R; if (!podeAprender(R, id)) return false; R.lume--; R.tal[id] = 1; this.j.heroi.recalcula(); this.j.diz('talento', { id }); return true; }
  vende(id) { const R = this.R, k = R.saco.findIndex((i) => i.id === id); if (k < 0) return 0; const [i] = R.saco.splice(k, 1), v = valor(i); this.j.p.ermo.ouro += v; this.j.diz('moedas', {}); return v; }
  larga(p, item) {
    const o = this.livres.pop(); if (!o) return this.guarda(item); const a = sorte(0, 6.28), v = sorte(1.2, 2.2), cor = RARIDADES[item.r].cor; o.luz.material.color.set(cor); o.anel.material.color.set(cor); o.luz.scale.set(1, 0.45 + item.r * 0.22, 1); o.g.visible = true; this.l.push({ ...o, o, item, t: 0, x: p.x, y: p.y + 0.8, z: p.z, vx: Math.cos(a) * v, vy: 4, vz: Math.sin(a) * v, raio: 0.3 }); this.j.diz('cai', { p, r: item.r });
  }
  #tira(i) { const d = this.l[i]; d.o.g.visible = false; this.livres.push(d.o); this.l.splice(i, 1); }
  /** Junta o que ficou no chão quando muda o dia: nada se perde. */
  recolhe() { while (this.l.length) { const d = this.l[0]; this.#tira(0); this.guarda(d.item, true); } }
  limpa() { while (this.l.length) this.#tira(0); }
  passo(dt) {
    const h = this.j.heroi, S = this.j.cena.sol; for (let i = this.l.length - 1; i >= 0; i--) { const d = this.l[i]; d.t += dt; if (d.vy !== null) { d.vy -= 16 * dt; d.x += d.vx * dt; d.z += d.vz * dt; d.y += d.vy * dt; S.afasta(d); const c = Math.max(S.chao(d), alt(d.x, d.z)); if (d.y <= Math.max(c, -0.55) && d.vy < 0) { d.y = Math.max(c, -0.55); d.vy = null; } }
      const q = Math.hypot(d.x - h.p.x, d.z - h.p.z); if (d.t > 0.7 && h.hp > 0 && q < (h.sela ? 2.4 : 1.9) && Math.abs(d.y - h.p.y) < 2.4) { this.#tira(i); this.guarda(d.item); } else if (q > 95 || d.t > 150) { this.#tira(i); this.guarda(d.item, true); } }
  }
  anima(dt) { const t = this.j.cena.t; for (const d of this.l) { d.o.g.position.set(d.x, d.y, d.z); d.o.s.position.y = d.vy === null ? 0.08 + Math.sin(t * 2.4) * 0.06 : 0; d.o.s.rotation.y = t; d.o.luz.material.opacity = 0.42 + Math.sin(t * 3) * 0.1; } }

  // ---------- Mochila ----------
  guarda(i, calado = false) {
    const R = this.R; i = paraMao(this.j.heroi.quem, i); if (i.l && !R.lin[i.l]) { R.lin[i.l] = 1; this.j.vigilia.avisa(`Linhagem nova: ${LINHAGENS[i.l].nome}. Já a podes reforjar na mochila.`); } if (R.saco.length >= SACO) { const pior = R.saco.reduce((a, b) => (b.r < a.r || (b.r === a.r && b.nv < a.nv) ? b : a)); if (pior.r > i.r) { this.j.diz('ganho', { texto: `Mochila cheia: +${this.#funde(i)} ferro` }); return; } this.j.diz('ganho', { texto: `Mochila cheia: +${this.desmancha(pior.id)} ferro` }); }
    R.saco.push(i); this.j.diz('item', { item: i, melhor: melhor(this.j.heroi.quem, R, this.j.p.melhorias, i), calado });
  }
  #funde(i) { const f = RARIDADES[i.r].ferro + i.m; this.j.p.ermo.ferro += f; return f; }
  desmancha(id) { const R = this.R, k = R.saco.findIndex((i) => i.id === id); if (k < 0) return 0; const [i] = R.saco.splice(k, 1); this.j.diz('desmancha', {}); return this.#funde(i); }
  equipa(id) { const R = this.R, k = R.saco.findIndex((i) => i.id === id); if (k < 0) return; const [i] = R.saco.splice(k, 1), s = casaDe(R, i), velho = R.eq[s]; if (velho) R.saco.splice(k, 0, velho); R.eq[s] = i; this.j.heroi.recalcula(); this.j.diz('equipa', { item: i }); }
  despe(s) { const R = this.R; if (s === 'arma' || (s === 'seg' && !R.eq.seg?.g) || !R.eq[s] || R.saco.length >= SACO) return; R.saco.push(R.eq[s]); R.eq[s] = null; this.j.heroi.recalcula(); this.j.diz('equipa', {}); }
  /** Veste de uma vez o melhor que há na mochila. */
  melhorConjunto() { const R = this.R, h = this.j.heroi; let n = 0; for (let v = 0; v < 8; v++) { const i = R.saco.filter((x) => melhor(h.quem, R, this.j.p.melhorias, x)).sort((a, b) => b.r - a.r || b.nv - a.nv)[0]; if (!i) break; this.equipa(i.id); n++; } return n; }
  /** Peças comuns e raras que já não servem para nada. */
  get inferiores() { const h = this.j.heroi; return this.R.saco.filter((i) => i.r < 2 && !melhor(h.quem, this.R, this.j.p.melhorias, i)); }
  desmanchaInferiores() { let n = 0; for (const i of this.inferiores) n += this.desmancha(i.id); return n; }
  custoReforco(i) { return 2 + i.m * 2 + i.r; }
  reforca(s) { const i = this.R.eq[s], E = this.j.p.ermo; if (!i || i.m >= REFORCO || E.ferro < this.custoReforco(i)) return false; E.ferro -= this.custoReforco(i); i.m++; this.j.heroi.recalcula(); this.j.diz('forja', { p: this.j.heroi.p }); return true; }
  forja() { const E = this.j.p.ermo; if (E.ferro < N.ermo.forja) return null; E.ferro -= N.ermo.forja; const i = gera(this.R, this.perigo(null) + 1, { min: 1, s: Math.random() < 0.6 ? 'arma' : 'peito', sorte: 0.3 }); this.guarda(i); this.j.diz('forja', { p: this.j.heroi.p }); return i; }

  // ---------- Níveis ----------
  xp(n) {
    const R = this.R, h = this.j.heroi; if (!R || !n) return; n = Math.round(n * N.dificuldades[this.j.p.dif ?? 1].xp); R.xp += n; let subiu = false; while (R.xp >= falta(R.nivel)) { R.xp -= falta(R.nivel); R.nivel++; R.pontos++; R.lume++; subiu = true; } this.j.diz('xp', { n }); if (!subiu) return; h.recalcula(); if (h.hp > 0) h.hp = Math.min(h.max, h.hp + h.max * 0.5); this.j.diz('nivel', { n: R.nivel, p: h.p });
  }
  gasta(k) { const R = this.R; if (R.pontos <= 0 || !(k in { forca: 1, vigor: 1, folego: 1, destreza: 1, fe: 1 })) return; R.pontos--; R[k]++; this.j.heroi.recalcula(); this.j.diz('equipa', {}); }

  // ---------- Encomendas ----------
  medida(k) { const P = this.j.p, E = P.ermo; return k === 'vistos' || k === 'acesos' || k === 'salvos' ? Object.keys(E[k]).length : P.rpg.conta[k] ?? 0; }
  progresso(id) { const e = ENCOMENDAS[id]; return Math.min(e.n, this.medida(e.conta) - (this.R.enc[id] ?? 0)); }
  aceita(id) { const c = ENCOMENDAS[id].conta; this.R.enc[id] = ['vistos', 'acesos', 'salvos', 'limpou'].includes(c) ? 0 : this.medida(c); this.j.diz('encomenda', { id }); this.revê(); }
  conta(k, n = 1) { const R = this.R; if (!R) return; R.conta[k] = (R.conta[k] ?? 0) + n; this.revê(); }
  revê() { const R = this.R; for (const id in R.enc) if (!R.feitas[id] && this.progresso(id) >= ENCOMENDAS[id].n) { const e = ENCOMENDAS[id]; delete R.enc[id]; R.feitas[id] = 1; this.j.vigilia.avisa(`Encomenda cumprida: ${e.t}.`); this.j.diz('cumprida', { id }); this.j.ermo.ganha(e.ganha); this.guarda(gera(R, this.perigo(null) + 1, { ...e.item, sorte: 0.3 })); this.xp(e.xp); } }
}
export { atributos, rpgNovo };
