// ทดสอบการค้าระหว่างเผ่า พันธมิตร การฉีกสัญญา และแชทกลุ่มพันธมิตร
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/games/last-age/engine.js';
import { TRIBES, RESOURCES, PACT, DEAL } from '../js/games/last-age/rules.js';
import { advise, report } from '../js/games/last-age/narrator.js';
import game from '../js/games/lastage.js';
import { mulberry32 } from '../js/games/last-age/cards.js';

const start = n => game.setup({ players: Array.from({ length: n }, (_, i) => ({ id: `u${i}`, name: `ผู้เล่น ${i + 1}` })), random: mulberry32(7) });

const seats = n => TRIBES.slice(0, n).map((t, i) => ({ seat: 's' + i, name: t.name, tribe: t.id }));
const newGame = (n = 3, seed = 5) => {
  const g = E.createGame(seats(n), { seed });
  g.event = null;
  for (const k of Object.keys(g.players)) for (const r of RESOURCES) g.players[k].res[r] = 10;
  return g;
};
const end = g => {
  g.event = null;
  for (const p of Object.values(g.players)) p.eventChoice = null;
  const next = E.resolveRound(g);
  next.event = null;
  return next;
};

test('ยื่นข้อเสนอแล้วของถูกกันไว้ อีกฝ่ายรับแล้วของย้ายทันทีและไม่ใช้แอ็กชัน', () => {
  let g = newGame();
  const ap0 = g.players.s0.ap, ap1 = g.players.s1.ap;
  g = E.placeOrder(g, 's0', { type: 'offer', to: 's1', give: { wood: 3 }, want: { gold: 2 } });
  assert.equal(g.players.s0.res.wood, 7, 'ไม้ถูกกันไว้');
  assert.equal(g.offers.length, 1);
  const id = g.offers[0].id;
  g = E.placeOrder(g, 's1', { type: 'accept', id });
  assert.equal(g.players.s0.res.gold, 12);
  assert.equal(g.players.s1.res.wood, 13);
  assert.equal(g.players.s1.res.gold, 8);
  assert.equal(g.offers.length, 0);
  assert.equal(g.players.s0.ap, ap0);
  assert.equal(g.players.s1.ap, ap1);
  assert.ok(g.log.some(e => e.kind === 'deal' && e.public));
});

test('รับข้อเสนอไม่ได้ถ้าของไม่พอ ยื่นเกินจำนวนหรือยื่นให้ตัวเองไม่ได้', () => {
  let g = newGame();
  g.players.s1.res.gold = 1;
  g = E.placeOrder(g, 's0', { type: 'offer', to: 's1', give: { wood: 2 }, want: { gold: 2 } });
  assert.equal(E.validate(g, 's1', { type: 'accept', id: g.offers[0].id }).ok, false);
  assert.equal(E.validate(g, 's2', { type: 'accept', id: g.offers[0].id }).ok, false, 'คนอื่นรับแทนไม่ได้');
  assert.equal(E.validate(g, 's0', { type: 'offer', to: 's0', give: { wood: 1 }, want: { gold: 1 } }).ok, false);
  assert.equal(E.validate(g, 's0', { type: 'offer', to: 's1', give: { wood: DEAL.maxAmount + 1 }, want: { gold: 1 } }).ok, false);
  assert.equal(E.validate(g, 's0', { type: 'offer', to: 's1', give: { wood: 50 }, want: { gold: 1 } }).ok, false);
});

test('ปฏิเสธ ยกเลิก หรือไม่ตอบจนจบรอบ ของกลับคืนเจ้าของ', () => {
  let g = newGame();
  g = E.placeOrder(g, 's0', { type: 'offer', to: 's1', give: { wood: 3 }, want: { gold: 1 } });
  g = E.placeOrder(g, 's1', { type: 'decline', id: g.offers[0].id });
  assert.equal(g.players.s0.res.wood, 10);
  g = E.placeOrder(g, 's0', { type: 'offer', to: 's2', give: { food: 2 }, want: { gold: 1 } });
  g = E.placeOrder(g, 's0', { type: 'withdraw', id: g.offers[0].id });
  assert.equal(g.players.s0.res.food, 10);
  g = E.placeOrder(g, 's0', { type: 'offer', to: 's1', give: { materials: 4 }, want: { gold: 1 } });
  const before = g.players.s0.res.materials;
  const gain = E.production(g.players.s0, g).materials || 0;
  g = end(g);
  assert.equal(g.offers.length, 0);
  assert.equal(g.players.s0.res.materials, before + 4 + gain);
});

