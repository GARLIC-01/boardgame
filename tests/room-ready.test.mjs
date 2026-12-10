// ทดสอบการกดพร้อมในห้องรอ ด้วยฐานข้อมูลจำลองในหน่วยความจำ
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoomApi, readyCount, isReady } from '../js/room.js';

function memNet() {
  const db = {};
  return {
    db,
    async tx(code, fn) {
      const next = fn(db[code] == null ? null : JSON.parse(JSON.stringify(db[code])));
      if (next === undefined) return { committed: false, room: db[code] };
      db[code] = next;
      return { committed: true, room: next };
    },
  };
}
const games = { xo: { id: 'xo', name: 'XO', minPlayers: 2, maxPlayers: 4, setup: () => ({ n: 0 }), move: s => s } };
const getGame = id => games[id];

test('กดพร้อม ยกเลิกพร้อม นับเฉพาะคนที่ไม่ใช่เจ้าของห้อง และผู้เล่นทดสอบพร้อมเสมอ', async () => {
  const net = memNet();
  const api = createRoomApi(net, getGame);
  const code = await api.create('host', 'บอม', 'xo');
  await api.join(code, 'a', 'เอ');
  await api.join(code, 'b', 'บี');
  let r = net.db[code];
  assert.deepEqual([readyCount(r).ready, readyCount(r).total], [0, 2]);
  await api.setReady(code, 'a', true);
  r = net.db[code];
  assert.equal(isReady(r, 'a'), true);
  assert.deepEqual(readyCount(r).waiting.map(p => p.uid), ['b']);
  await api.setReady(code, 'a', false);
  assert.equal(isReady(net.db[code], 'a'), false);
  await api.addTester(code);
  r = net.db[code];
  assert.equal(readyCount(r).ready, 1, 'ผู้เล่นทดสอบนับว่าพร้อม');
  await assert.rejects(api.setReady(code, 'nobody', true));
});

test('เริ่มเกม กลับห้องรอ หรือเปลี่ยนเกม ทุกคนต้องกดพร้อมใหม่', async () => {
  const net = memNet();
  const api = createRoomApi(net, getGame);
  games.pig = { ...games.xo, id: 'pig', name: 'Pig' };
  const code = await api.create('host', 'บอม', 'xo');
  await api.join(code, 'a', 'เอ');
  await api.setReady(code, 'a', true);
  await api.setGame(code, 'host', 'pig');
  assert.equal(isReady(net.db[code], 'a'), false);
  await api.setReady(code, 'a', true);
  await api.start(code, 'host');
  assert.equal(net.db[code].status, 'playing');
  assert.equal(isReady(net.db[code], 'a'), false);
  await api.setReady(code, 'a', true);
  assert.equal(isReady(net.db[code], 'a'), false, 'กดพร้อมระหว่างเล่นไม่มีผล');
  await api.toLobby(code, 'host');
  assert.equal(net.db[code].status, 'lobby');
  assert.equal(readyCount(net.db[code]).ready, 0);
});
