// เกม "ซิ่งข้ามดาว" แข่งพายานข้ามกระดานอวกาศ 64 ช่อง สำหรับ 2–10 คน
// แนวเดียวกับเกมเดินตามเต๋าแบบบันไดงู แต่กติกา ชื่อ และภาพคิดขึ้นใหม่ทั้งหมด:
//   จรวดพาพุ่งขึ้น หลุมดำดูดร่วงลง ดาวตกให้ทอยซ้ำ อุกกาบาตทำให้ข้ามตา ประตูมิติสลับที่กับคนข้างหน้า
// ทั้งกติกา (setup / turn / move / result) และหน้าจอ (render) อยู่ในไฟล์นี้ไฟล์เดียว
import { sfx } from '../sfx.js';

const END = 64;    // ช่องสุดท้าย "ดาวบ้าน"
const N = 8;       // กระดาน 8×8 เดินซิกแซกจากล่างซ้ายขึ้นไปบน
const DIE = 1050;  // เวลาลูกเต๋ากลิ้ง (ms)
const HOP = 190;   // เวลาเดินช่องละ (ms)

// ช่องพิเศษ ใช้เลขช่อง
const ROCKETS = { 4: 18, 13: 30, 27: 44, 39: 54 };        // ฐานจรวด → ช่องที่ไปลง
const HOLES = { 16: 6, 34: 19, 47: 29, 55: 38, 62: 45 };  // หลุมดำ → ช่องที่โผล่ออก
const STARS = [9, 23, 37, 51];                             // ดาวตก: ทอยอีกครั้ง
const METEORS = [20, 43, 58];                              // อุกกาบาต: ข้ามตาถัดไป 1 ตา
const WARPS = [11, 32, 49];                                // ประตูมิติ: สลับที่กับยานข้างหน้าที่ใกล้ที่สุด

function kindAt(n) {
  if (ROCKETS[n]) return 'rocket';
  if (HOLES[n]) return 'hole';
  if (STARS.includes(n)) return 'star';
  if (METEORS.includes(n)) return 'meteor';
  if (WARPS.includes(n)) return 'warp';
  return null;
}

// ---------- ตำแหน่งบนกระดาน ----------
// ช่อง n อยู่คอลัมน์ c แถว r (r นับจากแถวบนสุด) แถวล่างเดินซ้ายไปขวา แถวถัดไปเดินกลับ
function cellXY(n) {
  const i = Math.max(1, Math.min(END, n)) - 1;
  const row = Math.floor(i / N);
  const k = i % N;
  return { c: row % 2 === 0 ? k : N - 1 - k, r: N - 1 - row };
}
const sx = n => cellXY(n).c * 100 + 50;   // จุดกลางช่อง ในหน่วยของภาพกระดาน (กว้าง 800)
const sy = n => cellXY(n).r * 100 + 50;
const center = n => ({ x: sx(n) / 8, y: sy(n) / 8 });   // เป็น % ของกระดาน

// เส้นโค้งจากช่อง a ไปช่อง b (ใช้วาดทางจรวด/หลุมดำ และให้ยานบินตาม)
function arc(a, b, bend) {
  const x1 = sx(a), y1 = sy(a), x2 = sx(b), y2 = sy(b);
  return { x1, y1, x2, y2, qx: (x1 + x2) / 2 - (y2 - y1) * bend, qy: (y1 + y2) / 2 + (x2 - x1) * bend };
}
function onArc(k, t) {
  const u = 1 - t;
  return { x: u * u * k.x1 + 2 * u * t * k.qx + t * t * k.x2, y: u * u * k.y1 + 2 * u * t * k.qy + t * t * k.y2 };
}
const ROCKET_ARCS = {};
Object.entries(ROCKETS).forEach(([a, b], i) => { ROCKET_ARCS[a] = arc(+a, b, i % 2 ? 0.22 : -0.22); });
const HOLE_ARCS = {};
Object.entries(HOLES).forEach(([a, b], i) => { HOLE_ARCS[a] = arc(+a, b, i % 2 ? -0.26 : 0.26); });

// ยานหลายลำในช่องเดียวกันจัดเรียงเป็นตารางเล็ก ๆ
const SOLO = 0.56;   // ขนาดยานตอนอยู่ช่องเดียว (เทียบกับความกว้างช่อง)
function layout(pos) {
  const groups = new Map();
  pos.forEach((p, i) => { const g = groups.get(p) || []; g.push(i); groups.set(p, g); });
  const out = [];
  for (const [cell, seats] of groups) {
    const { c, r } = cellXY(cell);
    const k = seats.length;
    const cols = k === 1 ? 1 : k <= 4 ? 2 : k <= 9 ? 3 : 4;
    const rows = Math.ceil(k / cols);
    const size = k === 1 ? SOLO : k <= 4 ? 0.4 : k <= 9 ? 0.29 : 0.235;
    const gap = size * 1.04;
    seats.forEach((seat, j) => {
      const row = Math.floor(j / cols);
      const inRow = Math.min(cols, k - row * cols);
      const col = j % cols;
      out[seat] = {
        x: ((c + 0.5 + (col - (inRow - 1) / 2) * gap) / N) * 100,
        y: ((r + 0.5 + (row - (rows - 1) / 2) * gap) / N) * 100,
        s: (size / N) * 100,
      };
    });
  }
  return out;
}

