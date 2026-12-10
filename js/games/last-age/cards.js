// การ์ดเทคโนโลยี (Technology Discovery Cards): ได้จากการวิจัย ให้ผลถาวรและคะแนนเทคโนโลยี
export const TECH_CARDS = [
  { id: 'crop_rotation', th: 'หมุนเวียนพืชผล', name: 'Crop Rotation', effect: { produce: { farm: 1 } } },
  { id: 'sawmill_gears', th: 'เฟืองโรงเลื่อย', name: 'Sawmill Gears', effect: { produce: { lumber: 1 } } },
  { id: 'deep_shafts', th: 'ปล่องเหมืองลึก', name: 'Deep Shafts', effect: { produce: { mine: 1 } } },
  { id: 'double_ledger', th: 'บัญชีคู่', name: 'Double Ledger', effect: { income: { gold: 1 } } },
  { id: 'wandering_scholars', th: 'นักปราชญ์พเนจร', name: 'Wandering Scholars', effect: { income: { knowledge: 1 } } },
  { id: 'heralds', th: 'ผู้ประกาศข่าว', name: 'Heralds', effect: { income: { influence: 1 } } },
  { id: 'cartography', th: 'การทำแผนที่', name: 'Cartography', effect: { expeditionBonus: 0.15 } },
  { id: 'masonry', th: 'งานก่อหิน', name: 'Masonry', effect: { fortifyDiscount: { materials: 1 } } },
  { id: 'printing_press', th: 'แท่นพิมพ์', name: 'Printing Press', effect: { researchDiscount: { knowledge: 1 } } },
  { id: 'trade_routes', th: 'เส้นทางการค้า', name: 'Trade Routes', effect: { extraTrades: 1 } },
  { id: 'architecture', th: 'สถาปัตยกรรม', name: 'Architecture', effect: { buildDiscount: { wood: 1 } } },
  { id: 'diplomatic_seal', th: 'ตราทูต', name: 'Diplomatic Seal', effect: { envoyDiscount: { influence: 1 } } },
];

export const TECH_BY_ID = Object.fromEntries(TECH_CARDS.map(c => [c.id, c]));

