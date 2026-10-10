import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as M from '../../src/components/act0/math.js';
import { createFsm } from '../../src/components/act0/fsm.js';
import { ACT0_INTERACTIONS, ACT0_DESIGN_FLAGS } from '../../src/components/act0/interactions.js';
import { assessChineseness } from '../../lib/chineseness.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCENE = readFileSync(join(ROOT, 'src/components/act0/createScene.ts'), 'utf8');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

test('静帧距离：16:9 d0=83，9:16 d0≈125（03 §0）', () => {
  near(M.staticDistance(16 / 9), 83, 0.5, '16:9');
  near(M.staticDistance(9 / 16), 125, 0.5, '9:16');
  assert.equal(M.scaleFor(16 / 9), 1);
});

test('Dolly Zoom：d·tan(fov/2) 恒为 k=10.18，门楼屏占比恒 78.6%，fov 30→48（03 §2.6）', () => {
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const p = M.dollyPose(u);
    near(p.d * Math.tan((p.fov * Math.PI) / 360), 10.182, 10.182 * 0.01, `k @u=${u}`);
    near(M.doorScreenFraction(p.d, p.fov), 0.786, 0.02, `屏占比 @u=${u}`);
  }
  near(M.dollyPose(0).fov, 30, 1e-9, 'fov0'); near(M.dollyPose(1).fov, 48, 1e-9, 'fov1'); near(M.dollyPose(1).d, 22.87, 0.05, 'd1');
});

test('Camera Dive：fov 恒 30°，路径与 03 §2.5 的表一致', () => {
  const rows = [[0, 0, 5, 83], [0.25, 3.64, 0.75, 71.75], [0.5, 2.85, -3.5, 60.5], [0.75, 0.46, -7.75, 49.25], [1, 0, -12, 38]];
  for (const [t, x, y, z] of rows) { const c = M.diveCamera(t * 100); near(c.pos[0], x, 0.5, `x@${t}`); near(c.pos[1], y, 0.5, `y@${t}`); near(c.pos[2], z, 0.5, `z@${t}`); assert.equal(c.fov, 30); }
  assert.deepEqual(M.diveCamera(100).pos, [0, -12, 38]); // 与 Dolly 起点衔接，无跳变
  assert.deepEqual(M.dollyPose(0).pos, [0, -12, 38]);
});

test('竖屏等比缩放不改变 fov，只放大距离', () => {
  const s = M.scaleFor(9 / 16); assert.ok(s > 1.4 && s < 1.6);
  near(M.dollyPose(0, s).pos[2], 38 * s, 1e-6, 'z 缩放');
});

test('拖拽门扇：0.5°/px，夹紧 ±45°（04 §3，06 §2 口径）', () => {
  assert.equal(M.dragAngle(90), 45); assert.equal(M.dragAngle(-90), -45); assert.equal(M.dragAngle(200), 45); near(M.dragAngle(40), 20, 1e-9, '40px');
});

test('滚轮：deltaMode 归一、单次夹紧 ±120、一档 100px = 5 单位（04 §5）', () => {
  near(M.wheelDelta(100), 5, 1e-9, '100px'); near(M.wheelDelta(1000), 6, 1e-9, '夹紧'); near(M.wheelDelta(3, 1), 2.4, 1e-9, '行'); near(M.wheelDelta(-100), -5, 1e-9, '反向');
});

test('缓动与阻尼：端点正确、弹簧约 0.45 s 稳定到 2%、临界阻尼不过冲', () => {
  near(M.EASE_OUT(0), 0, 1e-9, 'out0'); near(M.EASE_OUT(1), 1, 1e-9, 'out1'); near(M.EASE_IO(0.5), 0.5, 0.01, 'io 中点');
  let x = 1, v = 0; for (let t = 0; t < 0.45; t += 1 / 240) ({ x, v } = M.springStep(x, v, 0, 1 / 240)); assert.ok(Math.abs(x) < 0.05, `弹簧 0.45 s 后残余 ${x}`);
  let c = 0, cv = 0, max = 0; for (let i = 0; i < 600; i++) { ({ x: c, v: cv } = M.smoothDamp(c, 1, cv, 0.25, 1 / 60)); max = Math.max(max, c); } assert.ok(max <= 1 + 1e-3 && c > 0.999, 'SMOOTH 不过冲且收敛');
});

