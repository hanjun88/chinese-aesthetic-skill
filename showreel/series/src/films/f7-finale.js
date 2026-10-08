// 07 境 × 编译 · FINALE — kinetic typography montage at 128 BPM.
// Words, numbers and frames from the six films hit on the beat, then the two repositories
// meet on one line — the same line 一气呵成 began with — and it closes into the ring.

import { W, H, C, F, text, rect, line, ease, prog, lerp, clamp, grid, hit, segment, decode, measure } from '../kit.js';

const G = grid(128);
const BAR = G.beat * 4;
const INK = C.ink;
const MOON = C.moon;

const PIPE = ['AIGC IMAGE', 'RAW IR', 'VALIDATED IR', 'EXECUTION PLAN'];
const WORDS = ['气韵', '留白', '中轴', '虚实', '君臣佐使', '方五斜七', '反俗套', '计白当黑'];

function bigWord(ctx, s, t, t0, opts) {
  const k = ease.qiOut(prog(t, t0, t0 + 0.16));
  const sc = lerp(1.25, 1, k);
  ctx.save();
  ctx.translate(opts.x, opts.y);
  ctx.scale(sc, sc);
  text(ctx, s, 0, 0, { font: opts.font, color: opts.color || MOON, align: 'center', alpha: clamp(k * 2), track: opts.track || 0 });
  ctx.restore();
}

