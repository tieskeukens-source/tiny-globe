// "The Last Card": the darkhouse town; the dark house at x=0 is Grandpa's old post office.
import * as THREE from "three";
import { World as DH, HX, HF, WIN } from "../darkhouse/world";
import { Person, box, at, mat, sign } from "../snowthief/kit";
export { HX, HF, WIN };
export type { Time } from "../snowthief/world";

const cardTex = (side: "front" | "back" | "crowd" | "plain", hue = "#c8102e") => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 352; const x = c.getContext("2d")!;
  if (side === "crowd") { x.fillStyle = hue; x.fillRect(0, 0, 512, 352); x.fillStyle = "#fff8e8"; x.fillRect(22, 22, 468, 308); x.fillStyle = hue;
    x.font = "bold 64px Georgia, serif"; x.textAlign = "center"; x.fillText("Merry", 256, 150); x.fillText("Christmas", 256, 230); }
  else { x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, 512, 352); x.strokeStyle = "#c9b48a"; x.lineWidth = 8; x.strokeRect(10, 10, 492, 332); }
  if (side === "front") {
    // no address lines, only a snowflake in the corner and the old post-office stamp
    x.strokeStyle = "#2f7fd8"; x.lineWidth = 7; x.lineCap = "round"; const cx = 92, cy = 262;
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 46, cy + Math.sin(a) * 46); x.stroke();
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26); x.lineTo(cx + Math.cos(a) * 26 + Math.cos(a + s * 0.8) * 16, cy + Math.sin(a) * 26 + Math.sin(a + s * 0.8) * 16); x.stroke(); } }
    x.fillStyle = "#c8102e"; x.fillRect(372, 30, 110, 130); x.fillStyle = "#fbf6ea"; x.fillRect(382, 40, 90, 110);
    x.fillStyle = "#c8102e"; x.beginPath(); x.moveTo(392, 96); x.lineTo(427, 62); x.lineTo(462, 96); x.fill(); x.fillRect(400, 96, 54, 40); x.fillStyle = "#fbf6ea"; x.fillRect(420, 112, 14, 24);
    x.fillStyle = "#c8102e"; x.font = "bold 18px Georgia, serif"; x.textAlign = "center"; x.fillText("OLD POST", 427, 146 + 32);
    x.strokeStyle = "rgba(60,60,80,0.55)"; x.lineWidth = 4; x.beginPath(); x.arc(360, 120, 52, 0, Math.PI * 2); x.stroke();
    for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(300, 104 + k * 16); x.bezierCurveTo(330, 94 + k * 16, 350, 114 + k * 16, 380, 104 + k * 16); x.stroke(); }
  }
  if (side === "back") {
    x.fillStyle = "#2a2a6a"; x.font = "italic 42px 'Patrick Hand', 'Comic Sans MS', cursive"; x.textAlign = "left";
    x.fillText("My last delivery,", 40, 90); x.fillText("little helper.", 40, 145); x.fillText("Deliver this one", 40, 215); x.fillText("to yourself.", 40, 270);
    x.font = "italic 36px 'Patrick Hand', cursive"; x.textAlign = "right"; x.fillText("— Grandpa", 480, 325);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const paper = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.7, emissive: new THREE.Color("#ffd27a"), emissiveMap: map, emissiveIntensity: 0 });
/** a card in the local frame of a hand: +y face = the side the holder reads, -y face = the side the camera sees from the front */
const card = (front: THREE.Material, back: THREE.Material, s = 1) => { const e = mat("#efe6d2"); const m = new THREE.Mesh(new THREE.BoxGeometry(1.1 * s, 0.05, 0.76 * s), [e, e, front, back, e, e]); m.castShadow = true; return m; };

