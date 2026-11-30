// THE BLOCK #4 "Where Does Dre Go?" — a mystery with a heart: street -> back alley -> the shop after closing.
// Hard cut per line, a push on every shot, the beat drops out at the reveal. No on-screen text.
import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame} from 'remotion';
import TL from './timeline.json';
import VIS from './visemes.json';
import {Rig, PL, Cam, face, mixCam, ease, camTransform, clampCam, FPS, clamp01, lerp} from '../aiep2/Rig';

export const EP4_FRAMES = Math.ceil(TL.total * FPS);
type Line = (typeof TL.lines)[number];
const LINES = TL.lines as Line[];
const vis = VIS as unknown as Record<string, [number, string][]>;
const L = (i: number) => LINES[Math.min(Math.max(i, 0), LINES.length - 1)];
const S = (i: number) => L(i).start;
const END = (i: number) => L(i).start + L(i).dur;
const NEXT = (i: number) => (i + 1 < LINES.length ? S(i + 1) : TL.total);
const lineAt = (t: number) => { let k = 0; LINES.forEach((l, i) => { if (t >= l.start - 0.02) k = i; }); return k; };
const speaking = (t: number) => LINES.find((l) => t >= l.start && t < l.start + l.dur);

const WW = 2048, WH = 3072;
type Scene = 'street' | 'alley' | 'shop';
const BG: Record<Scene, string> = {street: 'ai/bg_street2x.png', alley: 'ai/bg_alley2x.png', shop: 'ai/bg_shop2x.png'};
const FLAT = new Set(['lou_crouch', 'fast_crouch', 'dre_back', 'dre_scrub', 'lou_mop', 'fast_slip']);

// ---------- placements ----------
const P: Record<string, PL> = {
  // street
  lou_crouch_st: {x: 560, y: 2660, s: 0.62, m: [510, 650]},
  fast_crouch_st: {x: 960, y: 2668, s: 0.62, m: [787, 487]},
  dre_tired_st: {x: 1560, y: 2560, s: 0.74, m: [544, 294]},
  // alley
  lou_crouch_al: {x: 1120, y: 2760, s: 0.62, m: [510, 650]},
  fast_crouch_al: {x: 1520, y: 2770, s: 0.62, m: [787, 487]},
  // shop
  dre_scrub: {x: 780, y: 2830, s: 0.72, m: [618, 604]},
  lou_mop: {x: 1360, y: 2880, s: 0.8, m: [474, 467]},
  fast_talk: {x: 1730, y: 2900, s: 0.82, m: [517, 309]},
};
const at = (k: string, dx = 0, dy = 0, ds = 1): PL => ({...P[k], x: P[k].x + dx, y: P[k].y + dy, s: P[k].s * ds});

// ---------- one figure ----------
type Fig = {who: string; pose: string; p: PL; flat?: boolean; op?: number; rot?: number; noShadow?: boolean};
const mouth = (who: string, pose: string, t: number) => {
  if (pose === 'dre_back' || pose === 'fast_slip') return 'X';
  const l = speaking(t);
  if (!l || l.who !== who) return 'X';
  let v = 'X'; for (const [ts, sh] of vis[String(l.i)] ?? []) if (t - l.start >= ts) v = sh; return v;
};
const talk = (who: string, t: number) => { const l = speaking(t); return l && l.who === who ? clamp01(Math.min(t - l.start, l.start + l.dur - t) / 0.12) : 0; };
const Figure: React.FC<{fig: Fig; t: number; f: number}> = ({fig, t, f}) => {
  const v = mouth(fig.who, fig.pose, t);
  const blink = v === 'X' && !['dre_back', 'fast_slip', 'dre_scrub'].includes(fig.pose) && ((f + fig.who.length * 53) % 175) < 5;
  const p = {...fig.p, sh: fig.noShadow ? false : fig.p.sh};
  return (
    <div style={{position: 'absolute', inset: 0, opacity: fig.op ?? 1,
      transformOrigin: `${p.x}px ${p.y - 500 * p.s}px`, transform: `rotate(${fig.rot ?? 0}deg)`}}>
      <Rig pose={fig.pose} p={p} v={v} blink={blink} t={t} f={f} phase={fig.who.length * 1.9} flat={fig.flat ?? FLAT.has(fig.pose)}
        talk={talk(fig.who, t)} look={0} swap={999} />
    </div>
  );
};

