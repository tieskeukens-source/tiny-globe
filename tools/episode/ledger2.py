# THE LEDGER part 2
import os, sys, json, subprocess, numpy as np
from scipy.signal import butter, lfilter, fftconvolve
VD = os.environ.get('VD', 'voices/ledger2/voice'); SR = 48000; rng = np.random.default_rng(41); FPS = 30
LN = [('narr', "One note. Four words."), ('dre', "Who put this here?"), ('narr', "By noon, all of Southside was in the chicken shop."),
      ('lou', "It's Kane! Let's go to Tower Block, right now!"), ('mum', "Sit down, all of you. Nobody is going anywhere."), ('fast', "Wait. Look at this."),
      ('narr', "Fast had slowed the footage down. Frame by frame."), ('fast', "The man in the hood. He's holding a key."), ('narr', "The same key as on the note."),
      ('narr', "Meanwhile, in Tower Block, Kane found a note of his own."), ('kane', "Midnight. The launderette. Come alone."), ('vex', "It's a trap, Kane."),
      ('kane', "Then we walk in with our eyes open."), ('dre', "Midnight. The launderette. I'm going."), ('lou', "Alone?! Are you mad?"),
      ('narr', "At midnight, two blocks finally met."), ('dre', "Where's Boss Man?"), ('kane', "You tell me."), ('narr', "Neither of them had the Ledger."),
      ('landlord', "Welcome, gentlemen. Please. Sit down."), ('narr', "The Landlord had arrived.")]
ORDER = list(range(len(LN))); NL = len(ORDER)
def path(i): return f'{VD}/{i:03d}.wav'
LNf = lambda i: LN[i]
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
N1 = 'n01_closed.png'
P = {
 0: (0.3, 0.3, [(1, 's11_note.png', dict(fx=.5, fy=.45, z0=1.5, z1=1.12, notefull=1, rain=0, tag='PART 2'))]),
 1: (0.1, 0.3, [(1, 's05_dre.png', dict(fx=.5, fy=.3, z0=1.15, z1=1.35, talk=1, img2='s05_dre_open.png', mouth=1))]),
 2: (0.15, 0.2, [(1, 'n01_southside.png', dict(fx=.78, fy=.42, z0=2.3, z1=1.0, rain=1, tag='SOUTHSIDE', move='zoomout')), (1, 'n01_southside.png', dict(fx=.3, fy=.55, z0=1.25, z1=1.4, fx1=.55, fy1=.55, rain=1))]),
 3: (0.05, 0.3, [(1, 's06_lou_closed.png', dict(fx=.5, fy=.4, z0=1.2, z1=1.0, move='punch', talk=1, shake=1, img2='s06_lou.png', mouth=1)), (1, 's06_lou_closed.png', dict(fx=.52, fy=.28, z0=1.6, z1=1.8, talk=1, img2='s06_lou.png', mouth=1))]),
 4: (0.1, 0.3, [(1, N1, dict(fx=.27, fy=.16, z0=1.7, z1=1.9, talk=1, rain=1, img2='n01_mumopen.png', mouth=1))]),
 5: (0.1, 0.25, [(1, N1, dict(fx=.76, fy=.52, z0=1.7, z1=1.85, talk=1, rain=1, img2='n01_fastopen.png', mouth=1))]),
 6: (0.1, 0.3, [(1, 's07_phone.png', dict(fx=.4, fy=.42, z0=1.0, z1=1.25, glitch=1)), (1, 's07_phone.png', dict(fx=.55, fy=.4, z0=1.35, z1=1.1, glitch=1))]),
 7: (0.1, 0.3, [(1, N1, dict(fx=.78, fy=.5, z0=2.0, z1=1.7, talk=1, rain=1, img2='n01_fastopen.png', mouth=1))]),
 8: (0.1, 0.5, [(1, 'phone_key.png', dict(fx=.72, fy=.4, z0=1.05, z1=1.5, glitch=1)), (1, 's11_note.png', dict(fx=.5, fy=.78, z0=1.6, z1=2.5, notefull=1, rain=0))]),
 9: (0.15, 0.2, [(1, 'n02_tower.png', dict(fx=.4, fy=.04, z0=2.4, z1=1.0, fx1=.5, fy1=.5, rain=1, tag='TOWER BLOCK', move='zoomout')), (1.2, 'kane_note.png', dict(fx=.5, fy=.5, z0=1.0, z1=1.0, note2=1))]),
 10: (0.1, 0.3, [(1, 's09_kane_close.png', dict(fx=.5, fy=.38, z0=1.1, z1=1.3, talk=1, img2='s09_kane_open.png', mouth=1))]),
 11: (0.1, 0.25, [(1, 'n02_tower.png', dict(fx=.79, fy=.62, z0=1.7, z1=1.85, talk=1, rain=1, img2='n02_vexopen.png', mouth=1))]),
 12: (0.1, 0.35, [(1, 'n02_tower.png', dict(fx=.49, fy=.58, z0=1.7, z1=1.85, talk=1, rain=1, img2='n02_kaneopen.png', mouth=1))]),
 13: (0.1, 0.3, [(1, 's05_dre.png', dict(fx=.5, fy=.22, z0=1.5, z1=1.75, talk=1, img2='s05_dre_open.png', mouth=1))]),
 14: (0.05, 0.3, [(1, N1, dict(fx=.42, fy=.53, z0=1.7, z1=1.9, talk=1, rain=1, img2='n01_louopen.png', mouth=1))]),
 15: (0.15, 0.25, [(1, 'laundrette_ext.png', dict(fx=.5, fy=.5, z0=1.0, z1=1.25, rain=1, tag='MIDNIGHT')), (1, 'laundrette_ext.png', dict(fx=.65, fy=.62, z0=2.0, z1=2.4, rain=1))]),
 16: (0.1, 0.3, [(1, 's05_dre.png', dict(fx=.5, fy=.27, z0=1.6, z1=1.8, talk=1, img2='s05_dre_open.png', mouth=1))]),
 17: (0.1, 0.4, [(1, 's09_kane_close.png', dict(fx=.5, fy=.4, z0=1.3, z1=1.15, talk=1, img2='s09_kane_open.png', mouth=1))]),
 18: (0.1, 0.5, [(1, 'faceoff.png', dict(fx=.5, fy=.5, z0=1.0, z1=1.3, flicker=1, shake=1)), (1, 'faceoff.png', dict(fx=.5, fy=.42, z0=2.0, z1=2.3, flicker=1))]),
 19: (0.3, 0.4, [(1, 'landlord.png', dict(fx=.5, fy=.5, z0=1.0, z1=1.25, flicker=1))]),
 20: (0.2, 2.0, [(1, 'landlord.png', dict(fx=.52, fy=.36, z0=1.8, z1=2.0, flicker=1)), (1.1, 'landlord.png', dict(fx=.52, fy=.4, z0=2.0, z1=3.2, flicker=1, shake=1, move='crash', tag='PART 3 SOON'))]),
}
shots = []; subs = []; vstart = {}; t = 0.0; loc = []
def add(sid, img, d, **ex):
    global t
    shots.append(dict(id=sid, img=img, start=round(t, 3), dur=round(d, 3), **ex)); t += d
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
    subs.append(dict(t=round(vstart[i], 3), d=round(D[i] + 0.12, 3), s='narr' if LNf(i)[0] == 'narr' else 'c', x=LNf(i)[1], hide=False))
