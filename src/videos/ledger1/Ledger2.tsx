// THE LEDGER part 2 - fast-cut motion-comic: crops, line boil, mouth frame-swap, rewind, marker subtitles. Video only.
import React from 'react';
import {AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, interpolate, Easing} from 'remotion';
import TL from './timeline2.json';

export const LEDGER2_FPS = 30;
export const LEDGER2_FRAMES = Math.ceil(TL.total * LEDGER2_FPS);
const FONT = `@font-face{font-family:Marker;src:url(${staticFile('fonts/PermanentMarker-Regular.ttf')})}@font-face{font-family:Bangers;src:url(${staticFile('fonts/Bangers-Regular.ttf')})}`;
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ease = Easing.bezier(0.4, 0, 0.2, 1);
const W = 1080, H = 1920;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const Rain: React.FC<{f: number}> = ({f}) => (
  <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
    {Array.from({length: 100}).map((_, i) => {
      const x = rnd(i) * 1300 - 100, sp = 55 + rnd(i + 9) * 45, len = 70 + rnd(i + 3) * 110, ph = rnd(i + 5) * 2000;
      const y = ((f * sp + ph) % 2300) - 200;
      return <div key={i} style={{position: 'absolute', left: x - y * 0.18, top: y, width: 2.5, height: len, background: 'rgba(200,215,255,0.3)', transform: 'rotate(10deg)', borderRadius: 2}} />;
    })}
  </AbsoluteFill>
);

const Shot: React.FC<{s: any; f: number}> = ({s, f}) => {
  const n = Math.max(1, s.dur * LEDGER2_FPS);
  const p = s.move === 'punch' ? Math.min(1, f / 7) : s.move === 'crash' ? Math.pow(Math.min(1, f / Math.min(n, 14)), 2.2) : s.move === 'zoomout' ? 1 - Math.pow(1 - Math.min(1, f / n), 2.4) : ease(Math.min(1, f / n));
  const z = s.z0 + (s.z1 - s.z0) * p;
  const fx = s.fx + ((s.fx1 ?? s.fx) - s.fx) * p, fy = s.fy + ((s.fy1 ?? s.fy) - s.fy) * p;
  const hx = Math.sin(f * 0.11) * 4 + Math.sin(f * 0.37) * 2 + (s.shake ? (rnd(f) - 0.5) * 14 : 0);
  const hy = Math.cos(f * 0.09) * 4 + Math.sin(f * 0.29) * 2 + (s.shake ? (rnd(f + 50) - 0.5) * 14 : 0);
  const pun = f < 5 ? 1 + 0.05 * (1 - f / 5) : 1;
  const sc = z * pun;
  const tx = clamp(W / 2 - sc * fx * W, W - sc * W, 0) + hx, ty = clamp(H / 2 - sc * fy * H, H - sc * H, 0) + hy;
  const bob = s.talk ? 1 + 0.005 * Math.abs(Math.sin(f * 0.9)) : 1;
  const flick = s.flicker ? 0.9 + 0.1 * (rnd(Math.floor(f / 2)) > 0.12 ? 1 : 0.35) : 1;
  const gl = s.glitch && rnd(Math.floor(f / 3) + 7) > 0.78;
  const open = s.mouth && s.mouth.some((m: number[]) => f >= m[0] && f < m[1]);
  const img = open && s.img2 ? s.img2 : s.img;
  const seed = Math.floor(f / 2) % 5;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id={`boil${seed}`} x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves={2} seed={seed + 3} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={7} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${sc * bob})`, filter: `url(#boil${seed}) brightness(${flick}) contrast(1.07) saturate(1.1)`}}>
        <Img src={staticFile('ledger1/' + img)} style={{width: W, height: H, objectFit: 'cover'}} />
        {s.notefull ? <NoteIn /> : null}
        {s.note2 ? <Note2 f={f} /> : null}
      </div>
      {s.rain ? <Rain f={f} /> : null}
      {gl ? <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.25) 0 2px, transparent 2px 5px)', mixBlendMode: 'multiply', transform: `translateX(${(rnd(f) - 0.5) * 40}px)`}} /> : null}
      {s.glitch ? <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.12) 0 1px, transparent 1px 4px)'}} /> : null}
      {s.rewind ? <Rewind f={f} n={n} /> : null}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,10,0.55) 100%)'}} />
      {f < 3 ? <AbsoluteFill style={{background: '#fff', opacity: 0.35 * (1 - f / 3)}} /> : null}
      
      {s.tag ? <Tag f={f} t={s.tag} /> : null}
    </AbsoluteFill>
  );
};

// VHS rewind: tracking bars, colour tint, jitter and the marker text
const Rewind: React.FC<{f: number; n: number}> = ({f, n}) => {
  const bar = ((f * 37) % 2100) - 150, bar2 = ((f * 61 + 800) % 2100) - 150;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'rgba(40,70,255,0.16)', mixBlendMode: 'screen'}} />
      <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0 2px, transparent 2px 6px)'}} />
      <div style={{position: 'absolute', left: 0, width: W, top: bar, height: 70, background: 'rgba(255,255,255,0.22)', filter: 'blur(3px)'}} />
      <div style={{position: 'absolute', left: 0, width: W, top: bar2, height: 28, background: 'rgba(255,255,255,0.18)'}} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', transform: `translateX(${(rnd(Math.floor(f / 2)) - 0.5) * 18}px) rotate(-4deg)`}}>
        <div style={{fontFamily: 'Marker', fontSize: 120, lineHeight: 1.02, textAlign: 'center', color: '#fff', textTransform: 'uppercase', WebkitTextStroke: '12px #000', paintOrder: 'stroke fill', opacity: interpolate(f, [4, 9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
          12 HOURS<br />EARLIER
        </div>
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 60, top: 110, fontFamily: 'Marker', fontSize: 52, color: '#fff', WebkitTextStroke: '6px #000', paintOrder: 'stroke fill'}}>◀◀ REW</div>
    </AbsoluteFill>
  );
};

