// GLSL for the reel.
//
// The scene pass never writes colour. It writes four *amounts*:
//   r = 墨/月  ink on paper, moonlight on ink (line, mountain, cloud, type)
//   g = 金     light (glints, the river, rays)            → ≤ 5 % of the frame
//   b = 雾     atmosphere / mist
//   a = 印     the vermilion seal                           → ≤ 2 % of the frame
// The map pass turns amounts into palette colours for the ink world (dark) and
// the paper world (light) and wipes between them — 阴阳 as a transition device.

import { PALETTE, hexToRgb01 } from './palette.js';

const vec3 = (hex) => `vec3(${hexToRgb01(hex).map((v) => v.toFixed(4)).join(', ')})`;

const COMMON = /* glsl */ `
#define PI 3.14159265359
#define TAU 6.28318530718

float hash11(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453123); }
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// 2-D simplex noise (Ashima Arts / Stefan Gustavson, MIT).
vec3 permute3(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute3(permute3(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

const mat2 OCT = mat2(1.6, 1.2, -1.2, 1.6);
float fbm(vec2 p, int oct) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 7; i++) {
    if (i >= oct) break;
    s += a * snoise(p);
    p = OCT * p;
    a *= 0.5;
  }
  return s;
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`;

export const SCENE_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 oCol;

uniform vec2 uRes;
uniform float uTime;
uniform sampler2D uOverlay; // r: type (moon/ink)  g: gold  b: seal
uniform sampler2D uGlyph;   // r: glyph mask for the montage

uniform float uWRidge;
uniform float uWFlow;
uniform float uWCloud;
uniform float uWGlyph;
uniform float uWCircle;

${COMMON}

float PX; // one pixel in scene units

// Pixel distance to the zero set of g — works for any smooth implicit curve.
float distPx(float g) { return abs(g) / max(length(vec2(dFdx(g), dFdy(g))), 1e-6); }
float band(float dpx, float halfW) { return 1.0 - smoothstep(halfW - 0.75, halfW + 0.75, dpx); }

/* ───────────────────────── I/II  弦 → 山  strings become ridges ───────────────────────── */

uniform float uLineY[5];
uniform float uLineAmp[5];
uniform float uLinePh[5];
uniform float uLineA[5];
uniform float uLineHot[5];
uniform float uPluckX[5];
uniform vec2 uLineX;      // string extents (screen x)
uniform float uHeadX;     // draw-on head of the first line
uniform float uMorph;
uniform float uFill;
uniform float uCamZ;
uniform vec2 uCamC;       // vanishing point
uniform float uMist;
uniform float uMistT;
uniform float uLineW;
uniform vec4 uRiver[24];  // projected x, y, half width (px), depth
uniform float uRiverS[24];
uniform float uRiverDraw;
uniform float uRiverA;
uniform float uRiverT;

const float LZ[5] = float[5](6.0, 4.4, 3.2, 2.3, 1.6);

float peak(float x, float c, float w, float h, float skew) {
  float d = (x - c) / w;
  d *= d > 0.0 ? (1.0 + skew) : (1.0 - skew);
  return h * exp(-pow(abs(d), 1.7));
}

// Mountain profiles. The main peak sits on the left third, never centre.
float ridge(int i, float x) {
  float fi = float(i);
  float n = fbm(vec2(x * (2.4 + fi * 0.7), fi * 7.13 + 1.7), 5);
  float rough = 1.0 - abs(snoise(vec2(x * (9.0 + fi * 2.0), fi * 3.3)));
  float h = 0.0;
  if (i == 0) h = 0.022 + peak(x, 0.30, 0.34, 0.075, 0.25) + peak(x, -0.58, 0.28, 0.05, -0.3) + peak(x, 0.82, 0.2, 0.045, 0.1) + 0.016 * n;
  else if (i == 1) h = 0.018 + peak(x, -0.12, 0.17, 0.12, 0.35) + peak(x, 0.56, 0.21, 0.09, -0.25) + 0.02 * n + 0.003 * rough;
  else if (i == 2) h = 0.012 + peak(x, -0.39, 0.15, 0.27, -0.15) + peak(x, -0.17, 0.10, 0.12, 0.3) + peak(x, 0.33, 0.16, 0.07, 0.0) + 0.024 * n + 0.004 * rough;
  else if (i == 3) h = 0.010 + peak(x, 0.50, 0.17, 0.19, -0.3) + peak(x, 0.06, 0.12, 0.05, 0.2) + peak(x, 0.80, 0.12, 0.10, 0.0) + 0.026 * n + 0.005 * rough;
  else h = 0.006 + peak(x, -0.78, 0.30, 0.17, 0.45) + peak(x, 0.92, 0.22, 0.13, -0.2) + 0.028 * n + 0.006 * rough;
  return h;
}

