// เกม "สลัดไพ่" ไพ่จับคู่ผักหรือตัวเลข ใครทิ้งไพ่หมดมือก่อนชนะ (2–10 คน)
// แนวเดียวกับเกมไพ่ทิ้งให้หมดมือทั่วไป แต่ชื่อ ไพ่พิเศษ กติกาเสริม และหน้าไพ่คิดขึ้นใหม่ทั้งหมด
// ไพ่ในมือคนอื่นถูกซ่อนด้วย view() คนในห้องเห็นแค่จำนวนใบ
import { sfx } from '../sfx.js';

// ---------- ไพ่ ----------
// รหัสไพ่: ตัวแรกคือผัก ตัวที่สองคือหน้าไพ่ เช่น t5 = มะเขือเทศ 5, gs = แตงกวา งีบ
// ไพ่ไม่มีผัก (เลือกผักได้): w = น้ำสลัด, x = เขย่าชาม
const SUITS = ['t', 'c', 'g', 'p'];
const SUIT = {
  t: { name: 'มะเขือเทศ', color: '#ff5a3c' },
  c: { name: 'ข้าวโพด', color: '#ffc93c' },
  g: { name: 'แตงกวา', color: '#22b07d' },
  p: { name: 'องุ่น', color: '#9b5de5' },
};
const ACTION = { s: 'งีบ', r: 'กลับรถ', d: 'พริก +2' };
const WILD = { w: 'น้ำสลัด', x: 'เขย่าชาม' };
const FACE_ORDER = '123456789srd';
const FLY = 560;   // เวลาไพ่บิน (ms)

const suitOf = c => (c.length === 2 ? c[0] : null);
const faceOf = c => (c.length === 2 ? c[1] : c);
const isWild = c => c.length === 1;
const isNumber = c => c.length === 2 && c[1] >= '1' && c[1] <= '9';

function buildDeck() {
  const d = [];
  for (const s of SUITS) {
    for (let k = 1; k <= 9; k++) d.push(s + k, s + k);
    for (const a of ['s', 'r', 'd']) d.push(s + a, s + a);
  }
  d.push('w', 'w', 'w', 'w', 'x', 'x');
  return d;   // 102 ใบ
}

