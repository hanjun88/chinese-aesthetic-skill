#!/usr/bin/env node
// Runs this repo's own engines and writes what the films show — nothing is typed in by hand.
//   node showreel/series/data/extract-skill.mjs  → showreel/series/data/skill.json

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as E from '../../../lib/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const { colorEngine, clicheDetector, proportionEngine, spatialEngine, lightEngine, materialEngine, chineseness, videoMotionEngine, interactionEngine } = E;

// The same brief, twice: a 国潮/AI-国风 cliché, and the version the engines steer toward.
const cliche = {
  colors: ['#FF0000', '#FFD700', '#FF00FF', '#00FFFF'],
  patternCoverage: 0.45, hasBrushTitle: true, hasPatternBorder: true, hasBounceParticles: true,
  voidRatio: 0.12, brightnessRatio: 1.4, materials: [{ type: 'plastic', roughness: 0.15, metalness: 0.0 }],
};
const clean = {
  colors: ['#1A1A2E', '#E8E4D9', '#B8860B', '#2C3E50'],
  colorHierarchy: { main: 0.7, secondary: 0.2, accent: 0.05 },
  patternCoverage: 0, voidRatio: 0.62, brightnessRatio: 6, buildingToHumanRatio: 12, spatialLayers: 5,
  hasProgression: true, hasIncompleteFraming: true, hasSoftShadow: true, darkPartHasColor: true,
  hasGodRay: true, lightAngle: 150, hasPatina: true, hasTimeProgression: true, hasBreathingMotion: true,
  hasProgressiveReveal: true, aspectRatio: Math.SQRT2, hasThreePartComposition: true, eaveToColumnRatio: 0.4,
  materials: [{ type: 'wood', roughness: 0.7, metalness: 0.0 }, { type: 'stone', roughness: 0.9, metalness: 0.0 }],
  animations: [{ type: 'cloud', duration: 6000, easing: 'ease-in-out' }, { type: 'light', duration: 5000, easing: 'ease-in-out' }],
};

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]));

const out = {
  generatedBy: 'showreel/series/data/extract-skill.mjs',
  engineCount: E.ENGINE_COUNT,
  engines: E.ENGINES,
  color: {
    fiveDirections: colorEngine.FIVE_DIRECTION_COLORS,
    presets: colorEngine.listPresets().map((p) => {
      const s = colorEngine.generateColorScheme({ preset: p.key });
      return { key: p.key, name: p.name, mood: p.mood, palette: s.palette, ratio: s.ratio, pass: s.pass, score: s.validation.score };
    }),
    clicheValidation: colorEngine.validateColorScheme(cliche.colors, { main: 0.3, secondary: 0.3, accent: 0.4 }),
    ladder: colorEngine.generateSingleHueLadder({ hue: 210, steps: 7, saturation: 30 }),
  },
  cliche: {
    before: clicheDetector.detectCliches(cliche),
    after: clicheDetector.detectCliches(clean),
  },
  chineseness: {
    before: pick(chineseness.assessChineseness(cliche), ['score', 'level', 'coreAnswer', 'dimensions']),
    after: pick(chineseness.assessChineseness(clean), ['score', 'level', 'coreAnswer', 'dimensions']),
  },
  proportion: {
    classic: proportionEngine.listClassicRatios(),
    threePart: proportionEngine.listThreePartRatios(),
    recommended: proportionEngine.generateRecommendedProportions('palace'),
    validation: proportionEngine.validateProportions({ width: 1414, height: 1000, eaveToColumnRatio: 0.4, buildingToHumanRatio: 12 }),
  },
  spatial: spatialEngine.generateSpatialOrder({ sceneType: 'palace', width: 1920, height: 1080 }),
  light: lightEngine.listTimePresets().map((p) => ({ preset: p, plan: lightEngine.generateLighting({ timeOfDay: p.key ?? p.name ?? p }) })),
  material: materialEngine.listMaterialTypes().map((m) => ({ type: m, pbr: materialEngine.generateMaterial(m.key ?? m.type ?? m) })),
  interaction: { actions: interactionEngine.listActions(), fsm: interactionEngine.getFSM() },
  motion: {
    presets: videoMotionEngine.listMotionPresets(),
    emotionCurve: videoMotionEngine.EMOTION_CURVE_TEMPLATE,
    rhythm: videoMotionEngine.calculateEditRhythm(96, 7),
  },
};

fs.writeFileSync(path.join(here, 'skill.json'), JSON.stringify(out, null, 2));
console.log('wrote skill.json');