float vib(int i, float x) {
  float u = clamp((x - uLineX.x) / max(uLineX.y - uLineX.x, 1e-4), 0.0, 1.0);
  float ph = uLinePh[i];
  float pk = clamp((uPluckX[i] - uLineX.x) / max(uLineX.y - uLineX.x, 1e-4), 0.05, 0.95);
  // Mode weights follow the pluck point, like a real string.
  float w1 = sin(PI * pk), w2 = 0.5 * sin(2.0 * PI * pk), w3 = 0.25 * sin(3.0 * PI * pk);
  return uLineAmp[i] * (w1 * sin(PI * u) * cos(ph) + w2 * sin(2.0 * PI * u) * cos(2.01 * ph + 0.7) + w3 * sin(3.0 * PI * u) * cos(3.03 * ph + 1.9));
}

float riverMask(vec2 p, out float depth, out float along) {
  float best = 1e9; depth = 99.0; along = 0.0;
  float bestW = 1.0;
  for (int k = 0; k < 23; k++) {
    vec2 a = uRiver[k].xy, b = uRiver[k + 1].xy;
    vec2 ab = b - a;
    float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
    float d = length(p - a - ab * t);
    if (d < best) {
      best = d;
      depth = mix(uRiver[k].w, uRiver[k + 1].w, t);
      along = mix(uRiverS[k], uRiverS[k + 1], t);
      bestW = mix(uRiver[k].z, uRiver[k + 1].z, t);
    }
  }
  float dpx = best / PX;
  float on = step(along, uRiverDraw);
  float core = band(dpx, bestW) * on;
  float glow = exp(-dpx / (bestW * 5.0 + 2.0)) * on * 0.35;
  // the head of the river is brightest — light travelling into depth
  float head = exp(-abs(along - uRiverDraw) * 30.0) * on;
  // flowing sparkle along the river
  float spark = 0.65 + 0.35 * sin(along * 140.0 - uRiverT * 9.0);
  return (core * spark + glow + head * core * 0.8) * uRiverA;
}

