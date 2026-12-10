// เสียงประกอบทั้งเว็บ สังเคราะห์สดด้วย Web Audio จึงไม่ต้องโหลดไฟล์เสียงเลย
// เรียกใช้: sfx.play('dice')   เปลี่ยนเพลงตามเกม: sfx.music('lastage')   ปิดเพลง: sfx.music(null)
// โหมดเสียงมี 3 แบบ เก็บไว้ในเครื่อง: 'all' = เอฟเฟกต์+เพลง, 'sfx' = เอฟเฟกต์อย่างเดียว, 'off' = ปิด

const KEY = 'bgh:sound';
const MODES = ['all', 'sfx', 'off'];
const hasWindow = typeof window !== 'undefined';

let mode = 'all';
try {
  const saved = hasWindow && window.localStorage.getItem(KEY);
  if (MODES.includes(saved)) mode = saved;
} catch (e) {
  /* เบราว์เซอร์ไม่ให้ใช้ storage ก็ใช้ค่าเริ่มต้น */
}

let ac = null;
let sfxBus = null;
let musicBus = null;
let noiseBuf = null;
const lastPlayed = new Map();
const listeners = new Set();

function audio() {
  if (ac || !hasWindow) return ac;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ac = new AC();
  const master = ac.createGain();
  master.gain.value = 0.8;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 4;
  comp.connect(master);
  master.connect(ac.destination);
  sfxBus = ac.createGain();
  sfxBus.gain.value = 0.9;
  sfxBus.connect(comp);
  musicBus = ac.createGain();
  musicBus.gain.value = 0;
  musicBus.connect(comp);
  return ac;
}

// เบราว์เซอร์อนุญาตให้เล่นเสียงหลังผู้ใช้แตะหน้าจอครั้งแรกเท่านั้น
function unlock() {
  const a = audio();
  if (a && a.state === 'suspended') a.resume().then(syncMusic, () => {});
  else syncMusic();
}
if (hasWindow) {
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => syncMusic());
}

const ready = () => ac && ac.state === 'running' && !(hasWindow && document.hidden);
const midi = n => 440 * Math.pow(2, (n - 69) / 12);

function envelope(g, at, attack, peak, decay) {
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
}

function tone({ f = 440, f2, type = 'sine', t = 0, a = 0.005, d = 0.2, v = 0.2, bus = sfxBus, at }) {
  const start = at != null ? at : ac.currentTime + t;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, start);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, start + a + d);
  const g = ac.createGain();
  envelope(g, start, a, v, d);
  o.connect(g);
  g.connect(bus);
  o.start(start);
  o.stop(start + a + d + 0.05);
}

function noise({ t = 0, a = 0.002, d = 0.15, v = 0.2, type = 'bandpass', f = 1200, f2, q = 1, bus = sfxBus }) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  }
  const start = ac.currentTime + t;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const fl = ac.createBiquadFilter();
  fl.type = type;
  fl.frequency.setValueAtTime(f, start);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, start + a + d);
  fl.Q.value = q;
  const g = ac.createGain();
  envelope(g, start, a, v, d);
  src.connect(fl);
  fl.connect(g);
  g.connect(bus);
  src.start(start, Math.random() * 0.5);
  src.stop(start + a + d + 0.05);
}

const arp = (notes, gap, opts) => notes.forEach((n, i) => tone({ f: midi(n), t: i * gap, ...opts }));

