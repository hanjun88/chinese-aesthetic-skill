import * as THREE from 'three';

// 程序化 PBR 贴图：木、石、瓦、灰泥、玉。无联网、无仓库资源（assets/ACT0 里没有任何贴图，见 docs/act0/06 §4）。
// 真实材质摄影（木门、青石苔藓）待补采：这些只是「参数可信」的替身，不是摄影。
const rng = (seed: number) => () => ((seed = (seed + 0x6d2b79f5) | 0), ((t) => ((t = Math.imul(t ^ (t >>> 15), t | 1)), (t ^= t + Math.imul(t ^ (t >>> 7), t | 61)), ((t ^ (t >>> 14)) >>> 0) / 4294967296))(seed));

/** 可平铺的 2D 值噪声（周期 P 个格点）。 */
function makeNoise(seed: number, P = 64) {
  const r = rng(seed), g = new Float32Array(P * P).map(() => r());
  const at = (x: number, y: number) => g[(((y % P) + P) % P) * P + (((x % P) + P) % P)];
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return at(xi, yi) * (1 - u) * (1 - v) + at(xi + 1, yi) * u * (1 - v) + at(xi, yi + 1) * (1 - u) * v + at(xi + 1, yi + 1) * u * v;
  };
  const fbm = (x: number, y: number, o = 4) => { let a = 0.5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; x *= 2; y *= 2; a *= 0.5; } return s / n; };
  return { noise, fbm };
}

const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
type Painter = (x: number, y: number) => { c: number[]; h: number; r: number };

/** 把 painter 的 (颜色, 高度, 粗糙度) 同时写成三张画布，返回 three 贴图。 */
function bake(w: number, h: number, paint: Painter, repeat: [number, number] = [1, 1]) {
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; return { c, g, img: g.createImageData(w, h) }; };
  const col = mk(), bmp = mk(), rgh = mk();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = paint(x, y), i = (y * w + x) * 4;
    const put = (t: ReturnType<typeof mk>, a: number, b: number, c: number) => { t.img.data[i] = a; t.img.data[i + 1] = b; t.img.data[i + 2] = c; t.img.data[i + 3] = 255; };
    put(col, p.c[0], p.c[1], p.c[2]);
    const hv = Math.max(0, Math.min(255, p.h * 255)); put(bmp, hv, hv, hv);
    const rv = Math.max(0, Math.min(255, p.r * 255)); put(rgh, rv, rv, rv);
  }
  const tex = (t: ReturnType<typeof mk>, srgb: boolean) => {
    t.g.putImageData(t.img, 0, 0);
    const x = new THREE.CanvasTexture(t.c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(...repeat);
    x.anisotropy = 4; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x;
  };
  return { map: tex(col, true), bump: tex(bmp, false), rough: tex(rgh, false) };
}

/** 乌木门板：竖向板缝 + 木纹 + 边缘磨损（roughness 0.55–0.75，凹槽/板缝 0.8，磨损处 0.45，见 02 §4）。 */
export function woodDoor(repeat: [number, number] = [1, 1]) {
  const { noise, fbm } = makeNoise(11), planks = 6, w = 512, h = 1024, base = hex('#4A3A30');
  return bake(w, h, (x, y) => {
    const px = (x / w) * planks, idx = Math.floor(px), fx = px - idx;
    const warp = fbm(idx * 7.3 + fx * 1.2, y / 90, 3) * 6 + noise(idx * 3.1, y / 400) * 4;
    const grain = 0.5 + 0.5 * Math.sin((fx * 38 + warp * 3.0) + idx * 2.4);
    const streak = fbm(fx * 18 + idx * 5, y / 28, 3);
    const edge = Math.min(fx, 1 - fx), seam = edge < 0.025 ? 1 : 0;
    const tone = 0.78 + 0.28 * streak + 0.1 * grain + 0.06 * (noise(idx * 9.1, 5) - 0.5);
    const wear = Math.max(0, fbm(x / 22, y / 22, 3) - 0.62) * 3 + (y < 24 || y > h - 24 ? 0.4 : 0);
    const k = seam ? 0.38 : tone * (1 + wear * 0.18);
    return { c: [base[0] * k, base[1] * k, base[2] * k], h: seam ? 0.1 : 0.55 + 0.25 * grain + 0.1 * streak, r: seam ? 0.8 : 0.62 + 0.12 * (streak - 0.5) - Math.min(0.17, wear * 0.1) };
  }, repeat);
}

