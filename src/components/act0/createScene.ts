import * as THREE from 'three';
import { buildGate } from './gate';
import { createAtmosphere, SUN_DIR, WIND } from './atmosphere';
import { DOOR, EASE_IO, EASE_OUT, FOV0, clamp, diveCamera, dollyPose, dragAngle, enterPose, idleDrift, lerp, scaleFor, smoothDamp, springStep, wheelDelta } from './math.js';
import { createFsm } from './fsm.js';

export type Quality = 'high' | 'lite';
/** 移动端/粗指针降级：1x DPR、无 MSAA、1024 阴影、半幅云（05 §3 中档以下）。 */
export const pickQuality = (): Quality => (matchMedia('(pointer: coarse)').matches || innerWidth < 768 ? 'lite' : 'high');

export interface SceneOpts { onState?: (s: string) => void; onHint?: (t: string | null) => void }
const MOSS_KEY = 'act0.moss.v1';
const TARGET = new THREE.Vector3(...(DOOR.target as [number, number, number]));
const DEG = Math.PI / 180;
const mulberry = (a: number) => () => ((a = (a + 0x6d2b79f5) | 0), ((t) => ((t = Math.imul(t ^ (t >>> 15), t | 1)), (t ^= t + Math.imul(t ^ (t >>> 7), t | 61)), ((t ^ (t >>> 14)) >>> 0) / 4294967296))(a));

