// =============================================================
//  แม่แบบสำหรับทำเกมใหม่
//  วิธีใช้: ก๊อปไฟล์นี้เป็นชื่อใหม่ เช่น mygame.js แก้ตามคอมเมนต์
//  แล้วเปิด games/index.js เพิ่ม  import mygame from './mygame.js';
//  และใส่ mygame ลงในรายการ games
//
//  เกมตัวอย่างในไฟล์นี้: "แข่งนับถึง 21" ผลัดกันบวก 1, 2 หรือ 3
//  ใครทำให้ผลรวมถึง 21 พอดีก่อน ชนะ
// =============================================================

export default {
  // ---------- ข้อมูลบนชั้นวาง ----------
  id: 'count21',                 // ชื่อภาษาอังกฤษสั้น ๆ ห้ามซ้ำกับเกมอื่น และห้ามเปลี่ยนภายหลัง
  name: 'แข่งนับถึง 21',          // ชื่อที่โชว์
  tagline: 'ผลัดกันบวก 1 ถึง 3 ใครแตะ 21 ก่อน ชนะ',
  color: '#9b5de5',              // สีพื้นหลังกล่องเกม
  minPlayers: 2,                 // จำนวนผู้เล่นน้อยสุด
  maxPlayers: 4,                 // จำนวนผู้เล่นมากสุด (ระบบรองรับถึง 8)
  rules: [                       // วิธีเล่น (โชว์ตอนกดปุ่ม "วิธีเล่น")
    'ผลัดกันเลือกบวก 1, 2 หรือ 3 เข้าไปในผลรวม',
    'ใครทำให้ผลรวมถึง 21 พอดีก่อน ชนะ',
  ],
  // ภาพหน้ากล่อง (SVG) ขนาด 320×200 ไม่ใส่ก็ได้
  cover: `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="320" height="200" fill="#9b5de5"/>
<text x="160" y="128" text-anchor="middle" font-family="Mitr, sans-serif" font-size="90" fill="#fff">21</text>
</svg>`,
  // CSS เฉพาะเกมนี้ (ไม่ใส่ก็ได้) ตั้งชื่อคลาสขึ้นต้นด้วย id เกม จะได้ไม่ชนกับเกมอื่น
  css: `
.count21{display:grid;gap:16px;justify-items:center;text-align:center}
.count21-total{font-family:Mitr,sans-serif;font-size:72px;line-height:1;color:var(--sun)}
`,

  // ---------- กติกา ----------

  // สร้างสถานะตอนเริ่มเกม
  // players = [{ id, name }, ...] เรียงตามที่นั่ง (ที่นั่ง 0 คือคนเริ่ม)
  // random() = สุ่มเลข 0–1 (ใช้แทน Math.random)
  // ต้องคืนค่าที่แปลงเป็น JSON ได้ (ตัวเลข ข้อความ อาร์เรย์ ออบเจ็กต์)
  setup({ players, random }) {
    return { total: 0, turn: 0, last: null };
  },

  // ตอนนี้ตาใคร: คืนเลขที่นั่ง หรืออาร์เรย์ถ้าเล่นพร้อมกันหลายคน
  turn(state) {
    return state.turn;
  },

  // มีคนกดเดิน: ตรวจว่าถูกกติกาไหม แล้วแก้ state
  // move = ข้อมูลที่ render ส่งมาผ่าน ctx.send(...)
  // seat = ที่นั่งของคนที่เดิน
  // ถ้าเดินไม่ได้ ให้ throw new Error('ข้อความ') ผู้เล่นจะเห็นข้อความนั้น
  move(state, move, { seat, players, random }) {
    if (seat !== state.turn) throw new Error('ยังไม่ถึงตาคุณ');
    const n = move && move.add;
    if (![1, 2, 3].includes(n)) throw new Error('บวกได้แค่ 1, 2 หรือ 3');
    if (state.total + n > 21) throw new Error('เกิน 21 แล้ว เลือกเลขที่น้อยกว่านี้');
    state.total += n;
    state.last = { seat, add: n };
    if (state.total < 21) state.turn = (state.turn + 1) % players.length;
    return state;
  },

  // เกมจบหรือยัง: ยังไม่จบคืน null
  // จบแล้วคืน { winners: [ที่นั่งคนชนะ], message: 'ข้อความเสริม' }  (winners: [] = เสมอ)
  result(state) {
    if (state.total === 21) return { winners: [state.last.seat], message: 'แตะ 21 พอดี' };
    return null;
  },

  // (ไม่ใส่ก็ได้) ซ่อนข้อมูลลับ เช่น ไพ่ในมือคนอื่น
  // seat = ที่นั่งของคนที่ดูอยู่ (-1 = คนดู)
  // view(state, seat) { return state; },

  // วาดกระดานลงใน el ทุกครั้งที่ข้อมูลเปลี่ยน
  // ctx.state    สถานะเกม           ctx.players  [{ name, color, online, seat }]
  // ctx.seat     ที่นั่งของเรา        ctx.myTurn   ถึงตาเราไหม
  // ctx.finished เกมจบหรือยัง        ctx.result   ผลจาก result()
  // ctx.send(m)  ส่งการเดิน           ctx.h        ตัวช่วยสร้าง element
  render(el, ctx) {
    const { state, h, myTurn, finished } = ctx;
    el.append(h('div', { class: 'count21' },
      h('p', { class: 'on-table' }, 'ผลรวมตอนนี้'),
      h('div', { class: 'count21-total' }, String(state.total)),
      finished ? null : h('div', { class: 'row center' },
        [1, 2, 3].map(n => h('button', {
          class: 'btn sun big',
          type: 'button',
          disabled: !myTurn || state.total + n > 21,
          onclick: () => ctx.send({ add: n }),
        }, '+' + n)))));
  },
};
