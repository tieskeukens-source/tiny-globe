# THE BLOCK #4 v2 mix, music per scene:
# 1 dark shop: no drill, a low tense drone + soft pulse, bucket clatter, lights clunk on, strip-light hum
# 2 kitchen: ticking clock, sad soft piano (A minor)   3 shop: hum, the warm keys beat rises from "It is now."
# 4 Friday: the same chords lifted to major, birds, a light kick. Ends on Fast's "Hi, Mrs J!" and a ring out.
# usage: python3 tools/episode/mix_dre_b.py <voice_dir> <timeline.json> <out.mp3>
import json, sys, os, subprocess, wave, numpy as np
from scipy.signal import butter, lfilter, fftconvolve

vd, tlp, outp = sys.argv[1:4]
SR = 48000; TL = json.load(open(tlp)); L = TL['lines']; N = int(TL['total'] * SR); rng = np.random.default_rng(7)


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
def win(a, b, fade=0.3):            # 0..1 envelope that is 1 between a and b
    return np.clip((tt - a) / fade, 0, 1) * np.clip((b - tt) / fade, 0, 1)

T_LIGHT = S(5) + 0.45
SC2, SC3, SC4 = S(10) - 0.45, S(15) - 0.3, S(20) - 1.5

# ---------- voices ----------
voice = np.zeros(N)
for l in L:
    f = f"{vd}/{l['i']:03d}.wav"
    if l['who'] == 'sfx' or not os.path.exists(f): continue
    a = hp(rd(f), 100); a = np.tanh(a * 1.9) / np.tanh(1.9)
    if l['start'] < T_LIGHT and l['who'] in ('lou', 'fast'): a = hp(a, 180) * 0.92   # whispering in the dark
    put(voice, l['start'], a)
voice /= np.abs(voice).max() / 0.9
ir_t = X(0.35); ir = rng.normal(0, 1, len(ir_t)) * np.exp(-ir_t * 18); ir[int(0.028 * SR)] += 2.4
ir = bp(ir, 250, 4500); ir /= np.abs(ir).sum() / 5
voice = voice + 0.14 * fftconvolve(voice, ir)[:N]

# ---------- ambience per scene ----------
amb = np.zeros(N)
shop_hum = bp(rng.normal(0, 1, N), 80, 260) * 0.010 + np.sin(2 * np.pi * 100 * tt) * 0.003 + np.sin(2 * np.pi * 300 * tt) * 0.0012
fridge = bp(rng.normal(0, 1, N), 60, 180) * 0.012
amb += fridge * win(0, SC2) + shop_hum * (win(T_LIGHT, SC2, 0.05) + win(SC3, SC4))
# kitchen: a clock ticking, a fridge
tick = np.zeros(N); x = X(0.03); tk = bp(rng.normal(0, 1, len(x)), 2500, 7000) * np.exp(-x * 160)
for k in range(int((SC3 - SC2) / 0.5) + 1): put(tick, SC2 + k * 0.5, tk, 0.10 if k % 2 else 0.07)
amb += tick + fridge * 0.8 * win(SC2, SC3)
# Friday morning: birds, a soft street
birds = np.zeros(N)
for k in range(14):
    t0 = SC4 + 0.3 + rng.random() * (TL['total'] - SC4 - 0.8); x = X(0.18)
    fr = 3200 + rng.random() * 1500 + 900 * np.sin(2 * np.pi * (8 + rng.random() * 6) * x)
    put(birds, t0, np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * x / 0.18) ** 2, 0.03)
amb += birds + bp(rng.normal(0, 1, N), 60, 700) * 0.012 * win(SC4, TL['total'] + 1)

# ---------- foley ----------
sfx = np.zeros(N)


def thump(f0=70, d=0.5):
    x = X(d); return np.sin(2 * np.pi * np.cumsum(f0 + 80 * np.exp(-x * 25)) / SR) * np.exp(-x * 9)


def clatter():                                       # a bucket knocked over behind the counter
    x = X(1.0); out = np.zeros(len(x))
    for o, f0, g in ((0.0, 610, 1), (0.14, 820, 0.7), (0.3, 540, 0.6), (0.45, 700, 0.35)):
        y = X(0.5); r = (np.sin(2 * np.pi * f0 * y) + 0.6 * np.sin(2 * np.pi * f0 * 2.7 * y)) * np.exp(-y * 10)
        i = int(o * SR); out[i:i + len(r)] += r[:len(out) - i] * g
    return out * 0.6 + bp(rng.normal(0, 1, len(x)), 300, 5000) * np.exp(-x * 12) * 0.3


def clunk():
    x = X(0.15); return bp(rng.normal(0, 1, len(x)), 200, 3000) * np.exp(-x * 50) + np.sin(2 * np.pi * 90 * x) * np.exp(-x * 40)


def tube_on():                                       # strip lights stuttering on
    x = X(0.6); return (np.sin(2 * np.pi * 100 * x) * 0.6 + bp(rng.normal(0, 1, len(x)), 2000, 6000) * 0.3) * (np.sin(2 * np.pi * 9 * x) > 0) * np.exp(-x * 2)


def step(g=1.0):
    x = X(0.1); return bp(rng.normal(0, 1, len(x)), 200, 2200) * np.exp(-x * 55) * g


