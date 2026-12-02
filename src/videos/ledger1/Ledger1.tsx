// THE LEDGER part 1 - cinematic motion-comic: ChatGPT stills + camera moves, rain, flicker, glitch, marker subtitles.
// Video only; the mix (narrator, voices, foley, music) is added by ffmpeg afterwards.
import React from 'react';
import {AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, interpolate, Easing} from 'remotion';
import TL from './timeline.json';

export const LEDGER1_FPS = 30;
export const LEDGER1_FRAMES = Math.ceil(TL.total * LEDGER1_FPS);
const FONT = `@font-face{font-family:Marker;src:url(${staticFile('fonts/PermanentMarker-Regular.ttf')})}@font-face{font-family:Bangers;src:url(${staticFile('fonts/Bangers-Regular.ttf')})}`;
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ease = Easing.bezier(0.45, 0, 0.2, 1);

const Rain: React.FC<{f: number}> = ({f}) => (
  <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
    {Array.from({length: 110}).map((_, i) => {
      const x = rnd(i) * 1300 - 100, sp = 55 + rnd(i + 9) * 45, len = 70 + rnd(i + 3) * 110, ph = rnd(i + 5) * 2000;
      const y = ((f * sp + ph) % 2300) - 200;
      return <div key={i} style={{position: 'absolute', left: x - y * 0.18, top: y, width: 2.5, height: len, background: 'rgba(200,215,255,0.35)', transform: 'rotate(10deg)', borderRadius: 2}} />;
    })}
  </AbsoluteFill>
);

const Shot: React.FC<{s: any; f: number}> = ({s, f}) => {
  const n = Math.max(1, s.dur * LEDGER1_FPS), p = ease(Math.min(1, f / n));
  let z = s.z0 + (s.z1 - s.z0) * p, ty = 0, tx = 0;
  if (s.move === 'panUp') ty = (0.5 - p) * 190;
  if (s.move === 'tiltDown') ty = (p - 0.5) * 170;
  if (s.move === 'punch') z = s.z0 + (s.z1 - s.z0) * Math.min(1, f / 8);
  // handheld micro motion
  const hx = Math.sin(f * 0.11) * 3 + Math.sin(f * 0.37) * 1.5, hy = Math.cos(f * 0.09) * 3 + Math.sin(f * 0.29) * 1.5;
  // talk bob: tiny rhythmic pulse while a character speaks
  const bob = s.talk ? 1 + 0.006 * Math.abs(Math.sin(f * 0.9)) + 0.004 * Math.abs(Math.sin(f * 1.7)) : 1;
  const flick = s.flicker ? 0.9 + 0.1 * (rnd(Math.floor(f / 2)) > 0.12 ? 1 : 0.35) + 0.05 * Math.sin(f * 0.8) : 1;
  const gl = s.glitch && rnd(Math.floor(f / 3) + 7) > 0.8;
  const ox = (s.fx - 0.5) * -100;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#000'}}>
      <AbsoluteFill style={{transform: `translate(${tx + hx + ox}px, ${ty + hy}px) scale(${z * bob})`, transformOrigin: `${s.fx * 100}% ${s.fy * 100}%`, filter: `brightness(${flick}) contrast(1.06) saturate(1.08)`}}>
        <Img src={staticFile('ledger1/' + s.img)} style={{width: 1080, height: 1920, objectFit: 'cover'}} />
      </AbsoluteFill>
      {s.rain ? <Rain f={f} /> : null}
      {gl ? <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.25) 0 2px, transparent 2px 5px)', mixBlendMode: 'multiply', transform: `translateX(${(rnd(f) - 0.5) * 40}px)`}} /> : null}
      {s.glitch ? <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.12) 0 1px, transparent 1px 4px)'}} /> : null}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,10,0.55) 100%)'}} />
      {s.note ? <Note f={f} /> : null}
    </AbsoluteFill>
  );
};

const Note: React.FC<{f: number}> = ({f}) => {
  const t = interpolate(f, [18, 72], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 300, top: 560, width: 450, height: 380, transform: 'rotate(-3deg)', fontFamily: 'Marker', color: '#14141a', fontSize: 78, lineHeight: 1.05, textAlign: 'center', clipPath: `inset(0 ${(1 - t) * 100}% 0 0)`}}>
      I HAVE<br />THE<br />LEDGER.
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
        <div style={{fontFamily: 'Bangers', fontSize: 250, color: '#f3efe6', letterSpacing: 8, lineHeight: 0.95, textShadow: '0 0 0 #000, 8px 8px 0 #b11226'}}>THE<br />LEDGER</div>
        <div style={{fontFamily: 'Marker', fontSize: 84, color: '#f3efe6', marginTop: 30, opacity: interpolate(f, [8, 14], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'})}}>PART 1</div>
      </div>
      <AbsoluteFill style={{background: '#fff', opacity: flash}} />
    </AbsoluteFill>
  );
};

const Subs: React.FC<{f: number}> = ({f}) => {
  const t = f / LEDGER1_FPS;
  const cur = (TL.subs as any[]).find((s) => t >= s.t && t < s.t + s.d);
  if (!cur) return null;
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

export const Ledger1: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <style>{FONT}</style>
      {(TL.shots as any[]).map((s) => {
        const from = Math.round(s.start * LEDGER1_FPS), dur = Math.round(s.dur * LEDGER1_FPS);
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
const ShotWrap: React.FC<{s: any}> = ({s}) => { const f = useCurrentFrame(); return s.title ? <Title f={f} /> : <Shot s={s} f={f} />; };
