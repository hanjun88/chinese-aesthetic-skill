#!/usr/bin/env node
// Soundtracks for the series, one arrangement per film, all on the same grids as the pictures.
//   node showreel/series/audio/films.mjs f2 [f3 …]   → showreel/series/out/<id>.wav

import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createMix } from './kit.mjs';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'out');
// D 宫 pentatonic, the house scale of the series
const P = { D3: 50, E3: 52, Fs3: 54, A3: 57, B3: 59, D4: 62, E4: 64, Fs4: 66, A4: 69, B4: 71, D5: 74, E5: 76, Fs5: 78, A5: 81, B5: 83, D6: 86 };
const grid = (bpm) => { const b = 60 / bpm; return { b, s: b / 4, at: (n, s = 0) => (n - 1) * b + s * (b / 4) }; };

const FILMS = {
  /* 02 五方正色 — 120 BPM, Swiss: punchy electronic kit + guzheng colour */
  f2(m) {
    const g = grid(120);
    const five = [P.D4, P.E4, P.Fs4, P.A4, P.B4];
    five.forEach((n, i) => {
      const t = 0.12 + i * g.s * 2;
      m.taiko(t, { vel: 0.6 + i * 0.06, pitch: 70 - i * 3, decay: 0.25 });
      m.pluck(t, n, { vel: 0.6, pan: -0.6 + i * 0.3 });
    });
    m.sweep(1.2, 2.0, { f0: 300, f1: 6000, vel: 0.35 });
    [P.D5, P.Fs5, P.A5, P.D6].forEach((n, i) => {
      const t = 2.0 + i * g.s * 2;
      m.stab(t, [n - 12, n - 5], { vel: 0.5, cutoff: 5000 });
      m.kick(t, { vel: 0.8 });
    });
    m.sub(2.0, { f: 73.4, dur: 1.8, vel: 0.7, glide: 0.5 });
    m.sweep(3.4, 4.0, { f0: 200, f1: 8000, vel: 0.4 });
    for (let t = 4.0; t < 13.5 - 1e-6; t += g.b) {
      m.kick(t, { vel: 0.95 });
      m.hat(t + g.b / 2, { vel: 0.32 });
      m.hat(t + g.b * 0.75, { vel: 0.12 });
    }
    for (let t = 7.5 + g.b; t < 13.5; t += g.b * 2) m.snare(t, { vel: 0.55 });
    [[4.0, P.D3, 73.4], [4.5, P.A3, 55], [5.0, P.B3, 61.7]].forEach(([t, n, f]) => {
      m.bell(t, n + 24, { vel: 0.35 });
      m.sub(t, { f, dur: 0.48, vel: 0.6 });
    });
    m.sweep(5.7, 6.0, { f0: 800, f1: 6000, vel: 0.3 });
    m.sweep(6.7, 7.0, { f0: 800, f1: 6000, vel: 0.3 });
    m.gong(7.5, { vel: 0.4, f0: 110, dur: 2 });
    const chords = [[P.D4, P.A4], [P.E4, P.B4], [P.Fs4, P.D5], [P.A3, P.E4], [P.B3, P.Fs4], [P.D4, P.A4]];
    chords.forEach((c, i) => {
      const t = 7.5 + i;
      m.stab(t, c, { vel: 0.45, cutoff: 3500, dur: 0.5 });
      m.sub(t, { f: [73.4, 82.4, 92.5, 55, 61.7, 73.4][i], dur: 0.9, vel: 0.65 });
      if (i === 0) m.glitch(t + 0.5, { dur: 0.18, vel: 0.5 }); // palace-day FAIL
      else m.bell(t + 0.5, P.D6, { vel: 0.25, dur: 0.6 });
    });
    [0, 1, 2, 3, 4, 5, 6].forEach((i) => m.bell(13.5 + i * g.s * 0.5, [P.D5, P.E5, P.Fs5, P.A5, P.B5, P.D6, P.D6 + 4][i], { vel: 0.25, dur: 0.5 }));
    m.kick(14.0, { vel: 1 });
    m.stab(14.0, [P.D4, P.A4, P.D5], { vel: 0.5, dur: 0.9, cutoff: 2500 });
    m.gong(14.0, { vel: 0.3, f0: 147, dur: 1.0 });
  },

  /* 03 反俗套 — 128 BPM: a cheap 国潮-EDM loop, a scanner, a tape-stop, glitches, then quiet */
  f3(m) {
    const g = grid(128); const BAR = g.b * 4;
    for (let t = 0; t < BAR * 2; t += g.b) { m.kick(t, { vel: 1 }); m.hat(t + g.b / 2, { vel: 0.4 }); }
    for (let t = 0; t < BAR * 2; t += g.s * 2) m.woodblock(t, { vel: 0.35, f: 1500 });
    [0, BAR].forEach((t0) => { m.gong(t0, { vel: 0.5, f0: 130, dur: 1.5, swell: 0.005 }); m.stab(t0, [P.D4, P.Fs4, P.A4], { vel: 0.6, cutoff: 6000, dur: 0.4 }); m.stab(t0 + g.b * 1.5, [P.E4, P.A4, P.B4], { vel: 0.5, cutoff: 6000 }); m.stab(t0 + g.b * 3, [P.D4, P.A4, P.D5], { vel: 0.5, cutoff: 6000 }); });
    m.sweep(BAR, BAR * 2, { f0: 200, f1: 7000, vel: 0.4 });
    for (let t = BAR; t < BAR * 2; t += g.s) m.tick(t, { vel: 0.25, pan: 0.4 });
    // tape stop into the freeze
    m.sweep(BAR * 2 - 0.25, BAR * 2 + 0.4, { f0: 3000, f1: 80, vel: 0.5, shape: 'fall', q: 0.3 });
    m.sub(BAR * 2, { f: 55, dur: 0.6, vel: 0.8, glide: -0.4 });
    ['P0', 'P1', 'P1', 'P0', 'P1', 'P0', 'P0', 'P1', 'P1'].forEach((sev, i) => {
      const t = BAR * 2 + 0.2 + i * g.s * 2;
      if (sev === 'P0') { m.glitch(t, { dur: 0.14, vel: 0.55, pan: i % 2 ? 0.4 : -0.4 }); m.kick(t, { vel: 0.5, pitch: 40 }); }
      else m.blip(t, { f: 1600 + i * 120, vel: 0.35, dur: 0.07, pan: i % 2 ? -0.3 : 0.3 });
    });
    const verdict = BAR * 2 + g.s * 20;
    m.taiko(verdict, { vel: 1.1, pitch: 48, decay: 0.7 }); m.stab(verdict, [P.D3, P.Fs3 + 1], { vel: 0.5, cutoff: 900, dur: 0.8 });
    for (let i = 0; i < 6; i++) { const t = BAR * 4 + i * g.b * 0.75; m.taiko(t, { vel: 0.55, pitch: 70 - i * 3, decay: 0.2 }); m.glitch(t, { dur: 0.06, vel: 0.25 }); m.pluck(t, [P.B4, P.A4, P.Fs4, P.E4, P.D4, P.B3][i], { vel: 0.4 }); }
    for (let t = BAR * 4; t < BAR * 6; t += g.b) m.kick(t, { vel: 0.6 });
    m.sweep(BAR * 6 - 0.6, BAR * 6, { f0: 6000, f1: 300, vel: 0.3, shape: 'fall' });
    m.gong(BAR * 6, { vel: 0.5, f0: 98, dur: 3.5 });
    m.pluck(BAR * 6, P.D4, { vel: 0.7, dur: 3 });
    [P.D4, P.E4, P.Fs4, P.A4, P.B4, P.D5, P.E5, P.Fs5, P.A5, P.B5].forEach((n, i) => m.bell(BAR * 6 + 0.5 + i * g.s * 0.5, n, { vel: 0.18, dur: 0.7, pan: -0.5 + i * 0.1 }));
    m.pad(BAR * 6, 15, [P.D3, P.A3, P.D4], { vel: 0.06 });
    m.woodblock(14.0, { vel: 0.5, f: 420, send: 0.5 });
  },

  /* 04 营造法式 — 96 BPM: drafting room — clockwork ticks, pencil strokes, struck wood, bells as columns rise */
  f4(m) {
    const g = grid(96);
    for (let t = 0; t < 15; t += g.s) m.tick(t, { vel: (Math.round(t / g.s) % 4 === 0 ? 0.3 : 0.12), pan: 0.5 });
    for (let t = 1.25; t < 14.5; t += g.b * 2) { m.kick(t, { vel: 0.55, pitch: 44, click: 0.2 }); m.clapper(t + g.b, { vel: 0.25, send: 0.4 }); }
    m.sweep(0, 1.1, { f0: 2000, f1: 8000, vel: 0.15, shape: 'swell' });
    m.taiko(1.25, { vel: 0.7, pitch: 55, decay: 0.5 }); m.sub(1.25, { f: 73.4, dur: 1.2, vel: 0.5 });
    [2.5, 3.0, 3.6].forEach((t, i) => m.sweep(t, t + 0.4, { f0: 1500, f1: 5000, vel: 0.18, shape: 'swell', pan0: -0.3, pan1: 0.3 }));
    m.bell(3.6, P.A5, { vel: 0.3 });
    for (let i = 0; i < 5; i++) m.blip(4.1 + i * g.s * 2, { f: 2200 - i * 150, vel: 0.15 });
    m.sweep(5.0, 5.4, { f0: 800, f1: 4000, vel: 0.2, shape: 'swell' });
    [P.D4, P.E4, P.Fs4, P.A4, P.B4, P.D5].forEach((n, i) => m.pluck(5.45 + i * g.s * 0.6, n, { vel: 0.5, pan: -0.6 + i * 0.24 }));
    for (let i = 0; i < 5; i++) m.woodblock(6.3 + i * g.s * 0.5, { vel: 0.3, f: 1000 + i * 90 });
    m.sweep(7.0, 7.4, { f0: 600, f1: 3000, vel: 0.2, shape: 'swell' });
    m.sweep(7.3, 8.0, { f0: 500, f1: 5000, vel: 0.25 });
    m.taiko(8.1, { vel: 0.7, pitch: 60, decay: 0.4 });
    [8.4, 8.7, 9.0].forEach((t, i) => m.bell(t, [P.D5, P.Fs5, P.A5][i], { vel: 0.3 }));
    m.sweep(9.4, 11.2, { f0: 200, f1: 3000, vel: 0.25 });
    m.pad(9.4, 13.5, [P.D3, P.A3, P.E4], { vel: 0.05 });
    [10.0, 10.3, 10.6].forEach((t, i) => m.pluck(t, [P.D5, P.B4, P.A4][i], { vel: 0.4, pan: -0.4 + i * 0.4 }));
    m.taiko(12.6, { vel: 1.1, pitch: 52, decay: 0.7 }); m.woodblock(12.6, { vel: 0.7, f: 420, send: 0.6 }); m.gong(12.6, { vel: 0.45, f0: 110, dur: 2.4, swell: 0.01 });
    m.sub(12.6, { f: 73.4, dur: 2, vel: 0.7, glide: 0.6 });
  },

  /* 05 编译 — 128 BPM: techno pulse, typing, data blips; a red buzz for each BLOCKED */
  f5(m) {
    const g = grid(128); const BAR = g.b * 4;
    for (let i = 0; i < 40; i++) m.tick(0.05 + i * 0.022, { vel: 0.18 });
    for (let t = 0; t < 15 - 0.2; t += g.b) { m.kick(t, { vel: t < BAR ? 0.5 : 0.9 }); m.hat(t + g.b / 2, { vel: 0.3 }); }
    for (let t = BAR; t < 14.5; t += g.s) m.hat(t, { vel: 0.08, decay: 0.015, pan: -0.4 });
    for (let i = 0; i < 10; i++) m.blip(0.8 + i * 0.07, { f: 1200 + i * 110, vel: 0.12 });
    const bd = BAR + 0.55;
    m.glitch(bd, { dur: 0.25, vel: 0.6 }); m.stab(bd, [P.D3, P.D3 + 1], { vel: 0.5, cutoff: 800, dur: 0.6 }); m.sub(bd, { f: 46, dur: 0.6, vel: 0.8 });
    const flip = BAR + g.b * 2.5;
    m.sweep(flip, flip + 0.3, { f0: 5000, f1: 200, vel: 0.35, shape: 'fall' });
    m.stab(flip + 0.35, [P.D4, P.A4, P.D5], { vel: 0.45, cutoff: 5000 });
    for (let i = 0; i < 10; i++) m.blip(BAR * 2 + 0.05 + i * g.s * 0.6, { f: 1800 + (i % 5) * 200, vel: 0.14, pan: -0.5 + i * 0.1 });
    for (let i = 0; i < 4; i++) m.blip(BAR * 3 + 0.05 + i * g.s, { f: 900 + i * 300, vel: 0.2 });
    m.stab(BAR * 3 + 0.6, [P.E4, P.B4, P.E5], { vel: 0.45, cutoff: 5000 });
    m.glitch(BAR * 3 + 1.0, { dur: 0.22, vel: 0.5 }); m.sub(BAR * 3 + 1.0, { f: 46, dur: 0.5, vel: 0.7 });
    for (let i = 0; i < 7; i++) m.bell(BAR * 4 + 0.1 + i * g.s, [P.D5, P.E5, P.Fs5, P.A5, P.B5, P.D6, P.D6 + 2][i], { vel: 0.2, dur: 0.5 });
    for (let i = 0; i < 4; i++) { const t = BAR * 5 + 0.1 + i * g.b * 0.75; m.stab(t, [P.D4 + i * 2, P.A4 + i * 2], { vel: 0.35, cutoff: 3000, dur: 0.3 }); for (let j = 0; j < 8; j++) m.blip(t + 0.05 + j * 0.06, { f: 2400 + j * 80, vel: 0.06 }); }
    m.sweep(BAR * 6, BAR * 6 + 1.4, { f0: 300, f1: 6000, vel: 0.35 });
    for (let i = 0; i < 9; i++) m.tick(BAR * 6 + 0.05 + i * g.s, { vel: 0.3 });
    m.taiko(BAR * 7, { vel: 0.8, pitch: 60, decay: 0.4 });
    m.stab(BAR * 7 + 1.0, [P.D4, P.Fs4, P.A4, P.D5], { vel: 0.6, cutoff: 6000, dur: 0.9 });
    m.gong(BAR * 7 + 1.0, { vel: 0.4, f0: 147, dur: 1.2, swell: 0.01 });
    m.sub(BAR * 7 + 1.0, { f: 73.4, dur: 0.85, vel: 0.8 });
  },

  /* 06 八维 — 96 BPM: guzheng and paper — cards dealt, petals unfolding, one low note for the FAIL */
  f6(m) {
    const g = grid(96);
    m.pad(0, 15, [P.D3, P.A3, P.Fs4], { vel: 0.05 });
    for (let i = 0; i < 5; i++) m.sweep(i * g.s * 1.5, i * g.s * 1.5 + 0.5, { f0: 300, f1: 1500, vel: 0.12, shape: 'swell' });
    m.gong(0.5, { vel: 0.35, f0: 110, dur: 2.5 });
    for (let t = 2.5; t < 13; t += g.b) { m.kick(t, { vel: 0.45, pitch: 46, click: 0.2 }); if (Math.round((t - 2.5) / g.b) % 2) m.clapper(t, { vel: 0.3 }); }
    for (let t = 2.5; t < 13; t += g.s * 2) m.hat(t + g.s, { vel: 0.1, pan: 0.3 });
    for (let i = 0; i < 6; i++) { const t = 2.6 + i * g.s * 2; m.sweep(t, t + 0.18, { f0: 2000, f1: 6000, vel: 0.15, shape: 'swell' }); m.pluck(t + 0.25, [P.D4, P.E4, P.Fs4, P.A4, P.B4, P.D5][i], { vel: 0.45 }); }
    m.sweep(5.7, 6.3, { f0: 300, f1: 5000, vel: 0.25 });
    ['PASS', 'FAIL', 'INCONCLUSIVE', 'PASS', 'INCONCLUSIVE', 'PASS', 'PASS', 'PASS'].forEach((j, i) => {
      const t = 6.3 + i * g.s * 1.5;
      m.sweep(t, t + 0.25, { f0: 600, f1: 3000, vel: 0.12, shape: 'swell' });
      if (j === 'FAIL') m.pluck(t, P.D3, { vel: 0.6, bend: -1, bendAt: 0.1 });
      else m.bell(t, [P.D5, 0, P.A4, P.Fs5, P.B4, P.A5, P.B5, P.D6][i], { vel: j === 'PASS' ? 0.25 : 0.15 });
    });
    m.sub(10.6, { f: 55, dur: 2, vel: 0.5 }); m.gong(10.6, { vel: 0.4, f0: 82, dur: 2.5 });
    m.taiko(10.9, { vel: 0.7, pitch: 50, decay: 0.6 });
    [11.525, 12.15].forEach((t) => m.pluck(t, P.B3, { vel: 0.4 }));
    [13.1, 13.1 + g.s, 13.1 + g.s * 2].forEach((t, i) => { m.taiko(t, { vel: 0.6 + i * 0.1, pitch: 66 - i * 4, decay: 0.3 }); m.pluck(t, [P.D4, P.A4, P.D5][i], { vel: 0.5 }); });
    m.gong(13.6, { vel: 0.25, f0: 147, dur: 1.4 });
  },

  /* 07 境 × 编译 — 128 BPM: the full kit, hits on every word, then one line and a ring */
  f7(m) {
    const g = grid(128); const BAR = g.b * 4;
    for (let i = 0; i < 4; i++) { const t = i * g.b; m.kick(t, { vel: 1 }); m.stab(t, [P.D3 + i * 2, P.A3 + i * 2], { vel: 0.5, cutoff: 5000 }); m.sub(t, { f: [73.4, 82.4, 92.5, 110][i], dur: 0.4, vel: 0.6 }); }
    for (let i = 0; i < 8; i++) { const t = BAR + i * g.b / 2; m.taiko(t, { vel: 0.6 + (i % 2) * 0.2, pitch: 62 + (i % 4) * 3, decay: 0.2 }); m.pluck(t, [P.D4, P.E4, P.Fs4, P.A4, P.B4, P.D5, P.E5, P.Fs5][i], { vel: 0.5, pan: -0.6 + i * 0.17 }); }
    for (let t = 0; t < BAR * 4; t += g.b / 2) m.hat(t + g.b / 4, { vel: 0.18 });
    m.sweep(BAR * 2, BAR * 3, { f0: 300, f1: 8000, vel: 0.4 });
    for (let i = 0; i < 6; i++) m.bell(BAR * 2 + i * g.s * 1.2, [P.D5, P.Fs5, P.A5, P.B5, P.D6, P.D6 + 4][i], { vel: 0.25 });
    for (let i = 0; i < 4; i++) { const t = BAR * 3 + i * g.b; m.kick(t, { vel: 1 }); m.sub(t, { f: 55, dur: 0.4, vel: 0.7, glide: 0.5 }); m.stab(t, [P.A3, P.E4], { vel: 0.4, cutoff: 3000 }); }
    m.gong(BAR * 4, { vel: 0.6, f0: 98, dur: 3 });
    for (let t = BAR * 4; t < BAR * 7; t += g.b) { m.kick(t, { vel: 0.85 }); m.hat(t + g.b / 2, { vel: 0.3 }); }
    for (let t = BAR * 4 + g.b; t < BAR * 7; t += g.b * 2) m.clapper(t, { vel: 0.45 });
    for (let i = 0; i < 5; i++) m.pluck(BAR * 4 + 0.2 + i * g.b * 0.75, [P.D4, P.Fs4, P.A4, P.B4, P.D5][i], { vel: 0.55 });
    for (let i = 0; i < 3; i++) { const t = BAR * 5 + g.b * 2 + i * g.b; m.taiko(t, { vel: 0.9, pitch: 56, decay: 0.4 }); m.stab(t, [P.D4, P.A4, P.D5 + i * 2], { vel: 0.4, cutoff: 4000, dur: 0.5 }); }
    m.sweep(BAR * 6, BAR * 7 + g.b, { f0: 200, f1: 9000, vel: 0.5 });
    const close = BAR * 7 + g.b;
    m.taiko(close, { vel: 1.25, pitch: 46, decay: 1.0 }); m.gong(close, { vel: 0.8, f0: 98, dur: 2.5, swell: 0.01 }); m.sub(close, { f: 73.4, dur: 1.8, vel: 0.9, glide: 1 });
    [P.D4, P.Fs4, P.A4, P.B4, P.D5].forEach((n, i) => m.pluck(close + g.b + i * g.s, n, { vel: 0.45, pan: -0.4 + i * 0.2, send: 0.55 }));
  },

  /* opening card */
  title(m) {
    m.pad(0, 3, [P.D3, P.A3, P.D4], { vel: 0.07 });
    m.gong(0.35, { vel: 0.45, f0: 98, dur: 2.6 });
    m.pluck(0.35, P.D4, { vel: 0.6, dur: 2.5 });
    m.pluck(1.0, P.A4, { vel: 0.4 });
  },
  /* end slate */
  slate(m) {
    m.pad(0, 4, [P.D3, P.A3, P.Fs4], { vel: 0.06 });
    [P.D4, P.E4, P.Fs4, P.A4, P.B4, P.D5, P.E5].forEach((n, i) => m.pluck(0.2 + i * 0.08, n, { vel: 0.35, pan: -0.6 + i * 0.2 }));
    m.gong(0.2, { vel: 0.3, f0: 147, dur: 3.5 });
  },
};

