// THE BLOCK #3 "One Chip" — cold open, a hard cut on every line, a push on every shot, loops to frame 0.
// Outside the chicken shop at night (street world 2x). No on-screen text.
import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame} from 'remotion';
import TL from './timeline.json';
import VIS from './visemes.json';
import {Rig, PL, Cam, face, mixCam, ease, camTransform, clampCam, FPS, clamp01, lerp} from '../aiep2/Rig';

export const EP3_FRAMES = Math.ceil(TL.total * FPS);
type Line = (typeof TL.lines)[number];
type Who = 'fast' | 'dre' | 'lou' | 'boss';
const LINES = TL.lines as Line[];
const vis = VIS as unknown as Record<string, [number, string][]>;
const L = (i: number) => LINES[Math.min(Math.max(i, 0), LINES.length - 1)];
const END = (i: number) => L(i).start + L(i).dur;
const NEXT = (i: number) => (i + 1 < LINES.length ? L(i + 1).start : TL.total);
const lineAt = (t: number) => { let k = 0; LINES.forEach((l, i) => { if (t >= l.start - 0.02) k = i; }); return k; };

const WW = 2048, WH = 3072;
const FLAT = new Set(['lou_chips', 'fast_chips', 'fast_point']);
const P: Record<string, PL> = {
  lou_chips: {x: 560, y: 2600, s: 0.8, m: [505, 415]},
  lou_wide: {x: 560, y: 2600, s: 0.8, m: [517, 368]},
  lou_sweat: {x: 560, y: 2600, s: 0.8, m: [528, 399]},
  dre_cross: {x: 1040, y: 2580, s: 0.78, m: [544, 294]},
  dre_ask: {x: 1040, y: 2586, s: 0.8, m: [524, 312]},
  fast_chips: {x: 1500, y: 2610, s: 0.8, m: [517, 352]},
  fast_talk: {x: 1500, y: 2610, s: 0.82, m: [517, 309]},
  fast_hype: {x: 1500, y: 2616, s: 0.8, m: [487, 338]},
  fast_point: {x: 1500, y: 2610, s: 0.8, m: [461, 370]},
  boss_door: {x: 1846, y: 2010, s: 0.52, m: [460, 366], sh: false},
};

// who is in which pose on which line
const POSE: Record<Who, (i: number) => string> = {
  lou: (i) => (i <= 4 || i >= 13 ? 'lou_chips' : i >= 8 ? 'lou_sweat' : 'lou_wide'),
  fast: (i) => ({1: 'fast_talk', 4: 'fast_hype', 6: 'fast_talk', 9: 'fast_point', 13: 'fast_talk'} as Record<number, string>)[i] ?? 'fast_chips',
  dre: (i) => (i === 10 ? 'dre_ask' : 'dre_cross'),
  boss: () => 'boss_door',
};
const poseOf = (who: Who, t: number) => POSE[who](lineAt(t));
const poseStart = (who: Who, t: number) => { const p = poseOf(who, t); let s = t; for (let k = 1; k < 400; k++) { if (poseOf(who, t - k / FPS) !== p) break; s = t - k / FPS; } return s; };

const speaking = (t: number) => LINES.find((l) => t >= l.start && t < l.start + l.dur);
const mouthOf = (who: Who, t: number, pose: string) => {
  if (pose === 'lou_chips' || pose === 'fast_chips') return 'X';
  const l = speaking(t);
  if (l && l.who === who) { let v = 'X'; for (const [ts, s] of vis[String(l.i)] ?? []) if (t - l.start >= ts) v = s; return v; }
  return 'X';
};
const talkAmt = (who: Who, t: number) => {
  const l = speaking(t);
  if (!l || l.who !== who) return 0;
  return clamp01(Math.min(t - l.start, l.start + l.dur - t) / 0.12);
};

