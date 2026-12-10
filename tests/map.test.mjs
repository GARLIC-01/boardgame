// ทดสอบกระดานหกเหลี่ยม ทหาร การรบ การยึดดินแดน ซากโบราณ และ World Core
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/games/last-age/engine.js';
import { createMap, withIndex, neighbors, distance, ringHexes, TERRAIN, CAPITAL_RING } from '../js/games/last-age/map.js';
import { TRIBES, ARMY, CORE, SCORE, AP_PER_ROUND, RESOURCES, ACTIONS } from '../js/games/last-age/rules.js';
import game from '../js/games/lastage.js';

const seats = n => TRIBES.slice(0, n).map((t, i) => ({ seat: 's' + i, name: t.name, tribe: t.id }));
const newGame = (n = 3, seed = 5) => {
  const g = E.createGame(seats(n), { seed });
  g.event = null;
  return g;
};
const rich = (g, seat) => {
  for (const r of RESOURCES) g.players[seat].res[r] = 50;
  g.players[seat].ap = 20;
  return g;
};
const tile = (g, id) => g.map.tiles[id];
const capital = (g, seat) => tile(g, g.map.capitals[seat]);
let lcg = 1;
const rnd = () => { lcg = (lcg * 16807) % 2147483647; return lcg / 2147483647; };

test('กระดาน 91 ช่อง มี World Core กลาง แท่นศิลา 6 ช่อง และเมืองหลวงห่างใจกลางเท่ากันทุกเผ่า', () => {
  for (const n of [2, 3, 5, 7]) {
    const map = withIndex(createMap(seats(n).map(s => s.seat), rnd));
    assert.equal(map.tiles.length, 91);
    assert.equal(map.tiles.filter(t => t.t === 'core').length, 1);
    assert.equal(map.tiles.filter(t => t.t === 'sanctum').length, 6);
    const caps = Object.values(map.capitals).map(id => map.tiles[id]);
    assert.equal(caps.length, n);
    for (const c of caps) assert.equal(distance(c, { q: 0, r: 0 }), CAPITAL_RING);
  }
});

test('ทุกเผ่าได้ทุ่ง ป่า เนิน รอบเมืองครบ และทุกช่องที่เดินได้ต่อถึงกัน', () => {
  for (let i = 0; i < 30; i++) {
    const map = withIndex(createMap(seats(7).map(s => s.seat), rnd));
    for (const id of Object.values(map.capitals)) {
      const around = neighbors(map, map.tiles[id]).map(t => t.t);
      for (const need of ['plains', 'forest', 'hills']) assert.ok(around.includes(need), need);
    }
    const start = map.tiles.find(t => t.t === 'sanctum');
    const seen = new Set([start.id]);
    const todo = [start];
    while (todo.length) for (const n of neighbors(map, todo.pop())) if (!seen.has(n.id) && TERRAIN[n.t].pass) { seen.add(n.id); todo.push(n); }
    assert.ok(map.tiles.every(t => !TERRAIN[t.t].pass || seen.has(t.id)));
  }
});

test('เริ่มเกมทุกเผ่ามีทหาร 1 กองที่เมืองหลวง ช่องรอบเมืองเปิดแล้ว ส่วนขอบกระดานยังเป็นหมอก', () => {
  const g = newGame(3);
  for (const s of ['s0', 's1', 's2']) {
    const armies = E.armiesOf(g, s);
    assert.equal(armies.length, ARMY.start);
    assert.equal(armies[0].tile, g.map.capitals[s]);
    assert.equal(capital(g, s).owner, s);
    withIndex(g.map);
    for (const n of neighbors(g.map, capital(g, s))) assert.ok(n.open);
  }
  assert.ok(g.map.tiles.some(t => !t.open));
});

