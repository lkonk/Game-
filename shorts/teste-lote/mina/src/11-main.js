// BLOCO 11 — MONTAGEM: linha do tempo mestre do GSAP (pausada e posicionada a cada quadro, então é
// determinística), texto padrão das cenas, revisão de enquadramento, controles e gravação.
(() => {
  const { W, H } = S, c = S.ctx, $ = id => document.getElementById(id);
  const tl = gsap.timeline({ paused: true });
  const IR = { immediateRender: false };
  for (const s of S.SCENES) { const st = s.st, sh = S.SHOT[s.id];
    if (s.id === 's01') Object.assign(st, { ta: 1, ts: 1 }); // quadro 1 já com texto (gancho em 0 s)
    else tl.fromTo(st, { ta: 0, ts: 1.7 }, { ta: 1, ts: 1, duration: 0.32, ease: 'back.out(2.2)', ...IR }, s.loop ? S.DUR - 0.75 : s.t0);
    tl.fromTo(st, { sa: 0 }, { sa: 1, duration: 0.25, ...IR }, s.t0 + 0.45);
    if (s.choice) { tl.fromTo(st, { ca: 0 }, { ca: 1, duration: 0.45, ...IR }, s.t0 + 0.1); tl.fromTo(st, { cb: 0 }, { cb: 1, duration: 0.45, ...IR }, s.t0 + 0.3);
      tl.fromTo(st, { tm: 0 }, { tm: 1, duration: s.t1 - s.t0 - 0.5, ease: 'none', ...IR }, s.t0 + 0.5); }
    if (s.fact) tl.fromTo(st, { fa: 0, fs: 1.3 }, { fa: 1, fs: 1, duration: 0.35, ease: 'back.out(2)', ...IR }, s.t0 + 0.1);
    if (s.day) tl.fromTo(st, { da: 0, ds: 2.2 }, { da: 1, ds: 1, duration: 0.3, ease: 'back.out(1.8)', ...IR }, s.t0);
    if (sh.tl) sh.tl(tl, st, s);
  }
  tl.set({}, {}, S.DUR);

  function ui(t, lt, st, s, sh) {
    if (s.choice) { S.card(c, s.choice.q, 430, st.ca ?? 0, 1, 84); S.choice(c, s.choice, st.ca ?? 0, st.cb ?? 0, st.tm ?? 0, null); }
    if (s.fact) S.fact(c, s.fact, st.fa ?? 0, st.fs ?? 1);
    if (s.day) S.stamp(c, 'DIA ' + s.day, 450, st.da ?? 0, st.ds ?? 1);
    if (s.text) S.card(c, s.text, 430, st.ta ?? 0, st.ts ?? 1, s.text.includes('\n') ? 92 : 104);
    if (s.sub) S.sub(c, s.sub, (s.day || s.count) ? 610 : 560, st.sa ?? 0);
    if (sh.ui) sh.ui(c, t, lt, st, s);
  }
  let fps = 60, lastF = performance.now();
  function review(t, s) { // revisão de enquadramento (?debug=1 ou botão Revisão)
    const B = S.SAFE; c.save(); c.strokeStyle = 'rgba(0,255,160,.9)'; c.lineWidth = 3; c.setLineDash([16, 10]); c.strokeRect(B.l, B.t, B.r - B.l, B.b - B.t);
    c.setLineDash([]); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
    for (const k of [1, 2]) { c.beginPath(); c.moveTo(W * k / 3, 0); c.lineTo(W * k / 3, H); c.moveTo(0, H * k / 3); c.lineTo(W, H * k / 3); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(0, 0, W, 200); c.fillStyle = '#0f8'; c.font = '600 34px monospace'; c.textAlign = 'left'; c.textBaseline = 'top';
    c.fillText(`${s.id} [${S.VAR}] ${s.cut}  t=${t.toFixed(2)}  ${fps.toFixed(0)} qps`, 24, 24); c.fillStyle = '#fff'; c.font = '500 28px monospace';
    c.fillText('→ ' + (s.link || ''), 24, 80, W - 48); c.fillText(`cam ${S.cam.x.toFixed(0)},${S.cam.y.toFixed(0)} z${S.cam.z.toFixed(2)}`, 24, 130); c.restore(); }

  S.render = t => {
    t = S.clamp(t, 0, S.DUR - 1e-4); tl.time(t, false); S.bf = Math.floor(t * S.BOIL);
    const s = S.sceneAt(t), sh = S.SHOT[s.id], lt = t - s.t0, st = s.st;
    S.camAt(t, s); c.setTransform(S.RES, 0, 0, S.RES, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    sh.draw(c, t, lt, st, s); S.grain(c, 0.07); S.vignette(c, 0.9); ui(t, lt, st, s, sh);
    if (S.DEBUG) review(t, s);
  };

  /* ---------- relógio e controles ---------- */
  let playing = false, t0 = 0, tP = 0, rec = null, music = null, musicLinked = false;
  const now = () => playing ? (performance.now() - t0) / 1000 : tP;
  const msg = s => { $('msg').textContent = s; $('msg').style.display = s ? 'block' : 'none'; };
  function play(from = now()) { if (from >= S.DUR - 0.05) from = 0; const A = S.audioInit(); A.ctx.resume();
    playing = true; t0 = performance.now() - from * 1000; S.audioStart(from);
    if (music) { if (!musicLinked) { const n = A.ctx.createMediaElementSource(music), g = A.ctx.createGain(); g.gain.value = 0.5; n.connect(g); g.connect(A.comp); musicLinked = true; }
      music.currentTime = from % (music.duration || 1e9); music.play(); }
    $('play').textContent = 'Pause'; }
  function pause() { tP = now(); playing = false; S.audioStop(); if (music) music.pause(); $('play').textContent = 'Play'; }
  function seek(t) { const was = playing; if (was) pause(); tP = S.clamp(t, 0, S.DUR - 0.01); if (was) play(tP); else S.render(tP); }
  const jump = d => { const s = S.sceneAt(now()), i = S.SCENES.indexOf(s), j = S.clamp(i + d, 0, S.SCENES.length - 1); seek(S.SCENES[j].t0 + 0.001); };
  $('play').onclick = () => playing ? pause() : play();
  $('restart').onclick = () => seek(0);
  $('prev').onclick = () => jump(-1); $('next').onclick = () => jump(1);
  $('ab').textContent = 'Versão ' + S.VAR + ' → ' + (S.VAR === 'A' ? 'B' : 'A');
  $('ab').onclick = () => { const q = new URLSearchParams(location.search); q.set('v', S.VAR === 'A' ? 'B' : 'A'); location.search = q.toString(); };
  $('dbg').onclick = () => { S.DEBUG = !S.DEBUG; if (!playing) S.render(now()); };
  $('hide').onclick = () => $('bar').classList.add('hide');
  S.cv.addEventListener('click', () => $('bar').classList.toggle('hide'));
  $('mus').onclick = () => $('file').click();
  $('file').onchange = e => { const f = e.target.files && e.target.files[0]; if (!f) return; if (playing) pause(); music = music || new Audio(); music.src = URL.createObjectURL(f); $('mus').textContent = '✓ ' + f.name.slice(0, 14); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing && !rec) pause(); });

  // gravação: canvas + som sintetizado → WebM/MP4 1080x1920 para montar no Clideo
  $('rec').onclick = () => {
    if (rec) { rec.stop(); return; }
    if (window.NO_REC) { msg('Neste link a gravação é bloqueada. Para gravar, abra o arquivo mina-33.html no Chrome.'); setTimeout(() => msg(''), 5000); return; }
    if (!window.MediaRecorder || !S.cv.captureStream) { msg('Este navegador não grava. Use o Chrome (Android ou PC) ou a gravação de tela.'); return; }
    const A = S.audioInit(); A.ctx.resume(); const stream = S.cv.captureStream(30);
    if (A.dest) A.dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
    const type = ['video/mp4;codecs=avc1,mp4a', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 10e6 } : { videoBitsPerSecond: 10e6 }); const chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = () => { const blob = new Blob(chunks, { type: rec.mimeType }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `mina-33-versao-${S.VAR}.${rec.mimeType.includes('mp4') ? 'mp4' : 'webm'}`; document.body.appendChild(a); a.click(); a.remove();
      rec = null; pause(); msg(''); $('bar').classList.remove('hide'); $('rec').textContent = '● Gravar e baixar vídeo'; };
    if (playing) pause(); tP = 0; $('bar').classList.add('hide'); rec.start(250); play(0);
    msg(`● gravando ${S.cv.width}x${S.cv.height} — toque no vídeo e em Parar`); $('rec').textContent = '■ Parar gravação';
  };
  S.cv.addEventListener('dblclick', () => rec && rec.stop());

  function loop() { const t = now();
    if (playing && t >= S.DUR) { if (rec) rec.stop(); else play(0); } // em prévia, repete como no feed
    const n = performance.now(); fps = fps * 0.9 + 100 / Math.max(1, n - lastF); lastF = n;
    S.render(Math.min(now(), S.DUR - 1e-4)); requestAnimationFrame(loop); }
  const fontReady = document.fonts ? document.fonts.load(S.font(60)).catch(() => {}) : Promise.resolve();
  const RENDER = /render/.test(location.hash);
  fontReady.then(() => { S.render(0); if (!RENDER) requestAnimationFrame(loop); });

  // modo de renderização quadro a quadro (#render) para gerar MP4 sem perda fora do celular
  if (RENDER) { $('bar').style.display = 'none'; window.__render = { duration: S.DUR, ready: fontReady.then(() => true), seek: t => S.render(t) }; }
})();
