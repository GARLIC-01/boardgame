// เกมตัวอย่าง "ลุ้นเต๋า" (ดัดแปลงจากเกมพื้นบ้าน Pig) สำหรับ 2–6 คน
// ไว้ทดสอบระบบห้องตอนเล่นหลายคน ลบทิ้งหรือแก้ได้ตามใจ

const TARGET = 50;

const PIPS = {
  1: [[53, 53]],
  2: [[33, 33], [73, 73]],
  3: [[33, 33], [53, 53], [73, 73]],
  4: [[33, 33], [73, 33], [33, 73], [73, 73]],
  5: [[33, 33], [73, 33], [53, 53], [33, 73], [73, 73]],
  6: [[33, 30], [73, 30], [33, 53], [73, 53], [33, 76], [73, 76]],
};

function dieSvg(v, cls) {
  const pips = v
    ? PIPS[v].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${v === 1 ? 13 : 8.5}" fill="${v === 1 ? '#ff5a3c' : '#1a1b3a'}"/>`).join('')
    : '<text x="53" y="66" text-anchor="middle" font-size="38" font-family="Mitr, sans-serif" fill="#9aa0c8">?</text>';
  return `<svg class="${cls || ''}" viewBox="0 0 110 110" aria-hidden="true"><rect x="10" y="10" width="96" height="96" rx="22" fill="#0d0e2a"/><rect x="4" y="4" width="98" height="98" rx="22" fill="#fff" stroke="#1a1b3a" stroke-width="4"/>${pips}</svg>`;
}

let lastSeenMoves = -1;

