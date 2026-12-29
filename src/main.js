import * as THREE from "three";
import { buildWorld, LENGTH } from "./world.js";
import { THREATS, CHICKENS, citizen, safeLady, giantHen, cat, dispose } from "./cast.js";
import { Sound } from "./audio.js";
import { TORCH, lit } from "./torch.js";
import { bandMember, NOBI, SANA, YUZUKI, PALE, MIZUKI, XIAOLI } from "./friends.js";
import { breakfast, SEAT_OF } from "./breakfast.js";

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t) => t * t * (3 - 2 * t);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- tuning -----------------------------------------------------------
const WALK = 0.9;            // m/s, automatic
const LIMIT = 230;           // seconds for the whole walk; lost time is made up by walking slightly faster
const GOAL = LENGTH - 6;     // walking distance to the temple steps
const CAM_X = -4.35;         // you sidestep to the right along -Z behind the left stalls, facing the shops
const FACING = Math.PI / 2;  // yaw of anything looking at you
const CLOSED = 0.85;         // lid value that counts as shut
const BLIND_MAX = 9;         // seconds shut before you walk into a stall
const SECTIONS = [10.5, 70, 138];
const EYE = 1.45;

// ---- scene ------------------------------------------------------------
const canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
const scene = new THREE.Scene();
const NIGHT = new THREE.Color("#120d1e"), COLD = new THREE.Color("#04060a"), DAWN = new THREE.Color("#ffb488").multiplyScalar(1.7);
scene.background = NIGHT.clone();
scene.fog = new THREE.Fog(NIGHT.clone(), 9, 50);
const cam = new THREE.PerspectiveCamera(62, 1, 0.05, 80);
scene.add(cam);
const hemi = new THREE.HemisphereLight("#b9a8d8", "#6a4438", 1.1);
const warm = new THREE.PointLight("#ffb870", 14, 13, 1.6), pink = new THREE.PointLight("#ff4a5a", 9, 12, 1.6), teal = new THREE.PointLight("#4ad0ff", 7, 12, 1.6);
const LAMP = warm.color.clone(), HEMI = hemi.color.clone(), DAY = new THREE.Color("#fff0dc"), SOIL = hemi.groundColor.clone(), WHITE = new THREE.Color("#ffffff"), GREY = new THREE.Color("#8c8c8c");
const face = new THREE.PointLight("#ff5a3a", 0, 4, 1.4); // underlight for the kill shot
scene.add(hemi, warm, pink, teal, face);

const snd = new Sound();
let world, people = [];

const S = { mode: "load", p: 0, t: 0, held: false, lid: 0, shut: 0, power: 1, dread: 0, stepT: 0, heartT: 0, forced: 0, shake: 0, kick: 0, got: new Set(), saved: new Set(), section: 0, events: [], live: [], threat: null, scare: null, lastOpenScare: 0, sinceThreat: 99, taught: false, deaths: 0 };

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, w * h > 900000 ? 1.25 : 1.75));
  renderer.setSize(w, h, false);
  cam.aspect = w / h;
  cam.fov = cam.aspect < 0.8 ? 84 : cam.aspect < 1.3 ? 66 : 56;
  cam.updateProjectionMatrix();
  world?.setPointScale((renderer.domElement.height / 2) / Math.tan((cam.fov * Math.PI) / 360));
}
addEventListener("resize", resize);

const lane = (a, b) => CAM_X - rand(a, b); // depth in front of you
// half the street you can see at depth x, and a point given as right / up / forward of your eyes
const half = (x) => Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * (CAM_X - x);
const put = (o, right, y, fwd) => o.position.set(cam.position.x - fwd, y, cam.position.z - right);

// ---- text -------------------------------------------------------------
let hintT = 0, capT = 0, gotT = 0;
function hint(txt, d = 2) { $("hint").textContent = txt; $("hint").classList.add("on"); hintT = d; }
function caption(who, txt, d = 2.4) { const c = $("caption"); c.innerHTML = ""; const b = document.createElement("b"); b.textContent = who; c.append(b, txt); c.classList.add("on"); capT = d; }
function showGot(k) { const g = $("got"); g.innerHTML = ""; const b = document.createElement("b"); b.textContent = k.name; g.append(b, k.line); g.classList.add("on"); gotT = 2; }
function tickText(dt) {
  if (hintT > 0 && (hintT -= dt) <= 0) $("hint").classList.remove("on");
  if (capT > 0 && (capT -= dt) <= 0) $("caption").classList.remove("on");
  if (gotT > 0 && (gotT -= dt) <= 0) $("got").classList.remove("on");
}
function clearText() { hintT = capT = gotT = 0; for (const k of ["hint", "caption", "got"]) $(k).classList.remove("on"); }

// ---- tonight's walk ---------------------------------------------------
// Placement is reshuffled every attempt, so nobody can learn it by heart.
let order = [];
function plan(section) {
  if (section === 0 || !order.length) {
    const others = shuffle(["skin", "fake", "paper", "hop", "henman"]);
    order = [["ghost", others[0]], [others[1], others[2], "ghost"], [others[3], others[4], pick(others), "ghost"]];
  }
  const ev = [];
  const left = shuffle(CHICKENS.filter((c) => !S.saved.has(c.id) && !c.lady));
  for (let s = section; s < 3; s++) {
    const a = SECTIONS[s] + (s === section ? 10 : 8), b = s === 2 ? GOAL - 16 : SECTIONS[s + 1];
    const th = order[s], gap = (b - a) / th.length;
    th.forEach((kind, i) => {
      const at = a + gap * (i + 0.72) + rand(-2, 2);
      ev.push({ at, type: "threat", kind });
      // something harmless that could have been a threat
      ev.push({ at: at - gap * 0.42, type: (i + s) % 2 ? "lady" : "stroll" });
    });
    const quota = s === 2 ? left.length : Math.ceil(left.length / (3 - s));
    const mine = left.splice(0, quota);
    mine.forEach((c, i) => ev.push({ at: a - 3 + ((b - a) * (i + 0.35)) / mine.length + rand(-1, 1), type: "hen", c }));
  }
  return ev.sort((x, y) => x.at - y.at);
}