vec4 sceneRidge(vec2 p) {
  float R = 0.0, G = 0.0, B = 0.0;
  float rDepth, rAlong;
  float river = uRiverA > 0.001 ? riverMask(p, rDepth, rAlong) : 0.0;
  bool riverDone = true;

  for (int i = 0; i < 5; i++) {
    float zr = LZ[i] - uCamZ;
    if (zr < 0.04) continue;
    float scale = LZ[i] / zr;
    vec2 q = (p - uCamC) / scale + uCamC;

    if (!riverDone && LZ[i] < rDepth) { // composite the river behind nearer layers
      G = max(G, river); R = max(R, river * 0.25);
      riverDone = true;
    }

    float stringY = uLineY[i] + vib(i, p.x);
    float ridgeY = uLineY[i] + ridge(i, q.x);
    float c = mix(stringY, ridgeY, uMorph);
    float g = q.y - c;                  // layer-space signed height above curve
    float sPx = -g * scale / PX;        // pixels below the curve (screen)

    // fade layers that fly past the camera
    float near = smoothstep(0.04, 0.35, zr);
    float ends = smoothstep(uLineX.x - 0.002, uLineX.x + 0.02, p.x) * smoothstep(uLineX.y + 0.002, uLineX.y - 0.02, p.x);
    float lineVis = uLineA[i] * near * mix(ends, 1.0, uMorph);
    if (i == 2) lineVis *= step(p.x, uHeadX);

    // ink body: 近山浓墨实、远山淡墨虚 — near layers dense, far layers pale
    float fi = float(i) / 4.0;
    float H = mix(0.05, 0.11, fi);
    float s = max(-g, 0.0);
    float tex = 0.84 + 0.16 * snoise(vec2(q.x * 24.0, q.y * 4.0 + float(i) * 3.1));
    tex *= 0.92 + 0.08 * snoise(q * vec2(150.0, 30.0));
    float cun = smoothstep(0.35, 0.95, snoise(vec2(q.x * 70.0, q.y * 3.0 + float(i)))) * 0.14 * smoothstep(0.0, 0.03, s);
    float inkTop = mix(0.34, 0.86, fi);
    float dens = inkTop * exp(-s / H) * tex + cun * exp(-s / (H * 1.6)) * inkTop;

    float mistN = fbm(vec2(q.x * 1.4 - uMistT * 0.13 + float(i) * 3.0, q.y * 6.5), 4) * 0.5 + 0.5;
    float mistBand = exp(-pow((s - H * 1.15) / (H * 0.9), 2.0));
    float mist = smoothstep(0.38, 0.78, mistN) * mistBand * uMist;
    dens *= 1.0 - 0.92 * mist;
    dens *= mix(1.0, smoothstep(-0.46, -0.16, p.y), uFill * (1.0 - smoothstep(0.6, 1.2, uCamZ)));

    float body = smoothstep(-0.8, 0.8, sPx) * uFill * near;
    R = mix(R, dens, body);
    G *= 1.0 - body;
    B = mix(B, mist * 0.8, body);

    // the line itself — string, then ridge outline (勾)
    float press = 0.75 + 0.45 * snoise(vec2(q.x * 3.0, float(i) * 5.0));
    float lw = uLineW * mix(1.0, press, uMorph) * mix(1.0, clamp(scale, 1.0, 3.0), 0.5);
    float line = band(distPx(g), lw) * lineVis;
    R = mix(R, mix(1.0, 0.92, uMorph), line);
    float hot = uLineHot[i] * exp(-abs(p.x - uPluckX[i]) * 9.0) * line;
    G = max(G, hot);
  }
  G = max(G, river); R = max(R, river * 0.2);

  // the pen head that draws the very first line
  if (uHeadX > -2.0 && uHeadX < 2.0) {
    vec2 hp = vec2(uHeadX, uLineY[2]);
    float hd = length(p - hp);
    G = max(G, exp(-hd / 0.006) * 1.2);
    R = max(R, exp(-hd / 0.0025));
  }
  return vec4(R, G, B, 0.0);
}

/* ───────────────────────── III  水 · 风 · 烟  a field of lines ───────────────────────── */

uniform float uFlowT;
uniform float uFlowZoom;
uniform float uFlowRoll;
uniform vec2 uFlowOff;
uniform float uVortex;
uniform vec4 uVort;
uniform vec4 uRipple;   // cx, cy, tau, amp
uniform float uSmoke;
uniform float uFlowA;
uniform float uFlowDens;
uniform float uFlowBand;
uniform vec3 uDrop;     // x, y, alpha

vec2 swirl(vec2 q, vec2 c, float k, float r0) {
  vec2 d = q - c;
  float r = length(d);
  return c + rot(k * exp(-(r * r) / (r0 * r0))) * d;
}

float flowField(vec2 q, float t, float m, out float along) {
  float meander = 0.085 * sin(2.1 * q.x + 0.4);
  float nW = 0.034 * snoise(vec2(q.x * 1.5 - t * 0.8, q.y * 1.8)) + 0.011 * snoise(vec2(q.x * 4.0 - t * 1.7, q.y * 5.0));
  float phiW = q.y + meander + nW;
  float rise = clamp(q.y + 0.55, 0.0, 1.4);
  float nS = (0.02 + 0.07 * rise) * snoise(vec2(q.x * 2.3, q.y * 1.6 - t * 1.3)) + 0.012 * snoise(vec2(q.x * 6.0, q.y * 4.0 - t * 2.6));
  float phiS = q.x + nS + 0.045 * sin(q.y * 3.2 - t * 1.6) * rise;
  along = mix(q.x, q.y, m);
  return mix(phiW, phiS, m) / max(length(vec2(1.0 - m, m)), 0.3);
}

