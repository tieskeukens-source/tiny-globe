// "The Snowman Thief": 9:16 Christmas short in a blocky-avatar 3D town, ending in a Jingle Town (Roblox) promo.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, getInputProps, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import "../../components/Scenes"; // Lilita One
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, BrightnessContrastEffect, DepthOfFieldEffect, HueSaturationEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { World } from "./world";
import { poseAt, TOTAL, FPS, LINES_DATA, segAt, SEGS } from "./story";

export const SNOWTHIEF_FRAMES = TOTAL;
type Props = { audio?: boolean; caps?: boolean };
const v = new THREE.Vector3();

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(), []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.9, luminanceThreshold: 0.85, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.7 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.AGX }),
    vig: new VignetteEffect({ offset: 0.3, darkness: 0.5 }),
    sat: new HueSaturationEffect({ saturation: 0.32 }),
    con: new BrightnessContrastEffect({ brightness: 0.02, contrast: 0.12 }),
    dof: new DepthOfFieldEffect(camera, { worldFocusDistance: 10, worldFocusRange: 4, bokehScale: 2 }),
  }), [camera]);
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const cam = camera as THREE.PerspectiveCamera;
  const o = poseAt(world, f);
  world.setTime(o.time, scene);
  // gentle hand-held breathing on every shot
  const t = f / FPS, hx = Math.sin(t * 1.3) * 0.04 + Math.sin(t * 2.9) * 0.02, hy = Math.sin(t * 1.7 + 1) * 0.03;
  cam.position.set(o.p[0] + hx, o.p[1] + hy, o.p[2]);
  cam.fov = o.fov ?? 40; cam.near = 0.1; cam.far = 1500; cam.updateProjectionMatrix();
  cam.lookAt(v.set(...o.l));
  const dist = cam.position.distanceTo(v);
  world.frame(v, cam, f, o.life !== false && o.time !== "night");
  // depth of field: strong on close-ups, gone on drone shots
  const coc = (fx.dof as unknown as { cocMaterial: { worldFocusDistance: number; worldFocusRange: number } }).cocMaterial;
  coc.worldFocusDistance = dist; coc.worldFocusRange = Math.max(2.5, dist * 0.45); fx.dof.bokehScale = Math.max(0, Math.min(3.2, (34 - dist) / 9));
  return (
    <>
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.dof} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.sat} dispose={null} />
        <primitive object={fx.con} dispose={null} />
        <primitive object={fx.vig} dispose={null} />
      </EffectComposer>
    </>
  );
};

/** one word at a time, centre screen, pop on its onset (reference: white rounded caps with a dark outline) */
const WORDS = LINES_DATA.lines.flatMap((l) => l.words.map((w) => ({ a: w[0] as number, b: w[1] as number, s: String(w[2]).replace(/[.,!?…"]+$/g, "").replace(/^"/, ""), who: l.who })));
const Caption: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  let k = -1; for (let i = 0; i < WORDS.length; i++) if (WORDS[i].a - 0.03 <= t) k = i;
  if (k < 0) return null; const w = WORDS[k]; const next = WORDS[k + 1];
  if (t > w.b + 0.35 && (!next || t < next.a - 0.03)) return null;
  const s = spring({ frame: f - Math.round(w.a * FPS), fps: FPS, config: { damping: 12, stiffness: 260 }, durationInFrames: 8 });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingTop: 220 }}>
      <div style={{ fontFamily: "Lilita One", fontSize: 128, color: w.who === "grandpa" ? "#ffe27a" : "#ffffff", WebkitTextStroke: "14px #15121c", paintOrder: "stroke fill",
        transform: `scale(${0.7 + 0.3 * s})`, textShadow: "0 8px 0 rgba(0,0,0,0.35)", letterSpacing: 1 }}>{w.s}</div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{ from: number }> = ({ from }) => {
  const f = useCurrentFrame() - from; if (f < 0) return null;
  const a = interpolate(f, [0, 10], [0, 1], { extrapolateRight: "clamp" });
  const s = spring({ frame: f, fps: FPS, config: { damping: 11, stiffness: 140 } });
  const p = spring({ frame: f - 14, fps: FPS, config: { damping: 9, stiffness: 180 } });
  return (
    <AbsoluteFill style={{ background: `rgba(10,14,40,${0.55 * a})`, alignItems: "center", justifyContent: "center", opacity: a }}>
      <Img src={staticFile("snowthief/jt_icon.jpg")} style={{ width: 560, height: 560, borderRadius: 90, border: "12px solid #fff", boxShadow: "0 30px 80px rgba(0,0,0,0.5)", transform: `scale(${s}) rotate(${(1 - s) * -8}deg)` }} />
      <div style={{ fontFamily: "Lilita One", fontSize: 120, color: "#fff", WebkitTextStroke: "14px #b3122a", paintOrder: "stroke fill", marginTop: 50, transform: `scale(${p})` }}>JINGLE TOWN</div>
      <div style={{ fontFamily: "Lilita One", fontSize: 70, color: "#ffe27a", WebkitTextStroke: "10px #15121c", paintOrder: "stroke fill", marginTop: 10, transform: `scale(${p})` }}>PLAY NOW ON ROBLOX</div>
    </AbsoluteFill>
  );
};

const Flash: React.FC = () => {
  const f = useCurrentFrame(); const s = segAt(f);
  const prev = SEGS.find((x) => x.b === s.a); void prev;
  const local = f - s.a; const flash = (s.i === 7) ? Math.max(0, 1 - local / 5) : 0;
  const fade = s.i > 0 ? Math.max(0, 1 - local / 4) * 0.5 : 0;
  return <AbsoluteFill style={{ background: flash ? "#fff" : "#000", opacity: flash || fade }} />;
};

export const SnowThief: React.FC<Props> = () => {
  const ip = getInputProps() as Props;
  const endFrom = Math.round((LINES_DATA.lines[LINES_DATA.lines.length - 1].start + 2.2) * FPS);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, toneMapping: THREE.NoToneMapping }} camera={{ fov: 40, near: 0.1, far: 1500 }}>
        <Inner />
      </ThreeCanvas>
      <Flash />
      {ip.caps === true && <Caption />}
      <EndCard from={endFrom} />
      {ip.audio ? <Audio src={staticFile("snowthief/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