function placeEvent(e) {
  const z = -e.at;
  if (e.type === "hen") {
    const o = e.c.make(), x = lane(2.3, 2.9);
    o.root.position.set(x, 0, z);
    o.root.scale.setScalar(1.0);
    scene.add(o.root);
    S.live.push({ type: "hen", o, c: e.c, at: e.at, x, seen: 0, ph: rand(0, 6), next: 0 });
  } else if (e.type === "threat") {
    const T = THREATS[e.kind], o = T.make();
    const x = lane(2.3, 2.65);
    o.root.position.set(x, 0, z);
    o.root.rotation.y = T.bait === "back" ? -FACING : T.bait === "walk" ? 0 : FACING;
    scene.add(o.root);
    S.live.push({ type: "threat", kind: e.kind, T, o, at: e.at, x, state: "bait", u: rand(0.3, 1), look: 0, t: 0, ph: 0 });
  } else {
    const lady = e.type === "lady", o = lady ? safeLady() : citizen(Math.floor(rand(0, 7)));
    const x = lane(2.25, 2.8);
    o.root.position.set(x, 0, z);
    scene.add(o.root);
    S.live.push({ type: lady ? "lady" : "stroll", o, at: e.at, x, ph: 0, said: false, seen: 0 });
  }
}

function clearLive() { for (const e of S.live) dispose(e.o); S.live = []; S.threat = null; if (S.scare) { if (S.scare.o) dispose(S.scare.o); S.scare.end?.(); S.scare = null; } }

// ---- animation helpers ------------------------------------------------
function stride(o, ph, k = 0.55) {
  o.legL.rotation.x = Math.sin(ph) * k; o.legR.rotation.x = -Math.sin(ph) * k;
  if (o.armL) { o.armL.rotation.x = -Math.sin(ph) * k * 0.7; o.armR.rotation.x = Math.sin(ph) * k * 0.7; }
  o.bodyPivot.position.y = Math.abs(Math.cos(ph)) * 0.025;
}
const faceCam = (r) => { r.rotation.y = Math.atan2(cam.position.x - r.position.x, cam.position.z - r.position.z); };

// ---- threats ----------------------------------------------------------
const grace = () => (S.taught ? [1.75, 1.45, 1.2][S.section] : 3.2);

function reveal(e) {
  e.state = "seen"; S.threat = e; e.t = 0;
  if (e.o.grin) e.o.grin.visible = true;
  if (S.lid < 0.5) { snd.sting(0.32); S.kick = 0.5; }
  if (!S.taught) hint("合眼！", 3);
}

function goNear(e) {
  e.state = "near"; e.t = 0; S.taught = true; clearText();
  const lv = S.section;
  e.wait = rand(2.3, [4.0, 5.0, 6.0][lv]);
  e.pan = pick([-1, 1]); // which shoulder it leaves by
  e.hush = lv > 0 && e.wait > 3.2 && Math.random() < 0.5 ? e.wait * rand(0.36, 0.5) : 0; // it stops and waits for you
  e.lie = lv > 0 && e.wait > 3.4 && Math.random() < 0.55 ? e.wait * 0.42 : 0;
}

function kill(e, early) {
  S.mode = "dying"; S.dieT = 0; S.killer = e; S.early = early; S.held = false; S.forced = 0;
  clearText();
  snd.setDread(1); snd.scream();
  navigator.vibrate?.([80, 40, 400]);
  if (e.o.veil) e.o.veil.visible = false;
  if (e.o.mask) e.o.mask.visible = false;
  if (e.o.grin) e.o.grin.visible = true;
}

function updateThreat(e, dt) {
  const d = e.at - S.p, r = e.o.root, o = e.o, w = half(e.x);
  e.t += dt;
  if (e.state === "bait") {
    // never two back to back: the next one stays off screen until you have had a breather
    if (S.threat || S.sinceThreat < 2.5) e.at = Math.max(e.at, S.p + w + 1.5);
    if (e.kind === "fake") { if (d < 9) { e.at -= dt * 0.5; e.ph += dt * 5; stride(o, e.ph, 0.4); } }
    else if (e.kind === "ghost") r.position.y = 0.12 + Math.sin(S.t * 1.7) * 0.05;
    else if (e.kind === "skin" && d < w + 2.5 && !e.said && S.lid < 0.5) { e.said = true; snd.say("skin_bait", { v: 0.8, pan: 0.7 }); caption("女人", "靚仔，過嚟睇真啲。"); }
    r.position.z = -e.at;
    if (d < BEAM * (CAM_X - e.x) * e.u && !(S.scare && S.scare.busy)) { e.d = d; e.yaw = r.rotation.y; reveal(e); }
    return;
  }
  if (e.state === "seen") {
    // it keeps pace with you, drifts to the middle of your view and closes in
    const k = clamp(e.t / 0.7);
    e.d -= e.d * Math.min(1, dt * 1.3); e.at = S.p + e.d;
    e.x += dt * (e.kind === "hop" ? 0.42 : 0.32);
    r.position.set(e.x, r.position.y, -e.at);
    faceCam(r); r.rotation.y = e.yaw + (r.rotation.y - e.yaw) * ease(clamp(e.t / 0.35));
    if (e.kind === "skin") { o.mask.position.y = -ease(clamp((e.t - 0.1) / 0.6)) * 0.62; o.mask.rotation.x = k * 0.7; o.mask.position.z = k * 0.06; }
    if (e.kind === "fake") { o.headPivot.rotation.z = ease(clamp(e.t / 0.18)) * 1.25; stride(o, e.t * 6, 0.3); o.armL.scale.y = o.armR.scale.y = 1 + k * 0.75; }
    if (e.kind === "henman") stride(o, e.t * 9, 0.5);
    if (e.kind === "paper") { r.position.z += Math.floor(e.t * 5) % 2 ? 0.05 : -0.05; o.headPivot.rotation.z = Math.floor(e.t * 3) % 2 ? 0.35 : -0.2; o.armL.rotation.x = o.armR.rotation.x = -1.2; }
    if (e.kind === "hop") { o.armL.rotation.x = o.armR.rotation.x = -1.5 * ease(k); r.position.y = Math.abs(Math.sin(e.t * 4.2)) * 0.22; }
    if (e.kind === "ghost") { o.armL.rotation.x = o.armR.rotation.x = -1.35 * ease(k); r.position.y = 0.14; }
    snd.threatTick(e.kind, S.t, 0.5, e.d * 0.35);
    if (S.held && S.lid > CLOSED) goNear(e);
    else if (S.lid < 0.6) { e.look += dt; if (e.look > grace()) kill(e, false); }
    return;
  }
  if (e.state === "near") {
    // eyes are shut: it comes right up, lingers, then walks past your shoulder
    const f = Math.min(1, e.t / e.wait);
    if (S.lid < 0.62) { kill(e, true); return; }
    let vol, pan;
    if (f < 0.3) { vol = 0.25 + f * 2.2; pan = e.pan * 0.5 * (1 - f / 0.3); }
    else if (f < 0.76) { vol = 0.95; pan = Math.sin(e.t * 0.9) * 0.35; }
    else { const g = (f - 0.76) / 0.24; vol = 0.95 * (1 - g) ** 1.5; pan = e.pan * Math.min(1, g * 2.2); }
    if (e.hush && e.t > e.hush && e.t < e.hush + 1.25) vol = 0;
    snd.threatTick(e.kind, S.t, vol, pan);
    e.vol = vol; e.panNow = pan;
    if (e.lie && e.t > e.lie) { e.lie = 0; snd.say(pick(["lie_1", "lie_2", "lie_3"]), { pan: e.pan * 0.6, v: 0.95, dest: snd.voice }); if (S.name) caption("", `${S.name}……`, 2.2); } // it knows you
    r.visible = false;
    if (f >= 1) { e.state = "gone"; e.dead = true; S.threat = null; S.sinceThreat = 0; }
  }
}

