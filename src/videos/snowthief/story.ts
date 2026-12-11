// The Snowman Thief: shot list. Every shot starts on a word of the voice (lines.json) and poses the whole world.
import * as THREE from "three";
import LINES from "./lines.json";
import { World, Time, OUR, WILLOW } from "./world";
import { TREE, RINK, TRAIN_R } from "./city";

export const FPS = 30;
export const END_CARD = 3.2; // s of end card after the last word
export const TOTAL = Math.ceil((LINES.total + END_CARD) * FPS);
export type V3 = [number, number, number];
type Ctx = { t: number; T: number; u: number; f: number };
type Out = { time: Time; p: V3; l: V3; fov?: number; shake?: number; life?: boolean };
type Shot = { at: [number, number]; fn: (w: World, c: Ctx) => Out; cut?: "flash" | "fade" };

export const wordAt = (li: number, wi: number) => { const L = LINES.lines[li]; const w = L.words[Math.min(wi, L.words.length - 1)]; return w ? w[0] as number : L.start; };
const sm = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
const mix = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const mv = (c: Ctx, p0: V3, p1: V3, l0: V3, l1: V3, fov = 40, ease = true): Pick<Out, "p" | "l" | "fov"> => { const u = ease ? sm(c.u) : c.u; return { p: mix(p0, p1, u), l: mix(l0, l1, u), fov }; };
const blinkAt = (t: number, every = 2.3, off = 0.4) => ((t + off) % every) < 0.14;
const G = OUR.gardenZ, SX = OUR.x + 3.5; // Leo's snowman spot
const WX = WILLOW.x, WF = WILLOW.front;

const elders = (w: World, t: number, wave = true) => { w.pls[2].position.set(WX - 7, 5, WF + 3.5); w.pls[2].intensity = 14; w.pls[3].position.set(WX + 7, 5, WF + 3.5); w.pls[3].intensity = 14; w.elders.forEach((e, i) => {
  const x = WX + WILLOW.cols[i]; const ph = t * 3 + i * 1.3;
  e.pose({ x: x + (i % 2 ? 0.4 : -0.4), z: WF - 1.6, y: -0.5, expr: i % 3 ? "smile" : "grin", aRz: wave ? 2.4 + Math.sin(ph) * 0.35 : 0.1, aR: 0, head: Math.sin(t * 0.7 + i) * 0.15 });
}); };
const willowRow = (w: World, t: number, wave = true) => w.row.forEach((s, i) => {
  if (i < 6) s.pose({ x: WX + WILLOW.cols[i], z: WF + 4.5, ry: Math.PI, wave: wave ? t * 0.9 + i * 0.17 : 0, armUp: 0.9, blink: blinkAt(t, 2.6, i * 0.37) });
  else { const j = i - 6; s.pose({ x: WX - 20 + j * 8, z: WF + 10 + (j % 2) * 2, ry: Math.PI * 0.9 + j * 0.1, blink: blinkAt(t, 3.1, j * 0.5), wave: wave ? t * 0.6 + j * 0.3 : 0 }); }
});
const lightFace = (w: World, i: number, p: V3, k = 1) => { w.pls[i].position.set(...p); w.pls[i].intensity = 30 * k; };