export default {
  index: '07',
  label: '境 × 编译 · FINALE',
  duration: 15,
  bg: INK,
  chromeColor: MOON,
  grain: 0.08,
  images: {
    f1: 'out/thumbs/f1.jpg', f2: 'out/thumbs/f2.jpg', f3: 'out/thumbs/f3.jpg',
    f4: 'out/thumbs/f4.jpg', f5: 'out/thumbs/f5.jpg', f6: 'out/thumbs/f6.jpg',
  },
  render(ctx, t, env) {
    const { facts, compiler } = env.data;
    const hashes = compiler.cases[1].chain.map((c) => c.hash);

    // faint hash rain behind the type sections
    if (t < BAR * 4) {
      for (let i = 0; i < 14; i++) {
        const h = hashes[i % hashes.length];
        const y = ((i * 83 + t * 140 * (1 + (i % 3) * 0.4)) % (H + 60)) - 30;
        text(ctx, h, (i * 397) % 900 - 200, y, { font: F.mono(400, 16), color: MOON, alpha: 0.07 });
      }
    }

    // ── bar 1: the compiler's pipeline, one word per beat ──
    if (t < BAR) {
      const i = Math.min(3, Math.floor(t / G.beat));
      const t0 = i * G.beat;
      const pos = [[W / 2, H / 2 + 70], [W * 0.36, H * 0.42], [W * 0.62, H * 0.62], [W / 2, H / 2 + 70]][i];
      bigWord(ctx, PIPE[i], t, t0, { x: pos[0], y: pos[1], font: F.grot(700, i === 3 ? 170 : 200), track: 4 });
      text(ctx, ['input', 'G1 · data gate', 'G2 · grammar', 'G3 · capability'][i], pos[0], pos[1] + 70, { font: F.mono(400, 22), color: C.gold, align: 'center', alpha: ease.qiOut(prog(t, t0 + 0.08, t0 + 0.25)) });
    }

    // ── bar 2: the skill's vocabulary, one word per 8th ──
    if (t >= BAR && t < BAR * 2) {
      const i = Math.min(7, Math.floor((t - BAR) / (G.beat / 2)));
      const t0 = BAR + i * (G.beat / 2);
      const pos = [[0.5, 0.56], [0.3, 0.4], [0.7, 0.42], [0.42, 0.66], [0.5, 0.52], [0.62, 0.36], [0.36, 0.6], [0.5, 0.55]][i];
      const size = [300, 240, 240, 260, 200, 190, 230, 220][i];
      bigWord(ctx, WORDS[i], t, t0, { x: W * pos[0], y: H * pos[1] + size * 0.35, font: F.serif(900, size), color: i % 3 === 2 ? C.gold : MOON });
      // a seal-red square marks every other hit
      if (i % 2 === 1) rect(ctx, W * pos[0] + size * 0.9, H * pos[1] - size * 0.2, 26, 26, C.seal, ease.qiOut(prog(t, t0 + 0.05, t0 + 0.15)));
    }

    // ── bar 3: the six films, dealt into a grid, then the camera flies through ──
    if (t >= BAR * 2 && t < BAR * 3) {
      const fly = ease.qiIn(prog(t, BAR * 3 - 0.55, BAR * 3));
      const tw = 520, th = 292, gx = 60, gy = 60;
      const ox = W / 2 - (tw * 3 + gx * 2) / 2, oy = H / 2 - (th * 2 + gy) / 2;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      const z = 1 + fly * 5;
      ctx.scale(z, z);
      ctx.translate(-W / 2, -H / 2);
      ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'].forEach((k2, i) => {
        const t0 = BAR * 2 + i * G.s16 * 1.2;
        const k = ease.qiOut(prog(t, t0, t0 + 0.3));
        const x = ox + (i % 3) * (tw + gx), y = oy + Math.floor(i / 3) * (th + gy);
        const img = env.images[k2];
        ctx.save();
        ctx.globalAlpha = k;
        ctx.translate(0, (1 - k) * 80);
        if (img) ctx.drawImage(img, x, y, tw, th);
        ctx.strokeStyle = MOON; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, tw - 1, th - 1);
        ctx.restore();
        text(ctx, `0${i + 1}`, x, y - 16, { font: F.mono(500, 16), color: MOON, alpha: k });
      });
      ctx.restore();
    }

    // ── bar 4: the numbers, all measured ──
    if (t >= BAR * 3 && t < BAR * 4) {
      const items = [
        [String(facts.skillEngines.value), 'AESTHETIC ENGINES'],
        ['112', 'ENGINE TESTS PASSED'],
        ['203', 'CONTRACT TESTS PASSED'],
        ['18 / 18', 'ABI GATES · G0 12 · G2 6'],
      ];
      const i = Math.min(3, Math.floor((t - BAR * 3) / G.beat));
      const t0 = BAR * 3 + i * G.beat;
      const [num, label] = items[i];
      const k = ease.out(prog(t, t0, t0 + 0.3));
      const shown = /^\d+$/.test(num) ? String(Math.round(Number(num) * k)) : num;
      bigWord(ctx, shown, t, t0, { x: W / 2, y: H / 2 + 80, font: F.grot(700, 280) });
      text(ctx, label, W / 2, H / 2 + 160, { font: F.grot(700, 30), color: C.gold, align: 'center', alpha: ease.qiOut(prog(t, t0 + 0.05, t0 + 0.2)), track: 10 });
    }

    // ── bars 5–7: two repositories on one line ──
    if (t >= BAR * 4 && t < BAR * 7 + G.beat * 2) {
      const y = H / 2;
      const nodes = [
        { x: 200, a: 'AIGC', b: 'image' },
        { x: 560, a: '境 JING', b: 'chinese-aesthetic-skill' },
        { x: 960, a: 'COMPILE', b: 'G1 · G2 · G3 · plan' },
        { x: 1360, a: 'PIXELS', b: 'software renderer' },
        { x: 1720, a: 'EVALUATE', b: '6 assertions → 8 judgments' },
      ];
      const draw = ease.inOut(prog(t, BAR * 4, BAR * 5 + G.beat * 2));
      const close = ease.snap(prog(t, BAR * 6 + G.beat * 2, BAR * 7 + G.beat));
      // the line: straight across, then it bends into the ring
      ctx.save();
      ctx.strokeStyle = MOON;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const N = 160;
      const R = 210;
      for (let j = 0; j <= N * draw; j++) {
        const u = j / N;
        const xs = lerp(120, W - 120, u), ys = y;
        const ang = -Math.PI / 2 + u * Math.PI * 2 * 0.965;
        const xr = W / 2 + Math.cos(ang) * R, yr = y + Math.sin(ang) * R;
        const px = lerp(xs, xr, close), py = lerp(ys, yr, close);
        j === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      nodes.forEach((n, i) => {
        const t0 = BAR * 4 + 0.2 + i * G.beat * 0.75;
        const k = ease.qiOut(prog(t, t0, t0 + 0.25)) * (1 - close);
        ctx.save();
        ctx.globalAlpha = k;
        ctx.fillStyle = i === 1 ? C.gold : MOON;
        ctx.beginPath(); ctx.arc(n.x, y, 10, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        text(ctx, n.a, n.x, y - 40, { font: i === 1 ? F.serif(900, 44) : F.grot(700, 40), color: i === 1 ? C.gold : MOON, align: 'center', alpha: k, track: 2 });
        text(ctx, n.b, n.x, y + 52, { font: F.mono(400, 17), color: MOON, align: 'center', alpha: k * 0.75 });
      });
      ['可溯源', '可验证', '可复现'].forEach((w, i) => {
        const t0 = BAR * 5 + G.beat * 2 + i * G.beat;
        const k = ease.qiOut(prog(t, t0, t0 + 0.2)) * (1 - close);
        text(ctx, w, W / 2 + (i - 1) * 380, H - 230, { font: F.serif(900, 72), color: MOON, align: 'center', alpha: k, track: 8 });
        text(ctx, ['provenance', 'verification', 'reproducibility'][i], W / 2 + (i - 1) * 380, H - 190, { font: F.mono(400, 18), color: C.gold, align: 'center', alpha: k });
      });
    }

    // ── bar 8: the lockup ──
    if (t >= BAR * 7 + G.beat) {
      const R = 210;
      const cy = H / 2 - 60;
      const lift = ease.inOut(prog(t, BAR * 7 + G.beat, BAR * 7 + G.beat * 2.5));
      ctx.save();
      ctx.strokeStyle = MOON;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W / 2, lerp(H / 2, cy, lift), lerp(R, 150, lift), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.965);
      ctx.stroke();
      ctx.restore();
      const k1 = ease.qiOut(prog(t, BAR * 7 + G.beat * 2, BAR * 7 + G.beat * 3));
      const zw = measure(ctx, '境', F.serif(600, 58));
      const jw = measure(ctx, 'JING', F.latin(600, 46), 18) - 18;
      const x0 = W / 2 - (zw + 34 + jw) / 2;
      text(ctx, '境', x0, 790 + (1 - k1) * 12, { font: F.serif(600, 58), color: MOON, alpha: k1 });
      text(ctx, 'JING', x0 + zw + 34, 788 + (1 - k1) * 12, { font: F.latin(600, 46), color: MOON, alpha: k1, track: 18 });
      const k2 = ease.qiOut(prog(t, BAR * 7 + G.beat * 2.5, BAR * 7 + G.beat * 3.5));
      text(ctx, 'Chinese Aesthetic Intelligence  ×  design-compiler', W / 2, 838, { font: F.latin(500, 26), color: MOON, align: 'center', alpha: k2 * 0.88, track: 3 });
      const k3 = ease.qiOut(prog(t, BAR * 7 + G.beat * 3, BAR * 7 + G.beat * 4));
      text(ctx, '气韵为骨 · 法度为器', W / 2 + 4, 882, { font: F.serif(400, 17), color: MOON, align: 'center', alpha: k3 * 0.72, track: 8 });
      rect(ctx, W / 2 + 150 * 0.82, cy + 150 * 0.62, 34, 34, C.seal, k1);
      text(ctx, '境', W / 2 + 150 * 0.82 + 17, cy + 150 * 0.62 + 26, { font: F.serif(900, 24), color: MOON, align: 'center', alpha: k1 });
    }
  },
};
