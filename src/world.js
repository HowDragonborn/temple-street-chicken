import * as THREE from "three";
import { TORCH, lit } from "./torch.js";

// Temple Street night market. The street runs along -Z; distance walked p => z = -p.
// All static boxes carry baked lamp light in vertex colours, so phones only draw flat colour.
export const LENGTH = 212;
const CHUNK = 24;
const WALL = 8.4;  // building line; the walk runs between it and the backs of the left stalls
const FRONT = 8.2; // left shopfront plane

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const C = new THREE.Color();
const FACES = [
  { n: [1, 0, 0], v: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]] },
  { n: [0, 1, 0], v: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
  { n: [0, -1, 0], v: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
  { n: [0, 0, 1], v: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { n: [0, 0, -1], v: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] },
];

class Baker {
  constructor() {
    this.lights = new Map();
    this.boxes = [];
    this.glows = [];
    this.pools = [];
  }
  light(x, y, z, hex, power = 1, range = 5, glow = 0.7) {
    const c = new THREE.Color(hex);
    const L = { x, y, z, r: c.r * power, g: c.g * power, b: c.b * power, range };
    for (let k = Math.floor((z - range) / 4); k <= Math.floor((z + range) / 4); k++) {
      if (!this.lights.has(k)) this.lights.set(k, []);
      this.lights.get(k).push(L);
    }
    if (glow) this.glows.push([x, y, z, c.r, c.g, c.b, glow]);
  }
  pool(x, z, w, l, hex, a = 0.5) {
    const c = new THREE.Color(hex);
    this.pools.push([x, z, w, l, c.r * a, c.g * a, c.b * a]);
  }
  box(x, y, z, w, h, d, hex, e = 0) {
    this.boxes.push([x, y, z, w, h, d, hex, e]);
  }
  shade(x, y, z, n) {
    // the walk is lit by the torch alone, so its surfaces keep an even base with less lamp colour
    const back = x < -4.2 && y < 4.5, k = back ? 0.4 : 1;
    let r = back ? 0.4 : 0.035, g = back ? 0.4 : 0.034, b = back ? 0.42 : 0.075;
    const list = this.lights.get(Math.floor(z / 4));
    if (list) {
      for (const L of list) {
        const dx = L.x - x, dy = L.y - y, dz = L.z - z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.001;
        if (d > L.range) continue;
        const nl = Math.max(0.12, (dx * n[0] + dy * n[1] + dz * n[2]) / d);
        const f = (1 - d / L.range) ** 2 * nl * 1.6;
        r += L.r * f * k; g += L.g * f * k; b += L.b * f * k;
      }
    }
    return [r, g, b];
  }
  build(scene, worldMat) {
    const chunks = new Map();
    for (const B of this.boxes) {
      const [x, y, z, w, h, d, hex, e] = B;
      const id = Math.floor(-z / CHUNK);
      if (!chunks.has(id)) chunks.set(id, { p: [], c: [], i: [], n: 0 });
      const k = chunks.get(id);
      C.set(hex);
      for (let f = 0; f < 6; f++) {
        const F = FACES[f];
        if (f === 3 && y - h / 2 < 0.05) continue;
        for (const v of F.v) {
          const px = x + v[0] * w / 2, py = y + v[1] * h / 2, pz = z + v[2] * d / 2;
          k.p.push(px, py, pz);
          if (e) k.c.push(C.r * e, C.g * e, C.b * e);
          else {
            const s = this.shade(px, py, pz, F.n);
            k.c.push(C.r * s[0], C.g * s[1], C.b * s[2]);
          }
        }
        k.i.push(k.n, k.n + 1, k.n + 2, k.n, k.n + 2, k.n + 3);
        k.n += 4;
      }
    }
    const out = [];
    for (const [id, k] of chunks) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(k.p, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(k.c, 3));
      g.setIndex(k.i);
      const m = new THREE.Mesh(g, worldMat);
      m.userData.id = id;
      scene.add(m);
      out.push(m);
    }
    return out;
  }
}

