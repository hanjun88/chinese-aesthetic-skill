// Opening card for the compiled reel (3 s).
import { W, H, C, F, text, line, ease, prog } from '../kit.js';

export default {
  duration: 3,
  bg: C.ink,
  grain: 0.08,
  render(ctx, t) {
    const lk = ease.qiOut(prog(t, 0.1, 1.0));
    line(ctx, W / 2 - 360 * lk, H / 2 + 40, W / 2 + 360 * lk, H / 2 + 40, C.moon, 1.5, 0.8);
    const out = 1 - ease.qiIn(prog(t, 2.55, 2.95));
    const k1 = ease.qiOut(prog(t, 0.35, 1.0)) * out;
    text(ctx, '七 则', W / 2, H / 2 - 10 + (1 - k1) * 16, { font: F.serif(900, 120), color: C.moon, align: 'center', alpha: k1, track: 30 });
    const k2 = ease.qiOut(prog(t, 0.7, 1.3)) * out;
    text(ctx, 'SEVEN STUDIES IN MOTION', W / 2, H / 2 + 96, { font: F.grot(700, 26), color: C.moon, align: 'center', alpha: k2, track: 12 });
    const k3 = ease.qiOut(prog(t, 1.0, 1.6)) * out;
    text(ctx, '境 JING  ×  design-compiler  ·  2026', W / 2, H / 2 + 140, { font: F.mono(400, 18), color: C.gold, align: 'center', alpha: k3, track: 3 });
  },
};