// location tag, like a documentary caption
const Tag: React.FC<{f: number; t: string}> = ({f, t}) => {
  const o = interpolate(f, [4, 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const y = interpolate(f, [4, 10], [24, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 54, top: 150, opacity: o, transform: `translateY(${y}px) rotate(-2deg)`, fontFamily: 'Bangers', fontSize: 104, letterSpacing: 4, color: '#f3efe6', textShadow: '6px 6px 0 #000', WebkitTextStroke: '3px #000', paintOrder: 'stroke fill'}}>
      {t}
    </div>
  );
};

const NoteIn: React.FC = () => (
  <div style={{position: 'absolute', left: 380, top: 597, width: 300, height: 253, transform: 'rotate(-3deg)', fontFamily: 'Marker', color: '#14141a', fontSize: 52, lineHeight: 1.05, textAlign: 'center'}}>
    I HAVE<br />THE<br />LEDGER.
  </div>
);

const Note: React.FC<{f: number; full?: boolean}> = ({f, full}) => {
  const t = full ? 1 : interpolate(f, [20, 78], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 300, top: 560, width: 450, height: 380, transform: 'rotate(-3deg)', fontFamily: 'Marker', color: '#14141a', fontSize: 78, lineHeight: 1.05, textAlign: 'center', clipPath: `inset(0 ${(1 - t) * 100}% 0 0)`}}>
      I HAVE<br />THE<br />LEDGER.
    </div>
  );
};

const Note2: React.FC<{f: number}> = ({f}) => {
  const t = interpolate(f, [6, 40], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 235, top: 965, width: 420, height: 330, transform: 'rotate(-5deg)', fontFamily: 'Marker', color: '#1a1410', fontSize: 58, lineHeight: 1.08, textAlign: 'center', clipPath: `inset(0 ${(1 - t) * 100}% 0 0)`}}>
      MIDNIGHT.<br />THE<br />LAUNDERETTE.<br />ALONE.
    </div>
  );
};

const Title: React.FC<{f: number}> = ({f}) => {
  const k = interpolate(f, [0, 5, 9], [1.7, 0.95, 1], {extrapolateRight: 'clamp'});
  const o = interpolate(f, [0, 2], [0, 1], {extrapolateRight: 'clamp'});
  const flash = interpolate(f, [0, 3], [0.9, 0], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: '#050507', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${k})`, opacity: o, textAlign: 'center'}}>
        <div style={{fontFamily: 'Bangers', fontSize: 250, color: '#f3efe6', letterSpacing: 8, lineHeight: 0.95, textShadow: '8px 8px 0 #b11226'}}>THE<br />LEDGER</div>
        <div style={{fontFamily: 'Marker', fontSize: 84, color: '#f3efe6', marginTop: 30, opacity: interpolate(f, [6, 11], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'})}}>PART 1</div>
      </div>
      <AbsoluteFill style={{background: '#fff', opacity: flash}} />
    </AbsoluteFill>
  );
};

const Subs: React.FC<{f: number}> = ({f}) => {
  const t = f / LEDGER2_FPS;
  const cur = (TL.subs as any[]).find((s) => t >= s.t && t < s.t + s.d);
  if (!cur || cur.hide) return null;
  const words = cur.x.split(' '); const lines: string[] = []; for (let i = 0; i < words.length; i += 3) lines.push(words.slice(i, i + 3).join(' '));
  const vis = Math.min(lines.length, Math.floor(((t - cur.t) / cur.d) * lines.length) + 1);
  const nar = cur.s === 'narr';
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 300}}>
      <div style={{fontFamily: 'Marker', fontSize: 84, lineHeight: 1.1, textAlign: 'center', color: nar ? '#e9e4d6' : '#ffffff', fontStyle: nar ? 'italic' : 'normal', transform: nar ? 'skewX(-6deg)' : undefined, textTransform: 'uppercase', WebkitTextStroke: '9px #000', paintOrder: 'stroke fill', padding: '0 60px'}}>
        {lines.slice(Math.max(0, vis - 1), vis).map((l, i) => <div key={i}>{l}</div>)}
      </div>
    </AbsoluteFill>
  );
};

const ShotWrap: React.FC<{s: any}> = ({s}) => { const f = useCurrentFrame(); return s.title ? <Title f={f} /> : <Shot s={s} f={f} />; };

export const Ledger2: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <style>{FONT}</style>
      {(TL.shots as any[]).map((s) => {
        const from = Math.round(s.start * LEDGER2_FPS), dur = Math.max(1, Math.round(s.dur * LEDGER2_FPS));
        return (
          <Sequence key={s.id} from={from} durationInFrames={dur}>
            <ShotWrap s={s} />
          </Sequence>
        );
      })}
      <Subs f={frame} />
    </AbsoluteFill>
  );
};
