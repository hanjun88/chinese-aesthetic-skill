// 03 反俗套 · ANTI-CLICHÉ — glitch / brutalist teardown at 128 BPM.
// Data: clicheDetector.detectCliches() and chineseness.assessChineseness() on two real briefs
// (a 国潮/AI-国风 cliché and the version the engines steer toward). The cliché is shown on purpose.

import { W, H, C, F, text, rect, wipe, line, ease, prog, lerp, clamp, grid, hit, rng, measure } from '../kit.js';

const G = grid(128); // beat 0.46875 s
const BAR = G.beat * 4;
const T = { scan: BAR, freeze: BAR * 2, verdict: BAR * 2 + G.s16 * 20, dismantle: BAR * 4, clean: BAR * 6 };

let off = null, offCtx = null;
function offscreen() {
  if (!off) {
    off = document.createElement('canvas');
    off.width = W; off.height = H;
    offCtx = off.getContext('2d');
  }
  return offCtx;
}

/* ── the cliché poster (drawn into any ctx, with dismantle progress per element) ── */
function cloudMotif(ctx, x, y, s) {
  ctx.beginPath();
  ctx.arc(x, y, s, Math.PI * 0.2, Math.PI * 1.9);
  ctx.arc(x + s * 0.55, y + s * 0.1, s * 0.45, Math.PI * 1.1, Math.PI * 0.2, true);
  ctx.moveTo(x + s * 1.6, y);
  ctx.arc(x + s * 1.6, y, s * 0.6, Math.PI, Math.PI * 2.6);
  ctx.stroke();
}

