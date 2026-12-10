// THE LAST AGE: วางแผนอาณาจักรในโลก ELYNDRA ทุกคนเล่นพร้อมกัน 12 รอบ
// กติกาทั้งหมดอยู่ใน ./last-age/engine.js ไฟล์นี้ห่อ engine ให้เข้ากับระบบห้องของฮับ และวาดหน้าจอ
import * as E from './last-age/engine.js';
import {
  TRIBES, RESOURCES, RESOURCE_LABELS, BUILDINGS, BUILDING_TYPES, MAX_LEVEL, AP_PER_ROUND, MARKET,
  ACTIONS, SCORE, MAX_SCORE, ROUND_SECONDS, PLAYERS, MIN_PLAYERS, describePerks,
} from './last-age/rules.js';
import { TECH_BY_ID, EVENT_BY_ID, ACTION_BY_ID, CHAPTERS, FINAL_MESSAGE, RANK_TITLES, describeStory } from './last-age/cards.js';
import { LOOK, boardSvg, eventArt, storyArt, buildingArt, emblem } from './last-age/art.js';
import { sfx } from '../sfx.js';
import { techCard, tribeCard, actionCard, describeAction, CARD_CSS } from './last-age/art-cards.js';
import { portrait } from './last-age/art-herald.js';
import { MASTER, MESSENGERS, roundBrief, tutorialSteps, speechText } from './last-age/narrator.js';

const ROUND_MS = ROUND_SECONDS * 1000;
const key = seat => 'p' + seat;
const seatOf = k => Number(String(k).slice(1));
const SCORED = ['city', 'economy', 'technology', 'military', 'diplomacy', 'quests'];


const ICON = {
  gold: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="#f2c94c" stroke="#7a5a10" stroke-width="1.2"/><path d="M8 4.6v6.8M6 6.4h3.2a1.2 1.2 0 0 1 0 2.4H6.8a1.2 1.2 0 0 0 0 2.4H10" fill="none" stroke="#7a5a10" stroke-width="1.1"/></svg>',
  food: '<svg viewBox="0 0 16 16"><path d="M8 15V6" stroke="#5c7a2b" stroke-width="1.4"/><ellipse cx="8" cy="4" rx="1.8" ry="2.6" fill="#c7d96b"/><ellipse cx="5.4" cy="7.4" rx="1.6" ry="2.4" transform="rotate(-30 5.4 7.4)" fill="#a8c94f"/><ellipse cx="10.6" cy="7.4" rx="1.6" ry="2.4" transform="rotate(30 10.6 7.4)" fill="#a8c94f"/><ellipse cx="5.6" cy="11" rx="1.5" ry="2.2" transform="rotate(-30 5.6 11)" fill="#8bb33e"/><ellipse cx="10.4" cy="11" rx="1.5" ry="2.2" transform="rotate(30 10.4 11)" fill="#8bb33e"/></svg>',
  wood: '<svg viewBox="0 0 16 16"><rect x="1.5" y="5" width="11" height="6.5" rx="1.5" fill="#a0703c" stroke="#5a3a18" stroke-width="1"/><ellipse cx="12.5" cy="8.25" rx="2.4" ry="3.25" fill="#d9a86a" stroke="#5a3a18" stroke-width="1"/><ellipse cx="12.5" cy="8.25" rx="1" ry="1.4" fill="none" stroke="#5a3a18" stroke-width=".8"/></svg>',
  materials: '<svg viewBox="0 0 16 16"><path d="M2 11.5 5 4h6l3 7.5-3 2.5H5z" fill="#aab2c4" stroke="#4a5266" stroke-width="1.1" stroke-linejoin="round"/><path d="M5 4l1.5 5h3L11 4M6.5 9 5 14M9.5 9l1.5 5" fill="none" stroke="#4a5266" stroke-width=".8"/></svg>',
  knowledge: '<svg viewBox="0 0 16 16"><path d="M8 4c-1.8-1.2-4-1.4-6-1v10c2-.4 4.2-.2 6 1 1.8-1.2 4-1.4 6-1V3c-2-.4-4.2-.2-6 1z" fill="#7fb3ff" stroke="#24467a" stroke-width="1.1" stroke-linejoin="round"/><path d="M8 4v10" stroke="#24467a" stroke-width="1"/></svg>',
  influence: '<svg viewBox="0 0 16 16"><path d="M8 1.5l1.9 4 4.4.5-3.3 3 .9 4.4L8 11.2l-3.9 2.2.9-4.4-3.3-3 4.4-.5z" fill="#e58bd6" stroke="#6e2a63" stroke-width="1.1" stroke-linejoin="round"/></svg>',
};

const ACTION_TEXT = {
  research: (p, m) => `จั่วการ์ดเทค 1 ใบ +${SCORE.technology.perTech} คะแนนเทคโนโลยี (เหลือ ${p.deck.length} ใบ)`,
  envoy: () => `+${SCORE.diplomacy.perEnvoy} คะแนนการทูต`,
  fortify: (p, m) => `+${SCORE.military.perFort + m.fortifyBonus} คะแนนทหาร`,
  expedition: p => `โอกาสพบโบราณวัตถุ ${Math.round(E.expeditionChance(p) * 100)}% (+${SCORE.quests.perRelic} คะแนนภารกิจ) รู้ผลตอนจบรอบ`,
};
const ACTION_CAT = { research: 'technology', envoy: 'diplomacy', fortify: 'military', expedition: 'quests' };

// สถานะหน้าจอที่ต้องอยู่ข้ามการวาดใหม่ (ไม่ได้เก็บในฐานข้อมูล)
const ui = { tab: null, picking: null, focus: null, endSeen: null, give: 'wood', get: 'gold', herald: true, heraldRound: null, spoken: null, warned: null };
const TUTORIAL_MS = 5 * 60 * 1000;
let ticker = null;
let timeoutSent = '';
let H = null;

const look = id => LOOK[id] || { th: id, color: '#888', mark: '?' };
const mmss = ms => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

function resolveRound(state) {
  E.advanceRound(state);
  state.deadline = state.phase === 'plan' ? Date.now() + ROUND_MS : null;
}

// เสียงตามสิ่งที่เปลี่ยนไปจากครั้งก่อนที่จอนี้วาด
function playSounds(prev, s, mk) {
  if (!prev || prev === s) return;
  if (prev.round !== s.round || prev.phase !== s.phase) {
    sfx.play(s.phase === 'end' ? 'epic' : 'gong');
    const relic = (s.log || []).some(e => e.round === prev.round && e.seat === mk && e.kind === 'relic');
    if (relic) setTimeout(() => sfx.play('sparkle'), 700);
    else if (s.phase === 'plan' && s.players[mk] && !s.players[mk].hidden) setTimeout(() => sfx.play('draw'), 650);
    return;
  }
  const a = prev.players && prev.players[mk];
  const b = s.players[mk];
  // จอเพิ่งสลับไปดูเผ่าอื่น (โหมดทดสอบเล่นแทน) ไม่ต้องเล่นเสียงจากการเทียบข้ามมุมมอง
  if (a && a.hidden) return;
  if (a && b && !b.hidden) {
    const lv = p => p.slots.reduce((n, x) => n + (x ? x.level : 0), 0);
    if (b.playedAction && b.playedAction !== a.playedAction) sfx.play('magic');
    else if (lv(b) > lv(a)) sfx.play('hammer');
    else if (b.techs.length > a.techs.length) sfx.play('page');
    else if (b.points.diplomacy > a.points.diplomacy) sfx.play('horn');
    else if (b.points.military > a.points.military) sfx.play('thud');
    else if (b.expeditions > a.expeditions) sfx.play('march');
    else if (b.trades > a.trades) sfx.play('coins');
    else if (b.eventChoice !== a.eventChoice) sfx.play('card');
    else if (b.focus !== a.focus) sfx.play('pop');
  }
  const readyCount = v => Object.keys(v.ready || {}).filter(k => v.ready[k]).length;
  if (!(prev.ready || {})[mk] && (s.ready || {})[mk]) sfx.play('bell');
  else if (readyCount(s) > readyCount(prev)) sfx.play('tick');
}

function publicScore(p) {
  const sc = E.score(p);
  if (p.hidden) sc.total -= sc.categories.economy;
  return sc;
}

function chip(r, text) {
  return H('span', { class: 'la-chip', title: RESOURCE_LABELS[r] },
    H('i', { class: 'la-ico', 'aria-hidden': 'true', html: ICON[r] }),
    H('span', {}, String(text)),
    H('span', { class: 'sr-only' }, RESOURCE_LABELS[r]));
}

