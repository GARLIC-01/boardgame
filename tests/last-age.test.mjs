import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/games/last-age/engine.js';
import {
  START_RESOURCES, BASE_INCOME, TRIBES, PLAYERS, ROUNDS, AP_PER_ROUND, SLOTS, RESOURCES, BUILDINGS,
  ACTIONS, MARKET, SCORE, describePerks,
} from '../js/games/last-age/rules.js';
import { TECH_CARDS, WORLD_EVENTS, EVENT_BY_ID } from '../js/games/last-age/cards.js';

// ลำดับที่นั่งตามลำดับเผ่า: s0 Sylvan, s1 Dwarven, s2 Human, s3 Nocturne, s4 Draconian, s5 Aquarian, s6 Celestian
const seats = () => TRIBES.map((t, i) => ({ seat: `s${i}`, name: t.name }));
const game = (seed = 7) => E.createGame(seats(), { seed });
const fill = (g, seat, n = 99, ap = 99) => {
  const p = g.players[seat];
  for (const r of RESOURCES) p.res[r] = n;
  p.ap = ap;
  return g;
};

test('สร้างเกม 7 เผ่าไม่ซ้ำ เริ่มด้วยฟาร์ม 1 หลัง สำรับเทคครบ และเปิดการ์ดโลกแล้ว', () => {
  const g = game();
  assert.equal(new Set(Object.values(g.players).map(p => p.tribe)).size, PLAYERS);
  for (const p of Object.values(g.players)) {
    assert.deepEqual(p.slots, [{ type: 'farm', level: 1 }, false, false, false]);
    assert.equal(p.ap, AP_PER_ROUND);
    assert.deepEqual([...p.deck].sort(), TECH_CARDS.map(c => c.id).sort());
  }
  assert.ok(WORLD_EVENTS.some(e => e.id === g.event));
});

test('เล่นได้ 2–7 เผ่า ไม่ยอมถ้าน้อยหรือมากกว่านั้น หรือเลือกเผ่าซ้ำ', () => {
  assert.equal(Object.keys(E.createGame(seats().slice(0, 2)).players).length, 2);
  assert.throws(() => E.createGame(seats().slice(0, 1)), { code: 'players' });
  assert.throws(() => E.createGame([...seats(), { seat: 's7', name: 'x' }]), { code: 'players' });
  assert.throws(() => E.createGame(seats().map(p => ({ ...p, tribe: 'human' }))), { code: 'tribe' });
});

test('seed เดียวกันได้สำรับและการ์ดโลกเหมือนกัน seed ต่างกันได้ต่างกัน', () => {
  assert.deepEqual(game(42), game(42));
  assert.notDeepEqual(game(42).players.s0.deck, game(43).players.s0.deck);
});

test('สร้างอาคารหักทรัพยากรตามราคาและใช้ 1 AP', () => {
  let g = game();
  const start = { ...g.players.s2.res };
  g = E.placeOrder(g, 's2', { type: 'build', building: 'lumber', slot: 1 });
  const p = g.players.s2;
  assert.deepEqual(p.slots[1], { type: 'lumber', level: 1 });
  assert.equal(p.res.gold, start.gold - BUILDINGS.lumber.cost.gold);
  assert.equal(p.res.food, start.food - BUILDINGS.lumber.cost.food);
  assert.equal(p.ap, AP_PER_ROUND - 1);
});

test('ส่วนลดสร้างอาคารของเผ่าถูกหักจากราคา', () => {
  const g = game();
  const disc = E.modifiers(g.players.s1).buildDiscount;
  const base = BUILDINGS.farm.cost;
  const expected = {};
  for (const [r, n] of Object.entries(base)) if (n - (disc[r] || 0) > 0) expected[r] = n - (disc[r] || 0);
  assert.deepEqual(E.quote(g, 's1', { type: 'build', building: 'farm', slot: 1 }).cost, expected);
  assert.deepEqual(E.quote(g, 's2', { type: 'build', building: 'farm', slot: 1 }).cost, base);
});

