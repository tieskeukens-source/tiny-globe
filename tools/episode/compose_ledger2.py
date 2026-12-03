# Score for THE LEDGER part 2. usage: compose_ledger2.py <timeline2.json> <out.wav>
import json, sys, subprocess
import pretty_midi as pm
T = json.load(open(sys.argv[1])); TOT = T['total']; outp = sys.argv[2]
st = {s['id']: s['start'] for s in T['shots']}
S = lambda i: st[f'l{i}_0']; E = lambda i: S(i + 1) if f'l{i+1}_0' in st else TOT
m = pm.PrettyMIDI(initial_tempo=84); beat = 60 / 84
def inst(prog, drum=False): i = pm.Instrument(program=prog, is_drum=drum); m.instruments.append(i); return i
def n(i, p, a, b, v):
    a, b = max(0, a), min(TOT, b)
    if b > a + 0.02 and v > 0: i.notes.append(pm.Note(velocity=int(min(127, v)), pitch=p, start=a, end=b))
def cc(i, t, num, val): i.control_changes.append(pm.ControlChange(number=num, value=int(val), time=max(0, t)))
sl = inst(48); tr = inst(44); tim = inst(47); ce = inst(42); pz = inst(45); pi = inst(0); rh = inst(4); bs = inst(33); dr = inst(0, drum=True); vio = inst(40); dp = inst(95)
# 1 the note (line 0): held low strings, quiet
for p in (33, 40): n(sl, p, 0, E(0) + 0.5, 60)
n(tim, 33, 0.05, 1.6, 100)
# 2 Southside (lines 1-5): tense groove, Dm - Bb - Gm - A (leans dark), no heavy drums
a, b = S(1), S(6); prog = [(50, [57, 62, 65]), (46, [58, 62, 65]), (43, [55, 58, 62]), (45, [57, 61, 64])]
t = a; bar = 0
while t < b:
    root, ch = prog[bar % 4]
    for p in ch: n(rh, p, t, t + beat * 3.6, 46)
    n(bs, root - 12, t, t + beat * 1.5, 78); n(bs, root - 12, t + beat * 2.5, t + beat * 3.5, 66)
    for q in range(4): n(dr, 36 if q % 2 == 0 else 38, t + q * beat, t + q * beat + 0.1, 64 if q % 2 == 0 else 52); n(dr, 42, t + q * beat, t + q * beat + .05, 32)
    t += beat * 4; bar += 1
# 3 phone + key (lines 6-8): sparse piano, rising strings, hit on the key
for k, p in enumerate((76, 77, 71, 76, 70, 75, 70)): n(pi, p, S(6) + 0.2 + k * 0.6, S(6) + 0.2 + k * 0.6 + 1.4, 46)
for p in (38, 45, 50): n(tr, p, S(6), S(9), 58)
for k in range(10): cc(tr, S(6) + (S(9) - S(6)) * k / 9, 11, 35 + 85 * (k / 9) ** 1.5)
n(tim, 33, S(8) + 0.1, S(8) + 1.8, 112)
# 4 Tower Block (lines 9-12): cold cello ostinato + drone
a, b = S(9), S(13); t = a
while t < b:
    for k, p in enumerate((38, 38, 41, 38, 45, 38, 41, 36)): n(ce, p, t + k * beat / 2, t + k * beat / 2 + 0.35, 70)
    t += beat * 4
for p in (26, 33): n(dp, p, a, b, 52)
# 5 Dre / Lou decision (13-14): low pulse
for p in (33, 40, 45): n(sl, p, S(13), S(15), 62)
for k in range(8): n(pz, 33, S(13) + k * 0.75, S(13) + k * 0.75 + 0.3, 72)
# 6 midnight (15-18): tremolo swell + pizz heartbeat + violin tension
a, b = S(15), S(19)
for p in (38, 45, 50): n(tr, p, a, b, 62)
for k in range(12): cc(tr, a + (b - a) * k / 11, 11, 40 + 85 * (k / 11) ** 1.5)
t = a
while t < b - 0.3: n(pz, 33, t, t + 0.3, 76); n(pz, 33, t + 0.25, t + 0.5, 50); t += 0.9
for k, p in enumerate((81, 80, 81, 83)): n(vio, p, S(17) + k * 0.5, S(17) + k * 0.5 + 0.9, 44)
n(tim, 33, S(18), S(18) + 1.5, 108)
# 7 the Landlord (line 19): silence on purpose -> only a tiny sustained drone
n(dp, 24, S(19) + 0.2, S(20) + 0.2, 40)
# 8 finale (line 20): huge low hit when the camera crashes in
t20 = st['l20_1']
for p in (33, 40, 45, 52): n(sl, p, t20, TOT - 0.1, 80)
n(tim, 33, t20, t20 + 2.2, 125); n(tim, 28, t20, t20 + 2.2, 110)
m.write('/tmp/l2_score.mid')
subprocess.run(['fluidsynth', '-ni', '-g', '0.7', '-r', '48000', '-F', outp, '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/tmp/l2_score.mid'], check=True, capture_output=True)
print('score ok')
