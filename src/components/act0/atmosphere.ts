import * as THREE from 'three';

// 天光、远山、云海体积、空气透视与最终显影。全部程序化，无外部 HDRI/贴图。
// 管线：sky(圆顶着色器) + 门楼 → sceneRT(HalfFloat+深度) → atmos(半分辨率射线步进，输出 L/T) → composite(全分辨率：空气透视、AgX、白点)。
export const SUN_DIR = new THREE.Vector3(-0.93, 0.19, -0.33).normalize(); // 画面左侧斜射并略逆光（相对门轴后方 −70°）、仰角 ≈11°（02 §2；04 的 −35° 与「略逆光」自相矛盾，取侧逆光以满足 06 的左右亮度比）
export const WIND = new THREE.Vector2(-1.2, 0.3); // m/s（03 §2.1）
const C = (h: string) => new THREE.Color(h);

/** 64³ 可平铺噪声：R 低频成团、G 中频卷边(billow)、B 高频侵蚀、A 中低频。CPU 一次生成。 */
export function makeNoise3D(N = 64) {
  const lat = (P: number, seed: number) => {
    let s = seed; const a = new Float32Array(P * P * P);
    for (let i = 0; i < a.length; i++) { s = (Math.imul(s, 1664525) + 1013904223 + i) >>> 0; a[i] = s / 4294967296; }
    return (x: number, y: number, z: number) => {
      const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
      const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), m = (n: number) => ((n % P) + P) % P;
      const g = (i: number, j: number, k: number) => a[(m(k) * P + m(j)) * P + m(i)];
      const l = (p: number, q: number, t: number) => p + (q - p) * t;
      return l(l(l(g(xi, yi, zi), g(xi + 1, yi, zi), u), l(g(xi, yi + 1, zi), g(xi + 1, yi + 1, zi), u), v), l(l(g(xi, yi, zi + 1), g(xi + 1, yi, zi + 1), u), l(g(xi, yi + 1, zi + 1), g(xi + 1, yi + 1, zi + 1), u), v), w);
    };
  };
  // 每个通道 = 若干个周期不同的格点噪声叠加；坐标 x∈[0,1) 乘以各自周期，保证整体可平铺
  const chan = (periods: number[], seed: number) => { const f = periods.map((P, i) => [P, lat(P, seed + i * 17)] as const); const wsum = f.reduce((s, _, i) => s + 0.55 ** i, 0);
    return (x: number, y: number, z: number) => f.reduce((s, [P, fn], i) => s + 0.55 ** i * fn(x * P, y * P, z * P), 0) / wsum; };
  const R = chan([4, 8, 16], 1), G = chan([3, 6, 12], 101), B = chan([4, 8, 16], 201), A = chan([4, 8], 301);
  const st = (v: number) => Math.max(0, Math.min(1, (v - 0.5) * 2.4 + 0.5)); // fbm 分布窄，拉开对比
  const data = new Uint8Array(N * N * N * 4);
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N, z = k / N, o = ((k * N + j) * N + i) * 4;
    data[o] = st(R(x, y, z)) * 255; data[o + 1] = st(G(x, y, z)) * 255; data[o + 2] = st(B(x, y, z)) * 255; data[o + 3] = st(A(x, y, z)) * 255;
  }
  const t = new THREE.Data3DTexture(data, N, N, N);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

