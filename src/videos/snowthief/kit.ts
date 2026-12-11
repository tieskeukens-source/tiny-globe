// The Snowman Thief: blocky "brick avatar" kit. Own designs: R6-style box people, snowmen, houses, props.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const matCache = new Map<string, THREE.MeshStandardMaterial>();
export const mat = (c: string, o: { rough?: number; emissive?: string; ei?: number; metal?: number } = {}) => {
  const k = `${c}|${o.rough ?? 0.75}|${o.emissive ?? ""}|${o.ei ?? 0}|${o.metal ?? 0}`;
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: c, roughness: o.rough ?? 0.75, metalness: o.metal ?? 0 });
    if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
    matCache.set(k, m);
  }
  return m;
};
export const box = (w: number, h: number, d: number, m: THREE.Material, r = 0) => {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; return me;
};
export const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const SNOW = mat("#f4f8ff", { rough: 0.9 });

// ---------------- faces (drawn on a canvas, one texture per expression) ----------------
export type Expr = "smile" | "grin" | "sad" | "shock" | "worry" | "blink" | "sly" | "warm" | "teary";
const faceTex = new Map<string, THREE.CanvasTexture>();
const face = (e: Expr, glasses: boolean, beard: boolean) => {
  const key = `${e}${glasses}${beard}`;
  if (faceTex.has(key)) return faceTex.get(key)!;
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1b1612"; g.strokeStyle = "#1b1612"; g.lineCap = "round"; g.lineWidth = 10;
  const eye = (x: number) => {
    if (e === "blink" || e === "warm") { g.beginPath(); g.arc(x, 112, 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); return; }
    const h = e === "shock" ? 30 : 24, w = e === "shock" ? 15 : 12;
    g.beginPath(); g.ellipse(x, 110, w, h, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 4, 100, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = "#1b1612";
  };
  eye(92); eye(164);
  if (e === "sad" || e === "worry" || e === "teary") { g.lineWidth = 8; g.beginPath(); g.moveTo(68, 82); g.lineTo(108, 68); g.moveTo(188, 82); g.lineTo(148, 68); g.stroke(); }
  if (e === "sly") { g.lineWidth = 8; g.beginPath(); g.moveTo(70, 82); g.lineTo(110, 74); g.moveTo(186, 82); g.lineTo(146, 74); g.stroke(); }
  if (e === "teary") { g.fillStyle = "#7cc8ff"; g.beginPath(); g.ellipse(84, 146, 7, 11, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = "#1b1612"; }
  g.lineWidth = 10;
  g.beginPath();
  if (e === "smile" || e === "blink" || e === "warm") g.arc(128, 142, 40, Math.PI * 0.2, Math.PI * 0.8);
  else if (e === "grin") { g.moveTo(84, 160); g.quadraticCurveTo(128, 214, 172, 160); g.closePath(); g.fill(); }
  else if (e === "sad" || e === "teary") g.arc(128, 206, 34, Math.PI * 1.25, Math.PI * 1.75);
  else if (e === "shock") { g.ellipse(128, 182, 16, 22, 0, 0, Math.PI * 2); g.fill(); }
  else if (e === "worry") { g.moveTo(96, 186); g.quadraticCurveTo(112, 176, 128, 186); g.quadraticCurveTo(144, 196, 160, 186); }
  else if (e === "sly") g.arc(150, 150, 30, Math.PI * 0.15, Math.PI * 0.7);
  g.stroke();
  if (glasses) { g.lineWidth = 7; g.strokeStyle = "#3a3a40"; g.beginPath(); g.arc(92, 112, 30, 0, Math.PI * 2); g.moveTo(194, 112); g.arc(164, 112, 30, 0, Math.PI * 2); g.moveTo(122, 108); g.lineTo(134, 108); g.stroke(); }
  if (beard) { g.fillStyle = "#e9e6e0"; g.beginPath(); g.moveTo(40, 150); g.quadraticCurveTo(128, 290, 216, 150); g.quadraticCurveTo(170, 175, 128, 172); g.quadraticCurveTo(86, 175, 40, 150); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  faceTex.set(key, t); return t;
};

// ---------------- people ----------------
export type Look = {
  skin: string; shirt: string; pants: string; shoe?: string;
  hair?: "short" | "pony" | "bob" | "bald" | "grey"; hairC?: string; hat?: "beanie" | "woolly" | null; hatC?: string;
  coat?: string; scarf?: string; glasses?: boolean; beard?: boolean; scale?: number; star?: string;
};
export type Pose = {
  x: number; z: number; y?: number; ry?: number; walk?: number; walkAmp?: number;
  aL?: number; aR?: number; aLz?: number; aRz?: number; head?: number; headX?: number; expr?: Expr; hat?: boolean; crouch?: number; visible?: boolean; mask?: boolean;
};
export class Person {
  root = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group(); armL = new THREE.Group(); armR = new THREE.Group();
  legL = new THREE.Group(); legR = new THREE.Group(); hat?: THREE.Object3D; mask?: THREE.Object3D; faceMat: THREE.MeshBasicMaterial; look: Look;
  constructor(look: Look) {
    this.look = look;
    const sk = mat(look.skin, { rough: 0.55 }), sh = mat(look.shirt), pa = mat(look.pants), shoe = mat(look.shoe ?? "#2a2a2e");
    this.root.add(this.body);
    const torso = box(2, 2, 1, sh, 0.06); torso.position.y = 3; this.body.add(torso);
    if (look.star) { const s = box(0.7, 0.7, 0.05, mat(look.star, { emissive: look.star, ei: 0.25 })); s.position.set(0, 3.2, 0.52); s.rotation.z = Math.PI / 4; this.body.add(s); }
    if (look.coat) { const cm = mat(look.coat); const c1 = box(2.12, 3.3, 1.14, cm, 0.08); c1.position.y = 2.45; this.body.add(c1);
      for (let i = 0; i < 3; i++) { const b = box(0.16, 0.16, 0.05, mat("#c9a24a", { metal: 0.6, rough: 0.4 })); b.position.set(0.3, 3.4 - i * 0.7, 0.59); this.body.add(b); } }
    if (look.scarf) { const sc = box(2.1, 0.45, 1.15, mat(look.scarf), 0.15); sc.position.y = 3.95; this.body.add(sc); const tail = box(0.45, 1.1, 0.2, mat(look.scarf), 0.08); tail.position.set(-0.55, 3.35, 0.62); this.body.add(tail); }
    const limb = (g: THREE.Group, x: number, y: number, m: THREE.Material, hand?: THREE.Material) => {
      g.position.set(x, y, 0); const l = box(1, 2, 1, m, 0.06); l.position.y = -1; g.add(l);
      if (hand) { const h = box(0.98, 0.5, 0.98, hand, 0.08); h.position.y = -1.76; g.add(h); }
      this.body.add(g);
    };
    limb(this.armL, -1.5, 4, look.coat ? mat(look.coat) : sh, sk); limb(this.armR, 1.5, 4, look.coat ? mat(look.coat) : sh, sk);
    limb(this.legL, -0.5, 2, pa); limb(this.legR, 0.5, 2, pa);
    for (const lg of [this.legL, this.legR]) { const s = box(1.02, 0.4, 1.12, shoe, 0.06); s.position.set(0, -1.82, 0.06); lg.add(s); }
    // head
    this.head.position.y = 4.05; this.body.add(this.head);
    const hd = box(1.25, 1.2, 1.2, sk, 0.28); hd.position.y = 0.62; this.head.add(hd);
    this.faceMat = new THREE.MeshBasicMaterial({ map: face("smile", !!look.glasses, !!look.beard), transparent: true, depthWrite: false });
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), this.faceMat); fp.position.set(0, 0.6, 0.605); this.head.add(fp);
    const hc = mat(look.hairC ?? "#3b2416");
    if (look.hair === "short") { const h = box(1.32, 0.45, 1.28, hc, 0.18); h.position.y = 1.15; this.head.add(h); const b = box(1.32, 0.9, 0.35, hc, 0.12); b.position.set(0, 0.85, -0.5); this.head.add(b); }
    if (look.hair === "pony" || look.hair === "bob") {
      const h = box(1.36, 0.5, 1.32, hc, 0.2); h.position.y = 1.15; this.head.add(h);
      const b = box(1.36, 1.3, 0.4, hc, 0.15); b.position.set(0, 0.7, -0.5); this.head.add(b);
      for (const sx of [-1, 1]) { const s = box(0.22, 1.0, 1.2, hc, 0.08); s.position.set(sx * 0.66, 0.75, -0.02); this.head.add(s); }
      if (look.hair === "pony") { const p = box(0.55, 1.2, 0.55, hc, 0.25); p.position.set(0, 0.9, -0.85); p.rotation.x = -0.4; this.head.add(p);
        const bw = box(0.6, 0.25, 0.3, mat("#ff4f8b")); bw.position.set(0, 1.35, -0.72); this.head.add(bw); }
    }
    if (look.hair === "grey") { const h = box(1.3, 0.5, 1.0, mat("#d8d6d2"), 0.18); h.position.set(0, 0.85, -0.25); this.head.add(h); }
    if (look.hat) {
      const hg = new THREE.Group(); const cm = mat(look.hatC ?? "#d63a3a");
      const cap = box(1.4, look.hat === "woolly" ? 0.75 : 0.65, 1.36, cm, 0.25); cap.position.y = 1.25; hg.add(cap);
      const rim = box(1.46, 0.3, 1.42, mat(look.hat === "woolly" ? "#e8e2d4" : "#ffffff"), 0.12); rim.position.y = 0.98; hg.add(rim);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), mat("#ffffff")); pom.position.y = 1.75; pom.castShadow = true; hg.add(pom);
      this.head.add(hg); this.hat = hg;
    }
    if (look.scarf) { const mk = box(1.4, 0.62, 1.36, mat(look.scarf), 0.2); mk.position.y = 0.32; this.head.add(mk); mk.visible = false; this.mask = mk; }
    this.root.scale.setScalar(look.scale ?? 1);
  }
  pose(p: Pose) {
    this.root.visible = p.visible !== false;
    const w = p.walk ?? 0, amp = (p.walkAmp ?? (p.walk !== undefined ? 0.7 : 0));
    const s = Math.sin(w * Math.PI * 2);
    const bob = p.walk !== undefined ? Math.abs(Math.cos(w * Math.PI * 2)) * 0.12 * (amp / 0.7) : 0;
    const crouch = p.crouch ?? 0;
    this.root.position.set(p.x, (p.y ?? 0) + bob - crouch * 0.6, p.z);
    this.root.rotation.y = p.ry ?? 0;
    this.legL.rotation.x = s * amp + crouch * -1.1; this.legR.rotation.x = -s * amp + crouch * -1.1;
    this.body.rotation.x = crouch * 0.35;
    this.armL.rotation.x = p.aL ?? -s * amp * 0.9; this.armR.rotation.x = p.aR ?? s * amp * 0.9;
    this.armL.rotation.z = -(p.aLz ?? 0); this.armR.rotation.z = p.aRz ?? 0;
    this.head.rotation.y = p.head ?? 0; this.head.rotation.x = p.headX ?? 0;
    this.faceMat.map = face(p.expr ?? "smile", !!this.look.glasses, !!this.look.beard);
    if (this.hat) this.hat.visible = p.hat !== false;
    if (this.mask) this.mask.visible = !!p.mask;
  }
}

