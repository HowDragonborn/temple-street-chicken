import * as THREE from "three";
import { BoneBuilder, VOXEL_MAT } from "./voxelRig.js";
import { addShadow } from "./cast.js";
import { buildXiaoli } from "./xiaoli.js";

// Piece-for-piece port of the band from ShamShuiPoV4 VoxelCitizen.cpp (BuildAppearance) and VoxelLeadFace.h.
// Do not restyle here: these are the story game's own models. 0 野比, 8 紗奈, 9 柚希, 10 PALE, 11 水月, 40 小莉 (xiaoli.js).
export const NOBI = 0, SANA = 8, YUZUKI = 9, PALE = 10, MIZUKI = 11, XIAOLI = 40;
const mul = (hex, f) => { const c = new THREE.Color(hex); c.r = Math.min(1, c.r * f); c.g = Math.min(1, c.g * f); c.b = Math.min(1, c.b * f); return "#" + c.getHexString(); };
const SKIN = "#EABDA2", SHADE = "#CF9B85", SOLE = "#B3AFAE", IVORY = "#EEE7DD", IVORY2 = "#CFC6C4", DENIM = "#93AFC5";
const NAVY = "#303C59", NAVY2 = "#4D5C7C", CARDI = "#B5A194", BROWN = "#655048";
const HAIR = { [NOBI]: ["#29252B", "#44373C", "#352C32"], [SANA]: ["#CC8E92", "#EDB4B1", "#DEA1A4"], [YUZUKI]: ["#825A4E", "#B88D79", "#A47562"], [PALE]: ["#24232B", "#49444D", "#36323C"], [MIZUKI]: ["#7798CA", "#AEC7E8", "#94AFE0"] };

