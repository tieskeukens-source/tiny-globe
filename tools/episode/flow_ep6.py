# THE BLOCK #6 "One Wing": Flow clips (silent) + cloned voices + drill beat + foley -> out/block/block6.mp4
import os, sys, subprocess, json, numpy as np
from scipy.signal import butter, lfilter, fftconvolve
sys.path.insert(0, 'tools/episode'); from drill import beat
C = 'assets/flow/clips'; VD = 'voices/block6/voice'; SR = 48000; rng = np.random.default_rng(6)
# (clip, in, out, [(line, local time)], phone?)
SEG = [('c1_box', 0.0, 4.2, [(0, 0.30)], 0),
       ('c2_dre', 1.6, 7.4, [(1, 0.35), (2, 2.85)], 0),
       ('c3_fast', 0.0, 2.0, [(3, 0.05)], 0),
       ('c3_fast', 4.0, 7.6, [(4, 0.15)], 0),
       ('c4_eat', 0.0, 4.6, [(5, 0.35)], 1),
       ('c5_bone', 0.0, 7.2, [(6, 1.25), (7, 3.55)], 0)]
os.makedirs('/tmp/e6', exist_ok=True); parts = []; t = 0; lines = []; cuts = []
for k, (c, a, b, ls, ph) in enumerate(SEG):
    vf = 'scale=1080:1920:flags=lanczos,fps=30'
    if ph:  # phone footage: smaller, rounded black frame, red REC dot, over a dark blur
        vf = ('split[a][b];[a]scale=1080:1920,boxblur=30,eq=brightness=-0.35[bg];[b]scale=840:1494,pad=880:1534:20:20:black[fg];'
              '[bg][fg]overlay=100:193,drawbox=x=150:y=245:w=26:h=26:color=red@0.9:t=fill,fps=30')
    o = f'/tmp/e6/p{k}.mp4'; parts.append(o)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-to', str(b), '-i', f'{C}/{c}.mp4', '-an', '-vf', vf,
                    '-c:v', 'libx264', '-crf', '14', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', o], check=True)
    for i, lt in ls: lines.append((i, t + lt, ph))
    cuts.append(t); t += b - a
T = t; N = int(T * SR); print('total', round(T, 2))
open('/tmp/e6/list.txt', 'w').write(''.join(f"file '{p}'\n" for p in parts))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', '/tmp/e6/list.txt', '-c', 'copy', '/tmp/e6/video.mp4'], check=True)

def rd(p):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).copy()
def put(arr, t0, s, g=1.0):
    i = int(t0 * SR); arr[i:i + len(s)] += g * s[:max(0, N - i)]
bp = lambda x, lo, hi: lfilter(*butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'), x)
lp = lambda x, hi: lfilter(*butter(2, hi / (SR / 2), 'low'), x)
hp = lambda x, lo: lfilter(*butter(2, lo / (SR / 2), 'high'), x)
X = lambda d: np.arange(int(d * SR)) / SR
fx = lambda n: (lambda a: a / (np.abs(a).max() + 1e-9))(rd('assets/sfx/impact-sounds/' + n))
def whoosh(d=0.3):
    x = X(d); return bp(rng.normal(0, 1, len(x)), 400, 5000) * np.sin(np.pi * x / d) ** 2
voice = np.zeros(N)
for i, t0, ph in lines:
    a = hp(rd(f'{VD}/{i:03d}.wav'), 110); a = np.tanh(a * 1.8) / np.tanh(1.8)
    if ph: a = bp(a, 500, 3800) * 1.6  # through a phone speaker
    put(voice, t0, a)
voice /= np.abs(voice).max() / 0.9
x = X(0.5); ir = rng.normal(0, 1, len(x)) * np.exp(-x * 30); ir[int(0.045 * SR)] += 2.5; ir = bp(ir, 300, 4000); ir /= np.abs(ir).sum() / 4
voice += 0.05 * fftconvolve(voice, ir)[:N]
tt = np.arange(N) / SR
amb = lp(rng.normal(0, 1, N), 400) * 0.02 + bp(rng.normal(0, 1, N), 2000, 4000) * 0.0015
sfx = np.zeros(N)
put(sfx, 3.35, whoosh(0.25), 0.25); put(sfx, 3.55, fx('impactPunch_heavy_002.ogg'), 0.5)        # crash zoom on the box
for c in cuts[1:]: put(sfx, c - 0.05, whoosh(0.18), 0.1)
tp = cuts[4]; x = X(0.25); ping = (np.sin(2 * np.pi * 1320 * x) + 0.5 * np.sin(2 * np.pi * 1980 * x)) * np.exp(-x * 14)
put(sfx, tp - 0.15, ping, 0.15)                                                                   # video starts
tb = cuts[5]; put(sfx, tb + 6.0, fx('impactSoft_medium_002.ogg'), 0.45); put(sfx, tb + 6.12, fx('impactWood_light_001.ogg'), 0.3)  # bone hits floor
m = beat(T + 1, seed=12)[:N]; m = np.tanh(m * 1.1); m /= np.abs(m).max() + 1e-9
g = np.full(N, 0.16)
g[(tt > cuts[4]) & (tt < cuts[5])] = 0.07                        # under the phone video
g[tt > cuts[5]] = 0.0                                            # silence for the reveal
g[tt > tb + 6.0] = 0.18                                          # back in when the bone drops
g = np.convolve(g, np.ones(2400) / 2400, 'same')
mix = voice + amb + sfx * 0.9 + m * g
mix /= np.abs(mix).max() / 0.95
(mix.astype(np.float32)).tofile('/tmp/e6/mix.f32')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/e6/video.mp4', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '/tmp/e6/mix.f32',
    '-filter_complex', '[1:a]loudnorm=I=-14:TP=-1.5,aresample=48000[a];[0:v]colorbalance=rs=.02:bs=-.02,eq=contrast=1.04:saturation=1.08,unsharp=5:5:0.4,noise=alls=3:allf=t[v]',
    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-movflags', '+faststart', '-shortest', 'out/block/block6.mp4'], check=True)
json.dump({'cuts': cuts, 'lines': lines, 'total': T}, open('/tmp/e6/tl.json', 'w'))