// ---------- shots: hard cut per line, each with its own push / roll ----------
type Shot = {a: Cam; b: Cam; show: Who[]; ins?: 'hand'};
const fc = (pose: string, z: number, dy = 0, rot = 0, dx = 0): Cam => { const [x, y] = face(P[pose]); return {cx: x + dx, cy: y + dy, z, rot}; };
const LOU0: Cam = fc('lou_chips', 2.55, 140, -2.2, 10);
const LOU0B: Cam = fc('lou_chips', 2.95, 120, 1.0, 10);
const SHOTS: Record<number, Shot> = {
  0: {a: LOU0, b: LOU0B, show: ['lou']},
  1: {a: fc('fast_talk', 1.55, 210, 2.4, -60), b: fc('fast_talk', 1.85, 160, -0.8, -40), show: ['fast', 'dre']},
  2: {a: {cx: 0, cy: 0, z: 1}, b: {cx: 0, cy: 0, z: 1}, show: [], ins: 'hand'},
  3: {a: fc('lou_chips', 1.35, 520, 3.0, 120), b: fc('lou_chips', 1.75, 380, -1.4, 60), show: ['lou', 'dre']},
  4: {a: {cx: 1430, cy: 1900, z: 0.92, rot: -2.0}, b: {cx: 1470, cy: 1840, z: 1.08, rot: 1.2}, show: ['fast', 'dre']},
  5: {a: fc('dre_cross', 1.7, 190, -2.4), b: fc('dre_cross', 2.05, 150, 0.8), show: ['dre', 'lou', 'fast']},
  6: {a: fc('fast_talk', 1.9, 185, 1.8), b: fc('fast_talk', 2.2, 150, -1.2), show: ['fast']},
  7: {a: fc('lou_wide', 1.8, 200, -2.0, 40), b: fc('lou_wide', 2.5, 130, 1.6, 20), show: ['lou']},
  8: {a: fc('fast_chips', 2.0, 180, 0.0), b: fc('fast_chips', 2.35, 150, 0.0), show: ['fast']},
  9: {a: {cx: 1430, cy: 1700, z: 1.05, rot: 2.2}, b: {cx: 1440, cy: 1650, z: 1.22, rot: -1.0}, show: ['fast', 'dre']},
  10: {a: fc('dre_ask', 1.8, 190, 2.2), b: fc('dre_ask', 2.15, 150, -1.0), show: ['dre', 'lou', 'fast']},
  11: {a: {cx: 1780, cy: 1640, z: 1.25, rot: -3.0}, b: fc('boss_door', 2.2, 110, 1.4, -20), show: ['boss']},
  12: {a: {cx: 1000, cy: 1960, z: 0.8, rot: 4.0}, b: {cx: 1005, cy: 1900, z: 0.9, rot: 0}, show: ['lou', 'dre', 'fast']},
  13: {a: fc('fast_talk', 1.6, 190, -1.5), b: fc('fast_talk', 2.05, 110, 0.6), show: ['fast']},
};
// the last beat after line 13: back on Lou, same framing as frame 0 -> the loop is invisible
const LOOP_T = END(13) + 0.08;

const camAt = (t: number): Shot & {k: number} => {
  if (t >= LOOP_T) { const k = ease((t - LOOP_T) / Math.max(0.2, TL.total - LOOP_T)); return {a: LOU0, b: LOU0, show: ['lou'], k}; }
  const i = lineAt(t);
  const sh = SHOTS[i];
  const k = ease((t - L(i).start) / Math.max(0.6, NEXT(i) - L(i).start));
  return {...sh, k};
};

// impact kick on every cut: a short extra zoom that settles
const kick = (t: number) => {
  const i = lineAt(t);
  const d = t >= LOOP_T ? 1 : t - L(i).start;
  return 1 + 0.06 * Math.exp(-d * 14) * (d >= 0 ? 1 : 0);
};

