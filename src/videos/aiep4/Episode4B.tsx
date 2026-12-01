// THE BLOCK #4 v2 "Where Does Dre Go?" — four scenes, one story:
// 1 the dark shop (they catch Dre)  2 Dre's kitchen earlier (why)  3 the shop (they help)  4 Friday at his door (paid).
// Every speaking pose has a closed drawn mouth so the lip sync sits clean. No on-screen text.
import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame} from 'remotion';
import TL from './timeline_b.json';
import VIS from './visemes_b.json';
import {Rig, PL, Cam, face, pt, mixCam, ease, camTransform, clampCam, FPS, clamp01, lerp} from '../aiep2/Rig';

export const EP4B_FRAMES = Math.ceil(TL.total * FPS);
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
type Scene = 'shopDark' | 'shop' | 'kitchen' | 'door';
const BG: Record<Scene, string> = {shopDark: 'ai/bg_shop2x.png', shop: 'ai/bg_shop2x.png', kitchen: 'ai/bg_kitchen2x.png', door: 'ai/bg_door2x.png'};

// ---------- placements (world = 2x background pixels) ----------
const P: Record<string, PL> = {
  // the shop
  lou_sneak: {x: 1180, y: 2960, s: 0.78, m: [431, 484]},
  fast_sneak: {x: 1640, y: 2975, s: 0.78, m: [381, 374]},
  dre_caught: {x: 640, y: 2930, s: 0.74, m: [556, 507]},
  dre_scrub: {x: 640, y: 2930, s: 0.74, m: [618, 604]},
  lou_mop: {x: 1220, y: 2990, s: 0.8, m: [474, 467]},
  fast_kneel: {x: 1650, y: 2990, s: 0.76, m: [568, 439]},
  // the kitchen
  mum_letter: {x: 600, y: 2860, s: 0.84, m: [411, 361]},
  dre_ask_k: {x: 1470, y: 2880, s: 0.84, m: [524, 312]},
  dre_tired_k: {x: 1470, y: 2880, s: 0.84, m: [544, 294]},
  dre_back_k: {x: 1470, y: 2880, s: 0.84, m: [512, 400]},
  // Friday, the front door
  mum_env: {x: 700, y: 2060, s: 0.66, m: [495, 296]},
  mum_stand: {x: 660, y: 2060, s: 0.66, m: [600, 313]},
  dre_give: {x: 1180, y: 2620, s: 0.8, m: [591, 330]},
  dre_cross_d: {x: 1180, y: 2620, s: 0.8, m: [544, 294]},
  lou_wave: {x: 1430, y: 2900, s: 0.72, m: [476, 378]},
  fast_talk_d: {x: 1760, y: 2920, s: 0.74, m: [517, 309]},
};
const POSE_OF: Record<string, string> = {dre_ask_k: 'dre_ask', dre_tired_k: 'dre_tired', dre_back_k: 'dre_back', dre_cross_d: 'dre_cross', fast_talk_d: 'fast_talk'};

type Fig = {who: string; key: string; dx?: number; dy?: number; rot?: number; op?: number; sq?: number};
const mouth = (who: string, pose: string, t: number) => {
  if (pose === 'dre_back') return 'X';
  const l = speaking(t);
  if (!l || l.who !== who) return 'X';
  let v = 'X'; for (const [ts, sh] of vis[String(l.i)] ?? []) if (t - l.start >= ts) v = sh; return v;
};
const talk = (who: string, t: number) => { const l = speaking(t); return l && l.who === who ? clamp01(Math.min(t - l.start, l.start + l.dur - t) / 0.12) : 0; };
const NOBLINK = new Set(['dre_back', 'lou_wave', 'dre_scrub']);
const Figure: React.FC<{fig: Fig; t: number; f: number; tint?: string}> = ({fig, t, f, tint}) => {
  const pose = POSE_OF[fig.key] ?? fig.key;
  const base = P[fig.key];
  const p: PL = {...base, x: base.x + (fig.dx ?? 0), y: base.y + (fig.dy ?? 0)};
  const v = mouth(fig.who, pose, t);
  const blink = v === 'X' && !NOBLINK.has(pose) && ((f + fig.who.length * 53) % 190) < 5;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: fig.op ?? 1, filter: tint,
      transformOrigin: `${p.x}px ${p.y}px`, transform: `rotate(${fig.rot ?? 0}deg) scaleY(${fig.sq ?? 1})`}}>
      <Rig pose={pose} p={p} v={v} blink={blink} t={t} f={f} phase={fig.who.length * 1.9 + fig.key.length} flat
        talk={talk(fig.who, t)} look={0} swap={999} />
    </div>
  );
};

