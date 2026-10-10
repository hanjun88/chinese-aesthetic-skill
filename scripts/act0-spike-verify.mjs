// ACT0 3D spike 浏览器验证：需 playwright（全局或 NODE_PATH）与已启动的站点。
// 用法：node scripts/act0-spike-verify.mjs <url> <outDir>
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
import fs from 'node:fs';

const [url = 'http://localhost:4173/', out = './act0-spike-out'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'],
});
const result = { url, console: [], shots: {} };
for (const vp of [{ name: 'desktop', w: 1100, h: 800 }, { name: 'mobile', w: 390, h: 844, mobile: true }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: !!vp.mobile, isMobile: !!vp.mobile });
  const page = await ctx.newPage();
  const msgs = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && msgs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => msgs.push(`pageerror: ${e.message}`));
  await page.goto(url, { waitUntil: 'load' });
  await page.getByRole('button', { name: /ACT0/i }).first().click();
  await page.getByRole('button', { name: /3D 样机/ }).click();
  const t0 = Date.now();
  await page.waitForFunction(() => window.__act0 && window.__act0.stats().frames > 3, null, { timeout: 60000 });
  const ready = Date.now() - t0;
  await page.waitForTimeout(3000);
  const stats = await page.evaluate(() => window.__act0.stats());
  await page.screenshot({ path: `${out}/${vp.name}-home.png` });
  const r = { ready_ms: ready, stats, gpu: await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info');
    return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'n/a'; }) };
  for (const shot of ['dolly', 'dive']) {
    // 动画中途抓帧 + 全程采样断言
    const p = page.evaluate((n) => window.__act0.runShot(n), shot);
    await page.waitForTimeout(shot === 'dolly' ? 2000 : 3000);
    await page.screenshot({ path: `${out}/${vp.name}-${shot}-mid.png` });
    const res = await p;
    await page.screenshot({ path: `${out}/${vp.name}-${shot}-end.png` });
    const s = res.samples;
    r[shot] = { error: res.error, n: s.length, first: s[0], last: s[s.length - 1] };
    await page.evaluate(() => window.__act0.reset());
  }
  r.statsAfter = await page.evaluate(() => window.__act0.stats());
  result.shots[vp.name] = r; result.console.push({ vp: vp.name, msgs });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(`${out}/results.json`, JSON.stringify(result, null, 1));
console.log(JSON.stringify(result, null, 1));