const Actor: React.FC<{who: Who; t: number; f: number}> = ({who, t, f}) => {
  const pose = t >= LOOP_T && who === 'lou' ? 'lou_chips' : poseOf(who, t);
  const p = P[pose];
  const v = mouthOf(who, t, pose);
  const i = lineAt(t);
  const blink = v === 'X' && pose !== 'lou_chips' && ((f + who.length * 47) % 170) < 5;
  const talk = talkAmt(who, t);
  // Lou trembles while he screams; Fast chews unless he froze (line 8) or Boss just spoke (11, 12)
  const shake = pose === 'lou_chips' ? (talk > 0 ? 1 : t >= LOOP_T ? 0.35 : 0.25) : 0;
  const chew = pose === 'fast_chips' && ![8, 11, 12].includes(i) ? 1 : 0;
  // in the stare (line 12) everybody turns toward Boss
  const look = i === 12 || i === 11 ? 1 : 0;
  return (
    <Rig pose={pose} p={p} v={v} blink={blink} t={t} f={f} phase={who.length * 1.7} flat={FLAT.has(pose)}
      talk={talk} look={look} swap={Math.round((t - poseStart(who, t)) * FPS)} shake={shake} chew={chew}
      mood={who === 'lou' && i >= 8 && i < 13 ? 0.3 : 0} />
  );
};

const HandInsert: React.FC<{t: number}> = ({t}) => {
  const d = t - L(2).start, k = ease(d / Math.max(0.5, NEXT(2) - L(2).start));
  const z = lerp(1.0, 1.18, k);
  const sh = Math.exp(-d * 6) * 14;
  const h = 1920 * 1.05, w = h * 1672 / 941;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#1b1530'}}>
      <Img src={staticFile('ai/bg_street2x.png')} style={{position: 'absolute', left: -1200, top: -1200, width: 3600, height: 5400, filter: 'blur(14px) brightness(0.65)'}} />
      <div style={{position: 'absolute', left: 540 - w * 0.53 + Math.sin(d * 60) * sh, top: 960 - h / 2 + Math.cos(d * 47) * sh,
        width: w, height: h, transform: `scale(${z}) rotate(${lerp(-3, 1, k)}deg)`, transformOrigin: '55% 45%'}}>
        <Img src={staticFile('ai/hand_chips.png')} style={{width: w, height: h}} />
      </div>
    </AbsoluteFill>
  );
};

export const Episode3: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const sh = camAt(t);
  const kz = kick(t);
  const raw = mixCam(sh.a, sh.b, sh.k);
  const c = clampCam({...raw, z: raw.z * kz}, WW, WH);
  const close = c.z > 1.4;
  const far: Cam = {...c, z: c.z * 0.93 + 0.07, cx: 1024 + (c.cx - 1024) * 0.85, cy: 1500 + (c.cy - 1500) * 0.88};
  const order: Who[] = ['boss', 'lou', 'dre', 'fast'];
  // freeze beat (line 8): the street light flickers once, everything goes quiet
  const flick = lineAt(t) === 8 && t - L(8).start > 0.25 && t - L(8).start < 0.33 ? 0.82 : 1;
  return (
    <AbsoluteFill style={{background: '#1b1530', overflow: 'hidden'}}>
      {sh.ins === 'hand' ? <HandInsert t={t} /> : (
        <>
          <div style={{position: 'absolute', transformOrigin: '0 0', transform: camTransform(far), filter: `blur(${close ? 5 : 1.5}px) brightness(${0.92 * flick})`}}>
            <Img src={staticFile('ai/bg_street2x.png')} style={{position: 'absolute', left: 0, top: 0, width: WW, height: WH}} />
          </div>
          <div style={{position: 'absolute', transformOrigin: '0 0', transform: camTransform(c), filter: `brightness(${flick})`}}>
            {order.filter((o) => sh.show.includes(o)).map((o) => <Actor key={o} who={o} t={t} f={f} />)}
          </div>
          {/* warm shop glow from the right, cool night from the left */}
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(100deg, rgba(60,70,190,0.16) 0%, rgba(0,0,0,0) 45%, rgba(255,140,60,0.14) 100%)', mixBlendMode: 'soft-light'}} />
        </>
      )}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)'}} />
      <Audio src={staticFile('ai/mix3.mp3')} />
    </AbsoluteFill>
  );
};
