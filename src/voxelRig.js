import * as THREE from "three";

// Faithful port of ShamShuiPoV4/Source/ShamShuiPoV4/VoxelCitizen.cpp & VoxelLeadFace.h.
// UE coordinates: left-handed cm (+X fwd, +Y right, +Z up) -> Three.js right-handed m (x=-uy*0.01, y=uz*0.01, z=ux*0.01)

const SHARED_BOX = new THREE.BoxGeometry(1, 1, 1);
const _color = new THREE.Color();

function scaleHex(hex, factor) {
  const c = new THREE.Color(hex);
  c.r = Math.min(1, c.r * factor);
  c.g = Math.min(1, c.g * factor);
  c.b = Math.min(1, c.b * factor);
  return "#" + c.getHexString();
}

export class BoneBuilder {
  constructor(px = 0, py = 0, pz = 0) {
    this.px = px;
    this.py = py;
    this.pz = pz;
    this.positions = [];
    this.normals = [];
    this.colors = [];
    this.indices = [];
    this.vCount = 0;
  }

  addUE(hexColor, ux, uy, uz, sx, sy, sz) {
    const cx = -(uy - this.py) * 0.01;
    const cy = (uz - this.pz) * 0.01;
    const cz = (ux - this.px) * 0.01;
    const hx = sy * 0.005;
    const hh = sz * 0.005;
    const hd = sx * 0.005;
    _color.set(hexColor);
    const { r, g, b } = _color;
    const faces = [
      { n: [1, 0, 0], v: [[hx, -hh, hd], [hx, -hh, -hd], [hx, hh, -hd], [hx, hh, hd]] },
      { n: [-1, 0, 0], v: [[-hx, -hh, -hd], [-hx, -hh, hd], [-hx, hh, hd], [-hx, hh, -hd]] },
      { n: [0, 1, 0], v: [[-hx, hh, hd], [hx, hh, hd], [hx, hh, -hd], [-hx, hh, -hd]] },
      { n: [0, -1, 0], v: [[-hx, -hh, -hd], [hx, -hh, -hd], [hx, -hh, hd], [-hx, -hh, hd]] },
      { n: [0, 0, 1], v: [[-hx, -hh, hd], [hx, -hh, hd], [hx, hh, hd], [-hx, hh, hd]] },
      { n: [0, 0, -1], v: [[hx, -hh, -hd], [-hx, -hh, -hd], [-hx, hh, -hd], [hx, hh, -hd]] },
    ];
    for (const f of faces) {
      const base = this.vCount;
      for (const [vx, vy, vz] of f.v) {
        this.positions.push(cx + vx, cy + vy, cz + vz);
        this.normals.push(f.n[0], f.n[1], f.n[2]);
        this.colors.push(r, g, b);
      }
      this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      this.vCount += 4;
    }
  }

  build(material) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(this.colors, 3));
    geo.setIndex(this.indices);
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
}

export const VOXEL_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });

