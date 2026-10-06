#!/usr/bin/env node
// Procedural soundtrack for 一气呵成 — every sound is synthesised here, on the
// same grid as the picture (../src/score.js). No samples, no external audio.
//
// Palette of sounds: 古筝 guzheng (Karplus–Strong), 太鼓/堂鼓 drums, 梆子 woodblock,
// 拍板 clapper, 锣 gong, sub bass, wind and water — in D 宫 pentatonic.
//
//   node showreel/audio/synth.mjs   → showreel/out/soundtrack.wav (48 kHz, 16-bit stereo)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BEAT, SIXTEENTH, DURATION, CUES, beat } from '../src/score.js';

const SR = 48000;
const N = Math.ceil(DURATION * SR);
const dryL = new Float32Array(N), dryR = new Float32Array(N);
const sendL = new Float32Array(N), sendR = new Float32Array(N);

// deterministic noise
let seed = 1234567;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const D = { D3: 50, D4: 62, E4: 64, Fs4: 66, A4: 69, B4: 71, D5: 74, E5: 76, Fs5: 78, A5: 81, B5: 83, D6: 86 };

function add(i, l, r, send = 0) {
  if (i < 0 || i >= N) return;
  dryL[i] += l; dryR[i] += r;
  sendL[i] += l * send; sendR[i] += r * send;
}
const panLR = (pan) => [Math.cos((pan + 1) * Math.PI / 4), Math.sin((pan + 1) * Math.PI / 4)];

/* ── 古筝 guzheng: Karplus–Strong with a bright pick and an optional bend ── */
function pluck(t, midi, { vel = 0.5, pan = 0, dur = 2.6, bend = 0, bendAt = 0.12, send = 0.35, bright = 0.5 } = {}) {
  const [gl, gr] = panLR(pan);
  for (const detune of [0, 0.07]) {
    const f0 = mtof(midi + detune);
    let len = SR / f0;
    const size = Math.ceil(SR / mtof(midi - 2)) + 4;
    const buf = new Float32Array(size);
    for (let k = 0; k < size; k++) buf[k] = rnd() * (k < len ? 1 : 0);
    // pick position comb: removes some harmonics like a real plucked string
    let prev = 0;
    const s0 = Math.round(t * SR), n = Math.round(dur * SR);
    let w = 0;
    const damp = 0.996 - (midi - 50) * 0.0004;
    for (let k = 0; k < n; k++) {
      const tt = k / SR;
      const b = bend ? bend * Math.min(Math.max((tt - bendAt) / 0.18, 0), 1) : 0;
      len = SR / (f0 * Math.pow(2, b / 12));
      const rp = w - len;
      const ri = Math.floor(rp), fr = rp - ri;
      const a = buf[((ri % size) + size) % size], c = buf[(((ri + 1) % size) + size) % size];
      const y = a + (c - a) * fr;
      const out = damp * (bright * y + (1 - bright) * 0.5 * (y + prev));
      prev = y;
      buf[((w % size) + size) % size] = out;
      w++;
      const env = Math.min(tt / 0.002, 1) * (detune ? 0.55 : 1);
      add(s0 + k, out * vel * env * gl * 0.5, out * vel * env * gr * 0.5, send);
    }
  }
}

