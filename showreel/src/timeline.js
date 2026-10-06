// Choreography: time → uniforms + overlay drawing. Pure function of `t`,
// so any frame can be rendered on its own, in any order.

import { CUES, HITS, CHAPTERS, PENTATONIC, SIXTEENTH, BEAT, DURATION, FPS, WIDTH, HEIGHT } from './score.js';
import { ease, prog, lerp, clamp, decay, noise1 } from './ease.js';

const W = WIDTH, H = HEIGHT;
const LINE_Y = [0.14, 0.07, 0.0, -0.07, -0.14];
const LZ = [6.0, 4.4, 3.2, 2.3, 1.6];
const STRING_X = [-0.62, 0.62];
const PLUCK_X = [-0.25, 0.18, -0.08, 0.31, -0.36];

// scene units (y up, 1 = frame height, origin at centre) → canvas pixels
const sx = (x) => W / 2 + x * H;
const sy = (y) => H / 2 - y * H;

const FG = 'rgb(255,0,0)';
const GOLD = 'rgb(0,255,0)';
const SEAL = 'rgb(0,0,255)';

const F = {
  zh: (w, px) => `${w} ${px}px "Noto Serif SC"`,
  lat: (w, px, it = false) => `${it ? 'italic ' : ''}${w} ${px}px "Cormorant Garamond"`,
  mono: (w, px) => `${w} ${px}px "JetBrains Mono"`,
};

/* ───────────── string physics ───────────── */

function plucksFor(i) {
  const list = [];
  if (i === 2) list.push({ t: CUES.pluck, a: 0.05 });
  list.push({ t: CUES.strings[i], a: i === 2 ? 0.022 : 0.03 });
  list.push({ t: CUES.morph + 0.045 * i, a: 0.016 }); // glissando sweeps the five strings
  return list;
}

function stringState(i, t) {
  let amp = 0, ph = 0, hot = 0;
  for (const p of plucksFor(i)) {
    if (t < p.t) continue;
    const dt = t - p.t;
    const env = Math.exp(-dt * 3.4) * p.a;
    if (env * 1.2 > Math.abs(amp)) { // latest strong pluck owns the phase
      amp = env;
      ph = dt * Math.PI * 2 * (6.5 + i * 1.4);
    }
    hot = Math.max(hot, Math.exp(-dt * 7));
  }
  return { amp, ph, hot };
}

/* ───────────── river: an S-line from the foreground into depth ───────────── */

const RIVER = Array.from({ length: 24 }, (_, k) => {
  const u = k / 23;
  const z = lerp(1.25, 5.8, Math.pow(u, 1.25));
  const x = 0.5 * Math.sin(u * Math.PI * 2.2 + 0.7) * (1 - 0.75 * u) - 0.16 * u;
  const y = -0.56 + 0.4 * (1 - Math.pow(1 - u, 2.4));
  return { x, y, z, w: lerp(5, 0.9, Math.pow(u, 0.6)) };
});

function riverUniforms(camZ, camC) {
  const pts = RIVER.map((r) => {
    const zr = Math.max(r.z - camZ, 0.05);
    const s = r.z / zr;
    return { x: camC[0] + (r.x - camC[0]) * s, y: camC[1] + (r.y - camC[1]) * s, w: r.w * Math.min(s, 6), z: r.z };
  });
  const cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
  const total = cum[cum.length - 1] || 1;
  return {
    uRiver: { vec4arr: new Float32Array(pts.flatMap((p) => [p.x, p.y, p.w, p.z])) },
    uRiverS: { floatarr: new Float32Array(cum.map((c) => c / total)) },
  };
}

/* ───────────── overlay helpers ───────────── */

function text(ctx, str, x, y, { font, color = FG, alpha = 1, align = 'left', base = 'alphabetic', track = 0 }) {
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.globalAlpha = clamp(alpha);
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.letterSpacing = `${track}px`;
  ctx.fillText(str, x, y);
  ctx.restore();
}

/** Mask-wipe reveal: content slides `dy` px while a clip opens top→bottom. */
function revealed(ctx, k, box, dy, draw) {
  if (k <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h * k);
  ctx.clip();
  ctx.translate(0, (1 - k) * dy);
  draw();
  ctx.restore();
}

