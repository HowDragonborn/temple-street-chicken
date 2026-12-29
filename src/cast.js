import * as THREE from "three";
import { BoneBuilder, buildVoxelCharacter, VOXEL_MAT } from "./voxelRig.js";
import { lit } from "./torch.js";

lit(VOXEL_MAT);

// Coordinates follow voxelRig: cm, x = forward (towards the player), y = right, z = up.
const J = { head: [0, 0, 112], armL: [0, -25, 101], armR: [0, 25, 101], legL: [0, -10, 62], legR: [0, 10, 62], body: [0, 0, 0] };

const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false });
const shadowGeo = new THREE.CircleGeometry(0.42, 12).rotateX(-Math.PI / 2);
export function addShadow(root, s = 1) {
  const m = new THREE.Mesh(shadowGeo, shadowMat);
  m.position.y = 0.02; m.scale.setScalar(s);
  root.add(m);
}

function mesh(boxes, pivot = [0, 0, 0], mat = VOXEL_MAT) {
  const b = new BoneBuilder(...pivot);
  for (const [c, x, y, z, sx, sy, sz] of boxes) b.addUE(c, x, y, z, sx, sy, sz);
  return b.build(mat);
}
const at = (g, [x, y, z], p = [0, 0, 0]) => g.position.set(-(y - p[1]) * 0.01, (z - p[2]) * 0.01, (x - p[0]) * 0.01);

function rig(parts) {
  const o = { root: new THREE.Group() };
  o.bodyPivot = new THREE.Group();
  o.root.add(o.bodyPivot);
  for (const k of ["body", "head", "armL", "armR", "legL", "legR"]) {
    const g = new THREE.Group();
    if (parts[k]) g.add(mesh(parts[k], J[k]));
    at(g, J[k]);
    (k.startsWith("leg") ? o.root : o.bodyPivot).add(g);
    o[k === "head" ? "headPivot" : k] = g;
  }
  addShadow(o.root);
  return o;
}

const HEAD = (skin, shade) => [
  [skin, 0, 0, 133, 34, 40, 34], [skin, 0, 0, 116, 30, 32, 6], [shade, -1, 0, 112, 20, 23, 3],
  [skin, 0, -22, 130, 10, 6, 13], [skin, 0, 22, 130, 10, 6, 13],
];
const EYES = (iris, brow) => [-1, 1].flatMap((s) => [
  ["#FCF1DB", 17.7, s * 10, 130, 2, 10, 9], [iris, 19, s * 8.7, 130, 1.8, 5.5, 9], ["#17171E", 19.8, s * 8.7, 132, 1, 4.7, 4.7],
  ["#EFE0CF", 20.4, s * 9.6, 134, 0.7, 2, 2], [brow, 18, s * 10, 138, 2, 10, 3],
]);
const cap = (c, c2) => { // blocky hair cap with a fringe
  const o = [[c, -2, 0, 153, 40, 46, 8], [c, -19, 0, 134, 8, 46, 36], [c, -2, -23, 140, 32, 5, 24], [c, -2, 23, 140, 32, 5, 24]];
  for (let i = -3; i <= 3; i++) o.push([i % 2 ? c2 : c, 18, i * 6.4, 146 - (Math.abs(i) % 2) * 1.5, 5, 6.4, 9]);
  return o;
};

