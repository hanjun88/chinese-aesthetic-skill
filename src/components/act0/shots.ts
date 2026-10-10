import gsap from 'gsap';
import * as THREE from 'three';

const RAD = Math.PI / 180;
/** 视场角(°)：使距离 dist 处的画面宽度恰为 frameWidth（竖直方向）。 */
export const fovForFrame = (frameWidth: number, dist: number) => (2 * Math.atan(frameWidth / (2 * dist))) / RAD;
/** 当前相机在距离 dist 处看到的画面高度；Dolly Zoom 期间应为常数。 */
export const frameAt = (fov: number, dist: number) => 2 * dist * Math.tan((fov * RAD) / 2);

export interface Sample { t: number; dist: number; fov: number; frame: number }
export type ShotName = 'dive' | 'dolly';

export const HOME = { pos: new THREE.Vector3(0, 2.4, 15), target: new THREE.Vector3(0, 2.1, 0), fov: 36 };
const DOOR_Z = 0;

/** 把相机复位并返回一条 GSAP 时间线；onSample 在每次更新时回报 (距离, fov, 取景高度)。 */
export function buildShot(
  name: ShotName,
  camera: THREE.PerspectiveCamera,
  target: THREE.Vector3,
  onSample: (s: Sample) => void,
): gsap.core.Timeline {
  const t0 = performance.now();
  const apply = () => {
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    const dist = camera.position.z - DOOR_Z; // 有符号：穿门后为负
    onSample({ t: performance.now() - t0, dist, fov: camera.fov, frame: frameAt(camera.fov, Math.abs(dist)) });
  };
  camera.position.copy(HOME.pos);
  camera.fov = HOME.fov;
  target.copy(HOME.target);
  const tl = gsap.timeline({ onUpdate: apply });

  if (name === 'dive') {
    // 下潜：沿 Z 轴穿过门洞，fov 随距离缩短缓慢拉宽（进入感），视点下沉到云海面
    tl.to(camera.position, { z: -4, y: 1.6, duration: 6, ease: 'power2.inOut' }, 0)
      .to(camera, { fov: 52, duration: 6, ease: 'power2.inOut' }, 0)
      .to(target, { y: 1.6, z: -20, duration: 6, ease: 'power2.inOut' }, 0);
  } else {
    // 滑动变焦：门洞所在平面的取景高度锁定为 FRAME，距离与 fov 反向联动
    const FRAME = frameAt(HOME.fov, HOME.pos.z - DOOR_Z);
    const p = { d: HOME.pos.z - DOOR_Z };
    tl.to(p, {
      d: 5.5,
      duration: 4,
      ease: 'sine.inOut',
      onUpdate: () => {
        camera.position.z = DOOR_Z + p.d;
        camera.fov = fovForFrame(FRAME, p.d);
      },
    }, 0);
  }
  return tl;
}

/** 对采样做断言：dolly 的取景高度恒定；dive 的距离单调下降且 fov 单调增大。返回失败原因或 null。 */
export function verifySamples(name: ShotName, s: Sample[]): string | null {
  if (s.length < 10) return `samples too few: ${s.length}`;
  if (name === 'dolly') {
    const f0 = s[0].frame;
    const worst = Math.max(...s.map((x) => Math.abs(x.frame - f0) / f0));
    if (worst > 0.01) return `frame drift ${(worst * 100).toFixed(2)}% > 1%`;
    const dd = s[s.length - 1].dist - s[0].dist, df = s[s.length - 1].fov - s[0].fov;
    return dd < -5 && df > 10 ? null : `dist/fov not opposite: Δd=${dd.toFixed(2)} Δfov=${df.toFixed(2)}`;
  }
  for (let i = 1; i < s.length; i++) {
    if (s[i].dist > s[i - 1].dist + 1e-6) return `dist rose at ${i}`;
    if (s[i].fov < s[i - 1].fov - 1e-6) return `fov fell at ${i}`;
  }
  return s[0].dist - s[s.length - 1].dist > 10 ? null : 'dive distance too small';
}
