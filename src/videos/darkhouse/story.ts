// "The House With No Lights": shot list. Every shot starts on a word of the voice (lines.json), optionally offset in seconds.
import * as THREE from "three";
import LINES from "./lines.json";
import { World, Time, HX, HF, WIN } from "./world";
import { TREE } from "../snowthief/city";

export const FPS = 30;
export const END_CARD = 3.2;
export const TOTAL = Math.ceil((LINES.total + END_CARD) * FPS);
export type V3 = [number, number, number];
type Ctx = { t: number; T: number; u: number; f: number };
type Out = { time: Time; p: V3; l: V3; fov?: number; life?: boolean };
type Shot = { at: [number, number, number?]; fn: (w: World, c: Ctx) => Out };

export const wordAt = (li: number, wi: number) => { const L = LINES.lines[li]; const w = L.words[Math.min(wi, L.words.length - 1)]; return w ? (w[0] as number) : L.start; };
const sm = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
const mix = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const mv = (c: Ctx, p0: V3, p1: V3, l0: V3, l1: V3, fov = 40, ease = true) => { const u = ease ? sm(c.u) : c.u; return { p: mix(p0, p1, u), l: mix(l0, l1, u), fov }; };
const blink = (t: number, every = 2.4, off = 0.3) => ((t + off) % every) < 0.13;
const N = "night" as Time;
const WX = HX + WIN, WY = 2.75, WZ = HF; // the candle window
const MAN = { x: WX, z: HF - 5.4 }; // where he sits
const sitting = (w: World, expr: "sad" | "teary" | "worry" | "blink" = "sad", head = 0, headX = 0.15) =>
  w.oldMan.pose({ x: MAN.x, z: MAN.z, y: -0.35, ry: 0, crouch: 1, aL: -1.25, aR: -1.25, aLz: 0.15, aRz: 0.15, expr, head, headX });
const crowdFront = (w: World, t: number, expr: "smile" | "grin" | "warm" | "shock" = "smile", look = 0.3) => {
  const ppl = [w.baker, ...w.millers, w.mayor, ...w.hood];
  ppl.forEach((p, i) => { const row = i % 2, col = Math.floor(i / 2); const x = HX - 9 + col * 2.6 + row * 1.3, z = -4.5 - row * 2.6 + Math.sin(i * 3.1) * 0.5;
    p.pose({ x, z, ry: Math.PI + (x - HX) * 0.03, expr: i % 3 === 0 ? "grin" : expr, headX: -look, head: Math.sin(t * 0.6 + i) * 0.08 }); });
};
const door = (w: World, open: number) => { if (w.door) w.door.visible = open < 0.5; };

