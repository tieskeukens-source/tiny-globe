// "The House With No Lights": the Snowman Thief town, with Holly Street's house dark until the end.
import * as THREE from "three";
import { World as Base } from "../snowthief/world";
import { Person, Snowman, box, at, mat, pine, SNOW, Look } from "../snowthief/kit";

export { OUR } from "../snowthief/world";
export type { Time } from "../snowthief/world";

// the dark house sits at x=0, front wall at z=-16, ground-floor windows at x=±4, y=2.75; door at x=0
export const HX = 0, HF = -16, WIN = 4;

const LC = ["#ff3b3b", "#ffd23b", "#3bff6e", "#3bb6ff", "#ff7a3b", "#ff5be0"];
/** bulb materials of the dark house, separate from the town's so they stay off until the plug */
export const dhBulbs: THREE.MeshStandardMaterial[] = [];
const bc = new Map<string, THREE.MeshStandardMaterial>();
const dhBulb = (c: string) => { let m = bc.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.35), emissive: new THREE.Color(c), emissiveIntensity: 0, roughness: 0.4 }); dhBulbs.push(m); bc.set(c, m); } return m; };
const string = (g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, n: number, sag = 0.4, r = 0.2) => {
  for (let i = 0; i <= n; i++) { const t = i / n; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag;
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), dhBulb(LC[i % LC.length])); s.position.copy(p); g.add(s); }
};
const wreath = (r = 0.75) => { const g = new THREE.Group(); const w = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.34, 10, 22), mat("#1f7a3e", { rough: 0.8 })); g.add(w);
  const bow = box(r * 0.9, r * 0.45, 0.25, mat("#d4202c")); bow.position.y = -r; g.add(bow);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 6, 5), dhBulb(LC[i % 6])); b.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.25); g.add(b); }
  return g; };
const ladder = (h: number) => { const g = new THREE.Group(); const wm = mat("#b9853f", { rough: 0.8 });
  for (const sx of [-0.7, 0.7]) g.add(at(box(0.22, h, 0.22, wm), sx, h / 2, 0));
  for (let y = 0.8; y < h; y += 1) g.add(at(box(1.4, 0.16, 0.18, wm), 0, y, 0));
  return g; };

