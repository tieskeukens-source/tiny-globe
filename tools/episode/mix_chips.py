# THE BLOCK #3 "One Chip" mix: outdoor night street, drill beat that slams in on frame 0,
# chip-box grab, chewing, a record scratch into the freeze, whip-pan whoosh to Boss Man, Lou's inhale at the loop.
# usage: python3 tools/episode/mix_chips.py <voice_dir> <timeline.json> <out.mp3>
import json, sys, os, subprocess, wave, numpy as np
from scipy.signal import butter, lfilter, fftconvolve
sys.path.insert(0, os.path.dirname(__file__)); from drill import beat

vd, tlp, outp = sys.argv[1:4]
SR = 48000; TL = json.load(open(tlp)); L = TL['lines']; N = int(TL['total'] * SR); rng = np.random.default_rng(3)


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
E = lambda i: L[i]['start'] + L[i]['dur']
S = lambda i: L[i]['start']
tt = np.arange(N) / SR

# ---------- voices: outdoors, a faint wall reflection ----------
voice = np.zeros(N)
for l in L:
    f = f"{vd}/{l['i']:03d}.wav"
    if l['who'] == 'sfx' or not os.path.exists(f): continue
    a = hp(rd(f), 110); a = np.tanh(a * 2.0) / np.tanh(2.0)
    if l['who'] == 'boss': a = hp(a, 170)                  # from the doorway, a touch further off
    if l['i'] == 0: a = np.tanh(a * 1.6) / np.tanh(1.6)    # the scream, pushed
    put(voice, l['start'], a)
voice /= np.abs(voice).max() / 0.9
ir_t = X(0.25); ir = rng.normal(0, 1, len(ir_t)) * np.exp(-ir_t * 24); ir[int(0.042 * SR)] += 2.5
ir = bp(ir, 250, 4000); ir /= np.abs(ir).sum() / 4
voice = voice + 0.12 * fftconvolve(voice, ir)[:N]

# ---------- street at night ----------
amb = bp(rng.normal(0, 1, N), 50, 700) * 0.028 + bp(rng.normal(0, 1, N), 1200, 6000) * 0.004
amb *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.11 * tt)
amb += np.sin(2 * np.pi * 120 * tt) * 0.002                                      # sign buzz
for t0 in (3.0, 14.0):                                                          # a car passing far off
    x = X(4.0); put(amb, t0, bp(rng.normal(0, 1, len(x)), 80, 1500) * np.sin(np.pi * x / 4.0) ** 2, 0.05)

# ---------- foley ----------
sfx = np.zeros(N)


def impact():
    x = X(0.9); boom = np.sin(2 * np.pi * np.cumsum(38 + 90 * np.exp(-x * 18)) / SR) * np.exp(-x * 4)
    return np.tanh(2.5 * boom) * 0.8 + bp(rng.normal(0, 1, len(x)), 1500, 9000) * np.exp(-x * 30) * 0.5


def crunch(d=0.09):
    x = X(d); n = bp(rng.normal(0, 1, len(x)), 1800, 9000) * np.exp(-x * 40)
    return n * (rng.random(len(x)) < 0.35)


def grab():                                         # cardboard rustle + a fistful of chips
    x = X(0.7); rustle = bp(rng.normal(0, 1, len(x)), 700, 5000) * np.sin(np.pi * x / 0.7) ** 0.7 * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * x))
    out = rustle * 0.7
    for k in range(9):
        o = int((0.05 + 0.06 * k + rng.random() * 0.03) * SR); c = crunch(); out[o:o + len(c)] += c[:len(out) - o] * 1.3
    return out


def chew(d):                                        # soft crunchy chewing, ~2.6 bites a second
    out = np.zeros(int(d * SR)); t = 0.0
    while t < d - 0.1:
        c = lp(crunch(0.08), 3500); o = int(t * SR); out[o:o + len(c)] += c[:len(out) - o]; t += 0.38 + rng.random() * 0.04
    return out


def scratch():                                      # record scratch into the freeze
    x = X(0.45); f = 300 + 1400 * np.abs(np.sin(2 * np.pi * 3.3 * x)) * np.exp(-x * 2)
    return np.tanh(3 * bp(rng.normal(0, 1, len(x)), 400, 4000) * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-x * 4)


def whoosh(d=0.35):
    x = X(d); return bp(rng.normal(0, 1, len(x)), 400, 5000) * np.sin(np.pi * x / d) ** 2


def hit():                                          # small punch on a cut
    x = X(0.25); return np.sin(2 * np.pi * np.cumsum(60 + 120 * np.exp(-x * 30)) / SR) * np.exp(-x * 14)


def inhale(d):
    x = X(d); return bp(rng.normal(0, 1, len(x)), 900, 5500) * (x / d) ** 1.5


put(sfx, 0.0, impact(), 0.6)
put(sfx, S(2) + 0.02, grab(), 0.55)
put(sfx, S(2), whoosh(0.25), 0.25)
for i in (3, 7): put(sfx, S(i), hit(), 0.35)                     # Lou's lines land on a punch
for i in (1, 4, 5, 6, 10):                                       # Fast chewing under the others
    pass
put(sfx, S(4) - 0.1, chew(E(7) - S(4)), 0.18)
put(sfx, S(8) - 0.05, scratch(), 0.45)                           # freeze
put(sfx, S(11) - 0.28, whoosh(0.32), 0.35)                       # whip to the doorway
put(sfx, S(12), whoosh(0.4), 0.4); put(sfx, S(12) + 0.2, hit(), 0.3)   # all three turn
put(sfx, E(13) + 0.05, inhale(TL['total'] - E(13) - 0.05), 0.4)  # Lou fills his lungs -> loop

# ---------- beat: hits on frame 0, drops out on the freeze, stays out through Boss Man, back on the last line ----------
bt = beat(TL['total'] + 1)[:N]
gate = np.ones(N)
gate[int((S(8) + 0.05) * SR):int(S(13) * SR)] = 0.0
gate[int((E(13) + 0.05) * SR):] = 0.25
gate = np.convolve(gate, np.ones(1200) / 1200, 'same'); gate[:600] = 1
ve = np.convolve(np.abs(voice), np.ones(4800) / 4800, 'same'); duck = 1 - 0.45 * np.clip(ve / 0.06, 0, 1)
edge = np.minimum(1, np.arange(N) / (0.004 * SR)) * np.minimum(1, (N - np.arange(N)) / (0.02 * SR))
mix = np.tanh((voice * 1.0 + bt * 0.32 * gate * duck + amb + sfx) * edge * 1.05)
w = wave.open('/tmp/chipmix.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix * 32767 * 0.9).astype(np.int16).tobytes()); w.close()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/chipmix.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9',
                '-ar', '48000', '-ac', '2', '-b:a', '192k', outp], check=True)
print('ok', outp, round(TL['total'], 2), 's')