vec4 sceneFlow(vec2 p) {
  vec2 q = rot(uFlowRoll) * p / uFlowZoom + uFlowOff;
  q = swirl(q, uVort.xy, uVortex, 0.24);
  q = swirl(q, uVort.zw, -uVortex * 0.85, 0.2);
  float along;
  float phi = flowField(q, uFlowT, uSmoke, along);

  vec2 rp = q - uRipple.xy;
  float r = length(rp);
  float tau = uRipple.z;
  float front = tau * 0.62;
  phi += uRipple.w * sin(r * 62.0 - tau * 22.0) * exp(-r * 2.6) * smoothstep(front + 0.015, front - 0.1, r) * exp(-tau * 1.1);

  float f = phi / uFlowDens;
  float id = floor(f + 0.5);
  float dpx = abs(f - id) / max(length(vec2(dFdx(f), dFdy(f))), 1e-5);
  float rnd = hash11(id * 1.37 + 3.1);
  float w = mix(0.35, 1.15, rnd * rnd);
  float line = band(dpx, w);

  float speed = mix(0.5, 1.7, hash11(id * 7.1));
  float ph = fract(along * mix(1.1, 2.7, hash11(id * 3.3)) - uFlowT * speed * 0.55 + rnd);
  float streak = smoothstep(0.0, 0.75, ph) * smoothstep(1.0, 0.9, ph);
  float lum = 0.18 + 0.82 * streak;

  float bandMask = 1.0 - smoothstep(uFlowBand, uFlowBand + 0.04, abs(q.y + 0.085 * sin(2.1 * q.x + 0.4)) * (1.0 - uSmoke));
  // smoke thins out and dissipates as it rises
  float dissip = mix(1.0, smoothstep(0.62, -0.2, p.y), uSmoke);
  float R = line * lum * bandMask * dissip * uFlowA;
  float glint = step(0.93, rnd) * line * pow(streak, 6.0) * bandMask * dissip * uFlowA;
  float B = 0.25 * bandMask * uFlowA;

  // a falling drop of light, just before the ripple
  if (uDrop.z > 0.0) {
    vec2 dp = p - uDrop.xy;
    float tail = exp(-max(dp.y, 0.0) / 0.05) * step(-0.004, dp.y);
    float drop = exp(-length(dp * vec2(1.0, 0.35)) / 0.004) + exp(-abs(dp.x) / 0.0018) * tail * 0.6;
    R = max(R, drop * uDrop.z);
  }
  return vec4(R, glint * 1.4, B, 0.0);
}

/* ───────────────────────── IV  云 · 光  through the clouds ───────────────────────── */

uniform float uCloudZ;
uniform float uCloudT;
uniform vec3 uMoon;
uniform float uMoonA;
uniform float uPart;
uniform float uCloudA;

vec4 sceneCloud(vec2 p) {
  vec2 mp = p - uMoon.xy;
  float md = length(mp);
  float disc = smoothstep(uMoon.z + 1.5 * PX, uMoon.z - 1.5 * PX, md);
  float halo = exp(-md / (uMoon.z * 2.6)) * 0.5 + exp(-md / (uMoon.z * 0.8)) * 0.35;
  float R = (disc * 0.98 + halo * 0.22) * uMoonA;
  float G = halo * 0.30 * uMoonA * (1.0 - disc);
  float B = 0.35 + 0.35 * smoothstep(-0.6, 0.5, p.y) + halo * 0.4;

  vec2 toMoon = normalize(uMoon.xy - p + 1e-4);
  float fl = floor(uCloudZ), fr = fract(uCloudZ);
  for (int k = 5; k >= 0; k--) {
    float zrel = float(k) + 1.0 - fr;
    float seed = fl + float(k);
    vec2 off = vec2(hash11(seed) * 9.0, hash11(seed + 0.37) * 9.0);
    vec2 q = p * zrel * 0.62 + off + vec2(uCloudT * 0.05, 0.0);
    float d = fbm(q * 1.25, 5) * 0.5 + 0.5;
    float dl = fbm((q + toMoon * 0.07) * 1.25, 3) * 0.5 + 0.5;
    float cover = mix(0.53, 0.6, hash11(seed + 0.71));
    float dens = smoothstep(cover, cover + 0.32, d) * 0.85;
    float gap = 1.0 - uPart * (1.0 - smoothstep(0.08, 0.42 + zrel * 0.03, abs(p.x - uMoon.x)));
    dens *= gap;
    float fade = smoothstep(6.0, 4.6, zrel) * smoothstep(0.06, 0.6, zrel);
    float a = dens * fade * uCloudA;
    float lit = clamp(0.45 + (d - dl) * 7.0, 0.0, 1.0);
    float rim = exp(-md / 0.35) * (1.0 - dens) * 0.6;
    float shade = mix(0.1, 0.5, lit) + rim * 0.45;
    R = mix(R, shade, a);
    G = mix(G, G * 0.4 + rim * 0.18 * lit, a);
    B = mix(B, 0.55 - 0.25 * lit, a);
  }
  return vec4(R, G, B, 0.0);
}

