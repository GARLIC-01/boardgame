// THE LAST AGE: ค่าคงที่ของกติกา ตัวเลขทั้งหมดยังเป็นค่าทดลอง ต้องผ่านการจำลองก่อนล็อกจริง
export const ROUNDS = 12;
export const PLAYERS = 7; // ออกแบบสำหรับ 7 เผ่า
export const MIN_PLAYERS = 2; // เล่นน้อยกว่านี้ได้เพราะคะแนนของแต่ละเผ่าไม่ขึ้นกับเผ่าอื่น
export const ROUND_SECONDS = 300; // เวลาวางแผนต่อรอบ
export const TUTORIAL_SECONDS = 180; // รอบแรกได้เวลาเพิ่มไว้ฟังบทสอน
export const AP_PER_ROUND = 3;
export const SLOTS = 4;
export const MAX_LEVEL = 3;
export const LOG_LIMIT = 200;

export const RESOURCES = ['gold', 'food', 'wood', 'materials', 'knowledge', 'influence'];

export const RESOURCE_LABELS = {
  gold: 'ทอง',
  food: 'อาหาร',
  wood: 'ไม้',
  materials: 'วัสดุ',
  knowledge: 'ความรู้',
  influence: 'อิทธิพล',
};

export const START_RESOURCES = { gold: 4, food: 4, wood: 4, materials: 2, knowledge: 0, influence: 0 };

// รายได้พื้นฐานจากเมืองหลวงทุกรอบ (Production = Base + Building + Bonus)
export const BASE_INCOME = { gold: 1, food: 1, wood: 1, materials: 1 };

export const BUILDINGS = {
  farm: { label: 'ฟาร์ม', cost: { wood: 3, gold: 2 }, produces: 'food' },
  lumber: { label: 'โรงไม้', cost: { gold: 3, food: 2 }, produces: 'wood' },
  mine: { label: 'เหมือง', cost: { wood: 3, gold: 2 }, produces: 'materials' },
  treasury: { label: 'คลัง', cost: { materials: 3, wood: 2 }, produces: 'gold' },
  academy: { label: 'สถาบัน', cost: { materials: 3, gold: 3 }, produces: 'knowledge' },
  embassy: { label: 'สถานทูต', cost: { gold: 3, knowledge: 2 }, produces: 'influence' },
};

export const BUILDING_TYPES = Object.keys(BUILDINGS);

// เปลี่ยนอาคาร: ได้ค่าสร้างเดิมคืนครึ่งหนึ่ง และระดับลดลงหนึ่งขั้น (ต่ำสุดระดับ 1)
export const CONVERT = { refundShare: 0.5, levelDrop: 1 };

// ตลาด NPC: แลกทรัพยากรชนิดใดก็ได้ในอัตราคงที่ จำกัดจำนวนครั้งต่อรอบเพื่อกันการปั๊ม
export const MARKET = { rate: 3, tradesPerRound: 2 };

export const ACTIONS = {
  research: { label: 'วิจัย', cost: { knowledge: 5 } },
  envoy: { label: 'ส่งทูต', cost: { influence: 4 } },
  fortify: { label: 'สร้างป้อม', cost: { materials: 3, wood: 1 } },
  recruit: { label: 'เกณฑ์ทหาร', cost: { food: 2, materials: 1 } },
  march: { label: 'เดินทัพ', cost: {} },
  awaken: { label: 'ปลุก World Core', cost: { knowledge: 4 } },
};

// ทหารบนกระดาน: เดินพร้อมกันทุกเผ่าตอนจบรอบ รบกันเมื่อจบในช่องเดียวกัน
export const ARMY = {
  start: 1, // กองทหารตอนเริ่มเกม
  base: 2, // มีได้กี่กองถ้ายังไม่มีป้อม
  max: 6, // สูงสุดไม่เกินนี้
  move: 2, // เดินได้ไกลสุดกี่ช่องต่อคำสั่ง
  landDefense: 1, // โบนัสป้องกันในดินแดนของตัวเอง
  capitalDefense: 2, // โบนัสป้องกันที่เมืองหลวง
  raid: 3, // ปล้นทรัพยากรได้กี่ชิ้น
};

// เผ่าแรกที่มีโบราณวัตถุครบและมีทหารยืนบนแท่นศิลา ปลุก World Core ได้คะแนนก้อนใหญ่
export const CORE = { relics: 3 };

// ค้นซากโบราณ: ทหารที่จบรอบบนซากที่ยังมีแสงม่วงจะค้นหาทุกรอบ
export const EXPEDITION = {
  chance: 0.5,
  maxChance: 0.9,
  findChance: 0.3,
  findAmount: 2,
  finds: ['gold', 'materials', 'knowledge', 'influence'],
};

// แต่ละหมวดมีเพดาน ตั้งให้สูงพอที่เผ่าเดียวเก็บเต็มทุกหมวดไม่ได้ ต้องเลือกทางถนัด
export const SCORE = {
  city: { label: 'พัฒนาเมือง', cap: 24, perLevel: 2 },
  economy: { label: 'เศรษฐกิจ', cap: 16, goldPerPoint: 2 },
  technology: { label: 'เทคโนโลยี', cap: 21, perTech: 3 },
  military: { label: 'การทหาร', cap: 14, perFort: 2 },
  diplomacy: { label: 'การทูต', cap: 14, perEnvoy: 2 },
  quests: { label: 'ภารกิจ', cap: 15, perRelic: 3 },
  territory: { label: 'ดินแดน', cap: 20, perTile: 2 },
  worldCore: { label: 'World Core', cap: 10 },
};