test('คำสั่งผิดตอบรหัสข้อผิดพลาดโดยไม่โยน error และไม่แก้สถานะเดิม', () => {
  const g = game();
  const before = structuredClone(g);
  assert.equal(E.validate(g, 's2', { type: 'build', building: 'mine', slot: 0 }).code, 'slot');
  assert.equal(E.validate(g, 's2', { type: 'build', building: 'castle', slot: 1 }).code, 'building');
  assert.equal(E.validate(g, 's2', { type: 'build', building: 'academy', slot: 1 }).code, 'cost');
  assert.equal(E.validate(g, 's2', { type: 'dance' }).code, 'order');
  assert.equal(E.validate(g, 'nobody', { type: 'envoy' }).code, 'seat');
  assert.throws(() => E.placeOrder(g, 's2', { type: 'build', building: 'academy', slot: 1 }), E.RuleError);
  assert.deepEqual(g, before);
});

test('AP หมดแล้วสั่งงานไม่ได้ แต่แลกตลาดได้เพราะไม่ใช้ AP', () => {
  const g = fill(game(), 's2', 99, 0);
  assert.equal(E.validate(g, 's2', { type: 'upgrade', slot: 0 }).code, 'ap');
  assert.equal(E.validate(g, 's2', { type: 'trade', give: 'wood', get: 'gold' }).ok, true);
});

test('อัปเกรดราคาเพิ่มตามระดับ และหยุดที่ระดับ 3', () => {
  let g = fill(game(), 's2');
  assert.deepEqual(E.quote(g, 's2', { type: 'upgrade', slot: 0 }).cost, BUILDINGS.farm.cost);
  g = E.placeOrder(g, 's2', { type: 'upgrade', slot: 0 });
  assert.deepEqual(E.quote(g, 's2', { type: 'upgrade', slot: 0 }).cost, { wood: 6, gold: 4 });
  g = E.placeOrder(g, 's2', { type: 'upgrade', slot: 0 });
  assert.equal(g.players.s2.slots[0].level, 3);
  assert.equal(E.validate(g, 's2', { type: 'upgrade', slot: 0 }).code, 'level');
});

test('วิจัยจ่ายความรู้ ได้การ์ดใบบนสุดของสำรับ และได้คะแนนเทคโนโลยี', () => {
  let g = fill(game(), 's2');
  const top = g.players.s2.deck[0];
  g = E.placeOrder(g, 's2', { type: 'research' });
  const p = g.players.s2;
  assert.deepEqual(p.techs, [top]);
  assert.equal(p.res.knowledge, 99 - ACTIONS.research.cost.knowledge);
  assert.equal(p.points.technology, SCORE.technology.perTech);
  assert.equal(p.deck.length, TECH_CARDS.length - 1);
});

test('ส่วนลดวิจัยของเผ่าใช้ได้ และวิจัยครบสำรับแล้วทำต่อไม่ได้', () => {
  let g = fill(game(), 's6');
  const disc = E.modifiers(g.players.s6).researchDiscount.knowledge || 0;
  assert.deepEqual(E.quote(g, 's6', { type: 'research' }).cost, { knowledge: ACTIONS.research.cost.knowledge - disc });
  for (let i = 0; i < TECH_CARDS.length; i++) g = E.placeOrder(g, 's6', { type: 'research' });
  assert.equal(E.validate(g, 's6', { type: 'research' }).code, 'deck');
});

test('ส่งทูตและสร้างป้อมได้คะแนนหมวด โบนัสป้อมของเผ่าถูกนับ', () => {
  let g = fill(fill(game(), 's2'), 's4');
  g = E.placeOrder(g, 's2', { type: 'envoy' });
  g = E.placeOrder(g, 's2', { type: 'fortify' });
  g = E.placeOrder(g, 's4', { type: 'fortify' });
  assert.equal(g.players.s2.points.diplomacy, SCORE.diplomacy.perEnvoy);
  assert.equal(g.players.s2.points.military, SCORE.military.perFort);
  assert.equal(g.players.s4.points.military, SCORE.military.perFort + E.modifiers(g.players.s4).fortifyBonus);
});