const chips = (obj, sign = '') => Object.entries(obj || {}).filter(([, n]) => n).map(([r, n]) => chip(r, sign + n));

function effectParts(c) {
  const parts = [];
  if (c.cost && Object.keys(c.cost).length) parts.push(H('span', { class: 'la-eff' }, 'จ่าย ', chips(c.cost)));
  if (c.gain) parts.push(H('span', { class: 'la-eff' }, 'ได้ ', chips(c.gain, '+')));
  if (c.loss) parts.push(H('span', { class: 'la-eff bad' }, 'เสีย ', chips(c.loss, '−')));
  if (c.points) {
    for (const [cat, n] of Object.entries(c.points)) parts.push(H('span', { class: 'la-eff' }, `คะแนน${SCORE[cat].label} +${n}`));
  }
  if (!parts.length) parts.push(H('span', { class: 'la-eff' }, 'ไม่มีผล'));
  return parts;
}

const game = {
  id: 'lastage',
  name: 'THE LAST AGE',
  tagline: '7 เผ่าแห่ง ELYNDRA สร้างเมือง วิจัย สำรวจ แข่งคะแนน 12 รอบ ทุกคนเล่นพร้อมกัน',
  color: '#1d1b3a',
  minPlayers: MIN_PLAYERS,
  maxPlayers: PLAYERS,
  rules: [
    `ออกแบบสำหรับ 7 คน (เล่นได้ ${MIN_PLAYERS}–${PLAYERS} คน) แต่ละคนได้ 1 เผ่าแบบสุ่ม แต่ละเผ่ามีความสามารถต่างกัน`,
    `ทุกคนเล่นพร้อมกัน ไม่ต้องรอตา รอบละไม่เกิน ${ROUND_SECONDS / 60} นาที รวม 12 รอบ`,
    'ผู้ดำเนินเกม (เอลดริน) สอนวิธีเล่นตอนเริ่ม และผู้ส่งสารประจำเผ่ารายงานผลกับแนะนำทุกรอบ รอบแรกได้เวลาเพิ่ม 5 นาที',
    'ต้นรอบเปิดการ์ดเนื้อเรื่อง 1 ใบ (12 บทของ Season 1) มีผลกับทุกเผ่าทันที',
    'ต้นรอบเปิดการ์ดโลก 1 ใบจากสำรับ 18 ใบ ไม่ซ้ำกันทั้งเกม ทุกเผ่าเลือกตอบเอง ถ้าไม่เลือกจะได้ตัวเลือกสุดท้าย',
    'ทุกเผ่าถือการ์ดปฏิบัติการ 3 ใบ เล่นได้รอบละ 1 ใบโดยไม่ใช้ AP จบรอบจั่วเติมจนครบ 3 ใบ',
    `แต่ละรอบมี ${AP_PER_ROUND} AP ใช้ 1 AP ต่อคำสั่ง: สร้างหรืออัปเกรดอาคาร วิจัย ส่งทูต สร้างป้อม หรือออกสำรวจ`,
    `แลกของกับตลาดได้ ${MARKET.rate}:1 ไม่ใช้ AP แลกได้ ${MARKET.tradesPerRound} ครั้งต่อรอบ`,
    'กด "พร้อมแล้ว" เมื่อสั่งเสร็จ ทุกคนพร้อมหรือหมดเวลา ระบบจะประมวลผลการ์ดโลก การสำรวจ และผลผลิต',
    'จบรอบที่ 12 นับคะแนน 6 หมวด แต่ละหมวดมีเพดาน เก็บเต็มทุกหมวดไม่ทัน ต้องเลือกทางถนัด คะแนนเท่ากันให้ดูทองที่เหลือ',
    'ทรัพยากรและการ์ดในมือของเผ่าอื่นเป็นความลับ เห็นได้แค่อาคาร คะแนนที่เปิดเผย และการ์ดที่เล่นไปเมื่อรอบก่อน',
  ],
  cover: `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="320" height="200" fill="#15133a"/>
<circle cx="262" cy="40" r="18" fill="#f3e7b5"/><circle cx="270" cy="34" r="15" fill="#15133a"/>
<circle cx="60" cy="30" r="1.6" fill="#f3e7b5"/><circle cx="120" cy="18" r="1.3" fill="#f3e7b5"/><circle cx="210" cy="64" r="1.4" fill="#f3e7b5"/>
<ellipse cx="160" cy="112" rx="88" ry="54" fill="#efe3c4" stroke="#c9a227" stroke-width="3"/>
<circle cx="160" cy="112" r="16" fill="#1d1b3a" stroke="#c9a227" stroke-width="2.5"/>
<circle cx="160" cy="112" r="6" fill="#7fb3ff"/>
<g stroke="#2b1f1a" stroke-width="1.5">
<circle cx="160" cy="68" r="9" fill="#4a7d3a"/><circle cx="222" cy="82" r="9" fill="#b5651d"/><circle cx="238" cy="122" r="9" fill="#2f6fb3"/>
<circle cx="196" cy="155" r="9" fill="#5b3fa0"/><circle cx="124" cy="155" r="9" fill="#c0392b"/><circle cx="82" cy="122" r="9" fill="#1aa3a3"/><circle cx="98" cy="82" r="9" fill="#c9a227"/>
</g>
<text x="160" y="190" text-anchor="middle" font-family="Noto Sans Thai, sans-serif" font-weight="900" font-size="22" letter-spacing="3" fill="#f3e7b5">THE LAST AGE</text>
</svg>`,
  css: `
.la{--la-ink:#f3e7b5;--la-soft:#c9c3a3;--la-panel:#15133a;--la-raise:#211e4a;--la-gold:#c9a227;--la-line:rgba(201,162,39,.45);display:grid;gap:14px;color:#ece8ff;text-align:left}
.la.la-busy button{pointer-events:none;opacity:.85}
.la h3{font-size:17px;color:var(--la-ink)}
.la-head{display:grid;grid-template-columns:auto 1fr auto;gap:4px 12px;align-items:center;padding:10px 14px;border:1.5px solid var(--la-line);border-radius:14px;background:var(--la-panel)}
.la-round{font-weight:900;font-size:15px;color:var(--la-ink);white-space:nowrap}
.la-chapter{display:grid;line-height:1.35}.la-chapter b{color:var(--la-ink);font-size:15px}.la-chapter span{font-size:13px;color:var(--la-soft)}
.la-timer{font-variant-numeric:tabular-nums;font-weight:800;padding:4px 12px;border-radius:999px;background:#2a2656;color:var(--la-ink);white-space:nowrap}
.la-timer.low{background:#8a2020;color:#fff}
@media (max-width:540px){.la-head{grid-template-columns:1fr auto}.la-chapter{grid-column:1/-1;order:3}}
.la-tabs{display:flex;gap:6px;padding:5px;border-radius:14px;border:1.5px solid var(--la-line);background:var(--la-panel)}
.la-tab{position:relative;flex:1;min-height:44px;border:0;border-radius:10px;background:transparent;color:var(--la-soft);font-weight:800;cursor:pointer}
.la-tab.on{background:var(--la-gold);color:#1d1b3a}
.la-badge{position:absolute;top:7px;right:9px;width:9px;height:9px;border-radius:50%;background:#ff5a3c;box-shadow:0 0 0 2px var(--la-panel)}
.la-grid{display:grid;gap:14px}
@media (min-width:780px){.la-grid.two{grid-template-columns:1.15fr 1fr;align-items:start}}
.la-card{display:grid;gap:10px;padding:14px;border:1.5px solid var(--la-line);border-radius:14px;background:var(--la-panel)}
.la-kicker{font-size:12px;font-weight:800;letter-spacing:.04em;color:var(--la-gold)}
.la-soft{font-size:14px;color:var(--la-soft)}
.la-warn{font-size:13px;color:#ffb4a8}
.la-map{display:block;width:100%;height:auto;border-radius:14px;border:2px solid #8c6d1a}
.la-chip{display:inline-flex;align-items:center;gap:3px;margin:1px 2px;padding:1px 8px 1px 5px;border-radius:999px;background:rgba(255,255,255,.1);font-size:13px;font-weight:800;white-space:nowrap;vertical-align:middle}
.la-ico svg{display:block;width:15px;height:15px}
.la-event{position:relative;display:grid;gap:8px;padding:10px;border:2px solid #c9a227;border-radius:14px;background:linear-gradient(160deg,#241f55,#0f0d26 72%);color:#f3e7b5;box-shadow:inset 0 0 0 2px #0f0d26,inset 0 0 0 3.5px rgba(201,162,39,.55),0 10px 24px rgba(0,0,0,.4)}
.la-event h3{padding:4px 8px;border:1px solid #8c6d1a;border-radius:8px;background:linear-gradient(#f6ebc9,#e2cf9a);color:#3b2a0e;font-size:18px;text-align:center}
.la-event>p{color:#c9c3a3;font-style:italic}.la-event .la-kicker{color:#ffe08a}.la-event .small{color:#c9c3a3}.la-choice .la-chip{background:rgba(59,42,14,.12)}
.la-mytribe{display:grid;grid-template-columns:minmax(0,190px) 1fr;gap:14px;align-items:start}
@media (max-width:480px){.la-mytribe{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
.la-choices{display:grid;gap:8px}
.la-choice{display:grid;gap:4px;padding:10px 12px;border:2px solid #8c6d1a;border-radius:12px;background:#fff8e6;color:#3b2a0e;text-align:left;cursor:pointer;font:inherit}
.la-choice.on{background:#3b2a0e;color:#f3e7b5;border-color:#3b2a0e}.la-choice.on .la-chip{background:rgba(255,255,255,.18)}
.la-choice:disabled{cursor:default}.la-choice:disabled:not(.on){opacity:.6}
.la-eff{font-size:13px;margin-right:6px}.la-eff.bad{color:#a3271b}.la-choice.on .la-eff.bad{color:#ffb4a8}
.la-players{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.la-players li{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;background:var(--la-raise)}
.la-dot{width:14px;height:14px;border-radius:50%;border:2px solid #0d0e2a}
.la-who{display:grid;line-height:1.3}.la-who b{font-size:15px}.la-who span{font-size:13px;color:var(--la-soft)}
.la-pts{font-weight:900;color:var(--la-ink);font-variant-numeric:tabular-nums}
.la-tribe{display:flex;gap:12px;align-items:center}
.la-seal{display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:50%;border:2px solid #0d0e2a;font-weight:900;color:#fff;box-shadow:0 0 0 3px var(--la-gold)}
.la-res{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.la-r{display:grid;gap:2px;padding:8px 10px;border-radius:12px;background:var(--la-raise)}
.la-rtop{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--la-soft)}
.la-rtop svg{width:18px;height:18px}
.la-r .num{font-size:24px;line-height:1.1;color:#fff}
.la-r small{font-size:12px;color:#9fe0a8}
.la-slots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.la-slot{display:grid;gap:6px;align-content:start;padding:10px;border:1.5px solid var(--la-line);border-radius:12px;background:var(--la-raise)}
.la-slot.empty{border-style:dashed;background:transparent}
.la-slot b{font-size:16px}
.la-lv{display:flex;gap:4px}.la-lv i{width:12px;height:12px;border-radius:3px;background:var(--la-gold)}.la-lv i.off{background:#3a3570}
.la-btn{min-height:40px;padding:6px 12px;font-size:15px;white-space:normal;text-align:center}
.la-slot .la-btn{width:100%}
.la-nw{white-space:nowrap}
.la-cost{display:flex;flex-wrap:wrap;align-items:center;gap:2px;font-size:13px;color:var(--la-soft)}
.la-pick{display:grid;gap:8px;grid-column:1/-1;padding:10px;border:1.5px solid var(--la-gold);border-radius:12px;background:#0f0d26}
.la-pick-row{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:6px 0;border-top:1px solid rgba(255,255,255,.08)}
.la-acts{display:grid}
.la-act{display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center;padding:10px 0;border-top:1px solid rgba(255,255,255,.08)}
.la-act:first-child{border-top:0}
.la-act b{font-size:16px}
.la-why{grid-column:1/-1;font-size:12px;color:#ffb4a8}
.la-market{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.la-market select{min-height:40px;padding:4px 8px;border:1.5px solid var(--la-line);border-radius:10px;background:#0f0d26;color:#fff}
.la-techs{display:flex;flex-wrap:wrap;gap:8px}
.la-tech{display:grid;gap:2px;padding:8px 10px;border-radius:10px;background:var(--la-raise);font-size:13px}
.la-tech b{font-size:14px;color:var(--la-ink)}
.la-bars{display:grid;gap:8px}
.la-bar-row{display:grid;grid-template-columns:7.5em 1fr auto;gap:10px;align-items:center;font-size:14px}
.la-bar{height:9px;border-radius:99px;background:#2a2656;overflow:hidden}.la-bar i{display:block;height:100%;border-radius:99px;background:var(--la-gold)}
.la-rank{display:grid;grid-template-columns:2em 1fr auto;gap:10px;align-items:center;padding:10px;border-radius:12px;background:var(--la-raise)}
.la-rank .n{font-weight:900;font-size:20px;color:var(--la-gold)}
.la-rank small{display:block;color:var(--la-soft)}
.la-final{padding:12px;border-radius:10px;background:#05040f;color:#7cffb2;font-family:ui-monospace,Menlo,monospace;font-size:13px;letter-spacing:.03em;line-height:1.6}
.la-dock{position:sticky;bottom:10px;z-index:3;display:flex;flex-wrap:nowrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1.5px solid var(--la-gold);border-radius:14px;background:#0f0d26;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.la-ap{display:flex;align-items:center;gap:6px;font-weight:800;color:var(--la-ink)}
.la-ap i{width:14px;height:14px;border-radius:50%;background:var(--la-gold)}.la-ap i.off{background:#3a3570}
.la-dock .la-soft{flex:1;min-width:0;font-size:13px;line-height:1.35}
.la-dock .la-btn{flex:none}
.la-summary{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;font-size:14px}
.la-board{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.la-board .la-cap-name{font-size:10px;font-weight:800;paint-order:stroke;stroke:#f3e6c2;stroke-width:3px;stroke-linejoin:round}
.la-cap.live{cursor:pointer}
.la-cap.live:focus{outline:none}
.la-cap.live:focus-visible>ellipse:first-child{fill:rgba(58,134,255,.35)}
@media (hover:hover){.la-cap.live:hover>ellipse:first-child{fill:rgba(201,162,39,.35)}}
.la-evart svg{display:block;width:100%;height:auto;border-radius:10px;border:2px solid #8c6d1a}
.la-story{--la-gold:#c9a8ff}.la-story .la-kicker{color:#d8c2ff}.la-story h3{background:linear-gradient(#efe6ff,#cdb8f2);border-color:#6a4fa8;color:#2a1a4a}
.la-event>p.la-storyfx,.la-storyfx{color:#ffe08a;font-size:14px;font-style:normal}.la-storyfx b{color:#ffe08a}
.la-tcs.la-hand{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(210px,1fr);overflow-x:auto;scroll-snap-type:x mandatory;padding:8px 2px 10px}
.la-hand>.la-tc{scroll-snap-align:start}
.la-hand .la-tc-text .la-why{display:block;margin-top:2px}
.la-herald{display:grid;gap:12px;border-color:#6a4fa8;background:linear-gradient(180deg,#191446,#120f33)}
.la-herald.min{grid-template-columns:1fr auto;align-items:center}
.la-herald.min .la-speaker{grid-template-columns:auto 1fr;align-items:center}
.la-speaker{display:grid;grid-template-columns:60px 1fr;gap:10px;align-items:start}
.la-face{flex:none;filter:drop-shadow(0 4px 10px rgba(0,0,0,.45))}.la-face svg{display:block}
.la-face.sm svg{width:40px;height:40px}
.la-bubble{position:relative;display:grid;gap:6px;padding:10px 12px;border-radius:4px 14px 14px 14px;background:#f3e7c9;color:#2a1d0e;font-size:15px;line-height:1.5;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.la-speaker.master .la-bubble{background:#e9e1ff;color:#1d1440}
.la-bubble p{margin:0}
.la-who-says{display:flex;flex-wrap:wrap;gap:2px 8px;align-items:baseline}.la-who-says b{font-size:16px}.la-who-says span{font-size:12px;opacity:.75}
.la-news{display:grid;gap:2px;padding:8px 10px;border-radius:10px;background:rgba(29,20,64,.08);font-size:14px}.la-news ul{margin:0;padding-left:18px}
.la-report{display:grid;gap:4px;padding:8px 10px;border-radius:10px;background:#1d1440;color:#f3e7c9}.la-report .la-soft{margin:0}
.la-tips{display:grid;gap:4px;margin:0;padding:0;list-style:none}
.la-tip{display:grid;grid-template-columns:1.2em 1fr;gap:4px;font-size:14px}.la-tip i{font-style:normal;font-weight:900}
.la-tip.warn{color:#9b2a14;font-weight:700}.la-tip.tip{color:#1f4f1a}
.la-herald-tools{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}
.la-herald-tools .la-btn{min-height:36px;font-size:14px}
.la-tour{position:fixed;inset:0;z-index:60;pointer-events:auto}
.la-tour.dim{background:rgba(5,4,20,.72)}
.la-tour-spot{position:fixed;border-radius:14px;box-shadow:0 0 0 200vmax rgba(5,4,20,.72);outline:2.5px solid #ffe08a;outline-offset:2px;transition:all .3s ease;pointer-events:none}
.la-tour-box{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);width:min(520px,calc(100vw - 24px));display:grid;gap:8px;padding:14px;border:2px solid #c9a227;border-radius:16px;background:#14113a;color:#f3e7c9;box-shadow:0 14px 40px rgba(0,0,0,.6)}
.la-tour-box.top{bottom:auto;top:12px}
.la-tour-box p{margin:0;font-size:15px;line-height:1.55}
.la-tour-who{display:flex;gap:10px;align-items:center}.la-tour-who small{color:#d8c2ff}.la-tour-who h3{margin:0;font-size:18px;color:#ffe08a}
.la-tour-nav{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end}
.la-tour-n{margin-right:auto;font-size:13px;color:#a9a3d6}
@media (prefers-reduced-motion:reduce){.la-tour-spot{transition:none}}
.la-bart svg{display:block;width:76px;height:auto}
.la-bart.sm{display:inline-block;vertical-align:middle;margin-right:6px}.la-bart.sm svg{width:42px}
.la-emb{display:inline-flex;flex:none}.la-emb svg{display:block}
.la-focus{border-color:var(--la-gold);border-width:2px}
` + CARD_CSS,

  setup({ players, random }) {
    const ids = TRIBES.map(t => t.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    const state = E.createGame(
      players.map((p, i) => ({ seat: key(i), name: p.name, tribe: ids[i] })),
      { seed: Math.floor(random() * 4294967296) },
    );
    // รอบแรกได้เวลาเพิ่มไว้ฟังผู้ดำเนินเกมสอนวิธีเล่น
    state.deadline = Date.now() + ROUND_MS + TUTORIAL_MS;
    return state;
  },

  // เล่นพร้อมกัน: ทุกเผ่าที่ยังไม่กดพร้อมถือว่า "ถึงตา"
  turn(state) {
    if (state.phase !== 'plan') return [];
    const ready = state.ready || {};
    return Object.keys(state.players).filter(k => !ready[k]).map(seatOf);
  },

  move(state, mv, { seat }) {
    if (!mv || typeof mv.type !== 'string') throw new Error('คำสั่งไม่รู้จัก');
    // ใครก็ได้ในเกมส่งมาเมื่อหมดเวลา ถ้ารอบนี้ประมวลผลไปแล้วจะไม่เกิดอะไรขึ้น
    if (mv.type === 'timeout') {
      if (state.phase === 'plan' && mv.round === state.round && Date.now() >= (state.deadline || 0) - 2000) resolveRound(state);
      return state;
    }
    const k = key(seat);
    if (!state.players[k]) throw new Error('คุณไม่ได้คุมเผ่าในเกมนี้');
    if (mv.type === 'ready' || mv.type === 'unready') {
      if (state.phase !== 'plan') throw new Error('เกมจบแล้ว');
      E.normalize(state);
      state.ready[k] = mv.type === 'ready';
      if (E.allReady(state)) resolveRound(state);
      return state;
    }
    E.applyOrder(state, k, mv);
    return state;
  },

  result(state) {
    if (state.phase !== 'end') return null;
    const st = E.standings(state);
    const top = st[0];
    const winners = st.filter(r => r.total === top.total && r.gold === top.gold && r.wealth === top.wealth).map(r => seatOf(r.seat));
    const titles = st.slice(0, 3).map((r, i) => `${RANK_TITLES[i]}: ${state.players[r.seat].name} (${look(r.tribe).th}) ${r.total} คะแนน`);
    return { winners, message: titles.join(' · ') };
  },

  // ซ่อนทรัพยากรและคำสั่งของเผ่าอื่น และลำดับการ์ดในสำรับของทุกคน
  view(state, seat) {
    const me = key(seat);
    const v = JSON.parse(JSON.stringify(state));
    delete v.rng;
    for (const [k, p] of Object.entries(v.players)) {
      p.deck = Array((p.deck || []).length).fill('?');
      p.actionDeck = Array((p.actionDeck || []).length).fill('?');
      if (k !== me && v.phase !== 'end') {
        for (const f of ['res', 'eventChoice', 'focus', 'trades', 'expeditions', 'lastGain', 'ap', 'temp', 'playedAction', 'discard', 'lastStory']) delete p[f];
        p.hand = Array((p.hand || []).length).fill('?');
        p.hidden = true;
      }
    }
    v.eventDeck = Array((v.eventDeck || []).length).fill('?');
    v.log = (v.log || []).filter(e => e.seat === me || e.kind === 'relic');
    return v;
  },

  autoMove() {
    return { type: 'ready' };
  },

  render(el, ctx) {
    H = ctx.h;
    clearInterval(ticker);
    const { state: s, prev, fx, seat, players } = ctx;
    const mk = key(seat);
    const me = s.players[mk] && !s.players[mk].hidden ? s.players[mk] : null;
    const ended = s.phase === 'end';
    const playing = !ended && !ctx.finished;
    const ready = me ? !!(s.ready || {})[mk] : false;
    // เกมเพิ่งจบ: พาไปหน้าคะแนนครั้งเดียว หลังจากนั้นสลับกลับไปดูกระดานได้
    if (ended && ui.endSeen !== ctx.round) {
      ui.endSeen = ctx.round;
      ui.tab = 'score';
    }
    const tab = ui.tab === 'score' ? 'score' : 'board';

    const root = H('div', { class: 'la' });
    const send = mv => {
      if (root.classList.contains('la-busy')) return;
      root.classList.add('la-busy');
      ctx.send(mv);
    };
    const redraw = () => {
      el.replaceChildren();
      game.render(el, Object.assign({}, ctx, { prev: s, prevMoves: ctx.moves }));
    };

    // ---------- หัว: รอบ บท และเวลา ----------
    const ch = CHAPTERS[Math.min(s.round, CHAPTERS.length) - 1];
    const timer = H('div', { class: 'la-timer', role: 'timer', 'aria-live': 'off' });
    const head = H('div', { class: 'la-head' },
      H('div', { class: 'la-round' }, ended ? 'จบ Season 1' : `รอบ ${s.round}/${s.maxRounds}`),
      H('div', { class: 'la-chapter' }, H('b', {}, ended ? 'The First Revelation' : ch.title), H('span', {}, ended ? 'World Core เปิดออกเพียงเสี้ยวเดียว' : ch.text)),
      playing ? timer : null);

    // ---------- แท็บ ----------
    const needEvent = me && playing && !ready && s.event && me.eventChoice == null;
    const tabs = H('div', { class: 'la-tabs', role: 'tablist' },
      [['board', 'กระดาน', needEvent && tab !== 'board'], ['score', 'คะแนน', false]]
        .filter(Boolean)
        .map(([id, label, badge]) => H('button', {
          class: 'la-tab' + (tab === id ? ' on' : ''),
          type: 'button',
          role: 'tab',
          'aria-selected': String(tab === id),
          onclick: () => { ui.tab = id; ui.picking = null; redraw(); },
        }, label, badge ? H('i', { class: 'la-badge', 'aria-label': 'ยังไม่ได้เลือกตอบการ์ดโลก' }) : null)));

    let screen;
    if (tab === 'board') screen = boardScreen(s, ctx, me, mk, playing && !ready, send, redraw);
    // จบเกม: ผู้ดำเนินเกมประกาศผลอยู่บนหน้าคะแนนด้วย
    else screen = ended ? H('div', { class: 'la-grid' }, heraldPanel(s, ctx, me, mk, redraw), scoreScreen(s, ctx, me, mk, ended)) : scoreScreen(s, ctx, me, mk, ended);

    // ---------- แถบล่าง: AP และปุ่มพร้อม ----------
    let dock = null;
    if (me && playing) {
      const waiting = Object.keys(s.players).filter(k => !(s.ready || {})[k]).length;
      dock = H('div', { class: 'la-dock' },
        H('div', { class: 'la-ap', 'aria-label': `เหลือ ${me.ap} AP` },
          'AP', Array.from({ length: Math.max(AP_PER_ROUND, me.ap) }, (_, i) => H('i', { class: i < me.ap ? '' : 'off' }))),
        H('p', { class: 'la-soft' }, ready ? `รออีก ${waiting} เผ่า` : needEvent ? 'ยังไม่ได้ตอบการ์ดโลก (ถ้าไม่เลือกจะได้ตัวเลือกสุดท้าย)' : 'สั่งงานเสร็จแล้วกดพร้อม'),
        H('button', {
          class: ready ? 'btn ghost light la-btn' : 'btn sun la-btn',
          type: 'button',
          onclick: () => send({ type: ready ? 'unready' : 'ready' }),
        }, ready ? 'ยกเลิกพร้อม' : 'พร้อมแล้ว'));
    }

    root.append(head, tabs, screen, dock || '');
    el.append(root);
    playSounds(prev, s, mk);

    // ผู้ดำเนินเกม: เล่นครั้งแรกเปิดบทสอนให้เอง รอบใหม่อ่านสารให้ฟัง (ถ้าเปิดเสียงพูดไว้)
    tour.state = s;
    tour.mk = mk;
    tour.redraw = () => { ui.tab = 'board'; redraw(); };
    if (me && playing && s.round === 1 && !tourSeen() && !tour.auto) {
      tour.auto = true;
      ctx.after(() => openTour(0));
    } else if (tour.on) ctx.after(placeTour);
    const speakTag = `${ctx.round}:${s.round}:${s.phase}:${mk}`;
    if (!tour.on && ui.spoken !== speakTag && (s.phase === 'end' || playing)) {
      ui.spoken = speakTag;
      if (prev) speak(speechText(roundBrief(s, mk)));
    }

    // รอบใหม่: ให้หัวเด้งเบา ๆ
    if (prev && prev.round !== s.round && !fx.reduced()) fx.pop(head, { from: 0.92 });

    // ตัวจับเวลา หมดเวลาแล้วส่งคำสั่งให้ประมวลผลรอบ (ส่งครั้งเดียวต่อรอบต่อเครื่อง)
    if (playing) {
      const tag = `${ctx.round}:${s.round}`;
      let shown = false;
      const tick = () => {
        if (timer.isConnected) shown = true;
        else if (shown) {
          clearInterval(ticker);
          return;
        }
        const left = Math.max(0, (s.deadline || 0) - Date.now());
        timer.textContent = 'เหลือ ' + mmss(left);
        timer.classList.toggle('low', left < 60000);
        // ผู้ส่งสารเตือนครั้งเดียวต่อรอบเมื่อใกล้หมดเวลาแต่ยังไม่กดพร้อม
        if (left > 0 && left < 60000 && me && !ready && ui.warned !== tag) {
          ui.warned = tag;
          const ms = MESSENGERS[me.tribe];
          ctx.toast(`${ms.name}: เหลือเวลาไม่ถึง 1 นาที สั่งงานแล้วกดพร้อมเลย`);
          sfx.play('alert');
        }
        if (left <= 0 && seat >= 0 && s.players[mk] && timeoutSent !== tag) {
          timeoutSent = tag;
          ctx.send({ type: 'timeout', round: s.round });
        }
      };
      tick();
      ticker = setInterval(tick, 1000);
    }
  },
};

// ---------- กระดาน (แผนที่ + การ์ดโลก + ผู้ปกครอง + เมืองของเรา ในหน้าเดียว) ----------
function storyPanel(s, me) {
  const ch = CHAPTERS[s.round - 1];
  if (!ch || s.phase !== 'plan') return null;
  const got = me && me.lastStory;
  const gotParts = got ? [...chips(got.res && Object.fromEntries(Object.entries(got.res).filter(([, n]) => n > 0)), '+'),
    ...chips(got.res && Object.fromEntries(Object.entries(got.res).filter(([, n]) => n < 0).map(([r, n]) => [r, -n])), '−'),
    ...Object.entries(got.points || {}).map(([c, n]) => H('span', { class: 'la-eff' }, `คะแนน${SCORE[c].label} +${n}`))] : [];
  return H('section', { class: 'la-event la-story', 'aria-label': 'การ์ดเนื้อเรื่องรอบนี้' },
    H('div', { class: 'la-evart', html: storyArt(ch.scene) }),
    H('div', { class: 'la-kicker' }, `การ์ดเนื้อเรื่อง · บทที่ ${s.round} จาก ${CHAPTERS.length}`),
    H('h3', {}, ch.title),
    H('p', {}, ch.text),
    H('p', { class: 'la-storyfx' }, H('b', {}, 'ผลต้นรอบ '), describeStory(ch.effect)),
    me ? H('div', { class: 'la-summary' }, 'เผ่าของคุณ', gotParts.length ? gotParts : H('span', { class: 'la-soft' }, 'ไม่เข้าเงื่อนไขรอบนี้')) : null);
}

function eventCard(s, me, mk, canAct, send) {
  const ev = s.event && EVENT_BY_ID[s.event];
  if (!ev) return null;
  const chosen = me ? me.eventChoice : null;
  return H('section', { class: 'la-event', 'aria-label': 'การ์ดโลกรอบนี้' },
    H('div', { class: 'la-evart', html: eventArt(ev.id) }),
    H('div', { class: 'la-kicker' }, 'การ์ดโลกรอบนี้'),
    H('h3', {}, ev.name),
    H('p', {}, ev.text),
    H('div', { class: 'la-choices' }, ev.choices.map((c, i) => {
      const isDefault = i === ev.choices.length - 1;
      const on = chosen === i || (chosen == null && isDefault);
      const v = me ? E.validate(s, mk, { type: 'event', choice: i }) : { ok: false };
      return H('button', {
        class: 'la-choice' + (on ? ' on' : ''),
        type: 'button',
        'aria-pressed': String(on),
        disabled: !canAct || !v.ok || chosen === i,
        onclick: () => send({ type: 'event', choice: i }),
      }, H('b', {}, c.label + (isDefault ? ' (ถ้าไม่เลือก)' : '')), H('span', {}, effectParts(c)));
    })),
    me ? H('p', { class: 'small' }, 'ค่าใช้จ่ายหักทันทีที่เลือก เปลี่ยนใจได้ก่อนกดพร้อม ผลอื่นเกิดตอนจบรอบ') : null);
}

function capitalInfo(p, mk) {
  const L = look(p.tribe);
  const t = TRIBES.find(x => x.id === p.tribe);
  const built = p.slots.filter(Boolean);
  return H('section', { class: 'la-card la-focus', 'aria-live': 'polite' },
    H('div', { class: 'la-tribe' },
      H('span', { class: 'la-emb', html: emblem(p.tribe, 40) }),
      H('div', {}, H('h3', {}, `${L.th} · ${p.name}${p.seat === mk ? ' (คุณ)' : ''}`), H('p', { class: 'la-soft' }, describePerks(t.perks)))),
    H('div', { class: 'la-summary' }, built.length
      ? built.map(b => H('span', { class: 'la-chip' }, `${BUILDINGS[b.type].label} ระดับ ${b.level}`))
      : H('span', { class: 'la-soft' }, 'ยังไม่มีอาคาร')),
    H('p', { class: 'la-soft' }, `การ์ดเทค ${p.techs.length} ใบ · โบราณวัตถุ ${p.relics || 0} ชิ้น · คะแนนที่เปิดเผย ${publicScore(p).total}`),
    p.lastAction && ACTION_BY_ID[p.lastAction] ? H('p', { class: 'la-soft' }, `รอบก่อนเล่นการ์ด ${ACTION_BY_ID[p.lastAction].th}`) : null);
}

function boardScreen(s, ctx, me, mk, canAct, send, redraw) {
  const list = H('ul', { class: 'la-players' }, Object.values(s.players).map(p => {
    const pl = ctx.players[seatOf(p.seat)] || {};
    const L = look(p.tribe);
    const isReady = !!(s.ready || {})[p.seat];
    const status = s.phase !== 'plan' ? '' : isReady ? 'พร้อมแล้ว' : pl.online === false ? 'หลุดจากห้อง' : 'กำลังวางแผน';
    return H('li', {},
      H('span', { class: 'la-emb', html: emblem(p.tribe, 28) }),
      H('span', { class: 'la-who' }, H('b', {}, `${L.th} · ${p.name}${p.seat === mk ? ' (คุณ)' : ''}`), H('span', {}, status)),
      H('span', { class: 'la-pts', title: 'คะแนนที่เปิดเผย' }, String(publicScore(p).total)));
  }));
  const board = H('div', { class: 'la-boardwrap', html: boardSvg(s, mk) });
  const pick = target => {
    const cap = target.closest('[data-tribe]');
    if (!cap) return;
    ui.focus = ui.focus === cap.dataset.tribe ? null : cap.dataset.tribe;
    redraw();
  };
  board.addEventListener('click', e => pick(e.target));
  board.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(e.target);
    }
  });
  const focus = ui.focus && Object.values(s.players).find(p => p.tribe === ui.focus);
  const top = H('div', { class: 'la-grid two' },
    H('div', { class: 'la-grid' },
      board,
      focus ? capitalInfo(focus, mk) : null,
      H('p', { class: 'la-soft' }, 'แตะเมืองบนกระดานเพื่อดูรายละเอียด · เมืองโตตามอาคารที่สร้าง · ถูกสีเขียวคือกดพร้อมแล้ว')),
    H('div', { class: 'la-grid' },
      storyPanel(s, me),
      eventCard(s, me, mk, canAct, send),
      H('section', { class: 'la-card' }, H('h3', {}, 'ผู้ปกครองทั้งหมด'), list,
        H('p', { class: 'la-soft' }, 'คะแนนของเผ่าอื่นไม่รวมหมวดเศรษฐกิจ เพราะทองเป็นความลับ'))));
  return H('div', { class: 'la-grid' }, heraldPanel(s, ctx, me, mk, redraw), top, me ? cityScreen(s, ctx, me, mk, canAct, send, redraw) : null);
}