// คะแนนเต็มที่เป็นไปได้ทุกหมวดรวมกัน
export const MAX_SCORE = Object.values(SCORE).reduce((sum, v) => sum + v.cap, 0);

export const TRIBES = [
  { id: 'sylvan', name: 'Sylvan', theme: 'Life', perks: { income: { food: 1, wood: 1, gold: 1 }, landBonus: { plains: 1, forest: 1, grove: 1 }, start: { gold: 2 } } },
  { id: 'dwarven', name: 'Dwarven', theme: 'Creation', perks: { buildDiscount: { materials: 1, wood: 1, gold: 1 }, produce: { mine: 1 }, income: { materials: 1, gold: 1 } } },
  { id: 'human', name: 'Human', theme: 'Change', perks: { focusIncome: 2, start: { gold: -1 } } },
  { id: 'nocturne', name: 'Nocturne', theme: 'Memory', perks: { expeditionBonus: 0.05, income: { knowledge: 1 }, start: { knowledge: 1 } } },
  { id: 'draconian', name: 'Draconian', theme: 'Power', perks: { fortifyBonus: 1, eventShield: 1, income: { materials: 1 }, start: { gold: 3, food: 1 } } },
  { id: 'aquarian', name: 'Aquarian', theme: 'Flow', perks: { tradeRate: 2, extraTrades: 1, income: { gold: 1 }, start: { gold: 3, wood: 1 } } },
  { id: 'celestian', name: 'Celestian', theme: 'Ascension', perks: { researchDiscount: { knowledge: 1 }, income: { knowledge: 1 }, start: { knowledge: 2 } } },
];

const nameOf = key => RESOURCE_LABELS[key] || BUILDINGS[key]?.label || key;
const amounts = (obj, sign) => Object.entries(obj).map(([k, n]) => `${nameOf(k)} ${sign}${n}`).join(' ');
const signed = obj => Object.entries(obj).map(([k, n]) => `${nameOf(k)} ${n < 0 ? '−' : '+'}${Math.abs(n)}`).join(' ');

// อธิบายความสามารถของเผ่าหรือการ์ดเทคโนโลยีเป็นภาษาไทย สร้างจากตัวเลขจริงเสมอ
const LAND_LABELS = { plains: 'ทุ่งราบ', forest: 'ป่าไม้', hills: 'เนินหิน', oasis: 'โอเอซิส', grove: 'ป่าศักดิ์สิทธิ์', ruins: 'ซากโบราณ', sanctum: 'แท่นศิลา' };

export function describePerks(perks = {}) {
  const parts = [];
  if (perks.start) parts.push(`ทรัพยากรเริ่มต้น ${signed(perks.start)}`);
  if (perks.income) parts.push(`รายได้ทุกรอบ ${amounts(perks.income, '+')}`);
  if (perks.focusIncome) parts.push(`เลือกทรัพยากรเสริมเองได้ +${perks.focusIncome} ต่อรอบ`);
  if (perks.produce) parts.push(`ผลผลิตเพิ่ม ${amounts(perks.produce, '+')}`);
  if (perks.landBonus) parts.push(`ดินแดน${Object.keys(perks.landBonus).map(k => LAND_LABELS[k] || k).join('และ')}ผลิตเพิ่ม +${Object.values(perks.landBonus)[0]}`);
  if (perks.buildDiscount) parts.push(`สร้างและอัปเกรดถูกลง ${amounts(perks.buildDiscount, '−')}`);
  if (perks.researchDiscount) parts.push(`วิจัยถูกลง ${amounts(perks.researchDiscount, '−')}`);
  if (perks.envoyDiscount) parts.push(`ส่งทูตถูกลง ${amounts(perks.envoyDiscount, '−')}`);
  if (perks.fortifyDiscount) parts.push(`สร้างป้อมถูกลง ${amounts(perks.fortifyDiscount, '−')}`);
  if (perks.expeditionBonus) parts.push(`ค้นซากโบราณสำเร็จง่ายขึ้น ${Math.round(perks.expeditionBonus * 100)}%`);
  if (perks.fortifyBonus) parts.push(`ป้อมให้คะแนนทหาร +${perks.fortifyBonus}`);
  if (perks.tradeRate) parts.push(`แลกตลาด ${perks.tradeRate}:1`);
  if (perks.extraTrades) parts.push(`แลกเพิ่มได้ ${perks.extraTrades} ครั้งต่อรอบ`);
  if (perks.eventShield) parts.push('ไม่เสียทรัพยากรจากการ์ดโลก');
  return parts.join(' · ');
}

// ค้าขายระหว่างเผ่า: ของที่ให้ถูกกันไว้ตอนยื่น กดรับแล้วของย้ายทันที ไม่ตอบภายในรอบนี้ถือว่ายกเลิก
export const DEAL = { maxAmount: 10, maxOpen: 3 };

// พันธมิตร: อยู่ด้วยกันครบกำหนดได้โบนัสทุกรอบ ไม่รบกันเอง ออกก่อนกำหนดคือทรยศ
export const PACT = { rounds: 3, maxMembers: 3, income: { influence: 1 }, diplomacy: 1, betrayPenalty: 4 };