test('ตลาดแลกตามอัตราของเผ่า จำกัดจำนวนครั้งต่อรอบ และแลกของชนิดเดียวกันไม่ได้', () => {
  let g = fill(fill(game(), 's2'), 's5');
  g = E.placeOrder(g, 's2', { type: 'trade', give: 'wood', get: 'gold' });
  assert.equal(g.players.s2.res.wood, 99 - MARKET.rate);
  assert.equal(g.players.s2.res.gold, 100);
  for (let i = 1; i < MARKET.tradesPerRound; i++) g = E.placeOrder(g, 's2', { type: 'trade', give: 'wood', get: 'gold' });
  assert.equal(E.validate(g, 's2', { type: 'trade', give: 'wood', get: 'gold' }).code, 'trade-limit');

  const aq = E.modifiers(g.players.s5);
  const limit = MARKET.tradesPerRound + aq.extraTrades;
  for (let i = 0; i < limit; i++) g = E.placeOrder(g, 's5', { type: 'trade', give: 'food', get: 'gold' });
  assert.equal(g.players.s5.res.food, 99 - aq.tradeRate * limit);
  assert.equal(E.validate(g, 's5', { type: 'trade', give: 'food', get: 'food' }).code, 'trade');
});

test('เผ่าที่มีทรัพยากรเสริมเลือกชนิดเองได้ เผ่าอื่นเลือกไม่ได้', () => {
  let g = game();
  g.event = null;
  g = E.placeOrder(g, 's2', { type: 'focus', resource: 'materials' });
  assert.equal(E.validate(g, 's0', { type: 'focus', resource: 'gold' }).code, 'focus');
  const before = g.players.s2.res.materials;
  const baseOnly = E.production({ ...g.players.s2, focus: 'gold' }).materials;
  g = E.resolveRound(g);
  assert.equal(g.players.s2.res.materials - before, baseOnly + E.modifiers(g.players.s2).focusIncome);
});

test('การ์ดโลก: จ่ายตอนเลือก เปลี่ยนใจได้ของคืน และได้ผลตอนจบรอบ', () => {
  let g = game();
  g.event = 'golden_caravan';
  const ev = EVENT_BY_ID.golden_caravan;
  g = E.placeOrder(g, 's2', { type: 'event', choice: 0 });
  assert.equal(g.players.s2.res.food, START_RESOURCES.food - ev.choices[0].cost.food);
  g = E.placeOrder(g, 's2', { type: 'event', choice: 1 });
  assert.equal(g.players.s2.res.food, START_RESOURCES.food);
  assert.equal(E.validate(g, 's2', { type: 'event', choice: 5 }).code, 'choice');
  const food = g.players.s2.res.food;
  g = E.resolveRound(g);
  assert.equal(g.players.s2.res.food, food + ev.choices[1].gain.food + E.production(g.players.s2).food);
});

test('การ์ดโลก: ไม่เลือกจะได้ตัวเลือกสุดท้าย และความเสียหายไม่ทำให้ติดลบ', () => {
  let g = game();
  g.event = 'the_blight';
  g.players.s2.res.food = 1;
  g = E.resolveRound(g);
  assert.equal(g.players.s2.res.food, E.production(g.players.s2).food);
});

test('การ์ดโลกทุกใบ ตัวเลือกสุดท้ายต้องไม่มีค่าใช้จ่าย เพราะเป็นค่าเริ่มต้น', () => {
  for (const ev of WORLD_EVENTS) assert.ok(!ev.choices.at(-1).cost, ev.id);
});

test('จบรอบได้ผลผลิตจากอาคาร รายได้เผ่า และผลการ์ดเทค แล้วรีเซ็ต AP กับการแลก', () => {
  let g = fill(game(), 's0', 10, 3);
  g.event = null;
  g.players.s0.techs = ['crop_rotation'];
  g = E.placeOrder(g, 's0', { type: 'trade', give: 'wood', get: 'gold' });
  const before = structuredClone(g.players.s0);
  const expected = E.production(before);
  const mods = E.modifiers(before);
  assert.equal(expected.food, (BASE_INCOME.food || 0) + 1 + (mods.produce.farm || 0) + (mods.income.food || 0));
  assert.ok(mods.produce.farm >= 1); // การ์ด crop_rotation
  g = E.resolveRound(g);
  const story = g.players.s0.lastStory.res;
  for (const r of RESOURCES) assert.equal(g.players.s0.res[r], before.res[r] + expected[r] + (story[r] || 0), r);
  assert.equal(g.players.s0.ap, AP_PER_ROUND);
  assert.equal(g.players.s0.trades, 0);
  assert.equal(g.round, 2);
});

