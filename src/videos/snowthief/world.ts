// The Snowman Thief: one snowy town, posed per frame by the shot functions in story.ts.
import * as THREE from "three";
import { Person, Snowman, box, at, mat, pine, lamp, fence, sled, sign, SNOW, bulbM, lightMats, Look } from "./kit";
import { buildCity, mergeStatic, Life } from "./city";

export type Time = "day" | "dusk" | "night" | "morning";
const glassM = new THREE.MeshStandardMaterial({ color: "#a9c8ea", transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2, depthWrite: false });
export const interiorMats: THREE.MeshStandardMaterial[] = [];
const roomMats = new Map<string, THREE.MeshStandardMaterial>();

/** a house with real window openings: shell walls + a lit room behind them */
export type HouseOpt = { w: number; d: number; h: number; floors: number; cols: number[]; wall: string; roof: string; door: string; trim?: string; lights?: boolean; chimney?: boolean; doorX?: number; room?: string };
export const house = (o: HouseOpt) => {
  const g = new THREE.Group(); const { w, d, h } = o; const T = 0.5, wm = mat(o.wall), trim = mat(o.trim ?? "#f4efe6");
  const fz = d / 2;
  g.add(at(box(w, h, T, wm), 0, h / 2, -fz + T / 2));
  for (const sx of [-1, 1]) g.add(at(box(T, h, d, wm), sx * (w / 2 - T / 2), h / 2, 0));
  g.add(at(box(w, T, d, wm), 0, h - T / 2, 0));
  const rc = o.room ?? "#f1d6a6"; let rm = roomMats.get(rc);
  if (!rm) { rm = new THREE.MeshStandardMaterial({ color: rc, side: THREE.BackSide, roughness: 0.9, emissive: new THREE.Color("#ffb860"), emissiveIntensity: 0 }); interiorMats.push(rm); roomMats.set(rc, rm); }
  const room = new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, h - 1.2, d - 1.2), rm); room.position.set(0, h / 2, 0); room.receiveShadow = true; g.add(room);
  // front wall with holes
  const fh = h / o.floors, ww = 3.2, wh = 3.4;
  const holes: { x: number; y: number; w: number; h: number }[] = [];
  for (let f = 0; f < o.floors; f++) for (const x of o.cols) holes.push({ x, y: f * fh + fh * 0.55, w: ww, h: wh });
  const dx = o.doorX ?? 0; holes.push({ x: dx, y: 2.3, w: 2.6, h: 4.6 });
  // build the front as vertical strips between hole edges
  const xs = new Set<number>([-w / 2, w / 2]); for (const hl of holes) { xs.add(hl.x - hl.w / 2); xs.add(hl.x + hl.w / 2); }
  const X = [...xs].sort((a, b) => a - b);
  for (let i = 0; i < X.length - 1; i++) {
    const x0 = X[i], x1 = X[i + 1], cx = (x0 + x1) / 2, sw = x1 - x0; if (sw < 0.01) continue;
    const ys: [number, number][] = holes.filter((hl) => cx > hl.x - hl.w / 2 && cx < hl.x + hl.w / 2).map((hl) => [hl.y - hl.h / 2, hl.y + hl.h / 2] as [number, number]).sort((a, b) => a[0] - b[0]);
    let y = 0; const segs: [number, number][] = [];
    for (const [a, b] of ys) { if (a > y) segs.push([y, a]); y = b; } if (y < h) segs.push([y, h]);
    for (const [a, b] of segs) g.add(at(box(sw, b - a, T, wm), cx, (a + b) / 2, fz - T / 2));
  }
  for (const hl of holes.slice(0, -1)) {
    for (const [fw, fh2, ox, oy] of [[hl.w + 0.5, 0.35, 0, hl.h / 2 + 0.1], [hl.w + 0.5, 0.35, 0, -hl.h / 2 - 0.1], [0.35, hl.h, -hl.w / 2 - 0.1, 0], [0.35, hl.h, hl.w / 2 + 0.1, 0]] as const)
      g.add(at(box(fw, fh2, 0.5, trim), hl.x + ox, hl.y + oy, fz + 0.05));
    g.add(at(box(0.14, hl.h, 0.14, trim), hl.x, hl.y, fz - 0.1));
    g.add(at(box(hl.w, 0.14, 0.14, trim), hl.x, hl.y + 0.3, fz - 0.1));
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(hl.w, hl.h), glassM); gl.position.set(hl.x, hl.y, fz - 0.05); g.add(gl);
    g.add(at(box(hl.w + 0.8, 0.3, 0.9, SNOW), hl.x, hl.y - hl.h / 2 - 0.35, fz + 0.3));
  }
  const dr = box(2.5, 4.5, 0.3, mat(o.door)); dr.position.set(dx, 2.25, fz - 0.15); g.add(dr);
  g.add(at(box(3.2, 0.4, 0.5, trim), dx, 4.8, fz + 0.05));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat("#d9b24a", { metal: 0.7, rough: 0.3 })); knob.position.set(dx + 0.8, 2.2, fz + 0.05); g.add(knob);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.2, 8, 18), mat("#1f6b3a")); wreath.position.set(dx, 3.4, fz + 0.1); g.add(wreath);
  // roof
  const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.8, 0); sh.lineTo(w / 2 + 0.8, 0); sh.lineTo(0, Math.min(6, w * 0.32)); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: d + 1.4, bevelEnabled: false }); rg.translate(0, 0, -(d + 1.4) / 2);
  const roof = new THREE.Mesh(rg, mat(o.roof)); roof.position.y = h; roof.castShadow = roof.receiveShadow = true; g.add(roof);
  const rh = Math.min(6, w * 0.32), ang = Math.atan2(rh, w / 2 + 0.8), len = Math.hypot(rh, w / 2 + 0.8);
  for (const sx of [-1, 1]) { const s = box(len, 0.4, d + 1.6, SNOW); s.position.set(sx * (w / 4 + 0.4), h + rh / 2 + 0.2, 0); s.rotation.z = -sx * ang; g.add(s); }
  if (o.chimney !== false) { g.add(at(box(1.4, 4, 1.4, mat("#8c4a3a")), w * 0.25, h + 3.2, -1)); g.add(at(box(1.7, 0.4, 1.7, SNOW), w * 0.25, h + 5.3, -1)); }
  if (o.lights) { const cols = ["#ff3b3b", "#ffd23b", "#3bff6e", "#3bb6ff", "#ff7a3b"]; const n = Math.round(w * 1.4);
    for (let i = 0; i <= n; i++) { const t = i / n, x = -w / 2 - 0.5 + t * (w + 1);
      const m = bulbM(cols[i % 5]);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), m); b.position.set(x, h - 0.2 - Math.abs(Math.sin(t * Math.PI * 9)) * 0.35, fz + 0.75); g.add(b); } }
  return g;
};

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color("#6fa8e0") }, hor: { value: new THREE.Color("#e8f2fb") } },
  vertexShader: "varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: "uniform vec3 top; uniform vec3 hor; varying vec3 vp; void main(){ float k = pow(clamp(vp.y*1.6+0.05,0.0,1.0),0.7); gl_FragColor = vec4(mix(hor, top, k), 1.0); }",
});