test('FSM：仲裁与终态（04 §0）', () => {
  const log = []; const f = createFsm((to) => log.push(to));
  const warn = console.warn; console.warn = () => {};
  try {
    assert.equal(f.state, 'idle');
    assert.ok(f.send('pointerMoveCloud')); assert.equal(f.state, 'cloudDisturb');
    assert.ok(f.send('idleTimeout')); assert.ok(f.send('clickGround')); assert.equal(f.state, 'growth');
    assert.equal(f.send('wheel'), false, 'growth 期间忽略滚轮'); assert.equal(f.send('dragDoor'), false); assert.ok(f.send('animationEnd'));
    assert.ok(f.send('dragDoor')); assert.equal(f.send('wheel'), false, 'doorRotate 期间忽略滚轮'); assert.ok(f.send('dragEnd'));
    assert.ok(f.send('wheel')); assert.equal(f.state, 'diveSwirl'); assert.equal(f.send('clickGround'), false, 'diveSwirl 期间忽略点击与拖拽'); assert.equal(f.send('dragDoor'), false);
    assert.ok(f.send('deep')); assert.equal(f.state, 'heartOpen');
    assert.equal(f.send('clickGround'), false, '静止/下潜之外不能直接点地'); assert.ok(f.send('clickGap')); assert.equal(f.state, 'newRealm');
    for (const ev of ['pointerMoveCloud', 'clickGround', 'dragDoor', 'wheel', 'animationEnd', 'idleTimeout']) assert.equal(f.send(ev), false, `终态忽略 ${ev}`);
    assert.equal(createFsm().send('clickGap'), false, '只有心门打开才能点门进入');
  } finally { console.warn = warn; }
});

test('交互注册表每一项都有真实的 DOM 监听与处理函数（评估引擎的交互语义分有代码依据）', () => {
  for (const it of ACT0_INTERACTIONS) {
    assert.match(SCENE, new RegExp(`addEventListener\\('${it.domEvent}'`), `${it.trigger}/${it.effect}: createScene.ts 没有 ${it.domEvent} 监听`);
    assert.match(SCENE, new RegExp(`function ${it.handler}\\(`), `${it.handler} 未定义`);
    assert.ok((SCENE.match(new RegExp(`\\b${it.handler}\\(`, 'g')) || []).length >= 2, `${it.handler} 定义后没有被调用`);
    assert.ok(['cloudDisturb', 'growth', 'doorRotate', 'diveSwirl', 'newRealm'].includes(it.state), `${it.state} 不是 FSM 状态`);
  }
  for (const k of ['smoothDamp', 'springStep']) assert.match(SCENE, new RegExp(k), `呼吸感依据 ${k} 未被场景使用`);
  assert.doesNotMatch(SCENE, /<button|createElement\('button'\)/, '交互不得用按钮');
});

test('评估引擎：ACT0 交互语义由注册表驱动，满分 10', () => {
  const score = (d) => assessChineseness(d).dimensions.find((x) => x.key === 'interaction').score;
  assert.equal(score({ ...ACT0_DESIGN_FLAGS }), 10);
  const { hasResponsiveBreath, ...noBreath } = ACT0_DESIGN_FLAGS; void hasResponsiveBreath;
  assert.equal(score(noBreath), 8, '去掉呼吸感应少 2 分，证明分数来自这些标志');
  assert.equal(score({ ...ACT0_DESIGN_FLAGS, interactions: [] }), 6, '没有交互映射则丢 4 分');
});