// ---------- ภาพกระดาน (วาดครั้งเดียวตอนโหลดไฟล์ ทุกคนเห็นเหมือนกัน) ----------
const STAR_PTS = (() => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? 11 : 26;
    pts.push(`${(6 + Math.cos(a) * rad).toFixed(1)},${(-4 + Math.sin(a) * rad).toFixed(1)}`);
  }
  return pts.join(' ');
})();

const SYMBOLS = `
<symbol id="sd-rocket" viewBox="-50 -50 100 100">
<path d="M-10 22Q0 54 10 22Z" fill="#ffc93c"/><path d="M-5 22Q0 40 5 22Z" fill="#ff5a3c"/>
<path d="M-13 12-27 28V11l13-10Z" fill="#ff5a3c" stroke="#0d0e2a" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M13 12 27 28V11L14 1Z" fill="#ff5a3c" stroke="#0d0e2a" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M0-42C17-28 17-4 14 24H-14C-17-4-17-28 0-42Z" fill="#f6f5ff" stroke="#0d0e2a" stroke-width="3.5" stroke-linejoin="round"/>
<circle cy="-8" r="7.5" fill="#3a86ff" stroke="#0d0e2a" stroke-width="3"/>
<path d="M-8-29Q0-35 8-29" fill="none" stroke="#ff5a3c" stroke-width="4.5" stroke-linecap="round"/>
</symbol>
<symbol id="sd-hole" viewBox="-50 -50 100 100">
<circle r="42" fill="#9b5de5" opacity=".28"/><circle r="31" fill="#2a0f5c" stroke="#0d0e2a" stroke-width="3"/>
<g fill="none" stroke-linecap="round"><path d="M0-31A31 31 0 0 1 29 11" stroke="#c9a8ff" stroke-width="5"/><path d="M0 31A31 31 0 0 1-29-11" stroke="#c9a8ff" stroke-width="5"/>
<path d="M15-10A17 17 0 0 1-4 17" stroke="#efe4ff" stroke-width="4"/><path d="M-15 10A17 17 0 0 1 4-17" stroke="#efe4ff" stroke-width="4"/></g>
<circle r="9" fill="#05061a"/>
</symbol>
<symbol id="sd-star" viewBox="-50 -50 100 100">
<path d="M-40 32-13 9" stroke="#ffe7a3" stroke-width="8" stroke-linecap="round" opacity=".75"/>
<path d="M-34 18-17 4" stroke="#ffe7a3" stroke-width="5" stroke-linecap="round" opacity=".5"/>
<polygon points="${STAR_PTS}" fill="#ffc93c" stroke="#0d0e2a" stroke-width="3.5" stroke-linejoin="round"/>
</symbol>
<symbol id="sd-meteor" viewBox="-50 -50 100 100">
<path d="M-40-38 2-6" stroke="#ff8a3c" stroke-width="13" stroke-linecap="round" opacity=".55"/>
<path d="M-30-38 0-12" stroke="#ffc93c" stroke-width="6" stroke-linecap="round" opacity=".85"/>
<circle cx="10" cy="8" r="23" fill="#8a8fa8" stroke="#0d0e2a" stroke-width="3.5"/>
<circle cx="2" cy="2" r="5.5" fill="#5f6380"/><circle cx="18" cy="16" r="4.5" fill="#5f6380"/><circle cx="17" cy="-2" r="2.8" fill="#5f6380"/>
</symbol>
<symbol id="sd-warp" viewBox="-50 -50 100 100">
<circle r="36" fill="none" stroke="#14b8c4" stroke-width="7" stroke-dasharray="15 9"/>
<circle r="23" fill="#0b3b52" stroke="#7fe7f0" stroke-width="4"/><circle r="10" fill="#bff6ff"/>
</symbol>
<symbol id="sd-home" viewBox="-50 -50 100 100">
<path d="M-40 10C-46-2-18-14 14-18S50-14 44-4" fill="none" stroke="#ffc93c" stroke-width="6" stroke-linecap="round"/>
<circle cy="2" r="25" fill="#22b07d" stroke="#0d0e2a" stroke-width="3.5"/>
<path d="M-17-4Q-3-12 9-3T21-2" fill="none" stroke="#8ae6bf" stroke-width="5" stroke-linecap="round"/>
<path d="M-44-2C-50 12-14 24 18 18S54-2 44-4" fill="none" stroke="#ffc93c" stroke-width="6" stroke-linecap="round"/>
<path d="M4-23V-46" stroke="#0d0e2a" stroke-width="3.5" stroke-linecap="round"/><path d="M4-46 23-40 4-33Z" fill="#ff5a3c" stroke="#0d0e2a" stroke-width="3" stroke-linejoin="round"/>
</symbol>
<symbol id="sd-pad" viewBox="-50 -50 100 100">
<ellipse cy="20" rx="36" ry="12" fill="#3a86ff" stroke="#0d0e2a" stroke-width="3.5"/><ellipse cy="16" rx="23" ry="6" fill="#bcd6ff"/>
<path d="M0 2V-30M-12-18 0-31 12-18" fill="none" stroke="#bcd6ff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</symbol>`;

const TINT = {
  start: 'rgba(58,134,255,.3)', end: 'rgba(34,176,125,.34)', rocket: 'rgba(255,201,60,.24)', hole: 'rgba(155,93,229,.36)',
  star: 'rgba(255,201,60,.14)', meteor: 'rgba(255,90,60,.22)', warp: 'rgba(20,184,196,.26)',
};

