# Score for THE LEDGER part 1 v2 (MIDI -> FluidSynth). Cues: hook strings, silence on the title, Southside warm groove, Tower Block cold ostinato,
# rising tension for the Ledger explanation, hit on 'Until tonight', Dre/Lou drama, phone clue, roof, held drone under the note.
# usage: python3 tools/episode/compose_ledger1b.py <timeline1b.json> <out.wav>
import json, sys, subprocess, random
import pretty_midi as pm
random.seed(5)
T = json.load(open(sys.argv[1])); TOT = T['total']; outp = sys.argv[2]
st = {s['id']: s['start'] for s in T['shots']}
ORDER = list(range(12)) + ['x'] + list(range(12, 19))
S = lambda i: st[f'l{i}_0']; E = lambda i: S(ORDER[ORDER.index(i) + 1]) if ORDER.index(i) + 1 < len(ORDER) else TOT
TITLE = st['title']
m = pm.PrettyMIDI(initial_tempo=88)
def inst(prog, drum=False): i = pm.Instrument(program=prog, is_drum=drum); m.instruments.append(i); return i
def n(i, p, a, b, v):
    a, b = max(0, a), min(TOT, b)
    if b > a + 0.02 and v > 0: i.notes.append(pm.Note(velocity=int(min(127, v)), pitch=p, start=a, end=b))
def cc(i, t, num, val): i.control_changes.append(pm.ControlChange(number=num, value=int(val), time=max(0, t)))
beat = 60 / 88
# 1 hook: tremolo strings + timpani, ends before the title
trem = inst(44); tim = inst(47)
for p in (33, 40, 45): n(trem, p, 0, TITLE - 0.05, 72)
for k in range(13): cc(trem, TITLE * k / 12, 11, 50 + 70 * (k / 12) ** 1.4)
n(tim, 33, 0.02, 1.4, 115); n(tim, 40, 0.03, 1.4, 95)
# 2 rewind (line 1): reversed-feel high violin glide up, then nothing
vio = inst(40)
for k, p in enumerate((60, 64, 67, 71, 74, 76)): n(vio, p, S(1) + k * 0.12, S(1) + k * 0.12 + 0.3, 55)
# 3 Southside (lines 2-5): warm lo-fi groove, Dm - Bb - F - C
rh = inst(4); bs = inst(33); dr = inst(0, drum=True); pad = inst(89)
prog = [(50, [57, 62, 65]), (46, [58, 62, 65]), (53, [57, 60, 65]), (48, [55, 60, 64])]
t0, t1 = S(2) - 0.05, S(6) - 0.1; t = t0; bar = 0
while t < t1:
    root, ch = prog[bar % 4]
    for p in ch: n(rh, p, t, t + beat * 1.9, 52); n(rh, p, t + beat * 2, t + beat * 3.5, 44)
    n(bs, root - 12, t, t + beat * 1.5, 80); n(bs, root - 12, t + beat * 2.5, t + beat * 3.6, 70)
    for q in range(4):
        n(dr, 36 if q % 2 == 0 else 38, t + q * beat, t + q * beat + 0.1, 70 if q % 2 == 0 else 58)
        n(dr, 42, t + q * beat, t + q * beat + 0.05, 40); n(dr, 42, t + q * beat + beat / 2, t + q * beat + beat / 2 + 0.05, 30)
    t += beat * 4; bar += 1
# 4 Tower Block (lines 6-8): cold cello ostinato + low drone, no drums
ce = inst(42); dp = inst(95)
a, b = S(6) - 0.1, S(9) - 0.1; t = a
while t < b:
    for k, p in enumerate((38, 38, 41, 38, 45, 38, 41, 36)): n(ce, p, t + k * beat / 2, t + k * beat / 2 + 0.35, 70)
    t += beat * 4
for p in (26, 33): n(dp, p, a, b, 55)
# 5 the Ledger explained (lines 9-11): tremolo swell + pizz heartbeat
pz = inst(45); tr2 = inst(44)
a, b = S(9), S(12)
for p in (38, 45, 50): n(tr2, p, a, b, 60)
for k in range(10): cc(tr2, a + (b - a) * k / 9, 11, 40 + 80 * (k / 9) ** 1.6)
t = a
while t < b - 0.3: n(pz, 33, t, t + 0.3, 78); n(pz, 33, t + 0.25, t + 0.5, 52); t += 0.9
# 6 'Until tonight' (line 12): everything stops, one hit
n(tim, 33, S(12) + 0.55, S(12) + 2.0, 118); n(tim, 28, S(12) + 0.55, S(12) + 2.0, 100)
# 7 Dre / Lou (13-14): low strings holding + timpani on the accusation
sl = inst(48)
for p in (33, 40, 45, 52): n(sl, p, S(13) + 0.2, E(14), 66)
n(tim, 33, S(14) - 0.02, S(14) + 1.2, 112)
# 8 phone (15): sparse dissonant piano
pi = inst(0)
for k, p in enumerate((76, 77, 71, 76, 70)): n(pi, p, S(15) + 0.2 + k * 0.55, S(15) + 0.2 + k * 0.55 + 1.4, 46)
# 9 roof (16-17): cello line, quiet
for k, p in enumerate((45, 43, 40, 38)): n(ce, p, S(16) + k * 1.3, S(16) + k * 1.3 + 1.6, 68)
# 10 note (18): held drone, rising violin, final boom
nt = st['l18_0']
for p in (33, 40): n(sl, p, nt, TOT - 0.2, 64)
for k in range(9): cc(sl, nt + (TOT - nt) * k / 8, 11, 55 + 60 * k / 8)
n(vio, 81, nt + 0.9, TOT - 0.4, 55)
n(tim, 33, nt + 2.1, nt + 3.8, 120)
m.write('/tmp/l1b_score.mid')
subprocess.run(['fluidsynth', '-ni', '-g', '0.7', '-r', '48000', '-F', outp, '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/tmp/l1b_score.mid'], check=True, capture_output=True)
print('score ok')
