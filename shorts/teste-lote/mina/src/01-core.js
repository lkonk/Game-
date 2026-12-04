// BLOCO 1 — NÚCLEO: canvas, utilidades, ruído determinístico (tudo é função do tempo, então dá para
// pular para qualquer segundo), traço à mão com tremor, cache de camadas, papel e vinheta.
(() => {
  const { W, H } = S;
  const cv = document.getElementById('c');
  const res = +(new URLSearchParams(location.search).get('res') || 1080);
  S.RES = Math.min(1, Math.max(0.5, res / 1080)); // ?res=720 deixa mais leve em celular fraco
  cv.width = Math.round(W * S.RES); cv.height = Math.round(H * S.RES);
  S.cv = cv; S.ctx = cv.getContext('2d', { alpha: false });

  S.clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  S.lerp = (a, b, k) => a + (b - a) * k;
  S.prog = (t, a, b) => S.clamp((t - a) / (b - a));
  S.R = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  S.per = (t, k, ph = 0) => Math.sin(2 * Math.PI * k * t / S.DUR + ph); // senoide que fecha o loop em DUR
  S.bump = (t, t0, d = 0.25) => { const k = (t - t0) / d; return k < 0 || k > 1 ? 0 : Math.sin(Math.PI * k); };
  S.bf = 0;                                                   // quadro atual da linha viva
  S.J = (i, a = 1) => (S.R(i, S.bf) - 0.5) * 2 * a;           // tremor do traço
  S.mk = (w, h, fn, sc = 1) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * sc); c.height = Math.ceil(h * sc);
    const x = c.getContext('2d'); x.scale(sc, sc); fn(x); return c; };

  // forma orgânica: polígono com cantos arredondados e tremor
  S.blob = (c, pts, j = 0, seed = 0) => {
    const n = pts.length, p = pts.map(([x, y], i) => [x + (j ? S.J(seed + i * 3.1, j) : 0), y + (j ? S.J(seed + i * 5.7, j) : 0)]);
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    c.beginPath(); const s0 = m(p[0], p[1]); c.moveTo(s0[0], s0[1]);
    for (let i = 1; i <= n; i++) { const a = p[i % n], e = m(a, p[(i + 1) % n]); c.quadraticCurveTo(a[0], a[1], e[0], e[1]); }
    c.closePath();
  };
  S.circ = (c, x, y, r, j = 0, seed = 0, n = 14) => S.blob(c, Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2, rr = r * (1 + (S.R(seed + i) - 0.5) * 0.04); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; }), j, seed);
  S.rock = (c, x, y, r, seed, j = 0) => S.blob(c, Array.from({ length: 7 }, (_, i) => {
    const a = i / 7 * Math.PI * 2 + S.R(seed, 1), rr = r * (0.7 + S.R(seed + i, 2) * 0.5); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8]; }), j, seed);
  S.rrect = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  S.fill = (c, col) => { c.fillStyle = col; c.fill(); };

  // papel: granulação pré-desenhada, deslocada a cada quadro da linha viva
  const grain = S.mk(256, 256, x => { const d = x.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = 110 + Math.random() * 40 + (Math.random() < 0.02 ? 60 : 0); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); });
  let pat = null;
  S.grain = (c, a = 0.07) => { pat = pat || c.createPattern(grain, 'repeat'); c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'overlay';
    c.translate(-(S.bf * 37) % 256, -(S.bf * 91) % 256); c.fillStyle = pat; c.fillRect(0, 0, W + 256, H + 256); c.restore(); };
  const vig = S.mk(W / 4, H / 4, x => { const g = x.createRadialGradient(W / 8, H / 8 * 0.95, H * 0.07, W / 8, H / 8, H * 0.19);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.72)'); x.fillStyle = g; x.fillRect(0, 0, W, H); });
  S.vignette = (c, a = 1) => { c.save(); c.globalAlpha = a; c.drawImage(vig, 0, 0, W, H); c.restore(); };

  // texto: fonte do canal (Roboto Condensed 800) com reserva para celular sem a fonte
  S.font = px => `800 ${px}px RC, 'Roboto Condensed', 'Arial Narrow', Arial, sans-serif`;
})();
