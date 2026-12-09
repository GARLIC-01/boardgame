// หน้าจอทั้งหมดของเว็บ: หน้าแรก (ชั้นวางเกม) ห้องรอ และหน้าเล่นเกม
import { siteName, firebaseConfig } from './config.js';
import { games, getGame } from './games/index.js';
import { createRoomApi, sortedPlayers, isOnline, isHostLike, playersText } from './room.js';
import { createLocalNet } from './net/local.js';
import {
  h, clear, toast, openModal, closeModal, confirmBox, copyText, meeple, brandMark, tableArt, seatColors,
} from './ui.js';

const app = document.getElementById('app');
const me = { uid: null, name: '' };
let net = null;
let api = null;
let cur = blankSession(null);

function blankSession(code) {
  // ข้อมูลของห้องที่กำลังเปิดอยู่ในแท็บนี้
  return { code, room: undefined, error: null, unsub: null, online: false, wasPlayer: false, joining: false, declined: false, leaving: false, acting: 'auto' };
}

const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});

async function start(saved) {
  document.title = siteName;
  document.querySelectorAll('[data-site-name]').forEach(el => { el.textContent = siteName; });
  document.getElementById('brandMark').innerHTML = brandMark;
  renderMessage('กำลังเชื่อมต่อ…');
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
  document.getElementById('mode').textContent = net.mode === 'local'
    ? 'โหมดทดสอบ (ยังไม่ได้เชื่อม Firebase)' : 'ออนไลน์ผ่าน Firebase';
  document.getElementById('meBtn').addEventListener('click', () => askName());
  renderMe();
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
  if (code) enterRoom(code); else showHome();
}

function closeRoom() {
  if (cur.unsub) cur.unsub();
  if (cur.online && net) net.goOffline().catch(e => console.error(e));
  cur = blankSession(null);
}

// ---------- ชื่อผู้เล่น ----------
function renderMe() {
  const btn = document.getElementById('meBtn');
  btn.replaceChildren(
    h('span', { class: 'me-icon', html: meeple('#ffc93c', 22) }),
    h('span', {}, me.name || 'ตั้งชื่อเล่น'));
  btn.setAttribute('aria-label', me.name ? 'เปลี่ยนชื่อ (ตอนนี้ชื่อ ' + me.name + ')' : 'ตั้งชื่อเล่น');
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
      if (!v) { err.textContent = 'ใส่ชื่ออย่างน้อย 1 ตัวอักษร'; input.focus(); return; }
      me.name = v;
      net.store.set('name', v);
      renderMe();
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
  closeRoom();
  document.title = siteName;
  clear(app);
  const recent = recentRooms();
  app.append(
    h('section', { class: 'band hero' },
      h('div', { class: 'wrap hero-grid' },
        h('div', { class: 'hero-copy' },
          h('h1', {}, 'ชวนเพื่อนมานั่งโต๊ะเดียวกัน'),
          h('p', { class: 'lead' }, 'เลือกเกมจากชั้นด้านล่าง สร้างห้อง แล้วส่งโค้ดให้เพื่อน อยู่คนละที่ก็เล่นด้วยกันได้')),
        h('div', { class: 'hero-art', html: tableArt }),
        joinTicket(),
        recent.length ? h('div', { class: 'recent' },
          h('span', {}, 'ห้องล่าสุด'),
          recent.map(r => h('a', { class: 'chip', href: '#room-' + r.code }, r.code, h('small', {}, (getGame(r.gameId) || {}).name || '')))) : null)),
    h('section', { class: 'band shelf-band' },
      h('div', { class: 'wrap' },
        h('div', { class: 'shelf-head' },
          h('h2', {}, 'ชั้นวางเกม'),
          h('p', { class: 'soft' }, `${games.length} เกมพร้อมเล่น`)),
        h('div', { class: 'shelf' }, games.map(gameBox), soonBox()))));
}

function joinTicket() {
  const input = h('input', { id: 'joinCode', class: 'code-input', maxlength: '4', placeholder: 'ABCD', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go' });
  input.addEventListener('input', () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  });
  const form = h('form', { class: 'ticket join', novalidate: true },
    h('label', { for: 'joinCode' }, 'มีโค้ดห้องแล้ว? ใส่ตรงนี้'),
    h('div', { class: 'ticket-row' }, input, h('button', { class: 'btn primary big', type: 'submit' }, 'เข้าห้อง')));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const c = input.value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(c)) { toast('โค้ดห้องเป็นตัวอักษรภาษาอังกฤษ 4 ตัว'); input.focus(); return; }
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
        h('button', { class: 'btn primary', type: 'button', onclick: e => createRoom(g, e.currentTarget) }, 'สร้างห้อง'))));
}