export function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,.55)");
  g.addColorStop(0.5, "rgba(255,255,255,.13)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const FONT = '"Noto Sans HK","PingFang HK","Microsoft JhengHei",sans-serif';

function signTexture({ text, sub, vertical, bg, fg, edge }) {
  const W = vertical ? 160 : 512, H = vertical ? 512 : 160;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.strokeStyle = edge || fg; x.lineWidth = 8;
  x.shadowColor = edge || fg; x.shadowBlur = 16;
  x.strokeRect(12, 12, W - 24, H - 24);
  x.fillStyle = fg; x.shadowColor = fg;
  x.textAlign = "center"; x.textBaseline = "middle";
  const chars = [...text];
  if (vertical) {
    const step = (H - 60) / chars.length, size = Math.min(112, step * 0.92);
    x.font = `900 ${size}px ${FONT}`;
    chars.forEach((ch, i) => x.fillText(ch, W / 2, 30 + step * (i + 0.5) + size * 0.05));
  } else {
    const size = Math.min(sub ? 82 : 104, (W - 60) / chars.length);
    x.font = `900 ${size}px ${FONT}`;
    x.fillText(text, W / 2, sub ? H * 0.42 : H * 0.53);
    if (sub) { x.font = `700 28px ${FONT}`; x.fillText(sub, W / 2, H * 0.78); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Invented shop names only.
const VSIGNS = [
  ["榮記大押", "#2a0508", "#ff4a38", "#ffc04a"], ["好運麻雀", "#06231a", "#46ffa0", "#ff5a4a"],
  ["金鳳茶樓", "#2b0610", "#ffd35c", "#ff3d6e"], ["夜光眼鏡", "#04152d", "#5cc8ff", "#ff7ad9"],
  ["麗都理髮", "#240829", "#ff7ae0", "#6be6ff"], ["廟街雞粥", "#2c1203", "#ffb03a", "#ff4a38"],
  ["順德蛇羹", "#05240f", "#7dff7a", "#ffd35c"], ["大雄唱片", "#08122e", "#7fa8ff", "#ff5a4a"],
];
const HSIGNS = [
  ["煲仔飯", "即叫即煲", "#2c1203", "#ffc04a", "#ff4a38"], ["財記海鮮", "大排檔", "#04212b", "#5cf0ff", "#ff7ad9"],
  ["百貨平賣", "樣樣十蚊", "#2a0508", "#ffe08a", "#ff4a38"], ["涼茶舖", "廿四味", "#05240f", "#8dff9a", "#ffd35c"],
  ["勝利波鞋", "", "#08122e", "#9dbcff", "#ff5a4a"], ["雀仔玩具", "", "#240829", "#ff9ae8", "#6be6ff"],
  ["雞記燒臘", "斬料", "#2a0508", "#ffd35c", "#ff4a38"], ["大光電器", "", "#04152d", "#8fe0ff", "#ffd35c"],
];

export function buildWorld(scene) {
  const R = rng(1997);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const K = new Baker();
  const signs = [];
  const steam = [];
  const vendors = [];
  const bulb = "#ffc27a";

  // --- shopfronts behind the left stalls: what you look into all night --
  const keepers = [];
  let bag = [];
  const b = (d, y, z, dd, h, w, hex, e = 0) => K.box(-(FRONT + d), y, z, dd, h, w, hex, e); // d = metres into the shop
  function shop(z0, W) {
    if (!bag.length) { bag = [0, 1, 2, 3, 4, 5, 6, 7, 8]; for (let i = 8; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
    const kind = bag.pop(), cz = z0 - W / 2, z1 = z0 - W, h = HSIGNS[kind === 8 ? Math.floor(R() * 6) : kind];
    const span = (n, f, m = 0.35) => { for (let i = 0; i < n; i++) f(z0 - m - ((W - m * 2) * (i + 0.5)) / n, i); };
    // fascia, low enough to read from the pavement
    const fw = Math.min(W - 0.3, 3.7), fh = fw * 0.23;
    b(-0.32, 2.98, cz, 0.12, fh + 0.1, fw + 0.1, "#15131a");
    signs.push({ kind: "f", side: -1, def: h, x: -(FRONT - 0.4), y: 2.98, z: cz, w: fw, h: fh, base: kind === 8 ? 0.3 : 0.9 });
    b(0.2, 1.3, z0 + 0.02, 0.5, 2.6, 0.12, "#b7ab98"); b(0.2, 1.3, z1 - 0.02, 0.5, 2.6, 0.12, "#b7ab98");
    if (kind === 8) { // closed for the night
      for (let i = 0; i < 9; i++) b(0.1 + (i % 2) * 0.05, 0.16 + i * 0.29, cz, 0.1, 0.27, W, "#6f8794");
      b(0.0, 1.35, cz + 0.5, 0.03, 0.7, 0.5, "#e8dcc0"); b(-0.02, 1.45, cz + 0.5, 0.03, 0.3, 0.36, "#c23a34");
      K.light(-(FRONT - 1.4), 2.6, cz, "#9fc4ff", 0.8, 4.5, 0);
    } else {
      const wall = ["#bcd8c8", "#9ec8d8", "#ffe2b0", "#8fc0a0", "#dfe4ea", "#f0c8dc", "#ffd9b0", "#5f7898"][kind], lamp = kind === 1 || kind === 7 ? "#bfe6ff" : "#ffdca8";
      b(3.05, 1.4, cz, 0.1, 2.8, W, wall, kind === 7 ? 0.2 : 0.42);
      for (const q of [z0 - 0.02, z1 + 0.02]) for (let d = 0.6; d < 3; d += 0.8) b(d, 1.4, q, 0.8, 2.8, 0.06, wall);
      for (let d = 0.3; d < 3; d += 0.6) for (let q = z0 - 0.3, i = 0; q > z1; q -= 0.6, i++) b(d + 0.1, 0.01, q, 0.59, 0.06, 0.59, (i + Math.round(d / 0.6)) % 2 ? "#a89c8c" : "#7d8288");
      b(1.5, 2.72, cz, 3.0, 0.08, W, "#8f8a80"); b(1.3, 2.64, cz, 0.12, 0.05, W * 0.6, "#fff4d8", 1.5);
      K.light(-(FRONT + 1.1), 2.35, cz, lamp, 1.5, 5, 0.5);
      K.light(-(FRONT - 1.3), 2.3, cz, lamp, 1.0, 4.4, 0);
      if (kind === 0) { // claypot rice: tables, stools, menu strips
        span(Math.round(W / 1.5), (q) => { b(1.3, 0.72, q, 0.8, 0.05, 0.8, "#efe8d8"); b(1.3, 0.36, q, 0.08, 0.7, 0.08, "#8f9498"); b(1.3, 0.82, q, 0.3, 0.14, 0.3, "#8a5a3c"); b(0.65, 0.23, q, 0.34, 0.46, 0.34, "#d8453a"); b(2.0, 0.23, q, 0.34, 0.46, 0.34, "#3a78c2"); steam.push([-(FRONT + 1.3), 0.95, q]); });
        span(Math.round(W / 0.42), (q, i) => { b(2.97, 1.95, q, 0.04, 0.75, 0.26, i % 2 ? "#ffe08a" : "#e8574a", 0.6); b(2.94, 1.95, q, 0.02, 0.5, 0.05, "#2a1a14"); });
      } else if (kind === 1) { // live seafood tanks
        for (const y of [0.55, 1.35]) span(Math.max(2, Math.round(W / 1.2)), (q) => { b(0.75, y, q, 0.7, 0.6, 1.0, "#3fb8d0", 0.55); b(0.75, y - 0.36, q, 0.8, 0.08, 1.1, "#c8d0d4"); b(0.75, y + 0.33, q, 0.8, 0.05, 1.1, "#c8d0d4"); for (let i = 0; i < 4; i++) b(0.38, y - 0.18 + R() * 0.4, q - 0.4 + R() * 0.8, 0.05, 0.09, 0.2, pick(["#ff8a4a", "#f0e0c0", "#d8483a", "#3a5a6a"]), 0.8); });
        span(Math.round(W / 0.7), (q) => b(-0.25, 0.14, q, 0.45, 0.28, 0.55, pick(["#d8453a", "#3a78c2", "#e8e4da"])));
      } else if (kind === 2) { // everything for ten dollars
        for (let l = 0; l < 5; l++) { b(2.6, 0.3 + l * 0.5, cz, 0.6, 0.05, W - 0.3, "#8a6a4a"); span(Math.round(W / 0.42), (q) => { const t = 0.2 + R() * 0.2; b(2.5, 0.33 + l * 0.5 + t / 2, q, 0.36, t, 0.32, pick(["#c94f3c", "#e0a63a", "#3f8f7a", "#e8e0d0", "#4a6fa8", "#d88ab0"])); }); }
        span(Math.round(W / 0.5), (q) => { b(0.6, 0.35, q, 0.7, 0.7, 0.46, "#c8b48c"); b(0.55, 0.78, q, 0.5, 0.18, 0.36, pick(["#e8574a", "#f0b23c", "#58a86a", "#4a86c9"])); });
      } else if (kind === 3) { // herbal tea: urns and bowls
        b(0.6, 0.5, cz, 0.7, 1.0, W - 0.9, "#7a4a2c"); b(0.6, 1.02, cz, 0.8, 0.05, W - 0.8, "#e8d8b0");
        span(Math.round(W / 0.34), (q) => { b(0.35, 1.09, q, 0.18, 0.08, 0.18, "#f0ead8"); b(0.35, 1.13, q, 0.14, 0.02, 0.14, "#3a2012"); });
        span(3, (q) => { b(1.7, 1.2, q, 0.6, 0.8, 0.6, "#e0a03a"); b(1.7, 1.7, q, 0.4, 0.2, 0.4, "#ffc85a"); b(1.7, 1.86, q, 0.12, 0.12, 0.12, "#ffe08a"); b(1.38, 1.0, q, 0.12, 0.08, 0.08, "#ffe08a"); b(1.7, 0.4, q, 0.7, 0.8, 0.7, "#6a3a24"); steam.push([-(FRONT + 1.7), 1.95, q]); });
      } else if (kind === 4) { // trainers, wall to wall
        for (let l = 0; l < 5; l++) { b(2.7, 0.45 + l * 0.44, cz, 0.4, 0.04, W - 0.3, "#f0f0f0"); span(Math.round(W / 0.44), (q) => { const c = pick(["#f4f4f4", "#e23a30", "#3a78d8", "#2a2a34", "#f0c23a", "#4ab07a"]); for (const o of [-0.08, 0.08]) { b(2.6, 0.51 + l * 0.44, q + o, 0.3, 0.05, 0.11, "#fff"); b(2.62, 0.57 + l * 0.44, q + o, 0.26, 0.08, 0.1, c); b(2.7, 0.64 + l * 0.44, q + o, 0.12, 0.08, 0.1, c); } }); }
        b(1.2, 0.24, cz, 0.45, 0.44, W * 0.5, "#c23a34"); span(3, (q) => b(0.4, 0.2 + R() * 0.1, q, 0.4, 0.4, 0.5, "#e88a3a"));
      } else if (kind === 5) { // bird cages and toys
        span(Math.round(W / 0.8), (q, i) => { const y = 2.0 - (i % 2) * 0.22; b(0.4, y + 0.36, q, 0.02, 0.4, 0.02, "#8a6a3a"); for (let k = -2; k <= 2; k++) { b(0.24, y, q + k * 0.1, 0.02, 0.42, 0.02, "#d8a850"); b(0.56, y, q + k * 0.1, 0.02, 0.42, 0.02, "#d8a850"); } b(0.4, y + 0.22, q, 0.38, 0.04, 0.46, "#a8783a"); b(0.4, y - 0.22, q, 0.38, 0.04, 0.46, "#a8783a"); b(0.4, y - 0.08, q, 0.12, 0.16, 0.14, pick(["#ffd83a", "#6ad04a", "#5ab8f0"]), 0.9); });
        for (let l = 0; l < 3; l++) span(Math.round(W / 0.5), (q) => { const c = pick(["#ff9ac0", "#9adcf0", "#ffe08a", "#c8a0f0", "#8ae0a0"]); b(1.6 + l * 0.45, 0.35 + l * 0.4, q, 0.44, 0.3 + l * 0.8, 0.46, "#a86a9a"); b(1.55 + l * 0.45, 0.68 + l * 0.8, q, 0.28, 0.34, 0.3, c); for (const o of [-0.1, 0.1]) b(1.55 + l * 0.45, 0.9 + l * 0.8, q + o, 0.1, 0.12, 0.09, c); });
      } else if (kind === 6) { // roast meats: a row of hanging chickens
        b(0.5, 0.5, cz, 0.8, 1.0, W - 1.0, "#e8e4da"); b(0.5, 1.03, cz, 0.9, 0.06, W - 0.9, "#aeb6b8"); b(0.5, 1.12, cz + 0.6, 0.5, 0.12, 0.5, "#a8743a"); b(0.4, 1.3, cz + 0.6, 0.03, 0.24, 0.36, "#d8dee0");
        b(0.3, 2.28, cz, 0.05, 0.05, W - 0.9, "#d8dee0");
        span(Math.round(W / 0.42), (q) => { const c = pick(["#a8481c", "#8a3414", "#c8742a", "#e0b060"]); b(0.3, 2.18, q, 0.03, 0.16, 0.03, "#d8dee0"); b(0.3, 2.02, q, 0.09, 0.2, 0.09, c); b(0.24, 2.1, q, 0.14, 0.1, 0.1, c); b(0.3, 1.76, q, 0.24, 0.34, 0.26, c); b(0.3, 1.55, q - 0.07, 0.08, 0.16, 0.07, c); b(0.3, 1.55, q + 0.07, 0.08, 0.16, 0.07, c); }, 0.6);
        span(3, (q) => b(0.45, 2.45, q, 0.14, 0.12, 0.3, "#ff7a3a", 1.5)); K.light(-(FRONT - 0.2), 2.4, cz, "#ff8a4a", 1.3, 3.4, 0.5);
      } else { // second-hand televisions
        for (let l = 0; l < 3; l++) span(Math.round(W / 0.8), (q) => { b(1.5, 0.42 + l * 0.7, q, 0.6, 0.62, 0.72, pick(["#4a3a30", "#2c2c34", "#b8b0a0"])); b(1.18, 0.46 + l * 0.7, q + 0.07, 0.04, 0.44, 0.48, pick(["#7ad0ff", "#a8e8ff", "#5a78e0", "#d8f0ff", "#58607a"]), 0.9); b(1.18, 0.5 + l * 0.7, q - 0.27, 0.04, 0.08, 0.08, "#e8d8a0"); });
        span(4, (q) => b(0.4, 0.3, q, 0.5, 0.56, 0.5, "#b08a5a"));
      }
    }
    // pavement clutter against the pier, and a doorstep shrine
    b(-0.22, 0.17, z0 - 0.3, 0.34, 0.34, 0.34, pick(["#d8453a", "#3a78c2", "#c8b48c", "#6a8a5a"]));
    if (R() < 0.5) b(-0.22, 0.5, z0 - 0.3, 0.28, 0.32, 0.28, pick(["#4f8a55", "#e0a63a", "#e8e0d0"]));
    if (R() < 0.6) { const q = z1 + 0.28; b(-0.08, 0.2, q, 0.2, 0.4, 0.34, "#a8241e"); b(-0.19, 0.22, q, 0.03, 0.22, 0.2, "#ffc85a", 0.9); for (const o of [-0.1, 0.1]) b(-0.24, 0.12, q + o, 0.05, 0.12, 0.05, "#ff4a2a", 1.5); K.glows.push([-(FRONT - 0.3), 0.25, q, 1, 0.3, 0.1, 0.5]); }
    else if (kind !== 8) keepers.push({ x: -(FRONT - 0.45), z: z1 + 0.55 });
    K.pool(-(FRONT - 1.4), cz, 2.6, W, kind === 1 || kind === 7 ? "#7ac8f0" : kind === 8 ? "#5a78b0" : "#ffb060", 0.3);
  }
  function stairwell(z0, W) { // the way up to the flats, badly lit
    const cz = z0 - W / 2;
    for (let i = 0; i < 9; i++) b(0.5 + i * 0.28, 0.1 + i * 0.2, cz, 0.3, 0.2 + i * 0.02, W, i % 2 ? "#6a6e70" : "#5c6062");
    b(3.05, 1.6, cz, 0.1, 3.2, W, "#2a3434"); b(0.2, 2.5, cz, 0.3, 0.3, W, "#46605a");
    b(-0.02, 2.5, cz, 0.05, 0.2, 0.5, "#d8f0d0", 0.7);
    for (let i = 0; i < 6; i++) b(-0.02, 1.2 + Math.floor(i / 2) * 0.2, z0 + 0.06 - (i % 2) * 0.12, 0.05, 0.16, 0.1, "#9aa6a8");
    K.light(-(FRONT + 0.9), 2.3, cz, "#a8f0c0", 0.7, 3, 0.35);
  }

  // --- buildings -------------------------------------------------------
  const WALLS = ["#b98f86", "#8fa79a", "#c2aa7f", "#9c93a8", "#b7b0a2", "#a77f6b", "#7f97a6"];
  for (const side of [-1, 1]) {
    let z = 10, n = 0;
    while (z > -LENGTH + 4) {
      const len = 8 + Math.floor(R() * 4) * 1.4;
      const cz = z - len / 2, x0 = side * WALL;
      const wall = pick(WALLS), floors = 4 + Math.floor(R() * 3), fh = 3.1;
      const trim = pick(["#e4d9c2", "#6f7f86", "#d7c6b4"]);
      // ground floor shop: piers, lit back room, goods, shutter on some
      const open = R() < 0.55;
      K.box(x0 + side * 0.2, 1.75, z - 0.25, 0.7, 3.5, 0.5, wall);
      K.box(x0 + side * 0.2, 1.75, z - len + 0.25, 0.7, 3.5, 0.5, wall);
      K.box(x0, 3.25, cz, 1.0, 0.6, len, trim);
      if (side < 0) {
        const w = (len - 2.2) / 2; // shop, stairwell, shop
        shop(z - 0.5, w); stairwell(z - 0.5 - w, 1.2); shop(z - 1.7 - w, w);
      } else if (open) {
        const tint = pick(["#fff0cf", "#ffd9a0", "#cfeaff"]);
        K.box(x0 + side * 2.2, 1.5, cz, 0.1, 3, len - 1, tint, 0.5);
        for (let l = 0; l < 4; l++) { // stocked shelves
          K.box(x0 + side * 1.85, 0.5 + l * 0.62, cz, 0.55, 0.05, len - 1.2, "#8a6a4a");
          for (let q = z - 0.9; q > z - len + 0.9; q -= 0.52) if (R() < 0.85) {
            const h = 0.22 + R() * 0.26;
            K.box(x0 + side * 1.8, 0.53 + l * 0.62 + h / 2, q, 0.36, h, 0.4, pick(["#c94f3c", "#e0a63a", "#3f8f7a", "#e8e0d0", "#4a6fa8"]));
          }
        }
        K.light(x0 - side * 0.4, 2.4, cz, tint, 0.9, 5, 0);
      } else {
        const sh = pick(["#5c7684", "#7a6a58", "#55705f"]);
        for (let i = 0; i < 9; i++) K.box(x0 + side * (0.18 + (i % 2) * 0.05), 0.2 + i * 0.33, cz, 0.1, 0.31, len - 1, sh);
      }
      const cols = Math.max(3, Math.round((len - 0.8) / 2.3)), step = len / cols;
      for (let f = 0; f < floors; f++) {
        const y = 3.55 + f * fh;
        K.box(x0, y + 0.45, cz, 0.7, 0.9, len, wall);          // spandrel
        K.box(x0 - side * 0.1, y + fh - 0.12, cz, 0.95, 0.24, len + 0.05, trim); // slab lip
        K.box(x0 + side * 0.5, y + 1.8, cz, 0.12, 2.0, len, "#1a1c26");
        for (let c = 0; c <= cols; c++) K.box(x0, y + 1.9, z - c * step, 0.68, 2.0, 0.42, wall);
        for (let c = 0; c < cols; c++) {
          const wz = z - (c + 0.5) * step;
          const lit = R() < 0.42;
          K.box(x0 + side * 0.36, y + 1.8, wz, 0.08, 1.6, step - 0.55, lit ? pick(["#ffcf8a", "#ffe3b0", "#bfe4ff", "#ff9f7a"]) : "#26303f", lit ? 0.55 + R() * 0.3 : 0);
          K.box(x0 + side * 0.2, y + 1.8, wz, 0.08, 1.7, 0.07, "#d6d2c6");
          K.box(x0 + side * 0.2, y + 2.05, wz, 0.08, 0.07, step - 0.5, "#d6d2c6");
          const q = R();
          if (q < 0.35) { // air conditioner on a bracket
            K.box(x0 - side * 0.58, y + 0.75, wz + 0.3, 0.55, 0.42, 0.72, "#d9d6cc");
            K.box(x0 - side * 0.87, y + 0.75, wz + 0.2, 0.03, 0.3, 0.36, "#6b6f73");
          } else if (q < 0.55) { // clothes poles
            for (let j = 0; j < 4; j++) K.box(x0 - side * (0.6 + j * 0.3), y + 1.2 - (j % 2) * 0.1, wz, 0.24, 0.6, 0.05, pick(["#d5574a", "#e9e2d2", "#5f8fb5", "#e0b54e", "#7fa58a"]));
            K.box(x0 - side * 1.05, y + 1.55, wz, 1.4, 0.04, 0.04, "#c9c3b5");
          } else if (q < 0.7) { // window cage with plants
            K.box(x0 - side * 0.6, y + 1.0, wz, 0.55, 0.06, step - 0.7, "#8a8f94");
            for (let j = -1; j < 2; j++) K.box(x0 - side * 0.6, y + 1.2, wz + j * 0.4, 0.26, 0.36, 0.26, pick(["#4f8a55", "#6aa35a", "#c25a4a"]));
          }
        }
      }
      K.box(x0 - side * 0.05, 3.5 + floors * fh + 0.4, cz, 0.9, 0.8, len, trim);
      K.box(x0 - side * 0.45, 5 + floors * 1.5, z - 0.35, 0.14, floors * fh, 0.14, "#6d6a62");
      if (side > 0) { // shop fascia, read from across the aisle
        const h = pick(HSIGNS), fw = Math.min(len - 1.2, 5.2), fx = x0 - side * 0.72;
        signs.push({ kind: "f", side, def: h, x: fx - side * 0.07, y: 4.15, z: cz, w: fw, h: fw * 0.27, base: 0.85 });
        K.box(fx, 4.15, cz, 0.12, fw * 0.27 + 0.1, fw + 0.1, "#15131a");
        K.light(fx - side * 1.2, 3.9, cz, h[3], 1.1, 6, 0);
      }
      // projecting neon
      if (n % 1 === 0 && R() < 0.9) {
        const s = VSIGNS[Math.floor(R() * VSIGNS.length)];
        const sy = 5.6 + R() * 2.4, sx = side * (6.0 + R() * 0.5), sz = z - 1.4 - R() * 2;
        signs.push({ kind: "v", def: s, x: sx, y: sy, z: sz, w: 1.15, h: 3.7, base: 0.55 + R() * 0.45 });
        K.box(sx, sy, sz, 1.2, 3.75, 0.24, "#15131a");
        K.box(side * 7.4, sy + 1.5, sz, 1.6, 0.08, 0.08, "#4a4a50");
        K.box(side * 7.4, sy - 1.5, sz, 1.6, 0.08, 0.08, "#4a4a50");
        K.light(sx, sy, sz + 1.2, s[2], 1.5, 8, 0);
        K.light(sx, sy, sz - 1.2, s[2], 1.0, 8, 0);
        K.glows.push([sx, sy, sz, ...new THREE.Color(s[2]).toArray(), 3.2]);
        K.pool(side * 1.1, sz + 2, 2.6, 7, s[2], 0.36);
      }
      z -= len; n++;
    }
  }

  // --- market stalls ---------------------------------------------------
  const CLOTH = [["#c23a34", "#e8dfcc"], ["#2f6fae", "#e8dfcc"], ["#2f8a63", "#e8dfcc"], ["#c9902f", "#8a2f2a"], ["#8a3f78", "#e8cfa8"]];
  function stall(side, z, zone) {
    const L = 2.9, x = side * 2.95, cl = pick(CLOTH);
    for (const dz of [-1, 1]) for (const dx of [-1, 1]) K.box(x + dx * 0.98, 1.2, z + dz * 1.32, 0.07, 2.4, 0.07, "#b9bcc0");
    for (let i = 0; i < 6; i++) { // striped canopy, two pitches
      const zz = z - L / 2 + (i + 0.5) * L / 6, col = cl[i % 2];
      K.box(x - side * 0.62, 2.42, zz, 1.1, 0.07, L / 6, col);
      K.box(x + side * 0.5, 2.6, zz, 1.2, 0.07, L / 6, col);
      K.box(x - side * 1.17, 2.32 - (i % 2) * 0.05, zz, 0.05, 0.24, L / 6, col);
    }
    if (zone === "food") {
      K.box(x + side * 0.35, 0.45, z, 0.9, 0.9, 2.3, "#aeb6b8");
      K.box(x + side * 0.35, 0.93, z, 1.0, 0.06, 2.4, "#d9dedd");
      for (let i = -1; i < 2; i++) { // claypots over a burner
        K.box(x + side * 0.2, 1.07, z + i * 0.7, 0.46, 0.22, 0.46, "#8a5a3c");
        K.box(x + side * 0.2, 1.22, z + i * 0.7, 0.36, 0.08, 0.36, "#4a3226");
        K.box(x + side * 0.2, 0.98, z + i * 0.7, 0.3, 0.03, 0.3, "#ff7a2a", 1.4);
        steam.push([x + side * 0.2, 1.35, z + i * 0.7]);
      }
      // folding table and stools on the aisle side
      const tx = side * 2.25;
      K.box(tx, 0.7, z - 0.1, 0.72, 0.05, 1.3, "#e9e4d6");
      K.box(tx, 0.35, z - 0.1, 0.08, 0.7, 0.08, "#8f9498");
      for (const dz of [-0.4, 0.35]) {
        K.box(tx, 0.77, z + dz, 0.2, 0.09, 0.2, "#e8f0f0");
        K.box(tx + 0.18, 0.78, z + dz + 0.1, 0.03, 0.03, 0.3, "#c9803a");
      }
      for (const dz of [-1.05, 0.9]) K.box(tx, 0.24, z + dz, 0.36, 0.48, 0.36, pick(["#d8453a", "#3a78c2"]));
      K.light(x, 2.1, z, "#ffd9a6", 1.5, 5.5, 0.9);
    } else if (zone === "fortune") {
      K.box(x - side * 0.2, 0.42, z, 0.9, 0.84, 1.7, "#7c2230");
      K.box(x - side * 0.2, 0.86, z, 1.0, 0.05, 1.8, "#c9a14a");
      K.box(x - side * 0.3, 1.0, z + 0.5, 0.2, 0.26, 0.2, "#e0b050");
      for (let i = 0; i < 5; i++) K.box(x - side * 0.3 + (i - 2) * 0.03, 1.2, z + 0.5 + (i % 2) * 0.05, 0.02, 0.24, 0.02, "#d8402f");
      K.box(x - side * 0.25, 0.92, z - 0.35, 0.34, 0.05, 0.5, "#efe6cf");
      K.box(x + side * 0.8, 1.35, z, 0.05, 1.7, 2.3, "#5a1822");
      signs.push({ kind: "x", def: R() < 0.5 ? ["掌相", "#efe2bd", "#9a1c1c", "#9a1c1c"] : ["問米", "#efe2bd", "#1b1b1b", "#9a1c1c"], x: x + side * 0.76, y: 1.45, z, w: 1.5, h: 1.5, side, base: 0.35 });
      K.light(x - side * 0.3, 1.9, z, "#ff6a45", 1.4, 5, 0.8);
    } else {
      K.box(x, 0.4, z, 1.7, 0.8, 2.55, cl[0]);
      K.box(x, 0.82, z, 1.8, 0.06, 2.65, "#e6dcc6");
      const kind = Math.floor(R() * 5);
      const pal = [["#e8574a", "#f0b23c", "#58a86a", "#4a86c9", "#e9e2d2"], ["#d8b35a", "#e8e4da", "#3a3a44", "#a8b4ba"], ["#ef8a3a", "#d83f38", "#9cc04a", "#f2d04a"], ["#ff9ac0", "#9adcf0", "#ffe08a", "#c8a0f0"], ["#e8e8e8", "#d83f38", "#2f4f8f", "#222"]][kind];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
        const h = 0.08 + R() * (kind === 3 ? 0.32 : 0.2);
        K.box(x + (j - 1.5) * 0.4, 0.85 + h / 2, z + (i - 2.5) * 0.41, 0.28 + R() * 0.08, h, 0.3 + R() * 0.07, pick(pal));
      }
      for (let i = 0; i < 6; i++) { // hanging goods
        const zz = z + (i - 2.5) * 0.42;
        K.box(x + side * 0.92, 1.72, zz, 0.06, 0.62, 0.34, pick(pal));
        if (R() < 0.55) K.box(x - side * 0.98, 2.05, zz, 0.16, 0.26, 0.16, pick(pal));
      }
      K.light(x - side * 0.5, 2.05, z + 0.7, bulb, 1.15, 4.6, 0.75);
      K.light(x - side * 0.5, 2.05, z - 0.7, bulb, 1.15, 4.6, 0.75);
      K.box(x - side * 0.5, 2.05, z + 0.7, 0.1, 0.13, 0.1, "#ffe2b0", 1.6);
      K.box(x - side * 0.5, 2.05, z - 0.7, 0.1, 0.13, 0.1, "#ffe2b0", 1.6);
    }
    K.pool(side * 1.2, z, 2.4, 3.6, zone === "fortune" ? "#ff5a3a" : "#ffb060", 0.26);
    vendors.push({ x: side * (zone === "food" ? 4.05 : 4.2), z, side, zone });
  }
  for (const side of [-1, 1]) {
    let i = 0;
    for (let z = -13 - (side > 0 ? 1.4 : 0); z > -LENGTH + 16; z -= 3.35, i++) {
      if (i % 7 === 6) continue; // side lane gap
      const p = -z;
      stall(side, z, p > 72 && p < 128 ? "food" : p > 146 && i % 3 !== 0 ? "fortune" : "goods");
      if (i % 4 === 2) {
        const h = pick(HSIGNS);
        signs.push({ kind: "f", side, def: h, x: side * 1.68, y: 2.72, z, w: 2.0, h: 0.62, base: 0.8 });
        K.box(side * 1.74, 2.72, z, 0.1, 0.68, 2.06, "#15131a");
        K.light(side * 2.8, 3.1, z + 2, h[3], 0.9, 5, 0);
      }
    }
  }

  // --- overhead: lantern strings ---------------------------------------
  for (let z = -16; z > -LENGTH + 6; z -= 6.5) {
    for (let i = -4; i <= 4; i++) {
      const y = 4.35 - Math.cos((i / 4) * 1.3) * 0.75 + 0.2;
      K.box(i * 1.1, y + 0.3, z, 1.12, 0.02, 0.02, "#2a2a30");
      if (i % 2 === 0) {
        K.box(i * 1.1, y, z, 0.34, 0.36, 0.34, "#ff3d2a", 0.95);
        K.box(i * 1.1, y + 0.2, z, 0.2, 0.06, 0.2, "#ffc85a", 0.9);
        K.box(i * 1.1, y - 0.2, z, 0.2, 0.06, 0.2, "#ffc85a", 0.9);
        K.box(i * 1.1, y - 0.36, z, 0.05, 0.24, 0.05, "#ffb040", 0.7);
        K.glows.push([i * 1.1, y, z, 1, 0.16, 0.08, 1.1]);
      }
    }
    K.light(0, 3.4, z, "#ff6a48", 0.85, 6.5, 0);
  }

  // --- entrance paifang ------------------------------------------------
  const gz = -9;
  for (const x of [-4.6, -2.5, 2.5, 4.6]) {
    K.box(x, 2.6, gz, 0.5, 5.2, 0.5, "#c8342b");
    K.box(x, 0.35, gz, 0.8, 0.7, 0.8, "#cfc8b8");
    K.box(x, 4.7, gz, 0.62, 0.3, 0.62, "#e0b34a");
  }
  K.box(0, 5.15, gz, 10.4, 0.4, 0.5, "#2c7a62");
  K.box(0, 5.0, gz + 0.02, 10.0, 0.12, 0.56, "#e0b34a");
  K.box(0, 6.1, gz, 5.2, 1.5, 0.36, "#9c2620");
  for (const [cx, w, y] of [[0, 6.6, 7.1], [-4.4, 3.2, 5.7], [4.4, 3.2, 5.7]]) { // tiled roofs
    for (let r = 0; r < 4; r++) {
      const ww = w - r * 0.5;
      K.box(cx, y + r * 0.2, gz, ww, 0.2, 1.7 - r * 0.4, r % 2 ? "#2f8f6a" : "#37a67a");
    }
    for (const s of [-1, 1]) { K.box(cx + s * (w / 2), y + 0.16, gz, 0.3, 0.3, 0.4, "#e0b34a"); K.box(cx + s * (w / 2 + 0.1), y + 0.36, gz, 0.2, 0.2, 0.3, "#e0b34a"); }
    for (let i = 0; i < w / 0.4; i++) K.box(cx - w / 2 + 0.2 + i * 0.4, y - 0.08, gz + 0.86, 0.18, 0.14, 0.08, "#ffd27a", 0.8);
  }
  signs.push({ kind: "h", def: ["廟街", "TEMPLE STREET", "#7a1712", "#ffe08a", "#ffc04a"], x: 0, y: 6.1, z: gz + 0.2, w: 4.7, h: 1.42, base: 1 });
  K.light(0, 5.2, gz + 2.6, "#ffc070", 2.6, 11, 0);
  K.light(-4, 4.4, gz + 1.8, "#ff6a48", 1.4, 8, 0);
  K.light(4, 4.4, gz + 1.8, "#ff6a48", 1.4, 8, 0);
  for (const x of [-3.5, 3.5]) { K.box(x, 4.2, gz, 0.7, 0.75, 0.7, "#ff3d2a", 1); K.box(x, 4.62, gz, 0.4, 0.1, 0.4, "#ffc85a", 1); K.box(x, 3.78, gz, 0.4, 0.1, 0.4, "#ffc85a", 1); K.glows.push([x, 4.2, gz, 1, 0.16, 0.08, 2.4]); }

  // --- Tin Hau temple and banyan at the far end ------------------------
  const tz = -LENGTH - 9;
  K.box(0, 0.25, tz, 13, 0.5, 6, "#a9a498");
  K.box(0, 0.12, tz + 3.4, 6, 0.24, 1, "#b9b4a8");
  for (const s of [-1, 1]) {
    K.box(s * 4.2, 2.3, tz, 4.2, 3.6, 4, "#7f8f8a");
    for (let i = 0; i < 9; i++) K.box(s * 4.2, 0.7 + i * 0.4, tz + 2.02, 4.2, 0.03, 0.03, "#c8c4b4");
    K.box(s * 2.0, 2.3, tz + 2.3, 0.4, 3.6, 0.4, "#a8241e");
    K.box(s * 3.1, 2.7, tz + 2.1, 0.9, 0.95, 0.9, "#ff3d2a", 1); K.glows.push([s * 3.1, 2.7, tz + 2.3, 1, 0.16, 0.08, 2.2]);
  }
  K.box(0, 2.0, tz - 1.6, 4.2, 3.2, 0.2, "#5c1512");
  K.box(0, 1.8, tz - 1.4, 1.5, 2.0, 0.3, "#e8b24a", 0.9);
  K.box(0, 1.6, tz - 1.2, 0.7, 1.3, 0.3, "#b8281f", 1);
  K.box(0, 1.0, tz + 0.8, 1.8, 0.8, 0.8, "#8a1f1a");
  for (let i = 0; i < 7; i++) { K.box(-0.6 + i * 0.2, 1.6, tz + 0.8, 0.03, 0.45, 0.03, "#c04a30"); K.box(-0.6 + i * 0.2, 1.84, tz + 0.8, 0.05, 0.05, 0.05, "#ff8a3a", 1.8); }
  for (let r = 0; r < 6; r++) K.box(0, 4.2 + r * 0.24, tz, 14 - r * 0.9, 0.24, 6.2 - r * 0.85, r % 2 ? "#2f8f6a" : "#37a67a");
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.box(s * (4.4 + i * 0.35), 5.7 + i * 0.22, tz, 0.5, 0.3, 0.4, "#e0b34a");
  signs.push({ kind: "h", def: ["天后廟", "", "#6d1410", "#ffe08a", "#ffc04a"], x: 0, y: 3.65, z: tz + 2.4, w: 3.0, h: 0.94, base: 1 });
  K.light(0, 2.6, tz + 1.5, "#ffb45a", 3, 10, 0);
  K.light(0, 3.6, tz + 4.5, "#ff7a48", 1.6, 9, 0);
  for (const s of [-1, 1]) {
    const bx = s * 6.2, bz = -LENGTH - 1.5;
    K.box(bx, 1.8, bz, 0.9, 3.6, 0.9, "#6a5342");
    for (let i = 0; i < 26; i++) {
      const a = R() * 6.28, r = R() * 2.8;
      K.box(bx + Math.cos(a) * r, 4 + R() * 2.4, bz + Math.sin(a) * r, 1.2, 0.8, 1.2, pick(["#3f6f45", "#4d8250", "#35603f"]));
      if (i % 2) K.box(bx + Math.cos(a) * r, 3.1, bz + Math.sin(a) * r, 0.05, 1.8, 0.05, "#7a624c");
    }
  }

  // --- paving ----------------------------------------------------------
  for (let z = 12; z > -LENGTH - 8; z -= 0.8) for (let i = -11; i < 11; i++) {
    const v = R();
    K.box((i + 0.5) * 0.8, -0.05, z - 0.4, 0.785, 0.1, 0.785, Math.abs(i + 0.5) > 2.2 ? (v < 0.5 ? "#77757c" : "#6d6b73") : v < 0.2 ? "#8d6a5e" : v < 0.6 ? "#85838b" : "#7b7982");
  }

  const worldMat = lit(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const chunks = K.build(scene, worldMat);

  // glow sprites
  const tex = glowTexture();
  const glowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { map: { value: tex }, power: { value: 1 }, scale: { value: 600 } },
    vertexShader: `attribute float size; attribute vec3 tint; varying vec3 vC; uniform float scale;
      void main(){ vec4 m = modelViewMatrix*vec4(position,1.); float d=-m.z; vC = tint*clamp(1.-d/46.,0.,1.);
      gl_PointSize = min(size*scale/max(d,.5), 420.); gl_Position = projectionMatrix*m; }`,
    fragmentShader: `uniform sampler2D map; uniform float power; varying vec3 vC;
      void main(){ float a = texture2D(map, gl_PointCoord).a; gl_FragColor = vec4(vC*a*power*.9, 1.); }`,
  });
  const gg = new THREE.BufferGeometry();
  gg.setAttribute("position", new THREE.Float32BufferAttribute(K.glows.flatMap((g) => g.slice(0, 3)), 3));
  gg.setAttribute("tint", new THREE.Float32BufferAttribute(K.glows.flatMap((g) => g.slice(3, 6)), 3));
  gg.setAttribute("size", new THREE.Float32BufferAttribute(K.glows.map((g) => g[6]), 1));
  const pts = new THREE.Points(gg, glowMat);
  pts.frustumCulled = false; pts.renderOrder = 5;
  scene.add(pts);

  // wet paving reflections
  const pp = [], pc = [], pu = [], pi = [];
  K.pools.forEach(([x, z, w, l, r, g, b], k) => {
    for (const [a, c] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { pp.push(x + a * w / 2, 0.012, z + c * l / 2); pc.push(r, g, b); pu.push((a + 1) / 2, (c + 1) / 2); }
    pi.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3));
  pg.setAttribute("color", new THREE.Float32BufferAttribute(pc, 3));
  pg.setAttribute("uv", new THREE.Float32BufferAttribute(pu, 2));
  pg.setIndex(pi);
  const poolMat = lit(new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const pools = new THREE.Mesh(pg, poolMat);
  pools.frustumCulled = false;
  scene.add(pools);

  // signs
  const cache = new Map(), signMats = [];
  for (const s of signs) {
    const key = (s.kind === "f" ? "h" : s.kind) + s.def.join();
    if (!cache.has(key)) {
      const d = s.def;
      cache.set(key, signTexture(s.kind === "h" || s.kind === "f" ? { text: d[0], sub: d[1], bg: d[2], fg: d[3], edge: d[4] } : { text: d[0], vertical: true, bg: d[1], fg: d[2], edge: d[3] }));
    }
    const m = lit(new THREE.MeshBasicMaterial({ map: cache.get(key), toneMapped: false }));
    m.userData = { base: s.base, bad: R() < 0.16, ph: R() * 9 };
    signMats.push(m);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), m);
    mesh.position.set(s.x, s.y, s.z + (s.kind === "v" ? 0.13 : s.kind === "f" ? 0 : 0.02));
    if (s.kind === "x" || s.kind === "f") mesh.rotation.y = -s.side * Math.PI / 2;
    scene.add(mesh);
    s.mesh = mesh;
  }

  // steam
  const sg = new THREE.BufferGeometry();
  const N = steam.length * 3;
  const sp = new Float32Array(N * 3);
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const sm = new THREE.PointsMaterial({ map: tex, size: 0.8, transparent: true, opacity: 0.12, depthWrite: false, color: "#ffe6c8" });
  const steamPts = new THREE.Points(sg, sm);
  steamPts.frustumCulled = false;
  scene.add(steamPts);

  return {
    vendors, keepers, signs,
    update(t, power, camZ) {
      worldMat.color.setScalar(power);
      const lamps = 1 - TORCH.dark.value;
      glowMat.uniforms.power.value = power * lamps;
      poolMat.color.setScalar(power * lamps);
      sm.opacity = 0.12 * power * lamps;
      for (const m of signMats) {
        const u = m.userData;
        const f = u.bad ? (Math.sin(t * 2.1 + u.ph) + Math.sin(t * 5.3 + u.ph * 2) > 0.9 ? 0.25 : 1) : 1;
        m.color.setScalar(u.base * f * power);
      }
      for (const c of chunks) {
        const near = -c.userData.id * CHUNK, far = near - CHUNK;
        c.visible = far < camZ + 6 && near > camZ - 56;
      }
      for (let i = 0; i < N; i++) {
        const s = steam[Math.floor(i / 3)], a = (t * 0.35 + i * 0.37) % 1;
        sp[i * 3] = s[0] + Math.sin(i + t) * 0.12 * a;
        sp[i * 3 + 1] = s[1] + a * 1.3;
        sp[i * 3 + 2] = s[2] + Math.cos(i * 2 + t) * 0.1 * a;
      }
      sg.attributes.position.needsUpdate = true;
    },
    setPointScale(v) { glowMat.uniforms.scale.value = v; },
  };
}