// --- fully dressed lantern-lady: harmless version and painted-skin version share one silhouette
function lady(dress, trim, painted) {
  const skin = "#F0CDB6", shade = "#D8A894", hair = "#1d1820";
  const o = rig({
    body: [
      [dress, -1, 0, 84, 23, 34, 44], [dress, -1, 0, 50, 25, 36, 30], [dress, -1, 0, 24, 26, 38, 28],
      [trim, 0, 0, 105, 24, 24, 4], [trim, -1, 0, 11, 27, 39, 3], [trim, 11, 5, 92, 2, 14, 3], [trim, 11, 12, 84, 2, 3, 16],
      [skin, 1, 0, 111, 14, 15, 12], [trim, 11.5, -6, 62, 1.5, 7, 7], [trim, 11.5, 8, 40, 1.5, 8, 8],
    ],
    head: painted ? [
      // raw face beneath the painted one
      ...HEAD("#9e2f2a", "#6c1a18"), ...cap(hair, "#2c2430"),
      ["#c7483c", 17.4, 0, 121, 2, 30, 4], ["#7a1f1c", 17.4, -9, 140, 2, 12, 5], ["#d05a48", 17.4, 11, 126, 2, 5, 14],
      ["#fff6dc", 18, -9.5, 131, 5, 11, 11], ["#fff6dc", 18, 9.5, 131, 5, 11, 11], ["#120808", 21, -9.5, 131, 1.5, 3, 3], ["#120808", 21, 9.5, 131, 1.5, 3, 3],
      ["#1a0505", 17.6, 0, 119, 2, 26, 7],
      ...[-10, -6, -2, 2, 6, 10].flatMap((y) => [["#f3e7c4", 19, y, 121.4, 1.5, 3, 3], ["#f3e7c4", 19, y, 116.8, 1.5, 3, 3]]),
      [hair, -16, 0, 160, 16, 20, 14], ["#e0b34a", -14, 16, 162, 3, 14, 3],
    ] : [
      ...HEAD(skin, shade), ...cap(hair, "#2c2430"), ...EYES("#3a2a2c", hair),
      ["#e39a94", 17.6, -14, 122, 1, 6, 3], ["#e39a94", 17.6, 14, 122, 1, 6, 3], ["#c4302e", 17.8, 0, 117.4, 1.4, 7, 2.4],
      [hair, -16, 0, 160, 16, 20, 14], ["#e0b34a", -14, 16, 162, 3, 14, 3],
    ],
    armL: [[dress, 0, -25, 91, 18, 14, 22], [skin, 1, -25, 71, 13, 11, 22], [skin, 3, -25, 57, 10, 9, 9]],
    armR: [[dress, 0, 25, 91, 18, 14, 22], [skin, 1, 25, 71, 13, 11, 22], [skin, 3, 25, 57, 10, 9, 9]],
    legL: [["#2a2230", 3, -9, 4, 24, 13, 8]], legR: [["#2a2230", 3, 9, 4, 24, 13, 8]],
  });
  if (painted) {
    o.mask = new THREE.Group();
    o.mask.add(mesh([
      [skin, 22.5, 0, 130, 2.4, 41, 31], [skin, 22, 0, 113.8, 2, 32, 4],
      ...EYES("#3a2a2c", hair).map(([c, x, ...r]) => [c, x + 5.6, ...r]),
      ["#e39a94", 24, -14, 122, 1, 6, 3], ["#e39a94", 24, 14, 122, 1, 6, 3], ["#c4302e", 24, 0, 117.4, 1.2, 7, 2.4],
    ], J.head));
    o.headPivot.add(o.mask);
  } else {
    // paper chicken lantern on a stick
    const L = mesh([["#ffcf5a", 30, 25, 30, 22, 16, 18], ["#ffcf5a", 42, 25, 44, 12, 11, 14], ["#ff5a3a", 42, 25, 53, 8, 4, 5], ["#ff9a2a", 50, 25, 43, 5, 4, 4], ["#ff5a3a", 18, 25, 38, 4, 12, 14], ["#5a3a28", 22, 25, 58, 40, 2, 2]], J.armR,
      lit(new THREE.MeshBasicMaterial({ vertexColors: true })));
    o.armR.add(L);
  }
  return o;
}

export function safeLady() { const d = [["#2f7d6d", "#e6c26a"], ["#a3262c", "#e6c26a"], ["#31558f", "#e8dcc0"]]; return lady(...d[Math.floor(Math.random() * 3)], false); }

