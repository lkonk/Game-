/* Zona segura para vídeos verticais 1080x1920 (YouTube Shorts, TikTok, Reels).
 * Copie este bloco para o script da animação. Coordenadas no espaço do quadro 1080x1920.
 *
 *   ┌──────────────── 1080 ────────────────┐
 *   │  20% topo livre (0–384)              │  ← título do canal, busca, abas
 *   ├───────────────────────────┬──────────┤
 *   │  BOX (conteúdo)           │ 15%      │  ← curtir, comentar, compartilhar
 *   │  x 54–888 · y 408–1416    │ direita  │
 *   │                           │ livre    │
 *   ├───────────────────────────┴──────────┤
 *   │  25% base livre (1440–1920)          │  ← legenda, nome, música, barra
 *   └──────────────────────────────────────┘
 */
const SAFE = {l:0, r:918, t:384, b:1440};              // limite das zonas livres (20% topo, 25% base, 15% direita)
const BOX  = {l:54, r:888, t:408, b:1416};             // onde vai o conteúdo importante: folga de 24–30 px
const CX   = (BOX.l + BOX.r) / 2;                      // centro horizontal do conteúdo (471), não 540
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

/* Texto em Canvas: centralizado na BOX, encolhe para caber na largura e fica dentro da altura. */
function safeText(ctx, text, y, size, font = s => `900 ${s}px Cinzel, Georgia, serif`){
  y = clampN(y, BOX.t + size * .62, BOX.b - size * .62);
  ctx.font = font(size);
  const w = ctx.measureText(text).width, maxW = BOX.r - BOX.l - 40;
  const k = Math.min(1, maxW / w);
  ctx.save(); ctx.translate(CX, y); ctx.scale(k, k);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 0);
  ctx.restore();
  return {y, k};
}

/* Personagem: dada a altura total (da cabeça/crista aos pés) e a meia-largura (capa, braços) em
 * unidades locais, devolve x, y (pés) e escala que garantem a figura inteira dentro da BOX. */
function safeFigure(x, feetY, s, height = 790, halfW = 235){
  feetY = Math.min(feetY, BOX.b);
  if (feetY - height * s < BOX.t) s = (feetY - BOX.t) / height;
  x = clampN(x, BOX.l + halfW * s, BOX.r - halfW * s);
  return {x, y:feetY, s};
}

/* Retângulo (cartão, cronômetro, painel) preso à BOX. */
function safeRect(r){
  const w = Math.min(r.w, BOX.r - BOX.l), h = Math.min(r.h, BOX.b - BOX.t);
  return {x:clampN(r.x, BOX.l, BOX.r - w), y:clampN(r.y, BOX.t, BOX.b - h), w, h};
}

/* Sobreposição de verificação: abra a página com #safe para ver as zonas. */
const SHOW_SAFE = /safe/.test(location.hash);
function drawSafeOverlay(ctx, W = 1080, H = 1920){
  if (!SHOW_SAFE) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(255,0,60,.28)';
  ctx.fillRect(0, 0, W, SAFE.t); ctx.fillRect(0, SAFE.b, W, H - SAFE.b); ctx.fillRect(SAFE.r, SAFE.t, W - SAFE.r, SAFE.b - SAFE.t);
  ctx.strokeStyle = '#3ddc84'; ctx.lineWidth = 4; ctx.setLineDash([16, 10]);
  ctx.strokeRect(BOX.l, BOX.t, BOX.r - BOX.l, BOX.b - BOX.t);
  ctx.restore();
}

/* Para animações em DOM/SVG (quadro #box de 1080x1920), as mesmas regras em CSS:
 *   .title { left:54px; right:192px; text-align:center; }   // 1080-888 = 192
 *   e mantenha top entre 408 e 1416 menos a altura do elemento.
 */