/* ── drums ── */
function taiko(t, { vel = 1, pitch = 62, decay = 0.55, pan = 0, send = 0.25 } = {}) {
  const [gl, gr] = panLR(pan);
  const s0 = Math.round(t * SR), n = Math.round((decay * 3) * SR);
  let ph = 0, lp = 0;
  for (let k = 0; k < n; k++) {
    const tt = k / SR;
    const f = pitch + (pitch * 2.4) * Math.exp(-tt / 0.03);
    ph += 2 * Math.PI * f / SR;
    const body = Math.sin(ph) * Math.exp(-tt / decay) + 0.35 * Math.sin(ph * 1.51) * Math.exp(-tt / (decay * 0.4));
    lp += 0.25 * (rnd() - lp);
    const slap = lp * Math.exp(-tt / 0.018) * 1.4;
    const y = Math.tanh((body * 1.15 + slap) * 1.4) * vel * 0.62;
    add(s0 + k, y * gl, y * gr, send);
  }
}
function woodblock(t, { vel = 0.4, f = 1150, pan = 0.25, send = 0.12 } = {}) {
  const [gl, gr] = panLR(pan);
  const s0 = Math.round(t * SR), n = Math.round(0.09 * SR);
  for (let k = 0; k < n; k++) {
    const tt = k / SR;
    const y = (Math.sin(2 * Math.PI * f * tt) * 0.8 + Math.sin(2 * Math.PI * f * 1.58 * tt) * 0.35) * Math.exp(-tt / 0.018)
      + rnd() * Math.exp(-tt / 0.0015) * 0.4;
    add(s0 + k, y * vel * gl * 0.5, y * vel * gr * 0.5, send);
  }
}
function clapper(t, { vel = 0.6, send = 0.55 } = {}) {
  const s0 = Math.round(t * SR), n = Math.round(0.35 * SR);
  let b1 = 0, b2 = 0;
  for (let k = 0; k < n; k++) {
    const tt = k / SR;
    // two wooden boards: three tight transients, then the body
    const env = [0, 0.009, 0.019].reduce((s, o) => s + (tt >= o ? Math.exp(-(tt - o) / 0.006) : 0), 0) + 0.5 * Math.exp(-tt / 0.07);
    const x = rnd();
    b1 += 0.32 * (x - b1); b2 += 0.32 * (b1 - b2);
    const bp = (x - b2) * 0.7 + Math.sin(2 * Math.PI * 820 * tt) * 0.25;
    const y = bp * env * vel * 0.45;
    add(s0 + k, y * 0.95, y, send);
  }
}
function gong(t, { vel = 0.6, f0 = 98, dur = 5, swell = 0.05, send = 0.5 } = {}) {
  const parts = [[1, 1], [1.47, 0.6], [1.98, 0.55], [2.43, 0.4], [2.97, 0.32], [3.52, 0.22], [4.21, 0.16], [5.1, 0.1]];
  const s0 = Math.round(t * SR), n = Math.round(dur * SR);
  for (let k = 0; k < n; k++) {
    const tt = k / SR;
    let y = 0;
    for (let j = 0; j < parts.length; j++) {
      const [r, a] = parts[j];
      const f = f0 * r * (1 - 0.012 * Math.exp(-tt / 0.8));
      y += a * Math.sin(2 * Math.PI * f * tt + j) * (1 + 0.25 * Math.sin(2 * Math.PI * (0.7 + j * 0.37) * tt)) * Math.exp(-tt / (dur * (0.5 - j * 0.04)));
    }
    const env = Math.min(tt / swell, 1);
    const yy = y * env * vel * 0.16;
    add(s0 + k, yy * (1 + 0.1 * Math.sin(tt * 3)), yy * (1 - 0.1 * Math.sin(tt * 3)), send);
  }
}
function sub(t, { f = 73.42, dur = 2.6, vel = 0.5, glide = 0 } = {}) {
  const s0 = Math.round(t * SR), n = Math.round(dur * SR);
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const tt = k / SR;
    const ff = f * (1 + glide * Math.exp(-tt / 0.08));
    ph += 2 * Math.PI * ff / SR;
    const env = Math.min(tt / 0.004, 1) * Math.exp(-tt / (dur * 0.45)) * Math.min((dur - tt) / 0.05, 1);
    const y = Math.tanh(Math.sin(ph) * 1.8) * env * vel * 0.5;
    add(s0 + k, y, y, 0);
  }
}

