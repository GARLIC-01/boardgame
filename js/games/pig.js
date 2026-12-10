// เกมตัวอย่าง "ลุ้นเต๋า" (ดัดแปลงจากเกมพื้นบ้าน Pig) สำหรับ 2–6 คน
// ไว้ทดสอบระบบห้องตอนเล่นหลายคน ลบทิ้งหรือแก้ได้ตามใจ
import { sfx } from '../sfx.js';

const TARGET = 50;

const PIPS = {
  1: [[53, 53]],
  2: [[33, 33], [73, 73]],
  3: [[33, 33], [53, 53], [73, 73]],
  4: [[33, 33], [73, 33], [33, 73], [73, 73]],
  5: [[33, 33], [73, 33], [53, 53], [33, 73], [73, 73]],
  6: [[33, 30], [73, 30], [33, 53], [73, 53], [33, 76], [73, 76]],
};

// เต๋าเล็กในแถวประวัติการทอย
function miniDie(v) {
  const pips = PIPS[v].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${v === 1 ? 13 : 8.5}" fill="${v === 1 ? '#ff5a3c' : '#1a1b3a'}"/>`).join('');
  return `<svg viewBox="0 0 110 110" aria-hidden="true"><rect x="10" y="10" width="96" height="96" rx="22" fill="#0d0e2a"/><rect x="4" y="4" width="98" height="98" rx="22" fill="#fff" stroke="#1a1b3a" stroke-width="4"/>${pips}</svg>`;
}

const pct = (score, target) => Math.min(100, (score / target) * 100);