// ---------- ผู้ดำเนินเกมและผู้ส่งสาร ----------
const TIP_ICON = { warn: '⚠', tip: '➜', info: '•' };

function heraldPanel(s, ctx, me, mk, redraw) {
  const b = roundBrief(s, mk);
  // รอบใหม่กางสารออกให้อ่านเสมอ
  if (ui.heraldRound !== `${ctx.round}:${s.round}`) {
    ui.heraldRound = `${ctx.round}:${s.round}`;
    ui.herald = true;
  }
  const open = ui.herald;
  const ms = b.messenger;
  const speaker = (id, name, title, body) => H('div', { class: 'la-speaker' + (id === 'master' ? ' master' : '') },
    H('div', { class: 'la-face', html: portrait(id, { size: 60 }) }),
    H('div', { class: 'la-bubble' }, H('div', { class: 'la-who-says' }, H('b', {}, name), H('span', {}, title)), body));

  const tools = H('div', { class: 'la-herald-tools' },
    me && s.phase === 'plan' ? H('button', { class: 'btn ghost light la-btn', type: 'button', onclick: () => openTour(0) }, 'สอนวิธีเล่น') : null,
    voice.ok ? H('button', {
      class: 'btn ghost light la-btn',
      type: 'button',
      'aria-pressed': String(voice.on),
      onclick: () => {
        setVoice(!voice.on);
        if (voice.on) speak(speechText(roundBrief(s, mk)));
        redraw();
      },
    }, voice.on ? 'ปิดเสียงพูด' : 'อ่านออกเสียง') : null,
    H('button', { class: 'btn ghost light la-btn', type: 'button', 'aria-expanded': String(open), onclick: () => { ui.herald = !open; redraw(); } }, open ? 'ย่อ' : 'อ่านสาร'));

  if (!open) {
    const first = ms ? (ms.tips[0] ? ms.tips[0].text : ms.hello) : b.master[0];
    return H('section', { class: 'la-card la-herald min' },
      H('div', { class: 'la-speaker' }, H('div', { class: 'la-face sm', html: portrait(ms ? ms.tribe : 'master', { size: 40 }) }), H('p', { class: 'la-soft' }, first)),
      tools);
  }

  const masterBody = [b.master.map(line => H('p', {}, line)),
    b.news.length ? H('div', { class: 'la-news' }, H('b', {}, 'ข่าวจากทั่วแผ่นดิน'), H('ul', {}, b.news.map(n => H('li', {}, n)))) : null];
  let msgBody = null;
  if (ms) {
    const r = ms.report;
    msgBody = [H('p', {}, ms.hello),
      r ? H('div', { class: 'la-report' },
        H('div', { class: 'la-kicker' }, `สรุปรอบที่ ${r.round}`),
        H('div', { class: 'la-summary' }, 'ผลผลิต', chips(r.gain, '+')),
        r.notes.map(n => H('p', { class: 'la-soft' }, n))) : null,
      ms.tips.length ? H('ul', { class: 'la-tips' }, ms.tips.map(t => H('li', { class: 'la-tip ' + t.level }, H('i', { 'aria-hidden': 'true' }, TIP_ICON[t.level]), t.text))) : null];
  }
  return H('section', { class: 'la-card la-herald', 'aria-label': 'สารจากผู้ดำเนินเกม' },
    speaker('master', MASTER.name, MASTER.title, masterBody),
    ms ? speaker(ms.tribe, ms.name, `${ms.title} ประจำเผ่า${look(ms.tribe).th}`, msgBody) : null,
    tools);
}

