// Camada 2D por cima do 3D: etiquetas, decisões A/B com cronômetro, contador, carimbos e CTA.
// Tudo dentro da zona segura: topo 20% (y > 256), base 25% (y < 960), direita 16% (x < 605).
const W = 720, H = 1280, SAFE_R = 600;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eob = (k) => { k = clamp(k); const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }; // easeOutBack
const F = (px) => `700 ${px}px Cap, sans-serif`;

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function txt(ctx, s, x, y, px, fill = '#fff', stroke = 6, align = 'center') {
  ctx.font = F(px); ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.lineWidth = stroke; ctx.strokeStyle = '#000'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function fitPx(ctx, s, px, maxW) { ctx.font = F(px); const w = ctx.measureText(s).width; return w > maxW ? px * maxW / w : px; }
// visibilidade com entrada elástica e saída rápida
function vis(t, t0, t1, ain = 0.18, aout = 0.15) { if (t < t0 || t > t1) return 0; return Math.min(eob((t - t0) / ain), clamp((t1 - t) / aout)); }

// etiqueta tipo "pílula" (datas, nomes de lugar)
export function tag(ctx, t, t0, t1, s, { y = 330, color = '#fff', bg = '#14161c', px = 44, rot = -0.02 } = {}) {
  const k = vis(t, t0, t1); if (k <= 0) return;
  ctx.save(); ctx.translate(W / 2 - 30, y); ctx.rotate(rot); ctx.scale(k, k); ctx.globalAlpha = clamp(k * 1.5);
  const p = fitPx(ctx, s, px, 470); ctx.font = F(p); const w = ctx.measureText(s).width + 56, h = p + 30;
  rr(ctx, -w / 2 + 6, -h / 2 + 8, w, h, h / 2); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();
  rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.stroke();
  txt(ctx, s, 0, 2, p, color, 0);
  ctx.restore();
}
// carimbo grande inclinado
export function stamp(ctx, t, t0, t1, s, { y = 470, color = '#e0262f', px = 110, rot = -0.12 } = {}) {
  if (t < t0 || t > t1) return; const k = clamp((t - t0) / 0.12), sc = 1 + (1 - k) * 1.6;
  ctx.save(); ctx.translate(W / 2 - 30, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = k * clamp((t1 - t) / 0.15);
  const p = fitPx(ctx, s, px, 460); ctx.font = F(p); const w = ctx.measureText(s).width + 50, h = p + 26;
  ctx.lineWidth = 10; ctx.strokeStyle = color; rr(ctx, -w / 2, -h / 2, w, h, 16); ctx.stroke();
  txt(ctx, s, 0, 4, p, color, 0);
  ctx.restore();
}
export function bigWord(ctx, t, t0, t1, s, { y = 440, color = '#fff', px = 130 } = {}) {
  const k = vis(t, t0, t1, 0.2); if (k <= 0) return;
  ctx.save(); ctx.translate(W / 2 - 30, y); ctx.scale(k, k); const p = fitPx(ctx, s, px, 500); txt(ctx, s, 0, 0, p, color, 12); ctx.restore();
}
// título da capa (quadro 0): "1986:" e "CHERNOBYL" por volta de 48% da altura
export function thumb(ctx, t, t0, t1, top = '1986:', big = 'CHERNOBYL', col = '#7fd8ff') {
  const k = t0 <= 0.001 && t < 0.4 ? 1 : vis(t, t0, t1, 0.2, 0.25); if (k <= 0) return;
  ctx.save(); ctx.translate(W / 2 - 30, 0);
  ctx.globalAlpha = clamp(k * 1.4);
  ctx.save(); ctx.translate(0, 560); ctx.scale(k, k); txt(ctx, top, 0, 0, 84, '#efe4cf', 14); ctx.restore();
  ctx.save(); ctx.translate(0, 650); ctx.rotate(-0.03); ctx.scale(k, k); const p = fitPx(ctx, big, 120, 540); txt(ctx, big, 0, 0, p, col, 16); ctx.restore();
  ctx.restore();
}

/* ---------- decisões A/B ---------- */
function card(ctx, x, y, w, h, letter, lines, k, state = 0, hot = 0) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(k, k); ctx.translate(-w / 2, -h / 2); ctx.globalAlpha = clamp(k * 1.5);
  rr(ctx, 6, 9, w, h, 26); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();
  rr(ctx, 0, 0, w, h, 26); ctx.fillStyle = state === 2 ? '#3a3a3a' : '#fbf6ea'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = state === 1 ? '#2fc45a' : '#000'; if (state === 1) ctx.lineWidth = 10; ctx.stroke();
  const bc = letter === 'A' ? '#2f7fe0' : '#f0a020';
  ctx.beginPath(); ctx.arc(62, h / 2, 40 + hot * 4, 0, Math.PI * 2); ctx.fillStyle = bc; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.stroke();
  txt(ctx, letter, 62, h / 2 + 3, 54, '#fff', 6);
  const lh = 40, y0 = h / 2 - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => { ctx.font = F(34); const p = fitPx(ctx, l, 34, w - 140); txt(ctx, l, 122, y0 + i * lh + 2, p, state === 2 ? '#999' : '#15120e', 0, 'left'); });
  if (state === 1) { ctx.lineWidth = 16; ctx.strokeStyle = '#000'; ctx.lineCap = 'round'; const cx = w - 60, cy = h / 2; ctx.beginPath(); ctx.moveTo(cx - 28, cy); ctx.lineTo(cx - 6, cy + 24); ctx.lineTo(cx + 32, cy - 26); ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = '#2fc45a'; ctx.stroke(); }
  if (state === 2) { ctx.lineCap = 'round'; for (const [c, lw] of [['#000', 18], ['#e0262f', 11]]) { ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(w - 90, h / 2 - 30); ctx.lineTo(w - 30, h / 2 + 30); ctx.moveTo(w - 30, h / 2 - 30); ctx.lineTo(w - 90, h / 2 + 30); ctx.stroke(); } }
  ctx.restore();
}
// D = { L, a, b, t, rev, title, A:[...], B:[...], ok:'A'|'B' }
export function decision(ctx, t, D) {
  const X = 40, CW = SAFE_R - X, CH = 150;
  if (t >= D.L && t < D.rev + 1.6) {
    // faixa "ESCOLHA 1"
    const k = vis(t, D.L, D.rev, 0.2, 0.2);
    if (k > 0) { ctx.save(); ctx.translate(X + CW / 2, 300); ctx.rotate(-0.025); ctx.scale(k, k); rr(ctx, -200, -40, 400, 80, 18); ctx.fillStyle = '#e0262f'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.stroke(); txt(ctx, D.title, 0, 3, 50, '#fff', 0); ctx.restore(); }
  }
  const timer = t >= D.t && t < D.rev;
  const revealed = t >= D.rev;
  const stA = revealed ? (D.ok === 'A' ? 1 : 2) : 0, stB = revealed ? (D.ok === 'B' ? 1 : 2) : 0;
  // posição dos cartões: sozinho em cima durante a própria cena; os dois no cronômetro e na revelação
  const both = t >= D.t;
  const kA = vis(t, D.a, D.rev + 1.4, 0.2, 0.2), kB = vis(t, D.b, D.rev + 1.4, 0.2, 0.2);
  const yA = both ? 360 : 790, yB = 790;
  if (!both) { if (t < D.b) card(ctx, X, yA, CW, CH, 'A', D.A, kA); else card(ctx, X, yB, CW, CH, 'B', D.B, kB); }
  else {
    const hot = timer ? 0.5 + 0.5 * Math.sin(t * 18) : 0;
    card(ctx, X, yA, CW, CH, 'A', D.A, revealed && D.ok !== 'A' ? kA * 0.92 : kA, stA, hot);
    card(ctx, X, yB, CW, CH, 'B', D.B, revealed && D.ok !== 'B' ? kB * 0.92 : kB, stB, hot);
  }
  if (timer) {
    const left = D.rev - t, tot = D.rev - D.t, k = vis(t, D.t, D.rev, 0.15, 0.08);
    ctx.save(); ctx.translate(X + CW / 2, 640); ctx.scale(k, k);
    ctx.beginPath(); ctx.arc(0, -10, 92, 0, Math.PI * 2); ctx.fillStyle = 'rgba(10,10,14,.85)'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -10, 76, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / tot)); ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.strokeStyle = left < 0.8 ? '#e0262f' : '#ffd23a'; ctx.stroke();
    txt(ctx, String(Math.max(1, Math.ceil(left))), 0, -6, 84, '#fff', 8);
    const pul = 1 + 0.06 * Math.sin(t * 14);
    ctx.save(); ctx.translate(0, 112); ctx.scale(pul, pul); txt(ctx, 'ESCOLHA AGORA!', 0, 0, 50, '#ffd23a', 10); ctx.restore();
    ctx.restore();
  }
}

