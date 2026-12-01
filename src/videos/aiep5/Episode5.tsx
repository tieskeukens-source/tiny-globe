// THE BLOCK #5 "Fake" — outside Southside Chicken at night. Kane rips Lou's chain ("THAT'S FAKE!"), films him,
// until Dre clocks Kane's trainers: NKIE. Fast turns the phone round. Cold open on the yank, drill beat that dies
// on "Nice Nikes" and drops back in when Fast films. Every speaking pose has a closed drawn mouth. No on-screen text.
import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame} from 'remotion';
import TL from './timeline.json';
import VIS from './visemes.json';
import {Rig, PL, Cam, pt, mixCam, ease, camTransform, clampCam, FPS, clamp01, lerp} from '../aiep2/Rig';

export const EP5_FRAMES = Math.ceil(TL.total * FPS);
type Line = (typeof TL.lines)[number];
const LINES = TL.lines as Line[];
const vis = VIS as unknown as Record<string, [number, string][]>;
const L = (i: number) => LINES[Math.min(Math.max(i, 0), LINES.length - 1)];
const S = (i: number) => L(i).start;
const NEXT = (i: number) => (i + 1 < LINES.length ? S(i + 1) : TL.total);
const lineAt = (t: number) => { let k = 0; LINES.forEach((l, i) => { if (t >= l.start - 0.02) k = i; }); return k; };
const speaking = (t: number) => LINES.find((l) => t >= l.start && t < l.start + l.dur);

const WW = 2048, WH = 3072, FEET = 2640;
// ---------- placements (world = 2x background pixels); f = drawn facing the other way, mirror it ----------
type PF = PL & {f?: boolean};
const P: Record<string, PF> = {
  kane_rip: {x: 1430, y: FEET, s: 0.8, m: [540, 306]},
  kane_bead: {x: 1430, y: FEET, s: 0.8, m: [467, 270], f: true},
  kane_film: {x: 1400, y: FEET, s: 0.8, m: [532, 254]},
  kane_shock: {x: 1430, y: FEET, s: 0.8, m: [505, 400], f: true},
  kane_back: {x: 1480, y: FEET, s: 0.8, m: [367, 326], f: true},
  lou_shock: {x: 640, y: FEET, s: 0.8, m: [442, 404]},
  lou_broken: {x: 640, y: FEET, s: 0.8, m: [560, 470]},
  lou_bead: {x: 640, y: FEET, s: 0.8, m: [520, 440]},
  fast_talk: {x: 330, y: FEET - 40, s: 0.76, m: [517, 309]},
  fast_film: {x: 360, y: FEET - 40, s: 0.76, m: [446, 288]},
  dre_step: {x: 950, y: FEET + 10, s: 0.8, m: [517, 354]},
  kane_run: {x: 1430, y: FEET, s: 0.8, m: [230, 480], f: true},
  lou_shoe: {x: 640, y: FEET, s: 0.8, m: [520, 400]},
  fast_laugh: {x: 330, y: FEET - 40, s: 0.76, m: [517, 309]},
  dre_laugh: {x: 1260, y: FEET + 10, s: 0.8, m: [517, 354]},
};
const mx = (p: PF, px: number) => (p.f ? 1024 - px : px);
const wpt = (key: string, px: number, py: number) => { const p = P[key]; return pt(p, mx(p, px), py); };
const faceW = (key: string) => wpt(key, P[key].m[0], P[key].m[1] - 150);

