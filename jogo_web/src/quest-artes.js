// quest-artes.js — as dez artes das terras de fora: cada uma presa a um guardião, altar, relíquia ou ciclo, com recarga própria e ressonância na terra de origem.
import * as T from 'three';
import { escolhe, longe, prende, sorte } from './core.js';
import { LUGAR, REGIOES, regiao } from './core-mapa.js';
import { LONGES } from './core-longe.js';
import { RONDA_LONGE, PERIGO_LONGE } from './quest-longe.js';
import { DONS, juntaCor } from './quest-dons.js';
import { RUIDO } from './world-oficina.js';
import { XP } from './quest-itens.js';
import { CANTOS, PECAS_CANTO, PedrasCantoras, canta } from './quest-cantos.js';
import { APICES, ORDEM_APICES, PECAS_APICE, apice } from './quest-apices.js';

const PECAS = { ...PECAS_CANTO, ...PECAS_APICE };

export const artesNovas = () => ({ sabe: {}, prog: {}, avisado: {}, canto: [] });
const VAZIO = [1.1, 0.35, 2.2], OLHO = [2.4, 0.25, 0.18], PRUMO = [0.7, 1.3, 2.4], FERRO = [1.7, 1.75, 2.1], OSSO = [1.7, 1.35, 0.8], OURO = [2.2, 1.6, 0.55], VINHO = [0.5, 1.9, 1.35], AGUA = [0.5, 1.3, 1.9], NEVE = [1.1, 1.6, 2.1], VENTO = [1.5, 1.7, 1.9];
/** `espera` é a recarga em segundos; `montado` diz se também sai em cima do cavalo; `via` é o gatilho que a solta. */
export const ARTES = {
  singular: { nome: 'Singularidade', curto: 'Vazio', reg: 'sorvedouro', cor: 0x9a5cff, luz: VAZIO, espera: 28, dur: 0.7, quando: 0.45, pose: 'conjura', via: 'guarda', diz: 'Um núcleo negro puxa as bestas para o meio, trava os senhores e rebenta ao fechar.' },
  olhar: { nome: 'Olhar do Firmamento', curto: 'Olhar', reg: 'olhos', cor: 0xff4a36, luz: OLHO, espera: 16, dur: 0.6, quando: 0.45, pose: 'conjura', via: 'altar', montado: true, diz: 'O céu abre um olho: mostra o que se esconde, abre o mapa em redor e marca as bestas, que sofrem mais.' },
  gravidade: { nome: 'Gravidade Invertida', curto: 'Prumo', reg: 'prumo', cor: 0x74a8ff, luz: PRUMO, espera: 20, dur: 0.6, quando: 0.45, pose: 'habil', via: 'altar', diz: 'Um círculo sem peso: as bestas leves ficam suspensas e os tiros quase param.' },
  sentenca: { nome: 'Sentença da Lâmina Cravada', curto: 'Sentença', reg: 'laminas', cor: 0xd8def0, luz: FERRO, espera: 20, dur: 0.6, quando: 0.45, pose: 'conjura', via: 'reliquia', diz: 'Uma lâmina de gigante crava-se no chão, corta investidas e solta um pulso quando se parte.' },
  leviata: { nome: 'Fúria do Leviatã', curto: 'Leviatã', reg: 'ossario', cor: 0xe8c890, luz: OSSO, espera: 14, dur: 0.65, quando: 0.45, pose: 'habil', via: 'guarda', diz: 'Uma onda de osso corre pelo chão, derruba quem apanha e deixa costelas que servem de abrigo.' },
  elo: { nome: 'Juramento da Ponte', curto: 'Ponte', reg: 'pontes', cor: 0xffd070, luz: OURO, espera: 15, dur: 0.6, quando: 0.45, pose: 'conjura', via: 'guarda', diz: 'Liga-te a um companheiro, ou a um marco à tua frente: sofrem menos dano e quem cruzar o elo é castigado.' },
  calice: { nome: 'Cálice da Fonte', curto: 'Cálice', reg: 'fontes', cor: 0x54e0b0, luz: VINHO, espera: 28, dur: 0.6, quando: 0.45, pose: 'habil', via: 'reliquia', diz: 'Uma poça que lava males, devolve fôlego e vida, e prende os pés às bestas.' },
  aegis: { nome: 'Aegis da Cachoeira', curto: 'Aegis', reg: 'cascatas', cor: 0x6cc8ff, luz: AGUA, espera: 15, dur: 0.6, quando: 0.45, pose: 'habil', via: 'altar', montado: true, diz: 'Uma cortina de água engole tiros, apaga fogo e levanta o companheiro caído atrás dela.' },
  inverno: { nome: 'Muralha de Inverno', curto: 'Inverno', reg: 'geada', cor: 0xc8ecff, luz: NEVE, espera: 16, dur: 0.6, quando: 0.45, pose: 'habil', via: 'ciclo', diz: 'Três parapeitos de pedra gelada seguram bestas e tiros e abrandam quem se chega.' },
  galope: { nome: 'Salto do Arquipélago', icone: 'arquipelago', curto: 'Arquip.', reg: 'ilhas', cor: 0xe6f2ff, luz: VENTO, espera: 7, dur: 0.45, quando: 0.06, pose: 'salto', via: 'reliquia', montado: true, diz: 'Um impulso no ar, sem dano de queda. A cavalo é o Galope Fantasma: atravessas e derrubas as bestas leves.' },
};
Object.assign(ARTES, CANTOS, APICES);
for (const k in ARTES) { ARTES[k].arte = true; ARTES[k].custo = 0; DONS[k] = ARTES[k]; }
export const ORDEM_ARTES = Object.keys(ARTES);
const CASA = Object.fromEntries(LONGES.filter((l) => l.poder).map((l) => [l.poder, l.id]));
/** Relíquias: três pedaços para cada arte, cada um pousado num lugar. */
export const RELIQUIAS = [['sentenca', 'espadas', 0], ['sentenca', 'trespassada', 0], ['sentenca', 'montante', 0], ['calice', 'vertedora', 0], ['calice', 'ninfeu', 0], ['calice', 'ninfeu', 1], ['galope', 'suspensas', 0], ['galope', 'suspensas', 1], ['galope', 'cais', 0]].map(([arte, id, n], i) => ({ i, arte, id, n }));
const PECA = { sentenca: 'Estilhaço de lâmina', calice: 'Taça da fonte', galope: 'Pena do arquipélago' };
const CICLO = LONGES.filter((l) => l.bioma === 'geada').map((l) => l.id);
const VX = 'varying vec2 v;varying vec3 w;varying float b;void main(){v=uv;w=position;vec4 p=modelViewMatrix*vec4(position,1.);b=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}', FIM = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** Reserva dos efeitos grandes: um punhado de peças de cada espécie, feitas uma vez e passadas de mão em mão. Quando faltam, a mais velha muda de dono. */
class Reserva {
  constructor(cena) { this.c = cena; this.g = {}; this.feitas = 0; }
  static MAX = { nucleo: 2, lamina: 2, olho: 1, osso: 2 };
  #brilho(geo, frag, add = true, lado = T.DoubleSide) { const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { t: this.c.u.t, k: { value: 1 }, q: { value: 0 }, c: { value: new T.Vector3(1, 1, 1) } }, vertexShader: VX, fragmentShader: `varying vec2 v;varying vec3 w;varying float b;uniform float t,k,q;uniform vec3 c;${RUIDO}void main(){${frag}${FIM}}`, transparent: true, depthWrite: false, side: lado, blending: add ? T.AdditiveBlending : T.NormalBlending })); m.renderOrder = 7; return m; }
  #pedra(l, cor, emite, n, rude = 0.05) { const g = juntaCor(l), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = (Math.sin(x * 9.1 + y * 5.3 + z * 7.7) + Math.sin(x * 3.3 - y * 11.7 + z * 2.1) * 0.7) * rude; P.setXYZ(i, x + s * 0.8, y + s * 0.6, z - s); const C = g.attributes.color, e = 0.82 + 0.36 * Math.abs(Math.sin(x * 5.1 + y * 7.9)); C.setXYZ(i, C.getX(i) * e, C.getY(i) * e, C.getZ(i) * e); } g.computeVertexNormals(); const m = new T.MeshLambertMaterial({ vertexColors: true, color: cor, emissive: emite }), q = n ? new T.InstancedMesh(g, m, n) : new T.Mesh(g, m); q.castShadow = true; q.receiveShadow = true; return q; }
  #faz(k) {
    if (PECAS[k]) return PECAS[k][1](this.c);
    if (k === 'nucleo') return this.#brilho(new T.SphereGeometry(1, 28, 18), 'float e=pow(1.-b,2.2);gl_FragColor=vec4(vec3(.004,.0,.012)+vec3(1.5,.5,2.8)*e*e*1.6,k*smoothstep(0.,.05,k));', false, T.FrontSide);
    if (k === 'olho') return semFundo(this.#brilho(new T.PlaneGeometry(30, 14), 'vec2 p=(v*2.-1.)*vec2(2.1,1.);float ab=q*(1.-p.x*p.x*.23);float l=smoothstep(.05,.0,abs(abs(p.y)-ab*.8)),d=step(abs(p.y),ab*.8);float r=length(p),a=atan(p.y,p.x);float ir=smoothstep(.62,.56,r)*smoothstep(.12,.3,r)*(.5+.7*rd(vec2(a*9.,r*5.-t*.7)));float pu=smoothstep(.16,.13,length(p*vec2(2.6,.75)));vec3 h=vec3(2.6,.35,.16)*ir+vec3(2.8,1.,.5)*smoothstep(.05,.0,abs(r-.58));h=mix(h,vec3(0.),pu)+vec3(.5,.05,.04)*d*.35*exp(-r*1.1);gl_FragColor=vec4((h*d+vec3(2.2,.5,.3)*l*step(abs(p.x),2.08))*k*smoothstep(2.1,1.5,abs(p.x)),1.);'));
    if (k === 'lamina') { const ac = [0.5, 0.53, 0.58], es = [0.2, 0.19, 0.18], ou = [0.42, 0.33, 0.16]; const m = this.#pedra([[new T.CylinderGeometry(0.62, 0.42, 4.2, 4, 1).scale(1, 1, 0.24).translate(0, 2.3, 0), ac], [new T.CylinderGeometry(0.42, 0.02, 1.3, 4, 1).scale(1, 1, 0.24).translate(0, -0.45, 0), ac], [new T.BoxGeometry(0.16, 3.7, 0.36).translate(0, 2.4, 0), es], [new T.BoxGeometry(2.5, 0.32, 0.46).translate(0, 4.55, 0), ou], [new T.CylinderGeometry(0.15, 0.17, 1.5, 7).translate(0, 5.4, 0), es], [new T.OctahedronGeometry(0.34).translate(0, 6.3, 0), ou]], 0xffffff, 0x10131c); return m; }
    const o = [0.72, 0.64, 0.5], r = [0.3, 0.27, 0.23]; return this.#pedra([[new T.TorusGeometry(1.5, 0.2, 6, 12, 2).scale(1, 1.25, 1).translate(-1.2, -0.1, 0), o], [new T.ConeGeometry(0.21, 0.7, 6).rotateZ(1.1).translate(-1.95, 1.62, 0), o], [new T.IcosahedronGeometry(0.62, 0).scale(1.2, 0.8, 1), r], [new T.IcosahedronGeometry(0.4, 0).translate(-0.6, 0.1, 0.5), r]], 0xffffff, 0x0c0906, 14);
  }
  /** Uma peça livre da espécie `k`. */
  pega(k, dono) { const l = (this.g[k] ??= []); let q = l.find((x) => !x.dono); if (!q && l.length < (Reserva.MAX[k] ?? PECAS[k][0])) { const m = this.#faz(k); m.frustumCulled = false; m.visible = false; this.c.s.add(m); this.feitas++; l.push((q = { m, dono: null, n: 0 })); } if (!q) { q = l.reduce((a, b) => (a.n < b.n ? a : b)); this.tirou?.(q.dono); } q.dono = dono; q.n = ++this.vez; q.m.visible = true; q.m.scale.setScalar(1); q.m.rotation.set(0, 0, 0); const u = q.m.material.uniforms; if (u) { u.k.value = 0; u.q.value = 0; } return q; }
  vez = 0;
  larga(q, dono) { if (q.dono !== dono) return; q.dono = null; q.m.visible = false; }
}
const semFundo = (m) => { m.material.depthTest = false; return m; };
const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), S3 = new T.Vector3(), P3 = new T.Vector3(), E3 = new T.Euler();

export class Artes {
  constructor(jogo) {
    this.j = jogo; this.l = []; this.volta = {}; this.cheia = {}; this.res = new Reserva(jogo.cena); this.res.tirou = (eu) => { const q = this.l.find((x) => x.eu === eu); if (q) q.dur = 0; }; this.barras = []; this.escudo = 1; this.rito = null; this.leve = 0; this.luzT = 0; this.reg = null; this.brasa = jogo.cena.poeBrasa(0, -90, 0, 0xffffff, 34, 16, () => this.luzT);
    this.pedras = new PedrasCantoras(jogo); const cores = { sentenca: 0xcfd8f0, calice: 0x54e0b0, galope: 0xf2f6ff }, geo = { sentenca: () => new T.OctahedronGeometry(0.3).scale(0.5, 1.9, 0.24), calice: () => new T.LatheGeometry([[0.02, -0.3], [0.2, -0.28], [0.05, -0.18], [0.05, 0], [0.26, 0.14], [0.3, 0.4]].map(([x, y]) => new T.Vector2(x, y)), 12), galope: () => new T.ConeGeometry(0.17, 1, 5).scale(1, 1, 0.16).rotateZ(0.35) }, feito = {};
    this.pecas = RELIQUIAS.map((r) => { const m = new T.Mesh((feito[r.arte] ??= geo[r.arte]()), (feito[r.arte + 'm'] ??= new T.MeshLambertMaterial({ color: cores[r.arte], emissive: cores[r.arte], emissiveIntensity: 0.55, side: T.DoubleSide }))); m.visible = false; jogo.cena.s.add(m); return { ...r, m, p: null }; });
    jogo.cena.sinalDe = (l) => ({ cor: ARTES[l.poder].cor, k: this.S?.sabe[l.poder] ? 0.12 : this.rito?.l === l ? 1.9 : 1 });
  }
  get S() { return this.j.p.artes; }
  /** Na área de ensaio tudo se pode usar; é o contexto que abre, nunca o que fica guardado. */
  sabe(k) { return !!ARTES[k] && (this.j.isTrainingArea || !!this.S?.sabe[k]); }
  get sabidos() { return ORDEM_ARTES.filter((k) => this.sabe(k)); }
  pronta(k) { return !(this.volta[k] > 0); }
  /** Parte da recarga que falta, de 0 a 1. */
  falta(k) { return this.volta[k] > 0 ? this.volta[k] / this.cheia[k] : 0; }
  recarrega() { this.volta = {}; }
  ressoa(k) { return !!this.reg && ARTES[k]?.reg === this.reg; }
  /** A arte que sai a cavalo: a escolhida, se servir, ou o Galope Fantasma. */
  get montada() { const u = this.j.dons.uso; return ARTES[u]?.montado ? u : this.sabe('galope') ? 'galope' : null; }
  aprende(k) { const S = this.S, j = this.j; if (S.sabe[k]) return; S.sabe[k] = 1; j.p.dons.uso = k; const A = ARTES[k]; j.diz('domNovo', { k, nome: A.nome, diz: `${A.diz} Ressoa em ${REGIOES[A.reg]}: mais força e recarga mais curta.`, cor: A.luz }); j.saque.xp(XP.cronica * 0.7); j.saque.conta?.('arte'); }

  // ---------- Gatilhos ----------
  #casaDe(k) { return LUGAR[CASA[k]]; }
  senhor(id) { const l = LUGAR[id]; if (l?.poder && ARTES[l.poder].via === 'guarda') this.aprende(l.poder); this.#ciclo(id); }
  limpou(id) { this.#ciclo(id); }
  acendeu(id) { this.#ciclo(id); }
  /** O ciclo da Geada guarda cada passo cumprido, mesmo que o lugar volte a encher-se no dia seguinte. */
  #ciclo(id) { if (!CICLO.includes(id) || !this.S || this.S.sabe.inverno) return; const E = this.j.p.ermo, G = (this.S.prog.inverno ??= {}); for (const q of CICLO) { if (E.limpos[q]) G[`l${q}`] = 1; if (E.acesos[q]) G[`f${q}`] = 1; } const n = Object.keys(G).length, de = CICLO.length * 2; if (n >= de) this.aprende('inverno'); else this.j.vigilia.avisa(`Ciclo da Geada: ${n} de ${de}.`); }
  tem(r) { return !!this.S?.prog[r.arte]?.[r.i]; }
  #apanha(r) { const S = this.S, G = (S.prog[r.arte] ??= {}); G[r.i] = 1; const n = Object.keys(G).length; r.m.visible = false; this.j.diz('fundoFonte', { p: r.p }); this.j.cena.efe.solta(r.p.x, r.p.y + 1, r.p.z, 26, ARTES[r.arte].luz, { f: 3, tam: 0.1, forma: 1, vida: 0.9, g: 2 }); if (n >= 3) this.aprende(r.arte); else this.j.vigilia.avisa(`${PECA[r.arte]}: ${n} de 3. ${ARTES[r.arte].nome} ainda dorme.`); }
  /** O que falta a cada arte, em palavras. */
  requisito(k) { const A = ARTES[k]; if (A.canto) return `Escuta a Pedra Cantora de ${REGIOES[A.reg]}`; if (A.apice) return `Chega ao nível ${A.nivel}`; const l = this.#casaDe(k), G = Object.keys(this.S?.prog[k] ?? {}).length; return A.via === 'guarda' ? `Vence quem guarda ${l.nome}` : A.via === 'altar' ? `Purifica o altar de ${l.nome}` : A.via === 'reliquia' ? `Junta as relíquias de ${REGIOES[A.reg]}: ${G} de 3` : `Acende e limpa toda a ${REGIOES[A.reg]}: ${G} de ${CICLO.length * 2}`; }
  /** Em que pé está um lugar de fora, para o mapa. */
  estado(l) { if (!l.fora) return null; const k = l.poder ?? RELIQUIAS.find((r) => r.id === l.id)?.arte ?? ORDEM_ARTES.find((q) => ARTES[q].reg === l.bioma); if (!k) return null; return this.S?.sabe[k] ? ['ativa', `Ressonância ativa: ${ARTES[k].nome}.`] : ['falta', `${ARTES[k].nome} pendente. ${this.requisito(k)}.`]; }
  /** Lugares com altar, guardião ou relíquia por resolver. */
  pendentes() { const s = new Set(); for (const k of ORDEM_ARTES) if (!this.S?.sabe[k] && CASA[k]) s.add(CASA[k]); for (const r of RELIQUIAS) if (!this.S?.sabe[r.arte] && !this.tem(r)) s.add(r.id); return [...s]; }
  /** Registo completo de cada LOC_041+: o que é do mapa e o que é da partida, juntos só na leitura. */
  catalogo() { const E = this.j.p.ermo, S = this.S; return LONGES.map((l) => ({ id: l.loc, nome: l.nome, bioma: l.bioma, camada: l.camada, setor_chunk: l.setor, nivel_perigo: PERIGO_LONGE[l.id], coordenadas_3d: [l.x, l.y, l.z], fogueira_id: l.id, tipo_marco: l.tipo, descoberto_bool: !!E?.vistos[l.id], recompensa: l.poder ? ARTES[l.poder].nome : RELIQUIAS.some((r) => r.id === l.id) ? PECA[RELIQUIAS.find((r) => r.id === l.id).arte] : 'arca', poder_vinculado_id: l.poder ?? null, ressonancia_ativa_bool: !!(l.poder && S?.sabe[l.poder]) })); }
  #sitioDe(r) { const l = LUGAR[r.id], sol = this.j.cena.sol, [ax, az] = r.n ? [-l.altar[0], -l.altar[1]] : l.altar, p = { x: l.x + ax, z: l.z + az + (l.poder ? 5 : 0), raio: 1 }; p.y = sol.alt(p.x, p.z); sol.afasta(p); p.y = sol.chao({ ...p, y: p.y + 0.6 }); return p; }
  sugere(h, poe, l) {
    const S = this.S; if (!S || this.j.isTrainingArea) return; const antes = () => { const u = l.at(-1); if (u) u.antes = 1; }; this.pedras.sugere(h, poe);
    for (const r of this.pecas) if (r.m.visible && r.p && longe(r.p, h.p) < 2.6) { const n = l.length; poe(r.p, 2.6, `Guardar: ${PECA[r.arte]}`, () => this.#apanha(r), true); if (l.length > n) antes(); }
    for (const q of LONGES) { const k = q.poder; if (!k || S.sabe[k] || Math.abs(q.x - h.p.x) > 90 || Math.abs(q.z - h.p.z) > 90) continue; const a = this.#altar(q); if (longe(a, h.p) > 5.2) continue; const n = l.length, alt = ARTES[k].via === 'altar'; if (this.rito) continue; poe(a, 5.2, alt ? `Purificar o altar: ${ARTES[k].nome}` : `${this.requisito(k)}.`, () => (alt ? this.#purifica(q, k) : this.j.vigilia.avisa(`${this.requisito(k)}.`)), true); if (l.length > n) antes(); }
  }
  #altar(l) { return { x: l.x + l.altar[0], y: l.y + 1, z: l.z + l.altar[1] }; }
  /** Purificar: aguentar perto do altar enquanto três vagas tentam impedi-lo. */
  #purifica(l, k) { this.rito = { l, k, p: this.#altar(l), t: 0, dur: 30, vaga: 0, b: [], fora: 0 }; this.j.diz('fendaAbre', { p: this.rito.p }); this.j.vigilia.avisa('O altar acordou. Fica por perto e aguenta três vagas.', true); }
  #rito(dt) {
    const r = this.rito, j = this.j, h = j.heroi; if (!r) return; const d = longe(r.p, h.p); if (h.hp <= 0 || j.dentro || (d > 18 ? (r.fora += dt) > 6 : (r.fora = 0))) { this.#larga(); if (h.hp > 0) j.vigilia.avisa('Afastaste-te. O altar voltou a adormecer.', true); return; }
    if (d < 18) r.t = Math.min(r.dur, r.t + dt); if (r.vaga < 3 && r.t >= r.vaga * 9.5 + 1) { r.vaga++; const nv = 1 + (j.p.rpg.nivel - 1) * 0.4 + j.p.noite * 0.25; for (let i = 0; i < 2 + r.vaga; i++) { const a = sorte(0, 6.28), e = sorte(7, 11), b = j.bestas.nasce(escolhe(RONDA_LONGE[r.l.bioma] ?? ['vulto', 'afogado']), r.p.x + Math.cos(a) * e, r.p.z + Math.sin(a) * e, true, { id: 'rito', x: r.p.x, z: r.p.z, r: 10, nv, elite: r.vaga === 3 && i === 0 ? 'fogo' : null }); if (b) { b.zanga = 60; r.b.push(b); } } }
    if (Math.random() < dt * 24) { const a = sorte(0, 6.28); j.cena.efe.solta(r.p.x + Math.cos(a) * 3.4, r.p.y, r.p.z + Math.sin(a) * 3.4, 1, ARTES[r.k].luz, { f: 0.2, tam: 0.1, vida: 1.8, sobe: 3, g: -0.4 }); }
    if (r.t >= r.dur && !r.b.some((b) => b.hp > 0)) { const k = r.k; this.rito = null; j.cena.efe.onda(r.p, 12, ARTES[k].luz, 0.9); this.aprende(k); }
  }
  #larga() { const r = this.rito; if (!r) return; this.rito = null; const B = this.j.bestas; for (let i = B.l.length - 1; i >= 0; i--) if (r.b.includes(B.l[i])) B.tira(i); }

  // ---------- Lançar ----------
  #perto(c, r, dy = 3) { return this.j.bestas.vivas.filter((b) => longe(b.p, c) < r + b.c.raio && Math.abs(b.p.y - c.y) < dy && b.est !== 'sobe'); }
  #alvo(h, r) { const a = h.alvo; if (a?.hp > 0 && longe(a.p, h.p) < r + 4) return a; let q = null, m = 1e9; for (const b of this.j.bestas.vivas) { const d = longe(b.p, h.p); if (d > r || b.est === 'sobe' || Math.abs(b.p.y - h.p.y) > 5) continue; const g = Math.atan2(b.p.x - h.p.x, b.p.z - h.p.z) - h.rumo, n = d + Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) * 5; if (n < m) { m = n; q = b; } } return q; }
  #frente(h, d, r = 11) { const a = this.#alvo(h, r), c = a ? { x: a.p.x, z: a.p.z } : { x: h.p.x + Math.sin(h.rumo) * d, z: h.p.z + Math.cos(h.rumo) * d }; c.y = this.j.cena.sol.chao({ ...c, y: h.p.y + 1.2 }); return c; }
  #brilha(p, c, k = 1.4) { const b = this.brasa; b.x = p.x; b.y = p.y + 2.4; b.z = p.z; b.c = c; this.luzT = Math.max(this.luzT, k); this.j.cena.focoT = 0; }
  /** A luz das Artes, emprestada à cena que as filma. */
  luze(p, c, k) { this.#brilha(p, c, k); }
  /** Abranda uma besta durante um instante; o tempo dela passa por `dons.tempo`. */
  #trava(b, k, s = 0.25) { b.vagK = b.vag > 0 ? Math.min(b.vagK, k) : k; b.vag = Math.max(b.vag ?? 0, s); }
  /** Barreira: empurra bestas e engole tiros. Quem joga, o cavalo e os amigos passam por ela, por isso nunca prende ninguém. */
  #barra(x, z, y, r, h, o = {}) { const q = { x, z, y, r, h, ...o }; this.barras.push(q); return q; }
  #poe(q) { this.l.push({ t: 0, pecas: [], barras: [], ...q }); return this.l.at(-1); }
  solta(h, k = this.j.dons.uso) {
    const A = ARTES[k], j = this.j, K = j.cena.campo; if (!A || !this.pronta(k)) return false; if (j.cenaArte?.abre(h, k, () => this.solta(h, k))) return true; const efe = j.cena.efe, ra = j.cena.rastos, sol = j.cena.sol, B = j.bestas, D = j.duelo, p = h.p, dx = Math.sin(h.rumo), dz = Math.cos(h.rumo), res = this.ressoa(k), R = res ? 1.3 : 1, f = (1 + h.a.dano * 0.55 + (j.p.rpg.nivel - 1) * 0.08) * R; if (!j.livreDeCusto) this.cheia[k] = this.volta[k] = A.espera * (this.j.heroi.a.recargaA ?? 1) * (res ? 0.7 : 1) * (A.canto && this.pedras.nota ? 0.75 : 1); j.diz('dom', { p, k }); if (A.canto) this.pedras.aoCantar(p); this.#brilha(p, A.cor);
    const mag = j.cena.mag, X = { p, dx, dz, h }, eu = {}, pega = (n) => this.res.pega(n, eu), larga = (...l) => l.forEach((q) => this.res.larga(q, eu)), acende = (q, t, dur, sai = 2) => { q.m.material.uniforms.k.value = Math.min(1, t * 4, (dur - t) * sai); };
    if (A.apice) apice(k, { h, j, efe, ra, sol, B, D, p, dx, dz, R, f, A, pega, larga, perto: (...a) => this.#perto(...a), frente: (...a) => this.#frente(...a), brilha: (...a) => this.#brilha(...a), trava: (...a) => this.#trava(...a), poe: (q) => this.#poe({ ...q, eu }) });
    else if (A.canto) canta(k, { h, j, efe, ra, sol, B, D, p, dx, dz, R, f, A, pega, larga, perto: (...a) => this.#perto(...a), frente: (...a) => this.#frente(...a), brilha: (...a) => this.#brilha(...a), trava: (...a) => this.#trava(...a), poe: (q) => this.#poe({ ...q, eu }) });
    else if (k === 'singular') {
      const c = this.#frente(h, 7), dur = 3.4, r = 8 * Math.sqrt(R), n = pega('nucleo'), y = c.y + 2.2; n.m.position.set(c.x, y, c.z); mag.ato(k, { c, y, r, dur }); let bate = 0, solo = 0; const F = K.puxa({ x: c.x, y, z: c.z }, r * 1.55, 1.25, { dur: dur + 0.1, giro: 0.6, sobe: 0.2, treme: 0.35 }); K.levanta(F, 18);
      this.#poe({ k, dur, passo: (dt, t) => { const e = Math.min(1, t * 3) * (t > dur - 0.3 ? Math.max(0.05, (dur - t) / 0.3) : 1); n.m.scale.setScalar(1.2 * e + Math.sin(t * 21) * 0.02); Object.assign(K.bn, { on: e, x: c.x, y, z: c.z, r: 1.95 * e }); if ((solo -= dt) <= 0 && t < dur - 0.5) { solo = 0.15; K.levanta(F, 2); } acende(n, t, dur, 9); this.#brilha(c, A.cor, 1.1); bate -= dt;
        for (const b of this.#perto(c, r, 4)) { const X = c.x - b.p.x, Z = c.z - b.p.z, q = Math.hypot(X, Z), pesa = b.c.nome ? 0 : prende((b.c.recuo ?? 1) * 1.1, 0.25, 1); if (b.c.nome) this.#trava(b, 0.5); else if (q > 0.5) { const v = Math.min(q / dt, (3 + 6.5 * (1 - q / (r + 1))) * pesa) * dt, ax = b.p.x, az = b.p.z; b.p.x += (X / q) * v; b.p.z += (Z / q) * v; sol.limita(b.p, ax, az); sol.afasta(b.p); if (q < 2.4) { b.est = 'tonta'; b.k = Math.max(b.k, 0.2); b.ato = null; } } if (bate <= 0) B.fere(b, 0.2 * f, c, 0, 'magia'); } if (bate <= 0) bate = 0.5;
        for (const q of B.tiros.l) if (!q.amigo && Math.hypot(q.x - c.x, q.y - y, q.z - c.z) < 4) { q.vx += (c.x - q.x) * dt * 9; q.vy += (y - q.y) * dt * 9; q.vz += (c.z - q.z) * dt * 9; if (Math.hypot(q.x - c.x, q.z - c.z) < 1) q.t = 99; }
        const hx = c.x - p.x, hz = c.z - p.z, hd = Math.hypot(hx, hz); if (hd < 3.4 && hd > 1 && !h.sela && h.imune <= 0) { const ax = p.x, az = p.z; p.x += (hx / hd) * 1.1 * dt; p.z += (hz / hd) * 1.1 * dt; sol.limita(p, ax, az); sol.afasta(p, true); }
         },
      fim: (seco) => { larga(n); F.on = false; K.bn.on = 0; if (seco) return; mag.ato('singularFim', { c, r }); K.empurra(c, r * 1.4, 1.7, 1.7); this.#brilha(c, A.cor, 2.4); ra.poe(c, 4, 'fenda', 12, [1.4, 0.4, 2.4]); j.diz('domCai', { p: c }); for (const b of this.#perto(c, 5.2)) { B.fere(b, 3 * f, c, 9, 'pesado'); if (b.hp > 0) { D.ergue(b, 7); D.abala(b, 'pesado', 1); } } } });
    } else if (k === 'olhar') {
      const dur = 9 * R, o = pega('olho'), E = j.p.ermo, c = { x: p.x, y: p.y, z: p.z }; mag.ato(k, { p, dur }); for (const b of B.vivas) if (longe(b.p, c) < 34) { b.some = 0; b.marca = dur; if (b.apr !== undefined) b.apr = Math.max(b.apr, 0.25); }
      if (!j.dentro) { E.setores ??= {}; const i0 = Math.floor((c.x + 3072) / 64), k0 = Math.floor((c.z + 662) / 64); for (let a = -5; a <= 5; a++) for (let q = -5; q <= 5; q++) if (a * a + q * q < 30) E.setores[(k0 + q) * 96 + i0 + a] = 1; const l = LONGES.filter((x) => !E.vistos[x.id]).sort((a, q) => longe(a, c) - longe(q, c))[0]; if (l && longe(l, c) < 1500) j.vigilia.avisa(`O olhar encontrou ${l.nome}, a ${(longe(l, c) / 1000).toFixed(1).replace('.', ',')} km.`); }
      this.#poe({ k, dur, passo: (dt, t) => { const u = o.m.material.uniforms; const C = j.camara.yaw, ax = Math.sin(C), az = Math.cos(C); o.m.position.set(p.x + ax * 60, p.y + 13, p.z + az * 60); o.m.scale.setScalar(1.7); o.m.lookAt(p.x - ax * 6, p.y + 3, p.z - az * 6); u.q.value = Math.min(1, t * 1.6) * (Math.abs((t % 4.3) - 3.9) < 0.12 ? 0.08 : 1); u.k.value = Math.min(1, t * 2, (dur - t) * 1.4) * 0.8; }, fim: () => larga(o) });
    } else if (k === 'gravidade') {
      const c = this.#frente(h, 5), r = 5.4 * Math.sqrt(R), dur = 4.6; mag.ato(k, { c, r, dur }); const foi = new Set(), F = K.puxa(c, r * 1.1, 0, { dur, sobe: 1.1, treme: 0.3 }); K.levanta(F, 26);
      this.#poe({ k, dur, passo: (dt, t) => { for (const b of this.#perto(c, r, 6)) { if (b.c.nome || b.c.recuo < 0.3) { this.#trava(b, 0.6); continue; } if (!b.sus) { if (!foi.has(b) || t < dur - 1) D.ergue(b, 6.4); foi.add(b); } else if (b.voa > 1.5 || b.sv < 0) b.sv = Math.max(b.sv, 15 * dt + (1.7 - b.voa) * 0.9); } for (const q of B.tiros.l) if (!q.amigo && longe(q, c) < r) { const v = Math.hypot(q.vx, q.vy, q.vz), e = v > 1.6 ? Math.exp(-5 * dt) : 1; q.vx *= e; q.vy *= e; q.vz *= e; if (q.arco) q.vy += q.arco * dt * 0.9; } if (longe(p, c) < r) { this.leve = 0.6; if (h.noAr && !h.sela) h.vy += 9 * dt; } },
      fim: (seco) => { F.on = false; if (seco) return; for (const b of this.#perto(c, r + 1, 7)) if (b.sus) { b.sv = -11; B.fere(b, 1.5 * f, c, 0, 'pesado'); D.abala(b, 'pesado', 0.7); } j.diz('domCai', { p: c }); } });
    } else if (k === 'sentenca') {
      const c = this.#frente(h, 5, 10), dur = 7, m = pega('lamina'), foi = {}; let caiu = false; m.m.rotation.set(0.05, h.rumo + 0.3, -0.09, 'YXZ'); let bar = null; mag.ato(k, { c, dur });
      const q = this.#poe({ k, dur, passo: (dt, t) => { const e = prende(t / 0.3, 0, 1); m.m.position.set(c.x, c.y + (1 - e * e) * 17 - 0.1, c.z); if (t > dur - 0.35) m.m.position.y -= (t - dur + 0.35) * 9; if (!caiu && e >= 1) { caiu = true; bar = this.#barra(c.x, c.z, c.y, 0.95, 5, { corta: f }); q.barras.push(bar); ra.poe(c, 4.4, 'fenda', 12, [0.9, 1, 1.5]); this.#brilha(c, A.cor, 1.9); j.diz('domCai', { p: c }); for (const b of this.#perto(c, 3.2)) { B.fere(b, 2.7 * f, c, 8, 'pesado'); if (b.hp > 0) D.abala(b, 'pesado', 0.9); } }
        if (caiu) for (const b of this.#perto(c, 5)) { this.#trava(b, b.c.nome ? 0.75 : 0.45); if (b.ato && b.v > 3.5 && !foi[b.t + b.ux]) { foi[b.t + b.ux] = 1; b.ato = null; b.est = 'tonta'; b.k = 1; D.abala(b, 'pesado', 0.8); } } },
      fim: (seco) => { larga(m); if (seco || !caiu) return; mag.ato('sentencaFim', { c }); j.diz('estilhaca', { p: c }); for (const b of this.#perto(c, 6)) { B.fere(b, 1.6 * f, c, 11, 'pesado'); D.abala(b, 'pesado', 0.6); } } });
    } else if (k === 'leviata') {
      const m = pega('osso'), n = 14, l = [], foi = new Set(), dur = 8, o = { x: p.x, y: p.y, z: p.z }, lx = dz, lz = -dx, r0 = h.rumo; m.m.position.set(0, 0, 0); for (let i = 0; i < n; i++) { const d = 1.8 + i * 0.95, s = (i % 2 ? 1 : -1) * (0.25 + i * 0.05), x = o.x + dx * d + lx * s, z = o.z + dz * d + lz * s, y = sol.chao({ x, y: o.y + 1.4, z }); l.push({ x, y, z, d, a: r0 + (i % 2 ? 0 : Math.PI) + sorte(-0.3, 0.3), e: 0.6 + i * 0.04, fica: i % 3 === 1 && i > 2 }); M4.makeScale(0, 0, 0); m.m.setMatrixAt(i, M4); }
      mag.ato(k, { ...X, l }); const q = this.#poe({ k, dur, passo: (dt, t) => { const v = t * 19; l.forEach((s, i) => { const at = s.d / 19, u = prende((t - at) * 6, 0, 1), sai = s.fica ? prende((dur - t) * 2, 0, 1) : prende((at + 1.1 - t) * 3, 0, 1), y = u * sai; if (u > 0 && !s.saiu) { s.saiu = true; if (i % 3 === 0) K.empurra(s, 2.6, 1.2, 0.8); if (i % 4 === 0) { this.#brilha(s, A.cor, 1.2);  } if (s.fica) q.barras.push(this.#barra(s.x, s.z, s.y, 0.75 * s.e, 1.9)); } m.m.setMatrixAt(i, M4.compose(P3.set(s.x, s.y - 1.9 * (1 - y), s.z), Q4.setFromEuler(E3.set(0, s.a, 0)), S3.setScalar(Math.max(0.001, s.e * (0.4 + 0.6 * y) * (sai > 0 ? 1 : 0))))); }); m.m.instanceMatrix.needsUpdate = true;
        if (v < 17) for (const b of B.vivas) { const X = b.p.x - o.x, Z = b.p.z - o.z, u = X * dx + Z * dz, s = X * lx + Z * lz; if (foi.has(b) || b.est === 'sobe' || u > v || u < v - 3 || u > 15 || Math.abs(s) > 1.7 + b.c.raio || Math.abs(b.p.y - o.y) > 3) continue; foi.add(b); B.fere(b, 2.1 * f, { x: b.p.x - dx, z: b.p.z - dz }, 9, 'pesado'); if (b.hp > 0) { D.ergue(b, 7); D.abala(b, 'pesado', 0.8); } } }, fim: () => larga(m) }); j.diz('estrondo', { p });
    } else if (k === 'elo') {
      const cp = j.companhia, am = (cp.J?.ativos ?? []).map((q) => cp.l[q]).filter((c) => c?.p && c.est !== 'caido' && !c.longe && longe(c.p, p) < 16)[0] ?? null, fixo = am ? null : { x: p.x + dx * 7, y: 0, z: p.z + dz * 7 }; if (fixo) fixo.y = sol.chao({ ...fixo, y: p.y + 1.2 }); const dur = 10 * R, ja = new Map(); mag.ato(k, { p, alvo: am ? am.p : fixo, dur }); 
      this.#poe({ k, dur, amigo: am, passo: (dt, t) => { const q = am ? am.p : fixo, X = q.x - p.x, Y = q.y - p.y, Z = q.z - p.z, d = Math.hypot(X, Y, Z), dd = Math.max(0.1, Math.hypot(X, Z)); if (d > 22) return; this.escudo = 0.55; if (am && am.hp < 1) am.hp = Math.min(1, am.hp + dt * 0.03);
        for (const b of B.vivas) { if (b.est === 'sobe') continue; const u = prende(((b.p.x - p.x) * X + (b.p.z - p.z) * Z) / (dd * dd), 0, 1), e = Math.hypot(b.p.x - p.x - X * u, b.p.z - p.z - Z * u); if (u < 0.06 || u > 0.96 || e > 0.5 + b.c.raio || Math.abs(b.p.y - p.y - Y * u) > 2 || t < (ja.get(b) ?? 0)) continue; ja.set(b, t + 0.8); const s = { x: p.x + X * u, y: p.y + 1.1 + Y * u, z: p.z + Z * u }; B.fere(b, 1.25 * f, s, 6, 'raio'); if (b.hp > 0) D.abala(b, 'pesado', 0.5); mag.ato('eloFere', { q: s }); j.diz('escudo', { p: s }); } }, fim: () => {} });
    } else if (k === 'calice') {
      const c = { x: p.x, y: sol.chao({ ...p, y: p.y + 0.5 }), z: p.z }, r = 3.9 * Math.sqrt(R), dur = 11; mag.ato(k, { c, r, dur }); K.marca(c, r, 'agua', dur); 
      this.#poe({ k, dur, passo: (dt) => { if (longe(p, c) < r + 0.3 && Math.abs(p.y - c.y) < 2 && h.hp > 0) { h.arde = h.veneno = 0; h.frio = 0; h.sono = 0; h.folego = Math.min(h.a.folego, h.folego + 24 * dt); h.hp = Math.min(h.max, h.hp + h.max * 0.032 * R * dt); } const cp = j.companhia; for (const q of cp.J?.ativos ?? []) { const a = cp.l[q]; if (a?.p && a.est !== 'caido' && longe(a.p, c) < r) a.hp = Math.min(1, a.hp + dt * 0.05); } for (const b of this.#perto(c, r)) this.#trava(b, b.c.nome ? 0.75 : 0.5); }, fim: () => {} });
    } else if (k === 'aegis') {
      const dur = 7 * R, c = { x: p.x, y: sol.chao({ ...p, y: p.y + 0.5 }), z: p.z }; mag.ato(k, { c, r: h.rumo, dur }); h.arde = 0; K.marca(c, 4.4, 'agua', 14); for (const z of B.zonas.l) if (z.tipo === 'fogo' && longe(z, c) < 5) z.t = 0.1; const cp = j.companhia; for (const q of cp.J?.ativos ?? []) { const a = cp.l[q]; if (a?.p && a.est === 'caido' && longe(a.p, c) < 6) { a.est = 'segue'; a.hp = 0.5; a.a = 0; j.vigilia.avisa('A água levantou quem tinha caído.'); break; } }
      this.#poe({ k, dur, passo: () => { for (const q of B.tiros.l) { if (q.amigo) continue; const X = q.x - c.x, Z = q.z - c.z, d = Math.hypot(X, Z); if (d > 2.5 && d < 4.2 && q.y < c.y + 3.6 && (X * dx + Z * dz) / d > 0.62) { q.t = 99; mag.po(q, 14, { cor: AGUA, f: 4, vida: 0.5, g: 9 }); j.diz('salpico', { p: q }); } } if (longe(p, c) < 4.4) h.arde = 0; for (const b of this.#perto(c, 4.2)) { const X = b.p.x - c.x, Z = b.p.z - c.z, d = Math.max(0.1, Math.hypot(X, Z)); if (d > 2.2 && (X * dx + Z * dz) / d > 0.62) { b.molha = 6; this.#trava(b, 0.4); } } }, fim: () => {} });
    } else if (k === 'inverno') {
      const dur = 10 * R, l = [-1, 0, 1].map((i) => { const a = h.rumo + i * 0.62, x = p.x + Math.sin(a) * 4, z = p.z + Math.cos(a) * 4; return { x, z, y: sol.chao({ x, y: p.y + 1.2, z }), a, v: 8, i }; }), c = { x: p.x + dx * 3.6, y: p.y, z: p.z + dz * 3.6 }; ra.poe(c, 4.6, 'geada', dur); mag.ato(k, { c, l, dur }); for (const b of this.#perto(c, 3.4)) { B.fere(b, 1.1 * f, p, 11, 'gelo'); if (b.hp > 0) B.pega(b, 'gelo', 1); }
      const q = this.#poe({ k, dur, passo: (dt, t) => { l.forEach((s) => { if (t > Math.abs(s.i) * 0.12 && !s.saiu) { s.saiu = true; s.bar = [-0.85, 0, 0.85].map((e) => this.#barra(s.x + Math.cos(s.a) * e, s.z - Math.sin(s.a) * e, s.y, 0.62, 2.5, { bate: () => { if (--s.v === 0) { for (const b of s.bar) this.#tiraBarra(b); mag.ato('gelaParte', { s }); j.diz('estilhaca', { p: s }); } } })); q.barras.push(...s.bar); } }); for (const b of this.#perto(c, 5.6)) this.#trava(b, b.c.nome ? 0.75 : 0.5); }, fim: (seco) => { if (!seco) for (const s of l) if (s.v > 0) mag.ato('gelaParte', { s }); if (!seco) j.diz('estilhaca', { p: c }); } });
    } else if (k === 'galope') {
      this.leve = 3; h.imune = Math.max(h.imune, 0.35); const foi = new Set(), cav = h.sela, C = j.cavalo, dur = cav ? 1.1 : 0.55; h.vy = cav ? 6.4 : 7.6; h.noAr = true; p.y += 0.03; if (cav) C.v = Math.max(C.v, 15); K.empurra(p, 4.4, 1.4, 1); mag.ato(k, { p, dur, rumo: () => (cav ? C.rumo : h.rumo) }); 
      this.#poe({ k, dur, passo: (dt) => { const gx = Math.sin(cav ? C.rumo : h.rumo), gz = Math.cos(cav ? C.rumo : h.rumo); if (cav) { if (h.sela) C.v = Math.max(C.v, 13); } else { const n = Math.max(1, Math.ceil(11 * R * dt / 0.2)); for (let i = 0; i < n; i++) { const ax = p.x, az = p.z; p.x += (gx * 11 * R * dt) / n; p.z += (gz * 11 * R * dt) / n; sol.limita(p, ax, az); sol.afasta(p, true); } } for (const b of this.#perto(p, cav ? 2.4 : 1.5)) if (!foi.has(b)) { foi.add(b); B.fere(b, (cav ? 1.8 : 1) * f, { x: p.x - gx, z: p.z - gz }, cav ? 13 : 6, 'pesado'); if (b.hp > 0) D.ergue(b, cav ? 7 : 4); } }, fim: () => {} });
    }
    const u = this.l.at(-1); if (u && !u.eu) u.eu = eu; return true;
  }
  #tiraBarra(b) { const i = this.barras.indexOf(b); if (i >= 0) this.barras.splice(i, 1); }
  #fecha(q, seco) { q.fim?.(seco); for (const b of q.barras) this.#tiraBarra(b); }
  limpa() { for (const q of this.l) this.#fecha(q, true); this.l = []; this.barras = []; this.escudo = 1; this.luzT = 0; this.rito = null; this.volta = {}; }
  /** Quanto dano chega a um companheiro. */
  guarda(c) { return this.l.some((q) => q.amigo === c) ? 0.55 : 1; }

  passo(dt) {
    const j = this.j, h = j.heroi, B = j.bestas; if (!this.S) return; this.escudo = 1; this.leve = Math.max(0, this.leve - dt); for (const k in this.volta) if (this.volta[k] > 0 && (this.volta[k] -= dt) <= 0) { delete this.volta[k]; if (k === j.dons.uso) j.diz('artePronta', { k }); }
    for (const b of B.l) { if (b.vag > 0) b.vag -= dt; if (b.marca > 0) b.marca -= dt; }
    for (let i = this.l.length - 1; i >= 0; i--) { const q = this.l[i]; q.t += dt; q.passo(dt, q.t); if (q.t >= q.dur || h.hp <= 0) { this.l.splice(i, 1); this.#fecha(q, h.hp <= 0); } }
    if (this.barras.length) { for (const b of B.vivas) for (const q of this.barras) { const X = b.p.x - q.x, Z = b.p.z - q.z, d = Math.hypot(X, Z), r = q.r + b.c.raio; if (d >= r || b.voa > q.h || Math.abs(b.p.y - q.y) > q.h) continue; const n = d > 0.01 ? 1 / d : 1; b.p.x += X * n * (r - d); b.p.z += Z * n * (r - d); if (q.bate && b.ato && !(b.bateuT > j.cena.t)) { b.bateuT = j.cena.t + 0.8; q.bate(); } }
      for (const t of B.tiros.l) if (!t.amigo) for (const q of this.barras) if (Math.hypot(t.x - q.x, t.z - q.z) < q.r + 0.25 && t.y < q.y + q.h && t.y > q.y - 1) { t.t = 99; j.diz('escudo', { p: t }); q.bate?.(); break; } }
    this.#rito(dt); this.pedras.passo(dt); this.#desperta(dt); if ((this.vez = (this.vez ?? 0) - dt) > 0) return; this.vez = 0.4; const S = this.S, fora = !j.dentro && !j.marca.dentro; this.reg = fora ? regiao(h.p.x, h.p.z) : null;
    for (const r of this.pecas) { const l = LUGAR[r.id], ve = fora && !j.isTrainingArea && !S.sabe[r.arte] && !this.tem(r) && longe(l, h.p) < 150; if (ve && (!r.p || longe(l, h.p) < 60 && !r.certo)) { r.p = this.#sitioDe(r); r.certo = longe(l, h.p) < 60; } r.m.visible = ve; }
    if (fora && !this.rito) for (const l of LONGES) { const k = l.poder; if (!k || S.sabe[k] || S.avisado[l.id] || Math.hypot(l.x - h.p.x, l.z - h.p.z) > l.r * 0.95) continue; S.avisado[l.id] = 1; j.vigilia.avisa(`${ARTES[k].nome} dorme aqui. ${this.requisito(k)}.`); }
  }
  /** As Artes Maiores acordam com o nível, uma de cada vez para o aviso se ler. */
  #desperta(dt) { if ((this.sono = (this.sono ?? 4) - dt) > 0 || this.j.isTrainingArea || this.j.heroi.hp <= 0) return; this.sono = 1; const nv = this.j.p.rpg?.nivel ?? 1, k = ORDEM_APICES.find((q) => !this.S.sabe[q] && nv >= APICES[q].nivel); if (!k) return; const uso = this.j.p.dons.uso; this.aprende(k); if (uso) this.j.p.dons.uso = uso; this.sono = 7; }
  anima(dt) { this.pedras.anima(dt); this.luzT = Math.max(0, this.luzT - dt * 1.9); const t = this.j.cena.t; for (const r of this.pecas) if (r.m.visible) { r.m.position.set(r.p.x, r.p.y + 1.15 + Math.sin(t * 1.6 + r.i) * 0.12, r.p.z); r.m.rotation.y = t * 0.9 + r.i; if (Math.random() < dt * 5) this.j.cena.efe.solta(r.p.x + sorte(-0.4, 0.4), r.p.y + 0.6, r.p.z + sorte(-0.4, 0.4), 1, ARTES[r.arte].luz, { f: 0.1, tam: 0.07, vida: 1.2, sobe: 1.2, g: -0.2 }); } }
}
