// THE LAST AGE: กติกาล้วน ไม่แตะ Firebase หรือ DOM
// ฟังก์ชันที่ชื่อ placeOrder / resolveRound / setReady คืนสถานะใหม่โดยไม่แก้ของเดิม
// applyOrder / advanceRound แก้สถานะในที่ เหมาะกับธุรกรรม Firebase และการจำลอง
import { summarizeRound } from './chronicle.js';
import {
  ROUNDS, PLAYERS, MIN_PLAYERS, AP_PER_ROUND, SLOTS, MAX_LEVEL, LOG_LIMIT, RESOURCES, START_RESOURCES, BASE_INCOME,
  TRIBES, BUILDINGS, BUILDING_TYPES, MARKET, ACTIONS, EXPEDITION, SCORE, ARMY, CORE, PACT, DEAL,
  CONVERT,
} from './rules.js';
import { TECH_CARDS, TECH_BY_ID, WORLD_EVENTS, EVENT_BY_ID, CHAPTERS, ACTION_CARDS, ACTION_BY_ID } from './cards.js';
import { createMap, withIndex, neighbors, reveal, distance, TERRAIN } from './map.js';

export const HAND_SIZE = 3;

export const TRIBE_BY_ID = Object.fromEntries(TRIBES.map(t => [t.id, t]));

const POINT_KEYS = ['technology', 'military', 'diplomacy', 'quests', 'worldCore'];
const MAP_MODS = ['income', 'produce', 'buildDiscount', 'researchDiscount', 'envoyDiscount', 'fortifyDiscount', 'expeditionDiscount', 'landBonus'];
const NUM_MODS = ['expeditionBonus', 'fortifyBonus', 'extraTrades', 'focusIncome', 'eventShield'];
const ORDER_FIELDS = ['type', 'building', 'slot', 'give', 'get', 'resource', 'choice', 'card', 'army', 'path', 'to', 'id', 'amount', 'want'];

export class RuleError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'RuleError';
    this.code = code;
  }
}

const bad = (code, message) => ({ ok: false, code, message });