// การ์ดโลก: เปิดรอบละ 1 ใบ ทุกเผ่าเลือกตอบเอง ตัวเลือกสุดท้ายคือค่าเริ่มต้นเมื่อไม่ได้เลือก และต้องไม่มีค่าใช้จ่าย
// cost = จ่ายตอนเลือก, loss = เสียตอนจบรอบ (ไม่ติดลบ), gain = ได้ตอนจบรอบ, points = คะแนนหมวดตอนจบรอบ
export const WORLD_EVENTS = [
  {
    id: 'golden_caravan',
    th: 'คาราวานทองคำ',
    name: 'Golden Caravan',
    text: 'ขบวนพ่อค้ามาถึงพื้นที่กลาง',
    choices: [
      { label: 'คุ้มกันขบวน', cost: { food: 2 }, gain: { gold: 4 } },
      { label: 'ปล่อยผ่าน', gain: { food: 1 } },
    ],
  },
  {
    id: 'the_blight',
    th: 'โรคพืชระบาด',
    name: 'The Blight',
    text: 'โรคพืชระบาดทั่วแผ่นดิน',
    choices: [
      { label: 'ซื้อยารักษา', cost: { gold: 2 } },
      { label: 'ปล่อยตามยถากรรม', loss: { food: 3 } },
    ],
  },
  {
    id: 'celestial_fall',
    th: 'ดาวตกจากฟ้า',
    name: 'Celestial Fall',
    text: 'ดาวตกลงกลางป่า',
    choices: [
      { label: 'ส่งคนเก็บเศษดาว', cost: { wood: 2 }, gain: { materials: 2, knowledge: 1 } },
      { label: 'เฝ้าดูจากเมือง' },
    ],
  },
  {
    id: 'abyssal_breach',
    th: 'รอยแยกใต้พิภพ',
    name: 'Abyssal Breach',
    text: 'รอยแยกจากใต้พิภพเปิดออก',
    choices: [
      { label: 'ส่งทหารปิดรอยแยก', cost: { materials: 2 }, points: { military: 2 } },
      { label: 'ปิดประตูเมือง', loss: { gold: 2 } },
    ],
  },
  {
    id: 'wandering_bard',
    th: 'กวีพเนจร',
    name: 'Wandering Bard',
    text: 'กวีพเนจรขอพักในเมือง',
    choices: [
      { label: 'จัดงานต้อนรับ', cost: { food: 2 }, gain: { influence: 2 } },
      { label: 'ไม่สนใจ' },
    ],
  },
  {
    id: 'forgotten_library',
    th: 'ห้องสมุดที่ถูกลืม',
    name: 'Forgotten Library',
    text: 'พบห้องสมุดเก่าใต้ซากเมือง',
    choices: [
      { label: 'ส่งนักปราชญ์', cost: { gold: 2 }, gain: { knowledge: 3 } },
      { label: 'ไม่สนใจ' },
    ],
  },
  {
    id: 'border_dispute',
    th: 'ข้อพิพาทชายแดน',
    name: 'Border Dispute',
    text: 'ข้อพิพาทชายแดนปะทุ',
    choices: [
      { label: 'เจรจาไกล่เกลี่ย', cost: { influence: 2 }, points: { diplomacy: 2 } },
      { label: 'ยอมถอย', loss: { wood: 2 } },
    ],
  },
  {
    id: 'lost_mine',
    th: 'เหมืองที่หายไป',
    name: 'Lost Mine',
    text: 'มีข่าวลือเรื่องเหมืองที่ถูกลืม',
    choices: [
      { label: 'ส่งคนสำรวจ', cost: { food: 1, wood: 1 }, gain: { materials: 3 } },
      { label: 'ไม่ไป' },
    ],
  },
  {
    id: 'merchant_convoy',
    th: 'ขบวนสินค้าสวนทาง',
    name: 'Merchant Convoy',
    text: 'ขบวนพ่อค้าจากต่างแดนขอแลกสินค้า',
    choices: [
      { label: 'แลกสินค้า', cost: { wood: 2 }, gain: { gold: 2, food: 1 } },
      { label: 'ปล่อยผ่าน' },
    ],
  },
  {
    id: 'bountiful_harvest',
    th: 'ฤดูเก็บเกี่ยวอุดม',
    name: 'Bountiful Harvest',
    text: 'ทุ่งนาทั่วแผ่นดินออกรวงเต็มที่',
    choices: [
      { label: 'จัดงานเทศกาล', cost: { food: 2 }, gain: { influence: 2 }, points: { diplomacy: 1 } },
      { label: 'เก็บเข้ายุ้ง', gain: { food: 2 } },
    ],
  },
  {
    id: 'wildfire',
    th: 'ไฟป่าลุกลาม',
    name: 'Wildfire',
    text: 'ไฟป่าลามเข้าใกล้เมือง',
    choices: [
      { label: 'ส่งคนดับไฟ', cost: { food: 1, gold: 1 } },
      { label: 'ปล่อยให้ไหม้', loss: { wood: 3 } },
    ],
  },
  {
    id: 'ancient_relic',
    th: 'วัตถุโบราณในตลาดมืด',
    name: 'Ancient Relic',
    text: 'นักล่าสมบัตินำโบราณวัตถุมาเสนอขาย',
    choices: [
      { label: 'ซื้อไว้', cost: { gold: 3 }, points: { quests: 3 }, relic: 1 },
      { label: 'ปฏิเสธ' },
    ],
  },
  {
    id: 'rat_swarm',
    th: 'ฝูงหนูบุกยุ้ง',
    name: 'Rat Swarm',
    text: 'ฝูงหนูนับพันบุกยุ้งข้าว',
    choices: [
      { label: 'จ้างนักล่าหนู', cost: { gold: 1 } },
      { label: 'ทนไป', loss: { food: 2 } },
    ],
  },
  {
    id: 'scholars_council',
    th: 'สภานักปราชญ์',
    name: 'Scholars Council',
    text: 'นักปราชญ์ทั่วโลกนัดประชุมลับ',
    choices: [
      { label: 'ส่งตัวแทน', cost: { influence: 1 }, gain: { knowledge: 2 } },
      { label: 'ไม่ส่ง' },
    ],
  },
  {
    id: 'mercenaries',
    th: 'ทหารรับจ้างพเนจร',
    name: 'Wandering Mercenaries',
    text: 'กองทหารรับจ้างผ่านมาหางาน',
    choices: [
      { label: 'จ้างไว้ป้องกันเมือง', cost: { gold: 3 }, points: { military: 2 } },
      { label: 'ไล่ไป' },
    ],
  },
  {
    id: 'storm_at_sea',
    th: 'พายุกลางทะเล',
    name: 'Storm at Sea',
    text: 'พายุใหญ่ซัดเข้าชายฝั่ง',
    choices: [
      { label: 'ซ่อมท่าเรือ', cost: { wood: 2 } },
      { label: 'ปล่อยไว้', loss: { gold: 2 } },
    ],
  },
  {
    id: 'seals_resonance',
    th: 'ตราทั้งเจ็ดกังวาน',
    name: 'Seals Resonance',
    text: 'ตราประจำเผ่าส่งเสียงกังวานพร้อมกัน',
    choices: [
      { label: 'ทำพิธีฟังเสียงตรา', cost: { knowledge: 2 }, gain: { influence: 1 }, points: { quests: 2 } },
      { label: 'เฝ้าดู' },
    ],
  },
  {
    id: 'refugees',
    th: 'ผู้ลี้ภัยจากชายแดน',
    name: 'Refugees',
    text: 'ผู้คนหนีภัยมาขอที่พักพิง',
    choices: [
      { label: 'รับเข้าเมือง', cost: { food: 2 }, gain: { materials: 1, wood: 1 }, points: { diplomacy: 1 } },
      { label: 'ปิดประตูเมือง' },
    ],
  },
];

