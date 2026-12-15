# Mix "The Last Card": voice lines on the lines.json timeline + score (ducked) + snow footsteps, mailbox, paper, door creak, bells; -14 LUFS.
# usage: python3 tools/episode/mix_lastcard.py <voice_dir> <lines.json> <music.wav> <out.wav> <total_s>
import json, sys, glob, subprocess, numpy as np, soundfile as sf, librosa
VD, LJ, MU, OUT, TOTAL = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5])
SR = 44100; N = int(TOTAL * SR)
L = json.load(open(LJ))["lines"]
voice = np.zeros(N)
for l in L:
    y, _ = librosa.load(f"{VD}/{l['i']:03d}.wav", sr=SR, mono=True)
    a = int(l["start"] * SR); b = min(N, a + len(y)); voice[a:b] += y[: b - a]
mus, _ = librosa.load(MU, sr=SR, mono=True); mus = np.pad(mus, (0, max(0, N - len(mus))))[:N]
env = np.abs(voice); k = int(0.25 * SR); env = np.convolve(env, np.ones(k) / k, "same"); env = env / (env.max() + 1e-9)
duck = 1 - 0.55 * np.clip(env * 6, 0, 1)
sfx = np.zeros(N)
def put(f, t, g=1.0):
    y, _ = librosa.load(f, sr=SR, mono=True); a = int(t * SR); b = min(N, a + len(y)); sfx[a:b] += y[: b - a] * g
def wd(i, word, n=0):
    c = 0
    for x in L[i]["words"]:
        if "".join(ch for ch in x[2].lower() if ch.isalpha()) == word:
            if c == n: return x[0]
            c += 1
    return L[i]["start"]
steps = sorted(glob.glob("assets/sfx/impact-sounds/footstep_snow_*.ogg"))
def walk(a, b, rate, g):
    t, k = a, 0
    while t < b: put(steps[k % len(steps)], t, g); t += rate; k += 1
walk(0.6, wd(0, "every", 2) - 0.1, 0.42, 0.22)                      # delivering along the street
walk(wd(2, "nobody"), L[3]["start"] - 0.1, 0.5, 0.18)               # alone on the street
walk(L[3]["start"], wd(3, "then") - 0.1, 0.62, 0.16)                # slower: the card feels heavy
walk(L[5]["start"], wd(5, "and") - 0.1, 0.45, 0.24)                 # through the snow to the post office
put("assets/sfx/rpg-audio/bookPlace1.ogg", wd(0, "every", 2) + 0.55, 0.35)   # card drops into the mailbox
put("assets/sfx/rpg-audio/bookFlip1.ogg", L[1]["start"] - 0.15, 0.35)        # looking at the card
put("assets/sfx/rpg-audio/cloth1.ogg", wd(2, "pocket") - 0.1, 0.4)          # into the pocket
put("assets/sfx/rpg-audio/bookFlip2.ogg", wd(6, "on") - 0.2, 0.35)          # turning the card
put("assets/sfx/rpg-audio/creak1.ogg", wd(5, "and") + 0.35, 0.4)                  # the door creaks
bell = sorted(glob.glob("assets/sfx/impact-sounds/impactBell_heavy_*.ogg"))
lt = next(x[0] for x in L[7]["words"] if x[2].lower().startswith("light"))
put(bell[0], lt - 0.25, 0.32); put(bell[2], L[8]["start"] + 2.2, 0.3)
mix = voice * 1.0 + mus * duck * 0.32 + sfx
sf.write("/tmp/premix.wav", np.stack([mix, mix], 1), SR)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "/tmp/premix.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", OUT], check=True)
print("mixed", OUT)
