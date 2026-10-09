// 02 五方正色 · COLOR — Swiss flat geometry at 120 BPM.
// Data: color-engine (FIVE_DIRECTION_COLORS, six presets with their real validation, single-hue ladder).

import { W, H, C, F, text, rect, wipe, ease, prog, lerp, clamp, grid, hit, segment, measure } from '../kit.js';

const G = grid(120); // beat 0.5 s
const PAPER = '#F1EEE7';
const INK = '#14151C';

// 五方: 北黑 上 · 西白 左 · 中黄 · 东青 右 · 南赤 下 (五色土 layout)
const FIVE = [
  { k: 'hei', zh: '黑', dir: '北', el: '水', hex: '#1A1A2E', dx: 0, dy: -1 },
  { k: 'bai', zh: '白', dir: '西', el: '金', hex: '#E8E4D9', dx: -1, dy: 0 },
  { k: 'huang', zh: '黄', dir: '中', el: '土', hex: '#C4A35A', dx: 0, dy: 0 },
  { k: 'qing', zh: '青', dir: '东', el: '木', hex: '#2E5C5A', dx: 1, dy: 0 },
  { k: 'chi', zh: '赤', dir: '南', el: '火', hex: '#8B2500', dx: 0, dy: 1 },
];
const onDark = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) < 140;
};

function square(ctx, x, y, s, hex, alpha = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  rect(ctx, -s / 2, -s / 2, s, s, hex, alpha);
  if (hex === '#E8E4D9') {
    ctx.strokeStyle = INK;
    ctx.globalAlpha = alpha * 0.9;
    ctx.lineWidth = 2;
    ctx.strokeRect(-s / 2 + 1, -s / 2 + 1, s - 2, s - 2);
  }
  ctx.restore();
}

/* ── A · 0–2 s  五方 cross slams in on 8ths ── */
function sceneCross(ctx, t) {
  const S = 210;
  const spin = ease.snap(prog(t, 1.5, 2.0));
  const fly = ease.qiIn(prog(t, 1.75, 2.1));
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(spin * Math.PI / 4);
  FIVE.forEach((f, i) => {
    const t0 = 0.12 + i * G.s16 * 2;
    const k = ease.qiOut(prog(t, t0, t0 + 0.28));
    if (k <= 0) return;
    const s = S * lerp(1.5, 1, k);
    const dist = S * (1 + fly * 6);
    const x = f.dx * dist, y = f.dy * dist;
    square(ctx, x, y, s, f.hex, clamp(k * 3));
    const col = onDark(f.hex) ? PAPER : INK;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-spin * Math.PI / 4);
    text(ctx, f.zh, 0, 30, { font: F.sans(900, 108), color: col, align: 'center', alpha: k });
    text(ctx, `${f.dir} · ${f.el}`, 0, 74, { font: F.sans(400, 18), color: col, align: 'center', alpha: k * 0.8, track: 6 });
    text(ctx, f.hex, -S / 2 + 14, -S / 2 + 26, { font: F.mono(400, 13), color: col, alpha: k * 0.7 });
    ctx.restore();
  });
  ctx.restore();
}

/* ── B · 2–4 s  title ── */
function sceneTitle(ctx, t) {
  const chars = ['五', '方', '正', '色'];
  const size = 250;
  const x0 = W / 2 - (size * 4 + 30 * 3) / 2;
  chars.forEach((ch, i) => {
    const t0 = 2.0 + i * G.s16 * 2;
    const k = ease.qiOut(prog(t, t0, t0 + 0.35));
    const x = x0 + i * (size + 30);
    // a colored block drops behind each glyph, then the glyph cuts in
    const f = FIVE[[0, 3, 4, 2][i]];
    wipe(ctx, ease.qiOut(prog(t, t0 - 0.05, t0 + 0.2)), x, 330, size, size + 40, 'down', () => rect(ctx, x, 330, size, size + 40, f.hex));
    wipe(ctx, k, x - 10, 300, size + 20, size + 120, 'up', () =>
      text(ctx, ch, x + size / 2, 330 + size - 18, { font: F.sans(900, size), color: onDark(f.hex) ? PAPER : INK, align: 'center' }));
  });
  const k = ease.qiOut(prog(t, 2.75, 3.3));
  text(ctx, 'FIVE DIRECTIONS · FIVE ELEMENTS', W / 2, 720 + (1 - k) * 20, { font: F.grot(700, 30), color: INK, align: 'center', alpha: k, track: 10 });
  text(ctx, '青 木 东   ·   赤 火 南   ·   黄 土 中   ·   白 金 西   ·   黑 水 北', W / 2, 772 + (1 - k) * 20, { font: F.sans(400, 22), color: INK, align: 'center', alpha: k * 0.7, track: 4 });
  // exit: everything slides up on the downbeat
  return ease.qiIn(prog(t, 3.75, 4.0));
}

