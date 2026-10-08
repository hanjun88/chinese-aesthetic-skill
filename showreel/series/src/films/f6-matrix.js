// 06 八维 · EVALUATION MATRIX — layered paper-cut at 96 BPM.
// Data: design-compiler's Chinese Aesthetic Evaluation Matrix, run on its own step6-a evidence
// (data/matrix.json): 6 machine assertions → 8 semantic judgments. Machine 6/6 PASS, semantic
// 5 PASS / 2 INCONCLUSIVE / 1 FAIL — the film is about that gap.

import { W, H, C, F, text, rect, line, ease, prog, lerp, clamp, grid, hit, measure } from '../kit.js';

const G = grid(96); // beat 0.625 s
const PAPER = '#ECE7DB';
const SHADE = 'rgba(40,30,20,0.28)';
const INK = '#1F2430';
const JUDGE = { PASS: '#2E5C5A', INCONCLUSIVE: '#C4A35A', FAIL: '#B71C1C' };
const ASSERT = [
  ['focalHierarchy', 'focal-hierarchy', '宾主揖让', ['focalCenterOffset', 'dominanceSeparation']],
  ['voidSolid', 'void-solid-ratio', '计白当黑', ['negativeSpaceRatio', 'emptyRegionContinuity']],
  ['qiyunContinuity', 'qiyun-continuity', '气韵连贯', ['opticalFlowCoherence', 'motionContinuity']],
  ['spatialDepth', 'spatial-depth-layers', '层次与远近', ['depthLayerCount', 'layerSeparation']],
  ['colorRelationship', 'color-relationship', '色彩关系', ['contrastRatio', 'temperatureBias']],
  ['materialRelationship', 'material-relationship', '材质关系', ['dominantRoughness', 'microDetailDistribution']],
];

function paperShape(ctx, draw, fill, lift = 1) {
  ctx.save();
  ctx.shadowColor = SHADE;
  ctx.shadowBlur = 18 * lift;
  ctx.shadowOffsetY = 8 * lift;
  ctx.fillStyle = fill;
  ctx.beginPath();
  draw();
  ctx.fill();
  ctx.restore();
}

/* cut-paper hills: layered bands that slide in with parallax */
function hills(ctx, t, k) {
  const cols = ['#D9D2C1', '#C9C0AB', '#B5AD98', '#8E8A7E', '#5E6670'];
  cols.forEach((col, i) => {
    const kk = ease.qiOut(prog(t, i * G.s16 * 1.5, i * G.s16 * 1.5 + 0.9)) * k;
    const base = H - 60 - i * 34 + (1 - kk) * 400;
    const drift = Math.sin(t * 0.5 + i) * 18 * (i + 1) * 0.3;
    paperShape(ctx, () => {
      ctx.moveTo(-20, H + 20);
      for (let x = -20; x <= W + 40; x += 40) {
        const y = base - 80 - 60 * Math.sin(x * 0.004 + i * 1.7) - 30 * Math.sin(x * 0.011 + i);
        ctx.lineTo(x + drift, y);
      }
      ctx.lineTo(W + 40, H + 20);
      ctx.closePath();
    }, col, 0.6 + i * 0.15);
  });
}

function card(ctx, x, y, w, h, rot, flip, a, m) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(Math.max(0.02, Math.abs(Math.cos((1 - flip) * Math.PI / 2))), 1);
  paperShape(ctx, () => ctx.rect(-w / 2, -h / 2, w, h), '#F6F2EA', 1);
  const k = flip;
  text(ctx, m.zh, -w / 2 + 22, -h / 2 + 52, { font: F.serif(900, 34), color: INK, alpha: k });
  text(ctx, m.id, -w / 2 + 22, -h / 2 + 82, { font: F.mono(500, 14), color: '#6B6457', alpha: k });
  m.lines.forEach((l, i) => text(ctx, l, -w / 2 + 22, -h / 2 + 122 + i * 26, { font: F.mono(400, 14), color: INK, alpha: k * 0.85 }));
  rect(ctx, -w / 2 + 22, h / 2 - 50, 84, 30, JUDGE[m.status] || INK, k);
  text(ctx, m.status, -w / 2 + 64, h / 2 - 29, { font: F.grot(700, 15), color: '#F6F2EA', align: 'center', alpha: k, track: 2 });
  ctx.restore();
}