// ---------- shots ----------
type Shot = {scene: Scene; a: Cam; b: Cam; figs: (t: number, k: number) => Fig[]};
const fc = (key: string, z: number, dy = 0, rot = 0, dx = 0): Cam => { const [x, y] = face(P[key]); return {cx: x + dx, cy: y + dy, z, rot}; };
const lights = () => (t: number) => t >= S(5) + 0.45;   // the shop lights come on during SFX 5
const DARK_END = S(5) + 0.45;
const sneakBob = (t: number, ph: number) => -Math.abs(Math.sin(t * Math.PI * 1.6 + ph)) * 14;
const shopTrio = (t: number): Fig[] => [
  {who: 'dre', key: 'dre_scrub', dx: Math.sin(t * 9) * 10},
  {who: 'lou', key: 'lou_mop', rot: Math.sin(t * 4.2) * 2.5},
  {who: 'fast', key: 'fast_kneel', dx: Math.sin(t * 9 + 1.5) * 10},
];
const SH: Record<number, Shot> = {
  // 1 — the dark shop
  0: {scene: 'shopDark', a: fc('lou_sneak', 2.2, 150, -2.0), b: fc('lou_sneak', 2.6, 120, 1.0),
    figs: (t) => [{who: 'lou', key: 'lou_sneak', dy: sneakBob(t, 0)}]},
  1: {scene: 'shopDark', a: fc('fast_sneak', 2.2, 160, 2.0), b: fc('fast_sneak', 2.5, 130, -0.8),
    figs: (t) => [{who: 'fast', key: 'fast_sneak', dy: sneakBob(t, 1.2)}]},
  2: {scene: 'shopDark', a: fc('lou_sneak', 2.0, 170, 1.5, 20), b: fc('lou_sneak', 2.7, 120, -1.0, 10),
    figs: (t) => [{who: 'lou', key: 'lou_sneak', dy: sneakBob(t, 0)}]},
  3: {scene: 'shopDark', a: {cx: 1400, cy: 2300, z: 1.05, rot: 0}, b: {cx: 1380, cy: 2280, z: 1.12, rot: -2.5},
    figs: (t) => { const j = -Math.sin(Math.PI * clamp01((t - S(3) - 0.05) / 0.32)) * 70; return [{who: 'lou', key: 'lou_sneak', dy: j, rot: j * 0.04}, {who: 'fast', key: 'fast_sneak', dy: j * 1.2, rot: -j * 0.05}]; }},
  4: {scene: 'shopDark', a: fc('fast_sneak', 2.6, 130, -1.5), b: fc('fast_sneak', 2.9, 120, 0.5),
    figs: () => [{who: 'fast', key: 'fast_sneak'}]},
  5: {scene: 'shopDark', a: {cx: 1100, cy: 2250, z: 0.82, rot: 0}, b: {cx: 1080, cy: 2280, z: 0.9, rot: 0},
    figs: () => [{who: 'dre', key: 'dre_caught'}, {who: 'lou', key: 'lou_sneak'}, {who: 'fast', key: 'fast_sneak'}]},
  6: {scene: 'shop', a: fc('dre_caught', 1.9, 150, -1.2), b: fc('dre_caught', 2.2, 120, 0.6), figs: () => [{who: 'dre', key: 'dre_caught'}]},
  7: {scene: 'shop', a: fc('lou_sneak', 2.0, 160, 1.8), b: fc('lou_sneak', 2.3, 130, -0.6), figs: () => [{who: 'lou', key: 'lou_sneak'}]},
  8: {scene: 'shop', a: fc('dre_caught', 2.0, 130, 0), b: fc('dre_caught', 2.5, 100, 0), figs: () => [{who: 'dre', key: 'dre_caught'}]},
  9: {scene: 'shop', a: fc('dre_caught', 2.5, 100, 0), b: fc('dre_caught', 3.2, 70, 0), figs: () => [{who: 'dre', key: 'dre_caught'}]},
  // 2 — the kitchen, earlier that night
  10: {scene: 'kitchen', a: {cx: 1030, cy: 2050, z: 0.8, rot: 0}, b: {cx: 900, cy: 2000, z: 0.92, rot: 0},
    figs: () => [{who: 'mum', key: 'mum_letter'}, {who: 'dre', key: 'dre_ask_k'}]},
  11: {scene: 'kitchen', a: fc('dre_ask_k', 1.8, 170, -1.0), b: fc('dre_ask_k', 2.05, 140, 0.5), figs: () => [{who: 'dre', key: 'dre_ask_k'}]},
  12: {scene: 'kitchen', a: fc('mum_letter', 1.9, 160, 1.0), b: fc('mum_letter', 2.4, 120, -0.4), figs: () => [{who: 'mum', key: 'mum_letter'}]},
  13: {scene: 'kitchen', a: fc('dre_tired_k', 1.9, 150, 0), b: fc('dre_tired_k', 2.3, 120, 0), figs: () => [{who: 'dre', key: 'dre_tired_k'}]},
  14: {scene: 'kitchen', a: {cx: 1100, cy: 2050, z: 0.85, rot: 0}, b: fc('mum_letter', 1.6, 220, 0),
    figs: (t, k) => {
      const w = clamp01((k - 0.12) / 0.55);
      return [{who: 'mum', key: 'mum_letter'},
        {who: 'dre', key: 'dre_back_k', dx: w * 380, dy: -w * 260 - Math.abs(Math.sin(t * Math.PI * 2.1)) * 16 * (w > 0 && w < 1 ? 1 : 0), op: 1 - clamp01((k - 0.55) / 0.15), rot: Math.sin(t * Math.PI * 2.1) * 2 * (w > 0 && w < 1 ? 1 : 0)}];
    }},
  // 3 — back in the shop
  15: {scene: 'shop', a: fc('lou_mop', 1.8, 190, 1.0), b: fc('lou_mop', 2.1, 160, -0.5), figs: () => [{who: 'lou', key: 'lou_mop'}]},
  16: {scene: 'shop', a: fc('dre_scrub', 1.9, 150, -0.8), b: fc('dre_scrub', 2.2, 130, 0.4), figs: (t) => [{who: 'dre', key: 'dre_scrub', dx: Math.sin(t * 9) * 8}]},
  17: {scene: 'shop', a: {cx: 1160, cy: 2100, z: 0.95, rot: 0}, b: {cx: 1160, cy: 2120, z: 1.02, rot: 0},
    figs: (t, k) => [{who: 'dre', key: 'dre_scrub', dx: 120 + Math.sin(t * 9) * 8, dy: -300}, {who: 'fast', key: 'fast_kneel', dx: -100, dy: -300 - (1 - ease(clamp01(k / 0.35))) * 220, op: clamp01(k / 0.15)}]},
  18: {scene: 'shop', a: fc('fast_kneel', 1.9, 170, 1.2), b: fc('fast_kneel', 2.25, 140, -0.4), figs: () => [{who: 'fast', key: 'fast_kneel'}]},
  19: {scene: 'shop', a: {cx: 1150, cy: 2420, z: 1.15, rot: 0}, b: {cx: 1130, cy: 2200, z: 0.8, rot: 0}, figs: (t) => shopTrio(t)},
  // 4 — Friday
  20: {scene: 'door', a: fc('mum_env', 2.0, 170, 0.8), b: fc('mum_env', 2.35, 140, -0.4), figs: () => [{who: 'mum', key: 'mum_env'}]},
  21: {scene: 'door', a: fc('dre_cross_d', 1.9, 160, -0.8), b: fc('dre_cross_d', 2.2, 130, 0.4), figs: () => [{who: 'dre', key: 'dre_cross_d'}]},
  22: {scene: 'door', a: {cx: 1000, cy: 1950, z: 1.1, rot: 0}, b: {cx: 1500, cy: 2250, z: 0.95, rot: 0},
    figs: (t) => [{who: 'mum', key: 'mum_env'}, {who: 'dre', key: 'dre_cross_d'}, {who: 'lou', key: 'lou_wave', rot: Math.sin(t * 7) * 2.5}, {who: 'fast', key: 'fast_talk_d'}]},
  23: {scene: 'door', a: {cx: 1590, cy: 2250, z: 1.0, rot: 0}, b: {cx: 1590, cy: 2230, z: 1.12, rot: 0},
    figs: (t) => [{who: 'lou', key: 'lou_wave', rot: Math.sin(t * 7) * 2.5}, {who: 'fast', key: 'fast_talk_d'}]},
};
// Friday opens on the handover (before Mum's line): Dre holding the envelope out
const HAND_T = S(20) - 1.5;
// two-shot: Mum in the doorway, Dre holds the envelope out to her; it ends on her hands taking it
const HANDOVER: Shot = {scene: 'door', a: {cx: 940, cy: 1950, z: 0.92, rot: 0}, b: {cx: 900, cy: 1900, z: 1.05, rot: 0},
  figs: (t, k) => [{who: 'mum', key: 'mum_stand', dx: -40}, {who: 'dre', key: 'dre_give', dx: -60 - ease(clamp01((k - 0.2) / 0.5)) * 120}]};
