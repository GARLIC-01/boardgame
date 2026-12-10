// ผู้ดำเนินเกมของ THE LAST AGE
// เอลดริน ผู้เฝ้าวัฏจักร สอนวิธีเล่นก่อนเริ่ม และเปิดแต่ละรอบ
// ผู้ส่งสารประจำเผ่ารายงานผลรอบก่อนและแนะนำสิ่งที่ทำได้ตอนนี้
// ทุกอย่างคำนวณจากสถานะเกมที่ผู้เล่นคนนั้นเห็นอยู่แล้ว จึงไม่เปิดเผยความลับของเผ่าอื่น
import * as E from './engine.js';
import { TRIBES, BUILDINGS, BUILDING_TYPES, MAX_LEVEL, ACTIONS, SCORE, MAX_SCORE, RESOURCES, RESOURCE_LABELS, MARKET, ROUNDS, describePerks } from './rules.js';
import { EVENT_BY_ID, ACTION_BY_ID, CHAPTERS, RANK_TITLES } from './cards.js';
import { LOOK } from './art.js';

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

const CAT_ACTION = { technology: 'research', military: 'fortify', diplomacy: 'envoy', quests: 'expedition' };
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
  const extra = state.round === 1 ? ' รอบแรกได้เวลาเพิ่มอีก 5 นาทีไว้อ่านบทสอนนี้' : '';
  const steps = [
    { who: 'master', title: 'ยินดีต้อนรับสู่ ELYNDRA', text: `ข้าคือ${MASTER.name} ${MASTER.title} World Core ส่งสัญญาณครั้งแรกในรอบพันปี เจ็ดเผ่าต้องแข่งกันสร้างอารยธรรม ${ROUNDS} รอบ ผู้ที่คะแนนสูงสุดจะได้ฉายา World Sovereign` },
    me && { who: 'master', target: '.la-mytribe', title: `เผ่าของท่านคือ${tribeTh(me.tribe)}`, text: `${t.name} แห่ง ${t.theme} ความสามารถพิเศษ: ${describePerks(t.perks)} ใช้ให้คุ้มแล้วท่านจะได้เปรียบ` },
    { who: 'master', target: '.la-board', title: 'แผนที่ ELYNDRA', text: 'เมืองหลวงทั้งเจ็ดล้อม World Core ไว้ เมืองโตตามอาคารที่สร้าง กำแพงหนาขึ้นตามการทหาร แตะเมืองไหนก็ได้เพื่อดูข้อมูลที่เปิดเผย' },
    { who: 'master', target: '.la-head', title: 'รอบละ 10 นาที', text: `ทุกเผ่าวางแผนพร้อมกัน ไม่ต้องรอตา รอบจะจบเมื่อทุกเผ่ากดพร้อม หรือหมดเวลา${extra}` },
    { who: 'master', target: '.la-story', title: 'การ์ดเนื้อเรื่อง', text: 'ต้นรอบข้าจะเปิดเรื่องราว 1 บท ผลของมันเกิดกับทุกเผ่าทันที บางบทให้รางวัลเฉพาะเผ่าที่ทำเงื่อนไขได้' },
    { who: 'master', target: '.la-event:not(.la-story)', title: 'การ์ดโลก', text: 'โลกจะยื่นทางเลือกให้ทุกรอบ ท่านเลือกตอบเองได้ ค่าใช้จ่ายหักทันที ผลเกิดตอนจบรอบ ถ้าไม่เลือกจะได้ตัวเลือกสุดท้าย' },
    me && { who: 'master', target: '[data-tour="res"]', title: 'ทรัพยากร 6 ชนิด', text: 'ทอง อาหาร ไม้ วัสดุ ความรู้ อิทธิพล ตัวเลขสีเขียวคือที่จะได้เพิ่มตอนจบรอบ ทรัพยากรของท่านเป็นความลับ เผ่าอื่นมองไม่เห็น' },
    me && { who: 'master', target: '[data-tour="slots"]', title: 'อาคาร 4 ช่อง', text: `สร้างหรืออัปเกรดใช้ 1 AP อาคารผลิตทรัพยากรทุกรอบ ยกได้ถึงระดับ ${MAX_LEVEL} ยิ่งสร้างเร็วยิ่งได้ผลผลิตนาน และทุกระดับได้คะแนนเมือง` },
    me && { who: 'master', target: '[data-tour="acts"]', title: 'คำสั่งเก็บคะแนน', text: 'วิจัยได้การ์ดเทค ส่งทูตได้คะแนนการทูต สร้างป้อมได้คะแนนทหาร ออกสำรวจลุ้นโบราณวัตถุ คำสั่งละ 1 AP' },
    me && { who: 'master', target: '.la-hand', title: 'การ์ดปฏิบัติการ', text: 'ท่านถือการ์ด 3 ใบ เล่นได้รอบละ 1 ใบโดยไม่ใช้ AP จบรอบจั่วเติมให้ครบ เลือกจังหวะให้ดี เช่น เล่นแรงงานเสริมในรอบที่ทรัพยากรพร้อม' },
    me && { who: 'master', target: '[data-tour="market"]', title: 'ตลาด', text: `แลกทรัพยากร ${MARKET.rate} ต่อ 1 ไม่ใช้ AP รอบละ ${MARKET.tradesPerRound} ครั้ง ใช้ตอนขาดของนิดเดียว` },
    me && { who: 'master', target: '.la-dock', title: 'AP และปุ่มพร้อม', text: 'ทุกรอบได้ 3 AP สั่งงานเสร็จแล้วกดพร้อม ถ้าเปลี่ยนใจก็กดยกเลิกได้ตราบใดที่รอบยังไม่จบ' },
    { who: 'master', target: '.la-tabs', title: 'การนับคะแนน', text: `จบ ${ROUNDS} รอบนับ 6 หมวด เต็ม ${MAX_SCORE} คะแนน แต่ละหมวดมีเพดาน และเก็บเต็มทุกหมวดไม่ทัน ต้องเลือกทางที่เผ่าตัวเองถนัด ดูคะแนนได้ที่แท็บคะแนน` },
    me && { who: me.tribe, target: '.la-herald', title: `${ms.name} ${ms.title}`, text: `${pick(ms.hello, 0)} ข้าจะประจำอยู่กับเผ่า${tribeTh(me.tribe)} ทุกต้นรอบจะมารายงานผลและบอกว่าตอนนี้ทำอะไรได้บ้าง ถ้าอยากฟังบทสอนอีกครั้ง กดปุ่มสอนวิธีเล่นได้เลย` },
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
  for (const type of ['research', 'envoy', 'fortify', 'expedition']) {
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
      add('tip', `เหลือ ${p.ap} AP ตอนนี้จ่ายไหว: ${names.slice(0, 4).join(', ')}${names.length > 4 ? ' และอื่น ๆ' : ''}`, 3);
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
    if (sc.raw[cat] >= cap && can.some(c => c.kind === act)) add('info', `หมวด${SCORE[cat].label}เต็ม ${cap} แล้ว ${ACTIONS[act].label}เพิ่มไม่ได้คะแนน`, 5);
  }
  const empty = p.slots.filter(b => !b).length;
  if (empty && state.round <= 5) add('tip', `ยังมีช่องว่าง ${empty} ช่อง สร้างอาคารเร็วได้ผลผลิตนานกว่า`, 6);
  if (left > 0 && left <= 2 && can.some(c => c.kind === 'build')) add('info', `เหลืออีก ${left} รอบ อาคารใหม่ผลิตได้อีกไม่กี่ครั้ง คำสั่งที่ได้คะแนนทันทีอาจคุ้มกว่า`, 7);
  if (m.focusIncome > 0 && state.round <= 2) add('info', `ทรัพยากรเสริมของเผ่าท่านตอนนี้คือ${RESOURCE_LABELS[p.focus]} (+${m.focusIncome}) เปลี่ยนได้ทุกรอบ`, 9);
  if (can.some(c => c.kind === 'expedition')) add('info', `ออกสำรวจตอนนี้มีโอกาสพบโบราณวัตถุ ${Math.round(E.expeditionChance(p) * 100)}%`, 10);

  return tips.sort((a, b) => a.rank - b.rank).slice(0, 3).map(({ level, text }) => ({ level, text }));
}

