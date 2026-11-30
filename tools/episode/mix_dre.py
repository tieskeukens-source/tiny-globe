# THE BLOCK #4 "Where Does Dre Go?" mix: drill under the night-time tailing, cut dead when the door is shoved open,
# shop after hours (fridge hum, strip light), the slip (squeak, whoosh, splash, thud), then a soft warm keys beat on "Get out".
# usage: python3 tools/episode/mix_dre.py <voice_dir> <timeline.json> <out.mp3>
import json, sys, os, subprocess, wave, numpy as np
from scipy.signal import butter, lfilter, fftconvolve
sys.path.insert(0, os.path.dirname(__file__)); from drill import beat

vd, tlp, outp = sys.argv[1:4]
SR = 48000; TL = json.load(open(tlp)); L = TL['lines']; N = int(TL['total'] * SR); rng = np.random.default_rng(4)


def rd(p):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                                        capture_output=True, check=True).stdout, dtype=np.float32).copy()


def put(arr, t, s, g=1.0):
    i = int(t * SR)
    if i < 0: s = s[-i:]; i = 0
    if i < N: arr[i:i + len(s)] += g * s[:N - i]


bp = lambda x, lo, hi: lfilter(*butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'), x)
lp = lambda x, hi: lfilter(*butter(2, hi / (SR / 2), 'low'), x)
hp = lambda x, lo: lfilter(*butter(2, lo / (SR / 2), 'high'), x)
X = lambda d: np.arange(int(d * SR)) / SR
S = lambda i: L[i]['start']
E = lambda i: L[i]['start'] + L[i]['dur']
tt = np.arange(N) / SR
IN = S(11)                                  # the shove: from here on we are inside

# ---------- voices ----------
voice = np.zeros(N)
for l in L:
    f = f"{vd}/{l['i']:03d}.wav"
    if l['who'] == 'sfx' or not os.path.exists(f): continue
    a = hp(rd(f), 110); a = np.tanh(a * 2.0) / np.tanh(2.0)
    if l['start'] < IN and l['who'] in ('lou', 'fast'):      # hushed: thinner, a bit breathy
        a = hp(a, 200) * 0.9 + bp(rng.normal(0, 1, len(a)), 2500, 7000) * np.abs(a).max() * 0.012
    put(voice, l['start'], a)
voice /= np.abs(voice).max() / 0.9
ir_t = X(0.3); ir = rng.normal(0, 1, len(ir_t)) * np.exp(-ir_t * 20); ir[int(0.03 * SR)] += 2.6
ir = bp(ir, 250, 4500); ir /= np.abs(ir).sum() / 5
voice = voice + 0.14 * fftconvolve(voice, ir)[:N]

# ---------- ambience ----------
inside = np.clip((tt - IN) / 0.05, 0, 1)
night = bp(rng.normal(0, 1, N), 50, 700) * 0.026 + bp(rng.normal(0, 1, N), 1500, 6000) * 0.004
night *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.13 * tt)
shop = bp(rng.normal(0, 1, N), 80, 260) * 0.012 + np.sin(2 * np.pi * 100 * tt) * 0.0035 + np.sin(2 * np.pi * 300 * tt) * 0.0013
amb = night * (1 - inside) + shop * inside

# ---------- foley ----------
sfx = np.zeros(N)


def tip(g=1.0):                                    # tiptoe step
    x = X(0.08); return bp(rng.normal(0, 1, len(x)), 300, 2500) * np.exp(-x * 70) * g


def creak(d=0.9):                                  # door hinge
    x = X(d); f = 380 + 160 * np.sin(2 * np.pi * 1.3 * x) + 60 * rng.normal(0, 1, len(x)).cumsum() / SR
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * x))
    return bp(s, 500, 3500) * np.sin(np.pi * x / d) ** 0.6


def thump(f0=70, d=0.5):
    x = X(d); return np.sin(2 * np.pi * np.cumsum(f0 + 80 * np.exp(-x * 25)) / SR) * np.exp(-x * 9)


def latch():
    x = X(0.12); return bp(rng.normal(0, 1, len(x)), 1500, 7000) * np.exp(-x * 60)


def bang():
    x = X(0.7); return np.tanh(2.5 * thump(60, 0.7)) * 0.8 + bp(rng.normal(0, 1, len(x)), 300, 5000) * np.exp(-x * 22) * 0.7


def squeak():                                      # trainer on a wet floor
    x = X(0.32); f = 1300 + 900 * x / 0.32
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / 0.32) * (0.7 + 0.3 * np.sin(2 * np.pi * 40 * x))


