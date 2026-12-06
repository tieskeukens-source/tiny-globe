// STEADY short 2 - panels on cream, spring pop-ins, hand-written captions that draw on, doodle pop-ups. Video only.
import React from 'react';
import {AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import TL from './timeline_steady4.json';

export const STEADY4_FPS = 30;
export const STEADY4_FRAMES = Math.ceil(TL.total * STEADY4_FPS);
const FONT = `@font-face{font-family:Hand;font-weight:700;src:url(${staticFile('fonts/caveat-latin-700-normal.woff2')})}@font-face{font-family:Pat;src:url(${staticFile('fonts/patrick-hand-latin-400-normal.woff2')})}`;
const INK = '#23201c';
const RED = '#d8442f';
const GRN = '#3d8b3d';

const Stroke: React.FC<{d: string; w?: number; c?: string; f: number; from: number; len?: number; dur?: number}> = ({d, w = 9, c = RED, f, from, len = 600, dur = 10}) => {
  const p = interpolate(f, [from, from + dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  return <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />;
};

// small doodle pop-ups, drawn as svg; k = kind
const Pop: React.FC<{p: any; f: number}> = ({p, f}) => {
  const d = p.delay ?? 10;
  const s = spring({frame: f - d, fps: 30, config: {damping: 9, stiffness: 150}});
  if (f < d) return null;
  const wob = Math.sin((f - d) * 0.18 + (p.x ?? 0)) * (p.wob ?? 3);
  const base: React.CSSProperties = {position: 'absolute', left: p.x, top: p.y, transform: `translate(-50%,-50%) scale(${s * (p.s ?? 1)}) rotate(${(p.r ?? 0) + wob}deg)`};
  let g: React.ReactNode = null;
  if (p.k === 'x') g = <svg width="150" height="150" viewBox="0 0 150 150"><Stroke d="M25 25 L125 125" f={f} from={d} w={16} len={150} dur={6} /><Stroke d="M125 25 L25 125" f={f} from={d + 5} w={16} len={150} dur={6} /></svg>;
  if (p.k === 'check') g = <svg width="150" height="150" viewBox="0 0 150 150"><Stroke d="M20 80 L58 118 L130 30" c={GRN} w={18} f={f} from={d} len={220} dur={9} /></svg>;
  if (p.k === 'star') g = <svg width="120" height="120" viewBox="0 0 120 120"><path d="M60 8 L73 44 L112 46 L81 70 L92 108 L60 86 L28 108 L39 70 L8 46 L47 44 Z" fill="#ffd34d" stroke={INK} strokeWidth="6" strokeLinejoin="round" /></svg>;
  if (p.k === 'zz') g = <div style={{fontFamily: 'Hand', fontWeight: 700, fontSize: 120, color: INK}}>Zzz</div>;
  if (p.k === 'bang') g = <div style={{fontFamily: 'Hand', fontWeight: 700, fontSize: 170, color: RED}}>!!</div>;
  if (p.k === 'q') g = <div style={{fontFamily: 'Hand', fontWeight: 700, fontSize: 170, color: INK}}>?</div>;
  if (p.k === 'heart') g = <svg width="120" height="110" viewBox="0 0 120 110"><path d="M60 100 C10 62 10 18 40 16 C52 15 58 24 60 30 C62 24 68 15 80 16 C110 18 110 62 60 100Z" fill={RED} stroke={INK} strokeWidth="6" strokeLinejoin="round" /></svg>;
  if (p.k === 'note') g = <div style={{background: '#fff3a0', border: `5px solid ${INK}`, borderRadius: 10, padding: '10px 22px', fontFamily: 'Pat', fontSize: 62, color: INK, boxShadow: '6px 6px 0 rgba(0,0,0,.18)'}}>{p.t}</div>;
  if (p.k === 'txt') g = <div style={{fontFamily: 'Hand', fontWeight: 700, fontSize: p.fs ?? 96, color: p.c ?? INK, whiteSpace: 'nowrap'}}>{p.t}</div>;
  if (p.k === 'arrow') g = <svg width="220" height="140" viewBox="0 0 220 140"><Stroke d="M15 100 C70 20 140 20 200 60" w={10} c={INK} f={f} from={d} len={300} dur={10} /><Stroke d="M200 60 L158 52 M200 60 L184 98" w={10} c={INK} f={f} from={d + 8} len={90} dur={5} /></svg>;
  return <div style={base}>{g}</div>;
};


const EndCard: React.FC<{f: number}> = ({f}) => {
  const lo = spring({frame: f, fps: 30, config: {damping: 9, stiffness: 110}});
  const bt = spring({frame: f - 12, fps: 30, config: {damping: 8, stiffness: 140}});
  const press = f > 44 ? 1 - 0.1 * Math.exp(-(f - 44) / 4) * Math.abs(Math.sin((f - 44) * 0.5)) : 1;
  const done = f > 50;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 190, top: 380, width: 700, height: 700, borderRadius: 350, overflow: 'hidden', border: `10px solid ${INK}`, transform: `scale(${lo}) rotate(${(1 - lo) * -12}deg)`, boxShadow: '10px 10px 0 rgba(0,0,0,.18)'}}>
        <Img src={staticFile('steady4/logo.png')} style={{width: 700, height: 700, marginLeft: -10, marginTop: -10, transform: 'scale(1.03)'}} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1180, display: 'flex', justifyContent: 'center', transform: `scale(${bt * press})`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '26px 70px', borderRadius: 90, background: done ? '#fff' : RED, border: `8px solid ${INK}`, boxShadow: '8px 8px 0 rgba(0,0,0,.2)', fontFamily: 'Hand', fontWeight: 700, fontSize: 120, color: done ? INK : '#fff'}}>
          <span>{done ? '✓' : '+'}</span><span>{done ? 'Following' : 'Follow'}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Shot: React.FC<{s: any}> = ({s}) => {
  const f = useCurrentFrame();
  const n = Math.max(1, s.dur * STEADY4_FPS);
  const k = Math.min(1, f / n);
  const z = s.z0 + (s.z1 - s.z0) * Easing.bezier(0.4, 0, 0.2, 1)(k);
  const pop = spring({frame: f, fps: 30, config: {damping: 11, stiffness: 120}});
  const sc = (0.88 + 0.12 * pop) * z;
  const bob = Math.sin(f * 0.07) * 5;
  const sway = Math.sin(f * 0.05) * 0.6;
  const capP = interpolate(f, [3, 3 + Math.max(8, (s.cap?.length ?? 8) * 1.3)], [0, 100], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  return (
    <AbsoluteFill style={{background: '#f8f8d8', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: `translateY(${bob}px) rotate(${sway}deg) scale(${sc})`, transformOrigin: `${s.ox ?? 50}% ${s.oy ?? 55}%`}}>
        {s.end ? null : <Img src={staticFile('steady4/' + s.img)} style={{position: 'absolute', left: 80, top: s.top ?? 420, width: 920}} />}
      </div>
      {s.end ? <EndCard f={f} /> : null}
      {s.num ? <div style={{position: 'absolute', left: 70, top: 90, fontFamily: 'Hand', fontWeight: 700, fontSize: 330, lineHeight: 1, color: RED, transform: `scale(${spring({frame: f, fps: 30, config: {damping: 8, stiffness: 160}})}) rotate(-6deg)`}}>{s.num}</div> : null}
      {s.cap ? (
        <div style={{position: 'absolute', left: 40, right: 40, top: s.num ? 150 : 130, paddingLeft: s.num ? 290 : 0, textAlign: s.num ? 'left' : 'center', fontFamily: 'Hand', fontWeight: 700, fontSize: s.fs ?? 150, lineHeight: 1, color: INK, transform: 'rotate(-2deg)', clipPath: `inset(-20px ${100 - capP}% -20px 0)`}}>{s.cap}</div>
      ) : null}
      {s.under ? <svg style={{position: 'absolute', left: 0, top: 0}} width="1080" height="1920" viewBox="0 0 1080 1920"><Stroke d={s.under} f={f} from={14} w={12} len={900} dur={12} /></svg> : null}
      {(s.pops ?? []).map((p: any, i: number) => <Pop key={i} p={p} f={f} />)}
    </AbsoluteFill>
  );
};

const Subs: React.FC<{f: number}> = ({f}) => {
  const t = f / STEADY4_FPS;
  const c = (TL.subs as any[]).find((s) => t >= s.start && t < s.start + s.dur);
  if (!c) return null;
  const local = (t - c.start) * STEADY4_FPS;
  const o = interpolate(local, [0, 3], [0, 1], {extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', left: 50, right: 50, bottom: 215, textAlign: 'center', fontFamily: 'Hand', fontWeight: 700, fontSize: 104, lineHeight: 1.05, color: INK, opacity: o, transform: `rotate(-1deg) translateY(${(1 - o) * 14}px)`}}>{c.text}</div>;
};

export const Steady4: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#f8f8d8'}}>
      <style>{FONT}</style>
      {(TL.shots as any[]).map((s, i) => (
        <Sequence key={i} from={Math.round(s.start * STEADY4_FPS)} durationInFrames={Math.max(1, Math.round(s.dur * STEADY4_FPS))}>
          <Shot s={s} />
        </Sequence>
      ))}
      <Subs f={f} />
    </AbsoluteFill>
  );
};
