// BLOCO 7 — TEXTO NA TELA (o vídeo é sem voz): faixas de papel com palavra-chave em amarelo,
// carimbo de dia, painel de escolha (A), ficha de fato (B), bilhete, ponteiros e caixa de comentário.
// Tudo dentro da zona segura e grande o bastante para TV (23,8% do público assiste na TV).
(() => {
  const CREAM = '#fff4dc', YEL = '#ffc83a', PAPER = 'rgba(18,12,9,.86)';
  const strip = (c, w, yy, P, seed, col = PAPER) => { S.blob(c, [[-w / 2 - 34, yy - P * 0.62], [w / 2 + 34, yy - P * 0.68], [w / 2 + 30, yy + P * 0.58], [-w / 2 - 30, yy + P * 0.64]], 2, seed); S.fill(c, col); };
  // texto com *destaque*; quebra de linha com \n; encolhe para caber em 740 px
  S.card = (c, s, y, a = 1, sc = 1, px = 104, x0 = 540) => {
    if (!s || a <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(x0, y); c.scale(sc, sc); c.rotate(-0.018);
    s.split('\n').forEach((ln, li) => {
      const parts = ln.split('*'); c.font = S.font(px); let w = parts.reduce((m, p) => m + c.measureText(p).width, 0);
      const k = Math.min(1, 740 / w), P = px * k; c.font = S.font(P); w *= k; const yy = li * P * 1.18;
      strip(c, w, yy, P, 200 + li * 7); let xx = -w / 2; c.textAlign = 'left'; c.textBaseline = 'middle';
      parts.forEach((p, i) => { c.fillStyle = i % 2 ? YEL : CREAM; c.fillText(p, xx, yy + P * 0.05); xx += c.measureText(p).width; });
    });
    c.restore();
  };
  S.sub = (c, s, y, a = 1) => { if (!s || a <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(540, y); c.rotate(0.012);
    c.font = S.font(50); const w = Math.min(720, c.measureText(s).width); strip(c, w, 0, 56, 300, 'rgba(18,12,9,.72)');
    c.fillStyle = CREAM; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 3, 720); c.restore(); };
  S.stamp = (c, s, y, a = 1, sc = 1, col = '#c8302a', px = 130) => { if (a <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(540, y); c.scale(sc, sc); c.rotate(-0.07);
    c.font = S.font(px); const w = c.measureText(s).width + 70; S.blob(c, [[-w / 2, -px * 0.62], [w / 2, -px * 0.66], [w / 2 + 6, px * 0.6], [-w / 2 - 4, px * 0.64]], 2, 310); S.fill(c, col);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, px * 0.05); c.restore(); };

  // painel de escolha (versão A): pergunta + 2 cartões + barra de tempo
  S.choice = (c, D, ka, kb, timer, pick) => {
    const opt = (L, txt, y, k, col) => { if (k <= 0) return; c.save(); c.translate(S.lerp(L === 'A' ? -700 : 1780, 540, S.ease('back.out(1.6)')(k)), y);
      const on = pick === 'both' || (pick && pick.toUpperCase() === L);
      if (pick && !on) c.globalAlpha = 0.35;
      S.blob(c, [[-370, -70], [370, -74], [366, 70], [-366, 74]], 2, L === 'A' ? 320 : 330); S.fill(c, col);
      S.circ(c, -300, 0, 46, 1, 340); S.fill(c, '#fff4dc'); c.font = S.font(60); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(L, -300, 4);
      c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = S.font(58); c.fillText(txt, -230, 4, 580);
      if (pick && on) { c.font = S.font(70); c.fillStyle = YEL; c.fillText('✓', 300, 2); } c.restore(); };
    opt('A', D.a, 1010, ka, '#2f5fb0'); opt('B', D.b, 1180, kb, '#c8642a');
    if (timer !== undefined && timer < 1) { c.fillStyle = 'rgba(18,12,9,.7)'; c.fillRect(160, 1290, 720, 18); c.fillStyle = timer > 0.7 ? '#e04a3a' : YEL; c.fillRect(160, 1290, 720 * (1 - timer), 18); }
  };
  // ficha de fato (versão B): mesma área e peso visual da pergunta da versão A
  S.fact = (c, F, a = 1, sc = 1) => { if (a <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(540, 470); c.scale(sc, sc); c.rotate(-0.025);
    S.blob(c, [[-380, -130], [380, -136], [376, 130], [-372, 136]], 2, 350); S.fill(c, '#f3e6c8');
    c.fillStyle = 'rgba(200,190,150,.8)'; c.save(); c.rotate(0.2); c.fillRect(-60, -160, 120, 44); c.restore();
    c.font = S.font(36); c.fillStyle = '#c8302a'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('FATO', -340, -92);
    c.textAlign = 'center'; c.fillStyle = '#2a1a10'; c.font = S.font(78); c.fillText(F.q, 0, -12, 700); c.font = S.font(48); c.fillStyle = '#6a4a30'; c.fillText(F.s, 0, 70, 700); c.restore(); };

  // bilhete real do dia 17, com letra "à mão" (cada letra treme e gira um pouco)
  S.note = (c, x, y, sc, a, unfold) => { if (a <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(x, y); c.scale(sc * S.lerp(0.2, 1, unfold), sc); c.rotate(0.03);
    S.blob(c, [[-360, -170], [360, -180], [350, 170], [-356, 176]], 2, 360); S.fill(c, '#f6f0e0');
    c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -176); c.lineTo(0, 172); c.moveTo(-358, 0); c.lineTo(352, 0); c.stroke();
    c.fillStyle = '#c0201a'; c.font = 'italic ' + S.font(66); c.textBaseline = 'middle';
    [['Estamos bien en el', -70], ['refugio los 33.', 50]].forEach(([s, yy], li) => { let xx = -300; for (let i = 0; i < s.length; i++) { const ch = s[i];
      c.save(); c.translate(xx, yy + S.R(i, li) * 8); c.rotate((S.R(i, li + 5) - 0.5) * 0.14); c.fillText(ch, 0, 0); c.restore(); xx += c.measureText(ch).width * 1.02; } });
    c.restore(); };
  // ponteiro fino branco com nó circular e rótulo curto
  S.pointer = (c, ax, ay, lx, ly, label, a = 1) => { if (a <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.beginPath(); c.arc(ax, ay, 12, 0, 6.283); c.stroke(); c.beginPath(); c.moveTo(ax + (lx - ax) * 0.06, ay + (ly - ay) * 0.06); c.lineTo(lx, ly); c.stroke();
    c.font = S.font(44); const w = c.measureText(label).width, left = lx < ax; if (!left) lx = Math.min(lx, 880 - w - 30); else lx = Math.max(lx, 200 + w); c.fillStyle = 'rgba(18,12,9,.75)'; c.fillRect(left ? lx - w - 30 : lx, ly - 32, w + 30, 64);
    c.fillStyle = '#fff'; c.textAlign = left ? 'right' : 'left'; c.textBaseline = 'middle'; c.fillText(label, left ? lx - 15 : lx + 15, ly + 3); c.restore(); };
  // caixa de comentário genérica (sem marca de app); o herói digita uma resposta
  S.comment = (c, typed, a = 1, send = 0, t = 0) => { if (a <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); c.translate(0, (1 - S.ease('back.out(1.4)')(Math.min(1, a))) * 200);
    S.rrect(c, 110, 1160, 760, 120, 60); S.fill(c, '#fbf7ef'); S.circ(c, 180, 1220, 40, 1, 370); S.fill(c, '#f0bd4a'); c.fillStyle = '#d8342c'; c.fillRect(174, 1176, 12, 26);
    c.font = S.font(54); c.textAlign = 'left'; c.textBaseline = 'middle';
    if (typed) { c.fillStyle = '#1c120e'; c.fillText(typed, 245, 1222); if (Math.floor(t * 3) % 2) { c.fillRect(250 + c.measureText(typed).width, 1196, 5, 52); } }
    else { c.fillStyle = '#8a8070'; c.font = S.font(40); c.fillText('Escreva um comentário…', 245, 1222); }
    S.circ(c, 805, 1220, 40 + S.bump(send, 0.3, 0.7) * 10, 0, 380); S.fill(c, typed ? '#2f5fb0' : '#c8c0b0');
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(790, 1200); c.lineTo(828, 1220); c.lineTo(790, 1240); c.lineTo(798, 1220); c.fill(); c.restore(); };
})();
