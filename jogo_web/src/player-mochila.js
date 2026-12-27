// player-mochila.js — o ecrã da mochila: peças equipadas, saco, comparação, níveis e encomendas. Só mostra; quem mexe nas regras é quest-saque.js.
import * as T from 'three';
import { funde } from './world.js';
import { Figura, chapeu, forja } from './entities.js';
import { ARMAS, PEITOS, ELMOS, amuleto } from './entities-armas.js';
import { RAMOS, TALENTOS, RUNAS, doRamo, podeAprender } from './quest-talentos.js';
import { TIPOS, RARIDADES, ESPACOS, ROTULOS, PONTOS, HABIL, ENCOMENDAS, SACO, feitioDe, atributos, compara, melhor, falta, perda, ORIGEM } from './quest-itens.js';
import { CADERNOS, CODICE, FOLHAS } from './quest-livro.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

const VAZIA = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
/** Miniaturas: cada peça é desenhada uma vez, com o próprio modelo do jogo. */
class Miniaturas {
  constructor(rend) { this.r = rend; this.m = new Map(); this.f = new Map(); const n = (this.n = 112); this.alvo = new T.WebGLRenderTarget(n, n, { samples: 4 }); this.cena = new T.Scene(); this.cena.overrideMaterial = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); const a = new T.DirectionalLight(0xfff0d8, 3.4), b = new T.DirectionalLight(0x9fc8ff, 1.6); a.position.set(-2, 3, 4); b.position.set(3, 1, -2); this.cena.add(a, b, new T.HemisphereLight(0xdfe8f0, 0x5a4a38, 1.5)); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20); this.px = new Uint8Array(n * n * 4); this.tela = document.createElement('canvas'); this.tela.width = this.tela.height = n; this.g = Uint8Array.from({ length: 256 }, (_, i) => Math.round(255 * (i / 255) ** (1 / 2.2))); }
  /** Põe a miniatura na imagem. As couraças vestem um corpo, que se molda em segundo plano: a imagem chega quando ele secar. */
  poe(im, i) { const k = i.t + i.r, u = this.de(i); im.dataset.k = k; im.src = u ?? VAZIA; if (!u) { const ve = () => { if (im.dataset.k !== k) return; const q = this.de(i); if (q) im.src = q; else setTimeout(ve, 80); }; setTimeout(ve, 80); } }
  /** Devolve a imagem da peça, ou nada se o corpo que a veste ainda está a ser moldado. */
  de(i) {
    const k = i.t + i.r; if (this.m.has(k)) return this.m.get(k); const s = TIPOS[i.t].s, g = new T.Group(); let f = null;
    if (s === 'peito') { f = this.f.get(k); if (!f) this.f.set(k, (f = new Figura({ h: 1.8, roupa: 0x666666, ...PEITOS[i.t](i.r, { ombros: 1, barriga: 0.2 }) }))); let falta = false; f.no.traverse((o) => { if (o.isSkinnedMesh && !o.geometry.attributes.position) falta = true; }); if (falta) return null; this.f.delete(k); f.anda(0, 0); for (const n of ['cab', 'pD', 'pE', 'aD', 'aE']) f.j[n].visible = false; if (f.mancha) f.mancha.visible = false; f.no.rotation.y = -0.35; g.add(f.no); } else { const l = s === 'arma' ? ARMAS[i.t](i.r) : s === 'elmo' ? chapeu(...ELMOS[i.t](i.r).chapeu) : amuleto(TIPOS[i.t].cor, i.r), m = new T.Mesh(funde(forja(l))); if (s === 'arma') m.rotation.set(0, Math.PI / 2, 0); else m.rotation.y = -0.55; g.add(m); if (s === 'arma') g.rotation.z = 0.8; if (s === 'elmo') g.rotation.x = 0.12; }
    this.cena.add(g); g.updateMatrixWorld(true); const cx = new T.Box3().setFromObject(g), c = cx.getCenter(new T.Vector3()), q = cx.getSize(new T.Vector3()), z = Math.max(q.x, q.y) * (s === 'arma' ? 0.52 : 0.55), r = this.r; const zz = s === 'arma' ? Math.min(z, 0.62) : z; if (s === 'arma' && z > 0.62) { const m = g.children[0].geometry.boundingBox.max.z - zz * 1.28; c.set(Math.cos(0.8) * m, Math.sin(0.8) * m, 0); } Object.assign(this.cam, { left: -zz, right: zz, top: zz, bottom: -zz }); this.cam.position.set(c.x, c.y, c.z + 8); this.cam.updateProjectionMatrix();
    const cor = r.getClearColor(new T.Color()), al = r.getClearAlpha(), so = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.alvo); r.setClearColor(0, 0); r.clear(); r.render(this.cena, this.cam); r.readRenderTargetPixels(this.alvo, 0, 0, this.n, this.n, this.px); r.setRenderTarget(null); r.setClearColor(cor, al); r.shadowMap.autoUpdate = so; this.cena.remove(g); g.traverse((o) => o.isMesh && o.geometry !== undefined && o !== f?.mancha && o.geometry.dispose()); f?.mat.dispose();
    const n = this.n, x = this.tela.getContext('2d'), im = x.createImageData(n, n), d = im.data, p = this.px, G = this.g; for (let y = 0; y < n; y++) for (let u = 0; u < n; u++) { const a = ((n - 1 - y) * n + u) * 4, b = (y * n + u) * 4, t = p[a + 3]; if (!t) continue; const e = 255 / t; d[b] = G[Math.min(255, p[a] * e) | 0]; d[b + 1] = G[Math.min(255, p[a + 1] * e) | 0]; d[b + 2] = G[Math.min(255, p[a + 2] * e) | 0]; d[b + 3] = t; } x.putImageData(im, 0, 0); const url = this.tela.toDataURL(); this.m.set(k, url); return url;
  }
}

