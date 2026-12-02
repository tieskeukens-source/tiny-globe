# THE LEDGER part 1: timeline from voice lengths -> Remotion video -> sound design/mix -> out/ledger/ledger1.mp4
import os, sys, json, subprocess, numpy as np
from scipy.signal import butter, lfilter, fftconvolve
VD = 'voices/ledger1/voice'; SR = 48000; rng = np.random.default_rng(31)
dur = lambda i: float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{VD}/{i:03d}.wav'], capture_output=True, text=True).stdout)
D = [dur(i) for i in range(8)]
TXT = ["Every kingdom has one thing it cannot afford to lose.", "Two blocks. Twenty years. One quiet rule.", "Boss Man kept the Ledger. Every debt. Every secret.",
       "...Where is he?", "It was Kane. It was Kane!", "Across the street, someone else was already awake.", "They think I took it.", "By morning, twenty years of peace were over."]
WHO = ['narr', 'c', 'narr', 'c', 'c', 'narr', 'c', 'narr']; WHO[1] = 'narr'; WHO[2] = 'narr'
WHO = ['narr', 'narr', 'narr', 'c', 'c', 'narr', 'c', 'narr']
# shot id, image, voice line, voice offset, tail, fixed duration, extra
SH = [('s01', 's01_safe.png', 0, 0.45, 0.45, None, dict(move='push', z0=1.0, z1=1.22, fx=.5, fy=.62, flicker=1)),
      ('s02', '', None, 0, 0, 2.2, dict(title=1)),
      ('s03', 's03_street.png', 1, 0.3, 0.5, None, dict(move='panUp', z0=1.15, z1=1.15, fx=.5, fy=.5, rain=1)),
      ('s04', 's04_shop.png', 2, 0.3, 0.6, None, dict(move='push', z0=1.0, z1=1.2, fx=.5, fy=.52)),
      ('s05', 's05_dre.png', 3, 0.9, 1.1, None, dict(move='push', z0=1.0, z1=1.14, fx=.5, fy=.35, talk=1)),
      ('s06', 's06_lou.png', 4, 0.15, 1.2, None, dict(move='punch', z0=1.12, z1=1.0, fx=.5, fy=.35, talk=1)),
      ('s07', 's07_phone.png', None, 0, 0, 3.6, dict(move='push', z0=1.0, z1=1.35, fx=.4, fy=.42, glitch=1)),
      ('s08', 's08_kane_roof.png', 5, 0.4, 0.5, None, dict(move='tiltDown', z0=1.25, z1=1.05, fx=.5, fy=.5)),
      ('s09', 's09_kane_close.png', 6, 0.9, 1.3, None, dict(move='push', z0=1.0, z1=1.15, fx=.5, fy=.35, talk=1)),
      ('s10', 's10_standoff.png', 7, 0.7, 3.0, None, dict(move='pull', z0=1.3, z1=1.0, fx=.5, fy=.7)),
      ('s11', 's11_note.png', None, 0, 0, 4.2, dict(move='push', z0=1.0, z1=1.18, fx=.5, fy=.4, note=1))]
shots = []; subs = []; vstart = {}; t = 0
for sid, img, li, off, tail, fd, ex in SH:
    d = fd if fd else off + D[li] + tail
    shots.append(dict(id=sid, img=img, start=round(t, 3), dur=round(d, 3), **ex))
    if li is not None:
        vstart[li] = t + off; subs.append(dict(t=round(t + off, 3), d=round(D[li] + 0.15, 3), s=WHO[li], x=TXT[li]))
    t += d
TOT = round(t, 2); json.dump(dict(total=TOT, fps=30, shots=shots, subs=subs), open('src/videos/ledger1/timeline.json', 'w'), indent=1)
cut = {s['id']: s['start'] for s in shots}; print('total', TOT, vstart)
os.makedirs('/tmp/l1', exist_ok=True); os.makedirs('out/ledger', exist_ok=True)
if '--nosound' not in sys.argv:
    if not os.path.exists('/tmp/l1/video.mp4') or '--rerender' in sys.argv:
        subprocess.run(['npx', 'remotion', 'render', 'src/index.ts', 'Ledger1', '/tmp/l1/video.mp4', '--browser-executable=/usr/bin/google-chrome', '--concurrency=2', '--crf=16'], check=True)
N = int(TOT * SR)
def rd(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).copy()
def put(a, t0, s, g=1.0):
    i = int(t0 * SR)
    if i < 0 or i >= N: return
    a[i:i + len(s)] += g * s[:N - i]
