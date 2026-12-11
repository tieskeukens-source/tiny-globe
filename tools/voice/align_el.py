# Word timings for ElevenLabs lines without a model: silences snap phrase ends, characters spread the rest.
import json, sys, numpy as np, librosa, re
EP, OUT = sys.argv[1], sys.argv[2]
L = json.load(open(f"src/videos/{EP}/lines.json"))
SR = 22050; t = 0.35; out = []
for i, l in enumerate(L["lines"]):
    y, _ = librosa.load(f"voices/{EP}/el/{i:03d}_t1.mp3", sr=SR)
    iv = librosa.effects.split(y, top_db=32, frame_length=1024, hop_length=256)
    a0, a1 = iv[0][0] / SR, iv[-1][1] / SR
    gaps = [((iv[k][1]) / SR, iv[k + 1][0] / SR) for k in range(len(iv) - 1) if (iv[k + 1][0] - iv[k][1]) / SR > 0.16]
    words = l["text"].split()
    if i == 7: t += 1.6
    # weights
    wt = [len(re.sub(r"\W", "", w)) + 1.5 for w in words]
    pun = [k for k, w in enumerate(words[:-1]) if re.search(r"[.,!?…:]$", w)]
    # split into phrases at the longest gaps matching punctuation count
    G = sorted(sorted(gaps, key=lambda g: g[1] - g[0], reverse=True)[:len(pun)])
    use = pun if len(G) == len(pun) else sorted(sorted(pun, key=lambda k: 0 if words[k][-1] in ".!?…" else 1)[:len(G)])
    bounds = [a0] + [x for g in G for x in g] + [a1]
    segs = [(bounds[2 * j], bounds[2 * j + 1]) for j in range(len(G) + 1)]
    cuts = [-1] + use + [len(words) - 1]
    W = []
    for j, (sa, sb) in enumerate(segs):
        ks = list(range(cuts[j] + 1, cuts[j + 1] + 1)); tot = sum(wt[k] for k in ks); x = sa
        for k in ks: d = (sb - sa) * wt[k] / tot; W.append([round(t + x, 3), round(t + x + d * 0.92, 3), words[k]]); x += d
    dur = len(y) / SR
    out.append({**l, "start": round(t, 3), "dur": round(dur, 3), "words": W})
    t += dur + 0.3
json.dump({"total": round(t, 3), "lines": out}, open(OUT, "w"), indent=1, ensure_ascii=False); print("total", round(t, 2))