type Fig = {who: string; key: string; dx?: number; dy?: number; rot?: number; op?: number; ds?: number; blur?: number; silent?: boolean; shake?: number};
const mouth = (who: string, t: number) => {
  const l = speaking(t);
  if (!l || l.who !== who) return 'X';
  let v = 'X'; for (const [ts, sh] of vis[String(l.i)] ?? []) if (t - l.start >= ts) v = sh; return v;
};
const talk = (who: string, t: number) => { const l = speaking(t); return l && l.who === who ? clamp01(Math.min(t - l.start, l.start + l.dur - t) / 0.12) : 0; };
const NOBLINK = new Set(['lou_broken', 'lou_bead', 'kane_shock', 'kane_back', 'kane_run', 'lou_shoe']);
const POSE_OF: Record<string, string> = {fast_laugh: 'fast_talk', dre_laugh: 'dre_step'};
const Figure: React.FC<{fig: Fig; t: number; f: number}> = ({fig, t, f}) => {
  const base = P[fig.key];
  const p: PL = {x: base.x + (fig.dx ?? 0), y: base.y + (fig.dy ?? 0), s: base.s * (fig.ds ?? 1), m: base.m, sh: fig.ds ? false : true};
  const v = fig.silent ? 'X' : mouth(fig.who, t);
  const blink = v === 'X' && !NOBLINK.has(fig.key) && ((f + fig.who.length * 53) % 200) < 5;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: fig.op ?? 1, filter: `brightness(0.9) saturate(0.95)${fig.blur ? ` blur(${fig.blur}px)` : ''}`,
      transformOrigin: `${p.x}px ${p.y}px`, transform: `rotate(${fig.rot ?? 0}deg) scaleX(${base.f ? -1 : 1})`}}>
      <Rig pose={POSE_OF[fig.key] ?? fig.key} p={p} v={v} blink={blink} t={t} f={f} phase={fig.who.length * 1.9 + fig.key.length} flat
        talk={talk(fig.who, t)} look={0} swap={999} shake={fig.shake ?? 0} />
    </div>
  );
};

