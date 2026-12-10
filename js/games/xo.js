// เกมตัวอย่าง "XO" สำหรับ 2 คน ไว้ดูวิธีทำเกมแบบมีกระดาน
import { sfx } from '../sfx.js';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

// pathLength="1" ทำให้สั่ง "วาดเส้น" ด้วย CSS ได้ง่าย (คลาส draw)
function mark(v, color, cls) {
  const c = 'xo-mark' + (cls ? ' ' + cls : '');
  if (v === 'X') return `<svg class="${c}" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M27 27L73 73" stroke="${color}" stroke-width="15" stroke-linecap="round"/><path pathLength="1" d="M73 27L27 73" stroke="${color}" stroke-width="15" stroke-linecap="round"/></svg>`;
  if (v === 'O') return `<svg class="${c}" viewBox="0 0 100 100" aria-hidden="true"><circle pathLength="1" cx="50" cy="50" r="26" transform="rotate(-90 50 50)" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round"/></svg>`;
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
.xo-legend{display:flex;gap:18px;flex-wrap:wrap;justify-content:center;font-weight:700;color:var(--on-table)}
.xo-legend b{font-size:22px;font-weight:900;margin-right:4px}
.xo-grid{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;width:min(100%,360px);background:#0d0e2a;border-radius:18px;padding:10px;box-shadow:6px 6px 0 rgba(4,5,26,.55)}
.xo-cell{position:relative;aspect-ratio:1;border:0;border-radius:10px;background:#fffdf6;padding:10%;display:grid;place-items:center;cursor:pointer;transition:background-color .2s,transform .35s var(--ease-pop,ease)}
.xo-cell:disabled{cursor:default}
.xo-cell:not(:disabled):active{transform:scale(.94);transition-duration:.06s}
.xo-cell>svg{grid-area:1/1;width:100%;height:100%;display:block;overflow:visible}
.xo-cell.win{background:#ffc93c}
.xo-cell.dim .xo-mark{opacity:.35}
.xo-mark.ghost{opacity:0;transform:scale(.7);transition:opacity .2s,transform .3s var(--ease-pop,ease)}
@media (hover:hover){.xo-cell:not(:disabled):hover{background:#fff0c2;transform:translateY(-2px)}.xo-cell:not(:disabled):hover .xo-mark.ghost{opacity:.3;transform:none}}
.xo-mark.draw path,.xo-mark.draw circle{stroke-dasharray:1 2;stroke-dashoffset:1.05;animation:xo-draw .3s cubic-bezier(.55,0,.35,1) forwards}
.xo-mark.draw path+path{animation-delay:.17s}
.xo-mark.draw circle{animation-duration:.42s}
@keyframes xo-draw{to{stroke-dashoffset:0}}
.xo-line{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.xo-line line{stroke:#ffc93c;stroke-width:12;stroke-linecap:round;filter:drop-shadow(0 0 6px rgba(255,201,60,.9))}
.xo-line .under{stroke:#0d0e2a;stroke-width:20;filter:none}
@media (prefers-reduced-motion:reduce){.xo-mark.draw path,.xo-mark.draw circle{stroke-dasharray:none;stroke-dashoffset:0}}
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

  // ใช้ตอนเจ้าของห้องกด "เล่นแทน" คนที่หลุด: ลงช่องที่ชนะได้ก่อน ไม่งั้นกันอีกฝ่าย ไม่งั้นเลือกกลาง/มุม
  autoMove(s, seat) {
    const me = seat === 0 ? 'X' : 'O';
    const them = me === 'X' ? 'O' : 'X';
    const finish = who => {
      for (const line of LINES) {
        const marks = line.map(i => s.board[i]);
        if (marks.filter(v => v === who).length === 2 && marks.includes('')) return line[marks.indexOf('')];
      }
      return -1;
    };
    let cell = finish(me);
    if (cell < 0) cell = finish(them);
    if (cell < 0) cell = [4, 0, 2, 6, 8, 1, 3, 5, 7].find(i => !s.board[i]);
    return { cell };
  },

  render(el, ctx) {
    const { state: s, prev, players, h, myTurn, result, fx, seat } = ctx;
    const winLine = (result && result.line) || null;
    const win = new Set(winLine || []);
    // ช่องที่เพิ่งมีคนลง (เทียบกับรอบที่แล้วที่จอนี้วาด)
    const fresh = prev ? s.board.map((v, i) => !!v && !prev.board[i]) : s.board.map(() => false);
    const justEnded = !!result && fresh.some(Boolean);
    if (justEnded && !fx.reduced()) ctx.suspense(winLine ? 900 : 500);
    const myMark = seat === 0 ? 'X' : 'O';
    const legend = h('div', { class: 'xo-legend' },
      players.map((p, i) => h('span', {}, h('b', { style: { color: p.color } }, i === 0 ? 'X' : 'O'), p.name)));
    const cells = s.board.map((v, i) => h('button', {
      class: 'xo-cell' + (win.has(i) && (!justEnded || fx.reduced()) ? ' win' : '') + (winLine && !win.has(i) ? ' dim' : ''),
      type: 'button',
      'aria-label': v ? `ช่อง ${i + 1}: ${v}` : `ช่อง ${i + 1} ว่าง`,
      disabled: !myTurn || !!v || !!result,
      html: v
        ? mark(v, v === 'X' ? players[0].color : players[1].color, fresh[i] ? 'draw' : '')
        : (myTurn && !result && players[seat] ? mark(myMark, players[seat].color, 'ghost') : ''),
      onclick: () => ctx.send({ cell: i }),
    }));
    const grid = h('div', { class: 'xo-grid', role: 'group', 'aria-label': 'กระดาน XO' }, cells);
    el.append(h('div', { class: 'xo' }, legend, grid));

    // ตอนลงหมาก: ช่องเด้งรับ
    fresh.forEach((f, i) => { if (f) { sfx.play('place'); fx.bump(cells[i], { scale: 1.08 }); } });
    if (justEnded && winLine) setTimeout(() => sfx.play('line'), 260);

    // เส้นชนะ: ลากผ่านกลาง 3 ช่องหลังกระดานขึ้นจอ
    if (winLine) {
      ctx.after(() => {
        const g = grid.getBoundingClientRect();
        const c = i => {
          const r = cells[i].getBoundingClientRect();
          return [r.left - g.left + r.width / 2, r.top - g.top + r.height / 2];
        };
        const [x1, y1] = c(winLine[0]);
        const [x2, y2] = c(winLine[2]);
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', 'xo-line');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('viewBox', `0 0 ${g.width} ${g.height}`);
        for (const cls of ['under', 'top']) {
          const ln = document.createElementNS(ns, 'line');
          ln.setAttribute('class', cls);
          ln.setAttribute('x1', x1); ln.setAttribute('y1', y1); ln.setAttribute('x2', x2); ln.setAttribute('y2', y2);
          ln.setAttribute('pathLength', '1');
          svg.append(ln);
        }
        grid.append(svg);
        if (justEnded) {
          svg.querySelectorAll('line').forEach(ln => fx.animate(ln, [
            { strokeDasharray: '1 2', strokeDashoffset: '1.05' },
            { strokeDasharray: '1 2', strokeDashoffset: '0' },
          ], { duration: 420, delay: 380, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'backwards' }));
          winLine.forEach((i, k) => setTimeout(() => {
            cells[i].classList.add('win');
            fx.bump(cells[i], { scale: 1.16 });
          }, 640 + k * 90));
        }
      });
    } else if (justEnded) {
      // เสมอ: ทุกช่องโยกนิดหน่อย
      cells.forEach((cell, i) => fx.animate(cell, [0, -6, 5, -3, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 520, delay: 300 + i * 30, easing: 'ease-out', composite: 'add' }));
    }
  },
};
