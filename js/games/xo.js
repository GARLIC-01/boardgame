// เกมตัวอย่าง "XO" สำหรับ 2 คน ไว้ดูวิธีทำเกมแบบมีกระดาน

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

function mark(v, color) {
  if (v === 'X') return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M26 26L74 74M74 26L26 74" stroke="${color}" stroke-width="15" stroke-linecap="round"/></svg>`;
  if (v === 'O') return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="26" fill="none" stroke="${color}" stroke-width="14"/></svg>`;
  return '';
}

export default {
  id: 'xo',
  name: 'XO',
  tagline: 'เกมคลาสสิกสองคน เรียงให้ครบ 3 ช่องก่อน ชนะ',
  color: '#3a86ff',
  minPlayers: 2,
  maxPlayers: 2,
  rules: [
    'คนแรกเป็น X คนที่สองเป็น O ผลัดกันลงทีละช่อง',
    'ใครเรียงครบ 3 ช่องในแนวนอน แนวตั้ง หรือแนวทแยงก่อน ชนะ',
    'ถ้ากระดานเต็มแล้วยังไม่มีใครเรียงได้ ถือว่าเสมอ',
    'กดเล่นอีกรอบ คนเริ่มจะสลับกัน',
  ],
  cover: `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="320" height="200" fill="#3a86ff"/>
<circle cx="36" cy="30" r="58" fill="#5b9bff"/>
<circle cx="300" cy="190" r="70" fill="#2a6fe0"/>
<rect x="96" y="26" width="140" height="160" rx="16" fill="#0d0e2a"/>
<rect x="90" y="20" width="140" height="160" rx="16" fill="#fffdf6" stroke="#1a1b3a" stroke-width="4"/>
<path d="M136 34v132M184 34v132M104 73h112M104 127h112" stroke="#1a1b3a" stroke-width="5" stroke-linecap="round"/>
<g stroke="#ff5a3c" stroke-width="8" stroke-linecap="round"><path d="M110 44l20 19M130 44l-20 19"/><path d="M150 90l20 20M170 90l-20 20"/><path d="M190 137l20 19M210 137l-20 19"/></g>
<g fill="none" stroke="#3a86ff" stroke-width="7"><circle cx="200" cy="54" r="12"/><circle cx="120" cy="100" r="12"/></g>
<path d="M108 42L212 158" stroke="#ffc93c" stroke-width="7" stroke-linecap="round" opacity=".9"/>
</svg>`,
  css: `
.xo{display:grid;gap:14px;justify-items:center}
.xo-legend{display:flex;gap:18px;flex-wrap:wrap;justify-content:center;font-family:Mitr,sans-serif;color:var(--on-table)}
.xo-legend b{font-size:20px;margin-right:4px}
.xo-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;width:min(100%,360px);background:#0d0e2a;border-radius:18px;padding:10px}
.xo-cell{aspect-ratio:1;border:0;border-radius:10px;background:#fffdf6;padding:10%;display:grid;place-items:center;cursor:pointer}
.xo-cell:disabled{cursor:default}
.xo-cell:not(:disabled):hover{background:#fff0c2}
.xo-cell svg{width:100%;height:100%;display:block}
.xo-cell.win{background:#ffc93c}
`,

  setup() {
    return { board: ['', '', '', '', '', '', '', '', ''], turn: 0 };
  },

  turn(s) { return s.turn; },

  move(s, m, { seat }) {
    if (seat !== s.turn) throw new Error('ยังไม่ถึงตาคุณ');
    const i = m && m.cell;
    if (!Number.isInteger(i) || i < 0 || i > 8) throw new Error('ช่องนี้ใช้ไม่ได้');
    if (s.board[i]) throw new Error('ช่องนี้มีคนลงแล้ว');
    s.board[i] = seat === 0 ? 'X' : 'O';
    s.turn = 1 - seat;
    return s;
  },

  result(s) {
    for (const line of LINES) {
      const [a, b, c] = line;
      const v = s.board[a];
      if (v && v === s.board[b] && v === s.board[c]) return { winners: [v === 'X' ? 0 : 1], line };
    }
    if (s.board.every(Boolean)) return { winners: [], message: 'กระดานเต็มแล้ว ไม่มีใครเรียงได้' };
    return null;
  },

  render(el, ctx) {
    const { state: s, players, h, myTurn, result } = ctx;
    const win = new Set((result && result.line) || []);
    const legend = h('div', { class: 'xo-legend' },
      players.map((p, i) => h('span', {}, h('b', { style: { color: p.color } }, i === 0 ? 'X' : 'O'), p.name)));
    const grid = h('div', { class: 'xo-grid', role: 'group', 'aria-label': 'กระดาน XO' },
      s.board.map((v, i) => h('button', {
        class: 'xo-cell' + (win.has(i) ? ' win' : ''),
        type: 'button',
        'aria-label': v ? `ช่อง ${i + 1}: ${v}` : `ช่อง ${i + 1} ว่าง`,
        disabled: !myTurn || !!v || !!result,
        html: mark(v, v === 'X' ? players[0].color : players[1].color),
        onclick: () => ctx.send({ cell: i }),
      })));
    el.append(h('div', { class: 'xo' }, legend, grid));
  },
};
