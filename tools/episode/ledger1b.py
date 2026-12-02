# THE LEDGER part 1 v2: fast-cut timeline from voice lengths + mouth windows from audio -> Remotion -> mix -> out/ledger/ledger1b.mp4
import os, sys, json, subprocess, numpy as np
from scipy.signal import butter, lfilter, fftconvolve
VD = os.environ.get('VD', 'voices/ledger1b/voice'); SR = 48000; rng = np.random.default_rng(41); FPS = 30
LN = [('narr', "By sunrise, twenty years of peace were over."), ('narr', "Twelve hours earlier."), ('narr', "Southside. Home of the chicken shop crew."),
      ('lou', "Who's got the last wing, fam?"), ('fast', "Smile, bruv. You're on camera."), ('mum', "Dinner's ready, my darlings!"), ('narr', "And then there's Tower Block."),
      ('vex', "Southside's loud today."), ('kane', "Let them talk."), ('narr', "Two blocks. One rule. Nobody touches the Ledger."),
      ('narr', "Every debt. Every secret. Every street."), ('narr', "Boss Man kept it locked. Always."), ('narr', "Until tonight."), ('dre', "Boss Man? ...Where is he?"),
      ('lou', "Kane took it! It was Kane!"), ('narr', "The only witness was a phone."), ('narr', "Up on the roof, Kane was already awake."), ('kane', "They think I took it."),
      ('narr', "But somebody else already had it.")]
ORDER = list(range(12)) + ['x'] + list(range(12, 19))
LNX = {'x': ('narr', "Whoever holds it, owns both blocks.")}
NL = len(ORDER)
def path(i): return 'voices/ledger1c/voice/000.wav' if i == 'x' else f'{VD}/{i:03d}.wav'
LNf = lambda i: LNX[i] if i == 'x' else LN[i]
dur = lambda i: float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path(i)], capture_output=True, text=True).stdout)
D = {i: dur(i) for i in ORDER}
SRr = 16000
def env(i):   # 30 fps loudness envelope of line i
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path(i), '-f', 'f32le', '-ac', '1', '-ar', str(SRr), '-'], capture_output=True, check=True).stdout, np.float32)
    h = SRr // FPS; n = len(a) // h; r = np.sqrt((a[:n * h].reshape(n, h) ** 2).mean(1)); return r
def mouth_frames(i):
    r = env(i); thr = 0.22 * np.percentile(r, 95); o = r > thr
    for k in range(1, len(o) - 1):          # fill 1-frame gaps
        if not o[k] and o[k - 1] and o[k + 1]: o[k] = True
    return o