test('ครบ 12 รอบแล้วเกมจบ สั่งต่อและประมวลผลต่อไม่ได้', () => {
  let g = game();
  for (let i = 0; i < ROUNDS; i++) g = E.resolveRound(g);
  assert.equal(g.phase, 'end');
  assert.equal(g.event, null);
  assert.throws(() => E.resolveRound(g), { code: 'phase' });
  assert.equal(E.validate(g, 's0', { type: 'envoy' }).code, 'phase');
});

test('กดพร้อมแล้วสั่งต่อไม่ได้ และพร้อมครบเมื่อทุกเผ่ากด', () => {
  let g = game();
  g = E.setReady(g, 's0');
  assert.equal(E.validate(g, 's0', { type: 'trade', give: 'wood', get: 'gold' }).code, 'ready');
  assert.equal(E.allReady(g), false);
  for (const seat of Object.keys(g.players)) g = E.setReady(g, seat);
  assert.equal(E.allReady(g), true);
  g = E.resolveRound(g);
  assert.deepEqual(g.ready, {});
});

test('คะแนนแต่ละหมวดไม่เกินเพดาน และอันดับใช้ทองตัดสินเมื่อคะแนนเท่ากัน', () => {
  const g = game();
  const p = g.players.s0;
  p.slots = p.slots.map(() => ({ type: 'farm', level: 3 }));
  p.points.technology = 40;
  p.res.gold = 300;
  const s = E.score(p);
  assert.equal(s.categories.city, SCORE.city.cap);
  assert.equal(s.categories.technology, SCORE.technology.cap);
  assert.equal(s.categories.economy, SCORE.economy.cap);
  assert.equal(s.total, Object.values(s.categories).reduce((a, b) => a + b, 0));

  g.players.s1.res.gold = 7;
  g.players.s2.res.gold = 6;
  const order = E.standings(g).map(r => r.seat);
  assert.equal(order[0], 's0');
  assert.equal(E.score(g.players.s1).total, E.score(g.players.s2).total);
  assert.ok(order.indexOf('s1') < order.indexOf('s2'));
});

test('เล่นซ้ำด้วย seed และคำสั่งเดียวกันได้ผลเหมือนกันทุกตัว', () => {
  const run = () => {
    let g = game(99);
    for (let r = 0; r < 4; r++) {
      for (const seat of Object.keys(g.players)) {
        for (const o of [{ type: 'recruit' }, { type: 'event', choice: 0 }]) {
          if (E.validate(g, seat, o).ok) g = E.placeOrder(g, seat, o);
        }
      }
      g = E.resolveRound(g);
    }
    return g;
  };
  assert.deepEqual(run(), run());
});

test('รับสถานะแบบที่ Firebase ลบอาร์เรย์และอ็อบเจ็กต์ว่างทิ้งได้', () => {
  const g = JSON.parse(JSON.stringify(game()));
  delete g.ready;
  delete g.log;
  for (const p of Object.values(g.players)) {
    delete p.techs;
    delete p.eventChoice;
    p.slots = { 0: p.slots[0] };
  }
  const next = E.placeOrder(g, 's2', { type: 'build', building: 'farm', slot: 2 });
  assert.equal(next.players.s2.slots.length, SLOTS);
  assert.deepEqual(next.players.s2.slots[2], { type: 'farm', level: 1 });
  assert.ok(Array.isArray(next.players.s2.techs));
  assert.equal(E.resolveRound(next).round, 2);
});

test('บันทึกคำสั่งเก็บเฉพาะฟิลด์ที่รู้จัก ไม่มีค่า undefined ที่ Firebase รับไม่ได้', () => {
  let g = game();
  g = E.placeOrder(g, 's2', { type: 'trade', give: 'wood', get: 'gold', note: 'x', slot: undefined });
  const entry = g.log.at(-1).order;
  assert.deepEqual(entry, { type: 'trade', give: 'wood', get: 'gold' });
});

test('ทุกเผ่าและการ์ดเทคมีคำอธิบายภาษาไทยที่สร้างจากตัวเลขจริง', () => {
  for (const t of TRIBES) assert.ok(describePerks(t.perks).length > 0, t.id);
  for (const c of TECH_CARDS) assert.ok(describePerks(c.effect).length > 0, c.id);
});