// the scene changes dip through black
const DIPS = [S(10) - 0.45, S(15) - 0.3, HAND_T];

const shotAt = (t: number): {sh: Shot; k: number; t0: number} => {
  if (t >= HAND_T && t < S(20)) return {sh: HANDOVER, k: (t - HAND_T) / (S(20) - HAND_T), t0: HAND_T};
  if (t >= S(19) && t < HAND_T) { const sh = SH[19]; return {sh, k: (t - S(19)) / (HAND_T - S(19)), t0: S(19)}; }
  const i = lineAt(t);
  const sh = SH[i] ?? SH[0];
  return {sh, k: clamp01((t - S(i)) / Math.max(0.5, NEXT(i) - S(i))), t0: S(i)};
};

// phone torch glows (world coords of each phone lens)
const torch = (key: string, px: number, py: number, t: number, dy = 0) => {
  const [x, y] = pt(P[key], px, py);
  const fl = 0.9 + Math.sin(t * 13) * 0.05;
  return <div key={key} style={{position: 'absolute', left: x - 260, top: y + dy - 260, width: 520, height: 520, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(255,240,190,0.75) 0%, rgba(255,220,140,0.25) 35%, rgba(0,0,0,0) 70%)', opacity: fl, mixBlendMode: 'screen'}} />;
};

export const Episode4B: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const {sh, k, t0} = shotAt(t);
  const kick = 1 + 0.04 * Math.exp(-(t - t0) * 14);
  const raw = mixCam(sh.a, sh.b, ease(clamp01(k)));
  const jolt = lineAt(t) === 3 ? Math.exp(-Math.max(0, t - S(3) - 0.05) * 7) * 16 : 0;
  const c = clampCam({...raw, z: raw.z * kick, cx: raw.cx + Math.sin(t * 61) * jolt, cy: raw.cy + Math.cos(t * 47) * jolt}, WW, WH);
  const close = c.z > 1.5;
  const far: Cam = {...c, z: c.z * 0.93 + 0.07, cx: 1024 + (c.cx - 1024) * 0.86, cy: 1600 + (c.cy - 1600) * 0.88};
  // the shop is dark until the lights flick on (two stutters, then on)
  let dark = sh.scene === 'shopDark' ? 1 : 0;
  if (lineAt(t) === 5) { const d = t - S(5); dark = d < 0.3 ? 1 : d < 0.36 ? 0.2 : d < 0.42 ? 1 : d < 0.48 ? 0.1 : 0; }
  const bgBright = lerp(1.0, 0.32, dark);
  const figTint = dark > 0 ? `brightness(${lerp(1, 0.6, dark)}) saturate(${lerp(1, 0.75, dark)})` : undefined;
  const scene = sh.scene === 'shopDark' && dark < 0.5 ? 'shop' : sh.scene;
  const figs = sh.figs(t, clamp01(k));
  const dip = DIPS.reduce((m, d) => Math.max(m, 1 - Math.abs(t - d) / 0.35), 0);
  const kitchen = scene === 'kitchen', door = scene === 'door';
  return (
    <AbsoluteFill style={{background: '#0d0b18', overflow: 'hidden'}}>
      <div style={{position: 'absolute', transformOrigin: '0 0', transform: camTransform(far),
        filter: `blur(${close ? 5 : 1.4}px) brightness(${bgBright * (kitchen ? 0.92 : 1)})`}}>
        <Img src={staticFile(BG[scene])} style={{position: 'absolute', left: 0, top: 0, width: WW, height: WH}} />
      </div>
      <div style={{position: 'absolute', transformOrigin: '0 0', transform: camTransform(c)}}>
        {(scene === 'shop' || scene === 'shopDark') && (
          <Img src={staticFile('ai/shop_counter2x.png')} style={{position: 'absolute', left: 0, top: 0, width: WW, height: WH,
            filter: `brightness(${bgBright}) ${close ? 'blur(4px)' : ''}`}} />
        )}
        {figs.map((fg, n) => <Figure key={n} fig={fg} t={t} f={f} tint={figTint} />)}
        {dark > 0.5 && figs.some((g) => g.key === 'lou_sneak') && torch('lou_sneak', 232, 480, t, figs.find((g) => g.key === 'lou_sneak')?.dy ?? 0)}
        {dark > 0.5 && figs.some((g) => g.key === 'fast_sneak') && torch('fast_sneak', 192, 425, t, figs.find((g) => g.key === 'fast_sneak')?.dy ?? 0)}
      </div>
      {/* grade per scene: cold dark shop, warm lamp kitchen, fresh morning */}
      <div style={{position: 'absolute', inset: 0, mixBlendMode: 'soft-light', background:
        dark > 0.5 ? 'linear-gradient(180deg, rgba(40,60,160,0.45), rgba(10,10,40,0.3))'
          : kitchen ? 'radial-gradient(ellipse at 50% 25%, rgba(255,190,90,0.3), rgba(60,20,0,0.25))'
            : door ? 'linear-gradient(180deg, rgba(255,240,200,0.22), rgba(0,0,0,0))'
              : 'linear-gradient(180deg, rgba(255,225,170,0.16), rgba(0,0,0,0))'}} />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse at center, rgba(0,0,0,0) ${dark > 0.5 ? 35 : 55}%, rgba(0,0,0,${dark > 0.5 ? 0.75 : kitchen ? 0.55 : 0.4}) 100%)`}} />
      <div style={{position: 'absolute', inset: 0, background: '#000', opacity: clamp01(dip)}} />
      <Audio src={staticFile('ai/mix4b.mp3')} />
    </AbsoluteFill>
  );
};
export {lights, DARK_END};