// silent breaths before the hits — onetake's verifier wants >= 15 % quiet, and the hits land harder for it
FILMS.f2.gaps = [[1.5, 1.98], [3.45, 3.98], [6.95, 7.48], [12.95, 13.48], [14.6, 15]];
FILMS.f3.gaps = [[1.45, 1.86], [5.86, 6.08], [7.0, 7.48], [10.6, 11.23], [13.6, 13.98], [14.6, 15]];
FILMS.f4.gaps = [[0.85, 1.24], [4.6, 4.98], [12.1, 12.58], [14.6, 15]];
FILMS.f5.gaps = [[2.2, 2.42], [3.45, 3.74], [5.18, 5.62], [7.15, 7.49], [8.88, 9.37], [10.78, 11.25], [13.7, 14.12]];
FILMS.f6.gaps = [[2.02, 2.48], [5.86, 6.28], [8.4, 8.8], [10.12, 10.58], [12.62, 13.08], [14.6, 15]];
FILMS.f7.gaps = [[1.6, 1.86], [3.4, 3.74], [5.3, 5.62], [7.1, 7.49], [8.92, 9.37], [13.0, 13.58], [14.7, 15]];
FILMS.title.duration = 3;
FILMS.slate.duration = 4;

export { FILMS, P, grid };

const ids = process.argv.slice(2);
if (ids.length) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of ids) {
    const spec = FILMS[id];
    if (!spec) { console.error('unknown film', id); process.exit(1); }
    const m = createMix(spec.duration || 15);
    spec(m);
    const r = m.write(path.join(OUT, `${id}.wav`), { gaps: spec.gaps || [] });
    console.log(`${id}.wav  quiet ${(r.quietRatio * 100).toFixed(1)} %  peak ${r.peakDb.toFixed(1)} dBFS`);
  }
}