const MAP = (() => {
  let s = `<svg class="sd-map" viewBox="0 0 800 800" aria-hidden="true"><defs>
<radialGradient id="sd-sky" cx="50%" cy="36%" r="78%"><stop offset="0" stop-color="#3d2f9c"/><stop offset=".55" stop-color="#1e1c68"/><stop offset="1" stop-color="#0b0c33"/></radialGradient>${SYMBOLS}</defs>`;
  s += '<rect width="800" height="800" fill="url(#sd-sky)"/>';
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 80; i++) {
    s += `<circle cx="${(rnd() * 800).toFixed(0)}" cy="${(rnd() * 800).toFixed(0)}" r="${(0.8 + rnd() * 2.4).toFixed(1)}" fill="#fff" opacity="${(0.2 + rnd() * 0.6).toFixed(2)}"/>`;
  }
  for (let n = 1; n <= END; n++) {
    const { c, r } = cellXY(n);
    const k = n === 1 ? 'start' : n === END ? 'end' : kindAt(n);
    const fill = TINT[k] || ((c + r) % 2 ? 'rgba(255,255,255,.075)' : 'rgba(255,255,255,.14)');
    s += `<rect x="${c * 100 + 5}" y="${r * 100 + 5}" width="90" height="90" rx="18" fill="${fill}"/>`;
  }
  // เส้นจุดบอกทางเดิน 1 → 64
  const route = [];
  for (let n = 1; n <= END; n++) route.push(`${sx(n)},${sy(n)}`);
  s += `<polyline points="${route.join(' ')}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 14"/>`;
  for (const k of Object.values(HOLE_ARCS)) {
    s += `<path d="M${k.x1} ${k.y1}Q${k.qx.toFixed(1)} ${k.qy.toFixed(1)} ${k.x2} ${k.y2}" fill="none" stroke="#b38cff" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 13" opacity=".9"/>`;
    s += `<circle cx="${k.x2}" cy="${k.y2}" r="28" fill="none" stroke="#b38cff" stroke-width="4" stroke-dasharray="4 7"/>`;
  }
  for (const k of Object.values(ROCKET_ARCS)) {
    const d = `M${k.x1} ${k.y1}Q${k.qx.toFixed(1)} ${k.qy.toFixed(1)} ${k.x2} ${k.y2}`;
    s += `<path d="${d}" fill="none" stroke="rgba(255,201,60,.24)" stroke-width="20" stroke-linecap="round"/>`;
    s += `<path d="${d}" fill="none" stroke="#ffc93c" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 14"/>`;
    s += `<circle cx="${k.x2}" cy="${k.y2}" r="29" fill="none" stroke="#ffc93c" stroke-width="4" stroke-dasharray="5 7"/>`;
  }
  const icon = (id, n, size) => `<use href="#sd-${id}" x="${sx(n) - size / 2}" y="${sy(n) - size / 2 + 6}" width="${size}" height="${size}"/>`;
  for (const a of Object.keys(ROCKETS)) {
    const k = ROCKET_ARCS[a];
    const ang = (Math.atan2(k.qy - k.y1, k.qx - k.x1) * 180) / Math.PI + 90;
    s += `<g transform="rotate(${ang.toFixed(1)} ${sx(+a)} ${sy(+a) + 6})">${icon('rocket', +a, 68)}</g>`;
  }
  for (const a of Object.keys(HOLES)) s += `<g class="sd-spin">${icon('hole', +a, 72)}</g>`;
  STARS.forEach(n => { s += icon('star', n, 64); });
  METEORS.forEach(n => { s += icon('meteor', n, 62); });
  WARPS.forEach(n => { s += `<g class="sd-spin r">${icon('warp', n, 64)}</g>`; });
  s += icon('pad', 1, 66) + icon('home', END, 84);
  for (let n = 1; n <= END; n++) {
    const { c, r } = cellXY(n);
    s += `<text x="${c * 100 + 15}" y="${r * 100 + 33}" font-size="23" fill="rgba(255,255,255,${kindAt(n) || n === 1 || n === END ? '.85' : '.6'})">${n}</text>`;
  }
  s += `<text x="${sx(1)}" y="${sy(1) + 41}" font-size="17" text-anchor="middle" fill="#bcd6ff">ฐาน</text>`;
  return s + '</svg>';
})();

// ---------- ข้อความ ----------
function nameOf(players, i) { return (players[i] && players[i].name) || 'ผู้เล่น'; }

function eventText(e, players) {
  const who = nameOf(players, e.seat);
  const base = `${who} ทอยได้ ${e.roll}`;
  if (e.win) return `${base} ถึงดาวบ้านแล้ว!`;
  if (e.kind === 'rocket') return `${base} ขึ้นจรวดที่ช่อง ${e.land} พุ่งไปช่อง ${e.to}!`;
  if (e.kind === 'hole') return `${base} ตกหลุมดำช่อง ${e.land} หลุดไปโผล่ช่อง ${e.to}`;
  if (e.kind === 'star') return `${base} เจอดาวตกที่ช่อง ${e.land} ได้ทอยอีกครั้ง!`;
  if (e.kind === 'meteor') return `${base} โดนอุกกาบาตที่ช่อง ${e.land} ต้องข้ามตาถัดไป`;
  if (e.kind === 'warp') {
    return e.with != null
      ? `${base} เข้าประตูมิติช่อง ${e.land} สลับที่กับ ${nameOf(players, e.with)}`
      : `${base} เข้าประตูมิติช่อง ${e.land} แต่ไม่มีใครอยู่ข้างหน้า`;
  }
  return `${base} ไปช่อง ${e.to}`;
}

