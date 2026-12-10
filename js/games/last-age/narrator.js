// ผู้ดำเนินเกมของ THE LAST AGE
// เอลดริน ผู้เฝ้าวัฏจักร สอนวิธีเล่นก่อนเริ่ม และเปิดแต่ละรอบ
// ผู้ส่งสารประจำเผ่ารายงานผลรอบก่อนและแนะนำสิ่งที่ทำได้ตอนนี้
// ทุกอย่างคำนวณจากสถานะเกมที่ผู้เล่นคนนั้นเห็นอยู่แล้ว จึงไม่เปิดเผยความลับของเผ่าอื่น
import * as E from './engine.js';
import { TRIBES, BUILDINGS, BUILDING_TYPES, MAX_LEVEL, ACTIONS, SCORE, MAX_SCORE, RESOURCES, RESOURCE_LABELS, MARKET, ROUNDS, ROUND_SECONDS, TUTORIAL_SECONDS, AP_PER_ROUND, ARMY, CORE, PACT, describePerks } from './rules.js';
import { EVENT_BY_ID, ACTION_BY_ID, CHAPTERS, RANK_TITLES } from './cards.js';
import { LOOK } from './art.js';
import { TERRAIN, withIndex, distance } from './map.js';
import { totals } from './chronicle.js';

export const MASTER = { id: 'master', name: 'เอลดริน', title: 'ผู้เฝ้าวัฏจักร' };

export const MESSENGERS = {
  sylvan: { name: 'ลิเรีย', title: 'นักส่งสารแห่งพงไพร', hello: ['ใบไม้กระซิบข่าวมาแล้วค่ะ', 'รากไม้ส่งข่าวมาถึงแล้วค่ะ'], end: 'ป่าจะจดจำรอบนี้ไว้ค่ะ' },
  dwarven: { name: 'บรอม', title: 'คนเดินสารใต้ภูเขา', hello: ['ข่าวจากเตาหลอมครับนาย', 'ค้อนเคาะสามที มีข่าวครับ'], end: 'งานดีต้องตีต่อครับ' },
  human: { name: 'ทีโอ', title: 'ผู้ประกาศข่าว', hello: ['ประกาศ ประกาศ ข่าวด่วนครับ', 'ข่าวใหม่มาแล้วครับท่าน'], end: 'โลกเปลี่ยนเร็ว เราต้องเปลี่ยนเร็วกว่าครับ' },
  nocturne: { name: 'เวสเปอร์', title: 'ผู้กระซิบยามราตรี', hello: ['เงามืดกระซิบมาว่า...', 'ความทรงจำเก่าบอกข้าว่า...'], end: 'ความลับทั้งหมดจะเผยตัวในที่สุด' },
  draconian: { name: 'คาร์ซ', title: 'ทหารม้าเพลิง', hello: ['รายงานตัวครับท่านผู้นำ', 'ไฟสัญญาณจุดแล้ว ฟังรายงาน'], end: 'ผู้แข็งแกร่งเท่านั้นที่อยู่รอด' },
  aquarian: { name: 'มาริน', title: 'ผู้ส่งสารทางน้ำ', hello: ['คลื่นพาข่าวมาถึงแล้วค่ะ', 'สายน้ำไหลมาพร้อมข่าวค่ะ'], end: 'ไหลไปกับกระแส แล้วจะถึงฝั่งค่ะ' },
  celestian: { name: 'ไอลา', title: 'อาลักษณ์แห่งดวงดาว', hello: ['ดวงดาวจารึกข่าวไว้ดังนี้', 'ข้าอ่านลิขิตฟ้ามาแล้ว'], end: 'ทุกก้าวจะถูกบันทึกบนท้องฟ้า' },
};

const CAT_ACTION = { technology: 'research', military: 'fortify', diplomacy: 'envoy' };
const OPENERS = [
  'วัฏจักรหมุนต่อ รอบที่ {r} เริ่มขึ้นแล้ว',
  'รุ่งอรุณของรอบที่ {r} มาถึง',
  'ลมเปลี่ยนทิศอีกครั้ง รอบที่ {r} เริ่มต้น',
  'เสียงระฆังจาก World Core ดังขึ้น นี่คือรอบที่ {r}',
];

const pick = (list, n) => list[((n % list.length) + list.length) % list.length];
const amounts = (obj, sign = '+') => Object.entries(obj || {}).filter(([, n]) => n).map(([r, n]) => `${RESOURCE_LABELS[r]} ${sign}${n}`).join(' ');
const tribeTh = id => (LOOK[id] && LOOK[id].th) || id;
const playerName = (state, k) => `${tribeTh(state.players[k].tribe)} (${state.players[k].name})`;