const skyFn = /* glsl */ `
uniform vec3 uZen, uHorCool, uHorWarm, uSun, uMtn;
uniform sampler3D tNoise;
vec3 hazeCol(vec3 d){ float s = max(dot(d, uSun), 0.0); return mix(uHorCool, uHorWarm, smoothstep(0.25, 0.92, s)); }
float ridge(float az, float k){ // k: 山脊层 0..2；返回仰角(弧度)
  float n = texture(tNoise, vec3(az*0.9 + k*3.1, k*0.31, 0.25)).r, m = texture(tNoise, vec3(az*3.7 + k*1.3, 0.6, k*0.2)).a;
  return (0.004 + 0.011*k) + 0.030*(1.0-0.3*k)*pow(n, 2.2) + 0.006*m;
}
vec3 skyColor(vec3 d){
  float h = d.y, el = asin(clamp(h, -1., 1.));
  vec3 hor = hazeCol(d);
  vec3 c = h >= 0.0 ? mix(hor, uZen, pow(clamp(h*3.2, 0., 1.), 0.6)) : hor*0.97;
  float az = atan(d.x, -d.z) / 6.2831853;
  // 三层山影：越远越淡、越接近地平雾色（空气透视），只有轮廓
  for (int i = 0; i < 3; i++) {
    float k = float(2 - i);
    float e = ridge(az, k);
    float a = smoothstep(e + 0.0012, e - 0.0012, el) * (0.17 + 0.11*(1.0-k*0.5));
    vec3 mc = mix(hor, uMtn, 0.25 + 0.28*(2.0 - k));
    c = mix(c, mc, a * step(-0.02, h));
  }
  return c * (1.0 + 0.45*exp(-max(el, 0.)/0.02)); // 地平线辉光：空气透视越近地平越亮
}`;