function whiteGhost() {
  const w = "#dfe4ea", w2 = "#b9c2cf", h = "#0c0b10";
  const o = rig({
    body: [[w, 0, 0, 84, 24, 36, 46], [w, -1, 0, 50, 28, 42, 26], [w2, -2, 0, 28, 31, 48, 22], [w2, -3, -14, 12, 24, 14, 16], [w2, -3, 8, 9, 24, 18, 22], [h, -14, 0, 86, 8, 40, 70]],
    head: [...HEAD("#cfd6d8", "#98a3a8"), [h, -3, 0, 153, 40, 48, 9], [h, -19, 0, 128, 9, 48, 46], [h, -2, -24, 128, 30, 6, 48], [h, -2, 24, 128, 30, 6, 48],
      ["#050507", 17.6, -9, 131, 2, 13, 13], ["#050507", 17.6, 9, 131, 2, 13, 13], ["#ff2a1a", 18.8, -9, 130, 1, 3.5, 3.5], ["#ff2a1a", 18.8, 9, 130, 1, 3.5, 3.5],
      ["#120406", 17.8, 0, 117, 2, 18, 9], ["#e8e2cc", 19, -4, 120, 1, 4, 3], ["#e8e2cc", 19, 4, 119.5, 1, 4, 4]],
    armL: [[w, 0, -25, 88, 20, 16, 28], [w2, 1, -25, 62, 24, 20, 30], ["#cfd6d8", 1, -25, 42, 8, 8, 14]],
    armR: [[w, 0, 25, 88, 20, 16, 28], [w2, 1, 25, 62, 24, 20, 30], ["#cfd6d8", 1, 25, 42, 8, 8, 14]],
  });
  o.veil = new THREE.Group();
  o.veil.add(mesh([-3, -2, -1, 0, 1, 2, 3].map((i) => [i % 2 ? "#14121a" : h, 20 + (i % 2), i * 6.6, 126 - Math.abs(i) * 1.5, 4, 6.4, 58 - (Math.abs(i) % 3) * 6]), J.head));
  o.headPivot.add(o.veil);
  o.legL.visible = o.legR.visible = false;
  return o;
}

function jiangshi() {
  const n = "#22304f", g = "#c79a3e", s = "#8fa79a";
  return rig({
    body: [[n, -1, 0, 84, 25, 38, 44], [n, -1, 0, 48, 28, 42, 34], [n, -1, 0, 24, 29, 44, 18], [g, 12.5, 0, 84, 2, 22, 22], ["#a3262c", 13.6, 0, 84, 1, 12, 12], [g, -1, 0, 14, 30, 45, 4], [s, 1, 0, 111, 14, 15, 12], ["#a3262c", 12, 0, 104, 3, 6, 8]],
    head: [...HEAD(s, "#6b8478"), ["#15161c", -1, 0, 152, 42, 48, 7], ["#22304f", -1, 0, 159, 34, 38, 10], ["#c23a34", -1, 0, 167, 10, 10, 8],
      ["#141014", 17.8, -9.5, 130, 2, 11, 8], ["#141014", 17.8, 9.5, 130, 2, 11, 8], ["#f4f2d0", 19, -9.5, 130, 1, 4, 4], ["#f4f2d0", 19, 9.5, 130, 1, 4, 4],
      ["#2a0a0c", 17.8, 0, 117.5, 2, 16, 5], ["#f3ecd0", 19.4, -5, 114, 1.5, 3, 8], ["#f3ecd0", 19.4, 5, 114, 1.5, 3, 8],
      ["#e8c04a", 21.5, 0, 137, 1, 10, 28], ["#b8281f", 22.2, 0, 141, 0.6, 5, 10], ["#b8281f", 22.2, 0, 130, 0.6, 2, 8]],
    armL: [[n, 0, -25, 86, 21, 17, 32], [g, 0, -25, 68, 23, 19, 4], [s, 2, -25, 58, 11, 11, 16], ["#d8d0b0", 4, -25, 47, 6, 9, 8]],
    armR: [[n, 0, 25, 86, 21, 17, 32], [g, 0, 25, 68, 23, 19, 4], [s, 2, 25, 58, 11, 11, 16], ["#d8d0b0", 4, 25, 47, 6, 9, 8]],
    legL: [["#15161c", 3, -10, 8, 27, 17, 16]], legR: [["#15161c", 3, 10, 8, 27, 17, 16]],
  });
}

