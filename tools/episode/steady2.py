# STEADY short 1: timeline from voice lengths -> Remotion -> mix -> out/steady/steady2.mp4
import json, os, subprocess, sys, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
import pretty_midi as pm
VD = 'voices/steady2/voice'; SR = 24000; GAP = 0.32
LN = ["Today you'll learn 3 things that ruin your day.", "One. You check your phone first thing.", "Before you're even awake, your head is full of other people's stuff.", "Two. You skip breakfast and drink only coffee.", "Then you're tired and cranky by noon.", "Three. You wait to feel ready.", "You won't feel ready. Just start small.", "So here's what I do. Phone away for the first ten minutes.", "Eat something. Do two minutes of the thing you're avoiding.", "That's it. Small steps, every day.", "Follow for more."]
P = {0: [(1, 'a1.png', dict(z0=1.0, z1=1.1, cap='3 THINGS THAT RUIN YOUR DAY', fs=118, pops=[dict(k='star', x=900, y=560, delay=14)]))],
 1: [(1, 'a2.png', dict(z0=1.0, z1=1.1, num='1', cap='phone first', pops=[dict(k='zz', x=190, y=700, delay=12, r=-10)]))],
 2: [(1, 'a3.png', dict(z0=1.0, z1=1.1, cap="other people's stuff", fs=125, under='M200 330 C400 350 700 340 880 320', pops=[dict(k='bang', x=900, y=520, delay=16, r=8)]))],
 3: [(1, 'a4.png', dict(z0=1.0, z1=1.1, num='2', cap='only coffee', pops=[dict(k='x', x=260, y=1380, delay=14, s=1.2)]))],
 4: [(1, 'a5.png', dict(z0=1.0, z1=1.12, cap='cranky by noon', pops=[dict(k='bang', x=880, y=560, delay=14)]))],
 5: [(1, 'a6.png', dict(z0=1.0, z1=1.1, num='3', cap='waiting...', pops=[dict(k='q', x=880, y=1050, delay=16)]))],
 6: [(1, 'b1.png', dict(z0=1.0, z1=1.12, cap='start small', pops=[dict(k='arrow', x=300, y=1500, delay=14, r=-20), dict(k='star', x=880, y=520, delay=20)]))],
 7: [(1, 'b2.png', dict(z0=1.0, z1=1.1, cap='phone away', pops=[dict(k='check', x=860, y=1380, delay=18)]))],
 8: [(1, 'b3.png', dict(z0=1.0, z1=1.1, cap='eat something', pops=[dict(k='check', x=860, y=620, delay=14)])), (1, 'b4.png', dict(z0=1.0, z1=1.12, cap='2 minutes', pops=[dict(k='check', x=170, y=700, delay=14)]))],
 9: [(1, 'b5.png', dict(z0=1.0, z1=1.12, cap='small steps', pops=[dict(k='star', x=180, y=560, delay=14), dict(k='star', x=900, y=1350, delay=22, s=0.8)]))],
 10: [(1, 'b6.png', dict(z0=1.0, z1=1.1, cap='follow!', pops=[dict(k='heart', x=210, y=700, delay=12), dict(k='heart', x=880, y=620, delay=18, s=0.8)]))]}