// ---------- บทสอนก่อนเริ่ม ----------
// target คือส่วนของหน้าจอที่จะส่องไฟให้ดู ถ้าหาไม่เจอ (เช่น คนดู) จะข้ามขั้นนั้นไป
export function tutorialSteps(state, mk) {
  const me = state.players[mk] && !state.players[mk].hidden ? state.players[mk] : null;
  const t = me && TRIBES.find(x => x.id === me.tribe);
  const ms = me && MESSENGERS[me.tribe];
  const extra = state.round === 1 ? ` รอบแรกได้เวลาเพิ่มอีก ${TUTORIAL_SECONDS / 60} นาทีไว้อ่านบทสอนนี้` : '';
  const steps = [
    { who: 'master', title: 'ยินดีต้อนรับสู่ ELYNDRA', text: `ข้าคือ${MASTER.name} ${MASTER.title} World Core ส่งสัญญาณครั้งแรกในรอบพันปี เจ็ดเผ่าต้องแข่งกันสร้างอารยธรรม ${ROUNDS} รอบ ผู้ที่คะแนนสูงสุดจะได้ฉายา World Sovereign` },
    me && { who: 'master', tab: 'city', target: '.la-tribeline', title: `เผ่าของท่านคือ${tribeTh(me.tribe)}`, text: `${t.name} แห่ง ${t.theme} ความสามารถพิเศษ: ${describePerks(t.perks)} ใช้ให้คุ้มแล้วท่านจะได้เปรียบ` },
    { who: 'master', target: '.la-mapslot, .la-nav [data-tab="map"]', title: 'แผนที่ ELYNDRA', text: 'ทุกเผ่าอยู่บนกระดานเดียวกัน ใจกลางคือ World Core ช่องม่วงคือหมอกที่ยังไม่มีใครสำรวจ ทหารเดินเข้าไปเมื่อไร ช่องจะพลิกเปิดให้ทุกคนเห็น บนมือถือกดแท็บแผนที่ด้านล่างเพื่อเปิด' },
    me && { who: 'master', target: '.la-mapslot, .la-nav [data-tab="map"]', title: 'สั่งทหาร', text: `บนแผนที่แตะทหารแล้วเลือกช่องปลายทาง เดินได้ไกล ${ARMY.move} ช่อง ทุกเผ่าเดินพร้อมกันตอนจบรอบ ช่องที่ยืนอยู่ตอนจบรอบจะถูกยึด ได้ผลผลิตและคะแนนดินแดน` },
    me && { who: 'master', target: '.la-mapslot, .la-nav [data-tab="map"]', title: 'รบ ปล้น และ World Core', text: `ถ้าทหารต่างเผ่าจบในช่องเดียวกันจะรบกัน ฝ่ายแพ้ถอยกลับเมือง บุกเมืองหลวงชนะได้ปล้นทรัพยากร ซากโบราณที่มีแสงม่วงซ่อนโบราณวัตถุ ใครเก็บได้ ${CORE.relics} ชิ้นแล้วยืนบนแท่นศิลาก่อน จะปลุก World Core ได้คะแนนก้อนใหญ่` },
    { who: 'master', target: '.la-hud', title: `รอบละ ${ROUND_SECONDS / 60} นาที`, text: `ทุกเผ่าวางแผนพร้อมกัน ไม่ต้องรอตา รอบจะจบเมื่อทุกเผ่ากดพร้อม หรือหมดเวลา${extra}` },
    { who: 'master', target: '[data-act="intro"]', title: 'เรื่องเล่าและการ์ดโลก', text: 'ต้นรอบจะมีหน้าต่างเล่าเรื่อง 1 บท ผลของมันเกิดกับทุกเผ่าทันที และมีการ์ดโลกให้เลือกตอบ ถ้าไม่เลือกจะได้ตัวเลือกสุดท้าย ปิดแล้วเปิดอ่านซ้ำได้ที่ปุ่มนี้ ถ้ายังไม่ตอบ หน้าเมืองจะมีแถบเตือน' },
    me && { who: 'master', tab: 'city', target: '[data-tour="res"]', title: 'ทรัพยากร 6 ชนิด', text: 'ทอง อาหาร ไม้ วัสดุ ความรู้ อิทธิพล ตัวเลขสีเขียวคือที่จะได้เพิ่มตอนจบรอบ ทรัพยากรของท่านเป็นความลับ เผ่าอื่นมองไม่เห็น' },
    me && { who: 'master', tab: 'city', target: '[data-tour="slots"]', title: 'อาคาร 4 ช่อง', text: `แตะช่องเพื่อสร้าง อัปเกรด หรือเปลี่ยนเป็นอาคารอื่น ใช้ 1 แอ็กชัน อาคารผลิตทรัพยากรทุกรอบ ยกได้ถึงระดับ ${MAX_LEVEL} ยิ่งสร้างเร็วยิ่งได้ผลผลิตนาน และทุกระดับได้คะแนนเมือง` },
    me && { who: 'master', tab: 'city', target: '[data-tour="acts"]', title: 'คำสั่งเก็บคะแนน', text: 'วิจัยได้การ์ดเทค ส่งทูตได้คะแนนการทูต สร้างป้อมได้คะแนนทหารและมีทหารได้มากขึ้น เกณฑ์ทหารได้กองใหม่ที่เมืองหลวง คำสั่งละ 1 แอ็กชัน' },
    me && { who: 'master', tab: 'cards', target: '.la-hand', title: 'การ์ดปฏิบัติการ', text: 'ท่านถือการ์ด 3 ใบ เล่นได้รอบละ 1 ใบโดยไม่ใช้แอ็กชัน จบรอบจั่วเติมให้ครบ เลือกจังหวะให้ดี เช่น เล่นแรงงานเสริมในรอบที่ทรัพยากรพร้อม' },
    me && { who: 'master', tab: 'city', target: '[data-tour="market"]', title: 'ตลาด', text: `แลกทรัพยากร ${MARKET.rate} ต่อ 1 ไม่ใช้แอ็กชัน รอบละ ${MARKET.tradesPerRound} ครั้ง ใช้ตอนขาดของนิดเดียว` },
    me && { who: 'master', tab: 'diplo', target: '[data-tour="diplo"]', title: 'การทูตและการค้า', text: `ยื่นข้อเสนอแลกของกับเผ่าอื่นได้ อีกฝ่ายกดรับแล้วของย้ายทันที และชวนกันเป็นพันธมิตร ${PACT.rounds} รอบ ได้อิทธิพลกับคะแนนการทูตทุกรอบ ไม่รบกันเอง ใครฉีกสัญญาก่อนจะติดป้ายผู้ทรยศ คุยต่อรองกันได้ที่ปุ่มแชท` },
    me && { who: 'master', tab: 'city', target: '.la-nav', title: 'แอ็กชันและปุ่มพร้อม', text: `ทุกรอบได้ ${AP_PER_ROUND} แอ็กชัน (วงกลมสีทองบนแถบบน) สั่งงานเสร็จแล้วกดพร้อม ถ้าเปลี่ยนใจก็กดยกเลิกได้ตราบใดที่รอบยังไม่จบ` },
    { who: 'master', target: '[data-act="score"]', title: 'การนับคะแนน', text: `จบ ${ROUNDS} รอบนับ ${Object.keys(SCORE).length} หมวด เต็ม ${MAX_SCORE} คะแนน แต่ละหมวดมีเพดาน และเก็บเต็มทุกหมวดไม่ทัน ต้องเลือกทางที่เผ่าตัวเองถนัด ดูคะแนนและพงศาวดารได้ที่ปุ่มถ้วยรางวัล` },
    me && { who: me.tribe, tab: 'city', target: '.la-herald-line', title: `${ms.name} ${ms.title}`, text: `${pick(ms.hello, 0)} ข้าจะประจำอยู่กับเผ่า${tribeTh(me.tribe)} ทุกต้นรอบจะมารายงานผลและบอกว่าตอนนี้ทำอะไรได้บ้าง แตะตรงนี้เพื่ออ่านรายงานเต็ม ในนั้นมีปุ่มสอนวิธีเล่นอีกครั้ง` },
  ];
  return steps.filter(Boolean);
}