// ---- scares that only scare -------------------------------------------
const SCARES = {
  hen() { const o = giantHen(); scene.add(o.root); o.root.rotation.y = FACING; snd.squawk(); return { o, d: 1.25, tick(t) { put(o.root, 0, 0.42 + Math.abs(Math.sin(t * 9)) * 0.1, 1.05 + ease(clamp((t - 0.7) * 2)) * 2.4); o.headPivot.rotation.x = Math.sin(t * 24) * 0.3; o.bodyPivot.rotation.z = Math.sin(t * 17) * 0.08; } }; },
  cat() { const o = cat(); scene.add(o.root); snd.yowl(); const s = pick([-1, 1]); o.root.rotation.y = s > 0 ? 0 : Math.PI; return { o, d: 0.75, tick(t) { const k = t / 0.75; put(o.root, s * (1.7 - 3.6 * k), 0.75 + Math.sin(k * Math.PI) * 0.6, 1.25); } }; },
  sign() {
    const c = -S.p, s = world.signs.filter((q) => q.kind === "v" && q.x < 0).sort((a, b) => Math.abs(a.z - c) - Math.abs(b.z - c))[0];
    const dark = lit(new THREE.MeshBasicMaterial({ color: "#241c22" }));
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.6, 0.2), [dark, dark, dark, dark, s.mesh.material, dark]);
    const x = CAM_X - 2.25, right = half(x) * 0.3 + 1.2, z = c - right; m.rotation.order = "YXZ"; m.rotation.y = FACING; m.position.set(x, 4, z); scene.add(m);
    let hit = false;
    return { d: 1.9, tick(t) { const y = Math.max(1.3, 4.4 - 14 * t * t); m.position.y = y; if (y <= 1.3) { if (!hit) { hit = true; snd.bang(); S.shake = 0.5; } m.rotation.z = -Math.min(1.35, (t - 0.45) * 2.2); m.position.y = 1.3 - Math.min(1.1, Math.max(0, t - 0.45) * 1.7); } }, end() { scene.remove(m); m.geometry.dispose(); dark.dispose(); } };
  },
  uncle() { const o = citizen(4); scene.add(o.root); o.root.rotation.y = FACING; snd.sting(0.22); snd.say("fortune", { v: 1 }); caption("睇相佬", "後生仔，你印堂發黑喎！"); return { o, d: 1.8, tick(t) { put(o.root, -ease(clamp((t - 0.9) * 1.3)) * 1.9, 0.05, 0.95 + clamp(t - 0.9) * 0.4); o.armR.rotation.x = -1.5; o.headPivot.rotation.z = Math.sin(t * 6) * 0.06; } }; },
  stare() { // a neighbour was standing there in the dark, looking at you
    const o = citizen(Math.floor(rand(0, 7))); scene.add(o.root); snd.sting(0.26); put(o.root, 0.4, 0, 1.75);
    return { o, d: 2.6, tick() { faceCam(o.root); o.headPivot.rotation.z = 0.35; }, stare: true };
  },
};
function openScare() {
  const force = S.lastOpenScare >= 1;
  if (S.scare || S.threat || S.p > GOAL - 14 || (!force && Math.random() > 0.45)) { S.lastOpenScare++; return; }
  if (S.live.some((e) => e.type === "threat" && e.at - S.p < half(e.x) + 3)) return;
  S.lastOpenScare = 0;
  if (!S.bag?.length) S.bag = shuffle(Object.keys(SCARES));
  const k = S.bag.pop();
  S.scare = Object.assign(SCARES[k](), { t: 0, busy: true, k });
  if (k !== "stare") S.kick = 1;
}

// ---- torch: held dead still, straight ahead. Things walk into it ------
const BEAM = 0.34; // slope from the middle of the beam to its bright edge
function aimTorch(dt) {
  const wide = S.mode === "dying" || (S.scare && !S.scare.stare) ? 1 : 0;
  S.wide = (S.wide || 0) + (wide - (S.wide || 0)) * Math.min(1, dt * 12);
  TORCH.dir.value.set(0, -0.17, -1).normalize();
  const out = (cam.aspect < 0.8 ? 0.36 : 0.4) + S.wide * 0.25;
  TORCH.cone.value.set(Math.cos(out), Math.cos(out * 0.4));
}

// ---- loop -------------------------------------------------------------
function setLids() {
  const v = ease(clamp(S.lid));
  $("lidTop").style.transform = `translateY(${-110 + 144 * v}%)`;
  $("lidBot").style.transform = `translateY(${110 - 144 * v}%)`;
  // light through closed eyelids: warm market flicker, cold and shadowed when something is there
  const g = $("lidGlow"), sh = $("lidShade"), e = S.threat;
  const flick = 0.75 + Math.sin(S.t * 3.1) * 0.12 + Math.sin(S.t * 7.7) * 0.08;
  g.style.opacity = v > 0.9 ? (0.85 * flick * (1 - 0.8 * S.dread)).toFixed(3) : 0;
  sh.style.opacity = v > 0.9 && e?.state === "near" ? (0.95 * clamp(e.vol * 1.1)).toFixed(3) : 0;
  if (e?.state === "near") sh.style.transform = `translateX(${(e.panNow || 0) * 55}%) scale(${0.7 + (e.vol || 0) * 0.8})`;
}

