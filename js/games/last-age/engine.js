// THE LAST AGE: กติกาล้วน ไม่แตะ Firebase หรือ DOM
// ฟังก์ชันที่ชื่อ placeOrder / resolveRound / setReady คืนสถานะใหม่โดยไม่แก้ของเดิม
// applyOrder / advanceRound แก้สถานะในที่ เหมาะกับธุรกรรม Firebase และการจำลอง
import {
  ROUNDS, PLAYERS, MIN_PLAYERS, AP_PER_ROUND, SLOTS, MAX_LEVEL, LOG_LIMIT, RESOURCES, START_RESOURCES, BASE_INCOME,
  TRIBES, BUILDINGS, BUILDING_TYPES, MARKET, ACTIONS, EXPEDITION, SCORE,
} from './rules.js';
import { TECH_CARDS, TECH_BY_ID, WORLD_EVENTS, EVENT_BY_ID, CHAPTERS, ACTION_CARDS, ACTION_BY_ID } from './cards.js';

export const HAND_SIZE = 3;

export const TRIBE_BY_ID = Object.fromEntries(TRIBES.map(t => [t.id, t]));

const POINT_KEYS = ['technology', 'military', 'diplomacy', 'quests', 'worldCore'];
const MAP_MODS = ['income', 'produce', 'buildDiscount', 'researchDiscount', 'envoyDiscount', 'fortifyDiscount', 'expeditionDiscount'];
const NUM_MODS = ['expeditionBonus', 'fortifyBonus', 'extraTrades', 'focusIncome', 'eventShield'];
const ORDER_FIELDS = ['type', 'building', 'slot', 'give', 'get', 'resource', 'choice', 'card'];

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
  }
  if (!Array.isArray(state.eventDeck)) state.eventDeck = asList(state.eventDeck);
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
    };
    refillHand(state, state.players[p.seat]);
  });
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
    case 'research':
      if (!p.deck.length) return bad('deck', 'ค้นพบเทคโนโลยีครบแล้ว');
      return { ok: true, ap: 1, cost: discounted(ACTIONS.research.cost, m.researchDiscount) };
    case 'envoy':
      return { ok: true, ap: 1, cost: discounted(ACTIONS.envoy.cost, m.envoyDiscount) };
    case 'fortify':
      return { ok: true, ap: 1, cost: discounted(ACTIONS.fortify.cost, m.fortifyDiscount) };
    case 'expedition':
      return { ok: true, ap: 1, cost: discounted(ACTIONS.expedition.cost, m.expeditionDiscount) };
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

export function validate(state, seat, order) {
  const q = quote(state, seat, order);
  if (!q.ok) return q;
  const p = state.players[seat];
  if (state.ready[seat]) return bad('ready', 'กดพร้อมแล้ว ยกเลิกก่อนถึงจะสั่งใหม่ได้');
  if (p.ap < q.ap) return bad('ap', 'AP ไม่พอ');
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
    case 'research':
      p.techs.push(p.deck.shift());
      p.points.technology += SCORE.technology.perTech;
      break;
    case 'envoy':
      p.points.diplomacy += SCORE.diplomacy.perEnvoy;
      break;
    case 'fortify':
      p.points.military += SCORE.military.perFort + modifiers(p).fortifyBonus;
      break;
    case 'expedition':
      p.expeditions += 1;
      break;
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

export function production(player) {
  const m = modifiers(player);
  const gained = Object.fromEntries(RESOURCES.map(r => [r, BASE_INCOME[r] || 0]));
  for (const b of player.slots) if (b) gained[BUILDINGS[b.type].produces] += b.level + (m.produce[b.type] || 0);
  for (const [r, n] of Object.entries(m.income)) gained[r] += n;
  if (m.focusIncome > 0) gained[player.focus] += m.focusIncome;
  return gained;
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
      pushLog(state, { round: state.round, seat: p.seat, kind: 'event', event: ev.id, choice: idx });
    }
    const chance = Math.min(EXPEDITION.maxChance, EXPEDITION.chance + m.expeditionBonus);
    for (let i = 0; i < p.expeditions; i++) {
      const roll = rand(state);
      if (roll < chance) {
        p.points.quests += SCORE.quests.perRelic;
        p.relics += 1;
        pushLog(state, { round: state.round, seat: p.seat, kind: 'relic' });
      } else if (roll < chance + EXPEDITION.findChance) {
        const r = EXPEDITION.finds[Math.floor(rand(state) * EXPEDITION.finds.length)];
        p.res[r] += EXPEDITION.findAmount;
        pushLog(state, { round: state.round, seat: p.seat, kind: 'find', resource: r });
      } else {
        pushLog(state, { round: state.round, seat: p.seat, kind: 'empty' });
      }
    }
    const gained = production(p);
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
