#!/usr/bin/env node
// Frame-accurate renderer: headless Chromium draws each frame of index.html,
// frames stream into ffmpeg, the soundtrack is muxed on top.
//
//   node showreel/render.mjs                 # full 15 s @ 60 fps → out/qi-showreel.mp4
//   node showreel/render.mjs --stills 0.5,3.4 # PNG stills into out/stills/
//   node showreel/render.mjs --from 6 --to 9  # a range (preview, no audio)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
function loadPlaywright() {
  for (const id of ['playwright', '/opt/node22/lib/node_modules/playwright']) {
    try { return require(id); } catch { /* try next */ }
  }
  throw new Error('playwright not found — npm i -D playwright');
}
const { chromium } = loadPlaywright();

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'out');
const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.wav': 'audio/wav' };
function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb'],
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => window.ready || window.renderError, null, { timeout: 120000 });
  const err = await page.evaluate(() => window.renderError);
  if (err) throw new Error(err);
  const cdp = await page.context().newCDPSession(page);
  const grab = async () => {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 1 } });
    return Buffer.from(data, 'base64');
  };
  const fps = 60;
  const duration = await page.evaluate(() => window.DURATION);

  if (opt('stills')) {
    const dir = path.join(OUT, 'stills');
    fs.mkdirSync(dir, { recursive: true });
    for (const s of opt('stills').split(',').map(Number)) {
      await page.evaluate((t) => window.renderFrame(t), s);
      const f = path.join(dir, `t${s.toFixed(3).padStart(6, '0')}.png`);
      fs.writeFileSync(f, await grab());
      console.log('still', f);
    }
  } else {
    const from = Number(opt('from', 0)), to = Number(opt('to', duration));
    const full = from === 0 && to === duration;
    const wav = path.join(OUT, 'soundtrack.wav');
    const outFile = path.join(OUT, opt('out', full ? 'qi-showreel.mp4' : `preview-${from}-${to}.mp4`));
    const ff = [
      '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
      ...(full && fs.existsSync(wav) ? ['-i', wav, '-c:a', 'aac', '-b:a', '256k', '-shortest'] : []),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', String(opt('crf', 17)), '-tune', 'film', '-pix_fmt', 'yuv420p',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', outFile,
    ];
    const enc = spawn('ffmpeg', ff, { stdio: ['pipe', 'inherit', 'inherit'] });
    const n0 = Math.round(from * fps), n1 = Math.round(to * fps);
    const t0 = Date.now();
    for (let n = n0; n < n1; n++) {
      await page.evaluate((t) => window.renderFrame(t), n / fps);
      const png = await grab();
      if (!enc.stdin.write(png)) await new Promise((r) => enc.stdin.once('drain', r));
      if ((n - n0) % 30 === 0) {
        const el = (Date.now() - t0) / 1000;
        console.log(`frame ${n}/${n1}  ${(el / (n - n0 + 1)).toFixed(2)} s/frame`);
      }
    }
    enc.stdin.end();
    await new Promise((r) => enc.on('close', r));
    console.log('wrote', outFile);
  }
  await browser.close();
  server.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
