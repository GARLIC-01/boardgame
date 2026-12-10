// แผนที่กระดานของ THE LAST AGE: ช่องหกเหลี่ยมรัศมี 5 (91 ช่อง) ทุกเผ่าเล่นบนกระดานเดียวกัน
// กลางกระดานคือ World Core ล้อมด้วยแท่นศิลา 6 ช่อง เมืองหลวงอยู่วงที่ 4 ห่างกันเท่า ๆ กัน
// ช่องที่ยังไม่มีใครสำรวจคว่ำไว้ (หมอก) ใครเดินทัพเข้าไปก่อน ช่องจะเปิดให้ทุกคนเห็น เหมือนพลิกแผ่นกระดาน
// โมดูลนี้ไม่แตะหน้าจอ ใช้ได้ทั้งในเกม ในเทสต์ และในตัวจำลองสมดุล

export const MAP_RADIUS = 5;
export const CAPITAL_RING = 4;

// q, r แบบ axial ของหกเหลี่ยมยอดแหลม เรียงตามเข็มนาฬิกาเริ่มจากทิศตะวันออก
export const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

export const TERRAIN = {
  core: { th: 'World Core', yields: {}, pass: false },
  sanctum: { th: 'แท่นศิลา', yields: { knowledge: 1, influence: 1 }, pass: true },
  capital: { th: 'เมืองหลวง', yields: {}, pass: true },
  plains: { th: 'ทุ่งราบ', yields: { food: 1 }, pass: true },
  forest: { th: 'ป่าไม้', yields: { wood: 1 }, pass: true },
  hills: { th: 'เนินหิน', yields: { materials: 1 }, pass: true },
  oasis: { th: 'โอเอซิส', yields: { gold: 1 }, pass: true },
  grove: { th: 'ป่าศักดิ์สิทธิ์', yields: { influence: 1 }, pass: true },
  ruins: { th: 'ซากโบราณ', yields: { knowledge: 1 }, pass: true, relic: true },
  waste: { th: 'ดินแดนรกร้าง', yields: {}, pass: true },
  lake: { th: 'ทะเลสาบ', yields: {}, pass: false },
};

export const distance = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;

export function allHexes(radius = MAP_RADIUS) {
  const out = [];
  for (let q = -radius; q <= radius; q++) {
    for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) out.push({ q, r });
  }
  return out;
}

// ช่องบนวงแหวนที่ระยะ n เรียงต่อกันเป็นวง
export function ringHexes(n) {
  if (n === 0) return [{ q: 0, r: 0 }];
  const out = [];
  let q = DIRS[4][0] * n;
  let r = DIRS[4][1] * n;
  for (let side = 0; side < 6; side++) {
    for (let step = 0; step < n; step++) {
      out.push({ q, r });
      q += DIRS[side][0];
      r += DIRS[side][1];
    }
  }
  return out;
}

export function tileAt(map, q, r) {
  const i = map.index[`${q},${r}`];
  return i === undefined ? null : map.tiles[i];
}

export function neighbors(map, tile) {
  return DIRS.map(([dq, dr]) => tileAt(map, tile.q + dq, tile.r + dr)).filter(Boolean);
}

// Firebase เก็บได้แค่ข้อมูลล้วน ดัชนีค้นหาจึงสร้างใหม่ทุกครั้งที่ต้องใช้
export function withIndex(map) {
  if (!map.index) {
    Object.defineProperty(map, 'index', {
      value: Object.fromEntries(map.tiles.map((t, i) => [`${t.q},${t.r}`, i])),
      enumerable: false,
    });
  }
  return map;
}

function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ทุกเมืองหลวงต้องเดินถึงแท่นศิลาได้ ทะเลสาบจะไม่ปิดทาง
function connected(map) {
  const start = map.tiles.find(t => t.t === 'sanctum');
  const seen = new Set([start.id]);
  const todo = [start];
  while (todo.length) {
    const t = todo.pop();
    for (const n of neighbors(map, t)) {
      if (!seen.has(n.id) && TERRAIN[n.t].pass) {
        seen.add(n.id);
        todo.push(n);
      }
    }
  }
  return map.tiles.every(t => !TERRAIN[t.t].pass || seen.has(t.id));
}

