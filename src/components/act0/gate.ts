import * as THREE from 'three';
import * as TX from './textures';

// 歇山顶门楼 + 台基 + 青石云台（docs/act0/02 §4–5、03 §0 坐标：+x 右、+y 上、+z 朝镜头，原点在台基前沿地面中心）。
// 总高 16 m = 台基 4 + 屋身 8 + 屋顶 4；宽 32 m；门扇一对 6 m × 6.5 m。
// 世界米制贴图尺度（一张贴图覆盖的真实边长，米）：石板 4×4 块 × 1.2 m；岩体 6 m；柱身圆周 3 m × 高 3.5 m。
const SLAB_TILE = 4.8, ROCK_TILE = 6;
// 摄影贴图一张覆盖的真实边长（米，估计值）：台面石板约 1.2 m/块，岩体约 3 m，旧木柱 3 m 周长。
const PHOTO_DECK = 4, PHOTO_BLOCKS = 3, PHOTO_ROCK = 4;
/** BoxGeometry 面序 +x -x +y -y +z -z，每面 4 顶点；UV 改为「该面真实米数 / tile」，贴图尺度不随盒子大小变化。 */
const metricUV = (g: THREE.BoxGeometry, w: number, h: number, d: number, tile: number) => {
  const uv = g.attributes.uv as THREE.BufferAttribute, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  dims.forEach(([a, b], f) => { for (let i = 0; i < 4; i++) uv.setXY(f * 4 + i, uv.getX(f * 4 + i) * a / tile, uv.getY(f * 4 + i) * b / tile); });
  return g;
};
const box = (w: number, h: number, d: number, tile = 0) => { const g = new THREE.BoxGeometry(w, h, d); return tile ? metricUV(g, w, h, d, tile) : g; };
const sbox = (w: number, h: number, d: number) => box(w, h, d, SLAB_TILE);

/** 屋面一侧：外轮廓（含飞檐翘角）到内轮廓的曲面网格，沿坡向做「举折」（上陡下缓）。 */
function roofSkirt(outer: [number, number][], inner: [number, number][], yOuter: number, yInner: number, lift: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], NU = 28, NV = 7;
  let vBase = 0;
  const outerLen = (k: number) => Math.hypot(outer[(k + 1) % 4][0] - outer[k][0], outer[(k + 1) % 4][1] - outer[k][1]);
  for (let k = 0; k < 4; k++) {
    const o0 = outer[k], o1 = outer[(k + 1) % 4], i0 = inner[k], i1 = inner[(k + 1) % 4], L = outerLen(k);
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const u = i / NU, s = j / NV;
      const ox = o0[0] + (o1[0] - o0[0]) * u, oz = o0[1] + (o1[1] - o0[1]) * u, ix = i0[0] + (i1[0] - i0[0]) * u, iz = i0[1] + (i1[1] - i0[1]) * u;
      const cornerD = Math.min(u, 1 - u) * L, up = lift * Math.exp(-((cornerD / 4.2) ** 2)) * (1 - s) ** 1.5; // 翘角
      const y = yOuter + (yInner - yOuter) * Math.pow(s, 1.55) + up;
      pos.push(ox + (ix - ox) * s, y, oz + (iz - oz) * s);
      uv.push((u * L) / 2.8, (s * Math.hypot(ix - ox, iz - oz) + s * 2) / 2.2);
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const a = vBase + j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1;
      // 朝上（外法线）的绕序：k 边与 z 向的关系统一由 computeVertexNormals 后检查
      idx.push(a, c, b, b, c, d);
    }
    vBase += (NU + 1) * (NV + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** 檐口金色勾边：沿外轮廓 s∈[0,0.06] 的窄带，随翘角同形。 */
function eaveRibbon(outer: [number, number][], inner: [number, number][], yOuter: number, yInner: number, lift: number) {
  const pos: number[] = [], idx: number[] = [], NU = 56; let base = 0;
  for (let k = 0; k < 4; k++) {
    const o0 = outer[k], o1 = outer[(k + 1) % 4], i0 = inner[k], i1 = inner[(k + 1) % 4], L = Math.hypot(o1[0] - o0[0], o1[1] - o0[1]);
    for (const s of [0, 0.055]) for (let i = 0; i <= NU; i++) {
      const u = i / NU, ox = o0[0] + (o1[0] - o0[0]) * u, oz = o0[1] + (o1[1] - o0[1]) * u, ix = i0[0] + (i1[0] - i0[0]) * u, iz = i0[1] + (i1[1] - i0[1]) * u;
      const cd = Math.min(u, 1 - u) * L, y = yOuter + (yInner - yOuter) * Math.pow(s, 1.55) + lift * Math.exp(-((cd / 4.2) ** 2)) * (1 - s) ** 1.5 + 0.045;
      pos.push(ox + (ix - ox) * s, y, oz + (iz - oz) * s);
    }
    for (let i = 0; i < NU; i++) { const a = base + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    base += (NU + 1) * 2;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** 云台下的山体：倒锥形岩体，带噪声起伏；上缘贴着压沿石，下部没入云海。 */
function rockPlinth(mat: THREE.Material) {
  const H = 34, g = metricUV(new THREE.BoxGeometry(44, H, 21, 22, 24, 11), 44, H, 21, ROCK_TILE), p = g.attributes.position as THREE.BufferAttribute;
  const h = (x: number, y: number, z: number) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return v - Math.floor(v); };
  const vn = (x: number, y: number, z: number) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), l = (a: number, b: number, t: number) => a + (b - a) * t;
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w); };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (y + H / 2) / H; // 1 顶 0 底
    const k = 0.2 + 0.8 * Math.pow(t, 0.7), n = (vn(x * 0.16, y * 0.22, z * 0.16) - 0.5) * 7 * (1 - 0.7 * t) + (vn(x * 0.5, y * 0.6, z * 0.5) - 0.5) * 1.6;
    p.setXYZ(i, x * k + (Math.abs(x) > 0.1 ? Math.sign(x) * n : 0), y, z * k + (Math.abs(z) > 0.1 ? Math.sign(z) * n : 0));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.position.set(0, -1.1 - H / 2, -3.5); m.castShadow = m.receiveShadow = true; return m;
}

