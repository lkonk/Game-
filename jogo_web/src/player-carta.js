// player-carta.js — o mapa: arrastar, ampliar, escolher um lugar, viajar, deixar uma marca. Na cripta mostra a planta do andar.
import { MAPA, SITIOS, LUGARES, LUGAR, REGIOES, FECHAVEIS, naCave } from './core-mapa.js';
import { X, Z, GUARDIAO, pergaminho, brumas, desenhaLugar, desenhaBicho, ronda } from './world-carta.js';
import { CIDADES } from './quest-cidades.js';
import { TERRAS } from './quest-terras.js';
import { PERIGO } from './quest-itens.js';
import { prende } from './core.js';

const L = MAPA.lado, MAX = 3.2, CR = 1024, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const BADALO = { abadia: 'Um senhor guarda aqui um badalo.', breu: 'Um senhor guarda aqui um badalo.', torre: 'Um senhor guarda aqui um badalo.', convento: 'Uma senhora do gelo dorme aqui.', fornalha: 'Quem mexe nas brasas não quer visitas.', reis: 'O último rei ainda está sentado.', castelo: 'Urrasca, a serpe, está acorrentada no pátio.', arco: 'Um centurião que não sabe que a guerra acabou.', espelho: 'O que lá está tem a tua cara.', carvalho: 'Um lenhador oco ronda a árvore.' };
const RUMOR = { dragao: 'um dragão', lobo: 'uivos', caveira: 'mortos que andam', vulto: 'sombras sem dono', aranha: 'teias do tamanho de velas', gargula: 'estátuas que mudam de sítio', cavaleiro: 'armaduras vazias', ramudo: 'árvores que andam', polvo: 'coisas grandes debaixo de água', chama: 'brasas com fome', corvo: 'corvos que seguem quem passa' };
/** Nomes das terras escritos na folha, a tinta clara. */
const LETRAS = [['Paul dos Afogados', -150, 66], ['Mata do Breu', 130, 262], ['Campo das Lanças', -216, 230], ['Terras de Cinza', 60, 470], ['Costa do Farol', 420, 60]];