for i in ORDER: line(i)
TOT = round(t, 2); json.dump(dict(total=TOT, fps=FPS, shots=shots, subs=subs), open('src/videos/ledger1/timeline2.json', 'w'), indent=1)
print('total', TOT, len(shots), 'shots')
os.makedirs('/tmp/l2', exist_ok=True); os.makedirs('out/ledger', exist_ok=True)
if '--nosound' in sys.argv: sys.exit()
if not os.path.exists('/tmp/l2/video.mp4') or '--rerender' in sys.argv:
    subprocess.run(['npx', 'remotion', 'render', 'src/index.ts', 'Ledger2', '/tmp/l2/video.mp4', '--browser-executable=/usr/bin/google-chrome', '--concurrency=2', '--crf=16'], check=True)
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
    elif LNf(i)[0] == 'landlord': a = hp(a, 60); a = a + 0.4 * lp(a, 200); a = np.tanh(a * 1.5) / np.tanh(1.5); L0 = len(a); ir = rng.normal(0, 1, int(1.6 * SR)) * np.exp(-X(1.6) * 4); ir = bp(ir, 250, 4000); ir /= np.abs(ir).sum() / 3.2; a = np.pad(a, (0, SR)); a = a + 0.35 * fftconvolve(a, ir)[:len(a)]; put(narr, vstart[i], a, 0.95)
    else: a = hp(a, 110); a = np.tanh(a * 1.8) / np.tanh(1.8); put(chars, vstart[i], a, 1.0)
narr = verb(narr, 1.1, 0.16); chars = verb(chars, 0.4, 0.06)
voice = narr / (np.abs(narr).max() + 1e-9) * 0.95 + chars / (np.abs(chars).max() + 1e-9) * 0.95
# ambience per shot
rain = bp(rng.normal(0, 1, N), 1200, 7500) * 0.05 + lp(rng.normal(0, 1, N), 300) * 0.05
gr = np.full(N, 0.45); hum = np.zeros(N)
for s in shots:
    a, b = s['start'], s['start'] + s['dur']; img = s['img']; g = 0.45
    if img in ('s07_phone.png', 'phone_key.png'): g = 0.12
    elif img in ('faceoff.png', 'landlord.png'): g = 0.0; hum[(tt >= a) & (tt < b)] = 1.0
    elif img in ('kane_note.png',): g = 0.3
    elif img == 's11_note.png': g = 0.5
    gr[(tt >= a) & (tt < b)] = g