// seated = the same blocks with a knee and an elbow cut into them, for sitting at a table
export function bandMember(id, seated = false) {
  const sana = id === SANA, yuzu = id === YUZUKI, pale = id === PALE, mizu = id === MIZUKI, nobi = id === NOBI, xiao = id === XIAOLI;
  const [hair, hairL, hairM] = HAIR[id] || [];
  const J = { body: [0, 0, 0], head: [0, 0, 112], armL: [0, -25, 101], armR: [0, 25, 101], legL: [0, -10, 62], legR: [0, 10, 62], mouth: [16.1, 0, 117] };
  const B = {}; for (const k in J) B[k] = new BoneBuilder(...J[k]);
  // positions below are relative to each joint, exactly as in the C++ (body is foot-relative, head is foot-relative too)
  const body = (c, x, y, z, a, b, d) => B.body.addUE(c, x, y, z, a, b, d), head = (c, x, y, z, a, b = a, d = a) => B.head.addUE(c, x, y, z, a, b, d);
  const CUT = seated ? { armL: 24, armR: 24, legL: 31, legR: 31 } : {};
  for (const k in CUT) B[k + "2"] = new BoneBuilder(J[k][0], J[k][1], J[k][2] - CUT[k]);
  const limb = (k) => (c, x, y, z, a, b, d) => {
    const put = (n, hi, lo) => B[n].addUE(c, J[k][0] + x, J[k][1] + y, J[k][2] + (hi + lo) / 2, a, b, hi - lo), hi = z + d / 2, lo = z - d / 2, cut = -CUT[k];
    if (!seated || lo >= cut) put(k, hi, lo); else if (hi <= cut) put(k + "2", hi, lo); else { put(k, hi, cut - 6); put(k + "2", cut, lo); }
  };

  if (xiao) buildXiaoli({ body, head, limb });
  else if (nobi) {
    const j = "#365B70", l = mul(j, 1.24), d = mul(j, 0.69), pants = "#414149", pantsL = "#53515B", tee = "#E4DDCF", shoe = "#EAE5DE", bag = "#302D35", edge = "#48434D";
    body(j, -2, 0, 83, 25, 38, 43); body(l, -1, 0, 102, 27, 36, 7); body(d, -2, 0, 62, 27, 38, 6); body(tee, 12, 0, 82, 4, 19, 42);
    body("#CEC7BD", 14.3, -7, 79, 1.5, 2, 29); body(l, 12, -15, 86, 6, 9, 37); body(j, 12, 15, 86, 6, 9, 37); body(d, 16, -12, 102, 7, 8, 10); body(l, 16, 12, 102, 7, 8, 10);
    body("#B5C2C5", 16, 16, 88, 1.8, 7, 5); body(d, 15, -16, 70, 3, 8, 3); body(d, 15, 16, 70, 3, 8, 3); body(SKIN, 1, 0, 111, 16, 17, 11); body(pants, 0, 0, 60, 22, 31, 9);
    for (const s of ["L", "R"]) {
      const a = limb("arm" + s), g = limb("leg" + s);
      a(j, 0, 0, -11, 20, 16, 24); a(l, -1, 0, -22, 19, 17, 9); a(j, 1, 0, -30, 18, 15, 17); a(d, 2, 0, -39, 17, 13, 6); a(SKIN, 3, 0, -44, 12, 11, 9); a(SHADE, 7, s === "L" ? -5 : 5, -42, 5, 4, 7);
      g(pants, 0, 0, -13, 19, 16, 29); g(pantsL, 8, 0, -15, 3, 13, 24); g(pants, 0, 0, -36, 17, 15, 24); g(pantsL, 1, 0, -46, 20, 17, 6);
      g(shoe, 5, 0, -54, 28, 18, 10); g(shoe, 14, 0, -56, 12, 19, 7); g(SOLE, 6, 0, -60, 30, 20, 4); g(tee, 8, 0, -48, 12, 12, 2);
      for (let i = 0; i < 3; i++) g(SOLE, 9 + i * 3, 0, -48.6, 1.5, 10, 1.5);
    }
    body(edge, -19, 0, 85, 13, 32, 39); body(bag, -25, 0, 83, 10, 30, 32); body(bag, -20, 0, 105, 9, 22, 5); body(edge, -31, 0, 73, 5, 24, 12);
    body("#929095", -33.7, 0, 78, 1.5, 22, 1.5); body("#AAA2A0", -30.5, 0, 96, 1.5, 9, 6); body(edge, -19, 0, 110, 5, 13, 4);
    for (const s of [-1, 1]) { body(bag, 13, s * 19, 91, 5, 5, 29); body(edge, 0, s * 20, 105, 28, 6, 6); body(edge, -22, s * 17, 74, 12, 4, 12); }
  } else {
    const cloth = yuzu ? CARDI : IVORY, lower = sana ? DENIM : yuzu ? BROWN : mizu ? NAVY : IVORY;
    body(cloth, -1, 0, 84, 24, 34, 43); body(IVORY, 13, 0, 84, 4, 23, 38); body(SKIN, 1, 0, 111, 15, 16, 12); body(lower, 0, 0, 61, 23, 33, 12);
    if (sana) {
      body(IVORY, 0, 0, 101, 27, 43, 8); body(IVORY2, 0, 0, 65, 27, 39, 7); body(mul(DENIM, 0.8), 14, 0, 62, 3, 35, 4); body("#D9BD92", 16, 0, 62, 2, 5, 4);
    } else if (yuzu) {
      for (const s of [-1, 1]) { body(CARDI, 0, s * 20, 70, 28, 10, 68); body(mul(CARDI, 1.12), 15, s * 16, 88, 6, 8, 42); body(mul(CARDI, 0.86), 17, s * 20, 61, 3, 10, 6); }
      body(mul(BROWN, 0.72), 15, 0, 65, 3, 32, 5); body("#C4A168", 18, 0, 65, 3, 8, 7); body("#CEB782", 17, 0, 101, 3, 4, 5);
    } else if (pale) {
      for (let i = 0; i < 4; i++) {
        const w = 37 + i * 7;
        body(i % 2 ? mul(IVORY2, 1.12) : IVORY, 0, 0, 71 - i * 9, 27 + i * 3, w, 12);
        for (const s of [-1, 1]) body(IVORY, 16 + i * 1.5, s * w * 0.27, 71 - i * 9, 4, 5, 12);
      }
      body(IVORY, 1, 0, 103, 29, 44, 9); for (const s of [-1, 1]) body("#BEC9D7", 17, s * 5, 98, 5, 7, 6); body("#A8B7C7", 19, 0, 97, 3, 4, 7);
    } else {
      body(NAVY, 16, 0, 87, 4, 16, 34); body(NAVY, 0, 0, 62, 31, 46, 19);
      for (let i = -2; i <= 2; i++) body(i % 2 ? NAVY : NAVY2, 17, i * 9, 61, 5, 7, 21);
      for (const s of [-1, 1]) { body(NAVY, 15, s * 13, 102, 7, 12, 7); body(IVORY2, 16, s * 18, 85, 6, 5, 36); body(NAVY2, 17, s * 18, 69, 6, 6, 8); }
      body(NAVY, 20, 0, 102, 5, 8, 9); body(NAVY2, 19, 0, 92, 4, 5, 15);
    }
    for (const s of ["L", "R"]) {
      const a = limb("arm" + s), g = limb("leg" + s);
      a(cloth, 0, 0, -10, 19, 16, 23); a(sana ? SKIN : cloth, 1, 0, -30, 15, 13, 25); a(mizu ? NAVY : sana ? IVORY : mul(cloth, 1.12), 1, 0, sana ? -19 : -37, 19, 18, sana ? 8 : 9); a(SKIN, 3, 0, -44, 11, 10, 9);
      g(yuzu ? BROWN : SKIN, 0, 0, -23, 15, 13, 47);
      if (sana) {
        g(DENIM, 0, 0, -7, 20, 17, 17); g(mul(DENIM, 1.18), 0, 0, -15, 21, 18, 6); g(IVORY, 0, 0, -47, 17, 16, 6); g(SKIN, 7, 0, -54, 24, 16, 10); g(IVORY, 4, 0, -52, 7, 19, 7); g(IVORY, 14, 0, -53, 6, 19, 6);
      } else {
        const boot = yuzu ? mul(BROWN, 0.65) : mizu ? NAVY : IVORY;
        if (yuzu) g(BROWN, 0, 0, -30, 21, 18, 44);
        g(boot, 0, 0, mizu ? -42 : -48, 20, 18, mizu ? 32 : 18); g(boot, 7, 0, -54, 30, 20, 12);
        if (mizu) { g(NAVY, 0, 0, -19, 17, 16, 5); for (const z of [-35, -46]) { g(hairM, 11, 0, z, 3, 12, 4); g(hairM, 12, 0, z, 3, 4, 11); } }
      }
      g(mizu ? mul(NAVY, 0.75) : SOLE, 6, 0, -60, 30, 20, 4);
    }
    if (sana || yuzu) {
      const bag = sana ? "#C6AD89" : BROWN;
      body(bag, 5, 29, 64, 17, 14, 23); body(mul(bag, 1.13), 14, 29, 67, 3, 15, 10);
      for (let i = 0; i < 10; i++) body(bag, 18, -15 + i * 4.6, 103 - i * 3.5, 3, 5, 6);
      if (sana) { body(IVORY, 16, 29, 65, 3, 9, 9); body(hairL, 18, 29, 65, 2, 4, 4); }
    }
  }

  if (!xiao) {
  // face
  head(SKIN, 0, 0, 133, 34, 40, 34); head(SKIN, 0, 0, 116, 30, 32, 6); head(SHADE, -1, 0, 112, 20, 23, 3);
  for (const s of [-1, 1]) {
    head(SKIN, 0, s * 22, 130, 10, 6, 13);
    head("#FCF1DB", 17.7, s * 10, 130, 2, 10, 9);
    head(sana ? (s < 0 ? "#679ABF" : "#BE9553") : mizu ? "#497CA8" : yuzu ? "#765142" : "#342B30", 19, s * 8.7, 130, 1.8, 5.5, 9);
    head("#17171E", 19.8, s * 8.7, 132, 1, 4.7, 4.7); head("#EFE0CF", 20.4, s * 9.6, 134, 0.7, 2, 2);
    head("#D29C91", 17.8, s * 14, 122, 1, 6, 2.5); head(hair, 18, s * 10, 138, 2, 10, 3);
  }
  head(SHADE, 18.8, 0, 123, 2, 3, 3);

  // cube-lock hair
  const C = 5.4;
  for (let x = -4; x <= 4; x++) for (let y = -5; y <= 5; y++) for (let z = 0; z <= 8; z++) {
    const seed = (Math.imul(x + 9, 73856093) ^ Math.imul(y + 9, 19349663) ^ Math.imul(z + 3, 83492791)) >>> 0;
    const px = x * C - 2, py = y * C, pz = 124 + z * C, r = (px / 26) ** 2 + (py / 29) ** 2 + ((pz - 142) / 25) ** 2;
    if (r > 1.6 || pz > 166) continue;
    if (!(pz > 148) && !(px < -14) && !(Math.abs(py) > 19 && pz > 129) && !(px > 13 && pz > 134 + ((y + 6) % 3) * 3.4)) continue;
    if (r > 1.3 && seed % 5 === 0) continue;
    head(seed % 7 === 0 ? hairL : seed % 3 === 0 ? hairM : hair, px + ((seed % 3) - 1) * 0.65, py, pz, C + 0.2);
  }
  if (nobi || sana) { head(hairM, -1, -7, 168, 10, 8, 6); head(hair, -7, 4, 166, 9, 11, 6); }
  if (sana || yuzu || pale) {
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = -16 + i * 7, b = sana ? 121 + (i % 2) * 3 : yuzu ? 111 + (i % 3) * 3 : 108;
      head(i % 2 ? hairM : hair, x, s * (sana ? 27 : 24), (b + 140) / 2, 7, 7, 140 - b); head(hairL, x, s * (sana ? 30 : 26), b + 2, 7, 5, 6);
    }
    for (let i = -3; i <= 3; i++) head(i % 2 ? hairM : hair, -21, i * 7, sana ? 125 : 117, 8, 8, sana ? 12 : 25);
    if (pale) { head("#E4DDD4", 11, 28, 137, 5, 3, 13); head("#E4DDD4", 11, 29, 137, 11, 3, 5); }
  }
  if (mizu) {
    for (const s of [-1, 1]) {
      head(NAVY, -6, s * 30, 151, 17, 15, 21); head(NAVY, -5, s * 34, 166, 9, 8, 14);
      for (let i = 0; i < 14; i++) {
        const w = 34 + Math.sin(i * 0.29) * 12;
        head(i % 3 ? hairM : hairL, -11 - i * 0.8, s * w, 144 - i * 7, 14, 13, 10); head(hair, -17 - i * 0.8, s * (w + 5), 145 - i * 7, 6, 7, 10);
      }
      head(hairM, -22, s * 34, 46, 9, 7, 10);
    }
    head("#DFC18D", 5, 38, 154, 5, 4, 14); head("#DFC18D", 7, 37, 148, 9, 5, 5);
  }

  }
  B.mouth.addUE("#B78278", 16.1, 0, 117, 2, 5, 1.6); // the one original mouth block; talking only stretches it

  const o = { root: new THREE.Group(), bodyPivot: new THREE.Group() };
  o.root.add(o.bodyPivot);
  for (const [k, name] of [["body", "torso"], ["head", "headPivot"], ["armL", "armL"], ["armR", "armR"], ["legL", "legL"], ["legR", "legR"]]) {
    const g = (o[name] = new THREE.Group()), [x, y, z] = J[k];
    g.position.set(-y * 0.01, z * 0.01, x * 0.01); g.add(B[k].build(VOXEL_MAT)); (k.startsWith("leg") ? o.root : o.bodyPivot).add(g);
  }
  for (const k in CUT) { const g = (o[k + "2"] = new THREE.Group()); g.position.y = -CUT[k] * 0.01; g.add(B[k + "2"].build(VOXEL_MAT)); o[k].add(g); }
  o.mouth = B.mouth.build(VOXEL_MAT); o.mouth.position.set(0, 0.05, 0.161); o.headPivot.add(o.mouth);
  o.talk = (v) => { o.mouth.scale.y = 1 + v * 2.6; o.mouth.position.z = 0.161 + (v > 0.02 ? 0.012 : 0); };
  addShadow(o.root);
  return o;
}
