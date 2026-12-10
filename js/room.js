// กติกากลางของ "ห้อง" ใช้ร่วมกันทุกเกม (เพิ่มเกมใหม่ไม่ต้องแก้ไฟล์นี้)
//
// ข้อมูลห้องหนึ่งห้องในฐานข้อมูลหน้าตาแบบนี้:
// rooms/ABCD = {
//   gameId: 'pig',              เกมที่เล่นในห้องนี้
//   host: '<uid>',              เจ้าของห้อง
//   status: 'lobby' | 'playing' | 'finished',
//   round: 1,                   รอบที่เท่าไร
//   players: { '<uid>': { name, joinedAt, ready } },   สูงสุด 10 คน (PLAYER_CAP) ready = กดพร้อมในห้องรอ
//   chat: { '<id>': { uid, name, text, ts, ch, to } },   แชทในห้อง (ดู chat.js)
//   online: { '<uid>': true },  ใครเปิดหน้าห้องอยู่ตอนนี้
//   order: ['<uid>', ...],      ลำดับที่นั่งตอนเล่น
//   game: { state: '<JSON>', result: '<JSON>', moves: 12 }
// }
// สถานะเกมเก็บเป็นข้อความ JSON เพื่อให้แต่ละเกมใช้ข้อมูลหน้าตาแบบไหนก็ได้

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // ตัด I กับ O ออก จะได้ไม่สับสนกับเลข 1 และ 0
const STALE_MS = 3 * 24 * 60 * 60 * 1000;   // ห้องที่ไม่มีใครขยับ 3 วัน ให้ใช้โค้ดซ้ำได้
export const PLAYER_CAP = 10;

export function randomCode() {
  let s = '';
  for (let i = 0; i < 4; i++) s += LETTERS[Math.floor(Math.random() * LETTERS.length)];
  return s;
}

export function sortedPlayers(room) {
  return Object.entries((room && room.players) || {})
    .map(([uid, p]) => Object.assign({ uid }, p))
    .sort((a, b) => ((a.joinedAt || 0) - (b.joinedAt || 0)) || (a.uid < b.uid ? -1 : 1));
}

export function isOnline(room, uid) {
  if (!room) return false;
  const p = room.players && room.players[uid];
  return !!((room.online && room.online[uid]) || (p && p.test));
}

// เจ้าของห้องทำได้ทุกอย่าง ถ้าเจ้าของห้องหลุดไป ผู้เล่นคนอื่นกดแทนได้
export function isHostLike(room, uid) {
  if (!room || !room.players || !room.players[uid]) return false;
  return room.host === uid || !room.players[room.host] || !isOnline(room, room.host);
}

// ใครพร้อมแล้วในห้องรอ (ผู้เล่นทดสอบพร้อมเสมอ เจ้าของห้องเป็นคนกดเริ่ม จึงไม่นับ)
export function isReady(room, uid) {
  const p = room && room.players && room.players[uid];
  return !!(p && (p.ready || p.test));
}

export function readyCount(room) {
  const others = sortedPlayers(room).filter(p => p.uid !== (room && room.host));
  return { ready: others.filter(p => isReady(room, p.uid)).length, total: others.length, waiting: others.filter(p => !isReady(room, p.uid)) };
}

const clearReady = room => { for (const p of Object.values(room.players || {})) delete p.ready; };

export function playersText(g) {
  return g.minPlayers === g.maxPlayers ? `${g.minPlayers} คน` : `${g.minPlayers}–${g.maxPlayers} คน`;
}

function copy(x) { return x == null ? null : JSON.parse(JSON.stringify(x)); }

export function friendlyError(e) {
  const m = String((e && (e.code || e.message)) || e);
  if (/permission/i.test(m)) return 'ฐานข้อมูลไม่ยอมให้เขียน ลองตรวจ Rules ใน Firebase ตามคู่มือขั้นที่ 3';
  if (/network|offline|disconnect/i.test(m)) return 'การเชื่อมต่อมีปัญหา ลองใหม่อีกครั้ง';
  return (e && e.message) || m;
}