// ---------- คำแนะนำจากผู้ส่งสาร ----------
function affordable(state, mk) {
  const p = state.players[mk];
  const out = [];
  const empty = p.slots.findIndex(b => !b);
  if (empty >= 0) {
    for (const b of BUILDING_TYPES) {
      if (E.validate(state, mk, { type: 'build', building: b, slot: empty }).ok) out.push({ kind: 'build', text: `สร้าง${BUILDINGS[b].label}` });
    }
  }
  p.slots.forEach((b, slot) => {
    if (b && b.level < MAX_LEVEL && E.validate(state, mk, { type: 'upgrade', slot }).ok) out.push({ kind: 'upgrade', text: `อัปเกรด${BUILDINGS[b.type].label}` });
  });
  for (const type of ['research', 'envoy', 'fortify', 'recruit', 'awaken']) {
    if (E.validate(state, mk, { type }).ok) out.push({ kind: type, text: ACTIONS[type].label });
  }
  return out;
}

// ลองเล่นการ์ดแต่ละใบบนสำเนา แล้วเลือกใบที่ทำให้สั่งงานได้มากขึ้น
function suggestCard(state, mk) {
  const p = state.players[mk];
  if (p.playedAction || !p.hand.length || p.ap <= 0) return null;
  const base = affordable(state, mk).length;
  let best = null;
  for (const id of new Set(p.hand)) {
    const card = ACTION_BY_ID[id];
    if (!card) continue;
    const copy = { ...state, log: [], players: { ...state.players, [mk]: structuredClone(p) } };
    try { E.applyOrder(copy, mk, { type: 'action', card: id }); } catch { continue; }
    let gain = affordable(copy, mk).length - base;
    if (card.effect.ap && base > 0) gain += 2;
    if (!best || gain > best.gain) best = { id, gain, card };
  }
  return best && best.gain > 0 ? best.card : null;
}

