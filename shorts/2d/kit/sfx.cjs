// node sfx.cjs <pasta do curto> out.wav — carrega kit/sfx.js e <pasta>/cues.js na página do curto e grava os efeitos em WAV
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const [dir, out] = process.argv.slice(2);
  const br = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const pg = await br.newPage();
  pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto('file://' + path.resolve(dir, 'index.html') + '?render'); await pg.evaluate(() => window.ready);
  await pg.addScriptTag({ path: path.resolve(__dirname, 'sfx.js') }); await pg.addScriptTag({ path: path.resolve(dir, 'cues.js') });
  fs.writeFileSync(out, Buffer.from(await pg.evaluate(() => window.renderSfxWav()), 'base64')); await br.close();
})();