test(`พันธมิตร ${PACT.rounds} รอบ ได้อิทธิพลและคะแนนการทูตทุกรอบ แล้วแยกกันเองเมื่อครบกำหนด`, () => {
  let g = newGame();
  g = E.placeOrder(g, 's0', { type: 'invite', to: 's1' });
  g = E.placeOrder(g, 's1', { type: 'join', id: g.invites[0].id });
  assert.ok(E.allied(g, 's0', 's1'));
  assert.equal(E.allied(g, 's0', 's2'), false);
  const dip = g.players.s0.points.diplomacy;
  for (let i = 0; i < PACT.rounds; i++) {
    assert.ok(E.pactOf(g, 's0'), `ยังเป็นพันธมิตรในรอบที่ ${i + 1}`);
    g = end(g);
  }
  assert.equal(E.pactOf(g, 's0'), null);
  assert.equal(g.players.s0.points.diplomacy, dip + PACT.rounds * PACT.diplomacy);
  assert.equal(g.players.s0.traitor, false);
  assert.ok(g.log.some(e => e.kind === 'pact-end' && e.seat === 's1'));
});

test('ฉีกสัญญาก่อนกำหนด ติดป้ายผู้ทรยศและเสียคะแนนการทูต', () => {
  let g = newGame();
  g.players.s0.points.diplomacy = 6;
  g = E.placeOrder(g, 's0', { type: 'invite', to: 's1' });
  g = E.placeOrder(g, 's1', { type: 'join', id: g.invites[0].id });
  g = E.placeOrder(g, 's0', { type: 'leave' });
  assert.equal(g.players.s0.traitor, true);
  assert.equal(g.players.s0.points.diplomacy, 6 - PACT.betrayPenalty);
  assert.equal(E.pactOf(g, 's1'), null, 'เหลือคนเดียว สัญญาจึงสลาย');
  assert.ok(g.log.some(e => e.kind === 'betray' && e.public));
  assert.equal(E.validate(g, 's2', { type: 'leave' }).ok, false, 'ไม่มีสัญญาจะฉีก');
});

test(`พันธมิตรมีได้ไม่เกิน ${PACT.maxMembers} เผ่า และชวนเผ่าที่มีพันธมิตรแล้วไม่ได้`, () => {
  let g = newGame(5);
  g = E.placeOrder(g, 's0', { type: 'invite', to: 's1' });
  g = E.placeOrder(g, 's1', { type: 'join', id: g.invites.find(x => x.to === 's1').id });
  g = E.placeOrder(g, 's0', { type: 'invite', to: 's2' });
  g = E.placeOrder(g, 's2', { type: 'join', id: g.invites.find(x => x.to === 's2').id });
  assert.equal(E.pactOf(g, 's0').members.length, 3);
  assert.equal(E.validate(g, 's0', { type: 'invite', to: 's3' }).ok, false);
  assert.equal(E.validate(g, 's3', { type: 'invite', to: 's1' }).ok, false);
});

test('ผู้เล่นอื่นมองไม่เห็นข้อเสนอและของที่แลกกันของคนอื่น', () => {
  const g = start(3);
  const [a, b] = ['p0', 'p1'];
  for (const r of RESOURCES) { g.players[a].res[r] = 10; g.players[b].res[r] = 10; }
  let next = E.placeOrder(g, a, { type: 'offer', to: b, give: { wood: 2 }, want: { gold: 1 } });
  next = E.placeOrder(next, b, { type: 'accept', id: next.offers[0].id });
  next = E.placeOrder(next, a, { type: 'offer', to: b, give: { food: 1 }, want: { gold: 1 } });
  const third = game.view(next, 2);
  assert.equal(third.offers.length, 0);
  const deal = third.log.find(e => e.kind === 'deal');
  assert.ok(deal, 'ข่าวการค้าเห็นได้ทุกคน');
  assert.equal(deal.give, null);
  const mine = game.view(next, 1);
  assert.equal(mine.offers.length, 1);
  assert.deepEqual(mine.log.find(e => e.kind === 'deal').give, { wood: 2 });
});