function paperDoll() {
  const w = "#f6f1e6", p = "#ff6f9a", g = "#2fae7a", r = "#e23b3b";
  return rig({
    body: [[g, 0, 0, 82, 16, 42, 46], [r, 8.6, 0, 84, 1.4, 14, 40], ["#ffd84a", 9.6, 0, 92, 1, 9, 9], ["#ffd84a", 0, 0, 58, 17, 43, 4], [w, 0, 0, 111, 9, 11, 12]],
    head: [[w, 0, 0, 133, 26, 42, 38], ["#16141a", 0, 0, 154, 28, 44, 6], ["#16141a", 0, -25, 150, 12, 12, 14], ["#16141a", 0, 25, 150, 12, 12, 14], [r, 0, -25, 142, 13, 13, 3], [r, 0, 25, 142, 13, 13, 3],
      ["#111", 13.6, -9, 133, 1.4, 9, 9], ["#111", 13.6, 9, 133, 1.4, 9, 9], ["#fff", 14.6, -9, 133, 0.8, 2.5, 2.5], ["#fff", 14.6, 9, 133, 0.8, 2.5, 2.5],
      ["#111", 13.6, -9, 142, 1.2, 12, 2], ["#111", 13.6, 9, 142, 1.2, 12, 2],
      [p, 13.6, -14, 122, 1.4, 10, 9], [p, 13.6, 14, 122, 1.4, 10, 9], [r, 13.6, 0, 118, 1.4, 14, 3], [r, 13.6, -8, 121, 1.4, 4, 4], [r, 13.6, 8, 121, 1.4, 4, 4]],
    armL: [[g, 0, -25, 88, 12, 13, 28], [r, 0, -25, 72, 13, 14, 4], [w, 0, -25, 62, 9, 9, 16]],
    armR: [[g, 0, 25, 88, 12, 13, 28], [r, 0, 25, 72, 13, 14, 4], [w, 0, 25, 62, 9, 9, 16]],
    legL: [[r, 0, -10, 38, 12, 14, 48], ["#16141a", 3, -10, 6, 20, 14, 12]], legR: [[r, 0, 10, 38, 12, 14, 48], ["#16141a", 3, 10, 6, 20, 14, 12]],
  });
}

// ordinary neighbour until he is close: then the smile and the arms are wrong
function fakeMan(palette) {
  const o = buildVoxelCharacter(palette);
  o.grin = new THREE.Group();
  o.grin.add(mesh([["#1a0608", 18.4, 0, 119, 3, 38, 10], ...[-3, -2, -1, 0, 1, 2, 3].flatMap((i) => [["#efe8d4", 20.4, i * 5.2, 121.6, 1.4, 4.4, 4.4], ["#efe8d4", 20.4, i * 5.2, 116.6, 1.4, 4.4, 4.4]]),
    ["#050506", 20.8, -9, 131, 2, 13, 12], ["#050506", 20.8, 9, 131, 2, 13, 12], ["#ffffff", 22.2, -9, 131, 1, 2.6, 2.6], ["#ffffff", 22.2, 9, 131, 1, 2.6, 2.6]], J.head));
  o.grin.visible = false;
  o.headPivot.add(o.grin);
  addShadow(o.root);
  return o;
}