test('เดินทัพได้ไกล 2 ช่อง ใช้ 1 แอ็กชัน เปลี่ยนเส้นทางฟรี และยกเลิกได้แอ็กชันคืน', () => {
  let g = newGame();
  const army = E.armiesOf(g, 's0')[0];
  const reach = E.reachable(g, army);
  assert.ok(reach.size >= 3);
  for (const [id, path] of reach) {
    assert.ok(path.length <= ARMY.move);
    assert.notEqual(tile(g, id).t, 'core');
    assert.ok(E.pathOk(g, army, path));
  }
  const [[, p1], [, p2]] = [...reach];
  g = E.placeOrder(g, 's0', { type: 'march', army: army.id, path: p1 });
  assert.equal(g.players.s0.ap, AP_PER_ROUND - 1);
  g = E.placeOrder(g, 's0', { type: 'march', army: army.id, path: p2 });
  assert.equal(g.players.s0.ap, AP_PER_ROUND - 1);
  assert.equal(g.players.s0.marches.length, 1);
  g = E.placeOrder(g, 's0', { type: 'halt', army: army.id });
  assert.equal(g.players.s0.ap, AP_PER_ROUND);
  assert.equal(g.players.s0.marches.length, 0);
});

test('สั่งเดินผิดกติกาไม่ได้: ไกลเกิน ข้ามช่อง เข้า World Core หรือสั่งทหารเผ่าอื่น', () => {
  const g = newGame();
  const army = E.armiesOf(g, 's0')[0];
  const enemy = E.armiesOf(g, 's1')[0];
  const [, path] = [...E.reachable(g, army)].find(([, p]) => p.length === 2);
  withIndex(g.map);
  const far = neighbors(g.map, tile(g, path[1])).find(t => distance(t, tile(g, army.tile)) === 3);
  assert.equal(E.validate(g, 's0', { type: 'march', army: army.id, path: [...path, far.id] }).code, 'path');
  assert.equal(E.validate(g, 's0', { type: 'march', army: army.id, path: [path[1]] }).code, 'path');
  assert.equal(E.validate(g, 's0', { type: 'march', army: enemy.id, path }).code, 'army');
  const core = g.map.tiles.find(t => t.t === 'core');
  const sanctum = neighbors(g.map, core)[0];
  army.tile = sanctum.id;
  assert.equal(E.validate(g, 's0', { type: 'march', army: army.id, path: [core.id] }).code, 'path');
});

test('จบรอบทหารเดินจริง ยึดช่องว่าง ได้ผลผลิตของช่องและคะแนนดินแดน', () => {
  let g = newGame();
  const army = E.armiesOf(g, 's0')[0];
  const [to, path] = [...E.reachable(g, army)].find(([id]) => TERRAIN[tile(g, id).t].pass && Object.keys(TERRAIN[tile(g, id).t].yields).length && tile(g, id).open && !tile(g, id).owner);
  g = E.placeOrder(g, 's0', { type: 'march', army: army.id, path });
  const yields = TERRAIN[tile(g, to).t].yields;
  g = E.resolveRound(g);
  assert.equal(E.armyById(g, army.id).tile, to);
  assert.equal(tile(g, to).owner, 's0');
  assert.equal(g.players.s0.lands, 1);
  assert.equal(E.score(g.players.s0).categories.territory, SCORE.territory.perTile);
  const prod = E.production(g.players.s0, g);
  const base = E.production(g.players.s0);
  const bonus = E.modifiers(g.players.s0).landBonus[tile(g, to).t] || 0; // ซิลแวนได้โบนัสจากทุ่ง ป่า และป่าศักดิ์สิทธิ์
  for (const [r, n] of Object.entries(yields)) assert.equal(prod[r], base[r] + n + bonus);
  assert.ok(g.log.some(e => e.kind === 'claim' && e.seat === 's0' && e.tile === to));
});

test('เดินเข้าหมอกคือเปิดช่องให้ทุกคนเห็น ถ้าข้างใต้เป็นทะเลสาบทหารจะหยุดก่อน', () => {
  let found = false;
  for (let seed = 1; seed < 60 && !found; seed++) {
    let g = newGame(2, seed);
    withIndex(g.map);
    const army = E.armiesOf(g, 's0')[0];
    for (const [id, path] of E.reachable(g, army)) {
      if (tile(g, id).open || path.length !== 2) continue;
      const before = army.tile;
      g = E.placeOrder(g, 's0', { type: 'march', army: army.id, path });
      g = E.resolveRound(g);
      assert.ok(tile(g, id).open, 'fog opens');
      if (tile(g, id).t === 'lake') {
        assert.equal(E.armyById(g, army.id).tile, path[0]);
        assert.ok(g.log.some(e => e.kind === 'blocked'));
      } else {
        assert.equal(E.armyById(g, army.id).tile, id);
        assert.notEqual(before, id);
      }
      found = true;
      break;
    }
  }
  assert.ok(found);
});