export function createRoomApi(net, getGame) {
  // แก้ข้อมูลห้องแบบปลอดภัยเมื่อหลายคนกดพร้อมกัน (transaction)
  // fn(room) ต้องคืน { room } เพื่อบันทึก, { room: null } เพื่อปิดห้อง,
  // { error: 'ข้อความ' } เพื่อยกเลิกพร้อมแจ้งเตือน หรือ { noop: true } ถ้าไม่ต้องทำอะไร
  async function update(code, fn) {
    let out = null;
    let res;
    try {
      res = await net.tx(code, cur => {
        if (cur == null) { out = { missing: true }; return null; }
        if (!cur.gameId) { out = { missing: true }; return undefined; }
        try {
          out = fn(copy(cur)) || { noop: true };
        } catch (e) {
          out = { error: (e && e.message) || String(e) };
        }
        if (out.error || out.noop || !('room' in out)) return undefined;
        if (out.room) out.room.updatedAt = Date.now();
        return copy(out.room);
      });
    } catch (e) {
      throw new Error(friendlyError(e));
    }
    if (out && out.missing) throw new Error('ไม่พบห้องนี้ โค้ดอาจผิด หรือห้องปิดไปแล้ว');
    if (out && out.error) throw new Error(out.error);
    return res.room;
  }

  function begin(room, g, order, uid) {
    const players = order.map(id => ({ id, name: room.players[id].name }));
    const state = g.setup({ players, random: Math.random });
    clearReady(room);
    room.status = 'playing';
    room.order = order;
    room.host = uid;
    room.round = (room.round || 0) + 1;
    room.game = { state: JSON.stringify(state), moves: 0 };
    return room;
  }

  async function create(uid, name, gameId) {
    if (!getGame(gameId)) throw new Error('ไม่พบเกมนี้');
    for (let i = 0; i < 6; i++) {
      const code = randomCode();
      const now = Date.now();
      let res;
      try {
        res = await net.tx(code, cur => {
          if (cur && cur.gameId && now - (cur.updatedAt || cur.createdAt || 0) < STALE_MS) return undefined;
          return {
            gameId, host: uid, status: 'lobby', round: 0, createdAt: now, updatedAt: now,
            players: { [uid]: { name, joinedAt: now } },
          };
        });
      } catch (e) {
        throw new Error(friendlyError(e));
      }
      if (res.committed) return code;
    }
    throw new Error('สร้างห้องไม่สำเร็จ ลองอีกครั้งนะ');
  }

  const join = (code, uid, name) => update(code, room => {
    const g = getGame(room.gameId);
    if (!g) return { error: 'ไม่รู้จักเกมในห้องนี้' };
    room.players = room.players || {};
    const mine = room.players[uid];
    if (mine) {
      if (mine.name === name) return { noop: true };
      mine.name = name;
      return { room };
    }
    if (room.status !== 'lobby') return { error: 'เกมในห้องนี้เริ่มไปแล้ว ดูไปก่อนได้ รอบหน้าค่อยเข้าร่วม' };
    if (Object.keys(room.players).length >= Math.min(g.maxPlayers, PLAYER_CAP)) return { error: 'ห้องเต็มแล้ว' };
    room.players[uid] = { name, joinedAt: Date.now() };
    return { room };
  });

  const rename = (code, uid, name) => update(code, room => {
    const p = room.players && room.players[uid];
    if (!p || p.name === name) return { noop: true };
    p.name = name;
    return { room };
  });

  const leave = (code, uid) => update(code, room => {
    if (!room.players || !room.players[uid] || room.status !== 'lobby') return { noop: true };
    delete room.players[uid];
    if (room.online) delete room.online[uid];
    const people = sortedPlayers(room).filter(p => !p.test);
    if (!people.length) return { room: null };
    if (room.host === uid || !room.players[room.host]) room.host = people[0].uid;
    return { room };
  });

  const kick = (code, uid, target) => update(code, room => {
    if (!isHostLike(room, uid)) return { error: 'เฉพาะเจ้าของห้องที่ให้คนออกได้' };
    if (room.status !== 'lobby') return { error: 'ให้คนออกได้เฉพาะตอนรอเริ่มเกม' };
    if (target === uid || !room.players || !room.players[target]) return { noop: true };
    delete room.players[target];
    if (room.online) delete room.online[target];
    return { room };
  });

  const start = (code, uid) => update(code, room => {
    const g = getGame(room.gameId);
    if (!g) return { error: 'ไม่รู้จักเกมในห้องนี้' };
    if (!isHostLike(room, uid)) return { error: 'เฉพาะเจ้าของห้องที่เริ่มเกมได้' };
    if (room.status !== 'lobby') return { noop: true };
    const order = sortedPlayers(room).map(p => p.uid);
    if (order.length < g.minPlayers) return { error: `เกมนี้ต้องมีผู้เล่นอย่างน้อย ${g.minPlayers} คน` };
    if (order.length > g.maxPlayers) return { error: `เกมนี้เล่นได้สูงสุด ${g.maxPlayers} คน` };
    return { room: begin(room, g, order, uid) };
  });

  // เล่นอีกรอบกับคนเดิม โดยเลื่อนคนเริ่มไปทีละที่
  const restart = (code, uid) => update(code, room => {
    const g = getGame(room.gameId);
    if (!g) return { error: 'ไม่รู้จักเกมในห้องนี้' };
    if (!isHostLike(room, uid)) return { error: 'เฉพาะเจ้าของห้องที่เริ่มรอบใหม่ได้' };
    if (room.status !== 'finished') return { noop: true };
    const prev = (room.order || []).filter(id => room.players && room.players[id]);
    if (prev.length < g.minPlayers) return { error: 'ผู้เล่นไม่พอ กลับห้องรอเพื่อชวนคนเพิ่มก่อน' };
    return { room: begin(room, g, prev.slice(1).concat(prev.slice(0, 1)), uid) };
  });

  const toLobby = (code, uid) => update(code, room => {
    if (!isHostLike(room, uid)) return { error: 'เฉพาะเจ้าของห้องเท่านั้น' };
    if (room.status === 'lobby') return { noop: true };
    room.status = 'lobby';
    room.host = uid;
    clearReady(room);
    delete room.game;
    delete room.order;
    return { room };
  });

  // ใช้คำสั่งเดินของที่นั่ง seat กับสถานะเกม แล้วเก็บผลลงห้อง
  function apply(room, g, seat, mv, state) {
    const order = room.order || [];
    const players = order.map(id => ({ id, name: (room.players && room.players[id] && room.players[id].name) || '' }));
    const next = g.move(state, mv, { seat, players, random: Math.random });
    const after = next === undefined ? state : next;
    const result = g.result ? g.result(after, { players }) : null;
    room.game.state = JSON.stringify(after);
    room.game.moves = (room.game.moves || 0) + 1;
    if (result) {
      room.status = 'finished';
      room.game.result = JSON.stringify(result);
    }
    return room;
  }

  const move = (code, uid, mv) => update(code, room => {
    const g = getGame(room.gameId);
    if (!g) return { error: 'ไม่รู้จักเกมในห้องนี้' };
    if (room.status !== 'playing' || !room.game) return { error: room.status === 'finished' ? 'เกมจบไปแล้ว' : 'เกมยังไม่เริ่ม' };
    const seat = (room.order || []).indexOf(uid);
    if (seat < 0) return { error: 'คุณไม่ได้อยู่ในเกมนี้' };
    return { room: apply(room, g, seat, mv, JSON.parse(room.game.state)) };
  });

  // เจ้าของห้องเดินแทนคนที่หลุดจากห้อง (เกมต้องมี autoMove บอกว่าจะเดินอะไร)
  const autoPlay = (code, uid, target) => update(code, room => {
    const g = getGame(room.gameId);
    if (!g || typeof g.autoMove !== 'function') return { error: 'เกมนี้ยังเล่นแทนไม่ได้' };
    if (!isHostLike(room, uid)) return { error: 'เฉพาะเจ้าของห้องที่เล่นแทนได้' };
    if (room.status !== 'playing' || !room.game) return { noop: true };
    if (isOnline(room, target)) return { error: 'เขากลับมาแล้ว ให้เขาเล่นเองนะ' };
    const seat = (room.order || []).indexOf(target);
    if (seat < 0) return { noop: true };
    const state = JSON.parse(room.game.state);
    const turns = [].concat(g.turn ? g.turn(state) : []);
    if (!turns.includes(seat)) return { noop: true };
    const players = room.order.map(id => ({ id, name: (room.players[id] && room.players[id].name) || '' }));
    const mv = g.autoMove(copy(state), seat, { players, random: Math.random });
    return { room: apply(room, g, seat, mv, state) };
  });

  // กลับเข้าที่นั่งเดิมจากเครื่องหรือเบราว์เซอร์อื่น: รับช่วงที่นั่งของคนที่หลุดอยู่
  const claim = (code, uid, target) => update(code, room => {
    const p = room.players && room.players[target];
    if (!p || p.test) return { error: 'ไม่พบที่นั่งนี้แล้ว' };
    if (room.players[uid]) return { error: 'คุณมีที่นั่งในห้องนี้อยู่แล้ว' };
    if (isOnline(room, target)) return { error: 'ที่นั่งนี้ยังมีคนใช้อยู่' };
    room.players[uid] = p;
    delete room.players[target];
    if (room.online) delete room.online[target];
    if (room.order) room.order = room.order.map(id => (id === target ? uid : id));
    if (room.host === target) room.host = uid;
    return { room };
  });

  // เปลี่ยนเกมของห้อง (ตอนอยู่ในห้องรอ) คนในห้องอยู่ครบเหมือนเดิม
  const setGame = (code, uid, gameId) => update(code, room => {
    const g = getGame(gameId);
    if (!g) return { error: 'ไม่พบเกมนี้' };
    if (!isHostLike(room, uid)) return { error: 'เฉพาะเจ้าของห้องที่เปลี่ยนเกมได้' };
    if (room.status !== 'lobby') return { error: 'เปลี่ยนเกมได้ตอนอยู่ในห้องรอ' };
    if (room.gameId === gameId) return { noop: true };
    const count = Object.keys(room.players || {}).length;
    if (count > Math.min(g.maxPlayers, PLAYER_CAP)) return { error: `${g.name} เล่นได้สูงสุด ${g.maxPlayers} คน ตอนนี้ในห้องมี ${count} คน` };
    room.gameId = gameId;
    clearReady(room); // เปลี่ยนเกมแล้วให้ทุกคนกดพร้อมใหม่
    return { room };
  });

  // กดพร้อม / ยกเลิกพร้อม ในห้องรอ
  const setReady = (code, uid, value) => update(code, room => {
    const p = room.players && room.players[uid];
    if (!p) return { error: 'คุณยังไม่ได้อยู่ในห้องนี้' };
    if (room.status !== 'lobby') return { noop: true };
    if (!!p.ready === !!value) return { noop: true };
    if (value) p.ready = true; else delete p.ready;
    return { room };
  });

  // โหมดทดสอบเท่านั้น: เพิ่มผู้เล่นปลอมเพื่อเล่นแทนได้ในเครื่องเดียว
  const addTester = code => update(code, room => {
    const g = getGame(room.gameId);
    room.players = room.players || {};
    if (room.status !== 'lobby') return { error: 'เพิ่มได้เฉพาะตอนรอเริ่มเกม' };
    if (g && Object.keys(room.players).length >= Math.min(g.maxPlayers, PLAYER_CAP)) return { error: 'ห้องเต็มแล้ว' };
    const used = new Set(Object.values(room.players).map(p => p.name));
    let k = 1;
    while (used.has('ทดสอบ ' + k)) k++;
    room.players['test-' + Math.random().toString(36).slice(2, 8)] = { name: 'ทดสอบ ' + k, joinedAt: Date.now(), test: true };
    return { room };
  });

  return { create, join, rename, leave, kick, start, restart, toLobby, move, autoPlay, claim, setGame, setReady, addTester };
}