export const EVENT_BY_ID = Object.fromEntries(WORLD_EVENTS.map(e => [e.id, e]));

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// เนื้อเรื่อง Season 1 "The First Secret" ย่อจาก 30 รอบเหลือ 12 รอบ
// การ์ดเนื้อเรื่องเปิดต้นรอบ ผลเกิดกับทุกเผ่าทันที
// gain = ทุกเผ่าได้, loss = ทุกเผ่าเสีย (ไม่ติดลบ), perBuilding = ได้ตามจำนวนอาคารชนิดนั้น
// ifRelics / ifTechs = ได้คะแนนเมื่อมีโบราณวัตถุ / การ์ดเทคถึงจำนวนที่กำหนด
export const CHAPTERS = [
  { scene: 'signal', title: 'The First Signal', text: 'World Core ส่งสัญญาณครั้งแรกในรอบพันปี', effect: { gain: { knowledge: 1 } } },
  { scene: 'signal', title: 'The First Signal', text: 'ข่าวลือแพร่ไปทั่ว ทุกเผ่าเริ่มเตรียมเมือง', effect: { gain: { influence: 1 } } },
  { scene: 'ruins', title: 'Forgotten Ruins', text: 'ซากอารยธรรมเก่าโผล่ขึ้นทั่วพื้นที่กลาง', effect: { gain: { materials: 2 } } },
  { scene: 'seals', title: 'The Seven Seals', text: 'ตราประจำเผ่าทั้งเจ็ดเรืองแสงเมื่ออยู่ใกล้โบราณวัตถุ', effect: { ifRelics: { min: 1, points: { quests: 2 } } } },
  { scene: 'seals', title: 'The Seven Seals', text: 'ตราทั้งเจ็ดตอบสนองกัน ไม่มีเผ่าไหนเปิด World Core ได้ลำพัง', effect: { gain: { knowledge: 1, influence: 1 } } },
  { scene: 'silence', title: 'The Great Silence', text: 'ความเงียบแบบยุคก่อนกลับมา ยุ้งข้าวพร่องลง', effect: { loss: { food: 1 } } },
  { scene: 'cycle', title: 'The Hidden Cycle', text: 'บันทึกในสถาบันเผยว่าโลกเคยถูกรีเซ็ตมาก่อน', effect: { perBuilding: { type: 'academy', gain: { knowledge: 1 } } } },
  { scene: 'cycle', title: 'The Hidden Cycle', text: 'ทุกเผ่าเร่งสะสมทุนก่อนวัฏจักรจะหมุน', effect: { gain: { gold: 2 } } },
  { scene: 'origin', title: 'The Unknown Origin', text: 'ผู้ที่ศึกษามากพอเริ่มเข้าใจต้นกำเนิด', effect: { ifTechs: { min: 3, points: { technology: 2 } } } },
  { scene: 'origin', title: 'The Unknown Origin', text: 'The Living System ตอบกลับผ่านสถานทูตทุกแห่ง', effect: { perBuilding: { type: 'embassy', gain: { influence: 1 } } } },
  { scene: 'choice', title: 'The Final Choice', text: 'ทุกเผ่าต้องตัดสินใจก่อนวัฏจักรจะหมุนอีกครั้ง', effect: { gain: { materials: 1, wood: 1 } } },
  { scene: 'revelation', title: 'The First Revelation', text: 'World Core เปิดออกเพียงเสี้ยวเดียว ทองไหลเข้าทุกเมือง', effect: { gain: { gold: 2 } } },
];

