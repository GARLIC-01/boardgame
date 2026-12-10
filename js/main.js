// หน้าจอทั้งหมดของเว็บ: หน้าแรก (ชั้นวางเกม) ห้องรอ และหน้าเล่นเกม
import { siteName, firebaseConfig } from './config.js';
import { games, upcoming, getGame } from './games/index.js';
import { createRoomApi, sortedPlayers, isOnline, isHostLike, isReady, readyCount, playersText, PLAYER_CAP } from './room.js';
import { createLocalNet } from './net/local.js';
import {
  h, clear, toast, openModal, closeModal, confirmBox, copyText, meeple, crown, brandMark, tableArt, seatColors,
} from './ui.js';
import * as fx from './fx.js';
import { sfx } from './sfx.js';
import { createChat } from './chat.js';

const app = document.getElementById('app');
const me = { uid: null, name: '' };
let net = null;
let api = null;
let cur = blankSession(null);
let screen = null;      // หน้าที่เปิดอยู่: 'home' หรือโค้ดห้อง
let introDone = false;  // ฉากเปิดหน้าแรกเต็ม ๆ เล่นไปแล้วหรือยัง
let navFrom = null;     // จุดที่วงกลมเปลี่ยนหน้าจะเริ่มขยาย
let lastPoint = null;   // จุดล่าสุดที่ผู้ใช้แตะ
let afterQueue = [];    // งานที่เกมขอให้ทำหลังกระดานขึ้นจอแล้ว
let chat = null;        // แชทในห้อง (ปุ่มลอยมุมขวาล่าง)

function blankSession(code) {
  // ข้อมูลของห้องที่กำลังเปิดอยู่ในแท็บนี้
  const s = {
    code, room: undefined, error: null, unsub: null, online: false, wasPlayer: false, joining: false, declined: false, leaving: false, acting: 'auto',
    drawn: false, seen: null, prevGame: null, sig: null, lastDraw: 0, laterTimer: 0, susTimer: 0, wasEnough: null,
  };
  s.ready = new Promise(r => { s.markReady = r; });
  return s;
}

const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});

async function start(saved) {
  document.title = siteName;
  document.querySelectorAll('[data-site-name]').forEach(el => { el.textContent = siteName; });
  document.getElementById('brandMark').innerHTML = brandMark;
  renderLoading('กำลังเชื่อมต่อ…');
  try {
    if (firebaseConfig && firebaseConfig.apiKey) {
      if (!firebaseConfig.databaseURL) {
        throw new Error('ใน js/config.js ยังไม่มี databaseURL ให้ก๊อปลิงก์ของ Realtime Database มาใส่ (คู่มือขั้นที่ 4)');
      }
      let mod;
      try {
        mod = await import('./net/firebase.js');
      } catch (e) {
        throw new Error('โหลดตัวเชื่อม Firebase ไม่ได้ ตรวจอินเทอร์เน็ตแล้วรีเฟรชหน้าอีกครั้ง');
      }
      net = await mod.createFirebaseNet(firebaseConfig);
    } else {
      net = createLocalNet(saved && saved.local);
      document.getElementById('demo').hidden = false;
    }
  } catch (e) {
    console.error(e);
    renderProblem('ยังเชื่อมต่อไม่ได้', (e && e.message) || String(e), 'ดูหัวข้อ "แก้ปัญหา" ในคู่มือ README.md');
    return;
  }
  if (hot && hot.snapshot) hot.snapshot(() => ({ local: net.snapshot ? net.snapshot() : null }));
  me.uid = net.uid;
  me.name = net.store.get('name') || '';
  api = createRoomApi(net, getGame);
  chat = createChat({ net, getMe: () => me });
  document.getElementById('mode').textContent = net.mode === 'local'
    ? 'โหมดทดสอบ (ยังไม่ได้เชื่อม Firebase)' : 'ออนไลน์ผ่าน Firebase';
  document.getElementById('meBtn').addEventListener('click', () => askName());
  setupSound();
  renderMe();
  window.addEventListener('pointerdown', e => { lastPoint = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { capture: true, passive: true });
  document.addEventListener('click', burstOnClick, true);
  window.addEventListener('hashchange', route);
  route();
}

// ---------- เส้นทาง: #room-ABCD = ห้อง, อย่างอื่น = หน้าแรก ----------
function codeFromHash() {
  const m = /^#room-([A-Za-z]{4})$/.exec(location.hash);
  return m ? m[1].toUpperCase() : null;
}

function go(code) {
  const target = code ? '#room-' + code : '';
  if (location.hash === target || (!code && (location.hash === '' || location.hash === '#'))) route();
  else location.hash = target;
}

function route() {
  const code = codeFromHash();
  const target = code || 'home';
  const update = () => { if (code) enterRoom(code); else showHome(); };
  const first = screen === null;
  const same = target === screen;
  screen = target;
  if (first || same) { navFrom = null; update(); return; }
  // เปลี่ยนหน้าด้วยวงกลมที่ขยายจากจุดที่กด (กดออกจากห้อง: วงกลมหดกลับเข้าปุ่ม)
  const recent = lastPoint && performance.now() - lastPoint.t < 1500 ? lastPoint : null;
  const origin = navFrom || recent;
  navFrom = null;
  fx.transition(async () => {
    update();
    if (code) await Promise.race([cur.ready, fx.wait(800)]);
  }, { origin, kind: code ? 'enter' : 'leave' });
}

function centerOf(el) {
  if (!el || !el.isConnected) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function closeRoom() {
  if (chat) chat.hide();
  if (cur.unsub) cur.unsub();
  if (cur.online && net) net.goOffline().catch(e => console.error(e));
  clearTimeout(cur.laterTimer);
  clearTimeout(cur.susTimer);
  fx.forget();
  cur = blankSession(null);
}

// ประกายเล็ก ๆ ตอนกดปุ่มสำคัญ (ปุ่มที่มี data-burst)
// ปุ่มเสียงที่หัวเว็บ: วนระหว่าง เอฟเฟกต์+เพลง → เอฟเฟกต์อย่างเดียว → ปิด
function setupSound() {
  const SOUND_ICON = {
    all: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    sfx: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  };
  const SOUND_TEXT = { all: 'เสียงเอฟเฟกต์และเพลงประกอบ', sfx: 'เสียงเอฟเฟกต์อย่างเดียว', off: 'ปิดเสียง' };
  const btn = document.getElementById('soundBtn');
  if (!btn) return;
  const paint = mode => {
    btn.innerHTML = SOUND_ICON[mode];
    btn.setAttribute('aria-label', 'เสียง: ' + SOUND_TEXT[mode] + ' (กดเพื่อเปลี่ยน)');
    btn.title = SOUND_TEXT[mode];
  };
  paint(sfx.mode);
  btn.addEventListener('click', () => {
    const mode = sfx.next();
    paint(mode);
    toast(SOUND_TEXT[mode]);
  });
  // เสียงคลิกเบา ๆ ทุกปุ่ม
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button, a.btn');
    if (b && !b.disabled && b.id !== 'soundBtn') sfx.play('click');
  }, true);
}

function burstOnClick(e) {
  const b = e.target && e.target.closest ? e.target.closest('[data-burst]') : null;
  if (!b || b.disabled) return;
  const c = centerOf(b);
  const x = e.detail && e.clientX ? e.clientX : c.x;
  const y = e.detail && e.clientY ? e.clientY : c.y;
  fx.burst(x, y, { colors: ['#ff5a3c', '#ffc93c', '#ffffff', '#3a86ff'], count: 18 });
}

// ---------- ชื่อผู้เล่น ----------
function renderMe(changed) {
  const btn = document.getElementById('meBtn');
  const icon = h('span', { class: 'me-icon', html: meeple('#ffc93c', 22) });
  btn.replaceChildren(icon, h('span', {}, me.name || 'ตั้งชื่อเล่น'));
  btn.setAttribute('aria-label', me.name ? 'เปลี่ยนชื่อ (ตอนนี้ชื่อ ' + me.name + ')' : 'ตั้งชื่อเล่น');
  if (changed) {
    fx.animate(icon, [{ transform: 'none' }, { transform: 'translateY(-10px) rotate(-14deg)', offset: 0.4 }, { transform: 'none' }], { duration: 520, easing: 'ease-in-out' });
    fx.burstFrom(icon, { count: 10, colors: ['#ffc93c', '#ff5a3c', '#ffffff'] });
  }
}

