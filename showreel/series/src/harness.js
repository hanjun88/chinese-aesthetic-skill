// Series harness: one canvas, one film, deterministic renderFrame(t).
//   index.html?film=f2          → load film, render t=0
//   index.html?film=f2&t=3.5    → a single still
//   index.html?film=f2&play     → real-time preview with its soundtrack

import { W, H, C, F, text, rng, clamp } from './kit.js';
import { ease, prog } from './kit.js';

const FILMS = {
  f2: './films/f2-color.js',
  f3: './films/f3-cliche.js',
  f4: './films/f4-proportion.js',
  f5: './films/f5-compiler.js',
  f6: './films/f6-matrix.js',
  f7: './films/f7-finale.js',
  title: './films/title.js',
  slate: './films/slate.js',
};

const params = new URLSearchParams(location.search);
const id = params.get('film') || 'f2';
const canvas = document.getElementById('reel');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d', { alpha: false });

async function loadImage(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

// Film grain: a few tiles of soft noise, re-positioned every frame (deterministic).
function makeGrain() {
  const tiles = [];
  for (let k = 0; k < 4; k++) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    const img = g.createImageData(512, 512);
    const r = rng(1000 + k);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (r() - 0.5) * 255 * 0.9;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    tiles.push(c);
  }
  return tiles;
}

async function boot() {
  const mod = await import(FILMS[id]);
  const film = mod.default;
  const [skill, compiler, facts, matrix] = await Promise.all(
    ['data/skill.json', 'data/compiler.json', 'data/facts.json', 'data/matrix.json'].map((p) => fetch(p).then((r) => r.json())),
  );
  const images = {};
  for (const [k, src] of Object.entries(film.images || {})) images[k] = await loadImage(src);
  await Promise.all(
    [
      '400 20px "Noto Serif SC"', '700 20px "Noto Serif SC"', '900 20px "Noto Serif SC"',
      '400 20px "Noto Sans SC"', '900 20px "Noto Sans SC"', '300 20px "Noto Sans SC"',
      '500 20px "Space Grotesk"', '700 20px "Space Grotesk"', '400 20px "JetBrains Mono"',
      '500 20px "Cormorant Garamond"', 'italic 500 20px "Cormorant Garamond"',
    ].map((f) => document.fonts.load(f, '境气AZ09')),
  );
  const grain = makeGrain();
  const env = { W, H, data: { skill, compiler, facts, matrix }, images, ctx };
  if (film.setup) await film.setup(env);

  function renderFrame(t) {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = film.bg || C.ink;
    ctx.fillRect(0, 0, W, H);
    film.render(ctx, t, env);
    ctx.restore();
    chrome(t, film);
    // grain
    const fr = Math.round(t * 60);
    const r = rng(fr * 7 + 3);
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = film.grain ?? 0.07;
    const tile = grain[fr % 4];
    const ox = -Math.floor(r() * 512), oy = -Math.floor(r() * 512);
    for (let y = oy; y < H; y += 512) for (let x = ox; x < W; x += 512) ctx.drawImage(tile, x, y);
    ctx.restore();
    return true;
  }

  // Series chrome: the same quiet index on every film, so the seven read as one body of work.
  function chrome(t, film) {
    if (!film.index) return;
    const a = ease.breath(prog(t, 0.15, 0.6)) * (1 - ease.breath(prog(t, film.duration - 1.2, film.duration - 0.6)));
    if (a <= 0.002) return;
    const col = film.chromeColor || C.moon;
    text(ctx, `${film.index} / 07`, 64, 70, { font: F.mono(400, 13), color: col, alpha: a * 0.75, track: 3 });
    text(ctx, film.label, W - 64, 70, { font: F.mono(400, 13), color: col, alpha: a * 0.75, align: 'right', track: 3 });
    text(ctx, '境 JING  ·  SEVEN STUDIES', 64, H - 56, { font: F.mono(400, 12), color: col, alpha: a * 0.5, track: 2 });
    const fr = Math.round(t * 60);
    const tc = `00:00:${String(Math.floor(fr / 60)).padStart(2, '0')}:${String(fr % 60).padStart(2, '0')}`;
    text(ctx, tc, W - 64, H - 56, { font: F.mono(300, 12), color: col, alpha: a * 0.5, align: 'right', track: 2 });
  }

  window.renderFrame = renderFrame;
  window.DURATION = film.duration;
  window.ready = true;
  if (params.has('t')) renderFrame(Number(params.get('t')));
  else if (params.has('play')) {
    const audio = new Audio(`out/${id}.wav`);
    canvas.addEventListener('click', () => {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      const t0 = performance.now();
      const tick = () => {
        const t = (performance.now() - t0) / 1000;
        renderFrame(Math.min(t, film.duration - 1e-3));
        if (t < film.duration) requestAnimationFrame(tick);
      };
      tick();
    });
    renderFrame(0);
  } else renderFrame(0);
}

boot().catch((e) => {
  window.renderError = String((e && e.stack) || e);
  console.error(e);
});