// สีตัวเลขบนยาน: เลือกสีที่อ่านชัดกว่าบนสีประจำที่นั่ง
function inkOn(hex) {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  const L = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  return (L + 0.05) / 0.0557 >= 1.05 / (L + 0.05) ? '#0d0e2a' : '#ffffff';
}

// ---------- ภาพเคลื่อนไหวของการเดินหนึ่งครั้ง ----------
function timeline(e) {
  const steps = Math.max(0, e.land - e.from);
  const special = e.kind === 'rocket' ? 1000 : e.kind === 'hole' ? 1150 : e.kind === 'warp' && e.with != null ? 950
    : e.kind === 'meteor' ? 560 : e.kind === 'star' ? 520 : 0;
  const move = DIE + 120 + steps * HOP;   // เวลาที่ยานถึงช่องที่ทอยได้
  return { steps, move, special, total: move + special + 220 };
}

const UP = 'cubic-bezier(.2,.7,.4,1)';
const DOWN = 'cubic-bezier(.6,0,.8,.45)';

function run(tok, K, total) {
  const frames = K.map(k => ({
    left: k.x + '%', top: k.y + '%', transform: `rotate(${k.r || 0}deg) scale(${k.sc})`,
    offset: Math.max(0, Math.min(1, k.t / total)), easing: k.e || 'linear',
  }));
  tok.classList.add('sd-moving');
  const done = () => tok.classList.remove('sd-moving');
  try { tok.animate(frames, { duration: total }).finished.then(done, done); } catch (err) { done(); }
}