export class Carta {
  /** `raiz` é o ecrã; `fecha` devolve ao jogo. A vista é o centro (x,y) em pontos do mapa e `k`, pixéis do ecrã por ponto. */
  constructor(jogo, raiz, fecha) {
    this.j = jogo; this.raiz = raiz; this.fecha = fecha; const q = (s) => raiz.querySelector(s); this.e = { folha: q('#folha'), c: q('#folha canvas'), nomes: q('#cn'), t: q('#lado h2'), x: q('#lt'), v: q('#cv1'), m: q('#cm') }; this.x = this.e.c.getContext('2d'); this.base = document.createElement('canvas'); this.base.width = this.base.height = CR; this.v = { x: 512, y: 700, k: 0.8 }; this.l = []; this.sel = null; this.d = new Map();
    q('#cf').onclick = fecha; q('#c1').onclick = () => this.#zoom(1.5); q('#c2').onclick = () => this.#zoom(1 / 1.5); q('#c3').onclick = () => { this.#aqui(); this.desenha(); }; this.e.v.onclick = () => this.#viaja(); this.e.m.onclick = () => { this.j.p.ermo.marca = null; this.sel = null; this.#lado(); this.desenha(); };
    const f = this.e.folha; f.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; f.setPointerCapture(e.pointerId); this.d.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.anda = this.d.size > 1 ? 99 : 0; });
    f.addEventListener('pointermove', (e) => { const a = this.d.get(e.pointerId); if (!a) return; const l = [...this.d.values()], o = l.find((q) => q !== a); if (o) { const d0 = Math.hypot(a.x - o.x, a.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (d0 > 8) this.v.k *= d1 / d0; this.v.x -= (e.clientX - a.x) / 2 / this.v.k; this.v.y -= (e.clientY - a.y) / 2 / this.v.k; } else { this.v.x -= (e.clientX - a.x) / this.v.k; this.v.y -= (e.clientY - a.y) / this.v.k; } this.anda += Math.hypot(e.clientX - a.x, e.clientY - a.y); a.x = e.clientX; a.y = e.clientY; this.desenha(); });
    for (const n of ['pointerup', 'pointercancel']) f.addEventListener(n, (e) => { const a = this.d.get(e.pointerId); this.d.delete(e.pointerId); if (a && n === 'pointerup' && this.anda < 9) this.#toca(e.clientX, e.clientY); });
    f.addEventListener('wheel', (e) => { e.preventDefault(); this.#zoom(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY); }, { passive: false }); addEventListener('resize', () => { if (!raiz.hidden) this.desenha(); });
  }
  get S() { return this.gruta ? CR : L; }
  get min() { return Math.max(this.w, this.h) / this.S; }

  // ---------- Abrir ----------
  /** O ecrã já tem de estar à vista, para se saber o tamanho. */
  abre() {
    this.sel = null; this.gruta = this.j.dentro === this.j.marca ? null : this.j.dentro; if (this.gruta) this.pt = this.gruta.desenha(this.base.getContext('2d'), CR); else { this.folha ??= pergaminho(); this.bruma ??= brumas(); this.#nevoa(); this.pt = [X, Z]; } this.#mede(); this.v.k = this.gruta ? 0.62 : 0.62; this.#aqui(); this.#nomes(); this.#lado(); this.desenha();
  }
  #mede() { const r = this.e.folha.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (this.w === r.width && this.h === r.height && this.dpr === d) return; Object.assign(this, { w: r.width, h: r.height, dpr: d }); this.e.c.width = Math.round(r.width * d); this.e.c.height = Math.round(r.height * d); }
  #aqui() { const p = this.j.heroi.p; this.v.x = this.pt[0](p.x); this.v.y = this.pt[1](p.z); }
  /** O que ainda não se pisou fica por pintar: só o traço, debaixo de papel claro. */
  #nevoa() {
    const E = this.j.p.ermo, n = 512, q = n / L, v = (this.veu ??= document.createElement('canvas')); v.width = v.height = n; const y = v.getContext('2d'); y.fillStyle = '#dccb9e'; y.globalAlpha = 0.66; y.fillRect(0, 0, n, n); y.globalAlpha = 1; y.globalCompositeOperation = 'destination-out';
    const abre = (a, b, r) => { a *= q; b *= q; r *= q; const g = y.createRadialGradient(a, b, r * 0.4, a, b, r); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); y.fillStyle = g; y.fillRect(a - r, b - r, r * 2, r * 2); }; abre(X(0), Z(-62), 130); abre(X(0), Z(40), 100); for (const k in E.celas) abre(X(MAPA.x0 + ((k % MAPA.celas) + 0.5) * 32), Z(MAPA.z0 + (((k / MAPA.celas) | 0) + 0.5) * 32), 46); for (const l of LUGARES) if (E.vistos[l.id]) abre(X(l.x), Z(l.z), l.r + 60);
  }
  /** Etiquetas: a cidade, os lugares conhecidos e o que há hoje na estrada. */
  #nomes() {
    const E = this.j.p.ermo, T = this.j.terras, n = this.e.nomes; n.textContent = ''; this.l = []; if (this.gruta) return; const poe = (o) => { const b = el('button', o.k, o.nome); b.type = 'button'; b.onclick = () => { this.sel = o; this.#lado(); this.desenha(); }; n.append(b); this.l.push({ ...o, o, b, larg: 0 }); };
    poe({ id: null, nome: 'Portagem', x: 0, z: -14, k: 'f', peso: 9, d: 'portagem', diz: 'A cidade e a porta que guardas.' });
    { const M = this.j.marca, R = M.R; SITIOS.forEach((s, k) => { const feita = R.feitas.includes(k), vez = M.aberta && k === R.cidade; if (!feita && !vez && !T.aberta(s.terra)) return; const nn = CIDADES[k].noites.length; poe({ id: feita || vez ? `cid${k}` : 0, nome: s.nome, x: s.x, z: s.z - 10, k: feita || vez ? 'f' : 'b', peso: vez ? 10 : 8, d: 'cidade', diz: feita ? `${CIDADES[k].sub}. Cidade salva: tem escola e pouso.` : vez ? `${CIDADES[k].sub}. ${R.livre ? 'Vigias sem fim.' : `Defende-a de ${CIDADES[k].hoste}: ${R.noite} de ${nn} noites.`}` : `${CIDADES[k].sub}. ${M.aberta ? `Pede ajuda depois de ${SITIOS[k - 1]?.nome ?? 'Portagem'}.` : 'Segura primeiro a Portagem.'}` }); }); }
    for (const q of FECHAVEIS) if (!T.aberta(q)) { const o = this.bruma[q]; poe({ id: 0, terra: q, nome: REGIOES[q], x: o.x, z: o.z, k: 't', peso: 8, bi: GUARDIAO[q], es: 1.7 }); }
    for (const l of LUGARES) { const f = E.acesos[l.id], v = E.vistos[l.id]; if (!T.chega(l)) continue; if (f || v || E.boatos[l.id]) poe({ id: l.id, nome: l.nome, x: l.x, z: l.z, k: f ? 'f' : v ? '' : 'b', peso: f ? 5 : v ? 3 : 2, d: l.id, bi: E.limpos[l.id] ? null : ronda(l.id), es: 0.72 + l.r / 90 }); else poe({ id: 0, nome: 'Por descobrir', x: l.x, z: l.z, k: 'q', peso: 1, bi: ronda(l.id), es: 0.8, diz: `Quem de lá voltou fala de ${RUMOR[ronda(l.id)]}.` }); }
    for (const m of this.j.cronicas.marcas()) poe({ id: 0, nome: m.nome, x: m.x, z: m.z, k: 'c', peso: 7, cron: m.k, diz: m.nova ? 'Alguém aqui tem uma história por acabar.' : `${m.t}.` });
    for (const m of this.j.caminho.marcas()) poe({ id: 0, nome: m.t, x: m.x, z: m.z, k: 'e', peso: 4, diz: 'Só está aqui hoje.' }); for (const m of this.j.fundos.marcas()) poe({ id: 0, nome: m.nome, x: m.x, z: m.z, k: m.feito ? 'e u feito' : 'e u', peso: 5, diz: m.diz }); for (const q of this.l) q.larg = q.b.offsetWidth;
  }

  // ---------- Mexer ----------
  #zoom(f, cx, cy) { const r = this.e.folha.getBoundingClientRect(), a = (cx ?? r.left + r.width / 2) - r.left - this.w / 2, b = (cy ?? r.top + r.height / 2) - r.top - this.h / 2, k = prende(this.v.k * f, this.min, MAX), g = 1 / this.v.k - 1 / k; this.v.x += a * g; this.v.y += b * g; this.v.k = k; this.desenha(); }
  /** Teclado e comando também arrastam o mapa. */
  passo(dt, e) { if (!e.x && !e.z) return; const s = (420 * dt) / this.v.k; this.v.x += e.x * s; this.v.y -= e.z * s; this.desenha(); }
  /** Tocar no chão deixa uma marca que a bússola segue. */
  #toca(cx, cy) { if (this.gruta) return; const r = this.e.folha.getBoundingClientRect(), a = this.v.x + (cx - r.left - this.w / 2) / this.v.k, b = this.v.y + (cy - r.top - this.h / 2) / this.v.k, E = this.j.p.ermo, m = { x: -MAPA.x0 - a, z: MAPA.z0 + L - b }; if (E.marca && Math.hypot(E.marca.x - m.x, E.marca.z - m.z) < 14 / this.v.k) E.marca = null; else E.marca = { x: Math.round(m.x), z: Math.round(m.z) }; this.sel = null; this.#lado(); this.desenha(); }
  #viaja() { const m = this.j.ermo.viaja(this.sel.id); if (m) this.e.x.textContent = m; else this.fecha(); }

  // ---------- Mostrar ----------
  #lado() {
    const { t, x, v, m } = this.e, j = this.j, E = j.p.ermo, s = this.sel; v.hidden = true; m.hidden = !E.marca || !!s || this.gruta;
    if (this.gruta) { t.textContent = this.gruta.titulo; x.textContent = this.gruta.legenda; return; }
    if (s?.terra) { t.textContent = s.nome; x.textContent = `Terra fechada. ${TERRAS[s.terra].porque} Falta: ${j.terras.falta(s.terra).join('; ')}.`; return; }
    if (!s) { t.textContent = 'Terra da Portagem'; const n = LUGARES.filter((l) => E.vistos[l.id]).length; x.textContent = `${n} de ${LUGARES.length} lugares, ${Object.keys(E.acesos).length} fogueiras, ${FECHAVEIS.filter((q) => !j.terras.aberta(q)).length} terras fechadas. ${E.marca ? 'A bússola segue a tua marca.' : 'Toca num nome para o veres, ou no chão para deixares uma marca.'}`; return; }
    t.textContent = s.nome; const l = LUGAR[s.id], h = j.heroi.p, d = Math.round(Math.hypot(s.x - h.x, s.z - h.z) / 10) * 10, f = []; if (s.diz) f.push(s.diz); if (l) { if (E.limpos[s.id]) f.push('Lugar limpo.'); else { f.push(`Perigo ${PERIGO[s.id]}.`); if (BADALO[s.id] && s.k !== 'b') f.push(BADALO[s.id]); } if (s.k === 'b') f.push('Só o conheces de ouvir falar.'); } f.push(`Fica a ${d} m.`);
    if (s.k === 'f') { const n = j.ermo.podeViajar(s.id); if (n) f.push(n); else v.hidden = false; } else if (l) f.push('Acende lá a fogueira para poderes viajar.'); x.textContent = f.join(' ');
  }
  /** Nomes das terras, bruma das fechadas e os selos, do fundo para a frente. */
  #tinta(x, em, bx, by, T) {
    const { v, w, h } = this, te = this.j.terras, E = this.j.p.ermo, k = prende(0.24 + v.k * 0.52, 0.34, 1.5); x.textAlign = 'center'; x.fillStyle = v.k < 0.42 ? '#4a2f1ce0' : '#4a2f1c80'; x.font = `italic ${prende(26 * v.k + 6, 13, 40).toFixed(1)}px "IM Fell English",serif`; const nome = (n, a, b) => { const [p, q] = em(a, b); if (p > -160 && p < w + 160 && q > -30 && q < h + 30) x.fillText(n, p, q); }; for (const [n, a, b] of LETRAS) nome(n, a, b); for (const q of FECHAVEIS) if (te.aberta(q)) nome(REGIOES[q], this.bruma[q].x, this.bruma[q].z + 60); else x.drawImage(this.bruma[q].c, bx, by, T, T);
    for (const o of [...this.l].sort((a, b) => b.z - a.z)) { if (!o.d && !o.bi) continue; const [a, b] = em(o.x, o.z), s = k * (o.es ?? 1.25); if (a < -90 * s || a > w + 90 * s || b < -40 || b > h + 130 * s) continue; if (o.d) { x.globalAlpha = o.k === 'b' ? 0.6 : 1; desenhaLugar(x, o.d, a, b, s); if (o.bi && v.k > 0.42) desenhaBicho(x, o.bi, a + 50 * s, b + 6 * s, s * 0.5); if (E.acesos[o.id]) desenhaBicho(x, 'chama', a - 44 * s, b + 5 * s, s * 0.36); } else { x.globalAlpha = o.k === 't' ? 0.95 : 0.8; desenhaBicho(x, o.bi, a, b, s * 0.72); } x.globalAlpha = 1; }
  }
  desenha() {
    this.#mede(); const { x, v, w, h, dpr } = this, j = this.j, E = j.p.ermo, [PX, PZ] = this.pt; v.k = prende(v.k, this.min, MAX); const S = this.S, mx = w / 2 / v.k, my = h / 2 / v.k; v.x = prende(v.x, Math.min(mx, S / 2), Math.max(S - mx, S / 2)); v.y = prende(v.y, Math.min(my, S / 2), Math.max(S - my, S / 2)); const em = (a, b) => [(PX(a) - v.x) * v.k + w / 2, (PZ(b) - v.y) * v.k + h / 2];
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#cdb888'; x.fillRect(0, 0, this.e.c.width, this.e.c.height); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.imageSmoothingQuality = 'high'; const bx = w / 2 - v.x * v.k, by = h / 2 - v.y * v.k, T = S * v.k; x.drawImage(this.gruta ? this.base : this.folha, bx, by, T, T); if (!this.gruta) { x.drawImage(this.veu, bx, by, T, T); this.#tinta(x, em, bx, by, T); }
    const roda = (a, b, r, c, g) => { const [p, q] = em(a, b); x.strokeStyle = c; x.lineWidth = g; x.beginPath(); x.arc(p, q, r, 0, 7); x.stroke(); }, r = j.ermo.rumo(); if (r) { roda(r.x, r.z, 13, '#f3e7c8', 4.5); roda(r.x, r.z, 13, '#b3401c', 2.6); } if (this.sel) roda(this.sel.x, this.sel.z, 17, '#1f5d4d', 3);
    if (E.marca && !this.gruta) { const [p, q] = em(E.marca.x, E.marca.z); x.fillStyle = '#1f5d4d'; x.strokeStyle = '#f3e7c8'; x.lineWidth = 2; x.beginPath(); x.moveTo(p, q); x.bezierCurveTo(p - 14, q - 14, p - 7, q - 25, p, q - 25); x.bezierCurveTo(p + 7, q - 25, p + 14, q - 14, p, q); x.fill(); x.stroke(); }
    const s = j.heroi, c = j.cavalo; if (!s.sela && !naCave(s.p.x)) { const [p, q] = em(c.p.x, c.p.z); x.fillStyle = '#5a3320'; x.strokeStyle = '#f3e7c8'; x.lineWidth = 1.5; x.beginPath(); x.arc(p, q, 4.5, 0, 7); x.fill(); x.stroke(); } const [p, q] = em(s.p.x, s.p.z); x.save(); x.translate(p, q); x.rotate(-(s.sela ? c.rumo : s.rumo)); x.fillStyle = '#b3261c'; x.strokeStyle = '#f3e7c8'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -12); x.lineTo(8, 9); x.lineTo(0, 4); x.lineTo(-8, 9); x.closePath(); x.fill(); x.stroke(); x.restore();
    const cx = []; for (const n of [...this.l].sort((a, b) => (b.o === this.sel) - (a.o === this.sel) || b.peso - a.peso)) { const [a, b0] = em(n.x, n.z), b = n.k === 'c' ? b0 - 62 : b0, fora = a < -30 || a > w + 30 || b < -12 || b > h + 30, m = n.larg / 2, bate = !fora && cx.some((o) => Math.abs(o.a - a) < o.m + m && Math.abs(o.b - b) < 21); n.b.hidden = fora; n.b.classList.toggle('so', bate || n.k === 'q' || (v.k < 0.42 && n.peso < 5)); if (fora) continue; n.b.style.transform = `translate(${prende(a, m - 6, Math.max(m, w - m + 6)).toFixed(1)}px,${b.toFixed(1)}px)`; if (!bate && n.k !== 'q' && (v.k >= 0.42 || n.peso > 4)) cx.push({ a, b, m }); }
  }
}
