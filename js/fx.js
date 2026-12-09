// =============================================================
//  ชุดเอฟเฟกต์ภาพเคลื่อนไหวของทั้งเว็บ
//  หน้าเว็บใช้ และเกมเรียกใช้ได้ผ่าน ctx.fx เช่น ctx.fx.pop(el)
//  ถ้าเครื่องตั้ง "ลดการเคลื่อนไหว" ไว้ ทุกอย่างในนี้จะไม่ขยับ
// =============================================================
import { makeDie, rollDie, setDie } from './dice.js';

export { makeDie, rollDie, setDie };

const motion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
export function reduced() { return !!(motion && motion.matches); }
export function wait(ms) { return new Promise(r => setTimeout(r, ms)); }
export function rand(a, b) { return a + Math.random() * (b - a); }

// ---------- ความเร่งแบบสปริง ----------
// จำลองสปริงจริงแล้วแปลงเป็น CSS linear() ใช้ได้ทั้งใน CSS และ el.animate()
const linearOK = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)');

function springCurve(stiffness, damping, fallback) {
  if (!linearOK) return { easing: fallback, duration: 650 };
  const dt = 1 / 240;
  let x = 0;
  let v = 0;
  let t = 0;
  const xs = [0];
  for (let i = 0; i < 240 * 3; i++) {
    v += (-stiffness * (x - 1) - damping * v) * dt;
    x += v * dt;
    t += dt;
    xs.push(x);
    if (t > 0.15 && Math.abs(1 - x) < 0.002 && Math.abs(v) < 0.02) break;
  }
  const n = 40;
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(+xs[Math.round((i / n) * (xs.length - 1))].toFixed(3));
  pts[0] = 0;
  pts[n] = 1;
  return { easing: `linear(${pts.join(', ')})`, duration: Math.round(t * 1000) };
}

function bounceCurve() {
  if (!linearOK) return 'cubic-bezier(.3,1.45,.6,1)';
  const f = p => {
    const n = 7.5625;
    const d = 2.75;
    if (p < 1 / d) return n * p * p;
    if (p < 2 / d) { p -= 1.5 / d; return n * p * p + 0.75; }
    if (p < 2.5 / d) { p -= 2.25 / d; return n * p * p + 0.9375; }
    p -= 2.625 / d;
    return n * p * p + 0.984375;
  };
  const pts = [];
  for (let i = 0; i <= 60; i++) pts.push(+f(i / 60).toFixed(3));
  return `linear(${pts.join(', ')})`;
}

export const ease = {
  pop: springCurve(380, 15, 'cubic-bezier(.34,1.56,.64,1)'),
  soft: springCurve(210, 21, 'cubic-bezier(.2,.9,.3,1.05)'),
  wobbly: springCurve(170, 8.5, 'cubic-bezier(.34,1.7,.6,1)'),
  snappy: springCurve(620, 38, 'cubic-bezier(.2,.8,.2,1)'),
  bounce: bounceCurve(),
  out: 'cubic-bezier(.2,.8,.2,1)',
  inOut: 'cubic-bezier(.65,0,.35,1)',
};

{
  const s = document.documentElement.style;
  s.setProperty('--ease-pop', ease.pop.easing);
  s.setProperty('--ease-soft', ease.soft.easing);
  s.setProperty('--ease-wobbly', ease.wobbly.easing);
  s.setProperty('--ease-snappy', ease.snappy.easing);
  s.setProperty('--ease-bounce', ease.bounce);
}

// ---------- el.animate() ที่ไม่พังและเคารพ "ลดการเคลื่อนไหว" ----------
const noop = { finished: Promise.resolve(), cancel() {}, finish() {}, play() {}, pause() {} };

export function animate(el, frames, opts) {
  if (!el || typeof el.animate !== 'function' || reduced()) return noop;
  try { return el.animate(frames, opts); } catch (e) { return noop; }
}

// เด้งเข้ามาจากเล็ก
export function pop(el, { from = 0.4, delay = 0, rotate = 0 } = {}) {
  return animate(el, [
    { transform: `scale(${from}) rotate(${rotate}deg)`, opacity: 0 },
    { transform: 'none', opacity: 1 },
  ], { duration: ease.pop.duration, easing: ease.pop.easing, delay, fill: 'backwards' });
}

