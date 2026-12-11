# Original score for "The Snowman Thief", timed to voices/snowthief/voice/lines.json.
# usage: python3 tools/episode/compose_snowthief.py <lines.json> <out.wav> <total_s>
import json, sys, numpy as np, pretty_midi as pm, soundfile as sf

L = json.load(open(sys.argv[1]))["lines"]; OUT = sys.argv[2]; TOTAL = float(sys.argv[3])
st = lambda i: L[i]["start"]
SR = 44100
m = pm.PrettyMIDI(initial_tempo=84)
def inst(prog, name): i = pm.Instrument(program=prog, name=name); m.instruments.append(i); return i
celesta, glock, pad, pizz, harp, piano, bass, strings, bells = (inst(8, "cel"), inst(9, "glk"), inst(89, "pad"), inst(45, "pizz"), inst(46, "harp"), inst(0, "pno"), inst(32, "bass"), inst(48, "str"), inst(14, "bell"))
def n(i, p, t, d, v=70):
    if t < TOTAL: i.notes.append(pm.Note(velocity=int(max(1, min(127, v))), pitch=int(p), start=t, end=min(TOTAL, t + d)))
B = 60 / 84  # beat
def chords(i, prog, a, b, v=50, oct_=0, beats=4):
    t, k = a, 0
    while t < b - 0.05:
        for p in prog[k % len(prog)]: n(i, p + oct_, t, min(beats * B, b - t) * 0.98, v)
        t += beats * B; k += 1
C, Am, F, G, Dm, Em = [48, 52, 55, 60], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [38, 50, 53, 57], [40, 47, 52, 55]
# A: magic music box (C major), original motif
A0, A1 = 0.0, st(3) - 0.2
motif = [(76, 1), (79, .5), (77, .5), (76, 1), (72, 1), (74, 1), (76, .5), (74, .5), (72, 2), (69, 1), (72, .5), (74, .5), (76, 1), (79, 1), (77, 1.5), (76, .5), (74, 2)]
def melody(i, a, b, mot, v=72, tr=0):
    t = a
    while t < b - 0.3:
        for p, d in mot:
            if t >= b - 0.2: break
            n(i, p + tr, t, d * B * 0.9, v); t += d * B
chords(pad, [C, Am, F, G], A0, A1, 38); melody(celesta, A0 + 0.4, A1, motif, 66)
for k in range(int((A1 - A0) / (2 * B))): n(glock, [84, 88, 91, 88][k % 4], A0 + 0.4 + k * 2 * B, 0.3, 34)
# B: tiptoe mystery (A minor pizzicato) from the night until Willow House
B0, B1 = st(3) - 0.1, st(9) + (st(10) - st(9)) * 0.75
tip = [57, 60, 64, 60, 57, 60, 64, 67, 65, 62, 57, 62, 64, 59, 56, 59]
t, k = B0, 0
while t < B1: n(pizz, tip[k % 16], t, 0.25, 62 if k % 4 == 0 else 48); n(bass, [45, 45, 41, 40][(k // 8) % 4] - 12, t, 0.3, 55) if k % 4 == 0 else None; t += B / 2; k += 1
chords(pad, [[45, 52, 57], [41, 48, 53], [38, 45, 50], [40, 47, 52]], B0, B1, 30)
# C: wonder at the garden (F major harp arpeggios + strings swell)
C0, C1 = B1, st(14) - 0.1
t, k = C0, 0; arps = [[53, 57, 60, 65, 69, 72], [55, 59, 62, 67, 71, 74], [52, 57, 60, 64, 69, 72], [50, 53, 57, 62, 65, 69]]
while t < C1: a = arps[(k // 12) % 4]; n(harp, a[k % 6] + (12 if (k // 6) % 2 else 0), t, 0.8, 58); t += B / 3; k += 1
chords(strings, [F, G, Am, Dm], C0, C1, 46)
# D: quiet guilt then grandpa (piano, sparse)
D0, D1 = st(14) - 0.1, st(16) - 0.1
for j, (p, b_) in enumerate([(69, 0), (67, 2), (64, 4), (65, 6), (64, 8), (62, 10), (60, 12), (62, 14)]):
    n(piano, p, D0 + b_ * B, 2 * B, 46); n(piano, [45, 41, 48, 43][(j // 2) % 4], D0 + b_ * B, 4 * B, 36)
chords(pad, [Am, F, C, G], D0, D1, 26)
# E: warm return of the motif, full, bells on the promo
E0 = D1
chords(strings, [F, C, G, C], E0, TOTAL, 44); chords(pad, [F, C, G, C], E0, TOTAL, 30)
melody(celesta, E0 + 0.2, TOTAL - 1.2, motif, 70)
t = st(18)
for k, p in enumerate([72, 76, 79, 84, 79, 84, 88]): n(bells, p, t + k * B / 2, 2.5, 72)
for k in range(int((TOTAL - E0) / B)): n(glock, [72, 76, 79][k % 3] + 12, E0 + k * B, 0.25, 30)
a = m.fluidsynth(fs=SR, sf2_path="/usr/share/sounds/sf2/TimGM6mb.sf2")
a = a[: int(TOTAL * SR)]
fade = int(1.5 * SR); a[-fade:] *= np.linspace(1, 0, fade)
a = a / (np.abs(a).max() + 1e-9) * 0.8
sf.write(OUT, np.stack([a, a], 1), SR); print("music", len(a) / SR)
