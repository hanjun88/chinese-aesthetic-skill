#!/usr/bin/env python3
import math, struct, wave, os

SR = 44100
DUR = 15.0
NS = int(SR * DUR)
SEC_PER_BEAT = 60.0 / 126.0
SECS_PER_BAR = SEC_PER_BEAT * 4

samples = [0.0] * NS

def soft_clip(x, thresh=0.85):
    if x > thresh: return thresh + (x-thresh)*0.2
    if x < -thresh: return -thresh + (x+thresh)*0.2
    return x

# Basic house mix
for k in range(NS):
    t = k / SR
    beat_pos = t / SEC_PER_BEAT
    bar_pos = t / SECS_PER_BAR
    bar_idx = int(bar_pos) % 4
    t_in_beat = beat_pos % 1.0
    t_in_bar = bar_pos % 1.0
    # kick
    decay = math.exp(-t_in_beat * 12.0)
    kick = decay * math.sin(2*math.pi*58*(1-0.3*t_in_beat)*t_in_beat*SEC_PER_BEAT) + 0.14*math.exp(-t_in_beat*60)
    samples[k] += 0.3 * kick
    # hat
    sixteenth = int(t_in_beat * 4)
    t_in_hat = (t_in_beat*4)%1.0
    decayh = math.exp(-t_in_hat*40.0)
    noise = math.sin(t_in_hat*1389.7)*math.cos(t_in_hat*2741.3)
    samples[k] += 0.05 * decayh * noise
    # snare
    if int(beat_pos)%4 == 1 or int(beat_pos)%4 == 3:
        decays = math.exp(-t_in_beat*22)
        n = math.sin(t_in_beat*9871)*math.cos(t_in_beat*3221)
        b = math.sin(2*math.pi*230*t_in_beat*SEC_PER_BEAT)
        samples[k] += 0.12 * decays * (0.6*n+0.4*b)
    # bass
    notes = [65.4,51.9,58.3,49.0]
    bf = notes[bar_idx]
    samples[k] += 0.15 * math.sin(2*math.pi*bf*t) * 0.5
    # pad
    lfo = 0.5+0.5*math.sin(2*math.pi*0.07*t)
    totalp=0.0; det=[-0.05,-0.02,0,0.03,0.07]
    for d in det:
        f=52.3*(1+d)/4
        ph=2*math.pi*f*t
        saw=((ph%(2*math.pi))-math.pi)/math.pi
        totalp+=saw
    samples[k] += 0.04 * totalp/len(det)*lfo

prev=0; alpha=0.04
for k in range(NS):
    samples[k]=prev+alpha*(samples[k]-prev); prev=samples[k]
    samples[k]=soft_clip(samples[k])

audio16=[int(max(-0.95,min(0.95,s))*32767) for s in samples]
w = wave.open('/tmp/mg_audio.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(struct.pack('<%dh'%len(audio16),*audio16)); w.close()
import shutil
shutil.copy('/tmp/mg_audio.wav','/workspace/4472b619-e252-45e2-9183-21537772ec53/sessions/workspace_62c3285c-48fc-485d-887a-5b043334255f/tmp/mg_audio.wav')
print('ok')