const SOUNDS = {
  // ทั้งเว็บ
  click: () => tone({ f: 1700, f2: 1150, type: 'triangle', d: 0.035, v: 0.06 }),
  pop: () => tone({ f: 520, f2: 900, d: 0.09, v: 0.14 }),
  toast: () => tone({ f: 660, f2: 760, type: 'triangle', d: 0.12, v: 0.08 }),
  turn: () => arp([72, 76, 79], 0.08, { type: 'triangle', d: 0.35, v: 0.2 }),
  tick: () => tone({ f: 880, type: 'square', d: 0.05, v: 0.07 }),
  start: () => {
    arp([60, 64, 67, 72], 0.05, { type: 'sawtooth', d: 0.5, v: 0.06 });
    noise({ type: 'highpass', f: 3000, d: 0.35, v: 0.08 });
  },
  join: () => arp([67, 74], 0.09, { type: 'triangle', d: 0.2, v: 0.14 }),
  win: () => {
    arp([67, 72, 76, 79], 0.1, { type: 'triangle', d: 0.28, v: 0.2 });
    [72, 76, 79, 84].forEach(n => tone({ f: midi(n), type: 'sawtooth', t: 0.42, a: 0.02, d: 1.2, v: 0.05 }));
    noise({ type: 'highpass', f: 5000, t: 0.42, d: 0.8, v: 0.06 });
  },
  finish: () => arp([76, 72, 67, 64], 0.12, { type: 'triangle', d: 0.4, v: 0.14 }),
  error: () => {
    tone({ f: 240, type: 'square', d: 0.09, v: 0.06 });
    tone({ f: 180, type: 'square', t: 0.1, d: 0.12, v: 0.06 });
  },
  // ลูกเต๋าและกระดาน
  dice: () => {
    for (let i = 0; i < 8; i++) noise({ t: i * 0.075 + Math.random() * 0.02, f: 1400 + Math.random() * 1800, q: 5, d: 0.035, v: 0.28 });
    tone({ f: 190, f2: 120, type: 'triangle', t: 0.66, d: 0.12, v: 0.18 });
  },
  hop: () => tone({ f: 620 + Math.random() * 80, f2: 980, d: 0.06, v: 0.09 }),
  whoosh: () => {
    noise({ f: 300, f2: 3200, q: 1.4, a: 0.05, d: 0.75, v: 0.3 });
    tone({ f: 180, f2: 900, type: 'sawtooth', a: 0.05, d: 0.7, v: 0.04 });
  },
  fall: () => {
    tone({ f: 950, f2: 80, d: 0.85, v: 0.2 });
    noise({ type: 'lowpass', f: 900, f2: 120, d: 0.8, v: 0.15 });
  },
  zap: () => {
    tone({ f: 1300, f2: 260, type: 'sawtooth', d: 0.22, v: 0.07 });
    tone({ f: 260, f2: 1300, type: 'sawtooth', t: 0.12, d: 0.22, v: 0.07 });
  },
  thud: () => {
    tone({ f: 130, f2: 48, d: 0.4, v: 0.45 });
    noise({ type: 'lowpass', f: 500, d: 0.22, v: 0.25 });
  },
  sparkle: () => arp([84, 88, 91, 96], 0.055, { d: 0.28, v: 0.1 }),
  coins: () => [0, 0.07, 0.15].forEach(t => {
    tone({ f: 2100 + Math.random() * 200, type: 'triangle', t, d: 0.12, v: 0.08 });
    tone({ f: 2900, t: t + 0.01, d: 0.1, v: 0.05 });
  }),
  bust: () => {
    tone({ f: 330, f2: 110, type: 'sawtooth', d: 0.5, v: 0.09 });
    tone({ f: 165, f2: 70, d: 0.6, v: 0.18 });
  },
  // ไพ่
  card: () => {
    noise({ type: 'highpass', f: 2400, d: 0.07, v: 0.22 });
    tone({ f: 420, f2: 300, type: 'triangle', t: 0.03, d: 0.06, v: 0.08 });
  },
  draw: () => noise({ f: 1600, f2: 3800, q: 2, d: 0.12, v: 0.18 }),
  magic: () => {
    arp([72, 79, 84, 91], 0.05, { d: 0.35, v: 0.09 });
    noise({ type: 'highpass', f: 6000, d: 0.5, v: 0.05 });
  },
  spicy: () => {
    noise({ type: 'highpass', f: 3500, a: 0.02, d: 0.6, v: 0.14 });
    tone({ f: 220, f2: 330, type: 'sawtooth', d: 0.3, v: 0.05 });
  },
  alert: () => [0, 0.16].forEach(t => {
    tone({ f: 988, type: 'square', t, d: 0.07, v: 0.06 });
    tone({ f: 1319, type: 'square', t: t + 0.07, d: 0.07, v: 0.06 });
  }),
  place: () => {
    tone({ f: 520, type: 'triangle', d: 0.12, v: 0.16 });
    noise({ type: 'highpass', f: 1800, d: 0.05, v: 0.1 });
  },
  line: () => arp([67, 71, 74, 79, 83], 0.06, { type: 'triangle', d: 0.25, v: 0.12 }),
  // THE LAST AGE
  hammer: () => [0, 0.14].forEach(t => {
    noise({ f: 2600, q: 3, t, d: 0.06, v: 0.35 });
    tone({ f: 260, f2: 170, type: 'square', t, d: 0.08, v: 0.06 });
  }),
  page: () => {
    noise({ f: 4200, f2: 1400, q: 0.8, d: 0.2, v: 0.16 });
    arp([76, 83], 0.12, { d: 0.6, v: 0.1, t: 0.1 });
  },
  horn: () => {
    tone({ f: midi(55), type: 'sawtooth', a: 0.06, d: 0.45, v: 0.07 });
    tone({ f: midi(62), type: 'sawtooth', t: 0.28, a: 0.06, d: 0.6, v: 0.07 });
  },
  march: () => {
    [0, 0.16, 0.32].forEach(t => tone({ f: 110, f2: 70, t, d: 0.14, v: 0.25 }));
    tone({ f: midi(60), type: 'triangle', t: 0.4, a: 0.03, d: 0.4, v: 0.1 });
  },
  bell: () => {
    tone({ f: midi(84), d: 0.9, v: 0.14 });
    tone({ f: midi(84) * 2.76, d: 0.35, v: 0.04 });
  },
  gong: () => {
    tone({ f: 110, a: 0.01, d: 2.2, v: 0.3 });
    tone({ f: 167, a: 0.01, d: 1.6, v: 0.1 });
    tone({ f: 247, a: 0.01, d: 1.1, v: 0.05 });
    noise({ type: 'lowpass', f: 700, d: 0.5, v: 0.12 });
  },
  epic: () => {
    [50, 57, 62, 65].forEach(n => tone({ f: midi(n), type: 'sawtooth', a: 0.25, d: 2.4, v: 0.05 }));
    arp([69, 72, 74, 77, 81], 0.18, { type: 'triangle', d: 0.6, v: 0.1, t: 0.3 });
  },
};

