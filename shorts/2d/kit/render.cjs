// node render.cjs <pasta do curto> stills t1,t2 dir | node render.cjs <pasta> video out.mp4 [fps] [de] [até]
const { chromium } = require('playwright');
const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path');
(async () => {
  const [dir, mode, a, b, c, d] = process.argv.slice(2);
  const br = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const pg = await br.newPage({ viewport: { width: 720, height: 1280 } });
  pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await pg.goto('file://' + path.resolve(dir, 'index.html') + '?render');
  await pg.evaluate(() => window.ready);
  const grab = (t) => pg.evaluate((t) => { draw(t); return document.getElementById('c').toDataURL('image/jpeg', 0.95).split(',')[1]; }, t);
  if (mode === 'stills') { fs.mkdirSync(b, { recursive: true }); for (const t of a.split(',').map(Number)) fs.writeFileSync(path.join(b, `t_${t.toFixed(2)}.jpg`), Buffer.from(await grab(t), 'base64')); }
  else { const fps = Number(b || 30); const dur = await pg.evaluate(() => window.SCENE.DUR);
    const n0 = Math.round(Number(c || 0) * fps), n1 = Math.round(Number(d || dur) * fps);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', '-pix_fmt', 'yuv420p', a], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = n0; i < n1; i++) { const buf = Buffer.from(await grab(i / fps), 'base64'); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (i % 150 === 0) console.log('frame', i, '/', n1); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  await br.close();
})();