// ---------- shots ----------
type Shot = {scene: Scene; a: Cam; b: Cam; figs: (t: number, k: number) => Fig[]; door?: (t: number) => number; splash?: boolean};
const fc = (p: PL, z: number, dy = 0, rot = 0, dx = 0): Cam => { const [x, y] = face(p); return {cx: x + dx, cy: y + dy, z, rot}; };
const louSt = (): Fig => ({who: 'lou', pose: 'lou_crouch', p: P.lou_crouch_st});
const fastSt = (): Fig => ({who: 'fast', pose: 'fast_crouch', p: P.fast_crouch_st});
const louAl = (): Fig => ({who: 'lou', pose: 'lou_crouch', p: P.lou_crouch_al});
const fastAl = (): Fig => ({who: 'fast', pose: 'fast_crouch', p: P.fast_crouch_al});
const dreScrub = (): Fig => ({who: 'dre', pose: 'dre_scrub', p: P.dre_scrub});
const louMop = (): Fig => ({who: 'lou', pose: 'lou_mop', p: P.lou_mop});
const fastTalk = (): Fig => ({who: 'fast', pose: 'fast_talk', p: P.fast_talk, flat: false});
// Dre walking away: a step bob and a sway on a single drawing, getting smaller into the depth
const dreWalk = (from: [number, number, number], to: [number, number, number], k: number, t: number, op = 1): Fig => {
  const step = Math.abs(Math.sin(t * Math.PI * 2.1));
  const x = lerp(from[0], to[0], k), y = lerp(from[1], to[1], k), s = lerp(from[2], to[2], k);
  return {who: 'dre', pose: 'dre_back', p: {x, y: y - step * 22 * s, s, m: [512, 400]}, rot: Math.sin(t * Math.PI * 2.1) * 2.2, op};
};

