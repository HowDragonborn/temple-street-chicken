// Cantonese lines are clips, the two scores are downloaded CC0 tracks (see README), the rest is synthesised.
const VOICES = ["lady_1", "lady_2", "fortune", "vendor_1", "vendor_2", "vendor_3", "lie_1", "lie_2", "lie_3", "skin_bait", "fake_bait", "end_sana", "end_yuzuki", "end_mizuki", "end_pale", "end_xiaoli", "eat_yuzuki", "eat_mizuki", "eat_nobi"];
// walk = the score you hear while it is safe, near = what is left under a threat. Its swap back is the all-clear.
// Each file is a seamless period followed by its own first second, so the loop points survive mp3 padding.
const SCORES = { walk: { vol: 0.62 }, near: { vol: 0.2 } };
const LOOP = { walk: 130.7638, near: 61.9995 }; // seconds, printed by tools/bake_music.py
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];

export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.buf = {}; this.next = {}; this.threatVol = 0; }

  unlock() {
    if (this.ctx) { if (this.ctx.state !== "running") this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 8; comp.attack.value = 0.002; comp.release.value = 0.2;
    this.master.connect(comp).connect(c.destination);
    const bus = (v) => { const g = c.createGain(); g.gain.value = v; g.connect(this.master); return g; };
    this.street = bus(1); this.fx = bus(1); this.voice = bus(1.25);
    this.dread = bus(0);
    this.threat = bus(1);
    const n = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = n;
    this.#ambience();
    this.score = bus(1); this.scores = {};
    for (const k of Object.keys(SCORES)) {
      const g = (this.scores[k] = c.createGain()); g.gain.value = k === "walk" ? SCORES[k].vol : 0; g.connect(this.score);
      fetch(`./assets/music/${k}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => c.decodeAudioData(b)).then((b) => {
        const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.5; s.loopEnd = 0.5 + LOOP[k]; s.connect(g); s.start(0, 0.5);
      }).catch((e) => console.warn("music", k, e));
    }
    for (const k of VOICES) {
      fetch(`./assets/voices/${k}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((b) => c.decodeAudioData(b)).then((b) => { this.buf[k] = b; }).catch((e) => console.warn("voice", k, e));
    }
  }
  setMuted(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05); }
  suspend() { this.ctx?.suspend().catch(() => {}); }
  resume() { this.ctx?.resume().catch(() => {}); }

  #loop(type, freq, q, gain, dest) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain;
    s.connect(f).connect(g).connect(dest); s.start(0, Math.random() * 3);
    return { f, g };
  }
  #ambience() {
    const c = this.ctx;
    // market murmur: a few talking bands that swell independently
    for (const [f, r] of [[320, 0.31], [540, 0.43], [820, 0.27]]) {
      const l = this.#loop("bandpass", f, 3, 0.09, this.street), o = c.createOscillator(), g = c.createGain();
      o.frequency.value = r; g.gain.value = 0.05; o.connect(g).connect(l.g.gain); o.start();
    }
    this.#loop("highpass", 5200, 0.5, 0.012, this.street);
    // what is left when the market goes silent
    this.#loop("lowpass", 90, 1, 0.5, this.dread);
    for (const f of [41, 43.4]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = 0.22; o.connect(g).connect(this.dread); o.start(); }
  }

  // 0 = normal market, 1 = the street holds its breath
  setDread(v) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.street.gain.setTargetAtTime(0.45 * (1 - 0.97 * v), t, v > 0.5 ? 0.25 : 0.35);
    this.dread.gain.setTargetAtTime(v * 0.45, t, 0.3);
    this.scores.walk.gain.setTargetAtTime(SCORES.walk.vol * (1 - v) ** 2, t, v > 0.5 ? 0.16 : 0.4);
    this.scores.near.gain.setTargetAtTime(SCORES.near.vol * v, t, 0.5);
  }

  // dawn: the score lets go of you
  setScore(v) { if (this.ctx) this.score.gain.setTargetAtTime(v, this.ctx.currentTime, 0.7); }

  tone(o) {
    if (!this.ctx) return;
    const { type = "sine", f = 440, to = f, t = 0, d = 0.2, v = 0.2, a = 0.005, pan = 0, dest = this.fx, lp, vib } = o;
    const c = this.ctx, s = c.currentTime + t, os = c.createOscillator(), g = c.createGain();
    os.type = type; os.frequency.setValueAtTime(f, s); os.frequency.exponentialRampToValueAtTime(Math.max(10, to), s + d);
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg).connect(os.frequency); l.start(s); l.stop(s + d); }
    let n = os;
    if (lp) { const b = c.createBiquadFilter(); b.type = "lowpass"; b.frequency.value = lp; n = n.connect(b); }
    n.connect(g).connect(this.#pan(pan, dest));
    os.start(s); os.stop(s + d + 0.05);
  }
  hiss(o) {
    if (!this.ctx) return;
    const { type = "bandpass", f = 1000, to = f, q = 1, t = 0, d = 0.2, v = 0.2, a = 0.005, pan = 0, dest = this.fx } = o;
    const c = this.ctx, s = c.currentTime + t, src = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noise; src.loop = true; b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, s); b.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + d);
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
    src.connect(b).connect(g).connect(this.#pan(pan, dest));
    src.start(s, Math.random() * 2); src.stop(s + d + 0.05);
  }
  #pan(p, dest) {
    if (!p || !this.ctx.createStereoPanner) return dest;
    const n = this.ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p)); n.connect(dest); return n;
  }
  say(key, { pan = 0, v = 1, rate = 1, dest = this.voice } = {}) {
    if (!this.ctx || !this.buf[key]) return 0;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this.buf[key]; s.playbackRate.value = rate; g.gain.value = v;
    s.connect(g).connect(this.#pan(pan, dest)); s.start();
    return s.buffer.duration / rate;
  }

  // --- one shots
  step(l) { this.hiss({ type: "lowpass", f: 420, to: 140, d: 0.11, v: 0.2, pan: l ? -0.15 : 0.15 }); }
  heart(v) { this.tone({ f: 62, to: 38, d: 0.16, v: 0.75 * v }); this.tone({ f: 56, to: 34, d: 0.2, v: 0.55 * v, t: 0.2 }); }
  cluck(pan = 0, v = 0.12, k = 1) {
    for (let i = 0; i < 3; i++) this.tone({ type: "sawtooth", f: 520 * k, to: (i === 2 ? 980 : 640) * k, d: i === 2 ? 0.17 : 0.06, t: i * 0.12, v, pan, lp: 2300 });
  }
  collect() { this.cluck(0, 0.13, 1.1); [0, 4, 7, 12].forEach((n, i) => this.tone({ type: "triangle", f: 660 * 2 ** (n / 12), d: 0.3, t: 0.28 + i * 0.07, v: 0.1 })); }
  crow(t = 0) {
    const v = 0.24;
    [[520, 620, 0.16, 0], [640, 700, 0.14, 0.2], [740, 980, 0.32, 0.38], [980, 560, 0.85, 0.7]].forEach(([f, to, d, tt]) => {
      this.tone({ type: "sawtooth", f, to, d, t: t + tt, v, lp: 2600, a: 0.03, vib: [22, 14] });
      this.tone({ type: "square", f: f * 2, to: to * 2, d, t: t + tt, v: v * 0.25, lp: 3200, a: 0.03 });
    });
  }
  sting(v = 0.3) { for (const f of [233, 247, 351, 372]) this.tone({ type: "sawtooth", f, to: f * 1.03, d: 1.1, v: v * 0.42, a: 0.01, lp: 2400 }); this.hiss({ f: 3000, to: 500, d: 0.4, v: v * 0.5 }); }
  bang() { this.hiss({ type: "lowpass", f: 3000, to: 200, d: 0.35, v: 0.9 }); for (const f of [310, 523, 811, 1290]) this.tone({ type: "square", f, to: f * 0.97, d: 0.7, v: 0.09 }); }
  yowl() { this.tone({ type: "sawtooth", f: 480, to: 1150, d: 0.35, v: 0.35, lp: 2600, vib: [31, 60] }); this.tone({ type: "sawtooth", f: 1100, to: 380, d: 0.4, t: 0.33, v: 0.3, lp: 2600 }); this.hiss({ f: 4200, d: 0.5, v: 0.2 }); }
  squawk() { this.tone({ type: "sawtooth", f: 700, to: 1500, d: 0.18, v: 0.45, lp: 3600 }); this.tone({ type: "sawtooth", f: 1500, to: 600, d: 0.5, t: 0.17, v: 0.45, lp: 3600, vib: [40, 160] }); this.hiss({ f: 2200, d: 0.4, v: 0.35 }); }
  scream() {
    for (const [f, to] of [[620, 1480], [655, 1390], [930, 2100], [311, 740]]) { this.tone({ type: "sawtooth", f, to, d: 0.28, v: 0.4, a: 0.003 }); this.tone({ type: "sawtooth", f: to, to: f * 0.7, d: 1.15, t: 0.26, v: 0.36, vib: [27, 120] }); }
    this.hiss({ type: "highpass", f: 1600, to: 700, d: 1.1, v: 0.55 }); this.tone({ f: 95, to: 28, d: 1.0, v: 0.9 });
  }
  trip() { this.hiss({ type: "lowpass", f: 1600, to: 200, d: 0.25, v: 0.8 }); [0.08, 0.2, 0.29, 0.44].forEach((t, i) => this.tone({ type: "square", f: 900 - i * 130, to: 300, d: 0.12, t, v: 0.12 })); }
  rattle() { for (let i = 0; i < 4; i++) this.tone({ type: "square", f: 1300 + Math.random() * 900, d: 0.05, t: i * 0.09, v: 0.035 }); }

  // --- what each thing sounds like while your eyes are shut. vol 0..1, pan -1..1
  threatTick(kind, now, vol, pan) {
    if (!this.ctx || vol < 0.02 || now < (this.next[kind] || 0)) return;
    const D = { dest: this.threat, pan }, v = vol;
    let gap = 1;
    if (kind === "ghost") { // humming, and wet breath
      const n = PENTA[Math.floor(Math.random() * 5)];
      this.tone({ ...D, f: 392 * 2 ** (n / 12), to: 388 * 2 ** (n / 12), d: 1.1, a: 0.25, v: 0.2 * v, vib: [5, 7] });
      this.hiss({ ...D, f: 900, to: 420, q: 2, d: 0.9, a: 0.35, v: 0.3 * v }); gap = 0.8;
    } else if (kind === "skin") { // heels, then something wet
      this.hiss({ ...D, f: 2600, q: 5, d: 0.05, v: 1.1 * v }); this.tone({ ...D, f: 900, to: 300, d: 0.05, v: 0.2 * v });
      if (Math.random() < 0.35) this.hiss({ ...D, type: "lowpass", f: 700, to: 180, d: 0.4, a: 0.1, v: 0.5 * v, t: 0.2 }); gap = 0.52;
    } else if (kind === "fake") { // footsteps that copy yours, badly
      this.hiss({ ...D, type: "lowpass", f: 520, to: 150, d: 0.12, v: 0.8 * v });
      if (Math.random() < 0.3) this.hiss({ ...D, f: 1500, to: 700, q: 3, d: 0.5, a: 0.2, v: 0.4 * v, t: 0.15 }); gap = Math.random() < 0.3 ? 0.17 : 0.66;
    } else if (kind === "paper") {
      for (let i = 0; i < 5; i++) this.hiss({ ...D, type: "highpass", f: 2600 + Math.random() * 2500, d: 0.05 + Math.random() * 0.07, t: i * 0.06, v: 0.34 * v }); gap = 0.55 + Math.random() * 0.4;
    } else if (kind === "hop") {
      this.tone({ ...D, f: 88, to: 36, d: 0.22, v: 1.1 * v }); this.hiss({ ...D, type: "lowpass", f: 900, to: 200, d: 0.12, v: 0.5 * v });
      this.tone({ ...D, type: "square", f: 2100, d: 0.35, v: 0.03 * v, t: 0.05 }); gap = 0.95;
    } else {
      for (let i = 0; i < 3; i++) this.tone({ ...D, type: "sawtooth", f: 190, to: 150 + i * 30, d: 0.12, t: i * 0.19, v: 0.28 * v, lp: 900 });
      this.hiss({ ...D, f: 700, to: 300, q: 2, d: 0.6, a: 0.2, v: 0.2 * v, t: 0.6 }); gap = 1.2;
    }
    this.next[kind] = now + gap;
  }
}