export function advise(state, mk) {
  const p = state.players[mk];
  if (!p || p.hidden || state.phase !== 'plan') return [];
  const tips = [];
  const add = (level, text, rank) => tips.push({ level, text, rank });
  const left = state.maxRounds - state.round;
  const ready = (state.ready || {})[mk];
  const m = E.modifiers(p);

  if (ready) {
    add('info', 'ท่านกดพร้อมแล้ว ถ้าอยากแก้แผนให้กดยกเลิกพร้อมก่อน', 0);
    return tips;
  }
  if (state.event && p.eventChoice == null) {
    const ev = EVENT_BY_ID[state.event];
    add('warn', `ยังไม่ได้ตอบการ์ดโลก ${ev ? ev.th : ''} ถ้าไม่เลือก จะได้ "${ev ? ev.choices.at(-1).label : 'ตัวเลือกสุดท้าย'}"`, 1);
  }
  if (left === 0) add('warn', `รอบสุดท้ายแล้ว ทองทุก ${SCORE.economy.goldPerPoint} = 1 คะแนน (เต็ม ${SCORE.economy.cap}) ทรัพยากรอื่นไม่นับ แลกเป็นทองที่ตลาดก่อนจบ`, 2);

  const can = affordable(state, mk);
  if (p.ap > 0) {
    if (can.length) {
      const names = [...new Set(can.map(c => c.text))];
      add('tip', `เหลือ ${p.ap} แอ็กชัน ตอนนี้จ่ายไหว: ${names.slice(0, 4).join(', ')}${names.length > 4 ? ' และอื่น ๆ' : ''}`, 3);
    } else {
      const most = RESOURCES.filter(r => r !== 'gold' || left > 0).sort((a, b) => p.res[b] - p.res[a])[0];
      const rate = m.tradeRate || MARKET.rate;
      add('tip', p.res[most] >= rate
        ? `ทรัพยากรยังไม่พอทำคำสั่งไหนเลย ลองแลก${RESOURCE_LABELS[most]}ที่มี ${p.res[most]} ที่ตลาด (${rate} ต่อ 1)`
        : 'ทรัพยากรยังไม่พอทำคำสั่งไหนเลย รอผลผลิตรอบหน้าแล้วกดพร้อมได้', 3);
    }
  }

  const card = suggestCard(state, mk);
  if (card) add('tip', `ลองเล่นการ์ด ${card.th}: ${describeCardShort(card)}`, 4);
  else if (!p.playedAction && p.hand.length) add('info', `มีการ์ดในมือ ${p.hand.length} ใบ เล่นได้ 1 ใบในรอบนี้`, 8);

  const sc = E.score(p);
  for (const [cat, act] of Object.entries(CAT_ACTION)) {
    const cap = SCORE[cat].cap;
    if (sc.raw[cat] >= cap && can.some(c => c.kind === act)) add('info', `หมวด${SCORE[cat].label}เต็ม ${cap} แล้ว ${ACTIONS[act].label}เพิ่มไม่ได้คะแนน`, 3.8);
  }
  const empty = p.slots.filter(b => !b).length;
  if (empty && state.round <= 5) add('tip', `ยังมีช่องว่าง ${empty} ช่อง สร้างอาคารเร็วได้ผลผลิตนานกว่า`, 6);
  if (left > 0 && left <= 2 && can.some(c => c.kind === 'build')) add('info', `เหลืออีก ${left} รอบ อาคารใหม่ผลิตได้อีกไม่กี่ครั้ง คำสั่งที่ได้คะแนนทันทีอาจคุ้มกว่า`, 7);
  if (m.focusIncome > 0 && state.round <= 2) add('info', `ทรัพยากรเสริมของเผ่าท่านตอนนี้คือ${RESOURCE_LABELS[p.focus]} (+${m.focusIncome}) เปลี่ยนได้ทุกรอบ`, 9);
  for (const tip of mapTips(state, mk, can)) add(...tip);
  for (const tip of diploTips(state, mk)) add(...tip);

  return tips.sort((a, b) => a.rank - b.rank).slice(0, 3).map(({ level, text }) => ({ level, text }));
}

function describeCardShort(card) {
  const e = card.effect;
  if (e.gain) return `ได้ ${amounts(e.gain)} ทันที`;
  if (e.ap) return `แอ็กชัน +${e.ap} ในรอบนี้`;
  if (e.temp) return `เฉพาะรอบนี้ ${describePerks(e.temp)}`;
  return '';
}