# crop presets (fx, fy, z0, z1, fx1, fy1)
WIDE = dict(move='push')
P = {  # line -> (offset before voice, tail after voice, [ (weight, img, extras) ])
 0: (0.15, 0.3, [(1.3, 's10_standoff.png', dict(fx=.5, fy=.62, z0=2.0, z1=1.0, move='zoomout')), (1, 's10_standoff.png', dict(fx=.72, fy=.5, z0=1.5, z1=1.7)), (1, 's10_standoff.png', dict(fx=.24, fy=.55, z0=1.5, z1=1.7))]),
 1: (0.1, 0.35, [(1, 's10_standoff.png', dict(fx=.5, fy=.55, z0=1.0, z1=1.35, rewind=1, glitch=1, shake=1))]),
 2: (0.15, 0.2, [(1, 'n01_southside.png', dict(fx=.78, fy=.42, z0=2.3, z1=1.0, rain=1, tag='SOUTHSIDE', move='zoomout')), (1, 'n01_southside.png', dict(fx=.3, fy=.55, z0=1.25, z1=1.4, fx1=.55, fy1=.55, rain=1))]),
 3: (0.1, 0.25, [(1, 'n01_closed.png', dict(fx=.42, fy=.53, z0=1.7, z1=1.85, talk=1, rain=1, img2='n01_louopen.png', mouth=1))]),
 4: (0.1, 0.25, [(1, 'n01_closed.png', dict(fx=.76, fy=.52, z0=1.7, z1=1.85, talk=1, rain=1, img2='n01_fastopen.png', mouth=1))]),
 5: (0.1, 0.3, [(1, 'n01_closed.png', dict(fx=.27, fy=.16, z0=1.7, z1=1.9, talk=1, rain=1, img2='n01_mumopen.png', mouth=1))]),
 6: (0.15, 0.2, [(1, 'n02_tower.png', dict(fx=.4, fy=.04, z0=2.4, z1=1.0, fx1=.5, fy1=.5, rain=1, tag='TOWER BLOCK', move='zoomout')), (1, 'n02_tower.png', dict(fx=.5, fy=.7, z0=1.05, z1=1.2, rain=1))]),
 7: (0.1, 0.25, [(1, 'n02_tower.png', dict(fx=.79, fy=.62, z0=1.7, z1=1.85, talk=1, rain=1, img2='n02_vexopen.png', mouth=1))]),
 8: (0.1, 0.35, [(1, 'n02_tower.png', dict(fx=.49, fy=.58, z0=1.7, z1=1.85, talk=1, rain=1, img2='n02_kaneopen.png', mouth=1))]),
 9: (0.15, 0.25, [(1, 's03_street.png', dict(fx=.5, fy=.5, z0=1.0, z1=1.25, rain=1)), (1, 's01_safe.png', dict(fx=.5, fy=.55, z0=1.0, z1=1.3, flicker=1))]),
 10: (0.1, 0.2, [(1, 's04_shop.png', dict(fx=.35, fy=.5, z0=1.2, z1=1.35)), (1, 's01_safe.png', dict(fx=.5, fy=.7, z0=1.35, z1=1.2, flicker=1)), (1, 's03_street.png', dict(fx=.78, fy=.35, z0=1.5, z1=1.7, rain=1))]),
 11: (0.1, 0.25, [(1, 's04_shop.png', dict(fx=.5, fy=.55, z0=1.0, z1=1.2)), (1, 's04_shop.png', dict(fx=.52, fy=.65, z0=1.5, z1=1.8))]),
 'x': (0.1, 0.3, [(1, 's01_safe.png', dict(fx=.5, fy=.6, z0=2.2, z1=1.0, flicker=1, move='zoomout')), (1, 's03_street.png', dict(fx=.5, fy=.5, z0=1.0, z1=1.5, fx1=.62, fy1=.45, rain=1))]),
 12: (0.1, 0.5, [(1, 's01_safe.png', dict(fx=.5, fy=.55, z0=1.0, z1=2.4, flicker=1, shake=1, move='crash'))]),
 13: (0.1, 0.35, [(1, 's05_dre.png', dict(fx=.5, fy=.3, z0=1.15, z1=1.35, talk=1, img2='s05_dre_open.png', mouth=13))]),
 14: (0.05, 0.3, [(1, 's06_lou_closed.png', dict(fx=.5, fy=.4, z0=1.2, z1=1.0, move='punch', talk=1, shake=1, img2='s06_lou.png', mouth=14)), (1, 's06_lou_closed.png', dict(fx=.52, fy=.28, z0=1.6, z1=1.8, talk=1, img2='s06_lou.png', mouth=14))]),
 15: (0.1, 0.3, [(1, 's07_phone.png', dict(fx=.4, fy=.42, z0=1.0, z1=1.25, glitch=1)), (1, 's07_phone.png', dict(fx=.55, fy=.4, z0=1.35, z1=1.1, glitch=1))]),
 16: (0.1, 0.25, [(1, 's08_kane_roof.png', dict(fx=.5, fy=.4, z0=1.25, z1=1.0, rain=1)), (1, 's08_kane_roof.png', dict(fx=.5, fy=.55, z0=1.8, z1=2.0, rain=1))]),
 17: (0.1, 0.6, [(1, 's09_kane_close.png', dict(fx=.5, fy=.38, z0=1.1, z1=1.3, talk=1, img2='s09_kane_open.png', mouth=17))]),
 18: (0.35, 3.6, [(1, 's11_note.png', dict(fx=.5, fy=.45, z0=1.0, z1=1.5, note=1))]),
}
shots = []; subs = []; vstart = {}; t = 0.0; loc = []
def add(sid, img, d, **ex):
    global t
    shots.append(dict(id=sid, img=img, start=round(t, 3), dur=round(d, 3), **ex)); t += d
