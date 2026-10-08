// 05 编译 · DESIGN COMPILER — terminal / data-flow at 128 BPM.
// Data: a real run of hanjun88/design-compiler (data/compiler.json, data/render-*.png):
// four compile outcomes, the SHA-256 hash chain, the execution plan, and the software
// rasterizer's output rendered twice to prove byte-identical determinism.

import { W, H, C, F, text, rect, line, wipe, ease, prog, lerp, clamp, grid, hit, decode, measure, segment } from '../kit.js';

const G = grid(128);
const BAR = G.beat * 4; // 1.875 s
const BG = '#0B0D12';
const FG = '#E6E1D3';
const DIMC = '#5C6B7A';
const OK = '#D4AF37';
const BAD = '#E0442C';

const STAGES = ['INPUT', 'G1 DATA', 'G2 GRAMMAR', 'G3 CAPABILITY', 'PLAN', 'RENDER', 'EVAL'];

function pipelineBar(ctx, t, active, y = 120) {
  const x0 = 160, x1 = W - 160;
  const step = (x1 - x0) / (STAGES.length - 1);
  line(ctx, x0, y, x1, y, DIMC, 1.5, ease.qiOut(prog(t, 0.2, 0.8)));
  STAGES.forEach((s, i) => {
    const x = x0 + i * step;
    const on = i <= active;
    const k = ease.qiOut(prog(t, 0.3 + i * G.s16 * 0.5, 0.6 + i * G.s16 * 0.5));
    ctx.save();
    ctx.globalAlpha = k;
    ctx.fillStyle = on ? (i === active ? OK : FG) : BG;
    ctx.strokeStyle = on ? (i === active ? OK : FG) : DIMC;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(x - 9, y - 9, 18, 18); ctx.fill(); ctx.stroke();
    ctx.restore();
    text(ctx, s, x, y + 40, { font: F.mono(i === active ? 600 : 400, 15), color: i === active ? OK : on ? FG : DIMC, align: 'center', alpha: k, track: 1 });
  });
  // the packet travelling along the bus
  const px = x0 + clamp(active, 0, STAGES.length - 1) * step;
  ctx.save();
  ctx.shadowColor = OK; ctx.shadowBlur = 18;
  rect(ctx, px - 5, y - 5, 10, 10, OK, ease.qiOut(prog(t, 0.6, 0.9)));
  ctx.restore();
}

function jsonLines(ir) {
  const L = [];
  const fmt = (x) => JSON.stringify(x);
  const add = (path, p) => L.push({ path, value: fmt(p.value), conf: p.confidence });
  add('/composition/focalPoint', ir.composition.focalPoint);
  add('/composition/negativeSpaceRatio', ir.composition.negativeSpaceRatio);
  add('/composition/depthLayerCount', ir.composition.depthLayerCount);
  add('/camera/fov', ir.camera.fov);
  add('/lighting/keyLight/azimuth', ir.lighting.keyLight.azimuth);
  add('/lighting/keyLight/colorTemp', ir.lighting.keyLight.colorTemp);
  add('/materials/0/baseType', ir.materials[0].baseType);
  add('/color/dominant', ir.color.dominant);
  add('/color/secondary', ir.color.secondary);
  add('/color/accent', ir.color.accent);
  return L;
}

function cursor(t) { return Math.floor(t * 4) % 2 ? '' : '▌'; }