// --- chickens ----------------------------------------------------------
// body boxes share one plan so every breed reads as a chicken first
function hen(c) {
  const { a, b = a, comb = "#d8322c", beak = "#f0a030", leg = beak, eye = "#15131a", tail = b, extra = [], bald } = c;
  const o = { root: new THREE.Group(), bodyPivot: new THREE.Group(), headPivot: new THREE.Group(), legL: new THREE.Group(), legR: new THREE.Group() };
  o.root.add(o.bodyPivot, o.legL, o.legR);
  o.bodyPivot.add(o.headPivot);
  o.bodyPivot.add(mesh([
    [a, 0, 0, 34, 44, 34, 28], [b, 4, 0, 24, 34, 28, 10], [a, 14, 0, 46, 22, 26, 14],
    [b, -2, -18.5, 36, 28, 5, 18], [b, -2, 18.5, 36, 28, 5, 18], [a, -6, -20.5, 32, 18, 3, 10], [a, -6, 20.5, 32, 18, 3, 10],
    ...(bald ? [[b, -24, 0, 40, 8, 12, 10]] : [[tail, -24, 0, 46, 10, 20, 20], [tail, -30, 0, 56, 9, 14, 18], [tail, -34, 0, 66, 7, 8, 12]]),
    ...extra.filter((e) => e[7] !== "h").map((e) => e.slice(0, 7)),
  ]));
  const hp = [18, 0, 52];
  at(o.headPivot, hp);
  o.headPivot.add(mesh([
    [a, 18, 0, 58, 14, 16, 16], [a, 20, 0, 72, 20, 20, 18],
    [beak, 33, 0, 71, 8, 8, 5], [beak, 32, 0, 67, 5, 6, 3], [comb, 31, 0, 62, 4, 6, 7],
    ...(comb ? [[comb, 26, 0, 84, 6, 4, 8], [comb, 19, 0, 85, 6, 4, 11], [comb, 12, 0, 83, 6, 4, 7]] : []),
    ["#fffaf0", 26, -10.4, 74, 7, 1.4, 7], ["#fffaf0", 26, 10.4, 74, 7, 1.4, 7], [eye, 27.5, -11.2, 74, 4, 1, 4], [eye, 27.5, 11.2, 74, 4, 1, 4],
    ["#fffaf0", 30.4, -7, 76, 1, 5, 6], ["#fffaf0", 30.4, 7, 76, 1, 5, 6], [eye, 31.2, -6.4, 76, 1, 3, 3.6], [eye, 31.2, 6.4, 76, 1, 3, 3.6],
    ...extra.filter((e) => e[7] === "h").map((e) => e.slice(0, 7)),
  ], hp));
  for (const [k, s] of [["legL", -1], ["legR", 1]]) {
    o[k].add(mesh([[leg, 0, s * 9, 12, 5, 5, 22], [leg, 4, s * 9, 2, 16, 4, 4], [leg, 6, s * 9 - 5, 2, 10, 3, 4], [leg, 6, s * 9 + 5, 2, 10, 3, 4]], [0, s * 9, 22]));
    at(o[k], [0, s * 9, 22]);
  }
  addShadow(o.root, 0.75);
  return o;
}

const grid = (c, n, m, f) => Array.from({ length: n * m }, (_, i) => f(i % n, Math.floor(i / n), c));

