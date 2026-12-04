const HX = 340;
// Curto 5 v4 — Chernobyl no padrão novo (título no quadro 1, duas escolhas com cronômetro de 2 s, final de votação aberta, loop).
const M = { L1: 0, crash: 1.41, expl: 3.54, blue: 4.6, L2: 5.56, L3: 8.42, km: 9.9, L4: 11.39, a1: 12.35, b1: 14.9, t1: 18.25, rev1: 20.25,
  rad: 21.85, cheiro: 22.48, dor: 23.74, metal: 24.97, ponte: 27.01, poeira: 28.45, esf: 30.31, espera: 32.54, manha: 33.49, nada: 35.95,
  dia2: 37.63, mil: 38.71, alto: 40.66, tres: 43.3, L10: 44.71, a2: 45.76, b2: 48.97, t2: 51.85, rev2: 53.85, leite: 55.45, iodo: 56.25, tir: 57.6,
  L12: 59.43, sob: 61.92, L13: 62.94, quar: 64.5, vazia: 65.88, L14: 67.83, qual: 69.69, coment: 72.36, mais: 73.71, END: 75.46 };
const DUR = 76.8, LOOP = DUR - 1.35;
const D1 = { L: M.L4, a: M.a1, b: M.b1, t: M.t1, rev: M.rev1, title: 'ESCOLHA 1', sub: 'O céu brilha azul. O que você faz?', A: ['Ficar em casa', 'e lavar o corpo'], B: ['Subir na ponte', 'e ver o fogo de perto'], iconA: 'home', iconB: 'bridge', ok: 'A', bigEnd: 0.6 };
const D2 = { L: M.L10, a: M.a2, b: M.b2, t: M.t2, rev: M.rev2, title: 'ESCOLHA 2', sub: 'Evacuação. O que vai na mochila?', A: ['Leite e comida', 'da geladeira'], B: ['Obedecer: só', 'os documentos'], iconA: 'milk', iconB: 'doc', ok: 'B', bigEnd: 0.6 };
const TAGS = [
  ['PRIPYAT · 26 ABR 1986', 5.6, 8.3, '#ffd23a'], 
  ['SEM CHEIRO', M.cheiro, M.dor - 0.05, '#a8ffb8'], ['SEM DOR', M.dor, M.metal - 0.1, '#a8ffb8'],
  ['GOSTO DE METAL', M.metal + 0.1, M.ponte - 0.1, '#c8d4e0'],
  ['MANHÃ: AULAS NORMAIS', M.manha + 0.1, M.nada - 0.1, '#ffd23a'], ['NENHUM ALERTA', M.nada + 0.1, M.dia2 - 0.1, '#ff6a6a'], ['27 DE ABRIL · DIA 2', M.dia2 + 0.05, M.mil - 0.05, '#ffd23a'],
  ['SÓ OS DOCUMENTOS', 41.6, 43.2], ['VOCÊ SOBREVIVEU', M.sob, M.L13 - 0.1, '#7fffa0'],
  ['PRIPYAT CONTINUA VAZIA', M.vazia + 0.05, M.L14 - 0.1],
];
function years(c, t, t0, tq, t1) {
  if (t < t0 || t > t1) return; const k = Math.min(eob((t - t0) / 0.2), clamp((t1 - t) / 0.2));
  c.save(); c.translate(HX, 400); c.scale(k, k); T(c, '3 DIAS', 0, 0, 104, '#efe4cf');
  if (t > tq) { const s = clamp((t - tq) / 0.18); c.lineCap = 'round'; for (const [col, lw] of [['#000', 22], ['#e0262f', 13]]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(-160, 12); c.lineTo(-160 + 320 * s, -12); c.stroke(); } }
  c.restore();
  if (t > tq + 0.1) { const k2 = Math.min(eob((t - tq - 0.1) / 0.22), clamp((t1 - t) / 0.2)); c.save(); c.translate(HX, 540); c.rotate(-0.04); c.scale(k2, k2); T(c, '40 ANOS', 0, 0, 132, '#e0262f'); c.restore(); }
  if (t > tq + 0.5) { const k3 = Math.min(eob((t - tq - 0.5) / 0.2), clamp((t1 - t) / 0.2)); c.save(); c.translate(HX, 640); c.scale(k3, k3); T(c, '1986 → 2026', 0, 0, 50, '#fff'); c.restore(); }
}
function coverTitle(c, a) {
  if (a <= 0) return; c.save(); c.globalAlpha = clamp(a);
  fitT(c, 'CHERNOBYL', W / 2 - 20, 300, 104, '#f4c24e', 560); T(c, '1986', W / 2 - 20, 376, 54, '#ffffff');
  c.restore();
}
function vote(c, t) {
  if (t < M.L14 + 0.2 || t > LOOP) return; const k = Math.min(eob((t - M.L14 - 0.2) / 0.25), clamp((LOOP - t) / 0.2));
  c.save(); c.translate(W / 2 - 20, 330); c.scale(k, k); T(c, 'VOCÊ ESCOLHE', 0, 0, 74, '#fff'); T(c, 'O PRÓXIMO DESASTRE', 0, 70, 46, '#f4c24e'); c.restore();
  if (t > M.qual) for (let i = 0; i < 3; i++) { const t0 = M.qual + i * 0.18, kk = Math.min(eob((t - t0) / 0.25), clamp((LOOP - t) / 0.2)); if (kk <= 0) continue;
    const x = 140 + i * 200, y = 625 + Math.sin(t * 3 + i) * 8;
    c.save(); c.translate(x - 20, y); c.rotate((i - 1) * 0.08); c.scale(kk, kk); rr(c, -78, -96, 156, 192, 18); c.fillStyle = 'rgba(8,13,14,.9)'; c.fill(); c.lineWidth = 4; c.strokeStyle = 'rgba(150,230,205,.8)'; c.stroke();
    T(c, '?', 0, 6, 120, ['#5aa8ff', '#f4c24e', '#ff7a6a'][i]); c.restore(); }
  if (t > M.coment) { const kk = Math.min(eob((t - M.coment) / 0.25), clamp((LOOP - t) / 0.2)), n = clamp(Math.floor((t - M.coment - 0.3) / 0.12) + 1, 0, 12), s = 'Eu quero ver…'.slice(0, Math.max(0, n));
    c.save(); c.translate(W / 2 - 20, 792); c.scale(kk, kk); rr(c, -260, -38, 520, 76, 38); c.fillStyle = 'rgba(8,13,14,.92)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(150,230,205,.8)'; c.stroke();
    c.font = '700 34px RC'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = s ? '#fff' : '#7a8a86'; c.fillText(s || 'Comente aqui…', -226, 2);
    if (Math.floor(t * 3) % 2 === 0) { const cw = c.measureText(s).width; c.fillStyle = '#fff'; c.fillRect(-222 + cw, -20, 4, 40); }
    c.beginPath(); c.arc(214, 0, 30, 0, 7); c.fillStyle = '#e0423a'; c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(202, -14); c.lineTo(230, 0); c.lineTo(202, 14); c.closePath(); c.fill(); c.restore(); }
  if (t > M.mais) stamp(c, t, M.mais, LOOP, 'O MAIS PEDIDO VIRA EPISÓDIO', { y: 478, px: 40, color: '#4fe08a', rot: -0.06 });
}