function petal(ctx, cx, cy, ang, len, wid, col, k, label, judgment) {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  const L = len * ease.qiOut(k);
  paperShape(ctx, () => {
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(wid, -L * 0.25, wid * 0.9, -L * 0.8, 0, -L);
    ctx.bezierCurveTo(-wid * 0.9, -L * 0.8, -wid, -L * 0.25, 0, 0);
  }, col, 0.9);
  ctx.rotate(-ang);
  const lx = Math.sin(ang) * L * 0.62, ly = -Math.cos(ang) * L * 0.62;
  text(ctx, label, lx, ly + 8, { font: F.serif(700, 26), color: '#F6F2EA', align: 'center', alpha: clamp(k * 2 - 0.6) });
  text(ctx, judgment, lx, ly + 34, { font: F.mono(500, 12), color: '#F6F2EA', align: 'center', alpha: clamp(k * 2 - 0.8) * 0.85, track: 2 });
  ctx.restore();
}

export default {
  index: '06',
  label: '八维 · EVALUATION MATRIX',
  duration: 15,
  bg: PAPER,
  chromeColor: INK,
  grain: 0.08,
  render(ctx, t, env) {
    const { matrix } = env.data;
    const m = matrix.machine, s = matrix.semantic;
    const dims = Object.values(s.dimensions);

    // ── 0–2.5: paper layers and the title ──
    const hk = 1 - ease.inOut(prog(t, 12.2, 13.0));
    hills(ctx, t, hk);
    const tk = ease.qiOut(prog(t, 0.5, 1.1)) * (1 - ease.qiIn(prog(t, 2.2, 2.5)));
    text(ctx, '评估矩阵', W / 2, H * 0.42, { font: F.serif(900, 150), color: INK, align: 'center', alpha: tk, track: 20 });
    text(ctx, 'CHINESE AESTHETIC EVALUATION MATRIX · TWO LAYERS', W / 2, H * 0.42 + 70, { font: F.grot(700, 24), color: INK, align: 'center', alpha: tk * 0.8, track: 8 });
    text(ctx, '机器断言 6  →  语义裁决 8', W / 2, H * 0.42 + 116, { font: F.sans(500, 26), color: INK, align: 'center', alpha: tk * 0.7, track: 6 });

    // ── 2.5–6.25: layer 1, six machine assertions dealt like cards ──
    const L1 = ease.qiIn(prog(t, 6.0, 6.5));
    if (t >= 2.4 && t < 6.6) {
      text(ctx, '第一层 · MACHINE ASSERTIONS', 120, 170, { font: F.sans(900, 40), color: INK, alpha: ease.qiOut(prog(t, 2.5, 2.8)) * (1 - L1) });
      text(ctx, `passRate ${m.passRate.toFixed(2)} · 证据来自物理测量`, 122, 210, { font: F.mono(400, 18), color: '#6B6457', alpha: ease.qiOut(prog(t, 2.6, 2.9)) * (1 - L1) });
      ASSERT.forEach(([key, id, zh, keys], i) => {
        const a = m[key];
        const t0 = 2.6 + i * G.s16 * 2;
        const deal = ease.qiOut(prog(t, t0, t0 + 0.45));
        const flip = ease.inOut(prog(t, t0 + 0.25, t0 + 0.55));
        const ang = (i - 2.5) * 0.11;
        const x = lerp(W / 2, W / 2 + (i - 2.5) * 285, deal);
        const y = lerp(H + 300, H * 0.58 + Math.abs(i - 2.5) * 22, deal) - L1 * 900;
        const lines = keys.map((k2) => `${k2} ${typeof a.metrics[k2] === 'number' ? +a.metrics[k2].toFixed(3) : a.metrics[k2]}`);
        card(ctx, x, y, 260, 360, ang * deal, flip, deal, { zh, id, lines, status: a.status });
      });
    }

    // ── 6.25–10.6: layer 2, eight semantic judgments unfold as petals ──
    const cx = W / 2, cy = H / 2 + 30;
    const zoom = ease.inOut(prog(t, 10.6, 11.3)) * (1 - ease.inOut(prog(t, 12.4, 13.1)));
    if (t >= 6.2 && t < 13.2) {
      ctx.save();
      // slide the flower to the left third so the evaluator's words get the right
      ctx.translate(-520 * zoom, 30 * zoom);
      ctx.translate(cx, cy); ctx.scale(1 + zoom * 0.12, 1 + zoom * 0.12); ctx.translate(-cx, -cy);
      dims.forEach((d, i) => {
        const t0 = 6.3 + i * G.s16 * 1.5;
        const k = prog(t, t0, t0 + 0.6);
        const ang = (i / 8) * Math.PI * 2;
        const dim = zoom > 0 && i !== 1 ? 1 - zoom * 0.7 : 1;
        ctx.save(); ctx.globalAlpha = dim;
        petal(ctx, cx, cy, ang, 330, 110, JUDGE[d.judgment], k, d.dimension ?? d.name, d.judgment);
        ctx.restore();
      });
      const ck = ease.qiOut(prog(t, 6.3, 6.6));
      paperShape(ctx, () => ctx.arc(cx, cy, 92 * ck, 0, Math.PI * 2), '#F6F2EA', 1.2);
      text(ctx, '裁决', cx, cy + 14, { font: F.serif(900, 40), color: INK, align: 'center', alpha: ck });
      ctx.restore();
      const lk = ease.qiOut(prog(t, 6.4, 6.8)) * (1 - zoom);
      text(ctx, '第二层 · SEMANTIC JUDGMENT', 120, 170, { font: F.sans(900, 40), color: INK, alpha: lk });
      text(ctx, '机器指标只提供证据 · 文化解读由语义层裁决', 122, 214, { font: F.sans(400, 20), color: '#6B6457', alpha: lk });
      // legend
      Object.entries(JUDGE).forEach(([k2, col], i) => {
        rect(ctx, 122 + i * 220, H - 160, 22, 22, col, lk);
        text(ctx, k2, 154 + i * 220, H - 142, { font: F.grot(700, 17), color: INK, alpha: lk, track: 2 });
      });
    }

    // ── 10.6–13.1: the gap — machine PASS, semantic FAIL ──
    if (zoom > 0) {
      const d = s.dimensions.jibaiDanghei;
      const v = m.voidSolid;
      const qx = W * 0.5, qy = 230;
      const k = zoom;
      text(ctx, 'void-solid-ratio', qx, qy, { font: F.mono(500, 20), color: INK, alpha: k });
      rect(ctx, qx, qy + 16, 140, 34, JUDGE.PASS, k);
      text(ctx, `machine ${v.status}`, qx + 70, qy + 39, { font: F.grot(700, 16), color: '#F6F2EA', align: 'center', alpha: k });
      text(ctx, '≠', qx + 190, qy + 46, { font: F.grot(700, 48), color: INK, alpha: k });
      rect(ctx, qx + 250, qy + 16, 160, 34, JUDGE.FAIL, k);
      text(ctx, `semantic ${d.judgment}`, qx + 330, qy + 39, { font: F.grot(700, 16), color: '#F6F2EA', align: 'center', alpha: k });
      text(ctx, `negativeSpaceRatio ${v.metrics.negativeSpaceRatio}`, qx, qy + 100, { font: F.mono(500, 22), color: JUDGE.FAIL, alpha: k });
      // the rationale, in the evaluator's own words, revealed phrase by phrase
      const parts = d.rationale.split('。').filter(Boolean).map((p) => p + '。');
      parts.forEach((p, i) => {
        const pk = ease.qiOut(prog(t, 10.9 + i * G.beat, 11.3 + i * G.beat)) * k;
        const linesOut = [];
        let cur = '';
        for (const ch of p) { cur += ch; if (cur.length >= 20) { linesOut.push(cur); cur = ''; } }
        if (cur) { if (/^[。，、]+$/.test(cur) && linesOut.length) linesOut[linesOut.length - 1] += cur; else linesOut.push(cur); }
        linesOut.forEach((ln, j) => text(ctx, ln, qx, qy + 180 + i * 130 + j * 48, { font: F.serif(700, 36), color: INK, alpha: pk }));
      });
    }

    // ── 13.1–15: tally ──
    const ek = ease.qiOut(prog(t, 13.1, 13.5));
    if (ek > 0) {
      const counts = { PASS: 0, INCONCLUSIVE: 0, FAIL: 0 };
      dims.forEach((d) => { counts[d.judgment]++; });
      let x = 160;
      Object.entries(counts).forEach(([k2, n], i) => {
        const kk = ease.qiOut(prog(t, 13.1 + i * G.s16, 13.5 + i * G.s16));
        const w = 1600 * (n / dims.length) * kk;
        paperShape(ctx, () => ctx.rect(x, 420, w, 140), JUDGE[k2], 1);
        text(ctx, `${n}  ${k2}`, x + 24, 512, { font: F.grot(700, 40), color: '#F6F2EA', alpha: kk });
        x += 1600 * (n / dims.length);
      });
      text(ctx, `machine passRate ${m.passRate.toFixed(2)}   ·   semantic passRate ${s.passRate.toFixed(2)}`, 160, 640, { font: F.mono(500, 24), color: INK, alpha: ek });
      text(ctx, 'Semantic Judgment ≠ Machine Metric', 160, 360, { font: F.latin(600, 56, true), color: INK, alpha: ek });
      text(ctx, 'evaluateMachineAssertions() → evaluateSemanticDimensions() · design-compiler/chinese-aesthetic', 160, 690, { font: F.mono(400, 16), color: '#6B6457', alpha: ek * 0.9 });
    }
  },
};
