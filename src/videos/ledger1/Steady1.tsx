// STEADY short 1 - still panels on cream, slow push, marker captions. Video only.
import React from 'react';
import {AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, interpolate, Easing} from 'remotion';
import TL from './timeline_steady1.json';

export const STEADY1_FPS = 30;
export const STEADY1_FRAMES = Math.ceil(TL.total * STEADY1_FPS);
const FONT = `@font-face{font-family:Marker;src:url(${staticFile('fonts/PermanentMarker-Regular.ttf')})}`;
const ease = Easing.bezier(0.4, 0, 0.2, 1);

const Shot: React.FC<{s: any}> = ({s}) => {
  const f = useCurrentFrame();
  const n = Math.max(1, s.dur * STEADY1_FPS);
  const p = ease(Math.min(1, f / n));
  const z = s.z0 + (s.z1 - s.z0) * p;
  const pop = interpolate(f, [0, 5, 9], [0.94, 1.03, 1], {extrapolateRight: 'clamp'});
  const bob = Math.sin(f * 0.07) * 6;
  const capO = interpolate(f, [4, 12], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: '#f8f8d8', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: `translateY(${bob}px) scale(${z * pop})`, transformOrigin: `${s.ox ?? 50}% ${s.oy ?? 55}%`}}>
        <Img src={staticFile('steady1/' + s.img)} style={{position: 'absolute', left: 80, top: s.top ?? 400, width: 920}} />
      </div>
      {s.cap ? <div style={{position: 'absolute', left: 60, right: 60, top: 150, textAlign: 'center', fontFamily: 'Marker', fontSize: 108, lineHeight: 1.05, color: '#1b1b1b', opacity: capO, transform: `rotate(${s.rot ?? -2}deg)`}}>{s.cap}</div> : null}
    </AbsoluteFill>
  );
};

const Subs: React.FC<{f: number}> = ({f}) => {
  const t = f / STEADY1_FPS;
  const c = (TL.subs as any[]).find((s) => t >= s.start && t < s.start + s.dur);
  if (!c) return null;
  return (
    <div style={{position: 'absolute', left: 50, right: 50, bottom: 230, textAlign: 'center', fontFamily: 'Marker', fontSize: 78, lineHeight: 1.1, color: '#1b1b1b'}}>{c.text}</div>
  );
};

export const Steady1: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#f8f8d8'}}>
      <style>{FONT}</style>
      {(TL.shots as any[]).map((s, i) => (
        <Sequence key={i} from={Math.round(s.start * STEADY1_FPS)} durationInFrames={Math.max(1, Math.round(s.dur * STEADY1_FPS))}>
          <Shot s={s} />
        </Sequence>
      ))}
      <Subs f={f} />
    </AbsoluteFill>
  );
};
