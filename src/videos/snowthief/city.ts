// The big Christmas city around the story street: blocks of houses, market square with a giant tree,
// a toy train, ice rink, mountains, crowds, walking snowmen, chimney smoke and birds.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Person, Snowman, Look, box, at, mat, pine, lamp, SNOW, bulbM } from "./kit";
import { house } from "./world";

let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const WALLS = ["#f2c6a0", "#9cc3de", "#b9d7a8", "#f0b9b0", "#e9e1c8", "#d7b7e8", "#f2e0a0", "#a8d8d0", "#f4c49a", "#c9d6f0", "#ffd9e6", "#cfe8ff"];
const ROOFS = ["#8e2f2f", "#3c4d6e", "#5b3b2e", "#47363a", "#2f5a46", "#4a3560", "#7a3a2a", "#33504a", "#a0402f"];
export const bulb = bulbM;
const LC = ["#ff3b3b", "#ffd23b", "#3bff6e", "#3bb6ff", "#ff7a3b", "#ff5be0"];

export const TREE = new THREE.Vector3(0, 0, 76);
export const RINK = new THREE.Vector3(42, 0, 102);
export const TRAIN_R = 33;
export const chimneys: THREE.Vector3[] = [];

/** a string of coloured bulbs hanging between two points */
const garland = (g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, sag = 2, n = 18) => {
  for (let i = 0; i <= n; i++) { const t = i / n; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag;
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 4), bulb(LC[i % LC.length])); s.position.copy(p); g.add(s); }
};