test('ทรัพยากรเริ่มต้นพิเศษและเกราะกันความเสียหายจากการ์ดโลกทำงาน', () => {
  const backup = structuredClone(TRIBES.map(t => t.perks));
  try {
    TRIBES[2].perks = { start: { gold: 3 }, eventShield: 1 };
    let g = game();
    assert.equal(g.players.s2.res.gold, START_RESOURCES.gold + 3);
    g.event = 'the_blight';
    g.players.s2.res.food = 1;
    g.players.s0.res.food = 1;
    g = E.resolveRound(g);
    assert.equal(g.players.s2.res.food, 1 + E.production(g.players.s2).food);
    assert.equal(g.players.s0.res.food, E.production(g.players.s0).food);
    assert.match(describePerks(TRIBES[2].perks), /ไม่เสียทรัพยากร/);
  } finally {
    TRIBES.forEach((t, i) => { t.perks = backup[i]; });
  }
});

// ---------- การ์ดชุดใหม่: การ์ดโลก 18 ใบ การ์ดเนื้อเรื่อง และการ์ดปฏิบัติการ ----------
import { CHAPTERS, ACTION_CARDS, ACTION_BY_ID, describeStory } from '../js/games/last-age/cards.js';

test('การ์ดโลกมี 18 ใบ ไม่ซ้ำ ทุกใบมีชื่อไทย และตัวเลือกสุดท้ายไม่ต้องจ่าย', () => {
  assert.equal(WORLD_EVENTS.length, 18);
  assert.equal(new Set(WORLD_EVENTS.map(e => e.id)).size, 18);
  for (const e of WORLD_EVENTS) {
    assert.ok(e.th && e.text, e.id);
    assert.ok(!e.choices.at(-1).cost, e.id);
    for (const c of e.choices) for (const k of Object.keys(c.points || {})) assert.ok(SCORE[k], `${e.id} ${k}`);
  }
});

test('12 รอบเปิดการ์ดโลกไม่ซ้ำกันเลย', () => {
  let g = game(5);
  const seen = [g.event];
  for (let i = 1; i < ROUNDS; i++) {
    g = E.resolveRound(g);
    seen.push(g.event);
  }
  assert.equal(new Set(seen).size, ROUNDS);
});

test('การ์ดเนื้อเรื่องครบ 12 รอบ ทุกใบมีผลและคำอธิบาย', () => {
  assert.equal(CHAPTERS.length, ROUNDS);
  for (const c of CHAPTERS) {
    assert.ok(c.effect && c.scene, c.title);
    assert.ok(describeStory(c.effect).length > 5, c.title);
  }
});

test('รอบแรกทุกเผ่าได้ผลการ์ดเนื้อเรื่องตั้งแต่เริ่ม', () => {
  const g = game();
  for (const p of Object.values(g.players)) {
    assert.deepEqual(p.lastStory.res, CHAPTERS[0].effect.gain);
    assert.ok(g.log.some(l => l.kind === 'story' && l.seat === p.seat));
  }
});

test('ผลเนื้อเรื่องแบบมีเงื่อนไข: ตามจำนวนอาคาร โบราณวัตถุ และการ์ดเทค ส่วนเสียทรัพยากรไม่ติดลบ', () => {
  const p = { res: { food: 0, gold: 3 }, slots: [{ type: 'academy', level: 1 }, { type: 'academy', level: 2 }, false, false], relics: 1, techs: ['a', 'b'] };
  assert.deepEqual(E.storyEffect(p, { perBuilding: { type: 'academy', gain: { knowledge: 1 } } }).res, { knowledge: 2 });
  assert.deepEqual(E.storyEffect(p, { ifRelics: { min: 1, points: { quests: 2 } } }).points, { quests: 2 });
  assert.deepEqual(E.storyEffect(p, { ifTechs: { min: 3, points: { technology: 2 } } }).points, {});
  assert.deepEqual(E.storyEffect(p, { loss: { food: 1, gold: 1 } }).res, { gold: -1 });
});

test('การ์ดปฏิบัติการ 15 แบบ ทุกเผ่าถือ 3 ใบ อีก 12 ใบอยู่ในกอง', () => {
  assert.equal(ACTION_CARDS.length, 15);
  const g = game();
  for (const p of Object.values(g.players)) {
    assert.equal(p.hand.length, E.HAND_SIZE);
    assert.equal(p.actionDeck.length, 15 - E.HAND_SIZE);
    assert.deepEqual([...p.hand, ...p.actionDeck].sort(), ACTION_CARDS.map(c => c.id).sort());
    assert.equal(p.playedAction, null);
  }
});

