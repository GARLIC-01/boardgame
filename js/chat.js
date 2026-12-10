// แชทในห้อง ใช้ได้ทุกเกม: ห้องรวม กระซิบลับสองคน และแชทกลุ่มที่เกมกำหนด (เช่น พันธมิตรใน THE LAST AGE)
// ข้อความเก็บไว้ที่ rooms/<code>/chat/<id> = { uid, name, text, ch, to, ts }
//   ch = 'all' | 'dm' | 'grp:<id>'   to = รายชื่อ uid ที่มองเห็น (เฉพาะกระซิบและกลุ่ม)
// ข้อความกระซิบซ่อนจากหน้าจอของคนอื่น แต่ยังอยู่ในฐานข้อมูลของห้องเหมือนข้อมูลเกมอื่น ๆ
// ในห้องรอ แชทฝังอยู่ในหน้า (dock) ให้เห็นตลอด ระหว่างเล่นเกมเป็นปุ่มกลมลอยมุมจอ
import { h, toast } from './ui.js';
import { sfx } from './sfx.js';

export const CHAT_MAX = 200; // ตัวอักษรต่อข้อความ
export const CHAT_KEEP = 150; // เก็บข้อความล่าสุดไว้กี่ข้อความต่อห้อง
const RATE = { gap: 1200, window: 20000, count: 6, repeat: 10000 };

const ICON = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z" fill="currentColor"/><circle cx="8.5" cy="9.5" r="1.3" fill="#0d0e2a"/><circle cx="12" cy="9.5" r="1.3" fill="#0d0e2a"/><circle cx="15.5" cy="9.5" r="1.3" fill="#0d0e2a"/></svg>';

// ตัวช่วยล้วน (ทดสอบได้โดยไม่ต้องมีหน้าจอ)
export function dmKey(a, b) {
  return [a, b].sort().join('|');
}

export function listMessages(chat) {
  return Object.entries(chat || {})
    .map(([id, m]) => ({ id, ...m }))
    .filter(m => m && typeof m.text === 'string' && typeof m.ts === 'number')
    .sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
}

// ข้อความที่ uid นี้มองเห็น พร้อมช่องที่มันอยู่ (ช่องกระซิบใช้ dm:<uid อีกฝั่ง>)
export function visibleTo(messages, uid) {
  const out = [];
  for (const m of messages) {
    if (m.ch === 'all') out.push({ ...m, key: 'all' });
    else if (m.ch === 'dm') {
      const to = Array.isArray(m.to) ? m.to : Object.values(m.to || {});
      if (!to.includes(uid)) continue;
      const other = to.find(x => x !== uid) || uid;
      out.push({ ...m, key: 'dm:' + other });
    } else if (typeof m.ch === 'string' && m.ch.startsWith('grp:')) {
      const to = Array.isArray(m.to) ? m.to : Object.values(m.to || {});
      if (to.includes(uid)) out.push({ ...m, key: m.ch });
    }
  }
  return out;
}

// กันส่งรัว: คืนข้อความเตือน หรือ null ถ้าส่งได้
export function rateCheck(history, text, now) {
  const recent = history.filter(x => now - x.ts < RATE.window);
  const last = recent[recent.length - 1];
  if (last && now - last.ts < RATE.gap) return 'ส่งเร็วเกินไป รอสักครู่';
  if (recent.length >= RATE.count) return 'ส่งข้อความถี่เกินไป พักสักครู่แล้วค่อยส่งใหม่';
  if (recent.some(x => x.text === text && now - x.ts < RATE.repeat)) return 'ข้อความนี้เพิ่งส่งไป';
  return null;
}

export function cleanText(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX);
}