function hairline(ctx, x0, y0, x1, y1, color, alpha, w = 1) {
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = clamp(alpha);
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

let sealCanvas = null;
function drawSeal(ctx, cx, cy, size, scale, alpha) {
  if (alpha <= 0.002) return;
  if (!sealCanvas) {
    const S = 256;
    sealCanvas = document.createElement('canvas');
    sealCanvas.width = sealCanvas.height = S;
    const c = sealCanvas.getContext('2d');
    // rough-edged square, like stone carved by hand
    c.fillStyle = '#0000ff';
    c.beginPath();
    const pts = [];
    const m = 14;
    for (let k = 0; k < 64; k++) {
      const side = Math.floor(k / 16), f = (k % 16) / 16;
      const j = (Math.sin(k * 12.9898) * 43758.5453 % 1) * 3.2;
      const e = [[m + f * (S - 2 * m), m], [S - m, m + f * (S - 2 * m)], [S - m - f * (S - 2 * m), S - m], [m, S - m - f * (S - 2 * m)]][side];
      pts.push([e[0] + (side % 2 ? j : 0), e[1] + (side % 2 ? 0 : j)]);
    }
    pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
    // 白文「境」: one character carved out of the stone (drawn in the type channel → reads white)
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#ff0000';
    c.font = F.zh(900, 178);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('境', S / 2, S / 2 + 8);
    // stone wear
    c.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 140; k++) {
      const rx = (Math.sin(k * 78.233) * 43758.5453 % 1 + 1) % 1, ry = (Math.sin(k * 12.9898 + 4.1) * 43758.5453 % 1 + 1) % 1;
      c.beginPath();
      c.arc(rx * S, ry * S, 0.6 + (k % 5) * 0.45, 0, Math.PI * 2);
      c.fill();
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(alpha);
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.drawImage(sealCanvas, -size / 2, -size / 2, size, size);
  ctx.restore();
}

/* ───────────── the timeline ───────────── */

export function frameState(t, ov, hud, glyph) {
  const u = {};
  const m = {};
  const fin = { uFrame: Math.round(t * FPS), uBloom: 0.85, uGrain: 0.034, uFade: 0 };
  let glyphDirty = false;

  // overlays are opaque black; everything is added channel by channel
  for (const c of [ov, hud]) {
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
  }

  const inRidge = t < CUES.flipToInk;
  const inFlow = t >= CUES.flipToInk && t < CUES.clouds;
  const inCloud = t >= CUES.clouds && t < CUES.montage[0];
  const inGlyph = t >= CUES.montage[0] && t < CUES.circle;
  const inCircle = t >= CUES.circle;
  Object.assign(u, { uWRidge: +inRidge, uWFlow: +inFlow, uWCloud: +inCloud, uWGlyph: +inGlyph, uWCircle: +inCircle });

  /* ── 阴阳 flips ── */
  if (t < CUES.flipToPaper) Object.assign(m, { uInv: [0, 0, 0, 0.01], uInvMode: [0, 0] });
  else if (t < CUES.flipToInk) {
    const k = ease.outExpo(prog(t, CUES.flipToPaper, CUES.flipToPaper + 0.6));
    Object.assign(m, { uInv: [-0.39, 0.28, k * 2.3, 0.012], uInvMode: [0, 1] });
  } else {
    const k = ease.outExpo(prog(t, CUES.flipToInk, CUES.flipToInk + 0.55));
    Object.assign(m, { uInv: [0.0, -0.05, k * 2.3, 0.012], uInvMode: [1, 0] });
  }

  /* ── impacts: shake + zoom punch ── */
  let shx = 0, shy = 0, punch = 1;
  for (const h of HITS) {
    const e = decay(t, h.t, 13) * h.amp;
    shx += noise1(t * 38 + h.t * 7) * e * 0.0045;
    shy += noise1(t * 41 + h.t * 3 + 9) * e * 0.0045;
    punch += decay(t, h.t, 9) * h.amp * 0.022;
  }
  Object.assign(m, { uShake: [shx, shy], uPunch: punch, uZoomBlur: [0.5, 0.5, 0], uDirBlur: [0, 0], uShaftsA: 0 });

  /* ── I · II  strings → mountains ── */
  if (inRidge) {
    const morph = ease.snap(prog(t, CUES.morph, CUES.flipToPaper + 0.15));
    const wide = ease.inOut(prog(t, CUES.morph, CUES.flipToPaper));
    const head = ease.qiOut(prog(t, CUES.drawStart, CUES.drawEnd));
    const lineY = [], amp = [], ph = [], la = [], hot = [];
    for (let i = 0; i < 5; i++) {
      const s = stringState(i, t);
      const split = ease.qiOut(prog(t, CUES.strings[i], CUES.strings[i] + 0.42));
      lineY.push(lerp(0, LINE_Y[i], i === 2 ? 1 : split));
      amp.push(s.amp * (1 - morph));
      ph.push(s.ph);
      la.push(i === 2 ? 1 : clamp(split * 3) * (t >= CUES.strings[i] ? 1 : 0));
      hot.push(s.hot * (1 - morph));
    }
    // camera: still → slow push (承) → accelerate (push) → dive into the river (末尾加速)
    const push = ease.in(prog(t, CUES.flipToPaper, CUES.dive)) * 0.75;
    const dive = ease.qiIn(prog(t, CUES.dive, CUES.flipToInk)) * 0.62;
    const camZ = push + dive;
    const camC = [lerp(0.0, -0.1, ease.inOut(prog(t, CUES.flipToPaper, CUES.flipToInk))), lerp(0.0, -0.3, ease.inOut(prog(t, CUES.flipToPaper, CUES.flipToInk)))];
    const fill = t < CUES.flipToPaper ? 0.22 * ease.breath(prog(t, CUES.morph + 0.2, CUES.flipToPaper)) : lerp(0.22, 1, ease.qiOut(prog(t, CUES.flipToPaper, CUES.flipToPaper + 0.7)));
    Object.assign(u, {
      uLineY: { floatarr: new Float32Array(lineY) },
      uLineAmp: { floatarr: new Float32Array(amp) },
      uLinePh: { floatarr: new Float32Array(ph) },
      uLineA: { floatarr: new Float32Array(la.map((a) => a * lerp(1, 0.9, morph))) },
      uLineHot: { floatarr: new Float32Array(hot) },
      uPluckX: { floatarr: new Float32Array(PLUCK_X) },
      uLineX: [lerp(STRING_X[0], -1.3, wide), lerp(STRING_X[1], 1.3, wide)],
      uHeadX: t < CUES.drawEnd ? lerp(STRING_X[0], STRING_X[1], head) : 9,
      uMorph: morph,
      uFill: fill,
      uCamZ: camZ,
      uCamC: camC,
      uMist: ease.breath(prog(t, CUES.morph + 0.3, CUES.flipToPaper + 0.6)),
      uMistT: t * 1.6 + camZ * 3,
      uLineW: lerp(1.1, 0.9, morph),
      uRiverDraw: ease.breath(prog(t, CUES.riverIn, CUES.titleOut + 0.2)),
      uRiverA: t >= CUES.riverIn ? 1 : 0,
      uRiverT: t,
      ...riverUniforms(camZ, camC),
    });
    if (t > CUES.dive) {
      const k = prog(t, CUES.dive, CUES.flipToInk);
      m.uZoomBlur = [0.5 + camC[0] * H / W, 0.5 + camC[1], ease.in(k) * 0.16];
    } else if (t > CUES.push) {
      m.uZoomBlur = [0.5 + camC[0] * H / W, 0.5 + camC[1], ease.in(prog(t, CUES.push, CUES.dive)) * 0.03];
    }

    // pentatonic labels beside each string (宫 商 角 徵 羽)
    const labelOut = 1 - ease.breath(prog(t, CUES.morph, CUES.morph + 0.35));
    for (let i = 0; i < 5; i++) {
      const a = ease.qiOut(prog(t, CUES.strings[i], CUES.strings[i] + 0.3)) * labelOut;
      const y = sy(lineY[i]);
      const x = sx(STRING_X[0]) - 34 - (1 - a) * 18;
      text(ov, PENTATONIC[i].name, x, y + 8, { font: F.zh(500, 24), align: 'right', alpha: a });
      text(ov, PENTATONIC[i].roman, sx(STRING_X[1]) + 34 + (1 - a) * 18, y + 4, { font: F.mono(300, 11), alpha: a * 0.65, track: 3 });
    }

    // title — 气韵生动, set vertically on the right third
    if (t >= CUES.titleIn && t < CUES.dive) {
      const out = ease.qiIn(prog(t, CUES.titleOut, CUES.titleOut + 0.38));
      const chars = ['气', '韵', '生', '动'];
      const X = 1544, Y0 = 250, step = 92;
      chars.forEach((ch, k) => {
        const kIn = ease.qiOut(prog(t, CUES.titleIn + k * SIXTEENTH, CUES.titleIn + k * SIXTEENTH + 0.42));
        const box = { x: X - 60, y: Y0 + k * step - 72, w: 120, h: 92 };
        revealed(ov, kIn * (1 - out), box, 26, () => text(ov, ch, X, Y0 + k * step, { font: F.zh(600, 70), align: 'center' }));
      });
      const g = ease.qiOut(prog(t, CUES.titleIn + 0.1, CUES.titleIn + 0.9)) * (1 - out);
      hairline(ov, 1476, 184, 1476, 184 + 380 * g, GOLD, 0.9 * g, 1.2);
      const sub = ease.qiOut(prog(t, CUES.titleIn + BEAT, CUES.titleIn + BEAT + 0.5)) * (1 - out);
      text(ov, '谢赫 · 六法之一', 1544, 640 + (1 - sub) * 12, { font: F.zh(400, 19), align: 'center', alpha: sub * 0.9, track: 4 });
      text(ov, 'spirit-resonance, life-motion', 1544, 680 + (1 - sub) * 12, { font: F.lat(500, 25, true), align: 'center', alpha: sub * 0.85 });
    }
  }

  /* ── III  水 · 风 · 烟 ── */
  if (inFlow) {
    const lt = t - CUES.flipToInk;
    const gust = ease.qiOut(prog(t, CUES.gust, CUES.gust + 0.35)) * (1 - ease.breath(prog(t, CUES.gust + 0.5, CUES.drop + 0.2)));
    const smoke = ease.snap(prog(t, CUES.smoke, CUES.smoke + 0.42));
    const speedUp = ease.in(prog(t, CUES.smoke, CUES.clouds));
    const flowT = lt * 1.15 + gust * 0.6 + speedUp * speedUp * 1.6;
    const dropK = prog(t, CUES.drop - 0.3, CUES.drop);
    Object.assign(u, {
      uFlowT: flowT,
      uFlowZoom: lerp(1.25, 1.0, ease.qiOut(prog(t, CUES.flipToInk, CUES.flipToInk + 0.8))),
      uFlowRoll: -0.12 * smoke + 0.04 * gust,
      uFlowOff: [0, 0],
      uVortex: gust * 3.2,
      uVort: [-0.28, 0.06, 0.34, -0.1],
      uRipple: [0.14, 0.02, Math.max(t - CUES.drop, 0), t >= CUES.drop ? 0.034 : 0],
      uSmoke: smoke,
      uFlowA: 1,
      uFlowDens: 0.0125,
      uFlowBand: lerp(0.05, 0.9, ease.qiOut(prog(t, CUES.flipToInk, CUES.flipToInk + 0.7))),
      uDrop: t < CUES.drop && dropK > 0 ? [0.14, lerp(0.56, 0.02, ease.in(dropK)), 1] : [0, 0, 0],
    });
    if (t > CUES.smoke + 0.3) m.uZoomBlur = [0.5, 0.95, ease.in(prog(t, CUES.smoke + 0.3, CUES.clouds)) * 0.12];
  }

  /* ── IV  云 · 光 ── */
  if (inCloud) {
    const lt = t - CUES.clouds;
    const part = ease.qiOut(prog(t, CUES.moon, CUES.moon + 0.55));
    Object.assign(u, {
      uCloudZ: 2.6 * (1 - Math.exp(-lt * 2.8)) + lt * 0.45,
      uCloudT: lt,
      uMoon: [0.0, 0.1, lerp(0.06, 0.075, part)],
      uMoonA: ease.breath(prog(t, CUES.clouds, CUES.clouds + 0.5)),
      uPart: part,
      uCloudA: 1,
    });
    m.uZoomBlur = [0.5, 0.6, decay(t, CUES.clouds, 4) * 0.12];
    m.uShaftsA = ease.breath(prog(t, CUES.moon - 0.2, CUES.moon + 0.5)) * 1.0;
    m.uShaftCenter = [0.5, 0.6];
  }

  /* ── V  势 — five characters, accelerating ── */
  if (inGlyph) {
    const names = [['云', 'CLOUD'], ['水', 'WATER'], ['烟', 'SMOKE'], ['风', 'WIND'], ['光', 'LIGHT']];
    let k = 0;
    for (let i = 0; i < 5; i++) if (t >= CUES.montage[i]) k = i;
    const t0 = CUES.montage[k];
    const t1 = k < 4 ? CUES.montage[k + 1] : CUES.collapse;
    const lk = prog(t, t0, t1);
    const collapse = ease.qiIn(prog(t, CUES.collapse, CUES.circle));
    const scale = (1.12 - 0.12 * ease.outExpo(lk * 1.6)) * (1 - collapse * 0.97);
    glyph.globalCompositeOperation = 'source-over';
    glyph.fillStyle = '#000';
    glyph.fillRect(0, 0, W, H);
    glyph.save();
    glyph.translate(W / 2, H / 2 + 10);
    glyph.scale(scale, scale);
    glyph.rotate(collapse * 0.6);
    glyph.font = F.zh(700, 600);
    glyph.textAlign = 'center';
    glyph.textBaseline = 'middle';
    glyph.fillStyle = '#ff0000';
    glyph.fillText(names[k][0], 0, 0);
    glyph.restore();
    glyphDirty = true;
    Object.assign(u, { uGlyphMode: k, uGlyphT: t - CUES.montage[0] + k * 0.7, uGlyphA: 1 - collapse * 0.5 });
    const ca = (1 - collapse) * ease.qiOut(prog(t, t0, t0 + 0.08));
    text(ov, `0${k + 1} / 05`, W / 2 - 330, 900, { font: F.mono(300, 13), alpha: ca * 0.7, track: 3 });
    text(ov, names[k][1], W / 2 + 330, 900, { font: F.mono(400, 13), alpha: ca * 0.7, align: 'right', track: 6 });
    hairline(ov, W / 2 - 330, 872, W / 2 + 330, 872, FG, ca * 0.3);
    m.uZoomBlur = [0.5, 0.5, collapse * 0.25 + decay(t, t0, 18) * 0.05];
  }

  /* ── VI  圆 · 印 ── */
  if (inCircle) {
    const draw = ease.qiOut(prog(t, CUES.circle, CUES.circle + 0.62)) * 0.965;
    const glint = t > CUES.shimmer ? ease.breath(prog(t, CUES.shimmer, CUES.shimmer + 0.7)) : -1;
    Object.assign(u, {
      uRing: [0.0, 0.075, 0.2, 0.0062],
      uRingDraw: draw,
      uRingA0: Math.PI * 0.6,
      uRingGlint: glint,
      uRingA: 1,
      uRingT: t,
      uHills: ease.breath(prog(t, CUES.circle + 0.2, CUES.circle + 1.4)),
    });
    m.uZoomBlur = [0.5, 0.5 + 0.075, decay(t, CUES.circle, 7) * 0.08];

    // work title 一气呵成 — the inscription (题款), read first; the seal 「境」 signs it
    const ix = 1236, iy = 296;
    ['一', '气', '呵', '成'].forEach((ch, k) => {
      const a = ease.qiOut(prog(t, CUES.seal - 0.2 + k * SIXTEENTH * 0.5, CUES.seal + 0.35 + k * SIXTEENTH * 0.5));
      revealed(ov, a, { x: ix - 32, y: iy + k * 46 - 38, w: 64, h: 46 }, 10, () => text(ov, ch, ix, iy + k * 46, { font: F.zh(500, 34), align: 'center', alpha: 0.94 }));
    });
    const sealK = prog(t, CUES.seal, CUES.seal + 0.14);
    if (t >= CUES.seal) drawSeal(ov, ix, iy + 4 * 46 + 30, 58, lerp(1.28, 1, ease.qiOut(sealK)), clamp(sealK * 4));

    // identity — 境 JING, set under the moon like a signature line, not a logo lockup
    const n1 = ease.qiOut(prog(t, CUES.name, CUES.name + 0.6));
    const idY = 791 + (1 - n1) * 12;
    ov.save();
    ov.font = F.zh(600, 58);
    const wZh = ov.measureText('境').width;
    ov.font = F.lat(600, 46);
    ov.letterSpacing = '18px';
    const wJ = ov.measureText('JING').width - 18;
    ov.restore();
    const gap = 34;
    const x0 = W / 2 - (wZh + gap + wJ) / 2;
    text(ov, '境', x0, idY + 2, { font: F.zh(600, 58), alpha: n1 });
    text(ov, 'JING', x0 + wZh + gap, idY, { font: F.lat(600, 46), alpha: n1, track: 18 });
    const n2 = ease.qiOut(prog(t, CUES.tagline - SIXTEENTH * 2, CUES.tagline + 0.45));
    text(ov, 'Chinese Aesthetic Intelligence', W / 2, 838 + (1 - n2) * 10, { font: F.lat(500, 24), align: 'center', alpha: n2 * 0.86, track: 3 });
    const n3 = ease.qiOut(prog(t, CUES.tagline + SIXTEENTH * 2, CUES.tagline + 0.8));
    text(ov, '气韵为骨 · 法度为器', W / 2 + 4, 881 + (1 - n3) * 8, { font: F.zh(400, 17), align: 'center', alpha: n3 * 0.72, track: 8 });
    fin.uFade = ease.in(prog(t, DURATION - 0.22, DURATION)) * 0.92;
  }

  /* ── HUD: crop marks, chapter, timecode, beat ticker ── */
  const hudA = ease.breath(prog(t, 0.05, 0.5)) * (1 - ease.breath(prog(t, CUES.name - 0.3, CUES.name + 0.3)));
  if (hudA > 0.002) {
    const inset = 44, L = 16;
    for (const [x, y, dx, dy] of [[inset, inset, 1, 1], [W - inset, inset, -1, 1], [inset, H - inset, 1, -1], [W - inset, H - inset, -1, -1]]) {
      hairline(hud, x, y, x + dx * L, y, FG, hudA * 0.8);
      hairline(hud, x, y, x, y + dy * L, FG, hudA * 0.8);
    }
    text(hud, 'JING  —  IN ONE BREATH  ’26', 72, 76, { font: F.mono(400, 12), alpha: hudA, track: 3 });
    let ch = CHAPTERS[0];
    for (const c of CHAPTERS) if (t >= c.t) ch = c;
    const chK = ease.qiOut(prog(t, ch.t, ch.t + 0.3));
    text(hud, ch.en, W - 72, 76, { font: F.mono(400, 12), alpha: hudA * chK, align: 'right', track: 4 });
    const enW = ch.en.length * (7.2 + 4) + 18; // JetBrains Mono advance 0.6em + tracking
    text(hud, ch.zh, W - 72 - enW, 77, { font: F.zh(600, 15), alpha: hudA * chK, align: 'right' });
    text(hud, ch.id, W - 72 - enW - 30, 76, { font: F.mono(300, 12), alpha: hudA * chK * 0.6, align: 'right' });
    const fr = Math.round(t * FPS);
    const tc = `00:00:${String(Math.floor(fr / FPS)).padStart(2, '0')}:${String(fr % FPS).padStart(2, '0')}`;
    text(hud, tc, 72, H - 64, { font: F.mono(300, 12), alpha: hudA * 0.85, track: 2 });
    const b = Math.floor(t / BEAT);
    for (let k = 0; k < 20; k++) {
      const x = W - 72 - (19 - k) * 11 - Math.floor((19 - k) / 4) * 8;
      const on = k === b ? 1 - prog(t, b * BEAT, b * BEAT + BEAT) * 0.6 : k < b ? 0.35 : 0.15;
      const h = k === b ? lerp(16, 8, ease.outExpo(prog(t, b * BEAT, b * BEAT + 0.3))) : 6;
      hairline(hud, x, H - 64, x, H - 64 - h, FG, hudA * on, 1.5);
    }
    text(hud, '80 BPM', W - 72 - 19 * 11 - 4 * 8 - 18, H - 64, { font: F.mono(300, 11), alpha: hudA * 0.55, align: 'right', track: 2 });
  }

  return { scene: u, map: m, fin, glyphDirty };
}
