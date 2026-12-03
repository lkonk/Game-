#!/usr/bin/env node
// Renders an animation page to MP4 frame by frame (no dropped frames, no real-time capture).
// Usage: node render.mjs <page.html> <out.mp4> [--fps 30] [--from 0] [--to <duration>] [--poster <seconds>] [--audio <file>]
// The page must open in render mode at "#render" and expose window.__render = {duration, ready, seek(t, fps)}.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

function loadPlaywright(){
  const tries = ['playwright', path.resolve(HERE, '../../../vendor/claude-animation-skills/kit/node_modules/playwright')];
  for (const t of tries){ try { return require(t); } catch {} }
  console.error('Playwright not found. Install it (npm i playwright) or run the animation kit setup.'); process.exit(1);
}

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args.splice(i, 2)[1] : def; };
const fps = Number(opt('fps', 30));
const from = Number(opt('from', 0));
let to = opt('to', null);
const posterAt = opt('poster', null);
const audio = opt('audio', null);
const [input, output] = args;
if (!input || !output){ console.error('usage: node render.mjs <page.html> <out.mp4> [--fps 30] [--from s] [--to s] [--poster s]'); process.exit(1); }

// Local GSAP copy, used only when the CDN is blocked (sandboxed sessions).
function localGsap(){
  const c = [process.env.GSAP_JS, path.resolve(HERE, '../../../vendor/claude-animation-skills/kit/vendor/gsap.min.js'), path.resolve(HERE, 'gsap.min.js')];
  return c.find(p => p && fs.existsSync(p));
}

const { chromium } = loadPlaywright();
const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
  args: ['--allow-file-access-from-files', '--force-color-profile=srgb'],
});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('[page error]', e.message));
await page.route(/gsap(\.min)?\.js(\?.*)?$/, async route => {
  try { const r = await route.fetch(); if (r.ok()) return route.fulfill({ response: r }); } catch {}
  const local = localGsap();
  if (local) return route.fulfill({ path: local, contentType: 'application/javascript' });
  return route.abort();
});

await page.goto(pathToFileURL(path.resolve(input)).href + '#render', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__render, null, { timeout: 20000 })
  .catch(() => { console.error('The page has no window.__render (render mode). See SKILL.md.'); process.exit(1); });
await page.evaluate(() => window.__render.ready);
const duration = await page.evaluate(() => window.__render.duration);
to = to === null ? duration : Number(to);

const total = Math.round((to - from) * fps);
fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
// with --audio, the track starts at the video's frame 0 (offset by --from) and is padded/cut to the video length.
// If the page offers window.__render.sfx() (a WAV of its sound effects, base64), it is mixed under the narration.
let sfxPath = null;
if (await page.evaluate(() => typeof window.__render.sfx === 'function')){
  const b64 = await page.evaluate(() => window.__render.sfx());
  sfxPath = path.join(os.tmpdir(), `sfx-${process.pid}.wav`); fs.writeFileSync(sfxPath, Buffer.from(b64, 'base64'));
  console.log('sound effects: mixed from the page');
}
const aIn = [...(audio ? ['-ss', String(from), '-i', audio] : []), ...(sfxPath ? ['-ss', String(from), '-i', sfxPath] : [])];
const nA = (audio ? 1 : 0) + (sfxPath ? 1 : 0);
const audioArgs = nA === 0 ? [] : [...aIn,
  ...(nA === 2 ? ['-filter_complex', '[1:a][2:a]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.95,apad[a]', '-map', '0:v', '-map', '[a]']
               : ['-map', '0:v', '-map', '1:a', '-af', 'apad']),
  '-shortest', '-c:a', 'aac', '-b:a', '192k'];
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', ...audioArgs,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output],
  { stdio: ['pipe', 'inherit', 'inherit'] });

const t0 = Date.now();
for (let i = 0; i < total; i++){
  const t = from + i / fps;
  await page.evaluate(([t, fps]) => window.__render.seek(t, fps), [t, fps]);
  const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (i % fps === 0) process.stdout.write(`\r${(t).toFixed(0)}s / ${to.toFixed(0)}s`);
}
ff.stdin.end();
await new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg exit ' + c))));

if (posterAt !== null){
  await page.evaluate(([t, fps]) => window.__render.seek(t, fps), [Number(posterAt), fps]);
  await page.screenshot({ path: output.replace(/\.mp4$/i, '.jpg'), type: 'jpeg', quality: 88 });
}
await browser.close();
if (sfxPath) fs.rmSync(sfxPath, { force: true });
const mb = (fs.statSync(output).size / 1048576).toFixed(1);
console.log(`\ndone: ${output} · ${total} frames · ${mb} MB · ${((Date.now() - t0) / 1000).toFixed(0)}s`);