/* ── C · 4–7.5 s  君臣佐使 70 : 20 : 10 ── */
function sceneRatio(ctx, t) {
  const parts = [
    { zh: '君', role: 'MAIN', pct: 70, hex: '#1A1A2E', t0: 4.0 },
    { zh: '臣', role: 'SECONDARY', pct: 20, hex: '#E8E4D9', t0: 4.5 },
    { zh: '佐', role: 'ACCENT', pct: 10, hex: '#B8860B', t0: 5.0 },
  ];
  const morph = ease.snap(prog(t, 6.0, 6.5));
  const morph2 = ease.snap(prog(t, 7.0, 7.4));
  let x = 0;
  parts.forEach((p, i) => {
    const k = ease.qiOut(prog(t, p.t0, p.t0 + 0.4));
    const w = (W * p.pct) / 100;
    // layout 1: vertical stripes · layout 2: horizontal bands · layout 3: a nested square
    const a = { x, y: 0, w, h: H };
    const yb = (H * parts.slice(0, i).reduce((s, q) => s + q.pct, 0)) / 100;
    const b = { x: 0, y: yb, w: W, h: (H * p.pct) / 100 };
    const sq = [{ x: 0, y: 0, w: W, h: H }, { x: W - 760, y: 140, w: 620, h: 620 }, { x: W - 390, y: 470, w: 250, h: 250 }][i];
    const L = (u, v, m) => ({ x: lerp(u.x, v.x, m), y: lerp(u.y, v.y, m), w: lerp(u.w, v.w, m), h: lerp(u.h, v.h, m) });
    const r = L(L(a, b, morph), sq, morph2);
    wipe(ctx, k, r.x, r.y, r.w, r.h, i === 0 ? 'right' : 'down', () => rect(ctx, r.x, r.y, r.w, r.h, p.hex));
    x += w;
    const col = i === 1 ? INK : PAPER;
    const n = Math.round(p.pct * ease.out(prog(t, p.t0, p.t0 + 0.5)));
    const tx = lerp(lerp(a.x + 40, b.x + 60 + i * 520, morph), [120, W - 720, W - 365][i], morph2);
    const ty = lerp(lerp(H - 120, b.y + b.h - 40, morph), [H - 140, 260, 520][i], morph2);
    const big = lerp(lerp(i === 2 ? 120 : 260, 150, morph), [300, 150, 70][i], morph2);
    text(ctx, String(n), tx, ty, { font: F.grot(700, big), color: col, alpha: k });
    text(ctx, `${p.zh}  ${p.role}`, tx + 6, ty - big * 0.78, { font: F.sans(700, 24), color: col, alpha: k * 0.85, track: 4 });
  });
  const k = ease.qiOut(prog(t, 5.3, 5.8)) * (1 - ease.qiIn(prog(t, 7.3, 7.5)));
  text(ctx, '君臣佐使  主色定调 · 辅色稳场 · 点缀提神', 120, 150, { font: F.sans(500, 30), color: PAPER, alpha: k, track: 3 });
  text(ctx, 'colorEngine.generateColorScheme() — ratio 70 : 20 : 10', 120, 196, { font: F.mono(400, 18), color: PAPER, alpha: k * 0.7 });
}

