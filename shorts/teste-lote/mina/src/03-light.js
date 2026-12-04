// BLOCO 3 — LUZ E ATMOSFERA (ideias de luz, profundidade e desempenho do threejs-skills, em 2D):
// feixe volumétrico aditivo, brilho por sprite em cache, escuridão com furo de luz, névoa por
// profundidade (perspectiva aérea) e poeira em suspensão. Nada de filtro de blur por quadro.
(() => {
  const spr = {};
  // sprite de brilho em cache por cor (desenhar imagem é muito mais barato que criar gradiente)
  const glowSpr = col => spr[col] || (spr[col] = S.mk(128, 128, x => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(0.25, `rgba(${col},.45)`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
  S.glow = (c, x, y, r, col = '255,210,140', a = 1) => {
    if (a <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a);
    c.drawImage(glowSpr(col), x - r, y - r, r * 2, r * 2); c.restore(); };

  // feixe da lanterna do capacete: cone aditivo que some com a distância
  S.beam = (c, x, y, ang, len = 900, spread = 0.32, a = 0.5, col = '255,214,150') => {
    if (a <= 0) return; c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 10, x, y, len);
    g.addColorStop(0, `rgba(${col},${0.55 * a})`); g.addColorStop(0.45, `rgba(${col},${0.16 * a})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(x, y);
    c.arc(x, y, len, ang - spread, ang + spread); c.closePath(); c.fill(); c.restore();
    S.glow(c, x, y, 70, col, a * 0.9);
  };

  // escuridão da mina: tudo escuro, menos um círculo de luz (fica no espaço do mundo, segue a câmera)
  S.dark = (c, x, y, r, a = 0.8, col = '6,4,3') => {
    c.save(); const g = c.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`);
    c.fillStyle = g; c.fillRect(x - 6000, y - 6000, 12000, 12000); c.restore(); };

  // névoa entre camadas: quanto mais longe, mais lavado (perspectiva aérea)
  S.haze = (c, a, col = '110,80,55') => { if (a <= 0) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(${col},${a})`;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); };

  // poeira em suspensão: posição é função do tempo (dá para pular cenas e renderizar quadro a quadro)
  S.motes = (c, t, n, x0, y0, w, h, a = 0.6, fall = 30, seed = 1, col = '255,226,180') => {
    c.save(); c.fillStyle = `rgba(${col},${a})`;
    for (let i = 0; i < n; i++) {
      const sp = 0.5 + S.R(i, seed) * 0.9, x = x0 + S.R(i, seed + 1) * w + Math.sin(t * 0.7 * sp + i) * 22;
      const y = y0 + ((S.R(i, seed + 2) * h + t * fall * sp) % h), r = 1.5 + S.R(i, seed + 3) * 3.5;
      c.globalAlpha = 0.4 + 0.6 * S.R(i, seed + 4); c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
    }
    c.restore();
  };
})();
