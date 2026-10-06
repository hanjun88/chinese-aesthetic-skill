// Renderer: frameState(t) → scene pass → shafts → palette map → bloom → final.
// `window.renderFrame(t)` is deterministic; `?play` previews in real time with sound.

import { createGL, program, target, canvasTexture, uploadCanvas, pass } from './gl.js';
import { SCENE_FRAG, SHAFTS_FRAG, MAP_FRAG, BRIGHT_FRAG, BLUR_FRAG, FINAL_FRAG } from './shaders.js';
import { frameState } from './timeline.js';
import { WIDTH as W, HEIGHT as H, DURATION } from './score.js';

const canvas = document.getElementById('reel');
canvas.width = W;
canvas.height = H;
const gl = createGL(canvas);

const P = {
  scene: program(gl, SCENE_FRAG, 'scene'),
  shafts: program(gl, SHAFTS_FRAG, 'shafts'),
  map: program(gl, MAP_FRAG, 'map'),
  bright: program(gl, BRIGHT_FRAG, 'bright'),
  blur: program(gl, BLUR_FRAG, 'blur'),
  final: program(gl, FINAL_FRAG, 'final'),
};

const T = {
  scene: target(gl, W, H),
  shafts: target(gl, W / 2, H / 2),
  color: target(gl, W, H),
  b1: target(gl, W / 4, H / 4),
  b1t: target(gl, W / 4, H / 4),
  b2: target(gl, W / 8, H / 8),
  b2t: target(gl, W / 8, H / 8),
};

const mk = () => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return c;
};
const ovC = mk(), hudC = mk(), glyphC = mk();
const ctx = (c) => c.getContext('2d', { willReadFrequently: false });
const ov = ctx(ovC), hud = ctx(hudC), glyph = ctx(glyphC);
glyph.fillStyle = '#000';
glyph.fillRect(0, 0, W, H);
const tex = { ov: canvasTexture(gl), hud: canvasTexture(gl), glyph: canvasTexture(gl) };
uploadCanvas(gl, tex.glyph, glyphC);

function renderFrame(t) {
  const s = frameState(t, ov, hud, glyph);
  uploadCanvas(gl, tex.ov, ovC);
  uploadCanvas(gl, tex.hud, hudC);
  if (s.glyphDirty) uploadCanvas(gl, tex.glyph, glyphC);

  pass(gl, P.scene, T.scene, { uRes: [W, H], uTime: t, ...s.scene }, [['uOverlay', tex.ov], ['uGlyph', tex.glyph]]);
  const shaftsA = s.map.uShaftsA || 0;
  if (shaftsA > 0) {
    pass(gl, P.shafts, T.shafts, { uRes: [W / 2, H / 2], uCenter: s.map.uShaftCenter || [0.5, 0.5], uStrength: 1 }, [['uScene', T.scene.tex]]);
  }
  pass(gl, P.map, T.color, { uRes: [W, H], uTime: t, ...s.map, uShaftsA: shaftsA }, [['uScene', T.scene.tex], ['uShafts', T.shafts.tex]]);
  pass(gl, P.bright, T.b1, { uRes: [W / 4, H / 4], uThreshold: 0.55 }, [['uSrc', T.color.tex]]);
  pass(gl, P.blur, T.b1t, { uRes: [W / 4, H / 4], uDir: [1, 0] }, [['uSrc', T.b1.tex]]);
  pass(gl, P.blur, T.b1, { uRes: [W / 4, H / 4], uDir: [0, 1] }, [['uSrc', T.b1t.tex]]);
  pass(gl, P.blur, T.b2, { uRes: [W / 8, H / 8], uDir: [1.5, 0] }, [['uSrc', T.b1.tex]]);
  pass(gl, P.blur, T.b2t, { uRes: [W / 8, H / 8], uDir: [0, 1.5] }, [['uSrc', T.b2.tex]]);
  pass(gl, P.final, null, { uRes: [W, H], ...s.fin }, [['uColor', T.color.tex], ['uBloomA', T.b1.tex], ['uBloomB', T.b2t.tex], ['uHud', tex.hud]]);
  const px = new Uint8Array(4);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // sync point
  return true;
}

async function boot() {
  const fonts = [
    '400 20px "Noto Serif SC"', '600 20px "Noto Serif SC"', '900 20px "Noto Serif SC"',
    '500 20px "Cormorant Garamond"', 'italic 500 20px "Cormorant Garamond"', '400 20px "JetBrains Mono"',
  ];
  await Promise.all(fonts.map((f) => document.fonts.load(f, '气韵生动AZ')));
  window.renderFrame = renderFrame;
  window.DURATION = DURATION;
  window.ready = true;

  const params = new URLSearchParams(location.search);
  if (params.has('t')) renderFrame(Number(params.get('t')));
  else if (params.has('play')) {
    const audio = new Audio('out/soundtrack.wav');
    const start = () => {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      const t0 = performance.now();
      const tick = () => {
        const t = (performance.now() - t0) / 1000;
        renderFrame(Math.min(t, DURATION - 1e-3));
        if (t < DURATION) requestAnimationFrame(tick);
      };
      tick();
    };
    canvas.addEventListener('click', start);
    renderFrame(0);
  } else renderFrame(0);
}
boot().catch((e) => {
  window.renderError = String(e && e.stack || e);
  console.error(e);
});
