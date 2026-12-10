// "เซิร์ฟเวอร์จำลอง" สำหรับโหมดทดสอบ (ตอนยังไม่ได้ใส่ค่า Firebase)
// ห้องจะเก็บอยู่ในเบราว์เซอร์นี้เท่านั้น เปิดหลายแท็บ = ผู้เล่นหลายคน
// แต่ละแท็บมีตัวตนของตัวเอง เพราะใช้ sessionStorage แยกกัน

const PREFIX = 'bgh:room:';

function storage(kind) {
  try {
    const s = window[kind];
    s.setItem('__bgh_check__', '1');
    s.removeItem('__bgh_check__');
    return s;
  } catch (e) {
    return null;
  }
}

export function createLocalNet(saved) {
  const ls = storage('localStorage');
  const ss = storage('sessionStorage');
  // ถ้าเบราว์เซอร์ไม่ให้ใช้ storage จะเก็บไว้ในหน่วยความจำแทน (หายเมื่อปิดหน้า)
  const mem = new Map(Object.entries((saved && saved.mem) || {}));
  const kv = new Map(Object.entries((saved && saved.kv) || {}));
  const watchers = new Map();
  let presence = null;

  const readRaw = code => (ls ? ls.getItem(PREFIX + code) : (mem.get(code) ?? null));
  function read(code) {
    const raw = readRaw(code);
    try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function write(code, val) {
    if (val == null) {
      if (ls) ls.removeItem(PREFIX + code); else mem.delete(code);
    } else {
      const raw = JSON.stringify(val);
      if (ls) ls.setItem(PREFIX + code, raw); else mem.set(code, raw);
    }
    emit(code);
  }
  function emit(code) {
    const set = watchers.get(code);
    if (!set || !set.size) return;
    queueMicrotask(() => {
      const room = read(code);
      set.forEach(cb => cb(room));
    });
  }
  // แท็บอื่นแก้ข้อมูล: เบราว์เซอร์จะแจ้งผ่าน event นี้
  window.addEventListener('storage', e => {
    if (e.key && e.key.startsWith(PREFIX)) emit(e.key.slice(PREFIX.length));
  });

  const store = {
    get: k => (ss ? ss.getItem('bgh:' + k) : (kv.get(k) ?? null)),
    set: (k, v) => { if (ss) ss.setItem('bgh:' + k, v); else kv.set(k, v); },
  };
  let uid = store.get('uid');
  if (!uid) {
    uid = 'p-' + Math.random().toString(36).slice(2, 10);
    store.set('uid', uid);
  }

  function setOnline(code, id, on) {
    const r = read(code);
    if (!r || !r.gameId) return;
    r.online = r.online || {};
    if (!!r.online[id] === on) return;
    if (on) r.online[id] = true; else delete r.online[id];
    write(code, r);
  }
  window.addEventListener('pagehide', () => { if (presence) setOnline(presence.code, presence.uid, false); });
  window.addEventListener('pageshow', e => { if (e.persisted && presence) setOnline(presence.code, presence.uid, true); });

  return {
    mode: 'local',
    uid,
    store,
    watchRoom(code, cb) {
      let set = watchers.get(code);
      if (!set) { set = new Set(); watchers.set(code, set); }
      set.add(cb);
      setTimeout(() => { if (set.has(cb)) cb(read(code)); }, 0);
      return () => set.delete(cb);
    },
    async tx(code, fn) {
      const cur = read(code);
      const next = fn(cur);
      if (next === undefined) return { committed: false, room: cur };
      write(code, next);
      return { committed: true, room: next };
    },
    async sendChat(code, msg) {
      const r = read(code);
      if (!r || !r.gameId) throw new Error('ไม่พบห้องนี้');
      r.chat = r.chat || {};
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      r.chat[id] = msg;
      const ids = Object.keys(r.chat).sort((x, y) => r.chat[x].ts - r.chat[y].ts);
      for (const old of ids.slice(0, Math.max(0, ids.length - 150))) delete r.chat[old];
      write(code, r);
    },
    async goOnline(code, id) {
      presence = { code, uid: id };
      setOnline(code, id, true);
    },
    async goOffline() {
      if (!presence) return;
      const p = presence;
      presence = null;
      setOnline(p.code, p.uid, false);
    },
    snapshot() {
      return ls && ss ? null : { mem: Object.fromEntries(mem), kv: Object.fromEntries(kv) };
    },
  };
}