function ensureName(reason) {
  return me.name ? Promise.resolve(true) : askName(reason);
}

function askName(reason) {
  return new Promise(resolve => {
    let done = false;
    const finish = v => { if (done) return; done = true; closeModal(); resolve(v); };
    const input = h('input', { id: 'nameInput', class: 'field', maxlength: '16', placeholder: 'เช่น ต้น, มิ้นท์, บอส', autocomplete: 'nickname', enterkeyhint: 'done' });
    input.value = me.name || '';
    const err = h('p', { class: 'field-error', role: 'alert' });
    input.addEventListener('input', () => { err.textContent = ''; });
    const form = h('form', { class: 'dialog', novalidate: true, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'nameTitle' },
      h('h2', { id: 'nameTitle' }, me.name ? 'เปลี่ยนชื่อ' : 'ตั้งชื่อเล่น'),
      h('p', { class: 'soft' }, reason || 'ชื่อนี้คือชื่อที่เพื่อนในห้องจะเห็น'),
      h('label', { class: 'field-label', for: 'nameInput' }, 'ชื่อของคุณ'),
      input,
      err,
      h('div', { class: 'row end' },
        h('button', { class: 'btn', type: 'button', onclick: () => finish(false) }, 'ยกเลิก'),
        h('button', { class: 'btn primary', type: 'submit' }, 'ตกลง')));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = input.value.replace(/\s+/g, ' ').trim().slice(0, 16);
      if (!v) { err.textContent = 'ใส่ชื่ออย่างน้อย 1 ตัวอักษร'; fx.shake(input); input.focus(); return; }
      const changed = v !== me.name;
      me.name = v;
      net.store.set('name', v);
      renderMe(changed);
      finish(true);
      const r = cur.room;
      if (r && r.players && r.players[me.uid]) api.rename(cur.code, me.uid, v).catch(e2 => toast(e2.message));
    });
    openModal(form, () => finish(false));
    setTimeout(() => input.focus(), 30);
  });
}

// ---------- ห้องล่าสุด ----------
function recentRooms() {
  try { return JSON.parse(net.store.get('recent') || '[]').filter(r => r && /^[A-Z]{4}$/.test(r.code)); } catch (e) { return []; }
}
function remember(code, gameId) {
  const list = recentRooms().filter(r => r.code !== code);
  list.unshift({ code, gameId });
  net.store.set('recent', JSON.stringify(list.slice(0, 4)));
}

// ---------- หน้าแรก ----------
function showHome() {
  sfx.music(null);
  closeRoom();
  document.title = siteName;
  clear(app);
  const recent = recentRooms();
  const art = h('div', { class: 'hero-art', html: tableArt });
  const hero = h('section', { class: 'band hero' },
    h('div', { class: 'wrap hero-grid' },
      h('div', { class: 'hero-copy' },
        h('h1', { class: 'hero-title' }, 'ชวนเพื่อนมานั่งโต๊ะเดียวกัน'),
        h('p', { class: 'lead' }, 'เลือกเกมจากชั้นด้านล่าง สร้างห้อง แล้วส่งโค้ดให้เพื่อน ',
          h('span', { class: 'nowrap' }, 'อยู่คนละที่ก็เล่นด้วยกันได้'))),
      art,
      joinTicket(),
      recent.length ? h('div', { class: 'recent' },
        h('span', {}, 'ห้องล่าสุด'),
        recent.map(r => h('a', { class: 'chip', href: '#room-' + r.code }, r.code, h('small', {}, (getGame(r.gameId) || {}).name || '')))) : null));
  const boxes = games.map(gameBox);
  const shelf = h('div', { class: 'shelf' }, boxes, soonBox());
  app.append(hero,
    h('section', { class: 'band shelf-band' },
      h('div', { class: 'wrap' },
        h('div', { class: 'shelf-head' },
          h('h2', {}, 'ชั้นวางเกม'),
          h('p', { class: 'soft' }, `${games.length} เกมพร้อมเล่น`)),
        shelf)));
  const full = !introDone;
  introDone = true;
  heroIntro(hero, full);
  if (full) shelfIntro(shelf);
  boxes.forEach(b => fx.tilt(b));
  tableLife(art);
}