function updateWalk(dt) {
  S.clock += dt;
  const pace = clamp((GOAL - S.p) / Math.max(1, LIMIT - S.clock), WALK, 1.25);
  S.p = Math.min(GOAL, S.p + pace * dt * (S.turn < 1 ? 0 : S.forced > 0 ? 0.35 : S.scare?.busy && S.scare.k !== "stare" ? 0.45 : 1));
  S.sinceThreat += dt;
  const sec = S.p >= SECTIONS[2] ? 2 : S.p >= SECTIONS[1] ? 1 : 0;
  if (sec > S.section) { S.section = sec; S.saved = new Set(S.got); }

  // footsteps, pulse
  S.stepT -= dt; if (S.stepT <= 0) { S.stepL = !S.stepL; snd.step(S.stepL); S.stepT = 0.72; }
  S.heartT -= dt * (S.threat ? 1.9 : 0.95);
  if (S.heartT <= 0) { S.heartT = 1; if (S.lid > 0.8 || S.threat) snd.heart(S.threat ? 0.8 : 0.35); }

  // eyes shut too long: you hit a stall and they fly open
  if (S.lid > CLOSED) {
    S.shut += dt;
    if (S.shut > BLIND_MAX - 1.6 && !S.warned) { S.warned = true; snd.rattle(); }
    if (S.shut > BLIND_MAX) { S.forced = 1.5; S.warned = false; snd.trip(); S.shake = 0.7; hint("撞到檔口！", 1.4); if (Math.random() < 0.6) snd.say("vendor_3", { v: 0.7, pan: 0.4 }); S.shut = 0; }
  }
  if (S.forced > 0) S.forced -= dt;

  while (S.events.length && S.events[0].at - S.p < 40) placeEvent(S.events.shift());
  for (const e of [...S.live]) {
    if (S.mode !== "walk") return;
    const d = e.at - S.p, r = e.o.root;
    if (e.type === "threat") updateThreat(e, dt);
    else if (e.type === "hen") {
      e.ph += dt * 6;
      r.position.y = Math.max(0, Math.sin(e.ph)) * 0.07;
      e.o.headPivot.rotation.x = Math.sin(e.ph * 0.7) * 0.16;
      if (!e.got) {
        faceCam(r); r.rotation.y += Math.sin(S.t * 1.3 + e.ph * 0.02) * 0.45;
        if (d < 9 && d > -1 && S.t > e.next && !S.threat) { e.next = S.t + rand(1.4, 2.4); snd.cluck(clamp(d / 4, -1, 1), 0.085 * (1 - Math.abs(d) / 11)); }
        if (Math.abs(d) < BEAM * (CAM_X - e.x) && S.lid < 0.3 && !S.threat) { e.seen += dt; if (e.seen > 0.5) collect(e.c, e); }
      } else {
        e.gt += dt; const k = clamp(e.gt / 0.8);
        r.position.y = Math.sin(k * Math.PI) * 1.0; r.rotation.y += dt * 14; r.scale.setScalar(Math.max(0.01, 1 - k ** 3));
        if (k >= 1) e.dead = true;
      }
    } else {
      if (e.type === "stroll") { if (d < 9) { e.at -= dt * 0.5; e.ph += dt * 6; stride(e.o, e.ph); } r.position.z = -e.at; if (Math.abs(d) < 1.2) e.o.headPivot.rotation.y = 0.5; }
      else {
        faceCam(r);
        if (Math.abs(d) < half(e.x) + 0.3) { e.o.armR.rotation.x += (-0.55 - e.o.armR.rotation.x) * dt * 4; if (!e.said && S.lid < 0.5) { e.said = true; const c = S.got.has("lamp") ? ["lady_1", "靚仔，買隻雞返屋企吖？"] : ["lady_2", "呢隻燈籠雞，送畀你。"]; snd.say(c[0], { v: 0.9, pan: 0.4 }); caption("神秘女郎", c[1]); }
          if (S.lid < 0.3 && e.said && !S.got.has("lamp")) { e.seen += dt; if (e.seen > 0.9) collect(CHICKENS.find((c) => c.lady)); } }
      }
    }
    if (d < -6) e.dead = true;
    if (e.dead) { dispose(e.o); S.live.splice(S.live.indexOf(e), 1); }
  }

  if (S.p > 5 && S.t > (S.shoutT || 0) && !S.threat && capT <= 0 && S.lid < 0.5) { S.shoutT = S.t + rand(13, 22); snd.say(S.section === 1 ? "vendor_2" : "vendor_1", { v: 0.35, pan: pick([-0.7, 0.7]), dest: snd.street }); }
  if (S.p >= GOAL) win();
}

function collect(c, e) {
  if (S.got.has(c.id)) return;
  S.got.add(c.id); $("n").textContent = S.got.size; snd.collect(); showGot(c);
  if (e) { e.got = true; e.gt = 0; }
}

function updateDying(dt) {
  S.dieT += dt;
  const e = S.killer, r = e.o.root, t = S.dieT, T = e.T;
  r.visible = true;
  const s = r.scale.x, k = ease(clamp(t / 0.13));
  const z0 = S.early ? 1.1 : Math.max(1.1, CAM_X - e.x), side = S.early ? 0 : (e.d || 0) * (1 - k);
  const close = (cam.aspect < 1 ? 1.0 : 0.86) + (e.kind === "henman" ? 0.3 : 0);
  const dist = z0 + (close - z0) * k - clamp((t - 0.45) / 0.8) * 0.16;
  put(r, side + Math.sin(t * 61) * 0.022, EYE - T.eye - 0.02 + Math.sin(t * 47) * 0.018, dist);
  r.rotation.set(0.06, FACING + Math.sin(t * 39) * 0.05, 0, "YXZ");
  e.o.headPivot.rotation.set(0.05, 0, (e.kind === "fake" ? 0.55 : 0.12) * Math.sin(t * 9) + (e.kind === "fake" ? 0.5 : 0));
  if (e.o.armL) { e.o.armL.rotation.x = e.o.armR.rotation.x = -2.6; e.o.armL.rotation.z = 0.5; e.o.armR.rotation.z = -0.5; }
  put(face, 0, EYE - 0.35, 0.12);
  face.color.set(e.kind === "skin" || e.kind === "henman" ? "#ffb08a" : "#dcecff"); face.intensity = 1.5;
  if (t > 1.25) {
    face.intensity = 0; S.mode = "dead"; S.lid = 1; S.deaths++;
    $("who").textContent = `${S.name}俾${T.name}嚇死咗`;
    $("why").textContent = `行咗 ${Math.floor(S.p)} 米，叫到 ${S.got.size} 隻雞。`;
    $("how").textContent = S.early ? "開眼開早咗，佢仲喺你面前。" : "望得太耐。";
    $("hud").hidden = true; $("dead").hidden = false; $("again").focus({ preventScroll: true });
    save();
  }
}