export function buildGate() {
  const root = new THREE.Group();
  root.name = 'gate';
  const mats = {
    ebony: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.5, bumpScale: 1.2 }),
    pillar: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0, clearcoat: 0.1, clearcoatRoughness: 0.6, bumpScale: 1.2 }),
    wood: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, bumpScale: 1.0 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, bumpScale: 2.2 }),
    cliff: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, bumpScale: 4 }),
    stone2: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, bumpScale: 2 }),
    tile: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, bumpScale: 3.5, side: THREE.DoubleSide }),
    tileUp: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, bumpScale: 3.5 }),
    plaster: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, bumpScale: 1.5 }),
    jade: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, bumpScale: 0.3 }),
    copper: new THREE.MeshStandardMaterial({ color: '#8C6A43', roughness: 0.45, metalness: 0.9 }),
    gold: new THREE.MeshStandardMaterial({ color: '#C2A275', roughness: 0.5, metalness: 0.6 }),
    dark: new THREE.MeshStandardMaterial({ color: '#171a1d', roughness: 0.95 }),
    inner: new THREE.MeshBasicMaterial({ color: '#E8DDC8' }), // 门缝里的室内光源面，亮度由 doorLight 驱动
  };
  const apply = (m: THREE.MeshStandardMaterial, t: ReturnType<typeof TX.woodDoor>) => { m.map = t.map; m.bumpMap = t.bump; m.roughnessMap = t.rough; m.needsUpdate = true; };
  apply(mats.ebony, TX.woodDoor());
  apply(mats.wood, TX.woodOld('#6B5A48', [1, 3]));
  apply(mats.stone, TX.stoneSlabs([1, 1]));
  apply(mats.cliff, TX.rock([1, 1]));
  apply(mats.pillar, TX.woodColumn('#52402F', [1, 2]));
  apply(mats.stone2, TX.stoneSlabs([14, 1]));
  apply(mats.tile, TX.roofTiles([1, 1]));
  apply(mats.tileUp, TX.roofTiles([9, 2]));
  apply(mats.plaster, TX.plaster([6, 3]));
  apply(mats.jade, TX.jade([2, 1]));

  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = root) => {
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
  };

  // 摄影 PBR 覆盖（门板/玉栏杆无合格素材，保持程序化）：台基踏跺、悬崖、屋面、柱枋
  TX.photo(mats.stone, 'stn_blocks', [SLAB_TILE / PHOTO_BLOCKS, SLAB_TILE / PHOTO_BLOCKS]);
  TX.photo(mats.cliff, 'rok_a', [ROCK_TILE / PHOTO_ROCK, ROCK_TILE / PHOTO_ROCK], 0x93a3ba, 1.4);
  TX.photo(mats.tile, 'til_roof', [1, 1], 0x8a9aa6); TX.photo(mats.tileUp, 'til_roof', [9, 2], 0x8a9aa6);
  TX.photo(mats.pillar, 'wod_column', [1, 2], 0xcfc8c0); TX.photo(mats.wood, 'wod_beam', [1, 3], 0xcfc8c0);

  // ── 云台：青石地面（顶面单独铺满石板）+ 悬崖式基座
  const topMap = TX.stoneSlabs([44 / SLAB_TILE, 21 / SLAB_TILE]); // 每块石板 1.2 m 见方，台面 44×21 m
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(44, 21), Object.assign(mats.stone.clone(), { map: topMap.map, bumpMap: topMap.bump, roughnessMap: topMap.rough, bumpScale: 2.2 }));
  TX.photo(ground.material as THREE.MeshStandardMaterial, 'stn_deck', [44 / PHOTO_DECK, 21 / PHOTO_DECK], 0xd8dce0);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -3.5); ground.receiveShadow = true; root.add(ground); root.userData.ground = ground;
  const cm = TX.stoneSlabs([1, 1], 512, 1); // 压沿石：一张 = 4.8 m 长整石，经 UV 按米铺
  const cmMat = Object.assign(mats.stone.clone(), { map: cm.map, bumpMap: cm.bump, roughnessMap: cm.rough, bumpScale: 2.2, color: new THREE.Color(0xc4c4c4) });
  TX.photo(cmMat, 'stn_blocks', [SLAB_TILE / PHOTO_BLOCKS, SLAB_TILE / PHOTO_BLOCKS], 0xc4c4c4);
  add(sbox(44.6, 1.1, 21.6), cmMat, 0, -0.62, -3.5);
  root.add(rockPlinth(mats.cliff));

  // ── 台基（须弥座式两层 + 白玉腰线）
  add(sbox(34, 1.3, 16.2), mats.stone, 0, 0.65, -6.9);
  add(sbox(32, 2.1, 14.4), mats.stone, 0, 2.35, -7.2);
  add(box(32.6, 0.6, 15), mats.jade, 0, 3.7, -7.2);
  // 踏跺 8 级
  for (let i = 0; i < 8; i++) add(sbox(7.8, 0.5 * (i + 1), 0.7 * (8 - i)), mats.stone, 0, 0.25 * (i + 1), 0.7 * (8 - i) / 2 + 0.5);

  // ── 栏杆（白玉，实例化）：沿台基前沿（避开踏跺）与两侧
  const posts: THREE.Vector3[] = [];
  for (let x = -15.6; x <= 15.7; x += 1.8) if (Math.abs(x) > 4.6) posts.push(new THREE.Vector3(x, 4.5, -0.15));
  for (let z = -1.9; z >= -13.9; z -= 1.9) for (const sx of [-1, 1]) posts.push(new THREE.Vector3(sx * 15.7, 4.5, z));
  const postMesh = new THREE.InstancedMesh(box(0.36, 1.0, 0.36), mats.jade, posts.length);
  const dummy = new THREE.Object3D();
  posts.forEach((p, i) => { dummy.position.copy(p); dummy.updateMatrix(); postMesh.setMatrixAt(i, dummy.matrix); });
  postMesh.castShadow = postMesh.receiveShadow = true; root.add(postMesh);
  for (const [x0, x1] of [[-15.7, -4.6], [4.6, 15.7]]) for (const y of [4.95, 4.35]) add(box(x1 - x0, y > 4.6 ? 0.14 : 0.2, 0.2), mats.jade, (x0 + x1) / 2, y, -0.15);
  for (const sx of [-1, 1]) for (const y of [4.95, 4.35]) add(box(0.2, y > 4.6 ? 0.14 : 0.2, 13.8), mats.jade, sx * 15.7, y, -7.0);

  // ── 屋身：柱、墙、额枋
  const zc = -2.3, colX = [-14, -9, -3.6, 3.6, 9, 14];
  for (const x of colX) add(new THREE.CylinderGeometry(0.46, 0.5, 7, 20), mats.pillar, x, 7.5, zc);
  for (const x of colX) add(new THREE.CylinderGeometry(0.62, 0.62, 0.35, 20), mats.stone, x, 4.18, zc); // 柱础
  for (const [x0, x1] of [[-14, -3.6], [3.6, 14]]) {
    add(box(x1 - x0, 5.9, 0.5), mats.plaster, (x0 + x1) / 2, 7.55, zc - 0.05);
    add(sbox(x1 - x0, 0.7, 0.62), mats.stone, (x0 + x1) / 2, 4.35, zc - 0.02);
  }
  add(box(31.6, 0.7, 0.6), mats.wood, 0, 10.95, -1.9); // 额枋
  add(box(31.6, 0.3, 0.72), mats.ebony, 0, 10.5, -1.85); // 门楣
  add(box(7.3, 0.3, 0.8), mats.ebony, 0, 4.12, zc); // 门槛

  // ── 斗拱：三层出跳，13 攒
  const dgX = [-14, -11.5, -9, -6.3, -3.6, -1.8, 0, 1.8, 3.6, 6.3, 9, 11.5, 14];
  [[0.9, 0.35, 0.9, 11.47], [1.9, 0.35, 1.6, 11.82], [3.0, 0.4, 2.3, 12.2]].forEach(([w, h, d, y], li) => {
    const m = new THREE.InstancedMesh(box(w, h, d), mats.wood, dgX.length);
    dgX.forEach((x, i) => { dummy.position.set(x, y, -1.9 + 0.05 * li + li * 0.45); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    m.castShadow = m.receiveShadow = true; root.add(m);
  });
  add(box(35.5, 0.28, 0.4), mats.wood, 0, 12.5, -1.1);

  // ── 屋顶（歇山）：下檐四坡（翘角）+ 上部两坡 + 山花
  const Ex = 19.5, Zf = 3.6, Zb = -14.2, Ix = 12.8, IzF = -0.8, IzB = -9.8, yE = 12.55, yB = 14.05, yR = 16.0;
  const outer: [number, number][] = [[-Ex, Zf], [Ex, Zf], [Ex, Zb], [-Ex, Zb]], inner: [[number, number], ...[number, number][]] = [[-Ix, IzF], [Ix, IzF], [Ix, IzB], [-Ix, IzB]];
  const skirt = new THREE.Mesh(roofSkirt(outer, inner, yE, yB, 1.15), mats.tile); skirt.castShadow = skirt.receiveShadow = true; root.add(skirt);
  root.add(new THREE.Mesh(eaveRibbon(outer, inner, yE, yB, 1.15), mats.gold));
  add(box(2 * Ex - 1.2, 0.18, Zf - Zb - 1), mats.dark, 0, yE - 0.22, (Zf + Zb) / 2); // 檐下仰板
  const zr = (IzF + IzB) / 2, run = IzF - zr, rise = yR - yB, slope = Math.atan2(rise, run), slen = Math.hypot(run, rise);
  for (const sgn of [1, -1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2 * Ix + 1.6, 0.22, slen + 0.35), mats.tileUp);
    m.position.set(0, (yB + yR) / 2 + 0.1, zr + (sgn * run) / 2); m.rotation.x = sgn * -slope; m.castShadow = m.receiveShadow = true; root.add(m);
  }
  // 山花（两侧竖直三角形，缩进在下檐之上）
  for (const sx of [-1, 1]) {
    const g = new THREE.BufferGeometry(), x = sx * (Ix + 0.05);
    g.setAttribute('position', new THREE.Float32BufferAttribute([x, yB - 0.1, IzB, x, yB - 0.1, IzF, x, yR, zr], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); g.setIndex(sx > 0 ? [0, 1, 2] : [0, 2, 1]); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mats.wood); m.castShadow = m.receiveShadow = true; root.add(m);
  }
  add(box(2 * Ix + 1.2, 0.5, 0.8), mats.tile, 0, yR + 0.2, zr); // 正脊
  for (const sx of [-1, 1]) { add(box(1.0, 1.7, 0.95), mats.dark, sx * (Ix + 0.1), yR + 0.7, zr); add(box(0.5, 0.9, 0.6), mats.dark, sx * (Ix - 0.2), yR + 1.55, zr); } // 鸱吻

  // ── 门扇：枢轴组（拖拽整体绕 y 旋转）→ 左右扇（心门打开时各绕外侧门轴内开）
  const doorPivot = new THREE.Group(); doorPivot.position.set(0, 0, zc + 0.1); root.add(doorPivot);
  const makeLeaf = (sgn: number) => {
    const hinge = new THREE.Group(); hinge.position.set(sgn * 3.05, 0, 0); doorPivot.add(hinge);
    const leaf = new THREE.Group(); leaf.position.set(-sgn * 1.52, 7.35, 0); hinge.add(leaf);
    add(box(3.0, 6.5, 0.28), mats.ebony, 0, 0, 0, leaf);
    add(box(0.22, 6.5, 0.34), mats.wood, -sgn * 1.4, 0, 0.02, leaf); add(box(0.22, 6.5, 0.34), mats.wood, sgn * 1.4, 0, 0.02, leaf);
    for (const y of [-3.0, 0.0, 3.0]) add(box(3.0, 0.22, 0.34), mats.wood, 0, y, 0.02, leaf);
    // 铺首：铜盘 + 铜环
    add(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 20).rotateX(Math.PI / 2), mats.copper, sgn * 1.0, 0.0, 0.2, leaf);
    add(new THREE.TorusGeometry(0.2, 0.035, 8, 20), mats.copper, sgn * 1.0, -0.25, 0.26, leaf);
    return { hinge, leaf };
  };
  const L = makeLeaf(-1), R = makeLeaf(1);
  const studs: [number, number][] = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (r !== 2 && r !== 3 || c < 3) studs.push([(c - 2.5) * 0.46, (r - 2.5) * 0.92 - 0.0]);
  for (const side of [L, R]) {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 6), mats.copper, studs.length);
    studs.forEach(([x, y], i) => { dummy.position.set(x * 0.9 + 0.1, y + 0.1, 0.19); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    m.castShadow = true; side.leaf.add(m);
  }

  // ── 门后：深色厅堂 + 更小的「天门」框（框中框）+ 暖奶白光面
  const hall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 6.6, 8).translate(0, 0, 0), mats.dark.clone()); (hall.material as THREE.MeshStandardMaterial).side = THREE.BackSide;
  hall.position.set(0, 7.3, zc - 4.2); root.add(hall);
  const inner2 = new THREE.Group(); inner2.position.set(0, 0, zc - 6.4); root.add(inner2);
  for (const sx of [-1, 1]) add(box(0.3, 3.8, 0.4), mats.ebony, sx * 1.35, 6.1, 0, inner2);
  add(box(3.0, 0.3, 0.4), mats.ebony, 0, 8.1, 0, inner2); add(sbox(3.0, 0.2, 0.4), mats.stone, 0, 4.25, 0, inner2);
  add(box(2.4, 3.7, 0.05), mats.inner, 0, 6.1, -0.45, inner2);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.4), mats.inner); glow.position.set(0, 7.3, zc - 8.1); root.add(glow);
  mats.inner.color.set('#E8DDC8').multiplyScalar(0.0); // 初始关闭：门缝黑；heartOpen 时升到 1

  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material === mats.inner) { o.castShadow = o.receiveShadow = false; } });
  return { root, doorPivot, leaves: { L, R }, mats, ground, zc };
}
