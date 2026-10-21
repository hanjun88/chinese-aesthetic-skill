// ACT0 浏览器验证：真实指针/滚轮事件驱动 → 逐状态截图 + 量化判据（docs/act0/06）。
// 用法：node scripts/act0-verify.mjs <url> <outDir>    （需要 playwright 与已启动的站点；软件渲染下用 advance() 推进确定性时钟）
// 帧率/真机 GPU：本脚本不测（SwiftShader 的 fps 不代表真机，一律 NOT_TESTED）。
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');

const [url = 'http://localhost:4173/?act0debug', out = './act0-verify-out'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const results = { url, viewports: {} };
const pass = (ok) => (ok ? 'PASS' : 'FAIL');

// 页面内：渲染一帧并统计 06 §1 的通用判据
const ANALYZE = () => {
  const s = window.__act0; s.render();
  const c = s.renderer.domElement, k = Math.min(1, 480 / c.width), W = Math.round(c.width * k), H = Math.round(c.height * k);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, n = W * H;
  const lum = new Float32Array(n), hsl = (r, gg, b) => { r /= 255; gg /= 255; b /= 255; const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, dl = mx - mn; let h = 0, sat = 0; if (dl) { sat = dl / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((gg - b) / dl) % 6 : mx === gg ? (b - r) / dl + 2 : (r - gg) / dl + 4; h = (h * 60 + 360) % 360; } return [h, sat, l]; };
  let white = 0, sat6 = 0, mag = 0, gold = 0;
  for (let i = 0; i < n; i++) {
    const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2]; lum[i] = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
    if (r > 250 && gg > 250 && b > 250) white++;
    const [h, sa, l] = hsl(r, gg, b);
    if (sa > 0.6) sat6++; if (h >= 270 && h <= 330 && sa > 0.3) mag++; if (h >= 30 && h <= 45 && sa >= 0.3 && sa <= 0.6 && l > 0.5) gold++;
  }
  const idx = [...lum.keys()].sort((a, b) => lum[a] - lum[b]);
  const meanAt = (a, b) => { const m = [0, 0, 0]; let q = 0; for (let j = Math.floor(a * n); j < Math.floor(b * n); j++) { const i = idx[j]; m[0] += d[i * 4]; m[1] += d[i * 4 + 1]; m[2] += d[i * 4 + 2]; q++; } return m.map((v) => Math.round(v / Math.max(q, 1))); };
  const proj = (x, y, z) => { const v = s.camera.position.clone().set(x, y, z).project(s.camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };
  const rectStat = (x0, x1, y0, y1) => { let sum = 0, q = 0, sq = 0; for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x1); x++) { const l = lum[y * W + x]; sum += l; sq += l * l; q++; } const m = sum / Math.max(q, 1); return { mean: m, std: Math.sqrt(Math.max(0, sq / Math.max(q, 1) - m * m)), n: q }; };
  const top = proj(0, 17.7, -5.3), base = proj(0, 0, 0), lw = proj(-14, 12, -2), rw = proj(14, 4, -2), mid = proj(0, 8, -2);
  const gateFrac = Math.abs(base[1] - top[1]) / H;
  const left = rectStat(lw[0], mid[0], lw[1], rw[1]), right = rectStat(mid[0], rw[0], lw[1], rw[1]);
  const gl = proj(-24, 0, 0), gr = proj(24, 0, 0), cloudY0 = H * 0.55;
  // 竖屏：门楼占满宽度，台侧没有云区可量，改量台下整幅云带（偏差见 docs/act0/07）
  const cloud = H > W ? { l: rectStat(0, W, H * 0.82, H * 0.97), r: rectStat(0, W, H * 0.82, H * 0.97) } : { l: rectStat(0, Math.min(gl[0], W * 0.28), cloudY0, H * 0.97), r: rectStat(Math.max(gr[0], W * 0.72), W, cloudY0, H * 0.97) };
  const hz = proj(s.camera.position.x, s.camera.position.y, s.camera.position.z - 2000), bands = [];
  for (let b = 0; b < 5; b++) { const y1 = hz[1] - b * 0.04 * H, y0 = y1 - 0.04 * H; bands.push(rectStat(W * 0.05, W * 0.95, y0, y1).mean); }
  return { w: c.width, h: c.height, top1pctRGB: meanAt(0.99, 1), whitePct: (100 * white) / n, sat60Pct: (100 * sat6) / n, magentaPct: (100 * mag) / n, goldPct: (100 * gold) / n, p5RGB: meanAt(0.04, 0.06), meanRGB: meanAt(0, 1), gateHeightFrac: gateFrac, horizonRowFrac: hz[1] / H, leftRightRatio: left.mean / Math.max(right.mean, 1e-3), cloudStd: { left: cloud.l.std, right: cloud.r.std }, horizonBands: bands };
};
const checkG = (a, final = false) => ({
  G1_top1pct_le_EDE7D1: pass(a.top1pctRGB[0] <= 0xed + 2 && a.top1pctRGB[1] <= 0xe7 + 2 && a.top1pctRGB[2] <= 0xd1 + 2),
  G1_white_le_0_1pct: pass(final || a.whitePct <= 0.1), G2_sat60_le_1pct: pass(a.sat60Pct <= 1), G3_magenta_le_0_5pct: pass(a.magentaPct <= 0.5), G4_gold_le_2pct: pass(a.goldPct <= 2),
  G5_p5_cool_dark: pass(a.p5RGB[2] >= a.p5RGB[0] && a.p5RGB[0] >= 0x13 - 6 && a.p5RGB[0] <= 0x36 + 10),
  G8_cloud_std_ge_18: pass(Math.max(a.cloudStd.left, a.cloudStd.right) >= 18),
  G9_horizon_bands_monotone_ge3: a.h > a.w ? 'NOT_MEASURABLE(竖屏门楼遮挡地平线上方整幅)' : pass(a.horizonBands.every((v, i, ar) => i === 0 || Math.abs(v - ar[i - 1]) >= 3) && (a.horizonBands.every((v, i, ar) => i === 0 || v > ar[i - 1]) || a.horizonBands.every((v, i, ar) => i === 0 || v < ar[i - 1]))),
});

