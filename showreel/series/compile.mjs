#!/usr/bin/env node
// Assemble 七则 · Seven Studies: title + 01–07 + slate → one reel.
// Each part is loudness-normalised on its own (−16 LUFS, −1.5 dBTP) so a quiet study
// doesn't sit under a loud one, then everything is joined with hard cuts on the frame.
//
//   node showreel/series/compile.mjs
//   → series/out/seven-studies.mp4, contact-sheet.jpg, poster.jpg

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SERIES = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(SERIES, 'out');
const PARTS = [
  ['title', path.join(OUT, 'title.mp4')],
  ['01', path.join(SERIES, '..', 'out', 'qi-showreel.mp4')],
  ['02', path.join(OUT, 'f2.mp4')],
  ['03', path.join(OUT, 'f3.mp4')],
  ['04', path.join(OUT, 'f4.mp4')],
  ['05', path.join(OUT, 'f5.mp4')],
  ['06', path.join(OUT, 'f6.mp4')],
  ['07', path.join(OUT, 'f7.mp4')],
  ['slate', path.join(OUT, 'slate.mp4')],
];

const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
const probe = (file) => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,nb_frames,r_frame_rate,width,height', '-of', 'json', file]).toString());

const tmp = path.join(OUT, 'parts');
fs.mkdirSync(tmp, { recursive: true });
const normed = [];
for (const [id, file] of PARTS) {
  if (!fs.existsSync(file)) throw new Error(`missing ${file} — render it first`);
  const p = probe(file);
  const v = p.streams.find((s) => s.codec_type === 'video');
  console.log(`${id.padEnd(6)} ${Number(p.format.duration).toFixed(3)} s  ${v.width}x${v.height}  ${v.r_frame_rate}  ${v.nb_frames} frames`);
  const out = path.join(tmp, `${id}.mp4`);
  // the series films take their soundtrack from out/<film>.wav (the latest mix); 01 keeps its own
  const wav = { '02': 'f2', '03': 'f3', '04': 'f4', '05': 'f5', '06': 'f6', '07': 'f7', title: 'title', slate: 'slate' }[id];
  const audioIn = wav ? ['-i', path.join(OUT, `${wav}.wav`), '-map', '0:v:0', '-map', '1:a:0'] : [];
  ff(['-i', file, ...audioIn, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000', '-ar', '48000', '-ac', '2',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', out]);
  normed.push(out);
}
// ship each study with its final, normalised soundtrack (picture untouched — stream copy)
for (const n of ['2', '3', '4', '5', '6', '7']) fs.copyFileSync(path.join(tmp, `0${n}.mp4`), path.join(OUT, `f${n}.mp4`));

const reel = path.join(OUT, 'seven-studies.mp4');
const inputs = normed.flatMap((f) => ['-i', f]);
const filter = normed.map((_, i) => `[${i}:v:0][${i}:a:0]`).join('') + `concat=n=${normed.length}:v=1:a=1[v][a]`;
ff([...inputs, '-filter_complex', filter, '-map', '[v]', '-map', '[a]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-tune', 'film', '-pix_fmt', 'yuv420p', '-r', '60',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
  '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', reel]);

// contact sheet: one representative frame from each study (+ title/slate)
const picks = [['title', 1.6], ['01', 4.4], ['02', 9.9], ['03', 4.2], ['04', 14.4], ['05', 10.9], ['06', 9.5], ['07', 14.6], ['slate', 2.5]];
const frames = [];
for (const [id, t] of picks) {
  const f = path.join(tmp, `sheet-${id}.png`);
  ff(['-ss', String(t), '-i', path.join(tmp, `${id}.mp4`), '-frames:v', '1', '-vf', 'scale=640:360', f]);
  frames.push(f);
}
ff([...frames.flatMap((f) => ['-i', f]), '-filter_complex', `${frames.map((_, i) => `[${i}:v]`).join('')}xstack=inputs=9:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0|0_h0+h3|w0_h0+h3|w0+w1_h0+h3`, '-q:v', '3', path.join(OUT, 'contact-sheet.jpg')]);
ff(['-ss', '14.6', '-i', path.join(tmp, '07.mp4'), '-frames:v', '1', '-q:v', '2', path.join(OUT, 'poster.jpg')]);

const r = probe(reel);
console.log(`\nseven-studies.mp4  ${Number(r.format.duration).toFixed(3)} s  ${(fs.statSync(reel).size / 1e6).toFixed(1)} MB`);
