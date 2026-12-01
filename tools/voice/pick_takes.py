# Pick the most expressive take per line: pitch movement (semitones) + loudness contour, no run-ons or long gaps.
# Copies the winner over <i>.wav (the original take 1 stays as <i>_t1.wav).
# usage: python3 tools/voice/pick_takes.py <voice_dir>
import glob, os, re, shutil, sys, json
import numpy as np, librosa

vd = sys.argv[1]; report = {}
for f in sorted(glob.glob(f'{vd}/[0-9][0-9][0-9]_t1.wav')):
    i = os.path.basename(f)[:3]
    takes = sorted(glob.glob(f'{vd}/{i}_t*.wav'))
    if len(takes) < 2: continue
    rows = []
    for tk in takes:
        y, sr = librosa.load(tk, sr=16000)
        d = len(y) / sr
        f0 = librosa.yin(y, fmin=70, fmax=400, sr=sr, frame_length=1024)
        rms = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
        n = min(len(f0), len(rms)); f0, rms = f0[:n], rms[:n]
        voiced = rms > np.percentile(rms, 40)
        st = 12 * np.log2(f0[voiced] / np.median(f0[voiced])) if voiced.sum() > 5 else np.zeros(1)
        st = st[np.abs(st) < 12]                                   # ignore octave errors
        db = 20 * np.log10(rms[voiced] + 1e-5)
        quiet = (rms < np.percentile(rms, 90) * 0.06).astype(int)
        gap = max((len(x) for x in ''.join(map(str, quiet)).split('0')), default=0) * 256 / sr
        rows.append((tk, d, float(np.std(st)) if len(st) else 0.0, float(np.std(db)), gap))
    med = np.median([r[1] for r in rows])
    def score(r):
        s = r[2] + 0.15 * r[3]
        if r[1] > med * 1.35: s -= 2.0                              # dragged
        if r[4] > 0.7: s -= 1.5                                     # a long hole in the middle
        return s
    best = max(rows, key=score)
    shutil.copy(best[0], f'{vd}/{i}.wav')
    report[i] = {os.path.basename(r[0]): [round(r[1], 2), round(r[2], 2), round(r[3], 2), round(r[4], 2)] for r in rows} | {'pick': os.path.basename(best[0])}
    print(i, '->', os.path.basename(best[0]), [(round(r[1], 2), round(r[2], 2)) for r in rows], flush=True)
json.dump(report, open(f'{vd}/takes.json', 'w'), indent=1)