// ---------------- snowmen ----------------
export type SnowPose = { x: number; z: number; ry?: number; y?: number; blink?: boolean; wave?: number; armUp?: number; hop?: number; visible?: boolean; tilt?: number; happy?: boolean };
export class Snowman {
  root = new THREE.Group(); armL = new THREE.Group(); armR = new THREE.Group(); eyes: THREE.Mesh[] = []; mouth: THREE.Mesh; mouthO: THREE.Mesh;
  constructor(o: { scale?: number; scarf?: string; hat?: "top" | "beanie" | null; nose?: number } = {}) {
    const ball = (r: number, y: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), SNOW); m.position.y = y; m.castShadow = m.receiveShadow = true; this.root.add(m); return m; };
    ball(1.5, 1.35); ball(1.12, 3.4); ball(0.82, 4.95);
    const coal = mat("#16161a", { rough: 0.5 });
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), coal); e.position.set(sx * 0.28, 5.15, 0.72); this.root.add(e); this.eyes.push(e); }
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), coal); b.position.set(0, 3.85 - i * 0.42, 1.08 - Math.abs(i - 1) * 0.06); this.root.add(b); }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.9 * (o.nose ?? 1), 12), mat("#ff8a1f")); nose.rotation.x = Math.PI / 2; nose.position.set(0, 4.95, 0.8 + 0.45 * (o.nose ?? 1)); nose.castShadow = true; this.root.add(nose);
    this.mouth = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 16, Math.PI * 0.8), coal); this.mouth.position.set(0, 4.78, 0.72); this.mouth.rotation.z = Math.PI * 1.1; this.root.add(this.mouth);
    this.mouthO = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.04, 6, 12), coal); this.mouthO.position.set(0, 4.66, 0.76); this.root.add(this.mouthO);
    const stick = mat("#5b3a22");
    for (const [g, sx] of [[this.armL, -1], [this.armR, 1]] as const) {
      g.position.set(sx * 1.0, 3.6, 0); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.0, 6), stick); s.position.x = sx * 1.0; s.rotation.z = Math.PI / 2; g.add(s);
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 5), stick); tw.position.set(sx * 1.75, 0.22, 0); tw.rotation.z = sx * -0.6; g.add(tw); this.root.add(g);
    }
    if (o.scarf) { const sc = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.2, 10, 22), mat(o.scarf)); sc.rotation.x = Math.PI / 2; sc.position.y = 4.32; this.root.add(sc);
      const tl = box(0.38, 0.9, 0.14, mat(o.scarf), 0.06); tl.position.set(0.45, 3.85, 0.82); tl.rotation.z = 0.2; this.root.add(tl); }
    if (o.hat === "top") { const hm = mat("#1d1d24", { rough: 0.5 }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 22), hm); b.position.y = 5.62; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 1.0, 22), hm); t.position.y = 6.12; this.root.add(b, t);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.63, 0.63, 0.18, 22), mat("#c22")); band.position.y = 5.75; this.root.add(band); }
    if (o.hat === "beanie") { const hb = new THREE.Mesh(new THREE.SphereGeometry(0.78, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat("#2f7de1")); hb.position.y = 5.32; this.root.add(hb);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), SNOW); p.position.y = 6.15; this.root.add(p); }
    this.root.scale.setScalar(o.scale ?? 1);
  }
  pose(p: SnowPose) {
    this.root.visible = p.visible !== false;
    this.root.position.set(p.x, (p.y ?? 0) + Math.max(0, p.hop ?? 0), p.z); this.root.rotation.set(0, p.ry ?? 0, p.tilt ?? 0);
    for (const e of this.eyes) e.scale.y = p.blink ? 0.15 : 1;
    this.mouth.visible = !!p.happy || true; this.mouthO.visible = false;
    const w = p.wave ?? 0;
    this.armR.rotation.z = (p.armUp ?? 0.35) + Math.sin(w * Math.PI * 2) * (w ? 0.45 : 0);
    this.armL.rotation.z = -0.3;
  }
}