function soonBox() {
  return h('article', { class: 'box soon' },
    h('span', { class: 'soon-plus', 'aria-hidden': 'true' }, '+'),
    h('h3', {}, 'เกมถัดไป'),
    h('p', { class: 'soft' }, 'ที่ว่างบนชั้นนี้รอเกมใหม่ของคุณ'));
}

async function createRoom(g, btn) {
  if (!(await ensureName('ตั้งชื่อก่อนสร้างห้อง เพื่อนจะได้รู้ว่าใครชวน'))) return;
  if (btn) btn.disabled = true;
  try {
    const code = await api.create(me.uid, me.name, g.id);
    remember(code, g.id);
    go(code);
  } catch (e) {
    toast(e.message);
    if (btn) btn.disabled = false;
  }
}

// ---------- เปิดห้อง ----------
function enterRoom(code) {
  if (cur.code === code && cur.unsub) { draw(); return; }
  closeRoom();
  cur = blankSession(code);
  renderMessage('กำลังเปิดห้อง ' + code + '…');
  cur.unsub = net.watchRoom(code, (room, err) => onRoom(code, room, err));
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
  draw();
}

async function autoJoin(code, room) {
  const g = getGame(room.gameId);
  if (!g || Object.keys(room.players || {}).length >= g.maxPlayers) return;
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
  if (cur.error) { renderProblem('เปิดห้องไม่ได้', cur.error); return; }
  const r = cur.room;
  if (r === undefined) return;
  if (!r) { renderProblem('ไม่พบห้อง ' + cur.code, 'โค้ดอาจพิมพ์ผิด หรือห้องนี้ปิดไปแล้ว'); return; }
  const g = getGame(r.gameId);
  if (!g) { renderProblem('ไม่รู้จักเกมในห้องนี้', 'เว็บนี้ไม่มีเกม "' + r.gameId + '" แล้ว'); return; }
  document.title = `${g.name} · ห้อง ${cur.code} · ${siteName}`;
  clear(app);
  app.append(roomBar(r, g), r.status === 'lobby' ? lobbyView(r, g) : gameView(r, g));
}

function statusLabel(r) {
  if (r.status === 'lobby') return 'รอผู้เล่นในห้อง';
  if (r.status === 'finished') return 'จบรอบที่ ' + (r.round || 1);
  return 'กำลังเล่นรอบที่ ' + (r.round || 1);
}

function roomBar(r, g) {
  return h('section', { class: 'roombar' },
    h('div', { class: 'wrap roombar-in' },
      h('button', { class: 'btn ghost', type: 'button', onclick: leaveRoom }, '← ออก'),
      h('div', { class: 'roombar-title' },
        h('span', { class: 'mini-cover', style: { background: g.color }, html: g.cover }),
        h('div', {}, h('h1', {}, g.name), h('p', { class: 'small soft' }, statusLabel(r)))),
      h('div', { class: 'roombar-actions' },
        h('button', { class: 'code-tag', type: 'button', onclick: copyCode, 'aria-label': 'คัดลอกโค้ดห้อง ' + cur.code }, 'ห้อง ', h('b', {}, cur.code)),
        h('button', { class: 'btn', type: 'button', onclick: () => showRules(g) }, 'วิธีเล่น'),
        h('button', { class: 'btn', type: 'button', onclick: () => invite(g) }, 'ชวนเพื่อน'))));
}