// ตัวสุ่มเก็บค่าไว้ในสถานะ ทุกเครื่องจึงได้ผลเดียวกันเมื่อเริ่มจาก seed เดียวกัน
export function rand(state) {
  let t = (state.rng = (state.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function shuffle(state, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand(state) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// กองการ์ดโลกสับครั้งเดียวตอนเริ่ม จึงไม่มีใบซ้ำใน 12 รอบ
function drawEvent(state) {
  if (Array.isArray(state.eventDeck) && state.eventDeck.length) return state.eventDeck.shift();
  let i = Math.floor(rand(state) * WORLD_EVENTS.length);
  if (WORLD_EVENTS[i].id === state.event) i = (i + 1) % WORLD_EVENTS.length;
  return WORLD_EVENTS[i].id;
}

function pay(res, cost, sign) {
  for (const r of RESOURCES) if (cost[r]) res[r] = (res[r] || 0) + sign * cost[r];
}

function discounted(cost, disc) {
  const out = {};
  for (const r of RESOURCES) {
    const n = (cost[r] || 0) - (disc[r] || 0);
    if (n > 0) out[r] = n;
  }
  return out;
}

function scaled(cost, k) {
  const out = {};
  for (const [r, n] of Object.entries(cost)) out[r] = n * k;
  return out;
}

function cleanOrder(order) {
  const out = {};
  for (const k of ORDER_FIELDS) if (order[k] !== undefined) out[k] = order[k];
  return out;
}

function pushLog(state, entry) {
  state.log.push(entry);
  if (state.log.length > LOG_LIMIT) state.log.splice(0, state.log.length - LOG_LIMIT);
}

const asList = v => (Array.isArray(v) ? v : v ? Object.values(v) : []);

// Firebase ลบอาร์เรย์และอ็อบเจ็กต์ว่างทิ้ง ฟังก์ชันนี้เติมค่าเริ่มต้นกลับ เรียกซ้ำได้ไม่มีผลข้างเคียง
export function normalize(state) {
  if (!state.ready || typeof state.ready !== 'object') state.ready = {};
  if (!Array.isArray(state.log)) state.log = asList(state.log);
  for (const p of Object.values(state.players || {})) {
    if (!Array.isArray(p.slots) || p.slots.length !== SLOTS) {
      const old = p.slots || {};
      p.slots = Array.from({ length: SLOTS }, (_, i) => old[i] || false);
    }
    if (!Array.isArray(p.techs)) p.techs = asList(p.techs);
    if (!Array.isArray(p.deck)) p.deck = asList(p.deck);
    if (!p.points) p.points = {};
    for (const k of POINT_KEYS) if (typeof p.points[k] !== 'number') p.points[k] = 0;
    if (!p.res) p.res = {};
    for (const r of RESOURCES) if (typeof p.res[r] !== 'number') p.res[r] = 0;
    for (const k of ['ap', 'trades', 'expeditions', 'relics']) if (typeof p[k] !== 'number') p[k] = 0;
    if (!RESOURCES.includes(p.focus)) p.focus = 'gold';
    for (const k of ['hand', 'actionDeck', 'discard']) if (!Array.isArray(p[k])) p[k] = asList(p[k]);
    if (!p.temp || typeof p.temp !== 'object') p.temp = {};
    if (p.playedAction === undefined) p.playedAction = null;
    if (!Array.isArray(p.marches)) p.marches = asList(p.marches);
    for (const mv of p.marches) if (!Array.isArray(mv.path)) mv.path = asList(mv.path);
    for (const k of ['forts', 'lands']) if (typeof p[k] !== 'number') p[k] = 0;
    if (typeof p.awaken !== 'boolean') p.awaken = false;
  }
  if (!Array.isArray(state.eventDeck)) state.eventDeck = asList(state.eventDeck);
  if (state.map) {
    if (!Array.isArray(state.map.tiles)) state.map.tiles = asList(state.map.tiles);
    for (const t of state.map.tiles) {
      if (typeof t.open !== 'boolean') t.open = false;
      if (t.owner === undefined) t.owner = null;
    }
    if (!state.map.capitals) state.map.capitals = {};
    withIndex(state.map);
  }
  if (!Array.isArray(state.armies)) state.armies = asList(state.armies);
  if (!Array.isArray(state.coreBy)) state.coreBy = asList(state.coreBy);
  for (const k of ['offers', 'invites', 'pacts']) if (!Array.isArray(state[k])) state[k] = asList(state[k]);
  for (const pact of state.pacts) if (!Array.isArray(pact.members)) pact.members = asList(pact.members);
  if (typeof state.nextDeal !== 'number') state.nextDeal = 1;
  if (!Array.isArray(state.chronicle)) state.chronicle = asList(state.chronicle);
  for (const p of Object.values(state.players || {})) if (typeof p.traitor !== 'boolean') p.traitor = false;
  return state;
}

function startResources(tribeId) {
  const res = { ...START_RESOURCES };
  for (const [r, n] of Object.entries(TRIBE_BY_ID[tribeId].perks.start || {})) res[r] += n;
  return res;
}

export function createGame(players, { seed = 1 } = {}) {
  if (!Array.isArray(players) || players.length < MIN_PLAYERS || players.length > PLAYERS) {
    throw new RuleError('players', `เล่นได้ ${MIN_PLAYERS}–${PLAYERS} เผ่า`);
  }
  if (new Set(players.map(p => p.seat)).size !== players.length) throw new RuleError('players', 'ที่นั่งซ้ำกัน');
  const tribes = players.map((p, i) => p.tribe || TRIBES[i].id);
  if (new Set(tribes).size !== tribes.length || tribes.some(id => !TRIBE_BY_ID[id])) {
    throw new RuleError('tribe', 'เผ่าซ้ำกันหรือไม่มีเผ่านี้');
  }
  const state = {
    round: 1,
    maxRounds: ROUNDS,
    phase: 'plan',
    rng: seed >>> 0 || 1,
    event: null,
    players: {},
    ready: {},
    log: [],
  };
  players.forEach((p, i) => {
    state.players[p.seat] = {
      seat: p.seat,
      name: p.name,
      tribe: tribes[i],
      res: startResources(tribes[i]),
      ap: AP_PER_ROUND,
      slots: Array.from({ length: SLOTS }, (_, s) => (s === 0 ? { type: 'farm', level: 1 } : false)),
      techs: [],
      deck: shuffle(state, TECH_CARDS.map(c => c.id)),
      points: Object.fromEntries(POINT_KEYS.map(k => [k, 0])),
      relics: 0,
      trades: 0,
      expeditions: 0,
      focus: 'gold',
      eventChoice: null,
      hand: [],
      actionDeck: shuffle(state, ACTION_CARDS.map(c => c.id)),
      discard: [],
      playedAction: null,
      temp: {},
      marches: [],
      forts: 0,
      lands: 0,
      awaken: false,
      traitor: false,
    };
    refillHand(state, state.players[p.seat]);
  });
  // กระดานเดียวกันทุกเผ่า เมืองหลวงวางรอบวงตามลำดับที่นั่ง แต่ละเผ่าเริ่มด้วยทหารที่เมืองหลวง
  state.map = createMap(players.map(p => p.seat), () => rand(state));
  state.armies = [];
  state.nextArmy = 1;
  state.coreBy = [];
  state.offers = [];
  state.invites = [];
  state.pacts = [];
  state.nextDeal = 1;
  state.chronicle = [];
  for (const p of players) for (let i = 0; i < ARMY.start; i++) state.armies.push({ id: state.nextArmy++, seat: p.seat, tile: state.map.capitals[p.seat] });
  state.eventDeck = shuffle(state, WORLD_EVENTS.map(e => e.id));
  applyStory(state);
  state.event = drawEvent(state);
  return state;
}

// เติมมือให้ครบ 3 ใบ กองหมดเมื่อไรเอากองทิ้งมาสับใหม่
function refillHand(state, p) {
  while (p.hand.length < HAND_SIZE) {
    if (!p.actionDeck.length) {
      if (!p.discard.length) break;
      p.actionDeck = shuffle(state, p.discard);
      p.discard = [];
    }
    p.hand.push(p.actionDeck.shift());
  }
}

// การ์ดเนื้อเรื่องเปิดต้นรอบ ผลเกิดกับทุกเผ่าพร้อมกัน
export function storyEffect(player, effect = {}) {
  const res = {};
  const points = {};
  const add = (obj, into, k = 1) => { for (const [x, n] of Object.entries(obj)) into[x] = (into[x] || 0) + n * k; };
  if (effect.gain) add(effect.gain, res);
  if (effect.loss) {
    for (const [r, n] of Object.entries(effect.loss)) {
      const lost = Math.min(n, player.res[r] || 0);
      if (lost > 0) res[r] = -lost;
    }
  }
  if (effect.perBuilding) {
    const count = asList(player.slots).filter(b => b && b.type === effect.perBuilding.type).length;
    if (count) add(effect.perBuilding.gain, res, count);
  }
  if (effect.ifRelics && (player.relics || 0) >= effect.ifRelics.min) add(effect.ifRelics.points, points);
  if (effect.ifTechs && asList(player.techs).length >= effect.ifTechs.min) add(effect.ifTechs.points, points);
  return { res, points };
}

function applyStory(state) {
  const chapter = CHAPTERS[state.round - 1];
  if (!chapter || !chapter.effect) return;
  for (const p of Object.values(state.players)) {
    const got = storyEffect(p, chapter.effect);
    for (const [r, n] of Object.entries(got.res)) p.res[r] += n;
    for (const [c, n] of Object.entries(got.points)) p.points[c] += n;
    p.lastStory = got;
    if (Object.keys(got.res).length || Object.keys(got.points).length) {
      pushLog(state, { round: state.round, seat: p.seat, kind: 'story', res: got.res, points: got.points });
    }
  }
}

// รวมความสามารถของเผ่ากับผลของการ์ดเทคโนโลยีที่มี
export function modifiers(player) {
  const m = { tradeRate: MARKET.rate };
  for (const k of MAP_MODS) m[k] = {};
  for (const k of NUM_MODS) m[k] = 0;
  const sources = [TRIBE_BY_ID[player.tribe].perks, ...asList(player.techs).map(id => TECH_BY_ID[id].effect)];
  if (player.temp) sources.push(player.temp);
  for (const src of sources) {
    for (const [k, v] of Object.entries(src)) {
      if (k === 'tradeRate') m.tradeRate = Math.min(m.tradeRate, v);
      else if (MAP_MODS.includes(k)) for (const [r, n] of Object.entries(v)) m[k][r] = (m[k][r] || 0) + n;
      else if (NUM_MODS.includes(k)) m[k] += v;
    }
  }
  return m;
}

export function expeditionChance(player) {
  return Math.min(EXPEDITION.maxChance, EXPEDITION.chance + modifiers(player).expeditionBonus);
}

// ---------- ทหารบนกระดาน ----------
export const armiesOf = (state, seat) => asList(state.armies).filter(a => a.seat === seat);
export const maxArmies = player => Math.min(ARMY.max, ARMY.base + (player.forts || 0));
export const armyById = (state, id) => asList(state.armies).find(a => a.id === id) || null;

// ---------- การค้าและพันธมิตร ----------
export const pactOf = (state, seat) => asList(state.pacts).find(pt => asList(pt.members).includes(seat)) || null;
export const allied = (state, a, b) => a !== b && !!asList(state.pacts).find(pt => pt.members.includes(a) && pt.members.includes(b));
const dealById = (list, id) => asList(list).find(x => x.id === id) || null;
const validBundle = obj => {
  if (!obj || typeof obj !== 'object') return false;
  const entries = Object.entries(obj);
  return entries.length > 0 && entries.every(([r, n]) => RESOURCES.includes(r) && Number.isInteger(n) && n >= 1 && n <= DEAL.maxAmount);
};
const refundOffer = (state, offer) => {
  const p = state.players[offer.from];
  if (p) pay(p.res, offer.give, +1);
};

// ทางเดินต้องต่อกันทีละช่อง ไม่เกินระยะ ผ่านช่องหมอกได้ (ถ้าข้างใต้เป็นทะเลสาบจะหยุดตอนเดินจริง)
export function pathOk(state, army, path) {
  const map = withIndex(state.map);
  if (!army || !Array.isArray(path) || path.length < 1 || path.length > ARMY.move) return false;
  let cur = map.tiles[army.tile];
  for (const id of path) {
    const t = map.tiles[id];
    if (!t || distance(t, cur) !== 1 || t.t === 'core') return false;
    if (t.open && !TERRAIN[t.t].pass) return false;
    cur = t;
  }
  return true;
}

// ช่องที่กองนี้สั่งเดินไปได้ พร้อมเส้นทางสั้นสุด (ใช้ในหน้าจอเพื่อไฮไลต์)
export function reachable(state, army) {
  const map = withIndex(state.map);
  const start = map.tiles[army.tile];
  const out = new Map();
  let frontier = [{ t: start, path: [] }];
  for (let step = 0; step < ARMY.move; step++) {
    const next = [];
    for (const { t, path } of frontier) {
      for (const n of neighbors(map, t)) {
        if (n.id === start.id || out.has(n.id) || n.t === 'core' || (n.open && !TERRAIN[n.t].pass)) continue;
        const p = [...path, n.id];
        out.set(n.id, p);
        // หมอกเดินต่อไม่ได้ในก้าวเดียวกัน เพราะยังไม่รู้ว่าข้างใต้คืออะไร
        if (n.open) next.push({ t: n, path: p });
      }
    }
    frontier = next;
  }
  return out;
}

// ตรวจว่าคำสั่งถูกรูปแบบและคำนวณราคา ยังไม่ดูว่ามีของพอหรือ AP พอ
export function quote(state, seat, order) {
  normalize(state);
  if (state.phase !== 'plan') return bad('phase', 'ตอนนี้ไม่ใช่ช่วงวางแผน');
  const p = state.players[seat];
  if (!p) return bad('seat', 'ไม่พบเผ่านี้');
  if (!order || typeof order.type !== 'string') return bad('order', 'คำสั่งไม่รู้จัก');
  const m = modifiers(p);
  const slotOk = s => Number.isInteger(s) && s >= 0 && s < SLOTS;
  switch (order.type) {
    case 'build':
      if (!BUILDING_TYPES.includes(order.building)) return bad('building', 'ไม่มีอาคารนี้');
      if (!slotOk(order.slot)) return bad('slot', 'ช่องไม่ถูกต้อง');
      if (p.slots[order.slot]) return bad('slot', 'ช่องนี้มีอาคารแล้ว');
      return { ok: true, ap: 1, cost: discounted(BUILDINGS[order.building].cost, m.buildDiscount) };
    case 'upgrade': {
      if (!slotOk(order.slot)) return bad('slot', 'ช่องไม่ถูกต้อง');
      const b = p.slots[order.slot];
      if (!b) return bad('slot', 'ช่องนี้ว่าง');
      if (b.level >= MAX_LEVEL) return bad('level', 'อัปเกรดสุดแล้ว');
      return { ok: true, ap: 1, cost: discounted(scaled(BUILDINGS[b.type].cost, b.level), m.buildDiscount) };
    }
    case 'convert': {
      // เปลี่ยนอาคารเดิมเป็นชนิดอื่น: จ่ายค่าสร้างใหม่ ได้ค่าสร้างเดิมคืนครึ่งหนึ่ง ระดับลดลงหนึ่งขั้น
      if (!slotOk(order.slot)) return bad('slot', 'ช่องไม่ถูกต้อง');
      const b = p.slots[order.slot];
      if (!b) return bad('slot', 'ช่องนี้ว่าง');
      if (!BUILDING_TYPES.includes(order.building)) return bad('building', 'ไม่มีอาคารนี้');
      if (order.building === b.type) return bad('building', 'เป็นอาคารนี้อยู่แล้ว');
      return { ok: true, ap: 1, cost: discounted(BUILDINGS[order.building].cost, m.buildDiscount), refund: convertRefund(b.type) };
    }
    case 'research':
      if (!p.deck.length) return bad('deck', 'ค้นพบเทคโนโลยีครบแล้ว');
      return { ok: true, ap: 1, cost: discounted(ACTIONS.research.cost, m.researchDiscount) };
    case 'envoy':
      return { ok: true, ap: 1, cost: discounted(ACTIONS.envoy.cost, m.envoyDiscount) };
    case 'fortify':
      return { ok: true, ap: 1, cost: discounted(ACTIONS.fortify.cost, m.fortifyDiscount) };
    case 'recruit':
      if (!state.map) return bad('map', 'เกมนี้ไม่มีกระดาน');
      if (armiesOf(state, seat).length >= maxArmies(p)) return bad('armies', `มีทหารได้สูงสุด ${maxArmies(p)} กอง สร้างป้อมเพื่อเกณฑ์เพิ่ม`);
      return { ok: true, ap: 1, cost: { ...ACTIONS.recruit.cost } };
    case 'march': {
      const army = armyById(state, order.army);
      if (!army || army.seat !== seat) return bad('army', 'ไม่พบทหารกองนี้');
      if (!pathOk(state, army, order.path)) return bad('path', `เดินได้ไกล ${ARMY.move} ช่อง ผ่านทะเลสาบหรือ World Core ไม่ได้`);
      const planned = asList(p.marches).some(mv => mv.army === army.id);
      return { ok: true, ap: planned ? 0 : 1, cost: {} };
    }
    case 'halt':
      if (!asList(p.marches).some(mv => mv.army === order.army)) return bad('army', 'กองนี้ยังไม่ได้รับคำสั่งเดินทัพ');
      return { ok: true, ap: -1, cost: {} };
    case 'awaken': {
      if (!state.map) return bad('map', 'เกมนี้ไม่มีกระดาน');
      if (asList(state.coreBy).length) return bad('core', 'World Core ถูกปลุกไปแล้ว');
      if (p.awaken) return bad('core', 'สั่งปลุก World Core ไว้แล้ว รู้ผลตอนจบรอบ');
      if ((p.relics || 0) < CORE.relics) return bad('relics', `ต้องมีโบราณวัตถุ ${CORE.relics} ชิ้น`);
      const map = withIndex(state.map);
      if (!armiesOf(state, seat).some(a => map.tiles[a.tile].t === 'sanctum')) return bad('sanctum', 'ต้องมีทหารยืนอยู่บนแท่นศิลา');
      return { ok: true, ap: 1, cost: discounted(ACTIONS.awaken.cost, m.researchDiscount) };
    }
    case 'offer': {
      const to = state.players[order.to];
      if (!to || order.to === seat) return bad('to', 'เลือกเผ่าที่จะค้าขายด้วย');
      if (!validBundle(order.give) || !validBundle(order.want)) return bad('deal', `ใส่จำนวน 1–${DEAL.maxAmount} ทั้งของที่ให้และของที่ขอ`);
      if (asList(state.offers).filter(o => o.from === seat).length >= DEAL.maxOpen) return bad('deal', `ยื่นข้อเสนอค้างไว้ได้ไม่เกิน ${DEAL.maxOpen} ฉบับ`);
      return { ok: true, ap: 0, cost: { ...order.give } };
    }
    case 'accept': {
      const o = dealById(state.offers, order.id);
      if (!o || o.to !== seat) return bad('deal', 'ไม่พบข้อเสนอนี้ อาจถูกยกเลิกไปแล้ว');
      return { ok: true, ap: 0, cost: { ...o.want } };
    }
    case 'decline':
    case 'withdraw': {
      const o = dealById(state.offers, order.id);
      const mine = o && (order.type === 'decline' ? o.to === seat : o.from === seat);
      if (!mine) return bad('deal', 'ไม่พบข้อเสนอนี้');
      return { ok: true, ap: 0, cost: {} };
    }
    case 'invite': {
      const to = state.players[order.to];
      if (!to || order.to === seat) return bad('to', 'เลือกเผ่าที่จะชวน');
      if (pactOf(state, order.to)) return bad('pact', 'เผ่านั้นมีพันธมิตรอยู่แล้ว');
      const mine = pactOf(state, seat);
      if (mine && mine.members.length >= PACT.maxMembers) return bad('pact', `พันธมิตรหนึ่งกลุ่มมีได้ไม่เกิน ${PACT.maxMembers} เผ่า`);
      if (asList(state.invites).some(v => v.from === seat && v.to === order.to)) return bad('pact', 'ชวนเผ่านี้ไว้แล้ว รอคำตอบ');
      return { ok: true, ap: 0, cost: {} };
    }
    case 'join': {
      const v = dealById(state.invites, order.id);
      if (!v || v.to !== seat) return bad('pact', 'ไม่พบคำชวนนี้');
      if (pactOf(state, seat)) return bad('pact', 'คุณมีพันธมิตรอยู่แล้ว ต้องออกจากกลุ่มเดิมก่อน');
      const host = pactOf(state, v.from);
      if (host && host.members.length >= PACT.maxMembers) return bad('pact', 'กลุ่มนี้เต็มแล้ว');
      return { ok: true, ap: 0, cost: {} };
    }
    case 'refuse':
    case 'uninvite': {
      const v = dealById(state.invites, order.id);
      const mine = v && (order.type === 'refuse' ? v.to === seat : v.from === seat);
      if (!mine) return bad('pact', 'ไม่พบคำชวนนี้');
      return { ok: true, ap: 0, cost: {} };
    }
    case 'leave':
      if (!pactOf(state, seat)) return bad('pact', 'คุณยังไม่มีพันธมิตร');
      return { ok: true, ap: 0, cost: {} };
    case 'trade':
      if (!RESOURCES.includes(order.give) || !RESOURCES.includes(order.get) || order.give === order.get) {
        return bad('trade', 'เลือกคู่ทรัพยากรไม่ถูกต้อง');
      }
      if (p.trades >= MARKET.tradesPerRound + m.extraTrades) return bad('trade-limit', 'แลกครบจำนวนต่อรอบแล้ว');
      return { ok: true, ap: 0, cost: { [order.give]: m.tradeRate } };
    case 'focus':
      if (m.focusIncome <= 0) return bad('focus', 'เผ่านี้เลือกทรัพยากรเสริมไม่ได้');
      if (!RESOURCES.includes(order.resource)) return bad('resource', 'ไม่มีทรัพยากรนี้');
      return { ok: true, ap: 0, cost: {} };
    case 'event': {
      const ev = state.event && EVENT_BY_ID[state.event];
      if (!ev) return bad('event', 'รอบนี้ไม่มีการ์ดโลก');
      const choice = Number.isInteger(order.choice) ? ev.choices[order.choice] : null;
      if (!choice) return bad('choice', 'ไม่มีตัวเลือกนี้');
      const refund = p.eventChoice != null ? ev.choices[p.eventChoice].cost || {} : {};
      return { ok: true, ap: 0, cost: choice.cost || {}, refund };
    }
    case 'action': {
      if (!ACTION_BY_ID[order.card]) return bad('card', 'ไม่มีการ์ดใบนี้');
      if (!asList(p.hand).includes(order.card)) return bad('card', 'การ์ดใบนี้ไม่อยู่ในมือ');
      if (p.playedAction) return bad('played', 'เล่นการ์ดปฏิบัติการได้รอบละ 1 ใบ');
      return { ok: true, ap: 0, cost: {} };
    }
    default:
      return bad('order', 'คำสั่งไม่รู้จัก');
  }
}

// ค่าสร้างที่ได้คืนเมื่อเปลี่ยนอาคาร (ครึ่งหนึ่งของราคาตั้ง ปัดลง)
export function convertRefund(type) {
  const out = {};
  for (const [r, n] of Object.entries(BUILDINGS[type].cost)) {
    const back = Math.floor(n * CONVERT.refundShare);
    if (back > 0) out[r] = back;
  }
  return out;
}

export function validate(state, seat, order) {
  const q = quote(state, seat, order);
  if (!q.ok) return q;
  const p = state.players[seat];
  if (state.ready[seat]) return bad('ready', 'กดพร้อมแล้ว ยกเลิกก่อนถึงจะสั่งใหม่ได้');
  if (p.ap < q.ap) return bad('ap', 'แอ็กชันไม่พอ');
  const refund = q.refund || {};
  for (const r of RESOURCES) {
    if (p.res[r] + (refund[r] || 0) < (q.cost[r] || 0)) return bad('cost', 'ทรัพยากรไม่พอ');
  }
  return q;
}

// จ่ายทันทีตอนสั่ง (จองทรัพยากร) จึงใช้ยอดเดียวกันซ้ำไม่ได้
export function applyOrder(state, seat, order) {
  const v = validate(state, seat, order);
  if (!v.ok) throw new RuleError(v.code, v.message);
  const p = state.players[seat];
  if (v.refund) pay(p.res, v.refund, +1);
  pay(p.res, v.cost, -1);
  p.ap -= v.ap;
  switch (order.type) {
    case 'build':
      p.slots[order.slot] = { type: order.building, level: 1 };
      break;
    case 'upgrade':
      p.slots[order.slot].level += 1;
      break;
    case 'convert': {
      const was = p.slots[order.slot];
      p.slots[order.slot] = { type: order.building, level: Math.max(1, was.level - CONVERT.levelDrop) };
      break;
    }
    case 'research':
      p.techs.push(p.deck.shift());
      p.points.technology += SCORE.technology.perTech;
      break;
    case 'envoy':
      p.points.diplomacy += SCORE.diplomacy.perEnvoy;
      break;
    case 'fortify':
      p.points.military += SCORE.military.perFort + modifiers(p).fortifyBonus;
      p.forts += 1;
      break;
    case 'recruit':
      state.armies.push({ id: state.nextArmy++, seat, tile: state.map.capitals[seat] });
      break;
    case 'march':
      p.marches = asList(p.marches).filter(mv => mv.army !== order.army);
      p.marches.push({ army: order.army, path: [...order.path] });
      break;
    case 'halt':
      p.marches = asList(p.marches).filter(mv => mv.army !== order.army);
      break;
    case 'awaken':
      p.awaken = true;
      break;
    case 'offer':
      // ของที่ให้ถูกกันไว้ทันที ถ้าอีกฝ่ายปฏิเสธหรือจบรอบจะคืนให้
      state.offers.push({ id: state.nextDeal++, from: seat, to: order.to, give: { ...order.give }, want: { ...order.want }, round: state.round });
      break;
    case 'accept': {
      const o = dealById(state.offers, order.id);
      const from = state.players[o.from];
      pay(from.res, o.want, +1);
      pay(p.res, o.give, +1);
      state.offers = state.offers.filter(x => x.id !== o.id);
      pushLog(state, { round: state.round, seat: o.from, kind: 'deal', with: seat, give: o.give, want: o.want, public: true });
      pushLog(state, { round: state.round, seat, kind: 'deal-in', with: o.from, give: o.want, want: o.give });
      break;
    }
    case 'decline':
    case 'withdraw': {
      const o = dealById(state.offers, order.id);
      refundOffer(state, o);
      state.offers = state.offers.filter(x => x.id !== o.id);
      break;
    }
    case 'invite':
      state.invites.push({ id: state.nextDeal++, from: seat, to: order.to });
      break;
    case 'join': {
      const v = dealById(state.invites, order.id);
      let pact = pactOf(state, v.from);
      if (!pact) {
        pact = { id: state.nextDeal++, members: [v.from], until: state.round + PACT.rounds - 1 };
        state.pacts.push(pact);
      }
      pact.members.push(seat);
      state.invites = state.invites.filter(x => x.id !== v.id && x.to !== seat);
      pushLog(state, { round: state.round, seat, kind: 'pact', members: [...pact.members], public: true });
      break;
    }
    case 'refuse':
    case 'uninvite':
      state.invites = state.invites.filter(x => x.id !== order.id);
      break;
    case 'leave': {
      // ฉีกสัญญาก่อนครบกำหนด: ติดป้ายผู้ทรยศและเสียคะแนนการทูต
      const pact = pactOf(state, seat);
      pact.members = pact.members.filter(x => x !== seat);
      if (pact.members.length < 2) state.pacts = state.pacts.filter(x => x.id !== pact.id);
      p.traitor = true;
      p.points.diplomacy = Math.max(0, p.points.diplomacy - PACT.betrayPenalty);
      state.invites = state.invites.filter(x => x.from !== seat);
      pushLog(state, { round: state.round, seat, kind: 'betray', from: [...pact.members], public: true });
      break;
    }
    case 'trade':
      p.res[order.get] += 1;
      p.trades += 1;
      break;
    case 'focus':
      p.focus = order.resource;
      break;
    case 'event':
      p.eventChoice = order.choice;
      break;
    case 'action': {
      const e = ACTION_BY_ID[order.card].effect;
      pay(p.res, e.gain || {}, +1);
      if (e.ap) p.ap += e.ap;
      if (e.temp) p.temp = { ...p.temp, ...structuredClone(e.temp) };
      p.hand.splice(p.hand.indexOf(order.card), 1);
      p.discard.push(order.card);
      p.playedAction = order.card;
      break;
    }
  }
  pushLog(state, { round: state.round, seat, kind: 'order', order: cleanOrder(order) });
  return state;
}

export function placeOrder(state, seat, order) {
  const v = validate(state, seat, order);
  if (!v.ok) throw new RuleError(v.code, v.message);
  return applyOrder(structuredClone(state), seat, order);
}

export function setReady(state, seat, value = true) {
  normalize(state);
  if (state.phase !== 'plan') throw new RuleError('phase', 'ตอนนี้ไม่ใช่ช่วงวางแผน');
  if (!state.players[seat]) throw new RuleError('seat', 'ไม่พบเผ่านี้');
  const next = structuredClone(state);
  next.ready[seat] = !!value;
  return next;
}

export function allReady(state) {
  normalize(state);
  return Object.keys(state.players).every(seat => state.ready[seat]);
}

// ผลผลิตต่อรอบ ถ้าให้ state มาด้วยจะรวมผลผลิตจากดินแดนที่ยึดไว้บนกระดาน
export function production(player, state = null) {
  const m = modifiers(player);
  const gained = Object.fromEntries(RESOURCES.map(r => [r, BASE_INCOME[r] || 0]));
  for (const b of player.slots) if (b) gained[BUILDINGS[b.type].produces] += b.level + (m.produce[b.type] || 0);
  for (const [r, n] of Object.entries(m.income)) gained[r] += n;
  if (m.focusIncome > 0) gained[player.focus] += m.focusIncome;
  if (state && state.map) {
    for (const t of asList(state.map.tiles)) {
      if (t.owner !== player.seat || t.t === 'capital') continue;
      for (const [r, n] of Object.entries(TERRAIN[t.t].yields)) gained[r] += n + (m.landBonus[t.t] || 0);
    }
  }
  return gained;
}

// ---------- จบรอบบนกระดาน: เดินทัพ → รบ → ยึด/ปล้น → ค้นซาก → World Core ----------
const d6 = state => 1 + Math.floor(rand(state) * 6);
const goHome = (state, army) => { army.tile = state.map.capitals[army.seat]; };

function groupByTile(armies) {
  const out = new Map();
  for (const a of armies) {
    if (!out.has(a.tile)) out.set(a.tile, []);
    out.get(a.tile).push(a);
  }
  return out;
}

function raid(state, by, target) {
  const thief = state.players[by];
  const victim = state.players[target];
  const loot = {};
  for (let i = 0; i < ARMY.raid; i++) {
    const total = RESOURCES.reduce((sum, r) => sum + victim.res[r], 0);
    if (total <= 0) break;
    let pick = Math.floor(rand(state) * total);
    const r = RESOURCES.find(x => (pick -= victim.res[x]) < 0);
    victim.res[r] -= 1;
    thief.res[r] += 1;
    loot[r] = (loot[r] || 0) + 1;
  }
  return loot;
}

const defenseOf = (state, tile, seat) => {
  const p = state.players[seat];
  if (!p || tile.owner !== seat) return 0;
  return (tile.t === 'capital' ? ARMY.capitalDefense : ARMY.landDefense) + Math.floor((p.forts || 0) / 2);
};

export function resolveMap(state) {
  if (!state.map) return;
  const map = withIndex(state.map);
  const round = state.round;
  const armies = asList(state.armies);
  const byId = Object.fromEntries(armies.map(a => [a.id, a]));
  const log = e => pushLog(state, { round, ...e });

  // 1) ทุกเผ่าเดินพร้อมกันทีละก้าว เดินเข้าหมอกคือพลิกช่องเปิดให้ทุกคนเห็น
  const plans = [];
  for (const p of Object.values(state.players)) {
    for (const mv of asList(p.marches)) {
      const a = byId[mv.army];
      if (a && a.seat === p.seat) plans.push({ a, path: asList(mv.path), stop: false });
    }
  }
  for (let step = 0; step < ARMY.move; step++) {
    for (const pl of plans) {
      if (pl.stop || step >= pl.path.length) continue;
      const t = map.tiles[pl.path[step]];
      const cur = map.tiles[pl.a.tile];
      if (!t || distance(t, cur) !== 1) { pl.stop = true; continue; }
      if (!t.open) {
        t.open = true;
        log({ seat: pl.a.seat, kind: 'explore', tile: t.id, terrain: t.t });
      }
      if (!TERRAIN[t.t].pass) {
        pl.stop = true;
        log({ seat: pl.a.seat, kind: 'blocked', tile: t.id });
        continue;
      }
      pl.a.tile = t.id;
    }
  }
  // ทหารมองเห็นช่องรอบตัว
  for (const a of armies) for (const n of neighbors(map, map.tiles[a.tile])) n.open = true;

  // พันธมิตรอยู่ฝั่งเดียวกัน ไม่รบกันเอง
  const sideOf = seat => {
    const pt = pactOf(state, seat);
    return pt ? 'pact' + pt.id : seat;
  };
  // เผ่าที่มีทหารมากสุดในกลุ่ม (ใช้ตัดสินว่าใครได้ช่องหรือของที่ปล้นมา)
  const leadOf = list => {
    const n = {};
    for (const a of list) n[a.seat] = (n[a.seat] || 0) + 1;
    return Object.keys(n).sort((x, y) => n[y] - n[x] || (x < y ? -1 : 1))[0];
  };

  // 2) ทหารต่างฝ่ายอยู่ช่องเดียวกัน: รบ (จำนวนกอง + ป้องกันในดินแดนตัวเอง + ลูกเต๋า)
  for (const [tileId, list] of groupByTile(armies)) {
    const sides = [...new Set(list.map(a => sideOf(a.seat)))];
    if (sides.length < 2) continue;
    const tile = map.tiles[tileId];
    const power = sides.map(side => {
      const mine = list.filter(a => sideOf(a.seat) === side);
      const seats = [...new Set(mine.map(a => a.seat))];
      const def = Math.max(...seats.map(seat => defenseOf(state, tile, seat)));
      const roll = d6(state);
      return { side, seats, count: mine.length, def, roll, total: mine.length + def + roll };
    }).sort((x, y) => y.total - x.total || y.def - x.def || y.count - x.count);
    const tie = power[1] && power[1].total === power[0].total && power[1].def === power[0].def && power[1].count === power[0].count;
    const winner = tie ? null : power[0].side;
    for (const pw of power) {
      for (const seat of pw.seats) {
        log({ seat, kind: 'battle', tile: tileId, won: pw.side === winner, foes: power.filter(o => o.side !== pw.side).flatMap(o => o.seats), total: pw.total, public: true });
      }
    }
    for (const a of list) if (sideOf(a.seat) !== winner) goHome(state, a);
    // ชนะที่เมืองหลวงของฝ่ายอื่น = ปล้นแล้วถอยกลับ
    if (winner && tile.t === 'capital' && sideOf(tile.owner) !== winner) {
      const raider = leadOf(list.filter(a => sideOf(a.seat) === winner));
      const loot = raid(state, raider, tile.owner);
      log({ seat: raider, kind: 'raid', target: tile.owner, loot, public: true });
      log({ seat: tile.owner, kind: 'raided', by: raider, loot });
      for (const a of list) if (sideOf(a.seat) === winner) goHome(state, a);
    }
  }

  // 3) ช่องที่มีฝ่ายเดียว: ยึดช่องว่าง บุกดินแดนที่ไม่มีคนเฝ้า หรือปล้นเมืองหลวงที่ว่าง
  //    ดินแดนของพันธมิตรเดินผ่านได้โดยไม่ยึด
  for (const [tileId, list] of groupByTile(armies)) {
    const side = sideOf(list[0].seat);
    if (list.some(a => sideOf(a.seat) !== side)) continue;
    const seat = leadOf(list);
    const tile = map.tiles[tileId];
    if (tile.owner === seat || (tile.owner && sideOf(tile.owner) === side)) continue;
    if (tile.owner) {
      const owner = tile.owner;
      const atk = list.length + d6(state);
      const def = defenseOf(state, tile, owner) + d6(state);
      if (tile.t === 'capital') {
        if (atk > def) {
          const loot = raid(state, seat, owner);
          log({ seat, kind: 'raid', target: owner, loot, public: true });
          log({ seat: owner, kind: 'raided', by: seat, loot });
        } else {
          log({ seat, kind: 'repelled', tile: tileId, target: owner });
          log({ seat: owner, kind: 'defended', tile: tileId, by: seat });
        }
        for (const a of list) goHome(state, a);
      } else if (atk > def) {
        tile.owner = seat;
        log({ seat, kind: 'capture', tile: tileId, from: owner, public: true });
        log({ seat: owner, kind: 'lost', tile: tileId, by: seat });
      } else {
        for (const a of list) goHome(state, a);
        log({ seat, kind: 'repelled', tile: tileId, target: owner });
        log({ seat: owner, kind: 'defended', tile: tileId, by: seat });
      }
    } else if (tile.t !== 'capital' && TERRAIN[tile.t].pass) {
      tile.owner = seat;
      log({ seat, kind: 'claim', tile: tileId, terrain: tile.t });
    }
  }

  // 4) ค้นซากโบราณที่ยังมีของ
  for (const [tileId, list] of groupByTile(armies)) {
    const tile = map.tiles[tileId];
    const seat = list[0].seat;
    if (tile.t !== 'ruins' || !tile.loot || list.some(a => a.seat !== seat)) continue;
    const p = state.players[seat];
    const roll = rand(state);
    const chance = expeditionChance(p);
    if (roll < chance) {
      tile.loot = false;
      p.relics += 1;
      p.points.quests += SCORE.quests.perRelic;
      log({ seat, kind: 'relic', tile: tileId, public: true });
    } else if (roll < chance + EXPEDITION.findChance) {
      const r = EXPEDITION.finds[Math.floor(rand(state) * EXPEDITION.finds.length)];
      p.res[r] += EXPEDITION.findAmount;
      log({ seat, kind: 'find', tile: tileId, resource: r });
    } else {
      log({ seat, kind: 'empty', tile: tileId });
    }
  }

  // 5) World Core: เผ่าที่สั่งปลุกและยังมีทหารบนแท่นศิลาหลังการรบ
  const wakers = [];
  for (const p of Object.values(state.players)) {
    if (!p.awaken) continue;
    const ok = (p.relics || 0) >= CORE.relics && armies.some(a => a.seat === p.seat && map.tiles[a.tile].t === 'sanctum');
    if (ok && !asList(state.coreBy).length) wakers.push(p);
    else log({ seat: p.seat, kind: 'core-fail' });
  }
  if (wakers.length) {
    state.coreBy = wakers.map(p => p.seat);
    for (const p of wakers) {
      p.points.worldCore = SCORE.worldCore.cap;
      log({ seat: p.seat, kind: 'core', public: true });
    }
  }

  for (const p of Object.values(state.players)) {
    p.lands = map.tiles.filter(t => t.owner === p.seat && t.t !== 'capital').length;
    p.marches = [];
    p.awaken = false;
  }
}

// จบรอบ: ผลการ์ดโลก → ผลการสำรวจ → ผลผลิต → รีเซ็ต แล้วเปิดการ์ดโลกใบใหม่
export function advanceRound(state) {
  normalize(state);
  if (state.phase !== 'plan') throw new RuleError('phase', 'ประมวลผลได้เฉพาะช่วงวางแผน');
  const ev = state.event && EVENT_BY_ID[state.event];
  for (const p of Object.values(state.players)) {
    const m = modifiers(p);
    if (ev) {
      const idx = p.eventChoice != null ? p.eventChoice : ev.choices.length - 1;
      const c = ev.choices[idx];
      pay(p.res, c.gain || {}, +1);
      if (m.eventShield <= 0) for (const [r, n] of Object.entries(c.loss || {})) p.res[r] = Math.max(0, p.res[r] - n);
      for (const [cat, n] of Object.entries(c.points || {})) p.points[cat] += n;
      if (c.relic) p.relics += c.relic;
      pushLog(state, { round: state.round, seat: p.seat, kind: 'event', event: ev.id, choice: idx });
    }
  }
  resolveMap(state);
  // ข้อเสนอค้าขายที่ไม่มีใครตอบหมดอายุ คืนของให้คนยื่น คำชวนก็หมดอายุด้วย
  for (const o of asList(state.offers)) refundOffer(state, o);
  state.offers = [];
  state.invites = [];
  // พันธมิตรได้อิทธิพลและคะแนนการทูตทุกรอบ ครบกำหนดแล้วแยกกันโดยไม่เสียอะไร
  for (const pact of asList(state.pacts)) {
    for (const seat of pact.members) {
      const p = state.players[seat];
      pay(p.res, PACT.income, +1);
      p.points.diplomacy += PACT.diplomacy;
    }
    if (state.round >= pact.until) {
      for (const seat of pact.members) pushLog(state, { round: state.round, seat, kind: 'pact-end', members: [...pact.members] });
    }
  }
  state.pacts = asList(state.pacts).filter(pt => state.round < pt.until);
  for (const p of Object.values(state.players)) {
    const gained = production(p, state);
    for (const r of RESOURCES) p.res[r] += gained[r];
    p.lastGain = gained;
    p.ap = AP_PER_ROUND;
    p.trades = 0;
    p.expeditions = 0;
    p.eventChoice = null;
    p.temp = {};
    p.lastAction = p.playedAction;
    p.playedAction = null;
    p.lastStory = null;
  }
  // พงศาวดาร: คะแนนตอนจบรอบ (คะแนนรวมเปิดเผยตอนจบเกม) และเหตุการณ์สาธารณะของรอบนี้
  const tot = {};
  const pub = {};
  for (const [k, p] of Object.entries(state.players)) {
    const sc = score(p);
    tot[k] = sc.total;
    pub[k] = sc.total - sc.categories.economy;
  }
  state.chronicle.push({ r: state.round, ev: ev ? ev.id : null, tot, pub, ...summarizeRound(state.log, state.round) });
  state.ready = {};
  state.lastEvent = ev ? ev.id : null;
  state.round += 1;
  if (state.round > state.maxRounds) {
    state.phase = 'end';
    state.event = null;
  } else {
    for (const p of Object.values(state.players)) refillHand(state, p);
    applyStory(state);
    state.event = drawEvent(state);
  }
  return state;
}

export function resolveRound(state) {
  return advanceRound(structuredClone(normalize(state)));
}

export function score(player) {
  const slots = asList(player.slots);
  const points = player.points || {};
  const levels = slots.reduce((sum, b) => sum + (b ? b.level : 0), 0);
  const raw = {
    city: levels * SCORE.city.perLevel,
    economy: Math.floor(((player.res && player.res.gold) || 0) / SCORE.economy.goldPerPoint),
    technology: points.technology || 0,
    military: points.military || 0,
    diplomacy: points.diplomacy || 0,
    quests: points.quests || 0,
    territory: (player.lands || 0) * SCORE.territory.perTile,
    worldCore: points.worldCore || 0,
  };
  const categories = {};
  let total = 0;
  for (const [cat, n] of Object.entries(raw)) {
    categories[cat] = Math.min(SCORE[cat].cap, n);
    total += categories[cat];
  }
  return { categories, total, raw };
}

// อันดับ: คะแนนรวม → ทองที่เหลือ → ทรัพยากรรวม
export function standings(state) {
  normalize(state);
  return Object.values(state.players)
    .map(p => ({
      seat: p.seat,
      tribe: p.tribe,
      ...score(p),
      gold: p.res.gold,
      wealth: RESOURCES.reduce((sum, r) => sum + p.res[r], 0),
    }))
    .sort((a, b) => b.total - a.total || b.gold - a.gold || b.wealth - a.wealth);
}
