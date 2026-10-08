// 04 营造法式 · PROPORTION — blueprint drafting at 96 BPM.
// Data: spatialEngine.generateSpatialOrder (axis, 5 bays, 三段式, depth layers, void ratio)
//       proportionEngine (classic ratios, palace recommendation, validation).

import { W, H, C, F, text, rect, line, drawOn, ease, prog, lerp, clamp, grid, hit, measure } from '../kit.js';

const G = grid(96); // beat 0.625 s
const BG = '#0E2740';
const LN = '#DCE8F2';
const DIM = '#7FA6C6';
const GOLD = '#E3C46A';
const RED = '#FF6B57';

function gridLines(ctx, t) {
  const k = ease.qiOut(prog(t, 0, 1.1));
  for (let x = 0; x <= W; x += 40) line(ctx, x, 0, x, H * k, x % 200 === 0 ? '#2B4C6E' : '#183654', 1);
  for (let y = 0; y <= H; y += 40) line(ctx, 0, y, W * k, y, y % 200 === 0 ? '#2B4C6E' : '#183654', 1);
}

function dimLine(ctx, x0, y, x1, label, k, col = DIM, above = true) {
  if (k <= 0) return;
  const a = ease.qiOut(clamp(k));
  const xm = (x0 + x1) / 2, half = ((x1 - x0) / 2) * a;
  line(ctx, xm - half, y, xm + half, y, col, 1.2);
  line(ctx, x0, y - 8, x0, y + 8, col, 1.2, a);
  line(ctx, x1, y - 8, x1, y + 8, col, 1.2, a);
  text(ctx, label, xm, y + (above ? -10 : 24), { font: F.mono(400, 15), color: col, align: 'center', alpha: a });
}

function vDim(ctx, x, y0, y1, label, k, col = GOLD) {
  if (k <= 0) return;
  const a = ease.qiOut(clamp(k));
  drawOn(ctx, x, y0, x, y0 + (y1 - y0), a, col, 1.6);
  line(ctx, x - 8, y0, x + 8, y0, col, 1.6, a);
  line(ctx, x - 8, y1, x + 8, y1, col, 1.6, a);
  text(ctx, label, x - 18, (y0 + y1) / 2 + 6, { font: F.sans(700, 22), color: col, align: 'right', alpha: a });
}