// ขยายแวบเดียวแล้วกลับ (ซ้อนกับท่าเดิมของ element ได้)
export function bump(el, { scale = 1.2, delay = 0 } = {}) {
  return animate(el, [{ transform: `scale(${scale})` }, { transform: 'scale(1)' }],
    { duration: ease.pop.duration, easing: ease.pop.easing, delay, composite: 'add' });
}

// ตราประทับ: ใหญ่จากด้านหน้าแล้วกระแทกลง
export function stamp(el, { delay = 0 } = {}) {
  return animate(el, [
    { transform: 'scale(1.9) rotate(-7deg)', opacity: 0 },
    { transform: 'scale(.94) rotate(1deg)', opacity: 1, offset: 0.55 },
    { transform: 'none', opacity: 1 },
  ], { duration: 640, delay, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' });
}

// สั่น เช่น ตอนพลาด
export function shake(el, { px = 9, duration = 480 } = {}) {
  return animate(el, [0, -1, 0.85, -0.6, 0.35, -0.15, 0].map(k => ({ transform: `translateX(${k * px}px) rotate(${k * 0.5}deg)` })),
    { duration, easing: 'ease-out', composite: 'add' });
}

// ตัวเลขวิ่งจาก from ไป to
export function countUp(el, from, to, { duration = 650, delay = 0 } = {}) {
  if (!el) return;
  if (reduced() || from === to) { el.textContent = String(to); return; }
  el.textContent = String(from);
  const t0 = performance.now() + delay;
  const step = now => {
    const p = Math.max(0, Math.min(1, (now - t0) / duration));
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = String(Math.round(from + (to - from) * e));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- ตัวหนังสือ: แยกทีละตัวโดยไม่ทำสระ/วรรณยุกต์หลุด ----------
// ใช้ Intl.Segmenter แยกคำไทยก่อน แล้วแยกเป็นกลุ่มตัวอักษร (พยัญชนะ+สระ+วรรณยุกต์อยู่ด้วยกัน)
export function splitText(el) {
  if (typeof Intl === 'undefined' || !Intl.Segmenter) return null;
  const text = el.textContent;
  const words = new Intl.Segmenter('th', { granularity: 'word' });
  const graphemes = new Intl.Segmenter('th', { granularity: 'grapheme' });
  const chars = [];
  el.setAttribute('aria-label', text);
  el.textContent = '';
  for (const { segment } of words.segment(text)) {
    if (!segment.trim()) { el.append(segment); continue; }
    const w = document.createElement('span');
    w.className = 'fx-w';
    w.setAttribute('aria-hidden', 'true');
    for (const { segment: g } of graphemes.segment(segment)) {
      const c = document.createElement('span');
      c.className = 'fx-c';
      c.textContent = g;
      w.append(c);
      chars.push(c);
    }
    el.append(w);
  }
  return chars;
}

// ---------- ตัวอักษรพลิกแบบป้ายสนามบิน ----------
export function flap(el, text, { delay = 0, alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ', spins = 7, every = 55 } = {}) {
  if (reduced()) { el.textContent = text; return; }
  el.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = text;
  el.append(sr);
  [...text].forEach((ch, i) => {
    const s = document.createElement('span');
    s.className = 'flap';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = alphabet[Math.floor(Math.random() * alphabet.length)];
    el.append(s);
    let left = spins + i * 2;
    const step = () => {
      if (left-- <= 0 || (!s.isConnected && left < spins)) {
        s.textContent = ch;
        animate(s, [{ transform: 'rotateX(80deg)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: ease.pop.duration, easing: ease.pop.easing });
        return;
      }
      s.textContent = alphabet[Math.floor(Math.random() * alphabet.length)];
      animate(s, [{ transform: 'rotateX(75deg)', opacity: 0.5 }, { transform: 'none', opacity: 1 }], { duration: every, easing: 'ease-out' });
      setTimeout(step, every);
    };
    setTimeout(step, delay + i * 70);
  });
}

// ---------- ชิ้นส่วนที่อยู่ข้ามการวาดใหม่ ----------
// หน้าห้องถูกวาดใหม่ทุกครั้งที่ข้อมูลเปลี่ยน สองฟังก์ชันนี้ทำให้ชิ้นเดิม "อยู่ต่อ"
// ภาพเคลื่อนไหวที่กำลังเล่นจึงไม่ถูกตัดกลางทาง
//   keep(key, make)   ใช้ element เดิมทั้งก้อน ไม่แตะข้างใน (เช่น ลูกเต๋า)
//   keyed(key, fresh) ใช้ element เดิม แต่เปลี่ยนข้างในเป็นของใหม่ (ห้ามมี onclick ที่ตัวมันเอง)
let kept = new Map();
let next = new Map();

export function isNew(key) { return !kept.has(key) && !next.has(key); }

export function keep(key, make) {
  let el = next.get(key) || kept.get(key);
  if (!el) el = make();
  next.set(key, el);
  return el;
}

export function keyed(key, fresh) {
  const old = next.get(key) || kept.get(key);
  let el = fresh;
  if (old && old !== fresh && old.tagName === fresh.tagName) {
    for (const a of [...old.attributes]) if (!fresh.hasAttribute(a.name)) old.removeAttribute(a.name);
    for (const a of [...fresh.attributes]) if (old.getAttribute(a.name) !== a.value) old.setAttribute(a.name, a.value);
    old.replaceChildren(...fresh.childNodes);
    el = old;
  }
  next.set(key, el);
  return el;
}

// เรียกหลังวาดเสร็จ: คืนรายการชิ้นที่หายไปในรอบนี้ [[key, el], ...]
export function commit() {
  const gone = [];
  for (const [k, el] of kept) if (!next.has(k)) gone.push([k, el]);
  kept = next;
  next = new Map();
  return gone;
}

export function forget() { kept = new Map(); next = new Map(); }

// ---------- FLIP: ชิ้นที่ย้ายที่หลังวาดใหม่จะเลื่อนไปอย่างนุ่มนวล ----------
export function snapshot(root) {
  const m = new Map();
  if (!root) return m;
  for (const el of root.querySelectorAll('[data-flip]')) m.set(el.getAttribute('data-flip'), el.getBoundingClientRect());
  return m;
}

export function flip(root, before, { duration = 560, easing = ease.soft.easing } = {}) {
  if (reduced() || !before || !before.size) return;
  for (const el of root.querySelectorAll('[data-flip]')) {
    const a = before.get(el.getAttribute('data-flip'));
    if (!a) continue;
    const b = el.getBoundingClientRect();
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    animate(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration, easing, composite: 'add' });
  }
}

// ชิ้นที่ถูกเอาออก: ค้างภาพไว้ที่เดิมแล้วร่วงหายไป
export function ghostOut(el, rect, { to = 'translateY(60px) rotate(14deg) scale(.8)', duration = 460 } = {}) {
  if (reduced() || !el || !rect || !rect.width) return;
  const st = el.style;
  st.position = 'fixed';
  st.left = rect.left + 'px';
  st.top = rect.top + 'px';
  st.width = rect.width + 'px';
  st.height = rect.height + 'px';
  st.margin = '0';
  st.zIndex = '45';
  st.pointerEvents = 'none';
  el.removeAttribute('data-flip');
  el.setAttribute('aria-hidden', 'true');
  document.body.append(el);
  const a = animate(el, [{ transform: 'none', opacity: 1 }, { transform: to, opacity: 0 }], { duration, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
  a.finished.then(() => el.remove(), () => el.remove());
}

// บินจากจุดหนึ่งไปอีกจุด เป็นวงโค้ง (เช่น แต้มบินเข้าช่องคะแนน)
export function flyTo(from, to, node, { duration = 760, arc = -90 } = {}) {
  if (reduced() || !from || !to || !node) return Promise.resolve();
  const a = from.getBoundingClientRect ? from.getBoundingClientRect() : from;
  const b = to.getBoundingClientRect();
  if (!a.width && !a.height) return Promise.resolve();
  const outer = document.createElement('div');
  outer.className = 'fx-fly';
  outer.setAttribute('aria-hidden', 'true');
  const inner = document.createElement('div');
  inner.append(node);
  outer.append(inner);
  outer.style.left = a.left + a.width / 2 + 'px';
  outer.style.top = a.top + a.height / 2 + 'px';
  document.body.append(outer);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  outer.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { duration, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' });
  const fly = inner.animate([
    { transform: 'translateY(0) scale(.5)', opacity: 0 },
    { transform: `translateY(${dy * 0.5 + arc}px) scale(1.2)`, opacity: 1, offset: 0.45 },
    { transform: `translateY(${dy}px) scale(.75)`, opacity: 1 },
  ], { duration, easing: 'cubic-bezier(.3,.1,.5,1)', fill: 'forwards' });
  return fly.finished.then(() => outer.remove(), () => outer.remove());
}

// ---------- พลุกระดาษ (วาดบน canvas ชั้นบนสุด) ----------
const MEEPLE = 'M12 1.6c2.1 0 3.8 1.7 3.8 3.8 0 1.2-.6 2.3-1.5 3 3.4.5 7.4 1.6 7.4 3.8 0 1.4-2.4 1.9-4.6 1.9l3 6.4c.3.7-.2 1.5-1 1.5h-4.4L12 17.3 9.3 22H4.9c-.8 0-1.3-.8-1-1.5l3-6.4c-2.2 0-4.6-.5-4.6-1.9 0-2.2 4-3.3 7.4-3.8-.9-.7-1.5-1.8-1.5-3 0-2.1 1.7-3.8 3.8-3.8z';
export const partyColors = ['#ff5a3c', '#ffc93c', '#3a86ff', '#22b07d', '#9b5de5', '#ff7eb6', '#ffffff'];
let cv = null;
let c2 = null;
let parts = [];
let raf = 0;
let last = 0;
let W = 0;
let H = 0;
let R = 1;
let meeplePath = null;

function sizeLayer() {
  if (!cv) return;
  R = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth;
  H = innerHeight;
  cv.width = Math.round(W * R);
  cv.height = Math.round(H * R);
}

function layer() {
  if (cv) return true;
  cv = document.createElement('canvas');
  cv.className = 'fx-layer';
  cv.setAttribute('aria-hidden', 'true');
  c2 = cv.getContext('2d');
  if (!c2) { cv = null; return false; }
  document.body.append(cv);
  sizeLayer();
  addEventListener('resize', sizeLayer);
  if (!meeplePath && typeof Path2D === 'function') meeplePath = new Path2D(MEEPLE);
  return true;
}

function frame(now) {
  const dt = Math.min(3, Math.max(0.25, (now - last) / 16.667));
  last = now;
  c2.setTransform(R, 0, 0, R, 0, 0);
  c2.clearRect(0, 0, W, H);
  let alive = 0;
  for (const p of parts) {
    if (p.dead) continue;
    p.age += dt;
    const k = Math.pow(p.drag, dt);
    p.vx *= k;
    p.vy = p.vy * k + p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    p.spin += p.vs * dt;
    if (p.age > p.life || p.y > H + 60 || p.x < -80 || p.x > W + 80) { p.dead = true; continue; }
    alive++;
    c2.save();
    c2.globalAlpha = Math.max(0, Math.min(1, (p.life - p.age) / 16));
    c2.translate(p.x, p.y);
    c2.rotate(p.rot);
    if (p.flat) c2.scale(1, Math.cos(p.spin));
    c2.fillStyle = p.color;
    if (p.shape === 'circle') {
      c2.beginPath();
      c2.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      c2.fill();
    } else if (p.shape === 'meeple' && meeplePath) {
      const s = p.size / 24;
      c2.scale(s, s);
      c2.translate(-12, -12);
      c2.fill(meeplePath);
      c2.lineWidth = 1.8;
      c2.strokeStyle = '#0d0e2a';
      c2.stroke(meeplePath);
    } else {
      c2.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
    }
    c2.restore();
  }
  if (alive) { raf = requestAnimationFrame(frame); return; }
  parts = [];
  raf = 0;
  removeEventListener('resize', sizeLayer);
  cv.remove();
  cv = null;
  c2 = null;
}

function launch(list) {
  if (reduced() || !list.length || !layer()) return;
  parts = parts.filter(p => !p.dead).concat(list);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}

export function confetti({ x = innerWidth / 2, y = innerHeight * 0.7, angle = 90, spread = 60, count = 90, speed = 1, colors = partyColors, meeples = true } = {}) {
  const density = Math.max(0.45, Math.min(1, (innerWidth * innerHeight) / (1280 * 800)));
  const n = Math.round(count * density);
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = ((angle + rand(-spread / 2, spread / 2)) * Math.PI) / 180;
    const v = rand(8, 17) * speed;
    const shape = meeples && Math.random() < 0.22 ? 'meeple' : Math.random() < 0.35 ? 'circle' : 'rect';
    list.push({
      x, y, vx: Math.cos(a) * v, vy: -Math.sin(a) * v, g: 0.3, drag: 0.985,
      rot: rand(0, 6.28), vr: rand(-0.2, 0.2), spin: rand(0, 6.28), vs: rand(0.08, 0.3), flat: shape !== 'circle',
      shape, size: shape === 'meeple' ? rand(15, 24) : rand(7, 12), color: colors[i % colors.length], age: 0, life: rand(130, 200),
    });
  }
  launch(list);
}

// ยิงพลุจากมุมล่างซ้ายและขวา
export function cannons(opts = {}) {
  const speed = (opts.speed || 1) * Math.max(1, Math.sqrt(innerHeight / 720)) * 1.08;
  confetti({ ...opts, x: -8, y: innerHeight + 8, angle: 64, spread: 28, speed });
  confetti({ ...opts, x: innerWidth + 8, y: innerHeight + 8, angle: 116, spread: 28, speed });
}

// ประกายเล็ก ๆ รอบจุดเดียว เช่น ตอนกดปุ่ม
export function burst(x, y, { colors = partyColors, count = 16, speed = 1 } = {}) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const a = rand(0, Math.PI * 2);
    const v = rand(3, 8) * speed;
    list.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: 0.22, drag: 0.9,
      rot: rand(0, 6), vr: rand(-0.3, 0.3), spin: 0, vs: 0, flat: false,
      shape: Math.random() < 0.5 ? 'circle' : 'rect', size: rand(4, 8), color: colors[i % colors.length], age: 0, life: rand(28, 48),
    });
  }
  launch(list);
}

export function burstFrom(el, opts) {
  if (!el || !el.getBoundingClientRect) return;
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, opts);
}

// ---------- เปลี่ยนหน้าแบบวงกลมขยายจากจุดที่กด ----------
export function transition(update, { origin = null, kind = 'enter' } = {}) {
  if (!document.startViewTransition || reduced()) return Promise.resolve().then(update);
  const root = document.documentElement;
  let vt;
  root.dataset.vt = kind;
  try { vt = document.startViewTransition(update); } catch (e) {
    delete root.dataset.vt;
    return Promise.resolve().then(update);
  }
  const x = origin ? origin.x : innerWidth / 2;
  const y = origin ? origin.y : innerHeight / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const small = `circle(0px at ${x}px ${y}px)`;
  const big = `circle(${r}px at ${x}px ${y}px)`;
  vt.ready.then(() => {
    root.animate({ clipPath: kind === 'leave' ? [big, small] : [small, big] }, {
      duration: kind === 'leave' ? 520 : 700,
      easing: kind === 'leave' ? 'cubic-bezier(.55,0,.75,.3)' : 'cubic-bezier(.7,0,.25,1)',
      pseudoElement: kind === 'leave' ? '::view-transition-old(root)' : '::view-transition-new(root)',
    });
  }).catch(() => {});
  vt.finished.catch(() => {}).finally(() => { if (root.dataset.vt === kind) delete root.dataset.vt; });
  return vt.updateCallbackDone.catch(() => {});
}

// ---------- อื่น ๆ ----------
export function haptic(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* บางเบราว์เซอร์ไม่ให้สั่น */ }
}

// กล่องเอียงตามเมาส์ + แสงฟอยล์ (เฉพาะเครื่องที่มีเมาส์)
export function tilt(el, { max = 8 } = {}) {
  if (typeof matchMedia !== 'function' || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let frameId = 0;
  let px = 0;
  let py = 0;
  const apply = () => {
    frameId = 0;
    if (reduced()) return;
    el.style.setProperty('--rx', (-py * max).toFixed(2) + 'deg');
    el.style.setProperty('--ry', (px * max).toFixed(2) + 'deg');
    el.style.setProperty('--mx', ((px + 1) * 50).toFixed(1) + '%');
    el.style.setProperty('--my', ((py + 1) * 50).toFixed(1) + '%');
  };
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    px = ((e.clientX - r.left) / r.width) * 2 - 1;
    py = ((e.clientY - r.top) / r.height) * 2 - 1;
    el.classList.add('tilting');
    if (!frameId) frameId = requestAnimationFrame(apply);
  });
  el.addEventListener('pointerleave', () => {
    el.classList.remove('tilting');
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  });
}

export function onVisible(el, fn, { threshold = 0.15 } = {}) {
  if (typeof IntersectionObserver === 'undefined') { fn(); return; }
  const io = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { threshold });
  io.observe(el);
}