export function buildVoxelCharacter(palette = 0, options = {}) {
  const { roleTag = "citizen" } = options;
  const bSana = palette === 8;
  const bYuzu = palette === 9;
  const bPale = palette === 10;
  const bMizuki = palette === 11;
  const bFriend = bSana || bYuzu || bPale || bMizuki;

  const jackets = ["#365B70", "#A24E45", "#778C71", "#CFAD76", "#B2968C", "#747CA4", "#DBD4BC"];
  const jacket = jackets[Math.abs(palette) % jackets.length];
  const jacketLight = scaleHex(jacket, 1.24);
  const jacketDark = scaleHex(jacket, 0.69);

  const skin = "#EABDA2";
  const skinShade = "#CF9B85";
  let hair = Math.abs(palette) % 3 === 2 ? "#54433D" : "#29252B";
  let hairLight = Math.abs(palette) % 3 === 2 ? "#71564A" : "#44373C";
  let hairMid = Math.abs(palette) % 3 === 2 ? "#624C42" : "#352C32";
  if (bSana) { hair = "#CC8E92"; hairLight = "#EDB4B1"; hairMid = "#DEA1A4"; }
  if (bYuzu) { hair = "#825A4E"; hairLight = "#B88D79"; hairMid = "#A47562"; }
  if (bPale) { hair = "#24232B"; hairLight = "#49444D"; hairMid = "#36323C"; }
  if (bMizuki) { hair = "#7798CA"; hairLight = "#AEC7E8"; hairMid = "#94AFE0"; }

  const bodyB = new BoneBuilder(0, 0, 0);
  const headB = new BoneBuilder(0, 0, 112);
  const armLB = new BoneBuilder(0, -25, 101);
  const armRB = new BoneBuilder(0, 25, 101);
  const legLB = new BoneBuilder(0, -10, 62);
  const legRB = new BoneBuilder(0, 10, 62);

  if (bFriend) {
    const ivory = "#EEE7DD";
    const cloth = bYuzu ? "#B5A194" : ivory;
    const lower = bSana ? "#93AFC5" : (bYuzu ? "#655048" : (bMizuki ? "#303C59" : ivory));
    bodyB.addUE(cloth, -1, 0, 84, 24, 34, 43);
    bodyB.addUE(ivory, 13, 0, 84, 4, 23, 38);
    bodyB.addUE(skin, 1, 0, 111, 15, 16, 12);
    bodyB.addUE(lower, 0, 0, 61, 23, 33, 12);
    for (let s = 0; s < 2; s++) {
      const aB = s === 0 ? armLB : armRB;
      const lB = s === 0 ? legLB : legRB;
      const ay = s === 0 ? -25 : 25;
      const ly = s === 0 ? -10 : 10;
      aB.addUE(cloth, 0, ay, 91, 19, 16, 23);
      aB.addUE(bSana ? skin : cloth, 1, ay, 71, 15, 13, 25);
      aB.addUE(skin, 3, ay, 57, 11, 10, 9);
      lB.addUE(bYuzu ? "#655048" : skin, 0, ly, 39, 15, 13, 47);
      lB.addUE(lower, 0, ly, 55, 20, 17, 17);
      lB.addUE(ivory, 7, ly, 8, 28, 18, 12);
      lB.addUE("#B3AFAE", 6, ly, 2, 30, 20, 4);
    }
  } else {
    bodyB.addUE(jacket, -2, 0, 83, 25, 38, 43);
    bodyB.addUE(jacketLight, -1, 0, 102, 27, 36, 7);
    bodyB.addUE(jacketDark, -2, 0, 62, 27, 38, 6);
    bodyB.addUE("#E4DDCF", 12, 0, 82, 4, 19, 42);
    bodyB.addUE(skin, 1, 0, 111, 16, 17, 11);
    bodyB.addUE("#414149", 0, 0, 60, 22, 31, 9);
    for (let s = 0; s < 2; s++) {
      const aB = s === 0 ? armLB : armRB;
      const lB = s === 0 ? legLB : legRB;
      const ay = s === 0 ? -25 : 25;
      const ly = s === 0 ? -10 : 10;
      aB.addUE(jacket, 0, ay, 90, 20, 16, 24);
      aB.addUE(jacket, 1, ay, 71, 18, 15, 17);
      aB.addUE(skin, 3, ay, 57, 12, 11, 9);
      lB.addUE("#414149", 0, ly, 49, 19, 16, 29);
      lB.addUE("#414149", 0, ly, 26, 17, 15, 24);
      lB.addUE("#EAE5DE", 5, ly, 8, 28, 18, 10);
      lB.addUE("#B3AFAE", 6, ly, 2, 30, 20, 4);
    }
    // Small backpack detail
    bodyB.addUE("#48434D", -19, 0, 85, 13, 30, 36);
    bodyB.addUE("#302D35", -25, 0, 83, 10, 28, 28);
  }

  // Face (faithful VoxelLeadFace dimensions)
  headB.addUE(skin, 0, 0, 133, 34, 40, 34);
  headB.addUE(skin, 0, 0, 116, 30, 32, 6);
  headB.addUE(skinShade, -1, 0, 112, 20, 23, 3);
  headB.addUE(skin, 0, -22, 130, 10, 6, 13);
  headB.addUE(skin, 0, 22, 130, 10, 6, 13);
  for (const side of [-1, 1]) {
    headB.addUE("#FCF1DB", 17.7, side * 10, 130, 2, 10, 9);
    const iris = bSana ? (side < 0 ? "#679ABF" : "#BE9553") : (bMizuki ? "#497CA8" : "#342B30");
    headB.addUE(iris, 19.0, side * 8.7, 130, 1.8, 5.5, 9);
    headB.addUE("#17171E", 19.8, side * 8.7, 132, 1, 4.7, 4.7);
    headB.addUE("#EFE0CF", 20.4, side * 9.6, 134, 0.7, 2, 2);
    headB.addUE("#D29C91", 17.8, side * 14, 122, 1, 6, 2.5);
    headB.addUE(hair, 18.0, side * 10, 138, 2, 10, 3);
  }
  headB.addUE(skinShade, 18.8, 0, 123, 2, 3, 3);
  headB.addUE("#B78278", 17.45, 0, 117.2, 1.1, 5.2, 1.7);

  // Cube-lock hair silhouette
  const cell = 5.4;
  for (let x = -4; x <= 4; x++) {
    for (let y = -5; y <= 5; y++) {
      for (let z = 0; z <= 8; z++) {
        const seed = (((x + 9) * 73856093) ^ ((y + 9) * 19349663) ^ ((z + 3) * 83492791)) >>> 0;
        const px = x * cell - 2;
        const py = y * cell;
        const pz = 124 + z * cell;
        const rounded = (px / 26) ** 2 + (py / 29) ** 2 + ((pz - 142) / 25) ** 2;
        if (rounded > 1.6 || pz > 166) continue;
        const bCrown = pz > 148;
        const bBack = px < -14;
        const bSide = Math.abs(py) > 19 && pz > 129;
        const bFringe = px > 13 && pz > 134 + ((y + 6) % 3) * 3.4;
        if (!bCrown && !bBack && !bSide && !bFringe) continue;
        if (rounded > 1.3 && seed % 5 === 0) continue;
        const col = seed % 7 === 0 ? hairLight : (seed % 3 === 0 ? hairMid : hair);
        headB.addUE(col, px, py, pz, cell + 0.2, cell + 0.2, cell + 0.2);
      }
    }
  }

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.12, 0);
  const armL = new THREE.Group();
  armL.position.set(0.25, 1.01, 0);
  const armR = new THREE.Group();
  armR.position.set(-0.25, 1.01, 0);
  const legL = new THREE.Group();
  legL.position.set(0.1, 0.62, 0);
  const legR = new THREE.Group();
  legR.position.set(-0.1, 0.62, 0);

  bodyPivot.add(bodyB.build(VOXEL_MAT));
  headPivot.add(headB.build(VOXEL_MAT));
  armL.add(armLB.build(VOXEL_MAT));
  armR.add(armRB.build(VOXEL_MAT));
  legL.add(legLB.build(VOXEL_MAT));
  legR.add(legRB.build(VOXEL_MAT));
  bodyPivot.add(headPivot, armL, armR);
  root.add(bodyPivot, legL, legR);

  // Market troublemaker accessories
  if (roleTag === "aunty") {
    // Red wet-market plastic shopping basket + floral headband
    const basket = new THREE.Mesh(SHARED_BOX, new THREE.MeshStandardMaterial({ color: "#e53935", roughness: 0.5 }));
    basket.scale.set(0.32, 0.28, 0.28);
    basket.position.set(0, -0.42, 0.16);
    armL.add(basket);
    const band = new THREE.Mesh(SHARED_BOX, new THREE.MeshBasicMaterial({ color: "#ff78c4" }));
    band.scale.set(0.46, 0.08, 0.42);
    band.position.set(0, 0.46, 0);
    headPivot.add(band);
  } else if (roleTag === "tourist") {
    // Sun hat + raised glowing selfie phone on selfie stick!
    const brim = new THREE.Mesh(SHARED_BOX, new THREE.MeshStandardMaterial({ color: "#f2d28b", roughness: 0.7 }));
    brim.scale.set(0.68, 0.05, 0.68);
    brim.position.set(0, 0.49, 0);
    const crown = new THREE.Mesh(SHARED_BOX, new THREE.MeshStandardMaterial({ color: "#e0b35e", roughness: 0.7 }));
    crown.scale.set(0.42, 0.16, 0.42);
    crown.position.set(0, 0.58, 0);
    headPivot.add(brim, crown);

    const stick = new THREE.Mesh(SHARED_BOX, new THREE.MeshStandardMaterial({ color: "#d5dae5", metalness: 0.7 }));
    stick.scale.set(0.03, 0.75, 0.03);
    stick.position.set(0, -0.42, 0.36);
    stick.rotation.x = Math.PI * 0.42;
    const phone = new THREE.Mesh(SHARED_BOX, new THREE.MeshBasicMaterial({ color: "#6ef0ff" }));
    phone.scale.set(0.16, 0.26, 0.04);
    phone.position.set(0, -0.32, 0.72);
    armR.add(stick, phone);
  }

  return { root, bodyPivot, headPivot, armL, armR, legL, legR };
}