# hook (line 0), title slam, then lines 1..18
def line(i):
    global t
    off, tail, S = P[i]; total = off + D[i] + tail; wsum = sum(w for w, _, _ in S); t0 = t; vstart[i] = t0 + off
    m = mouth_frames(i) if any('mouth' in e for _, _, e in S) else None
    for k, (w, img, ex) in enumerate(S):
        d = total * w / wsum; ex = dict(ex); ex.setdefault('move', 'push'); ex.setdefault('fx1', ex['fx']); ex.setdefault('fy1', ex['fy'])
        if 'mouth' in ex:
            ex.pop('mouth'); f0 = int(round((t - vstart[i]) * FPS)); win = []; a = None
            for fi in range(int(round(d * FPS))):
                g = f0 + fi; op = 0 <= g < len(m) and m[g]
                if op and a is None: a = fi
                if (not op) and a is not None: win.append([a, fi]); a = None
            if a is not None: win.append([a, int(round(d * FPS))])
            ex['mouth'] = win
        add(f'l{i}_{k}', img, d, **ex)
    subs.append(dict(t=round(vstart[i], 3), d=round(D[i] + 0.12, 3), s='narr' if LNf(i)[0] == 'narr' else 'c', x=LNf(i)[1], hide=(i == 1)))
line(0)
t_title = t; add('title', '', 1.5, title=1)
for i in ORDER[1:]: line(i)
TOT = round(t, 2); json.dump(dict(total=TOT, fps=FPS, shots=shots, subs=subs), open('src/videos/ledger1/timeline1b.json', 'w'), indent=1)
print('total', TOT, len(shots), 'shots')
os.makedirs('/tmp/l1b', exist_ok=True); os.makedirs('out/ledger', exist_ok=True)
if '--nosound' in sys.argv: sys.exit()
if not os.path.exists('/tmp/l1b/video.mp4') or '--rerender' in sys.argv:
    subprocess.run(['npx', 'remotion', 'render', 'src/index.ts', 'Ledger1B', '/tmp/l1b/video.mp4', '--browser-executable=/usr/bin/google-chrome', '--concurrency=2', '--crf=16'], check=True)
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
for i in ORDER:
    a = rd(path(i))
    if LNf(i)[0] == 'narr': a = hp(a, 70); a = a + 0.35 * lp(a, 220); a = np.tanh(a * 1.3) / np.tanh(1.3); put(narr, vstart[i], a, 1.0)
    else: a = hp(a, 110); a = np.tanh(a * 1.8) / np.tanh(1.8); put(chars, vstart[i], a, 1.0)
narr = verb(narr, 1.1, 0.16); chars = verb(chars, 0.4, 0.06)
voice = narr / (np.abs(narr).max() + 1e-9) * 0.95 + chars / (np.abs(chars).max() + 1e-9) * 0.95
# ambience per shot
rain = bp(rng.normal(0, 1, N), 1200, 7500) * 0.05 + lp(rng.normal(0, 1, N), 300) * 0.05
gr = np.full(N, 0.45)
for s in shots:
    a, b = s['start'], s['start'] + s['dur']; img = s['img']
    g = 0.45
    if s.get('title'): g = 0.0
    elif img in ('s04_shop.png', 's01_safe.png'): g = 0.25
    elif img == 's07_phone.png': g = 0.12
    elif s.get('rewind'): g = 0.0
    elif img == 's11_note.png': g = 0.55
    gr[(tt >= a) & (tt < b)] = g