const SH: Record<number, Shot> = {
  // cold open: Lou whispering from cover, right in your face
  0: {scene: 'street', a: fc(P.lou_crouch_st, 2.35, 10, -2.2), b: fc(P.lou_crouch_st, 2.7, 0, 0.8), figs: () => [louSt()]},
  1: {scene: 'street', a: fc(P.fast_crouch_st, 2.2, 60, 1.8, -30), b: fc(P.fast_crouch_st, 2.5, 40, -0.6, -30), figs: () => [fastSt()]},
  3: {scene: 'street', a: {cx: 1450, cy: 2050, z: 1.0, rot: -1.5}, b: {cx: 1560, cy: 1900, z: 1.18, rot: 0.8},
    figs: (t, k) => [dreWalk([1480, 2700, 0.8], [1650, 2160, 0.46], k, t)]},
  4: {scene: 'street', a: fc(P.lou_crouch_st, 2.1, 40, 2.5), b: fc(P.lou_crouch_st, 2.8, 0, -1.2), figs: () => [louSt()]},
  // sneaking across: low camera tracking the two of them
  5: {scene: 'street', a: {cx: 900, cy: 2250, z: 1.15, rot: 2.0}, b: {cx: 1500, cy: 2250, z: 1.15, rot: -1.0},
    figs: (t, k) => {
      const bob = Math.abs(Math.sin(t * Math.PI * 4.4)) * 26;
      return [{...louSt(), p: at('lou_crouch_st', k * 760, -bob)}, {...fastSt(), p: at('fast_crouch_st', k * 760, -Math.abs(Math.sin(t * Math.PI * 4.4 + 1.4)) * 26)}];
    }},
  // alley: "hiding" in front of the bin, in full view
  6: {scene: 'alley', a: fc(P.fast_crouch_al, 1.7, 110, -2.0, -180), b: fc(P.fast_crouch_al, 2.0, 80, 0.8, -150), figs: () => [louAl(), fastAl()]},
  7: {scene: 'alley', a: fc(P.lou_crouch_al, 2.7, 0, 2.4), b: fc(P.lou_crouch_al, 3.0, -10, 1.4), figs: () => [louAl()]},
  // the back door: Dre slips inside
  8: {scene: 'alley', a: {cx: 1420, cy: 1900, z: 0.95, rot: -1.0}, b: {cx: 1500, cy: 1760, z: 1.12, rot: 0.6},
    figs: (t, k) => [dreWalk([1250, 2950, 0.95], [1520, 2240, 0.72], clamp01(k / 0.72), t, 1 - clamp01((k - 0.62) / 0.18))],
    door: (k) => clamp01(k / 0.25) * (1 - clamp01((k - 0.78) / 0.18))},
  9: {scene: 'alley', a: fc(P.fast_crouch_al, 2.2, 50, 1.6, -20), b: fc(P.fast_crouch_al, 2.5, 30, -1.0, -20), figs: () => [fastAl()]},
  10: {scene: 'alley', a: fc(P.lou_crouch_al, 2.0, 60, -3.5), b: fc(P.lou_crouch_al, 2.7, 0, 1.5), figs: () => [louAl()]},
  // the reveal: inside, bright, Dre on his knees. Slow push.
  11: {scene: 'shop', a: {cx: 1024, cy: 2260, z: 0.82, rot: 0}, b: {cx: 900, cy: 2350, z: 1.0, rot: 0}, figs: () => [dreScrub()]},
  12: {scene: 'shop', a: fc(P.dre_scrub, 1.6, 120, 0), b: fc(P.dre_scrub, 1.95, 80, 0), figs: () => [dreScrub()]},
  13: {scene: 'shop', a: fc(P.lou_mop, 1.6, 200, 1.2), b: fc(P.lou_mop, 1.9, 150, -0.6), figs: () => [louMop()]},
  14: {scene: 'shop', a: fc(P.dre_scrub, 1.85, 70, -1.0), b: fc(P.dre_scrub, 2.15, 40, 0.5), figs: () => [dreScrub()]},
  15: {scene: 'shop', a: {cx: 1280, cy: 2250, z: 0.8, rot: -1.2}, b: {cx: 1300, cy: 2240, z: 0.88, rot: 0.6},
    figs: (t, k) => [dreScrub(), {...louMop(), p: at('lou_mop', 0, 0), rot: Math.sin(t * 9) * 2.5}, fastTalk()]},
  16: {scene: 'shop', a: fc(P.fast_talk, 1.6, 300, 2.0), b: fc(P.fast_talk, 1.9, 240, -1.0), figs: () => [fastTalk()]},
  // the slip
  17: {scene: 'shop', a: {cx: 1500, cy: 2150, z: 0.95, rot: -2.5}, b: {cx: 1480, cy: 2050, z: 1.05, rot: 2.0}, splash: true,
    figs: (t, k) => {
      const air = Math.sin(Math.PI * clamp01(k / 0.85));
      return [{who: 'fast', pose: 'fast_slip', p: {x: lerp(1720, 1420, k), y: 2900 - air * 520, s: 0.78, m: [360, 770]}, rot: lerp(-8, 24, k)}];
    }},
  18: {scene: 'shop', a: fc(P.dre_scrub, 1.95, 60, 0.8), b: fc(P.dre_scrub, 2.3, 30, -0.4), figs: () => [dreScrub()]},
};
// line 2: Lou asks, then the cut to Dre's tired eyes is the hint
const shotAt = (t: number): {sh: Shot; k: number; t0: number} => {
  const i = lineAt(t);
  if (i === 2) {
    const mid = S(2) + L(2).dur * 0.42;
    if (t < mid) return {sh: {scene: 'street', a: fc(P.lou_crouch_st, 2.3, 30, 1.4), b: fc(P.lou_crouch_st, 2.55, 15, -0.4), figs: () => [louSt()]}, k: ease((t - S(2)) / (mid - S(2))), t0: S(2)};
    const tired: Fig = {who: 'dre', pose: 'dre_tired', p: P.dre_tired_st, flat: false};
    return {sh: {scene: 'street', a: fc(P.dre_tired_st, 2.6, 175, -1.0), b: fc(P.dre_tired_st, 3.6, 175, 0.6), figs: () => [tired]}, k: ease((t - mid) / (NEXT(2) - mid)), t0: mid};
  }
  const sh = SH[i] ?? SH[0];
  return {sh, k: clamp01((t - S(i)) / Math.max(0.5, NEXT(i) - S(i))), t0: S(i)};
};

// ---------- splash ----------
const DROPS = Array.from({length: 34}, (_, n) => ({a: -Math.PI / 2 + (((n * 73) % 100) / 100 - 0.5) * 2.2, v: 900 + ((n * 37) % 100) * 9, r: 10 + ((n * 17) % 22)}));
const Splash: React.FC<{t: number}> = ({t}) => {
  const d = t - S(17) - 0.22;
  if (d < 0) return null;
  const ox = 1500, oy = 2300;
  return (
    <>
      {DROPS.map((q, n) => {
        const x = ox + Math.cos(q.a) * q.v * d, y = oy + Math.sin(q.a) * q.v * d + 1900 * d * d;
        return <div key={n} style={{position: 'absolute', left: x, top: y, width: q.r * 2, height: q.r * 2.4, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
          background: 'rgba(190,230,255,0.9)', border: '4px solid #1c3c66', opacity: clamp01(1.4 - d)}} />;
      })}
    </>
  );
};
// the puddle stays on the floor afterwards
const Puddle: React.FC<{t: number}> = ({t}) => {
  const g = clamp01((t - S(17) - 0.5) / 0.4);
  if (g <= 0) return null;
  return <div style={{position: 'absolute', left: 900, top: 2820, width: 1050 * g, height: 150 * g, borderRadius: '50%',
    background: 'radial-gradient(ellipse, rgba(200,235,255,0.55) 0%, rgba(140,190,230,0.35) 60%, rgba(140,190,230,0) 100%)'}} />;
};
// water on the lens for a beat after the slip
const LensDrops: React.FC<{t: number}> = ({t}) => {
  const d = t - S(17) - 0.35;
  if (d < 0 || d > 1.6) return null;
  const spots = [[160, 420, 70], [820, 300, 52], [610, 1280, 90], [240, 1540, 46], [930, 1010, 64]];
  return (
    <>
      {spots.map(([x, y, r], n) => (
        <div key={n} style={{position: 'absolute', left: x, top: y + d * 90 * (1 + n * 0.3), width: r * 2, height: r * 2.3, borderRadius: '50%',
          background: 'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.55), rgba(180,220,255,0.18) 60%, rgba(180,220,255,0.05))',
          backdropFilter: 'blur(3px)', opacity: clamp01(1.6 - d)}} />
      ))}
    </>
  );
};