/** 旧木（檐板/梁枋/柱）：横纹更少，整体偏暖灰，风化 roughness 加噪。 */
export function woodOld(base = '#6B5A48', repeat: [number, number] = [1, 1]) {
  const { noise, fbm } = makeNoise(23), b = hex(base);
  return bake(256, 512, (x, y) => {
    const warp = fbm(x / 60, y / 40, 3) * 5;
    const grain = 0.5 + 0.5 * Math.sin(x / 256 * 60 + warp * 3 + noise(y / 140, 2) * 4);
    const k = 0.72 + 0.3 * fbm(x / 20, y / 120, 3) + 0.08 * grain;
    return { c: [b[0] * k, b[1] * k, b[2] * k], h: 0.5 + 0.3 * grain, r: 0.68 + 0.14 * (fbm(x / 10, y / 10, 2) - 0.5) };
  }, repeat);
}

/** 青石板地：4×4 块石板，缝线深、色差随机，roughness 0.85–0.95。mossAmount 在缝线与低洼处偏绿。 */
export function stoneSlabs(repeat: [number, number], size = 1024, cell = 4) {
  const { noise, fbm } = makeNoise(37), r = rng(5), tint = new Float32Array(cell * cell).map(() => r()), base = hex('#5F6668'), moss = hex('#5E6A44');
  const cs = size / cell;
  return bake(size, size, (x, y) => {
    const cx = Math.floor(x / cs), cy = Math.floor(y / cs), lx = (x % cs) / cs, ly = (y % cs) / cs;
    const e = Math.min(lx, 1 - lx, ly, 1 - ly) * cs, joint = e < 3 ? 1 - e / 3 : 0;
    const t = 0.82 + 0.3 * tint[cy * cell + cx] + 0.35 * (fbm(x / 70, y / 70, 4) - 0.5) + 0.14 * (fbm(x / 6, y / 6, 2) - 0.5);
    const mossK = Math.max(0, fbm(x / 45 + 9, y / 45, 3) - 0.56) * 2.4 * (0.4 + joint) + joint * 0.12;
    const k = t * (1 - joint * 0.6);
    const c = [0, 1, 2].map((i) => base[i] * k * (1 - mossK) + moss[i] * k * 0.9 * mossK + (i === 2 ? 3 : 0));
    return { c, h: 0.62 - joint * 0.55 + 0.18 * fbm(x / 9, y / 9, 3), r: 0.88 + 0.07 * (fbm(x / 14, y / 14, 3) - 0.5) + joint * 0.04 };
  }, repeat);
}

/** 青灰筒瓦：竖向瓦垄（凸）+ 瓦沟（凹），沿坡向。 */
export function roofTiles(repeat: [number, number]) {
  const { fbm } = makeNoise(53), base = hex('#3B4348');
  return bake(256, 256, (x, y) => {
    const fx = (x / 256) * 8 % 1, ridge = 0.5 + 0.5 * Math.cos((fx - 0.5) * Math.PI * 2), seg = ((y / 256) * 10) % 1;
    const lap = seg < 0.12 ? 0.55 + seg * 3.5 : 1;
    const k = (0.6 + 0.5 * ridge) * lap * (0.88 + 0.28 * fbm(x / 8, y / 8, 3)) * (0.96 + 0.1 * fbm(x / 60 + 4, y / 60, 2));
    return { c: [base[0] * k, base[1] * k, base[2] * k], h: ridge * 0.8 * lap + 0.1, r: 0.55 + 0.15 * (fbm(x / 6, y / 6, 2) - 0.5) };
  }, repeat);
}

/** 夯土灰泥墙：低对比斑驳。 */
export function plaster(repeat: [number, number]) {
  const { fbm } = makeNoise(71), base = hex('#B3AC9C');
  return bake(256, 256, (x, y) => {
    const k = 0.9 + 0.16 * fbm(x / 40, y / 40, 4) + 0.06 * (fbm(x / 5, y / 5, 2) - 0.5);
    return { c: [base[0] * k, base[1] * k, base[2] * k * 0.98], h: 0.4 + 0.5 * fbm(x / 12, y / 12, 3), r: 0.92 };
  }, repeat);
}