// ฉากเปิด "จัดโต๊ะ": ตัวหนังสือหล่นลงมาเติมน้ำหนัก โต๊ะตั้ง กระดานกาง การ์ดกับเต๋าถูกโยนมา หมากกระโดดลงที่นั่ง
async function heroIntro(hero, full) {
  if (fx.reduced()) return;
  hero.classList.add('intro');
  const fontLoad = document.fonts && document.fonts.load ? document.fonts.load('900 1em "Noto Sans Thai"', 'ชวนเพื่อน').catch(() => {}) : null;
  await Promise.race([fontLoad, fx.wait(full ? 1200 : 200)]);
  if (!hero.isConnected) return;
  const T = full ? 1 : 0.55;
  const title = hero.querySelector('.hero-title');
  const chars = fx.splitText(title);
  if (chars && chars.length) {
    // ล็อกความกว้างของแต่ละตัวไว้ ตัวหนังสือที่กำลังพองจะได้ไม่ดันบรรทัดให้กระโดด
    const widths = chars.map(c => c.getBoundingClientRect().width);
    chars.forEach((c, i) => { c.style.width = widths[i] + 'px'; });
    let lastAnim = null;
    chars.forEach((c, i) => {
      lastAnim = fx.animate(c, [
        { opacity: 0, transform: `translateY(-.8em) rotate(${fx.rand(-18, 18).toFixed(1)}deg) scale(.35)`, fontWeight: 200, fontStretch: '62.5%' },
        { opacity: 1, transform: 'none', fontWeight: 900, fontStretch: '78%' },
      ], { duration: fx.ease.pop.duration + 280, delay: (80 + i * 42) * T, easing: fx.ease.pop.easing, fill: 'backwards' });
    });
    lastAnim.finished.then(() => chars.forEach(c => { c.style.width = ''; }), () => {});
  } else {
    fx.animate(title, [{ opacity: 0, transform: 'translateY(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: fx.ease.out, fill: 'backwards' });
  }
  fx.animate(hero.querySelector('.lead'), [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 780 * T, easing: fx.ease.out, fill: 'backwards' });
  fx.animate(hero.querySelector('.join'), [
    { opacity: 0, transform: 'translateY(56px) rotate(-8deg) scale(.86)' },
    { opacity: 1, transform: 'none' },
  ], { duration: fx.ease.pop.duration + 220, delay: 900 * T, easing: fx.ease.pop.easing, fill: 'backwards' });
  hero.querySelectorAll('.recent > *').forEach((el, i) => fx.pop(el, { delay: (1150 + i * 80) * T }));
  setTable(hero.querySelector('.table-art'), T);
  hero.classList.remove('intro');
}

function setTable(svg, T) {
  if (!svg) return;
  const q = s => [...svg.querySelectorAll(s)];
  const A = (el, frames, delay, duration, easing = 'linear') => fx.animate(el, frames, { delay: delay * T, duration: duration * Math.max(0.8, T), easing, fill: 'backwards' });
  A(svg.querySelector('.ta-floor'), [{ opacity: 0, transform: 'scaleX(.3)' }, { opacity: 1, transform: 'none' }], 100, 700, fx.ease.out);
  A(svg.querySelector('.ta-table'), [{ opacity: 0, transform: 'translateY(40px) scale(.84)' }, { opacity: 1, transform: 'none' }], 100, fx.ease.soft.duration + 250, fx.ease.soft.easing);
  A(svg.querySelector('.ta-board'), [{ opacity: 0, transform: 'scale(.2, 0) rotate(-26deg)' }, { opacity: 1, transform: 'none' }], 430, fx.ease.pop.duration + 200, fx.ease.pop.easing);
  q('.ta-x1, .ta-o, .ta-x2').forEach((m, i) => A(m, [{ opacity: 0, transform: 'scale(2.4)' }, { opacity: 1, transform: 'none' }], 900 + i * 120, 420, fx.ease.pop.easing));
  q('.ta-card').forEach((c, i) => A(c, [
    { opacity: 0, transform: 'translate(-240px, -90px) rotate(-230deg)' },
    { opacity: 1, offset: 0.2 },
    { opacity: 1, transform: 'none' },
  ], 650 + i * 120, 760, 'cubic-bezier(.2,.75,.25,1.12)'));
  q('.ta-die').forEach((d, i) => A(d, [
    { opacity: 0, transform: 'translate(240px, -200px) rotate(560deg)', easing: 'cubic-bezier(.3,0,.5,1)' },
    { opacity: 1, offset: 0.12 },
    { opacity: 1, transform: 'translate(0, 0) rotate(48deg)', offset: 0.6, easing: 'cubic-bezier(.2,.6,.4,1)' },
    { opacity: 1, transform: 'translate(0, -18px) rotate(16deg)', offset: 0.78, easing: 'cubic-bezier(.6,0,.8,.5)' },
    { opacity: 1, transform: 'none' },
  ], 780 + i * 150, 980));
  const shadows = q('.ta-ms');
  q('.ta-meeple').forEach((m, i) => {
    const d = 1080 + i * 130;
    A(m, [
      { opacity: 0, transform: 'translateY(-230px) scale(.9, 1.15)', easing: 'cubic-bezier(.55,0,.9,.45)' },
      { opacity: 1, offset: 0.1 },
      { opacity: 1, transform: 'translateY(0) scale(1.3, .7)', offset: 0.55, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { opacity: 1, transform: 'translateY(-16px) scale(.94, 1.08)', offset: 0.78, easing: 'cubic-bezier(.5,0,.8,.5)' },
      { opacity: 1, transform: 'none' },
    ], d, 800);
    if (shadows[i]) {
      A(shadows[i], [
        { opacity: 0, transform: 'scale(.2)' },
        { opacity: 0, transform: 'scale(.2)', offset: 0.42 },
        { opacity: 1, transform: 'scale(1.25)', offset: 0.58 },
        { opacity: 1, transform: 'none' },
      ], d, 800, 'ease-out');
    }
  });
}

// ชีวิตบนโต๊ะ: นาน ๆ ทีหมากจะกระโดด หรือเต๋ากลิ้ง (แตะหมากก็กระโดด)
function tableLife(art) {
  const svg = art.querySelector('.table-art');
  if (!svg) return;
  const meeples = [...svg.querySelectorAll('.ta-meeple')];
  const shadows = [...svg.querySelectorAll('.ta-ms')];
  const dice = [...svg.querySelectorAll('.ta-die')];
  let visible = true;
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); }) : null;
  if (io) io.observe(svg);
  const hop = i => {
    fx.animate(meeples[i], [
      { transform: 'none' },
      { transform: 'scale(1.18, .8)', offset: 0.16 },
      { transform: 'translateY(-34px) scale(.9, 1.12) rotate(-8deg)', offset: 0.48 },
      { transform: 'translateY(0) scale(1.16, .84)', offset: 0.8 },
      { transform: 'none' },
    ], { duration: 660, easing: 'ease-in-out' });
    if (shadows[i]) fx.animate(shadows[i], [{ transform: 'none' }, { transform: 'scale(.45)', opacity: 0.4, offset: 0.48 }, { transform: 'none' }], { duration: 660, easing: 'ease-in-out' });
  };
  const tumble = d => fx.animate(d, [
    { transform: 'none' },
    { transform: 'translateY(-26px) rotate(190deg)', offset: 0.45 },
    { transform: 'translateY(0) rotate(360deg)', offset: 0.78 },
    { transform: 'translateY(-5px) rotate(360deg)', offset: 0.9 },
    { transform: 'rotate(360deg)' },
  ], { duration: 820, easing: 'ease-in-out' });
  meeples.forEach((m, i) => m.addEventListener('pointerdown', () => hop(i)));
  const tick = () => {
    if (!svg.isConnected) { if (io) io.disconnect(); return; }
    if (visible && !document.hidden) {
      if (Math.random() < 0.7) hop(Math.floor(Math.random() * meeples.length));
      else tumble(dice[Math.floor(Math.random() * dice.length)]);
    }
    setTimeout(tick, fx.rand(3200, 6400));
  };
  setTimeout(tick, 4600);
  // เครื่องที่มีเมาส์: ของบนโต๊ะขยับตามเมาส์คนละระยะ ให้ดูมีความลึก
  if (typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const hero = art.closest('.hero');
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      svg.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      svg.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
    hero.addEventListener('pointerleave', () => { svg.style.setProperty('--px', '0'); svg.style.setProperty('--py', '0'); });
  }
}

// กล่องเกมหล่นลงบนชั้นตอนเลื่อนมาเห็นครั้งแรก
function shelfIntro(shelf) {
  if (fx.reduced()) return;
  let played = false;
  const t0 = performance.now();
  shelf.classList.add('waiting');
  const play = () => {
    if (played) return;
    played = true;
    // ถ้าเห็นชั้นตั้งแต่โหลด ให้รอฉากจัดโต๊ะเกือบจบก่อน จะได้ไม่แย่งสายตากัน
    const lag = Math.max(0, 1500 - (performance.now() - t0));
    [...shelf.children].forEach((b, i) => {
      fx.animate(b, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: lag + i * 120, fill: 'backwards' });
      fx.animate(b, [
        { translate: '0 -80px', rotate: (i % 2 ? 5 : -5) + 'deg' },
        { translate: '0 0', rotate: '0deg' },
      ], { duration: 950, delay: lag + i * 120, easing: fx.ease.bounce, fill: 'backwards' });
    });
    shelf.classList.remove('waiting');
  };
  fx.onVisible(shelf, play, { threshold: 0.12 });
  setTimeout(play, 4000);
}

function joinTicket() {
  const input = h('input', { id: 'joinCode', class: 'code-input', maxlength: '4', placeholder: 'ABCD', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go' });
  const btn = h('button', { class: 'btn primary big', type: 'submit', 'data-burst': '' }, 'เข้าห้อง');
  let had = 0;
  input.addEventListener('input', () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    const n = input.value.length;
    if (n > had) fx.bump(input, { scale: 1.045 });
    if (n === 4 && had < 4) fx.animate(btn, [0, -7, 6, -4, 2, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 520, easing: 'ease-out', composite: 'add' });
    had = n;
  });
  const form = h('form', { class: 'ticket join', novalidate: true },
    h('label', { for: 'joinCode' }, 'มีโค้ดห้องแล้ว? ใส่ตรงนี้'),
    h('div', { class: 'ticket-row' }, input, btn));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const c = input.value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(c)) { toast('โค้ดห้องเป็นตัวอักษรภาษาอังกฤษ 4 ตัว'); fx.shake(input); input.focus(); return; }
    navFrom = centerOf(btn);
    go(c);
  });
  return form;
}

function gameBox(g) {
  return h('article', { class: 'box' },
    h('div', { class: 'cover', style: { background: g.color }, html: g.cover }),
    h('div', { class: 'box-body' },
      h('h3', {}, g.name),
      h('p', { class: 'soft' }, g.tagline),
      h('div', { class: 'box-foot' },
        h('span', { class: 'pill' }, playersText(g)),
        h('button', { class: 'btn primary', type: 'button', 'data-burst': '', onclick: e => createRoom(g, e.currentTarget) }, 'สร้างห้อง'))));
}

function soonBox() {
  return h('article', { class: 'box soon' },
    h('span', { class: 'soon-plus', 'aria-hidden': 'true' }, '+'),
    h('h3', {}, 'กำลังสร้าง'),
    upcoming.length
      ? h('ul', { class: 'soon-list' }, upcoming.map(u => h('li', {}, h('b', {}, u.name), h('span', { class: 'soft' }, u.note))))
      : h('p', { class: 'soft' }, 'ที่ว่างบนชั้นนี้รอเกมใหม่ของคุณ'));
}

async function createRoom(g, btn) {
  if (!(await ensureName('ตั้งชื่อก่อนสร้างห้อง เพื่อนจะได้รู้ว่าใครชวน'))) return;
  const box = btn && btn.closest('.box');
  if (box) box.classList.add('opening');
  if (btn) { btn.disabled = true; btn.classList.add('busy'); }
  try {
    const code = await api.create(me.uid, me.name, g.id);
    remember(code, g.id);
    navFrom = centerOf(btn);
    go(code);
  } catch (e) {
    toast(e.message);
    if (box) box.classList.remove('opening');
    if (btn) { btn.disabled = false; btn.classList.remove('busy'); fx.shake(btn); }
  }
}

// ---------- เปิดห้อง ----------
function enterRoom(code) {
  if (cur.code === code && cur.unsub) { draw(); return; }
  closeRoom();
  cur = blankSession(code);
  renderLoading('กำลังเปิดห้อง ' + code + '…');
  cur.unsub = net.watchRoom(code, (room, err) => onRoom(code, room, err));
}