export function createSky(noise: THREE.Data3DTexture) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { uZen: { value: C('#6F8CA0') }, uHorCool: { value: C('#9EA5A9') }, uHorWarm: { value: C('#D9C4A8') }, uSun: { value: SUN_DIR }, uMtn: { value: C('#55697B') }, tNoise: { value: noise } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z = gl_Position.w; }',
    fragmentShader: `varying vec3 vD; ${skyFn} void main(){ gl_FragColor = vec4(skyColor(normalize(vD)), 1.0); }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}

const common = /* glsl */ `
uniform mat4 invViewProj; uniform vec3 camPos; uniform vec3 uSun;
vec3 worldDir(vec2 uv, float z, out vec3 wp){ vec4 w = invViewProj*vec4(uv*2.-1., z, 1.); wp = w.xyz/w.w; return normalize(wp - camPos); }`;

const atmosFrag = /* glsl */ `
precision highp float; precision highp sampler3D;
${common}
uniform sampler2D tDepth; uniform sampler3D tNoise; uniform sampler2D tFlow;
uniform vec3 uSunCol, uAmbTop, uAmbBot, uHorCool, uHorWarm;
uniform float time, swirl, beam, clearK, sigma, hazeK, uScale;
uniform vec2 wind, flowCenter; uniform float flowSize;
uniform int steps;
varying vec2 vUv;
float sdBox2(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
float density(vec3 p, bool detail, float lod){
  vec2 c = p.xz; float r = length(c), a = swirl * exp(-r * 0.012);
  c = vec2(cos(a)*c.x - sin(a)*c.y, sin(a)*c.x + cos(a)*c.y);
  vec2 d = (texture2D(tFlow, (p.xz - flowCenter)/flowSize + 0.5).rg*2. - 1.) * 8.;
  c -= d + wind;
  float cover = texture(tNoise, vec3(c*0.0034, 0.1)).r, mid = texture(tNoise, vec3(c*0.012, 0.55)).a;
  float top = -6. + 28.*(cover - 0.42) + 10.*(mid - 0.5);
  top = min(top, mix(top, -2., smoothstep(28., 0., sdBox2(p.xz - vec2(0., 70.), vec2(40., 55.))))); // 机位上空留净
  float sb = sdBox2(p.xz - vec2(0., -3.5), vec2(23., 12.)); // 云台范围内云顶压低，露出石面
  // 云台范围内不起云；台沿外一圈云顶抬到石面之上，云海「漫」到台边与台前（sb 为到云台矩形的有向距离）
  float bank = mix(top, 2.2 + 4.*(mid - 0.5), smoothstep(26., 6., sb));
  top = mix(-3.5, bank, smoothstep(-1., 4., sb));
  float h = top - p.y;
  float prof = smoothstep(0., 8., h) * smoothstep(-38., -16., p.y);
  if (prof <= 0.) return 0.;
  float bill = mix(texture(tNoise, vec3(c*0.028, p.y*0.028 + time*0.0021)).g, 0.5, lod);
  float dd = prof*1.35 - (1. - bill)*1.2 + 0.12;
  if (detail && lod < 0.5) dd -= (1. - texture(tNoise, vec3(c*0.1, p.y*0.1 + time*0.008)).b) * 0.5;
  // 下潜深处：机位走廊（门前中轴）的云退开，仰视时看得见门楼（03 §2.5「云退到画面边缘」）
  return smoothstep(0.08, 0.55, dd) * mix(1., smoothstep(0., 16., sdBox2(p.xz - vec2(0., 58.), vec2(16., 44.))), clearK);
}
float hgN(float c, float g){ float g2 = g*g; return (1.-g2) / pow(1. + g2 - 2.*g*c, 1.5); }
void main(){
  vec3 wp; float depth = texture2D(tDepth, vUv).x;
  vec3 rd = worldDir(vUv, 1.0, wp);                                  // 远平面上的点，仅取方向
  float dist = 1.0e5;
  if (depth < 0.99999) { vec3 hit; worldDir(vUv, depth*2.-1., hit); dist = length(hit - camPos); }
  float ymin = -38., ymax = 14.;
  float ta = (ymin - camPos.y)/rd.y, tb = (ymax - camPos.y)/rd.y;
  float t0 = 0., t1 = 2600.;
  if (abs(rd.y) > 1e-4) { t0 = max(0., min(ta, tb)); t1 = max(ta, tb); } else if (camPos.y < ymin || camPos.y > ymax) t1 = 0.;
  t1 = min(t1, min(dist, 2600.));
  vec3 L = vec3(0.); float T = 1.;
  if (t1 > t0) {
    float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)))*43758.5453);
    float t = t0 + max(2.0, t0*0.09)*jit;
    float cosS = dot(rd, uSun);
    float phase = 0.55*hgN(cosS, 0.62) + 0.35*hgN(cosS, -0.18) + 0.25;
    float prevD = 0.;
    for (int i = 0; i < 100; i++) {
      if (i >= steps || t > t1 || T < 0.015) break;
      float dl = max(2.0, t*0.09) * (prevD > 0.003 && t < 320. ? 0.6 : 1.0);
      vec3 p = camPos + rd*t;
      float lod = smoothstep(100., 420., t); float dn = density(p, true, lod); prevD = dn;
      // 门缝光锥：门洞 (0,7.3,-2.5) 向 +z 逸出，体积光强度 ≤ 0.4（02 §2）
      if (beam > 0.001) {
        vec3 b = p - vec3(0., 7.3, -2.5);
        if (b.z > 0.) { float rad = length(vec2(b.x*0.8, b.y*0.55)); float cone = smoothstep(3.6 + b.z*0.5, 0.0, rad) * exp(-b.z*0.045);
          L += T * vec3(1.0, 0.82, 0.58) * cone * 0.05 * beam * dl; }
      }
      if (dn > 0.003) {
        float s = dn*sigma*dl;
        float od = 0.; vec3 q = p; float sl = 5.;
        for (int j = 0; j < 4; j++) { q += uSun*sl; od += density(q, false, lod)*sl; sl *= 1.9; }
        float odU = density(p + vec3(0.,5.,0.), false, lod)*5. + density(p + vec3(0.,14.,0.), false, lod)*9.;
        float sunT = exp(-od*sigma*1.3) + 0.08*exp(-od*sigma*0.15);
        float aoU = exp(-odU*sigma*0.8);
        vec3 amb = mix(uAmbBot, uAmbTop, aoU) * (0.45 + 0.55*smoothstep(-30., 2., p.y));
        vec3 lit = uSunCol*sunT*phase*0.5 + amb;
        float haze = 1. - exp(-hazeK*t);
        lit = mix(lit, mix(uHorCool, uHorWarm, smoothstep(0.25, 0.92, cosS)), haze*0.9);
        float a = 1. - exp(-s);
        L += T*a*lit; T *= 1. - a;
      }
      t += dl;
    }
  }
  // 远处云海：步进没走到的部分（天穹射线贴近地平线向下）按雾色补满，避免地平线下出现一条空带
  if (depth >= 0.99999) { float w = smoothstep(0.014, -0.004, rd.y) * T; L += w * mix(uHorCool, uHorWarm, smoothstep(0.25, 0.92, dot(rd, uSun))) * 1.3; T *= 1. - w; }
  gl_FragColor = vec4(L, T);
}`;

const compositeFrag = /* glsl */ `
precision highp float;
${common}
uniform sampler2D tScene, tDepth, tAtmos; uniform vec3 uHorCool, uHorWarm, uWhite; uniform float hazeK, uFade; uniform vec2 uTexel;
varying vec2 vUv;
void main(){
  vec3 wp, hit; float depth = texture2D(tDepth, vUv).x;
  vec3 col = texture2D(tScene, vUv).rgb;
  if (depth < 0.99999) {
    vec3 rd = worldDir(vUv, depth*2.-1., hit); float dist = length(hit - camPos);
    float tf = exp(-hazeK*dist); vec3 fc = mix(uHorCool, uHorWarm, smoothstep(0.25, 0.92, dot(rd, uSun)));
    col = col*tf + fc*(1.-tf);
  }
  vec2 px = uTexel * 0.8; // 半分辨率云通道的 5 点平滑，去掉步进抖动留下的网点
  vec4 at = 0.25*texture2D(tAtmos, vUv); for (int i = 0; i < 8; i++) { float a = 0.7853982*float(i); at += 0.09375*texture2D(tAtmos, vUv + vec2(cos(a), sin(a))*px*(i % 2 == 0 ? 1.0 : 1.9)); }
  gl_FragColor = vec4(col*at.a + at.rgb, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  { // 目标对标（docs 10）：暗角收视线 + 加深中暗部 + 暗部偏青/亮部偏暖的互补分级；穿门时随 uFade 退场
    vec3 g = gl_FragColor.rgb; float l = dot(g, vec3(0.2126, 0.7152, 0.0722)); vec2 q = (vUv - 0.5) * vec2(1.0, 0.8);
    g = mix(g, g*g, 0.3);
    g *= mix(vec3(0.90, 1.0, 1.04), vec3(1.0), smoothstep(0.15, 0.75, l));
    g *= 1.0 - 0.38*smoothstep(0.18, 0.62, length(q));
    gl_FragColor.rgb = mix(g, gl_FragColor.rgb, uFade);
  }
  gl_FragColor.rgb = mix(gl_FragColor.rgb * uWhite, uWhite, uFade);   // 白点：最亮不超过 #EDE7D1；穿门末帧收敛到 #EFE6D2
}`;

export interface Atmosphere {
  noise: THREE.Data3DTexture; sky: THREE.Mesh;
  flow: ReturnType<typeof createFlow>;
  uniforms: Record<string, THREE.IUniform>; cUniforms: Record<string, THREE.IUniform>;
  setSize(w: number, h: number): void;
  render(renderer: THREE.WebGLRenderer, scene: THREE.WebGLRenderTarget, camera: THREE.PerspectiveCamera, t: number): void;
  dispose(): void;
}

/** 云面流场：CPU 上的速度/位移网格，位移编码进 RGBA8 供着色器扭曲云噪声坐标（04 §1）。 */
export function createFlow(N: number, size: number) {
  const vx = new Float32Array(N * N), vz = new Float32Array(N * N), dx = new Float32Array(N * N), dz = new Float32Array(N * N);
  const data = new Uint8Array(N * N * 4), tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.needsUpdate = true;
  const center = new THREE.Vector2(0, 30), cell = size / N;
  const enc = (v: number) => Math.max(0, Math.min(255, (v / 8 * 0.5 + 0.5) * 255));
  for (let i = 0; i < N * N; i++) { data[i * 4] = data[i * 4 + 1] = 128; data[i * 4 + 3] = 255; }
  return {
    tex, center, size, N, dx, dz,
    /** 高斯 splat：世界坐标 (x,z)、半径 radius(m)、速度方向与强度 */
    splat(x: number, z: number, radius: number, dirx: number, dirz: number, gain: number) {
      const cx = (x - center.x) / cell + N / 2, cz = (z - center.y) / cell + N / 2, rc = radius / cell, r2 = rc * rc;
      const i0 = Math.max(0, Math.floor(cx - rc * 2)), i1 = Math.min(N - 1, Math.ceil(cx + rc * 2)), j0 = Math.max(0, Math.floor(cz - rc * 2)), j1 = Math.min(N - 1, Math.ceil(cz + rc * 2));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const w = Math.exp(-((i - cx) ** 2 + (j - cz) ** 2) / (2 * r2 * 0.35)) * gain; vx[j * N + i] += dirx * w; vz[j * N + i] += dirz * w; }
    },
    step(dt: number) {
      const kv = 0.5 ** (dt / 0.25), kd = 0.5 ** (dt / 0.22); let maxd = 0;
      for (let i = 0; i < N * N; i++) {
        vx[i] *= kv; vz[i] *= kv; dx[i] = Math.max(-8, Math.min(8, (dx[i] + vx[i] * dt) * kd)); dz[i] = Math.max(-8, Math.min(8, (dz[i] + vz[i] * dt) * kd));
        data[i * 4] = enc(dx[i]); data[i * 4 + 1] = enc(dz[i]); maxd = Math.max(maxd, Math.abs(dx[i]), Math.abs(dz[i]));
      }
      tex.needsUpdate = true; return maxd;
    },
  };
}

export function createAtmosphere(quality: 'high' | 'lite', renderer: THREE.WebGLRenderer): Atmosphere {
  const noise = makeNoise3D(64);
  const flow = createFlow(quality === 'high' ? 128 : 64, 200);
  const sky = createSky(noise);
  const rtAtmos = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const uniforms: Record<string, THREE.IUniform> = {
    tDepth: { value: null }, tNoise: { value: noise }, tFlow: { value: flow.tex },
    invViewProj: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() }, uSun: { value: SUN_DIR },
    uSunCol: { value: C('#FFE6C8').multiplyScalar(1.15) }, uAmbTop: { value: C('#8E9DA6') }, uAmbBot: { value: C('#2C3F52') },
    uHorCool: { value: C('#9EA5A9') }, uHorWarm: { value: C('#D9C4A8') },
    time: { value: 0 }, swirl: { value: 0 }, beam: { value: 0 }, clearK: { value: 0 }, sigma: { value: 0.11 }, hazeK: { value: 0.0009 }, uScale: { value: 1 },
    wind: { value: new THREE.Vector2() }, flowCenter: { value: flow.center }, flowSize: { value: flow.size },
    steps: { value: quality === 'high' ? 90 : 44 },
  };
  const atmosMat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: atmosFrag, uniforms, depthTest: false, depthWrite: false });
  const cUniforms: Record<string, THREE.IUniform> = {
    tScene: { value: null }, tDepth: { value: null }, tAtmos: { value: rtAtmos.texture },
    invViewProj: uniforms.invViewProj, camPos: uniforms.camPos, uSun: { value: SUN_DIR },
    uHorCool: uniforms.uHorCool, uHorWarm: uniforms.uHorWarm, hazeK: uniforms.hazeK,
    uWhite: { value: new THREE.Vector3(237 / 255, 231 / 255, 209 / 255) }, uFade: { value: 0 }, uTexel: { value: new THREE.Vector2(1, 1) },
  };
  const compMat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: compositeFrag, uniforms: cUniforms, depthTest: false, depthWrite: false });
  const m = new THREE.Matrix4();
  const half = quality === 'high' ? 0.5 : 0.33;
  return {
    noise, sky, flow, uniforms, cUniforms,
    setSize(w, h) { const aw = Math.max(2, Math.round(w * half)), ah = Math.max(2, Math.round(h * half)); rtAtmos.setSize(aw, ah); cUniforms.uTexel.value.set(1 / aw, 1 / ah); },
    render(r, sceneRT, camera, t) {
      m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); uniforms.invViewProj.value.copy(m).invert();
      uniforms.camPos.value.copy(camera.position); uniforms.time.value = t; uniforms.tDepth.value = sceneRT.depthTexture;
      cUniforms.tScene.value = sceneRT.texture; cUniforms.tDepth.value = sceneRT.depthTexture;
      quad.material = atmosMat; r.setRenderTarget(rtAtmos); r.render(scene, cam);
      quad.material = compMat; r.setRenderTarget(null); r.render(scene, cam);
    },
    dispose() { noise.dispose(); flow.tex.dispose(); rtAtmos.dispose(); atmosMat.dispose(); compMat.dispose(); (sky.material as THREE.Material).dispose(); sky.geometry.dispose(); quad.geometry.dispose(); },
  };
}