test('ทหารต่างเผ่าจบในช่องเดียวกันต้องรบ ฝ่ายแพ้กลับเมืองหลวง และทุกคนเห็นข่าวการรบ', () => {
  for (let seed = 1; seed < 20; seed++) {
    let g = newGame(2, seed);
    const a = E.armiesOf(g, 's0')[0];
    const b = E.armiesOf(g, 's1')[0];
    const spot = g.map.tiles.find(t => t.t === 'plains' && !t.owner);
    a.tile = spot.id;
    b.tile = spot.id;
    g = E.resolveRound(g);
    const battles = g.log.filter(e => e.kind === 'battle');
    assert.equal(battles.length, 2);
    assert.ok(battles.every(e => e.public));
    const winner = battles.find(e => e.won);
    const ga = E.armyById(g, a.id);
    const gb = E.armyById(g, b.id);
    if (winner) {
      const loser = winner.seat === 's0' ? gb : ga;
      assert.equal(loser.tile, g.map.capitals[loser.seat]);
      assert.equal(tile(g, spot.id).owner, winner.seat);
    } else {
      assert.equal(ga.tile, g.map.capitals.s0);
      assert.equal(gb.tile, g.map.capitals.s1);
    }
  }
});

test('บุกเมืองหลวงชนะได้ปล้นทรัพยากรไม่เกินที่กำหนด ทั้งสองฝ่ายเห็นรายการเดียวกัน แล้วทัพกลับบ้าน', () => {
  let raids = 0;
  for (let seed = 1; seed < 40; seed++) {
    let g = newGame(2, seed);
    rich(g, 's0');
    for (let i = 0; i < 2; i++) g = E.placeOrder(g, 's0', { type: 'fortify' });
    for (let i = 0; i < 3; i++) g = E.placeOrder(g, 's0', { type: 'recruit' });
    const target = g.map.capitals.s1;
    for (const a of E.armiesOf(g, 's0')) a.tile = target;
    E.armiesOf(g, 's1')[0].tile = g.map.tiles.find(t => t.t === 'plains' && !t.owner).id;
    g = E.resolveRound(g);
    const raid = g.log.find(e => e.kind === 'raid');
    for (const a of E.armiesOf(g, 's0')) assert.equal(a.tile, g.map.capitals.s0);
    if (!raid) continue;
    raids += 1;
    const taken = Object.values(raid.loot).reduce((x, y) => x + y, 0);
    assert.ok(taken > 0 && taken <= ARMY.raid);
    const raided = g.log.find(e => e.kind === 'raided' && e.seat === 's1');
    assert.deepEqual(raided.loot, raid.loot);
    assert.ok(g.log.some(e => e.kind === 'raided' && e.seat === 's1'));
  }
  assert.ok(raids > 0);
});

test('ทหารบนซากโบราณค้นหาทุกรอบ พบโบราณวัตถุแล้วซากนั้นหมดของ', () => {
  let relic = false;
  for (let seed = 1; seed < 30 && !relic; seed++) {
    let g = newGame(2, seed);
    const ruin = g.map.tiles.find(t => t.t === 'ruins' && t.loot);
    E.armiesOf(g, 's0')[0].tile = ruin.id;
    for (let r = 0; r < 4 && !relic; r++) {
      g = E.resolveRound(g);
      const kinds = g.log.filter(e => e.round === r + 1 && e.tile === ruin.id && ['relic', 'find', 'empty'].includes(e.kind));
      if (tile(g, ruin.id).loot) assert.equal(kinds.length, 1);
      if (g.players.s0.relics > 0) {
        relic = true;
        assert.equal(tile(g, ruin.id).loot, false);
        assert.equal(g.players.s0.points.quests, SCORE.quests.perRelic);
      }
    }
  }
  assert.ok(relic);
});