/* ── air: filtered-noise sweeps (state-variable band-pass) ── */
function sweep(t0, t1, { f0 = 400, f1 = 4000, vel = 0.3, shape = 'rise', q = 0.6, pan0 = -0.4, pan1 = 0.4, send = 0.3 } = {}) {
  const s0 = Math.round(t0 * SR), n = Math.round((t1 - t0) * SR);
  let lo = 0, bp = 0;
  for (let k = 0; k < n; k++) {
    const u = k / n;
    const f = f0 * Math.pow(f1 / f0, u);
    const g = 2 * Math.sin(Math.PI * Math.min(f, SR / 6) / SR);
    const x = rnd();
    lo += g * bp; const hi = x - lo - q * bp; bp += g * hi;
    const env = shape === 'rise' ? Math.pow(u, 2.2) : shape === 'fall' ? Math.pow(1 - u, 1.5) : Math.sin(Math.PI * u) ** 2;
    const [gl, gr] = panLR(pan0 + (pan1 - pan0) * u);
    const y = bp * env * vel;
    add(s0 + k, y * gl, y * gr, send);
  }
}
function drop(t, { vel = 0.5, pan = 0.2 } = {}) {
  const [gl, gr] = panLR(pan);
  const s0 = Math.round(t * SR), n = Math.round(0.25 * SR);
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const tt = k / SR;
    const f = 380 + 1500 * Math.exp(-tt / 0.012);
    ph += 2 * Math.PI * f / SR;
    const y = Math.sin(ph) * Math.exp(-tt / 0.05) * vel * 0.5;
    add(s0 + k, y * gl, y * gr, 0.6);
  }
}
function drone(t0, t1, vel) {
  const s0 = Math.round(t0 * SR), n = Math.round((t1 - t0) * SR);
  for (let k = 0; k < n; k++) {
    const tt = k / SR, u = k / n;
    const env = Math.min(u / 0.15, 1) * Math.min((1 - u) / 0.2, 1);
    const y = (Math.sin(2 * Math.PI * 73.42 * tt) * 0.5 + Math.sin(2 * Math.PI * 110.0 * tt + 0.3) * 0.3 + Math.sin(2 * Math.PI * 146.83 * tt) * 0.15) * env * vel * (0.8 + 0.2 * Math.sin(tt * 1.3));
    add(s0 + k, y, y * 0.97, 0.4);
  }
}

/* ══════════════ the arrangement ══════════════ */

// I 弦 — a line is drawn, plucked, split into five strings
drone(0, 3.0, 0.05);
sweep(0.0, CUES.drawEnd, { f0: 700, f1: 6500, vel: 0.22, shape: 'rise', q: 0.35 });
woodblock(CUES.drawEnd, { vel: 0.25, f: 2300, pan: 0.6 });
pluck(CUES.pluck, D.D3, { vel: 0.95, pan: -0.1, dur: 3 });
taiko(CUES.pluck, { vel: 0.45, pitch: 55, decay: 0.5 });
const five = [D.D4, D.E4, D.Fs4, D.A4, D.B4];
CUES.strings.forEach((t, i) => pluck(t, five[i], { vel: 0.65, pan: -0.6 + i * 0.3 }));
// 刮奏 glissando down across the strings as they become mountains
[D.B5, D.A5, D.Fs5, D.E5, D.D5, D.B4, D.A4, D.Fs4, D.E4, D.D4].forEach((m, k) =>
  pluck(CUES.morph + 0.06 + k * 0.042, m, { vel: 0.42, pan: 0.7 - k * 0.14, dur: 1.8 }));
sweep(CUES.morph + 0.1, CUES.flipToPaper, { f0: 300, f1: 5000, vel: 0.3, shape: 'rise', q: 0.5 });