export class World extends Base {
  deco: THREE.Group[] = []; // pieces the neighbours put up, shown in order
  interior = new THREE.Group(); candle: THREE.PointLight; flame: THREE.Mesh; photo: THREE.Group; boxLid: THREE.Mesh;
  ladders: THREE.Group[] = []; plug = new THREE.Group(); cable: THREE.Mesh; lit = 0;
  oldMan: Person; max: Person; hood: Person[] = []; mayor: Person; baker: Person; millers: Person[] = [];
  yardMen: Snowman[] = []; porch: THREE.PointLight[] = []; door?: THREE.Object3D;
  constructor() {
    super({ dark: true });
    const r = this.root;
    this.darkHouse!.traverse((o) => { if ((o as THREE.Mesh).isMesh && Math.abs(o.position.y - 2.25) < 0.01 && Math.abs(o.position.x) < 0.01 && o.position.z > 4) this.door = o; });
    // ---------- the decorations (all hidden until the neighbours come) ----------
    const eave = new THREE.Group(); string(eave, new THREE.Vector3(HX - 7.6, 9.8, HF + 0.85), new THREE.Vector3(HX + 7.6, 9.8, HF + 0.85), 34, 0.5);
    // roof edges (gable seen from the street is the roof front; run bulbs up the two slopes of the front face)
    const roofs = new THREE.Group(); const rh = Math.min(6, 14 * 0.32);
    string(roofs, new THREE.Vector3(HX - 7.8, 10.2, HF + 0.9), new THREE.Vector3(HX, 10.2 + rh, HF + 0.9), 20, 0, 0.22);
    string(roofs, new THREE.Vector3(HX, 10.2 + rh, HF + 0.9), new THREE.Vector3(HX + 7.8, 10.2, HF + 0.9), 20, 0, 0.22);
    const wins = new THREE.Group();
    for (const x of [-WIN, WIN]) for (const y of [2.75, 7.75]) {
      const z = HF + 0.4, a = 2.0, b = 2.0;
      string(wins, new THREE.Vector3(x - a, y + b, z), new THREE.Vector3(x + a, y + b, z), 8, 0.15, 0.16);
      string(wins, new THREE.Vector3(x - a, y - b, z), new THREE.Vector3(x - a, y + b, z), 8, 0, 0.16);
      string(wins, new THREE.Vector3(x + a, y - b, z), new THREE.Vector3(x + a, y + b, z), 8, 0, 0.16);
    }
    const doorG = new THREE.Group(); string(doorG, new THREE.Vector3(HX - 1.7, 0.4, HF + 0.4), new THREE.Vector3(HX - 1.7, 5.2, HF + 0.4), 10, 0, 0.16);
    string(doorG, new THREE.Vector3(HX - 1.7, 5.2, HF + 0.4), new THREE.Vector3(HX + 1.7, 5.2, HF + 0.4), 7, 0.2, 0.16); string(doorG, new THREE.Vector3(HX + 1.7, 0.4, HF + 0.4), new THREE.Vector3(HX + 1.7, 5.2, HF + 0.4), 10, 0, 0.16);
    const wr = new THREE.Group(); { const w = wreath(0.8); w.position.set(HX, 3.5, HF + 0.45); wr.add(w); for (const x of [-WIN, WIN]) { const w2 = wreath(0.6); w2.position.set(x, 8.2, HF + 0.5); wr.add(w2); } }
    // a tree in the yard, wrapped in lights
    const yt = new THREE.Group(); { const t = pine(1.0); t.position.set(HX - 9.5, 0, HF + 4); yt.add(t);
      for (let i = 0; i < 40; i++) { const a = i * 0.9, y = 1.2 + i * 0.22, rr = 3.6 - i * 0.075; const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), dhBulb(LC[i % 6])); b.position.set(HX - 9.5 + Math.cos(a) * rr, y, HF + 4 + Math.sin(a) * rr); yt.add(b); }
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), dhBulb("#ffd23b")); st.position.set(HX - 9.5, 10.6, HF + 4); yt.add(st); }
    // fence garland along the front path
    const fence = new THREE.Group(); for (const sx of [-1, 1]) string(fence, new THREE.Vector3(HX + sx * 1.6, 1.2, HF + 1), new THREE.Vector3(HX + sx * 1.6, 1.2, -7.6), 16, 0.2, 0.18);
    const path = new THREE.Group(); for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) { const c = new THREE.Group(); c.position.set(HX + sx * 2.1, 0, HF + 2 + i * 1.4);
      c.add(at(box(0.25, 1.4, 0.25, mat("#ffffff")), 0, 0.7, 0)); c.add(at(box(0.27, 0.3, 0.27, mat("#d4202c")), 0, 1.0, 0)); c.add(at(box(0.27, 0.3, 0.27, mat("#d4202c")), 0, 0.45, 0)); path.add(c); }
    this.deco = [eave, wins, wr, roofs, doorG, yt, fence, path];
    for (const d of this.deco) { d.visible = false; r.add(d); }
    // snowmen in the yard
    const sc = ["#e8453c", "#2f9de8", "#ffd34d"];
    for (let i = 0; i < 3; i++) { const s = new Snowman({ scale: 0.6 + i * 0.05, scarf: sc[i], hat: i === 1 ? "top" : "beanie", nose: 1.6 }); this.yardMen.push(s); r.add(s.root); }
    for (const p of [[-4.6, HF + 7.5], [5.4, HF + 6.8]]) { const l = new THREE.PointLight("#ffb46a", 0, 30, 1.4); l.position.set(p[0], 4, p[1]); this.porch.push(l); r.add(l); }
    // ---------- the room behind the right ground-floor window ----------
    const I = this.interior; I.position.set(HX + WIN, 0, HF - 3.4); r.add(I);
    const wood = mat("#6b4428", { rough: 0.7 });
    I.add(at(box(3.6, 0.25, 2.2, wood), 0, 2.4, 0)); for (const [x, z] of [[-1.6, -0.9], [1.6, -0.9], [-1.6, 0.9], [1.6, 0.9]]) I.add(at(box(0.22, 2.4, 0.22, wood), x, 1.2, z));
    I.add(at(box(1.6, 0.25, 1.6, wood), 0, 1.5, -2.2)); I.add(at(box(1.6, 2.6, 0.25, wood), 0, 2.8, -3.0)); // chair
    const cm = mat("#f6efe0", { emissive: "#ffd9a0", ei: 0.5 }); I.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.7, 12), cm), 0.7, 2.88, 0.4));
    this.flame = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffe3a0" })); this.flame.scale.set(1, 1.8, 1); this.flame.position.set(0.7, 3.38, 0.4); I.add(this.flame);
    this.candle = new THREE.PointLight("#ffa64d", 0, 12, 1.6); this.candle.position.set(0.7, 3.7, 0.6); I.add(this.candle);
    this.photo = new THREE.Group(); { const fr = box(0.9, 1.15, 0.1, mat("#c9a24a", { metal: 0.6, rough: 0.35 })); this.photo.add(fr);
      const cv = document.createElement("canvas"); cv.width = 128; cv.height = 160; const x = cv.getContext("2d")!; x.fillStyle = "#e9dcc0"; x.fillRect(0, 0, 128, 160);
      x.fillStyle = "#cfa6a6"; x.fillRect(0, 100, 128, 60); x.fillStyle = "#f2c9a0"; x.fillRect(40, 30, 48, 46); x.fillStyle = "#d8d6d2"; x.fillRect(34, 20, 60, 22); x.fillRect(34, 20, 12, 50); x.fillRect(82, 20, 12, 50);
      x.fillStyle = "#3a2a20"; x.fillRect(52, 50, 6, 6); x.fillRect(70, 50, 6, 6); x.fillRect(56, 64, 16, 3); x.fillStyle = "#b85c8a"; x.fillRect(30, 80, 68, 80);
      const pt = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.95), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv), roughness: 0.6 })); pt.position.z = 0.06; this.photo.add(pt);
      this.photo.position.set(-0.6, 3.1, 0.3); this.photo.rotation.set(-0.2, 0.25, 0); I.add(this.photo); }
    // the dusty box of decorations on the floor next to him
    const bx = new THREE.Group(); bx.position.set(-2.6, 0, 0.3); I.add(bx);
    bx.add(at(box(1.8, 1.2, 1.3, mat("#a58a64", { rough: 1 })), 0, 0.6, 0)); this.boxLid = box(1.9, 0.2, 1.4, mat("#b9a07a", { rough: 1 })); this.boxLid.position.y = 1.28; bx.add(this.boxLid);
    const dust = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.4), new THREE.MeshStandardMaterial({ color: "#d9d4ca", transparent: true, opacity: 0.55, roughness: 1 })); dust.rotation.x = -Math.PI / 2; dust.position.y = 1.39; bx.add(dust);
    for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat(LC[i])); o.position.set(-0.5 + i * 0.5, 1.2, 0.62); bx.add(o); }
    // ---------- people ----------
    this.oldMan = new Person({ skin: "#e8bd96", shirt: "#6a5a48", pants: "#3b3a40", coat: "#4a4038", hair: "grey", glasses: true, beard: true }); r.add(this.oldMan.root);
    this.max = this.mia; // the narrator boy (orange shirt, blue scarf)
    this.max.root.scale.setScalar(0.8);
    const L = (l: Partial<Look>): Look => ({ skin: "#f2c9a0", shirt: "#c84a4a", pants: "#333", ...l });
    this.baker = new Person(L({ skin: "#f2cfae", shirt: "#ff9ec2", hair: "bob", hairC: "#c98b3a", scarf: "#ffffff" }));
    this.millers = [new Person(L({ skin: "#9a6a48", shirt: "#3ab36a", hair: "short", hairC: "#1c120c", coat: "#2f5a46", hat: "beanie", hatC: "#e8453c" })), new Person(L({ skin: "#9a6a48", shirt: "#ffd34d", hair: "pony", hairC: "#1c120c", scarf: "#e8453c" })), new Person(L({ skin: "#9a6a48", shirt: "#2f9de8", hair: "short", hairC: "#1c120c", scale: 0.62 }))];
    this.mayor = new Person(L({ skin: "#e8bd96", shirt: "#ffffff", coat: "#1d2a4a", hair: "short", hairC: "#6b6b6b", glasses: true }));
    { const hm = mat("#15151c", { rough: 0.5 }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 20), hm); b.position.y = 1.3; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 20), hm); t.position.y = 1.9;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.22, 20), mat("#c9a24a", { metal: 0.6 })); band.position.y = 1.5; this.mayor.head.add(b, t, band);
      const sash = box(0.5, 3.0, 1.18, mat("#c9a24a", { metal: 0.4 })); sash.position.set(0, 2.9, 0); sash.rotation.z = 0.6; this.mayor.body.add(sash); }
    const crowd: Partial<Look>[] = [{ shirt: "#e8453c", hair: "short", hairC: "#3b2416", hat: "beanie", hatC: "#2f9de8" }, { skin: "#c98f64", shirt: "#b05ae8", hair: "bob", hairC: "#1c120c", scarf: "#ffd34d" }, { shirt: "#ff8a3c", hair: "pony", hairC: "#e4c27a", hat: "beanie", hatC: "#3ab36a" },
      { skin: "#8d5a3b", shirt: "#3ad0c8", hair: "short", hairC: "#1c120c", coat: "#5a3a2a" }, { shirt: "#e84a9a", hair: "bob", hairC: "#6b4225", scarf: "#2f9de8", scale: 0.66 }, { skin: "#f6d5b8", shirt: "#2f9de8", hair: "short", hairC: "#c98b3a", hat: "beanie", hatC: "#e8453c", scale: 0.62 },
      { skin: "#e8bd96", shirt: "#7a6ab0", hair: "grey", glasses: true }, { skin: "#6b4429", shirt: "#ffd34d", hair: "short", hairC: "#1c120c", hat: "beanie", hatC: "#b05ae8" }];
    for (const c of crowd) this.hood.push(new Person(L(c)));
    for (const p of [this.baker, ...this.millers, this.mayor, ...this.hood]) r.add(p.root);
    for (let i = 0; i < 3; i++) { const l = ladder(9); this.ladders.push(l); r.add(l); }
    // the plug in Max's hand and the cable to the house
    this.plug.add(box(0.5, 0.35, 0.7, mat("#f2f2f2"))); for (const sx of [-0.12, 0.12]) this.plug.add(at(box(0.06, 0.06, 0.35, mat("#c9a24a", { metal: 0.8 })), sx, 0, -0.5)); r.add(this.plug);
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), mat("#1d6e46")); r.add(this.cable);
  }
  reset() {
    super.reset();
    for (const p of [this.oldMan, this.baker, ...this.millers, this.mayor, ...this.hood]) p.root.visible = false;
    for (const s of this.yardMen) s.root.visible = false;
    for (const d of this.deco) d.visible = false;
    for (const l of this.ladders) l.visible = false;
    if (this.door) this.door.visible = true;
    this.plug.visible = false; this.cable.visible = false; this.interior.visible = true; this.candle.intensity = 0; this.flame.visible = false;
    this.setLit(0);
  }
  /** k = how many decoration pieces are up (0..8, fractional ok); lit = brightness of everything once plugged in */
  decorate(k: number, snowmen = k > 5) { this.deco.forEach((d, i) => (d.visible = i < k)); this.yardMen.forEach((s, i) => s.pose({ x: [-5.6, 5.2, 7.6][i], z: HF + [7.5, 8.2, 6.4][i], ry: [0.25, -0.3, -0.5][i], visible: snowmen && k > 5 + i * 0.6 })); }
  setLit(k: number) { this.lit = k; for (const m of dhBulbs) m.emissiveIntensity = 4.2 * k; if (this.darkRoom) this.darkRoom.emissiveIntensity = 2.4 * k; for (const l of this.porch) l.intensity = 55 * k; }
  setCandle(on: number, t: number) { this.flame.visible = on > 0; this.candle.intensity = on * (14 + Math.sin(t * 23) * 1.5 + Math.sin(t * 37) * 1.0); this.flame.scale.y = 1.8 + Math.sin(t * 19) * 0.15; }
  holdPlug(x: number, y: number, z: number) { this.plug.visible = true; this.plug.position.set(x, y, z);
    const a = new THREE.Vector3(x, y, z), b = new THREE.Vector3(HX + 3, 0.2, HF + 0.6); const m = a.clone().add(b).multiplyScalar(0.5); const len = a.distanceTo(b);
    this.cable.visible = true; this.cable.position.copy(m); this.cable.scale.set(1, len, 1); this.cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
}
