import { test } from 'node:test';
import assert from 'node:assert/strict';
import game from '../js/games/lastage.js';
import { ROUND_SECONDS, ROUNDS, PLAYERS, MIN_PLAYERS } from '../js/games/last-age/rules.js';
import { mulberry32 } from '../js/games/last-age/cards.js';

const players = n => Array.from({ length: n }, (_, i) => ({ id: `u${i}`, name: `ผู้เล่น ${i + 1}` }));
const start = (n = 3, seed = 5) => game.setup({ players: players(n), random: mulberry32(seed) });
const play = (state, seat, mv) => game.move(JSON.parse(JSON.stringify(state)), mv, { seat, players: players(Object.keys(state.players).length), random: Math.random });

test('ข้อมูลบนชั้นวางครบและจำนวนผู้เล่นตรงกับ engine', () => {
  for (const k of ['id', 'name', 'minPlayers', 'maxPlayers', 'setup', 'move', 'render', 'turn', 'result', 'view', 'autoMove']) assert.ok(game[k] != null, k);
  assert.equal(game.minPlayers, MIN_PLAYERS);
  assert.equal(game.maxPlayers, PLAYERS);
});

test('เริ่มเกมได้เผ่าไม่ซ้ำ ตั้งเวลารอบ และแปลงเป็น JSON ได้', () => {
  const before = Date.now();
  const s = start(7);
  assert.equal(new Set(Object.values(s.players).map(p => p.tribe)).size, 7);
  assert.ok(s.deadline >= before + ROUND_SECONDS * 1000 - 50);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});

test('ทุกคนเล่นพร้อมกัน: ที่นั่งที่ยังไม่พร้อมคือคนที่ถึงตา', () => {
  let s = start(3);
  assert.deepEqual(game.turn(s), [0, 1, 2]);
  s = play(s, 1, { type: 'ready' });
  assert.deepEqual(game.turn(s), [0, 2]);
  s = play(s, 1, { type: 'unready' });
  assert.deepEqual(game.turn(s), [0, 1, 2]);
});

test('ทุกคนพร้อมแล้วประมวลผลรอบทันที และตั้งเวลารอบใหม่', () => {
  let s = start(2);
  s = play(s, 0, { type: 'ready' });
  assert.equal(s.round, 1);
  s.deadline = 0;
  s = play(s, 1, { type: 'ready' });
  assert.equal(s.round, 2);
  assert.ok(s.deadline > Date.now());
  assert.deepEqual(game.turn(s), [0, 1]);
});

test('คำสั่งผิดกติกาโยนข้อความภาษาไทยให้ผู้เล่นเห็น', () => {
  const s = start(2);
  assert.throws(() => play(s, 0, { type: 'build', building: 'academy', slot: 1 }), /ทรัพยากรไม่พอ/);
  assert.throws(() => play(s, 0, { type: 'fly' }), /คำสั่งไม่รู้จัก/);
  assert.throws(() => play(s, 5, { type: 'ready' }), /ไม่ได้คุมเผ่า/);
});

test('หมดเวลา: ประมวลผลได้ครั้งเดียว ส่งซ้ำหรือส่งก่อนเวลาไม่มีผล', () => {
  let s = start(3);
  const early = play(s, 0, { type: 'timeout', round: 1 });
  assert.equal(early.round, 1);
  s.deadline = Date.now() - 1000;
  s = play(s, 2, { type: 'timeout', round: 1 });
  assert.equal(s.round, 2);
  const again = play(s, 1, { type: 'timeout', round: 1 });
  assert.equal(again.round, 2);
});

test('มุมมองของผู้เล่นซ่อนทรัพยากรเผ่าอื่น ลำดับสำรับ และตัวสุ่ม', () => {
  let s = start(3);
  s = play(s, 0, { type: 'trade', give: 'wood', get: 'gold' });
  const v = game.view(s, 1);
  assert.equal(v.rng, undefined);
  assert.ok(v.players.p1.res);
  assert.equal(v.players.p0.res, undefined);
  assert.equal(v.players.p0.hidden, true);
  assert.ok(v.players.p1.deck.every(x => x === '?'));
  assert.equal(v.players.p1.deck.length, s.players.p1.deck.length);
  assert.ok(v.log.every(e => e.seat === 'p1' || e.kind === 'relic'));
  assert.deepEqual(v.players.p1.hand, s.players.p1.hand);
  assert.ok(v.players.p0.hand.every(x => x === '?'));
  assert.equal(v.players.p0.hand.length, 3);
  assert.ok(v.players.p1.actionDeck.every(x => x === '?'));
  assert.ok(v.eventDeck.every(x => x === '?'));
  assert.equal(v.players.p0.playedAction, undefined);
  const spectator = game.view(s, -1);
  assert.ok(Object.values(spectator.players).every(p => p.hidden));
});

test('เล่นแทนคนที่หลุด = กดพร้อมให้', () => {
  assert.deepEqual(game.autoMove(start(2), 0), { type: 'ready' });
});

test('เล่นครบ 12 รอบแล้วเกมจบ มีผู้ชนะและข้อความอันดับ และเผยข้อมูลทุกคน', () => {
  let s = start(4, 9);
  assert.equal(game.result(s), null);
  for (let r = 0; r < ROUNDS; r++) {
    for (let seat = 0; seat < 4; seat++) {
      for (const mv of [{ type: 'expedition' }, { type: 'fortify' }]) {
        try { s = play(s, seat, mv); } catch { /* ของไม่พอ ข้ามไป */ }
      }
      s = play(s, seat, { type: 'ready' });
    }
  }
  assert.equal(s.phase, 'end');
  const res = game.result(s);
  assert.ok(res.winners.length >= 1);
  assert.match(res.message, /World Sovereign/);
  assert.deepEqual(game.turn(s), []);
  const v = game.view(s, 0);
  assert.ok(Object.values(v.players).every(p => !p.hidden && p.res));
});

test('เล่นการ์ดปฏิบัติการผ่านปลั๊กอินได้ และมุมมองเผ่าอื่นไม่เห็นว่าเล่นใบไหน', () => {
  let s = start(3);
  const card = s.players.p0.hand[0];
  s = play(s, 0, { type: 'action', card });
  assert.equal(s.players.p0.playedAction, card);
  assert.equal(game.view(s, 1).players.p0.discard, undefined);
  assert.throws(() => play(s, 0, { type: 'action', card: s.players.p0.hand[0] }));
});
