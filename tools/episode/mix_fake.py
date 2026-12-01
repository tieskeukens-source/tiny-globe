# THE BLOCK #5 "Fake" mix: voices (outdoors) + UK drill beat (drill.py) that is muffled during Lou's shame, dies on
# Dre's entrance and drops back in when Fast lifts the phone + CC0 Kenney foley + night street ambience.
# usage: python3 tools/episode/mix_fake.py <voice_dir> <timeline.json> <out.mp3>
import json, sys, os, subprocess, wave, numpy as np
from scipy.signal import butter, lfilter, fftconvolve
sys.path.insert(0, os.path.dirname(__file__))
from drill import beat

vd, tlp, outp = sys.argv[1:4]
SR = 48000; TL = json.load(open(tlp)); L = TL['lines']; N = int(TL['total'] * SR); rng = np.random.default_rng(5)
SFX = 'assets/sfx'
def rd(p):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                                        capture_output=True, check=True).stdout, dtype=np.float32).copy()
def put(arr, t, s, g=1.0):
    i = int(t * SR)
    if i < 0: s = s[-i:]; i = 0
    if i < N: arr[i:i + len(s)] += g * s[:N - i]
def fx(name):
    a = rd(f'{SFX}/{name}'); return a / (np.abs(a).max() + 1e-9)
