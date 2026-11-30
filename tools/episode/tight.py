# Tight Shorts timing: lay voice lines end to end with a short gap (no dead air), SFX beats from the script,
# extra pauses for comic beats. Writes timeline + mouth envelopes.
# usage: python3 tools/episode/tight.py <voice_dir> <script.md> <out_timeline.json> <out_env.json> '{"8":0.3}' [gap] [first] [tail]
import json, sys, re, subprocess, numpy as np
vd, scr, outp, envp, pz = sys.argv[1:6]
gap = float(sys.argv[6]) if len(sys.argv) > 6 else 0.12
first = float(sys.argv[7]) if len(sys.argv) > 7 else 0.0
tail = float(sys.argv[8]) if len(sys.argv) > 8 else 0.5
P = {int(k): v for k, v in json.loads(pz).items()}
sfx = [float(m.group(1)) for s in open(scr) for m in [re.match(r'^SFX: ([\d.]+)', s.strip())] if m]
T = json.load(open(f'{vd}/lines.json'))
env, t, k = {}, first, 0


def pcm(i):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{vd}/{i:03d}.wav', '-f', 'f32le', '-ac', '1', '-ar', '24000', '-'],
                                        capture_output=True).stdout, dtype=np.float32)


for l in T['lines']:
    t += P.get(l['i'], 0)
    if l['who'] in ('sfx', 'whistle'):
        d = sfx[k] if k < len(sfx) else 0.8; k += 1
        l['start'], l['dur'], l['words'] = round(t, 3), d, []
        env[str(l['i'])] = []; t += d; continue
    a = pcm(l['i'])
    # trim leading/trailing silence of the wav itself
    hop = 240; rms = np.array([np.sqrt(np.mean(a[j:j + hop] ** 2)) for j in range(0, len(a), hop)])
    on = np.where(rms > 0.012)[0]
    lead = on[0] * hop / 24000 if len(on) else 0.0
    end = (on[-1] + 1) * hop / 24000 if len(on) else len(a) / 24000
    lead = max(0.0, lead - 0.03)
    # write a trimmed copy (sound starts at 0) so start/dur describe the sound itself
    import os; td = os.path.join(os.path.dirname(vd.rstrip('/')), 'trim'); os.makedirs(td, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{vd}/{l["i"]:03d}.wav', '-ss', f'{lead:.3f}', '-t', f'{end - lead + 0.06:.3f}', f'{td}/{l["i"]:03d}.wav'], check=True)
    shift = t - (l['start'] + lead)
    l['start'] = round(t, 3)
    l['words'] = [[round(x + shift, 3), round(y + shift, 3), w] for x, y, w in l['words']]
    l['dur'] = round(end - lead, 3)
    rms = rms[int(lead * 24000 / hop):]
    env[str(l['i'])] = [round(float(x), 2) for x in np.clip((rms[::int(800 / hop)] - 0.01) / (np.percentile(rms, 90) + 1e-6), 0, 1)]
    t = l['start'] + l['dur'] + gap
T['total'] = round(t - gap + tail, 3)
json.dump(T, open(outp, 'w'), indent=1); json.dump(env, open(envp, 'w'))
print('total', T['total']); [print(l['i'], l['who'], l['start'], l['dur'], l['text'][:30]) for l in T['lines']]
