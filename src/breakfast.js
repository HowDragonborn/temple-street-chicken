import * as THREE from "three";
import { BoneBuilder, VOXEL_MAT } from "./voxelRig.js";
import { bandMember, NOBI, SANA, YUZUKI, PALE, MIZUKI, XIAOLI } from "./friends.js";
import { citizen } from "./cast.js";
import { glowTexture } from "./world.js";

// Breakfast at a 大牌檔: one folding table, six low stools sized to the block people, the side nearest the camera left open.
// Seats: a = angle round the table (0 = far side, minus = screen left), eat = which food is in the right hand.
const SEATS = [
  { id: MIZUKI, a: -98, eat: "tea", every: 5.2, off: 1.1 },
  { id: XIAOLI, a: -50, eat: "toast", every: 4.6, off: 3.0 },
  { id: SANA, a: -17, eat: "bun", every: 4.2, off: 0.4 },
  { id: NOBI, a: 17, eat: "stick", every: 4.8, off: 2.0 },
  { id: PALE, a: 50, eat: "tart", every: 5.0, off: 3.6 },
  { id: YUZUKI, a: 98, eat: "bun", every: 3.7, off: 3.1 },
];
export const SEAT_OF = Object.fromEntries(SEATS.map((s, i) => [s.id, i]));
for (const s of SEATS) { const a = (s.a * Math.PI) / 180; s.x = Math.sin(a) * 1.44; s.z = -Math.cos(a) * 1.12; s.yaw = Math.atan2(-s.x, -s.z); }
const TOP = 0.46, WX = 1.1, WZ = 0.8, HIP = 0.315; // hip height that puts the soles on the ground with the knees bent square

const kit = () => { const b = new BoneBuilder(); return { b, box: (c, x, y, z, w, h, d) => b.addUE(c, z * 100, -x * 100, y * 100, d * 100, w * 100, h * 100) }; };
const FOOD = {
  bun: (f) => { f("#D98F3E", 0, 0, 0, 0.12, 0.05, 0.12); f("#F0C15A", 0, 0.03, 0, 0.1, 0.03, 0.1); for (const i of [-1, 0, 1]) { f("#C98A30", i * 0.03, 0.046, 0, 0.006, 0.004, 0.1); f("#C98A30", 0, 0.046, i * 0.03, 0.1, 0.004, 0.006); } },
  toast: (f) => { f("#C98B45", 0, 0, 0, 0.12, 0.03, 0.12); f("#F3D489", 0, 0.017, 0, 0.1, 0.01, 0.1); f("#FFF0B0", 0.01, 0.027, 0, 0.035, 0.014, 0.035); },
  stick: (f) => { f("#D69A45", 0, 0, 0, 0.05, 0.045, 0.2); f("#E9B763", 0, 0.02, 0, 0.03, 0.02, 0.19); },
  tart: (f) => { f("#D9A45A", 0, 0, 0, 0.09, 0.035, 0.09); f("#FFD34F", 0, 0.018, 0, 0.07, 0.008, 0.07); },
  tea: (f) => { f("#F4F1E6", 0, 0, 0, 0.07, 0.09, 0.07); f("#C98F62", 0, 0.045, 0, 0.056, 0.006, 0.056); f("#B8281F", 0, 0.01, 0, 0.072, 0.016, 0.072); },
};