// ---------- shots ----------
type Shot = {a: Cam; b: Cam; figs: (t: number, k: number) => Fig[]; whip?: number; insert?: 'chain' | 'shoes'; beat?: boolean};
const fc = (key: string, z: number, dy = 0, rot = 0, dx = 0): Cam => { const [x, y] = faceW(key); return {cx: x + dx, cy: y + dy, z, rot}; };
const T_YANK = 0.05;                     // the chain goes at the very first frames
const T_BITE = S(3) - 0.38;              // Kane brings the bead to his teeth before "It's plastic"
const T_DRE = S(7) - 0.55;               // Dre steps in; the beat dies here
const T_LIFT = S(10) - 0.2;              // Fast lifts his phone; the beat drops back in
const T_RUN = S(13);                     // Kane bolts, a trainer flies off
const SH: Record<string, Shot> = {
  // 0 cold open: the yank, extreme close on Kane and the fist, chain whipping
  yank: {a: fc('kane_rip', 2.6, 40, -4, -120), b: fc('kane_rip', 2.25, 90, 1.5, -80),
    figs: (t) => { const y = 1 - ease(clamp01((t - T_YANK) / 0.16)); return [{who: 'kane', key: 'kane_rip', dx: -y * 160, rot: -y * 6, shake: t < 0.75 ? 0.6 : 0}]; }},
  chain: {a: {cx: 1024, cy: 2200, z: 1, rot: 0}, b: {cx: 1024, cy: 2200, z: 1, rot: 0}, insert: 'chain', figs: () => []},
  // 2 Lou: "Bruv! That's real gold!" — over Kane's shoulder, Kane soft in the foreground
  lou: {a: fc('lou_shock', 1.75, 170, 1.2, 60), b: fc('lou_shock', 2.0, 150, -0.4, 50),
    figs: () => [{who: 'lou', key: 'lou_shock', shake: 0.25}, {who: 'kane', key: 'kane_rip', dx: 330, dy: 900, ds: 1.6, blur: 10, silent: true}]},
  // 3 Kane: the bead to his teeth, "It's plastic, fam."
  bead: {a: fc('kane_bead', 2.5, 110, 1.0), b: fc('kane_bead', 2.15, 140, -0.6),
    figs: (t) => { const bite = Math.exp(-Math.max(0, t - T_BITE - 0.12) * 9) * (t > T_BITE + 0.12 ? 1 : 0); return [{who: 'kane', key: 'kane_bead', dy: bite * 18, rot: bite * 2}]; }},
  // 4 Fast: "Oi, allow it—" (cut off)
  fast: {whip: -1, a: fc('fast_talk', 1.8, 170, -1.0), b: fc('fast_talk', 2.0, 150, 0.5), figs: () => [{who: 'fast', key: 'fast_talk'}]},
  // 5 Kane filming: low angle, slow push; Lou small and soft behind
  film: {whip: 1, a: fc('kane_film', 1.45, 420, -3, -60), b: fc('kane_film', 1.85, 330, -1.5, -40),
    figs: () => [{who: 'lou', key: 'lou_broken', dx: -60, dy: -120, ds: 0.85, blur: 6, silent: true}, {who: 'kane', key: 'kane_film'}]},
  // 6 silence: Lou looking at the ground, beads all round his feet
  shame: {a: fc('lou_broken', 1.3, 330, 0), b: fc('lou_broken', 1.7, 190, 0), beat: true, figs: () => [{who: 'lou', key: 'lou_broken'}]},
  // 7a wide: Dre walks in from the left between them
  enter: {a: {cx: 1080, cy: 2080, z: 0.86, rot: 0}, b: {cx: 1020, cy: 2090, z: 0.95, rot: 0},
    figs: (t, k) => { const w = ease(clamp01(k / 0.85)); return [{who: 'lou', key: 'lou_broken', dx: -60}, {who: 'kane', key: 'kane_film', dx: 120},
      {who: 'dre', key: 'dre_step', dx: 620 - w * 620, dy: -Math.abs(Math.sin(t * Math.PI * 2.4)) * 14 * (w < 1 ? 1 : 0), silent: true}]; }},
  // 7b Dre close, looking down: "Nice Nikes."
  dre: {a: fc('dre_step', 1.9, 160, 0.8), b: fc('dre_step', 2.2, 130, 0), figs: () => [{who: 'dre', key: 'dre_step'}]},
  // 8 Kane: "What?" — the smirk is gone
  what: {a: fc('kane_shock', 2.7, 100, 0), b: fc('kane_shock', 2.9, 90, 0), figs: () => [{who: 'kane', key: 'kane_shock'}]},
  shoes: {a: {cx: 1024, cy: 2200, z: 1, rot: 0}, b: {cx: 1024, cy: 2200, z: 1, rot: 0}, insert: 'shoes', figs: () => []},
  // 10 Fast, phone up, turning it on Kane
  turn: {whip: -1, a: fc('fast_film', 1.7, 200, -2.0, -40), b: fc('fast_film', 2.0, 160, 0, -20), figs: () => [{who: 'fast', key: 'fast_film'}]},
  // 11 Kane backing off: "Delete that."
  back: {whip: 1, a: fc('kane_back', 1.6, 230, 1.5), b: fc('kane_back', 1.5, 250, 3.0, 120),
    figs: (t, k) => [{who: 'kane', key: 'kane_back', dx: ease(k) * 200, shake: 0.35}]},
  // 12 Fast taps post: "Too late, bruv. Posted." — tight, the phone glows on the tap
  posted: {a: fc('fast_film', 2.2, 170, 0, -10), b: fc('fast_film', 2.45, 150, 1.0, -10), figs: () => [{who: 'fast', key: 'fast_film'}]},
  // 13 wide: Kane bolts off to the right, a trainer pops off and lands at Lou's feet
  run: {a: {cx: 1320, cy: 2150, z: 0.9, rot: 0}, b: {cx: 980, cy: 2230, z: 1.0, rot: 0},
    figs: (t) => { const d = t - T_RUN; const sp = d < 0.25 ? 0 : (d - 0.25) * (d - 0.25) * 260 + (d - 0.25) * 380;
      return [{who: 'lou', key: 'lou_bead', silent: true}, {who: 'kane', key: d < 0.25 ? 'kane_back' : 'kane_run', dx: d < 0.25 ? 50 : sp, dy: d < 0.25 ? 0 : -Math.abs(Math.sin(d * Math.PI * 3.6)) * 40, silent: true}]; }},
  // 14 Lou: "Oi! You dropped your Nkies!" — low angle, shoe held high
  shout: {a: fc('lou_shoe', 1.35, 260, -1.5, -40), b: fc('lou_shoe', 1.6, 210, 0.8, -30), figs: () => [{who: 'lou', key: 'lou_shoe'}]},
  // 15 the crew falls about laughing, Lou in front with the shoe
  laugh: {a: {cx: 790, cy: 2180, z: 0.8, rot: 0}, b: {cx: 790, cy: 2120, z: 0.88, rot: 0},
    figs: (t) => { const b = (ph: number) => -Math.abs(Math.sin(t * Math.PI * 4.2 + ph)) * 16;
      return [{who: 'fast', key: 'fast_laugh', dy: b(0), rot: Math.sin(t * 13) * 1.5}, {who: 'dre', key: 'dre_laugh', dy: b(1), rot: Math.sin(t * 11 + 1) * 1.2},
        {who: 'lou', key: 'lou_shoe', dx: 160, dy: 40 + b(2) * 0.5}]; }},
};
const shotAt = (t: number): {sh: Shot; k: number; t0: number} => {
  const seg = (sh: Shot, a: number, b: number) => ({sh, k: clamp01((t - a) / Math.max(0.3, b - a)), t0: a});
  if (t < S(1)) return seg(SH.yank, 0, S(1));
  if (t < S(2)) return seg(SH.chain, S(1), S(2));
  if (t < T_BITE) return seg(SH.lou, S(2), T_BITE);
  if (t < S(4)) return seg(SH.bead, T_BITE, S(4));
  if (t < S(5)) return seg(SH.fast, S(4), S(5));
  if (t < S(6)) return seg(SH.film, S(5), S(6));
  if (t < T_DRE) return seg(SH.shame, S(6), T_DRE);
  if (t < S(7)) return seg(SH.enter, T_DRE, S(7) + 0.1);
  if (t < S(8)) return seg(SH.dre, S(7), S(8));
  if (t < S(9)) return seg(SH.what, S(8), S(9));
  if (t < T_LIFT) return seg(SH.shoes, S(9), T_LIFT);
  if (t < S(11)) return seg(SH.turn, T_LIFT, S(11));
  if (t < S(12)) return seg(SH.back, S(11), S(12));
  if (t < T_RUN) return seg(SH.posted, S(12), T_RUN);
  if (t < S(14)) return seg(SH.run, T_RUN, S(14));
  if (t < S(15)) return seg(SH.shout, S(14), S(15));
  return seg(SH.laugh, S(15), TL.total);
};