test('ปลุก World Core ต้องมีโบราณวัตถุครบและยืนบนแท่นศิลา เผ่าแรกได้คะแนนเต็มหมวด', () => {
  let g = newGame(2);
  rich(g, 's0');
  assert.equal(E.validate(g, 's0', { type: 'awaken' }).code, 'relics');
  g.players.s0.relics = CORE.relics;
  assert.equal(E.validate(g, 's0', { type: 'awaken' }).code, 'sanctum');
  const sanctum = g.map.tiles.find(t => t.t === 'sanctum');
  E.armiesOf(g, 's0')[0].tile = sanctum.id;
  g = E.placeOrder(g, 's0', { type: 'awaken' });
  assert.equal(E.validate(g, 's0', { type: 'awaken' }).code, 'core');
  g = E.resolveRound(g);
  assert.deepEqual(g.coreBy, ['s0']);
  assert.equal(E.score(g.players.s0).categories.worldCore, SCORE.worldCore.cap);
  g.players.s1.relics = CORE.relics;
  rich(g, 's1');
  E.armiesOf(g, 's1')[0].tile = sanctum.id;
  assert.equal(E.validate(g, 's1', { type: 'awaken' }).code, 'core');
});

test('เกณฑ์ทหารได้ตามจำนวนป้อม ทหารใหม่อยู่ที่เมืองหลวง', () => {
  let g = rich(newGame(2), 's0');
  while (E.validate(g, 's0', { type: 'recruit' }).ok) g = E.placeOrder(g, 's0', { type: 'recruit' });
  assert.equal(E.armiesOf(g, 's0').length, ARMY.base);
  assert.equal(E.validate(g, 's0', { type: 'recruit' }).code, 'armies');
  g = E.placeOrder(g, 's0', { type: 'fortify' });
  assert.equal(g.players.s0.forts, 1);
  g = E.placeOrder(g, 's0', { type: 'recruit' });
  assert.equal(E.armiesOf(g, 's0').length, ARMY.base + 1);
  for (const a of E.armiesOf(g, 's0')) assert.equal(a.tile, g.map.capitals.s0);
  assert.deepEqual(ACTIONS.recruit.cost, { food: 2, materials: 1 });
});

test('มุมมองผู้เล่นเห็นกระดานและทหารทุกเผ่า แต่ไม่เห็นเส้นทางที่เผ่าอื่นสั่งไว้', () => {
  const s = game.setup({ players: [{ name: 'A' }, { name: 'B' }], random: () => 0.3 });
  const army = E.armiesOf(s, 'p0')[0];
  const [, path] = [...E.reachable(s, army)][0];
  const s2 = game.move(structuredClone(s), { type: 'march', army: army.id, path }, { seat: 0 });
  const mine = game.view(s2, 0);
  const theirs = game.view(s2, 1);
  assert.equal(mine.players.p0.marches.length, 1);
  assert.equal(theirs.players.p0.marches, undefined);
  assert.equal(theirs.armies.length, s2.armies.length);
  assert.equal(theirs.map.tiles.length, 91);
});

test('normalize ซ่อมกระดานที่ Firebase ส่งกลับมาเป็นอ็อบเจ็กต์และตัดค่า null ทิ้ง', () => {
  const g = newGame(2);
  const raw = JSON.parse(JSON.stringify(g));
  raw.map.tiles = Object.fromEntries(raw.map.tiles.map((t, i) => {
    const c = { ...t };
    if (c.owner === null) delete c.owner;
    return [i, c];
  }));
  raw.armies = Object.fromEntries(raw.armies.map((a, i) => [i, a]));
  delete raw.coreBy;
  delete raw.players.s0.marches;
  E.normalize(raw);
  assert.ok(Array.isArray(raw.map.tiles) && raw.map.tiles.length === 91);
  assert.equal(raw.map.tiles.find(t => t.t === 'plains').owner === null || typeof raw.map.tiles.find(t => t.t === 'plains').owner === 'string', true);
  assert.ok(Array.isArray(raw.armies));
  assert.deepEqual(raw.coreBy, []);
  assert.deepEqual(raw.players.s0.marches, []);
  const army = raw.armies[0];
  assert.ok(E.reachable(raw, army).size > 0);
});

test('วงแหวนเมืองหลวงมี 24 ช่อง', () => {
  assert.equal(ringHexes(CAPITAL_RING).length, 24);
});