export class World extends DH {
  finn: Person; satchel = new THREE.Group(); heroCard: THREE.Mesh; heroFront: THREE.MeshStandardMaterial; heroBack: THREE.MeshStandardMaterial; heroPlain: THREE.MeshStandardMaterial;
  tableCard: THREE.Mesh; pov = new THREE.Group(); held = new Map<Person, THREE.Object3D>(); po = new THREE.Group(); doorPivot = new THREE.Group(); glow: THREE.PointLight;
  mailboxes: { x: number; z: number }[] = [];
  constructor() {
    super();
    const r = this.root;
    // ---------- the post office: hide the stock door, knob and door-wreath; hang a real door on a hinge ----------
    this.darkHouse!.traverse((o) => { const p = o.position; if ((o as THREE.Mesh).isMesh && Math.abs(p.x) < 1.3 && p.z > 5.2 && p.y > 1.9 && p.y < 3.6) o.visible = false; });
    // the right ground-floor window: no mullions, so the boy behind it is not crossed out
    this.darkHouse!.traverse((o) => { const p = o.position; if ((o as THREE.Mesh).isMesh && Math.abs(p.x - WIN) < 0.01 && p.z > 5.2 && p.z < 5.5 && p.y > 2.5 && p.y < 3.2) o.visible = false; });
    this.doorPivot.position.set(HX - 1.25, 0, HF - 0.15); r.add(this.doorPivot);
    const dm = mat("#7a2a24"); const dp = box(2.5, 4.5, 0.3, dm); dp.position.set(1.25, 2.25, 0); this.doorPivot.add(dp);
    for (const y of [1.3, 3.2]) this.doorPivot.add(at(box(1.9, 1.3, 0.1, mat("#5e1f1a")), 1.25, y, 0.2));
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat("#d9b24a", { metal: 0.7, rough: 0.3 })); kn.position.set(2.05, 2.2, 0.22); this.doorPivot.add(kn);
    const slot = box(1.0, 0.18, 0.12, mat("#c9a24a", { metal: 0.7, rough: 0.35 })); slot.position.set(1.25, 2.85, 0.2); this.doorPivot.add(slot);
    this.door = undefined; // the darkhouse door() helper must not touch anything
    const ps = sign("POST OFFICE", 4.4, 0.95, "#b3122a", "#ffffff"); ps.position.set(HX, 5.55, HF + 0.45); this.po.add(ps);
    const pb = new THREE.Group(); pb.position.set(HX - 5.6, 0, -8.7); this.po.add(pb); // red pillar box at the gate
    pb.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.65, 2.6, 18), mat("#c8102e", { rough: 0.45 })), 0, 1.3, 0));
    pb.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat("#c8102e", { rough: 0.45 })), 0, 2.6, 0));
    pb.add(at(box(0.7, 0.1, 0.1, mat("#1a1a1a")), 0, 2.1, 0.6)); pb.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.25, 18), mat("#ffffff")), 0, 3.05, 0));
    r.add(this.po);
    this.glow = new THREE.PointLight("#ffbf6a", 0, 16, 1.5); r.add(this.glow);
    // ---------- mailboxes in front of the other houses ----------
    for (const hx of [-52, -26, 26, 52]) { const x = hx + 4.2, z = -7.3; this.mailboxes.push({ x, z }); const g = new THREE.Group(); g.position.set(x, 0, z); r.add(g);
      g.add(at(box(0.25, 2.2, 0.25, mat("#4a3a2a")), 0, 1.1, 0)); g.add(at(box(0.9, 0.8, 1.3, mat(hx % 52 ? "#2f5fa8" : "#2f8a4f"), 0.2), 0, 2.5, 0));
      g.add(at(box(0.6, 0.08, 0.05, mat("#111")), 0, 2.6, 0.66)); g.add(at(box(0.08, 0.6, 0.08, mat("#e8453c")), 0.5, 2.9, -0.3)); }
    // ---------- Finn: the narrator boy, red beanie, yellow scarf, leather satchel ----------
    this.finn = new Person({ skin: "#f2c9a0", shirt: "#2f8a4f", pants: "#2c3e78", hair: "short", hairC: "#7a4a22", hat: "beanie", hatC: "#d63a3a", scarf: "#ffd34d", scale: 0.7 });
    const leather = mat("#8a5a32", { rough: 0.75 });
    this.satchel.add(at(box(1.2, 1.0, 0.45, leather, 0.1), 0, 0, 0)); this.satchel.add(at(box(1.24, 0.5, 0.5, mat("#6e4424")), 0, 0.3, 0.02));
    for (let i = 0; i < 4; i++) this.satchel.add(at(box(0.9, 0.08, 0.6, mat(["#fbf6ea", "#ffe0e0", "#e0f0ff", "#fff4c8"][i])), (i - 1.5) * 0.12, 0.55, 0));
    this.satchel.position.set(1.25, 2.1, 0.2); this.finn.body.add(this.satchel);
    const strap = box(0.22, 3.0, 1.12, leather); strap.position.set(0.2, 3.3, 0); strap.rotation.z = 0.62; this.finn.body.add(strap);
    r.add(this.finn.root);
    this.heroFront = paper(cardTex("front")); this.heroBack = paper(cardTex("back")); this.heroPlain = paper(cardTex("plain"));
    this.heroCard = card(this.heroFront, this.heroPlain); this.heroCard.position.set(0, -2.5, 0.25); this.finn.armR.add(this.heroCard);
    // POV insert: the card in two mittened hands, seen through Finn's eyes (front faces +z)
    { const fp = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.76), this.heroFront); fp.position.z = 0.013; const bp = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.76), this.heroPlain); bp.rotation.y = Math.PI; bp.position.z = -0.013;
      this.pov.add(fp, bp); const sk = mat("#f2c9a0", { rough: 0.55 }), sl = mat("#2f8a4f");
      for (const sx of [-1, 1]) { const h = box(0.34, 0.3, 0.3, sk, 0.08); h.position.set(sx * 0.5, -0.3, 0.06); const a = box(0.4, 0.4, 1.4, sl, 0.06); a.position.set(sx * 0.58, -0.38, 0.8); this.pov.add(h, a); }
      this.pov.visible = false; r.add(this.pov); }
    // the card on the table behind the window: back (handwriting) up
    this.tableCard = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.66), [mat("#efe6d2"), mat("#efe6d2"), this.heroBack, this.heroFront, mat("#efe6d2"), mat("#efe6d2")]);
    this.tableCard.position.set(0.1, 2.55, 0.6); this.tableCard.rotation.y = 0.12; this.interior.add(this.tableCard);
    // photo on the table: Grandpa
    const cv = document.createElement("canvas"); cv.width = 128; cv.height = 160; const x = cv.getContext("2d")!;
    x.fillStyle = "#e9dcc0"; x.fillRect(0, 0, 128, 160); x.fillStyle = "#6b4a2e"; x.fillRect(26, 92, 76, 68); x.fillStyle = "#e8bd96"; x.fillRect(40, 34, 48, 50);
    x.fillStyle = "#2f7a4f"; x.fillRect(36, 18, 56, 20); x.fillStyle = "#d8d6d2"; x.fillRect(40, 66, 48, 20); x.strokeStyle = "#222"; x.lineWidth = 3; x.strokeRect(46, 48, 14, 10); x.strokeRect(68, 48, 14, 10);
    x.fillStyle = "#c8102e"; x.fillRect(20, 120, 30, 26);
    this.photo.position.set(-1.45, 3.1, 0.5); this.photo.rotation.set(-0.2, 0.5, 0);
    (this.photo.children[1] as THREE.Mesh).material = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv), roughness: 0.6 });
    // crowd cards, one per townsperson
    const hues = ["#c8102e", "#1f7a3e", "#2f5fa8", "#c9a24a", "#b05ae8"];
    [this.baker, ...this.millers, this.mayor, ...this.hood, this.gpa].forEach((p, i) => { const m = new THREE.MeshStandardMaterial({ map: cardTex("crowd", hues[i % 5]), roughness: 0.7 });
      const c = card(mat("#fbf6ea"), m, 1.1); c.position.set(0, -2.5, 0.25); c.visible = false; p.armR.add(c); this.held.set(p, c); });
  }
  reset() {
    super.reset();
    this.finn.root.visible = false; this.heroCard.visible = false; this.satchel.visible = true; this.finn.root.scale.setScalar(0.7);
    this.gpa.root.visible = false; for (const c of this.held.values()) c.visible = false;
    this.setGlow(0); this.doorPivot.rotation.y = 0; this.glow.intensity = 0; this.tableCard.visible = false;
    this.photo.visible = true; this.mia.root.visible = false; this.pov.visible = false;
  }
  hold(p: Person, on = true) { const c = this.held.get(p); if (c) c.visible = on; }
  /** 0..1: how far the post-office door has swung open (inward) */
  openDoor(k: number) { this.doorPivot.rotation.y = 1.45 * k; }
  /** the warm light from the open doorway / the glowing card */
  setGlow(k: number) { this.heroFront.emissiveIntensity = this.heroPlain.emissiveIntensity = 0.18; this.heroBack.emissiveIntensity = 0.12 + 0.22 * k; }
  roomLight(k: number) { if (this.darkRoom) this.darkRoom.emissiveIntensity = Math.max(this.darkRoom.emissiveIntensity, 1.4 * k); }
  /** world position of Finn's card (after posing) */
  cardPos(): THREE.Vector3 { this.root.updateMatrixWorld(true); return this.heroCard.getWorldPosition(new THREE.Vector3()); }
}