function furniture() {
  const { b, box } = kit(), c = 0.1, inside = (x, z) => (x / WX) ** 2 + (z / WZ) ** 2 <= 1;
  for (let i = -11; i < 11; i++) for (let j = -8; j < 8; j++) { // checked plastic cloth
    const x = (i + 0.5) * c, z = (j + 0.5) * c; if (!inside(x, z)) continue;
    box((i + j) & 1 ? "#F2E6E2" : "#D9767A", x, TOP - 0.02, z, c, 0.04, c);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!inside(x + dx * c, z + dz * c)) box("#C9666B", x + dx * c * 0.46, TOP - 0.07, z + dz * c * 0.46, dx ? 0.01 : c, 0.09, dz ? 0.01 : c);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) box("#8E9298", s * 0.3, 0.2, t * 0.3, 0.035, 0.4, 0.035);
  for (const { x: X, z: Z, yaw, eat } of SEATS) {
    box("#C8302C", X, 0.215, Z, 0.3, 0.03, 0.3); box("#A82420", X, 0.18, Z, 0.26, 0.04, 0.26);
    for (const s of [-1, 1]) for (const t of [-1, 1]) box("#C8302C", X + s * 0.11, 0.09, Z + t * 0.11, 0.04, 0.18, 0.04);
    const px = X + Math.sin(yaw) * 0.56, pz = Z + Math.cos(yaw) * 0.56, tx = Math.cos(yaw) * 0.2, tz = -Math.sin(yaw) * 0.2;
    box("#EEF0EC", px, TOP + 0.008, pz, 0.17, 0.016, 0.17); box("#6FA08C", px, TOP + 0.017, pz, 0.13, 0.003, 0.13); // plate
    if (eat !== "tea") FOOD.tea((c2, x, y, z, w, h, d) => box(c2, px + tx + x, TOP + 0.045 + y, pz + tz + z, w, h, d));
    else FOOD.bun((c2, x, y, z, w, h, d) => box(c2, px + x, TOP + 0.045 + y, pz + z, w, h, d));
  }
  // shared dishes: congee, dough sticks, chopsticks
  box("#F2EFE4", 0, TOP + 0.05, 0.02, 0.26, 0.1, 0.26); box("#3F6FA8", 0, TOP + 0.07, 0.02, 0.264, 0.014, 0.264); box("#FBF6E6", 0, TOP + 0.101, 0.02, 0.22, 0.006, 0.22);
  for (const [x, z] of [[-0.05, 0], [0.04, 0.06], [0.05, -0.04], [-0.02, 0.08]]) box("#6FA04A", x, TOP + 0.106, z, 0.02, 0.006, 0.02);
  box("#EEF0EC", 0, TOP + 0.01, 0.42, 0.34, 0.02, 0.2); for (const i of [-1, 0, 1]) { box("#D69A45", 0, TOP + 0.045, 0.42 + i * 0.055, 0.26, 0.045, 0.045); box("#E9B763", 0, TOP + 0.068, 0.42 + i * 0.055, 0.25, 0.01, 0.028); }
  box("#2F8F6A", 0.3, TOP + 0.06, 0.1, 0.07, 0.12, 0.07); for (const [x, z] of [[-1, 0], [1, 1], [0, -1], [1, -1]]) box("#E7C48A", 0.3 + x * 0.015, TOP + 0.17, 0.1 + z * 0.015, 0.009, 0.16, 0.009);

  // the stall: green sheet-iron counter, stove, striped awning
  const z = -2.75;
  box("#2E7D5B", 0, 0.48, z, 3.6, 0.96, 0.7); box("#C9CFCC", 0, 0.98, z, 3.7, 0.05, 0.8); for (const x of [-1.2, 0, 1.2]) box("#25684B", x, 0.48, z + 0.355, 1.1, 0.74, 0.012);
  for (const x of [-1.8, 1.8]) for (const d of [0.55, -0.95]) box("#25684B", x, 1.25, z + d, 0.07, 2.5, 0.07);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) box(i & 1 ? "#F1EEE2" : "#C8302C", -1.95 + (i + 0.5) * 0.244, 2.52 - j * 0.07, z - 0.6 + j * 0.42, 0.244, 0.05, 0.44);
  for (const x of [-1.25, 1.2]) { box("#4A4D52", x, 1.05, z, 0.5, 0.1, 0.44); box("#B9BEC2", x, 1.23, z, 0.42, 0.28, 0.42); box("#8E9298", x, 1.385, z, 0.44, 0.03, 0.44); }
  for (let i = 0; i < 4; i++) { box("#F4F1E6", -0.72 + i * 0.13, 1.05, z + 0.12, 0.09, 0.1, 0.09); box("#D98F3E", 0.32 + (i % 2) * 0.16, 1.04, z + (i > 1 ? 0.12 : -0.05), 0.13, 0.07, 0.13); }
  return b.build(VOXEL_MAT);
}

function signboard() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 112; const g = c.getContext("2d");
  g.fillStyle = "#1F6B4C"; g.fillRect(0, 0, 512, 112); g.strokeStyle = "#F0D79A"; g.lineWidth = 6; g.strokeRect(6, 6, 500, 100);
  g.fillStyle = "#FFF3CF"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 64px 'Noto Sans HK','Microsoft JhengHei','PingFang HK',sans-serif"; g.fillText("粥麵　早餐", 256, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.62), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(0, 2.76, -1.95); return m;
}

// two-bone reach: puts the hand on a point given in the torso's own space
const v = () => new THREE.Vector3(), A = v(), U = v(), F = v(), X = v(), Y = v(), Zv = v(), P = v(), M = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
function reach(arm, fore, t, side) {
  const l1 = 0.24, l2 = 0.22; A.copy(t).sub(arm.position); const d = Math.min(0.455, A.length()); A.normalize();
  P.set(side * 0.55, -1, -0.25).addScaledVector(A, -P.dot(A)).normalize(); // elbow hangs down and a little out
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), s = Math.sqrt(Math.max(0, 1 - c * c));
  U.copy(A).multiplyScalar(c).addScaledVector(P, s); F.copy(A).multiplyScalar(d).addScaledVector(U, -l1).normalize();
  X.crossVectors(F, U).normalize();
  Y.copy(U).negate(); Zv.crossVectors(X, Y); Q1.setFromRotationMatrix(M.makeBasis(X, Y, Zv));
  Y.copy(F).negate(); Zv.crossVectors(X, Y); Q2.setFromRotationMatrix(M.makeBasis(X, Y, Zv));
  arm.quaternion.copy(Q1); fore.quaternion.copy(Q1).invert().multiply(Q2);
}