// ---------- ห้องรอ ----------
function lobbyView(r, g) {
  const players = sortedPlayers(r);
  const isPlayer = !!(r.players && r.players[me.uid]);
  const host = isHostLike(r, me.uid);
  const full = players.length >= g.maxPlayers;
  const seats = players.map((p, i) => seatCard(p, i, r, host));
  const free = g.maxPlayers - players.length;
  if (free > 0) {
    seats.push(h('div', { class: 'seat empty' },
      h('span', { class: 'seat-icon', html: meeple('rgba(255,255,255,.12)', 34) }),
      h('span', { class: 'seat-name' }, free === 1 ? 'ว่างอีก 1 ที่' : `ว่างอีก ${free} ที่`)));
  }
  let foot;
  if (!isPlayer) {
    foot = full
      ? h('p', { class: 'wait' }, 'ห้องเต็มแล้ว ดูอยู่ได้แต่เข้าร่วมไม่ได้')
      : h('button', { class: 'btn primary big', type: 'button', disabled: cur.joining, onclick: () => { cur.declined = false; autoJoin(cur.code, r); } }, 'เข้าร่วมห้องนี้');
  } else if (host) {
    const enough = players.length >= g.minPlayers;
    foot = h('div', { class: 'start-row' },
      h('button', { class: 'btn primary big', type: 'button', disabled: !enough, onclick: e => act(() => api.start(cur.code, me.uid), e.currentTarget) }, 'เริ่มเกม'),
      h('p', { class: 'small on-table' }, enough ? `ผู้เล่น ${players.length} คน พร้อมเริ่มได้เลย` : `เกมนี้ต้องมีอย่างน้อย ${g.minPlayers} คน (ตอนนี้ ${players.length} คน)`));
  } else {
    foot = h('p', { class: 'wait' }, 'รอเจ้าของห้องกดเริ่มเกม…');
  }
  return h('section', { class: 'band felt-band' },
    h('div', { class: 'wrap' },
      h('div', { class: 'felt lobby' },
        h('p', { class: 'on-table' }, 'ส่งโค้ดนี้ให้เพื่อน หรือกด "ชวนเพื่อน" เพื่อส่งลิงก์'),
        h('div', { class: 'ticket big-ticket' },
          h('span', { class: 'ticket-label' }, 'โค้ดห้อง'),
          h('span', { class: 'ticket-code' }, cur.code)),
        h('div', { class: 'row center' },
          h('button', { class: 'btn sun', type: 'button', onclick: () => invite(g) }, 'ชวนเพื่อน'),
          h('button', { class: 'btn', type: 'button', onclick: copyCode }, 'คัดลอกโค้ด')),
        h('div', { class: 'seats' }, seats),
        net.mode === 'local' && isPlayer && !full
          ? h('button', { class: 'btn ghost light', type: 'button', onclick: e => act(() => api.addTester(cur.code), e.currentTarget) }, '+ เพิ่มผู้เล่นทดสอบ')
          : null,
        foot)));
}

function seatCard(p, i, r, host) {
  const mine = p.uid === me.uid;
  const tags = [];
  if (mine) tags.push('คุณ');
  if (r.host === p.uid) tags.push('เจ้าของห้อง');
  if (p.test) tags.push('ผู้เล่นทดสอบ');
  const online = isOnline(r, p.uid);
  const color = seatColors[i % seatColors.length];
  return h('div', { class: 'seat' + (mine ? ' mine' : '') },
    h('span', { class: 'seat-icon', html: meeple(color, 34) }),
    h('span', { class: 'seat-name' }, p.name || 'ผู้เล่น'),
    h('span', { class: 'seat-tags' }, tags.join(' · ') || (online ? 'อยู่ในห้อง' : 'ยังไม่ได้เปิดหน้าห้อง')),
    h('span', { class: 'dot ' + (online ? 'on' : 'off'), title: online ? 'อยู่ในห้อง' : 'ไม่ได้เปิดหน้าห้อง' }),
    host && !mine ? h('button', { class: 'kick', type: 'button', 'aria-label': 'ให้ ' + (p.name || 'ผู้เล่น') + ' ออกจากห้อง', onclick: () => kick(p) }, '×') : null);
}

// ---------- หน้าเล่นเกม ----------
function parseJSON(s) {
  try { return s ? JSON.parse(s) : null; } catch (e) { return null; }
}

function ensureGameCss(g) {
  if (!g.css || document.querySelector(`style[data-game="${g.id}"]`)) return;
  document.head.append(h('style', { 'data-game': g.id }, g.css));
}