const S: Shot[] = [
  // ---------- L0 Every house in our town has Christmas lights.
  { at: [0, 0], fn: (w, c) => ({ time: N, life: false, ...mv(c, [-90, 70, 150], [-40, 42, 80], [TREE.x - 20, 6, 20], [0, 4, -16], 52, false) }) },
  // Every single one… — low glide along the glowing street
  { at: [0, 8], fn: (w, c) => ({ time: N, ...mv(c, [-60, 3.2, 2], [-28, 3.2, 2], [-30, 5, -18], [2, 5, -18], 44, false) }) },
  // except one. — hard push in on the one dark house
  { at: [0, 11], fn: (w, c) => { w.decorate(0); return { time: N, ...mv(c, [HX, 6, 24], [HX, 5.4, 6], [HX, 5.5, HF], [HX, 5.4, HF], 40) }; } },
  // ---------- L1 The house on Holly Street has been dark for years.
  { at: [1, 0], fn: (w, c) => ({ time: N, ...mv(c, [HX - 18, 3, 5], [HX - 12, 4, 3], [HX, 6, HF - 2], [HX, 6, HF - 2], 40) }) },
  // Kids run past it.
  { at: [1, 10], fn: (w, c) => { const x = -14 + c.t * 9; w.hood[4].pose({ x, z: -6.2, ry: Math.PI / 2, walk: c.t * 2.6, expr: "shock", head: -0.7 }); w.hood[5].pose({ x: x - 2.2, z: -5.4, ry: Math.PI / 2, walk: c.t * 2.7, expr: "worry", head: -0.6 });
    return { time: N, ...mv(c, [HX + 2, 2.4, 9], [HX + 6, 2.4, 9], [x - 2, 2.2, -6], [x + 1, 2.2, -6], 46, false) }; } },
  // Parents pull them away.
  { at: [1, 14], fn: (w, c) => { const x = 6 + c.t * 3.2; w.hood[2].pose({ x, z: -5.5, ry: Math.PI / 2, walk: c.t * 1.7, aR: -1.2, expr: "worry", head: -0.5 }); w.hood[4].pose({ x: x - 2.6, z: -5.2, ry: Math.PI / 2 + 0.6, walk: c.t * 1.9, aL: -1.2, expr: "sad", head: -1.0 });
    return { time: N, ...mv(c, [x - 14, 5, 7], [x - 10, 4.6, 6.5], [x - 1, 2.6, -5.5], [x + 1, 2.6, -5.5], 46, false) }; } },
  // They say a grumpy old man lives there — the black upstairs window, creeping zoom
  { at: [1, 18], fn: (w, c) => ({ time: N, ...mv(c, [HX - 4, 7.6, HF + 9], [HX - 4, 7.7, HF + 6], [HX - 4, 7.75, HF], [HX - 4, 7.75, HF], 36) }) },
  // and that he hates Christmas. — low angle, house against the moon
  { at: [1, 26], fn: (w, c) => ({ time: N, ...mv(c, [HX + 3, 0.8, -1], [HX + 2, 0.7, -3], [HX - 2, 12, HF - 10], [HX - 2, 13, HF - 10], 50) }) },
  // ---------- L2 I believed it too.
  { at: [2, 0], fn: (w, c) => { w.max.pose({ x: HX + 2, z: -4.8, ry: 0.15, expr: "worry", headX: 0.1 });
    return { time: N, ...mv(c, [HX + 2.6, 3.6, 0.8], [HX + 2.5, 3.55, 0.2], [HX + 2, 3.5, -4.8], [HX + 2, 3.5, -4.8], 34) }; } },
  // Until last Christmas Eve, when I walked past on my way home… — tracking along the lit street
  { at: [2, 4], fn: (w, c) => { const x = -34 + c.t * 3.0; w.max.pose({ x, z: -5.6, ry: Math.PI / 2, walk: c.t * 1.5, expr: "smile" });
    return { time: N, ...mv(c, [x + 1, 3.0, 5.5], [x + 3, 3.0, 5.5], [x, 2.6, -5.6], [x + 1, 2.6, -5.6], 44, false) }; } },
  // and I saw a tiny light flicker in the window.
  { at: [2, 16], fn: (w, c) => { w.setCandle(sm(c.t / 0.6) * (0.6 + (Math.sin(c.t * 9) > 0.6 ? 0.4 : 0)), c.t); sitting(w);
    w.max.pose({ x: HX + 5, z: -6, ry: Math.PI * (0.6 + sm(c.t / 0.8) * 0.4), expr: "shock" });
    return { time: N, ...mv(c, [HX + 9, 3.4, -0.5], [HX + 8, 3.4, -2.5], [WX, WY, WZ], [WX, WY, WZ], 40) }; } },
  // ---------- L3 So I sneaked closer
  { at: [3, 0], fn: (w, c) => { w.setCandle(0.8, c.t); sitting(w); const z = -7 - c.t * 1.6; w.max.pose({ x: WX + 2 - c.t * 0.3, z, ry: Math.PI, walk: c.t * 1.0, walkAmp: 0.4, crouch: 0.4, expr: "sly" });
    return { time: N, ...mv(c, [WX + 9, 2.6, z + 9], [WX + 8, 2.8, z + 7], [WX + 1, 2.2, z - 1], [WX, 2.4, z - 3], 44, false) }; } },
  // and looked inside. — over his shoulder at the window
  { at: [3, 5], fn: (w, c) => { w.setCandle(0.8, c.t); sitting(w); w.max.pose({ x: WX + 0.6, z: HF + 1.4, ry: Math.PI, expr: "sly", headX: 0.05 });
    return { time: N, ...mv(c, [WX + 3.4, 4.6, HF + 8.5], [WX + 2.6, 4.2, HF + 6.6], [WX, 2.8, HF - 4], [WX, 2.8, HF - 4], 40) }; } },
  // He wasn't scary at all. He was just sitting there, alone,
  { at: [3, 7], fn: (w, c) => { w.setCandle(0.85, c.t); sitting(w, "sad", 0, 0.2);
    return { time: N, ...mv(c, [WX - 0.4, 3.4, HF + 2.6], [WX - 0.2, 3.5, HF + 1.2], [MAN.x, 3.6, MAN.z], [MAN.x, 3.7, MAN.z], 36) }; } },
  // alone — through the glass, wider: one small man in a big dark room
  { at: [3, 17], fn: (w, c) => { w.setCandle(0.85, c.t); sitting(w, "sad", 0, 0.25);
    return { time: N, ...mv(c, [WX + 1.2, 3.0, HF + 5], [WX + 0.6, 3.0, HF + 4.2], [MAN.x, 2.6, MAN.z], [MAN.x, 2.6, MAN.z], 46) }; } },
  // with one little candle
  { at: [3, 18], fn: (w, c) => { w.setCandle(0.85, c.t); sitting(w);
    return { time: N, ...mv(c, [WX + 0.7, 3.6, HF - 1.4], [WX + 0.7, 3.5, HF - 2.0], [WX + 0.7, 3.2, HF - 3.0], [WX + 0.7, 3.2, HF - 3.0], 30) }; } },
  // and an old photo of a woman.
  { at: [3, 22], fn: (w, c) => { w.setCandle(0.85, c.t); sitting(w);
    return { time: N, ...mv(c, [WX - 0.4, 3.6, HF - 1.6], [WX - 0.5, 3.4, HF - 2.1], [WX - 0.6, 3.1, HF - 3.1], [WX - 0.6, 3.1, HF - 3.1], 28) }; } },
  // Next to him was a box of decorations, covered in dust.
  { at: [3, 29], fn: (w, c) => { w.setCandle(0.85, c.t); sitting(w, "sad", 0.5, 0.3);
    return { time: N, ...mv(c, [WX - 0.6, 3.6, HF - 0.9], [WX - 1.0, 3.2, HF - 1.0], [WX - 2.6, 1.0, HF - 3.1], [WX - 2.6, 1.0, HF - 3.1], 42) }; } },
  // ---------- L4 That was his wife. — close on him, inside, by candlelight
  { at: [4, 0], fn: (w, c) => { w.setCandle(0.9, c.t); sitting(w, "teary", 0.35, 0.3);
    return { time: N, ...mv(c, [WX - 0.3, 3.7, HF + 1.4], [WX - 0.2, 3.65, HF + 0.6], [MAN.x, 3.4, MAN.z], [MAN.x, 3.4, MAN.z], 30) }; } },
  // My mom told me later: — Max and Mum on their doorstep
  { at: [4, 4], fn: (w, c) => { w.hood[6].pose({ x: 26, z: -12.5, ry: Math.PI * 0.08, expr: "warm", crouch: 0.35, head: 0.2 }); 
    return { time: N, ...mv(c, [26.6, 4.4, -6.6], [26.5, 4.3, -7.4], [26, 3.8, -12.5], [26, 3.8, -12.5], 38) }; } },
  // she decorated that house every single year. — warm memory: the house glowing in daylight with her
  { at: [4, 9], fn: (w, c) => { w.decorate(8); w.setLit(0.55); w.baker.pose({ x: HX - 1.2, z: HF + 1.8, ry: Math.PI, aL: -2.6, aR: -2.6, expr: "grin" }); w.oldMan.pose({ x: HX + 3, z: HF + 4, ry: Math.PI * 0.9, expr: "grin", hat: false });
    return { time: "dusk", life: false, ...mv(c, [HX - 10, 4, 4], [HX - 6, 4.4, 2], [HX, 4, HF], [HX + 1, 4.2, HF], 42) }; } },
  // And after she passed away, — the lights go out, the snow covers it
  { at: [4, 16], fn: (w, c) => { const k = 1 - sm(c.u * 1.6); w.decorate(k > 0.02 ? 8 : 0); w.setLit(0.55 * k);
    return { time: N, ...mv(c, [HX, 7, 18], [HX, 8, 24], [HX, 5, HF], [HX, 5, HF], 42) }; } },
  // he never opened that box again.
  { at: [4, 21], fn: (w, c) => { w.setCandle(0.8, c.t);
    return { time: N, ...mv(c, [WX - 1.2, 3.4, HF - 0.9], [WX - 1.6, 3.0, HF - 1.1], [WX - 2.6, 1.0, HF - 3.1], [WX - 2.6, 1.0, HF - 3.1], 40) }; } },
  // ---------- L5 I couldn't stop thinking about it.
  { at: [5, 0], fn: (w, c) => { w.max.pose({ x: 20, z: -6, ry: -Math.PI * 0.62, expr: "worry", headX: 0.05 }); w.setCandle(0.7, c.t);
    return { time: N, ...mv(c, [23, 3.6, -1], [22.4, 3.5, -2.2], [20, 3.4, -6], [HX, 5, HF], 38) }; } },
  // So I ran through the snow
  { at: [5, 6], fn: (w, c) => { const x = 6 - c.t * 5.5; w.max.pose({ x, z: -5.4, ry: -Math.PI / 2, walk: c.t * 2.6, walkAmp: 0.9, expr: "grin" });
    return { time: N, ...mv(c, [x - 6, 1.6, 2.5], [x - 4, 1.8, 2.5], [x, 2.4, -5.4], [x - 1, 2.4, -5.4], 46, false) }; } },
  // and knocked on every door in town.
  { at: [5, 13], fn: (w, c) => { const k = Math.sin(c.t * 14) > 0; w.max.pose({ x: -26 + 0.2, z: -14.3, ry: Math.PI, aR: k ? -1.9 : -1.5, expr: "smile" });
    return { time: N, ...mv(c, [-19, 4.2, -7.5], [-19.6, 4.1, -8.2], [-26, 3.0, -15], [-26, 3.0, -15], 42) }; } },
  // Mrs. Baker.
  { at: [5, 19], fn: (w, c) => { w.baker.pose({ x: -52, z: -15.6, ry: 0, expr: c.t < 0.4 ? "shock" : "smile" }); return { time: N, ...mv(c, [-51.2, 4.6, -9.2], [-51.4, 4.6, -9.8], [-52, 4.4, -15.6], [-52, 4.4, -15.6], 36) }; } },
  // The Millers.
  { at: [5, 21], fn: (w, c) => { w.millers[0].pose({ x: 24.6, z: -15.4, ry: 0.15, expr: "smile" }); w.millers[1].pose({ x: 27.2, z: -15.2, ry: -0.15, expr: "grin" }); w.millers[2].pose({ x: 26, z: -13.6, ry: 0, expr: "grin", aRz: 2.4 + Math.sin(c.t * 8) * 0.3, aR: 0 });
    return { time: N, ...mv(c, [26, 3.6, -7.4], [26, 3.5, -8.2], [26, 3.2, -14.6], [26, 3.2, -14.6], 40) }; } },
  // Even the mayor.
  { at: [5, 23], fn: (w, c) => { w.mayor.pose({ x: 52, z: -15.4, ry: 0, expr: c.t < 0.5 ? "blink" : "warm", aRz: 0.2 });
    return { time: N, ...mv(c, [52.4, 2.2, -11.2], [52.3, 2.4, -11.8], [52, 4.6, -15.4], [52, 4.6, -15.4], 36) }; } },
  // I told them everything. — the circle under a street lamp
  { at: [5, 26], fn: (w, c) => { w.max.pose({ x: 30, z: -4, ry: 0, expr: "worry", aL: -0.6, aR: -0.6 + Math.sin(c.t * 6) * 0.3 });
    const ring = [w.baker, ...w.millers, w.mayor]; ring.forEach((p, i) => { const a = Math.PI * (0.15 + i * 0.18); p.pose({ x: 30 + Math.cos(a) * 4.5, z: -4 + Math.sin(a) * 4.5, ry: Math.atan2(30 - (30 + Math.cos(a) * 4.5), -4 - (-4 + Math.sin(a) * 4.5)), expr: i % 2 ? "worry" : "warm", headX: 0.15 }); });
    return { time: N, ...mv(c, [30, 7, -12], [30.5, 6, -11], [30, 2.6, -2], [30, 2.6, -2], 46) }; } },
  // ---------- L6 And at midnight, — the clock tower, moon
  { at: [6, 0], fn: (w, c) => ({ time: N, life: false, ...mv(c, [-60, 10, 18], [-62, 12, 16], [-80, 28, -15], [-80, 31, -15], 44) }) },
  // they all came. — the whole street walking towards the house, from behind the house
  { at: [6, 3], fn: (w, c) => { const ppl = [w.baker, ...w.millers, w.mayor, ...w.hood]; ppl.forEach((p, i) => { const x = HX - 30 + (i % 5) * 3 + c.t * 2.2, z = -2 - Math.floor(i / 5) * 2.4 + (i % 2) * 0.8;
      p.pose({ x, z, ry: Math.PI / 2, walk: c.t * 1.2 + i * 0.3, walkAmp: 0.5, expr: "smile" }); });
    w.ladders.forEach((l, i) => { l.visible = true; l.position.set(HX - 28 + i * 5 + c.t * 2.2, 4.2, -2.5 - i); l.rotation.set(0, 0, Math.PI / 2); });
    return { time: N, ...mv(c, [HX - 4, 7, -12], [HX - 3, 7.5, -12.5], [HX - 22, 2, -2], [HX - 18, 2, -2], 48) }; } },
  // With ladders,
  { at: [6, 6], fn: (w, c) => { w.ladders.forEach((l, i) => { l.visible = true; const lean = sm((c.t - i * 0.2) / 0.6); l.position.set(HX - 5 + i * 5, 0, HF + 2.6 - lean * 1.2); l.rotation.set(-0.2 * lean - (1 - lean) * 0.9, 0, 0); });
    w.millers[0].pose({ x: HX - 5, z: HF + 4.4, ry: Math.PI, aL: -2.2, aR: -2.2, expr: "grin" });
    return { time: N, ...mv(c, [HX + 4, 2.2, HF + 16], [HX + 3, 2.6, HF + 14], [HX - 1, 5, HF], [HX - 1, 5.6, HF], 48) }; } },
  // lights,
  { at: [6, 8], fn: (w, c) => { w.decorate(sm(c.t / 0.5) * 1.01); w.ladders[0].visible = true; w.ladders[0].position.set(HX - 5, 0, HF + 1.4); w.ladders[0].rotation.set(-0.2, 0, 0);
    w.mayor.pose({ x: HX - 5, y: 5.2, z: HF + 2.6, ry: Math.PI, aL: -2.8, aR: -2.8, expr: "grin" });
    return { time: N, ...mv(c, [HX - 12, 8.4, HF + 10], [HX - 11, 8.6, HF + 9], [HX - 4, 8.8, HF + 1], [HX - 3, 9, HF + 1], 42) }; } },
  // wreaths
  { at: [6, 9], fn: (w, c) => { w.decorate(3); w.baker.pose({ x: HX + 1.4, z: HF + 2.2, ry: Math.PI + 0.3, aL: -1.8, aR: -1.6, expr: "smile" });
    return { time: N, ...mv(c, [HX - 1.4, 3.6, HF + 5], [HX - 1.1, 3.6, HF + 4.2], [HX, 3.5, HF], [HX, 3.5, HF], 36) }; } },
  // and snowmen.
  { at: [6, 10], fn: (w, c) => { w.decorate(6, true); w.hood[4].pose({ x: -3.8, z: HF + 9.3, ry: Math.PI * 0.8, aL: -1.2, aR: -1.2, crouch: 0.3, expr: "grin" }); w.hood[5].pose({ x: 7.2, z: HF + 9.6, ry: Math.PI * 1.15, aL: -1.0, aR: -1.0, expr: "grin" });
    return { time: N, ...mv(c, [HX, 2.2, HF + 17], [HX, 2.6, HF + 15], [HX, 2.4, HF + 7], [HX, 2.4, HF + 7], 50) }; } },
  // Nobody said a word.
  { at: [6, 12], fn: (w, c) => { w.decorate(6); w.ladders.forEach((l, i) => { l.visible = true; l.position.set(HX - 5 + i * 5, 0, HF + 1.4); l.rotation.set(-0.2, 0, 0); });
    crowdFront(w, c.t, "smile", -0.3);
    return { time: N, ...mv(c, [HX + 16, 7, 6], [HX + 13, 7, 4], [HX, 4, HF + 4], [HX, 4, HF + 4], 46) }; } },
  // We worked in the cold for hours, — time-lapse orbit while it grows
  { at: [6, 16], fn: (w, c) => { w.decorate(2 + c.u * 6.1); w.ladders.forEach((l, i) => { l.visible = true; l.position.set(HX - 5 + i * 5, 0, HF + 1.4); l.rotation.set(-0.2, 0, 0); });
    w.mayor.pose({ x: HX - 5, y: 5.2, z: HF + 2.6, ry: Math.PI, aL: -2.8, aR: -2.8 + Math.sin(c.t * 9) * 0.3 }); w.millers[0].pose({ x: HX + 5, y: 4 + Math.sin(c.t * 3) * 1.5, z: HF + 2.6, ry: Math.PI, aL: -2.6, aR: -2.6 });
    w.baker.pose({ x: HX - 9, z: HF + 6, ry: Math.PI, aL: -1.8, aR: -1.8, walk: c.t * 1.2, walkAmp: 0.2 }); w.max.pose({ x: HX + 2, z: HF + 5, ry: Math.PI * 1.2, aL: -1.4, aR: -1.4, crouch: 0.3, expr: "grin" });
    const a = -0.6 + c.u * 1.2; return { time: N, p: [HX + Math.sin(a) * 22, 6 + c.u * 3, HF + Math.cos(a) * 22], l: [HX, 5, HF], fov: 46 }; } },
  // quietly, so he wouldn't wake up. — him asleep in the chair, the mayor's finger to his lips outside
  { at: [6, 23], fn: (w, c) => { w.decorate(8); w.setCandle(0.25, c.t); sitting(w, "blink", 0.3, 0.5);
    w.mayor.pose({ x: WX + 2.6, z: HF + 2.6, ry: Math.PI * 1.1, aR: -2.5, aRz: 0.3, expr: "sly" });
    return { time: N, ...mv(c, [WX - 1.5, 3.8, HF + 5], [WX - 1.2, 3.7, HF + 4.2], [WX, 3.0, HF - 2], [WX, 2.9, HF - 4], 40) }; } },
  // Then everyone stood outside, — wide, the dressed-up house, still dark
  { at: [6, 29], fn: (w, c) => { w.decorate(8); crowdFront(w, c.t, "smile", 0.25); w.max.pose({ x: HX + 2.5, z: -6.5, ry: Math.PI, expr: "smile" }); w.holdPlug(HX + 3.3, 2.0, -5.9);
    return { time: N, ...mv(c, [HX, 5, 16], [HX, 6, 22], [HX, 4.4, HF + 2], [HX, 4.8, HF + 2], 46) }; } },
  // and I held the plug.
  { at: [6, 34], fn: (w, c) => { w.decorate(8); w.max.pose({ x: HX + 2.5, z: -6.5, ry: Math.PI, aR: -1.4, aL: -1.0, expr: "sly" }); w.holdPlug(HX + 3.1, 2.3, -7.4 + c.u * 0.2);
    return { time: N, ...mv(c, [HX + 2.8, 3.4, -12.2], [HX + 2.7, 3.3, -11.4], [HX + 2.6, 2.9, -6.6], [HX + 2.6, 2.9, -6.6], 40) }; } },
  // (silence) — plug goes in, wide on the dark house… and everything blazes on
  { at: [7, 0, -1.55], fn: (w, c) => { w.decorate(8); crowdFront(w, c.t, c.t > 0.7 ? "grin" : "shock", 0.4); w.max.pose({ x: HX + 2.5, z: -6.5, ry: Math.PI, expr: c.t > 0.7 ? "grin" : "shock" });
    const on = sm((c.t - 0.55) / 0.12); w.setLit(on); return { time: N, ...mv(c, [HX - 2, 2.2, 10], [HX - 1.5, 2.6, 13], [HX, 6, HF], [HX, 6.5, HF], 50) }; } },
  // ---------- L7 His house was the brightest in the whole town. — rise up: the brightest house of all
  { at: [7, 0], fn: (w, c) => { w.decorate(8); w.setLit(1); crowdFront(w, c.t, "grin", 0.4);
    return { time: N, ...mv(c, [HX, 8, 18], [HX + 10, 46, 70], [HX, 5, HF], [HX, 0, HF - 10], 48) }; } },
  // Then the door opened.
  { at: [7, 9], fn: (w, c) => { w.decorate(8); w.setLit(1); door(w, c.t > 0.5 ? 1 : 0);
    return { time: N, ...mv(c, [HX + 2.2, 2.6, HF + 7], [HX + 1.6, 2.7, HF + 6], [HX, 2.6, HF], [HX, 2.6, HF], 38) }; } },
  // He stepped outside,
  { at: [7, 13], fn: (w, c) => { w.decorate(8); w.setLit(1); door(w, 1); const z = HF - 0.6 + sm(c.t / 1.2) * 2.6; w.oldMan.pose({ x: HX, z, ry: 0, walk: c.t < 1.2 ? c.t * 1.0 : undefined, walkAmp: 0.35, expr: "shock" });
    return { time: N, ...mv(c, [HX + 1.6, 3.6, HF + 9], [HX + 1.4, 3.8, HF + 7.5], [HX, 3.8, HF + 1], [HX, 4, HF + 1.6], 38) }; } },
  // looked up at the lights… — behind him, looking up at the roofline
  { at: [7, 16], fn: (w, c) => { w.decorate(8); w.setLit(1); door(w, 1); w.oldMan.pose({ x: HX, z: HF + 2, ry: Math.PI, expr: "shock", headX: -0.5 });
    return { time: N, ...mv(c, [HX + 0.8, 3.0, HF + 5.4], [HX + 0.6, 2.6, HF + 4.6], [HX, 9, HF], [HX, 11, HF], 52) }; } },
  // and then at all of us. — the crowd, from his eyes
  { at: [7, 21], fn: (w, c) => { w.decorate(8); w.setLit(1); crowdFront(w, c.t, "warm", 0); w.max.pose({ x: HX + 1.4, z: -7.4, ry: Math.PI, expr: "grin" });
    return { time: N, ...mv(c, [HX, 4.6, HF + 2.4], [HX + 0.4, 4.6, HF + 3.4], [HX, 3.6, -6], [HX, 3.6, -6], 50) }; } },
  // He didn't say a word. — close: teary, hand on his heart
  { at: [7, 27], fn: (w, c) => { w.decorate(8); w.setLit(1); door(w, 1); w.oldMan.pose({ x: HX, z: HF + 2, ry: 0, expr: "teary", aR: -1.3 * sm(c.t / 0.8), aRz: -0.55 * sm(c.t / 0.8) });
    return { time: N, ...mv(c, [HX + 0.5, 4.5, HF + 6.2], [HX + 0.4, 4.5, HF + 5.4], [HX, 4.6, HF + 2], [HX, 4.6, HF + 2], 32) }; } },
  // He didn't have to. — Max grins, then the old man smiles
  { at: [7, 32], fn: (w, c) => { w.decorate(8); w.setLit(1); door(w, 1); const b = c.u > 0.45;
    w.oldMan.pose({ x: HX, z: HF + 2, ry: 0, expr: "warm", aR: -1.3, aRz: -0.55 }); w.max.pose({ x: HX + 1.4, z: -7.4, ry: Math.PI, expr: "grin" });
    return b ? { time: N, ...mv(c, [HX + 0.5, 4.5, HF + 5.6], [HX + 0.4, 4.5, HF + 5.2], [HX, 4.6, HF + 2], [HX, 4.6, HF + 2], 32) } : { time: N, ...mv(c, [HX + 1.6, 3.0, -10.4], [HX + 1.5, 3.0, -10.0], [HX + 1.4, 3.0, -7.4], [HX + 1.4, 3.0, -7.4], 34) }; } },
  // ---------- L8 That year, for the first time, — high drone, the whole town alight
  { at: [8, 0], fn: (w, c) => { w.decorate(8); w.setLit(1); return { time: N, life: false, ...mv(c, [80, 90, 120], [40, 110, 160], [HX, 0, HF], [-20, 0, 20], 52, false) }; } },
  // there wasn't a single dark house in our town. — sweep along the street
  { at: [8, 6], fn: (w, c) => { w.decorate(8); w.setLit(1); crowdFront(w, c.t, "grin", 0.3); return { time: N, ...mv(c, [-40, 6, 10], [30, 6, 10], [-30, 4, -18], [40, 4, -18], 46, false) }; } },
  // Because nobody should be alone at Christmas. — together; crane up into the falling snow
  { at: [8, 15], fn: (w, c) => { w.decorate(8); w.setLit(1); door(w, 1); crowdFront(w, c.t, "grin", 0.1);
    w.oldMan.pose({ x: HX, z: -8.6, ry: Math.PI * 0.95, expr: "warm", aL: -0.5 }); w.max.pose({ x: HX + 1.6, z: -8.2, ry: Math.PI * 1.2, expr: "grin", aR: -0.5 });
    return { time: N, ...mv(c, [HX + 1, 3.6, -1.5], [HX + 6, 24, 26], [HX + 0.8, 3.4, -8.4], [HX, 4, HF], 44) }; } },
  // ---------- L9 promo
  { at: [9, 0], fn: (w, c) => { w.decorate(8); w.setLit(1); const a = 2.2 + c.u * 0.6; return { time: N, life: false, p: [TREE.x + Math.cos(a) * 95, 60, TREE.z + Math.sin(a) * 95], l: [TREE.x, 20, TREE.z], fov: 50 }; } },
];

const atT = (s: Shot) => (s.at[0] === 0 && s.at[1] === 0 ? 0 : wordAt(s.at[0], s.at[1]) + (s.at[2] ?? 0));
S.sort((a, b) => atT(a) - atT(b));
export const SHOTS = S;
export type Seg = { i: number; a: number; b: number };
export const SEGS: Seg[] = SHOTS.map((s, i) => ({ i, a: i === 0 ? 0 : Math.max(0, Math.round(atT(s) * FPS) - 2), b: 0 }));
SEGS.forEach((s, i) => { s.b = i + 1 < SEGS.length ? SEGS[i + 1].a : TOTAL; });
export const segAt = (f: number) => SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];
export const poseAt = (w: World, f: number) => {
  const s = segAt(f); const T = (s.b - s.a) / FPS, t = (f - s.a) / FPS;
  w.reset();
  const o = SHOTS[s.i].fn(w, { t, T, u: t / T, f });
  return { ...o, shot: s.i, local: f - s.a };
};
export const LINES_DATA = LINES;
