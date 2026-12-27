// quest-acasos.js — o que acontece sem aviso no mundo: estrelas que caem, fendas, invasores, fogos-fátuos e ecos; e as folhas do Livro Afogado.
import * as T from 'three';
import { escolhe, longe, mistura, prende, sorte } from './core.js';
import { CAVE, alt, regiao, naCave } from './core-mapa.js';
import { TODOS } from './core-longe.js';
import { RONDA_LONGE } from './quest-longe.js';
import { Figura, GENTE } from './entities.js';
import { FUNDOS } from './world-fundos.js';
import { CADERNOS, ECOS, FOLHAS, INVASORES } from './quest-livro.js';
import { gera, XP } from './quest-itens.js';

export const acasosNovos = () => ({ folhas: 0, ecos: {}, feitos: {}, prox: 45, inv: 0, premio: 0 });
/** O que se lê na bússola, e o peso de cada um no sorteio. */
const TIPO = { estrela: ['Estrela caída', 1], fenda: ['Fenda aberta', 1.1], invasor: ['Alguém à tua procura', 0.8], fatuo: ['Fogo-fátuo', 1], eco: ['Um eco', 1.3] };
const LUZ = [0.5, 1.5, 1.9], ROSA = [1.7, 0.5, 1.9], ASTRO = [1.5, 1.9, 3.2], FALA = 3.7;
const GIRO = { vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t,k;void main(){float r=length(u),a=atan(u.y,u.x);float b=1.-smoothstep(.55,1.,r+.09*sin(a*7.+t*3.)+.05*sin(a*13.-t*5.));if(b<.01)discard;float e=sin(a*3.+log(r+.05)*7.+t*2.6)*.5+.5,o=smoothstep(.42,.86,r);vec3 c=mix(vec3(.02,.0,.05),vec3(.42,.1,.62),e*o*.9)+vec3(1.9,.7,2.3)*pow(o,3.)*(.5+.5*e);gl_FragColor=vec4(c,b*k);\n#include <colorspace_fragment>\n}` };

export class Acasos {
  constructor(jogo) {
    this.j = jogo; this.e = null; this.t = 0; this.fala = null; const C = jogo.cena, grupo = () => { const g = new T.Group(); g.visible = false; C.s.add(g); return g; };
    this.uF = { t: C.u.t, k: { value: 0 } }; this.fenda = new T.Mesh(new T.PlaneGeometry(2.5, 3.7), new T.ShaderMaterial({ ...GIRO, uniforms: this.uF, transparent: true, depthWrite: false, side: T.DoubleSide })); this.fenda.visible = false; C.s.add(this.fenda);
    this.astro = grupo(); const pedra = new T.MeshLambertMaterial({ color: 0x16171c }), lume = new T.MeshBasicMaterial({ color: new T.Color(1.3, 1.9, 3.2) }); this.astro.add(new T.Mesh(new T.IcosahedronGeometry(0.62, 0).scale(1, 0.8, 1.2).translate(0, 0.28, 0), pedra), new T.Mesh(new T.OctahedronGeometry(0.34).scale(0.7, 1.7, 0.7).rotateZ(0.4).translate(0.24, 0.72, 0.1), lume), new T.Mesh(new T.OctahedronGeometry(0.22).scale(0.7, 1.8, 0.7).rotateZ(-0.6).translate(-0.34, 0.55, 0.2), lume));
    for (let i = 0; i < 11; i++) { const a = i * 0.571, m = new T.Mesh(new T.IcosahedronGeometry(0.26 + (i % 3) * 0.12, 0), pedra); m.position.set(Math.cos(a) * 1.7, 0.02, Math.sin(a) * 1.7); m.rotation.set(i, i * 2, 0); this.astro.add(m); } this.figs = {};
  }
  get A() { return this.j.p.acasos; }
  get livres() { const j = this.j, P = j.p; return P.fase === 'dia' && !j.dentro && !j.filme?.corre && j.heroi.hp > 0 && j.heroi.p.x < CAVE.x && !j.vigilia.desmaio; }

  // ---------- O livro ----------
  /** Mais uma folha. A cada seis, um ponto; no fim, a relíquia. */
  pagina(auto = false) {
    const A = this.A, j = this.j; if (A.folhas >= FOLHAS.length) return false; const n = A.folhas++, cad = (n / 6) | 0; j.saque.xp(XP.arca * 2); j.diz('folha', { n: n + 1, de: FOLHAS.length, cad: CADERNOS[cad], texto: FOLHAS[n] });
    if (A.folhas % 6 === 0) { j.p.rpg.pontos++; j.vigilia.avisa(`O caderno "${CADERNOS[cad]}" está completo. Ganhaste um ponto de nível.`); } if (A.folhas === FOLHAS.length && !A.premio) { A.premio = 1; const i = gera(j.p.rpg, j.p.rpg.nivel + 4, { min: 3, sorte: 1 }); j.saque.guarda(i); j.vigilia.avisa(`O livro está inteiro. Entre as folhas estava: ${i.n}.`); } void auto; return true;
  }
  texto(n) { return FOLHAS[n]; }

  // ---------- Sorteio ----------
  /** Um sítio plano à frente de quem joga, fora de estradas de senhores e na mesma terra. */
  #sitio(d0, d1, de = this.j.heroi.p, abre = 1.1) {
    const h = this.j.heroi, r = regiao(h.p.x, h.p.z), sol = this.j.cena.sol; for (let i = 0; i < 40; i++) { const a = h.rumo + sorte(-abre, abre) * (1 + i / 20), d = sorte(d0, d1), q = { x: de.x + Math.sin(a) * d, z: de.z + Math.cos(a) * d, raio: 1.4 }; q.y = alt(q.x, q.z); if (q.y < 0.12 || naCave(q.x) || regiao(q.x, q.z) !== r || Math.hypot(q.x, q.z) < 105) continue; if ([[2, 0], [-2, 0], [0, 2], [0, -2]].some(([x, z]) => Math.abs(alt(q.x + x, q.z + z) - q.y) > 1.3)) continue; if (TODOS.some((l) => Math.hypot(l.x - q.x, l.z - q.z) < l.r * 0.8)) continue; const { x, z } = q; sol.afasta(q); if (Math.hypot(q.x - x, q.z - z) > 0.05) continue; return { x, y: q.y, z, reg: r }; } return null;
  }
  /** `k` serve aos testes e ao ensaio. */
  comeca(k = null) {
    const A = this.A, j = this.j, reg = regiao(j.heroi.p.x, j.heroi.p.z); if (!k) { const l = Object.entries(TIPO).filter(([n]) => n !== this.ultimo && !(n === 'eco' && A.ecos[ECOS[reg] ? reg : 'ermo']) && !(n === 'invasor' && (j.p.rpg.nivel < 3 || A.inv > 0))); let s = Math.random() * l.reduce((a, [, v]) => a + v[1], 0); for (const [n, v] of l) if ((s -= v[1]) <= 0) { k = n; break; } }
    const p = this.#sitio(k === 'fatuo' ? 14 : k === 'invasor' ? 16 : 24, k === 'fatuo' ? 20 : k === 'invasor' ? 22 : 40); if (!p) return false; this.ultimo = k; const e = (this.e = { k, p, t: 0, st: 0, b: [], longe: 0, reg }); if (A.inv > 0) A.inv--;
    if (k === 'estrela') { e.queda = 2.3; const a = sorte(0, 6.28); e.de = { x: p.x + Math.cos(a) * 46, y: p.y + 74, z: p.z + Math.sin(a) * 46 }; j.diz('astroVem', { p }); } else if (k === 'fenda') { e.vaga = 0; e.esp = 1.6; this.fenda.position.set(p.x, p.y + 1.95, p.z); j.diz('fendaAbre', { p }); j.vigilia.avisa('O ar rasgou-se aqui perto. Alguma coisa quer passar.', true); }
    else if (k === 'invasor') { j.diz('invasorVem', { p }); j.vigilia.avisa('Alguém de outro ano entrou neste para te encontrar.', true); } else if (k === 'fatuo') { e.salto = 0; e.x = p.x; e.y = p.y + 1.3; e.z = p.z; j.diz('fatuo', { p, n: 0 }); j.vigilia.avisa('Um lume pequeno espera por ti. Segue-o antes que se apague.'); e.resta = 26; }
    else { e.eco = ECOS[reg] ? reg : 'ermo'; j.diz('ecoVem', { p }); } return true;
  }
  /** Uma besta deste acaso. */
  #nasce(t, p, o = {}) { const j = this.j, a = sorte(0, 6.28), d = o.perto ?? sorte(1.2, 2.6), b = j.bestas.nasce(t, p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, o.sobe ?? false, { id: 'acaso', x: p.x, z: p.z, r: 5, nv: this.nv + (o.mais ?? 0), elite: o.elite ?? null }); if (b) { b.zanga = 40; this.e.b.push(b); } return b; }
  get nv() { const P = this.j.p; return 1 + (P.rpg.nivel - 1) * 0.4 + P.noite * 0.25; }
  get #vivas() { return this.e.b.some((b) => b.hp > 0); }
  #gente(reg) { return FUNDOS[reg]?.gente ?? RONDA_LONGE[reg] ?? ['afogado', 'enforcado', 'rastejo', 'lobo']; }
  #fim(ok, texto) { const j = this.j, e = this.e; if (!e) return; if (ok) { this.A.feitos[e.k] = (this.A.feitos[e.k] ?? 0) + 1; j.saque.xp(XP.evento * (1.4 + j.p.noite * 0.3)); j.saque.conta('evento'); j.diz('acasoFim', { k: e.k, p: e.p }); } if (texto) j.vigilia.avisa(texto, !ok); this.#arruma(); this.A.prox = sorte(80, 165); }
  #arruma() { const e = this.e; if (e) { const B = this.j.bestas; for (let i = B.l.length - 1; i >= 0; i--) if (e.b.includes(B.l[i])) B.tira(i); if (e.b.includes(this.j.ermo?.chefe)) this.j.ermo.chefe = null; } this.e = null; this.fala = null; this.fenda.visible = this.astro.visible = false; this.uF.k.value = 0; for (const k in this.figs) for (const f of this.figs[k]) f.no.visible = false; }
  limpa() { this.#arruma(); }

  // ---------- Em jogo ----------
  passo(dt) {
    const A = this.A, j = this.j, h = j.heroi; if (!A) return; if (!this.livres) { if (this.e) this.#arruma(); return; } const e = this.e;
    if (!e) { const luta = j.bestas.vivas.some((b) => b.alvo === 'heroi' && longe(b.p, h.p) < 30); if (!luta && !j.ermo.chefe && Math.hypot(h.p.x, h.p.z) > 125 && (A.prox -= dt) <= 0) { if (!this.comeca()) A.prox = 6; } return; }
    e.t += dt; const d = longe(e.p, h.p); if (d > 95 && e.k !== 'fatuo') { if ((e.longe += dt) > 5) return this.#fim(false); } else e.longe = 0; this[`_${e.k}`](e, dt, d, h, j);
  }
  _estrela(e, dt, d, h, j) {
    if (e.st === 0) { if (e.t >= e.queda) { e.st = 1; this.astro.visible = true; this.astro.position.set(e.p.x, e.p.y - 0.08, e.p.z); this.astro.rotation.y = e.t * 7; j.diz('astroCai', { p: e.p }); if (d < 5) h.sofre(24, e.p, 11, { chao: true, efe: 'fogo' }); for (const b of j.bestas.vivas) if (longe(b.p, e.p) < 5) j.bestas.fere(b, 8, e.p, 9, 'fogo'); j.vigilia.avisa('Caiu uma estrela. O metal dela serve à forja.'); } return; }
    if (e.st === 1 && d < 15) { e.st = 2; const g = mistura(this.#gente(e.reg)); for (let i = 0; i < 3; i++) this.#nasce(g[i % g.length], e.p, { sobe: true, perto: 4 }); this.#nasce(g[0], e.p, { sobe: true, perto: 4, elite: { nome: 'Veio pela Luz' } }); }
  }
  _fenda(e, dt, d, h, j) {
    this.uF.k.value = Math.min(1, e.t * 0.9); if (e.st === 1) { e.fecha -= dt; this.uF.k.value = Math.max(0, e.fecha); if (e.fecha <= 0) this.#fim(true, 'A fenda fechou-se.'); return; } if (d > 34) return; if (this.#vivas) return; if ((e.esp -= dt) > 0) return;
    if (e.vaga >= 3) { e.st = 1; e.fecha = 1; j.diz('fendaFecha', { p: e.p }); j.duelo.f += 1.5; j.ermo.ganha({ ouro: 26 + j.p.noite * 6 }); j.saque.runa(escolhe(['fogo', 'gelo', 'veneno', 'sangue'])); j.saque.larga({ x: e.p.x, y: e.p.y + 1, z: e.p.z }, gera(j.p.rpg, this.nv + 1, { min: 2, sorte: h.a.sorte + 0.3 })); if (Math.random() < 0.6) this.pagina(); return; }
    e.vaga++; e.esp = 1.2; const g = mistura([...this.#gente(e.reg), 'vulto', 'gelado']); j.diz('fendaCospe', { p: e.p, n: e.vaga }); for (let i = 0; i < 1 + e.vaga; i++) this.#nasce(g[i % g.length], e.p, { perto: 1.4, mais: e.vaga * 0.3, elite: e.vaga === 3 && !i ? { nome: 'O Primeiro a Passar' } : null }); if (e.vaga > 1) j.vigilia.avisa(e.vaga === 3 ? 'É a última vaga.' : 'Vêm mais.', true);
  }
  _invasor(e, dt, d, h, j) {
    if (e.st === 0 && e.t > 2.6) { e.st = 1; const nome = escolhe(INVASORES), b = this.#nasce('cavaleiro', e.p, { perto: 0.01, elite: { nome } }); if (!b) return this.#fim(false); b.c.nome = nome; b.c.poderes = ['cortes', 'investe', 'sombra']; b.c.hp = (38 + this.nv * 13) * [0.75, 1, 1.3][j.p.dif ?? 1]; b.hp = b.c.hp; b.pod = 2.5; b.zanga = 90; b.f.mat.color.setRGB(0.55, 0.8, 1.15); b.f.estado?.(0.14, 0, 0.35, 0); b.rumo = Math.atan2(h.p.x - b.p.x, h.p.z - b.p.z); e.alvo = b; j.ermo.chefe = b; j.diz('chefeSurge', { b }); return; }
    if (e.st === 1) { const b = e.alvo; if (b.hp > 0) { e.p.x = b.casa.x = b.p.x; e.p.z = b.casa.z = b.p.z; b.zanga = 30; if (Math.random() < dt * 9) j.cena.efe.solta(b.p.x, b.p.y + sorte(0.3, 1.8), b.p.z, 1, LUZ, { f: 0.4, tam: 0.09, sobe: 1, g: -0.3, vida: 0.9 }); return; } e.st = 2; e.fecha = 1.6; this.A.inv = 3; j.diz('senhorCaiu', { p: b.p }); j.duelo.f = 3; j.ermo.chefe = null; j.ermo.ganha({ ouro: 40 + j.p.noite * 10 }); j.saque.larga({ x: b.p.x, y: b.p.y + 0.6, z: b.p.z }, gera(j.p.rpg, this.nv + 2, { min: 3, sorte: h.a.sorte + 0.4 })); this.pagina(); return; } if (e.st === 2 && (e.fecha -= dt) <= 0) this.#fim(true, 'Voltou para o ano dele.');
  }
  _fatuo(e, dt, d, h, j) {
    const q = Math.hypot(h.p.x - e.x, h.p.z - e.z); e.ox = e.x; if (e.vai) { e.vai.t += dt / e.vai.dur; const k = Math.min(1, e.vai.t), s = k * k * (3 - 2 * k); e.x = e.vai.a.x + (e.vai.b.x - e.vai.a.x) * s; e.z = e.vai.a.z + (e.vai.b.z - e.vai.a.z) * s; e.y = alt(e.x, e.z) + 1.3 + Math.sin(k * 3.14) * 2.4; e.p.x = e.x; e.p.z = e.z; e.p.y = alt(e.x, e.z); if (k >= 1) { e.vai = null; e.resta = 15; } }
    else { e.y = alt(e.x, e.z) + 1.3 + Math.sin(e.t * 2.2) * 0.22; if ((e.resta -= dt) <= 0) return this.#fim(false, 'O lume apagou-se sem ti.'); if (q < 3.6) { if (++e.salto > 3) { j.diz('fatuoFim', { p: e.p }); j.ermo.ganha({ ouro: Math.round(sorte(20, 36) * (1 + j.p.noite * 0.25)), ervas: 2 }); j.saque.larga({ x: e.x, y: e.p.y + 0.8, z: e.z }, gera(j.p.rpg, this.nv, { min: 1, sorte: h.a.sorte + 0.4 })); this.pagina(); return this.#fim(true, 'O lume desceu à terra e mostrou o que lá estava.'); } const n = this.#sitio(22, 32, { x: e.x, z: e.z }, 0.9); if (!n) { e.salto = 3; return; } e.vai = { a: { x: e.x, z: e.z }, b: n, t: 0, dur: 1.7 }; j.diz('fatuo', { p: e.p, n: e.salto }); } }
  }
  _eco(e, dt, d, h, j) {
    if (e.st === 0) { if (e.t > 200) this.#fim(false); return; } const f = this.fala, E = ECOS[e.eco]; if (!f) return; if (d > 26) { this.fala = null; return this.#fim(false, 'O eco perdeu-se.'); } f.t += dt; const i = Math.floor(f.t / FALA); if (i !== f.i && i < E.l.length) { f.i = i; const [q, x] = E.l[i]; j.diz('legenda', { nome: E.q[q], texto: x, dur: FALA - 0.2 }); j.diz('ecoFala', { p: e.p, q }); } if (i >= E.l.length) { this.A.ecos[e.eco] = 1; this.fala = null; this.pagina(); this.#fim(true, `${E.nome}. O eco calou-se.`); }
  }
  sugere(h, poe, l) {
    const e = this.e, j = this.j; if (!e || !this.livres) return; if (e.k === 'eco' && e.st === 0) poe(e.p, 4.2, 'Escutar o eco', () => { e.st = 1; this.fala = { t: 0, i: -1 }; j.diz('lugar', { nome: ECOS[e.eco].nome, sub: 'Um eco' }); }, true);
    else if (e.k === 'estrela' && e.st > 0) { const ok = e.st === 2 && !this.#vivas; poe(e.p, 3.4, ok ? 'Arrancar o metal do céu' : 'Ainda há bestas à volta', () => { j.diz('astroColhe', { p: e.p }); j.ermo.ganha({ ferro: 4 + (j.p.noite > 3) * 2 }); j.duelo.f += 1; j.saque.larga({ x: e.p.x, y: e.p.y + 0.8, z: e.p.z }, gera(j.p.rpg, this.nv + 1, { min: 2, sorte: h.a.sorte + 0.4 })); if (Math.random() < 0.6) this.pagina(); this.#fim(true, 'O metal ainda canta quando se lhe toca.'); }, ok); }
    void l;
  }
  marcas() { const e = this.e; return !e || (e.k === 'estrela' && !e.st) ? [] : [{ x: e.p.x, z: e.p.z, t: TIPO[e.k][0] }]; }

  anima(dt) {
    const e = this.e, j = this.j, C = j.cena, E = C.efe; if (!e) return; const p = e.p, t = C.t;
    if (e.k === 'estrela') { if (e.st === 0) { const k = prende(e.t / e.queda, 0, 1), q = (a) => ({ x: e.de.x + (p.x - e.de.x) * a, y: e.de.y + (p.y - e.de.y) * a, z: e.de.z + (p.z - e.de.z) * a }), a = q(k), b = q(Math.max(0, k - 0.24)); E.linha('astro', b, a, { cor: [2.6, 3, 4.4], w: 0.55, luz: true }); E.solta(a.x, a.y, a.z, 3, ASTRO, { f: 1.4, tam: 0.6, vida: 0.9, g: 0, sobe: 0 }); E.solta(a.x, a.y, a.z, 2, [0.16, 0.15, 0.18], { f: 1, tam: 1.6, vida: 1.8, g: -0.2, forma: 2, a: 0.5 }); } else if (Math.random() < dt * 14) E.solta(p.x + sorte(-0.5, 0.5), p.y + 0.4, p.z + sorte(-0.5, 0.5), 1, Math.random() < 0.4 ? [0.2, 0.2, 0.24] : ASTRO, { f: 0.3, tam: 0.12, sobe: 1.7, g: -0.3, vida: 1.5 }); }
    else if (e.k === 'fenda') { this.fenda.visible = true; const c = C.cam ?? j.camara.c; this.fenda.rotation.y = Math.atan2(c.position.x - p.x, c.position.z - p.z); this.fenda.scale.setScalar(0.2 + 0.8 * this.uF.k.value); if (Math.random() < dt * 26 * this.uF.k.value) { const a = sorte(0, 6.28), r = sorte(2, 3.4), x = Math.cos(a) * r, z = Math.sin(a) * r; E.solta(p.x + x, p.y + sorte(0.2, 3), p.z + z, 1, ROSA, { f: r * 1.6, tam: 0.08, vida: 0.6, g: 0, sobe: 0, rumo: [-x / r, -z / r], forma: 1 }); } }
    else if (e.k === 'invasor' && e.st === 0) { for (let i = 0; i < 2; i++) { const a = sorte(0, 6.28); E.solta(p.x + Math.cos(a) * 1.3, p.y + 0.05, p.z + Math.sin(a) * 1.3, 1, LUZ, { f: 0.1, tam: 0.1, sobe: 4, g: -0.6, vida: 0.9 }); } }
    else if (e.k === 'fatuo') { E.solta(e.x, e.y, e.z, 1, [0.7, 2.6, 2], { f: 0.12, tam: 0.42, vida: 0.3, g: 0, sobe: 0 }); if (Math.random() < dt * (e.vai ? 60 : 20)) E.solta(e.x, e.y, e.z, 1, LUZ, { f: 0.4, tam: 0.09, sobe: -0.4, g: 0.6, vida: 1.2 }); }
    else if (e.k === 'eco') this.#fantasmas(e, dt, t);
  }
  #fantasmas(e, dt, t) {
    const j = this.j, D = ECOS[e.eco], p = e.p, E = j.cena.efe, F = (this.figs[e.eco] ??= D.f.map((n) => { const f = new Figura({ ...GENTE[n](), sombra: false }); f.mat.transparent = true; f.mat.opacity = 0.62; f.mat.color.setRGB(0.42, 0.72, 0.9); f.mat.emissive.setRGB(0.05, 0.16, 0.22); j.cena.s.add(f.no); return f; })), quem = this.fala && this.fala.i >= 0 ? D.l[Math.min(this.fala.i, D.l.length - 1)][0] : -1, k = this.fala ? (this.fala.t % FALA) / FALA : 0;
    F.forEach((f, i) => { f.no.visible = true; const s = i ? 1 : -1, x = p.x + s * 0.85, z = p.z; f.anda(dt, 0); if (quem === i && k < 0.8) f.soma({ bD: [-0.55 - Math.sin(t * 3.1) * 0.25, 0, -0.1], aD: [-0.7], cab: [Math.sin(t * 5) * 0.06, 0, 0] }); else f.soma({ cab: [0.12, 0, 0] }); f.anima(dt, { x, y: alt(x, z), z }, s > 0 ? -Math.PI / 2 : Math.PI / 2); f.mat.opacity = 0.5 + 0.14 * Math.sin(t * 2 + i); });
    if (Math.random() < dt * 9) E.solta(p.x + sorte(-1.4, 1.4), p.y + sorte(0, 1.4), p.z + sorte(-0.6, 0.6), 1, LUZ, { f: 0.1, tam: 0.07, sobe: 0.7, g: -0.2, vida: 1.6 }); if (e.st === 0) E.linha('eco', { x: p.x, y: p.y + 2, z: p.z }, { x: p.x, y: p.y + 16, z: p.z }, { cor: [0.12, 0.42, 0.55], w: 0.5, luz: true });
  }
}