for (const vp of [{ name: 'desktop-1440', w: 1440, h: 900 }, { name: 'mobile-390', w: 390, h: 844, mobile: true }]) {
  const R = { checks: {}, metrics: {}, console: [] };
  results.viewports[vp.name] = R;
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: !!vp.mobile, isMobile: !!vp.mobile });
  const page = await ctx.newPage();
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && R.console.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => R.console.push(`pageerror: ${e.message}`));
  const open = async () => {
    await page.goto(url, { waitUntil: 'load' });
    await page.evaluate(() => localStorage.removeItem('act0.moss.v1')); // 每次从零开始（场景在点开 ACT0 页签后才读存档）
    await page.getByRole('button', { name: /ACT0/i }).first().click();
    await page.waitForFunction(() => window.__act0 && window.__act0.S.frames > 1, null, { timeout: 180000 });
    await page.evaluate(() => window.__act0.stop()); // 之后由 advance()+render 确定性推进
  };
  await open();
  const canvas = page.locator('canvas').first();
  const shot = async (name) => { await page.evaluate(() => window.__act0.render()); await page.waitForTimeout(150); await canvas.screenshot({ path: `${out}/act0-${name}-${vp.name}.png` }); };
  const adv = (sec) => page.evaluate((s) => window.__act0.advance(s), sec);
  const M = () => page.evaluate(() => window.__act0.metrics());
  const box = await canvas.boundingBox();
  const toPx = (wx, wy, wz) => page.evaluate(([x, y, z]) => { const s = window.__act0, r = s.renderer.domElement.getBoundingClientRect(), v = s.camera.position.clone().set(x, y, z).project(s.camera); return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (-v.y * 0.5 + 0.5) * r.height]; }, [wx, wy, wz]);
  R.box = box;

  // ── idle：2 s 与 8 s
  await adv(2); R.metrics.idle2 = await page.evaluate(ANALYZE); await shot('idle-2s');
  await adv(6); R.metrics.idle8 = await page.evaluate(ANALYZE); await shot('idle-8s');
  R.checks.idle = { ...checkG(R.metrics.idle2), gateHeight: pass(vp.mobile ? Math.abs(R.metrics.idle2.gateHeightFrac - 0.239) <= 0.04 : Math.abs(R.metrics.idle2.gateHeightFrac - 0.36) <= 0.04), horizonBelowMid: R.metrics.idle2.horizonRowFrac, leftRight_ge_1_25: pass(R.metrics.idle2.leftRightRatio >= 1.25) };

  // ── cloudDisturb：光标横扫（真实 pointermove）
  const [cx0, cy0] = [box.x + box.width * 0.18, box.y + box.height * 0.72];
  await page.mouse.move(cx0, cy0); await adv(0.05);
  for (let i = 1; i <= 12; i++) { await page.mouse.move(cx0 + (box.width * 0.34 * i) / 12, cy0 - i * 2); await page.waitForTimeout(8); await adv(1 / 60); }
  R.metrics.disturb = await M(); await shot('cloudDisturb-sweep');
  R.checks.cloudDisturb = { stateIsCloudDisturb: pass(R.metrics.disturb.state === 'cloudDisturb'), flowDisplacedM: R.metrics.disturb.flowMax, flow_gt_0_3m: pass(R.metrics.disturb.flowMax > 0.3) };
  await adv(1.6); R.metrics.disturbAfter = await M(); await shot('cloudDisturb-after1s');
  R.checks.cloudDisturb.returnsIdle = pass(R.metrics.disturbAfter.state === 'idle'); R.checks.cloudDisturb.residual_le_10pct = pass(R.metrics.disturbAfter.flowMax <= 0.1 * R.metrics.disturb.flowMax + 0.05);

  // ── growth：点击石面
  const [gx, gy] = await toPx(9, 0, 4.5);
  await page.mouse.move(gx, gy); await page.mouse.down(); await page.mouse.up();
  await adv(0.3); R.metrics.g03 = await M(); await shot('growth-0.3s');
  await adv(0.5); await shot('growth-0.8s');
  await adv(1.5); R.metrics.g23 = await M(); await shot('growth-2.3s');
  const saved = await page.evaluate(() => localStorage.getItem('act0.moss.v1'));
  R.checks.growth = { stateAtStart: R.metrics.g03.state, clusters: R.metrics.g23.moss.length, finalState: R.metrics.g23.state, saved_le_6: pass(saved && JSON.parse(saved).length >= 1 && JSON.parse(saved).length <= 6), mossComplete: pass(R.metrics.g23.moss[0]?.t >= 2.3) };

  // ── doorRotate：拖拽 +90 / −90 / +200 px
  const [dx0, dy0] = await toPx(0, 7.3, -2);
  const dragTo = async (dx) => { await page.mouse.move(dx0, dy0); await page.mouse.down(); await page.mouse.move(dx0 + dx / 2, dy0); await page.mouse.move(dx0 + dx, dy0); await adv(1 / 60); const m = await M(); return m; };
  const a1 = await dragTo(90); await shot('doorRotate-+90'); await page.mouse.up(); await adv(0.7);
  const a2 = await dragTo(-90); await page.mouse.up(); await adv(0.7);
  const a3 = await dragTo(200); await page.mouse.up(); await adv(0.2); const mid = await M(); await adv(0.5); const rel = await M();
  R.checks.doorRotate = { plus90: a1.doorAngle, minus90: a2.doorAngle, plus200: a3.doorAngle, stateWhileDrag: a1.state, ok_angles: pass(Math.abs(a1.doorAngle - 45) <= 1 && Math.abs(a2.doorAngle + 45) <= 1 && Math.abs(a3.doorAngle - 45) <= 1), settledAfter0_6s: pass(Math.abs(rel.doorAngle) < 0.5), stateAfter: rel.state };

  // ── 静止态点门：轻震不转移
  await page.mouse.move(dx0, dy0); await page.mouse.down(); await page.mouse.up(); await adv(0.1);
  const sh = await M(); R.checks.doorClickIdle = { state: sh.state, noTransition: pass(sh.state === 'idle'), shaking: pass(Math.abs(sh.doorAngle) > 0.05) };
  await adv(1);

  // ── diveSwirl：真实滚轮，D=35 / 80 / 100
  const wheelTo = async (target) => { for (let g = 0; g < 80; g++) { const m = await M(); if (m.depthTarget >= target) break; await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.wheel(0, 100); await adv(0.03); } await adv(0.9); };
  await wheelTo(35); R.metrics.d35 = await M(); await shot('diveSwirl-D35');
  await wheelTo(80); R.metrics.d80 = await M(); R.metrics.d80a = await page.evaluate(ANALYZE); await shot('diveSwirl-D80');
  R.checks.dive = { d35: R.metrics.d35.depth, d35_dust: R.metrics.d35.dust, d80: R.metrics.d80.depth, d80_dust: R.metrics.d80.dust, d80_cam: R.metrics.d80.cam.pos, fovConstant30: pass(Math.abs(R.metrics.d80.cam.fov - 30) < 1e-6), state: R.metrics.d80.state, d80GateFrac: R.metrics.d80a.gateHeightFrac };

  // ── heartOpen：Dolly Zoom 五帧
  await wheelTo(100); await adv(0.4);
  const dolly = [];
  const m100 = await M(); R.checks.heartOpen = { state: m100.state };
  // dolly 起算后按时间取样（EASE_IO），并记录 d·tan(fov/2)
  const times = [0.0, 0.4, 0.8, 1.2, 1.6];
  let prev = m100.dolly;
  for (const tt of times) { await adv(Math.max(0, tt - prev)); prev = tt; const m = await M(); const a = await page.evaluate(ANALYZE); dolly.push({ t: tt, fov: m.cam.fov, dTan: m.cam.dTanHalf, gateFrac: a.gateHeightFrac, leafOpen: m.leafOpen, doorLight: m.doorLight }); await shot(`heartOpen-dolly-t${tt}`); }
  R.metrics.dolly = dolly;
  R.checks.heartOpen = { state: (await M()).state, dTanConstant: pass(dolly.every((d) => Math.abs(d.dTan - dolly[0].dTan) / dolly[0].dTan <= 0.01)), kExpected10_18: dolly[0].dTan, fovEnd: dolly[4].fov, fovEnd48: pass(Math.abs(dolly[4].fov - 48) < 0.5), leafOpen8: dolly[4].leafOpen, gateFracSpread: Math.max(...dolly.map((d) => d.gateFrac)) - Math.min(...dolly.map((d) => d.gateFrac)) };

  // ── newRealm：点击门缝
  await adv(0.9); const [gpx, gpy] = await toPx(0, 7.3, -2);
  await page.evaluate(() => { window.__done = 0; window.addEventListener('act0:complete', () => window.__done++); });
  await page.mouse.move(gpx, gpy); await page.mouse.down(); await page.mouse.up(); await adv(0.01);
  const e0 = await M(); await shot('newRealm-0s'); await adv(0.9); await shot('newRealm-0.9s'); const e9 = await M();
  await adv(0.95); const e18 = await M(); const fin = await page.evaluate(ANALYZE); await shot('newRealm-1.8s');
  const doneCount = await page.evaluate(() => window.__done);
  R.checks.newRealm = { startState: e0.state, camZ_end: e18.cam.pos[2], crossedDoor: pass(e18.cam.pos[2] < 0), exposure_end: e18.exposure, completeEvents: doneCount, once: pass(doneCount === 1), finalMeanRGB: fin.meanRGB, finalNear_EFE6D2: pass(fin.meanRGB.every((v, i) => Math.abs(v - [0xef, 0xe6, 0xd2][i]) <= 0x0a)), cloudPassOff: pass((await page.evaluate(() => window.__act0.atmos.uniforms.steps.value)) === 0) };
  R.metrics.newRealm = { e0, e9, e18 };

  // ── 刷新后苔藓恢复（不播放动画）
  await page.goto(url, { waitUntil: 'load' }); await page.evaluate((s) => localStorage.setItem('act0.moss.v1', s), saved);
  await page.getByRole('button', { name: /ACT0/i }).first().click();
  await page.waitForFunction(() => window.__act0 && window.__act0.S.frames > 1, null, { timeout: 180000 }); await page.evaluate(() => window.__act0.stop());
  const rm = await M(); R.checks.mossReload = { clusters: rm.moss.length, completeNoAnimation: pass(rm.moss.length >= 1 && rm.moss.every((c) => c.t >= 99)) };
  await ctx.close();
}
await browser.close();
fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1));
console.log(JSON.stringify(Object.fromEntries(Object.entries(results.viewports).map(([k, v]) => [k, { checks: v.checks, console: v.console }])), null, 1));