// ---------- เพลงประกอบ: สุ่มเมโลดีจากบันไดเสียงตามบรรยากาศของแต่ละเกม ----------
const MOODS = {
  lastage: { bpm: 66, root: 50, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 5, 2, 6], lead: 'triangle', density: 0.42 },
  stardash: { bpm: 96, root: 57, scale: [0, 2, 4, 7, 9], chords: [0, 3, 4, 2], lead: 'sine', density: 0.55 },
  shed: { bpm: 112, root: 60, scale: [0, 2, 4, 7, 9], chords: [0, 3, 4, 3], lead: 'triangle', density: 0.6 },
  pig: { bpm: 108, root: 62, scale: [0, 2, 4, 7, 9], chords: [0, 4, 3, 4], lead: 'triangle', density: 0.5 },
  xo: { bpm: 84, root: 64, scale: [0, 2, 4, 7, 9], chords: [0, 3, 1, 4], lead: 'sine', density: 0.4 },
};
let mood = null;
let timer = null;
let step = 0;
let nextAt = 0;
let walk = 0;

function noteOf(m, degree, octave = 0) {
  const n = m.scale.length;
  const k = ((degree % n) + n) % n;
  return m.root + m.scale[k] + 12 * (octave + Math.floor(degree / n));
}

function scheduleStep(m, at) {
  const beat = 60 / m.bpm / 2;
  const bar = Math.floor(step / 8) % m.chords.length;
  const chord = m.chords[bar];
  if (step % 8 === 0) {
    for (const deg of [chord, chord + 2, chord + 4]) tone({ f: midi(noteOf(m, deg)), type: 'sine', at, a: 0.6, d: beat * 8, v: 0.035, bus: musicBus });
    tone({ f: midi(noteOf(m, chord, -1)), type: 'triangle', at, a: 0.02, d: beat * 3, v: 0.07, bus: musicBus });
  }
  if (step % 8 === 4) tone({ f: midi(noteOf(m, chord, -1)), type: 'triangle', at, a: 0.02, d: beat * 3, v: 0.05, bus: musicBus });
  if (Math.random() < m.density) {
    walk = Math.max(-2, Math.min(9, walk + [-2, -1, 1, 1, 2][Math.floor(Math.random() * 5)]));
    tone({ f: midi(noteOf(m, chord + walk, 1)), type: m.lead, at, a: 0.01, d: beat * 1.6, v: 0.045, bus: musicBus });
  }
  step += 1;
  return beat;
}

function syncMusic() {
  if (!ac) return;
  const want = mode === 'all' && mood && MOODS[mood] && !document.hidden && ac.state === 'running';
  musicBus.gain.setTargetAtTime(want ? 0.85 : 0, ac.currentTime, 0.4);
  if (want && !timer) {
    nextAt = ac.currentTime + 0.1;
    timer = setInterval(() => {
      const m = MOODS[mood];
      if (!m) return;
      while (nextAt < ac.currentTime + 0.25) nextAt += scheduleStep(m, nextAt);
    }, 60);
  } else if (!want && timer) {
    clearInterval(timer);
    timer = null;
  }
}

export const sfx = {
  play(name) {
    if (mode === 'off' || !SOUNDS[name]) return;
    audio();
    if (!ready()) return;
    const now = performance.now();
    if (now - (lastPlayed.get(name) || 0) < 45) return;
    lastPlayed.set(name, now);
    try { SOUNDS[name](); } catch (e) { /* เสียงเล่นไม่ได้ ไม่ต้องทำให้เกมสะดุด */ }
  },
  music(id) {
    if (id === mood) return;
    mood = id;
    step = 0;
    walk = 0;
    syncMusic();
  },
  get mode() { return mode; },
  next() {
    mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    try { window.localStorage.setItem(KEY, mode); } catch (e) { /* ไม่เป็นไร */ }
    unlock();
    syncMusic();
    listeners.forEach(fn => fn(mode));
    return mode;
  },
  onChange(fn) { listeners.add(fn); },
  names: Object.keys(SOUNDS),
};
