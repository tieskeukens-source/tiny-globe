# THE BLOCK #4 v3 mix: voices + the FluidSynth score (compose_dre.py) + CC0 foley (Kenney packs in assets/sfx)
# + room tone per scene. usage: python3 tools/episode/mix_dre_c.py <voice_dir> <timeline.json> <score.wav> <out.mp3>
import json, sys, os, subprocess, wave, numpy as np
from scipy.signal import butter, lfilter, fftconvolve

vd, tlp, scp, outp = sys.argv[1:5]
SR = 48000; TL = json.load(open(tlp)); L = TL['lines']; N = int(TL['total'] * SR); rng = np.random.default_rng(7)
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
E = lambda i: L[i]['start'] + L[i]['dur']
tt = np.arange(N) / SR
def win(a, b, fade=0.3):
    return np.clip((tt - a) / fade, 0, 1) * np.clip((b - tt) / fade, 0, 1)

T_LIGHT = S(5) + 0.45
SC2, SC3, SC4 = S(10) - 0.45, S(15) - 0.3, S(20) - 1.5

# ---------- voices: a room per scene ----------
voice = np.zeros(N)
for l in L:
    f = f"{vd}/{l['i']:03d}.wav"
    if l['who'] == 'sfx' or not os.path.exists(f): continue
    a = hp(rd(f), 90); a = np.tanh(a * 1.8) / np.tanh(1.8)
    if l['start'] < T_LIGHT and l['who'] in ('lou', 'fast'): a = hp(a, 170) * 0.92
    if SC4 <= l['start']: a = hp(a, 130)                        # outdoors: drier, thinner
    put(voice, l['start'], a)
voice /= np.abs(voice).max() / 0.9
def room(sig, ms, decay, g):
    x = X(0.4); ir = rng.normal(0, 1, len(x)) * np.exp(-x * decay); ir[int(ms / 1000 * SR)] += 2.5
    ir = bp(ir, 250, 4500); ir /= np.abs(ir).sum() / 5
    return g * fftconvolve(sig, ir)[:N]
shop_v = room(voice, 22, 16, 0.16); kit_v = room(voice, 12, 26, 0.10); out_v = room(voice, 40, 40, 0.04)
voice = voice + shop_v * (win(0, SC2) + win(SC3, SC4)) + kit_v * win(SC2, SC3) + out_v * win(SC4, TL['total'] + 1)

# ---------- ambience ----------
amb = np.zeros(N)
shop_hum = bp(rng.normal(0, 1, N), 80, 260) * 0.010 + np.sin(2 * np.pi * 100 * tt) * 0.003 + np.sin(2 * np.pi * 300 * tt) * 0.0012
fridge = bp(rng.normal(0, 1, N), 60, 180) * 0.012
amb += fridge * win(0, SC2) + shop_hum * (win(T_LIGHT, SC2, 0.05) + win(SC3, SC4))
tick = np.zeros(N); x = X(0.03); tk = bp(rng.normal(0, 1, len(x)), 2500, 7000) * np.exp(-x * 160)
for k in range(int((SC3 - SC2) / 0.5) + 1): put(tick, SC2 + k * 0.5, tk, 0.09 if k % 2 else 0.06)
amb += tick + fridge * 0.8 * win(SC2, SC3)
birds = np.zeros(N)
for k in range(14):
    t0 = SC4 + 0.3 + rng.random() * (TL['total'] - SC4 - 0.8); x = X(0.18)
    fr = 3200 + rng.random() * 1500 + 900 * np.sin(2 * np.pi * (8 + rng.random() * 6) * x)
    put(birds, t0, np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * x / 0.18) ** 2, 0.03)
amb += birds + bp(rng.normal(0, 1, N), 60, 700) * 0.012 * win(SC4, TL['total'] + 1)

# ---------- foley (CC0, Kenney) ----------
sfx = np.zeros(N)
def tube_on():
    x = X(0.6); return (np.sin(2 * np.pi * 100 * x) * 0.6 + bp(rng.normal(0, 1, len(x)), 2000, 6000) * 0.3) * (np.sin(2 * np.pi * 9 * x) > 0) * np.exp(-x * 2)
def scrub(d):
    x = X(d); return bp(rng.normal(0, 1, len(x)), 1500, 6000) * (0.5 + 0.5 * np.sin(2 * np.pi * 4.5 * x)) ** 2
def whoosh(d=0.3):
    x = X(d); return bp(rng.normal(0, 1, len(x)), 400, 5000) * np.sin(np.pi * x / d) ** 2

for k in range(7):                                                 # tiptoeing in on the tiles
    put(sfx, 0.4 + k * 0.62, lp(fx(f'impact-sounds/footstep_concrete_00{k % 5}.ogg'), 3000), 0.10)
put(sfx, S(1) - 0.04, whoosh(0.2), 0.12); put(sfx, S(2) - 0.04, whoosh(0.2), 0.12)   # whip pans
put(sfx, S(3) + 0.03, fx('rpg-audio/metalPot1.ogg'), 0.55)        # the bucket going over
put(sfx, S(3) + 0.18, fx('impact-sounds/impactMetal_heavy_001.ogg'), 0.35)
put(sfx, S(3) + 0.42, fx('rpg-audio/metalPot3.ogg'), 0.28)
put(sfx, S(5) + 0.24, fx('rpg-audio/metalClick.ogg'), 0.5); put(sfx, S(5) + 0.28, tube_on(), 0.09)
put(sfx, S(6) - 0.6, scrub(0.5), 0.1)
for k, o in enumerate((0.5, 0.85, 1.2)):                          # Dre leaving the kitchen, the door
    put(sfx, S(14) + o, fx(f'impact-sounds/footstep_wood_00{k}.ogg'), 0.22)
put(sfx, S(14) + 1.45, fx('rpg-audio/doorClose_2.ogg'), 0.32)
put(sfx, S(16) - 0.2, scrub(1.4), 0.1)
put(sfx, S(17) + 0.3, fx('impact-sounds/impactSoft_medium_001.ogg'), 0.4); put(sfx, S(17) + 0.32, fx('rpg-audio/cloth2.ogg'), 0.3)
put(sfx, S(19), scrub(2.6), 0.13); put(sfx, S(19) + 0.6, fx('rpg-audio/metalPot2.ogg'), 0.08)
put(sfx, SC4 + 0.35, fx('rpg-audio/bookFlip2.ogg'), 0.3)            # the envelope changing hands
put(sfx, S(22) + 0.1, fx('rpg-audio/creak1.ogg'), 0.12)            # the gate

# ---------- score ----------
music = rd(scp)[:N]; music = np.pad(music, (0, max(0, N - len(music))))
music /= np.abs(music).max() + 1e-9
ve = np.convolve(np.abs(voice), np.ones(4800) / 4800, 'same'); duck = 1 - 0.45 * np.clip(ve / 0.06, 0, 1)
fade = np.minimum(1, np.arange(N) / (0.15 * SR)) * np.minimum(1, (N - np.arange(N)) / (1.0 * SR))
mix = np.tanh((voice + music * duck * 0.32 + amb + sfx) * fade * 1.05)
w = wave.open('/tmp/dremixc.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix * 32767 * 0.9).astype(np.int16).tobytes()); w.close()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/dremixc.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9',
                '-ar', '48000', '-ac', '2', '-b:a', '192k', outp], check=True)
print('ok', outp, round(TL['total'], 2), 's')