// seats: รายชื่อที่นั่ง (เช่น ['p0','p1']) ตามลำดับที่จะวางรอบกระดาน
export function createMap(seats, rand) {
  const radius = MAP_RADIUS;
  const tiles = allHexes(radius).map((h, id) => ({ id, q: h.q, r: h.r, t: 'waste', open: false, owner: null }));
  const map = withIndex({ radius, tiles, capitals: {} });
  const at = (q, r) => tileAt(map, q, r);

  at(0, 0).t = 'core';
  for (const h of ringHexes(1)) at(h.q, h.r).t = 'sanctum';

  // เมืองหลวงวางห่างกันเท่า ๆ กันบนวงที่ 4 หมุนจุดเริ่มแบบสุ่ม
  const ring = ringHexes(CAPITAL_RING);
  const offset = Math.floor(rand() * ring.length);
  const homes = new Set();
  seats.forEach((seat, i) => {
    const h = ring[(offset + Math.round((i * ring.length) / seats.length)) % ring.length];
    const tile = at(h.q, h.r);
    tile.t = 'capital';
    tile.owner = seat;
    map.capitals[seat] = tile.id;
    // ทุกเผ่าได้ช่องรอบเมืองชุดเดียวกัน: ทุ่ง ป่า เนิน อย่างละช่อง ที่เหลือสุ่ม
    const around = shuffle(neighbors(map, tile), rand);
    const kit = shuffle(['plains', 'forest', 'hills', 'plains', 'forest', 'oasis'], rand);
    around.forEach((n, k) => {
      n.t = k < 3 ? ['plains', 'forest', 'hills'][k] : kit[k];
      homes.add(n.id);
    });
  });

  // ช่องที่เหลือ: ซากโบราณกระจายอยู่วง 2–3 ทะเลสาบไม่กี่แห่ง ที่เหลือคละกัน
  const free = map.tiles.filter(t => t.t === 'waste' && !homes.has(t.id));
  const middle = shuffle(free.filter(t => { const d = distance(t, { q: 0, r: 0 }); return d === 2 || d === 3; }), rand);
  const ruinCount = Math.max(5, Math.min(9, seats.length + 2));
  middle.slice(0, ruinCount).forEach(t => { t.t = 'ruins'; t.loot = true; });
  const pool = shuffle(['plains', 'plains', 'forest', 'forest', 'hills', 'hills', 'oasis', 'grove', 'grove', 'waste', 'waste'], rand);
  let k = 0;
  for (const t of free) if (t.t === 'waste') t.t = pool[k++ % pool.length];
  const lakes = shuffle(free.filter(t => t.t !== 'ruins' && distance(t, { q: 0, r: 0 }) >= 2), rand).slice(0, 5);
  for (const t of lakes) {
    const before = t.t;
    t.t = 'lake';
    if (!connected(map)) t.t = before;
  }

  // เปิดตั้งแต่ต้น: World Core กับแท่นศิลา (ทุกคนเห็นแสงจากใจกลาง) และเมืองหลวงพร้อมช่องรอบเมือง
  for (const t of map.tiles) {
    if (t.t === 'core' || t.t === 'sanctum' || t.t === 'capital' || homes.has(t.id)) t.open = true;
  }
  return map;
}

// เปิดช่องให้ทุกคนเห็น คืนรายการช่องที่เพิ่งเปิด
export function reveal(map, tile, range = 0) {
  withIndex(map);
  const opened = [];
  const todo = [tile];
  const seen = new Set([tile.id]);
  while (todo.length) {
    const t = todo.shift();
    if (!t.open) {
      t.open = true;
      opened.push(t);
    }
    if (distance(t, tile) < range) {
      for (const n of neighbors(map, t)) {
        if (!seen.has(n.id)) {
          seen.add(n.id);
          todo.push(n);
        }
      }
    }
  }
  return opened;
}
