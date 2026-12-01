# Score for THE BLOCK #4 "Where Does Dre Go?", written as MIDI and rendered with FluidSynth (FluidR3 GM soundfont).
# Follows the timeline: 1 tense low strings + heartbeat in the dark shop, a timpani hit on the clatter, one held violin
# note after the lights, silence after the reveal; 2 sad piano + soft strings in the kitchen; 3 piano alone, a string
# swell on "It is now." and a warm lo-fi groove (Rhodes, bass, brushes) for the cleaning; 4 the same groove lifted to
# C major with glockenspiel for Friday, ending on a held chord.
# usage: python3 tools/episode/compose_dre.py <timeline.json> <out.wav>
import json, sys, subprocess
import pretty_midi as pm

tlp, outp = sys.argv[1:3]
T = json.load(open(tlp)); L = T['lines']; TOT = T['total']
S = lambda i: L[i]['start']; E = lambda i: L[i]['start'] + L[i]['dur']
SC2, SC3, SC4 = S(10) - 0.45, S(15) - 0.3, S(20) - 1.5
REVEAL = E(8)

m = pm.PrettyMIDI(initial_tempo=84)
def inst(prog, drum=False, name=''):
    i = pm.Instrument(program=prog, is_drum=drum, name=name); m.instruments.append(i); return i
def n(i, pitch, t0, t1, vel):
    t0, t1 = max(0, t0), min(TOT, t1)
    if t1 > t0 + 0.02 and vel > 0: i.notes.append(pm.Note(velocity=int(min(127, vel)), pitch=pitch, start=t0, end=t1))
def cc(i, t, num, val): i.control_changes.append(pm.ControlChange(number=num, value=int(val), time=max(0, t)))

# ---------- 1: the dark shop ----------
trem = inst(44, name='tremolo')            # tremolo strings: a low A drone that grows
for p in (33, 40, 45): n(trem, p, 0.0, REVEAL + 0.15, 70)
steps = 24
for k in range(steps + 1):                 # expression swell (CC11) towards the reveal
    t = REVEAL * k / steps; cc(trem, t, 11, 45 + 70 * (k / steps) ** 1.6)
cc(trem, REVEAL + 0.1, 11, 0)
pizz = inst(45, name='pizz')               # heartbeat: two low plucks, slowing down when the lights come on
t = 0.3
while t < S(5) + 0.3:
    n(pizz, 33, t, t + 0.3, 80); n(pizz, 33, t + 0.22, t + 0.5, 55); t += 0.95
timp = inst(47, name='timpani')
n(timp, 33, S(3) + 0.03, S(3) + 1.2, 112); n(timp, 40, S(3) + 0.05, S(3) + 1.2, 90)
viol = inst(40, name='violin')             # one high note holding the moment they find him
n(viol, 76, S(5) + 0.5, REVEAL + 0.1, 48)
for k in range(9): cc(viol, S(5) + 0.5 + k * (REVEAL - S(5) - 0.4) / 8, 11, 60 + 50 * k / 8)

# ---------- 2: the kitchen (A minor), 3: back in the shop ----------
piano = inst(0, name='piano')
pad = inst(49, name='slow strings')
bar = 2.7
prog_min = [(57, [45, 52, 57, 60, 64]), (53, [41, 48, 53, 57, 60]), (48, [36, 43, 48, 52, 55]), (55, [43, 50, 55, 59, 62])]  # Am F C G
melody = [76, 72, 74, 71]                  # one falling note per bar, then answered
t = REVEAL + 1.0; k = 0
while t < S(18) - 0.1:
    root, ch = prog_min[k % 4]
    soft = 0.75 if t > SC3 else 1.0
    for j, p in enumerate(ch[1:]):         # rolled chord
        n(piano, p, t + j * 0.06, t + bar, 52 * soft)
    n(piano, ch[0], t, t + bar, 58 * soft)
    if t < SC3 - 0.3:
        n(piano, melody[k % 4], t + 0.9, t + 2.4, 64)
        n(piano, melody[k % 4] - 2 if k % 2 else melody[k % 4] + 2, t + 1.8, t + 2.6, 50)
        for p in ch[1:4]: n(pad, p + 12, t, t + bar, 38)
    t += bar; k += 1
# the swell on "It is now."
for p in (57, 64, 69, 72): n(pad, p, S(18) - 0.6, S(19) + 1.5, 72)
for kk in range(10): cc(pad, S(18) - 0.6 + kk * 0.2, 11, 40 + 8 * kk)

# ---------- groove: 3 (cleaning, A minor) -> 4 (Friday, C major) ----------
rhodes = inst(4, name='rhodes'); bass = inst(33, name='bass'); glock = inst(9, name='glock')
drums = inst(0, drum=True, name='drums')
beat = 60 / 84; t = S(19); k = 0
prog_maj = [(48, [60, 64, 67, 71]), (43, [59, 62, 67, 74]), (45, [57, 60, 64, 69]), (41, [57, 60, 65, 69])]  # Cmaj7 G Am F
prog_grv = [(45, [57, 60, 64, 67]), (41, [57, 60, 64, 65]), (48, [55, 60, 64, 67]), (43, [55, 59, 62, 67])]
gmel = [79, 76, 77, 74, 76, 72, 74, 71]
while t < TOT - 0.2:
    friday = t >= SC4 - 0.05
    root, ch = (prog_maj if friday else prog_grv)[k % 4]
    for p in ch: n(rhodes, p, t, t + beat * 3.8, 60 if friday else 50)
    n(bass, root - 12, t, t + beat * 1.5, 80); n(bass, root - 12, t + beat * 2.5, t + beat * 3.6, 66)
    for b in range(4):
        tb = t + b * beat
        if b in (0, 2): n(drums, 36, tb, tb + 0.1, 78)
        if b in (1, 3): n(drums, 37 if not friday else 38, tb, tb + 0.1, 46 if not friday else 60)
        for h in (0, 0.5): n(drums, 42, tb + h * beat, tb + h * beat + 0.05, 34 + (8 if h == 0 else 0))
        if friday: n(glock, gmel[(k * 2 + b // 2) % 8], tb, tb + beat * 0.9, 58 if b % 2 == 0 else 0)
    t += beat * 4; k += 1
for p in (48, 60, 64, 67, 72): n(rhodes, p, TOT - 1.6, TOT, 58)   # the last chord rings out

m.write('/tmp/dre_score.mid')
subprocess.run(['fluidsynth', '-ni', '-g', '0.7', '-r', '48000', '-F', outp, '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/tmp/dre_score.mid'],
               check=True, capture_output=True)
print('ok', outp)
