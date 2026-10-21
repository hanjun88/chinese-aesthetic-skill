// ACT0 纯函数：镜头路径、Dolly Zoom、缓动、阻尼。依据 docs/act0/03、04；无 DOM/three 依赖，可在 node 里直接测试。
const RAD = Math.PI / 180;

export const DOOR = { H: 16, W: 32, target: [0, 8, 0] };
export const FOV0 = 30;
export const FOV_END = 48;
export const DIVE_END = { y: -12, z: 38 };
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** cubic-bezier(x1,y1,x2,y2) 缓动（与 CSS 一致，牛顿迭代）。 */
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (t) => ((ax * t + bx) * t + cx) * t;
  const Y = (t) => ((ay * t + by) * t + cy) * t;
  const dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const e = X(t) - x; if (Math.abs(e) < 1e-6) break; const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
    return Y(clamp(t, 0, 1));
  };
}
export const EASE_OUT = cubicBezier(0.22, 1, 0.36, 1);
export const EASE_IO = cubicBezier(0.65, 0, 0.35, 1);

/** 临界阻尼跟随（SMOOTH(τ)）：返回新位置与速度。 */
export function smoothDamp(cur, target, vel, tau, dt) {
  const w = 2 / Math.max(tau, 1e-4), x = w * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const d = cur - target, tmp = (vel + w * d) * dt;
  return { v: (vel - w * tmp) * e, x: target + (d + tmp) * e };
}

/** 弹簧 SPRING：stiffness 120、damping 18，半隐式欧拉子步。 */
export function springStep(x, v, target, dt, k = 120, c = 18) {
  const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
  for (let i = 0; i < n; i++) { v += (-k * (x - target) - c * v) * h; x += v * h; }
  return { x, v };
}

/** 静帧距离 d0 = max(d_v, d_w)（03 §0），aspect = 宽/高。 */
export function staticDistance(aspect, fov = FOV0) {
  const t = Math.tan((fov * RAD) / 2);
  const dv = DOOR.H / (0.36 * 2 * t);
  const dw = DOOR.W / (0.85 * 2 * aspect * t);
  return Math.max(dv, dw);
}
/** 距离缩放系数 s = d0 / 83（16:9 为 1，竖屏 > 1）。 */
export const scaleFor = (aspect) => Math.max(1, staticDistance(aspect) / 83);

const T = DOOR.target;
/** 以目标为中心按 s 缩放机位（03 §3：全部距离等比放大）。 */
const scaled = (p, s) => [T[0] + (p[0] - T[0]) * s, T[1] + (p[1] - T[1]) * s, T[2] + (p[2] - T[2]) * s];

export const HOME_POS = [0, 5, 83];

/** 静止态呼吸漂移（03 §2.1）：x ±0.6 m/11 s，y ±0.25 m/7 s。 */
export const idleDrift = (t) => [0.6 * Math.sin((2 * Math.PI * t) / 11), 0.25 * Math.sin((2 * Math.PI * t) / 7)];

/** Camera Dive 路径（03 §2.5）。D∈[0,100]；返回机位、roll(°) 与 fov（恒 30°）。 */
export function diveCamera(D, s = 1, speedNorm = 0) {
  const t = clamp(D / 100, 0, 1);
  const r = 6 * (1 - t), phi = 0.6 * 2 * Math.PI * t;
  const pos = scaled([r * Math.sin(phi), 5 - 17 * t, 83 - 45 * t], s);
  return { pos, roll: 1.5 * Math.sin(Math.PI * t) * clamp(speedNorm, -1, 1), fov: FOV0 };
}

/** Dolly Zoom（03 §2.6）：u∈[0,1] 同时驱动 fov 与距离，保证 d·tan(fov/2)=k。 */
export function dollyPose(u, s = 1) {
  const fov = lerp(FOV0, FOV_END, clamp(u, 0, 1));
  const k = DIVE_END.z * Math.tan((FOV0 * RAD) / 2);
  const d = k / Math.tan((fov * RAD) / 2);
  return { fov, d, k, pos: scaled([0, DIVE_END.y, d], s) , dScaled: d * s};
}

/** 门楼占画高比例（正对、忽略俯仰）。 */
export const doorScreenFraction = (dist, fov) => DOOR.H / (2 * dist * Math.tan((fov * RAD) / 2));

/** 穿门（03 §2.7）：u∈[0,1]，z 由 22.9 推到 -6，fov 恒 48°。 */
export function enterPose(u, s = 1) {
  const z0 = dollyPose(1, 1).d, e = EASE_IO(clamp(u, 0, 1));
  const z = lerp(z0, -6, e);
  return { pos: scaled([0, DIVE_END.y, z], s), exposure: lerp(1, 6, EASE_IO(clamp((u - 0.55) / 0.45, 0, 1))), fov: FOV_END };
}

/** 门扇拖拽映射（04 §3）：θ=Δx·0.5°，夹紧 ±45°。
 *  shortcut: 04 §3 的「>40° 斜率 0.25」与 06 §2「+90 px → +45°」互相矛盾，取验收口径（纯夹紧）；需要手感阻尼时再改。 */
export const dragAngle = (dx) => clamp(dx * 0.5, -45, 45);

/** 滚轮 → 深度增量（04 §5）。deltaMode 0 像素、1 行、2 页。 */
export function wheelDelta(dy, mode = 0, viewportH = 800) {
  const px = mode === 1 ? dy * 16 : mode === 2 ? dy * viewportH : dy;
  return clamp(px, -120, 120) * 0.05;
}