export const SHOTS: Shot[] = [
  // L0 (old aerial, now unused slot)
  { at: [18, 2], fn: (w, c) => {
    w.townMan.pose({ x: 22, z: -12, ry: 0.4, blink: blinkAt(c.t), wave: c.t * 0.8 });
    w.kid.pose({ x: -30 + c.t * 4, z: -5.8, ry: Math.PI / 2, walk: c.t * 1.6 }); w.leoMan.pose({ x: SX, z: G, ry: 0.2, blink: blinkAt(c.t, 2.8) });
    return { time: "dusk", ...mv(c, [40, 46, 60], [26, 26, 34], [-10, 0, -14], [-2, 2, -14], 42, false) };
  } },
  // someone really loves them.
  { at: [0, 9], fn: (w, c) => {
    const hug = sm(c.t / 0.8);
    w.leo.pose({ x: SX - 0.2, z: G + 2.3 - hug * 0.5, ry: Math.PI, aL: -1.3 * hug, aR: -1.3 * hug, aLz: -0.3 * hug, aRz: -0.3 * hug, expr: "blink" });
    const wake = c.u > 0.55;
    w.leoMan.pose({ x: SX, z: G, ry: 0, blink: !wake || blinkAt(c.t, 1.4, 0.7), armUp: wake ? 0.35 + sm((c.u - 0.55) * 4) * 0.9 : 0.35 });
    return { time: "dusk", ...mv(c, [SX + 7, 4.4, G + 9], [SX + 5.5, 4.0, G + 7.5], [SX, 2.8, G + 0.8], [SX, 3.0, G + 0.8], 38) };
  } },
  // L1 They blink.
  { at: [1, 0], fn: (w, c) => { w.leoMan.pose({ x: SX, z: G, ry: 0, blink: c.t > 0.25 && c.t < 0.45 }); return { time: "dusk", ...mv(c, [SX, 3.85, G + 3.2], [SX, 3.85, G + 2.7], [SX, 3.7, G], [SX, 3.7, G], 34) }; } },
  // They wave.
  { at: [1, 2], fn: (w, c) => {
    w.leoMan.pose({ x: SX, z: G, ry: 0.7, wave: c.t * 1.1, armUp: 1.2, blink: blinkAt(c.t, 1.8) });
    w.mia.pose({ x: SX + 5 - c.t * 2.0, z: -5.6, ry: -Math.PI / 2 + 0.5, walk: c.t * 1.6, expr: "grin", aRz: 2.3 + Math.sin(c.t * 7) * 0.3, aR: 0 }); w.bag.visible = true;
    return { time: "dusk", ...mv(c, [SX - 3, 3.6, 5], [SX - 2.5, 3.6, 4], [SX + 1.5, 2.8, -7.5], [SX + 1.5, 2.8, -7.5], 44) };
  } },
  // Some even follow you to school.
  { at: [1, 4], fn: (w, c) => {
    const x = -14 + c.t * 3.0; w.bag.visible = true;
    w.mia.pose({ x, z: -5.2, ry: -Math.PI / 2, walk: c.t * 1.4, expr: "smile" });
    w.townMan.pose({ x: x + 5, z: -5.2, ry: -Math.PI / 2, hop: Math.abs(Math.sin(c.t * Math.PI * 2.2)) * 0.9, blink: blinkAt(c.t), tilt: Math.sin(c.t * Math.PI * 2.2) * 0.08 });
    return { time: "dusk", ...mv(c, [x - 10, 3.5, 9], [x - 7.5, 3.5, 8.5], [x + 2, 2.6, -5], [x + 3, 2.6, -5], 42, false) };
  } },
  // L2 My little brother Leo builds one every single day.
  { at: [2, 0], fn: (w, c) => {
    const grow = sm((c.t - 0.6) / 1.5);
    w.leo.pose({ x: SX + 2.2, z: G + 0.8, ry: -Math.PI / 2 + 0.4, crouch: 0.3 - grow * 0.3, aL: -1.0 + Math.sin(c.t * 9) * 0.25, aR: -1.0 - Math.sin(c.t * 9) * 0.25, expr: "grin" });
    w.half.pose({ x: SX, z: G, ry: 0.3, blink: grow < 1 || blinkAt(c.t) }); w.half.root.scale.setScalar(0.72 * (0.35 + 0.65 * grow));
    return { time: "day", ...mv(c, [SX + 7, 4, G + 8], [SX + 5.5, 3.4, G + 6.2], [SX + 1, 2.2, G], [SX + 1, 2.4, G], 40) };
  } },
  // L3 And every single night...
  { at: [3, 0], fn: (w, c) => {
    w.leoMan.pose({ x: SX, z: G, ry: 0.2, blink: true });
    return { time: "night", ...mv(c, [SX + 2, 5, 14], [SX + 1.5, 4.6, 8], [SX - 2, 4, G - 3], [SX - 2, 4, G - 3], 40) };
  } },
  // it disappears.
  { at: [3, 4], cut: "flash", fn: (w, c) => { w.leoMan.pose({ x: SX, z: G, visible: c.t < 0.12 }); return { time: "night", p: [SX + 1.4, 4.5, 7.4], l: [SX - 2, 3.8, G - 3], fov: 40 }; } },
  // L4 Just a hole in the snow.
  { at: [4, 0], fn: (w, c) => { w.hole.visible = true; w.prints.visible = true; return { time: "morning", ...mv(c, [SX + 0.5, 9, G + 4], [SX + 0.3, 7.5, G + 3], [SX, 0, G + 0.6], [SX, 0, G + 0.5], 42) }; } },
  // And footprints. Big ones.
  { at: [4, 6], fn: (w, c) => {
    w.hole.visible = true; w.prints.visible = true;
    w.leo.pose({ x: SX + 1.8, z: G + 5.4, ry: Math.PI * 0.9, headX: 0.45, expr: "worry" });
    return { time: "morning", ...mv(c, [SX + 4, 2.0, G + 15], [SX + 3.6, 2.3, G + 13.5], [SX + 0.5, 0.5, G + 3], [SX + 1.4, 1.6, G + 5], 44) };
  } },
  // L5 I'm eleven.
  { at: [5, 0], fn: (w, c) => { w.mia.pose({ x: SX - 2, z: G + 3, ry: 0.15, expr: "smile", aRz: 0.25 }); w.hole.visible = true;
    return { time: "morning", ...mv(c, [SX - 1.2, 4.0, G + 9], [SX - 1.4, 4.0, G + 8.2], [SX - 2, 3.7, G + 3], [SX - 2, 3.8, G + 3], 34) }; } },
  // Leo's five.
  { at: [5, 2], fn: (w, c) => { w.leo.pose({ x: SX + 1.5, z: G + 3.5, ry: -0.2, expr: "grin", aRz: 2.5 + Math.sin(c.t * 8) * 0.25, aR: 0 });
    return { time: "morning", ...mv(c, [SX + 1.6, 2.5, G + 8], [SX + 1.6, 2.6, G + 7.3], [SX + 1.5, 2.7, G + 3.5], [SX + 1.5, 2.8, G + 3.5], 34) }; } },
  // He thinks a monster takes them.
  { at: [5, 4], fn: (w, c) => { w.leo.pose({ x: SX + 1.5, z: G + 3.5, ry: -0.1, expr: "shock", aL: -0.6, aR: -0.6, aLz: 0.4, aRz: 0.4, crouch: 0.15 });
    return { time: "morning", ...mv(c, [SX + 1.0, 1.3, G + 7.5], [SX + 1.2, 1.6, G + 5.8], [SX + 1.5, 2.9, G + 3.5], [SX + 1.5, 2.9, G + 3.5], 38) }; } },
  // L6 So on Christmas Eve, we stay up and watch.
  { at: [6, 0], fn: (w, c) => {
    w.mia.pose({ x: -4.4, z: -17.2, y: 4.1, ry: 0, expr: "sly", headX: 0.2 }); w.leo.pose({ x: -3.0, z: -17.0, y: 4.6, ry: 0, expr: "shock", headX: 0.25 });
    lightFace(w, 0, [-3.8, 8.5, -13.5], 0.35);
    return { time: "night", ...mv(c, [-3.6, 8.2, -5], [-3.8, 8.0, -9.5], [-3.8, 7.6, -16], [-3.8, 7.4, -16], 38) };
  } },
  // L7 At midnight, someone sneaks into our garden.
  { at: [7, 0], fn: (w, c) => {
    const z = -2 - c.t * 1.6; w.leoMan.pose({ x: SX, z: G, ry: 0.2, blink: true });
    w.gpa.pose({ x: 0.5, z, ry: Math.PI, walk: c.t * 1.1, walkAmp: 0.5, crouch: 0.15, aR: -0.5, expr: "sly", mask: true });
    w.sledG.visible = true; w.sledG.position.set(0.5, 0, z + 4); w.sledG.rotation.y = 0;
    return { time: "night", ...mv(c, [-3.8, 8.0, -15.6], [-3.6, 8.3, -15.2], [1, 1.5, -4], [1, 1.5, -6], 44) };
  } },
  // Long coat.
  { at: [7, 7], fn: (w, c) => { const z = -6 - c.t * 1.2; w.gpa.pose({ x: 0.5, z, ry: Math.PI * 0.9, walk: c.t * 1.1, walkAmp: 0.5, expr: "sly", mask: true });
    lightFace(w, 1, [3, 5, z + 2], 0.6); return { time: "night", p: [7.5, 3.0, z + 2.0], l: [0.5, 2.8, z], fov: 36 }; } },
  // Woolly hat.
  { at: [7, 9], fn: (w, c) => { const z = -7 - c.t * 1.2; w.gpa.pose({ x: 0.5, z, ry: Math.PI * 1.05, walk: c.t * 1.1, walkAmp: 0.5, mask: true, expr: "sly" }); lightFace(w, 1, [1, 7, z + 2], 0.5);
    return { time: "night", p: [-4.6, 6.0, z - 2.6], l: [0.5, 5.2, z], fov: 34 }; } },
  // A sled.
  { at: [7, 11], fn: (w, c) => { const z = -6 - c.t * 1.2; w.sledG.visible = true; w.sledG.position.set(0.5, 0, z); w.gpa.pose({ x: 0.5, z: z - 4.2, ry: Math.PI, walk: c.t * 1.1, walkAmp: 0.5, mask: true });
    return { time: "night", p: [3.2, 0.9, z + 3.5], l: [0.5, 0.4, z], fov: 40 }; } },
  // L8 He lifts Leo's snowman onto the sled, and drags it away.
  { at: [8, 0], fn: (w, c) => {
    const lift = sm((c.t - 0.6) / 1.2), go = Math.max(0, c.t - 2.4);
    const sz = G + 3 + go * 1.4; w.sledG.visible = true; w.sledG.position.set(SX, 0, sz); w.sledG.rotation.y = 0;
    w.gpa.pose({ x: SX + (go ? 0 : 0), z: go ? sz + 4.3 : G + 1.4, ry: go ? 0 : Math.PI, walk: go ? go * 1.1 : undefined, walkAmp: 0.5, crouch: go ? 0 : 0.4 - lift * 0.2, aL: go ? -0.4 : -1.4, aR: go ? -0.4 : -1.4, expr: "warm", mask: true });
    w.leoMan.pose({ x: SX, z: G + lift * 3, y: lift * (0.9 + Math.sin(lift * Math.PI) * 1.2), ry: 0.2, blink: blinkAt(c.t, 1.9), tilt: Math.sin(lift * Math.PI) * 0.15 });
    if (go) w.leoMan.pose({ x: SX, z: sz, y: 0.9, ry: 0.2, blink: blinkAt(c.t, 1.9) });
    return { time: "night", ...mv(c, [SX - 9, 3.2, G + 9], [SX - 7.5, 3.0, G + 11], [SX, 2.4, G + 1.5], [SX, 2.0, G + 5], 42) };
  } },
  // L9 We follow him.
  { at: [9, 0], fn: (w, c) => {
    const x = -2 - c.t * 2.6; w.mia.pose({ x, z: -4.6, ry: -Math.PI / 2, walk: c.t * 1.3, crouch: 0.25, expr: "sly" }); w.leo.pose({ x: x + 2.4, z: -3.8, ry: -Math.PI / 2, walk: c.t * 1.5, crouch: 0.25, expr: "shock" });
    return { time: "night", ...mv(c, [x + 9, 3.4, 4.5], [x + 8, 3.4, 4.0], [x, 2.4, -4.4], [x - 1, 2.4, -4.4], 42, false) };
  } },
  // Past the church.
  { at: [9, 3], fn: (w, c) => {
    const x = -66 - c.t * 3; w.gpa.pose({ x: x - 9, z: -4, ry: -Math.PI / 2, walk: c.t * 1.1, walkAmp: 0.5, mask: true }); w.sledG.visible = true; w.sledG.position.set(x - 4.5, 0, -4); w.sledG.rotation.y = -Math.PI / 2;
    w.carried.pose({ x: x - 4.5, z: -4, y: 0.9, ry: -Math.PI / 2 + 0.3, blink: blinkAt(c.t, 2) });
    w.mia.pose({ x: x + 6, z: -3.5, ry: -Math.PI / 2, walk: c.t * 1.3, crouch: 0.2, expr: "sly" }); w.leo.pose({ x: x + 8.2, z: -3.2, ry: -Math.PI / 2, walk: c.t * 1.5, crouch: 0.2, expr: "worry" });
    return { time: "night", ...mv(c, [x + 16, 9, 24], [x + 10, 8, 22], [x - 4, 9, -14], [x - 8, 8, -12], 46, false) };
  } },
  // Past the shops.
  { at: [9, 6], fn: (w, c) => {
    const x = -112 - c.t * 3; w.gpa.pose({ x: x - 9, z: -4, ry: -Math.PI / 2, walk: c.t * 1.1, walkAmp: 0.5, mask: true }); w.sledG.visible = true; w.sledG.position.set(x - 4.5, 0, -4); w.sledG.rotation.y = -Math.PI / 2;
    w.carried.pose({ x: x - 4.5, z: -4, y: 0.9, ry: -Math.PI / 2 + 0.3, blink: blinkAt(c.t, 2) });
    w.mia.pose({ x: x + 6, z: -3.5, ry: -Math.PI / 2, walk: c.t * 1.3, crouch: 0.2, expr: "sly" }); w.leo.pose({ x: x + 8.2, z: -3.2, ry: -Math.PI / 2, walk: c.t * 1.5, crouch: 0.2, expr: "shock" });
    return { time: "night", ...mv(c, [x + 2, 2.6, 7], [x - 1, 2.6, 7], [x - 6, 3, -8], [x - 9, 3, -8], 46, false) };
  } },
  // All the way to Willow House.
  { at: [9, 9], fn: (w, c) => { elders(w, c.t, false); willowRow(w, c.t, false);
    return { time: "night", ...mv(c, [WX + 16, 7, 12], [WX + 8, 11, 14], [WX, 6, WF], [WX, 7, WF], 50) }; } },
  // L10 The old people's home.
  { at: [10, 0], fn: (w, c) => { willowRow(w, c.t, false); lightFace(w, 0, [WX - 9, 6, 0], 0.7);
    return { time: "night", ...mv(c, [WX - 6, 4.6, 12], [WX - 7.5, 4.2, 10], [WX - 9, 3.2, -4.5], [WX - 9, 3.2, -4.5], 42) }; } },
  // L11 And in the garden, are all of Leo's snowmen.
  { at: [11, 0], fn: (w, c) => {
    w.mia.pose({ x: WX - 2, z: -4.2, ry: Math.PI, expr: "shock", crouch: 0.2 }); w.leo.pose({ x: WX + 0.6, z: -4.0, ry: Math.PI, expr: "shock" }); willowRow(w, c.t, false); elders(w, c.t, false);
    lightFace(w, 0, [WX - 0.6, 5, -8], 0.9);
    return { time: "night", ...mv(c, [WX - 0.6, 3.4, -12.5], [WX - 0.6, 3.3, -11.5], [WX - 0.6, 3.0, -4], [WX - 0.6, 3.0, -4], 40) };
  } },
  // Every single one.
  { at: [11, 9], fn: (w, c) => { willowRow(w, c.t, false); elders(w, c.t, false);
    return { time: "night", ...mv(c, [WX - 24, 3.4, WF + 9], [WX + 4, 3.4, WF + 9], [WX - 14, 3, WF + 3], [WX + 14, 3, WF + 3], 46) }; } },
  // L12 One by every window.
  { at: [12, 0], fn: (w, c) => { willowRow(w, c.t, false); elders(w, c.t, false);
    return { time: "night", ...mv(c, [WX - 6, 4.5, WF + 14], [WX - 6, 5.2, WF + 11], [WX - 6, 3.6, WF], [WX - 6, 4.0, WF], 40) }; } },
  // And behind every window, someone is waving at them.
  { at: [12, 4], fn: (w, c) => { willowRow(w, c.t, c.t > 0.8); elders(w, c.t);
    return { time: "night", ...mv(c, [WX + 3.6, 4.4, WF + 9], [WX + 3.4, 4.4, WF + 7.5], [WX + 3, 4.0, WF - 1], [WX + 3, 4.0, WF - 1], 38) }; } },
  // L13 The thief takes off his hat.
  { at: [13, 0], fn: (w, c) => {
    willowRow(w, c.t); elders(w, c.t); w.sledG.visible = true; w.sledG.position.set(WX + 22, 0, WF + 8); w.sledG.rotation.y = 0.4;
    const turn = sm((c.t - 0.3) / 0.8), off = c.u > 0.7;
    w.gpa.pose({ x: WX + 22, z: WF + 12, ry: Math.PI * (1 - turn), hat: !off, aR: off ? 0 : -turn * 2.6, aRz: 0.3, expr: "warm" });
    w.mia.pose({ x: WX + 19, z: WF + 18, ry: Math.PI * 0.85, expr: "shock" }); w.leo.pose({ x: WX + 24.5, z: WF + 18.5, ry: Math.PI * 1.1, expr: "shock" });
    lightFace(w, 0, [WX + 22, 7, WF + 16], 0.8);
    return { time: "night", ...mv(c, [WX + 28, 4.4, WF + 18], [WX + 27, 4.5, WF + 17], [WX + 22, 4.3, WF + 12], [WX + 22, 4.6, WF + 12], 40) };
  } },
  // It's Grandpa.
  { at: [13, 6], fn: (w, c) => {
    willowRow(w, c.t); w.gpa.pose({ x: WX + 22, z: WF + 12, ry: 0, hat: false, aR: -0.3, expr: "warm" }); lightFace(w, 0, [WX + 22, 6.5, WF + 16], 1.0);
    return { time: "night", ...mv(c, [WX + 22, 4.8, WF + 17], [WX + 22, 4.75, WF + 15.4], [WX + 22, 4.7, WF + 12], [WX + 22, 4.7, WF + 12], 34) };
  } },
  // L14 He moved in there last summer.
  { at: [14, 0], fn: (w, c) => { w.mia.pose({ x: WX + 19, z: WF + 18, ry: Math.PI * 0.85, expr: "worry", headX: 0.1 }); lightFace(w, 0, [WX + 18, 6, WF + 14], 0.9);
    return { time: "night", ...mv(c, [WX + 17.6, 3.7, WF + 14.4], [WX + 17.8, 3.7, WF + 15.0], [WX + 19, 3.6, WF + 18], [WX + 19, 3.6, WF + 18], 36) }; } },
  // We haven't visited him once.
  { at: [14, 6], fn: (w, c) => { w.mia.pose({ x: WX + 19, z: WF + 18, ry: Math.PI * 0.85, expr: "teary", headX: 0.1 + sm(c.t / 1.2) * 0.25 }); lightFace(w, 0, [WX + 18, 6, WF + 14], 0.8);
    return { time: "night", ...mv(c, [WX + 17.2, 3.8, WF + 13.6], [WX + 17.5, 3.75, WF + 14.4], [WX + 19, 3.5, WF + 18], [WX + 19, 3.4, WF + 18], 32) }; } },
  // L15 Grandpa: Nobody visits us anymore.
  { at: [15, 0], fn: (w, c) => { willowRow(w, c.t); w.gpa.pose({ x: WX + 22, z: WF + 12, ry: 0.15, hat: false, expr: "worry", head: -0.2 + sm(c.u) * 0.2 }); lightFace(w, 0, [WX + 22, 6.5, WF + 16], 1.0);
    return { time: "night", ...mv(c, [WX + 23.5, 4.6, WF + 16.5], [WX + 23.2, 4.6, WF + 15.8], [WX + 22, 4.6, WF + 12], [WX + 22, 4.7, WF + 12], 36) }; } },
  // But Leo's snowmen... they come every night.
  { at: [15, 4], fn: (w, c) => { willowRow(w, c.t); elders(w, c.t); w.gpa.pose({ x: WX + 22, z: WF + 12, ry: Math.PI * 0.75, hat: false, expr: "warm" });
    return { time: "night", ...mv(c, [WX + 23, 7.5, WF + 15.5], [WX + 22.5, 7.0, WF + 15], [WX + 10, 3.5, WF + 3], [WX + 6, 3.5, WF + 3], 40) }; } },
  // L16 Leo doesn't say anything. He just holds Grandpa's hand.
  { at: [16, 0], fn: (w, c) => {
    const step = sm(c.t / 1.6); willowRow(w, c.t);
    w.gpa.pose({ x: WX + 22, z: WF + 12, ry: 0.4, hat: false, expr: "warm", aR: -0.35 * step });
    w.leo.pose({ x: WX + 24.5 - step * 0.9, z: WF + 18.5 - step * 4.2, ry: Math.PI * (1.1 + step * 0.15), walk: step < 1 ? c.t * 1.4 : undefined, aL: -0.5 * step, expr: c.u > 0.6 ? "blink" : "worry" });
    lightFace(w, 0, [WX + 23, 6, WF + 17], 0.9);
    return { time: "night", ...mv(c, [WX + 31, 4.2, WF + 19], [WX + 29.5, 3.6, WF + 18], [WX + 23, 3.4, WF + 14], [WX + 23, 2.6, WF + 14.5], 40) };
  } },
  // L17 Now we visit every Sunday.
  { at: [17, 0], fn: (w, c) => {
    const x = WX + 6 - c.t * 0.4, z = 0 - c.t * 1.4; elders(w, c.t);
    w.mia.pose({ x: x - 1.6, z: z - 1.2, ry: Math.PI, walk: c.t * 1.3, expr: "grin" }); w.leo.pose({ x: x + 1.2, z, ry: Math.PI, walk: c.t * 1.5, expr: "grin" });
    w.sledG.visible = true; w.sledG.position.set(x + 1.2, 0, z + 4.4); w.sledG.rotation.y = 0; w.carried.pose({ x: x + 1.2, z: z + 4.4, y: 0.9, ry: 0.1, blink: blinkAt(c.t) });
    w.gpa.pose({ x: WX, z: WF + 1.4, ry: 0, hat: false, expr: "grin", aRz: 2.4 + Math.sin(c.t * 7) * 0.3, aR: 0 });
    return { time: "day", ...mv(c, [x + 8, 6, z + 14], [x + 6, 5, z + 10], [WX + 2, 3, WF + 2], [WX + 2, 3, WF + 2], 44) };
  } },
  // And Leo always brings a snowman.
  { at: [17, 5], fn: (w, c) => {
    const z = -6 - c.t * 1.0; w.leo.pose({ x: WX + 3, z, ry: Math.PI, walk: c.t * 1.5, expr: "grin" }); w.sledG.visible = true; w.sledG.position.set(WX + 3, 0, z + 4.2); w.sledG.rotation.y = 0;
    w.carried.pose({ x: WX + 3, z: z + 4.2, y: 0.9, ry: 0.15, blink: blinkAt(c.t, 1.6), wave: c.t * 1.2, armUp: 1.1 });
    return { time: "day", ...mv(c, [WX + 4.5, 2.6, z - 4.5], [WX + 4.2, 2.7, z - 3.8], [WX + 3, 2.4, z + 2], [WX + 3, 2.6, z + 2], 40, false) };
  } },
  // L18 promo: aerial pull-up over Jingle-style town
  { at: [18, 0], fn: (w, c) => {
    w.leoMan.pose({ x: SX, z: G, ry: 0.2, blink: blinkAt(c.t), wave: c.t }); w.townMan.pose({ x: 22, z: -12, ry: 0.4, wave: c.t * 0.8 });
    return { time: "dusk", ...mv(c, [10, 12, 18], [30, 60, 90], [0, 4, -14], [-10, 0, -20], 42) };
  } },
];