bp = lambda x, lo, hi: lfilter(*butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'), x)
lp = lambda x, hi: lfilter(*butter(2, hi / (SR / 2), 'low'), x)
hp = lambda x, lo: lfilter(*butter(2, lo / (SR / 2), 'high'), x)
X = lambda d: np.arange(int(d * SR)) / SR
S = lambda i: L[i]['start']
tt = np.arange(N) / SR
T_BITE, T_DRE, T_LIFT, T_RUN = S(3) - 0.38, S(7) - 0.55, S(10) - 0.2, S(13)

# ---------- voices ----------
voice = np.zeros(N)
for l in L:
    f = f"{vd}/{l['i']:03d}.wav"
    if l['who'] == 'sfx' or not os.path.exists(f): continue
    a = hp(rd(f), 110); a = np.tanh(a * 1.8) / np.tanh(1.8)
    put(voice, l['start'], a, 1.1 if l['i'] == 0 else 1.0)
voice /= np.abs(voice).max() / 0.9
x = X(0.5); ir = rng.normal(0, 1, len(x)) * np.exp(-x * 30); ir[int(0.045 * SR)] += 2.5; ir = bp(ir, 300, 4000); ir /= np.abs(ir).sum() / 4
voice = voice + 0.05 * fftconvolve(voice, ir)[:N]   # brick walls: a short slap

# ---------- ambience: distant traffic, neon buzz, a far siren ----------
amb = lp(rng.normal(0, 1, N), 400) * 0.02 + np.sin(2 * np.pi * 100 * tt) * 0.002 + bp(rng.normal(0, 1, N), 2000, 4000) * 0.0015
sir = np.sin(2 * np.pi * np.cumsum(700 + 180 * np.sin(2 * np.pi * 0.35 * tt)) / SR) * 0.004 * np.clip((tt - 4) / 3, 0, 1) * np.clip((12 - tt) / 3, 0, 1)
amb += lp(sir, 1500)

# ---------- foley ----------
sfx = np.zeros(N)
def whoosh(d=0.3):
    x = X(d); return bp(rng.normal(0, 1, len(x)), 400, 5000) * np.sin(np.pi * x / d) ** 2
def click(f0=3500, d=0.03):
    x = X(d); return bp(rng.normal(0, 1, len(x)), f0 * 0.6, min(f0 * 1.6, 20000)) * np.exp(-x * 140)
put(sfx, 0.0, whoosh(0.18), 0.35)                                             # the yank
put(sfx, 0.06, fx('impact-sounds/impactMetal_light_002.ogg'), 0.55)           # the clasp snaps
put(sfx, 0.08, fx('impact-sounds/impactPunch_medium_001.ogg'), 0.35)
for k in range(22):                                                           # beads raining on the pavement
    t0 = 0.55 + rng.random() * 1.3 + (k % 3) * 0.05
    put(sfx, t0, click(2500 + rng.random() * 3000, 0.04), 0.18 * (0.5 + rng.random()))
    if rng.random() < 0.5: put(sfx, t0 + 0.09 + rng.random() * 0.05, click(3000 + rng.random() * 2500, 0.03), 0.08)
put(sfx, S(1) + 0.02, lp(fx('impact-sounds/impactBell_heavy_001.ogg'), 2500), 0.12)   # slow-mo shimmer under the insert
put(sfx, T_BITE + 0.12, fx('impact-sounds/impactGlass_light_001.ogg'), 0.25)  # tooth on the bead
put(sfx, S(4) - 0.04, whoosh(0.2), 0.12); put(sfx, S(5) - 0.04, whoosh(0.2), 0.12)
for k, o in enumerate((0.05, 0.3, 0.55)):                                     # Dre's steps into the silence
    put(sfx, T_DRE + o, fx(f'impact-sounds/footstep_concrete_00{k}.ogg'), 0.28)
put(sfx, S(9) + 0.0, fx('impact-sounds/impactPunch_heavy_002.ogg'), 0.55)    # crash zoom on the trainers
put(sfx, S(9) + 0.05, fx('impact-sounds/impactBell_heavy_003.ogg'), 0.22)    # the ping
put(sfx, T_LIFT - 0.04, whoosh(0.2), 0.14)
put(sfx, S(11) - 0.04, whoosh(0.2), 0.12)
put(sfx, S(11) + 0.3, fx('impact-sounds/footstep_concrete_002.ogg'), 0.2)    # Kane backing off
x = X(0.25); ping = (np.sin(2 * np.pi * 1320 * x) + 0.5 * np.sin(2 * np.pi * 1980 * x)) * np.exp(-x * 14)
put(sfx, S(12) + L[12]['dur'] - 0.25, click(4000, 0.02), 0.25); put(sfx, S(12) + L[12]['dur'] - 0.2, ping, 0.12)   # tap... posted
put(sfx, T_RUN + 0.2, whoosh(0.25), 0.2)                                     # Kane spins and bolts
for k in range(8):                                                            # trainer + sock, fading away
    f = 'footstep_concrete_00%d.ogg' % (k % 5) if k % 2 == 0 else 'footstep_carpet_00%d.ogg' % (k % 5)
    put(sfx, T_RUN + 0.3 + k * 0.15, fx('impact-sounds/' + f), 0.3 * (1 - k / 9))
put(sfx, T_RUN + 0.35, fx('impact-sounds/impactSoft_medium_002.ogg'), 0.25)  # the shoe pops off
put(sfx, T_RUN + 0.4, whoosh(0.8), 0.1)
put(sfx, T_RUN + 1.2, fx('impact-sounds/impactSoft_heavy_001.ogg'), 0.4)     # it lands at Lou's feet
put(sfx, T_RUN + 1.32, fx('impact-sounds/impactSoft_medium_004.ogg'), 0.18)

# ---------- music ----------
m = beat(TL['total'] + 1, seed=11)[:N]; m = np.tanh(m * 1.1); m /= np.abs(m).max() + 1e-9
muff = lp(m, 500)
w_full = np.clip((tt - 0.0) / 0.02, 0, 1) * np.clip((S(6) - tt) / 0.25, 0, 1)
w_muff = np.clip((tt - S(6) + 0.25) / 0.25, 0, 1) * (tt < T_DRE)
w_back = np.clip((tt - T_LIFT) / 0.02, 0, 1) * np.clip((TL['total'] - tt) / 1.2, 0, 1)
# the second half restarts the loop from the top so it lands on a downbeat
m2 = np.zeros(N); put(m2, T_LIFT, m)
music = m * w_full + muff * w_muff * 1.3 + m2 * w_back
put(sfx, T_LIFT, fx('impact-sounds/impactPunch_heavy_000.ogg'), 0.4)        # the drop
# tape stop on Dre's entrance
ts = int(T_DRE * SR); d = int(0.35 * SR)
if ts + d < N:
    seg = m[ts:ts + 2 * d]; idx = np.cumsum(np.linspace(1, 0, d)); idx = idx[idx < len(seg) - 1].astype(int)
    stop = seg[idx] * np.linspace(1, 0, len(idx)); music[ts:ts + len(stop)] += lp(stop, 1800) * 0.9
ve = np.convolve(np.abs(voice), np.ones(4800) / 4800, 'same'); duck = 1 - 0.4 * np.clip(ve / 0.06, 0, 1)
fade = np.minimum(1, np.arange(N) / (0.01 * SR)) * np.minimum(1, (N - np.arange(N)) / (0.6 * SR))
mix = np.tanh((voice + music * duck * 0.36 + amb + sfx) * fade * 1.05)
w = wave.open('/tmp/fakemix.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix * 32767 * 0.9).astype(np.int16).tobytes()); w.close()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/fakemix.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9',
                '-ar', '48000', '-ac', '2', '-b:a', '192k', outp], check=True)
print('ok', outp, round(TL['total'], 2), 's')