function gameView(r, g) {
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
  let turnSeats = [];
  try { turnSeats = state && g.turn ? [].concat(g.turn(state)).filter(x => Number.isInteger(x)) : []; } catch (e) { console.error(e); }
  // โหมดทดสอบ: เล่นแทนผู้เล่นทดสอบได้ (ผู้เล่นจริงในแท็บอื่นต้องกดเอง)
  const isTester = i => !!(r.players && r.players[order[i]] && r.players[order[i]].test);
  const testers = players.filter(p => isTester(p.seat));
  let seat = mySeat;
  if (net.mode === 'local' && mySeat >= 0 && testers.length) {
    if (cur.acting === 'auto') {
      const t = turnSeats.includes(mySeat) ? mySeat : turnSeats.find(isTester);
      if (t !== undefined) seat = t;
    } else {
      const s = order.indexOf(cur.acting);
      if (s >= 0 && (s === mySeat || isTester(s))) seat = s;
    }
  }
  const myTurn = playing && seat >= 0 && turnSeats.includes(seat);
  const board = h('div', { class: 'board game-' + g.id });
  ensureGameCss(g);
  try {
    if (!state) throw new Error('ไม่มีข้อมูลเกม');
    const view = g.view ? g.view(state, seat) : state;
    g.render(board, {
      state: view, seat, players, result, myTurn,
      finished: r.status === 'finished',
      moves: (r.game && r.game.moves) || 0,
      round: r.round || 1,
      colors: seatColors,
      send: move => sendMove(move, seat),
      h, toast,
    });
  } catch (e) {
    console.error(e);
    board.replaceChildren(h('p', { class: 'problem' }, 'เกมนี้แสดงผลไม่ได้: ' + e.message));
  }
  return h('section', { class: 'band felt-band' },
    h('div', { class: 'wrap' },
      seatStrip(players, turnSeats, playing),
      statusLine(r, players, turnSeats, seat, mySeat, myTurn),
      net.mode === 'local' && mySeat >= 0 && playing && testers.length ? actingPicker(players.filter(p => p.seat === mySeat || isTester(p.seat))) : null,
      h('div', { class: 'felt' },
        r.status === 'finished' ? finishBanner(r, players, result) : null,
        board),
      playing && isHostLike(r, me.uid)
        ? h('div', { class: 'host-tools' }, h('button', { class: 'btn ghost light', type: 'button', onclick: endGame }, 'ยกเลิกเกมนี้'))
        : null));
}

function seatStrip(players, turnSeats, playing) {
  return h('div', { class: 'seat-strip' }, players.map(p => h('div', { class: 'chip-seat' + (playing && turnSeats.includes(p.seat) ? ' turn' : '') },
    h('span', { html: meeple(p.color, 22) }),
    h('span', { class: 'n' }, p.name),
    p.uid === me.uid ? h('span', { class: 'you' }, 'คุณ') : null,
    h('span', { class: 'dot ' + (p.online ? 'on' : 'off'), title: p.online ? 'อยู่ในห้อง' : 'หลุดจากห้อง' }))));
}

function statusLine(r, players, turnSeats, seat, mySeat, myTurn) {
  if (r.status !== 'playing') return null;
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
  return h('div', { class: 'finish' },
    h('div', { class: 'finish-in', role: 'status' },
      winners.length ? h('span', { class: 'finish-meeples', html: winners.map(p => meeple(p.color, 44)).join('') }) : null,
      h('h2', {}, title),
      result && result.message ? h('p', {}, result.message) : null,
      host
        ? h('div', { class: 'row center' },
          h('button', { class: 'btn primary', type: 'button', onclick: e => act(() => api.restart(cur.code, me.uid), e.currentTarget) }, 'เล่นอีกรอบ'),
          h('button', { class: 'btn', type: 'button', onclick: e => act(() => api.toLobby(cur.code, me.uid), e.currentTarget) }, 'กลับห้องรอ'))
        : h('p', { class: 'small' }, 'รอเจ้าของห้องเลือกว่าจะเล่นต่อไหม…')));
}

// ---------- คำสั่งต่าง ๆ ----------
async function act(fn, btn) {
  if (btn) btn.disabled = true;
  try {
    await fn();
  } catch (e) {
    toast(e.message);
    if (btn && btn.isConnected) btn.disabled = false;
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

async function leaveRoom() {
  const r = cur.room;
  const code = cur.code;
  if (r && r.status === 'lobby' && r.players && r.players[me.uid]) {
    cur.leaving = true;
    try { await api.leave(code, me.uid); } catch (e) { console.error(e); }
  }
  go(null);
}

async function copyCode() {
  const ok = await copyText(cur.code);
  toast(ok ? 'คัดลอกโค้ด ' + cur.code + ' แล้ว' : 'โค้ดห้องคือ ' + cur.code);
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
function renderMessage(text) {
  clear(app).append(h('div', { class: 'wrap msg' }, h('p', {}, text)));
}

function renderProblem(title, text, hint) {
  clear(app).append(h('div', { class: 'wrap' },
    h('div', { class: 'problem-card' },
      h('h1', {}, title),
      h('p', {}, text),
      hint ? h('p', { class: 'soft small' }, hint) : null,
      net ? h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => go(null) }, 'กลับหน้าแรก')) : null)));
}