// the flying trainer: pops off Kane's foot, tumbles back over the pavement and lands at Lou's feet
const Shoe: React.FC<{t: number}> = ({t}) => {
  const d = t - T_RUN - 0.35; if (d < 0) return null;
  const T = 0.85, u = clamp01(d / T);
  const x0 = P.kane_run.x + 120, y0 = FEET - 120, x1 = P.lou_bead.x + 200, y1 = FEET - 60;
  const x = lerp(x0, x1, u), y = lerp(y0, y1, u) - Math.sin(Math.PI * u) * 700 + (u >= 1 ? -Math.abs(Math.sin((d - T) * 14)) * 30 * Math.exp(-(d - T) * 6) : 0);
  const r = u < 1 ? -u * 720 : -720 - Math.sin((d - T) * 20) * 8 * Math.exp(-(d - T) * 5);
  return <Img src={staticFile('ai/shoe_fly_X.png')} style={{position: 'absolute', left: x - 170, top: y - 255, width: 340, height: 510, transformOrigin: '170px 255px', transform: `rotate(${r}deg)`}} />;
};

// beads: flying out of the fist on the yank, then lying on the pavement for the rest of the night
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const BEADS = Array.from({length: 26}, (_, n) => ({vx: (rnd(n) - 0.65) * 1300, vy: -300 - rnd(n + 9) * 900, r: 9 + rnd(n + 3) * 7,
  gx: 760 + rnd(n + 5) * 640, gy: FEET - 40 + rnd(n + 7) * 110}));