// ---------- หน้าจอแชท ----------
// opts: { net, getMe: () => ({ uid, name }) }
export function createChat({ net, getMe }) {
  const state = {
    code: null, open: false, channel: 'all', picking: false, people: [], groups: [], messages: [],
    seen: {}, history: [], ready: false, lastNotify: 0, dock: null,
  };
  let fab = null;
  let panel = null;
  let peek = null;

  function ensure() {
    if (fab) return;
    fab = h('button', { class: 'chat-fab', type: 'button', 'aria-label': 'เปิดแชท', onclick: () => (state.open ? close() : open()) },
      h('span', { class: 'chat-fab-ico', html: ICON }), h('span', { class: 'chat-badge', hidden: true }));
    panel = h('section', { class: 'chat-panel', role: 'dialog', 'aria-label': 'แชทในห้อง', hidden: true });
    peek = h('div', { class: 'chat-peek', role: 'status', 'aria-live': 'polite', hidden: true });
    document.body.append(peek, panel, fab);
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  }

  // ฝังแชทไว้ใน element ที่ให้มา (หน้าห้องรอ) เรียกซ้ำได้
  function dock(host) {
    ensure();
    if (state.dock === host && panel.parentNode === host) return;
    state.dock = host;
    state.picking = false;
    panel.classList.add('docked');
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'แชทห้องรอ');
    panel.hidden = false;
    host.append(panel);
    fab.hidden = true;
    peek.hidden = true;
    render();
  }

  // กลับเป็นปุ่มลอย (ตอนเริ่มเกม)
  function undock() {
    if (!state.dock) return;
    state.dock = null;
    panel.classList.remove('docked');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'แชทในห้อง');
    document.body.append(panel);
    state.open = false;
    panel.hidden = true;
    if (state.code) fab.hidden = false;
    render();
  }

  // ตอนหน้าห้องวาดใหม่ แชทที่ฝังอยู่ถูกย้ายที่ ช่องพิมพ์จึงหลุดโฟกัส: จำไว้แล้วคืนให้
  function holdFocus() {
    const ta = panel && panel.querySelector('textarea');
    if (!ta || document.activeElement !== ta) return () => {};
    const sel = [ta.selectionStart, ta.selectionEnd];
    return () => {
      const now = panel.querySelector('textarea');
      if (!now || document.activeElement === now) return;
      now.focus({ preventScroll: true });
      try { now.setSelectionRange(sel[0], sel[1]); } catch (e) { /* ไม่เป็นไร */ }
    };
  }

  function open(channel) {
    ensure();
    if (state.dock) {
      if (channel) state.channel = channel;
      render();
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    state.open = true;
    if (channel) state.channel = channel;
    panel.hidden = false;
    peek.hidden = true;
    fab.setAttribute('aria-expanded', 'true');
    render();
    const input = panel.querySelector('textarea');
    if (input && !matchMedia('(pointer: coarse)').matches) input.focus();
  }

  function close() {
    if (state.dock) return;
    state.open = false;
    state.picking = false;
    if (panel) panel.hidden = true;
    if (fab) fab.setAttribute('aria-expanded', 'false');
    render();
  }

  // เรียกทุกครั้งที่ข้อมูลห้องเปลี่ยน
  // info: { code, room, people: [{ uid, name, color }], groups: [{ id, label, uids }] }
  function update(info) {
    if (!info || !info.code) {
      hide();
      return;
    }
    ensure();
    if (state.code !== info.code) {
      Object.assign(state, { code: info.code, channel: 'all', picking: false, seen: loadSeen(info.code), history: [], ready: false });
    }
    const me = getMe();
    state.people = info.people || [];
    state.groups = info.groups || [];
    const before = state.messages;
    state.messages = visibleTo(listMessages(info.room && info.room.chat), me.uid);
    // ข้อความใหม่จากคนอื่น: เสียงเตือนและป้ายตัวอย่างข้อความ
    if (state.ready) {
      const known = new Set(before.map(m => m.id));
      const fresh = state.messages.filter(m => !known.has(m.id) && m.uid !== me.uid);
      if (fresh.length) notify(fresh[fresh.length - 1]);
    }
    state.ready = true;
    if (state.channel !== 'all' && !channelExists(state.channel)) state.channel = 'all';
    fab.hidden = !!state.dock;
    render();
  }

  function hide() {
    if (!fab) return;
    undock();
    state.code = null;
    state.messages = [];
    close();
    fab.hidden = true;
    peek.hidden = true;
  }

  function channelExists(key) {
    if (key === 'all') return true;
    if (key.startsWith('grp:')) return state.groups.some(g => 'grp:' + g.id === key);
    if (key.startsWith('dm:')) return state.people.some(p => 'dm:' + p.uid === key) || state.messages.some(m => m.key === key);
    return false;
  }

  function channels() {
    const me = getMe();
    const list = [{ key: 'all', label: 'ทุกคน' }];
    for (const g of state.groups) list.push({ key: 'grp:' + g.id, label: g.label, group: true });
    const dms = new Set(state.messages.filter(m => m.key.startsWith('dm:')).map(m => m.key));
    if (state.channel.startsWith('dm:')) dms.add(state.channel);
    for (const key of dms) {
      const uid = key.slice(3);
      const p = state.people.find(x => x.uid === uid);
      if (uid !== me.uid) list.push({ key, label: 'กระซิบ ' + (p ? p.name : 'ผู้เล่น'), dm: true });
    }
    return list;
  }

  const unread = key => state.messages.filter(m => m.key === key && m.ts > (state.seen[key] || 0) && m.uid !== getMe().uid).length;

  function markSeen(key) {
    const last = state.messages.filter(m => m.key === key).pop();
    if (last && (state.seen[key] || 0) < last.ts) {
      state.seen[key] = last.ts;
      saveSeen(state.code, state.seen);
    }
  }

  function notify(m) {
    const now = Date.now();
    const shown = state.dock ? inView(panel) : state.open;
    const watching = shown && state.channel === m.key && !document.hidden;
    if (watching) return;
    if (now - state.lastNotify > 1500) sfx.play('toast');
    state.lastNotify = now;
    if (!state.open || state.dock) {
      const where = m.key === 'all' ? '' : m.key.startsWith('dm:') ? ' (กระซิบ)' : ' (พันธมิตร)';
      peek.replaceChildren(h('b', {}, m.name + where + ': '), m.text);
      peek.hidden = false;
      clearTimeout(peek.timer);
      peek.timer = setTimeout(() => { peek.hidden = true; }, 3500);
      peek.onclick = () => open(m.key);
    }
  }

  function render() {
    if (!fab) return;
    const total = channels().reduce((n, c) => n + unread(c.key), 0);
    const badge = fab.querySelector('.chat-badge');
    badge.hidden = total === 0 || state.open;
    badge.textContent = total > 9 ? '9+' : String(total);
    fab.setAttribute('aria-label', total ? `เปิดแชท มีข้อความใหม่ ${total} ข้อความ` : 'เปิดแชท');
    if (!state.open && !state.dock) return;
    markSeen(state.channel);
    const me = getMe();
    const colorOf = uid => (state.people.find(p => p.uid === uid) || {}).color || '#8a8fa8';
    const tabs = h('div', { class: 'chat-tabs', role: 'tablist' },
      channels().map(c => {
        const n = c.key === state.channel ? 0 : unread(c.key);
        return h('button', {
          class: 'chat-tab' + (c.key === state.channel ? ' on' : '') + (c.group ? ' grp' : '') + (c.dm ? ' dm' : ''),
          type: 'button', role: 'tab', 'aria-selected': String(c.key === state.channel),
          onclick: () => { state.channel = c.key; state.picking = false; render(); },
        }, c.label, n ? h('i', { class: 'chat-n' }, String(n)) : null);
      }),
      h('button', { class: 'chat-tab add', type: 'button', 'aria-expanded': String(state.picking), onclick: () => { state.picking = !state.picking; render(); } }, '+ กระซิบ'));
    const others = state.people.filter(p => p.uid !== me.uid && !p.test);
    const picker = state.picking ? h('div', { class: 'chat-pick' },
      others.length ? others.map(p => h('button', { class: 'chat-person', type: 'button', onclick: () => { state.channel = 'dm:' + p.uid; state.picking = false; render(); } },
        h('i', { style: { background: p.color } }), p.name))
        : h('p', { class: 'chat-empty' }, 'ยังไม่มีผู้เล่นคนอื่นให้กระซิบ')) : null;
    const msgs = state.messages.filter(m => m.key === state.channel);
    const list = h('div', { class: 'chat-list', role: 'log', 'aria-live': 'polite' },
      msgs.length ? msgs.map(m => h('div', { class: 'chat-msg' + (m.uid === me.uid ? ' mine' : '') },
        h('span', { class: 'chat-who' }, h('i', { style: { background: colorOf(m.uid) } }), m.uid === me.uid ? 'คุณ' : m.name, h('time', {}, timeText(m.ts))),
        h('p', {}, m.text)))
        : h('p', { class: 'chat-empty' }, emptyText(state.channel)));
    const input = h('textarea', { rows: 1, maxlength: CHAT_MAX, placeholder: placeholder(state.channel), 'aria-label': 'พิมพ์ข้อความ' });
    const count = h('span', { class: 'chat-count' }, `0/${CHAT_MAX}`);
    input.addEventListener('input', () => { count.textContent = `${input.value.length}/${CHAT_MAX}`; });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        send(input);
      }
    });
    const form = h('form', { class: 'chat-form', onsubmit: e => { e.preventDefault(); send(input); } },
      input, h('button', { class: 'btn primary', type: 'submit' }, 'ส่ง'), count);
    const keep = panel.querySelector('textarea');
    const draft = keep ? keep.value : '';
    // คืนโฟกัสเฉพาะตอนที่กำลังพิมพ์อยู่ ไม่อย่างนั้นแป้นพิมพ์บนมือถือจะเด้งขึ้นเองทุกครั้งที่มีข้อความใหม่
    const typing = !!keep && document.activeElement === keep;
    const sel = typing ? [keep.selectionStart, keep.selectionEnd] : null;
    const head = state.dock
      ? h('header', { class: 'chat-head' }, h('div', {}, h('b', {}, 'แชทห้องรอ'), h('span', { class: 'chat-sub' }, 'คุยกันระหว่างรอทุกคนพร้อม')), h('span', { class: 'chat-online' }, `${state.people.filter(p => !p.test).length} คนในห้อง`))
      : h('header', { class: 'chat-head' }, h('b', {}, 'แชทห้อง ' + (state.code || '')), h('button', { class: 'btn ghost', type: 'button', onclick: close, 'aria-label': 'ปิดแชท' }, 'ปิด'));
    panel.replaceChildren(
      head,
      ...[tabs, picker, list, form].filter(Boolean));
    if (draft) {
      input.value = draft;
      count.textContent = `${draft.length}/${CHAT_MAX}`;
    }
    list.scrollTop = list.scrollHeight;
    if (typing) {
      input.focus({ preventScroll: true });
      try { input.setSelectionRange(sel[0], sel[1]); } catch (e) { /* ไม่เป็นไร */ }
    }
  }

  async function send(input) {
    const me = getMe();
    const text = cleanText(input.value);
    if (!text || !state.code) return;
    const now = Date.now();
    const why = rateCheck(state.history, text, now);
    if (why) {
      toast(why);
      return;
    }
    const msg = { uid: me.uid, name: me.name || 'ผู้เล่น', text, ts: now, ch: 'all' };
    const key = state.channel;
    if (key.startsWith('dm:')) {
      msg.ch = 'dm';
      msg.to = [me.uid, key.slice(3)];
    } else if (key.startsWith('grp:')) {
      const g = state.groups.find(x => 'grp:' + x.id === key);
      if (!g) return;
      msg.ch = key;
      msg.to = [...new Set([...g.uids, me.uid])];
    }
    state.history.push({ ts: now, text });
    state.history = state.history.slice(-20);
    input.value = '';
    try {
      await net.sendChat(state.code, msg);
      sfx.play('pop');
    } catch (e) {
      console.error(e);
      input.value = text;
      toast('ส่งข้อความไม่สำเร็จ ลองใหม่อีกครั้ง');
    }
  }

  return { update, open, close, hide, dock, undock, holdFocus };
}

// แชทที่ฝังอยู่ยังเห็นบนจอไหม (เลื่อนหน้าไปไกลแล้วถือว่าไม่เห็น)
function inView(el) {
  const r = el.getBoundingClientRect();
  return r.bottom > 40 && r.top < window.innerHeight - 40;
}

const timeText = ts => {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const emptyText = key => (key === 'all' ? 'ยังไม่มีใครคุย ทักทายเพื่อน ๆ ระหว่างรอได้เลย' : key.startsWith('dm:') ? 'กระซิบนี้เห็นกันแค่สองคน' : 'ช่องนี้เห็นกันเฉพาะในกลุ่มพันธมิตร');
const placeholder = key => (key === 'all' ? 'คุยกับทุกคนในห้อง' : key.startsWith('dm:') ? 'กระซิบลับ' : 'คุยในกลุ่มพันธมิตร');

function loadSeen(code) {
  try { return JSON.parse(window.localStorage.getItem('bgh:chatseen:' + code) || '{}'); } catch (e) { return {}; }
}
function saveSeen(code, seen) {
  try { window.localStorage.setItem('bgh:chatseen:' + code, JSON.stringify(seen)); } catch (e) { /* ไม่เป็นไร */ }
}