/* ── D · 7.5–13.5 s  six presets, two beats each ── */
function scenePresets(ctx, t, presets) {
  // one card holds longer (10.5 → 12.0): the film's single still breath
  const starts = presets.map((_, i) => [7.5, 8.5, 9.5, 10.5, 12.0, 12.75][i]);
  const i = segment(t, starts);
  if (i < 0) return;
  const p = presets[i];
  const t0 = starts[i];
  const [main, secondary, accent, bg] = p.palette;
  const r = p.ratio;
  const k = (d, len = 0.3) => ease.qiOut(prog(t, t0 + d, t0 + d + len));
  rect(ctx, 0, 0, W, H, bg);
  const layout = i % 6;
  ctx.save();
  if (layout === 0) { // stripes in ratio
    const tot = r.main + r.secondary + r.accent;
    let x = 0;
    [[main, r.main], [secondary, r.secondary], [accent, r.accent]].forEach(([hex, v], j) => {
      const w = (W * 0.62 * v) / tot;
      wipe(ctx, k(j * G.s16), 120 + x, 140, w, H - 280, 'up', () => rect(ctx, 120 + x, 140, w, H - 280, hex));
      x += w;
    });
  } else if (layout === 1) { // horizon bands
    wipe(ctx, k(0), 0, 0, W, H * (r.main + 0.2), 'down', () => rect(ctx, 0, 0, W, H * (r.main + 0.2), main));
    wipe(ctx, k(G.s16), 0, H * 0.72, W, H * r.secondary, 'right', () => rect(ctx, 0, H * 0.72, W, H * r.secondary, secondary));
    rect(ctx, W * 0.7, H * 0.5, 90 * k(G.s16 * 2), 90 * k(G.s16 * 2), accent);
  } else if (layout === 2) { // sun/moon disc
    const rr = 330 * k(0, 0.4);
    ctx.fillStyle = main; ctx.beginPath(); ctx.arc(W * 0.66, H * 0.5, rr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = secondary; ctx.lineWidth = 26 * k(G.s16); ctx.beginPath(); ctx.arc(W * 0.66, H * 0.5, rr + 60, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k(G.s16, 0.6)); ctx.stroke();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(W * 0.66 + 250, H * 0.5 - 250, 26 * k(G.s16 * 3), 0, Math.PI * 2); ctx.fill();
  } else if (layout === 3) { // quarters
    wipe(ctx, k(0), W * 0.38, 0, W * 0.62, H, 'left', () => rect(ctx, W * 0.38, 0, W * 0.62, H, main));
    wipe(ctx, k(G.s16), W * 0.38, H * 0.62, W * 0.31, H * 0.38, 'up', () => rect(ctx, W * 0.38, H * 0.62, W * 0.31, H * 0.38, secondary));
    rect(ctx, W * 0.69, H * 0.62, W * 0.31 * k(G.s16 * 2), 40, accent);
  } else if (layout === 4) { // diagonal
    ctx.fillStyle = main;
    ctx.beginPath(); const s = k(0, 0.4);
    ctx.moveTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W - W * 0.75 * s, H); ctx.lineTo(W - W * 0.35 * s, 0); ctx.closePath(); ctx.fill();
    rect(ctx, 120, H - 220, 560 * k(G.s16), 22, secondary);
    rect(ctx, 120, H - 180, 140 * k(G.s16 * 2), 22, accent);
  } else { // nested squares
    [[main, 760], [secondary, 470], [accent, 120]].forEach(([hex, s], j) => {
      const kk = k(j * G.s16);
      rect(ctx, W * 0.66 - (s * kk) / 2, H / 2 - (s * kk) / 2, s * kk, s * kk, hex);
    });
  }
  ctx.restore();
  // label block — on its own card so it reads on any palette
  const lk = k(G.s16 * 2, 0.35);
  const dark = onDark(bg);
  const col = dark ? PAPER : INK;
  text(ctx, `0${i + 1}`, 120, 120, { font: F.grot(700, 22), color: col, alpha: lk, track: 4 });
  text(ctx, p.name, 120, 230, { font: F.sans(900, 92), color: col, alpha: lk });
  text(ctx, `${p.key}  ·  ${p.mood}`, 124, 282, { font: F.sans(400, 22), color: col, alpha: lk * 0.8, track: 2 });
  p.palette.forEach((hex, j) => {
    const x = 124 + j * 150;
    rect(ctx, x, 320, 28, 28, hex, lk);
    ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = lk * 0.5; ctx.strokeRect(x + 0.5, 320.5, 27, 27); ctx.restore();
    text(ctx, hex, x + 38, 341, { font: F.mono(400, 15), color: col, alpha: lk * 0.85 });
  });
  const ratio = `${Math.round(r.main * 100)} : ${Math.round(r.secondary * 100)} : ${Math.round(r.accent * 100)} : ${Math.round(r.bg * 100)}`;
  text(ctx, `君臣佐使  ${ratio}`, 124, 392, { font: F.mono(400, 16), color: col, alpha: lk * 0.75 });
  // verdict stamp — the engine checks its own presets
  const sk = ease.qiOut(prog(t, t0 + 0.5, t0 + 0.62));
  const ok = p.pass;
  ctx.save();
  ctx.translate(124, 470);
  ctx.scale(lerp(1.4, 1, sk), lerp(1.4, 1, sk));
  ctx.globalAlpha = clamp(sk * 3);
  const label = ok ? `PASS  ${p.score}/10` : `FAIL  ${p.score}/10 · P0 平均饱和度66%>60%`;
  const bw = measure(ctx, label, F.grot(700, 22), 3) + 36;
  ctx.fillStyle = ok ? col : '#B71C1C';
  ctx.fillRect(0, -30, bw, 44);
  text(ctx, label, 18, 0, { font: ok ? F.grot(700, 22) : F.sans(700, 20), color: ok ? (dark ? INK : PAPER) : PAPER, track: 3 });
  ctx.restore();
}