def whoosh(d=0.35):
    x = X(d); return bp(rng.normal(0, 1, len(x)), 400, 5000) * np.sin(np.pi * x / d) ** 2


def splash():
    x = X(1.1); n = bp(rng.normal(0, 1, len(x)), 600, 9000) * np.exp(-x * 4.5)
    drops = np.zeros(len(x))
    for k in range(24):
        o = int((0.15 + rng.random() * 0.8) * SR); y = X(0.04)
        dr = np.sin(2 * np.pi * (1200 + rng.random() * 1800) * y) * np.exp(-y * 90)
        drops[o:o + len(dr)] += dr[:len(drops) - o] * 0.4
    return n + drops


def mop():                                         # wet mop slap + bucket clank
    x = X(0.4); slap = bp(rng.normal(0, 1, len(x)), 200, 3000) * np.exp(-x * 18)
    y = X(0.6); clank = (np.sin(2 * np.pi * 820 * y) + 0.5 * np.sin(2 * np.pi * 1730 * y)) * np.exp(-y * 9)
    out = np.zeros(int(0.9 * SR)); out[:len(slap)] += slap; out[int(0.3 * SR):int(0.3 * SR) + len(clank)] += clank * 0.35
    return out


t = S(5) + 0.05
while t < E(5) - 0.05:
    put(sfx, t, tip(), 0.35); t += 0.2
put(sfx, S(8) + 0.1, tip(), 0.25); put(sfx, S(8) + 0.35, tip(), 0.25)
put(sfx, S(8) + 0.12, creak(0.8), 0.18)
put(sfx, E(8) - 0.15, latch(), 0.35)
put(sfx, IN - 0.02, bang(), 0.55)
put(sfx, S(15) + 0.05, mop(), 0.45)
put(sfx, S(17), squeak(), 0.22)
put(sfx, S(17) + 0.05, whoosh(0.4), 0.3)
put(sfx, S(17) + 0.22, splash(), 0.32)
put(sfx, S(17) + 0.7, thump(55, 0.5), 0.6)

# ---------- music ----------
# drill under the tailing, ducked for the whispers, cut dead on the shove
bt = beat(TL['total'] + 1)[:N]
gate = (tt < IN - 0.01).astype(float); gate = np.convolve(gate, np.ones(200) / 200, 'same')
ve = np.convolve(np.abs(voice), np.ones(4800) / 4800, 'same'); duck = 1 - 0.45 * np.clip(ve / 0.06, 0, 1)
drill = bt * 0.3 * gate * duck

# the warm one: soft electric-piano chords, a soft kick and rim at 78 bpm, from "Get out" to the end
warm = np.zeros(N); W0 = S(18) - 0.25; bpm = 78; beat_s = 60 / bpm
chords = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]]   # Am7 Fmaj7 G(add) Em7


def keys(notes, d):
    x = X(d); s = np.zeros(len(x))
    for m in notes:
        fr = 440 * 2 ** ((m - 69) / 12)
        s += (np.sin(2 * np.pi * fr * x) + 0.35 * np.sin(2 * np.pi * 2 * fr * x) * np.exp(-x * 3)) * np.exp(-x * 1.3)
    return lp(s * np.minimum(1, x / 0.01), 2600) / len(notes)


k = 0; tc = W0
while tc < TL['total']:
    put(warm, tc, keys(chords[k % 4], beat_s * 4 + 0.5), 0.5)
    for b in range(4):
        tb = tc + b * beat_s
        if b in (0, 2): put(warm, tb, thump(52, 0.4), 0.35)
        if b in (1, 3): x = X(0.08); put(warm, tb, bp(rng.normal(0, 1, len(x)), 1800, 6000) * np.exp(-x * 50), 0.12)
    tc += beat_s * 4; k += 1
warm *= np.clip((tt - W0) / 0.35, 0, 1)

fade = np.minimum(1, np.arange(N) / (0.004 * SR)) * np.minimum(1, (N - np.arange(N)) / (0.9 * SR))
mix = np.tanh((voice + drill + warm * 0.55 + amb + sfx) * fade * 1.05)
w = wave.open('/tmp/dremix.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix * 32767 * 0.9).astype(np.int16).tobytes()); w.close()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/dremix.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9',
                '-ar', '48000', '-ac', '2', '-b:a', '192k', outp], check=True)
print('ok', outp, round(TL['total'], 2), 's')