// ข้อมูลห้องที่มีผลกับหน้าจอ (ไม่นับว่าใครออนไลน์ และเวลาแก้ล่าสุด)
function roomSig(r) {
  if (!r) return String(r);
  const { online, updatedAt, chat: talk, ...rest } = r;
  return JSON.stringify(rest);
}

function onRoom(code, room, err) {
  if (cur.code !== code || cur.leaving) return;
  if (err) {
    cur.error = /permission/i.test(String(err.code || err.message || err))
      ? 'ฐานข้อมูลไม่ยอมให้อ่าน ลองตรวจ Rules ใน Firebase ตามคู่มือขั้นที่ 3'
      : 'อ่านข้อมูลห้องไม่ได้: ' + (err.message || err);
    draw();
    return;
  }
  cur.error = null;
  cur.room = room && room.gameId ? room : null;
  const r = cur.room;
  if (r) {
    const isPlayer = !!(r.players && r.players[me.uid]);
    if (isPlayer) {
      cur.wasPlayer = true;
      if (!cur.online) {
        cur.online = true;
        net.goOnline(code, me.uid).catch(e => console.error(e));
      }
    } else if (cur.wasPlayer && r.status === 'lobby') {
      cur.wasPlayer = false;
      toast('เจ้าของห้องให้คุณออกจากห้องนี้แล้ว');
      go(null);
      return;
    } else if (r.status === 'lobby' && !cur.joining && !cur.declined) {
      autoJoin(code, r);
    }
  }
  updateChat(code, r);
  // เปลี่ยนแค่แชท ไม่ต้องวาดหน้าเกมใหม่
  const sig = roomSig(cur.room);
  const pres = JSON.stringify((r && r.online) || null);
  if (cur.drawn && sig === cur.sig && pres === cur.pres) return;
  cur.pres = pres;
  // ถ้าเปลี่ยนแค่ "ใครออนไลน์" ไม่ต้องรีบวาดใหม่ ให้ภาพเคลื่อนไหวที่กำลังเล่นจบก่อน
  const onlyPresence = cur.drawn && sig === cur.sig;
  cur.sig = sig;
  if (onlyPresence) {
    const wait = 1200 - (performance.now() - cur.lastDraw);
    if (wait > 0) {
      clearTimeout(cur.laterTimer);
      cur.laterTimer = setTimeout(() => { if (cur.code === code) draw(); }, wait);
      return;
    }
  }
  draw();
}

// ส่งรายชื่อคนในห้องและกลุ่มที่เกมกำหนด (เช่น พันธมิตร) ให้แชท
function updateChat(code, r) {
  if (!chat) return;
  if (!r) { chat.hide(); return; }
  const ordered = r.order && r.order.length ? r.order : sortedPlayers(r).map(p => p.uid);
  const extra = sortedPlayers(r).map(p => p.uid).filter(uid => !ordered.includes(uid));
  const people = [...ordered, ...extra].filter(uid => r.players && r.players[uid]).map((uid, i) => ({
    uid,
    name: r.players[uid].name || 'ผู้เล่น',
    color: seatColors[i % seatColors.length],
    test: !!r.players[uid].test,
  }));
  let groups = [];
  const g = getGame(r.gameId);
  const mySeat = (r.order || []).indexOf(me.uid);
  if (g && g.chatGroups && r.status !== 'lobby' && mySeat >= 0) {
    try {
      const state = parseJSON(r.game && r.game.state);
      groups = state ? g.chatGroups(state, mySeat).map(x => ({ id: x.id, label: x.label, uids: x.seats.map(i => r.order[i]).filter(Boolean) })) : [];
    } catch (e) {
      console.error(e);
    }
  }
  if (r.status !== 'lobby') chat.undock();
  chat.update({ code, room: r, people, groups });
}

async function autoJoin(code, room) {
  const g = getGame(room.gameId);
  if (!g || Object.keys(room.players || {}).length >= Math.min(g.maxPlayers, PLAYER_CAP)) return;
  cur.joining = true;
  const ok = await ensureName('ตั้งชื่อก่อนเข้าห้อง ' + code);
  if (cur.code !== code) return;
  if (!ok) { cur.joining = false; cur.declined = true; draw(); return; }
  try {
    await api.join(code, me.uid, me.name);
    remember(code, room.gameId);
  } catch (e) {
    toast(e.message);
    if (cur.code === code) { cur.declined = true; draw(); }
  } finally {
    if (cur.code === code) cur.joining = false;
  }
}

function draw() {
  if (cur.code == null) return;
  clearTimeout(cur.laterTimer);
  if (cur.error) { renderProblem('เปิดห้องไม่ได้', cur.error); cur.markReady(); return; }
  const r = cur.room;
  if (r === undefined) return;
  if (!r) { renderProblem('ไม่พบห้อง ' + cur.code, 'โค้ดอาจพิมพ์ผิด หรือห้องนี้ปิดไปแล้ว'); cur.markReady(); return; }
  const g = getGame(r.gameId);
  if (!g) { renderProblem('ไม่รู้จักเกมในห้องนี้', 'เว็บนี้ไม่มีเกม "' + r.gameId + '" แล้ว'); cur.markReady(); return; }
  document.title = `${g.name} · ห้อง ${cur.code} · ${siteName}`;
  const first = !cur.drawn;
  sfx.music(r.status === 'playing' ? g.id : null);
  const count = Object.keys(r.players || {}).length;
  if (!first && r.status === 'lobby' && cur.lastCount != null && count > cur.lastCount) sfx.play('join');
  cur.lastCount = count;
  const before = first ? null : fx.snapshot(app);
  afterQueue = [];
  const info = { status: r.status, round: r.round || 1, myTurn: false, turnKey: '', statusText: '', players: [], result: null };
  const restoreFocus = chat ? chat.holdFocus() : () => {};
  const main = r.status === 'lobby' ? lobbyView(r, g, first) : gameView(r, g, first, info);
  const bar = roomBar(r, g);
  clear(app);
  app.append(bar, main);
  restoreFocus();
  const gone = fx.commit();
  if (before) {
    if (r.status === 'lobby' && cur.seen && cur.seen.status === 'lobby') {
      for (const [k, el] of gone) if (k.startsWith('seat:')) fx.ghostOut(el, before.get(k));
    }
    fx.flip(app, before);
  }
  const jobs = afterQueue;
  afterQueue = [];
  jobs.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
  revealTurnChip();
  roomEffects(first, info);
  cur.drawn = true;
  cur.lastDraw = performance.now();
  cur.markReady();
}

function statusLabel(r) {
  if (r.status === 'lobby') return 'รอผู้เล่นในห้อง';
  if (r.status === 'finished') return 'จบรอบที่ ' + (r.round || 1);
  return 'กำลังเล่นรอบที่ ' + (r.round || 1);
}