// ---- ending: the band comes to fetch him at dawn ----------------------
// Seen through his own eyes until everyone has spoken; one blink later the camera has stepped back and he stands among them.
const CREW = [ // x/f: where they stop in front of him, from: side they arrive from, gx/gz: place in the group picture
  { id: SANA, x: 0, f: 2.7, from: -4.6, go: 1.0, sp: 2.3, gx: -0.95, gz: 0.1 },
  { id: YUZUKI, x: 0.76, f: 3.35, from: 5, go: 1.5, sp: 2.2, gx: 0.92, gz: 0.1 },
  { id: MIZUKI, x: -1.42, f: 4.0, from: -5.6, go: 2.1, sp: 1.9, gx: -1.55, gz: -0.25, wave: 1 },
  { id: PALE, x: 1.4, f: 3.9, from: 5.8, go: 1.9, sp: 2.1, gx: 1.5, gz: -0.2, wave: 1 },
  { id: XIAOLI, x: -0.8, f: 3.4, from: -5.4, go: 1.4, sp: 2.2, gx: -0.32, gz: 0 },
];
const LINES = [
  { at: 3.7, d: 3.0, who: 0, name: "紗奈", key: "end_sana", txt: "搵到你喇，成晚去咗邊呀？" },
  { at: 6.9, d: 2.5, who: 1, name: "柚希", key: "end_yuzuki", txt: "行咗成晚，肚餓未呀？" },
  { at: 9.6, d: 3.0, who: 2, name: "水月", key: "end_mizuki", txt: "我一早推理到，你會喺天后廟。" },
  { at: 12.8, d: 3.7, who: 4, name: "小莉", key: "end_xiaoli", txt: "下次出街，記得帶埋電話呀。" },
  { at: 16.7, d: 3.9, who: 3, name: "PALE", key: "end_pale", txt: "阿哥，天光喇，一齊去食早餐啦。" },
];
const BLINK = 20.9, GROUP = BLINK + 0.45, BLINK2 = GROUP + 3.3, TABLE = BLINK2 + 0.45, CARD = TABLE + 9.4;
const MEAL = [ // seconds after sitting down
  { at: 0.8, d: 2.3, who: SEAT_OF[YUZUKI], name: "柚希", key: "eat_yuzuki", txt: "終於有得食喇！" },
  { at: 3.3, d: 3.2, who: SEAT_OF[MIZUKI], name: "水月", key: "eat_mizuki", txt: "根據我推理，今餐野比請。" },
  { at: 6.7, d: 2.6, who: SEAT_OF[NOBI], name: "野比", key: "eat_nobi", txt: "吓？又係我？" },
];
const turnTo = (o, yaw, k) => { const d = Math.atan2(Math.sin(yaw - o.root.rotation.y), Math.cos(yaw - o.root.rotation.y)); o.root.rotation.y += d * k; };
function startEnding() {
  S.crew = CREW.map((c) => { const o = bandMember(c.id); o.root.position.set(c.from, 0, -S.p - c.f - 1.4); scene.add(o.root); const far = Math.abs(c.x) > 1; // upright phones: one even row further back, so nobody is cut off
    return { ...c, x: cam.aspect < 0.8 ? Math.sign(c.x) * (far ? 1.36 : 0.7) : c.x * (cam.aspect > 1 && far ? 1.4 : 1), f: cam.aspect < 0.8 ? (c.x ? 4.2 : 3.9) : c.f, o, ph: 0 }; });
  S.nobi = bandMember(NOBI); S.nobi.root.visible = false; scene.add(S.nobi.root);
  S.line = 0; S.grouped = false; S.back = 0; S.tilt = 0; S.meal = null; S.bite = 0;
}
function endEnding() { for (const c of S.crew || []) dispose(c.o); if (S.nobi) dispose(S.nobi); if (S.meal) dispose(S.meal); S.crew = S.nobi = S.meal = null; S.back = S.tilt = 0; }
function skipEnding() { if (S.winT < 1.5) return; if (S.winT < BLINK) { S.winT = BLINK; S.line = LINES.length; clearText(); } else if (S.winT > GROUP + 0.6 && S.winT < BLINK2) S.winT = BLINK2; else if (S.winT > TABLE + 0.6 && S.winT < CARD) { S.winT = CARD; S.bite = MEAL.length; clearText(); } }
function updateEnding(dt) {
  const t = S.winT, z0 = -S.p, k = Math.min(1, dt * 7);
  const L = LINES[S.line];
  if (L && t >= L.at) { caption(L.name, L.txt, L.d); snd.say(L.key, { pan: S.crew[L.who].x * 0.4, v: 1.1 }); S.line++; }
  const now = LINES[S.line - 1], talker = now && t < now.at + now.d - 0.35 && t < BLINK ? now.who : -1;
  S.lid = t < BLINK ? Math.max(0, S.lid - dt / 0.2) : t < GROUP ? clamp((t - BLINK) / 0.16) : t < BLINK2 ? clamp(1 - (t - GROUP) / 0.3) : t < TABLE ? clamp((t - BLINK2) / 0.16) : clamp(1 - (t - TABLE) / 0.3);
  if (t >= TABLE) return updateMeal(t - TABLE, t);
  if (t >= GROUP && !S.grouped) { // swapped behind closed lids
    S.grouped = true; S.back = cam.aspect < 0.8 ? 2.4 : 1.9; S.nobi.root.visible = true; S.nobi.root.position.set(0.3, 0, z0 - 2.5); S.nobi.root.rotation.y = 0.5;
    for (const c of S.crew) { c.o.root.position.set(c.gx, 0, z0 - 2.5 + c.gz); c.o.root.rotation.y = -c.gx * 0.16; stride(c.o, 0, 0); c.o.bodyPivot.position.y = 0; }
    snd.crow(0.3);
  }
  S.crew.forEach((c, i) => {
    const o = c.o, r = o.root;
    o.talk(i === talker ? Math.max(0, Math.sin(t * 17)) * 0.75 + 0.2 : 0);
    if (!S.grouped) {
      const dx = c.x - r.position.x, dz = z0 - c.f - r.position.z, d = Math.hypot(dx, dz);
      c.v = t > c.go && d > 0.02 ? Math.min(c.sp, d * 2.6 + 0.15) : 0;
      if (c.v) { const m = Math.min(d, c.v * dt); r.position.x += (dx / d) * m; r.position.z += (dz / d) * m; c.ph += m * 4.4; }
      const w = Math.min(1, c.v / 1.4); stride(o, c.ph, 0.55 * w); if (w < 0.1) o.bodyPivot.position.y = Math.sin(t * 1.8 + i) * 0.004;
      turnTo(o, d > 0.6 ? Math.atan2(dx, dz) : Math.atan2(-r.position.x, z0 - r.position.z), k);
    } else o.bodyPivot.position.y = Math.sin(t * 1.8 + i) * 0.004;
    // listeners glance at whoever is speaking; the speaker looks at him
    let look = 0;
    if (!S.grouped && talker >= 0 && i !== talker) { const s = S.crew[talker].o.root.position; look = clamp(Math.atan2(s.x - r.position.x, s.z - r.position.z) - r.rotation.y, -0.55, 0.55); }
    o.headPivot.rotation.y += (look - o.headPivot.rotation.y) * k; o.headPivot.rotation.x = i === talker ? Math.sin(t * 6) * 0.05 : 0;
    // 紗奈 waves as she arrives; in the picture the two at the ends wave, so no arm crosses a face
    const wave = (i === 0 && t > 2.6 && t < 5.4) || (S.grouped && c.wave && t < CARD + 1) ? 1 : 0;
    c.wv = (c.wv || 0) + (wave - (c.wv || 0)) * k;
    const arm = i % 2 ? o.armL : o.armR, side = i % 2 ? 1 : -1; // the outside arm
    if (c.wv > 0.01) { arm.rotation.x = arm.rotation.x * (1 - c.wv); arm.rotation.z = side * c.wv * ((i ? 2.45 : 2.8) + Math.sin(t * 9) * 0.22); } else arm.rotation.z = 0;
  });
  if (S.grouped) { turnTo(S.nobi, 0, Math.min(1, dt * 4)); S.nobi.headPivot.rotation.y = Math.sin(clamp((t - GROUP - 0.8) / 1.6) * Math.PI) * -0.5; S.nobi.bodyPivot.position.y = Math.sin(t * 1.8 + 5) * 0.004; }
}
function updateMeal(m, t) {
  if (!S.meal) { // sat down behind closed lids
    S.meal = breakfast(); S.meal.root.position.z = -S.p - 4.2; scene.add(S.meal.root); S.back = cam.aspect < 0.8 ? 0.45 : -0.75;
    for (const c of [...S.crew.map((x) => x.o), S.nobi]) c.root.visible = false;
  }
  const L = MEAL[S.bite];
  if (L && m >= L.at) { caption(L.name, L.txt, L.d); snd.say(L.key, { pan: S.meal.people[L.who].o.root.position.x * 0.35, v: 1.1 }); S.bite++; }
  const now = MEAL[S.bite - 1], on = now && m >= now.at && m < now.at + now.d - 0.35;
  S.meal.update(m, on ? now.who : -1, m > 8.4 && m < 9.8);
  if (t >= CARD && $("win").hidden) { $("win").hidden = false; $("replay").focus({ preventScroll: true }); }
  S.tilt = ease(clamp((t - CARD) / 1.1));
}