// contador "1.000+ ÔNIBUS"
export function counter(ctx, t, t0, t1, n, label, { y = 330 } = {}) {
  const k = vis(t, t0, t1); if (k <= 0) return;
  const v = Math.round(n * clamp((t - t0) / 1.0) ** 0.6);
  const s = v.toLocaleString('pt-BR') + (v >= n ? '+' : '');
  ctx.save(); ctx.translate(W / 2 - 30, y); ctx.scale(k, k); txt(ctx, s, 0, 0, 96, '#ffd23a', 12); txt(ctx, label, 0, 74, 44, '#fff', 9); ctx.restore();
}

// "3 DIAS" riscado vira "40 ANOS"
export function years(ctx, t, t0, tq, t1) {
  if (t < t0 || t > t1) return;
  const k1 = vis(t, t0, t1, 0.2, 0.2);
  ctx.save(); ctx.translate(W / 2 - 30, 400); ctx.scale(k1, k1); txt(ctx, '3 DIAS', 0, 0, 104, '#efe4cf', 12);
  if (t > tq) { const s = clamp((t - tq) / 0.18); ctx.lineCap = 'round'; for (const [c, lw] of [['#000', 22], ['#e0262f', 13]]) { ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(-190, 12); ctx.lineTo(-190 + 380 * s, -12); ctx.stroke(); } }
  ctx.restore();
  if (t > tq + 0.1) { const k = vis(t, tq + 0.1, t1, 0.22, 0.2); ctx.save(); ctx.translate(W / 2 - 30, 540); ctx.rotate(-0.04); ctx.scale(k, k); txt(ctx, '40 ANOS', 0, 0, 132, '#e0262f', 14); ctx.restore(); }
  if (t > tq + 0.5) { const k = vis(t, tq + 0.5, t1, 0.2, 0.2); ctx.save(); ctx.translate(W / 2 - 30, 640); ctx.scale(k, k); txt(ctx, '1986 → 2026', 0, 0, 50, '#fff', 9); ctx.restore(); }
}