export const buildCity = (root: THREE.Group) => {
  const g = new THREE.Group(); root.add(g);
  const addHouse = (x: number, z: number, ry: number, big = false) => {
    const fl = big ? 3 : 2; const w = big ? 16 : 12 + Math.round(rnd() * 4);
    const hs = house({ w, d: 10, h: fl * 5, floors: fl, cols: big ? [-5, 0, 5] : [-3.4, 3.4], wall: pick(WALLS), roof: pick(ROOFS), door: pick(["#2f6b44", "#b33a3a", "#2d5c8a", "#7a4fa0", "#c8742c"]), lights: rnd() > 0.25, chimney: true, doorX: big ? -5 : 0 });
    hs.position.set(x, 0, z); hs.rotation.y = ry; g.add(hs);
    const c = new THREE.Vector3(w * 0.25, fl * 5 + 5.6, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(new THREE.Vector3(x, 0, z)); chimneys.push(c);
    if (rnd() > 0.5) { const t = pine(0.8 + rnd() * 0.5); t.position.set(x + (rnd() > 0.5 ? 1 : -1) * (w / 2 + 3), 0, z + (ry ? -4 : 4)); g.add(t); }
  };
  // south row of the main street (leaves room for the market square)
  for (let x = -260; x <= 140; x += 22) if (x < -66 || x > 66) addHouse(x, 22, Math.PI);
  // street behind ours (north) both sides, and two more streets south of the square
  for (const [z, ry] of [[-48, Math.PI], [-80, 0], [-112, Math.PI], [150, 0], [182, Math.PI]] as [number, number][])
    for (let x = -280; x <= 160; x += 20 + Math.round(rnd() * 4)) if (!(z === -48 && x > -205 && x < -140)) addHouse(x + rnd() * 2, z, ry, rnd() > 0.82);
  // side streets of the square
  for (const x of [-78, 78]) for (let z = 40; z <= 120; z += 20) addHouse(x, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, rnd() > 0.6);
  // roads for those streets
  const road = (w: number, d: number, x: number, z: number) => { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat("#c7cfdc", { rough: 0.9 })); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.021, z); r.receiveShadow = true; g.add(r); };
  road(900, 10, 0, -64); road(900, 10, 0, -96); road(900, 10, 0, 166); for (const x of [-66, 66, -210, 120]) road(10, 380, x, 20);
  // market square: paving, giant tree, stalls, rink, train track
  const sq = new THREE.Mesh(new THREE.CircleGeometry(58, 48), mat("#e2d8cc", { rough: 0.9 })); sq.rotation.x = -Math.PI / 2; sq.position.set(TREE.x, 0.03, TREE.z); sq.receiveShadow = true; g.add(sq);
  const big = new THREE.Group(); big.position.copy(TREE); g.add(big);
  big.add(at(box(3, 6, 3, mat("#5a3b24")), 0, 3, 0));
  const gm = mat("#1d6e46", { rough: 0.85 });
  for (let i = 0; i < 7; i++) { const r = 15 - i * 2, y = 4 + i * 5.2; const c = new THREE.Mesh(new THREE.ConeGeometry(r, 8, 14), gm); c.position.y = y + 4; c.castShadow = c.receiveShadow = true; big.add(c);
    const sc = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, 3, 14), SNOW); sc.position.y = y + 7.2; big.add(sc);
    for (let k = 0; k < 14 - i; k++) { const a = (k / (14 - i)) * Math.PI * 2 + i; const o = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), bulb(LC[(k + i) % LC.length])); o.position.set(Math.cos(a) * r * 0.78, y + 2.2, Math.sin(a) * r * 0.78); big.add(o); } }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(2.8), bulb("#ffd23b")); star.position.y = 46; big.add(star);
  for (let i = 0; i < 16; i++) { // stalls around the tree
    const a = (i / 16) * Math.PI * 2, r = 22; const s = new THREE.Group(); s.position.set(TREE.x + Math.cos(a) * r, 0, TREE.z + Math.sin(a) * r); s.rotation.y = -a - Math.PI / 2; g.add(s);
    const c = pick(["#d63a3a", "#2f8a4f", "#2f5fa8", "#e8a020", "#b03ab0"]);
    s.add(at(box(6, 3, 4, mat("#8a5a34")), 0, 1.5, 0)); s.add(at(box(6, 0.3, 4.4, mat("#d9b98a")), 0, 3.1, 0.2));
    for (const sx of [-1, 1]) s.add(at(box(0.3, 3, 0.3, mat("#6b4428")), sx * 2.8, 4.6, 1.9));
    const rf = box(7, 0.4, 5.2, mat(c)); rf.position.set(0, 6.3, 0.4); rf.rotation.x = 0.25; s.add(rf); s.add(at(box(7.1, 0.25, 5.3, SNOW), 0, 6.65, 0.3));
    for (let k = 0; k < 5; k++) s.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), mat(pick(["#ffcf4a", "#ff6a6a", "#7cd67c", "#fff1d0"]))), -2 + k, 3.6, 1.2));
    garland(s, new THREE.Vector3(-3.4, 6, 2.9), new THREE.Vector3(3.4, 6, 2.9), 0.6, 10);
  }
  // garlands from the tree top to the stalls
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; garland(g, new THREE.Vector3(TREE.x, 34, TREE.z), new THREE.Vector3(TREE.x + Math.cos(a) * 46, 8, TREE.z + Math.sin(a) * 46), 4, 26); }
  // train track ring
  const track = new THREE.Mesh(new THREE.TorusGeometry(TRAIN_R, 0.35, 6, 96), mat("#5a5f6e", { metal: 0.6, rough: 0.4 })); track.rotation.x = Math.PI / 2; track.position.set(TREE.x, 0.25, TREE.z); g.add(track);
  const track2 = track.clone(); track2.scale.setScalar((TRAIN_R + 2) / TRAIN_R); g.add(track2);
  // ice rink
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(28, 18), new THREE.MeshStandardMaterial({ color: "#bfe9ff", roughness: 0.08, metalness: 0.1 })); ice.rotation.x = -Math.PI / 2; ice.position.set(RINK.x, 0.06, RINK.z); ice.receiveShadow = true; g.add(ice);
  for (const [w, d, x, z] of [[28.6, 0.6, 0, 9.3], [28.6, 0.6, 0, -9.3], [0.6, 18.6, 14.3, 0], [0.6, 18.6, -14.3, 0]] as [number, number, number, number][]) g.add(at(box(w, 1.1, d, mat("#ff4f5e")), RINK.x + x, 0.55, RINK.z + z));
  garland(g, new THREE.Vector3(RINK.x - 14, 7, RINK.z - 9), new THREE.Vector3(RINK.x + 14, 7, RINK.z + 9), 2, 22);
  for (const [x, z] of [[-14, -9], [14, 9], [-14, 9], [14, -9]]) g.add(at(box(0.4, 7, 0.4, mat("#3a3a46")), RINK.x + x, 3.5, RINK.z + z));
  // lamps on the south pavement + garlands across the main street
  for (let x = -230; x <= 130; x += 16) { if (x > -200 && x < -135) continue; const l = lamp(); l.position.set(x, 0, 7.6); g.add(l);
    garland(g, new THREE.Vector3(x, 9, -7.6), new THREE.Vector3(x, 9, 7.6), 1.6, 14); }
  // trees all over, and a forest edge
  for (let i = 0; i < 160; i++) { const a = rnd() * Math.PI * 2, r = 330 + rnd() * 120; const t = pine(1.4 + rnd() * 1.6); t.position.set(Math.cos(a) * r - 60, 0, Math.sin(a) * r + 20); g.add(t); }
  // mountains
  const mm = mat("#8fa6c8", { rough: 1 });
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + rnd() * 0.2, r = 620 + rnd() * 160, h = 140 + rnd() * 180;
    const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.9, h, 7), mm); m.position.set(Math.cos(a) * r - 60, h / 2 - 10, Math.sin(a) * r + 20); g.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(h * 0.9 * 0.42, h * 0.42, 7), SNOW); cap.position.set(m.position.x, h - 10 - h * 0.21, m.position.z); g.add(cap); }
  return g;
};