/* ───────────────────────── V  势  five characters, five textures ───────────────────────── */

uniform float uGlyphMode;
uniform float uGlyphT;
uniform float uGlyphA;

float isoLines(float phi, float dens, out float id) {
  float f = phi / dens;
  id = floor(f + 0.5);
  float dpx = abs(f - id) / max(length(vec2(dFdx(f), dFdy(f))), 1e-5);
  return band(dpx, mix(0.5, 1.3, hash11(id * 1.37)));
}

vec4 sceneGlyph(vec2 p) {
  float mask = texture(uGlyph, gl_FragCoord.xy / uRes).r;
  int mode = int(uGlyphMode + 0.5);
  float t = uGlyphT;
  float R = 0.0, G = 0.0, B = 0.18;
  float id;
  if (mode == 0) {            // 云 cloud
    float d = fbm(p * 3.2 + vec2(t * 0.9, t * 0.2), 5) * 0.5 + 0.5;
    R = smoothstep(0.35, 0.8, d) * 0.85 + 0.12;
  } else if (mode == 1) {     // 水 water
    float al;
    float phi = flowField(p * 1.2, t * 2.0 + 3.0, 0.0, al);
    float l = isoLines(phi, 0.0105, id);
    float ph = fract(al * 1.8 - t * 1.6 + hash11(id));
    R = l * (0.25 + 0.75 * smoothstep(0.0, 0.8, ph) * smoothstep(1.0, 0.9, ph));
  } else if (mode == 2) {     // 烟 smoke
    float al;
    float phi = flowField(p * 1.1 + vec2(0.0, -0.2), t * 2.2 + 5.0, 1.0, al);
    float l = isoLines(phi, 0.011, id);
    R = l * (0.35 + 0.65 * smoothstep(0.5, -0.4, p.y));
  } else if (mode == 3) {     // 风 wind
    vec2 c = p;
    float r = length(c);
    float a = atan(c.y, c.x);
    float phi = a / TAU + 0.18 / (r + 0.08) - t * 0.9 + 0.03 * snoise(p * 4.0);
    float l = isoLines(phi, 0.022, id);
    R = l * (0.3 + 0.6 * smoothstep(0.6, 0.12, r)) * smoothstep(0.02, 0.1, r);
  } else {                    // 光 light
    float a = atan(p.y, p.x);
    float r = length(p);
    float rays = pow(0.5 + 0.5 * sin(a * 46.0 + snoise(vec2(a * 3.0, t)) * 2.5), 6.0);
    G = rays * exp(-r * 1.8) * 0.9 + exp(-r / 0.06) * 0.4;
    R = exp(-r / 0.03) * 0.8 + rays * exp(-r * 3.0) * 0.3;
  }
  return vec4(R * mix(0.07, 1.0, mask), G * mix(0.08, 1.0, mask), B, 0.0) * uGlyphA;
}

/* ───────────────────────── VI  圆 · 印  one stroke closes the breath ───────────────────────── */

uniform vec4 uRing;        // cx, cy, R, half width
uniform float uRingDraw;
uniform float uRingA0;
uniform float uRingGlint;
uniform float uRingA;
uniform float uRingT;
uniform float uHills;

float ringWidth(float s) {
  float press = 1.0 + 0.55 * exp(-s * 14.0);
  float lift = 1.0 - 0.72 * smoothstep(0.55, 1.0, s);
  return uRing.w * press * lift;
}