bp = lambda x, lo, hi: lfilter(*butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'), x)
lp = lambda x, hi: lfilter(*butter(2, hi / (SR / 2), 'low'), x)
hp = lambda x, lo: lfilter(*butter(2, lo / (SR / 2), 'high'), x)
X = lambda d: np.arange(int(d * SR)) / SR
fx = lambda n: (lambda a: a / (np.abs(a).max() + 1e-9))(rd('assets/sfx/impact-sounds/' + n))
tt = np.arange(N) / SR
def verb(x, tail, wet):
    ir = rng.normal(0, 1, int(tail * SR)) * np.exp(-X(tail) * (6.5 / tail)); ir = bp(ir, 250, 5000); ir[int(0.03 * SR)] += 1.5; ir /= np.abs(ir).sum() / 3.2
    return x + wet * fftconvolve(x, ir)[:N]
narr = np.zeros(N); chars = np.zeros(N)
for i in range(8):
    a = rd(f'{VD}/{i:03d}.wav')
    if WHO[i] == 'narr':   # documentary voice: warm, low, a touch of body
        a = hp(a, 70); a = a + 0.35 * lp(a, 220); a = np.tanh(a * 1.3) / np.tanh(1.3); put(narr, vstart[i], a, 1.0)
    else:
        a = hp(a, 110); a = np.tanh(a * 1.8) / np.tanh(1.8); put(chars, vstart[i], a, 1.0)
narr = verb(narr, 1.1, 0.16); chars = verb(chars, 0.4, 0.06)
voice = narr / (np.abs(narr).max() + 1e-9) * 0.95 + chars / (np.abs(chars).max() + 1e-9) * 0.95
# rain bed: outside loud, inside (shop) muffled, silent for the title
rain = bp(rng.normal(0, 1, N), 1200, 7500) * 0.05 + lp(rng.normal(0, 1, N), 300) * 0.05
gr = np.full(N, 1.0)
def seg(a, b, g): gr[(tt >= a) & (tt < b)] = g
seg(0, cut['s03'], 0.45); seg(cut['s02'], cut['s03'], 0.0); seg(cut['s04'], cut['s06'], 0.3); seg(cut['s06'], cut['s07'], 0.9); seg(cut['s07'], cut['s08'], 0.15)
seg(cut['s10'], cut['s11'], 0.3); seg(cut['s11'], TOT + 1, 0.55)
gr = np.convolve(gr, np.ones(4800) / 4800, 'same'); rain *= gr
# drone / tension bed
def drone(f, g): return np.sin(2 * np.pi * f * tt + 0.8 * np.sin(2 * np.pi * 0.11 * tt)) * g
dr = drone(55, 0.5) + drone(82.4, 0.28) + drone(110.2, 0.18) + drone(116.5, 0.1)
dr = lp(dr * (0.7 + 0.3 * np.sin(2 * np.pi * 0.07 * tt)), 900)
dg = np.full(N, 0.10)
dg[(tt >= cut['s02']) & (tt < cut['s03'])] = 0.0                                  # silence on the title
dg[(tt >= cut['s07']) & (tt < cut['s08'])] = 0.16                                 # clue: tension up
dg[(tt >= cut['s10'])] = 0.14; dg[(tt >= cut['s11'])] = 0.08
dg = np.convolve(dg, np.ones(24000) / 24000, 'same'); dr *= dg
sfx = np.zeros(N)
def thump(t0, g): x = X(0.4); put(sfx, t0, np.sin(2 * np.pi * 58 * x) * np.exp(-x * 14), g)
for k in range(3): thump(0.15 + k * 1.1, 0.7); thump(0.45 + k * 1.1, 0.45)       # heartbeat in the safe shot
def riser(t0, d, g):
    x = X(d); s = bp(rng.normal(0, 1, len(x)), 600, 6000) * (x / d) ** 2.2; put(sfx, t0, s, g)
riser(cut['s02'] - 1.1, 1.1, 0.35)
ti = cut['s02']; put(sfx, ti, fx('impactPunch_heavy_002.ogg'), 0.9); x = X(1.8); put(sfx, ti, np.sin(2 * np.pi * 42 * x) * np.exp(-x * 2.4), 0.8)
for sid in ['s03', 's04', 's05', 's06', 's07', 's08', 's09', 's10', 's11']:
    x = X(0.22); put(sfx, cut[sid] - 0.06, bp(rng.normal(0, 1, len(x)), 500, 5000) * np.sin(np.pi * x / 0.22) ** 2, 0.1)
put(sfx, cut['s06'], fx('impactPunch_heavy_000.ogg'), 0.4)                        # Lou bursts in
# phone footage glitch: stutters + low hum
t7 = cut['s07']
for k in range(9):
    x = X(0.05 + 0.05 * rng.random()); put(sfx, t7 + 0.3 + k * 0.33 + rng.random() * 0.1, bp(rng.normal(0, 1, len(x)), 1500, 9000) * 0.25, 0.5)
x = X(3.4); put(sfx, t7 + 0.1, np.sin(2 * np.pi * 120 * x) * 0.06 * np.sin(np.pi * x / 3.4), 1)
put(sfx, t7 + 2.0, (lambda y: np.sin(2 * np.pi * 880 * y) * np.exp(-y * 20) * 0.2)(X(0.3)), 1)  # silhouette spotted
# end: boom after 'peace were over', marker scratches while writing, key sting
tw = vstart[7] + D[7] + 0.1; x = X(2.2); put(sfx, tw, np.sin(2 * np.pi * 48 * x) * np.exp(-x * 2.0), 0.9); put(sfx, tw, fx('impactSoft_heavy_001.ogg'), 0.6)
t11 = cut['s11']
for k in range(9):
    x = X(0.09); put(sfx, t11 + 0.65 + k * 0.1, bp(rng.normal(0, 1, len(x)), 1800, 7000) * np.sin(np.pi * x / 0.09), 0.18)
x = X(2.0); put(sfx, t11 + 2.0, (np.sin(2 * np.pi * 46 * x) + 0.4 * np.sin(2 * np.pi * 92 * x)) * np.exp(-x * 1.7), 0.8)
mix = voice * 1.0 + rain + dr + sfx * 0.85
mix /= np.abs(mix).max() / 0.95
mix.astype(np.float32).tofile('/tmp/l1/mix.f32')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/l1/video.mp4', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '/tmp/l1/mix.f32',
    '-filter_complex', '[1:a]loudnorm=I=-14:TP=-1.5,aresample=48000[a];[0:v]noise=alls=3:allf=t,format=yuv420p[v]', '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium',
    '-profile:v', 'high', '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-movflags', '+faststart', '-shortest', 'out/ledger/ledger1.mp4'], check=True)
print('done')