// คำแนะนำเรื่องแผนที่: ทหารว่าง ซากโบราณใกล้ ๆ ศัตรูประชิด และ World Core
function mapTips(state, mk, can) {
  if (!state.map) return [];
  const map = withIndex(state.map);
  const p = state.players[mk];
  const tips = [];
  const mine = E.armiesOf(state, mk);
  const idle = mine.filter(a => !(p.marches || []).some(mv => mv.army === a.id));
  if (can.some(c => c.kind === 'awaken')) tips.push(['warn', 'พร้อมปลุก World Core แล้ว! เปิดแผนที่ แตะแท่นศิลาที่ทหารยืนอยู่ แล้วกดปลุก', 1.5]);
  else if ((p.relics || 0) >= CORE.relics && !(state.coreBy || []).length) tips.push(['warn', `มีโบราณวัตถุครบ ${CORE.relics} ชิ้นแล้ว ส่งทหารไปยืนบนแท่นศิลารอบ World Core เพื่อปลุกในรอบถัดไป`, 2]);
  const capital = map.tiles[map.capitals[mk]];
  const threat = Object.entries(state.players).find(([k]) => k !== mk && E.armiesOf(state, k).some(a => distance(map.tiles[a.tile], capital) <= 2));
  if (threat) tips.push(['warn', `ทหาร${tribeTh(threat[1].tribe)}อยู่ใกล้เมืองหลวงของท่าน วางทหารเฝ้าหรือสร้างป้อมไว้ก่อนโดนปล้น`, 2.5]);
  if (p.ap > 0 && idle.length) {
    let ruin = null;
    for (const a of idle) {
      for (const [id, path] of E.reachable(state, a)) {
        const t = map.tiles[id];
        if (t.open && t.t === 'ruins' && t.loot && (!ruin || path.length < ruin.path.length)) ruin = { a, path, t };
      }
    }
    if (ruin) tips.push(['tip', `ซากโบราณที่ยังมีของอยู่ห่างกองที่ ${ruin.a.id} แค่ ${ruin.path.length} ช่อง ส่งไปค้นหาได้เลย`, 3.5]);
    else tips.push(['tip', `ทหาร ${idle.length} กองยังว่าง เปิดแผนที่สั่งเดินทัพไปยึดดินแดนหรือสำรวจหมอก`, 4.5]);
  }
  return tips;
}

// คำแนะนำเรื่องการทูต: ข้อเสนอและคำชวนที่รอคำตอบ สัญญาใกล้หมด
function diploTips(state, mk) {
  const tips = [];
  const offers = (state.offers || []).filter(o => o.to === mk);
  const invites = (state.invites || []).filter(x => x.to === mk);
  if (offers.length) tips.push(['tip', `มีข้อเสนอค้าขายจาก${offers.map(o => tribeTh(state.players[o.from].tribe)).join(' และ ')}รอคำตอบ ดูที่การ์ดการทูต ไม่ตอบภายในรอบนี้ข้อเสนอจะหายไป`, 1.2]);
  if (invites.length) tips.push(['tip', `${invites.map(x => tribeTh(state.players[x.from].tribe)).join(' และ ')}ชวนท่านเป็นพันธมิตร ตอบรับหรือปฏิเสธได้ที่การ์ดการทูต`, 1.3]);
  const pact = E.pactOf(state, mk);
  if (pact && pact.until === state.round) tips.push(['info', 'สัญญาพันธมิตรจะครบกำหนดตอนจบรอบนี้ ถ้ายังอยากเป็นพันธมิตรต่อ ชวนกันใหม่ได้รอบหน้า', 5]);
  return tips;
}

// ---------- รายงานรอบก่อน (ข้อมูลของเผ่าตัวเองเท่านั้น) ----------
export function report(state, mk) {
  const p = state.players[mk];
  if (!p || p.hidden || state.round <= 1 || !p.lastGain) return null;
  const r = state.round - 1;
  const notes = [];
  for (const e of state.log || []) {
    if (e.round !== r || e.seat !== mk) continue;
    if (e.kind === 'event') {
      const ev = EVENT_BY_ID[e.event];
      if (ev) notes.push(`การ์ดโลก ${ev.th}: ${ev.choices[e.choice].label}`);
    } else {
      const line = mapNote(state, e);
      if (line) notes.push(line);
    }
  }
  if (p.lastAction && ACTION_BY_ID[p.lastAction]) notes.push(`เล่นการ์ด ${ACTION_BY_ID[p.lastAction].th}`);
  return { round: r, gain: p.lastGain, notes: notes.slice(0, 7) };
}

const tileTh = (state, id) => {
  const t = state.map && state.map.tiles[id];
  return t ? TERRAIN[t.t].th : 'ช่องหนึ่ง';
};
const lootText = loot => Object.entries(loot || {}).map(([r, n]) => `${RESOURCE_LABELS[r]} ${n}`).join(' ') || 'ไม่ได้อะไร';