vec4 sceneCircle(vec2 p) {
  vec2 c = uRing.xy;
  vec2 d = p - c;
  float r = length(d);
  float th = atan(d.y, d.x);
  float s = fract((uRingA0 - th) / TAU);
  float L = s * TAU * uRing.z;
  float wob = 0.0035 * snoise(vec2(s * 5.0, 1.3));
  float w = ringWidth(s);
  float dr = abs(r - uRing.z - wob) + 0.12 * w * snoise(vec2(L * 60.0, 2.0));
  float body = (1.0 - smoothstep(w - PX, w + PX, dr)) * step(s, uRingDraw);

  // caps
  float aH = uRingA0 - uRingDraw * TAU;
  float wH = ringWidth(uRingDraw);
  vec2 headP = c + (uRing.z + 0.0035 * snoise(vec2(uRingDraw * 5.0, 1.3))) * vec2(cos(aH), sin(aH));
  float capH = (1.0 - smoothstep(wH - PX, wH + PX, length(p - headP))) * step(0.001, uRingDraw);
  vec2 startP = c + (uRing.z + 0.0035 * snoise(vec2(0.0, 1.3))) * vec2(cos(uRingA0), sin(uRingA0));
  float w0 = ringWidth(0.0);
  float capS = (1.0 - smoothstep(w0 - PX, w0 + PX, length(p - startP))) * step(0.001, uRingDraw);

  // 飞白 dry brush: bristle streaks, drier toward the tail
  float across = (r - uRing.z) / max(w, 1e-4);
  float n = snoise(vec2(L * 3.2, across * 2.4 + 7.0)) * 0.7 + snoise(vec2(L * 11.0, across * 6.0)) * 0.3;
  float dry = mix(-0.75, 0.3, smoothstep(0.5, 0.98, s));
  float bristle = smoothstep(dry, dry + 0.22, n);
  float ring = max(body * bristle, max(capH, capS * step(s, uRingDraw + 0.5)));

  float R = ring * uRingA;
  float head = exp(-length(p - headP) / 0.012) * (1.0 - smoothstep(0.9, 0.962, uRingDraw)) * step(0.001, uRingDraw);
  float glint = 0.0;
  if (uRingGlint >= 0.0) {
    float gs = abs(s - uRingGlint);
    gs = min(gs, 1.0 - gs);
    glint = exp(-gs * 40.0) * body;
  }
  float G = (head * 1.4 + glint * 1.2) * uRingA;

  // distant hills under the moon — the mountains of chapter II, remembered
  float B = 0.12 + 0.4 * smoothstep(-0.4, 0.4, p.y);
  if (uHills > 0.0) {
    float h1 = -0.36 + 0.06 * exp(-pow((p.x + 0.45) / 0.25, 2.0)) + 0.025 * fbm(vec2(p.x * 3.0, 4.0), 4);
    float h2 = -0.42 + 0.05 * exp(-pow((p.x - 0.5) / 0.3, 2.0)) + 0.02 * fbm(vec2(p.x * 4.0, 9.0), 4);
    float m1 = smoothstep(0.5 * PX, -0.5 * PX, p.y - h1);
    float m2 = smoothstep(0.5 * PX, -0.5 * PX, p.y - h2);
    B = mix(B, 0.02, m1 * uHills);
    B = mix(B, 0.0, m2 * uHills);
    R *= 1.0 - 0.0 * m1;
    float mistN = fbm(vec2(p.x * 1.5 - uRingT * 0.08, p.y * 8.0), 4) * 0.5 + 0.5;
    B += smoothstep(0.5, 0.85, mistN) * exp(-pow((p.y + 0.37) / 0.05, 2.0)) * 0.35 * uHills;
  }
  return vec4(R, G, B, 0.0);
}