const withHand = (g, seat, cards) => {
  const p = g.players[seat];
  const all = [...p.hand, ...p.actionDeck];
  p.hand = [...cards];
  p.actionDeck = all.filter(c => !cards.includes(c));
  return g;
};

test('เล่นการ์ดได้ทรัพยากรทันที ไม่ใช้ AP และเล่นได้รอบละใบเดียว', () => {
  let g = withHand(game(), 's0', ['tax_collector', 'supply_wagon', 'eureka']);
  const gold = g.players.s0.res.gold;
  g = E.placeOrder(g, 's0', { type: 'action', card: 'tax_collector' });
  const p = g.players.s0;
  assert.equal(p.res.gold, gold + 2);
  assert.equal(p.ap, AP_PER_ROUND);
  assert.deepEqual(p.hand, ['supply_wagon', 'eureka']);
  assert.deepEqual(p.discard, ['tax_collector']);
  assert.equal(E.validate(g, 's0', { type: 'action', card: 'supply_wagon' }).code, 'played');
  assert.equal(E.validate(g, 's1', { type: 'action', card: 'not_a_card' }).code, 'card');
});

test('เล่นการ์ดที่ไม่อยู่ในมือไม่ได้', () => {
  const g = withHand(game(), 's0', ['tax_collector', 'supply_wagon', 'eureka']);
  assert.equal(E.validate(g, 's0', { type: 'action', card: 'festival' }).code, 'card');
});

test('แรงงานเสริมให้ AP เพิ่ม 1 ในรอบนี้', () => {
  let g = withHand(game(), 's0', ['extra_hands', 'supply_wagon', 'eureka']);
  g = E.placeOrder(g, 's0', { type: 'action', card: 'extra_hands' });
  assert.equal(g.players.s0.ap, AP_PER_ROUND + 1);
});

test('ผลชั่วคราวลดราคาเฉพาะรอบนี้ แล้วหายไปเมื่อจบรอบ', () => {
  let g = withHand(fill(game(), 's2', 10, 3), 's2', ['eureka', 'master_builder', 'war_drums']);
  const base = E.quote(g, 's2', { type: 'research' }).cost.knowledge;
  g = E.placeOrder(g, 's2', { type: 'action', card: 'eureka' });
  assert.equal(E.quote(g, 's2', { type: 'research' }).cost.knowledge, base - 2);
  g = E.resolveRound(g);
  assert.deepEqual(g.players.s2.temp, {});
  assert.equal(E.quote(g, 's2', { type: 'research' }).cost.knowledge, base);
});

test('กลองศึกทำให้เสริมกำแพงได้คะแนนเพิ่ม ตลาดนัดลดอัตราแลกและแลกได้มากขึ้น', () => {
  let g = withHand(fill(game(), 's2', 10, 3), 's2', ['war_drums', 'trade_fair', 'eureka']);
  g = E.placeOrder(g, 's2', { type: 'action', card: 'war_drums' });
  g = E.placeOrder(g, 's2', { type: 'fortify' });
  assert.equal(g.players.s2.points.military, SCORE.military.perFort + 1);
  let h = withHand(fill(game(), 's2', 10, 3), 's2', ['trade_fair', 'war_drums', 'eureka']);
  h = E.placeOrder(h, 's2', { type: 'action', card: 'trade_fair' });
  assert.equal(E.quote(h, 's2', { type: 'trade', give: 'wood', get: 'gold' }).cost.wood, 2);
  for (let i = 0; i < MARKET.tradesPerRound + 1; i++) h = E.placeOrder(h, 's2', { type: 'trade', give: 'wood', get: 'gold' });
  assert.equal(E.validate(h, 's2', { type: 'trade', give: 'wood', get: 'gold' }).code, 'trade-limit');
});

test('จบรอบเติมมือกลับเป็น 3 ใบ กองหมดก็สับกองทิ้งกลับมา', () => {
  let g = game(11);
  for (let i = 0; i < ROUNDS - 1; i++) {
    for (const seat of Object.keys(g.players)) g = E.placeOrder(g, seat, { type: 'action', card: g.players[seat].hand[0] });
    g = E.resolveRound(g);
    for (const p of Object.values(g.players)) {
      assert.equal(p.hand.length, E.HAND_SIZE);
      assert.equal(p.hand.length + p.actionDeck.length + p.discard.length, ACTION_CARDS.length);
      assert.equal(p.playedAction, null);
      assert.ok(p.lastAction);
    }
  }
});