// ---------- เสียงพูด (ใช้เสียงอ่านภาษาไทยของเครื่อง ถ้ามี) ----------
const voice = {
  ok: typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined',
  on: (() => { try { return window.localStorage.getItem('la:voice') === '1'; } catch (e) { return false; } })(),
};
function setVoice(on) {
  voice.on = on;
  try { window.localStorage.setItem('la:voice', on ? '1' : '0'); } catch (e) { /* ไม่เป็นไร */ }
  if (!on && voice.ok) window.speechSynthesis.cancel();
}
function speak(text) {
  if (!voice.ok || !voice.on || sfx.mode === 'off' || !text) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'th-TH';
    const v = synth.getVoices().find(x => /^th/i.test(x.lang));
    if (v) u.voice = v;
    synth.speak(u);
  } catch (e) { /* บางเครื่องไม่มีเสียงอ่าน */ }
}

// ---------- บทสอนแบบส่องไฟทีละจุด ----------
const TOUR_KEY = 'la:tour:v1';
const tour = { on: false, i: 0, steps: [], el: null, state: null, mk: null, redraw: null, auto: false, watch: null };
const tourSeen = () => { try { return window.localStorage.getItem(TOUR_KEY) === '1'; } catch (e) { return false; } };

function openTour(i = 0) {
  if (!tour.state) return;
  tour.steps = tutorialSteps(tour.state, tour.mk);
  tour.i = Math.max(0, Math.min(i, tour.steps.length - 1));
  tour.on = true;
  if (ui.tab !== 'board' && tour.redraw) tour.redraw();
  if (!tour.el) {
    tour.el = document.createElement('div');
    tour.el.className = 'la-tour';
    tour.el.setAttribute('role', 'dialog');
    tour.el.setAttribute('aria-modal', 'true');
    tour.el.setAttribute('aria-labelledby', 'la-tour-title');
    tour.el.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeTour();
      else if (e.key === 'ArrowRight') stepTour(1);
      else if (e.key === 'ArrowLeft') stepTour(-1);
    });
    window.addEventListener('resize', placeTour);
    window.addEventListener('scroll', placeTour, { passive: true });
  }
  document.body.append(tour.el);
  clearInterval(tour.watch);
  // ออกจากเกมไปแล้วให้ปิดบทสอนเอง
  tour.watch = setInterval(() => { if (!document.querySelector('.la')) closeTour(); }, 700);
  showStep(true);
}