// ---------------- world shots: the big city around the story ----------------
const T = TREE;
const orbit = (c: Ctx, r: number, y: number, a0: number, a1: number, ly = 18, fov = 46): Pick<Out, "p" | "l" | "fov"> => { const a = a0 + (a1 - a0) * c.u; return { p: [T.x + Math.cos(a) * r, y, T.z + Math.sin(a) * r], l: [T.x, ly, T.z], fov }; };
const WORLD: Shot[] = [
  // In this town, — drone over the whole city towards the giant tree
  { at: [0, 0], fn: (w, c) => ({ time: "day", ...mv(c, [-150, 140, 260], [-60, 85, 190], [0, 10, 40], [T.x, 14, T.z], 50, false) }) },
  // snowmen come alive. — low along the busy main street
  { at: [0, 3], fn: (w, c) => { w.townMan.pose({ x: -20 + c.t * 3, z: -5.4, ry: Math.PI / 2, hop: Math.abs(Math.sin(c.t * 7)) * 0.8, blink: blinkAt(c.t) });
    return { time: "day", ...mv(c, [-48 + c.t * 4, 2.2, 3], [-44 + c.t * 4, 2.6, 3], [-10, 3, -4], [-4, 3, -4], 46, false) }; } },
  // But only if — orbit round the market and the tree
  { at: [0, 6], fn: (w, c) => ({ time: "day", ...orbit(c, 62, 26, 1.2, 1.7, 16, 50) }) },
  // you to school — high over the street, kids and snowmen marching
  { at: [1, 7], fn: (w, c) => ({ time: "day", ...mv(c, [-30, 30, 30], [-10, 26, 28], [-10, 0, -3], [8, 0, -3], 46, false) }) },
  // My little brother — skim the rooftops (smoke) down to our garden
  { at: [2, 0], fn: (w, c) => { w.leoMan.pose({ x: SX, z: G, visible: false });
    return { time: "day", ...mv(c, [30, 34, -70], [12, 16, -26], [0, 10, -10], [SX, 2, G], 50) }; } },
  // And every single night — the city at night from above, all the lights
  { at: [3, 0], fn: (w, c) => ({ time: "night", ...mv(c, [120, 120, 220], [80, 95, 170], [T.x, 10, T.z - 30], [T.x - 10, 8, T.z - 40], 50, false) }) },
  // monster — rooftops, a dark shape? no: Leo's imagination, a quick dutch push to the garden at dusk
  { at: [5, 7], fn: (w, c) => { w.leo.pose({ x: SX + 1.5, z: G + 3.5, ry: -0.1, expr: "shock", aL: -0.6, aR: -0.6, aLz: 0.4, aRz: 0.4, crouch: 0.15 });
    return { time: "morning", ...mv(c, [SX - 14, 8, G + 22], [SX - 8, 5, G + 14], [SX + 1.5, 2, G + 3.5], [SX + 1.5, 2.2, G + 3.5], 44) }; } },
  // So on Christmas Eve — the square at night, empty, tree blazing
  { at: [6, 0], fn: (w, c) => ({ time: "night", life: false, ...orbit(c, 52, 14, -0.5, -0.1, 22, 52) }) },
  // At midnight — the moon over the rooftops
  { at: [7, 0], fn: (w, c) => ({ time: "night", ...mv(c, [20, 26, 40], [16, 27, 36], [-60, 14, -80], [-60, 22, -80], 46) }) },
  // drags it away — high and wide, the sled leaves the garden into the sleeping town
  { at: [8, 7], fn: (w, c) => { const z = G + 7 + c.t * 1.5; w.sledG.visible = true; w.sledG.position.set(SX - c.t * 1.2, 0, Math.min(-2, z)); w.sledG.rotation.y = -0.6;
    w.leoMan.pose({ x: SX - c.t * 1.2, z: Math.min(-2, z), y: 0.9, ry: 0.2 }); w.gpa.pose({ x: SX - c.t * 1.2 - 2.5, z: Math.min(-2, z) + 3.4, ry: -0.6, walk: c.t, walkAmp: 0.5, mask: true });
    return { time: "night", ...mv(c, [SX + 26, 26, G + 30], [SX + 20, 22, G + 26], [SX, 0, G + 6], [SX - 4, 0, G + 8], 44) }; } },
  // All the way to — night drone over the town towards Willow House
  { at: [9, 9], fn: (w, c) => ({ time: "night", ...mv(c, [-100, 60, 60], [-140, 40, 30], [-175, 4, -22], [-175, 6, -22], 48) }) },
  // someone is waving — pull up and back from Willow House: every window lit, every snowman waving
  { at: [12, 8], fn: (w, c) => { willowRow(w, c.t); elders(w, c.t);
    return { time: "night", ...mv(c, [WX + 2, 6, WF + 16], [WX + 6, 20, WF + 46], [WX, 4, WF], [WX, 6, WF], 46) }; } },
  // they come every night — snowmen in all the gardens of the night town
  { at: [15, 7], fn: (w, c) => { willowRow(w, c.t);
    return { time: "night", ...mv(c, [WX + 40, 40, 60], [WX + 60, 46, 70], [WX + 10, 2, WF], [WX + 30, 2, WF], 48) }; } },
  // He just holds Grandpa's hand — crane up into the falling snow
  { at: [16, 4], fn: (w, c) => { willowRow(w, c.t); elders(w, c.t);
    w.gpa.pose({ x: WX + 22, z: WF + 12, ry: 0.4, hat: false, expr: "warm", aR: -0.35 }); w.leo.pose({ x: WX + 23.6, z: WF + 14.3, ry: Math.PI * 1.25, aL: -0.5, expr: "blink" });
    w.mia.pose({ x: WX + 19, z: WF + 18, ry: Math.PI * 0.85, expr: "warm" });
    return { time: "night", ...mv(c, [WX + 28, 4, WF + 22], [WX + 34, 30, WF + 44], [WX + 22.5, 3, WF + 13], [WX + 20, 4, WF + 10], 44) }; } },
  // Now we visit every Sunday. — bright day drone over the whole city
  { at: [17, 0], fn: (w, c) => ({ time: "day", ...mv(c, [80, 150, 260], [20, 120, 220], [T.x, 10, T.z], [-60, 6, 10], 52, false) }) },
  // snowman. — the toy train round the tree, kids waving
  { at: [17, 8], fn: (w, c) => { const a = (c.f / 30) * 0.16; return { time: "day", p: [T.x + Math.cos(a + 0.35) * (TRAIN_R + 15), 7, T.z + Math.sin(a + 0.35) * (TRAIN_R + 15)], l: [T.x + Math.cos(a) * (TRAIN_R + 1), 2.5, T.z + Math.sin(a) * (TRAIN_R + 1)], fov: 46 }; } },
  // and maybe steal a few? — skaters on the rink
  { at: [18, 6], fn: (w, c) => ({ time: "day", ...mv(c, [RINK.x - 20, 7, RINK.z + 18], [RINK.x - 12, 6, RINK.z + 20], [RINK.x, 1, RINK.z], [RINK.x + 4, 1, RINK.z], 46) }) },
  // Play Jingle Town — final orbit high round the tree, then the end card
  { at: [18, 11], fn: (w, c) => ({ time: "dusk", ...orbit(c, 95, 60, 2.2, 2.8, 20, 50) }) },
];

SHOTS.push(...WORLD);
const atT = (s: Shot) => (s.at[0] === 0 && s.at[1] === 0 ? -1 : wordAt(...s.at));
SHOTS.sort((a, b) => atT(a) - atT(b));
export type Seg = { i: number; a: number; b: number };
export const SEGS: Seg[] = SHOTS.map((s, i) => ({ i, a: Math.max(0, Math.round((i === 0 ? 0 : wordAt(...s.at)) * FPS) - 2), b: 0 }));
SEGS.forEach((s, i) => { s.b = i + 1 < SEGS.length ? SEGS[i + 1].a : TOTAL; });
export const segAt = (f: number) => SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];
export const poseAt = (w: World, f: number) => {
  const s = segAt(f); const T = (s.b - s.a) / FPS, t = (f - s.a) / FPS;
  w.reset();
  const o = SHOTS[s.i].fn(w, { t, T, u: t / T, f });
  return { ...o, shot: s.i, cut: SHOTS[s.i].cut, local: f - s.a };
};
export const LINES_DATA = LINES;
export const camTarget = new THREE.Vector3();