// caixa de comentário com a mão do herói digitando IODO
export function commentBox(ctx, t, t0, tType, t1, WORD = 'IODO') {
  const k = vis(t, t0, t1, 0.2, 0.2); if (k <= 0) return;
  const X = 50, Y = 590, Wd = SAFE_R - X, Hh = 96;
  ctx.save(); ctx.translate(X + Wd / 2, Y + Hh / 2); ctx.scale(k, k); ctx.translate(-Wd / 2, -Hh / 2);
  txt(ctx, 'COMENTA:', 6, -40, 40, '#ffd23a', 8, 'left');
  rr(ctx, 6, 9, Wd, Hh, Hh / 2); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();
  rr(ctx, 0, 0, Wd, Hh, Hh / 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.stroke();
  const n = clamp(Math.floor((t - tType) / 0.16) + 1, 0, WORD.length), word = WORD.slice(0, t < tType ? 0 : n);
  if (!word) txt(ctx, 'Adicione um comentário…', 40, Hh / 2 + 2, 32, '#9a9a9a', 0, 'left');
  else txt(ctx, word, 40, Hh / 2 + 3, 58, '#15120e', 0, 'left');
  ctx.font = F(58); const cw = word ? ctx.measureText(word).width : 0;
  if (Math.floor(t * 3) % 2 === 0 && n < WORD.length) { ctx.fillStyle = '#15120e'; ctx.fillRect(44 + cw, 24, 5, 50); }
  const sent = t > tType + WORD.length * 0.16 + 0.15;
  ctx.beginPath(); ctx.arc(Wd - 50, Hh / 2, 32, 0, Math.PI * 2); ctx.fillStyle = sent ? '#2fc45a' : '#e0262f'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(Wd - 62, Hh / 2 - 16); ctx.lineTo(Wd - 30, Hh / 2); ctx.lineTo(Wd - 62, Hh / 2 + 16); ctx.closePath(); ctx.fill();
  // dedo do herói (pele escura, contorno preto) tocando as teclas
  if (t >= tType - 0.3 && t < tType + WORD.length * 0.16 + 0.5) {
    const tEnd = tType + WORD.length * 0.16; const tap = t < tEnd ? Math.abs(Math.sin((t - tType) * Math.PI / 0.16)) : 0;
    const fx = t < tEnd ? 60 + cw + 30 : Wd - 50, fy = Hh + 30 + tap * 26;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(-0.35);
    rr(ctx, -26, 0, 52, 150, 26); ctx.fillStyle = '#433d4c'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.stroke();
    rr(ctx, -14, 10, 28, 30, 12); ctx.fillStyle = '#6a6474'; ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
export function flash(ctx, t, t0, d = 0.25, color = '255,255,255', peak = 0.85) {
  if (t < t0 || t > t0 + d) return; ctx.fillStyle = `rgba(${color},${peak * (1 - (t - t0) / d)})`; ctx.fillRect(0, 0, W, H);
}
// pergunta do gancho em texto grande, já inteira no quadro 1 (acima do rosto, dentro da zona segura)
export function hookQ(ctx, t, t0, t1, lines, sub = '', col = '#ffd23a') {
  const k = t0 <= 0.001 && t < 0.4 ? 1 : vis(t, t0, t1, 0.2, 0.25); if (k <= 0) return;
  ctx.save(); ctx.translate(W / 2 - 30, 0); ctx.globalAlpha = clamp(k * 1.4);
  const px = Math.min(...lines.map(l => fitPx(ctx, l, 78, 520)));
  lines.forEach((l, i) => { ctx.save(); ctx.translate(0, 300 + i * (px + 2)); ctx.rotate(-0.025); ctx.scale(k, k); txt(ctx, l, 0, 0, px, i === lines.length - 1 ? col : '#fff', 14); ctx.restore(); });
  if (sub) { ctx.save(); ctx.translate(0, 300 + lines.length * (px + 2) - 2); ctx.scale(k, k); txt(ctx, sub, 0, 0, 50, '#efe4cf', 10); ctx.restore(); }
  ctx.restore();
}