function win() {
  S.mode = "win"; S.winT = 0; S.held = false; clearText(); clearLive(); $("hud").hidden = true;
  snd.setDread(0); snd.setScore(0); snd.crow(0.9); snd.crow(3.4);
  const n = S.got.size;
  const rank = n >= 12 ? "廟街雞王" : n >= 9 ? "叫雞老手" : n >= 5 ? "識途老雞" : "驚青雞仔";
  S.rank = rank;
  $("rank").textContent = `${S.name || "你"}叫到 ${n} 隻雞，死咗 ${S.deaths} 次。\n今晚係「${rank}」。`;
  $("list").innerHTML = CHICKENS.map((c) => `<li class="${S.got.has(c.id) ? "yes" : "no"}">${S.got.has(c.id) ? c.name : "？？？"}</li>`).join("");
  const o = giantHen(); o.root.scale.setScalar(2.3); o.root.position.set(0, 0.5, -(LENGTH + 5.2)); scene.add(o.root); S.finalHen = o; startEnding();
  save();
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  if (S.paused) return;
  step(dt);
  renderer.render(scene, cam);
}

function step(dt) {
  S.t += dt;
  pollPad();
  const was = S.lid;
  if (S.mode === "walk") {
    const want = S.held && S.forced <= 0 ? 1 : 0;
    S.lid = clamp(S.lid + (want ? dt / 0.13 : -dt / 0.2));
    if (was > 0.5 && S.lid <= 0.5) { if (S.shut > 0.9) openScare(); }
    if (S.lid <= 0.3) { S.shut = 0; S.warned = false; }
    updateWalk(dt);
  } else if (S.mode === "dying") { S.lid = clamp(S.lid - dt / 0.07); updateDying(dt); }
  else if (S.mode === "win") {
    S.winT += dt; updateEnding(dt);
    const o = S.finalHen, c = Math.max(0, Math.sin((S.winT - 0.9) * 1.25)); o.headPivot.rotation.x = -c * 0.7; o.root.position.y = 0.5 + c * 0.08;
  }

  if (S.scare) {
    const s = S.scare; s.t += dt; s.tick(s.t);
    if (s.t > s.d || S.mode !== "walk") { if (s.o) dispose(s.o); s.end?.(); S.scare = null; }
  }

  if (S.mode !== "dying") { // faces that jump in need light on the front
    const s = S.scare?.o ? 1 : 0; face.color.set("#ffd8b0"); face.intensity = s * 2.6;
    put(face, 0, EYE + 0.35, 0.1);
  }

  // the market dims and falls silent around a revealed threat; its return is the only all-clear
  const dread = S.mode === "dying" || S.threat ? 1 : 0;
  S.dread += clamp(dread - S.dread, -dt * 1.6, dt * 3);
  snd.setDread(S.mode === "dead" ? 0.8 : dread);
  const flick = S.dread > 0.05 && S.dread < 0.95 ? (Math.sin(S.t * 13) > 0.2 ? 1 : 0.6) : 1;
  const dawn = S.mode === "win" ? ease(clamp((S.winT - 0.8) / 4)) : 0;
  S.power = (1 - (0.68 - 0.3 * TORCH.dark.value) * S.dread) * flick;
  const base = scene.fog.color.copy(NIGHT).lerp(COLD, S.dread * 0.85).lerp(DAWN, dawn);
  scene.background.copy(base);
  scene.fog.far = 50 - S.dread * 22 + dawn * 25;
  hemi.color.copy(HEMI).lerp(WHITE, TORCH.dark.value).lerp(DAY, dawn); hemi.groundColor.copy(SOIL).lerp(GREY, TORCH.dark.value); // the torch is plain white
  hemi.intensity = 1.1 + 0.2 * TORCH.dark.value - 0.35 * S.dread + dawn * 2.4;
  const dk = TORCH.dark.value; // coloured street lamps fade out, the torch takes over
  warm.intensity = 14 * S.power * (1 - 0.35 * dk) + (S.dread > 0.5 ? 3 : 0); pink.intensity = 9 * S.power * (1 - dk); teal.intensity = (7 + 2 * S.dread) * (1 - dk); warm.color.copy(LAMP).lerp(WHITE, dk);
  if (dawn) { const n = 1 - 0.85 * dawn; warm.intensity *= n; pink.intensity *= n; teal.intensity *= n; } // daylight takes over from the neon
  TORCH.gain.value = 1.35 * (S.dread > 0.05 && S.dread < 0.95 ? flick : 1);
  if (dk) { scene.fog.color.multiplyScalar(1 - 0.94 * dk); scene.background.copy(scene.fog.color); }

  // camera
  const title = S.mode === "title" || S.mode === "load";
  const bob = S.mode === "walk" ? 1 : 0;
  S.shake = Math.max(0, S.shake - dt * 1.2); S.kick = Math.max(0, S.kick - dt * 2.4);
  const sh = S.shake + (S.mode === "dying" ? 0.35 : 0);
  // the title and the ending look down the street; the walk itself faces the stalls
  // from the title you go through the gate first, then slip in behind the stalls
  S.lead = Math.max(0, (S.lead || 0) - dt * 4.5);
  S.turn = clamp((S.turn || 0) + (title || S.mode === "win" ? -dt : S.lead > 0.2 ? 0 : dt) / 1.4);
  const f = ease(S.turn), dkNow = clamp(f * 1.6);
  if (TORCH.dark.value < 0.5 && dkNow >= 0.5 && S.mode === "walk") snd.hiss({ f: 2600, to: 1800, d: 0.04, v: 0.35 }); // click
  TORCH.dark.value = dkNow;
  cam.position.set(CAM_X * f + S.kick * 0.18 * f, (title ? 1.6 : S.meal ? 2.0 : EYE) + Math.abs(Math.sin(S.t * 4.36)) * 0.03 * bob + Math.sin(S.t * 83) * 0.03 * sh, -S.p + S.lead + (S.back || 0) + Math.sin(S.t * 4.36) * 0.022 * bob + Math.sin(S.t * 71) * 0.03 * sh);
  cam.rotation.set((title ? (cam.aspect > 1.2 ? 0.4 : 0.27) : 0.01) - S.kick * 0.03 + (S.mode === "win" ? (S.grouped ? (S.meal ? -0.28 : 0.05) - S.tilt * (cam.aspect < 0.8 ? 0.42 : 0.3) : 0.02) : 0), FACING * f + Math.sin(S.t * 0.35) * 0.02, Math.sin(S.t * 2.8) * 0.004 * bob, "YXZ");
  const cz = cam.position.z, mix = (a, b) => a + (b - a) * f;
  warm.position.set(mix(0.6, CAM_X - 0.85), 2.7, cz - mix(2.4, 0.5)); pink.position.set(mix(-2.2, CAM_X - 1.75), 3, cz - mix(6, 3.6)); teal.position.set(mix(2.4, CAM_X - 1.75), 2.6, cz - mix(9, -3.2));

  // stallholders
  const stare = S.scare?.stare;
  for (const v of people) {
    const near = v.z < cz + 8 && v.z > cz - 30; v.o.root.visible = near && !(S.dread > 0.5 && v.i % 2);
    if (!near) continue;
    if (stare || (S.dread > 0.6 && S.lid < 0.5)) { faceCam(v.o.root); v.o.headPivot.rotation.set(0, 0, stare ? 0.35 : 0); v.o.armL.rotation.x = v.o.armR.rotation.x = 0; }
    else { v.o.root.rotation.y = v.ry; v.o.headPivot.rotation.set(Math.sin(S.t * 1.1 + v.i) * 0.08, Math.sin(S.t * 0.6 + v.i * 2) * 0.4, 0); v.o.armR.rotation.x = -0.7 + Math.sin(S.t * 2.2 + v.i) * 0.4; v.o.armL.rotation.x = -0.3; }
  }
  aimTorch(dt);
  world.update(S.t, S.power * (1 + dawn * 1.3), cz);
  setLids(); tickText(dt);
}