const Beads: React.FC<{t: number}> = ({t}) => {
  const [fx, fy] = wpt('kane_rip', 150, 260);
  return <>{BEADS.map((b, n) => {
    const d = t - T_YANK - 0.06;
    if (d < 0) return null;
    const fly = clamp01(d / 0.9);
    const x = d < 0.9 ? fx + b.vx * d : b.gx, y = d < 0.9 ? fy + b.vy * d + 1500 * d * d : b.gy;
    const yy = d < 0.9 ? Math.min(y, b.gy) : y;
    return <div key={n} style={{position: 'absolute', left: (d < 0.9 ? x : lerp(x, b.gx, 1)) - b.r, top: yy - b.r, width: b.r * 2, height: b.r * 2, borderRadius: '50%',
      background: 'radial-gradient(circle at 35% 30%, #fff6b0 0%, #f6c425 40%, #a8730c 100%)', border: '3px solid #1a1206', opacity: fly < 1 || true ? 1 : 1}} />;
  })}</>;
};

const Insert: React.FC<{kind: 'chain' | 'shoes'; t: number; t0: number; k: number}> = ({kind, t, t0, k}) => {
  const d = t - t0;
  if (kind === 'chain') {
    // slow motion: the snap hangs in the air, slowly turning, beads drifting outward
    const z = 1.04 + k * 0.16, r = -6 + k * 7;
    return (
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, #3a2a5c 0%, #120c22 75%)'}}>
        <Img src={staticFile('ai/chain_snap_X.png')} style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1620, transformOrigin: '540px 810px',
          transform: `translateY(150px) rotate(${r}deg) scale(${z})`}} />
        {Array.from({length: 14}, (_, n) => {
          const a = rnd(n + 40) * Math.PI * 2, sp = 60 + rnd(n + 41) * 160, rr = 7 + rnd(n + 42) * 9;
          return <div key={n} style={{position: 'absolute', left: 540 + Math.cos(a) * (120 + sp * d) - rr, top: 960 + Math.sin(a) * (120 + sp * d) - rr, width: rr * 2, height: rr * 2,
            borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #fff6b0 0%, #f6c425 45%, #a8730c 100%)', border: '3px solid #1a1206'}} />;
        })}
        <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: Math.exp(-d * 14) * 0.7}} />
      </AbsoluteFill>
    );
  }
  // the trainers: a crash zoom down onto the logo, a ping, then a held, shaking frame
  const z = 1 + 0.5 * Math.exp(-d * 9), sh = Math.exp(-Math.max(0, d - 0.12) * 5) * 10;
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #4a3a30 0%, #2a2220 100%)'}}>
      <Img src={staticFile('ai/shoes_nkie_X.png')} style={{position: 'absolute', left: 0, top: 120, width: 1080, height: 1620, transformOrigin: '560px 1180px',
        transform: `translate(${Math.sin(t * 70) * sh}px, ${Math.cos(t * 55) * sh}px) scale(${z * (1 + k * 0.06)})`}} />
      <div style={{position: 'absolute', inset: 0, background: '#fff8d0', opacity: Math.exp(-d * 10) * 0.8}} />
    </AbsoluteFill>
  );
};

