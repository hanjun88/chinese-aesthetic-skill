// Shared drawing kit for the series. Every film is a pure function of time.

export { ease, bezier, clamp, lerp, prog, smooth } from '../../src/ease.js';
import { clamp } from '../../src/ease.js';

export const W = 1920;
export const H = 1080;

// Palette — the same seven tokens as 一气呵成, plus the 五方正色 shades from color-engine.
export const C = {
  ink: '#10121A', inkSoft: '#1A1A2E', paper: '#E8E4D9', moon: '#EFE7D6', mist: '#2C3E50',
  gold: '#D4AF37', mattGold: '#B8860B', seal: '#B71C1C',
  qing: '#2E5C5A', chi: '#8B2500', huang: '#C4A35A', bai: '#E8E4D9', hei: '#1A1A2E',
  indigo: '#1B3A5C', dai: '#1B2A4A', zhe: '#8B4513',
};

export const F = {
  serif: (w, px) => `${w} ${px}px "Noto Serif SC"`,
  sans: (w, px) => `${w} ${px}px "Noto Sans SC"`,
  grot: (w, px) => `${w} ${px}px "Space Grotesk"`,
  mono: (w, px) => `${w} ${px}px "JetBrains Mono"`,
  latin: (w, px, it = false) => `${it ? 'italic ' : ''}${w} ${px}px "Cormorant Garamond"`,
};

/** Draw text. `track` is letter-spacing in px. Returns measured width. */
export function text(ctx, str, x, y, o = {}) {
  const { font, color = C.moon, alpha = 1, align = 'left', base = 'alphabetic', track = 0 } = o;
  ctx.save();
  ctx.font = font;
  ctx.letterSpacing = `${track}px`;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  const w = ctx.measureText(str).width;
  if (alpha > 0.002) {
    ctx.globalAlpha *= clamp(alpha);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  ctx.restore();
  return w;
}

export function measure(ctx, str, font, track = 0) {
  ctx.save();
  ctx.font = font;
  ctx.letterSpacing = `${track}px`;
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}

/** Reveal anything inside a rect by a wipe (dir: 'up' | 'down' | 'left' | 'right'). */
export function wipe(ctx, k, x, y, w, h, dir, draw) {
  if (k <= 0) return;
  ctx.save();
  ctx.beginPath();
  if (dir === 'right') ctx.rect(x, y, w * k, h);
  else if (dir === 'left') ctx.rect(x + w * (1 - k), y, w * k, h);
  else if (dir === 'up') ctx.rect(x, y + h * (1 - k), w, h * k);
  else ctx.rect(x, y, w, h * k);
  ctx.clip();
  draw();
  ctx.restore();
}

export function rect(ctx, x, y, w, h, color, alpha = 1) {
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

export function line(ctx, x0, y0, x1, y1, color, width = 1, alpha = 1) {
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

/** Partially drawn line (k in 0..1) from p0 toward p1. */
export function drawOn(ctx, x0, y0, x1, y1, k, color, width = 1, alpha = 1) {
  if (k <= 0) return;
  line(ctx, x0, y0, x0 + (x1 - x0) * clamp(k), y0 + (y1 - y0) * clamp(k), color, width, alpha);
}

/** Deterministic PRNG (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Beat grid helper. */
export function grid(bpm) {
  const beat = 60 / bpm;
  return { beat, s16: beat / 4, at: (b, s = 0) => (b - 1) * beat + s * (beat / 4) };
}

/** Decaying impulse after t0 (for punches and flashes). */
export const hit = (t, t0, rate = 10) => (t < t0 ? 0 : Math.exp(-(t - t0) * rate));

/** Which segment of a sorted list of start times is active. */
export function segment(t, starts) {
  let k = -1;
  for (let i = 0; i < starts.length; i++) if (t >= starts[i]) k = i;
  return k;
}

/** Monospace "decoding" effect: characters resolve left to right. */
export function decode(str, k, seed = 1) {
  const r = rng(seed + Math.floor(k * 40));
  const glyphs = '0123456789abcdef#%&*+=<>/';
  const n = Math.floor(str.length * clamp(k));
  let out = str.slice(0, n);
  for (let i = n; i < Math.min(str.length, n + 6); i++) out += str[i] === ' ' ? ' ' : glyphs[Math.floor(r() * glyphs.length)];
  return out;
}