export const CHICKENS = [
  { id: "walk", name: "走地雞", line: "今晚行咗兩萬步。", make: () => hen({ a: "#b8683a", b: "#8a4526", tail: "#2f4a3f" }) },
  { id: "white", name: "白切雞", line: "凍冰冰，等緊薑蓉。", make: () => hen({ a: "#f2dfae", b: "#e6cc90", comb: "#e8cf98", bald: true, leg: "#ecd9a0", extra: [["#7fb04a", -4, 0, 49, 24, 20, 3], ["#a9d06a", 0, 6, 51.5, 8, 6, 3], ["#a9d06a", -8, -5, 51.5, 8, 6, 3]] }) },
  { id: "soy", name: "豉油雞", line: "黑超係佢嘅，你唔好掂。", make: () => hen({ a: "#7a3a1c", b: "#5c2812", comb: "#8a4a22", bald: true, leg: "#6e3418", extra: [["#0c0c10", 32, 0, 76, 3, 24, 7, "h"], ["#5a6a90", 33.6, -7, 77, 0.8, 6, 2, "h"], ["#5a6a90", 33.6, 7, 77, 0.8, 6, 2, "h"], ["#0c0c10", 22, -11.5, 77, 20, 1.5, 2, "h"], ["#0c0c10", 22, 11.5, 77, 20, 1.5, 2, "h"]] }) },
  { id: "box", name: "鬥雞", line: "佢問你望乜嘢。", make: () => hen({ a: "#23232c", b: "#b0302a", tail: "#1f6a4a", extra: [["#e23a30", 22, -26, 38, 18, 14, 16], ["#e23a30", 22, 26, 38, 18, 14, 16], ["#f4ead2", 13, -26, 38, 4, 15, 17], ["#f4ead2", 13, 26, 38, 4, 15, 17], ["#e0b34a", 0, 0, 27, 46, 36, 6]] }) },
  { id: "fried", name: "炸雞", line: "仲熱辣辣。", make: () => hen({ a: "#d98a2e", b: "#b8661c", comb: "#c8741f", bald: true, leg: "#f0e2c4", extra: grid("#eeb050", 4, 6, (i, j, c) => [i % 2 ? c : "#a85a18", (i - 1.5) * 10, (j - 2.5) * 6, 49 + ((i + j) % 2) * 2, 6, 5, 5]) }) },
  { id: "waffle", name: "雞蛋仔", line: "外脆內軟，識行路。", make: () => hen({ a: "#efbe62", b: "#dca043", comb: "#c98a30", bald: true, extra: [...grid("#ffdc8a", 4, 3, (i, j, c) => [c, (i - 1.5) * 10, -21, 26 + j * 8, 7, 5, 6]), ...grid("#ffdc8a", 4, 3, (i, j, c) => [c, (i - 1.5) * 10, 21, 26 + j * 8, 7, 5, 6]), ...grid("#ffdc8a", 4, 3, (i, j, c) => [c, (i - 1.5) * 10, (j - 1) * 10, 50, 7, 7, 5])] }) },
  { id: "bowl", name: "雞公碗", line: "隻雞由碗度行咗出嚟。", make: () => hen({ a: "#c8402c", b: "#e0a03a", tail: "#20303a", extra: [["#f4f0e4", 0, 0, 16, 54, 46, 8], ["#f4f0e4", 0, 0, 23, 62, 54, 7], ["#4a8a4a", 31.6, -10, 23, 1, 12, 4], ["#d8455a", 31.8, 6, 23, 1, 9, 6]] }) },
  { id: "neon", name: "霓虹雞", line: "成條街最光嗰隻。", glow: "#ff4ad0", make: () => { const o = hen({ a: "#ff4ad0", b: "#38e8ff", comb: "#ffe04a", beak: "#ffe04a", tail: "#7a5cff" }); o.root.traverse((m) => { if (m.isMesh && m.material === VOXEL_MAT) m.material = lit(new THREE.MeshBasicMaterial({ vertexColors: true })); }); return o; } },
  { id: "frog", name: "田雞", line: "嚴格嚟講，佢唔係雞。", make: () => {
    const o = hen({ a: "#5fa046", b: "#8fc45a", comb: "#5fa046", bald: true, leg: "#4d8a3a", beak: "#5fa046" });
    o.headPivot.clear();
    o.headPivot.add(mesh([["#5fa046", 18, 0, 60, 30, 36, 16], ["#d8e6a0", 33.4, 0, 54, 2, 32, 5], ["#2a4a22", 34, 0, 58, 1.5, 32, 1.6], ["#5fa046", 22, -13, 72, 13, 12, 12], ["#5fa046", 22, 13, 72, 13, 12, 12], ["#f8e88a", 28.8, -13, 73, 1.5, 9, 9], ["#f8e88a", 28.8, 13, 73, 1.5, 9, 9], ["#15131a", 30, -13, 73, 1, 7, 3], ["#15131a", 30, 13, 73, 1, 7, 3]], [18, 0, 52]));
    return o; } },
  { id: "puffer", name: "雞泡魚", line: "嬲到漲晒。", make: () => {
    const o = hen({ a: "#e0c65a", b: "#f2ead0", comb: "#e0c65a", bald: true, leg: "#e8a040" });
    o.bodyPivot.clear();
    const sp = []; for (const x of [-16, 0, 16]) for (const y of [-14, 0, 14]) sp.push(["#8a6a2a", x, y, 77, 3, 3, 8]);
    for (const z of [32, 46, 60]) for (const x of [-14, 4]) for (const s of [-1, 1]) sp.push(["#8a6a2a", x, s * 29, z, 3, 8, 3]);
    o.bodyPivot.add(mesh([["#e0c65a", 0, 0, 52, 48, 50, 44], ["#f4ecd4", 1, 0, 34, 46, 46, 14], ["#d08a2a", -30, 0, 52, 14, 5, 24], ["#d08a2a", 0, -32, 46, 14, 10, 5], ["#d08a2a", 0, 32, 46, 14, 10, 5], ["#fffaf0", 24.5, -14, 60, 2, 13, 13], ["#fffaf0", 24.5, 14, 60, 2, 13, 13], ["#15131a", 26, -12, 60, 1.4, 6, 6], ["#15131a", 26, 12, 60, 1.4, 6, 6], ["#c4503a", 25.5, 0, 46, 3, 12, 8], ["#4a1410", 27.2, 0, 46, 1, 6, 3], ...sp]));
    o.headPivot = new THREE.Group(); o.bodyPivot.add(o.headPivot);
    return o; } },
  { id: "king", name: "雞王", line: "佢話成條街佢睇晒。", make: () => hen({ a: "#f4efe4", b: "#d8b04a", tail: "#a3262c", extra: [["#f0c040", 20, 0, 83, 18, 20, 5, "h"], ["#f0c040", 28, 0, 90, 3, 4, 10, "h"], ["#f0c040", 27, -8, 88, 3, 4, 7, "h"], ["#f0c040", 27, 8, 88, 3, 4, 7, "h"], ["#d8322c", 30, 0, 84, 1, 4, 3, "h"], ["#a3262c", -8, 0, 50, 34, 38, 4], ["#a3262c", -26, 0, 34, 4, 38, 34]] }) },
];
CHICKENS.push({ id: "lamp", name: "燈籠雞", line: "神秘女郎送你嘅，紙紮，唔好食。", lady: true });