export const OUR = { x: 0, gardenZ: -11, gate: [0, -5] as [number, number] };
export const WILLOW = { x: -175, front: -22, cols: [-15, -9, -3, 3, 9, 15] };

export class World {
  root = new THREE.Group(); scene?: THREE.Scene;
  sun = new THREE.DirectionalLight("#fff4e0", 2.4); hemi = new THREE.HemisphereLight("#cfe4ff", "#f2f4ff", 0.8);
  sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyMat); moon: THREE.Mesh;
  mia: Person; leo: Person; gpa: Person; kid: Person; elders: Person[] = [];
  leoMan: Snowman; townMan: Snowman; row: Snowman[] = []; carried: Snowman;
  sledG = sled(); hole: THREE.Mesh; prints = new THREE.Group(); half: Snowman;
  snow: THREE.Points; snowBase: Float32Array; pls: THREE.PointLight[] = []; willowSign: THREE.Mesh;
  bag: THREE.Mesh; life: Life;
  darkHouse?: THREE.Group; darkRoom?: THREE.MeshStandardMaterial;
  constructor(opt: { dark?: boolean } = {}) {
    const r = this.root;
    r.add(this.sky, this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.04;
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -45; sc.right = sc.top = 45; sc.near = 1; sc.far = 400;
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 16), new THREE.MeshBasicMaterial({ color: "#fff7dc", fog: false })); r.add(this.moon);
    // ground, road, pavements
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), mat("#e2eaf6", { rough: 0.95 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; r.add(gr);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(1400, 10), mat("#c7cfdc", { rough: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.y = 0.02; road.receiveShadow = true; r.add(road);
    for (let x = -400; x < 400; x += 9) { const d = box(4, 0.04, 0.35, mat("#e9edf3")); d.position.set(x, 0.04, 0); r.add(d); }
    for (const sz of [-1, 1]) { const pv = box(1400, 0.3, 3, mat("#dfe5ee")); pv.position.set(0, 0.15, sz * 6.5); pv.receiveShadow = true; r.add(pv); }
    // north side: our street
    const H: [number, Partial<HouseOpt>][] = [[0, { wall: "#e7c99a", roof: "#8e2f2f", door: "#2f6b44" }], [-26, { wall: "#9cc3de", roof: "#3c4d6e", door: "#b33a3a" }], [26, { wall: "#b9d7a8", roof: "#5b3b2e", door: "#7a4fa0" }], [52, { wall: "#f0b9b0", roof: "#47363a", door: "#2d5c8a" }], [-52, { wall: "#e9e1c8", roof: "#2f5a46", door: "#c8742c" }]];
    for (const [x, o] of H) {
      const dark = opt.dark && x === 0;
      const hs = house({ w: 14, d: 11, h: 10, floors: 2, cols: [-4, 4], lights: !dark, ...o, ...(dark ? { room: "#e9cf9e", wall: "#c9b9a2", roof: "#4a3a3a", door: "#4a3428" } : {}) } as HouseOpt); hs.position.set(x, 0, -21.5); r.add(hs);
      if (dark) { this.darkHouse = hs; this.darkRoom = roomMats.get("#e9cf9e"); const k = interiorMats.indexOf(this.darkRoom!); if (k >= 0) interiorMats.splice(k, 1); }
      if (x !== 0) { const fl = fence(10); fl.position.set(x - 7, 0, -8.2); r.add(fl); const fr = fence(10); fr.position.set(x + 7, 0, -8.2); r.add(fr); }
      const tr = pine(0.9 + ((x * 7) % 3) * 0.08); tr.position.set(x + 9.5, 0, -14); r.add(tr);
      if (x !== 0) { const s = new Snowman({ scale: 0.8, scarf: x > 0 ? "#e8453c" : "#3aa0e8", hat: x % 52 ? "top" : "beanie" }); s.pose({ x: x - 4, z: -12, ry: 0.3 }); r.add(s.root); }
    }
    // south side: houses facing the street
    for (const [x, wl, rf] of [] as [number, string, string][]) {
      const hs = house({ w: 13, d: 10, h: 10, floors: 2, cols: [-3.8, 3.8], wall: wl, roof: rf, door: "#3a3a46", lights: true }); hs.position.set(x, 0, 22); hs.rotation.y = Math.PI; r.add(hs);
    }
    // church
    const ch = new THREE.Group(); ch.position.set(-80, 0, -26); r.add(ch);
    ch.add(at(box(14, 12, 22, mat("#d9d2c4")), 0, 6, 0)); ch.add(at(box(6, 24, 6, mat("#cfc7b8")), 0, 12, 11));
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.3, 12, 4), mat("#4a5568")); spire.position.set(0, 30, 11); spire.rotation.y = Math.PI / 4; spire.castShadow = true; ch.add(spire);
    const cw = new THREE.MeshStandardMaterial({ color: "#5a3a7a", emissive: new THREE.Color("#ffb35c"), emissiveIntensity: 0 }); interiorMats.push(cw);
    ch.add(at(box(2.6, 5, 0.3, cw), 0, 15, 14.1)); ch.add(at(box(3, 5.5, 0.4, mat("#6b4428")), 0, 2.75, 14.05));
    for (const zz of [-6, 0, 6]) for (const sx of [-1, 1]) ch.add(at(box(0.3, 4, 2, cw), sx * 7.1, 7, zz));
    // shops
    for (const [x, aw, nm] of [[-108, "#d63a3a", "TOYS"], [-124, "#2f8a4f", "SWEETS"], [-140, "#2f5fa8", "BAKERY"]] as [number, string, string][]) {
      const sp = new THREE.Group(); sp.position.set(x, 0, -19); r.add(sp);
      sp.add(at(box(14, 10, 8, mat("#efe6d6")), 0, 5, -1));
      const sw = new THREE.MeshStandardMaterial({ color: "#3a2f22", emissive: new THREE.Color("#ffc977"), emissiveIntensity: 0 }); interiorMats.push(sw);
      sp.add(at(box(10, 4, 0.3, sw), -0.5, 2.8, 3.05));
      for (let i = 0; i < 7; i++) sp.add(at(box(2, 0.25, 2.2, mat(i % 2 ? "#ffffff" : aw)), -6 + i * 2, 5.6, 4.0));
      const sg = sign(nm, 8, 1.6, aw, "#ffffff"); sg.position.set(0, 7.6, 3.1); sp.add(sg);
      sp.add(at(box(14.4, 0.6, 8.4, SNOW), 0, 10.3, -1));
    }
    // Willow House: the care home
    const wh = house({ w: 44, d: 14, h: 14, floors: 2, cols: WILLOW.cols, wall: "#efe3cc", roof: "#3d4a5c", door: "#6a3f2a", room: "#f6dcae", lights: true, chimney: true });
    wh.position.set(WILLOW.x, 0, WILLOW.front - 7); r.add(wh);
    this.willowSign = sign("WILLOW HOUSE", 12, 2.4, "#2e4a3a", "#f6e7c1"); this.willowSign.position.set(WILLOW.x - 9, 3.2, -4.5); r.add(this.willowSign);
    for (const sx of [-1, 1]) r.add(at(box(0.4, 3.2, 0.4, mat("#3a2a1e")), WILLOW.x - 9 + sx * 5, 1.6, -4.5));
    const fw = fence(18); fw.position.set(WILLOW.x - 13, 0, -6); r.add(fw); const fw2 = fence(18); fw2.position.set(WILLOW.x + 13, 0, -6); r.add(fw2);
    // trees and lamps
    for (let x = -230; x <= 90; x += 16) { if (x > -200 && x < -135) continue; const l = lamp(); l.position.set(x, 0, -7.6); r.add(l); }
    for (const [x, z, s] of [[-62, -14, 1.2], [-200, -16, 1.3], [70, -14, 1.2], [-206, -36, 1.4], [-140, -36, 1.3]] as [number, number, number][]) { const t = pine(s); t.position.set(x, 0, z); r.add(t); }
    // cast
    const kidsLook = (l: Partial<Look>): Look => ({ skin: "#f2c9a0", shirt: "#2bb3a3", pants: "#2c3e78", ...l });
    this.mia = new Person(kidsLook({ hair: "short", hairC: "#3b2416", shirt: "#ff8a1f", pants: "#2c3e78", scarf: "#2f9de8", star: "#ffffff", scale: 0.86 })); // Max, the narrator
    this.leo = new Person(kidsLook({ skin: "#f2c9a0", hair: "short", hairC: "#6b4225", shirt: "#e8453c", pants: "#355fb0", hat: "beanie", hatC: "#2f9de8", scale: 0.66 }));
    this.gpa = new Person({ skin: "#e8bd96", shirt: "#7a5a3a", pants: "#3b3a40", coat: "#6b4a2e", hair: "grey", hat: "woolly", hatC: "#2f7a4f", scarf: "#b33a3a", glasses: true, beard: true });
    this.kid = new Person(kidsLook({ skin: "#8d5a3b", hair: "short", hairC: "#1c120c", shirt: "#ffb020", pants: "#2c3e50" }));
    this.bag = box(1.6, 1.8, 0.7, mat("#5a7be0"), 0.15); this.bag.position.set(0, 3.1, -0.85); this.mia.body.add(this.bag);
    const elderLooks: Look[] = [
      { skin: "#f0c8a8", shirt: "#b85c8a", pants: "#3a3a44", hair: "grey", glasses: true }, { skin: "#9a6a48", shirt: "#4a7ab0", pants: "#333", hair: "grey" },
      { skin: "#f2cfae", shirt: "#e8a33c", pants: "#333", hair: "bob", hairC: "#e4e2de", glasses: true }, { skin: "#e8bd96", shirt: "#5a8a5a", pants: "#333", hair: "bald", beard: true },
      { skin: "#c98f64", shirt: "#c84a4a", pants: "#333", hair: "bob", hairC: "#d8d6d2" }, { skin: "#f0c8a8", shirt: "#7a6ab0", pants: "#333", hair: "grey", glasses: true },
    ];
    for (const l of elderLooks) { const p = new Person(l); this.elders.push(p); r.add(p.root); }
    r.add(this.mia.root, this.leo.root, this.gpa.root, this.kid.root);
    this.leoMan = new Snowman({ scale: 0.72, scarf: "#e8453c", hat: "beanie", nose: 1.6 }); r.add(this.leoMan.root);
    this.carried = new Snowman({ scale: 0.6, scarf: "#ffd34d", nose: 1.6 }); r.add(this.carried.root);
    this.townMan = new Snowman({ scale: 0.8, scarf: "#2f9de8", hat: "top" }); r.add(this.townMan.root);
    this.half = new Snowman({ scale: 0.72, nose: 1.6 }); r.add(this.half.root);
    const scarves = ["#e8453c", "#2f9de8", "#ffd34d", "#3ab36a", "#b05ae8", "#ff8a3c", "#e84a9a", "#3ad0c8"];
    for (let i = 0; i < 12; i++) { const s = new Snowman({ scale: 0.62 + (i % 3) * 0.04, scarf: scarves[i % 8], hat: i % 3 === 0 ? "beanie" : i % 4 === 1 ? "top" : null, nose: 1.6 }); this.row.push(s); r.add(s.root); }
    r.add(this.sledG);
    this.hole = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), mat("#9aa6b8", { rough: 1 })); this.hole.rotation.x = -Math.PI / 2; this.hole.position.set(OUR.x + 3.5, 0.03, OUR.gardenZ); r.add(this.hole);
    const pm = mat("#aeb9ca", { rough: 1 });
    for (let i = 0; i < 9; i++) { const sx = i % 2 ? 0.8 : -0.8; const fp = box(1.1, 0.06, 2.3, pm, 0.02); fp.castShadow = false; fp.position.set(OUR.x + 3.5 - i * 0.35 + sx, 0.04, OUR.gardenZ + 2 + i * 1.5); fp.rotation.y = 0.2; this.prints.add(fp); }
    r.add(this.prints);
    // falling snow
    const N = 2500; this.snowBase = new Float32Array(N * 3);
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < N; i++) { this.snowBase[i * 3] = rnd(); this.snowBase[i * 3 + 1] = rnd(); this.snowBase[i * 3 + 2] = rnd(); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: "#ffffff", size: 0.16, transparent: true, opacity: 0.9, depthWrite: false })); this.snow.frustumCulled = false; r.add(this.snow);
    for (let i = 0; i < 4; i++) { const p = new THREE.PointLight("#ffbf70", 0, 26, 1.6); this.pls.push(p); r.add(p); }
    // everything that never moves is merged into a few big meshes, together with the city around it
    const dyn = new Set<THREE.Object3D>([...(this.darkHouse ? [this.darkHouse] : []), this.sky, this.hemi, this.sun, this.sun.target, this.moon, this.snow, this.sledG, this.hole, this.prints, ...this.pls,
      this.mia.root, this.leo.root, this.gpa.root, this.kid.root, ...this.elders.map((e) => e.root), this.leoMan.root, this.carried.root, this.townMan.root, this.half.root, ...this.row.map((s) => s.root)]);
    const stat = new THREE.Group();
    for (const o of [...r.children]) if (!dyn.has(o)) stat.add(o);
    buildCity(stat);
    r.add(mergeStatic(stat), stat);
    this.life = new Life(r);
  }
  reset() {
    for (const p of [this.mia, this.leo, this.gpa, this.kid, ...this.elders]) p.root.visible = false;
    for (const s of [this.leoMan, this.carried, this.townMan, this.half, ...this.row]) s.root.visible = false;
    this.sledG.visible = false; this.hole.visible = false; this.prints.visible = false; this.bag.visible = false;
    for (const p of this.pls) p.intensity = 0;
  }
  setTime(t: Time, scene: THREE.Scene) {
    const P = {
      day: { top: "#1857d0", hor: "#8fcfff", sun: "#fff0d6", si: 2.9, hemi: 0.7, fog: "#a9d4ff", fn: 320, ff: 1500, win: 0.0, bulbs: 1.2, dir: [60, 85, 45], moon: false, exp: 1.0 },
      morning: { top: "#2266d8", hor: "#ffdcb8", sun: "#ffe6c4", si: 2.8, hemi: 0.7, fog: "#cfe0f6", fn: 300, ff: 1400, win: 0.3, bulbs: 1.0, dir: [-70, 50, 60], moon: false, exp: 1.0 },
      dusk: { top: "#33288a", hor: "#ff9a5a", sun: "#ffb07a", si: 2.2, hemi: 0.6, fog: "#d4907e", fn: 140, ff: 850, win: 1.8, bulbs: 2.8, dir: [-80, 25, 40], moon: false, exp: 1.0 },
      night: { top: "#150b40", hor: "#5b39a6", sun: "#aab6ff", si: 1.05, hemi: 0.6, fog: "#2a1d60", fn: 130, ff: 760, win: 2.6, bulbs: 3.4, dir: [-50, 70, 30], moon: true, exp: 1.0 },
    }[t];
    (skyMat.uniforms.top.value as THREE.Color).set(P.top); (skyMat.uniforms.hor.value as THREE.Color).set(P.hor);
    this.sun.color.set(P.sun); this.sun.intensity = P.si; this.hemi.intensity = P.hemi;
    this.hemi.color.set(t === "night" ? "#7a6ae0" : "#9fcbff"); this.hemi.groundColor.set(t === "night" ? "#4a3a8a" : "#ffffff");
    scene.fog = new THREE.Fog(P.fog, P.fn, P.ff); scene.background = null;
    for (const m of interiorMats) m.emissiveIntensity = P.win;
    for (const m of lightMats) m.emissiveIntensity = P.bulbs;
    this.moon.visible = P.moon; this.sunDir = P.dir as [number, number, number];
    this.snow.visible = t === "night" || t === "dusk";
  }
  sunDir: [number, number, number] = [60, 80, 50];
  frame(focus: THREE.Vector3, cam: THREE.PerspectiveCamera, f: number, life = true) {
    const [dx, dy, dz] = this.sunDir; const k = 1 / Math.hypot(dx, dy, dz);
    // shadow box sized to what the camera sees: tight for close-ups (crisp), wide for drone shots
    const dist = cam.position.distanceTo(focus), SB = Math.max(22, Math.min(260, dist * 1.1)); const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -SB; sc.right = sc.top = SB; sc.far = 600; sc.updateProjectionMatrix();
    this.sun.position.set(focus.x + dx * k * 300, focus.y + dy * k * 300, focus.z + dz * k * 300); this.sun.target.position.copy(focus);
    this.life.frame(f / 30, life);
    this.sky.position.copy(cam.position);
    this.moon.position.set(cam.position.x - 260, cam.position.y + 230, cam.position.z - 420);
    // snow: a 60 m box around the camera, falling 1.2 m/s with drift
    const a = this.snow.geometry.getAttribute("position") as THREE.BufferAttribute; const arr = a.array as Float32Array; const t = f / 30;
    const S = 60, c = cam.position;
    for (let i = 0; i < arr.length / 3; i++) {
      const bx = this.snowBase[i * 3], by = this.snowBase[i * 3 + 1], bz = this.snowBase[i * 3 + 2];
      const wx = bx * S + Math.sin(t * 0.7 + i) * 0.6 + t * 0.4, wy = by * S - t * (1.0 + bz * 0.6), wz = bz * S;
      arr[i * 3] = c.x - S / 2 + (((wx - c.x) % S) + S) % S; arr[i * 3 + 1] = Math.max(0, c.y - 20) + (((wy) % S) + S) % S; arr[i * 3 + 2] = c.z - S / 2 + (((wz - c.z) % S) + S) % S;
    }
    a.needsUpdate = true;
  }
}