void main() {
  PX = 1.0 / uRes.y;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) * PX;
  vec4 c = vec4(0.0);
  if (uWRidge > 0.0) c += sceneRidge(p) * uWRidge;
  if (uWFlow > 0.0) c += sceneFlow(p) * uWFlow;
  if (uWCloud > 0.0) c += sceneCloud(p) * uWCloud;
  if (uWGlyph > 0.0) c += sceneGlyph(p) * uWGlyph;
  if (uWCircle > 0.0) c += sceneCircle(p) * uWCircle;

  vec4 ov = texture(uOverlay, gl_FragCoord.xy / uRes);
  c.r = mix(c.r, 1.0, ov.r);
  c.g = max(c.g, ov.g);
  c.a = max(c.a, ov.b);
  c.r = mix(c.r, 0.0, ov.b * (1.0 - ov.r));
  oCol = c;
}
`;

/* Light shafts: radial blur of the moon toward its centre (half resolution). */
export const SHAFTS_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 oCol;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform vec2 uCenter;   // uv
uniform float uStrength;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  if (uStrength <= 0.0) { oCol = vec4(0.0); return; }
  vec2 dir = (uv - uCenter);
  float acc = 0.0, wsum = 0.0, decay = 1.0;
  for (int i = 0; i < 40; i++) {
    vec2 s = uCenter + dir * (1.0 - float(i) / 40.0);
    vec4 c = texture(uScene, s);
    float src = smoothstep(0.75, 1.0, c.r) * (1.0 - smoothstep(0.35, 0.6, c.b));
    acc += src * decay;
    wsum += decay;
    decay *= 0.965;
  }
  oCol = vec4(acc / wsum * uStrength);
}
`;

export const MAP_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 oCol;
uniform sampler2D uScene;
uniform sampler2D uShafts;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uShake;       // uv offset
uniform float uPunch;      // zoom punch (scale)
uniform vec3 uZoomBlur;    // centre uv, strength
uniform vec2 uDirBlur;     // uv offset per sample
uniform vec4 uInv;         // cx, cy (scene units), radius, softness
uniform vec2 uInvMode;     // from, to (0 ink, 1 paper)
uniform float uShaftsA;

${COMMON}

const vec3 INK = ${vec3(PALETTE.ink.hex)};
const vec3 INKSOFT = ${vec3(PALETTE.inkSoft.hex)};
const vec3 PAPER = ${vec3(PALETTE.paper.hex)};
const vec3 MOON = ${vec3(PALETTE.moon.hex)};
const vec3 MIST = ${vec3(PALETTE.mist.hex)};
const vec3 GOLD = ${vec3(PALETTE.gold.hex)};
const vec3 SEAL = ${vec3(PALETTE.seal.hex)};

vec3 mapInk(vec4 c) {
  vec3 col = INK;
  col = mix(col, MIST, clamp(c.b, 0.0, 1.0) * 0.6);
  col = mix(col, MOON, clamp(c.r, 0.0, 1.0));
  col += GOLD * max(c.g, 0.0) * 0.95;
  col = mix(col, SEAL, clamp(c.a, 0.0, 1.0));
  return col;
}
vec3 mapPaper(vec4 c) {
  vec3 col = PAPER;
  col = mix(col, mix(PAPER, MIST, 0.22), clamp(c.b, 0.0, 1.0) * 0.5);
  col = mix(col, INKSOFT, clamp(c.r, 0.0, 1.0));
  col = mix(col, GOLD * 0.92, clamp(c.g, 0.0, 1.0) * 0.9);
  col = mix(col, SEAL, clamp(c.a, 0.0, 1.0));
  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 suv = (uv - 0.5) / uPunch + 0.5 + uShake;
  vec4 c = vec4(0.0);
  if (uZoomBlur.z > 0.0 || dot(uDirBlur, uDirBlur) > 0.0) {
    float wsum = 0.0;
    for (int i = 0; i < 16; i++) {
      float k = float(i) / 15.0;
      vec2 s = mix(suv, uZoomBlur.xy, k * uZoomBlur.z) + uDirBlur * (k - 0.5);
      float w = 1.0 - 0.5 * k;
      c += texture(uScene, s) * w;
      wsum += w;
    }
    c /= wsum;
  } else {
    c = texture(uScene, suv);
  }
  if (uShaftsA > 0.0) {
    float sh = texture(uShafts, suv).r * uShaftsA;
    c.g += sh * 0.9;
    c.r += sh * 0.25;
  }

  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float dist = length(p - uInv.xy);
  float rough = 0.02 * fbm(p * 7.0 + uInv.xy * 3.0, 4) + 0.006 * snoise(p * 40.0);
  float wipe = 1.0 - smoothstep(uInv.z - uInv.w, uInv.z + uInv.w, dist + rough);
  float inv = mix(uInvMode.x, uInvMode.y, wipe);
  // a bloom of ink at the wipe front — wet edge
  float front = exp(-abs(dist + rough - uInv.z) / 0.006) * step(0.001, uInv.z) * step(uInv.z, 2.4) * abs(uInvMode.y - uInvMode.x);
  vec3 col = mix(mapInk(c), mapPaper(c), inv);
  col = mix(col, mix(MOON, INKSOFT, inv), front * 0.55);
  oCol = vec4(col, inv);
}
`;

export const BRIGHT_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 oCol;
uniform sampler2D uSrc;
uniform vec2 uRes;
uniform float uThreshold;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 t = 1.0 / uRes;
  vec4 a = texture(uSrc, uv + t * vec2(-0.5, -0.5));
  vec4 b = texture(uSrc, uv + t * vec2(0.5, -0.5));
  vec4 c = texture(uSrc, uv + t * vec2(-0.5, 0.5));
  vec4 d = texture(uSrc, uv + t * vec2(0.5, 0.5));
  vec4 m = (a + b + c + d) * 0.25;
  float l = dot(m.rgb, vec3(0.299, 0.587, 0.114));
  float k = smoothstep(uThreshold, uThreshold + 0.25, l) * (1.0 - m.a * 0.85);
  oCol = vec4(m.rgb * k, 1.0);
}
`;