// same hen, wrong face
function humanHen() {
  const o = hen({ a: "#c9c2b4", b: "#8f887c", comb: "#7a1f1c", tail: "#3a3638" });
  o.headPivot.clear();
  const s = "#d8b09a";
  o.headPivot.add(mesh([["#c9c2b4", 16, 0, 60, 14, 18, 20], [s, 20, 0, 82, 26, 32, 34], ["#7a1f1c", 20, 0, 104, 20, 6, 10], ["#1d1820", 14, 0, 97, 30, 34, 6],
    ["#fff8e8", 33.4, -8, 86, 1.6, 9, 10], ["#fff8e8", 33.4, 8, 86, 1.6, 9, 10], ["#0a0808", 34.6, -8, 86, 1, 3, 3], ["#0a0808", 34.6, 8, 86, 1, 3, 3],
    ["#a87a68", 34, 0, 80, 3, 5, 5], ["#2a0808", 33.4, 0, 72, 1.6, 24, 8], ...[-8, -4, 0, 4, 8].map((y) => ["#efe4c8", 34.6, y, 74, 1, 3.4, 3.4])], [18, 0, 52]));
  o.root.scale.setScalar(1.35);
  return o;
}
export const giantHen = () => { const o = hen({ a: "#f2ece0", b: "#d8cfbe", tail: "#8a3a2a" }); o.root.scale.setScalar(1.5); return o; };

export function cat() {
  const o = { root: new THREE.Group() };
  o.root.add(mesh([["#4c4656", 0, 0, 24, 40, 15, 15], ["#4c4656", 24, 0, 34, 17, 18, 16], ["#4c4656", 25, -6, 44, 5, 5, 7], ["#4c4656", 25, 6, 44, 5, 5, 7], ["#e8f04a", 33, -5, 36, 1.5, 4, 4], ["#e8f04a", 33, 5, 36, 1.5, 4, 4], ["#4c4656", -26, 0, 36, 6, 5, 28],
    ...[[14, -5], [14, 5], [-14, -5], [-14, 5]].map(([x, y]) => ["#4c4656", x, y, 9, 5, 5, 18])]));
  return o;
}

export function citizen(i) {
  const o = buildVoxelCharacter(i % 7);
  addShadow(o.root);
  return o;
}

// eye: head-height used to frame the kill shot
export const THREATS = {
  ghost: { name: "白衣女鬼", eye: 1.33, make: whiteGhost, bait: "stand" },
  skin: { name: "畫皮", eye: 1.33, make: () => lady("#a3262c", "#e6c26a", true), bait: "stand" },
  fake: { name: "偽人", eye: 1.33, make: () => fakeMan(Math.floor(Math.random() * 7)), bait: "walk" },
  paper: { name: "紙紮人", eye: 1.33, make: paperDoll, bait: "stand" },
  hop: { name: "殭屍", eye: 1.33, make: jiangshi, bait: "stand" },
  henman: { name: "人面雞", eye: 1.12, make: humanHen, bait: "back" },
};

export function dispose(o) { o.root.parent?.remove(o.root); o.root.traverse((m) => { if (m.isMesh && m.geometry !== shadowGeo) m.geometry.dispose(); }); }