gr = np.convolve(gr, np.ones(4800) / 4800, 'same'); rain *= gr
hum = np.convolve(hum, np.ones(4800) / 4800, 'same')
hum_s = (np.sin(2 * np.pi * 100 * tt) * 0.5 + np.sin(2 * np.pi * 200 * tt) * 0.25 + bp(rng.normal(0, 1, N), 2000, 6000) * 0.05 * (rng.random(N) > 0.98)) * hum * 0.05
def drone(f, g): return np.sin(2 * np.pi * f * tt + 0.8 * np.sin(2 * np.pi * 0.11 * tt)) * g
dr = drone(55, 0.5) + drone(82.4, 0.28) + drone(110.2, 0.18) + drone(116.5, 0.1)
dr = lp(dr * (0.7 + 0.3 * np.sin(2 * np.pi * 0.07 * tt)), 900)
dg = np.full(N, 0.10); t_ll = [s['start'] for s in shots if s['img'] == 'landlord.png'][0]
dg[tt >= t_ll] = 0.0; dg = np.convolve(dg, np.ones(24000) / 24000, 'same'); dr *= dg
sfx = np.zeros(N)
def thump(t0, g): x = X(0.4); put(sfx, t0, np.sin(2 * np.pi * 58 * x) * np.exp(-x * 14), g)
t_ft = [s['start'] for s in shots if s['id'] == 'l15_0'][0]
for k in range(6): thump(t_ft + k * 0.9, 0.35); thump(t_ft + 0.3 + k * 0.9, 0.22)          # midnight heartbeat
for k, s in enumerate(shots):                     # varied soft whooshes, every 3rd cut
    if k % 3 != 0 or k == 0: continue
    x = X(0.25); put(sfx, s['start'] - 0.06, bp(rng.normal(0, 1, len(x)), 400 + 300 * (k % 2), 4200 + 800 * (k % 3)) * np.sin(np.pi * x / 0.25) ** 2, 0.08)
for s in shots:
    if s['img'] == 's06_lou_closed.png' and s['id'].endswith('_0'): put(sfx, s['start'], fx('impactPunch_heavy_000.ogg'), 0.35)
    if s['img'] == 'phone_key.png': put(sfx, s['start'], fx('impactSoft_heavy_001.ogg'), 0.45)
    if s['img'] == 's07_phone.png' or s['img'] == 'phone_key.png':
        for k in range(int(s['dur'] / 0.4)): x = X(0.05 + 0.05 * rng.random()); put(sfx, s['start'] + 0.1 + k * 0.38 + rng.random() * 0.1, bp(rng.normal(0, 1, len(x)), 1500, 9000) * 0.22, 0.45)
    if s['id'] == 'l9_1':
        for k in range(10): x = X(0.09); put(sfx, s['start'] + 0.4 + k * 0.1, bp(rng.normal(0, 1, len(x)), 1800, 7000) * np.sin(np.pi * x / 0.09), 0.16)
t20 = [s['start'] for s in shots if s['id'] == 'l20_1'][0]
x = X(2.4); put(sfx, t20, (np.sin(2 * np.pi * 44 * x) + 0.4 * np.sin(2 * np.pi * 88 * x)) * np.exp(-x * 1.5), 0.9); put(sfx, t20, fx('impactPunch_heavy_002.ogg'), 0.6)
subprocess.run(['python3', 'tools/episode/compose_ledger2.py', 'src/videos/ledger1/timeline2.json', '/tmp/l2/music.wav'], check=True)
mus = rd('/tmp/l2/music.wav'); mus = np.pad(mus, (0, max(0, N - len(mus))))[:N]; mus = mus / (np.abs(mus).max() + 1e-9)
duck = np.ones(N)
for i in ORDER: duck[int(vstart[i] * SR):int((vstart[i] + D[i]) * SR)] = 0.45
duck = np.convolve(duck, np.ones(7200) / 7200, 'same'); mus = mus * duck * 0.55
mix = voice * 1.0 + rain + dr * 0.6 + hum_s + sfx * 0.85 + mus
mix /= np.abs(mix).max() / 0.95
mix.astype(np.float32).tofile('/tmp/l2/mix.f32')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/l2/video.mp4', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '/tmp/l2/mix.f32',
    '-filter_complex', '[1:a]loudnorm=I=-14:TP=-1.5,aresample=48000[a];[0:v]noise=alls=3:allf=t,format=yuv420p[v]', '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium',
    '-profile:v', 'high', '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-movflags', '+faststart', '-shortest', 'out/ledger/ledger2.mp4'], check=True)
print('done')