function shuffle(list, random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ไพ่ใบนี้ลงได้ไหม (ใช้ได้ทั้งกับสถานะเต็มและสถานะที่ซ่อนไพ่แล้ว)
function canPlay(s, card) {
  if (s.pending > 0) return faceOf(card) === 'd';
  if (isWild(card)) return true;
  const top = s.pile[s.pile.length - 1];
  return suitOf(card) === s.suit || faceOf(card) === faceOf(top);
}

// จั่ว k ใบให้ที่นั่ง seat กองจั่วหมดเมื่อไรเอากองทิ้ง (ยกเว้นใบบนสุด) มาสับใหม่
function drawCards(s, seat, k, random) {
  const got = [];
  for (let i = 0; i < k; i++) {
    if (!s.deck.length && s.pile.length > 1) {
      const top = s.pile.pop();
      s.deck = shuffle(s.pile, random);
      s.pile = [top];
    }
    if (!s.deck.length) break;
    const c = s.deck.pop();
    s.hands[seat].push(c);
    got.push(c);
  }
  return got;
}

function cardName(c) {
  if (!c) return '';
  if (isWild(c)) return WILD[c] || c;
  return SUIT[suitOf(c)].name + ' ' + (ACTION[faceOf(c)] || faceOf(c));
}

function nameOf(players, i) { return (players[i] && players[i].name) || 'ผู้เล่น'; }

function eventText(e, players) {
  if (!e || !e.type) return '';
  if (e.type === 'start') return `เปิดกองด้วย ${cardName(e.card)} ลงผักเดียวกันหรือเลขเดียวกันได้`;
  const who = nameOf(players, e.seat);
  if (e.type === 'play') {
    if (e.win) return `${who} ลงใบสุดท้าย ${cardName(e.card)} ทิ้งไพ่หมดมือ!`;
    let t = `${who} ลง ${cardName(e.card)}`;
    const f = faceOf(e.card);
    if (f === 's') t += ` ${nameOf(players, e.skip)} หลับ ข้ามตา`;
    else if (f === 'r') t += ' เปลี่ยนทิศทาง';
    else if (f === 'd') t += ` พริกค้างรวม +${e.pending}`;
    else if (f === 'w') t += ` ให้เล่นต่อด้วย${SUIT[e.suit].name}`;
    else if (f === 'x') t += ` ให้เล่นต่อด้วย${SUIT[e.suit].name} คนอื่นจั่วคนละใบ`;
    if (e.one) t += ' เหลือใบเดียว!';
    return t;
  }
  if (e.type === 'draw') return e.count ? `${who} จั่ว 1 ใบ` + (e.playable ? ' ลงได้พอดี' : '') : `${who} จะจั่วแต่ไพ่หมดกองแล้ว`;
  if (e.type === 'pass') return `${who} ผ่าน`;
  if (e.type === 'take') return `${who} รับพริก ${e.count} ใบ`;
  return '';
}

// ---------- ภาพ (SVG ในกรอบ 48×48) ----------
const ICON = {
  t: `<path d="M24 15V8" stroke="#0d0e2a" stroke-width="2.5" stroke-linecap="round"/>
<circle cx="24" cy="28" r="15.5" fill="#ff5a3c" stroke="#0d0e2a" stroke-width="2.5"/>
<path d="M14.5 25q2.5-6 8.5-7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>
<path d="M24 15.5 17 12.5l3.5 4.5-6 3 7-.5 2.5 5 2.5-5 7 .5-6-3 3.5-4.5Z" fill="#22b07d" stroke="#0d0e2a" stroke-width="2" stroke-linejoin="round"/>`,
  c: `<path d="M24 5c7 0 10 9 10 19s-3 16-10 16-10-6-10-16S17 5 24 5Z" fill="#ffc93c" stroke="#0d0e2a" stroke-width="2.5"/>
<path d="M17 13h14M15.5 19h17M15.5 25h17M16.5 31h15M20 7v32M24 5.5v34M28 7v32" stroke="#d89c12" stroke-width="1.6"/>
<path d="M24 43c-8-2-13-10-12-21 4 6 8 12 12 21Z" fill="#22b07d" stroke="#0d0e2a" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M24 43c8-2 13-10 12-21-4 6-8 12-12 21Z" fill="#2fc88b" stroke="#0d0e2a" stroke-width="2.2" stroke-linejoin="round"/>`,
  g: `<circle cx="24" cy="24" r="17.5" fill="#167a4f" stroke="#0d0e2a" stroke-width="2.5"/>
<circle cx="24" cy="24" r="13.5" fill="#bfeed4"/><circle cx="24" cy="24" r="8" fill="#e9fff3"/>
<g fill="#5fbf8f"><ellipse cx="24" cy="18.5" rx="1.6" ry="2.6"/><ellipse cx="24" cy="29.5" rx="1.6" ry="2.6"/>
<ellipse cx="19.2" cy="21.2" rx="1.6" ry="2.6" transform="rotate(-60 19.2 21.2)"/><ellipse cx="28.8" cy="26.8" rx="1.6" ry="2.6" transform="rotate(-60 28.8 26.8)"/>
<ellipse cx="19.2" cy="26.8" rx="1.6" ry="2.6" transform="rotate(60 19.2 26.8)"/><ellipse cx="28.8" cy="21.2" rx="1.6" ry="2.6" transform="rotate(60 28.8 21.2)"/></g>`,
  p: `<path d="M24 12V5" stroke="#0d0e2a" stroke-width="2.5" stroke-linecap="round"/>
<path d="M24 8c4-5 11-4 13 0-5 3-9 3-13 0Z" fill="#22b07d" stroke="#0d0e2a" stroke-width="2" stroke-linejoin="round"/>
<g fill="#9b5de5" stroke="#0d0e2a" stroke-width="2.2"><circle cx="17" cy="17" r="6"/><circle cx="31" cy="17" r="6"/><circle cx="24" cy="19" r="6"/>
<circle cx="13.5" cy="27" r="5.8"/><circle cx="24" cy="28.5" r="6"/><circle cx="34.5" cy="27" r="5.8"/><circle cx="19" cy="37" r="5.8"/><circle cx="29" cy="37" r="5.8"/></g>
<g fill="#fff" opacity=".6"><circle cx="15" cy="15" r="1.6"/><circle cx="22" cy="26.5" r="1.6"/><circle cx="17" cy="35" r="1.6"/></g>`,
  s: `<path d="M27 8a16 16 0 1 0 13 24A13 13 0 0 1 27 8Z" style="fill:var(--sc)" stroke="#0d0e2a" stroke-width="2.6" stroke-linejoin="round"/>
<g font-family="inherit" font-weight="900" fill="#0d0e2a"><text x="28" y="22" font-size="13">z</text><text x="36" y="13" font-size="9">z</text></g>`,
  r: `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M11 22a13 13 0 0 1 23-7" stroke="#0d0e2a" stroke-width="8"/><path d="M29 10l6 5.5-7.5 2.5" stroke="#0d0e2a" stroke-width="8"/>
<path d="M37 26a13 13 0 0 1-23 7" stroke="#0d0e2a" stroke-width="8"/><path d="M19 38l-6-5.5 7.5-2.5" stroke="#0d0e2a" stroke-width="8"/>
<path d="M11 22a13 13 0 0 1 23-7M29 10l6 5.5-7.5 2.5M37 26a13 13 0 0 1-23 7M19 38l-6-5.5 7.5-2.5" style="stroke:var(--sc)" stroke-width="4"/></g>`,
  d: `<path d="M9 36c11 3 21-3 25-16 1-3 4-4 5.5-1.5-1 14-12 24-28 21.5-3-.5-4-3-2.5-4Z" fill="#ff3b1f" stroke="#0d0e2a" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M13 34c8 1 15-3 19-10" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
<path d="M38.5 18c0-4.5 2-7 5.5-8" fill="none" stroke="#22b07d" stroke-width="3.6" stroke-linecap="round"/>
<text x="5" y="17" font-family="inherit" font-size="15" font-weight="900" fill="#0d0e2a">+2</text>`,
  w: `<path d="M19.5 9h9v6l4.5 6v20a4 4 0 0 1-4 4h-10a4 4 0 0 1-4-4V21l4.5-6Z" fill="#fff8ec" stroke="#0d0e2a" stroke-width="2.5" stroke-linejoin="round"/>
<rect x="17" y="24" width="14" height="4.2" fill="#ff5a3c"/><rect x="17" y="28.2" width="14" height="4.2" fill="#ffc93c"/>
<rect x="17" y="32.4" width="14" height="4.2" fill="#22b07d"/><rect x="17" y="36.6" width="14" height="4.2" fill="#9b5de5"/>
<rect x="19" y="3.5" width="10" height="6" rx="2" fill="#22b07d" stroke="#0d0e2a" stroke-width="2.2"/>`,
  x: `<g stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M5 13l4 3.5M43 13l-4 3.5M24 4v5M9 6l3 4M39 6l-3 4"/></g>
<circle cx="16" cy="21" r="5" fill="#ff5a3c" stroke="#0d0e2a" stroke-width="2"/><circle cx="25" cy="18" r="5" fill="#22b07d" stroke="#0d0e2a" stroke-width="2"/>
<circle cx="33" cy="22" r="4.5" fill="#9b5de5" stroke="#0d0e2a" stroke-width="2"/><rect x="20" y="20" width="7" height="7" rx="2" fill="#ffc93c" stroke="#0d0e2a" stroke-width="2"/>
<path d="M6 25h36a18 15 0 0 1-36 0Z" fill="#fff8ec" stroke="#0d0e2a" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M14 35a16 12 0 0 0 20 0" fill="none" stroke="#3a86ff" stroke-width="2.6" stroke-linecap="round"/>`,
};
const svg = (inner, cls = '') => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;

function faceHtml(c) {
  const s = suitOf(c);
  const f = faceOf(c);
  if (!s) return `<span class="sl-art">${svg(ICON[f])}</span><b class="sl-lbl">${WILD[f]}</b>`;
  if (isNumber(c)) return `<b class="sl-k">${f}</b><span class="sl-art">${svg(ICON[s])}</span><b class="sl-k sl-k2">${f}</b>`;
  return `<span class="sl-mini">${svg(ICON[s])}</span><span class="sl-art sl-act">${svg(ICON[f])}</span><b class="sl-lbl">${ACTION[f]}</b>`;
}

const BACK = `<span class="sl-emblem">${svg(ICON.x)}<b>สลัดไพ่</b></span>`;

// ---------- รอบของเกม ----------
let busyUntil = 0;    // ระหว่างไพ่บิน ปิดปุ่มไว้ก่อน
let launch = null;    // ไพ่ที่เราเพิ่งกด (ไว้ให้บินออกจากมือเราตรงตำแหน่งเดิม)

function multisetAdded(now, before) {
  const left = before.slice();
  const out = [];
  now.forEach(c => { const k = left.indexOf(c); if (k >= 0) left.splice(k, 1); else out.push(c); });
  return out;
}
const sortKey = c => (isWild(c) ? 400 + (c === 'w' ? 0 : 1) : SUITS.indexOf(suitOf(c)) * 100 + FACE_ORDER.indexOf(faceOf(c)));

// ผักที่มีในมือมากที่สุด (ใช้ตอนเล่นแทนแล้วต้องเลือกผัก)
function bestSuit(hand) {
  const n = { t: 0, c: 0, g: 0, p: 0 };
  hand.forEach(c => { if (suitOf(c)) n[suitOf(c)]++; });
  return SUITS.slice().sort((a, b) => n[b] - n[a])[0];
}

export default {
  id: 'shed',
  name: 'สลัดไพ่',
  tagline: 'ลงไพ่ผักเดียวกันหรือเลขเดียวกัน ใช้ไพ่พริกกับน้ำสลัดป่วนเพื่อน ใครทิ้งหมดมือก่อนชนะ',
  color: '#22b07d',
  minPlayers: 2,
  maxPlayers: 10,
  rules: [
    'แจกคนละ 7 ใบ (ถ้าเกิน 6 คน แจกคนละ 6 ใบ) แล้วเปิดไพ่ใบแรกกลางโต๊ะ',
    'ถึงตาคุณ ลงไพ่ที่เป็นผักเดียวกัน หรือเลข/ท่าเดียวกับใบบนสุด มีผัก 4 อย่าง: มะเขือเทศ ข้าวโพด แตงกวา องุ่น',
    'ลงไม่ได้หรือไม่อยากลง ให้จั่ว 1 ใบ ถ้าใบที่จั่วลงได้ จะลงเลยหรือกดผ่านก็ได้',
    'งีบ: คนถัดไปหลับ ข้ามตา · กลับรถ: เปลี่ยนทิศทางการเล่น (ถ้าเล่น 2 คน คนลงได้เล่นต่ออีกตา)',
    'พริก +2: คนถัดไปต้องรับ 2 ใบ หรือลงพริกของตัวเองทบต่อไปให้คนถัดไป (+4, +6, …) ระหว่างพริกค้าง ลงได้แค่พริก',
    'น้ำสลัด: ลงได้ทุกเมื่อ แล้วเลือกผักที่จะเล่นต่อ',
    'เขย่าชาม: เหมือนน้ำสลัด และทุกคนที่เหลือต้องจั่วคนละ 1 ใบ',
    'ใครทิ้งไพ่หมดมือก่อนชนะ ไม่ต้องประกาศอะไร คนเหลือใบเดียวจะมีป้ายขึ้นให้ทุกคนเห็นเอง',
  ],
  cover: `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="320" height="200" fill="#22b07d"/><circle cx="268" cy="30" r="72" fill="#37c98b"/><circle cx="34" cy="192" r="74" fill="#18965f"/>
<g stroke="#1a1b3a" stroke-width="3.5">
<g transform="translate(112 112) rotate(-20)"><rect x="-34" y="-48" width="68" height="96" rx="11" fill="#fff8ec"/><rect x="-28" y="-42" width="56" height="84" rx="8" fill="none" stroke="#ff5a3c" stroke-width="4"/>
<text x="-22" y="-18" font-family="Noto Sans Thai,sans-serif" font-size="26" font-weight="900" fill="#ff5a3c" stroke="#1a1b3a" stroke-width="1.5">7</text>
<g transform="translate(-14 -8) scale(.62)" stroke-width="0">${ICON.t}</g></g>
<g transform="translate(160 100)"><rect x="-34" y="-48" width="68" height="96" rx="11" fill="#fff8ec"/><rect x="-28" y="-42" width="56" height="84" rx="8" fill="none" stroke="#ffc93c" stroke-width="4"/>
<g transform="translate(-20 -18) scale(.85)" stroke-width="0">${ICON.d}</g></g>
<g transform="translate(208 112) rotate(20)"><rect x="-34" y="-48" width="68" height="96" rx="11" fill="#1a1b3a"/><rect x="-28" y="-42" width="56" height="84" rx="8" fill="none" stroke="#9b5de5" stroke-width="4"/>
<g transform="translate(-19 -22) scale(.8)" stroke-width="0">${ICON.w}</g></g></g>
<g fill="#ffc93c" stroke="#1a1b3a" stroke-width="2"><circle cx="58" cy="52" r="7"/><circle cx="282" cy="168" r="6"/></g>
</svg>`,
  css: `
.sl{display:grid;gap:14px}
.sl-opps{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.sl-opp{position:relative;display:inline-flex;flex:none;align-items:center;gap:6px;min-height:40px;padding:4px 10px 4px 5px;border:2px solid #0d0e2a;border-radius:999px;background:var(--card);color:var(--ink);font-size:14px;font-weight:700;transition:background-color .3s,box-shadow .3s}
.sl-opp.sl-turn{background:var(--sun);color:#1a1b3a;box-shadow:3px 3px 0 #0d0e2a}
.sl-opp.sl-away{opacity:.6}
.sl-dot{display:inline-grid;flex:none;place-items:center;width:24px;height:24px;border:2px solid #0d0e2a;border-radius:50%;background:var(--c);color:var(--t);font-size:12px;font-weight:900}
.sl-oname{max-width:7em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sl-ocount{display:inline-flex;align-items:center;gap:3px;font-variant-numeric:tabular-nums}
.sl-ocount i{display:block;width:12px;height:17px;border:1.5px solid #0d0e2a;border-radius:3px;background:#3d43a8;box-shadow:2px -2px 0 -.5px #272b70,2px -2px 0 1px #0d0e2a}
.sl-one{padding:0 7px;border-radius:999px;background:var(--tomato);color:#1a1b3a;font-size:12px;font-weight:900;animation:sl-beat 1.2s ease-in-out infinite}
@keyframes sl-beat{50%{transform:scale(1.12)}}
.sl-bubble{position:absolute;left:50%;top:-14px;z-index:3;padding:1px 8px;border:2px solid #0d0e2a;border-radius:999px;background:#fff;color:#1a1b3a;font-size:12px;font-weight:900;white-space:nowrap;transform:translateX(-50%);pointer-events:none}
.sl-table{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:16px 34px;padding:18px 12px;border-radius:22px;background:radial-gradient(60% 70% at 50% 45%,rgba(255,255,255,.1),rgba(255,255,255,0) 70%)}
.sl-stack{position:relative;display:grid;justify-items:center;gap:8px}
.sl-stack>small{font-size:13px;color:var(--on-table-soft)}
.sl-deck{position:relative;width:96px;height:137px;padding:0;border:0;background:none;cursor:default}
.sl-deck .sl-card{position:absolute;left:0;top:0}
.sl-deck .sl-card:nth-child(2){transform:translate(-3px,-3px)}
.sl-deck .sl-card:nth-child(3){transform:translate(-6px,-6px)}
.sl-deck.can{cursor:pointer}
.sl-deck.can .sl-card:nth-child(3){box-shadow:0 0 0 3px var(--sun),0 3px 0 #0d0e2a}
@media (hover:hover){.sl-deck.can:hover .sl-card:nth-child(3){transform:translate(-6px,-12px)}}
.sl-pile{position:relative;width:96px;height:137px}
.sl-pile .sl-card{position:absolute;left:0;top:0}
.sl-info{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;width:100%}
.sl-chip{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:3px 12px 3px 6px;border:2px solid #0d0e2a;border-radius:999px;background:var(--card);color:var(--ink);font-size:14px;font-weight:700}
.sl-chip svg{width:24px;height:24px}
.sl-chip.suit{background:var(--sc);color:#0d0e2a}
.sl-chip.suit.p{color:#fff}
.sl-chip.dir svg{transition:transform .5s var(--ease-pop)}
.sl-chip.dir.back svg{transform:scaleX(-1)}
.sl-chip.hot{background:#ff3b1f;color:#fff;animation:sl-beat 1s ease-in-out infinite}
.sl-say{min-height:1.6em;font-size:17px;font-weight:800;text-align:center;color:var(--on-table)}
.sl-me{position:relative;display:grid;gap:8px;padding:12px;border:2px solid #0d0e2a;border-radius:18px;background:rgba(255,255,255,.06)}
.sl-me-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px;color:var(--on-table)}
.sl-me-head b{font-size:16px}
.sl-me-head span{font-size:14px;color:var(--on-table-soft)}
.sl-hand{display:flex;overflow-x:auto;padding:16px 8px 10px;scrollbar-width:thin}
.sl-hand .sl-card{--w:80px;margin-left:-14px;padding:0;cursor:default;transition:transform .3s var(--ease-pop),filter .3s}
.sl-hand .sl-card:first-child{margin-left:0}
.sl-hand .sl-card.ok{cursor:pointer;transform:translateY(-10px);box-shadow:0 0 0 3px var(--sun),0 3px 0 #0d0e2a}
@media (hover:hover){.sl-hand .sl-card.ok:hover{transform:translateY(-18px) rotate(-3deg)}}
.sl-hand .sl-card.no{filter:saturate(.3) brightness(.72)}
.sl-busy{pointer-events:none}
.sl-me.sl-busy .sl-card.ok{transform:none;box-shadow:0 3px 0 #0d0e2a}
.sl-me.sl-busy .sl-acts{opacity:.55}
.sl-hand .sl-card:focus-visible{outline:3px solid #fff;outline-offset:2px;z-index:2}
.sl-empty{padding:10px 4px;color:var(--on-table-soft)}
.sl-acts{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.sl-pick{position:absolute;inset:0;z-index:4;display:grid;place-content:center;gap:12px;padding:12px;border-radius:16px;background:rgba(13,14,42,.9);color:#fff;text-align:center}
.sl-pick-row{display:grid;grid-template-columns:repeat(4,minmax(0,76px));gap:8px;justify-content:center}
.sl-suitbtn{display:grid;justify-items:center;gap:2px;min-height:76px;padding:6px 4px;border:2px solid #0d0e2a;border-radius:14px;background:var(--sc);color:#0d0e2a;font:800 13px/1.2 var(--font);cursor:pointer;box-shadow:3px 3px 0 #0d0e2a}
.sl-suitbtn.p{color:#fff}
.sl-suitbtn svg{width:40px;height:40px}
.sl-log{display:grid;gap:4px;margin:0;padding:10px 14px;list-style:none;border:2px solid #0d0e2a;border-radius:16px;background:var(--card);color:var(--ink);font-size:14px;box-shadow:4px 4px 0 #0d0e2a}
.sl-log li{display:flex;align-items:flex-start;gap:8px}
.sl-log .sl-dot{width:20px;height:20px;margin-top:1px;font-size:10px}
.sl-card{--w:96px;--sc:#8a8fa8;position:relative;display:block;flex:none;width:var(--w);height:calc(var(--w)*1.43);overflow:hidden;border:2px solid #0d0e2a;border-radius:calc(var(--w)*.15);background:#fff8ec;color:#0d0e2a;box-shadow:0 3px 0 #0d0e2a;font-family:var(--font)}
.sl-card::before{content:"";position:absolute;inset:calc(var(--w)*.06);border:calc(var(--w)*.05) solid var(--sc);border-radius:calc(var(--w)*.1)}
.sl-card.s-t{--sc:#ff5a3c}.sl-card.s-c{--sc:#ffc93c}.sl-card.s-g{--sc:#22b07d}.sl-card.s-p{--sc:#9b5de5}
.sl-k{position:absolute;left:calc(var(--w)*.14);top:calc(var(--w)*.1);font-size:calc(var(--w)*.36);font-weight:900;font-stretch:80%;line-height:1;color:var(--sc);-webkit-text-stroke:calc(var(--w)*.028) #0d0e2a;paint-order:stroke fill}
.sl-k2{left:auto;top:auto;right:calc(var(--w)*.14);bottom:calc(var(--w)*.1);transform:rotate(180deg)}
.sl-art{position:absolute;left:50%;top:54%;width:calc(var(--w)*.6);height:calc(var(--w)*.6);transform:translate(-50%,-50%)}
.sl-art svg,.sl-mini svg{display:block;width:100%;height:100%}
.sl-act{top:46%;width:calc(var(--w)*.62);height:calc(var(--w)*.62)}
.sl-mini{position:absolute;left:calc(var(--w)*.12);top:calc(var(--w)*.12);width:calc(var(--w)*.26);height:calc(var(--w)*.26)}
.sl-lbl{position:absolute;left:0;right:0;bottom:calc(var(--w)*.13);font-size:calc(var(--w)*.17);font-weight:800;line-height:1;text-align:center}
.sl-card.sl-wild{background:conic-gradient(from 45deg,#ff5a3c 0 25%,#ffc93c 0 50%,#22b07d 0 75%,#9b5de5 0);color:#fff}
.sl-card.sl-wild::before{inset:calc(var(--w)*.08);border:0;background:#1a1b3a;box-shadow:inset 0 0 0 calc(var(--w)*.05) var(--pick,transparent)}
.sl-card.sl-wild .sl-art{top:46%}
.sl-card.sl-back{background:#3d43a8}
.sl-card.sl-back::before{border:calc(var(--w)*.035) dashed rgba(255,255,255,.45);background:repeating-linear-gradient(45deg,rgba(255,255,255,.07) 0 6px,rgba(255,255,255,0) 6px 12px)}
.sl-emblem{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:2px}
.sl-emblem svg{width:calc(var(--w)*.5);height:calc(var(--w)*.5)}
.sl-emblem b{color:#fff;font-size:calc(var(--w)*.15);font-weight:900}
.sl-fly{--w:96px}
@media (max-width:700px){
.sl-opps{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;scrollbar-width:none;margin-inline:calc(-1*clamp(14px,3vw,28px));padding:14px clamp(14px,3vw,28px) 4px}
.sl-opps::-webkit-scrollbar{display:none}
.sl-table{gap:12px 22px;padding:10px 4px}
.sl-deck,.sl-pile{width:84px;height:120px}
.sl-deck .sl-card,.sl-pile .sl-card,.sl-fly{--w:84px}
.sl-hand .sl-card{--w:60px;margin-left:-18px}
.sl-say{font-size:16px}
}
`,

  setup({ players, random }) {
    const n = players.length;
    let deck = shuffle(buildDeck(), random);
    const per = n > 6 ? 6 : 7;
    const hands = players.map(() => []);
    for (let k = 0; k < per; k++) for (let i = 0; i < n; i++) hands[i].push(deck.pop());
    // ใบเปิดกองต้องเป็นไพ่เลข ใบพิเศษที่โผล่มาให้สอดไว้ใต้กอง
    const moved = [];
    let top = deck.pop();
    while (!isNumber(top)) { moved.push(top); top = deck.pop(); }
    deck = moved.concat(deck);
    return { deck, pile: [top], hands, turn: 0, dir: 1, suit: suitOf(top), pending: 0, drawn: null, last: { type: 'start', card: top }, log: [] };
  },

  turn(s) { return s.winner != null ? [] : s.turn; },

  move(s, m, { seat, players, random }) {
    if (s.winner != null) throw new Error('เกมจบแล้ว');
    if (seat !== s.turn) throw new Error('ยังไม่ถึงตาคุณ');
    const n = players.length;
    const hand = s.hands[seat];
    const step = k => (((seat + s.dir * k) % n) + n) % n;
    const e = { seat };
    const type = m && m.type;
    if (type === 'play') {
      const card = m.card;
      const at = hand.indexOf(card);
      if (at < 0) throw new Error('ไม่มีไพ่ใบนี้ในมือ');
      if (s.drawn && card !== s.drawn.card) throw new Error('จั่วแล้ว ลงได้เฉพาะใบที่เพิ่งจั่ว หรือกดผ่าน');
      if (!canPlay(s, card)) {
        throw new Error(s.pending ? 'พริกค้างอยู่ ต้องลงพริกต่อ หรือกดรับไพ่' : 'ใบนี้ลงไม่ได้ ต้องเป็นผักเดียวกันหรือเลขเดียวกับใบบนสุด');
      }
      if (isWild(card) && !SUITS.includes(m.suit)) throw new Error('เลือกผักที่จะเล่นต่อก่อน');
      hand.splice(at, 1);
      s.pile.push(card);
      s.suit = isWild(card) ? m.suit : suitOf(card);
      s.drawn = null;
      Object.assign(e, { type: 'play', card, suit: s.suit });
      if (!hand.length) {
        s.winner = seat;
        e.win = true;
      } else {
        const f = faceOf(card);
        if (f === 's') { e.skip = step(1); s.turn = step(2); }
        else if (f === 'r') { s.dir = -s.dir; e.reverse = true; s.turn = n === 2 ? seat : step(1); }
        else if (f === 'd') { s.pending += 2; e.pending = s.pending; s.turn = step(1); }
        else if (f === 'x') {
          e.shake = [];
          for (let k = 1; k < n; k++) { const j = step(k); if (drawCards(s, j, 1, random).length) e.shake.push(j); }
          s.turn = step(1);
        } else s.turn = step(1);
        if (hand.length === 1) e.one = true;
      }
    } else if (type === 'draw') {
      if (s.pending) throw new Error('พริกค้างอยู่ ต้องลงพริกต่อ หรือกดรับไพ่');
      if (s.drawn) throw new Error('จั่วไปแล้ว ลงใบนั้นหรือกดผ่าน');
      const got = drawCards(s, seat, 1, random);
      Object.assign(e, { type: 'draw', count: got.length });
      if (got.length && canPlay(s, got[0])) { s.drawn = { seat, card: got[0] }; e.playable = true; }
      else s.turn = step(1);
    } else if (type === 'pass') {
      if (!s.drawn) throw new Error('ต้องจั่วก่อนถึงจะผ่านได้');
      s.drawn = null;
      e.type = 'pass';
      s.turn = step(1);
    } else if (type === 'take') {
      if (!s.pending) throw new Error('ไม่มีพริกให้รับ');
      const got = drawCards(s, seat, s.pending, random);
      Object.assign(e, { type: 'take', count: got.length });
      s.pending = 0;
      s.turn = step(1);
    } else {
      throw new Error('คำสั่งนี้ใช้ในเกมนี้ไม่ได้');
    }
    s.last = e;
    s.log = [e].concat(s.log || []).slice(0, 6);
    return s;
  },

  result(s) {
    return s.winner == null ? null : { winners: [s.winner], message: 'ทิ้งไพ่หมดมือเป็นคนแรก' };
  },

  // ซ่อนไพ่: เห็นไพ่ในมือตัวเองเท่านั้น คนอื่นเห็นแค่จำนวนใบ
  view(s, seat) {
    const v = Object.assign({}, s);
    v.deck = s.deck.length;
    v.pileCount = s.pile.length;
    v.pile = s.pile.slice(-3);
    v.hands = s.hands.map((hand, i) => (i === seat ? hand.slice() : hand.length));
    v.drawn = s.drawn ? (s.drawn.seat === seat ? s.drawn : { seat: s.drawn.seat }) : null;
    return v;
  },

  // ใช้ตอนเจ้าของห้องกด "เล่นแทน" คนที่หลุด
  autoMove(s, seat) {
    const hand = s.hands[seat];
    const play = c => (isWild(c) ? { type: 'play', card: c, suit: bestSuit(hand.filter(x => x !== c)) } : { type: 'play', card: c });
    if (s.pending > 0) {
      const chili = hand.find(c => faceOf(c) === 'd');
      return chili ? play(chili) : { type: 'take' };
    }
    if (s.drawn && s.drawn.seat === seat) return canPlay(s, s.drawn.card) ? play(s.drawn.card) : { type: 'pass' };
    const ok = hand.filter(c => canPlay(s, c)).sort((a, b) => Number(isWild(a)) - Number(isWild(b)));
    return ok.length ? play(ok[0]) : { type: 'draw' };
  },

  render(el, ctx) {
    const { state: s, prev, players, h, fx, myTurn, finished } = ctx;
    const me = ctx.seat;
    const n = players.length;
    const mine = Array.isArray(s.hands[me]) ? s.hands[me] : null;
    const motion = !fx.reduced();
    const fresh = !!(prev && s.last) && ctx.prevMoves !== ctx.moves;
    const e = fresh ? s.last : null;
    const now = performance.now();
    let dur = 0;
    if (e && motion) {
      if (e.type === 'play') dur = FLY + 420 + (e.shake ? e.shake.length * 90 + FLY : 0);
      else if (e.type === 'draw') dur = e.count ? FLY + 200 : 0;
      else if (e.type === 'take') dur = e.count * 110 + FLY + 200;
      if (dur) { ctx.suspense(dur); busyUntil = now + dur; }
    }
    // ระหว่างไพ่บิน กดอะไรไม่ได้ชั่วคราว (ปลดเองด้วย timer เสมอ จึงไม่มีทางค้าง)
    const busyMs = Math.max(0, busyUntil - now);
    const busy = busyMs > 40;
    const top = s.pile[s.pile.length - 1];
    const ink = c => (c === '#f3eee0' || c === '#ffc93c' ? '#0d0e2a' : c === '#a8643b' ? '#fff' : '#0d0e2a');
    const dot = i => h('span', { class: 'sl-dot', style: { '--c': players[i].color, '--t': ink(players[i].color) }, 'aria-hidden': 'true' }, String(i + 1));
    const card = (c, opts = {}) => {
      const st = suitOf(c);
      const cls = 'sl-card' + (st ? ' s-' + st : ' sl-wild') + (opts.cls ? ' ' + opts.cls : '');
      return h(opts.tag || 'div', Object.assign({ class: cls, html: faceHtml(c), 'aria-label': cardName(c) },
        opts.pick && !st ? { style: { '--pick': SUIT[opts.pick].color } } : {}, opts.attrs || {}));
    };
    const back = (cls = '') => h('span', { class: 'sl-card sl-back' + (cls ? ' ' + cls : ''), html: BACK, 'aria-hidden': 'true' });

    // ---- คนอื่นรอบโต๊ะ (เรียงตามลำดับตาถัดจากเรา) ----
    const badges = new Map();
    const order = [];
    for (let k = 1; k <= n; k++) { const j = me >= 0 ? (me + k) % n : k - 1; if (j !== me) order.push(j); }
    const opps = h('div', { class: 'sl-opps' }, order.map(j => {
      const count = Array.isArray(s.hands[j]) ? s.hands[j].length : s.hands[j];
      const b = h('div', { class: 'sl-opp' + (!finished && j === s.turn && !busy ? ' sl-turn' : '') + (players[j].online ? '' : ' sl-away') },
        dot(j), h('span', { class: 'sl-oname' }, players[j].name),
        h('span', { class: 'sl-ocount', 'aria-label': `${count} ใบ` }, h('i', { 'aria-hidden': 'true' }), String(count)),
        count === 1 && !finished ? h('span', { class: 'sl-one' }, 'เหลือ 1!') : null);
      badges.set(j, b);
      return b;
    }));

    // ---- กลางโต๊ะ: กองจั่ว กองทิ้ง ผักตอนนี้ ทิศทาง พริกค้าง ----
    const canDraw = myTurn && !finished && !s.pending && !(s.drawn && s.drawn.card);
    const deck = h('button', {
      class: 'sl-deck' + (canDraw ? ' can' : ''), type: 'button', disabled: !canDraw, 'aria-label': `กองจั่ว เหลือ ${s.deck} ใบ` + (canDraw ? ' แตะเพื่อจั่ว' : ''),
      onclick: () => { if (canDraw) { lock(); ctx.send({ type: 'draw' }); } },
    }, back(), back(), back());
    const rot = k => ((((s.pileCount || s.pile.length) - k) * 37) % 17) - 8;
    const pileCards = s.pile.map((c, i) => {
      const depth = s.pile.length - 1 - i;
      const el2 = card(c, { cls: depth ? 'sl-under' : 'sl-top', pick: depth ? null : s.suit });
      el2.style.transform = `rotate(${rot(depth)}deg)`;
      return el2;
    });
    const topEl = pileCards[pileCards.length - 1];
    const suitInfo = SUIT[s.suit];
    const suitChip = h('span', { class: 'sl-chip suit ' + s.suit, style: { '--sc': suitInfo.color }, html: svg(ICON[s.suit]) + `<span>ตอนนี้: ${suitInfo.name}</span>` });
    const dirChip = h('span', { class: 'sl-chip dir' + (s.dir < 0 ? ' back' : ''), html: svg(ICON.r.replace(/var\(--sc\)/g, '#3a86ff')) + `<span>${s.dir > 0 ? 'เวียนตามลำดับ' : 'เวียนย้อนกลับ'}</span>` });
    const hot = s.pending ? h('span', { class: 'sl-chip hot', html: svg(ICON.d.replace('+2', '')) + `<span>พริกค้าง +${s.pending}</span>` }) : null;
    const table = h('div', { class: 'sl-table' },
      h('div', { class: 'sl-stack' }, deck, h('small', {}, `กองจั่ว ${s.deck} ใบ`)),
      h('div', { class: 'sl-stack' }, h('div', { class: 'sl-pile' }, pileCards), h('small', {}, 'กองทิ้ง')),
      h('div', { class: 'sl-info' }, suitChip, dirChip, hot));

    const say = h('p', { class: 'sl-say', role: 'status' }, eventText(s.last, players));

    // ---- ไพ่ในมือเรา ----
    let meBox = null;
    const handEls = [];
    let lock = () => {};
    if (mine) {
      const sorted = mine.slice().sort((a, b) => sortKey(a) - sortKey(b));
      const prevMine = prev && Array.isArray(prev.hands && prev.hands[me]) ? prev.hands[me] : null;
      const fresh2 = e && prevMine ? multisetAdded(mine, prevMine) : [];
      const mustDrawn = s.drawn && s.drawn.card ? s.drawn.card : null;
      const live = myTurn && !finished;
      const pick = h('div', { class: 'sl-pick', hidden: true });
      const hand = h('div', { class: 'sl-hand', role: 'group', 'aria-label': 'ไพ่ในมือคุณ' });
      sorted.forEach(c => {
        const ok = live && (mustDrawn ? c === mustDrawn : canPlay(s, c));
        const b = card(c, {
          tag: 'button', cls: live ? (ok ? 'ok' : 'no') : '',
          attrs: { type: 'button', disabled: !ok, 'aria-label': cardName(c) + (ok ? ' (ลงได้)' : '') },
        });
        b.addEventListener('click', () => {
          if (!ok) return;
          launch = { card: c, rect: b.getBoundingClientRect() };
          if (isWild(c)) { openPick(c); return; }
          lock();
          ctx.send({ type: 'play', card: c });
        });
        const k = fresh2.indexOf(c);
        if (k >= 0) { fresh2.splice(k, 1); b.dataset.fresh = '1'; }
        handEls.push(b);
        hand.append(b);
      });
      const openPick = c => {
        pick.replaceChildren(
          h('b', {}, `ลง${WILD[c]} แล้วให้เล่นต่อด้วยผักอะไร?`),
          h('div', { class: 'sl-pick-row' }, SUITS.map(st => h('button', {
            class: 'sl-suitbtn ' + st, type: 'button', style: { '--sc': SUIT[st].color }, html: svg(ICON[st]) + `<span>${SUIT[st].name}</span>`,
            onclick: () => { lock(); ctx.send({ type: 'play', card: c, suit: st }); },
          }))),
          h('button', { class: 'btn ghost light', type: 'button', onclick: () => { pick.hidden = true; } }, 'ยังไม่ลง'));
        pick.hidden = false;
        const firstBtn = pick.querySelector('.sl-suitbtn');
        if (firstBtn) firstBtn.focus();
      };
      const acts = [];
      if (live && s.pending) acts.push(h('button', { class: 'btn primary', type: 'button', 'data-burst': '', onclick: () => { lock(); ctx.send({ type: 'take' }); } }, `รับพริก ${s.pending} ใบ`));
      else if (live && mustDrawn) acts.push(h('button', { class: 'btn', type: 'button', onclick: () => { lock(); ctx.send({ type: 'pass' }); } }, 'ผ่าน ไม่ลงใบนี้'));
      else if (live) acts.push(h('button', { class: 'btn sun', type: 'button', onclick: () => { lock(); ctx.send({ type: 'draw' }); } }, 'จั่ว 1 ใบ'));
      const hint = !live ? '' : s.pending ? 'ลงพริกทบต่อได้ หรือรับไพ่' : mustDrawn ? 'ใบที่จั่วมาลงได้ จะลงเลยหรือผ่านก็ได้' : 'แตะไพ่ที่ยกขึ้นเพื่อลง';
      meBox = h('section', { class: 'sl-me' },
        h('div', { class: 'sl-me-head' }, h('b', {}, `ไพ่ในมือคุณ ${mine.length} ใบ`), hint ? h('span', {}, hint) : null),
        sorted.length ? hand : h('p', { class: 'sl-empty' }, 'ไม่มีไพ่ในมือแล้ว'),
        acts.length ? h('div', { class: 'sl-acts' }, acts) : null,
        pick);
      lock = () => {
        handEls.forEach(b => { b.disabled = true; });
        meBox.querySelectorAll('.sl-acts button').forEach(b => { b.disabled = true; });
        deck.disabled = true;
        pick.hidden = true;
      };
    }

    const lines = (s.log || []).slice(0, 5).map(ev2 => h('li', {}, ev2.seat != null ? dot(ev2.seat) : null, h('span', {}, eventText(ev2, players))));
    const log = lines.length ? h('ul', { class: 'sl-log', 'aria-label': 'เกิดอะไรขึ้นบ้าง' }, lines) : null;

    el.append(h('div', { class: 'sl' }, opps, table, say, meBox, log));
    if (busy) {
      const held = [deck, meBox].filter(Boolean);
      held.forEach(x => { x.classList.add('sl-busy'); x.inert = true; });
      setTimeout(() => held.forEach(x => { x.classList.remove('sl-busy'); x.inert = false; }), busyMs);
    }

    // ---- ภาพเคลื่อนไหวของการเดินล่าสุด ----
    if (!e || !motion) return;
    const target = j => (j === me && meBox ? meBox : badges.get(j) || deck);
    const bubble = (j, text) => {
      const host = j === me && meBox ? meBox.querySelector('.sl-me-head') : badges.get(j);
      if (!host) return;
      const b = h('span', { class: 'sl-bubble' }, text);
      host.append(b);
      fx.pop(b, { from: 0.3 });
      setTimeout(() => b.remove(), 1700);
    };
    const flyBack = (to, delay) => setTimeout(() => {
      if (!deck.isConnected) return;
      fx.flyTo(deck, to, back('sl-fly'), { duration: FLY, arc: -50 }).then(() => { if (to.isConnected) fx.bump(to, { scale: 1.12 }); });
    }, delay);
    ctx.after(() => {
      if (e.type === 'play') {
        const from = e.seat === me && launch && launch.card === e.card ? launch.rect : badges.get(e.seat) || deck;
        launch = null;
        topEl.style.visibility = 'hidden';
        sfx.play('card');
        fx.flyTo(from, topEl, card(e.card, { cls: 'sl-fly', pick: e.suit }), { duration: FLY, arc: -70 }).then(() => {
          if (!topEl.isConnected) return;
          topEl.style.visibility = '';
          fx.pop(topEl, { from: 0.82 });
          const f = faceOf(e.card);
          sfx.play(f === 'd' ? 'spicy' : f === 'w' || f === 'x' ? 'magic' : f === 's' || f === 'r' ? 'zap' : 'pop');
          if (e.one) setTimeout(() => sfx.play('alert'), 260);
          if (f === 's') bubble(e.skip, 'หลับ zZ');
          if (f === 'r') fx.animate(dirChip.querySelector('svg'), [{ rotate: '0deg' }, { rotate: (s.dir > 0 ? 360 : -360) + 'deg' }], { duration: 650, easing: fx.ease.out });
          if (f === 'd') {
            fx.burstFrom(topEl, { count: 22, colors: ['#ff3b1f', '#ff8a3c', '#ffc93c'], speed: 1.1 });
            if (hot) fx.pop(hot, { from: 0.5 });
            bubble(s.turn, `+${e.pending}`);
          }
          if (f === 'w' || f === 'x') { fx.burstFrom(topEl, { count: 26, colors: ['#ff5a3c', '#ffc93c', '#22b07d', '#9b5de5'], speed: 1.15 }); fx.pop(suitChip, { from: 0.5 }); }
          if (f === 'x') { fx.shake(topEl, { px: 6 }); (e.shake || []).forEach((j, k) => flyBack(target(j), k * 90)); }
          if (e.one) { const b = badges.get(e.seat); if (b) fx.burstFrom(b, { count: 16, colors: ['#ff5a3c', '#ffc93c', '#ffffff'] }); }
          if (e.seat === me && f !== 'x') fx.haptic(15);
        });
      } else if (e.type === 'draw' || e.type === 'take') {
        const count = e.count || 0;
        const mineNew = e.seat === me ? handEls.filter(b => b.dataset.fresh) : [];
        mineNew.forEach(b => { b.style.visibility = 'hidden'; });
        for (let k = 0; k < count; k++) {
          const to = mineNew[k] || target(e.seat);
          setTimeout(() => {
            if (!deck.isConnected) return;
            sfx.play('draw');
            fx.flyTo(deck, to, back('sl-fly'), { duration: FLY, arc: -60 }).then(() => {
              if (!to.isConnected) return;
              if (mineNew[k]) { to.style.visibility = ''; fx.pop(to, { from: 0.6 }); } else fx.bump(to, { scale: 1.12 });
            });
          }, k * 110);
        }
        if (e.type === 'take') { sfx.play('error'); fx.shake(say, { px: 5 }); if (e.seat === me) fx.haptic([30, 40, 30]); }
      }
    });
  },
};
