# Mix "The Snowman Thief": voice lines on the lines.json timeline + score (ducked) + snow footsteps + bell; -14 LUFS.
# usage: python3 tools/episode/mix_snowthief.py <voice_dir> <lines.json> <music.wav> <out.wav> <total_s>
import json, sys, glob, subprocess, numpy as np, soundfile as sf, librosa
VD, LJ, MU, OUT, TOTAL = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5])
SR = 44100; N = int(TOTAL * SR)
L = json.load(open(LJ))["lines"]
voice = np.zeros(N)
for l in (L if VD != "none" else []):
    y, _ = librosa.load(f"{VD}/{l['i']:03d}.wav", sr=SR, mono=True)
    a = int(l["start"] * SR); b = min(N, a + len(y)); voice[a:b] += y[: b - a]
mus, _ = librosa.load(MU, sr=SR, mono=True); mus = np.pad(mus, (0, max(0, N - len(mus))))[:N]
# duck the score under speech (smoothed envelope)
env = np.abs(voice); k = int(0.25 * SR); env = np.convolve(env, np.ones(k) / k, "same"); env = env / (env.max() + 1e-9)
duck = 1 - 0.55 * np.clip(env * 6, 0, 1) if VD != 'none' else np.ones(N) * 2.2
sfx = np.zeros(N)
def put(f, t, g=1.0):
    y, _ = librosa.load(f, sr=SR, mono=True); a = int(t * SR); b = min(N, a + len(y)); sfx[a:b] += y[: b - a] * g
steps = sorted(glob.glob("assets/sfx/impact-sounds/footstep_snow_*.ogg"))
w = lambda i, j: L[i]["words"][min(j, len(L[i]["words"]) - 1)][0]
for a, b, rate, g in [(w(7, 2), L[9]["start"] + L[9]["dur"], 0.55, 0.35), (L[17]["start"], L[18]["start"], 0.42, 0.25)]:
    t, k = a, 0
    while t < b: put(steps[k % len(steps)], t, g); t += rate; k += 1
bell = sorted(glob.glob("assets/sfx/impact-sounds/impactBell_heavy_*.ogg"))
put(bell[0], L[18]["start"] + 2.2, 0.35); put(bell[2], w(13, 6) - 0.05, 0.18)
mix = voice * 1.0 + mus * duck * 0.32 + sfx
sf.write("/tmp/premix.wav", np.stack([mix, mix], 1), SR)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "/tmp/premix.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", OUT], check=True)
print("mixed", OUT)