// ---------------- buildings and props ----------------
const prism = (w: number, h: number, d: number, m: THREE.Material) => {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
  const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; return me;
};
export const winMats: THREE.MeshStandardMaterial[] = [];
export const windowGlow = (c = "#ffcf7a") => { const m = new THREE.MeshStandardMaterial({ color: "#3a3f52", emissive: new THREE.Color(c), emissiveIntensity: 0, roughness: 0.3 }); winMats.push(m); return m; };
export const lightMats: THREE.MeshStandardMaterial[] = [];
const bulb = (c: string) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 2, roughness: 0.4 }); lightMats.push(m); return m; };

export type HouseOpt = { w?: number; d?: number; h?: number; wall: string; roof: string; door: string; trim?: string; lights?: boolean; upper?: boolean; chimney?: boolean };
export const house = (o: HouseOpt) => {
  const g = new THREE.Group(); const w = o.w ?? 14, d = o.d ?? 10, h = o.h ?? 9;
  const wall = box(w, h, d, mat(o.wall)); wall.position.y = h / 2; g.add(wall);
  const rf = prism(w + 1.4, 5, d + 1.2, mat(o.roof)); rf.position.y = h; g.add(rf);
  const sn = prism(w + 1.6, 1.0, d + 1.4, SNOW); sn.position.y = h + 4.15; sn.scale.set(0.24, 1, 1); g.add(sn);
  for (const sx of [-1, 1]) { const ss = box(Math.hypot(w / 2 + 0.7, 5) , 0.35, d + 1.3, SNOW); ss.position.set(sx * (w / 4 + 0.35), h + 2.6, 0); ss.rotation.z = -sx * Math.atan2(5, w / 2 + 0.7); g.add(ss); }
  if (o.chimney !== false) { const c = box(1.4, 4, 1.4, mat("#8c4a3a")); c.position.set(w * 0.28, h + 3.5, -1); g.add(c); const cs = box(1.6, 0.4, 1.6, SNOW); cs.position.set(w * 0.28, h + 5.6, -1); g.add(cs); }
  const trim = mat(o.trim ?? "#f4efe6");
  const dr = box(2.4, 4.2, 0.3, mat(o.door)); dr.position.set(0, 2.1, d / 2 + 0.1); g.add(dr);
  const df = box(3.0, 4.7, 0.2, trim); df.position.set(0, 2.35, d / 2 + 0.02); g.add(df);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat("#d9b24a", { metal: 0.7, rough: 0.3 })); knob.position.set(0.8, 2.1, d / 2 + 0.3); g.add(knob);
  const wins: THREE.Mesh[] = [];
  const win = (x: number, y: number) => {
    const fr = box(2.8, 2.8, 0.25, trim); fr.position.set(x, y, d / 2 + 0.05); g.add(fr);
    const gl = box(2.3, 2.3, 0.3, windowGlow()); gl.position.set(x, y, d / 2 + 0.08); gl.castShadow = false; g.add(gl); wins.push(gl);
    const bar = box(0.15, 2.3, 0.34, trim); bar.position.set(x, y, d / 2 + 0.1); g.add(bar); const bar2 = box(2.3, 0.15, 0.34, trim); bar2.position.set(x, y, d / 2 + 0.1); g.add(bar2);
    const sill = box(3.1, 0.3, 0.8, SNOW); sill.position.set(x, y - 1.55, d / 2 + 0.3); g.add(sill);
  };
  win(-w * 0.3, 2.8); win(w * 0.3, 2.8); if (o.upper !== false) { win(-w * 0.3, 6.8); win(w * 0.3, 6.8); }
  if (o.lights) { const cols = ["#ff3b3b", "#ffd23b", "#3bff6e", "#3bb6ff", "#ff7a3b"]; const n = Math.round(w * 1.4);
    for (let i = 0; i <= n; i++) { const t = i / n, x = -w / 2 - 0.5 + t * (w + 1); const y = h + 0.1 - Math.sin(t * Math.PI * 7) * 0.12;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bulb(cols[i % 5])); b.position.set(x, y - 0.25, d / 2 + 0.7); g.add(b); } }
  return { g, w, d, wins };
};
export const pine = (s = 1) => {
  const g = new THREE.Group(); const tr = box(0.8, 2, 0.8, mat("#5a3b24")); tr.position.y = 1; g.add(tr);
  const gm = mat("#1f6b45", { rough: 0.85 });
  for (let i = 0; i < 3; i++) { const r = 3.2 - i * 0.85, y = 2.2 + i * 2.1; const c = new THREE.Mesh(new THREE.ConeGeometry(r, 3.2, 8), gm); c.position.y = y + 1.4; c.castShadow = c.receiveShadow = true; g.add(c);
    const sc = new THREE.Mesh(new THREE.ConeGeometry(r * 0.62, 1.3, 8), SNOW); sc.position.y = y + 2.5; g.add(sc); }
  g.scale.setScalar(s); return g;
};
export const lamp = () => {
  const g = new THREE.Group(); const pm = mat("#2c2f3a", { metal: 0.5, rough: 0.5 });
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 9, 8), pm); p.position.y = 4.5; p.castShadow = true; g.add(p);
  const hd = box(1.0, 1.2, 1.0, pm); hd.position.y = 9.4; g.add(hd);
  const gl = box(0.75, 0.8, 0.75, bulb("#ffd99a")); gl.position.y = 9.3; g.add(gl);
  const cap = box(1.3, 0.25, 1.3, SNOW); cap.position.y = 10.1; g.add(cap); return g;
};
export const fence = (len: number) => {
  const g = new THREE.Group(); const m = mat("#f7f3ea"); const n = Math.round(len / 0.9);
  for (let i = 0; i <= n; i++) { const p = box(0.3, 2.2, 0.2, m); p.position.set(-len / 2 + (i * len) / n, 1.1, 0); g.add(p);
    const sc = box(0.34, 0.2, 0.3, SNOW); sc.position.set(-len / 2 + (i * len) / n, 2.25, 0); g.add(sc); }
  for (const y of [0.6, 1.6]) { const r = box(len, 0.22, 0.12, m); r.position.set(0, y, -0.12); g.add(r); }
  return g;
};
export const sled = () => {
  const g = new THREE.Group(); const wd = mat("#a8693a"), rn = mat("#c8202c", { rough: 0.4 });
  for (let i = 0; i < 4; i++) { const s = box(2.4, 0.18, 0.7, wd); s.position.set(0, 0.85, -1.4 + i * 0.9); g.add(s); }
  for (const sx of [-1, 1]) { const r = box(0.16, 0.2, 4.6, rn); r.position.set(sx * 1.0, 0.18, 0); g.add(r); const cu = box(0.16, 0.7, 0.2, rn); cu.position.set(sx * 1.0, 0.45, 2.3); cu.rotation.x = 0.5; g.add(cu);
    for (const zz of [-1.2, 0.2, 1.4]) { const l = box(0.14, 0.7, 0.14, rn); l.position.set(sx * 1.0, 0.5, zz); g.add(l); } }
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 6, 16, Math.PI), mat("#d9c9a0")); rope.position.set(0, 0.5, 2.6); rope.rotation.x = Math.PI / 2; g.add(rope);
  return g;
};
export const sign = (text: string, w: number, h: number, bg = "#2e4a3a", fg = "#f6e7c1") => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round((1024 * h) / w); const x = c.getContext("2d")!;
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = fg; x.lineWidth = 14; x.strokeRect(20, 20, c.width - 40, c.height - 40);
  x.fillStyle = fg; x.font = `bold ${Math.round(c.height * 0.5)}px Georgia, serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, c.width / 2, c.height / 2 + 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), [mat(bg), mat(bg), mat(bg), mat(bg), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), mat(bg)]);
  m.castShadow = true; return m;
};
export { SNOW };
const bulbCache = new Map<string, THREE.MeshStandardMaterial>();
export const bulbM = (c: string) => { let m = bulbCache.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 2 }); lightMats.push(m); bulbCache.set(c, m); } return m; };