const View: React.FC<{t: number; f: number; at: {sh: Shot; k: number; t0: number}}> = ({t, f, at}) => {
  const {sh, k, t0} = at;
  if (sh.insert) return <Insert kind={sh.insert} t={t} t0={t0} k={k} />;
  let kick = 1 + 0.05 * Math.exp(-(t - t0) * 14);
  const raw = mixCam(sh.a, sh.b, ease(clamp01(k)));
  const jolt = t < 0.8 ? Math.exp(-Math.max(0, t - T_YANK) * 6) * 26 : 0;
  const c = clampCam({...raw, z: raw.z * kick, cx: raw.cx + Math.sin(t * 61) * jolt + Math.sin(t * 1.3) * 6, cy: raw.cy + Math.cos(t * 47) * jolt + Math.sin(t * 1.7 + 2) * 5}, WW, WH);
  const close = c.z > 1.5;
  const far: Cam = {...c, z: c.z * 0.93 + 0.07, cx: 1024 + (c.cx - 1024) * 0.86, cy: 1600 + (c.cy - 1600) * 0.88};
  const figs = sh.figs(t, clamp01(k));
  const w = sh.whip ? clamp01((t - t0) / 0.16) : 1;
  const whipX = sh.whip ? (1 - ease(w)) * 520 * sh.whip : 0;
  const warm = sh === SH.laugh ? ease(clamp01(k * 1.5)) : 0;
  return (
    <AbsoluteFill style={{overflow: 'hidden', transform: `translateX(${whipX}px)`, filter: w < 1 ? `blur(${(1 - w) * 14}px)` : undefined}}>
      <div style={{position: 'absolute', transformOrigin: '0 0', transform: camTransform(far), filter: `blur(${close ? 5 : 1.4}px) brightness(0.92)`}}>
        <Img src={staticFile('ai/bg_street2x.png')} style={{position: 'absolute', left: 0, top: 0, width: WW, height: WH}} />
      </div>
      <div style={{position: 'absolute', transformOrigin: '0 0', transform: camTransform(c)}}>
        {sh !== SH.yank && <Beads t={99} />}
        {figs.map((fg, n) => <Figure key={n} fig={fg} t={t} f={f} />)}
        {sh === SH.yank && <Beads t={t} />}
        {(sh === SH.run) && <Shoe t={t} />}
        {sh === SH.posted && t > S(12) + L(12).dur - 0.25 && (() => { const [x, y] = wpt('fast_film', 715, 150); return <div style={{position: 'absolute', left: x - 140, top: y - 140, width: 280, height: 280, borderRadius: '50%', background: 'radial-gradient(circle, rgba(200,230,255,0.9) 0%, rgba(120,180,255,0.3) 40%, rgba(0,0,0,0) 70%)', mixBlendMode: 'screen', opacity: Math.exp(-(t - (S(12) + L(12).dur - 0.25)) * 3)}} />; })()}
      </div>
      {/* shop neon from the right, night blue from above */}
      <div style={{position: 'absolute', inset: 0, mixBlendMode: 'soft-light', background:
        'linear-gradient(270deg, rgba(255,60,60,0.32) 0%, rgba(0,0,0,0) 55%), linear-gradient(180deg, rgba(60,50,160,0.35) 0%, rgba(0,0,0,0) 60%)'}} />
      <div style={{position: 'absolute', inset: 0, mixBlendMode: 'soft-light', background: 'radial-gradient(ellipse at 50% 45%, rgba(255,200,110,0.55), rgba(0,0,0,0) 70%)', opacity: warm}} />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse at center, rgba(0,0,0,0) ${sh === SH.shame ? 38 : 55}%, rgba(0,0,0,${sh === SH.shame ? 0.72 : 0.45}) 100%)`}} />
    </AbsoluteFill>
  );
};

export const Episode5: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  return (
    <AbsoluteFill style={{background: '#0d0b18', overflow: 'hidden'}}>
      <View t={t} f={f} at={shotAt(t)} />
      <Audio src={staticFile('ai/mix5.mp3')} />
    </AbsoluteFill>
  );
};
export {T_DRE, T_LIFT, T_BITE, T_RUN};