// II 山 — the world flips to paper; the groove begins
const groove = (from, to) => {
  for (let t = from; t < to - 1e-6; t += SIXTEENTH) {
    const s = Math.round((t - from) / SIXTEENTH) % 4;
    const accent = [0.55, 0.18, 0.32, 0.2][s];
    woodblock(t, { vel: accent, f: s === 0 ? 1150 : 1320, pan: s % 2 ? 0.45 : 0.2 });
  }
};
for (const bar of [beat(5), beat(9)]) {
  taiko(bar, { vel: 1, pitch: 58, decay: 0.7 });
  taiko(bar + SIXTEENTH * 3, { vel: 0.35, pitch: 70, decay: 0.3, pan: -0.2 });
  taiko(bar + BEAT * 1.5, { vel: 0.55, pitch: 64, decay: 0.4 });
  clapper(bar + BEAT * 2, { vel: 0.7 });
  taiko(bar + BEAT * 3 + SIXTEENTH * 2, { vel: 0.4, pitch: 72, decay: 0.3, pan: 0.2 });
}
groove(beat(5), beat(8));
groove(beat(9), beat(12, 2));
sub(beat(5), { f: 73.42, dur: 2.9, vel: 0.85, glide: 0.6 });
sub(beat(9), { f: 61.74, dur: 2.9, vel: 0.8, glide: 0.6 });
sweep(beat(5), beat(5) + 0.9, { f0: 5000, f1: 300, vel: 0.35, shape: 'fall', q: 0.5 }); // ink splash
[[beat(5, 2), D.A4], [beat(6), D.B4], [beat(6, 2), D.D5], [beat(7, 2), D.E5], [beat(8), D.D5], [beat(8, 2), D.B4]]
  .forEach(([t, m], k) => pluck(t, m, { vel: 0.45, pan: k % 2 ? 0.35 : -0.25, dur: 2 }));
sweep(beat(8), beat(9), { f0: 250, f1: 7000, vel: 0.45, shape: 'rise', q: 0.4 }); // the dive

// III 水 风 烟
sweep(CUES.gust - 0.1, CUES.gust + 0.8, { f0: 300, f1: 1600, vel: 0.5, shape: 'swell', q: 0.25, pan0: -0.8, pan1: 0.8 });
for (let k = 0; k < 6; k++) drop(CUES.flipToInk + 0.2 + k * 0.29, { vel: 0.12 + 0.05 * (k % 2), pan: k % 2 ? 0.5 : -0.4 });
drop(CUES.drop, { vel: 0.8 });
pluck(CUES.drop, D.Fs4, { vel: 0.7, bend: 3, bendAt: 0.15, pan: 0.2 });
taiko(CUES.drop, { vel: 0.5, pitch: 66, decay: 0.35 });
sweep(CUES.smoke, CUES.clouds, { f0: 200, f1: 8000, vel: 0.55, shape: 'rise', q: 0.3 });
for (let t = CUES.smoke; t < CUES.clouds - 1e-6; t += SIXTEENTH / 2) woodblock(t, { vel: 0.12 + 0.3 * ((t - CUES.smoke) / BEAT), f: 1500, pan: 0 });

// IV 云 光 — climax at 60 %
taiko(CUES.clouds, { vel: 1.15, pitch: 50, decay: 0.9 });
sub(CUES.clouds, { f: 55, dur: 1.5, vel: 0.95, glide: 0.8 });
gong(CUES.clouds - 0.02, { vel: 0.7, f0: 92, dur: 4.5 });
sweep(CUES.clouds, CUES.clouds + 1.0, { f0: 6000, f1: 300, vel: 0.5, shape: 'fall', q: 0.4 });
for (let k = 0; k < 22; k++) { // 摇指 tremolo on D5 / A5
  const t = CUES.clouds + 0.05 + k * 0.064;
  const sw = Math.sin(Math.PI * k / 22);
  pluck(t, k % 2 ? D.A5 : D.D5, { vel: 0.18 + 0.32 * sw, pan: k % 2 ? 0.4 : -0.4, dur: 0.8, send: 0.5 });
}
taiko(CUES.moon, { vel: 0.7, pitch: 60, decay: 0.5 });
clapper(CUES.moon + BEAT, { vel: 0.6 });