export const BLUR_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 oCol;
uniform sampler2D uSrc;
uniform vec2 uRes;
uniform vec2 uDir;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 o1 = uDir * 1.3846153846 / uRes;
  vec2 o2 = uDir * 3.2307692308 / uRes;
  vec4 c = texture(uSrc, uv) * 0.2270270270;
  c += texture(uSrc, uv + o1) * 0.3162162162;
  c += texture(uSrc, uv - o1) * 0.3162162162;
  c += texture(uSrc, uv + o2) * 0.0702702703;
  c += texture(uSrc, uv - o2) * 0.0702702703;
  oCol = c;
}
`;

export const FINAL_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 oCol;
uniform sampler2D uColor;
uniform sampler2D uBloomA;
uniform sampler2D uBloomB;
uniform sampler2D uHud;
uniform vec2 uRes;
uniform float uFrame;
uniform float uBloom;
uniform float uGrain;
uniform float uFade;    // 0..1 fade to ink

${COMMON}

const vec3 INK = ${vec3(PALETTE.ink.hex)};
const vec3 INKSOFT = ${vec3(PALETTE.inkSoft.hex)};
const vec3 MOON = ${vec3(PALETTE.moon.hex)};

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 base = texture(uColor, uv);
  float inv = base.a;
  vec3 col = base.rgb;
  vec3 bloom = texture(uBloomA, uv).rgb * 0.6 + texture(uBloomB, uv).rgb * 0.9;
  col += bloom * uBloom * mix(1.0, 0.25, inv);

  // paper: fibre and tooth, fixed to the sheet
  vec2 p = gl_FragCoord.xy / uRes.y;
  float fibre = snoise(vec2(p.x * 9.0, p.y * 90.0)) * 0.5 + snoise(p * 260.0) * 0.5;
  col *= 1.0 + fibre * 0.022 * inv;

  // HUD lives above the image, follows the yin-yang flip
  vec4 hud = texture(uHud, uv);
  vec3 hudCol = mix(MOON, INKSOFT, inv);
  col = mix(col, hudCol, hud.r * 0.78);

  // vignette
  vec2 q = uv - 0.5;
  float v = 1.0 - dot(q * vec2(1.0, 0.75), q * vec2(1.0, 0.75)) * mix(1.1, 0.45, inv);
  col *= clamp(v, 0.0, 1.0);

  col = mix(col, INK, uFade);

  // soft shoulder so gold light rolls off instead of clipping
  col = mix(col, 1.0 - 0.2 * exp(-(col - 0.8) / 0.2), step(0.8, col));

  // film grain, 4 % — stronger in the shadows like real stock
  float g = hash12(gl_FragCoord.xy + fract(uFrame * 0.6180339) * 917.0) - 0.5;
  float g2 = hash12(gl_FragCoord.xy * 0.5 + uFrame * 13.17) - 0.5;
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col += (g * 0.7 + g2 * 0.3) * uGrain * mix(1.25, 0.6, lum);
  oCol = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
