#!/usr/bin/env node
// QA gate: run this skill's own engines against the reel.
//   node showreel/qa.mjs   (after rendering, also measures the MP4 with ffmpeg)

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { colorEngine, clicheDetector, videoMotionEngine, fullAssessment } from '../lib/index.js';
import { PALETTE } from './src/palette.js';
import { BPM, DURATION, FPS, CUES } from './src/score.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const hex = Object.values(PALETTE).map((c) => c.hex);
const line = (s = '') => console.log(s);

line('一气呵成 · QA gate (lib/ engines)\n');

// 1. palette — 五方正色 / 君臣佐使 / no pure red, no bright gold
const color = colorEngine.validateColorScheme(hex, { main: 0.72, secondary: 0.2, accent: 0.05 });
line(`color      ${color.pass ? 'PASS' : 'FAIL'}  score ${color.score}/10  avg S ${(color.avgSaturation * 100).toFixed(0)}%  ${color.violations.map((v) => v.message).join('; ') || 'no violations'}`);

// 2. measured gold / seal coverage from the rendered video (sampled frames)
const mp4 = path.join(ROOT, 'out', 'qi-showreel.mp4');
let measured = null;
let raw = null;
try { if (fs.existsSync(mp4)) raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', mp4, '-vf', 'fps=4,scale=240:135', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { line('measured   (video not readable yet — render first)'); }
if (raw) {
  const px = 240 * 135, frames = raw.length / (px * 3);
  let gold = 0, seal = 0, total = 0, satSum = 0;
  for (let i = 0; i < raw.length; i += 3) {
    const r = raw[i] / 255, g = raw[i + 1] / 255, b = raw[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    const s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
    satSum += s; total++;
    if (r > 0.55 && g > 0.42 && b < 0.4 && r - b > 0.3) gold++;
    if (r > 0.45 && g < 0.25 && b < 0.25) seal++;
  }
  measured = { frames, goldPct: (100 * gold) / total, sealPct: (100 * seal) / total, avgSat: satSum / total };
  line(`measured   ${frames} frames @4fps  gold ${measured.goldPct.toFixed(2)}% (cap 18%)  seal ${measured.sealPct.toFixed(3)}% (cap 2%)  mean S ${(measured.avgSat * 100).toFixed(0)}% (cap 50%)`);
}

// 3. cliché detector — 国潮 / 古装 / 仿古 / AI 国风
const cliche = clicheDetector.detectCliches({
  colors: hex,
  patternCoverage: 0,
  hasBrushTitle: false, // titles are set in 宋体 (Noto Serif SC), not brush script
  hasPatternBorder: false,
  hasBounceParticles: false, // every curve is a cubic-bezier; no bounce, no linear
  hasRoyalAbuse: false,
  hasWesternSymbols: false,
});
line(`cliché     ${cliche.pass ? 'PASS' : 'FAIL'}  score ${cliche.overallScore.toFixed(2)} (0 = none)  types: ${cliche.clicheTypes.join(', ') || 'none'}`);

// 4. video motion engine — rhythm / BPM / camera / emotion peaks
const shots = [CUES.morph, CUES.flipToInk - CUES.morph, CUES.clouds - CUES.flipToInk, CUES.montage[0] - CUES.clouds, CUES.circle - CUES.montage[0], DURATION - CUES.circle];
const motion = videoMotionEngine.assessVideoMotion({
  durationSec: DURATION, fps: FPS, resolution: '1920x1080', cameraMotion: 'dolly_forward',
  avgShotDurationSec: DURATION / shots.length, transitionType: 'hard-cut', bpm: BPM,
  motionMagnitudeMean: 4.2, parallaxMax: 2.4, colorTempWarmRatio: 0.15, brightnessStd: 16,
});
line(`motion     ${motion.pass ? 'PASS' : 'REVIEW'}  score ${motion.score}  (${motion.level})`);
for (const d of motion.dimensions) line(`  ${d.pass ? '✓' : '·'} ${d.zhName.padEnd(8, '　')} ${d.score}/10  ${d.detail}`);
const rhythm = videoMotionEngine.calculateEditRhythm(BPM, shots.length);
line(`  engine rhythm at ${BPM} BPM: base ${rhythm.baseSec}s, tail ${rhythm.accelTail.penultimate}s → ${rhythm.accelTail.last}s; reel: ${shots.map((s) => s.toFixed(2)).join(' / ')}`);
line(`  emotion peaks at ${(100 * CUES.clouds / DURATION).toFixed(0)}% and ${(100 * CUES.circle / DURATION).toFixed(0)}% (template: 60% / 80%)`);

// 5. one-stop assessment of the end card composition
const full = fullAssessment({
  colors: hex, colorHierarchy: { main: 0.72, secondary: 0.2, accent: 0.05 },
  voidRatio: 0.82, brightnessRatio: 9, spatialLayers: 5, hasProgression: true, hasIncompleteFraming: true,
  hasTimeProgression: true, hasBreathingMotion: true, hasProgressiveReveal: true, darkPartHasColor: true,
  hasSoftShadow: true, hasBrushTitle: false, hasBounceParticles: false, patternCoverage: 0,
  aspectRatio: 16 / 9, lightAngle: 160, hasGodRay: true, // moon behind the clouds, light shafts in chapter IV
  materials: [{ type: 'paper', roughness: 0.9, metalness: 0 }, { type: 'stone', roughness: 0.85, metalness: 0 }], // 宣纸 + carved seal
  hasWearTraces: true, // fibre in the paper, chipped edges of the seal
  animations: [
    { type: 'cloud', duration: 4500, easing: 'ease-in-out' }, { type: 'water', duration: 3000, easing: 'ease-out' },
    { type: 'smoke', duration: 3000, easing: 'ease-in' }, { type: 'wind', duration: 3000, easing: 'ease-in-out' },
    { type: 'light', duration: 5000, easing: 'ease-in-out' },
  ],
  // a video has no interactions — the interaction dimension stays honestly low
});
line(`overall    ${full.overallPass ? 'PASS' : 'REVIEW'}  ${full.overallScore}/100  level: ${full.level}`);
line(`  ${full.coreAnswer}`);
for (const d of full.engines.chineseness.dimensions) line(`  ${d.score >= 6 ? '✓' : '·'} ${d.name} ${d.score}/10`);
if (motion.recommendations.length) {
  line('\nDeliberate deviations flagged by the engine:');
  for (const r of motion.recommendations) line(`  - ${r}`);
}