function describeCardShort(card) {
  const e = card.effect;
  if (e.gain) return `ได้ ${amounts(e.gain)} ทันที`;
  if (e.ap) return `AP +${e.ap} ในรอบนี้`;
  if (e.temp) return `เฉพาะรอบนี้ ${describePerks(e.temp)}`;
  return '';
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
    } else if (e.kind === 'relic') notes.push(`คณะสำรวจพบโบราณวัตถุ! คะแนนภารกิจ +${SCORE.quests.perRelic}`);
    else if (e.kind === 'find') notes.push(`คณะสำรวจไม่พบโบราณวัตถุ แต่ได้${RESOURCE_LABELS[e.resource]}กลับมา`);
    else if (e.kind === 'empty') notes.push('คณะสำรวจกลับมามือเปล่า');
  }
  if (p.lastAction && ACTION_BY_ID[p.lastAction]) notes.push(`เล่นการ์ด ${ACTION_BY_ID[p.lastAction].th}`);
  return { round: r, gain: p.lastGain, notes };
}

// ---------- ข่าวสาธารณะจากทั่วแผ่นดิน ----------
function news(state, mk) {
  const out = [];
  const r = state.round - 1;
  if (r < 1) return out;
  for (const e of state.log || []) {
    if (e.round === r && e.kind === 'relic' && e.seat !== mk && state.players[e.seat]) out.push(`${playerName(state, e.seat)} พบโบราณวัตถุ`);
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
  return out.slice(0, 3);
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