// ---- input: anything held shuts the eyes ------------------------------
const isBtn = (e) => e.target.closest?.("button");
addEventListener("pointerdown", (e) => { if (S.mode === "win") skipEnding(); if (S.mode !== "walk" || isBtn(e)) return; S.held = true; S.pid = e.pointerId; snd.unlock(); });
for (const k of ["pointerup", "pointercancel"]) addEventListener(k, (e) => { if (e.pointerId === S.pid) { S.held = false; S.pid = null; } });
addEventListener("keydown", (e) => { if (e.code === "Space" && S.mode === "walk") { e.preventDefault(); S.held = true; } if (e.code === "Space" && !e.repeat && S.mode === "win" && $("win").hidden) { e.preventDefault(); skipEnding(); } if (e.code === "KeyM" && !e.repeat && e.target !== $("name")) toggleMute(); });
addEventListener("keyup", (e) => { if (e.code === "Space") { if (S.mode === "walk") e.preventDefault(); S.held = false; } });
addEventListener("contextmenu", (e) => { if (e.target !== $("name")) e.preventDefault(); });
addEventListener("blur", () => { S.held = false; });
document.addEventListener("visibilitychange", () => { S.paused = document.hidden; S.held = false; document.hidden ? snd.suspend() : snd.resume(); });
let padWas = false;
function pollPad() {
  let on = false;
  try { for (const g of navigator.getGamepads?.() || []) if (g?.buttons.some((b) => b.pressed)) on = true; } catch { return; }
  if (on !== padWas) {
    padWas = on;
    if (S.mode === "walk") S.held = on;
    else if (on && S.mode === "win" && $("win").hidden) skipEnding();
    else if (on) ({ title: $("start"), dead: $("again"), win: $("win").hidden ? null : $("replay") })[S.mode]?.click();
  }
}