const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const T = v();

export function breakfast() {
  const root = new THREE.Group(); root.add(furniture(), signboard());
  const cook = citizen(3); cook.root.position.set(0.75, 0, -3.45); root.add(cook.root);
  const people = SEATS.map((s) => {
    const o = bandMember(s.id, true), r = -s.yaw; o.root.position.set(s.x, HIP - 0.62, s.z); o.root.rotation.y = s.yaw;
    for (const k of ["legL", "legR"]) { o[k].rotation.x = -Math.PI / 2; o[k + "2"].rotation.x = Math.PI / 2; }
    const { b, box } = kit(); FOOD[s.eat](box); const m = b.build(VOXEL_MAT); o.armR2.add(m); o.food = m; m.position.set(0, -0.285, 0.03);
    root.add(o.root); return { ...s, o, r };
  });
  const mat = new THREE.SpriteMaterial({ map: glowTexture(), color: "#ffffff", transparent: true, opacity: 0.16, depthWrite: false });
  const steam = [[0, TOP + 0.1, 0.02], [-1.25, 1.4, -2.75], [1.2, 1.4, -2.75]].flatMap((p, i) => [0, 1, 2].map((k) => { const s = new THREE.Sprite(mat.clone()); s.userData = { p, k: k / 3 + i * 0.13, z: i ? 0.7 : 0.3 }; root.add(s); return s; }));
  // t: seconds at the table; talker: seat speaking or -1; no: 野比 shaking his head
  const update = (t, talker, no) => {
    people.forEach((p, i) => {
      const o = p.o, side = -1, ph = (t + p.off) % p.every, talking = i === talker;
      p.up = (p.up || 0) + ((talking ? 0 : smooth(ph / 0.6) * (1 - smooth((ph - 1.5) / 0.6))) - (p.up || 0)) * 0.25; // hand to mouth, hold, back to the plate
      T.set(side * (0.19 - 0.13 * p.up), 0.86 + 0.19 * p.up + Math.sin(p.up * Math.PI) * 0.03, 0.39 - 0.1 * p.up); reach(o.armR, o.armR2, T, side);
      T.set(0.2, 0.845, 0.37); reach(o.armL, o.armL2, T, 1);
      o.bodyPivot.rotation.x = 0.05 + p.up * 0.05;
      const chew = !talking && ph > 2 && ph < 3.4 ? Math.max(0, Math.sin(t * 13)) * 0.35 : 0;
      o.talk(talking ? Math.max(0, Math.sin(t * 17)) * 0.75 + 0.2 : p.up > 0.7 ? 0.5 : chew);
      const to = talker >= 0 && !talking ? people[talker] : null; let y = p.r * 0.45 + Math.sin(t * 0.7 + i * 2) * 0.12;
      if (to) y = Math.atan2(to.o.root.position.x - o.root.position.x, to.o.root.position.z - o.root.position.z) - o.root.rotation.y; else if (talking) y = i === SEAT_OF[NOBI] ? 0 : Math.sign(p.a) * 0.55;
      y = Math.atan2(Math.sin(y), Math.cos(y)); y = Math.max(p.a > 90 ? 0.35 : -0.75, Math.min(p.a < -90 ? -0.35 : 0.75, y)); // the two at the ends stay turned to the camera
      if (no && i === SEAT_OF[NOBI]) y = Math.sin(t * 11) * 0.35;
      p.y = (p.y || 0) + (y - (p.y || 0)) * 0.12; o.headPivot.rotation.set(p.up * 0.12 - 0.03, p.y * (1 - p.up * 0.7), 0);
    });
    cook.armR.rotation.x = -0.9 + Math.sin(t * 5) * 0.25; cook.armL.rotation.x = -0.7; cook.headPivot.rotation.x = 0.12;
    for (const s of steam) { const { p, k, z } = s.userData, f = (t * 0.35 + k) % 1; s.position.set(p[0] + Math.sin(t + k * 9) * 0.05, p[1] + f * z, p[2]); s.scale.setScalar((0.2 + f * 0.45) * (z + 0.3)); s.material.opacity = 0.2 * Math.sin(f * Math.PI); }
  };
  return { root, people, update };
}