function animateMove(board, e, prev, s, tl, fx, mine) {
  const toks = board._toks;
  const was = layout(prev.pos);
  const fin = layout(s.pos);
  toks.forEach(t => t.getAnimations && t.getAnimations().forEach(a => a.cancel()));
  const later = (ms, fn) => setTimeout(() => { if (board.isConnected) fn(); }, ms);
  const i = e.seat;
  const solo = (SOLO / N) * 100;
  const hop = solo / fin[i].s;
  const K = [];
  const add = (t, x, y, sc, r, ease) => K.push({ t, x, y, sc, r, e: ease });
  let x = was[i].x;
  let y = was[i].y;
  let t = DIE + 120;
  add(0, x, y, was[i].s / fin[i].s);
  add(t, x, y, was[i].s / fin[i].s, 0, UP);
  for (let k = 1; k <= tl.steps; k++) {
    const c = center(e.from + k);
    add(t + HOP / 2, (x + c.x) / 2, (y + c.y) / 2 - 3.4, hop * 1.22, 0, DOWN);
    add(t + HOP, c.x, c.y, hop, 0, UP);
    later(t + HOP, () => sfx.play('hop'));
    x = c.x; y = c.y; t += HOP;
  }
  const tok = toks[i];
  if (e.kind === 'rocket') {
    const k = ROCKET_ARCS[e.land];
    for (let j = 1; j <= 14; j++) {
      const q = j / 14;
      const eased = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
      const p = onArc(k, eased);
      add(t + tl.special * 0.92 * q, p.x / 8, p.y / 8, hop * (1 + 0.6 * Math.sin(Math.PI * q)));
    }
    later(t, () => { sfx.play('whoosh'); fx.burstFrom(tok, { count: 18, colors: ['#ff5a3c', '#ffc93c', '#ff8a3c', '#ffffff'], speed: 0.9 }); if (mine) fx.haptic(30); });
    later(t + tl.special * 0.92, () => fx.burstFrom(tok, { count: 20, colors: ['#ffc93c', '#ffffff', '#3a86ff'] }));
  } else if (e.kind === 'hole') {
    add(t + 700, x, y, 0.02, 900, 'cubic-bezier(.5,0,.9,.6)');
    const c = center(e.to);
    add(t + 720, c.x, c.y, 0.02, 0, 'cubic-bezier(.2,1.5,.5,1)');
    add(t + 1000, c.x, c.y, hop * 1.3, 0);
    add(t + tl.special, c.x, c.y, hop, 0);
    later(t + 120, () => sfx.play('fall'));
    later(t + 650, () => { fx.shake(board, { px: 5, duration: 420 }); if (mine) fx.haptic([30, 40, 30]); });
    later(t + 760, () => fx.burstFrom(tok, { count: 14, colors: ['#9b5de5', '#c9a8ff', '#ffffff'], speed: 0.7 }));
  } else if (e.kind === 'warp' && e.with != null) {
    const c = center(e.to);
    add(t + 320, x, y, 0.02, -360, 'cubic-bezier(.5,0,.9,.6)');
    add(t + 340, c.x, c.y, 0.02, 0, 'cubic-bezier(.2,1.5,.5,1)');
    add(t + 760, c.x, c.y, hop * 1.25, 0);
    add(t + tl.special, c.x, c.y, hop, 0);
    // ยานอีกลำสลับไปอยู่ช่องที่เราเพิ่งไปถึง
    const j = e.with;
    const back = center(e.land);
    run(toks[j], [
      { t: 0, x: was[j].x, y: was[j].y, sc: was[j].s / fin[j].s },
      { t, x: was[j].x, y: was[j].y, sc: was[j].s / fin[j].s },
      { t: t + 320, x: was[j].x, y: was[j].y, sc: 0.02, r: 360, e: 'cubic-bezier(.5,0,.9,.6)' },
      { t: t + 340, x: back.x, y: back.y, sc: 0.02, e: 'cubic-bezier(.2,1.5,.5,1)' },
      { t: t + 760, x: back.x, y: back.y, sc: (solo / fin[j].s) * 1.25 },
      { t: tl.total, x: fin[j].x, y: fin[j].y, sc: 1 },
    ], tl.total);
    later(t, () => { sfx.play('zap'); fx.burstFrom(tok, { count: 12, colors: ['#14b8c4', '#bff6ff', '#ffffff'], speed: 0.7 }); fx.burstFrom(toks[j], { count: 12, colors: ['#14b8c4', '#bff6ff', '#ffffff'], speed: 0.7 }); });
  } else if (e.kind === 'meteor') {
    [1.3, -1.1, 0.8, -0.5, 0.2].forEach((d, k) => add(t + 90 * (k + 1), x + d, y, hop, 0));
    later(t, () => { sfx.play('thud'); fx.shake(board, { px: 7, duration: 480 }); fx.burstFrom(tok, { count: 14, colors: ['#8a8fa8', '#ff8a3c', '#ffc93c'], speed: 0.8 }); if (mine) fx.haptic([40, 30, 40]); });
  } else if (e.kind === 'star') {
    add(t + 240, x, y - 4, hop * 1.4, 0, DOWN);
    add(t + 480, x, y, hop, 0);
    later(t, () => { sfx.play('sparkle'); fx.burstFrom(tok, { count: 22, colors: ['#ffc93c', '#ffe7a3', '#ffffff'], speed: 1.1 }); });
  }
  if (e.win) later(t, () => fx.burstFrom(tok, { count: 30, colors: ['#22b07d', '#ffc93c', '#ffffff', '#ff5a3c'], speed: 1.3 }));
  add(tl.total, fin[i].x, fin[i].y, 1, 0);
  run(tok, K, tl.total);

  // ยานลำอื่นที่ต้องขยับหลบ (ยานออกจากช่องที่อยู่ด้วยกัน หรือมาลงช่องเดียวกัน)
  toks.forEach((tk, j) => {
    if (j === i || j === e.with) return;
    const a = was[j];
    const b = fin[j];
    if (Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01 && Math.abs(a.s - b.s) < 0.001) return;
    const arrive = s.pos[j] === s.pos[i];
    try {
      tk.animate([
        { left: a.x + '%', top: a.y + '%', transform: `scale(${a.s / b.s})` },
        { left: b.x + '%', top: b.y + '%', transform: 'scale(1)' },
      ], { duration: 280, delay: arrive ? tl.total - 280 : DIE + 120, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
    } catch (err) { /* เบราว์เซอร์เก่า: ข้ามภาพเคลื่อนไหว */ }
  });
}

function buildBoard(players) {
  const wrap = document.createElement('div');
  wrap.className = 'sd-board';
  wrap.setAttribute('role', 'img');
  wrap.innerHTML = MAP + '<div class="sd-toks"></div>';
  const layer = wrap.lastElementChild;
  wrap._toks = players.map((p, i) => {
    const t = document.createElement('div');
    t.className = 'sd-tok';
    t.style.setProperty('--c', p.color);
    t.style.setProperty('--t', inkOn(p.color));
    t.setAttribute('aria-hidden', 'true');
    t.innerHTML = `<b>${i + 1}</b>`;
    layer.append(t);
    return t;
  });
  return wrap;
}

const LEGEND = [['rocket', 'จรวด พุ่งขึ้น'], ['hole', 'หลุมดำ ร่วงลง'], ['star', 'ดาวตก ทอยอีก'], ['meteor', 'อุกกาบาต ข้ามตา'], ['warp', 'ประตูมิติ สลับที่']];

export default {
  id: 'stardash',
  name: 'ซิ่งข้ามดาว',
  tagline: 'ทอยเต๋าพายานข้ามอวกาศ เจอจรวดพุ่งขึ้น เจอหลุมดำร่วงลง ใครถึงดาวบ้านก่อนชนะ',
  color: '#6a4cf2',
  minPlayers: 2,
  maxPlayers: 10,
  rules: [
    'ทุกคนเริ่มที่ฐานปล่อย (ช่อง 1) ถึงตาใครให้กด "ทอยเต๋า" ยานจะเดินตามแต้มไปตามเส้นจุด',
    'จรวด: หยุดที่ฐานจรวด ยานจะพุ่งไปช่องปลายเส้นสีเหลืองทันที',
    'หลุมดำ: หยุดตรงหลุม ยานจะถูกดูดไปโผล่ช่องปลายเส้นสีม่วง',
    'ดาวตก: ได้ทอยอีกครั้งทันที',
    'อุกกาบาต: ยานเสียหาย ต้องข้ามตาถัดไป 1 ตา',
    'ประตูมิติ: สลับที่กับยานที่อยู่ข้างหน้าใกล้ที่สุด ถ้าคุณนำอยู่ ประตูจะไม่ทำอะไร',
    'ช่องที่ไปโผล่จากจรวด หลุมดำ หรือประตูมิติ จะไม่ทำงานซ้ำ',
    'ใครถึงช่อง 64 "ดาวบ้าน" ก่อน ชนะ แต้มเกินก็นับว่าถึง',
  ],
  cover: `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="320" height="200" fill="#6a4cf2"/>
<circle cx="262" cy="40" r="70" fill="#7b62f6"/><circle cx="40" cy="196" r="72" fill="#5636d8"/>
<g fill="#fff"><circle cx="34" cy="30" r="2.6"/><circle cx="112" cy="20" r="2"/><circle cx="190" cy="118" r="1.8"/><circle cx="300" cy="104" r="2.4"/><circle cx="146" cy="176" r="1.8"/><circle cx="20" cy="104" r="2"/><circle cx="214" cy="186" r="2.2"/></g>
<g transform="translate(258 150)"><circle r="34" fill="#9b5de5" opacity=".45"/><circle r="25" fill="#2a0f5c" stroke="#1a1b3a" stroke-width="3"/>
<g fill="none" stroke-linecap="round"><path d="M0-25A25 25 0 0 1 23 9" stroke="#c9a8ff" stroke-width="4"/><path d="M0 25A25 25 0 0 1-23-9" stroke="#c9a8ff" stroke-width="4"/></g><circle r="7" fill="#05061a"/></g>
<path d="M34 186Q108 168 140 118T224 58" fill="none" stroke="#ffc93c" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 15"/>
<g transform="translate(246 46)"><path d="M-46 8C-52-6-18-18 14-22S54-18 48-6" fill="none" stroke="#ffc93c" stroke-width="7" stroke-linecap="round"/>
<circle r="27" fill="#22b07d" stroke="#1a1b3a" stroke-width="4"/><path d="M-18-6Q-3-14 10-5T22-4" fill="none" stroke="#8ae6bf" stroke-width="5" stroke-linecap="round"/>
<path d="M-50-4C-56 12-16 26 20 20S60-2 48-6" fill="none" stroke="#ffc93c" stroke-width="7" stroke-linecap="round"/></g>
<g transform="translate(140 116) rotate(44) scale(1.25)">
<path d="M-10 22Q0 54 10 22Z" fill="#ffc93c"/><path d="M-5 22Q0 40 5 22Z" fill="#ff5a3c"/>
<path d="M-13 12-27 28V11l13-10Z" fill="#ff5a3c" stroke="#1a1b3a" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M13 12 27 28V11L14 1Z" fill="#ff5a3c" stroke="#1a1b3a" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M0-42C17-28 17-4 14 24H-14C-17-4-17-28 0-42Z" fill="#f6f5ff" stroke="#1a1b3a" stroke-width="3.5" stroke-linejoin="round"/>
<circle cy="-8" r="7.5" fill="#3a86ff" stroke="#1a1b3a" stroke-width="3"/></g>
<g fill="#ffc93c" stroke="#1a1b3a" stroke-width="2"><circle cx="64" cy="64" r="6"/><circle cx="290" cy="196" r="5"/></g>
</svg>`,
  css: `
.sd{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(250px,1fr);grid-template-areas:"board roll" "board rank" "board log";grid-template-rows:auto auto 1fr;gap:16px 24px;align-items:start}
.sd-roll{grid-area:roll;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:8px 16px;padding:14px 16px;border:2px solid #0d0e2a;border-radius:18px;background:rgba(255,255,255,.06)}
.sd-die{grid-row:span 2;display:grid;place-items:center;width:88px;height:92px}
.sd-say{min-height:2.9em;font-size:17px;font-weight:800;line-height:1.45;color:var(--on-table)}
.sd-say.sd-wait{font-weight:600;color:var(--on-table-soft)}
.sd-roll .btn{justify-self:start}
.sd-boardcol{grid-area:board;display:grid;gap:12px}
.sd-board{position:relative;container-type:inline-size;width:100%;max-width:680px;aspect-ratio:1;margin-inline:auto;border:2px solid #0d0e2a;border-radius:20px;overflow:hidden;background:#0b0c33;box-shadow:5px 5px 0 #0d0e2a}
.sd-map{position:absolute;inset:0;display:block;width:100%;height:100%}
.sd-map text{font-family:var(--font);font-weight:800}
.sd-spin{transform-box:fill-box;transform-origin:center;animation:sd-spin 9s linear infinite}
.sd-spin.r{animation-duration:13s;animation-direction:reverse}
@keyframes sd-spin{to{transform:rotate(360deg)}}
.sd-toks{position:absolute;inset:0;pointer-events:none}
.sd-tok{position:absolute;z-index:1;display:grid;place-items:center;width:calc(var(--s)*1cqw);height:calc(var(--s)*1cqw);margin:calc(var(--s)*-.5cqw) 0 0 calc(var(--s)*-.5cqw);border:max(1.5px,.4cqw) solid #0d0e2a;border-radius:50%;background:radial-gradient(circle at 34% 30%,rgba(255,255,255,.62),rgba(255,255,255,0) 46%),var(--c);box-shadow:0 .55cqw 0 #0d0e2a;color:var(--t);font:900 calc(var(--s)*.5cqw)/1 var(--font)}
.sd-tok b{font-weight:900}
.sd-tok.sd-me{outline:max(2px,.5cqw) solid #fff;outline-offset:max(1px,.2cqw)}
.sd-tok.sd-now{z-index:2}
.sd-tok.sd-now::after{content:"";position:absolute;inset:-30%;border:max(2px,.45cqw) solid var(--sun);border-radius:50%;animation:sd-ping 1.3s ease-out infinite}
.sd-tok.sd-moving{z-index:3}
.sd-tok.sd-stun::before{content:"";position:absolute;top:-24%;right:-24%;width:46%;height:46%;border:max(1px,.3cqw) solid #0d0e2a;border-radius:50%;background:#8a8fa8;box-shadow:inset -.35cqw -.35cqw 0 #5f6380}
@keyframes sd-ping{0%{transform:scale(.8);opacity:1}100%{transform:scale(1.3);opacity:0}}
.sd-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;font-size:13px;color:var(--on-table-soft)}
.sd-legend span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.sd-legend svg{width:24px;height:24px}
.sd-box{padding:12px 14px;border:2px solid #0d0e2a;border-radius:16px;background:var(--card);color:var(--ink);box-shadow:4px 4px 0 #0d0e2a}
.sd-box h3{margin-bottom:6px;font-size:16px;font-weight:800;font-stretch:90%}
.sd-rankbox{grid-area:rank}
.sd-logbox{grid-area:log}
.sd-rank,.sd-log{display:grid;gap:4px;margin:0;padding:0;list-style:none}
.sd-rank li{display:grid;grid-template-columns:1.3em auto minmax(0,1fr) auto;align-items:center;gap:8px;min-height:32px;padding:0 6px;border-radius:10px}
.sd-rank li.sd-now{background:var(--mute);box-shadow:inset 0 0 0 2px var(--sun)}
.sd-place{font-weight:800;color:var(--soft);font-variant-numeric:tabular-nums}
.sd-name{overflow:hidden;font-weight:700;text-overflow:ellipsis;white-space:nowrap}
.sd-cell{font-size:14px;color:var(--soft);white-space:nowrap;font-variant-numeric:tabular-nums}
.sd-cell b{color:var(--ink);font-weight:800}
.sd-rest{display:inline-block;margin-left:6px;padding:0 7px;border-radius:999px;background:#8a8fa8;color:#fff;font-size:12px;font-weight:700;line-height:1.6}
.sd-dot{display:inline-grid;flex:none;place-items:center;width:24px;height:24px;border:2px solid #0d0e2a;border-radius:50%;background:var(--c);color:var(--t);font-size:12px;font-weight:900;line-height:1}
.sd-log{font-size:15px}
.sd-log li{display:flex;align-items:flex-start;gap:8px}
.sd-log .sd-dot{width:20px;height:20px;margin-top:2px;font-size:10px}
.sd-log .sd-empty{color:var(--soft)}
@media (max-width:760px){
.sd{grid-template-columns:minmax(0,1fr);grid-template-areas:"board" "roll" "rank" "log";gap:14px}
.sd-roll{position:sticky;bottom:max(8px,env(safe-area-inset-bottom));z-index:5;padding:10px 12px;background:linear-gradient(rgba(255,255,255,.07),rgba(255,255,255,.07)),var(--table-2);box-shadow:0 -8px 28px rgba(4,5,26,.5)}
.sd-die{width:72px;height:76px}
.sd-say{font-size:16px}
.sd-rank{grid-template-columns:repeat(auto-fill,minmax(128px,1fr));column-gap:6px}
.sd-rank li{grid-template-columns:1.1em auto minmax(0,1fr);row-gap:0}
.sd-rank .sd-cell{grid-column:3}
}
`,

  setup({ players }) {
    return { pos: players.map(() => 1), stun: players.map(() => 0), turn: 0, last: null, log: [] };
  },

  turn(s) { return s.turn; },

  move(s, m, { seat, players, random }) {
    if (seat !== s.turn) throw new Error('ยังไม่ถึงตาคุณ');
    if (!m || m.type !== 'roll') throw new Error('คำสั่งนี้ใช้ในเกมนี้ไม่ได้');
    const n = players.length;
    const roll = 1 + Math.floor(random() * 6);
    const from = s.pos[seat];
    const land = Math.min(END, from + roll);
    const e = { seat, roll, from, land, to: land, kind: null };
    let again = false;
    if (land < END) {
      const k = kindAt(land);
      e.kind = k;
      if (k === 'rocket') e.to = ROCKETS[land];
      else if (k === 'hole') e.to = HOLES[land];
      else if (k === 'star') again = true;
      else if (k === 'meteor') s.stun[seat] = 1;
      else if (k === 'warp') {
        // ยานข้างหน้าที่ใกล้ที่สุด (ถ้าอยู่ช่องเดียวกันหลายลำ เลือกคนที่ถึงตาถัดจากเราก่อน)
        let best = -1;
        for (let d = 1; d < n; d++) {
          const j = (seat + d) % n;
          if (s.pos[j] > land && (best < 0 || s.pos[j] < s.pos[best])) best = j;
        }
        if (best >= 0) {
          e.with = best;
          e.to = s.pos[best];
          s.pos[best] = land;
        }
      }
    }
    s.pos[seat] = e.to;
    if (e.to >= END) {
      e.win = true;
    } else if (again) {
      e.again = true;
    } else {
      // ส่งตาให้คนถัดไป ข้ามคนที่โดนอุกกาบาต
      let t = seat;
      const skipped = [];
      for (let guard = 0; guard < n * 2; guard++) {
        t = (t + 1) % n;
        if (s.stun[t] > 0) { s.stun[t] -= 1; skipped.push(t); continue; }
        break;
      }
      s.turn = t;
      if (skipped.length) e.skipped = skipped;
    }
    s.last = e;
    s.log = [e].concat(s.log || []).slice(0, 6);
    return s;
  },

  result(s) {
    const i = s.pos.findIndex(p => p >= END);
    return i < 0 ? null : { winners: [i], message: 'ถึงดาวบ้านเป็นลำแรก' };
  },

  // ใช้ตอนเจ้าของห้องกด "เล่นแทน" ให้คนที่หลุดจากห้อง
  autoMove() { return { type: 'roll' }; },

  render(el, ctx) {
    const { state: s, prev, players, h, fx, myTurn, finished } = ctx;
    const motion = !fx.reduced();
    const fresh = !!(prev && prev.pos && s.last) && ctx.prevMoves !== ctx.moves;
    const e = fresh ? s.last : null;
    const tl = e && motion ? timeline(e) : null;
    if (tl) ctx.suspense(tl.total + 120);

    // กระดาน ยาน และลูกเต๋า อยู่ข้ามการวาดใหม่ ภาพเคลื่อนไหวจึงไม่สะดุด
    const board = ctx.keep('board', () => buildBoard(players));
    const now = performance.now();
    if (tl) {
      board._until = now + tl.total;
      board._pre = { pos: prev.pos, stun: prev.stun, log: prev.log || [] };
    }
    // เผื่อ timer ของเบราว์เซอร์มาเร็วกว่ากำหนดเล็กน้อย: เหลือไม่ถึง 40ms ถือว่าภาพจบแล้ว
    const left = Math.max(0, (board._until || 0) - now);
    const busy = left > 40 ? left : 0;
    // ระหว่างยานกำลังวิ่ง ตาราง/บันทึกยังโชว์ของก่อนทอย จะได้ไม่เฉลยก่อนภาพจบ
    const shown = busy > 0 && board._pre ? board._pre : s;
    const turnSeat = busy > 0 && s.last ? s.last.seat : s.turn;

    const fin = layout(s.pos);
    board._toks.forEach((t, i) => {
      t.style.left = fin[i].x + '%';
      t.style.top = fin[i].y + '%';
      t.style.setProperty('--s', fin[i].s.toFixed(3));
      t.classList.toggle('sd-now', !finished && i === turnSeat);
      t.classList.toggle('sd-me', i === ctx.seat);
      t.classList.toggle('sd-stun', !!shown.stun[i]);
    });
    board.setAttribute('aria-label', 'กระดานอวกาศ 64 ช่อง ตำแหน่งยาน: ' + players.map((p, i) => `${p.name} ช่อง ${shown.pos[i]}`).join(', '));
    if (tl) animateMove(board, e, prev, s, tl, fx, e.seat === ctx.seat);

    const die = ctx.keep('die', () => fx.makeDie({ size: 66 }));
    if (e) { sfx.play('dice'); fx.rollDie(die, e.roll); }
    else if (!busy) fx.setDie(die, s.last ? s.last.roll : null);

    const say = h('p', { class: 'sd-say', role: 'status' });
    const later = (ms, fn) => setTimeout(() => { if (say.isConnected) fn(); }, ms);
    if (tl) {
      say.classList.add('sd-wait');
      say.textContent = 'ลุ้น…';
      later(DIE, () => { say.classList.remove('sd-wait'); say.textContent = `${nameOf(players, e.seat)} ทอยได้ ${e.roll}`; fx.pop(say, { from: 0.8 }); });
      later(tl.move, () => { say.textContent = eventText(e, players); if (e.kind || e.win) fx.pop(say, { from: 0.85 }); });
    } else if (busy) {
      say.classList.add('sd-wait');
      say.textContent = 'ลุ้น…';
    } else {
      say.textContent = s.last ? eventText(s.last, players) : 'กด "ทอยเต๋า" เพื่อปล่อยยานออกจากฐาน';
    }

    const btn = h('button', {
      class: 'btn primary big', type: 'button', 'data-burst': '', disabled: !myTurn || busy > 0 || finished,
      onclick: ev => { ev.currentTarget.disabled = true; ctx.send({ type: 'roll' }); },
    }, 'ทอยเต๋า');
    if (myTurn && busy > 0 && !finished) setTimeout(() => { if (btn.isConnected) btn.disabled = false; }, busy);

    const dot = i => h('span', { class: 'sd-dot', style: { '--c': players[i].color, '--t': inkOn(players[i].color) }, 'aria-hidden': 'true' }, String(i + 1));
    const order = players.map((p, i) => i).sort((a, b) => (shown.pos[b] - shown.pos[a]) || (a - b));
    const rank = h('ol', { class: 'sd-rank' }, order.map((i, k) => h('li', { class: !finished && i === turnSeat ? 'sd-now' : null },
      h('span', { class: 'sd-place' }, String(k + 1)),
      dot(i),
      h('span', { class: 'sd-name' }, players[i].name),
      h('span', { class: 'sd-cell' }, 'ช่อง ', h('b', {}, String(shown.pos[i])),
        shown.stun[i] ? h('span', { class: 'sd-rest', title: 'โดนอุกกาบาต ข้ามตาถัดไป 1 ตา' }, 'พัก 1 ตา') : null))));

    const lines = [];
    for (const ev of (shown.log || []).slice(0, 5)) {
      (ev.skipped || []).forEach(j => lines.push(h('li', {}, dot(j), h('span', {}, `${nameOf(players, j)} ยังซ่อมยานจากอุกกาบาต ข้ามตานี้`))));
      lines.push(h('li', {}, dot(ev.seat), h('span', {}, eventText(ev, players))));
    }
    const log = h('ul', { class: 'sd-log' }, lines.length ? lines : h('li', { class: 'sd-empty' }, 'ยังไม่มีใครทอย'));

    const legend = h('div', { class: 'sd-legend' }, LEGEND.map(([id, label]) => h('span', {},
      h('span', { html: `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#sd-${id}" width="100" height="100"/></svg>` }), label)));

    el.append(h('div', { class: 'sd' },
      h('div', { class: 'sd-roll' }, h('div', { class: 'sd-die' }, die), say, finished ? null : btn),
      h('div', { class: 'sd-boardcol' }, board, legend),
      h('section', { class: 'sd-box sd-rankbox' }, h('h3', {}, 'อันดับตอนนี้'), rank),
      h('section', { class: 'sd-box sd-logbox' }, h('h3', {}, 'เกิดอะไรขึ้นบ้าง'), log)));
  },
};