function sayFor(s, players) {
  if (!s.last) return 'กด "ทอยเต๋า" เพื่อเริ่ม';
  const who = (players[s.last.seat] || {}).name || '';
  if (s.last.held) return `${who} เก็บ ${s.last.held} แต้ม`;
  if (s.last.value === 1) return s.last.lost ? `${who} ทอยได้ 1 เสีย ${s.last.lost} แต้มรอบนี้!` : `${who} ทอยได้ 1 เปลี่ยนตา`;
  return `${who} ทอยได้ ${s.last.value}`;
}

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
.pig-scores{display:grid;gap:6px;background:var(--card);color:var(--ink);border:2px solid #0d0e2a;border-radius:16px;padding:12px;box-shadow:4px 4px 0 #0d0e2a}
.pig-row{position:relative;display:grid;grid-template-columns:minmax(0,7.5em) minmax(0,1fr) 2.4em;align-items:center;gap:10px;padding:6px 8px;border-radius:10px}
.pig-row>*{position:relative;z-index:1}
.pig-row>.pig-now{position:absolute;inset:0;z-index:0;border-radius:10px;background:var(--mute);box-shadow:inset 0 0 0 2px var(--sun)}
.pig-name{display:flex;align-items:center;gap:6px;font-weight:700;white-space:nowrap;overflow:hidden}
.pig-name span{overflow:hidden;text-overflow:ellipsis}
.pig-bar{height:14px;border:2px solid #0d0e2a;border-radius:999px;background:var(--bg);overflow:hidden}
.pig-fill{display:block;height:100%;border-right:2px solid rgba(13,14,42,.35)}
.pig-score{text-align:right;font-weight:800;font-variant-numeric:tabular-nums}
.pig-goal{font-size:13px;color:var(--soft);text-align:right;padding:0 8px}
.pig-center{display:grid;justify-items:center;gap:10px;text-align:center}
.pig-stage{display:grid;place-items:center;height:150px;padding-top:14px}
.pig-say{font-size:19px;font-weight:800;color:var(--on-table);min-height:1.7em}
.pig-say.rolling{color:var(--on-table-soft);font-weight:600}
.pig-say.bust{color:var(--sun)}
.pig-pot{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;color:var(--on-table-soft)}
.pig-pot b{display:inline-block;min-width:1.4em;font-size:38px;line-height:1;color:var(--sun);font-weight:900;font-stretch:80%;font-variant-numeric:tabular-nums}
.pig-pot b.lost{color:var(--tomato)}
.pig-rolls{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;min-height:28px}
.pig-rolls svg{width:28px;height:28px}
.pig-actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:6px}
.pig-chip{display:inline-grid;place-items:center;min-width:56px;height:44px;padding:0 12px;border:2px solid #0d0e2a;border-radius:999px;background:var(--sun);color:#1a1b3a;font-weight:900;font-size:22px;box-shadow:3px 3px 0 #0d0e2a}
.die3d.bust-flash .die3d-face{animation:pig-flash .9s ease-out}
@keyframes pig-flash{0%,35%{box-shadow:inset 0 0 0 200px rgba(255,90,60,.78);border-color:#d63a1f}100%{box-shadow:inset 0 0 0 200px rgba(255,90,60,0)}}
@media (max-width:700px){.pig{grid-template-columns:minmax(0,1fr)}.pig-center{order:-1}.pig-stage{height:136px}}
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

  // ใช้ตอนเจ้าของห้องกด "เล่นแทน" คนที่หลุด: ทอยหนึ่งครั้งแล้วเก็บแต้ม
  autoMove(s) { return s.pot > 0 ? { type: 'hold' } : { type: 'roll' }; },

  render(el, ctx) {
    const { state: s, prev, players, h, myTurn, finished, fx } = ctx;
    // เพิ่งมีคนเดิน (เทียบกับรอบที่แล้วที่จอนี้วาด)
    const fresh = !!prev && ctx.prevMoves !== ctx.moves && !!s.last;
    const rolled = fresh && !s.last.held;
    const held = fresh && !!s.last.held;
    const bust = rolled && s.last.value === 1;
    // ระหว่างลูกเต๋ากลิ้งหรือแต้มกำลังบิน ให้ระบบรอก่อนค่อยบอกว่าตาใคร/ใครชนะ
    const showOff = !fx.reduced();
    if (rolled && showOff) ctx.suspense(1250);
    if (held && showOff) ctx.suspense(820);
    const turnShown = (rolled || held) && showOff ? prev.turn : s.turn;

    const nums = [];
    const fills = [];
    const scores = h('div', { class: 'pig-scores' },
      players.map((p, i) => {
        const fill = h('span', { class: 'pig-fill', style: { width: pct(s.scores[i], s.target) + '%', background: p.color } });
        const num = h('span', { class: 'pig-score' }, String(s.scores[i]));
        nums.push(num);
        fills.push(fill);
        return h('div', { class: 'pig-row' },
          i === turnShown && !finished ? h('span', { class: 'pig-now', 'data-flip': 'pig-now' }) : null,
          h('span', { class: 'pig-name' }, h('i', { style: { width: '12px', height: '12px', borderRadius: '50%', background: p.color, border: '2px solid #0d0e2a', flex: 'none' } }), h('span', {}, p.name)),
          h('span', { class: 'pig-bar' }, fill),
          num);
      }),
      h('p', { class: 'pig-goal' }, `เป้าหมาย ${s.target} แต้ม`));

    // ลูกเต๋า 3 มิติ อยู่ข้ามการวาดใหม่ ภาพตอนกลิ้งจึงไม่สะดุด
    const die = ctx.keep('die', () => fx.makeDie({ size: 112 }));
    const say = h('p', { class: 'pig-say' + (rolled ? ' rolling' : (s.last && s.last.value === 1 && !s.last.held ? ' bust' : '')), role: 'status' },
      rolled ? 'ลุ้น…' : sayFor(s, players));
    const pot = h('b', { class: 'num' }, String(rolled ? prev.pot : s.pot));
    const rolls = h('div', { class: 'pig-rolls', html: (rolled ? prev.rolls : s.rolls).map(miniDie).join('') });

    const rollBtn = h('button', { class: 'btn primary big', type: 'button', 'data-burst': '', disabled: !myTurn || rolled, onclick: e => { e.currentTarget.disabled = true; ctx.send({ type: 'roll' }); } }, 'ทอยเต๋า');
    const holdLabel = n => (n ? ['เก็บ ', h('span', { class: 'num' }, String(n)), ' แต้ม'] : ['เก็บแต้ม']);
    const holdBtn = h('button', { class: 'btn sun big', type: 'button', disabled: !myTurn || s.pot === 0 || rolled, onclick: e => { e.currentTarget.disabled = true; ctx.send({ type: 'hold' }); } },
      holdLabel(rolled ? prev.pot : s.pot));
    const actions = finished ? null : h('div', { class: 'pig-actions' }, rollBtn, holdBtn);

    el.append(h('div', { class: 'pig' }, scores,
      h('div', { class: 'pig-center' }, h('div', { class: 'pig-stage' }, die), say, h('div', { class: 'pig-pot' }, 'แต้มรอบนี้', pot), rolls, actions)));

    if (rolled) {
      sfx.play('dice');
      fx.rollDie(die, s.last.value).then(() => {
        if (!say.isConnected) return;
        say.classList.remove('rolling');
        say.textContent = sayFor(s, players);
        fx.pop(say, { from: 0.7 });
        if (bust) {
          sfx.play('bust');
          say.classList.add('bust');
          fx.shake(say, { px: 7 });
          fx.shake(el, { px: 11, duration: 520 });
          die.classList.add('bust-flash');
          setTimeout(() => die.classList.remove('bust-flash'), 950);
          pot.classList.add('lost');
          fx.countUp(pot, prev.pot, 0, { duration: 420 });
          [...rolls.children].forEach((m, i) => fx.animate(m, [
            { transform: 'none', opacity: 1 },
            { transform: `translateY(36px) rotate(${i % 2 ? 40 : -40}deg)`, opacity: 0 },
          ], { duration: 460, delay: i * 45, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }));
          if (s.last.seat === ctx.seat) fx.haptic([30, 40, 30]);
        } else {
          fx.countUp(pot, prev.pot, s.pot, { duration: 380 });
          fx.bump(pot, { scale: 1.4 });
          rolls.insertAdjacentHTML('beforeend', miniDie(s.last.value));
          fx.pop(rolls.lastElementChild, { from: 0.2 });
          if (s.last.value === 6) { sfx.play('sparkle'); fx.burstFrom(die, { count: 20, colors: ['#ffc93c', '#ffffff', '#ff5a3c'] }); } else sfx.play('pop');
        }
        rollBtn.disabled = !myTurn;
        holdBtn.disabled = !myTurn || s.pot === 0;
        holdBtn.replaceChildren(...holdLabel(s.pot));
      });
    } else {
      fx.setDie(die, s.last && s.last.value ? s.last.value : null);
    }

    if (held) {
      const i = s.last.seat;
      const was = prev.scores[i];
      pot.textContent = String(prev.pot);
      fx.animate(fills[i], [{ width: pct(was, s.target) + '%' }, { width: pct(s.scores[i], s.target) + '%' }],
        { duration: fx.ease.wobbly.duration, delay: 620, easing: fx.ease.wobbly.easing, fill: 'backwards' });
      nums[i].textContent = String(was);
      ctx.after(() => {
        fx.countUp(pot, prev.pot, 0, { duration: 300 });
        sfx.play('coins');
        fx.flyTo(pot, nums[i], h('span', { class: 'pig-chip' }, '+' + s.last.held), { duration: 680 }).then(() => {
          fx.countUp(nums[i], was, s.scores[i], { duration: 420 });
          fx.bump(nums[i], { scale: 1.5 });
        });
      });
    }
  },
};
