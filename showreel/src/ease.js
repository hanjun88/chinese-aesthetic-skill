// Easing + small math helpers.
// No linear and no bounce anywhere (guidelines/motion.md): every move is a
// cubic-bezier, the same family a designer would dial in a graph editor.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** Normalised progress of `t` through [a, b], clamped to 0..1. */
export const prog = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (x) => x * x * (3 - 2 * x);

/** CSS-style cubic-bezier(x1, y1, x2, y2) → easing function. */
export function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sx(t) - x;
      if (Math.abs(err) < 1e-6) break;
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    // Bisection fallback keeps steep curves stable.
    let lo = 0, hi = 1;
    for (let i = 0; i < 20 && Math.abs(sx(t) - x) > 1e-6; i++) {
      if (sx(t) < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

export const ease = {
  /** cubic-bezier(0.4, 0, 0.2, 1) — the skill's recommended "breath" curve. */
  breath: bezier(0.4, 0, 0.2, 1),
  /** Fast attack, long settle: a brush that lands and glides. */
  qiOut: bezier(0.16, 1, 0.3, 1),
  /** Gathering momentum before a hit. */
  qiIn: bezier(0.7, 0, 0.84, 0),
  /** Strong in-out for morphs and camera moves. */
  snap: bezier(0.85, 0, 0.15, 1),
  inOut: bezier(0.65, 0, 0.35, 1),
  out: bezier(0.33, 1, 0.68, 1),
  in: bezier(0.32, 0, 0.67, 0),
  outExpo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(x))),
  inExpo: (x) => (x <= 0 ? 0 : Math.pow(2, 10 * clamp(x) - 10)),
};

/** Exponential decay envelope that starts at `t0`. */
export const decay = (t, t0, rate) => (t < t0 ? 0 : Math.exp(-(t - t0) * rate));

/** Deterministic hash → [0, 1). */
export function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Smooth 1-D value noise in [-1, 1] — for camera drift and shake. */
export function noise1(x) {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash1(i), hash1(i + 1), u) * 2 - 1;
}
