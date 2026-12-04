// BLOCO 2 — CÂMERA 2.5D: cada cena tem enquadramento de → para com easing do GSAP, câmera na mão
// (ruído lento que fecha o loop), chicote na entrada e tremor. Parallax: fundo 0.4, ação 1.0, frente 1.6.
(() => {
  const { W, H } = S;
  const cam = S.cam = { x: 540, y: 960, z: 1, r: 0, ox: 0, oy: 0, shake: 0 };
  const ez = {}, E = n => ez[n] || (ez[n] = gsap.parseEase(n));
  S.ease = E;

  S.camAt = (t, sc) => {
    const lt = t - sc.t0, k = E(sc.ease || 'sine.inOut')(S.clamp(lt / (sc.t1 - sc.t0))), [a, b] = sc.cam;
    cam.x = S.lerp(a[0], b[0], k) + S.per(t, 9) * 7 + S.per(t, 23, 1) * 2.5;
    cam.y = S.lerp(a[1], b[1], k) + S.per(t, 7, 2) * 6;
    cam.z = S.lerp(a[2], b[2], k) * (1 + S.per(t, 5, 0.5) * 0.006);
    cam.r = S.lerp(a[3] || 0, b[3] || 0, k) + S.per(t, 6, 3) * 0.004;
    cam.ox = 0; cam.oy = 0;
    if (sc.cut === 'whip' && lt < 0.24) cam.ox = (1 - E('expo.out')(lt / 0.24)) * (sc.dir || 1) * 520; // chicote
    const sh = sc.st.shake || 0; // tremor (tween do GSAP no estado da cena)
    if (sh) { cam.ox += (Math.sin(t * 61) + Math.sin(t * 37 + 1) * 0.6) * sh; cam.oy += (Math.cos(t * 53) + Math.sin(t * 29 + 2) * 0.6) * sh; }
  };
  S.zoomAt = d => 1 + (cam.z - 1) * d;
  S.layer = (c, d, fn) => {
    c.save(); const z = S.zoomAt(d);
    c.translate(W / 2 + cam.ox * d, H / 2 + cam.oy * d); c.rotate(cam.r * d); c.scale(z, z);
    c.translate(-(540 + (cam.x - 540) * d), -(960 + (cam.y - 960) * d)); fn(c); c.restore();
  };
  // ponto do mundo na tela (para âncoras de ponteiros e para o corte casado)
  S.toScreen = (x, y, d = 1) => { const z = S.zoomAt(d);
    return [W / 2 + cam.ox * d + (x - (540 + (cam.x - 540) * d)) * z, H / 2 + cam.oy * d + (y - (960 + (cam.y - 960) * d)) * z]; };
  // camada pré-desenhada (cache) posicionada no mundo
  S.img = (c, im, x, y, w, h) => c.drawImage(im, x, y, w, h);
})();