/** The elevation: base, columns, roof with 举折 curve and 出檐. Everything scales with `s`. */
function elevation(ctx, t, spatial, rec, o) {
  const { cx, ground, s, t0, alpha = 1, labels = true } = o;
  const bays = spatial.baySystem.bays;
  const tp = spatial.layers.threePart; // 1 : 2 : 1.5
  const unit = 120 * s;
  const baseH = unit * tp.base, bodyH = unit * tp.body, roofH = unit * tp.roof;
  const totalW = bays.reduce((a, b) => a + b.width, 0) * 0.6 * s;
  const left = cx - totalW / 2;
  const eave = rec.eaveColumn * bodyH; // 出檐 = eave : column
  const k = (d, len = 0.4) => prog(t, t0 + d, t0 + d + len);
  ctx.save();
  ctx.globalAlpha *= alpha;
  // 台基
  const bk = ease.qiOut(k(0));
  drawOn(ctx, left - 30 * s, ground, left + totalW + 30 * s, ground, bk, LN, 2);
  drawOn(ctx, left - 30 * s, ground - baseH, left + totalW + 30 * s, ground - baseH, ease.qiOut(k(0.12)), LN, 2);
  drawOn(ctx, left - 30 * s, ground, left - 30 * s, ground - baseH, ease.qiOut(k(0.2)), LN, 2);
  drawOn(ctx, left + totalW + 30 * s, ground, left + totalW + 30 * s, ground - baseH, ease.qiOut(k(0.2)), LN, 2);
  // 柱 — six columns, one per 16th
  let x = left;
  const xs = [x];
  bays.forEach((b) => { x += b.width * 0.6 * s; xs.push(x); });
  const colTop = ground - baseH - bodyH;
  xs.forEach((cxx, i) => {
    const ck = ease.qiOut(k(0.45 + i * G.s16 * 0.6, 0.3));
    drawOn(ctx, cxx, ground - baseH, cxx, colTop, ck, LN, 2.2);
  });
  // 阑额
  drawOn(ctx, left, colTop + 14 * s, left + totalW, colTop + 14 * s, ease.qiOut(k(1.1)), LN, 1.6);
  drawOn(ctx, left, colTop, left + totalW, colTop, ease.qiOut(k(1.15)), LN, 1.6);
  // bay dimensions 明间 / 次间
  if (labels) {
    bays.forEach((b, i) => {
      const dk = k(1.3 + i * G.s16 * 0.5, 0.35);
      dimLine(ctx, xs[i], ground + 46, xs[i + 1], `${b.name} ${Math.round(b.width)}`, dk, b.isMing ? GOLD : DIM, false);
    });
  }
  // 屋顶: eave line beyond the columns, concave 举折 slope, ridge
  const ek = ease.qiOut(k(2.0, 0.45));
  const eL = left - eave, eR = left + totalW + eave;
  const eY = colTop - 10 * s;
  drawOn(ctx, xs[0], eY, eL, eY + 18 * s, ek, LN, 2);
  drawOn(ctx, xs[xs.length - 1], eY, eR, eY + 18 * s, ek, LN, 2);
  const rk = ease.inOut(k(2.3, 0.7));
  const ridgeY = colTop - roofH;
  const ridgeL = cx - totalW * 0.32, ridgeR = cx + totalW * 0.32;
  ctx.save();
  ctx.strokeStyle = LN;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  const N = 40;
  // concave curve from eave corner to ridge — 举折: steeper near the top
  for (let side = 0; side < 2; side++) {
    const x0 = side ? eR : eL, x1 = side ? ridgeR : ridgeL;
    for (let i = 0; i <= N * rk; i++) {
      const u = i / N;
      const px = lerp(x0, x1, u);
      const py = lerp(eY + 18 * s, ridgeY, Math.pow(u, 1.8));
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
  ctx.restore();
  drawOn(ctx, ridgeL, ridgeY, ridgeR, ridgeY, ease.qiOut(k(2.9, 0.3)), LN, 3);
  // 鸱吻 — two small ridge ends
  const ck2 = ease.qiOut(k(3.1, 0.25));
  if (ck2 > 0) {
    [ridgeL, ridgeR].forEach((rx, j) => {
      const d = j ? 1 : -1;
      drawOn(ctx, rx, ridgeY, rx, ridgeY - 26 * s, ck2, LN, 2);
      drawOn(ctx, rx, ridgeY - 26 * s, rx - d * 14 * s, ridgeY - 34 * s, ck2, LN, 2);
    });
  }
  ctx.restore();
  return { left, totalW, ground, baseH, bodyH, roofH, colTop, ridgeY, eave, eL, eR, xs };
}

export default {
  index: '04',
  label: '营造法式 · PROPORTION',
  duration: 15,
  bg: BG,
  chromeColor: LN,
  grain: 0.07,
  render(ctx, t, env) {
    const { skill } = env.data;
    const spatial = skill.spatial;
    const rec = skill.proportion.recommended;
    const classic = skill.proportion.classic;

    // camera: drift on beats, a push for the detail, pull back for the sheet
    const push = ease.inOut(prog(t, 9.4, 11.2)) * (1 - ease.inOut(prog(t, 12.2, 13.4)));
    const pan = Math.sin(t * 0.4) * 10;
    const z = 1 + push * 0.55 + 0.006 * hit(t % G.beat, 0, 12);
    ctx.save();
    ctx.translate(W / 2 + pan, H / 2);
    ctx.scale(z, z);
    ctx.translate(-W / 2 - push * 330, -H / 2 + push * 120);

    gridLines(ctx, t);

    // 中轴 — central axis drops in
    const ak = ease.qiOut(prog(t, 1.25, 1.9));
    drawOn(ctx, W / 2, 0, W / 2, H, ak, GOLD, 1.5);
    ctx.save(); ctx.setLineDash([10, 8]); ctx.restore();
    text(ctx, `中轴 · offset ${spatial.axis.offsetPercent}% · tolerance ${spatial.axis.tolerance * 100}%`, W / 2 + 14, 132, { font: F.mono(500, 16), color: GOLD, alpha: ak });

    // √2 — 方五斜七: a square, its diagonal swung down to the base
    const sq = 210, sx = 210, sy = 520;
    const s1 = ease.qiOut(prog(t, 2.5, 3.0));
    const s2 = ease.inOut(prog(t, 3.0, 3.6));
    const s3 = ease.qiOut(prog(t, 3.6, 4.0));
    const fade = 1 - ease.inOut(prog(t, 9.3, 9.9));
    ctx.save();
    ctx.globalAlpha *= fade;
    if (s1 > 0) {
      ctx.strokeStyle = LN; ctx.lineWidth = 1.8;
      ctx.strokeRect(sx, sy - sq * s1, sq * s1, sq * s1);
      drawOn(ctx, sx, sy, sx + sq, sy - sq, s1, DIM, 1.2);
    }
    if (s2 > 0) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8;
      ctx.beginPath();
      const a0 = -Math.PI / 4, a1 = 0;
      ctx.arc(sx, sy, sq * Math.SQRT2, a0, lerp(a0, a1, s2));
      ctx.stroke();
      const ang = lerp(a0, a1, s2);
      line(ctx, sx, sy, sx + Math.cos(ang) * sq * Math.SQRT2, sy + Math.sin(ang) * sq * Math.SQRT2, GOLD, 2);
    }
    if (s3 > 0) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4;
      ctx.strokeRect(sx, sy - sq, sq * Math.SQRT2 * s3, sq);
      text(ctx, '方五斜七', sx, sy - sq - 60, { font: F.serif(900, 44), color: LN, alpha: s3 });
      const v = (1 + (Math.SQRT2 - 1) * ease.out(prog(t, 3.6, 4.4))).toFixed(4);
      text(ctx, `√2 = ${v}`, sx, sy - sq - 22, { font: F.mono(500, 22), color: GOLD, alpha: s3 });
    }
    // classic ratio table — golden ratio is listed, and struck: 西方（非中式首选）
    classic.forEach((r, i) => {
      const t0 = 4.1 + i * G.s16 * 2;
      const kk = ease.qiOut(prog(t, t0, t0 + 0.25));
      const y = sy + 70 + i * 34;
      text(ctx, `${r.name.padEnd(4, '　')}  ${r.value.toFixed(3)}`, sx, y, { font: F.mono(400, 17), color: r.key === 'golden' ? RED : LN, alpha: kk });
      text(ctx, r.source, sx + 250, y, { font: F.sans(400, 14), color: DIM, alpha: kk });
      if (r.key === 'golden') drawOn(ctx, sx - 6, y - 6, sx + 470, y - 6, ease.qiOut(prog(t, t0 + 0.3, t0 + 0.55)), RED, 2);
    });
    ctx.restore();

    // depth progression 前庭 → 中殿 → 后堂 (depth 1 / 0.6 / 0.36), drawn as a sheet legend
    const depth = spatial.depth.layers;
    const dfade = 1 - ease.qiIn(prog(t, 14.6, 14.9));
    let lx = 150;
    depth.forEach((L, i) => {
      const sc = 0.2 * L.depth;
      const t0 = 10.0 + i * G.beat * 0.5;
      const gg = elevation(ctx, t, spatial, rec, { cx: lx + 576 * sc + 22 * sc, ground: 250, s: sc, t0, alpha: L.opacity * dfade, labels: false });
      const kk = ease.qiOut(prog(t, t0 + 0.6, t0 + 0.9)) * dfade;
      text(ctx, `${L.name}  ${L.depth}`, gg.left, 280, { font: F.sans(500, 15), color: i ? DIM : LN, alpha: kk });
      text(ctx, `α ${L.opacity} · blur ${L.blur}`, gg.left, 300, { font: F.mono(400, 12), color: DIM, alpha: kk });
      lx += 1152 * sc + 70;
    });
    const pk2 = ease.qiOut(prog(t, 11.2, 11.5)) * dfade;
    text(ctx, spatial.depth.description, 150, 330, { font: F.sans(400, 15), color: DIM, alpha: pk2 });
    const g = elevation(ctx, t, spatial, rec, { cx: W / 2 + 250, ground: 800, s: 1, t0: 5.0 });

    // 三段式 brackets 台基 : 屋身 : 屋顶 = 1 : 2 : 1.5
    const tp = spatial.layers.threePart;
    const bx = g.left - g.eave - 60;
    vDim(ctx, bx, g.ground, g.ground - g.baseH, `台基 ${tp.base}`, prog(t, 8.4, 8.7));
    vDim(ctx, bx, g.ground - g.baseH, g.colTop, `屋身 ${tp.body}`, prog(t, 8.7, 9.0));
    vDim(ctx, bx, g.colTop, g.ridgeY, `屋顶 ${tp.roof}`, prog(t, 9.0, 9.3));
    text(ctx, `三段式 · ${tp.name}`, bx - 18, g.ground + 44, { font: F.sans(700, 20), color: GOLD, align: 'right', alpha: ease.qiOut(prog(t, 9.0, 9.4)) });
    // 出檐 projection = 0.45 × column height
    const ek = prog(t, 9.4, 9.8);
    dimLine(ctx, g.eL, g.colTop - 46, g.xs[0], `出檐 ${rec.eaveColumn} × 柱高`, ek, GOLD);

    ctx.restore();

    // void note (honest: the palace preset lands at 0.40 and the engine says so)
    const vk = ease.qiOut(prog(t, 11.2, 11.6)) * (1 - ease.qiIn(prog(t, 14.6, 14.9)));
    text(ctx, `voidSolid ${spatial.voidSolid.voidRatio.toFixed(2)} — ${spatial.voidSolid.recommendation}`, 64, H - 100, { font: F.sans(500, 20), color: RED, alpha: vk });

    // title block, bottom right, like a drawing sheet
    const tk = ease.qiOut(prog(t, 0.6, 1.2));
    const bxx = W - 600, byy = 110;
    ctx.save();
    ctx.globalAlpha = tk;
    ctx.strokeStyle = LN; ctx.lineWidth = 1.5;
    ctx.strokeRect(bxx, byy, 536, 150);
    line(ctx, bxx, byy + 70, bxx + 536, byy + 70, LN, 1);
    line(ctx, bxx + 300, byy + 70, bxx + 300, byy + 150, LN, 1);
    ctx.restore();
    text(ctx, '营造法式', bxx + 22, byy + 52, { font: F.serif(900, 40), color: LN, alpha: tk });
    text(ctx, 'PROPORTION ENGINE', bxx + 230, byy + 48, { font: F.grot(700, 22), color: LN, alpha: tk, track: 4 });
    text(ctx, 'SHEET 04 / 07', bxx + 22, byy + 104, { font: F.mono(400, 15), color: DIM, alpha: tk });
    text(ctx, 'SCALE 1 : 0.6 px', bxx + 22, byy + 130, { font: F.mono(400, 15), color: DIM, alpha: tk });
    const v = skill.proportion.validation;
    const pk = ease.qiOut(prog(t, 12.6, 12.8));
    text(ctx, pk > 0 ? `PASS ${v.score}/10` : '— —', bxx + 318, byy + 112, { font: F.grot(700, 30), color: pk > 0 ? GOLD : DIM, alpha: tk });
    text(ctx, `h:w ${v.results['height-width'].ratio.toFixed(3)} ≈ 1/√2`, bxx + 318, byy + 138, { font: F.mono(400, 14), color: DIM, alpha: tk * pk });

    // stamp
    if (pk > 0) {
      ctx.save();
      ctx.translate(W - 330, 380);
      ctx.rotate(-0.12);
      const sc = lerp(1.5, 1, pk);
      ctx.scale(sc, sc);
      ctx.globalAlpha = clamp(pk * 3) * (1 - ease.qiIn(prog(t, 14.6, 14.9)));
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
      ctx.strokeRect(-130, -46, 260, 92);
      text(ctx, '合 法 度', 0, 16, { font: F.serif(900, 44), color: GOLD, align: 'center', track: 8 });
      ctx.restore();
    }
  },
};