function stepTour(d) {
  const n = tour.i + d;
  if (n < 0) return;
  if (n >= tour.steps.length) {
    closeTour();
    return;
  }
  tour.i = n;
  showStep(true);
}

function closeTour() {
  tour.on = false;
  clearInterval(tour.watch);
  try { window.localStorage.setItem(TOUR_KEY, '1'); } catch (e) { /* ไม่เป็นไร */ }
  if (tour.el) tour.el.remove();
  if (voice.ok) window.speechSynthesis.cancel();
}

function tourTarget(step) {
  if (!step.target) return null;
  const el = document.querySelector('.la ' + step.target);
  return el && el.getClientRects().length ? el : null;
}

function showStep(scroll) {
  // ขั้นที่ไม่มีของให้ดู (เช่น คนดูไม่มีเมือง) ข้ามไปเลย
  let step = tour.steps[tour.i];
  while (step && step.target && !tourTarget(step) && tour.i < tour.steps.length - 1) step = tour.steps[++tour.i];
  if (!step) return closeTour();
  const who = step.who === 'master' ? MASTER : MESSENGERS[step.who] || MASTER;
  const last = tour.i === tour.steps.length - 1;
  tour.el.innerHTML = '';
  const spot = document.createElement('div');
  spot.className = 'la-tour-spot';
  const box = document.createElement('div');
  box.className = 'la-tour-box';
  box.innerHTML = `<div class="la-tour-who"><div class="la-face">${portrait(step.who, { size: 56 })}</div><div><small>${who.name} · ${who.title}</small><h3 id="la-tour-title">${step.title}</h3></div></div>
<p>${step.text}</p>
<div class="la-tour-nav"><span class="la-tour-n">${tour.i + 1}/${tour.steps.length}</span>
<button class="btn ghost light la-btn" type="button" data-t="skip">ข้ามบทสอน</button>
${tour.i > 0 ? '<button class="btn ghost light la-btn" type="button" data-t="back">ย้อน</button>' : ''}
<button class="btn sun la-btn" type="button" data-t="next">${last ? 'เริ่มเล่นเลย' : 'ถัดไป'}</button></div>`;
  box.addEventListener('click', e => {
    const t = e.target.closest('[data-t]');
    if (!t) return;
    sfx.play('page');
    if (t.dataset.t === 'skip') closeTour();
    else stepTour(t.dataset.t === 'back' ? -1 : 1);
  });
  tour.el.append(spot, box);
  const target = tourTarget(step);
  // ของที่สูงเกินครึ่งจอเลื่อนให้ขอบบนขึ้นก่อน กล่องคำอธิบายด้านล่างจะได้ไม่บังส่วนสำคัญ
  const tall = target && target.getBoundingClientRect().height > window.innerHeight * 0.45;
  if (target && scroll) target.scrollIntoView({ block: tall ? 'start' : 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  placeTour();
  setTimeout(placeTour, 380);
  box.querySelector('[data-t="next"]').focus({ preventScroll: true });
  speak(`${step.title} ${step.text}`);
}

function placeTour() {
  if (!tour.on || !tour.el) return;
  const step = tour.steps[tour.i];
  const spot = tour.el.querySelector('.la-tour-spot');
  const box = tour.el.querySelector('.la-tour-box');
  if (!step || !spot || !box) return;
  const target = tourTarget(step);
  tour.el.classList.toggle('dim', !target);
  if (!target) {
    spot.style.display = 'none';
    box.classList.remove('top');
    return;
  }
  const r = target.getBoundingClientRect();
  const pad = 6;
  const top = Math.max(4, r.top - pad);
  const bottom = Math.min(window.innerHeight - 4, r.bottom + pad);
  Object.assign(spot.style, { display: 'block', left: `${Math.max(4, r.left - pad)}px`, top: `${top}px`, width: `${Math.min(window.innerWidth - 8, r.width + pad * 2)}px`, height: `${Math.max(24, bottom - top)}px` });
  // กล่องคำอธิบายไปอยู่ฝั่งที่ไม่บังของที่ส่องอยู่
  box.classList.toggle('top', (top + bottom) / 2 > window.innerHeight * 0.55);
}

// ---------- หน้าเมือง ----------
const owned = (p, type) => p.slots.filter(b => b && b.type === type).length;

function cityScreen(s, ctx, me, mk, canAct, send, redraw) {
  const { fx, prev } = ctx;
  const t = TRIBES.find(x => x.id === me.tribe);
  const L = look(me.tribe);
  const m = E.modifiers(me);
  const income = E.production(me);
  const sc = E.score(me);
  const old = prev && prev.players && prev.players[mk] && !prev.players[mk].hidden ? prev.players[mk] : null;

  const tribe = H('section', { class: 'la-card la-mytribe' },
    H('div', { html: tribeCard(me.tribe) }),
    H('div', { class: 'la-grid' },
      H('h3', {}, `เมืองของ${L.th}`),
      H('p', { class: 'la-soft' }, `${t.name} · ${t.theme} ใช้ความสามารถบนการ์ดให้คุ้มเพื่อชิงฉายา World Sovereign`),
      H('div', { class: 'la-summary' }, H('span', { class: 'la-emb', html: emblem(me.tribe, 28) }), `คะแนนตอนนี้ ${sc.total}`, ` · การ์ดเทค ${me.techs.length} ใบ`, ` · โบราณวัตถุ ${me.relics || 0} ชิ้น`)));

  const res = H('section', { class: 'la-card', 'data-tour': 'res' },
    H('div', { class: 'la-kicker' }, 'ทรัพยากร (ตัวเลขสีเขียวคือที่จะได้ตอนจบรอบ)'),
    H('div', { class: 'la-res' }, RESOURCES.map(r => {
      const num = H('span', { class: 'num' }, String(me.res[r]));
      if (old && old.res && old.res[r] !== me.res[r] && !fx.reduced()) fx.countUp(num, old.res[r], me.res[r]);
      return H('div', { class: 'la-r' },
        H('span', { class: 'la-rtop', html: ICON[r] + `<span>${RESOURCE_LABELS[r]}</span>` }),
        num,
        H('small', {}, `+${income[r]}/รอบ`));
    })));

  const slots = H('div', { class: 'la-slots' });
  me.slots.forEach((b, i) => {
    if (b) {
      const info = BUILDINGS[b.type];
      const order = { type: 'upgrade', slot: i };
      const q = E.quote(s, mk, order);
      const v = E.validate(s, mk, order);
      const card = H('div', { class: 'la-slot' },
        H('span', { class: 'la-bart', html: buildingArt(b.type, b.level) }),
        H('b', {}, info.label),
        H('span', { class: 'la-lv', 'aria-label': `ระดับ ${b.level} จาก ${MAX_LEVEL}` }, Array.from({ length: MAX_LEVEL }, (_, k) => H('i', { class: k < b.level ? '' : 'off' }))),
        H('span', { class: 'la-soft la-nw' }, 'ผลิต ', chip(info.produces, `+${b.level + (m.produce[b.type] || 0)}`), ' ต่อรอบ'),
        b.level >= MAX_LEVEL
          ? H('span', { class: 'la-soft' }, 'ระดับสูงสุดแล้ว')
          : [H('span', { class: 'la-cost' }, 'ราคา', q.ok ? chips(q.cost) : null),
            H('button', { class: 'btn la-btn', type: 'button', disabled: !canAct || !v.ok, onclick: () => send(order) }, `อัปเกรดเป็นระดับ ${b.level + 1}`)],
        !v.ok && canAct && b.level < MAX_LEVEL ? H('span', { class: 'la-why' }, v.message) : null);
      const was = old && old.slots && old.slots[i];
      if (!fx.reduced() && old && (!was || was.level !== b.level)) fx.pop(card, { from: 0.85 });
      slots.append(card);
    } else {
      slots.append(H('div', { class: 'la-slot empty' },
        H('b', {}, `ช่องว่าง ${i + 1}`),
        H('span', { class: 'la-soft' }, 'สร้างอาคารใหม่ได้ 1 หลัง'),
        H('button', { class: 'btn la-btn', type: 'button', disabled: !canAct, onclick: () => { ui.picking = ui.picking === i ? null : i; redraw(); } },
          ui.picking === i ? 'ปิดรายการ' : 'เลือกอาคาร')));
      if (ui.picking === i && canAct) {
        slots.append(H('div', { class: 'la-pick' },
          H('div', { class: 'la-kicker' }, `สร้างในช่อง ${i + 1}`),
          BUILDING_TYPES.map(type => {
            const info = BUILDINGS[type];
            const order = { type: 'build', building: type, slot: i };
            const q = E.quote(s, mk, order);
            const v = E.validate(s, mk, order);
            return H('div', { class: 'la-pick-row' },
              H('div', {}, H('span', { class: 'la-bart sm', html: buildingArt(type, 1) }), H('b', {}, info.label), ' ', H('span', { class: 'la-soft la-nw' }, 'ผลิต ', chip(info.produces, `+${1 + (m.produce[type] || 0)}`), ' ต่อรอบ'),
                owned(me, type) ? H('span', { class: 'la-soft' }, ` · มีแล้ว ${owned(me, type)} หลัง`) : null),
              H('button', { class: 'btn sun la-btn', type: 'button', disabled: !v.ok, title: v.ok ? '' : v.message, onclick: () => { ui.picking = null; send(order); } },
                'สร้าง ', q.ok ? chips(q.cost) : null));
          })));
      }
    }
  });

  const acts = H('div', { class: 'la-acts' }, Object.keys(ACTIONS).map(type => {
    const order = { type };
    const q = E.quote(s, mk, order);
    const v = E.validate(s, mk, order);
    const cat = ACTION_CAT[type];
    const full = sc.categories[cat] >= SCORE[cat].cap;
    return H('div', { class: 'la-act' },
      H('div', {}, H('b', {}, ACTIONS[type].label), H('p', { class: 'la-soft' }, ACTION_TEXT[type](me, m))),
      H('button', { class: 'btn sun la-btn', type: 'button', 'aria-label': `${ACTIONS[type].label} ใช้ 1 AP`, disabled: !canAct || !v.ok, onclick: () => send(order) }, q.ok ? chips(q.cost) : 'ทำ'),
      full ? H('span', { class: 'la-why' }, `หมวด${SCORE[cat].label}เต็มเพดานแล้ว ทำต่อไม่ได้คะแนนเพิ่ม`) : null,
      !v.ok && canAct ? H('span', { class: 'la-why' }, v.message) : null);
  }));

  const tradesLeft = MARKET.tradesPerRound + m.extraTrades - me.trades;
  const select = (value, onchange, label) => H('select', { 'aria-label': label, disabled: !canAct, onchange: e => onchange(e.target.value) },
    RESOURCES.map(r => H('option', { value: r, selected: r === value }, RESOURCE_LABELS[r])));
  const tradeOrder = { type: 'trade', give: ui.give, get: ui.get };
  const tv = E.validate(s, mk, tradeOrder);
  const market = H('section', { class: 'la-card', 'data-tour': 'market' },
    H('h3', {}, 'ตลาด'),
    H('p', { class: 'la-soft' }, `แลก ${m.tradeRate} ต่อ 1 ไม่ใช้ AP เหลือ ${tradesLeft} ครั้งในรอบนี้`),
    H('div', { class: 'la-market' },
      'ให้', select(ui.give, v => { ui.give = v; redraw(); }, 'ทรัพยากรที่ให้'),
      'รับ', select(ui.get, v => { ui.get = v; redraw(); }, 'ทรัพยากรที่รับ'),
      H('button', { class: 'btn la-btn', type: 'button', disabled: !canAct || !tv.ok, onclick: () => send(tradeOrder) }, 'แลก')),
    !tv.ok && canAct ? H('span', { class: 'la-why' }, tv.message) : null);

  const focus = m.focusIncome > 0 ? H('section', { class: 'la-card' },
    H('h3', {}, 'ทรัพยากรเสริม'),
    H('p', { class: 'la-soft' }, `รับ +${m.focusIncome} ตอนจบรอบ เลือกชนิดได้ทุกรอบ`),
    H('div', { class: 'la-market' }, select(me.focus, v => send({ type: 'focus', resource: v }), 'ทรัพยากรเสริม'))) : null;

  const newTech = !!(old && old.techs && me.techs.length > old.techs.length);
  const techGrid = H('div', { class: 'la-tcs', html: me.techs.map((id, i) => techCard(id, newTech && i === me.techs.length - 1)).join('') });
  if (newTech) {
    const c = TECH_BY_ID[me.techs[me.techs.length - 1]];
    if (c) ctx.toast(`ค้นพบเทคโนโลยี ${c.name} (${c.th})`);
    if (!fx.reduced()) ctx.after(() => { if (techGrid.lastElementChild) fx.pop(techGrid.lastElementChild, { from: 0.6 }); });
  }
  const techs = H('section', { class: 'la-card' },
    H('h3', {}, `การ์ดเทคโนโลยี (${me.techs.length})`),
    me.techs.length ? techGrid : H('p', { class: 'la-soft' }, 'ยังไม่มี กดวิจัยเพื่อจั่วการ์ด'));

  const hand = handSection(s, ctx, me, mk, canAct, send, old);

  const ready = (s.ready || {})[mk];
  return H('div', { class: 'la-grid' },
    tribe,
    hand,
    ready && s.phase === 'plan' ? H('p', { class: 'la-warn' }, 'กดพร้อมแล้ว ถ้าจะสั่งเพิ่มให้กด "ยกเลิกพร้อม" ก่อน') : null,
    H('div', { class: 'la-grid two' },
      H('div', { class: 'la-grid' }, res, H('section', { class: 'la-card', 'data-tour': 'slots' }, H('h3', {}, 'อาคารในเมือง'), slots)),
      H('div', { class: 'la-grid' }, H('section', { class: 'la-card', 'data-tour': 'acts' }, H('h3', {}, 'คำสั่ง (1 AP)'), acts), market, focus, techs)));
}

// ---------- การ์ดปฏิบัติการในมือ ----------
function handSection(s, ctx, me, mk, canAct, send, old) {
  const { fx } = ctx;
  const played = me.playedAction;
  // การ์ดที่เพิ่งจั่วเข้ามือ (เทียบกับจอที่วาดครั้งก่อน)
  const fresh = old && Array.isArray(old.hand) ? me.hand.filter(id => !old.hand.includes(id)) : [];
  const cards = me.hand.map(id => {
    const v = E.validate(s, mk, { type: 'action', card: id });
    const why = !canAct ? '' : v.ok ? '' : v.message;
    // ปุ่มสีทองแบบกดไม่ได้อ่านยาก จึงแสดงเหตุผลแทนปุ่มเมื่อเล่นไม่ได้
    const button = s.phase !== 'plan' ? '' : canAct && v.ok
      ? `<button class="btn sun la-btn" type="button" data-play="${id}">เล่นการ์ดนี้</button>`
      : why ? `<span class="la-why">${why}</span>` : '';
    return actionCard(id, { fresh: fresh.includes(id), button });
  });
  if (played) cards.unshift(actionCard(played, { played: true, button: '<span class="la-why">เล่นแล้วในรอบนี้</span>' }));
  const grid = H('div', { class: 'la-tcs la-hand', html: cards.join('') });
  grid.addEventListener('click', e => {
    const b = e.target.closest('[data-play]');
    if (!b || b.disabled) return;
    const c = ACTION_BY_ID[b.dataset.play];
    if (c) send({ type: 'action', card: c.id });
  });
  if (!fx.reduced() && fresh.length) {
    ctx.after(() => grid.querySelectorAll('.la-tc.fresh').forEach(n => fx.pop(n, { from: 0.7 })));
  }
  if (old && !old.playedAction && played && ACTION_BY_ID[played]) ctx.toast(`เล่นการ์ด ${ACTION_BY_ID[played].th}`);
  const temp = me.temp && Object.keys(me.temp).length ? describeAction({ temp: me.temp }) : '';
  return H('section', { class: 'la-card' },
    H('h3', {}, `การ์ดปฏิบัติการในมือ (${me.hand.length})`),
    H('p', { class: 'la-soft' }, `เล่นได้รอบละ 1 ใบ ไม่ใช้ AP · เหลือในกอง ${me.actionDeck.length} ใบ จบรอบจั่วเติมให้ครบ 3 ใบ`),
    temp ? H('p', { class: 'la-storyfx' }, temp) : null,
    grid);
}

// ---------- หน้าคะแนน ----------
function bars(sc) {
  return H('div', { class: 'la-bars' }, SCORED.map(cat => {
    const n = sc.categories[cat];
    const cap = SCORE[cat].cap;
    return H('div', { class: 'la-bar-row' },
      H('span', {}, SCORE[cat].label),
      H('span', { class: 'la-bar', role: 'img', 'aria-label': `${n} จาก ${cap}` }, H('i', { style: { width: `${(n / cap) * 100}%` } })),
      H('span', { class: 'la-pts' }, `${n}/${cap}`));
  }));
}

function scoreScreen(s, ctx, me, mk, ended) {
  if (ended) {
    const st = E.standings(s);
    return H('div', { class: 'la-grid' },
      H('div', { class: 'la-final' }, FINAL_MESSAGE),
      st.map((r, i) => {
        const p = s.players[r.seat];
        const L = look(r.tribe);
        return H('section', { class: 'la-card' },
          H('div', { class: 'la-rank' },
            H('span', { class: 'n' }, String(i + 1)),
            H('div', {}, H('b', {}, `${L.th} · ${p.name}${r.seat === mk ? ' (คุณ)' : ''}`), H('small', {}, RANK_TITLES[i] || `ทองเหลือ ${r.gold}`)),
            H('span', { class: 'la-pts' }, `${r.total} คะแนน`)),
          bars(r));
      }));
  }
  const others = Object.values(s.players).filter(p => p.seat !== mk)
    .map(p => ({ p, sc: publicScore(p) }))
    .sort((a, b) => b.sc.total - a.sc.total);
  return H('div', { class: 'la-grid two' },
    me ? H('section', { class: 'la-card' },
      H('h3', {}, `คะแนนของคุณ ${E.score(me).total}`),
      bars(E.score(me)),
      H('p', { class: 'la-soft' }, `คะแนนเต็ม ${MAX_SCORE} แต่เก็บเต็มทุกหมวดไม่ทัน ต้องเลือกทางถนัด (World Core จะมาในรุ่นถัดไป)`)) : null,
    H('section', { class: 'la-card' },
      H('h3', {}, 'คะแนนที่เปิดเผยของเผ่าอื่น'),
      others.map(({ p, sc }) => H('div', { class: 'la-grid' },
        H('b', {}, `${look(p.tribe).th} · ${p.name} (${sc.total})`),
        bars(sc))),
      H('p', { class: 'la-soft' }, 'หมวดเศรษฐกิจของเผ่าอื่นเป็นความลับจนจบเกม')));
}

export default game;
