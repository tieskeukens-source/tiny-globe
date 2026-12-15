// "The Last Card": shot list. Every shot starts on a word of the voice (lines.json). Hard cuts only; nothing appears or vanishes inside a shot.
import * as THREE from "three";
import LINES from "./lines.json";
import { World, HX, HF, Time } from "./world";
import { TREE } from "../snowthief/city";
import type { Person } from "../snowthief/kit";

export const FPS = 30;
export const END_CARD = 3.4;
export const TOTAL = Math.ceil((LINES.total + END_CARD) * FPS);
export type V3 = [number, number, number];
type Ctx = { t: number; T: number; u: number; f: number; s: number };
type Out = { time: Time; p: V3; l: V3; fov?: number; life?: boolean };
type Shot = { at: [number, string | number, number?, number?]; fn: (w: World, c: Ctx) => Out };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
/** time of the n-th occurrence of `word` in line li (or word index if a number) */
export const wf = (li: number, word: string | number, n = 0) => {
  const L = LINES.lines[li]; if (typeof word === "number") { const w = L.words[Math.min(word, L.words.length - 1)]; return w ? (w[0] as number) : L.start; }
  let k = 0; for (const w of L.words) if (norm(String(w[2])) === norm(word) && k++ === n) return w[0] as number;
  return L.start; // fallback: line start
};
const sm = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
const mix = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const mv = (c: Ctx, p0: V3, p1: V3, l0: V3, l1: V3, fov = 40, ease = true) => { const u = ease ? sm(c.u) : c.u; return { p: mix(p0, p1, u), l: mix(l0, l1, u), fov }; };
const N = "night" as Time;
/** head shake "no" starting at absolute time t0 */
const no = (c: Ctx, t0: number) => { const k = c.s - t0; return k > 0 && k < 0.9 ? Math.sin(k * 14) * 0.35 * (1 - k / 0.9) : 0; };
const finn = (w: World, p: Parameters<Person["pose"]>[0], card = false) => { w.finn.pose(p); w.heroCard.visible = card; };
const crowd = (w: World, t: number, cards = true, raise = 0.5) => {
  const ppl = [w.baker, ...w.millers, w.mayor, ...w.hood];
  ppl.forEach((p, i) => { const row = i % 2, col = Math.floor(i / 2); const x = HX - 8.5 + col * 2.7 + row * 1.35, z = 6.4 - row * 2.6 + Math.sin(i * 3.1) * 0.4;
    p.pose({ x, z, ry: Math.PI + (x - HX) * 0.035, expr: i % 3 === 0 ? "grin" : "warm", headX: -0.15, head: Math.sin(t * 0.6 + i) * 0.06, aR: cards ? -1.0 - raise * 0.5 : undefined, aL: -0.15 });
    w.hold(p, cards); });
};
/** POV insert: Finn is the camera; the card sits in his mittens at (x, 2.4, z), tilted up toward his eyes, facing -z (back toward the street side he stands on) */
const povAt = (w: World, x: number, z: number, ry: number) => { w.pov.visible = true; w.pov.position.set(x, 2.4, z); w.pov.rotation.set(-0.55, Math.PI + ry, 0, "YXZ"); w.root.updateMatrixWorld(true); return w.pov.position; };
const PO = (w: World, lit: number) => { w.decorate(lit > 0 ? 8 : 0); w.setLit(lit); };