function mapNote(state, e) {
  const who = k => (state.players[k] ? tribeTh(state.players[k].tribe) : 'อีกเผ่า');
  switch (e.kind) {
    case 'relic': return `ทหารค้นซากโบราณพบโบราณวัตถุ! คะแนนภารกิจ +${SCORE.quests.perRelic}`;
    case 'find': return `ค้นซากโบราณไม่พบโบราณวัตถุ แต่ได้${RESOURCE_LABELS[e.resource]}กลับมา`;
    case 'empty': return 'ค้นซากโบราณแล้วยังไม่เจออะไร อยู่ต่ออีกรอบเพื่อค้นใหม่ได้';
    case 'explore': return `สำรวจหมอกพบ${TERRAIN[e.terrain] ? TERRAIN[e.terrain].th : 'ดินแดนใหม่'}`;
    case 'blocked': return 'ทหารเดินไปเจอทะเลสาบขวาง เลยหยุดก่อนถึงปลายทาง';
    case 'claim': return `ปักธงยึด${tileTh(state, e.tile)}ได้แล้ว`;
    case 'capture': return `ตีได้${tileTh(state, e.tile)}มาจากเผ่า${who(e.from)}`;
    case 'lost': return `เสีย${tileTh(state, e.tile)}ให้เผ่า${who(e.by)}`;
    case 'battle': return e.won ? `ชนะศึกที่${tileTh(state, e.tile)} กับเผ่า${e.foes.map(who).join(' และ ')}` : `แพ้ศึกที่${tileTh(state, e.tile)} ทหารถอยกลับเมืองหลวง`;
    case 'raid': return `ปล้นเมืองหลวงเผ่า${who(e.target)}ได้ ${lootText(e.loot)}`;
    case 'raided': return `ถูกเผ่า${who(e.by)}ปล้นเมืองหลวง เสีย ${lootText(e.loot)}`;
    case 'repelled': return `บุกเผ่า${who(e.target)}ไม่สำเร็จ ทหารถอยกลับ`;
    case 'defended': return `ต้านการบุกของเผ่า${who(e.by)}ไว้ได้`;
    case 'core': return `ปลุก World Core สำเร็จ! คะแนน World Core +${SCORE.worldCore.cap}`;
    case 'core-fail': return 'ปลุก World Core ไม่สำเร็จ ทหารไม่ได้อยู่บนแท่นศิลาตอนจบรอบ';
    case 'deal': return `ค้าขายกับเผ่า${who(e.with)}สำเร็จ ให้ ${lootText(e.give)} ได้ ${lootText(e.want)}`;
    case 'deal-in': return `รับข้อเสนอของเผ่า${who(e.with)} ให้ ${lootText(e.give)} ได้ ${lootText(e.want)}`;
    case 'pact': return `ทำสัญญาพันธมิตรกับเผ่า${(e.members || []).filter(k => k !== e.seat).map(who).join(' และ ')}`;
    case 'betray': return `ฉีกสัญญาพันธมิตร ทุกเผ่าเห็นป้ายผู้ทรยศแล้ว คะแนนการทูต −${PACT.betrayPenalty}`;
    case 'pact-end': return 'สัญญาพันธมิตรครบกำหนด แยกทางกันอย่างสงบ';
    default: return '';
  }
}

// ---------- ข่าวสาธารณะจากทั่วแผ่นดิน ----------
function news(state, mk) {
  const out = [];
  const r = state.round - 1;
  if (r < 1) return out;
  for (const e of state.log || []) {
    if (e.round !== r || e.seat === mk || !state.players[e.seat]) continue;
    const who = playerName(state, e.seat);
    if (e.kind === 'relic') out.push(`${who} พบโบราณวัตถุ`);
    else if (e.kind === 'core') out.push(`${who} ปลุก World Core สำเร็จ!`);
    else if (e.kind === 'raid') out.push(`${who} ปล้นเมืองหลวงของ${state.players[e.target] ? tribeTh(state.players[e.target].tribe) : 'อีกเผ่า'}`);
    else if (e.kind === 'capture') out.push(`${who} ตีได้${tileTh(state, e.tile)}`);
    else if (e.kind === 'battle' && e.won) out.push(`${who} ชนะศึกที่${tileTh(state, e.tile)}`);
    else if (e.kind === 'betray') out.unshift(`${who} ฉีกสัญญาพันธมิตร ระวังให้ดี!`);
    else if (e.kind === 'pact') out.push(`${who} เป็นพันธมิตรกับ${(e.members || []).filter(k => k !== e.seat && state.players[k]).map(k => k === mk ? 'ท่าน' : tribeTh(state.players[k].tribe)).join(' และ ')}`);
    else if (e.kind === 'deal' && e.with !== mk && state.players[e.with]) out.push(`${who} ค้าขายกับ${tribeTh(state.players[e.with].tribe)}`);
  }
  // ใครใกล้ปลุก World Core บ้าง (จำนวนโบราณวัตถุเปิดเผย)
  if (!(state.coreBy || []).length) {
    for (const [k, p] of Object.entries(state.players)) {
      if (k !== mk && (p.relics || 0) >= CORE.relics - 1) out.unshift(`${playerName(state, k)} มีโบราณวัตถุ ${p.relics}/${CORE.relics} ชิ้นแล้ว ใกล้ปลุก World Core`);
    }
  }
  for (const [k, p] of Object.entries(state.players)) {
    if (k !== mk && p.lastAction && ACTION_BY_ID[p.lastAction]) out.push(`${playerName(state, k)} ใช้การ์ด ${ACTION_BY_ID[p.lastAction].th}`);
  }
  // คะแนนที่เปิดเผย (เมือง เทค ทหาร ทูต ภารกิจ) ไม่รวมทองที่เป็นความลับ
  const open = Object.entries(state.players).map(([k, p]) => {
    const sc = E.score({ ...p, res: { ...(p.res || {}), gold: 0 } });
    return { k, total: sc.total - sc.categories.economy };
  }).sort((a, b) => b.total - a.total);
  if (open.length > 1 && open[0].total > open[1].total) out.push(`ผู้นำคะแนนที่เปิดเผยตอนนี้คือ ${playerName(state, open[0].k)} ${open[0].total} คะแนน`);
  return out.slice(0, 4);
}