function toggleMute() { snd.setMuted(!snd.muted); $("mute").textContent = snd.muted ? "靜音" : "有聲"; }
// the name stays in this browser: it only appears on screen and in the text the player copies
S.name = "";
try { $("name").value = localStorage.getItem("jiu-gai-name") || ""; } catch { /* private mode */ }
function readName() {
  S.name = [...$("name").value.replace(/\s+/g, " ").trim()].slice(0, 10).join("");
  try { localStorage.setItem("jiu-gai-name", S.name); } catch { /* private mode */ }
}
$("name").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && !$("start").disabled) $("start").click(); });
// ---- how many people have played ---------------------------------------
// One anonymous +1 per browser, public site only. No name or score is sent; the game never waits for it.
const TALLY = "https://abacus.jasoncameron.dev", TALLY_KEY = "c9b5e22a6ef515ae115b3553/players";
const tallyOn = location.hostname === "howdragonborn.github.io";
async function tally(op) {
  try {
    const r = await fetch(`${TALLY}/${op}/${TALLY_KEY}`, { signal: AbortSignal.timeout(6000), referrerPolicy: "no-referrer", credentials: "omit", cache: "no-store" });
    const { value } = await r.json();
    if (!r.ok || !(value > 0)) return false;
    $("crowd").textContent = `已經有 ${value.toLocaleString("en")} 人叫過雞`; $("crowd").hidden = false;
    return true;
  } catch { return false; }
}
async function countMe() {
  if (!tallyOn || S.counted) return;
  S.counted = true;
  try { if (localStorage.getItem("jiu-gai-counted")) return; } catch { return; } // cannot remember, so do not count twice
  if (await tally("hit")) try { localStorage.setItem("jiu-gai-counted", "1"); } catch { /* private mode */ }
}
if (tallyOn) tally("get");
function begin(section, keep) {
  countMe();
  readName();
  snd.unlock(); snd.resume(); snd.setScore(1); clearLive(); clearText();
  if (S.finalHen) { dispose(S.finalHen); S.finalHen = null; }
  endEnding();
  if (!keep) { S.saved = new Set(); S.deaths = 0; order = []; }
  S.section = section; S.p = SECTIONS[section]; S.clock = section ? (S.p - SECTIONS[0]) / WALK + 4 : 0; if (S.mode !== "dead") { S.turn = 0; S.lead = S.p; } S.got = new Set(S.saved);
  Object.assign(S, { mode: "walk", lid: section || keep ? 1 : 0, held: false, shut: 0, forced: 0, threat: null, dread: 0, lastOpenScare: 0, shoutT: S.t + 4, warned: false, killer: null, sinceThreat: 99 });
  S.events = plan(section);
  $("n").textContent = S.got.size;
  for (const k of ["title", "dead", "win"]) $(k).hidden = true;
  $("hud").hidden = false; document.activeElement?.blur();
}
$("start").onclick = () => begin(0, false);
$("again").onclick = () => begin(S.section, true);
$("fresh").onclick = $("replay").onclick = () => begin(0, false);
$("mute").onclick = (e) => { toggleMute(); e.currentTarget.blur(); };
function save() { try { const b = JSON.parse(localStorage.getItem("jiu-gai") || "{}"); localStorage.setItem("jiu-gai", JSON.stringify({ far: Math.max(b.far || 0, Math.floor(S.p)), hens: Math.max(b.hens || 0, S.got.size) })); } catch { /* private mode */ } }
for (const b of document.querySelectorAll(".share")) b.onclick = async () => {
  const txt = S.mode === "win" ? `${S.name || "我"}喺廟街行到天光，叫到 ${S.got.size} 隻雞，係「${S.rank}」。` : `${S.name || "我"}喺廟街行咗 ${Math.floor(S.p)} 米，叫到 ${S.got.size} 隻雞，俾${S.killer.T.name}嚇死咗。`;
  try { await navigator.clipboard.writeText(`${txt}\n《叫雞》你夠唔夠膽行？${location.hostname.endsWith("github.io") ? "\n" + location.origin + location.pathname : ""}`); b.textContent = "抄低咗"; } catch { b.textContent = "抄唔到"; }
  setTimeout(() => { b.textContent = "抄低成績"; }, 1600);
};

// ---- boot -------------------------------------------------------------
$("start").disabled = true; $("start").textContent = "開緊檔";
const fonts = document.fonts?.load ? Promise.race([document.fonts.load('900 60px "Noto Sans HK"', "榮記大押好運麻雀金鳳茶樓夜光眼鏡麗都理髮廟街雞粥順德蛇羹大雄唱片煲仔飯即叫即煲財記海鮮大排檔百貨平賣樣樣十蚊涼茶舖廿四味勝利波鞋雀仔玩具雞記燒臘斬料大光電器掌相問米天后廟"), new Promise((r) => setTimeout(r, 3000))]).catch(() => {}) : Promise.resolve();
fonts.then(() => {
  world = buildWorld(scene);
  people = world.vendors.filter((_, i) => i % 2 === 0).map((v, i) => {
    const o = citizen(i); o.root.position.set(v.side * 1.72, 0, v.z + 1.67); const ry = v.side > 0 ? -Math.PI / 2 : Math.PI / 2; o.root.rotation.y = ry; scene.add(o.root); return { o, z: v.z + 1.67, i, ry };
  }).concat(world.keepers.map((v, i) => { // shopkeepers at their doors
    const o = citizen(i + 3); o.root.position.set(v.x, 0, v.z); o.root.rotation.y = FACING; scene.add(o.root); return { o, z: v.z, i, ry: FACING };
  }));
  resize();
  S.mode = "title"; $("start").disabled = false; $("start").textContent = "開始叫雞";
  requestAnimationFrame(frame);
});

if (new URLSearchParams(location.search).has("qa")) window.__jiu = { S, snd, step, begin, renderer, scene, cam, THREATS, CHICKENS, SCARES, placeEvent, world: () => world };