export function createScene(canvas: HTMLCanvasElement, quality: Quality = pickQuality(), opts: SceneOpts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  if (!renderer.capabilities.isWebGL2) throw new Error('WebGL2 not available');
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // Khronos PBR Neutral：保持色板里的低饱和色相不被胶片曲线推偏；只在最终合成通道做
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(quality === 'lite' ? 1 : Math.min(devicePixelRatio, 2));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const atmos = createAtmosphere(quality, renderer);
  const scene = new THREE.Scene();
  { // 环境光：用同一个天穹着色器烘 PMREM，门楼的镜面反射与天光一致
    const envScene = new THREE.Scene(); envScene.add(atmos.sky.clone());
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envScene, 0.02).texture; pm.dispose();
    scene.environmentIntensity = 0.6;
  }
  scene.add(atmos.sky);

  scene.add(new THREE.HemisphereLight('#7F9AB0', '#5E6E7C', 0.3));
  const sun = new THREE.DirectionalLight('#FFE0B8', 5);
  sun.position.copy(SUN_DIR).multiplyScalar(90); sun.target.position.set(0, 6, -4); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(quality === 'high' ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 26, bottom: -26, near: 5, far: 190 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4;
  // 云海反照：左前方受光云岸的暖色漫反射，给立面一个由左向右的明暗梯度（不投影）
  const bounce = new THREE.SpotLight('#E4D6C0', 10, 0, 0.5, 1, 0); bounce.position.set(-48, 9, 34); bounce.target.position.set(-22, 6, -4); scene.add(bounce, bounce.target);
  // 点击微光：预分配，避免着色器重编译
  const glint = new THREE.PointLight('#FFD9A0', 0, 7, 2); scene.add(glint);

  const gate = buildGate(); scene.add(gate.root);
  const doorProxy = new THREE.Mesh(new THREE.BoxGeometry(6.2, 6.6, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
  doorProxy.position.set(0, 7.35, 0); gate.doorPivot.add(doorProxy);
  gate.root.updateMatrixWorld(true);

  const camera = new THREE.PerspectiveCamera(FOV0, 16 / 9, 0.5, 4000);
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(2, 2), samples: quality === 'high' ? 4 : 0 });

  // ───────────── 苔藓与裂隙（点击生长，04 §2）
  const MAX_CL = 6, CAP = MAX_CL + 1, BLADES = quality === 'high' ? 1200 : 400;
  const bladeGeo = new THREE.BufferGeometry();
  bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.035, 0, 0, 0.035, 0, 0, 0, 0.4, 0], 3)); bladeGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); bladeGeo.setIndex([0, 1, 2]);
  const bladeMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 1, metalness: 0, sheen: 0.6, sheenColor: new THREE.Color('#A9B38A'), side: THREE.DoubleSide });
  const blades = new THREE.InstancedMesh(bladeGeo, bladeMat, CAP * BLADES); blades.frustumCulled = false; blades.count = 0; blades.receiveShadow = true; scene.add(blades);
  const mossA = new THREE.Color('#4F5B3A'), mossB = new THREE.Color('#6F7A4E'), tmpC = new THREE.Color();
  for (let i = 0; i < CAP * BLADES; i++) { blades.setColorAt(i, tmpC.copy(mossA).lerp(mossB, ((i * 2654435761) % 1000) / 1000)); blades.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); }
  interface Cluster { x: number; z: number; seed: number; t: number; fade: number; slot: number; cracks: number[][]; decal: THREE.Mesh; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture }
  const clusters: Cluster[] = [];
  const decalGeo = new THREE.PlaneGeometry(6, 6);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sc = new THREE.Vector3();

  function genCracks(seed: number) { // 线段：[x0,y0,x1,y1,宽,出现参数 u∈0..1]（单位：贴花画布 0..256，中心 128）
    const r = mulberry(seed), out: number[][] = [];
    const walk = (x: number, y: number, ang: number, len: number, w: number, depth: number) => {
      for (let i = 0; i < len; i++) {
        const a = ang + (r() - 0.5) * 0.7, l = 9 + r() * 9, nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l, u = Math.min(1, Math.hypot(nx - 128, ny - 128) / 100);
        out.push([x, y, nx, ny, w, u]); x = nx; y = ny; ang = a;
        if (depth < 2 && r() < 0.28) walk(x, y, a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.7), 3 + Math.floor(r() * 4), w * 0.6, depth + 1);
      }
    };
    const n = 5 + Math.floor(r() * 3); for (let k = 0; k < n; k++) walk(128, 128, (k / n) * Math.PI * 2 + r() * 0.5, 5 + Math.floor(r() * 4), 2.6, 0);
    return out;
  }
  function paintDecal(c: Cluster) {
    const { ctx } = c, t = c.t, crack = clamp((t - 0.3) / 0.5, 0, 1), moss = clamp((t - 0.8) / 1.5, 0, 1), spot = t < 0.8 ? Math.sin(clamp(t / 0.8, 0, 1) * Math.PI) : 0;
    ctx.clearRect(0, 0, 256, 256);
    if (moss > 0) { const r = mulberry(c.seed + 7); ctx.fillStyle = '#4F5B3A'; for (const s of c.cracks) { if (s[5] > moss * 1.1) continue; ctx.globalAlpha = 0.5 * moss; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(s[2] + (r() - 0.5) * 14, s[3] + (r() - 0.5) * 14, 3 + r() * 6, 0, 7); ctx.fill(); } } }
    ctx.globalAlpha = 1; ctx.lineCap = 'round';
    for (const s of c.cracks) {
      if (s[5] > crack) continue;
      ctx.strokeStyle = '#0d1012'; ctx.lineWidth = s[4]; ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke();
      ctx.strokeStyle = 'rgba(232,201,160,0.35)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(s[0] + 1, s[1] + 1); ctx.lineTo(s[2] + 1, s[3] + 1); ctx.stroke();
    }
    if (spot > 0) { const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 24); g.addColorStop(0, `rgba(255,222,170,${0.55 * spot})`); g.addColorStop(1, 'rgba(255,222,170,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256); }
    c.tex.needsUpdate = true;
  }
  function writeBlades(c: Cluster) {
    const r = mulberry(c.seed), moss = clamp((c.t - 0.8) / 1.5, 0, 1) * (1 - c.fade);
    for (let k = 0; k < BLADES; k++) {
      const ang = r() * 6.2832, rad = 2.3 * Math.pow(r(), 0.75), h = 0.55 + r() * 0.9, yaw = r() * 6.2832, lean = (r() - 0.5) * 0.8;
      const a = clamp((moss - (rad / 2.3) * 0.5) / 0.5, 0, 1), sc = h * (a * a * (3 - 2 * a));
      E.set(lean, yaw, 0); Q.setFromEuler(E); P.set(c.x + Math.cos(ang) * rad, 0.01, c.z + Math.sin(ang) * rad); Sc.set(1, Math.max(sc, 1e-4), 1);
      M.compose(P, Q, Sc); blades.setMatrixAt(c.slot * BLADES + k, M);
    }
    blades.instanceMatrix.needsUpdate = true;
  }
  function addCluster(x: number, z: number, seed: number, animate: boolean) {
    if (clusters.filter((c) => !c.fade).length >= MAX_CL) { const old = clusters.find((c) => c.fade === 0); if (old) old.fade = 0.001; } // 第 7 次点击：淡出最老一簇（1 s）
    const used = new Set(clusters.map((c) => c.slot)); let slot = 0; while (used.has(slot)) slot++;
    if (slot >= CAP) return null;
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const decal = new THREE.Mesh(decalGeo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }));
    decal.rotation.x = -Math.PI / 2; decal.position.set(x, 0.02, z); decal.receiveShadow = true; scene.add(decal);
    const c: Cluster = { x, z, seed, t: animate ? 0 : 99, fade: 0, slot, cracks: genCracks(seed), decal, ctx: cv.getContext('2d')!, tex };
    clusters.push(c); blades.count = CAP * BLADES; paintDecal(c); writeBlades(c); return c;
  }
  function saveMoss() { try { localStorage.setItem(MOSS_KEY, JSON.stringify(clusters.filter((c) => !c.fade).map((c) => ({ x: c.x, z: c.z, seed: c.seed })))); } catch { /* 隐私模式 */ } }
  try { const raw = localStorage.getItem(MOSS_KEY); if (raw) (JSON.parse(raw) as any[]).slice(-MAX_CL).forEach((m) => { if (isFinite(m.x) && isFinite(m.z)) addCluster(m.x, m.z, m.seed | 0, false); }); } catch { /* 损坏的存档忽略 */ }
  let growing: Cluster | null = null;

  // ───────────── 金尘：实体小片（受光着色，非加色混合），仅下潜 t>0.35 出现（02 §4）
  const DUST = quality === 'high' ? 400 : 150;
  const dust = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.08), new THREE.MeshStandardMaterial({ color: '#C2A275', roughness: 0.35, metalness: 1 }), DUST);
  dust.frustumCulled = false; dust.castShadow = false; scene.add(dust);
  const dp = new Float32Array(DUST * 3), dph = new Float32Array(DUST); { const r = mulberry(99); for (let i = 0; i < DUST; i++) { const a = r() * 6.2832, rad = 3 + r() * 14; dp[i * 3] = Math.cos(a) * rad; dp[i * 3 + 1] = -8 + r() * 22; dp[i * 3 + 2] = 24 + Math.sin(a) * rad; dph[i] = r() * 6.28; } }
  let dustK = 0, dustConv = -1;
  function updateDust(dt: number, tDive: number) {
    const want = dustConv >= 0 ? clamp(1 - (dustConv - 2.0) / 0.4, 0, 1) : clamp((tDive - 0.35) / 0.05, 0, 1);
    dustK = lerp(dustK, want, 1 - Math.exp(-dt / 0.15));
    dust.count = dustK < 0.01 ? 0 : DUST;
    if (!dust.count) return;
    for (let i = 0; i < DUST; i++) {
      let x = dp[i * 3], y = dp[i * 3 + 1], z = dp[i * 3 + 2];
      if (dustConv >= 0) { const k = 1 - Math.exp(-dt * (0.6 + dustConv)); x += (0 - x) * k; y += (7.3 - y) * k; z += (-2 - z) * k; }
      else {
        const dx = x, dz = z - 24, r = Math.hypot(dx, dz) + 1e-3, vt = 4 * Math.min(r / 20, 20 / r), vr = 1.5 * (0.3 + 0.7 * tDive);
        const w = vt / r * dt, cs = Math.cos(w), sn = Math.sin(w), nx = dx * cs - dz * sn, nz = dx * sn + dz * cs, nr = Math.max(0.5, r - vr * dt);
        x = (nx / r) * nr; z = 24 + (nz / r) * nr; y += Math.sin(S.t * 0.7 + dph[i]) * 0.1 * dt;
        if (nr < 3.2) { const a = (i * 2.399 + S.t) % 6.2832, rr = 13 + (i % 5); x = Math.cos(a) * rr; z = 24 + Math.sin(a) * rr; }
      }
      dp[i * 3] = x; dp[i * 3 + 1] = y; dp[i * 3 + 2] = z;
      E.set(S.t + dph[i], dph[i] * 2 + S.t * 0.8, 0); Q.setFromEuler(E); P.set(x, y, z); Sc.setScalar(dustK * (0.7 + 0.5 * Math.sin(dph[i] * 3)));
      M.compose(P, Q, Sc); dust.setMatrixAt(i, M);
    }
    dust.instanceMatrix.needsUpdate = true;
  }

  // ───────────── 状态、相机与输入
  const S = { frozen: false, t: 0, frames: 0, running: false, aspect: 16 / 9, s: 1, last: 0, fpsRing: [] as number[] };
  const fsm = createFsm((to: string) => opts.onState?.(to));
  const pose = { pos: new THREE.Vector3(0, 5, 83), tgt: TARGET.clone(), fov: FOV0, roll: 0 };
  const D = { target: 0, s: 0, v: 0, lastWheel: -1, pending: false };
  let dolly = -1, enter = -1, doorLight = 0, openAng = 0, completed = false;
  let drag: { id: number; x0: number; y0: number; t0: number; onDoor: boolean; touch: boolean; active: boolean; lastX: number; lastT: number } | null = null;
  const door = { a: 0, v: 0 };
  const cur = { x: 0, y: 0, yaw: 0, yv: 0, pitch: 0, pv: 0, lastMove: -9, px: 0, py: 0, pt: 0 };
  let touchV = 0, hintT = -1;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();

  const tilt = new THREE.Vector3();
  function cameraPose(dt: number) {
    const s = S.s;
    if (enter >= 0) {
      const dur = reduce ? 0.6 : 1.8, u = clamp(enter / dur, 0, 1), e = enterPose(u, s), start = dollyPose(1, s);
      pose.pos.set(...(e.pos as [number, number, number])); pose.fov = e.fov; pose.roll = 0;
      pose.tgt.set(0, DOOR.target[1], 0).add(pose.pos).sub(tilt.set(...(start.pos as [number, number, number])));
      renderer.toneMappingExposure = e.exposure; atmos.cUniforms.uFade.value = clamp((u - 0.9) / 0.1, 0, 1);
      return;
    }
    if (dolly >= 0) {
      const u = EASE_IO(clamp(dolly / (reduce ? 0.6 : 1.6), 0, 1)), p = dollyPose(u, s);
      pose.pos.set(...(p.pos as [number, number, number])); pose.fov = p.fov; pose.roll = 0; pose.tgt.copy(TARGET); return;
    }
    const sp = clamp(D.v / 40, -1, 1), c = diveCamera(D.s, s, reduce ? 0 : sp), dr = idleDrift(S.t), k = reduce ? 0 : 1 - clamp(D.s / 3, 0, 1);
    pose.pos.set(c.pos[0] + dr[0] * k * s, c.pos[1] + dr[1] * k * s, c.pos[2]); pose.fov = c.fov; pose.roll = c.roll; pose.tgt.copy(TARGET);
    // 光标视线偏转 ≤ ±1.2° / ±0.8°（03 §2.2），SMOOTH(0.35 s)；离开后回零
    const live = !reduce && fsm.state !== 'diveSwirl' && S.t - cur.lastMove < 1.4;
    const yawT = live ? cur.x * 1.2 : 0, pitT = live ? -cur.y * 0.8 : 0;
    const a = smoothDamp(cur.yaw, yawT, cur.yv, 0.35, dt), b = smoothDamp(cur.pitch, pitT, cur.pv, 0.35, dt);
    cur.yaw = a.x; cur.yv = a.v; cur.pitch = b.x; cur.pv = b.v;
    if (cur.yaw || cur.pitch) { tilt.copy(pose.tgt).sub(pose.pos); const right = new THREE.Vector3().crossVectors(tilt, new THREE.Vector3(0, 1, 0)).normalize(); tilt.applyAxisAngle(new THREE.Vector3(0, 1, 0), -cur.yaw * DEG).applyAxisAngle(right, cur.pitch * DEG); pose.tgt.copy(pose.pos).add(tilt); }
  }
  function applyCamera() {
    camera.position.copy(pose.pos); camera.fov = pose.fov; camera.up.set(0, 1, 0); camera.lookAt(pose.tgt);
    if (pose.roll) camera.rotateZ(pose.roll * DEG);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }

  // ── 处理函数（tests/act0 核对：interactions.js 登记的 handler 都在此定义并由下方监听器调用）
  function pick(clientX: number, clientY: number) {
    const r = canvas.getBoundingClientRect(); ndc.set(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1));
    camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera); gate.root.updateMatrixWorld(true);
    const doorHit = ray.intersectObject(doorProxy, false)[0], groundHit = ray.intersectObject(gate.ground, false)[0];
    let cloud: THREE.Vector3 | null = null;
    if (ray.ray.direction.y < -1e-3) { const t = (-2 - ray.ray.origin.y) / ray.ray.direction.y; if (t > 0 && t < 600) cloud = ray.ray.at(t, new THREE.Vector3()); }
    return { door: doorHit?.point as THREE.Vector3 | undefined, ground: groundHit?.point as THREE.Vector3 | undefined, cloud, ndc: ndc.clone() };
  }
  function injectFlow(x: number, z: number, dx: number, dz: number, speedPx: number) { // 04 §1
    const vh = canvas.getBoundingClientRect().height, rpx = clamp(0.14 * vh, 100, 200), dist = camera.position.distanceTo(new THREE.Vector3(x, -2, z));
    const radius = rpx * ((2 * dist * Math.tan((camera.fov * DEG) / 2)) / vh), strength = 0.1 + 0.2 * clamp(speedPx / 1500, 0, 1), len = Math.hypot(dx, dz) || 1;
    atmos.flow.splat(x, z, radius, dx / len, dz / len, strength * 6 * 0.9);
  }
  function startGrowth(p: { x: number; z: number }) { // 04 §2
    if (!fsm.send('clickGround')) return;
    const seed = (Math.random() * 1e9) | 0, c = addCluster(p.x, p.z, seed, true);
    if (!c) { fsm.send('animationEnd'); return; }
    growing = c; glint.position.set(p.x, 0.9, p.z); saveMoss();
  }
  function dragDoor(clientX: number) { // 04 §3
    if (!drag) return; const th = dragAngle(clientX - drag.x0), now = performance.now();
    door.v = clamp(((th - door.a) / Math.max(1e-3, now - drag.lastT)) * 1000, -180, 180); door.a = th; drag.lastX = clientX; drag.lastT = now;
  }
  function addDepth(delta: number) { // 04 §5
    if (fsm.state !== 'diveSwirl') { if (!fsm.can('wheel')) return; fsm.send('wheel'); }
    if (fsm.state === 'heartOpen') return;
    D.target = clamp(D.target + delta, 0, 100); D.lastWheel = S.t; D.pending = true; hintT = -1; opts.onHint?.(null);
  }
  function enterRealm() { // 04 §4
    if (fsm.state !== 'heartOpen' || dolly < (reduce ? 0.6 : 1.6)) return;
    if (fsm.send('clickGap')) { enter = 0; dustConv = Math.max(dustConv, 0); }
  }
  function shakeDoor() { door.a = 0; door.v = 26; hintT = 0; opts.onHint?.('向下滚动'); }

  const rectPx = () => canvas.getBoundingClientRect();
  const onMove = (e: PointerEvent) => {
    const now = performance.now(), dtp = Math.max(1, now - cur.pt), vx = ((e.clientX - cur.px) / dtp) * 1000, vy = ((e.clientY - cur.py) / dtp) * 1000, v = Math.hypot(vx, vy);
    const r = rectPx(); cur.x = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1); cur.y = clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1, 1);
    const mdx = e.clientX - cur.px, mdy = e.clientY - cur.py; cur.px = e.clientX; cur.py = e.clientY; cur.pt = now;
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (drag.onDoor && !drag.active && Math.abs(dx) >= 4 && fsm.send('dragDoor')) drag.active = true;
      if (drag.active) { dragDoor(e.clientX); return; }
      if (drag.touch && !drag.onDoor && Math.abs(dy) > Math.abs(dx) && fsm.state !== 'growth') { touchV = -mdy * 0.12; addDepth(touchV); return; } // 触屏：上滑为深入
    }
    cur.lastMove = S.t;
    if (fsm.state !== 'idle' && fsm.state !== 'cloudDisturb') return;
    const h = pick(e.clientX, e.clientY);
    if (h.door || !h.cloud || v < 20) return;
    if (fsm.state === 'idle') fsm.send('pointerMoveCloud');
    injectFlow(h.cloud.x, h.cloud.z, mdx, mdy, v);
  };
  const onDown = (e: PointerEvent) => {
    const h = pick(e.clientX, e.clientY); cur.px = e.clientX; cur.py = e.clientY; cur.pt = performance.now();
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), onDoor: !!h.door, touch: e.pointerType === 'touch', active: false, lastX: e.clientX, lastT: performance.now() };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* 合成事件无捕获 */ }
  };
  const releaseDrag = () => { if (drag?.active) fsm.send('dragEnd'); drag = null; };
  const onUp = (e: PointerEvent) => {
    const d = drag; if (!d || d.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - d.x0, e.clientY - d.y0), dur = performance.now() - d.t0, wasDrag = d.active;
    releaseDrag(); try { canvas.releasePointerCapture(e.pointerId); } catch { /* 已释放 */ }
    if (wasDrag || moved >= (d.touch ? 10 : 6) || dur >= (d.touch ? 300 : 250)) return;
    const h = pick(e.clientX, e.clientY), st = fsm.state;
    if (st === 'heartOpen') { if (h.door && Math.abs(h.door.x) < 1.4) enterRealm(); return; }
    if (st !== 'idle' && st !== 'cloudDisturb') return;
    if (h.door) { shakeDoor(); return; } // 静止态点门：不转移，只轻震 + 提示下潜（03 §2.4b）
    const r = rectPx(), nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
    if (nx < 0.08 || nx > 0.92 || ny < 0.08 || ny > 0.92) return; // 落点离画面边缘 < 8% 不生长
    let pt = h.ground ?? null;
    if (!pt && h.cloud) { const q = new THREE.Vector3(clamp(h.cloud.x, -20, 20), 0, clamp(h.cloud.z, 3, 6.8)); if (q.distanceTo(new THREE.Vector3(h.cloud.x, 0, h.cloud.z)) <= 12) pt = q; }
    if (pt && pt.z > 2.2 && (Math.abs(pt.x) > 5 || pt.z > 6.4)) startGrowth(pt); // 只在台基前的石面，避开踏跺，不长进台基/台阶里
  };
  const onLeave = () => { if (fsm.can('pointerLeave')) fsm.send('pointerLeave'); cur.lastMove = -9; };
  const onWheel = (e: WheelEvent) => {
    const delta = wheelDelta(e.deltaY, e.deltaMode, rectPx().height);
    if (fsm.state === 'heartOpen' || fsm.state === 'newRealm' || (D.target <= 0 && delta < 0 && fsm.state === 'idle')) return; // 到顶继续上滚让页面滚动
    e.preventDefault(); addDepth(delta);
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && fsm.state === 'heartOpen') { e.preventDefault(); enterRealm(); return; }
    const step = ({ ArrowDown: 10, PageDown: 10, ' ': 10, ArrowUp: -10, PageUp: -10 } as Record<string, number>)[e.key]; if (step === undefined || fsm.state === 'heartOpen' || fsm.state === 'newRealm') return;
    e.preventDefault(); addDepth(step);
  };
  const onVis = () => { if (document.hidden) { releaseDrag(); if (fsm.can('pointerLeave')) fsm.send('pointerLeave'); D.target = 0; } };
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', releaseDrag); canvas.addEventListener('lostpointercapture', releaseDrag); canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('wheel', onWheel, { passive: false }); canvas.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVis); addEventListener('blur', onVis);

  // ───────────── 主循环
  function update(dt: number) {
    S.t += dt;
    atmos.uniforms.wind.value.set(-WIND.x, -WIND.y).multiplyScalar(S.t * (reduce ? 0.2 : 1));
    atmos.flow.step(dt);
    // 光标静止 1.2 s 回 idle
    if (fsm.state === 'cloudDisturb' && S.t - cur.lastMove > 1.2) fsm.send('idleTimeout');
    // 触屏惯性
    if (!drag && Math.abs(touchV) > 0.01) { touchV *= Math.exp(-dt / 0.35); if (fsm.state === 'diveSwirl') addDepth(touchV); } else if (!drag) touchV = 0;
    // 下潜：D 追随目标（SMOOTH 0.25 s）；wheelEnd 去抖 180 ms
    const sm = smoothDamp(D.s, D.target, D.v, 0.25, dt); D.s = sm.x; D.v = sm.v;
    if (D.pending && S.t - D.lastWheel > 0.18) {
      D.pending = false;
      if (D.target >= 99.9 && fsm.state === 'diveSwirl') { if (D.s > 99.5) { fsm.send('deep'); dolly = 0; dustConv = 0; } else D.pending = true; } // 等镜头真到极限再起 Dolly Zoom，避免跳变
      else if (fsm.state === 'diveSwirl') fsm.send('wheelEnd');
    }
    if (dolly >= 0) { dolly += dt; if (dustConv >= 0) dustConv += dt; }
    if (enter >= 0 && !completed) { enter += dt; if (enter >= (reduce ? 0.6 : 1.8)) { completed = true; window.dispatchEvent(new CustomEvent('act0:complete')); } }
    if (enter >= 1.2 && atmos.uniforms.steps.value > 0) atmos.uniforms.steps.value = 0; // 1.2 s 后关闭云体积 pass（降预算）
    // 门：拖拽跟手；松手后 SPRING 回 0；心门打开时 8° 内开 + 暖光
    if (!drag?.active) { const sp = springStep(door.a, door.v, 0, dt); door.a = sp.x; door.v = sp.v; if (Math.abs(door.a) < 0.002 && Math.abs(door.v) < 0.01) { door.a = 0; door.v = 0; } }
    gate.doorPivot.rotation.y = door.a * DEG;
    openAng = dolly >= 0 ? 8 * EASE_OUT(clamp(dolly / 1.2, 0, 1)) : 0;
    gate.leaves.L.hinge.rotation.y = openAng * DEG; gate.leaves.R.hinge.rotation.y = -openAng * DEG;
    doorLight = dolly >= 0 ? EASE_OUT(clamp(dolly / 1.2, 0, 1)) : 0;
    gate.mats.inner.color.set('#E8DDC8').multiplyScalar(doorLight * 1.3);
    atmos.uniforms.beam.value = Math.max(doorLight * 0.4, 0.22 * clamp((D.s / 100 - 0.8) / 0.2, 0, 1));
    atmos.uniforms.clearK.value = clamp((D.s / 100 - 0.3) / 0.45, 0, 1);
    atmos.uniforms.swirl.value = (D.s / 100) * 1.4 + (D.s / 100) * S.t * 0.03;
    // 生长序列
    for (const c of [...clusters]) {
      if (c.fade) {
        c.fade += dt;
        if (c.fade >= 1) { scene.remove(c.decal); c.tex.dispose(); (c.decal.material as THREE.Material).dispose(); clusters.splice(clusters.indexOf(c), 1); for (let k = 0; k < BLADES; k++) { M.makeScale(0, 0, 0); blades.setMatrixAt(c.slot * BLADES + k, M); } blades.instanceMatrix.needsUpdate = true; continue; }
        (c.decal.material as THREE.MeshStandardMaterial).opacity = 1 - c.fade; writeBlades(c); continue;
      }
      if (c.t < 2.35) { c.t += dt; paintDecal(c); writeBlades(c); }
    }
    if (growing) {
      const t = growing.t; glint.intensity = t < 0.8 ? 35 * Math.sin(clamp(t / 0.8, 0, 1) * Math.PI) : 0;
      if (t >= 2.3) { growing = null; glint.intensity = 0; fsm.send('animationEnd'); }
    }
    if (hintT >= 0) { hintT += dt; if (hintT > 2.6) { hintT = -1; opts.onHint?.(null); } }
    updateDust(dt, D.s / 100);
    cameraPose(dt); applyCamera();
  }

  function render() {
    atmos.sky.position.copy(camera.position);
    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    atmos.render(renderer, rt, camera, S.t);
    S.frames++;
  }
  const frame = (now: number) => {
    if (!S.running) return;
    const dt = Math.min(0.05, (now - S.last) / 1000); S.last = now;
    if (!S.frozen) update(dt); else { S.t += dt; atmos.flow.step(dt); }
    render();
    S.fpsRing.push(now); if (S.fpsRing.length > 90) S.fpsRing.shift();
    requestAnimationFrame(frame);
  };
  function resize(w: number, h: number) {
    renderer.setSize(w, h, false);
    const b = renderer.getDrawingBufferSize(new THREE.Vector2());
    rt.setSize(b.x, b.y); atmos.setSize(b.x, b.y);
    S.aspect = w / h; camera.aspect = S.aspect; S.s = scaleFor(S.aspect);
  }

  const metrics = () => {
    const p = dolly >= 0 ? dollyPose(EASE_IO(clamp(dolly / (reduce ? 0.6 : 1.6), 0, 1)), S.s) : null;
    return {
      state: fsm.state, depth: D.s, depthTarget: D.target, dolly, enter, doorAngle: door.a, leafOpen: openAng, doorLight,
      cam: { pos: camera.position.toArray(), fov: camera.fov, dTanHalf: p ? (p.dScaled * Math.tan((camera.fov * DEG) / 2)) / S.s : null }, exposure: renderer.toneMappingExposure,
      moss: clusters.map((c) => ({ x: c.x, z: c.z, t: c.t, fade: c.fade })), dust: dust.count, completed, flowMax: atmos.flow.dx.reduce((m, v) => Math.max(m, Math.abs(v)), 0),
      fps: S.fpsRing.length > 1 ? (1000 * (S.fpsRing.length - 1)) / (S.fpsRing[S.fpsRing.length - 1] - S.fpsRing[0]) : 0, calls: renderer.info.render.calls, tris: renderer.info.render.triangles,
    };
  };
  const api = {
    camera, renderer, scene, gate, atmos, S, fsm, resize, update, render, metrics, pick,
    /** 验证脚本用：确定性推进模拟（不渲染） */
    advance(sec: number) { for (let t = 0; t < sec; t += 1 / 60) update(1 / 60); },
    /** 验证脚本用：直接设定机位 */
    setPose(pos: number[], tgt: number[], fov = FOV0) { pose.pos.set(pos[0], pos[1], pos[2]); pose.tgt.set(tgt[0], tgt[1], tgt[2]); pose.fov = fov; pose.roll = 0; S.frozen = true; applyCamera(); },
    thaw() { S.frozen = false; },
    start() { if (S.running) return; S.running = true; S.last = performance.now(); requestAnimationFrame(frame); },
    stop() { S.running = false; },
    dispose() {
      S.running = false; canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', releaseDrag); canvas.removeEventListener('lostpointercapture', releaseDrag); canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('wheel', onWheel); canvas.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis); removeEventListener('blur', onVis);
      rt.dispose(); atmos.dispose(); scene.traverse((o: any) => { o.geometry?.dispose(); ([] as any[]).concat(o.material ?? []).forEach((m: any) => { m.map?.dispose?.(); m.dispose(); }); }); renderer.dispose();
    },
  };
  return api;
}