def scrub(d):                                        # brush on tiles
    x = X(d); return bp(rng.normal(0, 1, len(x)), 1500, 6000) * (0.5 + 0.5 * np.sin(2 * np.pi * 4.5 * x)) ** 2


def door_close():
    x = X(0.5); return np.tanh(2 * thump(65, 0.5)) * 0.7 + bp(rng.normal(0, 1, len(x)), 400, 4000) * np.exp(-x * 30) * 0.4


def paper():
    x = X(0.4); return bp(rng.normal(0, 1, len(x)), 1500, 8000) * np.sin(np.pi * x / 0.4) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * x))


for k in range(7): put(sfx, 0.4 + k * 0.62, step(0.5), 0.18)          # tiptoeing in
put(sfx, S(3) + 0.05, clatter(), 0.55)
put(sfx, S(5) + 0.25, clunk(), 0.45); put(sfx, S(5) + 0.28, tube_on(), 0.10)
put(sfx, S(6) - 0.6, scrub(0.5), 0.12)
put(sfx, S(14) + 0.9, step(), 0.25); put(sfx, S(14) + 1.25, step(), 0.22); put(sfx, S(14) + 1.6, door_close(), 0.25)
put(sfx, S(16) - 0.2, scrub(1.4), 0.12)
put(sfx, S(17) + 0.3, thump(80, 0.3), 0.25)                            # Fast dropping to one knee
put(sfx, S(19), scrub(2.6), 0.16)
put(sfx, SC4 + 0.25, paper(), 0.25)                                    # the envelope

# ---------- music ----------
music = np.zeros(N)


def note(m, d, bright=0.35, decay=1.3):
    x = X(d); fr = 440 * 2 ** ((m - 69) / 12)
    s = (np.sin(2 * np.pi * fr * x) + bright * np.sin(2 * np.pi * 2 * fr * x) * np.exp(-x * 3)) * np.exp(-x * decay)
    return lp(s * np.minimum(1, x / 0.008), 3000)


# 1 — tension: low drone with a slow pulse, swelling to the reveal
dr = (np.sin(2 * np.pi * 55 * tt) + 0.5 * np.sin(2 * np.pi * 82.4 * tt)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * tt) ** 2)
music += lp(dr, 400) * 0.10 * win(0.0, S(8) + 0.4, 0.4) * np.clip(0.6 + tt / max(1, S(8)), 0, 1.4)
for k in range(int(S(5) / 0.9)): put(music, 0.3 + k * 0.9, thump(48, 0.35), 0.18)    # heartbeat-ish pulse
# 2 — the kitchen: sparse, sad piano, A minor (from the end of "Mum's rent's due Friday")
P2 = S(9) + 0.2; seq = [(69, 0), (72, 1), (76, 2), (74, 3.2), (72, 4.2), (71, 5.2), (69, 6.6), (64, 7.6), (65, 8.6), (69, 9.6), (67, 11.0)]
for m, o in seq:
    if P2 + o < SC3: put(music, P2 + o, note(m, 2.6, 0.25, 0.9), 0.12)
for m, o in [(45, 0), (41, 3.2), (43, 6.6), (40, 9.6)]:
    if P2 + o < SC3: put(music, P2 + o, note(m, 3.3, 0.1, 0.6), 0.10)
# 3 + 4 — the warm keys beat: in softly on "It is now.", fuller for the cleaning, lifted to major on Friday
bpm = 80; bs = 60 / bpm
minor = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]]
major = [[60, 64, 67, 71], [65, 69, 72, 76], [67, 71, 74, 77], [64, 67, 71, 74]]
tc = S(18) - 0.1; k = 0
while tc < TL['total']:
    ch = major if tc >= SC4 - 0.05 else minor
    for m in ch[k % 4]: put(music, tc, note(m, bs * 4 + 0.6, 0.35, 1.1), 0.08)
    put(music, tc, note(ch[k % 4][0] - 24, bs * 4, 0.1, 0.7), 0.10)
    for b in range(4):
        tb = tc + b * bs
        if tb < S(19): continue                                          # drums only from the cleaning
        if b in (0, 2): put(music, tb, thump(52, 0.4), 0.30)
        if b in (1, 3): x = X(0.08); put(music, tb, bp(rng.normal(0, 1, len(x)), 1800, 6000) * np.exp(-x * 50), 0.10)
    tc += bs * 4; k += 1
music *= np.where(tt < SC3, 1, 1) * (1 - win(SC3 - 0.3, S(18) - 0.15, 0.2) * 0.0)

ve = np.convolve(np.abs(voice), np.ones(4800) / 4800, 'same'); duck = 1 - 0.4 * np.clip(ve / 0.06, 0, 1)
fade = np.minimum(1, np.arange(N) / (0.15 * SR)) * np.minimum(1, (N - np.arange(N)) / (1.2 * SR))
mix = np.tanh((voice + music * duck * 1.4 + amb + sfx) * fade * 1.05)
w = wave.open('/tmp/dremixb.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix * 32767 * 0.9).astype(np.int16).tobytes()); w.close()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/dremixb.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9',
                '-ar', '48000', '-ac', '2', '-b:a', '192k', outp], check=True)
print('ok', outp, round(TL['total'], 2), 's')