export default {
  index: '05',
  label: '编译 · DESIGN COMPILER',
  duration: 15,
  bg: BG,
  chromeColor: FG,
  grain: 0.08,
  images: { jing: 'data/render-jing.png' },
  render(ctx, t, env) {
    const { compiler, facts } = env.data;
    const img = env.images.jing;
    const cases = compiler.cases;
    const ok = cases[1], blockedData = cases[2], blockedEnv = cases[3];
    const sec = Math.floor(t / BAR); // 0..7
    const active = [0, 1, 2, 3, 4, 4, 5, 6][Math.min(sec, 7)];
    pipelineBar(ctx, t, active);

    const ir = compiler.rawIR;
    const lines = jsonLines(ir);
    const L = 220; // content top

    // ── bar 1: boot + the raw IR ──
    if (sec === 0) {
      const cmd = '$ design-compiler compile raw-design-ir.json --host webgl2';
      const n = Math.floor(cmd.length * ease.out(prog(t, 0.05, 0.9)));
      text(ctx, cmd.slice(0, n) + cursor(t), 160, L + 30, { font: F.mono(500, 26), color: FG });
      lines.forEach((l, i) => {
        const k = ease.qiOut(prog(t, 0.8 + i * 0.07, 1.0 + i * 0.07));
        text(ctx, l.path.padEnd(32, ' '), 160, L + 110 + i * 46, { font: F.mono(400, 22), color: DIMC, alpha: k });
        text(ctx, l.value, 640, L + 110 + i * 46, { font: F.mono(500, 22), color: FG, alpha: k });
        text(ctx, `conf ${l.conf.toFixed(2)}`, 1180, L + 110 + i * 46, { font: F.mono(400, 20), color: OK, alpha: k });
      });
    }

    // ── bar 2: G1 data gate — blocked, then passed ──
    if (sec === 1) {
      const t0 = BAR;
      const flip = t0 + G.beat * 2.5; // rewind point
      const blocked = t < flip;
      const conf = blocked ? 0.52 : lerp(0.52, 0.95, ease.out(prog(t, flip, flip + 0.35)));
      text(ctx, 'G1  DATA GATE', 160, L + 40, { font: F.grot(700, 64), color: FG, track: 6 });
      text(ctx, 'confidence rewrite · required-path gate · input invariance', 164, L + 82, { font: F.mono(400, 18), color: DIMC });
      const rows = [['/composition/focalPoint', conf], ['/composition/negativeSpaceRatio', 0.95], ['/lighting/keyLight/azimuth', 0.95], ['/color/dominant', 0.95]];
      rows.forEach(([p, c], i) => {
        const y = L + 160 + i * 70;
        const k = ease.qiOut(prog(t, t0 + 0.1 + i * 0.06, t0 + 0.3 + i * 0.06));
        text(ctx, p, 160, y, { font: F.mono(500, 22), color: FG, alpha: k });
        rect(ctx, 720, y - 18, 600, 16, '#1A2230', k);
        const low = c < 0.8;
        rect(ctx, 720, y - 18, 600 * c * k, 16, low ? BAD : OK, k);
        line(ctx, 720 + 600 * 0.8, y - 28, 720 + 600 * 0.8, y + 6, FG, 1, k * 0.6);
        text(ctx, c.toFixed(2), 1340, y, { font: F.mono(600, 22), color: low ? BAD : OK, alpha: k });
      });
      if (blocked) {
        const bk = ease.qiOut(prog(t, t0 + 0.55, t0 + 0.7));
        if (bk > 0) {
          rect(ctx, 0, H - 330, W, 170, BAD, bk * 0.95);
          text(ctx, blockedData.status, 160, H - 236, { font: F.grot(700, 72), color: BG, alpha: bk, track: 4 });
          text(ctx, blockedData.errors[0].code + ' — /composition/focalPoint: required parameter is unknown after confidence rewrite', 164, H - 190, { font: F.mono(500, 20), color: BG, alpha: bk });
        }
      } else {
        // rewind lines, then the pass
        const rk = 1 - prog(t, flip, flip + 0.25);
        for (let i = 0; i < 6; i++) rect(ctx, 0, ((t * 2400 + i * 180) % H), W, 3, FG, rk * 0.25);
        const pk = ease.qiOut(prog(t, flip + 0.35, flip + 0.5));
        text(ctx, 'PASS → G2', 160, H - 220, { font: F.grot(700, 72), color: OK, alpha: pk, track: 4 });
      }
    }

    // ── bar 3: G2 — RFC 6901 pointers resolve, RFC 6902 patches in ruleId order ──
    if (sec === 2) {
      const t0 = BAR * 2;
      text(ctx, 'G2  GRAMMAR · RFC 6902', 160, L + 40, { font: F.grot(700, 64), color: FG, track: 6 });
      text(ctx, 'patches sorted by audit.ruleId (ASCII) · HashPolicy never reorders', 164, L + 82, { font: F.mono(400, 18), color: DIMC });
      lines.forEach((l, i) => {
        const k = ease.qiOut(prog(t, t0 + 0.05 + i * G.s16 * 0.6, t0 + 0.25 + i * G.s16 * 0.6));
        const y = L + 150 + i * 40;
        text(ctx, '✓', 160, y, { font: F.mono(600, 20), color: OK, alpha: k });
        text(ctx, `{ "op": "test", "path": "${l.path}" }`, 200, y, { font: F.mono(400, 19), color: FG, alpha: k * 0.9 });
      });
      const hk = prog(t, t0 + 0.9, t0 + 1.6);
      const h = ok.chain.find((c) => c.stage === 'G2_VALIDATED_IR').hash;
      text(ctx, 'validatedIRHash', 1200, L + 150, { font: F.mono(400, 18), color: DIMC, alpha: clamp(hk * 4) });
      text(ctx, decode(h.slice(0, 39), hk, 7), 1200, L + 186, { font: F.mono(500, 20), color: OK, alpha: clamp(hk * 4) });
      text(ctx, decode(h.slice(39), hk, 9), 1200, L + 214, { font: F.mono(500, 20), color: OK, alpha: clamp(hk * 4) });
    }

    // ── bar 4: G3 capability negotiation — accepted, and the counterfactual ──
    if (sec === 3) {
      const t0 = BAR * 3;
      const neg = ok.plan.negotiation;
      text(ctx, 'G3  CAPABILITY', 160, L + 40, { font: F.grot(700, 64), color: FG, track: 6 });
      const caps = Object.entries(neg.capabilities);
      caps.forEach(([k2, v], i) => {
        const k = ease.qiOut(prog(t, t0 + 0.05 + i * G.s16, t0 + 0.25 + i * G.s16));
        const req = neg.requirements.requiredCapabilities.includes(k2);
        const y = L + 150 + i * 60;
        text(ctx, v ? '✓' : '✕', 160, y, { font: F.mono(700, 26), color: v ? OK : BAD, alpha: k });
        text(ctx, k2, 210, y, { font: F.mono(500, 26), color: FG, alpha: k });
        text(ctx, req ? 'required' : 'preferred', 640, y, { font: F.mono(400, 20), color: DIMC, alpha: k });
      });
      const ak = ease.qiOut(prog(t, t0 + 0.6, t0 + 0.75));
      text(ctx, `${neg.resolutionStatus} · ${neg.selectedTier}`, 160, L + 470, { font: F.grot(700, 60), color: OK, alpha: ak, track: 4 });
      // counterfactual on the right: same IR, no WebGL2
      const ck = ease.qiOut(prog(t, t0 + 1.0, t0 + 1.15));
      if (ck > 0) {
        rect(ctx, W / 2 + 120, L + 100, W / 2 - 280, 420, '#1A0E0C', ck);
        line(ctx, W / 2 + 120, L + 100, W / 2 + 120, L + 520, BAD, 3, ck);
        text(ctx, 'host: webgl2 = false', W / 2 + 160, L + 160, { font: F.mono(500, 24), color: FG, alpha: ck });
        text(ctx, blockedEnv.status, W / 2 + 160, L + 260, { font: F.grot(700, 66), color: BAD, alpha: ck, track: 4 });
        text(ctx, blockedEnv.errors[0].code, W / 2 + 160, L + 310, { font: F.mono(500, 22), color: BAD, alpha: ck });
        text(ctx, 'Required capability missing: webgl2', W / 2 + 160, L + 350, { font: F.mono(400, 20), color: FG, alpha: ck * 0.8 });
        text(ctx, 'no metrics · no render · terminal', W / 2 + 160, L + 450, { font: F.mono(400, 18), color: DIMC, alpha: ck });
      }
    }

    // ── bar 5: the execution plan as a tree ──
    if (sec === 4) {
      const t0 = BAR * 4;
      const rp = ok.plan.runtimePlan;
      text(ctx, 'EXECUTION PLAN', 160, L + 40, { font: F.grot(700, 64), color: FG, track: 6 });
      const light = rp.sceneBindings.lights[0];
      const nodes = [
        ['renderer', rp.pipeline.rendererType],
        ['toneMapping', rp.pipeline.toneMapping],
        ['colorSpace', rp.pipeline.colorSpace],
        ['post', rp.pipeline.postprocessing.join(' · ')],
        ['camera', `${rp.sceneBindings.cameraRig.type} fov ${rp.sceneBindings.cameraRig.params.fov}`],
        ['keyLight', `azimuth ${light.parameters.azimuth}° · ${light.parameters.colorTemp}K`],
        ['material', `${rp.sceneBindings.materials[0].shaderType} · ${rp.sceneBindings.materials[0].bindingId}`],
      ];
      const rx = 300, ry = L + 330;
      const rk = ease.qiOut(prog(t, t0, t0 + 0.2));
      rect(ctx, rx - 120, ry - 40, 240, 80, FG, rk);
      text(ctx, 'plan', rx, ry + 12, { font: F.grot(700, 34), color: BG, align: 'center', alpha: rk });
      nodes.forEach(([k2, v], i) => {
        const k = ease.qiOut(prog(t, t0 + 0.1 + i * G.s16, t0 + 0.35 + i * G.s16));
        const y = L + 140 + i * 66;
        const x = 700;
        ctx.save();
        ctx.globalAlpha = k;
        ctx.strokeStyle = DIMC; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(rx + 120, ry); ctx.bezierCurveTo(rx + 280, ry, x - 160, y - 8, x - 16, y - 8); ctx.stroke();
        ctx.restore();
        text(ctx, k2, x, y, { font: F.mono(400, 20), color: DIMC, alpha: k });
        text(ctx, v, x + 190, y, { font: F.mono(600, 24), color: i === 0 ? OK : FG, alpha: k });
      });
    }

    // ── bar 6: the hash chain ──
    if (sec === 5) {
      const t0 = BAR * 5;
      text(ctx, 'HASH CHAIN · SHA-256 · RFC 8785', 160, L + 40, { font: F.grot(700, 52), color: FG, track: 4 });
      ok.chain.forEach((c, i) => {
        const tc = t0 + 0.1 + i * G.beat * 0.75;
        const k = ease.qiOut(prog(t, tc, tc + 0.25));
        const y = L + 150 + i * 120;
        rect(ctx, 160, y - 46, 1600, 92, '#141A24', k);
        rect(ctx, 160, y - 46, 8, 92, i === 3 ? OK : FG, k);
        text(ctx, c.stage, 196, y - 8, { font: F.mono(600, 22), color: FG, alpha: k });
        text(ctx, decode(c.hash, prog(t, tc + 0.05, tc + 0.6), i + 3), 196, y + 26, { font: F.mono(500, 24), color: OK, alpha: k });
        if (i > 0) line(ctx, 220, y - 74, 220, y - 46, OK, 2, k);
      });
    }

    // ── bar 7: render — the real software rasterizer output, scanline by scanline ──
    if (sec === 6) {
      const t0 = BAR * 6;
      const pipe = compiler.renders[0].pipeline;
      const iw = 1152, ih = 648, ix = 160, iy = L + 20;
      const k = prog(t, t0 + 0.05, t0 + 1.4);
      rect(ctx, ix - 2, iy - 2, iw + 4, ih + 4, DIMC, 1);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const rows = Math.floor(img.height * ease.out(k));
      if (rows > 0) ctx.drawImage(img, 0, 0, img.width, rows, ix, iy, iw, (ih * rows) / img.height);
      ctx.restore();
      if (k < 1) rect(ctx, ix, iy + (ih * rows) / img.height, iw, 3, OK, 1);
      pipe.concat(compiler.renders[0].post.map((p) => 'post: ' + p)).forEach((p, i) => {
        const pk = ease.qiOut(prog(t, t0 + 0.05 + i * G.s16, t0 + 0.25 + i * G.s16));
        text(ctx, `${String(i + 1).padStart(2, '0')}  ${p}`, ix + iw + 60, iy + 40 + i * 52, { font: F.mono(500, 22), color: i <= k * 9 ? FG : DIMC, alpha: pk });
      });
      text(ctx, 'SoftwareRenderer 480 × 270 · no Math.random · no Date.now', ix, iy + ih + 50, { font: F.mono(400, 18), color: DIMC });
    }

    // ── bar 8: run it twice — byte-identical ──
    if (sec >= 7) {
      const t0 = BAR * 7;
      const r = compiler.renders[0];
      const iw = 760, ih = 428;
      const k = ease.qiOut(prog(t, t0, t0 + 0.3));
      [0, 1].forEach((j) => {
        const x = 160 + j * (iw + 80), y = L + 20;
        ctx.save();
        ctx.globalAlpha = k;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, x, y, iw, ih);
        ctx.restore();
        text(ctx, j ? 'run B' : 'run A', x, y + ih + 40, { font: F.mono(600, 20), color: FG, alpha: k });
        const h = j ? r.repeatHash : r.renderHash;
        const hk = prog(t, t0 + 0.2 + j * 0.15, t0 + 0.8 + j * 0.15);
        text(ctx, decode(h.slice(0, 40), hk, 11 + j), x, y + ih + 76, { font: F.mono(500, 19), color: OK, alpha: k });
        text(ctx, decode(h.slice(40), hk, 13 + j), x, y + ih + 102, { font: F.mono(500, 19), color: OK, alpha: k });
      });
      const sk = ease.qiOut(prog(t, t0 + 1.0, t0 + 1.15));
      if (sk > 0 && r.identical) {
        rect(ctx, 160, H - 236, 1600, 104, OK, sk);
        text(ctx, 'BYTE-IDENTICAL', 196, H - 162, { font: F.grot(700, 64), color: BG, alpha: sk, track: 8 });
        text(ctx, `${facts.compilerContractTests.value} · ${facts.compilerAbiGates.value}`, 1730, H - 166, { font: F.mono(500, 20), color: BG, alpha: sk, align: 'right' });
      }
    }
  },
};
