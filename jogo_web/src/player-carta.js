// player-carta.js — o mapa: arrastar, ampliar, escolher um lugar, viajar, deixar uma marca. Na cripta mostra a planta do andar.
import { MAPA, LUGARES, LUGAR, naCave } from './core-mapa.js';
import { PERIGO } from './quest-itens.js';
import { prende } from './core.js';

const X = (a) => -MAPA.x0 - a, Z = (b) => MAPA.z0 + MAPA.lado - b, L = MAPA.lado, MAX = 4, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const BADALO = { abadia: 'Um senhor guarda aqui um badalo.', breu: 'Um senhor guarda aqui um badalo.', torre: 'Um senhor guarda aqui um badalo.', convento: 'Uma senhora do gelo dorme aqui.', fornalha: 'Quem mexe nas brasas não quer visitas.', reis: 'O último rei ainda está sentado.' };

export class Carta {
  /** `raiz` é o ecrã; `fecha` devolve ao jogo. A vista é o centro (x,y) em pontos do mapa e `k`, pixéis do ecrã por ponto. */
  constructor(jogo, raiz, fecha) {
    this.j = jogo; this.raiz = raiz; this.fecha = fecha; const q = (s) => raiz.querySelector(s); this.e = { folha: q('#folha'), c: q('#folha canvas'), nomes: q('#cn'), t: q('#lado h2'), x: q('#lt'), v: q('#cv1'), m: q('#cm') }; this.x = this.e.c.getContext('2d'); this.base = document.createElement('canvas'); this.base.width = this.base.height = L; this.v = { x: 512, y: 700, k: 0.8 }; this.l = []; this.sel = null; this.d = new Map();
    q('#cf').onclick = fecha; q('#c1').onclick = () => this.#zoom(1.5); q('#c2').onclick = () => this.#zoom(1 / 1.5); q('#c3').onclick = () => { this.#aqui(); this.desenha(); }; this.e.v.onclick = () => this.#viaja(); this.e.m.onclick = () => { this.j.p.ermo.marca = null; this.sel = null; this.#lado(); this.desenha(); };
    const f = this.e.folha; f.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; f.setPointerCapture(e.pointerId); this.d.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.anda = this.d.size > 1 ? 99 : 0; });
    f.addEventListener('pointermove', (e) => { const a = this.d.get(e.pointerId); if (!a) return; const l = [...this.d.values()], o = l.find((q) => q !== a); if (o) { const d0 = Math.hypot(a.x - o.x, a.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (d0 > 8) this.v.k *= d1 / d0; this.v.x -= (e.clientX - a.x) / 2 / this.v.k; this.v.y -= (e.clientY - a.y) / 2 / this.v.k; } else { this.v.x -= (e.clientX - a.x) / this.v.k; this.v.y -= (e.clientY - a.y) / this.v.k; } this.anda += Math.hypot(e.clientX - a.x, e.clientY - a.y); a.x = e.clientX; a.y = e.clientY; this.desenha(); });
    for (const n of ['pointerup', 'pointercancel']) f.addEventListener(n, (e) => { const a = this.d.get(e.pointerId); this.d.delete(e.pointerId); if (a && n === 'pointerup' && this.anda < 9) this.#toca(e.clientX, e.clientY); });
    f.addEventListener('wheel', (e) => { e.preventDefault(); this.#zoom(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY); }, { passive: false }); addEventListener('resize', () => { if (!raiz.hidden) this.desenha(); });
  }
  get min() { return Math.max(this.w, this.h) / L; }

  // ---------- Abrir ----------
  /** O ecrã já tem de estar à vista, para se saber o tamanho. */
  abre() {
    this.sel = null; this.gruta = this.j.cripta.dentro; if (this.gruta) this.pt = this.j.cripta.desenha(this.base.getContext('2d'), L); else { this.#nevoa(); this.pt = [X, Z]; } this.#mede(); this.v.k = this.gruta ? 0.62 : 0.85; this.#aqui(); this.#nomes(); this.#lado(); this.desenha();
  }
  #mede() { const r = this.e.folha.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (this.w === r.width && this.h === r.height && this.dpr === d) return; Object.assign(this, { w: r.width, h: r.height, dpr: d }); this.e.c.width = Math.round(r.width * d); this.e.c.height = Math.round(r.height * d); }
  #aqui() { const p = this.j.heroi.p; this.v.x = this.pt[0](p.x); this.v.y = this.pt[1](p.z); }
  /** Pergaminho por cima do que ainda não se pisou. */
  #nevoa() {
    const E = this.j.p.ermo, x = this.base.getContext('2d'), v = (this.veu ??= document.createElement('canvas')), n = L / 2; v.width = v.height = n; const y = v.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.drawImage(this.j.cena.terra.carta, 0, 0); y.fillStyle = '#4b3d2b'; y.fillRect(0, 0, n, n); y.globalCompositeOperation = 'destination-out';
    const abre = (a, b, r) => { a /= 2; b /= 2; r /= 2; const g = y.createRadialGradient(a, b, r * 0.35, a, b, r); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); y.fillStyle = g; y.fillRect(a - r, b - r, r * 2, r * 2); }; abre(X(0), Z(-62), 118); abre(X(0), Z(40), 90); for (const k in E.celas) abre(X(MAPA.x0 + ((k % 32) + 0.5) * 32), Z(MAPA.z0 + (((k / 32) | 0) + 0.5) * 32), 40); for (const l of LUGARES) if (E.vistos[l.id]) abre(X(l.x), Z(l.z), l.r + 40);
    x.globalAlpha = 0.94; x.imageSmoothingEnabled = true; x.drawImage(v, 0, 0, L, L); x.globalAlpha = 1;
  }
  /** Etiquetas: a cidade, os lugares conhecidos e o que há hoje na estrada. */
  #nomes() {
    const E = this.j.p.ermo, n = this.e.nomes; n.textContent = ''; this.l = []; if (this.gruta) return; const poe = (o) => { const b = el('button', o.k, o.nome); b.type = 'button'; b.onclick = () => { this.sel = o; this.#lado(); this.desenha(); }; n.append(b); this.l.push({ ...o, o, b, larg: 0 }); };
    poe({ id: null, nome: 'Portagem', x: 0, z: -4, k: 'f', peso: 9, diz: 'A cidade e a porta que guardas.' }); for (const l of LUGARES) { const f = E.acesos[l.id], v = E.vistos[l.id]; if (f || v || E.boatos[l.id]) poe({ id: l.id, nome: l.nome, x: l.x, z: l.z, k: f ? 'f' : v ? '' : 'b', peso: f ? 5 : v ? 3 : 2 }); } for (const m of this.j.caminho.marcas()) poe({ id: 0, nome: m.t, x: m.x, z: m.z, k: 'e', peso: 4, diz: 'Só está aqui hoje.' }); for (const q of this.l) q.larg = q.b.offsetWidth;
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
    if (this.gruta) { const o = j.cripta; t.textContent = 'Cripta da Sé'; x.textContent = `Andar ${o.E.andar} de 3. ${o.E.andar < 3 ? `Velas acesas: ${o.velas} de 3.` : ''} O dia espera lá em cima.`; return; }
    if (!s) { t.textContent = 'Terra da Portagem'; const n = LUGARES.filter((l) => E.vistos[l.id]).length; x.textContent = `${n} de ${LUGARES.length} lugares, ${Object.keys(E.acesos).length} fogueiras. ${E.marca ? 'A bússola segue a tua marca.' : 'Toca num nome para o veres, ou no chão para deixares uma marca.'}`; return; }
    t.textContent = s.nome; const l = LUGAR[s.id], h = j.heroi.p, d = Math.round(Math.hypot(s.x - h.x, s.z - h.z) / 10) * 10, f = []; if (s.diz) f.push(s.diz); if (l) { if (E.limpos[s.id]) f.push('Lugar limpo.'); else { f.push(`Perigo ${PERIGO[s.id]}.`); if (BADALO[s.id] && s.k !== 'b') f.push(BADALO[s.id]); } if (s.k === 'b') f.push('Só o conheces de ouvir falar.'); } f.push(`Fica a ${d} m.`);
    if (s.k === 'f') { const n = j.ermo.podeViajar(s.id); if (n) f.push(n); else v.hidden = false; } else if (l) f.push('Acende lá a fogueira para poderes viajar.'); x.textContent = f.join(' ');
  }
  desenha() {
    this.#mede(); const { x, v, w, h, dpr } = this, j = this.j, E = j.p.ermo, [PX, PZ] = this.pt; v.k = prende(v.k, this.min, MAX); const mx = w / 2 / v.k, my = h / 2 / v.k; v.x = prende(v.x, Math.min(mx, L / 2), Math.max(L - mx, L / 2)); v.y = prende(v.y, Math.min(my, L / 2), Math.max(L - my, L / 2)); const em = (a, b) => [(PX(a) - v.x) * v.k + w / 2, (PZ(b) - v.y) * v.k + h / 2];
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#2b2218'; x.fillRect(0, 0, this.e.c.width, this.e.c.height); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(this.base, w / 2 - v.x * v.k, h / 2 - v.y * v.k, L * v.k, L * v.k);
    const roda = (a, b, r, c, g) => { const [p, q] = em(a, b); x.strokeStyle = c; x.lineWidth = g; x.beginPath(); x.arc(p, q, r, 0, 7); x.stroke(); }, r = j.ermo.rumo(); if (r) { roda(r.x, r.z, 13, '#f3e7c8', 4.5); roda(r.x, r.z, 13, '#b3401c', 2.6); } if (this.sel) roda(this.sel.x, this.sel.z, 17, '#1f5d4d', 3);
    if (E.marca && !this.gruta) { const [p, q] = em(E.marca.x, E.marca.z); x.fillStyle = '#1f5d4d'; x.strokeStyle = '#f3e7c8'; x.lineWidth = 2; x.beginPath(); x.moveTo(p, q); x.bezierCurveTo(p - 14, q - 14, p - 7, q - 25, p, q - 25); x.bezierCurveTo(p + 7, q - 25, p + 14, q - 14, p, q); x.fill(); x.stroke(); }
    const s = j.heroi, c = j.cavalo; if (!s.sela && !naCave(s.p.x)) { const [p, q] = em(c.p.x, c.p.z); x.fillStyle = '#5a3320'; x.strokeStyle = '#f3e7c8'; x.lineWidth = 1.5; x.beginPath(); x.arc(p, q, 4.5, 0, 7); x.fill(); x.stroke(); } const [p, q] = em(s.p.x, s.p.z); x.save(); x.translate(p, q); x.rotate(-(s.sela ? c.rumo : s.rumo)); x.fillStyle = '#b3261c'; x.strokeStyle = '#f3e7c8'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -12); x.lineTo(8, 9); x.lineTo(0, 4); x.lineTo(-8, 9); x.closePath(); x.fill(); x.stroke(); x.restore();
    const cx = []; for (const n of [...this.l].sort((a, b) => (b.o === this.sel) - (a.o === this.sel) || b.peso - a.peso)) { const [a, b] = em(n.x, n.z), fora = a < -30 || a > w + 30 || b < -12 || b > h + 30, m = n.larg / 2, bate = !fora && cx.some((o) => Math.abs(o.a - a) < o.m + m && Math.abs(o.b - b) < 21); n.b.hidden = fora; n.b.classList.toggle('so', bate); if (fora) continue; n.b.style.transform = `translate(${prende(a, m - 6, Math.max(m, w - m + 6)).toFixed(1)}px,${b.toFixed(1)}px)`; if (!bate) cx.push({ a, b, m }); }
  }
}