def rd(p):
    sr, a = wavfile.read(p); a = a.astype(np.float32); a = a.mean(1) if a.ndim > 1 else a
    a /= (np.abs(a).max() + 1e-9) if a.dtype != np.int16 else 1
    if sr != SR:
        from scipy.signal import resample_poly; from math import gcd; g = gcd(sr, SR); a = resample_poly(a, SR // g, sr // g)
    return a
def path(i):
    for s in (f'{i:03d}.wav',): return f'{VD}/{s}'
vo = {i: rd(path(i)) for i in range(11)}
D = {i: len(vo[i]) / SR for i in vo}
shots, subs = [], []; t = 0.0; vstart = {}
for i in range(11):
    vstart[i] = t; sub = P[i]; tw = sum(w for w, _, _ in sub); tt = t
    for k, (w, img, ex) in enumerate(sub):
        d = D[i] * w / tw + (GAP if k == len(sub) - 1 else 0) + (0.9 if i == 10 and k == len(sub) - 1 else 0)
        shots.append(dict(id=f'l{i}_{k}', img=img, start=round(tt, 3), dur=round(d, 3), **{'z0': 1.0, 'z1': 1.1, **ex})); tt += d
    words = LN[i].split(); ch = [' '.join(words[j:j + 3]) for j in range(0, len(words), 3)]
    tot = sum(len(c) for c in ch); u = t
    for c in ch:
        d = D[i] * len(c) / tot; subs.append(dict(start=round(u, 3), dur=round(d, 3), text=c)); u += d
    t = tt
TOT = t
json.dump(dict(total=TOT, fps=30, shots=shots, subs=subs), open('src/videos/ledger1/timeline_steady2.json', 'w'))
print('total', round(TOT, 2), len(shots), 'shots')
if '--nosound' in sys.argv: sys.exit()
os.makedirs('/tmp/s2', exist_ok=True)
if not os.path.exists('/tmp/s2/video.mp4') or '--rerender' in sys.argv:
    subprocess.run(['npx', 'remotion', 'render', 'src/index.ts', 'Steady2', '/tmp/s2/video.mp4', '--browser-executable=/usr/bin/google-chrome', '--concurrency=2', '--crf=18'], check=True)
N = int((TOT + 0.2) * SR); rng = np.random.default_rng(7)
lp = lambda x, hi: lfilter(*butter(2, hi / (SR / 2), 'low'), x)
hp = lambda x, lo: lfilter(*butter(2, lo / (SR / 2), 'high'), x)
voice = np.zeros(N)
for i in range(11):
    a = vo[i]; a = hp(a, 70); a = a + 0.25 * lp(a, 220); a = np.tanh(a * 1.3) / np.tanh(1.3)
    s = int(vstart[i] * SR); voice[s:s + len(a)] += a * 0.95
# soft pops at cuts
sfx = np.zeros(N)
for k, s in enumerate(shots):
    if k == 0: continue
    x = np.arange(int(0.12 * SR)) / SR; pop = np.sin(2 * np.pi * (520 + 90 * (k % 3)) * x) * np.exp(-x * 38) * 0.5
    st = int(s['start'] * SR); sfx[st:st + len(pop)] += pop * 0.12
# music: warm lo-fi
m = pm.PrettyMIDI(initial_tempo=76); beat = 60 / 76
rh = pm.Instrument(program=4); bs = pm.Instrument(program=33); dr = pm.Instrument(program=0, is_drum=True); m.instruments += [rh, bs, dr]
prog = [(50, [62, 65, 69, 72]), (46, [58, 62, 65, 69]), (43, [55, 58, 62, 65]), (45, [57, 61, 64, 67])]
tt = 0; bar = 0
while tt < TOT:
    root, ch = prog[bar % 4]
    for p in ch: rh.notes.append(pm.Note(velocity=50, pitch=p, start=tt, end=tt + beat * 3.6))
    bs.notes.append(pm.Note(velocity=70, pitch=root - 12, start=tt, end=tt + beat * 1.6)); bs.notes.append(pm.Note(velocity=60, pitch=root - 12, start=tt + beat * 2.5, end=tt + beat * 3.4))
    for q in range(4):
        dr.notes.append(pm.Note(velocity=58 if q % 2 == 0 else 44, pitch=36 if q % 2 == 0 else 38, start=tt + q * beat, end=tt + q * beat + 0.1))
        dr.notes.append(pm.Note(velocity=30, pitch=42, start=tt + q * beat + beat / 2, end=tt + q * beat + beat / 2 + 0.05))
    tt += beat * 4; bar += 1
m.write('/tmp/s2/score.mid')
subprocess.run(['fluidsynth', '-ni', '-g', '0.7', '-r', str(SR), '-F', '/tmp/s2/music.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/tmp/s2/score.mid'], check=True, capture_output=True)
mus = rd('/tmp/s2/music.wav'); mus = np.pad(mus, (0, max(0, N - len(mus))))[:N]; mus = lp(mus, 3800)
duck = np.ones(N)
for i in range(11): duck[int(vstart[i] * SR):int((vstart[i] + D[i]) * SR)] = 0.4
duck = np.convolve(duck, np.ones(4800) / 4800, 'same'); fade = np.clip((TOT - np.arange(N) / SR) / 1.2, 0, 1)
mix = voice + sfx + mus * duck * 0.3 * fade
mix /= np.abs(mix).max() / 0.95; mix.astype(np.float32).tofile('/tmp/s2/mix.f32')
os.makedirs('out/steady', exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/s2/video.mp4', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '/tmp/s2/mix.f32', '-map', '0:v', '-map', '1:a', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', 'out/steady/steady2.mp4'], check=True)
print('done')