gr = np.convolve(gr, np.ones(4800) / 4800, 'same'); rain *= gr
def drone(f, g): return np.sin(2 * np.pi * f * tt + 0.8 * np.sin(2 * np.pi * 0.11 * tt)) * g
dr = drone(55, 0.5) + drone(82.4, 0.28) + drone(110.2, 0.18) + drone(116.5, 0.1)
dr = lp(dr * (0.7 + 0.3 * np.sin(2 * np.pi * 0.07 * tt)), 900)
dg = np.full(N, 0.11); dg[(tt >= t_title) & (tt < t_title + 1.5)] = 0.0
t_ph = [s['start'] for s in shots if s['img'] == 's07_phone.png']
if t_ph: dg[tt >= t_ph[0]] = 0.17
dg = np.convolve(dg, np.ones(24000) / 24000, 'same'); dr *= dg
sfx = np.zeros(N)
def thump(t0, g): x = X(0.4); put(sfx, t0, np.sin(2 * np.pi * 58 * x) * np.exp(-x * 14), g)
for k in range(2): thump(0.1 + k * 1.0, 0.45); thump(0.4 + k * 1.0, 0.3)           # heartbeat under the hook
def riser(t0, d, g): x = X(d); s = bp(rng.normal(0, 1, len(x)), 600, 6000) * (x / d) ** 2.2; put(sfx, t0, s, g)
riser(t_title - 0.8, 0.8, 0.4)
put(sfx, t_title, fx('impactPunch_heavy_002.ogg'), 0.9); x = X(1.6); put(sfx, t_title, np.sin(2 * np.pi * 42 * x) * np.exp(-x * 2.4), 0.8)
# rewind: tape whine sweeping up then thunk
tr = [s for s in shots if s.get('rewind')][0]; d = tr['dur']; x = X(d)
sw = np.sin(2 * np.pi * np.cumsum(300 + 2600 * (x / d) ** 1.5) / SR) * 0.2 + bp(rng.normal(0, 1, len(x)), 2000, 9000) * 0.25 * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * x))
put(sfx, tr['start'], sw, 0.5)
# soft whoosh on every cut except title / rewind
for k, s in enumerate(shots):
    if s.get('title') or s['id'] == 'l0_0' or k % 3 != 0: continue
    x = X(0.25); put(sfx, s['start'] - 0.06, bp(rng.normal(0, 1, len(x)), 400 + 300 * (k % 2), 4200 + 800 * (k % 3)) * np.sin(np.pi * x / 0.25) ** 2, 0.08)
for s in shots:      # crash zoom on 'Until tonight'
    if s['id'] == 'l12_0': x = X(0.9); put(sfx, s['start'], bp(rng.normal(0, 1, len(x)), 300, 6000) * (x / 0.9) ** 2 * (x < 0.85), 0.35)
for s in shots:
    if s['img'] == 's06_lou.png' and s['id'].endswith('_0'): put(sfx, s['start'], fx('impactPunch_heavy_000.ogg'), 0.4)
    if s['img'] == 's01_safe.png' and s['id'] == 'l12_0': put(sfx, s['start'], fx('impactSoft_heavy_001.ogg'), 0.5)
for s in shots:   # phone footage glitch stutters
    if s['img'] == 's07_phone.png':
        for k in range(int(s['dur'] / 0.35)): x = X(0.05 + 0.05 * rng.random()); put(sfx, s['start'] + 0.1 + k * 0.33 + rng.random() * 0.1, bp(rng.normal(0, 1, len(x)), 1500, 9000) * 0.25, 0.5)
t18 = [s for s in shots if s['img'] == 's11_note.png'][0]['start']
for k in range(9): x = X(0.09); put(sfx, t18 + 0.75 + k * 0.1, bp(rng.normal(0, 1, len(x)), 1800, 7000) * np.sin(np.pi * x / 0.09), 0.18)
x = X(2.0); put(sfx, t18 + 2.1, (np.sin(2 * np.pi * 46 * x) + 0.4 * np.sin(2 * np.pi * 92 * x)) * np.exp(-x * 1.7), 0.8)
subprocess.run(['python3', 'tools/episode/compose_ledger1b.py', 'src/videos/ledger1/timeline1b.json', '/tmp/l1b/music.wav'], check=True)
mus = rd('/tmp/l1b/music.wav'); mus = np.pad(mus, (0, max(0, N - len(mus))))[:N]; mus = mus / (np.abs(mus).max() + 1e-9)
duck = np.ones(N)
for i in ORDER: duck[int(vstart[i] * SR):int((vstart[i] + D[i]) * SR)] = 0.45
duck = np.convolve(duck, np.ones(7200) / 7200, 'same'); mus = mus * duck * 0.55
mix = voice * 1.0 + rain + dr * 0.6 + sfx * 0.85 + mus
mix /= np.abs(mix).max() / 0.95
mix.astype(np.float32).tofile('/tmp/l1b/mix.f32')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/l1b/video.mp4', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '/tmp/l1b/mix.f32',
    '-filter_complex', '[1:a]loudnorm=I=-14:TP=-1.5,aresample=48000[a];[0:v]noise=alls=3:allf=t,format=yuv420p[v]', '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium',
    '-profile:v', 'high', '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-movflags', '+faststart', '-shortest', 'out/ledger/ledger1b.mp4'], check=True)
print('done')