// V 势 — five characters, the pentatonic scale climbs back up
const up = [D.D4, D.E4, D.Fs4, D.A4, D.B4];
CUES.montage.forEach((t, i) => {
  pluck(t, up[i], { vel: 0.8, pan: -0.5 + i * 0.25, dur: 1.2 });
  pluck(t, up[i] + 12, { vel: 0.35, pan: 0.5 - i * 0.25, dur: 1.0 });
  taiko(t, { vel: 0.45 + i * 0.08, pitch: 62 + i * 3, decay: 0.25 });
});
sweep(CUES.montage[0], CUES.circle, { f0: 300, f1: 9000, vel: 0.6, shape: 'rise', q: 0.3 });

// VI 圆 — one stroke closes the breath (80 %)
taiko(CUES.circle, { vel: 1.25, pitch: 46, decay: 1.1 });
sub(CUES.circle, { f: 73.42, dur: 2.8, vel: 1.0, glide: 1.0 });
gong(CUES.circle, { vel: 0.95, f0: 98, dur: 3.0, swell: 0.01 });
sweep(CUES.circle, CUES.circle + 0.7, { f0: 2500, f1: 9000, vel: 0.28, shape: 'fall', q: 0.3, pan0: 0.6, pan1: -0.6 });
taiko(CUES.seal, { vel: 0.7, pitch: 80, decay: 0.18 });
woodblock(CUES.seal, { vel: 0.7, f: 420, pan: 0.3, send: 0.5 });
[D.D4, D.Fs4, D.A4, D.B4, D.D5].forEach((m, k) => pluck(CUES.name + k * SIXTEENTH, m, { vel: 0.5 - k * 0.04, pan: -0.4 + k * 0.2, dur: 2.2, send: 0.55 }));
pluck(CUES.shimmer, D.D6, { vel: 0.3, pan: 0.3, dur: 1.4, send: 0.7, bright: 0.9 });
gong(CUES.shimmer, { vel: 0.25, f0: 196, dur: 1.2 });

/* ── reverb (Freeverb-style) ── */
function reverb(input, offset) {
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((d) => Math.round((d + offset) * SR / 44100));
  const aps = [556, 441, 341, 225].map((d) => Math.round((d + offset) * SR / 44100));
  const out = new Float32Array(N);
  for (const d of combs) {
    const buf = new Float32Array(d); let idx = 0, store = 0;
    for (let i = 0; i < N; i++) {
      const y = buf[idx];
      store = y * 0.7 + store * 0.3;
      buf[idx] = input[i] * 0.015 + store * 0.86;
      idx = (idx + 1) % d;
      out[i] += y;
    }
  }
  for (const d of aps) {
    const buf = new Float32Array(d); let idx = 0;
    for (let i = 0; i < N; i++) {
      const b = buf[idx];
      const y = -out[i] + b;
      buf[idx] = out[i] + b * 0.5;
      idx = (idx + 1) % d;
      out[i] = y;
    }
  }
  return out;
}
const wetL = reverb(sendL, 0), wetR = reverb(sendR, 23);

/* ── master: sum, gentle glue, fade, normalise to −1 dBFS ── */
const L = new Float32Array(N), R = new Float32Array(N);
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const fade = Math.min(1, (DURATION - t) / 0.35);
  L[i] = Math.tanh((dryL[i] + wetL[i] * 1.6) * 1.1) * fade;
  R[i] = Math.tanh((dryR[i] + wetR[i] * 1.6) * 1.1) * fade;
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const gain = Math.pow(10, -3 / 20) / peak;
const data = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * gain)) * 32767), i * 4);
  data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * gain)) * 32767), i * 4 + 2);
}
const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + data.length, 4); hdr.write('WAVE', 8);
hdr.write('fmt ', 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22);
hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34);
hdr.write('data', 36); hdr.writeUInt32LE(data.length, 40);
const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'soundtrack.wav'), Buffer.concat([hdr, data]));
console.log(`soundtrack.wav  ${DURATION}s  peak-normalised (gain ${gain.toFixed(2)})`);