/** 白玉：淡暖灰 + 隐约石纹，roughness 0.35–0.5。 */
export function jade(repeat: [number, number] = [1, 1]) {
  const { noise, fbm } = makeNoise(97), base = hex('#D8D0C2');
  return bake(256, 256, (x, y) => {
    const vein = Math.abs(Math.sin((x * 0.03 + fbm(x / 50, y / 50, 4) * 7) * 2)) ** 6;
    const k = 0.9 + 0.1 * fbm(x / 30, y / 30, 3) - 0.1 * vein;
    return { c: [base[0] * k, base[1] * k, base[2] * k * 0.98], h: 0.5 + 0.1 * noise(x / 6, y / 6), r: 0.42 + 0.1 * fbm(x / 20, y / 20, 2) };
  }, repeat);
}

/** 山岩：灰褐、横向层理 + 风化斑，roughness 0.9+。噪声周期=贴图跨度，四边无缝，可按米平铺（gate.ts 取 6 m/张）。 */
export function rock(repeat: [number, number]) {
  const { noise, fbm } = makeNoise(131, 8), a = hex('#5A5C5A'), b = hex('#3F4546');
  return bake(512, 512, (x, y) => {
    const strata = 0.5 + 0.5 * Math.sin(y / 512 * Math.PI * 20 + fbm(x / 64, y / 64, 3) * 6 * 2), n = fbm(x / 32, y / 32, 5), k = 0.65 + 0.7 * n * (0.8 + 0.3 * strata);
    const m = fbm(x / 64 + 3, y / 64, 3), t = Math.min(1, Math.max(0, (m - 0.4) * 2.5));
    return { c: [0, 1, 2].map((i) => (a[i] * (1 - t) + b[i] * t) * k), h: 0.4 + 0.5 * n + 0.2 * strata, r: 0.9 + 0.08 * noise(x / 8, y / 8) };
  }, repeat);
}

/** 柱身木纹：竖纹、无拼缝，噪声周期=贴图跨度，绕柱一周与沿高度均无缝（256×512 px ≈ 圆周 3 m × 3.5 m）。 */
export function woodColumn(base = '#52402F', repeat: [number, number] = [1, 1]) {
  const { fbm } = makeNoise(29, 8), b = hex(base);
  return bake(256, 512, (x, y) => {
    const warp = fbm(x / 32, y / 64, 3) * 5;
    const grain = 0.5 + 0.5 * Math.sin(x / 256 * Math.PI * 2 * 10 + warp * 3);
    const k = 0.72 + 0.3 * fbm(x / 32, y / 64 + 2, 3) + 0.08 * grain;
    return { c: [b[0] * k, b[1] * k, b[2] * k], h: 0.5 + 0.3 * grain, r: 0.66 + 0.14 * (fbm(x / 16, y / 16, 2) - 0.5) };
  }, repeat);
}

/** 摄影 PBR（public/act0/photo，来源见 LICENSE-photo.md）：加载成功后覆盖程序化替身，失败则保留替身。repeat 按 UV 铺：metricUV 的盒子/柱身填「tile 米 / 照片米」，台面平面填「边长 / 照片米」。 */
export function photo(m: THREE.MeshStandardMaterial, name: string, repeat: [number, number], tint?: number, normalScale = 1) {
  const L = new THREE.TextureLoader(), url = (s: string) => `${import.meta.env.BASE_URL}act0/photo/${name}_${s}.jpg`;
  const load = (s: string, srgb: boolean) => new Promise<THREE.Texture>((ok, no) => L.load(url(s), (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t);
  }, undefined, no));
  Promise.all([load('diff', true), load('nor', false), load('rough', false)]).then(([map, normalMap, roughnessMap]) => {
    m.map = map; m.normalMap = normalMap; m.roughnessMap = roughnessMap; m.bumpMap = null; m.normalScale.set(normalScale, normalScale);
    if (tint !== undefined) m.color.setHex(tint);
    m.needsUpdate = true;
  }).catch(() => { /* 保留程序化替身 */ });
}