export class Mochila {
  /** `raiz` é o ecrã; `fecha` devolve ao jogo. */
  constructor(jogo, raiz, fecha) {
    this.j = jogo; this.raiz = raiz; this.mini = new Miniaturas(jogo.rend); this.aba = 'itens'; this.sel = null; const q = (s) => raiz.querySelector(s); this.e = { abas: q('#ma'), ferro: q('#mf'), itens: q('#m1'), eq: q('#eq'), saco: q('#sc'), det: q('#de'), nivel: q('#m2'), tal: q('#m4'), enc: q('#m3') }; this.tal1 = 'l1';
    q('#mx').onclick = fecha; for (const b of this.e.abas.children) b.onclick = () => { this.aba = b.dataset.a; this.mostra(); };
  }
  abre(aba) { this.aba = aba ?? (this.j.p.rpg.pontos ? 'nivel' : 'itens'); this.sel = null; this.mostra(); }
  get R() { return this.j.p.rpg; }
  mostra() {
    const R = this.R, a = this.aba; for (const b of this.e.abas.children) b.setAttribute('aria-selected', b.dataset.a === a); this.e.abas.children[1].textContent = `Nível ${R.nivel}`; this.e.abas.children[1].classList.toggle('n', R.pontos > 0); this.e.abas.children[2].classList.toggle('n', R.lume > 0 && Object.keys(TALENTOS).some((k) => podeAprender(R, k))); this.e.tal.hidden = a !== 'tal'; this.e.ferro.textContent = `${this.j.p.ermo.ferro} ferro, ${this.j.p.ermo.ouro} moedas`; this.e.itens.hidden = a !== 'itens'; this.e.nivel.hidden = a !== 'nivel'; this.e.enc.hidden = a !== 'enc'; this[a](); }
  #cela(i, rot, f) {
    const b = el('button', 'ce'); b.type = 'button'; if (!i) { b.classList.add('vz'); b.append(el('span', '', rot ?? '')); b.disabled = true; return b; } b.style.setProperty('--c', RARIDADES[i.r].cor); b.setAttribute('aria-label', `${i.n}, ${RARIDADES[i.r].nome}`); const im = el('img'); this.mini.poe(im, i); im.alt = ''; im.draggable = false; b.append(im); if (perda(this.R, i) > 0) { const q = el('b', 'at', `−${Math.round(perda(this.R, i) * 100)}`); b.append(q); } if (i.m) b.append(el('b', '', `+${i.m}`)); b.setAttribute('aria-pressed', this.sel === i.id); b.onclick = f; return b;
  }
  itens() {
    const R = this.R, h = this.j.heroi, mel = this.j.p.melhorias, { eq, saco } = this.e; eq.textContent = saco.textContent = ''; const escolhe = (i) => () => { this.sel = this.sel === i.id ? null : i.id; this.itens(); };
    for (const s in ESPACOS) eq.append(this.#cela(R.eq[s], ESPACOS[s], R.eq[s] && escolhe(R.eq[s]))); for (let k = 0; k < SACO; k++) { const i = R.saco[k], c = this.#cela(i, '', i && escolhe(i)); if (i && melhor(h.quem, R, mel, i)) c.append(el('i', 'up')); saco.append(c); } this.#detalhe();
  }
  #detalhe() {
    const R = this.R, S = this.j.saque, h = this.j.heroi, mel = this.j.p.melhorias, d = this.e.det; d.textContent = ''; const posto = Object.values(R.eq).find((i) => i?.id === this.sel), i = posto ?? R.saco.find((x) => x.id === this.sel), linhas = el('dl'), botoes = el('div', 'bo'), bt = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; botoes.append(b); };
    if (!i) {
      d.append(el('h2', '', h.nome)); for (const k of ['dano', 'golpe', 'vida', 'defesa', 'folego', 'critico']) { const l = el('div'); l.append(el('dt', '', ROTULOS[k][0]), el('dd', '', ROTULOS[k][1](h.a[k]))); linhas.append(l); } d.append(linhas); if (R.saco.some((x) => melhor(h.quem, R, mel, x))) bt('Equipar o melhor', 'sim', () => { S.melhorConjunto(); this.mostra(); }); else { const m = S.inferiores.length; if (m) bt(`Desmanchar ${m} ${m === 1 ? 'inferior' : 'inferiores'}`, '', () => { S.desmanchaInferiores(); this.mostra(); }); } if (!R.saco.length) d.append(el('p', '', 'Abate bestas com nome e abre arcas.')); d.append(botoes); return;
    }
    const t = el('h2', '', i.n + (i.m ? ` +${i.m}` : '')); t.style.color = RARIDADES[i.r].cor; d.append(t, el('p', '', `${feitioDe(i)}, ${RARIDADES[i.r].nome.toLowerCase()}, nível ${i.nv}, ${ORIGEM[i.o ?? 0]}`)); if (perda(R, i) > 0) { const q = el('p', '', `Perde ${Math.round(perda(R, i) * 100)} % nesta terra. Tempera-a na cidade.`); q.style.color = '#d8785a'; d.append(q); } if (i.e) { const r = el('p', '', `${RUNAS[i.e][0]}. ${RUNAS[i.e][1]}`); r.style.color = RUNAS[i.e][2]; d.append(r); } const s = TIPOS[i.t].s, sem = { ...R.eq, [s]: posto ? (s === 'arma' ? i : null) : i }, a = atributos(h.quem, R, mel), b = atributos(h.quem, R, mel, sem);
    if (posto && s === 'arma') for (const k of ['dano', 'golpe', 'alcance']) { const l = el('div'); l.append(el('dt', '', ROTULOS[k][0]), el('dd', '', ROTULOS[k][1](a[k]))); linhas.append(l); } else for (const [n, x, y, q] of posto ? compara(b, a) : compara(a, b)) { const l = el('div'), dd = el('dd', q > 0 ? 'm' : 'p', posto ? y : `${x} → ${y}`); l.append(el('dt', '', n), dd); linhas.append(l); }
    d.append(linhas); if (posto) { if (s !== 'arma') bt('Tirar', '', () => { S.despe(s); this.sel = null; this.mostra(); }); } else { bt('Equipar', 'sim', () => { S.equipa(i.id); this.mostra(); }); bt('Desmanchar', '', () => { S.desmancha(i.id); this.sel = null; this.mostra(); }); } d.append(botoes); if (!posto) d.append(el('p', 'q', `Desmanchada dá ${RARIDADES[i.r].ferro + i.m} de ferro.`));
  }
  nivel() {
    const R = this.R, S = this.j.saque, o = this.e.nivel, H = HABIL[this.j.heroi.quem]; o.textContent = ''; const x = el('div', 'xp'), b = el('div', 'b'), f = el('i'); f.style.transform = `scaleX(${R.xp / falta(R.nivel)})`; b.append(f); x.append(b, el('span', '', `${R.xp} de ${falta(R.nivel)} de experiência${R.pontos ? `. ${R.pontos === 1 ? '1 ponto' : `${R.pontos} pontos`} por gastar.` : '.'}`)); o.append(x);
    for (const k in PONTOS) { const l = el('div', 'pt'), t = el('div'); t.append(el('b', '', `${PONTOS[k][0]} ${R[k]}`), el('span', '', PONTOS[k][1])); const m = el('button', 'sim', '+'); m.type = 'button'; m.setAttribute('aria-label', `Mais ${PONTOS[k][0]}`); m.disabled = !R.pontos; m.onclick = () => { S.gasta(k); this.mostra(); }; l.append(t, m); o.append(l); }
    const l = el('div', 'pt'), t = el('div'); t.append(el('b', '', H.nome), el('span', '', `${H.diz} ${R.nivel >= 5 ? 'Recarrega mais depressa desde o nível 5.' : 'No nível 5 recarrega mais depressa.'}`)); l.append(t); o.append(l);
  }
  /** Três ramos, de cima para baixo. O de cima abre o seguinte. */
  tal() {
    const R = this.R, o = this.e.tal, s = this.tal1, t = TALENTOS[s]; o.textContent = ''; const g = el('div', 'rm'); for (const r in RAMOS) { const c = el('div', 'ra'); c.append(el('h2', '', RAMOS[r][0])); const f = el('div'); for (const k of doRamo(r)) { const b = el('button', R.tal[k] ? 'tm' : podeAprender(R, k) ? 'pd' : ''); b.type = 'button'; b.setAttribute('aria-label', TALENTOS[k].nome); b.setAttribute('aria-pressed', k === s); b.textContent = k[1]; b.onclick = () => { this.tal1 = k; this.tal(); }; f.append(b); } c.append(f); g.append(c); }
    const d = el('div', 'td'); d.append(el('h2', '', t.nome), el('p', '', t.diz), el('p', 'q', R.tal[s] ? 'Já o sabes.' : podeAprender(R, s) ? `${RAMOS[t.ramo][1]}` : R.lume ? 'Aprende primeiro o anterior deste ramo.' : 'Falta-te lume. Cada nível dá um.')); if (podeAprender(R, s)) { const b = el('button', 'sim', 'Aprender'); b.type = 'button'; b.onclick = () => { this.j.saque.aprende(s); this.mostra(); }; d.append(b); } o.append(el('p', 'lm', R.lume === 1 ? '1 lume por gastar.' : `${R.lume} lumes por gastar.`), g, d);
  }
  /** O Livro Afogado: as folhas achadas, por cadernos, e quantos fundos já deram a sua jura. */
  #livro(o) {
    const A = this.j.p.acasos, n = A.folhas, l = el('div', 'hi lv'), t = el('div'), i = el('i', '', 'L'), b = el('button', '', this.lendo ? 'Fechar' : 'Ler'); l.style.setProperty('--c', '#17302f'); t.append(el('b', '', 'O Livro Afogado'), el('span', '', n ? `${n} de ${FOLHAS.length} folhas. Fundos vencidos: ${this.j.fundos.feitos} de 10.` : 'Ainda não achaste nenhuma folha. Andam em fundos, ecos e fendas.')); b.type = 'button'; b.disabled = !n; b.setAttribute('aria-pressed', !!this.lendo); b.onclick = () => { this.lendo = !this.lendo; this.enc(); }; l.append(i, t, b); o.append(l); if (!this.lendo) return;
    const f = el('div', 'fls'); for (let c = 0; c < CADERNOS.length && c * 6 < n; c++) { f.append(el('h2', '', CADERNOS[c])); for (let k = c * 6; k < Math.min(n, c * 6 + 6); k++) f.append(el('p', '', FOLHAS[k])); } o.append(f);
  }
  /** O códice em três camadas: lê-se o que já se viveu; do resto diz-se só como lá chegar. */
  #codice(o) {
    const j = this.j, P = j.p; CODICE.forEach((c, k) => { const le = c.p.map((q) => !!q.v(P, j)), n = le.filter(Boolean).length, l = el('div', 'hi lv'), t = el('div'), u = el('u'), b = el('button', '', this.camada === k ? 'Fechar' : 'Ler'); l.style.setProperty('--c', c.cor); for (const q of le) u.append(el('em', q ? 'c' : '')); t.append(el('b', '', c.nome), el('span', '', `${c.sub} ${n} de ${c.p.length} páginas.`), u); b.type = 'button'; b.setAttribute('aria-pressed', this.camada === k); b.onclick = () => { this.camada = this.camada === k ? null : k; this.enc(); }; l.append(el('i', '', ['I', 'II', 'III', 'IV'][k]), t, b); o.append(l); if (this.camada !== k) return; const f = el('div', 'fls'); c.p.forEach((q, i) => { f.append(el('h2', '', le[i] ? q.t : 'Página por abrir'), el('p', le[i] ? '' : 'fch', le[i] ? q.x : `${q.como}.`)); }); o.append(f); });
  }
  enc() {
    const R = this.R, S = this.j.saque, o = this.e.enc; o.textContent = ''; let n = 0;
    this.#livro(o); this.#codice(o); for (const c of this.j.cronicas.lista()) { const l = el('div', 'hi'), t = el('div'), p = el('u'); l.style.setProperty('--c', { jornada: '#1f6a5e', princesa: '#6d3a86', mago: '#2b4a8c', legiao: '#9c2f1c', moinhos: '#4a5a80', carvalho: '#9a5a1c' }[c.k]); for (let i = 0; i < c.n; i++) p.append(el('em', i < c.i ? 'c' : '')); t.append(el('b', '', c.nome), el('span', '', c.t), p); l.append(el('i', '', c.nome.replace(/^(O|A) /, '')[0]), t); if (!c.fim) { const b = el('button', '', c.segue ? 'A seguir' : 'Seguir'); b.type = 'button'; b.setAttribute('aria-pressed', c.segue); b.onclick = () => { this.j.cronicas.segue(c.k); this.enc(); }; l.append(b); } o.append(l); } for (const id in R.enc) { const q = ENCOMENDAS[id], v = S.progresso(id), l = el('div', 'pt'), t = el('div'), b = el('div', 'b'), f = el('i'); f.style.transform = `scaleX(${v / q.n})`; b.append(f); t.append(el('b', '', q.t), el('span', '', `${q.d} ${v} de ${q.n}. Paga ${this.j.ermo.paga(q)}.`), b); l.append(t); o.append(l); n++; }
    const f = Object.keys(R.feitas).length, dar = [...new Set(Object.keys(ENCOMENDAS).filter((id) => !(id in R.enc) && !R.feitas[id]).map((id) => ({ deao: 'o deão', boticaria: 'a boticária', ferreira: 'a ferreira', taberneiro: 'o taberneiro' })[ENCOMENDAS[id].de]))]; if (dar.length) o.append(el('p', '', `${n ? 'Também têm' : 'Têm'} encomendas para dar: ${dar.join(', ')}.`)); if (f) o.append(el('p', '', `${f === 1 ? 'Uma encomenda cumprida' : `${f} encomendas cumpridas`}.`));
  }
}
