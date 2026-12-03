#!/usr/bin/env node
// Checks a vertical short against the Shorts/TikTok safe zone.
// Opens the page at each given second, draws the forbidden zones (red) and the content box (green dashes)
// over the 9:16 frame, and saves a contact sheet.
// Usage: node check_safe.mjs [--preset default|central] <page.html> <out-sheet.jpg> <t1> <t2> ...
//   default: free top 20% (y<384), bottom 25% (y>1440), right 15% (x>918); content box x 54-888, y 408-1416
//   central: free y<320, y>1350, x>880; content box x 90-870, y 330-1340
// The page must accept "#t=<seconds>p" (opens paused at that time), as every short in shorts/ does.
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
function loadPlaywright(){
  for (const t of ['playwright', path.resolve(HERE, '../../../vendor/claude-animation-skills/kit/node_modules/playwright')]){ try { return require(t); } catch {} }
  console.error('Playwright not found.'); process.exit(1);
}
const argv = process.argv.slice(2);
const pi = argv.indexOf('--preset'); const preset = pi >= 0 ? argv.splice(pi, 2)[1] : 'default';
const PRESETS = {
  default:{top:384, bottom:1440, right:918, box:[54, 408, 888, 1416]},
  central:{top:320, bottom:1350, right:880, box:[90, 330, 870, 1340]},
};
const Z = PRESETS[preset]; if (!Z){ console.error('unknown preset: ' + preset); process.exit(1); }
const [page, out, ...times] = argv;
if (!page || !out || !times.length){ console.error('usage: node check_safe.mjs <page.html> <out.jpg> <t1> <t2> ...'); process.exit(1); }

const localGsap = [process.env.GSAP_JS, path.resolve(HERE, '../../../vendor/claude-animation-skills/kit/vendor/gsap.min.js')].find(p => p && fs.existsSync(p));
const { chromium } = loadPlaywright();
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const tab = await browser.newPage({ viewport: { width: 540, height: 960 } });
const errors = [];
tab.on('pageerror', e => errors.push(e.message));
await tab.route(/gsap(\.min)?\.js(\?.*)?$/, async r => {
  try { const res = await r.fetch(); if (res.ok()) return r.fulfill({ response: res }); } catch {}
  return localGsap ? r.fulfill({ path: localGsap, contentType: 'application/javascript' }) : r.abort();
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'safe-'));
const shots = [];
for (const [i, t] of times.entries()){
  await tab.goto('about:blank');
  await tab.goto(pathToFileURL(path.resolve(page)).href + `#t=${t}p`);
  await tab.waitForTimeout(1800);
  await tab.evaluate(([label, Z]) => {
    // the 9:16 frame: #box (SVG/DOM shorts), else #stage, else the largest canvas
    const area = e => { const b = e.getBoundingClientRect(); return b.width * b.height; };
    const el = document.querySelector('#box') || document.querySelector('#stage') || [...document.querySelectorAll('canvas')].sort((a, b) => area(b) - area(a))[0];
    const r = el.getBoundingClientRect(), k = r.width / 1080;
    const o = document.createElement('div');
    o.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none;z-index:99999`;
    const z = (x, y, w, h, css) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x * k}px;top:${y * k}px;width:${w * k}px;height:${h * k}px;${css}`; o.append(d); };
    z(0, 0, 1080, Z.top, 'background:rgba(255,0,60,.3)');
    z(0, Z.bottom, 1080, 1920 - Z.bottom, 'background:rgba(255,0,60,.3)');
    z(Z.right, Z.top, 1080 - Z.right, Z.bottom - Z.top, 'background:rgba(255,0,60,.3)');
    const [bl, bt, br, bb] = Z.box; z(bl, bt, br - bl, bb - bt, 'border:2px dashed #3ddc84;box-sizing:border-box');
    const tag = document.createElement('div'); tag.textContent = label;
    tag.style.cssText = 'position:absolute;left:6px;top:6px;font:700 16px monospace;color:#fff;background:#000a;padding:2px 6px';
    o.append(tag); document.body.append(o);
  }, [`${t}s · ${preset}`, Z]);
  const f = path.join(tmp, `s${String(i).padStart(3, '0')}.png`);
  await tab.screenshot({ path: f }); shots.push(f);
}
await browser.close();
const cols = Math.min(6, shots.length), rows = Math.ceil(shots.length / cols);
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(tmp, 's%03d.png'),
  '-vf', `scale=270:-1,tile=${cols}x${rows}:padding=4:color=black`, '-frames:v', '1', out], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true });
if (r.status !== 0) process.exit(r.status);
console.log(`sheet: ${out} (${shots.length} frames)${errors.length ? '\npage errors:\n' + errors.join('\n') : ''}`);
