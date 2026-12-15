# Original score for "The Last Card", timed to lines.json. usage: <lines.json> <out.wav> <total_s>
import json, sys, numpy as np, pretty_midi as pm, soundfile as sf
L = json.load(open(sys.argv[1]))["lines"]; OUT = sys.argv[2]; TOTAL = float(sys.argv[3]); SR = 44100
st = lambda i: L[i]["start"]; w = lambda i, j: L[i]["words"][j][0]
LT = next(x[0] for x in L[7]["words"] if x[2].lower().startswith("light"))  # 'lights' came on
m = pm.PrettyMIDI(initial_tempo=72); B = 60 / 72
def inst(p): i = pm.Instrument(program=p); m.instruments.append(i); return i
cel, glk, pad, pizz, pno, strg, bell, bass, harp = inst(8), inst(9), inst(89), inst(45), inst(0), inst(48), inst(14), inst(32), inst(46)
def n(i, p, t, d, v=60):
    if 0 <= t < TOTAL: i.notes.append(pm.Note(velocity=int(max(1, min(127, v))), pitch=int(p), start=t, end=min(TOTAL, t + d)))
def chords(i, prog, a, b, v=40, beats=4):
    t, k = a, 0
    while t < b - 0.05:
        for p in prog[k % len(prog)]: n(i, p, t, min(beats * B, b - t) * 0.98, v)
        t += beats * B; k += 1
Am, F, C, G, Dm, Em, E = [45, 52, 57, 60], [41, 48, 53, 57], [48, 52, 55, 60], [43, 50, 55, 59], [38, 50, 53, 57], [40, 47, 52, 55], [40, 47, 52, 56]
# A: wintry music box (delivering cards; the one without an address)
A0, A1 = 0, st(2)
chords(pad, [Am, F, C, G], A0, A1, 30)
mb = [76, 72, 69, 72, 74, 72, 71, 67, 69, 72, 76, 79, 77, 76, 74, 71]
t = 0.3; k = 0
while t < A1 - 0.3: n(cel, mb[k % 16], t, B * 0.9, 50 + (8 if k % 4 == 0 else 0)); t += B; k += 1
# B: tiptoe search (baker, mayor, nobody knows)
B0, B1 = st(2), st(3)
t, k = B0, 0; tip = [57, 60, 64, 60, 59, 62, 65, 62]
while t < B1: n(pizz, tip[k % 8], t, 0.25, 52 if k % 2 == 0 else 40); t += B / 2; k += 1
chords(pad, [Am, Dm, Em, Am], B0, B1, 26)
for k in range(int((B1 - B0) / (2 * B))): n(glk, [81, 84][k % 2], B0 + k * 2 * B + B, 0.3, 26)
# C: lonely piano (the stamp, Grandpa, gone a year, the open door)
C0, C1 = B1, st(6)
mel = [(69, 2), (67, 1), (64, 1), (65, 2), (64, 2), (62, 2), (60, 1), (62, 1), (64, 4), (69, 2), (71, 1), (72, 1), (71, 2), (69, 2), (67, 2), (64, 2), (69, 4)]
t = C0 + 0.2
while t < C1 - 0.5:
    for p, d in mel:
        if t >= C1 - 0.5: break
        n(pno, p, t, d * B * 0.95, 46); t += d * B
chords(pno, [[45, 52], [41, 48], [36, 43], [43, 50]], C0, C1, 32)
chords(strg, [Am, F, C, E], C0, C1, 26)
# D: the card glows; his words (hope builds)
D0, D1 = st(6), LT - 1.2
t, k = D0, 0; arp = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]]
while t < D1 - 0.2: a = arp[(k // 8) % 4]; n(harp, a[k % 4] + 12, t, 0.6, 46 + min(30, k * 0.4)); t += B / 2; k += 1
chords(strg, [Am, F, C, G], D0, D1, 34)
for k in range(int((D1 - D0) / B)): n(bass, [33, 29, 36, 31][(k // 4) % 4], D0 + k * B, B * 0.9, 50) if k % 2 == 0 else None
# held breath on the plug, then E: everything blazes (C major, bells, full)
E0 = LT - 0.35
for k, p in enumerate([72, 76, 79, 84, 88, 91]): n(bell, p, E0 + k * 0.07, 3.0, 70)
for p in [60, 64, 67, 72, 76]: n(strg, p, E0, 4 * B, 62)
chords(strg, [C, G, Am, F], E0 + 4 * B, TOTAL, 46); chords(pad, [C, G, Am, F], E0, TOTAL, 32)
mot = [(72, 1), (76, 1), (79, 2), (77, 1), (76, 1), (74, 2), (72, 1), (74, 1), (76, 2), (74, 1), (72, 1), (67, 2)]
t = E0 + 2 * B
while t < TOTAL - 1:
    for p, d in mot:
        if t >= TOTAL - 1: break
        n(cel, p, t, d * B * 0.9, 62); n(glk, p + 12, t, 0.3, 28); t += d * B
a = m.fluidsynth(fs=SR, sf2_path="/usr/share/sounds/sf2/TimGM6mb.sf2")[: int(TOTAL * SR)]
a = np.pad(a, (0, max(0, int(TOTAL * SR) - len(a))))
# silence right before the plug
s0, s1 = int((LT - 1.2) * SR), int((LT - 0.35) * SR); a[s0:s1] *= np.linspace(1, 0.05, s1 - s0)
fade = int(1.5 * SR); a[-fade:] *= np.linspace(1, 0, fade)
a = a / (np.abs(a).max() + 1e-9) * 0.8
sf.write(OUT, np.stack([a, a], 1), SR); print("music", len(a) / SR)