function roomBar(r, g) {
  const isNewBar = fx.isNew('roombar');
  const bar = fx.keyed('roombar', h('section', { class: 'roombar' },
    h('div', { class: 'wrap roombar-in' },
      h('button', { class: 'btn ghost', type: 'button', onclick: leaveRoom },
        h('span', { class: 'btn-ico', 'aria-hidden': 'true', html: '<svg viewBox="0 0 20 20" width="18" height="18"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' }),
        'ออก'),
      h('div', { class: 'roombar-title' },
        h('span', { class: 'mini-cover', style: { background: g.color }, html: g.cover }),
        h('div', {}, h('h1', {}, g.name), h('p', { class: 'small soft' }, statusLabel(r)))),
      h('div', { class: 'roombar-actions' },
        h('button', { class: 'code-tag', type: 'button', onclick: copyCode, 'aria-label': 'คัดลอกโค้ดห้อง ' + cur.code }, 'ห้อง ', h('b', {}, cur.code)),
        h('button', { class: 'btn', type: 'button', onclick: () => showRules(g) }, 'วิธีเล่น'),
        h('button', { class: 'btn', type: 'button', onclick: () => invite(g) }, 'ชวนเพื่อน')))));
  if (isNewBar) fx.animate(bar, [{ opacity: 0, transform: 'translateY(-18px)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: fx.ease.out, fill: 'backwards' });
  return bar;
}

// ---------- ห้องรอ ----------
function lobbyView(r, g, first) {
  const players = sortedPlayers(r);
  const isPlayer = !!(r.players && r.players[me.uid]);
  const host = isHostLike(r, me.uid);
  const rc = readyCount(r);
  // เสียงตอนมีคนกดพร้อมเพิ่ม และระฆังเมื่อพร้อมครบทุกคน
  if (!first && cur.lastReady != null && rc.ready > cur.lastReady) sfx.play(rc.ready === rc.total ? 'bell' : 'pop');
  cur.lastReady = rc.ready;
  const cap = Math.min(g.maxPlayers, PLAYER_CAP);
  const full = players.length >= cap;
  const seats = players.map((p, i) => seatCard(p, i, r, host, first));
  const free = cap - players.length;
  if (free > 0) {
    const isNewFree = fx.isNew('seat-free');
    const empty = fx.keyed('seat-free', h('div', { class: 'seat empty', 'data-flip': 'seat-free' },
      h('span', { class: 'seat-icon', html: meeple('rgba(255,255,255,.16)', 34) }),
      h('span', { class: 'seat-name' }, free === 1 ? 'ว่างอีก 1 ที่' : `ว่างอีก ${free} ที่`)));
    if (isNewFree) fx.animate(empty, [{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: first ? 460 + players.length * 95 : 0, easing: fx.ease.out, fill: 'backwards' });
    seats.push(empty);
  }
  let foot;
  if (!isPlayer) {
    foot = full
      ? h('p', { class: 'wait' }, 'ห้องเต็มแล้ว ดูอยู่ได้แต่เข้าร่วมไม่ได้')
      : h('button', { class: 'btn primary big', type: 'button', 'data-burst': '', disabled: cur.joining, onclick: () => { cur.declined = false; autoJoin(cur.code, r); } }, 'เข้าร่วมห้องนี้');
  } else if (host) {
    const enough = players.length >= g.minPlayers;
    const allReady = rc.ready === rc.total;
    // ยังมีคนไม่พร้อม: กดเริ่มครั้งแรกเป็นการเตือน กดอีกครั้งจึงเริ่มจริง
    const confirming = enough && !allReady && cur.confirmStart === rc.waiting.map(p => p.uid).join();
    if (!confirming) cur.confirmStart = null;
    const startBtn = h('button', {
      class: 'btn primary big', type: 'button', disabled: !enough, 'data-burst': '',
      onclick: e => {
        if (!allReady && !confirming) {
          cur.confirmStart = rc.waiting.map(p => p.uid).join();
          sfx.play('alert');
          draw();
          return;
        }
        cur.confirmStart = null;
        act(() => api.start(cur.code, me.uid), e.currentTarget);
      },
    }, confirming ? 'เริ่มเลย ไม่รอแล้ว' : 'เริ่มเกม');
    const ready = enough && allReady;
    if (ready && cur.wasAllReady === false) fx.pop(startBtn, { from: 0.6, delay: 150 });
    cur.wasAllReady = ready;
    const waitNames = rc.waiting.map(p => p.name || 'ผู้เล่น').join(', ');
    foot = h('div', { class: 'start-row' },
      ready ? h('span', { class: 'glow' }, startBtn) : startBtn,
      rc.total ? readyMeter(rc) : null,
      h('p', { class: 'small on-table', role: confirming ? 'alert' : null },
        !enough ? `เกมนี้ต้องมีอย่างน้อย ${g.minPlayers} คน (ตอนนี้ ${players.length} คน)`
          : confirming ? `${waitNames} ยังไม่กดพร้อม กดอีกครั้งเพื่อเริ่มเลย`
            : allReady ? `ทุกคนพร้อมแล้ว ${players.length} คน เริ่มได้เลย`
              : `รอ ${waitNames} กดพร้อม หรือจะเริ่มเลยก็ได้`));
  } else {
    const mine = isReady(r, me.uid);
    foot = h('div', { class: 'start-row' },
      mine
        ? h('button', { class: 'btn ghost light', type: 'button', onclick: e => act(() => api.setReady(cur.code, me.uid, false), e.currentTarget) }, 'ยกเลิกพร้อม')
        : h('span', { class: 'glow' }, h('button', { class: 'btn primary big', type: 'button', 'data-burst': '', onclick: e => act(() => api.setReady(cur.code, me.uid, true), e.currentTarget) }, 'พร้อมแล้ว!')),
      rc.total ? readyMeter(rc) : null,
      h('p', { class: 'wait' }, mine ? 'พร้อมแล้ว รอเจ้าของห้องกดเริ่มเกม…' : 'กดพร้อมเมื่อเตรียมตัวเสร็จ ระหว่างรอคุยกันในแชทได้'));
  }
  // โค้ดห้องพลิกตัวอักษรแบบป้ายสนามบินตอนเปิดห้อง (ชิ้นนี้อยู่ข้ามการวาดใหม่)
  const code = fx.keep('ticket-code:' + cur.code, () => {
    const el = h('span', { class: 'ticket-code' });
    fx.flap(el, cur.code, { delay: first ? 420 : 120 });
    return el;
  });
  const isNewTicket = fx.isNew('ticket');
  const ticket = fx.keyed('ticket', h('div', { class: 'ticket big-ticket', 'data-flip': 'ticket' },
    h('span', { class: 'ticket-label' }, 'โค้ดห้อง'),
    code));
  if (isNewTicket) fx.stamp(ticket, { delay: first ? 160 : 0 });
  const isNewFelt = fx.isNew('lobby-felt');
  // แชทห้องรอ: element เดิมอยู่ข้ามการวาดใหม่ ข้อความที่พิมพ์ค้างจึงไม่หาย
  const talk = fx.keep('lobby-chat:' + cur.code, () => h('div', { class: 'lobby-chat' }));
  if (chat) chat.dock(talk);
  const felt = fx.keyed('lobby-felt', h('div', { class: 'felt lobby with-chat' }, h('div', { class: 'lobby-main' },
    h('p', { class: 'on-table' }, 'ส่งโค้ดนี้ให้เพื่อน หรือกด "ชวนเพื่อน" เพื่อส่งลิงก์'),
    ticket,
    h('div', { class: 'row center' },
      h('button', { class: 'btn sun', type: 'button', onclick: () => invite(g) }, 'ชวนเพื่อน'),
      h('button', { class: 'btn', type: 'button', onclick: copyCode }, 'คัดลอกโค้ด')),
    h('div', { class: 'game-pick' },
      h('span', { class: 'mini-cover', style: { background: g.color }, html: g.cover }),
      h('div', {}, h('b', {}, g.name), h('span', { class: 'small' }, `${playersText(g)} · ตอนนี้ ${players.length} คน`)),
      host && isPlayer ? h('button', { class: 'btn ghost light', type: 'button', onclick: () => pickGame(r) }, 'เปลี่ยนเกม') : null),
    h('div', { class: 'seats' + (players.length > 6 ? ' many' : '') }, seats),
    net.mode === 'local' && isPlayer && !full
      ? h('button', { class: 'btn ghost light', type: 'button', onclick: e => act(() => api.addTester(cur.code), e.currentTarget) }, '+ เพิ่มผู้เล่นทดสอบ')
      : null,
    foot),
  h('aside', { class: 'lobby-side' }, talk)));
  if (isNewFelt) fx.animate(felt, [{ opacity: 0, transform: 'translateY(34px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: fx.ease.soft.duration + 200, easing: fx.ease.soft.easing, fill: 'backwards' });
  return h('section', { class: 'band felt-band' }, h('div', { class: 'wrap' }, felt));
}

// แถบนับคนที่กดพร้อมแล้ว (ไม่นับเจ้าของห้อง)
function readyMeter(rc) {
  return h('div', { class: 'ready-meter', role: 'img', 'aria-label': `พร้อมแล้ว ${rc.ready} จาก ${rc.total} คน` },
    h('span', { class: 'ready-pips' }, Array.from({ length: rc.total }, (_, i) => h('i', { class: i < rc.ready ? 'on' : '' }))),
    h('b', {}, `พร้อมแล้ว ${rc.ready}/${rc.total}`));
}

function seatCard(p, i, r, host, first) {
  const mine = p.uid === me.uid;
  const tags = [];
  if (mine) tags.push('คุณ');
  if (r.host === p.uid) tags.push('เจ้าของห้อง');
  if (p.test) tags.push('ผู้เล่นทดสอบ');
  const online = isOnline(r, p.uid);
  const color = seatColors[i % seatColors.length];
  const key = 'seat:' + p.uid;
  const ready = r.host !== p.uid && isReady(r, p.uid);
  const badge = r.host === p.uid ? null : h('span', { class: 'seat-ready ' + (ready ? 'on' : 'off') }, ready ? 'พร้อม' : 'ยังไม่พร้อม');
  const isNewSeat = fx.isNew(key);
  const el = fx.keyed(key, h('div', { class: 'seat' + (mine ? ' mine' : '') + (ready ? ' ready' : ''), 'data-flip': key },
    h('span', { class: 'seat-icon', html: meeple(color, 34) }),
    h('span', { class: 'seat-name' }, p.name || 'ผู้เล่น'),
    h('span', { class: 'seat-tags' }, badge, tags.join(' · ') || (online ? 'อยู่ในห้อง' : 'ยังไม่ได้เปิดหน้าห้อง')),
    h('span', { class: 'dot ' + (online ? 'on' : 'off'), title: online ? 'อยู่ในห้อง' : 'ไม่ได้เปิดหน้าห้อง' }),
    host && !mine ? h('button', { class: 'kick', type: 'button', 'aria-label': 'ให้ ' + (p.name || 'ผู้เล่น') + ' ออกจากห้อง', onclick: () => kick(p) }, '×') : null));
  if (isNewSeat) {
    // แจกที่นั่งเหมือนแจกไพ่ แล้วหมากกระโดดลงมานั่ง
    const delay = first ? 460 + i * 95 : 40;
    fx.animate(el, [
      { opacity: 0, transform: `translateY(-64px) rotate(${i % 2 ? 11 : -11}deg) scale(.5)` },
      { opacity: 1, transform: 'none' },
    ], { duration: fx.ease.pop.duration + 180, delay, easing: fx.ease.pop.easing, fill: 'backwards' });
    fx.animate(el.querySelector('.seat-icon'), [{ transform: 'translateY(-30px) scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: delay + 200, easing: fx.ease.bounce, fill: 'backwards' });
  }
  return el;
}

// ---------- หน้าเล่นเกม ----------
function parseJSON(s) {
  try { return s ? JSON.parse(s) : null; } catch (e) { return null; }
}

function ensureGameCss(g) {
  if (!g.css || document.querySelector(`style[data-game="${g.id}"]`)) return;
  document.head.append(h('style', { 'data-game': g.id }, g.css));
}

function gameView(r, g, first, info) {
  const order = r.order || [];
  const players = order.map((uid, i) => ({
    uid, id: uid, seat: i,
    name: (r.players && r.players[uid] && r.players[uid].name) || 'ผู้เล่น',
    online: isOnline(r, uid),
    color: seatColors[i % seatColors.length],
  }));
  const state = parseJSON(r.game && r.game.state);
  const result = parseJSON(r.game && r.game.result);
  const playing = r.status === 'playing';
  const mySeat = order.indexOf(me.uid);
  const round = r.round || 1;
  const moves = (r.game && r.game.moves) || 0;
  let turnSeats = [];
  try { turnSeats = state && g.turn ? [].concat(g.turn(state)).filter(x => Number.isInteger(x)) : []; } catch (e) { console.error(e); }
  // โหมดทดสอบ: เล่นแทนผู้เล่นทดสอบได้ (ผู้เล่นจริงในแท็บอื่นต้องกดเอง)
  const isTester = i => !!(r.players && r.players[order[i]] && r.players[order[i]].test);
  const testers = players.filter(p => isTester(p.seat));
  const pickSeat = turns => {
    if (net.mode !== 'local' || mySeat < 0 || !testers.length) return mySeat;
    if (cur.acting === 'auto') {
      const t = turns.includes(mySeat) ? mySeat : turns.find(isTester);
      return t !== undefined ? t : mySeat;
    }
    const s = order.indexOf(cur.acting);
    return s >= 0 && (s === mySeat || isTester(s)) ? s : mySeat;
  };
  const seat = pickSeat(turnSeats);
  const myTurn = playing && seat >= 0 && turnSeats.includes(seat);
  const prevInfo = cur.prevGame && cur.prevGame.round === round ? cur.prevGame : null;
  const board = h('div', { class: 'board game-' + g.id });
  let suspense = 0;
  let view = null;
  ensureGameCss(g);
  try {
    if (!state) throw new Error('ไม่มีข้อมูลเกม');
    view = g.view ? g.view(state, seat) : state;
    const keepPrefix = 'g' + round + ':';
    g.render(board, {
      state: view,
      prev: prevInfo ? prevInfo.state : null,
      prevMoves: prevInfo ? prevInfo.moves : null,
      seat, players, result, myTurn,
      finished: r.status === 'finished',
      moves,
      round,
      colors: seatColors,
      send: move => sendMove(move, seat),
      h, toast, fx,
      after: fn => { afterQueue.push(fn); },
      keep: (key, make) => fx.keep(keepPrefix + key, make),
      suspense: ms => { suspense = Math.max(suspense, Number(ms) || 0); },
    });
  } catch (e) {
    console.error(e);
    board.replaceChildren(h('p', { class: 'problem' }, 'เกมนี้แสดงผลไม่ได้: ' + e.message));
  }
  cur.prevGame = { round, state: view, moves };
  // ช่วงลุ้น: เกมขอให้รอภาพเคลื่อนไหวจบก่อน จึงยังไม่บอกว่าตาใครหรือใครชนะ
  let shownTurns = turnSeats;
  let shownStatus = r.status;
  if (suspense > 0 && prevInfo && prevInfo.state) {
    try { shownTurns = [].concat(g.turn(prevInfo.state)).filter(x => Number.isInteger(x)); } catch (e) { shownTurns = turnSeats; }
    if (shownStatus === 'finished') shownStatus = 'playing';
    clearTimeout(cur.susTimer);
    const code = cur.code;
    cur.susTimer = setTimeout(() => { if (cur.code === code) draw(); }, suspense);
  }
  const shownPlaying = shownStatus === 'playing';
  const shownSeat = pickSeat(shownTurns);
  const shownMyTurn = shownPlaying && shownSeat >= 0 && shownTurns.includes(shownSeat);
  const status = statusLine(shownStatus, players, shownTurns, shownSeat, mySeat, shownMyTurn);
  Object.assign(info, { status: shownStatus, myTurn: shownMyTurn, turnKey: shownTurns.join(','), statusText: status ? status.textContent : '', players, result });
  const isNewFelt = fx.isNew('game-felt');
  const felt = fx.keyed('game-felt', h('div', { class: 'felt game-felt' },
    shownStatus === 'finished' ? finishBanner(r, players, result) : null,
    board));
  if (isNewFelt) fx.animate(felt, [{ opacity: 0, transform: 'translateY(30px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: fx.ease.soft.duration + 200, easing: fx.ease.soft.easing, fill: 'backwards' });
  // คนที่ถึงตาแต่หลุดจากห้อง: เจ้าของห้องเล่นแทนได้ ถ้าเกมรองรับ
  const away = shownPlaying && mySeat >= 0 && g.autoMove && isHostLike(r, me.uid)
    ? players.filter(p => shownTurns.includes(p.seat) && !p.online && !isTester(p.seat) && p.uid !== me.uid) : [];
  const hostTools = shownPlaying && isHostLike(r, me.uid) && mySeat >= 0
    ? h('div', { class: 'host-tools' },
      away.map(p => h('button', { class: 'btn sun', type: 'button', onclick: e => playFor(p, e.currentTarget) }, `เล่นแทน ${p.name}`)),
      h('button', { class: 'btn ghost light', type: 'button', onclick: endGame }, 'ยกเลิกเกมนี้'))
    : null;
  return h('section', { class: 'band felt-band' },
    h('div', { class: 'wrap' },
      seatStrip(players, shownTurns, shownPlaying, first),
      status,
      away.length ? h('p', { class: 'away-note' }, `${away.map(p => p.name).join(', ')} หลุดจากห้อง รอเขากลับมา หรือกด "เล่นแทน" ด้านล่างกระดาน`) : null,
      mySeat < 0 ? claimBox(r, players) : null,
      net.mode === 'local' && mySeat >= 0 && playing && testers.length ? actingPicker(players.filter(p => p.seat === mySeat || isTester(p.seat))) : null,
      felt,
      hostTools));
}

// คนดูที่เคยอยู่ในเกม (เช่น เปิดลิงก์จากมือถืออีกเครื่อง) กดกลับเข้าที่นั่งเดิมของตัวเองได้
function claimBox(r, players) {
  const free = players.filter(p => !p.online && r.players && r.players[p.uid] && !r.players[p.uid].test);
  if (!free.length) return null;
  return h('div', { class: 'claim' },
    h('p', {}, h('b', {}, 'เคยอยู่ในเกมนี้แล้วหลุดไป?'), ' กดชื่อตัวเองเพื่อกลับเข้าที่นั่งเดิม'),
    h('div', { class: 'row' }, free.map(p => h('button', { class: 'btn', type: 'button', onclick: e => claimSeat(p, e.currentTarget) },
      h('span', { html: meeple(p.color, 22) }), p.name))));
}

function seatStrip(players, turnSeats, playing, first) {
  // อยู่ข้ามการวาดใหม่ (keyed) แถบที่เลื่อนแนวนอนบนมือถือจึงไม่เด้งกลับไปซ้ายสุดทุกครั้ง
  return fx.keyed('seat-strip', h('div', { class: 'seat-strip' + (players.length > 6 ? ' many' : '') }, players.map((p, i) => {
    const key = 'chip:' + p.uid;
    const isNewChip = fx.isNew(key);
    const turn = playing && turnSeats.includes(p.seat);
    const chip = fx.keyed(key, h('div', { class: 'chip-seat' + (turn ? ' turn' : ''), 'data-flip': key },
      // ลูกศรชี้ตา: ย้ายจากคนเดิมไปคนใหม่แบบเลื่อน (FLIP)
      turn ? h('span', { class: 'turn-mark', 'data-flip': 'turn-mark-' + turnSeats.indexOf(p.seat), 'aria-hidden': 'true' }) : null,
      h('span', { html: meeple(p.color, 22) }),
      h('span', { class: 'n' }, p.name),
      p.uid === me.uid ? h('span', { class: 'you' }, 'คุณ') : null,
      h('span', { class: 'dot ' + (p.online ? 'on' : 'off'), title: p.online ? 'อยู่ในห้อง' : 'หลุดจากห้อง' })));
    if (isNewChip) fx.pop(chip, { from: 0.5, delay: first ? 80 + i * 70 : 0 });
    return chip;
  })));
}

// มือถือ + คนเยอะ: แถบผู้เล่นเป็นแถวเดียวเลื่อนได้ เลื่อนให้เห็นคนที่ถึงตาเสมอ
function revealTurnChip() {
  const strip = app.querySelector('.seat-strip');
  const chip = strip && strip.querySelector('.chip-seat.turn');
  if (!chip || strip.scrollWidth <= strip.clientWidth + 2) return;
  const left = chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2;
  if (Math.abs(strip.scrollLeft - left) < 4) return;
  strip.scrollTo({ left: Math.max(0, left), behavior: fx.reduced() ? 'auto' : 'smooth' });
}

function statusLine(status, players, turnSeats, seat, mySeat, myTurn) {
  if (status !== 'playing') return null;
  if (mySeat < 0) return h('p', { class: 'status' }, 'คุณกำลังดูเกมนี้ รอบหน้าค่อยเข้าร่วม');
  if (myTurn) {
    return h('p', { class: 'status go' }, seat !== mySeat ? `ตาของ ${players[seat].name} (คุณเล่นแทน)` : 'ตาของคุณ!');
  }
  const waiting = turnSeats.map(i => players[i]).filter(Boolean);
  if (!waiting.length) return null;
  const off = waiting.some(p => !p.online);
  return h('p', { class: 'status' }, `รอ ${waiting.map(p => p.name).join(', ')} เดิน…` + (off ? ' (ตอนนี้หลุดจากห้อง)' : ''));
}

function actingPicker(players) {
  const sel = h('select', { id: 'actingAs' },
    h('option', { value: 'auto' }, 'อัตโนมัติ (ตัวเองหรือผู้เล่นทดสอบที่ถึงตา)'),
    players.map(p => h('option', { value: p.uid }, p.name + (p.uid === me.uid ? ' (คุณ)' : ''))));
  sel.value = cur.acting;
  if (sel.value !== cur.acting) { cur.acting = 'auto'; sel.value = 'auto'; }
  sel.addEventListener('change', () => { cur.acting = sel.value; draw(); });
  return h('div', { class: 'acting' }, h('label', { for: 'actingAs' }, 'โหมดทดสอบ: เล่นแทน'), sel);
}

function finishBanner(r, players, result) {
  const winners = ((result && result.winners) || []).map(i => players[i]).filter(Boolean);
  const title = winners.length ? winners.map(p => p.name).join(' และ ') + ' ชนะ!' : 'เสมอ!';
  const host = isHostLike(r, me.uid);
  const key = 'finish:' + (r.round || 1);
  const isNewBanner = fx.isNew(key);
  const inner = fx.keyed(key, h('div', { class: 'finish-in', role: 'status' },
    winners.length
      ? h('span', { class: 'finish-meeples' }, winners.map(p => h('span', { class: 'winner', html: crown + meeple(p.color, 48) })))
      : h('span', { class: 'finish-meeples tie', html: players.map(p => meeple(p.color, 36)).join('') }),
    h('h2', {}, title),
    result && result.message ? h('p', {}, result.message) : null,
    host
      ? h('div', { class: 'row center' },
        h('button', { class: 'btn primary', type: 'button', 'data-burst': '', onclick: e => act(() => api.restart(cur.code, me.uid), e.currentTarget) }, 'เล่นอีกรอบ'),
        h('button', { class: 'btn', type: 'button', onclick: e => act(() => api.toLobby(cur.code, me.uid), e.currentTarget) }, 'กลับห้องรอ'))
      : h('p', { class: 'small' }, 'รอเจ้าของห้องเลือกว่าจะเล่นต่อไหม…')));
  if (isNewBanner) fx.stamp(inner, { delay: 80 });
  return h('div', { class: 'finish' }, inner);
}

// ---------- เอฟเฟกต์ตามเหตุการณ์ในห้อง ----------
function roomEffects(first, info) {
  const prev = cur.seen;
  cur.seen = { status: info.status, round: info.round, myTurn: info.myTurn, turnKey: info.turnKey, statusText: info.statusText };
  if (first || !prev) return;
  const startedNow = info.status === 'playing' && (prev.status === 'lobby' || (prev.status === 'finished' && prev.round !== info.round));
  if (startedNow) {
    const code = cur.code;
    countdown(() => { if (cur.code === code && cur.seen && cur.seen.myTurn) yourTurn(); });
    return;
  }
  if (prev.status === 'playing' && info.status === 'finished' && prev.round === info.round) { celebrate(info); return; }
  if (info.status !== 'playing') return;
  if (info.myTurn && !prev.myTurn) { yourTurn(); return; }
  if (info.turnKey !== prev.turnKey) app.querySelectorAll('.chip-seat.turn').forEach(c => fx.bump(c, { scale: 1.14 }));
  if (info.statusText !== prev.statusText) {
    const s = app.querySelector('.status');
    if (s) fx.animate(s, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: fx.ease.out });
  }
}

function yourTurn() {
  fx.haptic(35);
  sfx.play('turn');
  const pill = app.querySelector('.status.go');
  if (!pill) return;
  fx.animate(pill, [{ transform: 'scale(.3) rotate(-10deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: fx.ease.wobbly.duration, easing: fx.ease.wobbly.easing });
  setTimeout(() => fx.burstFrom(pill, { count: 16 }), 140);
}

// นับถอยหลังตอนเริ่มเกม 3 2 1 เริ่ม!
function countdown(then) {
  if (fx.reduced()) { sfx.play('start'); if (then) then(); return; }
  document.querySelectorAll('.countdown').forEach(n => n.remove());
  const ov = h('div', { class: 'countdown', 'aria-hidden': 'true' });
  document.body.append(ov);
  fx.animate(ov, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' });
  const steps = [['3', '#ff5a3c'], ['2', '#3a86ff'], ['1', '#ffc93c'], ['เริ่ม!', '#ffffff']];
  const STEP = 430;
  steps.forEach(([text, color], i) => setTimeout(() => {
    const lastOne = i === steps.length - 1;
    sfx.play(lastOne ? 'start' : 'tick');
    const ring = h('span', { class: 'cd-ring', style: { borderColor: color } });
    const num = h('span', { class: 'cd-num' + (lastOne ? ' word' : ''), style: { color } }, text);
    ov.append(ring, num);
    fx.animate(num, [
      { transform: 'scale(2.8) rotate(-12deg)', opacity: 0 },
      { transform: 'scale(.92) rotate(2deg)', opacity: 1, offset: 0.4 },
      { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.72 },
      { transform: 'scale(.6)', opacity: 0 },
    ], { duration: lastOne ? 820 : STEP + 140, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
    fx.animate(ring, [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 640, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' });
    if (lastOne) { fx.burst(innerWidth / 2, innerHeight / 2, { count: 36, speed: 1.7 }); fx.haptic(25); }
    setTimeout(() => { num.remove(); ring.remove(); }, 900);
  }, i * STEP));
  setTimeout(() => {
    fx.animate(ov, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.then(() => ov.remove());
    if (then) then();
  }, steps.length * STEP + 300);
}

// ฉลองผู้ชนะ: พลุกระดาษ (มีหมากปนมาด้วย) ยิงจากมุมจอ
function celebrate(info) {
  const winners = ((info.result && info.result.winners) || []).map(i => info.players[i]).filter(Boolean);
  const felt = app.querySelector('.game-felt');
  sfx.play(winners.some(p => p.uid === me.uid) ? 'win' : 'finish');
  if (!winners.length) { if (felt) fx.shake(felt, { px: 5 }); return; }
  const colors = [...new Set(winners.map(p => p.color).concat(['#ffc93c', '#ffffff', '#ff5a3c', '#3a86ff']))];
  fx.cannons({ colors, count: 85 });
  setTimeout(() => fx.cannons({ colors, count: 55 }), 450);
  if (felt) fx.shake(felt, { px: 6 });
  fx.haptic(winners.some(p => p.uid === me.uid) ? [40, 60, 40, 60, 140] : 30);
}

// ---------- คำสั่งต่าง ๆ ----------
async function act(fn, btn) {
  if (btn) { btn.disabled = true; btn.classList.add('busy'); }
  try {
    await fn();
  } catch (e) {
    toast(e.message);
    if (btn && btn.isConnected) { btn.disabled = false; btn.classList.remove('busy'); fx.shake(btn); }
  }
}

async function sendMove(move, seat) {
  const r = cur.room;
  if (!r) return;
  const uid = net.mode === 'local' ? (r.order || [])[seat] : me.uid;
  if (!uid) return;
  try {
    await api.move(cur.code, uid, move);
  } catch (e) {
    toast(e.message);
    draw();
  }
}

async function endGame() {
  if (await confirmBox('ยกเลิกเกมนี้?', 'ทุกคนจะกลับไปที่ห้องรอ และผลของรอบนี้จะหายไป', 'ยกเลิกเกม')) {
    act(() => api.toLobby(cur.code, me.uid));
  }
}

async function kick(p) {
  if (await confirmBox('ให้ ' + (p.name || 'ผู้เล่น') + ' ออกจากห้อง?', 'เขากลับเข้ามาใหม่ได้ถ้ามีโค้ดห้อง', 'ให้ออก')) {
    act(() => api.kick(cur.code, me.uid, p.uid));
  }
}

// เจ้าของห้องเปลี่ยนเกม โดยคนในห้องอยู่ต่อได้เลย
function pickGame(r) {
  const count = Object.keys(r.players || {}).length;
  const list = h('div', { class: 'pick-list' }, games.map(g => {
    const cap = Math.min(g.maxPlayers, PLAYER_CAP);
    const current = g.id === r.gameId;
    const tooMany = count > cap;
    return h('button', {
      class: 'pick' + (current ? ' current' : ''), type: 'button', disabled: current || tooMany, 'aria-current': current ? 'true' : null,
      onclick: () => {
        closeModal();
        act(async () => { await api.setGame(cur.code, me.uid, g.id); toast('เปลี่ยนเป็นเกม ' + g.name + ' แล้ว'); });
      },
    },
    h('span', { class: 'mini-cover', style: { background: g.color }, html: g.cover }),
    h('span', { class: 'pick-text' }, h('b', {}, g.name),
      h('span', { class: 'small soft' }, current ? 'เล่นเกมนี้อยู่' : tooMany ? `เล่นได้สูงสุด ${g.maxPlayers} คน (ตอนนี้มี ${count} คน)` : playersText(g))));
  }));
  openModal(h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pickTitle' },
    h('h2', { id: 'pickTitle' }, 'เลือกเกมให้ห้องนี้'),
    h('p', { class: 'soft' }, 'ทุกคนในห้องอยู่ต่อได้เลย ไม่ต้องสร้างห้องใหม่'),
    list,
    h('div', { class: 'row end' }, h('button', { class: 'btn', type: 'button', onclick: closeModal }, 'ปิด'))));
}

function playFor(p, btn) {
  act(() => api.autoPlay(cur.code, me.uid, p.uid), btn);
}

async function claimSeat(p, btn) {
  const ok = await confirmBox(`กลับเข้าที่นั่งของ ${p.name}?`,
    `ใช้ตอนที่คุณคือ ${p.name} ที่หลุดไปเท่านั้น ถ้าเครื่องเดิมกลับมา จะกลายเป็นคนดูแทน`, 'ใช่ ฉันเอง');
  if (!ok) return;
  act(async () => {
    await api.claim(cur.code, me.uid, p.uid);
    if (!me.name) { me.name = p.name; net.store.set('name', p.name); renderMe(); }
    remember(cur.code, cur.room && cur.room.gameId);
    toast('กลับเข้าที่นั่งแล้ว เล่นต่อได้เลย');
  }, btn);
}

async function leaveRoom() {
  const r = cur.room;
  const code = cur.code;
  if (r && r.status === 'lobby' && r.players && r.players[me.uid]) {
    cur.leaving = true;
    try { await api.leave(code, me.uid); } catch (e) { console.error(e); }
  }
  go(null);
}

async function copyCode(e) {
  const btn = e && e.currentTarget;
  const ok = await copyText(cur.code);
  toast(ok ? 'คัดลอกโค้ด ' + cur.code + ' แล้ว' : 'โค้ดห้องคือ ' + cur.code);
  if (ok && btn && btn.isConnected) {
    fx.bump(btn, { scale: 1.1 });
    fx.burstFrom(btn, { count: 14, colors: ['#ffc93c', '#ff5a3c', '#ffffff'] });
  }
}

async function invite(g) {
  const code = cur.code;
  const url = location.href.split('#')[0] + '#room-' + code;
  const text = `มาเล่น ${g.name} กัน! โค้ดห้อง ${code}`;
  if (net.mode !== 'local' && navigator.share) {
    try {
      await navigator.share({ title: siteName, text, url });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const all = text + '\n' + url;
  if (await copyText(all)) {
    toast(net.mode === 'local' ? 'คัดลอกลิงก์แล้ว (โหมดทดสอบ: เปิดได้เฉพาะในเบราว์เซอร์นี้)' : 'คัดลอกลิงก์แล้ว ส่งให้เพื่อนได้เลย');
    return;
  }
  const box = h('textarea', { class: 'field copy-box', readonly: true, rows: '3' });
  box.value = all;
  openModal(h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true' },
    h('h2', {}, 'ส่งข้อความนี้ให้เพื่อน'),
    h('p', { class: 'soft' }, 'กดค้างที่ข้อความเพื่อคัดลอก'),
    box,
    h('div', { class: 'row end' }, h('button', { class: 'btn primary', type: 'button', onclick: closeModal }, 'เสร็จแล้ว'))));
  box.select();
}

function showRules(g) {
  openModal(h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true' },
    h('h2', {}, 'วิธีเล่น ' + g.name),
    h('p', { class: 'soft' }, playersText(g)),
    h('ul', { class: 'rules' }, (g.rules || []).map(t => h('li', {}, t))),
    h('div', { class: 'row end' }, h('button', { class: 'btn primary', type: 'button', onclick: closeModal }, 'เข้าใจแล้ว'))));
}

// ---------- ข้อความกลางจอ ----------
function renderLoading(text) {
  const die = fx.makeDie({ size: 54 });
  die.classList.add('tumble');
  clear(app).append(h('div', { class: 'wrap msg loading', role: 'status' }, die, h('p', {}, text)));
}

function renderProblem(title, text, hint) {
  const card = h('div', { class: 'problem-card' },
    h('h1', {}, title),
    h('p', {}, text),
    hint ? h('p', { class: 'soft small' }, hint) : null,
    net ? h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => go(null) }, 'กลับหน้าแรก')) : null);
  clear(app).append(h('div', { class: 'wrap' }, card));
  fx.animate(card, [{ opacity: 0, transform: 'translateY(16px) rotate(-1.5deg)' }, { opacity: 1, transform: 'none' }], { duration: fx.ease.soft.duration + 150, easing: fx.ease.soft.easing });
}