// ---------- คำพูดเปิดรอบของผู้ดำเนินเกม ----------
export function masterLines(state, mk) {
  if (state.phase === 'end') return finalLines(state, mk).master;
  const r = state.round;
  const ch = CHAPTERS[r - 1];
  const lines = [];
  if (r === 1) lines.push(`ยินดีต้อนรับสู่ ELYNDRA เหล่าผู้ปกครอง ข้าคือ${MASTER.name} ${MASTER.title}`);
  else if (r === state.maxRounds) lines.push('นี่คือรอบสุดท้าย ทุกการตัดสินใจจะถูกจารึกไว้ตลอดกาล');
  else lines.push(`${pick(OPENERS, r).replace('{r}', r)} จาก ${state.maxRounds} รอบ`);
  // รายละเอียดผลอยู่บนการ์ดเนื้อเรื่องและการ์ดโลกแล้ว ผู้ดำเนินเกมจึงเล่าแค่ใจความ
  if (ch) lines.push(`บทที่ ${r} "${ch.title}" ${ch.text}`);
  const ev = EVENT_BY_ID[state.event];
  if (ev) lines.push(`การ์ดโลกรอบนี้คือ ${ev.th} ทุกเผ่าต้องเลือกทางของตัวเอง`);
  return lines;
}

export function messengerLines(state, mk) {
  const p = state.players[mk];
  if (!p || p.hidden) return null;
  const ms = MESSENGERS[p.tribe];
  if (state.phase === 'end') return { ...ms, tribe: p.tribe, hello: finalLines(state, mk).messenger, report: null, tips: [] };
  return { ...ms, tribe: p.tribe, hello: pick(ms.hello, state.round), report: report(state, mk), tips: advise(state, mk) };
}

export function roundBrief(state, mk) {
  return { round: state.round, master: masterLines(state, mk), news: news(state, mk), messenger: messengerLines(state, mk) };
}

// ---------- พิธีปิด Season ----------
export function finalLines(state, mk) {
  const st = E.standings(state);
  const master = ['Season 1 จบลงแล้ว World Core เปิดออกเพียงเสี้ยวเดียว'];
  if (st.length) {
    const top = st[0];
    master.push(`ฉายา World Sovereign เป็นของ ${playerName(state, top.seat)} ด้วย ${top.total} คะแนน`);
    if (st[1]) master.push(`${RANK_TITLES[1]} คือ ${playerName(state, st[1].seat)} ${st[1].total} คะแนน`);
  }
  let messenger = '';
  const i = st.findIndex(x => x.seat === mk);
  if (i >= 0) {
    const mine = st[i];
    const best = Object.entries(mine.categories).filter(([c]) => c !== 'worldCore').sort((a, b) => b[1] - a[1])[0];
    const ms = MESSENGERS[state.players[mk].tribe];
    messenger = `เผ่า${tribeTh(state.players[mk].tribe)}ได้อันดับ ${i + 1} จาก ${st.length} ด้วย ${mine.total} คะแนน หมวดที่เด่นที่สุดคือ${SCORE[best[0]].label} ${best[1]} คะแนน ${ms.end}`;
  }
  return { master, messenger };
}

// ข้อความทั้งก้อนสำหรับอ่านออกเสียง
export function speechText(brief) {
  const parts = [...brief.master];
  if (brief.messenger) {
    parts.push(`${brief.messenger.name}: ${brief.messenger.hello}`);
    if (brief.messenger.tips[0]) parts.push(brief.messenger.tips[0].text);
  }
  return parts.join(' ');
}

