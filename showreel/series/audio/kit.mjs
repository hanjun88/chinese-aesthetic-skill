// Procedural instrument kit for the series — no samples, every sound synthesised.
// Traditional voices (古筝 Karplus–Strong, 太鼓, 梆子, 拍板, 锣) come from 一气呵成's synth;
// the electronic voices (kick, hats, stabs, FM bells, glitches) are new.

import fs from 'node:fs';

export const SR = 48000;
export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function createMix(duration, seed = 1234567) {
  const N = Math.ceil(duration * SR);
  const dryL = new Float32Array(N), dryR = new Float32Array(N);
  const sendL = new Float32Array(N), sendR = new Float32Array(N);
  let s = seed >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const panLR = (pan) => [Math.cos((pan + 1) * Math.PI / 4), Math.sin((pan + 1) * Math.PI / 4)];
  const add = (i, l, r, send = 0) => {
    if (i < 0 || i >= N) return;
    dryL[i] += l; dryR[i] += r; sendL[i] += l * send; sendR[i] += r * send;
  };
  const voice = (t, dur, fn, { pan = 0, send = 0.2, vel = 1 } = {}) => {
    const [gl, gr] = panLR(pan);
    const s0 = Math.round(t * SR), n = Math.round(dur * SR);
    for (let k = 0; k < n; k++) {
      const y = fn(k / SR, k) * vel;
      add(s0 + k, y * gl, y * gr, send);
    }
  };

  const kit = {
    N, rnd,
    /* 古筝 guzheng — Karplus–Strong, optional bend */
    pluck(t, midi, { vel = 0.5, pan = 0, dur = 2.4, bend = 0, bendAt = 0.12, send = 0.35, bright = 0.5 } = {}) {
      const [gl, gr] = panLR(pan);
      for (const detune of [0, 0.07]) {
        const f0 = mtof(midi + detune);
        let len = SR / f0;
        const size = Math.ceil(SR / mtof(midi - 2)) + 4;
        const buf = new Float32Array(size);
        for (let k = 0; k < size; k++) buf[k] = rnd() * (k < len ? 1 : 0);
        let prev = 0, w = 0;
        const s0 = Math.round(t * SR), n = Math.round(dur * SR);
        const damp = 0.996 - (midi - 50) * 0.0004;
        for (let k = 0; k < n; k++) {
          const tt = k / SR;
          const b = bend ? bend * Math.min(Math.max((tt - bendAt) / 0.18, 0), 1) : 0;
          len = SR / (f0 * Math.pow(2, b / 12));
          const rp = w - len, ri = Math.floor(rp), fr = rp - ri;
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
    },
    /* 太鼓 */
    taiko(t, { vel = 1, pitch = 62, decay = 0.55, pan = 0, send = 0.25 } = {}) {
      let ph = 0, lp = 0;
      voice(t, decay * 3, (tt) => {
        const f = pitch + pitch * 2.4 * Math.exp(-tt / 0.03);
        ph += 2 * Math.PI * f / SR;
        const body = Math.sin(ph) * Math.exp(-tt / decay) + 0.35 * Math.sin(ph * 1.51) * Math.exp(-tt / (decay * 0.4));
        lp += 0.25 * (rnd() - lp);
        return Math.tanh((body * 1.15 + lp * Math.exp(-tt / 0.018) * 1.4) * 1.4) * 0.62;
      }, { pan, send, vel });
    },
    /* 梆子 woodblock */
    woodblock(t, { vel = 0.4, f = 1150, pan = 0.25, send = 0.12 } = {}) {
      voice(t, 0.09, (tt) => ((Math.sin(2 * Math.PI * f * tt) * 0.8 + Math.sin(2 * Math.PI * f * 1.58 * tt) * 0.35) * Math.exp(-tt / 0.018) + rnd() * Math.exp(-tt / 0.0015) * 0.4) * 0.5, { pan, send, vel });
    },
    /* 拍板 clapper */
    clapper(t, { vel = 0.6, send = 0.55, pan = 0 } = {}) {
      let b1 = 0, b2 = 0;
      voice(t, 0.35, (tt) => {
        const env = [0, 0.009, 0.019].reduce((acc, o) => acc + (tt >= o ? Math.exp(-(tt - o) / 0.006) : 0), 0) + 0.5 * Math.exp(-tt / 0.07);
        const x = rnd();
        b1 += 0.32 * (x - b1); b2 += 0.32 * (b1 - b2);
        return ((x - b2) * 0.7 + Math.sin(2 * Math.PI * 820 * tt) * 0.25) * env * 0.45;
      }, { pan, send, vel });
    },
    /* 锣 gong */
    gong(t, { vel = 0.6, f0 = 98, dur = 4, swell = 0.05, send = 0.5 } = {}) {
      const parts = [[1, 1], [1.47, 0.6], [1.98, 0.55], [2.43, 0.4], [2.97, 0.32], [3.52, 0.22], [4.21, 0.16], [5.1, 0.1]];
      voice(t, dur, (tt) => {
        let y = 0;
        parts.forEach(([r, a], j) => {
          y += a * Math.sin(2 * Math.PI * f0 * r * (1 - 0.012 * Math.exp(-tt / 0.8)) * tt + j) * (1 + 0.25 * Math.sin(2 * Math.PI * (0.7 + j * 0.37) * tt)) * Math.exp(-tt / (dur * (0.5 - j * 0.04)));
        });
        return y * Math.min(tt / swell, 1) * 0.16;
      }, { send, vel });
    },
    /* sub bass with glide */
    sub(t, { f = 55, dur = 1, vel = 0.5, glide = 0 } = {}) {
      let ph = 0;
      voice(t, dur, (tt) => {
        ph += 2 * Math.PI * f * (1 + glide * Math.exp(-tt / 0.08)) / SR;
        const env = Math.min(tt / 0.004, 1) * Math.exp(-tt / (dur * 0.45)) * Math.min((dur - tt) / 0.03, 1);
        return Math.tanh(Math.sin(ph) * 1.8) * env * 0.5;
      }, { send: 0, vel });
    },
    /* electronic kick */
    kick(t, { vel = 1, pitch = 48, decay = 0.32, click = 0.6 } = {}) {
      let ph = 0;
      voice(t, decay * 2.2, (tt) => {
        ph += 2 * Math.PI * (pitch + pitch * 4 * Math.exp(-tt / 0.025)) / SR;
        return Math.tanh(Math.sin(ph) * 2.2) * Math.exp(-tt / decay) * 0.7 + rnd() * Math.exp(-tt / 0.002) * click * 0.3;
      }, { send: 0.02, vel });
    },
    /* hats: high-passed noise */
    hat(t, { vel = 0.3, decay = 0.035, pan = 0.3, open = false } = {}) {
      let prev = 0;
      voice(t, open ? 0.3 : decay * 4, (tt) => {
        const x = rnd(); const hp = x - prev; prev = x;
        return hp * Math.exp(-tt / (open ? 0.09 : decay)) * 0.5;
      }, { pan, send: 0.08, vel });
    },
    snare(t, { vel = 0.7, pan = 0, send = 0.3 } = {}) {
      let ph = 0, lp = 0;
      voice(t, 0.35, (tt) => {
        ph += 2 * Math.PI * (190 + 80 * Math.exp(-tt / 0.02)) / SR;
        lp += 0.5 * (rnd() - lp);
        return (Math.sin(ph) * Math.exp(-tt / 0.06) * 0.6 + lp * Math.exp(-tt / 0.11) * 0.7) * 0.6;
      }, { pan, send, vel });
    },
    /* saw stab with a closing filter */
    stab(t, midis, { vel = 0.4, dur = 0.35, cutoff = 4000, pan = 0, send = 0.3 } = {}) {
      const phs = midis.map(() => 0);
      let lp1 = 0, lp2 = 0;
      voice(t, dur, (tt) => {
        let x = 0;
        midis.forEach((m, j) => {
          for (const d of [-0.08, 0.08]) {
            phs[j] = (phs[j] + mtof(m + d) / SR) % 1;
            x += (phs[j] * 2 - 1) * 0.25;
          }
        });
        const fc = 200 + cutoff * Math.exp(-tt / (dur * 0.35));
        const g = 1 - Math.exp(-2 * Math.PI * fc / SR);
        lp1 += g * (x - lp1); lp2 += g * (lp1 - lp2);
        return lp2 * Math.min(tt / 0.003, 1) * Math.exp(-tt / (dur * 0.6)) * 0.5;
      }, { pan, send, vel });
    },
    /* FM bell */
    bell(t, midi, { vel = 0.3, dur = 1.2, ratio = 3.5, index = 2.5, pan = 0, send = 0.4 } = {}) {
      const f = mtof(midi);
      voice(t, dur, (tt) => Math.sin(2 * Math.PI * f * tt + index * Math.exp(-tt / 0.25) * Math.sin(2 * Math.PI * f * ratio * tt)) * Math.exp(-tt / (dur * 0.35)) * Math.min(tt / 0.002, 1) * 0.4, { pan, send, vel });
    },
    /* data blip */
    blip(t, { f = 1800, vel = 0.2, dur = 0.05, pan = 0 } = {}) {
      voice(t, dur, (tt) => Math.sign(Math.sin(2 * Math.PI * f * tt)) * Math.exp(-tt / (dur * 0.3)) * 0.25, { pan, send: 0.1, vel });
    },
    /* digital glitch: bit-crushed, sample-held noise burst */
    glitch(t, { dur = 0.12, vel = 0.4, hold = 40, pan = 0 } = {}) {
      let held = 0;
      voice(t, dur, (tt, k) => {
        if (k % hold === 0) held = Math.round(rnd() * 4) / 4;
        return held * 0.4 * (1 - tt / dur);
      }, { pan, send: 0.05, vel });
    },
    /* filtered noise sweep */
    sweep(t0, t1, { f0 = 400, f1 = 4000, vel = 0.3, shape = 'rise', q = 0.6, pan0 = -0.4, pan1 = 0.4, send = 0.3 } = {}) {
      const s0 = Math.round(t0 * SR), n = Math.round((t1 - t0) * SR);
      let lo = 0, bp = 0;
      for (let k = 0; k < n; k++) {
        const u = k / n;
        const f = f0 * Math.pow(f1 / f0, u);
        const g = 2 * Math.sin(Math.PI * Math.min(f, SR / 6) / SR);
        lo += g * bp; const hi = rnd() - lo - q * bp; bp += g * hi;
        const env = shape === 'rise' ? Math.pow(u, 2.2) : shape === 'fall' ? Math.pow(1 - u, 1.5) : Math.sin(Math.PI * u) ** 2;
        const [gl, gr] = panLR(pan0 + (pan1 - pan0) * u);
        add(s0 + k, bp * env * vel * gl, bp * env * vel * gr, send);
      }
    },
    /* soft pad: detuned sines */
    pad(t0, t1, midis, { vel = 0.08, send = 0.5 } = {}) {
      voice(t0, t1 - t0, (tt) => {
        const u = tt / (t1 - t0);
        const env = Math.min(u / 0.2, 1) * Math.min((1 - u) / 0.25, 1);
        return midis.reduce((acc, m, j) => acc + Math.sin(2 * Math.PI * mtof(m) * tt * (1 + 0.002 * j)) * 0.3, 0) * env;
      }, { send, vel });
    },
    /* typing / relay click */
    tick(t, { vel = 0.2, pan = 0 } = {}) {
      voice(t, 0.015, (tt) => rnd() * Math.exp(-tt / 0.002) * 0.6, { pan, send: 0.05, vel });
    },

    /** Freeverb-style reverb, sum, soft-clip, normalise, write 16-bit WAV. */
    write(file, { wet = 1.5, fadeOut = 0.3, peakDb = -4.5, gaps = [] } = {}) {
      const reverb = (input, offset) => {
        const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((d) => Math.round((d + offset) * SR / 44100));
        const aps = [556, 441, 341, 225].map((d) => Math.round((d + offset) * SR / 44100));
        const out = new Float32Array(N);
        for (const d of combs) {
          const buf = new Float32Array(d); let idx = 0, store = 0;
          for (let i = 0; i < N; i++) {
            const y = buf[idx]; store = y * 0.7 + store * 0.3;
            buf[idx] = input[i] * 0.015 + store * 0.84; idx = (idx + 1) % d; out[i] += y;
          }
        }
        for (const d of aps) {
          const buf = new Float32Array(d); let idx = 0;
          for (let i = 0; i < N; i++) {
            const b = buf[idx]; const y = -out[i] + b;
            buf[idx] = out[i] + b * 0.5; idx = (idx + 1) % d; out[i] = y;
          }
        }
        return out;
      };
      const wl = reverb(sendL, 0), wr = reverb(sendR, 23);
      const L = new Float32Array(N), R = new Float32Array(N);
      let peak = 1e-9;
      for (let i = 0; i < N; i++) {
        const t = i / SR;
        let fade = Math.min(1, (duration - t) / fadeOut, t / 0.004);
        // breaths: true silence before a hit, 25 ms ramps either side (onetake's 'quiet' leg wants >= 15 %)
        for (const [g0, g1] of gaps) if (t > g0 - 0.025 && t < g1 + 0.025) fade *= Math.min(1, Math.max(0, (g0 - t) / 0.025), Math.max(0, (t - g1) / 0.025));
        L[i] = Math.tanh((dryL[i] + wl[i] * wet) * 1.1) * fade;
        R[i] = Math.tanh((dryR[i] + wr[i] * wet) * 1.1) * fade;
        peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
      }
      const gain = Math.pow(10, peakDb / 20) / peak;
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
      fs.writeFileSync(file, Buffer.concat([hdr, data]));
      // same measure as onetake verify_promo: 1/12 s windows below -40 dB, and the sample peak
      const n = 4000; let quiet = 0, tot = 0, pk = 0;
      for (let i = 0; i + n < N; i += n) {
        let acc = 0;
        for (let j = i; j < i + n; j++) { const a = L[j] * gain, b = R[j] * gain; acc += a * a + b * b; pk = Math.max(pk, Math.abs(a), Math.abs(b)); }
        if (20 * Math.log10(Math.sqrt(acc / (2 * n)) + 1e-9) < -40) quiet++;
        tot++;
      }
      return { quietRatio: quiet / tot, peakDb: 20 * Math.log10(pk) };
    },
  };
  return kit;
}