// การ์ดปฏิบัติการ: ถือในมือ 3 ใบ เล่นได้รอบละ 1 ใบโดยไม่ใช้ AP
// gain = ได้ทรัพยากรทันที, ap = ได้ AP เพิ่มรอบนี้, temp = ความสามารถชั่วคราวจนจบรอบ
export const ACTION_CARDS = [
  { id: 'supply_wagon', th: 'เกวียนเสบียง', name: 'Supply Wagon', effect: { gain: { food: 3 } } },
  { id: 'timber_rush', th: 'เร่งตัดไม้', name: 'Timber Rush', effect: { gain: { wood: 3 } } },
  { id: 'quarry_crew', th: 'ทีมเหมืองหิน', name: 'Quarry Crew', effect: { gain: { materials: 2 } } },
  { id: 'tax_collector', th: 'นายอากร', name: 'Tax Collector', effect: { gain: { gold: 2 } } },
  { id: 'midnight_study', th: 'อ่านตำรายามดึก', name: 'Midnight Study', effect: { gain: { knowledge: 2 } } },
  { id: 'rumor_mill', th: 'โรงข่าวลือ', name: 'Rumor Mill', effect: { gain: { influence: 2 } } },
  { id: 'festival', th: 'งานเทศกาล', name: 'Festival', effect: { gain: { food: 1, gold: 1, influence: 1 } } },
  { id: 'extra_hands', th: 'แรงงานเสริม', name: 'Extra Hands', effect: { ap: 1 } },
  { id: 'master_builder', th: 'นายช่างใหญ่', name: 'Master Builder', effect: { temp: { buildDiscount: { wood: 1, materials: 1, gold: 1 } } } },
  { id: 'scout_report', th: 'รายงานหน่วยสอดแนม', name: 'Scout Report', effect: { temp: { expeditionBonus: 0.25 } } },
  { id: 'trade_fair', th: 'ตลาดนัดใหญ่', name: 'Trade Fair', effect: { temp: { tradeRate: 2, extraTrades: 1 } } },
  { id: 'war_drums', th: 'กลองศึก', name: 'War Drums', effect: { temp: { fortifyBonus: 1 } } },
  { id: 'eloquent_envoy', th: 'ทูตวาทศิลป์', name: 'Eloquent Envoy', effect: { temp: { envoyDiscount: { influence: 1 } } } },
  { id: 'eureka', th: 'ประกายความคิด', name: 'Eureka', effect: { temp: { researchDiscount: { knowledge: 2 } } } },
  { id: 'smugglers', th: 'ขบวนลักลอบ', name: 'Smugglers', effect: { gain: { gold: 1, materials: 1, wood: 1 } } },
];

export const ACTION_BY_ID = Object.fromEntries(ACTION_CARDS.map(c => [c.id, c]));

export function describeStory(effect = {}) {
  const L = { gold: 'ทอง', food: 'อาหาร', wood: 'ไม้', materials: 'วัสดุ', knowledge: 'ความรู้', influence: 'อิทธิพล' };
  const B = { academy: 'สถาบัน', embassy: 'สถานทูต', farm: 'ฟาร์ม', lumber: 'โรงไม้', mine: 'เหมือง', treasury: 'คลัง' };
  const P = { quests: 'ภารกิจ', technology: 'เทคโนโลยี', military: 'การทหาร', diplomacy: 'การทูต' };
  const list = (obj, sign) => Object.entries(obj).map(([r, n]) => `${L[r]} ${sign}${n}`).join(' ');
  const pts = obj => Object.entries(obj).map(([c, n]) => `คะแนน${P[c]} +${n}`).join(' ');
  if (effect.gain) return `ทุกเผ่าได้ ${list(effect.gain, '+')}`;
  if (effect.loss) return `ทุกเผ่าเสีย ${list(effect.loss, '−')}`;
  if (effect.perBuilding) return `ได้ ${list(effect.perBuilding.gain, '+')} ต่อ${B[effect.perBuilding.type]} 1 หลัง`;
  if (effect.ifRelics) return `เผ่าที่มีโบราณวัตถุตั้งแต่ ${effect.ifRelics.min} ชิ้น ได้${pts(effect.ifRelics.points)}`;
  if (effect.ifTechs) return `เผ่าที่มีการ์ดเทคตั้งแต่ ${effect.ifTechs.min} ใบ ได้${pts(effect.ifTechs.points)}`;
  return '';
}

export const FINAL_MESSAGE = 'CYCLE IDENTIFIED. SEVEN CIVILIZATIONS DETECTED. MEMORY INTEGRITY: INCOMPLETE. WELCOME BACK.';

export const RANK_TITLES = ['World Sovereign', 'Grand Dominion', 'Rising Kingdom'];
