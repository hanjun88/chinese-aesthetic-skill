// 一气呵成 · In One Breath — the score.
// Single source of truth for timing, shared by the picture (src/main.js) and the
// soundtrack (audio/synth.mjs). Every cut, hit and note lands on this grid.
//
// 80 BPM sits inside the skill's 60–90 BPM range (lib/video-motion-engine.js);
// the energy comes from 16th-note subdivisions over a half-time feel, not from tempo.

export const BPM = 80;
export const BEAT = 60 / BPM; // 0.75 s
export const SIXTEENTH = BEAT / 4; // 0.1875 s
export const BARS = 5;
export const DURATION = BARS * 4 * BEAT; // 15.0 s
export const FPS = 60;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/** Time of beat `b` (1-indexed) plus `s` sixteenths. */
export const beat = (b, s = 0) => (b - 1) * BEAT + s * SIXTEENTH;

// D 宫 pentatonic: 宫 商 角 徵 羽 = D E F# A B (MIDI numbers, octave 4).
export const PENTATONIC = [
  { name: '宫', roman: 'GONG', midi: 62 },
  { name: '商', roman: 'SHANG', midi: 64 },
  { name: '角', roman: 'JUE', midi: 66 },
  { name: '徵', roman: 'ZHI', midi: 69 },
  { name: '羽', roman: 'YU', midi: 71 },
];

// 起承转合 — four movements of Chinese narrative structure, mapped onto bars.
// Emotional peaks land on 60 % (9.0 s) and 80 % (12.0 s), as in the skill's
// EMOTION_CURVE_TEMPLATE.
export const CHAPTERS = [
  { id: '01', zh: '弦', en: 'STRING', t: 0 },
  { id: '02', zh: '山', en: 'MOUNTAIN', t: beat(4) },
  { id: '03', zh: '水', en: 'WATER', t: beat(9) },
  { id: '04', zh: '风', en: 'WIND', t: beat(10) },
  { id: '05', zh: '烟', en: 'SMOKE', t: beat(12) },
  { id: '06', zh: '云', en: 'CLOUD', t: beat(13) },
  { id: '07', zh: '光', en: 'LIGHT', t: beat(14) },
  { id: '08', zh: '势', en: 'MOMENTUM', t: beat(15) },
  { id: '09', zh: '圆', en: 'CIRCLE', t: beat(17) },
];

export const CUES = {
  // I 弦 — one line, plucked, splits into five strings
  drawStart: 0,
  drawEnd: beat(1, 3.7),
  pluck: beat(2),
  split: beat(3),
  strings: [beat(3), beat(3, 1), beat(3, 2), beat(3, 3), beat(4)],
  // II 山 — strings become ridges, the world flips to paper
  morph: beat(4),
  flipToPaper: beat(5),
  titleIn: beat(5),
  riverIn: beat(6),
  titleOut: beat(7, 2),
  push: beat(7),
  dive: beat(8),
  // III 水 风 烟 — the river becomes a field of lines
  flipToInk: beat(9),
  gust: beat(10),
  drop: beat(11),
  smoke: beat(12),
  // IV 云 光 — climax at 60 %
  clouds: beat(13),
  moon: beat(14),
  // V 势 — five characters, accelerating cuts (2,2,1,1,1 sixteenths)
  montage: [beat(15), beat(15, 2), beat(16), beat(16, 1), beat(16, 2)],
  collapse: beat(16, 3),
  // VI 圆 — circle at 80 %, seal, name
  circle: beat(17),
  seal: beat(18),
  name: beat(18, 2),
  tagline: beat(19),
  shimmer: beat(20),
  end: DURATION,
};

// Accent hits that drive camera shake / zoom punch in picture and the big drums in sound.
export const HITS = [
  { t: CUES.pluck, amp: 0.35 },
  { t: CUES.flipToPaper, amp: 1.0 },
  { t: CUES.flipToInk, amp: 0.9 },
  { t: CUES.drop, amp: 0.45 },
  { t: CUES.clouds, amp: 1.0 },
  { t: CUES.circle, amp: 1.0 },
  { t: CUES.seal, amp: 0.7 },
];
