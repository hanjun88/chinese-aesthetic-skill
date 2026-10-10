import * as THREE from 'three';
import { createFogPass } from './fog';
import { buildShot, HOME, verifySamples, type Sample, type ShotName } from './shots';

export type Quality = 'high' | 'lite';
/** 移动端/粗指针降级：1x DPR、无 MSAA、512 阴影、14 步雾 */
export const pickQuality = (): Quality =>
  matchMedia('(pointer: coarse)').matches || innerWidth < 768 ? 'lite' : 'high';

const SUN = new THREE.Vector3(-0.45, 0.28, -0.85).normalize(); // 逆光低角度晨曦，指向太阳

/** 程序化噪点贴图（粗糙度/凹凸），不联网、不依赖仓库资源 */
function noiseTex(w: number, h: number, sx: number, sy: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!, img = g.createImageData(w, h);
  let s = 1234567;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const cells = new Float32Array(((w / sx) | 0) * ((h / sy) | 0) + 1).map(r);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = 120 + 90 * (cells[((y / sy) | 0) * ((w / sx) | 0) + ((x / sx) | 0)] || 0.5) + 45 * r();
    const i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** 晨曦天穹 → PMREM 环境光 + 背景。太阳盘为 HDR 高亮，用于高光反射。 */
function skyEnv(renderer: THREE.WebGLRenderer) {
  const sky = new THREE.Scene();
  sky.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { sun: { value: SUN } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun; void main(){
      float h=clamp(d.y,-1.,1.); vec3 hor=vec3(1.0,0.74,0.52)*1.6, zen=vec3(0.30,0.45,0.72)*0.9, low=vec3(0.62,0.66,0.74)*0.9;
      vec3 c = h>0. ? mix(hor,zen,pow(h,0.45)) : mix(hor,low,pow(-h,0.5));
      float s=max(dot(d,sun),0.); c += vec3(1.,.8,.55)*(pow(s,48.)*2.5 + pow(s,1800.)*60.);
      gl_FragColor=vec4(c,1.); }`,
  })));
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(sky, 0.03).texture;
  pm.dispose(); sky.traverse((o: any) => { o.geometry?.dispose(); o.material?.dispose(); });
  return tex;
}

export function createScene(canvas: HTMLCanvasElement, quality: Quality = pickQuality()) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  if (!renderer.capabilities.isWebGL2) throw new Error('WebGL2 not available');
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // 可换 AgX：高光更不易偏色
  renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = quality === 'high';
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(quality === 'lite' ? 1 : Math.min(devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const env = skyEnv(renderer);
  scene.environment = env; scene.background = env;

  const camera = new THREE.PerspectiveCamera(HOME.fov, 16 / 9, 0.1, 200);
  const target = HOME.target.clone();
  camera.position.copy(HOME.pos); camera.lookAt(target);

  const sun = new THREE.DirectionalLight(0xffc48a, 2.6);
  sun.position.copy(SUN).multiplyScalar(30); sun.castShadow = quality === 'high';
  sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 70 });
  scene.add(sun);

  // 材质：青石基座 / 檀木门 / 哑金（均 PBR，用真实参数表）
  const stone = new THREE.MeshStandardMaterial({ color: '#4B4B4B', roughness: 0.93, metalness: 0, roughnessMap: noiseTex(256, 256, 8, 8), bumpMap: noiseTex(256, 256, 4, 4), bumpScale: 2 });
  const wood = new THREE.MeshPhysicalMaterial({ color: '#8B4513', roughness: 0.64, metalness: 0.05, clearcoat: 0.15, clearcoatRoughness: 0.6, roughnessMap: noiseTex(64, 256, 2, 32) });
  const gold = new THREE.MeshStandardMaterial({ color: '#B8860B', roughness: 0.42, metalness: 0.78 });
  const box = (m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true; scene.add(o); return o;
  };
  box(stone, 9, 0.5, 6, 0, -0.25, 0);                // 基座
  box(stone, 5.4, 0.3, 3.6, 0, 0.15, 0);             // 二级台
  box(wood, 0.5, 4.4, 0.5, -1.4, 2.5, 0);            // 左柱
  box(wood, 0.5, 4.4, 0.5, 1.4, 2.5, 0);             // 右柱
  box(wood, 3.9, 0.45, 0.6, 0, 4.9, 0);              // 额枋
  box(wood, 4.8, 0.2, 1.4, 0, 5.3, 0);               // 檐板
  for (const x of [-1.4, 1.4]) for (const y of [1.2, 2.6, 4.0]) { // 门钉（面积占比 ≪ 2%）
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 8), gold); s.position.set(x, y, 0.27); scene.add(s);
  }

  // 渲染目标：线性 HalfFloat + 深度纹理，供体积雾读取
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(2, 2), samples: quality === 'high' ? 4 : 0 });
  const fog = createFogPass(quality);
  fog.material.uniforms.sunDir.value.copy(SUN);

  const state = { frames: 0, firstFrameMs: 0, running: true, timeline: null as gsap.core.Timeline | null, t0: performance.now() };
  const fpsRing: number[] = [];
  let last = performance.now();
  const frame = () => {
    if (!state.running) return;
    const now = performance.now();
    const t = (now - state.t0) / 1000;
    fog.update(camera, rt, t);
    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.render(fog.scene, fog.cam);
    if (state.frames++ === 0) { state.firstFrameMs = now - state.t0; }
    fpsRing.push(now - last); if (fpsRing.length > 120) fpsRing.shift(); last = now;
    requestAnimationFrame(frame);
  };

  function resize(w: number, h: number) {
    renderer.setSize(w, h, false);
    const s = renderer.getDrawingBufferSize(new THREE.Vector2());
    rt.setSize(s.x, s.y); camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  /** 播放镜头并返回 {samples, error}：error 为 null 表示 fov/距离联动断言通过 */
  function runShot(name: ShotName, onSample?: (s: Sample) => void) {
    state.timeline?.kill();
    const samples: Sample[] = [];
    return new Promise<{ samples: Sample[]; error: string | null }>((res) => {
      const tl = buildShot(name, camera, target, (s) => { samples.push(s); onSample?.(s); });
      tl.eventCallback('onComplete', () => res({ samples, error: verifySamples(name, samples) }));
      state.timeline = tl;
    });
  }
  function reset() { state.timeline?.kill(); camera.position.copy(HOME.pos); camera.fov = HOME.fov; target.copy(HOME.target); camera.lookAt(target); camera.updateProjectionMatrix(); }

  const stats = () => {
    const avg = fpsRing.length ? fpsRing.reduce((a, b) => a + b) / fpsRing.length : 0;
    return { frames: state.frames, firstFrameMs: state.firstFrameMs, avgFrameMs: avg, fps: avg ? 1000 / avg : 0, quality, webgl2: renderer.capabilities.isWebGL2, gl: renderer.getContext().getParameter(renderer.getContext().VERSION), calls: renderer.info.render.calls };
  };
  const dispose = () => {
    state.running = false; state.timeline?.kill(); rt.dispose(); env.dispose(); fog.material.dispose();
    scene.traverse((o: any) => { o.geometry?.dispose(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((x: any) => x.dispose()); });
    renderer.dispose();
  };
  return { start: () => { state.running = true; last = performance.now(); requestAnimationFrame(frame); }, stop: () => { state.running = false; }, resize, runShot, reset, stats, dispose, camera };
}