test('normalize เติมมือ กอง และผลชั่วคราวที่ Firebase ลบทิ้ง', () => {
  const g = game();
  const p = g.players.s0;
  delete p.discard; delete p.temp; delete p.playedAction;
  p.hand = { 0: p.hand[0], 1: p.hand[1], 2: p.hand[2] };
  delete g.eventDeck;
  E.normalize(g);
  assert.ok(Array.isArray(p.hand) && p.hand.length === 3);
  assert.deepEqual(p.discard, []);
  assert.deepEqual(p.temp, {});
  assert.equal(p.playedAction, null);
  assert.deepEqual(g.eventDeck, []);
});

test('ทุกการ์ดปฏิบัติการเล่นได้จริงโดยไม่พัง', () => {
  for (const c of ACTION_CARDS) {
    let g = withHand(fill(game(), 's3', 5, 3), 's3', [c.id]);
    g = E.placeOrder(g, 's3', { type: 'action', card: c.id });
    assert.equal(g.players.s3.playedAction, c.id);
    assert.ok(ACTION_BY_ID[c.id].th);
    E.resolveRound(g);
  }
});

test('เปลี่ยนอาคาร: ใช้ 1 แอ็กชัน จ่ายค่าสร้างใหม่ ได้คืนครึ่งหนึ่ง และระดับลดลงหนึ่งขั้น', async () => {
  const { CONVERT } = await import('../js/games/last-age/rules.js');
  let g = E.createGame([{ seat: 's0', name: 'A', tribe: 'human' }, { seat: 's1', name: 'B', tribe: 'sylvan' }], { seed: 4 });
  const p = g.players.s0;
  for (const r of Object.keys(p.res)) p.res[r] = 20;
  p.ap = 5;
  p.slots[0] = { type: 'farm', level: 3 };
  const before = { ...p.res };
  const ap = p.ap;
  assert.equal(E.validate(g, 's0', { type: 'convert', slot: 0, building: 'farm' }).ok, false, 'เปลี่ยนเป็นชนิดเดิมไม่ได้');
  assert.equal(E.validate(g, 's0', { type: 'convert', slot: 1, building: 'mine' }).ok, false, 'ช่องว่างเปลี่ยนไม่ได้');
  g = E.placeOrder(g, 's0', { type: 'convert', slot: 0, building: 'academy' });
  const after = g.players.s0;
  assert.deepEqual(after.slots[0], { type: 'academy', level: 3 - CONVERT.levelDrop });
  assert.equal(after.ap, ap - 1);
  // ฟาร์มราคา ไม้ 3 ทอง 2 คืน ไม้ 1 ทอง 1 / สถาบันราคา วัสดุ 3 ทอง 3
  assert.equal(after.res.wood, before.wood + 1);
  assert.equal(after.res.gold, before.gold + 1 - 3);
  assert.equal(after.res.materials, before.materials - 3);
  // ระดับ 1 เปลี่ยนแล้วยังเป็นระดับ 1
  g.players.s0.slots[1] = { type: 'mine', level: 1 };
  g = E.placeOrder(g, 's0', { type: 'convert', slot: 1, building: 'embassy' });
  assert.equal(g.players.s0.slots[1].level, 1);
});

test('เปลี่ยนอาคารได้แม้ของไม่พอจ่ายเต็ม ถ้าค่าที่ได้คืนช่วยให้พอ', () => {
  let g = E.createGame([{ seat: 's0', name: 'A', tribe: 'human' }, { seat: 's1', name: 'B', tribe: 'sylvan' }], { seed: 4 });
  const p = g.players.s0;
  for (const r of Object.keys(p.res)) p.res[r] = 0;
  p.res.gold = 2; p.res.materials = 3;
  p.ap = 2;
  p.slots[0] = { type: 'farm', level: 2 };
  // สถาบันต้องใช้ทอง 3 มีทอง 2 แต่ได้ทองคืน 1 จากฟาร์ม
  assert.equal(E.validate(g, 's0', { type: 'convert', slot: 0, building: 'academy' }).ok, true);
  g = E.placeOrder(g, 's0', { type: 'convert', slot: 0, building: 'academy' });
  assert.equal(g.players.s0.res.gold, 0);
});