const S: Shot[] = [
  // ---------- L0 Every Christmas Eve, — drone down onto the glowing street, Finn small on the pavement
  { at: [0, 0], fn: (w, c) => { const x = -48 + c.t * 1.3; finn(w, { x, z: -6.4, ry: Math.PI / 2, walk: c.t * 1.4, expr: "smile" });
    return { time: N, life: false, ...mv(c, [-80, 46, 58], [-58, 12, 20], [-40, 2, -12], [x + 2, 2, -8], 50) }; } },
  // I deliver every card in this town. — side track along the lit houses
  { at: [0, "deliver"], fn: (w, c) => { const x = -34 + c.t * 1.6; finn(w, { x, z: -6.2, ry: Math.PI / 2, walk: c.t * 1.5, expr: "smile" });
    return { time: N, ...mv(c, [x - 2, 3.8, 9], [x + 0.5, 3.8, 9], [x, 2.6, -9], [x + 1, 2.6, -9], 46, false) }; } },
  // Every single one… — card into the mailbox, medium-wide
  { at: [0, "every", 2], fn: (w, c) => { const mb = w.mailboxes[2]; finn(w, { x: mb.x, z: -5.3 - sm(c.t / 0.8) * 0.25, ry: Math.PI, aR: -1.5, aL: -0.2, expr: "smile", headX: 0.05 }, c.t < 0.75);
    return { time: N, ...mv(c, [mb.x + 9.5, 5.6, -0.8], [mb.x + 8.6, 5.3, -1.4], [mb.x - 0.5, 2.5, -6.6], [mb.x - 0.5, 2.5, -6.6], 44) }; } },
  // except one. — hero: under a lamp, one card left in his hand
  { at: [0, "except"], fn: (w, c) => { finn(w, { x: -38, z: -6.8, ry: 0.1, aR: -1.2, aL: -0.2, headX: 0.35, expr: "worry" }, true);
    return { time: N, ...mv(c, [-33.6, 3.6, 4.4], [-34.2, 3.5, 3.0], [-38, 2.5, -6.8], [-38, 2.5, -6.8], 40) }; } },
  // ---------- L1 It had no address. No name. Just a tiny snowflake… — over his shoulder onto the card
  { at: [1, 0], fn: (w, c) => { const q = povAt(w, -36.4, -6.3, 0.1);
    return { time: N, ...mv(c, [q.x - 0.1, q.y + 1.9, q.z - 2.3], [q.x - 0.05, q.y + 1.55, q.z - 1.8], [q.x, q.y - 0.1, q.z], [q.x, q.y - 0.1, q.z], 42) }; } },
  // ---------- L2 I asked the baker. "Not mine."
  { at: [2, 0], fn: (w, c) => { const bx = -140; finn(w, { x: bx + 1.6, z: -10.6, ry: Math.PI + 0.35, aR: -1.35, expr: "worry" }, true);
    w.baker.pose({ x: bx - 0.6, z: -12.8, ry: 0.55, expr: "sad", head: no(c, wf(2, "not")) });
    return { time: N, ...mv(c, [bx - 9, 4.6, -1.6], [bx - 8.2, 4.4, -2.3], [bx + 0.5, 3.2, -11.7], [bx + 0.5, 3.2, -11.7], 46) }; } },
  // I asked the mayor. "Not mine." — on the church steps
  { at: [2, "i", 1], fn: (w, c) => { const cx = -80; finn(w, { x: cx + 1.7, z: -8.4, ry: Math.PI + 0.55, aR: -1.35, expr: "worry" }, true);
    w.mayor.pose({ x: cx - 0.5, z: -10.3, ry: 0.5, expr: "sad", head: no(c, wf(2, "not", 1)) });
    return { time: N, ...mv(c, [cx - 8.6, 4.8, 0.6], [cx - 7.9, 4.6, 0.0], [cx + 0.6, 3.6, -9.3], [cx + 0.6, 3.6, -9.3], 46) }; } },
  // Nobody knew whose it was, so I kept it in my pocket. — wide, alone on the street, crane up
  { at: [2, "nobody"], fn: (w, c) => { const x = -66 + c.t * 1.3; finn(w, { x, z: -6.3, ry: Math.PI / 2, walk: c.t * 1.2, walkAmp: 0.5, aR: -0.1, expr: "sad", headX: 0.25 });
    return { time: N, ...mv(c, [x - 7, 3.5, 9], [x - 4, 9, 14], [x, 2.2, -7], [x + 2, 2.6, -9], 46) }; } },
  // ---------- L3 All night, it felt heavier than all the others. — slow side track, he walks slower
  { at: [3, 0], fn: (w, c) => { const x = -48 + c.t * 0.9; finn(w, { x, z: -6.5, ry: Math.PI / 2, walk: c.t * 0.85, walkAmp: 0.4, aR: -0.45, expr: "sad", headX: 0.4 }, true);
    return { time: N, ...mv(c, [x + 2.5, 3.8, 6.0], [x + 4.5, 3.8, 5.8], [x, 2.3, -6.6], [x + 0.8, 2.3, -6.6], 42, false) }; } },
  // Then I noticed the stamp: — insert, over the shoulder
  { at: [3, "then"], fn: (w, c) => { povAt(w, -40, -6.1, -0.05); const P = (x: number, y: number, z: number): V3 => { const v = w.pov.localToWorld(new THREE.Vector3(x, y, z)); return [v.x, v.y, v.z]; };
    return { time: N, ...mv(c, P(0.2, 0.05, 1.5), P(0.3, 0.12, 1.0), P(0.3, 0.16, 0), P(0.33, 0.17, 0), 34) }; } },
  // the old post office. The one my grandpa used to run. — wide reveal: the dark post office, Finn small in front
  { at: [3, "the", 2], fn: (w, c) => { finn(w, { x: HX - 4.2, z: -5.4, ry: Math.PI * 0.88, aR: -0.3, expr: "sad", headX: -0.2 }, true);
    return { time: N, ...mv(c, [HX - 8, 3.2, 9], [HX - 6.5, 3.6, 5], [HX - 1, 5.2, HF], [HX, 5.6, HF], 46) }; } },
  // ---------- L4 He taught me to carry every card like a promise. — memory: summer-warm morning, Grandpa hands him the satchel
  { at: [4, 0], fn: (w, c) => { PO(w, 0); w.openDoor(0.55); w.roomLight(0.8); w.finn.root.scale.setScalar(0.55);
    w.gpa.pose({ x: HX - 0.4, z: HF + 2.4, ry: 0.75, crouch: 0.35, aR: -1.25, aL: -1.1, expr: "warm", headX: 0.2 }); w.hold(w.gpa, true);
    finn(w, { x: HX + 1.5, z: HF + 3.8, ry: Math.PI + 0.85, expr: "grin", headX: -0.3, aR: -0.9 });
    return { time: "morning", ...mv(c, [HX + 9, 4.8, HF + 15], [HX + 7.8, 4.5, HF + 13.4], [HX + 0.6, 3.0, HF + 2.9], [HX + 0.6, 3.0, HF + 2.9], 46) }; } },
  // He's been gone for a year. — same frame, night, nobody on the step
  { at: [4, "hes"], fn: (w, c) => { PO(w, 0);
    return { time: N, ...mv(c, [HX + 9, 4.8, HF + 15], [HX + 8.4, 4.7, HF + 14.2], [HX + 0.6, 3.0, HF + 2.9], [HX + 0.6, 3.0, HF + 2.9], 46) }; } },
  // ---------- L5 So I walked there alone, through the snow. — wide from across the street
  { at: [5, 0], fn: (w, c) => { const x = -15 + c.t * 1.5; finn(w, { x, z: -6.4, ry: Math.PI / 2, walk: c.t * 1.4, expr: "sad", headX: 0.15 }, false);
    return { time: N, ...mv(c, [-3, 5.2, 12.5], [-2, 4.6, 10], [x + 1.5, 2.8, -7], [x + 2.5, 2.8, -8], 46) }; } },
  // And the door was already open. — behind Finn at the gate; the door creaks a little further, warm light inside
  { at: [5, "and"], fn: (w, c) => { w.openDoor(0.62 + sm(c.t / 2.5) * 0.12); w.roomLight(0.55); w.glow.position.set(HX, 2.6, HF - 1.5); w.glow.intensity = 22;
    finn(w, { x: HX - 2.2, z: -10.2, ry: Math.PI * 0.94, aR: -0.2, expr: "shock", headX: -0.05 });
    return { time: N, ...mv(c, [HX + 2.0, 4.0, 2.5], [HX + 1.7, 3.8, 1.2], [HX - 1.1, 2.8, HF], [HX - 1.1, 2.7, HF], 42) }; } },
  // ---------- L6 Inside, the card began to glow. — through the window: Finn at Grandpa's table
  { at: [6, 0], fn: (w, c) => { const g = sm((c.t - 0.5) / 1.6); w.tableCard.visible = true; w.setGlow(g); w.openDoor(0.74); w.roomLight(0.2);
    w.glow.position.set(HX + 4.1, 3.3, HF - 2.8); w.glow.intensity = 4 + 14 * g;
    finn(w, { x: HX + 4.3, z: HF - 4.7, ry: 0, crouch: 0.2, aL: -0.9, aR: -0.9, headX: 0.45, expr: g > 0.5 ? "shock" : "worry" });
    return { time: N, ...mv(c, [HX + 4.6, 3.6, HF + 9.0], [HX + 4.5, 3.5, HF + 7.4], [HX + 4.2, 3.0, HF - 3.6], [HX + 4.2, 3.0, HF - 3.6], 30) }; } },
  // On the back, in his handwriting: "My last delivery, little helper. — insert through the glass onto the card
  { at: [6, "on"], fn: (w, c) => { w.tableCard.visible = true; w.setGlow(1); w.openDoor(0.74); w.glow.position.set(HX + 4.1, 3.3, HF - 2.8); w.glow.intensity = 9;
    finn(w, { x: HX + 4.3, z: HF - 4.7, ry: 0, crouch: 0.2, aL: -0.9, aR: -0.9, headX: 0.45, expr: "teary" });
    return { time: N, ...mv(c, [HX + 4.1, 4.4, HF + 1.3], [HX + 4.08, 4.2, HF + 0.6], [HX + 4.05, 2.56, HF - 2.8], [HX + 4.05, 2.56, HF - 2.8], 21) }; } },
  // Deliver this one to yourself." — Finn through the window, tears turn into a smile
  { at: [6, "deliver"], fn: (w, c) => { w.tableCard.visible = true; w.setGlow(1); w.openDoor(0.74); w.glow.position.set(HX + 4.1, 3.3, HF - 2.8); w.glow.intensity = 9;
    finn(w, { x: HX + 4.3, z: HF - 4.7, ry: 0, crouch: 0.1, aL: -0.6, aR: -0.6, headX: c.u > 0.55 ? 0.05 : 0.35, expr: c.u > 0.55 ? "warm" : "teary" });
    return { time: N, ...mv(c, [HX + 4.5, 3.6, HF + 6.0], [HX + 4.4, 3.6, HF + 5.0], [HX + 4.3, 3.2, HF - 4.6], [HX + 4.3, 3.3, HF - 4.6], 28) }; } },
  // ---------- L7 Then the lights came on. — wide: the post office blazes; the town in silhouette in front of it
  { at: [7, 0], fn: (w, c) => { const on = sm((c.s - wf(7, "lights")) / 0.6); PO(w, on); w.openDoor(1); w.roomLight(0.3 + on);
    return { time: N, ...mv(c, [HX - 3, 2.6, 6], [HX - 2.4, 3.0, 9], [HX, 6, HF], [HX, 6.4, HF], 50) }; } },
  // The whole town stood there, — reverse from the doorstep, over Finn's shoulder: everyone holding a card
  { at: [7, "the", 1], fn: (w, c) => { PO(w, 1); w.openDoor(1); crowd(w, c.t, true, 1); finn(w, { x: HX + 0.6, z: HF + 5.0, ry: 0.05, expr: "shock", headX: -0.1 }, true);
    return { time: N, ...mv(c, [HX + 1.8, 6.2, HF + 0.9], [HX + 2.0, 6.5, HF + 0.7], [HX, 3.0, 4], [HX, 3.0, 4], 52) }; } },
  // each holding a card from him. — the neighbours, medium-wide, slow dolly along the row
  { at: [7, "each"], fn: (w, c) => { PO(w, 1); w.openDoor(1); crowd(w, c.t, true, 1);
    return { time: N, ...mv(c, [HX - 4.5, 6.4, -12.5], [HX + 2.5, 6.4, -12.5], [HX - 2, 3.0, 5], [HX + 2, 3.0, 5], 54) }; } },
  // He had written to everyone, — hero: Finn on the step, his own card against his chest
  { at: [7, "he"], fn: (w, c) => { PO(w, 1); w.openDoor(1); finn(w, { x: HX + 0.4, z: HF + 2.8, ry: 0, aR: -0.75, aRz: -0.35, expr: c.u > 0.4 ? "warm" : "teary" }, true);
    return { time: N, ...mv(c, [HX + 2.0, 3.6, HF + 14.0], [HX + 1.6, 3.5, HF + 12.8], [HX + 0.4, 2.5, HF + 2.8], [HX + 0.4, 2.5, HF + 2.8], 38) }; } },
  // and trusted me to bring them home. — all together; crane up into the snow
  { at: [7, "and"], fn: (w, c) => { PO(w, 1); w.openDoor(1); crowd(w, c.t, true, 0.6); finn(w, { x: HX + 0.6, z: -1.2, ry: Math.PI * 0.95, aR: -0.9, expr: "grin" }, true);
    return { time: N, ...mv(c, [HX + 1.5, 6.5, -13.5], [HX + 3, 26, -12.5], [HX, 3, 1], [HX, 1.5, 2], 50) }; } },
  // ---------- L8 This Christmas, tell someone you love them. Play Jingle Town on Roblox. — high orbit over the lit town
  { at: [8, 0], fn: (w, c) => { PO(w, 1); const a = 2.2 + c.u * 0.6; return { time: N, life: false, p: [TREE.x + Math.cos(a) * 95, 60, TREE.z + Math.sin(a) * 95], l: [TREE.x, 18, TREE.z], fov: 50 }; } },
];

const atT = (s: Shot) => (s.at[0] === 0 && s.at[1] === 0 ? 0 : wf(s.at[0], s.at[1], s.at[2] ?? 0) + (s.at[3] ?? 0));
S.sort((a, b) => atT(a) - atT(b));
export const SHOTS = S;
export type Seg = { i: number; a: number; b: number };
export const SEGS: Seg[] = SHOTS.map((s, i) => ({ i, a: i === 0 ? 0 : Math.max(0, Math.round(atT(s) * FPS) - 2), b: 0 }));
SEGS.forEach((s, i) => { s.b = i + 1 < SEGS.length ? SEGS[i + 1].a : TOTAL; });
export const segAt = (f: number) => SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];
export const poseAt = (w: World, f: number) => {
  const s = segAt(f); const T = (s.b - s.a) / FPS, t = (f - s.a) / FPS;
  w.reset();
  const o = SHOTS[s.i].fn(w, { t, T, u: t / T, f, s: f / FPS });
  return { ...o, shot: s.i, local: f - s.a };
};
export const LINES_DATA = LINES;