/* ── E · 13.5–15 s  single-hue ladder → end title ── */
function sceneLadder(ctx, t, ladder) {
  const steps = ladder.steps;
  const h = H / steps.length;
  steps.forEach((s, i) => {
    const t0 = 13.5 + i * G.s16 * 0.5;
    const k = ease.qiOut(prog(t, t0, t0 + 0.3));
    const fromLeft = i % 2 === 0;
    wipe(ctx, k, 0, i * h, W, h + 1, fromLeft ? 'right' : 'left', () => rect(ctx, 0, i * h, W, h + 1, s.hex));
    text(ctx, `${s.hex}  L${s.lightness}  ${s.breath}`, fromLeft ? 120 : W - 120, i * h + h / 2 + 7, { font: F.mono(400, 16), color: s.lightness > 55 ? INK : PAPER, align: fromLeft ? 'left' : 'right', alpha: k * 0.8 });
  });
  const k = ease.qiOut(prog(t, 14.0, 14.45));
  rect(ctx, W / 2 - 430, H / 2 - 120, 860, 240, PAPER, k);
  text(ctx, 'COLOR ENGINE', W / 2, H / 2 + 6, { font: F.grot(700, 84), color: INK, align: 'center', alpha: k, track: 8 });
  text(ctx, '五方正色 · 君臣佐使 · 单色相深耕', W / 2, H / 2 + 62, { font: F.sans(500, 24), color: INK, align: 'center', alpha: k * 0.8, track: 6 });
}

export default {
  index: '02',
  label: '五方正色 · COLOR',
  duration: 15,
  bg: PAPER,
  chromeColor: INK,
  grain: 0.06,
  render(ctx, t, env) {
    const { skill } = env.data;
    // a beat-locked camera punch keeps the flat graphics alive
    // (the punch rests for a beat and a half mid-film — the one held breath)
    const p = 1 + (t >= 10.0 && t < 12.0 ? 0 : 0.012 * hit(t % G.beat, 0, 14));
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(p, p);
    ctx.translate(-W / 2, -H / 2);
    if (t < 2.05) sceneCross(ctx, t);
    else if (t < 4.0) {
      const out = sceneTitle(ctx, t);
      if (out > 0) rect(ctx, 0, H * (1 - out), W, H * out, '#1A1A2E');
    } else if (t < 7.5) sceneRatio(ctx, t);
    else if (t < 13.5) scenePresets(ctx, t, skill.color.presets);
    else sceneLadder(ctx, t, skill.color.ladder);
    ctx.restore();
  },
};