test('แชทกลุ่มพันธมิตรมีเฉพาะสมาชิก และผู้ส่งสารเตือนเมื่อมีข้อเสนอรออยู่', () => {
  const g = start(3);
  for (const k of Object.keys(g.players)) for (const r of RESOURCES) g.players[k].res[r] = 10;
  let s = E.placeOrder(g, 'p0', { type: 'invite', to: 'p2' });
  assert.deepEqual(game.chatGroups(s, 0), []);
  s = E.placeOrder(s, 'p2', { type: 'join', id: s.invites[0].id });
  const groups = game.chatGroups(s, 2);
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].seats.sort(), [0, 2]);
  assert.deepEqual(game.chatGroups(s, 1), []);
  s = E.placeOrder(s, 'p1', { type: 'offer', to: 'p0', give: { wood: 2 }, want: { gold: 1 } });
  assert.ok(advise(s, 'p0').some(t => t.text.includes('ข้อเสนอค้าขาย')));
  s = E.placeOrder(s, 'p0', { type: 'accept', id: s.offers[0].id });
  s.event = null;
  for (const p of Object.values(s.players)) p.eventChoice = null;
  s = E.resolveRound(s);
  assert.ok(report(s, 'p0').notes.some(n => n.includes('รับข้อเสนอ')));
  assert.ok(report(s, 'p1').notes.some(n => n.includes('ค้าขายกับ')));
});

test('พงศาวดารเก็บเรื่องสาธารณะทุกรอบ คะแนนรวมของคนอื่นเป็นความลับจนจบเกม และมีรางวัลตอนจบ', async () => {
  const { chronicleLines, awards } = await import('../js/games/last-age/narrator.js');
  let s = start(3);
  for (const k of Object.keys(s.players)) for (const r of RESOURCES) s.players[k].res[r] = 10;
  s = E.placeOrder(s, 'p1', { type: 'offer', to: 'p0', give: { wood: 2 }, want: { gold: 1 } });
  s = E.placeOrder(s, 'p0', { type: 'accept', id: s.offers[0].id });
  s = E.placeOrder(s, 'p0', { type: 'invite', to: 'p2' });
  s = E.placeOrder(s, 'p2', { type: 'join', id: s.invites[0].id });
  // ส่งทหารเผ่าแรกไปยึดช่องข้างเมือง
  const a = E.armiesOf(s, 'p0')[0];
  const [, path] = [...E.reachable(s, a)].find(([, p]) => p.length === 1);
  s = E.placeOrder(s, 'p0', { type: 'march', army: a.id, path });
  s.event = null;
  s = E.resolveRound(s);
  assert.equal(s.chronicle.length, 1);
  const kinds = s.chronicle[0].hi.map(x => x.k);
  for (const k of ['deal', 'pact', 'claim']) assert.ok(kinds.includes(k), k);
  const lines = chronicleLines(s, s.chronicle[0], 'p0');
  assert.ok(lines.some(l => l.k === 'deal' && l.mine));
  assert.ok(lines.some(l => l.k === 'claim' && l.text.includes('1 ช่อง')));
  const v = game.view(s, 1);
  assert.deepEqual(Object.keys(v.chronicle[0].tot), ['p1']);
  assert.equal(Object.keys(v.chronicle[0].pub).length, 3);
  while (s.phase !== 'end') { s.event = null; for (const p of Object.values(s.players)) p.eventChoice = null; s = E.resolveRound(s); }
  assert.equal(s.chronicle.length, s.maxRounds);
  assert.equal(Object.keys(game.view(s, 1).chronicle[0].tot).length, 3);
  const list = awards(s);
  assert.ok(list.find(x => x.id === 'trade').seats.includes('p0'));
  assert.deepEqual(list.find(x => x.id === 'land').seats, ['p0']);
});