/** merge every static single-material mesh under g into one mesh per material (far fewer draw calls) */
export const mergeStatic = (g: THREE.Group) => {
  g.updateMatrixWorld(true);
  const groups = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; cast: boolean; recv: boolean }>();
  const kill: THREE.Mesh[] = [];
  g.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material)) return;
    const mt = m.material as THREE.Material;
    if ((mt as THREE.MeshBasicMaterial).map) return; // faces and signs stay
    let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((geo.attributes.position.count) * 2), 2));
    if (!geo.attributes.normal) geo.computeVertexNormals();
    geo.clearGroups(); geo.applyMatrix4(m.matrixWorld);
    const e = groups.get(mt) ?? { geos: [], cast: false, recv: false }; e.geos.push(geo); e.cast ||= m.castShadow; e.recv ||= m.receiveShadow; groups.set(mt, e); kill.push(m);
  });
  for (const m of kill) m.parent?.remove(m);
  const out = new THREE.Group();
  for (const [mt, e] of groups) { const mg = mergeGeometries(e.geos, false); if (!mg) continue; const me = new THREE.Mesh(mg, mt); me.castShadow = e.cast && !(mt as THREE.MeshStandardMaterial).transparent; me.receiveShadow = true; out.add(me); }
  return out;
};

// ---------------- life: crowds, walking snowmen, train, smoke, birds ----------------
type Walker = { p: Person | Snowman; path: (t: number) => [number, number, number]; snow?: boolean; speed: number };
export class Life {
  walkers: Walker[] = []; train = new THREE.Group(); cars: THREE.Group[] = []; smoke: THREE.Points; birds: THREE.Group[] = []; skaters: Person[] = [];
  smokeSeeds: number[] = [];
  constructor(root: THREE.Group) {
    const skins = ["#f2c9a0", "#e8bd96", "#c98f64", "#8d5a3b", "#f6d5b8", "#6b4429"];
    const cloth = ["#e8453c", "#2f9de8", "#ffb020", "#3ab36a", "#b05ae8", "#ff8a3c", "#e84a9a", "#3ad0c8", "#f2f2f2", "#2c3e78"];
    const look = (kid: boolean): Look => ({ skin: pick(skins), shirt: pick(cloth), pants: pick(["#2c3e78", "#3b3a40", "#5a4a3a", "#355fb0"]), hair: pick(["short", "bob", "pony", "short"]) as Look["hair"], hairC: pick(["#3b2416", "#1c120c", "#c98b3a", "#6b4225", "#e4c27a"]),
      hat: rnd() > 0.5 ? "beanie" : null, hatC: pick(cloth), scarf: rnd() > 0.4 ? pick(cloth) : undefined, scale: kid ? 0.62 + rnd() * 0.1 : 0.92 + rnd() * 0.1 });
    const lane = (z: number, dir: number, off: number) => (t: number): [number, number, number] => { const x = ((off + t * dir * 1.6) % 420 + 420) % 420 - 280; return [x, z, dir > 0 ? Math.PI / 2 : -Math.PI / 2]; };
    const ring = (r: number, dir: number, off: number, c = TREE) => (t: number): [number, number, number] => { const a = off + (t * dir * 1.5) / r; return [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, -a + (dir > 0 ? Math.PI : 0)]; };
    for (let i = 0; i < 26; i++) { const p = new Person(look(rnd() > 0.65)); root.add(p.root); this.walkers.push({ p, path: lane(rnd() > 0.5 ? -6.3 : 6.3, rnd() > 0.5 ? 1 : -1, rnd() * 420), speed: 0.9 + rnd() * 0.3 }); }
    for (let i = 0; i < 26; i++) { const p = new Person(look(rnd() > 0.6)); root.add(p.root); this.walkers.push({ p, path: ring(27 + rnd() * 3 + (i % 2) * 14, i % 2 ? 1 : -1, rnd() * 7), speed: 0.8 + rnd() * 0.3 }); }
    for (let i = 0; i < 10; i++) { const s = new Snowman({ scale: 0.55 + rnd() * 0.15, scarf: pick(cloth), hat: pick(["top", "beanie", null]) as "top" }); root.add(s.root);
      this.walkers.push({ p: s, snow: true, path: i < 5 ? lane(rnd() > 0.5 ? -5.6 : 5.6, rnd() > 0.5 ? 1 : -1, rnd() * 420) : ring(30 + rnd() * 10, i % 2 ? 1 : -1, rnd() * 7), speed: 0.7 }); }
    for (let i = 0; i < 8; i++) { const p = new Person(look(rnd() > 0.5)); root.add(p.root); this.skaters.push(p); }
    // static waving snowmen in the square and gardens
    for (let i = 0; i < 14; i++) { const s = new Snowman({ scale: 0.6 + rnd() * 0.3, scarf: pick(cloth), hat: pick(["top", "beanie", null]) as "top" }); const a = rnd() * Math.PI * 2, r = 42 + rnd() * 10;
      root.add(s.root); this.walkers.push({ p: s, snow: true, path: () => [TREE.x + Math.cos(a) * r, TREE.z + Math.sin(a) * r, -a - Math.PI / 2], speed: 0 }); }
    // toy train
    const eng = new THREE.Group(); eng.add(at(box(3, 2.4, 6, mat("#c8202c", { rough: 0.4 })), 0, 2, 0)); eng.add(at(box(3.2, 2.2, 2.6, mat("#1f2a4a")), 0, 4.2, -1.6));
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 2.2, 10), mat("#222")); st.position.set(0, 4.2, 2); eng.add(st);
    for (const z of [-2, 0, 2]) for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.4, 14), mat("#ffd23b")); w.rotation.z = Math.PI / 2; w.position.set(sx * 1.6, 0.8, z); eng.add(w); }
    eng.traverse((o) => { (o as THREE.Mesh).castShadow = true; }); this.train.add(eng); this.cars.push(eng);
    for (let i = 0; i < 3; i++) { const c = new THREE.Group(); c.add(at(box(3, 1.8, 5, mat(["#2f8a4f", "#2f5fa8", "#e8a020"][i])), 0, 1.7, 0)); c.add(at(box(3.2, 0.3, 5.2, mat("#fff3d0")), 0, 2.7, 0));
      for (const z of [-1.7, 1.7]) for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.4, 12), mat("#ffd23b")); w.rotation.z = Math.PI / 2; w.position.set(sx * 1.6, 0.7, z); c.add(w); }
      const kid = new Person(look(true)); kid.pose({ x: 0, z: 0, y: 1.0, aRz: 2.4, aR: 0, expr: "grin" }); kid.root.scale.multiplyScalar(0.9); c.add(kid.root); this.train.add(c); this.cars.push(c); }
    root.add(this.train);
    // chimney smoke: 6 puffs per chimney
    const n = chimneys.length * 6; const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const cx = cv.getContext("2d")!; const gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
    this.smoke = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3.2, map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.55, depthWrite: false, color: "#e8eef8" })); this.smoke.frustumCulled = false; root.add(this.smoke);
    for (let i = 0; i < n; i++) this.smokeSeeds.push(rnd());
    // birds
    for (let i = 0; i < 14; i++) { const b = new THREE.Group(); const wm = mat("#2a2a35"); for (const sx of [-1, 1]) { const w = box(1.6, 0.12, 0.6, wm); w.position.x = sx * 0.8; w.name = sx < 0 ? "L" : "R"; b.add(w); } b.add(box(0.5, 0.4, 1.0, wm)); root.add(b); this.birds.push(b); }
  }
  frame(t: number, show: boolean) {
    for (const w of this.walkers) {
      w.p.root.visible = show; if (!show) continue;
      const [x, z, ry] = w.path(t * w.speed);
      if (w.snow) (w.p as Snowman).pose({ x, z, ry, hop: w.speed ? Math.abs(Math.sin(t * 6 + x)) * 0.7 : 0, wave: w.speed ? 0 : t * 0.8 + x, armUp: w.speed ? 0.4 : 1.1, blink: (t + x) % 2.6 < 0.14 });
      else (w.p as Person).pose({ x, z, ry, walk: t * 1.4 * w.speed + x * 0.1, expr: (Math.floor(x) % 3) ? "smile" : "grin" });
    }
    this.skaters.forEach((p, i) => { p.root.visible = show; const a = t * 0.5 + i * 0.8; const rx = 9 - (i % 2) * 3, rz = 5 - (i % 2) * 2;
      p.pose({ x: RINK.x + Math.cos(a) * rx, z: RINK.z + Math.sin(a) * rz, y: 0.1, ry: -a, walk: t * 0.7 + i, walkAmp: 0.35, aLz: 0.9, aRz: 0.9, aL: 0, aR: 0, expr: "grin" }); });
    this.train.visible = show;
    this.cars.forEach((c, i) => { const a = t * 0.16 - i * 0.2; c.position.set(TREE.x + Math.cos(a) * (TRAIN_R + 1), 0, TREE.z + Math.sin(a) * (TRAIN_R + 1)); c.rotation.y = -a; });
    const arr = (this.smoke.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
    for (let i = 0; i < arr.length / 3; i++) { const c = chimneys[Math.floor(i / 6)]; const s = this.smokeSeeds[i]; const k = ((t * 0.25 + s + (i % 6) / 6) % 1);
      arr[i * 3] = c.x + k * 6 + Math.sin(k * 6 + s * 9) * 0.8; arr[i * 3 + 1] = c.y + k * 9; arr[i * 3 + 2] = c.z + k * 2; }
    this.smoke.geometry.getAttribute("position").needsUpdate = true; this.smoke.visible = show;
    this.birds.forEach((b, i) => { const a = t * 0.12 + i * 0.4; b.position.set(-40 + Math.cos(a) * (70 + (i % 4) * 8), 55 + (i % 3) * 5 + Math.sin(t + i) * 2, 30 + Math.sin(a) * 60); b.rotation.y = -a;
      const f = Math.sin(t * 10 + i) * 0.6; b.children[0].rotation.z = f; b.children[1].rotation.z = -f; b.visible = show; });
  }
}
