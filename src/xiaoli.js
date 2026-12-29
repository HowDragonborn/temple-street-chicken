// Piece-for-piece port of 小莉 from ShamShuiPoV4 Act4CastAppearance.cpp (BuildAct4Head(0) and BuildMaskedRimioAppearance),
// with her mask slipped down to the neck exactly as Level2Opening.cpp AnimateUnmask(1) leaves it. Do not restyle here.
const SKIN = "#F4CBB8", SHADE = "#DFAE9B", HAIR = "#C59064", MID = "#EAB783", LIGHT = "#FFD5A2";
const BLACK = "#211D28", FOLD = "#39303D", LACE = "#4E3B47", RED = "#A32643", REDL = "#CF4860", REDS = "#641E34";
const GOLD = "#CA9E51", GOLDL = "#EFD08A", STOCK = "#68545B", STOCKL = "#84636A", INK = "#211E28";
const { sin, cos, abs, PI } = Math;

// body, head: foot-relative; limb(k): joint-relative, k = armL | armR | legL | legR
export function buildXiaoli({ body, head, limb }) {
  const rose = (add, x, y, z, s) => {
    add(REDS, x, y, z, 5 * s, 11 * s, 11 * s);
    for (let p = 0; p < 8; p++) { const a = p * PI * 0.25; add(p % 2 ? RED : REDL, x + (2.5 + p * 0.12) * s, y + cos(a) * 4.6 * s, z + sin(a) * 4.6 * s, 3.1 * s, 4.8 * s, 4.8 * s); }
    add(RED, x + 5 * s, y, z, 2.3 * s, 5 * s, 5 * s); add(REDL, x + 6.5 * s, y - s, z + s, s, 2.3 * s, 2.3 * s);
  };
  const cross = (add, x, y, z, s) => {
    add(GOLD, x, y, z, 1.8 * s, 1.8 * s, 9 * s); add(GOLDL, x + 0.6 * s, y, z + 1.5 * s, 1.1 * s, 6.6 * s, 1.8 * s); add(REDL, x + 1.3 * s, y, z + 1.5 * s, 0.9 * s, 1.8 * s, 1.8 * s);
  };

  // face
  head(SKIN, 0, 0, 133, 34, 40, 34); head(SKIN, 0, 0, 116, 30, 32, 6); head(SHADE, -1, 0, 112, 20, 23, 3);
  for (const s of [-1, 1]) {
    head(SKIN, 0, s * 22, 130, 10, 6, 13); head("#FFF1DF", 17.8, s * 10, 130, 2, 10, 9); head("#A43F59", 19, s * 8.7, 130, 1.8, 5.5, 9);
    head(INK, 19.9, s * 8.7, 132, 1, 4.5, 4.5); head("#FFF9EB", 20.5, s * 9.7, 134, 0.7, 2, 2); head(MID, 18.7, s * 10, 138, 1.5, 9, 1.9); head("#E9A6A0", 17.8, s * 14, 122.7, 1, 5, 2);
  }
  head(SHADE, 18.7, 0, 123, 2, 3, 2);
  const C = 5.1;
  for (let x = -5; x <= 5; x++) for (let y = -6; y <= 6; y++) for (let z = 0; z <= 9; z++) {
    const px = x * C - 2, py = y * C, pz = 123 + z * C, r = (px / 27) ** 2 + (py / 29) ** 2 + ((pz - 144) / 24) ** 2;
    if (r > 1.47 || pz > 168) continue;
    const fringe = px > 13 && pz > 134 + (abs(py) < 7 ? 4 : 0) + ((y + 7) % 3) * 2.7;
    if (!(pz > 149) && !(px < -14) && !(abs(py) > 19 && pz > 135) && !fringe) continue;
    const seed = (Math.imul(x + 29, 73856093) ^ Math.imul(y + 41, 19349663) ^ Math.imul(z + 17, 83492791)) >>> 0;
    if (r > 1.3 && seed % 7 === 0) continue;
    head(seed % 7 === 0 ? LIGHT : seed % 3 === 0 ? MID : HAIR, px + (seed % 3) * 0.3, py, pz, C + 0.15);
  }

  // mask, resting at the neck: rest pose moved from (23,0,132) to (25,0,107)
  const mask = (c, x, y, z, a, b, d) => body(c, x + 2, y, z - 25, a, b, d);
  for (const s of [-1, 1]) {
    mask(BLACK, 22.3, s * 10.5, 131.7, 3.5, 19, 10.5);
    for (let e = -3; e <= 3; e++) {
      const y = s * 10.5 + e * 2.7, z = 126.4 + abs(e) * 0.65;
      mask(GOLD, 24.5, y, z, 1.3, 2, 1.7); if (e % 2 === 0) mask(GOLDL, 25.1, y, z - 1.8, 0.8, 1.3, 2.3);
    }
    mask(GOLD, 24.2, s * 14, 137.2, 1.4, 9, 1.5); mask(BLACK, 23.2, s * 19.5, 136, 3, 4, 5); mask(REDL, 25, s * 16.8, 134.5, 1.3, 2.1, 2.1); mask(BLACK, 6, s * 23.8, 134, 30, 2.5, 3);
  }
  mask(GOLD, 24.4, 0, 134.6, 2, 4.8, 5.7); mask(RED, 25.7, 0, 134.6, 1.2, 3.2, 4.4); mask(REDL, 26.4, -0.7, 135.5, 0.6, 1.1, 1.4);

  // stage costume
  body(SKIN, -1, 0, 98, 24, 34, 19); body(SKIN, 0, 0, 111, 14, 15, 10); body(BLACK, -1, 0, 82, 25, 33, 34); body(FOLD, 13, 0, 83, 3, 27, 28); body(REDS, 15, 0, 84, 2, 9, 26);
  for (const s of [-1, 1]) {
    body(BLACK, 13, s * 9, 96, 5, 15, 9);
    for (let i = 0; i < 6; i++) body(GOLD, 16.3, s * (3 + i * 2.3), 96.5 - sin(i * 0.58) * 3, 1.4, 1.4, 1.4);
    for (let i = 0; i < 5; i++) { body(GOLD, 16.8, s * (3.3 - (i % 2) * 1.4), 88 - i * 4, 1.1, 2.6, 1.5); body(LACE, 14, s * 15, 90 - i * 4, 2, 3, 3); }
    body(BLACK, 13, s * 14, 104, 2.4, 3, 10);
    for (let i = 0; i < 5; i++) body(GOLD, 14.5, s * i * 2, 106 + i * 1.3, 1.5, 1.5, 1.5);
    const a = limb(s < 0 ? "armL" : "armR");
    a(SKIN, 0, 0, -9, 14, 13, 21); a(BLACK, 0, 0, -4, 17, 15, 5); a(LACE, -1, s * 1.5, -11, 16, 15, 5); a(STOCK, 0, 0, -29, 12, 11, 29); a(BLACK, 0, 0, -20, 15, 14, 4); a(BLACK, 1, 0, -40, 15, 13, 5); a(SKIN, 3, 0, -46, 11, 10, 8);
    for (let i = 0; i < 5; i++) a(BLACK, 6.4, (i % 2 ? 1 : -1) * 2.5, -24 - i * 3.1, 1.7, 3.8, 4.1);
    a(GOLD, 8, s * 4, -39, 1.6, 1.7, 1.7); rose(a, 5, s * 4, -7, 0.65);
  }
  body(GOLD, 15.5, 0, 105.5, 2.5, 7, 9); body(RED, 17, 0, 105.5, 1.8, 4.7, 6.5); body(REDL, 18.2, -1, 107, 0.7, 1.8, 2); cross(body, 17.5, 0, 96, 0.72);
  for (let t = 0; t < 3; t++) for (let p = 0; p < 20; p++) {
    const a = p * PI * 0.1, cx = cos(a), sy = sin(a), x = cx * (15 + t * 5), y = sy * (21 + t * 5.5), z = 70 - t * 9 - (p % 2) * 1.6;
    body((p + t) % 3 ? BLACK : FOLD, x, y, z, 6.7, 7.4, 12); body(p % 2 ? REDS : RED, x + cx * 1.2, y + sy * 1.2, z - 4.7, 6.7, 7.4, 3.5); body(LACE, x + cx * 2, y + sy * 2, z - 7, 4.1, 4.1, 2.2);
    if (t === 0 && p % 2 === 0) body(GOLD, x + cx * 4, y + sy * 4, z + 2, 1.7, 1.7, 1.7);
  }
  for (const s of [-1, 1]) {
    rose(body, 16, s * 20, 70, 0.72);
    for (let i = 0; i < 8; i++) { const z = 68 - i * 6, y = s * (23 + i * 1.8); body(i % 2 ? RED : REDS, -18 - i * 1.4, y, z, 5, 10, 7.1); body(REDL, -15 - i * 1.4, y + s * 3.8, z, 1.1, 1.9, 7); }
    for (let i = 0; i < 9; i++) body(i % 3 ? GOLD : GOLDL, 24 - i * 0.7, s * i * 2.9, 69 - sin(i * 0.23) * 10, 1.7, 1.7, 1.7);
    cross(body, 25, s * 19, 54, 0.9);
    const g = limb(s < 0 ? "legL" : "legR");
    g(STOCK, 0, 0, -25, 14, 13, 45); g(STOCKL, 6.5, -s * 2, -29, 1.2, 5, 34); g(BLACK, 0, 0, -10, 15, 14, 5); g(BLACK, 6.8, 0, -3, 1.5, 3, 9);
    for (let m = -2; m <= 2; m++) { g(BLACK, 7.5, m * 2.7, -13 - abs(m) * 1.8, 1.3, 2.5, 3); g(LACE, 7.9, m * 2.5, -19 - abs(m) * 1.5, 0.8, 2, 2); }
    g(BLACK, 8, 0, -53, 26, 17, 13); g(FOLD, 13, 0, -55, 17, 17.5, 10); g(BLACK, 14, 0, -60, 18, 18, 4); g(BLACK, -2, 0, -58, 7, 13, 8); g(GOLD, 21.7, 0, -55, 1.5, 14, 1.5); g(BLACK, 0, 0, -43, 16, 15, 4); g(GOLD, 9, s * 5, -43, 1.5, 4.5, 4);
    rose(g, 6, s * 6, -46, 0.6);
  }

  // curls, roses and ribbons
  for (let l = -4; l <= 4; l++) for (let i = 0; i < 15; i++) {
    const a = i * 0.63 + l * 0.4, x = -23.5 + cos(a) * 3.1, y = l * 5.8 + sin(a) * 2.2, z = 141 - i * 5.8 - abs(l) * 0.5;
    head((l + i + 15) % 4 ? MID : LIGHT, x, y, z, 6.3, 6, 6.6); head(HAIR, x + 2.4, y, z, 2.6, 5.8, 6.5);
  }
  for (const s of [-1, 1]) {
    for (let l = 0; l < 3; l++) for (let i = 0; i < 16; i++) {
      const a = i * 0.64 + l * 0.85, x = -13 + l * 8 + cos(a) * 4.8, y = s * (25.5 + l * 4.9 + sin(a) * 4.4), z = 141 - i * 5.4 - l;
      head((l + i) % 3 ? MID : LIGHT, x, y, z, 6.1, 6.2, 6.2); head(HAIR, x - 2.5, y - s * 2.1, z - 0.9, 3.1, 3.3, 5.1); if (i % 3 === 1) head(LIGHT, x + 2.8, y + s * 1.8, z + 1, 2, 2.6, 3.5);
    }
    rose(head, 7, s * 29, 146, 1.15); rose(head, 2, s * 32.5, 138, 0.64);
    for (let i = 0; i < 5; i++) { head(RED, 9, s * (33 + i * 0.9), 137 - i * 4.6, 3, 4, 5.2); head(GOLD, 14, s * 29, 138 - i * 3.2, 1.4, 1.4, 2.8); if (i < 4) head(GOLDL, 13, s * 34, 137 - i * 3.6, 1.2, 1.2, 3); }
    cross(head, 15, s * 29, 117, 0.75);
  }
  body(REDS, -34, 0, 68, 6, 9, 10);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -36 - i * 1.1, y = s * (6 + i * 4.4), z = 71 + i * 2; body(i % 2 ? RED : REDL, x, y, z, 6, 8.5, 11 + i * 1.7); body(REDS, x - 3.2, y, z - 3, 1.5, 6, 3); }
  cross(body, -39, 0, 61, 1.05);
}