export default {
  id: 'pig',
  name: 'ลุ้นเต๋า',
  tagline: `ทอยเต๋าเก็บแต้มให้ถึง ${TARGET} ก่อน แต่ถ้าออก 1 แต้มรอบนั้นหายหมด`,
  color: '#ff5a3c',
  minPlayers: 2,
  maxPlayers: 6,
  rules: [
    'ถึงตาคุณ กดทอยเต๋ากี่ครั้งก็ได้ แต้มที่ทอยได้จะสะสมเป็น "แต้มรอบนี้"',
    'ถ้าทอยออก 1 แต้มรอบนี้หายหมด แล้วเปลี่ยนตาทันที',
    'กด "เก็บแต้ม" เพื่อย้ายแต้มรอบนี้เข้าคะแนนแบบถาวร แล้วส่งตาให้คนถัดไป',
    `ใครมีคะแนนถึง ${TARGET} ก่อน ชนะ`,
  ],
  cover: `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="320" height="200" fill="#ff5a3c"/>
<circle cx="268" cy="38" r="54" fill="#ff7a5f"/>
<circle cx="40" cy="176" r="60" fill="#e8472b"/>
<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"><path d="M34 70q22-14 44-6"/><path d="M28 92q24-10 46-2"/><path d="M40 114q18-6 34 0"/></g>
<ellipse cx="128" cy="168" rx="50" ry="9" fill="#b8321b"/>
<ellipse cx="226" cy="172" rx="42" ry="8" fill="#b8321b"/>
<g transform="translate(126 102) rotate(-14)"><rect x="-41" y="-41" width="88" height="88" rx="20" fill="#0d0e2a"/><rect x="-46" y="-46" width="88" height="88" rx="20" fill="#fff" stroke="#1a1b3a" stroke-width="4"/>
<g fill="#1a1b3a"><circle cx="-24" cy="-24" r="8"/><circle cx="20" cy="-24" r="8"/><circle cx="-2" cy="-2" r="8"/><circle cx="-24" cy="20" r="8"/><circle cx="20" cy="20" r="8"/></g></g>
<g transform="translate(228 118) rotate(18)"><rect x="-33" y="-33" width="72" height="72" rx="17" fill="#0d0e2a"/><rect x="-38" y="-38" width="72" height="72" rx="17" fill="#fff" stroke="#1a1b3a" stroke-width="4"/><circle cx="-2" cy="-2" r="12" fill="#ff5a3c"/></g>
<g fill="#ffc93c" stroke="#1a1b3a" stroke-width="2"><circle cx="280" cy="150" r="7"/><circle cx="186" cy="34" r="5"/><circle cx="60" cy="40" r="6"/></g>
</svg>`,
  css: `
.pig{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:center}
.pig-scores{display:grid;gap:6px;background:var(--card);color:var(--ink);border:2px solid #0d0e2a;border-radius:16px;padding:12px}
.pig-row{display:grid;grid-template-columns:minmax(0,7.5em) minmax(0,1fr) 2.4em;align-items:center;gap:10px;padding:6px 8px;border-radius:10px}
.pig-row.now{background:var(--mute)}
.pig-name{display:flex;align-items:center;gap:6px;font-family:Mitr,sans-serif;white-space:nowrap;overflow:hidden}
.pig-name span{overflow:hidden;text-overflow:ellipsis}
.pig-bar{height:14px;border:2px solid #0d0e2a;border-radius:999px;background:var(--bg);overflow:hidden}
.pig-fill{display:block;height:100%;transition:width .4s}
.pig-score{text-align:right;font-family:Anuphan,sans-serif;font-weight:600;font-variant-numeric:tabular-nums}
.pig-goal{font-size:13px;color:var(--soft);text-align:right;padding:0 8px}
.pig-center{display:grid;justify-items:center;gap:10px;text-align:center}
.pig-die svg{display:block;width:clamp(96px,24vw,128px);height:auto}
.pig-die.roll{animation:pig-roll .55s cubic-bezier(.3,1.4,.5,1)}
@keyframes pig-roll{0%{transform:rotate(-220deg) scale(.5)}100%{transform:none}}
.pig-say{font-size:18px;font-weight:600;color:var(--on-table);min-height:1.6em}
.pig-say.bust{color:var(--sun)}
.pig-pot{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;color:var(--on-table-soft)}
.pig-pot b{font-family:Anuphan,sans-serif;font-size:34px;line-height:1;color:var(--sun);font-weight:600;font-variant-numeric:tabular-nums}
.pig-rolls{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;min-height:26px}
.pig-rolls svg{width:26px;height:26px}
.pig-actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:6px}
@media (max-width:700px){.pig{grid-template-columns:minmax(0,1fr)}.pig-center{order:-1}}
`,

  setup({ players }) {
    return { scores: players.map(() => 0), turn: 0, pot: 0, rolls: [], last: null, target: TARGET };
  },

  turn(s) { return s.turn; },

  move(s, m, { seat, players, random }) {
    if (seat !== s.turn) throw new Error('ยังไม่ถึงตาคุณ');
    const next = () => { s.turn = (s.turn + 1) % players.length; };
    if (m && m.type === 'roll') {
      const v = 1 + Math.floor(random() * 6);
      if (v === 1) {
        s.last = { seat, value: 1, lost: s.pot };
        s.pot = 0;
        s.rolls = [];
        next();
      } else {
        s.pot += v;
        s.rolls.push(v);
        s.last = { seat, value: v };
      }
    } else if (m && m.type === 'hold') {
      if (s.pot <= 0) throw new Error('ทอยอย่างน้อย 1 ครั้งก่อนเก็บแต้มนะ');
      s.scores[seat] += s.pot;
      s.last = { seat, held: s.pot, value: s.last ? s.last.value : null };
      s.pot = 0;
      s.rolls = [];
      if (s.scores[seat] < s.target) next();
    } else {
      throw new Error('คำสั่งนี้ใช้ในเกมนี้ไม่ได้');
    }
    return s;
  },

  result(s) {
    const i = s.scores.findIndex(x => x >= s.target);
    return i < 0 ? null : { winners: [i], message: `เก็บได้ ${s.scores[i]} แต้ม` };
  },

  render(el, ctx) {
    const { state: s, players, h, myTurn, finished } = ctx;
    const fresh = ctx.moves !== lastSeenMoves && s.last && !s.last.held;
    lastSeenMoves = ctx.moves;

    const rows = h('div', { class: 'pig-scores' },
      players.map((p, i) => h('div', { class: 'pig-row' + (i === s.turn && !finished ? ' now' : '') },
        h('span', { class: 'pig-name' }, h('i', { style: { width: '12px', height: '12px', borderRadius: '50%', background: p.color, border: '2px solid #0d0e2a', flex: 'none' } }), h('span', {}, p.name)),
        h('span', { class: 'pig-bar' }, h('span', { class: 'pig-fill', style: { width: Math.min(100, (s.scores[i] / s.target) * 100) + '%', background: p.color } })),
        h('span', { class: 'pig-score' }, String(s.scores[i])))),
      h('p', { class: 'pig-goal' }, `เป้าหมาย ${s.target} แต้ม`));

    let say = 'กด "ทอยเต๋า" เพื่อเริ่ม';
    let bust = false;
    if (s.last) {
      const who = (players[s.last.seat] || {}).name || '';
      if (s.last.held) say = `${who} เก็บ ${s.last.held} แต้ม`;
      else if (s.last.value === 1) { say = s.last.lost ? `${who} ทอยได้ 1 เสีย ${s.last.lost} แต้มรอบนี้!` : `${who} ทอยได้ 1 เปลี่ยนตา`; bust = true; }
      else say = `${who} ทอยได้ ${s.last.value}`;
    }

    const actions = finished ? null : h('div', { class: 'pig-actions' },
      h('button', { class: 'btn primary big', type: 'button', disabled: !myTurn, onclick: e => { e.currentTarget.disabled = true; ctx.send({ type: 'roll' }); } }, 'ทอยเต๋า'),
      h('button', { class: 'btn sun big', type: 'button', disabled: !myTurn || s.pot === 0, onclick: e => { e.currentTarget.disabled = true; ctx.send({ type: 'hold' }); } },
        s.pot ? ['เก็บ ', h('span', { class: 'num' }, String(s.pot)), ' แต้ม'] : 'เก็บแต้ม'));

    const center = h('div', { class: 'pig-center' },
      h('div', { class: 'pig-die' + (fresh ? ' roll' : ''), html: dieSvg(s.last ? s.last.value : null) }),
      h('p', { class: 'pig-say' + (bust ? ' bust' : ''), role: 'status' }, say),
      h('div', { class: 'pig-pot' }, 'แต้มรอบนี้', h('b', {}, String(s.pot))),
      h('div', { class: 'pig-rolls', html: s.rolls.map(v => dieSvg(v)).join('') }),
      actions);

    el.append(h('div', { class: 'pig' }, rows, center));
  },
};
