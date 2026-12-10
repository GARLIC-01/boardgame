// ทดสอบผู้ดำเนินเกมและผู้ส่งสาร: ข้อความต้องครบ ไม่มีค่าหลุด และไม่เปิดเผยความลับของเผ่าอื่น
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/games/last-age/engine.js';
import * as N from '../js/games/last-age/narrator.js';
import game from '../js/games/lastage.js';
import { TRIBES, ROUNDS, SCORE, ROUND_SECONDS, TUTORIAL_SECONDS } from '../js/games/last-age/rules.js';
import { portrait } from '../js/games/last-age/art-herald.js';

const BAD = /undefined|NaN|\[object|null/;
// รวมเฉพาะข้อความที่ผู้เล่นจะเห็น (ช่องว่างแบบ null เป็นเรื่องปกติ)
const textOf = x => (typeof x === 'string' ? x : x && typeof x === 'object' ? Object.values(x).map(textOf).join(' | ') : String(x ?? ''));

function playAll(seed = 3, everyRound = () => {}) {
  let g = E.createGame(TRIBES.map((t, i) => ({ seat: 's' + i, name: 'ผู้เล่น' + i, tribe: t.id })), { seed });
  for (let r = 0; r < ROUNDS; r++) {
    everyRound(g);
    for (const k of Object.keys(g.players)) {
      const p = g.players[k];
      if (p.hand[0]) g = E.placeOrder(g, k, { type: 'action', card: p.hand[0] });
      for (const o of [{ type: 'recruit' }, { type: 'fortify' }, { type: 'research' }, { type: 'envoy' }]) {
        if (E.validate(g, k, o).ok) g = E.placeOrder(g, k, o);
      }
    }
    g = E.resolveRound(g);
  }
  everyRound(g);
  return g;
}

test('ทุกเผ่ามีผู้ส่งสาร พร้อมคำทักทายและคำปิดท้าย และมีภาพครึ่งตัว', () => {
  for (const t of TRIBES) {
    const m = N.MESSENGERS[t.id];
    assert.ok(m && m.name && m.title && m.hello.length && m.end, t.id);
    assert.match(portrait(t.id), /^<svg/);
  }
  assert.match(portrait('master'), /^<svg/);
});

test('บทสอนของผู้เล่นครบทุกขั้น ส่วนคนดูเห็นแค่ขั้นที่ไม่ต้องมีเมือง', () => {
  const g = E.createGame(TRIBES.slice(0, 3).map((t, i) => ({ seat: 's' + i, name: 'P' + i, tribe: t.id })), { seed: 1 });
  const mine = N.tutorialSteps(g, 's1');
  assert.ok(mine.length >= 12);
  for (const s of mine) {
    assert.ok(s.title && s.text.length > 20, s.title);
    assert.doesNotMatch(s.text + s.title, BAD);
  }
  assert.ok(mine.some(s => s.title.includes('ดวาร์เวน')));
  assert.equal(mine.at(-1).who, 'dwarven');
  const watcher = N.tutorialSteps(g, 's9');
  assert.ok(watcher.length < mine.length);
  assert.ok(watcher.every(s => !s.target || !['[data-tour="res"]', '.la-hand', '.la-dock'].includes(s.target)));
});

test('สารทุกรอบของทุกเผ่าอ่านได้ ไม่มีค่าหลุด ตั้งแต่รอบแรกจนจบเกม', () => {
  let rounds = 0;
  playAll(7, g => {
    rounds += 1;
    for (const k of Object.keys(g.players)) {
      const b = N.roundBrief(g, k);
      assert.ok(b.master.length >= 1);
      assert.doesNotMatch(textOf(b), BAD, `round ${g.round} ${k}`);
      if (g.phase === 'plan') {
        assert.ok(b.messenger.tips.length >= 1 && b.messenger.tips.length <= 3);
        if (g.round > 1) assert.equal(b.messenger.report.round, g.round - 1);
      }
    }
  });
  assert.equal(rounds, ROUNDS + 1);
});

test('ผู้ส่งสารเตือนเรื่องการ์ดโลกที่ยังไม่ตอบ และหายไปเมื่อตอบแล้ว', async () => {
  let g = E.createGame(TRIBES.slice(0, 2).map((t, i) => ({ seat: 's' + i, name: 'P' + i, tribe: t.id })), { seed: 2 });
  assert.equal(N.advise(g, 's0')[0].level, 'warn');
  assert.match(N.advise(g, 's0')[0].text, /การ์ดโลก/);
  const ev = (await import('../js/games/last-age/cards.js')).EVENT_BY_ID[g.event];
  g = E.placeOrder(g, 's0', { type: 'event', choice: ev.choices.length - 1 });
  assert.ok(!N.advise(g, 's0').some(t => /ยังไม่ได้ตอบการ์ดโลก/.test(t.text)));
});

test('รอบสุดท้ายเตือนให้แลกเป็นทอง และกดพร้อมแล้วบอกวิธียกเลิก', () => {
  let g = E.createGame(TRIBES.slice(0, 2).map((t, i) => ({ seat: 's' + i, name: 'P' + i, tribe: t.id })), { seed: 4 });
  for (let i = 1; i < ROUNDS; i++) g = E.resolveRound(g);
  assert.equal(g.round, ROUNDS);
  assert.ok(N.advise(g, 's1').some(t => t.text.includes('รอบสุดท้าย')));
  const ready = E.setReady(g, 's1', true);
  const tips = N.advise(ready, 's1');
  assert.equal(tips.length, 1);
  assert.match(tips[0].text, /ยกเลิกพร้อม/);
});

test('หมวดที่เต็มเพดานแล้วผู้ส่งสารบอกว่าทำเพิ่มไม่ได้คะแนน', () => {
  const g = E.createGame(TRIBES.slice(0, 2).map((t, i) => ({ seat: 's' + i, name: 'P' + i, tribe: t.id })), { seed: 5 });
  const p = g.players.s0;
  p.points.military = SCORE.military.cap;
  p.res.materials = 10;
  p.res.wood = 10;
  g.players.s0.eventChoice = 0;
  const tips = N.advise(g, 's0');
  assert.ok(tips.some(t => t.text.includes(`${SCORE.military.label}เต็ม`)), JSON.stringify(tips));
});

test('ข่าวจากทั่วแผ่นดินใช้แค่ข้อมูลที่เปิดเผย และสารที่ส่งให้แต่ละคนไม่มีทรัพยากรของคนอื่น', () => {
  const g = playAll(9);
  // มุมมองของผู้เล่นที่นั่ง 0 ระหว่างเกม (ย้อนไปกลางเกม)
  let mid = E.createGame(TRIBES.map((t, i) => ({ seat: 'p' + i, name: 'P' + i, tribe: t.id })), { seed: 11 });
  mid.players.p1.res.gold = 777;
  mid = E.resolveRound(mid);
  const v = game.view(mid, 0);
  const b = N.roundBrief(v, 'p0');
  assert.doesNotMatch(textOf(b), /777/);
  assert.equal(b.messenger.tribe, mid.players.p0.tribe);
  assert.ok(g.phase === 'end');
});

test('จบเกมผู้ดำเนินเกมประกาศผู้ชนะ และผู้ส่งสารบอกอันดับของเผ่าตัวเอง', () => {
  const g = playAll(13);
  const st = E.standings(g);
  const b = N.roundBrief(g, st[0].seat);
  assert.ok(b.master.some(l => l.includes('World Sovereign')));
  assert.match(b.messenger.hello, /อันดับ 1 จาก 7/);
  const last = N.roundBrief(g, st.at(-1).seat);
  assert.match(last.messenger.hello, /อันดับ 7 จาก 7/);
});

test('ข้อความอ่านออกเสียงรวมคำเปิดรอบและคำแนะนำแรก', () => {
  const g = E.createGame(TRIBES.slice(0, 2).map((t, i) => ({ seat: 's' + i, name: 'P' + i, tribe: t.id })), { seed: 6 });
  const text = N.speechText(N.roundBrief(g, 's0'));
  assert.ok(text.includes('เอลดริน'));
  assert.ok(text.includes(N.MESSENGERS[g.players.s0.tribe].name));
});

test('รอบแรกได้เวลาเพิ่มสำหรับบทสอน', () => {
  const before = Date.now();
  const s = game.setup({ players: [{ name: 'A' }, { name: 'B' }], random: Math.random });
  assert.ok(s.deadline >= before + (ROUND_SECONDS + TUTORIAL_SECONDS) * 1000 - 50);
});