function poster(ctx, t, st) {
  const tt = st.frozen ? T.freeze : t;
  // background: pure red → ink
  const bgK = st.bg;
  rect(ctx, 0, 0, W, H, '#FF0000');
  if (bgK > 0) {
    // glitchy horizontal band wipe
    const r = rng(77);
    for (let y = 0; y < H; y += 36) {
      const k = clamp(bgK * 1.6 - r() * 0.6);
      rect(ctx, 0, y, W * k, 37, C.ink);
    }
  }
  const gold = st.gold < 1 ? '#FFD700' : C.mattGold;
  // 祥云 pattern tiles (45 % coverage) — fall away with gravity
  const pr = rng(9);
  ctx.save();
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 11; gx++) {
    const id = gy * 11 + gx;
    const x0 = gx * 190 + (gy % 2) * 95 - 40, y0 = gy * 170 + 40;
    const delay = pr() * 0.35;
    const fall = Math.max(0, st.fallT - delay);
    const y = y0 + 1800 * fall * fall;
    const rot = (pr() - 0.5) * fall * 6;
    if (y > H + 200) continue;
    ctx.save();
    ctx.translate(x0, y);
    ctx.rotate(rot + Math.sin(tt * 2 + id) * 0.08);
    ctx.strokeStyle = gold;
    ctx.globalAlpha = 0.55;
    cloudMotif(ctx, 0, 0, 34);
    ctx.restore();
  }
  ctx.restore();
  // 回纹 border
  if (st.border < 1) {
    const k = 1 - st.border;
    ctx.save();
    ctx.fillStyle = gold;
    const m = 34, u = 18;
    for (let x = m; x < W - m; x += u * 4) {
      const off = (1 - k) * (x < W / 2 ? -600 : 600);
      ctx.fillRect(x + off, m, u * 3, u * 0.6); ctx.fillRect(x + off, m, u * 0.6, u * 2); ctx.fillRect(x + off + u * 2.4, m, u * 0.6, u * 2);
      ctx.fillRect(x + off, H - m - u * 0.6, u * 3, u * 0.6); ctx.fillRect(x + off, H - m - u * 2, u * 0.6, u * 2);
    }
    for (let y = m; y < H - m; y += u * 4) {
      const off = (1 - k) * (y < H / 2 ? -600 : 600);
      ctx.fillRect(m, y + off, u * 0.6, u * 3); ctx.fillRect(W - m - u * 0.6, y + off, u * 0.6, u * 3);
    }
    ctx.restore();
  }
  // bouncing neon particles (bounce easing — the AI-motion-template tell)
  if (st.particles < 1) {
    const r = rng(31);
    for (let i = 0; i < 26; i++) {
      const px = r() * W, ph = r() * 3, sp = 1.4 + r() * 1.6;
      const bounce = Math.abs(Math.sin(tt * sp * 3 + ph));
      const drop = st.particles * st.particles * 1400;
      const py = H * 0.86 - bounce * (180 + r() * 380) + drop;
      const col = i % 2 ? '#FF00FF' : '#00FFFF';
      ctx.save();
      ctx.shadowColor = col; ctx.shadowBlur = 24;
      ctx.fillStyle = col;
      ctx.globalAlpha = 1 - st.particles;
      ctx.beginPath(); ctx.arc(px, py, 7 + r() * 9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  // title: heavy, gold, bouncing, then rebuilt in 宋体 at a human scale
  const tk = st.title;
  const spring = st.frozen ? 1 : 1 + 0.18 * Math.exp(-((tt % 0.9375) * 6)) * Math.cos((tt % 0.9375) * 26);
  if (tk < 1) {
    ctx.save();
    ctx.translate(W / 2, H * 0.47);
    ctx.scale(spring * (1 - tk), spring * (1 - tk));
    ctx.font = F.serif(900, 250);
    ctx.textAlign = 'center';
    ctx.lineWidth = 16; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round';
    ctx.strokeText('国潮大赏', 0, 80);
    ctx.fillStyle = gold;
    ctx.shadowColor = '#FF00FF'; ctx.shadowBlur = 30;
    ctx.fillText('国潮大赏', 0, 80);
    ctx.restore();
    text(ctx, 'AI 国风  ·  限时上新  ·  爆款', W / 2, H * 0.47 + 190, { font: F.sans(900, 46), color: '#00FFFF', align: 'center', alpha: 1 - tk, track: 6 });
  }
}

/* ── clean resolution (what the engines steer toward) ── */
function clean(ctx, t, k) {
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha = k;
  rect(ctx, 0, 0, W, H, C.ink);
  // moon, thin and off-centre; one seal; type at reading size; void ≥ 60 %
  ctx.strokeStyle = C.moon;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W * 0.62, H * 0.42, 160 * ease.qiOut(clamp(k * 1.2)), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ease.qiOut(clamp(k * 1.1)));
  ctx.stroke();
  ['去', '俗', '存', '真'].forEach((ch, i) => text(ctx, ch, W * 0.62 + 260, H * 0.3 + i * 52, { font: F.serif(400, 38), color: C.moon, align: 'center', alpha: ease.qiOut(clamp(k * 2 - i * 0.15)) }));
  rect(ctx, W * 0.62 + 242, H * 0.3 + 4 * 52 - 18, 38, 38, C.seal, ease.qiOut(clamp(k * 2 - 0.8)));
  text(ctx, '境', W * 0.62 + 261, H * 0.3 + 4 * 52 + 12, { font: F.serif(900, 26), color: C.moon, align: 'center', alpha: ease.qiOut(clamp(k * 2 - 0.8)) });
  ctx.restore();
}

function tag(ctx, x, y, sev, msg, k, anchor) {
  if (k <= 0) return;
  const a = ease.qiOut(k);
  const font = F.sans(700, 21);
  const w = measure(ctx, msg, font) + 84;
  const ox = x + (1 - a) * 40;
  if (anchor) {
    line(ctx, anchor[0], anchor[1], ox, y - 12, '#FFFFFF', 2, a);
    ctx.save(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.globalAlpha = a;
    ctx.strokeRect(anchor[0] - 46, anchor[1] - 46, 92, 92); ctx.restore();
  }
  rect(ctx, ox, y - 36, w, 48, '#000000', a * 0.92);
  rect(ctx, ox, y - 36, 58, 48, sev === 'P0' ? '#FF2D2D' : '#FFFFFF', a);
  text(ctx, sev, ox + 29, y - 4, { font: F.grot(700, 20), color: '#000', align: 'center', alpha: a });
  text(ctx, msg, ox + 72, y - 4, { font, color: '#FFFFFF', alpha: a });
}

function glitchCopy(ctx, src, t, amount) {
  // slice displacement + RGB split
  const r = rng(Math.floor(t * 60) * 13 + 5);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const y = Math.floor(r() * H), h = 8 + Math.floor(r() * 70);
    const dx = (r() - 0.5) * 260 * amount;
    ctx.drawImage(src, 0, y, W, h, dx, y, W, h);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.5 * amount;
  ctx.drawImage(src, 14 * amount, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(src, -14 * amount, 0);
  ctx.restore();
}

export default {
  index: '03',
  label: '反俗套 · ANTI-CLICHÉ',
  duration: 15,
  bg: '#000',
  chromeColor: '#FFFFFF',
  grain: 0.09,
  render(ctx, t, env) {
    const { skill } = env.data;
    const before = skill.cliche.before, after = skill.cliche.after;
    const cb = skill.chineseness.before, ca = skill.chineseness.after;
    const D = T.dismantle;
    const st = {
      frozen: t >= T.freeze && t < D,
      fallT: Math.max(0, (t - D) / 0.9),
      border: ease.snap(prog(t, D + G.beat, D + G.beat * 2)),
      bg: ease.inOut(prog(t, D + G.beat * 2, D + G.beat * 3)),
      gold: t >= D + G.beat * 2.5 ? 1 : 0,
      particles: ease.qiIn(prog(t, D + G.beat * 3, D + G.beat * 4)),
      title: ease.qiIn(prog(t, D + G.beat * 4, D + G.beat * 5)),
    };
    const o = offscreen();
    o.save();
    o.clearRect(0, 0, W, H);
    poster(o, t, st);
    o.restore();

    // camera shake on the poster (it can't sit still)
    const shake = t < T.freeze ? 1 : 0;
    const sx = shake * Math.sin(t * 53) * 6, sy = shake * Math.cos(t * 41) * 5;
    ctx.drawImage(off, sx, sy);

    // glitch bursts on every P0 and on section cuts
    const p0Times = [];
    let gl = hit(t, T.freeze, 9) + hit(t, D, 8) + hit(t, T.clean, 8);
    before.violations.forEach((v, i) => {
      const t0 = T.freeze + 0.2 + i * G.s16 * 2;
      if (v.severity === 'P0') { p0Times.push(t0); gl += hit(t, t0, 14) * 0.8; }
    });
    if (gl > 0.05 && t < T.clean + 0.6) glitchCopy(ctx, off, t, clamp(gl));

    // scanner sweep (bar 2)
    if (t >= T.scan && t < T.freeze + 0.2) {
      const k = prog(t, T.scan, T.freeze);
      const y = H * ease.inOut(k);
      rect(ctx, 0, y - 2, W, 4, '#FFFFFF', 0.9);
      rect(ctx, 0, y - 90, W, 88, '#FFFFFF', 0.08);
      text(ctx, `detectCliches()  scanning ${Math.round(k * 100)}%`, 80, y - 18, { font: F.mono(500, 22), color: '#FFFFFF' });
    }

    // detection: freeze, desaturate, tag every violation the engine returns
    if (t >= T.freeze && t < D) {
      rect(ctx, 0, 0, W, H, '#000', 0.45);
      const anchors = [[W * 0.15, H * 0.2], [W / 2, H * 0.4], [W * 0.5, H * 0.05], [W * 0.5, H * 0.05], [W * 0.86, H * 0.62], [W * 0.3, H * 0.78], [W * 0.2, H * 0.83], [W * 0.75, H * 0.3], [W * 0.62, H * 0.86]];
      before.violations.forEach((v, i) => {
        const t0 = T.freeze + 0.2 + i * G.s16 * 2;
        const k = prog(t, t0, t0 + 0.18);
        const y = 150 + i * 72;
        const msg = v.message.length > 38 ? v.message.slice(0, 38) + '…' : v.message;
        tag(ctx, 980 - (i % 2) * 40, y, v.severity, msg, k, i < anchors.length ? anchors[i] : null);
      });
      // verdict
      const vk = ease.qiOut(prog(t, T.verdict, T.verdict + 0.3));
      if (vk > 0) {
        rect(ctx, 80, H - 330, 760, 250, '#FF2D2D', vk);
        text(ctx, 'CHINESENESS', 116, H - 268, { font: F.grot(700, 26), color: '#000', alpha: vk, track: 6 });
        text(ctx, String(cb.score), 110, H - 110, { font: F.grot(700, 170), color: '#000', alpha: vk });
        text(ctx, `/ 100  ${cb.level}`, 360, H - 118, { font: F.grot(700, 40), color: '#000', alpha: vk });
        text(ctx, `cliché ${before.overallScore.toFixed(2)} · ${before.clicheTypes.join(' + ')} · ${before.p0Count} P0`, 364, H - 200, { font: F.mono(500, 20), color: '#000', alpha: vk });
      }
    }

    // dismantle captions, one per beat
    if (t >= D && t < T.clean + 0.3) {
      const caps = ['纹样 45% → 0%', '回纹边框 → 留白', '#FF0000 → 玄墨 · #FFD700 → 哑金', 'bounce → cubic-bezier', '毛笔大标题 → 宋体', '虚实比 0.12 → 0.62'];
      caps.forEach((c, i) => {
        const t0 = D + i * G.beat * 0.75;
        const k = ease.qiOut(prog(t, t0, t0 + 0.2)) * (1 - ease.qiIn(prog(t, T.clean, T.clean + 0.3)));
        rect(ctx, 80, 150 + i * 70, measure(ctx, c, F.sans(900, 34)) + 40, 56, '#FFFFFF', k);
        text(ctx, c, 100, 192 + i * 70, { font: F.sans(900, 34), color: '#000', alpha: k });
      });
    }

    // resolution
    const ck = ease.inOut(prog(t, T.clean - 0.4, T.clean + 0.5));
    clean(ctx, t, ck);
    if (t >= T.clean) {
      const k = ease.qiOut(prog(t, T.clean + 0.2, T.clean + 0.6));
      const roll = ease.out(prog(t, T.clean + 0.2, T.clean + 1.5));
      const score = Math.round(lerp(cb.score, ca.score, roll));
      text(ctx, 'CHINESENESS', 120, 230, { font: F.grot(700, 24), color: C.moon, alpha: k * 0.8, track: 6 });
      text(ctx, String(score), 110, 430, { font: F.grot(700, 210), color: C.moon, alpha: k });
      text(ctx, roll >= 1 ? ca.level : '…', 120, 486, { font: F.grot(500, 34), color: C.gold, alpha: k, track: 4 });
      text(ctx, `cliché ${after.overallScore} · types [] · ${after.violations.length} violations`, 120, 530, { font: F.mono(400, 18), color: C.moon, alpha: k * 0.7 });
      // ten dimensions, before → after
      ca.dimensions.forEach((d, i) => {
        const y = 572 + i * 30;
        const b0 = cb.dimensions[i].score / 10, b1 = d.score / 10;
        const kk = ease.qiOut(prog(t, T.clean + 0.5 + i * G.s16 * 0.5, T.clean + 1.2 + i * G.s16 * 0.5));
        text(ctx, d.name, 120, y + 12, { font: F.sans(400, 17), color: C.moon, alpha: k * 0.8 });
        rect(ctx, 230, y, 300 * b0, 16, '#FF2D2D', k * 0.6);
        rect(ctx, 230, y, 300 * lerp(b0, b1, kk), 16, C.moon, k * 0.85);
      });
      const ek = ease.qiOut(prog(t, 14.0, 14.4));
      text(ctx, 'ANTI-CLICHÉ ENGINE', 120, H - 120, { font: F.grot(700, 40), color: C.moon, alpha: ek, track: 8 });
      text(ctx, 'detectCliches() · assessChineseness() — 国潮 / 古装 / 仿古 / AI国风', 120, H - 84, { font: F.mono(400, 17), color: C.moon, alpha: ek * 0.7 });
    }
  },
};