// ---------- พงศาวดาร: เล่าเหตุการณ์สาธารณะของแต่ละรอบ ----------
export function chronicleLines(state, entry, mk) {
  const name = k => (state.players[k] ? tribeTh(state.players[k].tribe) : 'อีกเผ่า');
  const names = list => (list || []).map(name).join(' และ ');
  const lines = [];
  for (const it of entry.hi || []) {
    let text = '';
    switch (it.k) {
      case 'core': text = `${name(it.s)} ปลุก World Core สำเร็จ แสงจากใจกลาง ELYNDRA ส่องไปทั่วแผ่นดิน`; break;
      case 'betray': text = `${name(it.s)} ฉีกสัญญาพันธมิตร`; break;
      case 'raid': text = `${name(it.s)} บุกปล้นเมืองหลวงของ${name(it.t)}`; break;
      case 'capture': text = `${name(it.s)} ตี${tileTh(state, it.tile)}มาจาก${name(it.f)}`; break;
      case 'battle': text = `${names(it.s)} ชนะศึกที่${tileTh(state, it.tile)}${it.foes && it.foes.length ? ` เหนือ${names(it.foes)}` : ''}`; break;
      case 'relic': text = `${name(it.s)} พบโบราณวัตถุในซากโบราณ`; break;
      case 'pact': text = `${name(it.s)} ร่วมเป็นพันธมิตรกับ${names((it.m || []).filter(k => k !== it.s))}`; break;
      case 'deal': text = `${name(it.s)} ค้าขายกับ${name(it.w)}`; break;
      case 'claim': {
        const c = it.c || { [it.s]: it.n };
        text = `ปักธงยึดดินแดนใหม่: ${Object.entries(c).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${name(k)} ${n} ช่อง`).join(' · ')}`;
        break;
      }
      default: break;
    }
    if (!text) continue;
    const who = [].concat(it.s || [], it.t || [], it.f || [], it.w || [], it.k === 'pact' ? it.m || [] : [], it.foes || [], it.c ? Object.keys(it.c) : []);
    lines.push({ k: it.k, text, mine: who.includes(mk) });
  }
  if (!lines.length) lines.push({ k: 'quiet', text: 'ไม่มีเหตุการณ์ใหญ่บนแผนที่ ทุกเผ่าเร่งสร้างเมืองกันอย่างเงียบ ๆ', mine: false });
  return lines;
}

// ---------- รางวัลพิเศษตอนจบเกม ----------
export function awards(state) {
  const seats = Object.keys(state.players);
  const tot = totals(state.chronicle, seats);
  const list = [];
  const best = (id, title, desc, val, unit) => {
    const vals = seats.map(s => [s, val(s) || 0]);
    const max = Math.max(...vals.map(v => v[1]));
    if (max <= 0) return;
    list.push({ id, title, desc, seats: vals.filter(v => v[1] === max).map(v => v[0]), value: max, unit });
  };
  if ((state.coreBy || []).length) list.push({ id: 'core', title: 'ผู้ปลุก World Core', desc: 'ไปถึงใจกลาง ELYNDRA ก่อนใคร', seats: [...state.coreBy], value: null });
  best('war', 'จอมทัพ', 'ชนะศึกและปล้นเมืองมากที่สุด', s => tot[s].battles + tot[s].raids, 'ครั้ง');
  best('land', 'นักบุกเบิก', 'ครองดินแดนมากที่สุดตอนจบเกม', s => state.players[s].lands, 'ช่อง');
  best('relic', 'นักล่าโบราณวัตถุ', 'เก็บโบราณวัตถุได้มากที่สุด', s => state.players[s].relics, 'ชิ้น');
  best('trade', 'พ่อค้าแห่ง ELYNDRA', 'ค้าขายกับเผ่าอื่นบ่อยที่สุด', s => tot[s].deals, 'ครั้ง');
  best('diplo', 'ผู้ทรงอิทธิพล', 'คะแนนการทูตสูงสุด', s => E.score(state.players[s]).categories.diplomacy, 'คะแนน');
  const ch = state.chronicle || [];
  if (ch.length >= 4) {
    const a = ch[ch.length - 4].tot || {};
    const b = ch[ch.length - 1].tot || {};
    best('rise', 'ดาวรุ่งท้ายเกม', 'คะแนนพุ่งแรงที่สุดใน 3 รอบสุดท้าย', s => (b[s] || 0) - (a[s] || 0), 'คะแนน');
  }
  const traitors = seats.filter(s => state.players[s].traitor);
  if (traitors.length) list.push({ id: 'traitor', title: 'ผู้ทรยศ', desc: 'ถูกจารึกไว้ว่าเคยฉีกสัญญาพันธมิตร', seats: traitors, value: null });
  return list;
}