// the back door opens as a slab of warm light (the painted door swings away from its hinge)
const DoorLight: React.FC<{o: number}> = ({o}) => (o <= 0 ? null : (
  <div style={{position: 'absolute', left: 1372, top: 992, width: 300 * o, height: 1228,
    background: 'linear-gradient(180deg, #ffd68a 0%, #ffb24a 60%, #c2702a 100%)', boxShadow: `0 0 ${160 * o}px ${60 * o}px rgba(255,190,90,0.55)`}} />
));

export const Episode4: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const {sh, k, t0} = shotAt(t);
  const kick = 1 + 0.05 * Math.exp(-(t - t0) * 14);
  const raw = mixCam(sh.a, sh.b, ease(k));
  // a camera jolt on the slip
  const jolt = lineAt(t) === 17 ? Math.exp(-Math.max(0, t - S(17) - 0.2) * 6) * 18 : 0;
  const c = clampCam({...raw, z: raw.z * kick, cx: raw.cx + Math.sin(t * 61) * jolt, cy: raw.cy + Math.cos(t * 47) * jolt}, WW, WH);
  const close = c.z > 1.5;
  const far: Cam = {...c, z: c.z * 0.93 + 0.07, cx: 1024 + (c.cx - 1024) * 0.86, cy: 1600 + (c.cy - 1600) * 0.88};
  const shop = sh.scene === 'shop';
  const door = sh.door ? sh.door(k) : 0;
  // the door shoved open: a white flash into the shop
  const flash = Math.max(0, 1 - Math.abs(t - S(11)) / 0.18) * 0.85;
  const figs = sh.figs(t, k);
  return (
    <AbsoluteFill style={{background: '#14102a', overflow: 'hidden'}}>
      <div style={{position: 'absolute', transformOrigin: '0 0', transform: camTransform(far),
        filter: `blur(${close ? 5 : 1.2}px) brightness(${shop ? 1.02 : 0.88})`}}>
        <Img src={staticFile(BG[sh.scene])} style={{position: 'absolute', left: 0, top: 0, width: WW, height: WH}} />
        {sh.scene === 'alley' && <DoorLight o={door} />}
      </div>
      <div style={{position: 'absolute', transformOrigin: '0 0', transform: camTransform(c)}}>
        {shop && <Img src={staticFile('ai/shop_counter2x.png')} style={{position: 'absolute', left: 0, top: 0, width: WW, height: WH, filter: close ? 'blur(4px)' : 'none'}} />}
        {shop && <Puddle t={t} />}
        {figs.map((fg, n) => <Figure key={n} fig={fg} t={t} f={f} />)}
        {sh.splash && <Splash t={t} />}
      </div>
      {/* night: cool blue from the left, warm lamp/shop light from the right */}
      <div style={{position: 'absolute', inset: 0, mixBlendMode: 'soft-light',
        background: shop ? 'linear-gradient(180deg, rgba(255,220,160,0.18), rgba(0,0,0,0))' : 'linear-gradient(100deg, rgba(60,70,200,0.22) 0%, rgba(0,0,0,0) 50%, rgba(255,150,60,0.16) 100%)'}} />
      {lineAt(t) >= 17 && <LensDrops t={t} />}
      <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: flash}} />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse at center, rgba(0,0,0,0) ${shop ? 58 : 48}%, rgba(0,0,0,${shop ? 0.42 : 0.6}) 100%)`}} />
      <Audio src={staticFile('ai/mix4.mp3')} />
    </AbsoluteFill>
  );
};
