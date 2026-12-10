// รายชื่อเกมบนชั้นวาง (เรียงตามที่อยากให้เห็นก่อน)
// เพิ่มเกมใหม่: 1) ก๊อป _template.js เป็นไฟล์ใหม่ แล้วเขียนกติกา
//               2) import เข้ามาข้างล่าง  3) ใส่ชื่อตัวแปรในรายการ games
import lastage from './lastage.js';
import stardash from './stardash.js';
import shed from './shed.js';
import pig from './pig.js';
import xo from './xo.js';

export const games = [lastage, stardash, shed, pig, xo];

// เกมที่วางแผนไว้ (ยังเล่นไม่ได้ แสดงเป็นป้าย "กำลังสร้าง" บนชั้น)
export const upcoming = [
  { name: 'เศรษฐีตลาดนัด', note: 'ซื้อแผงในตลาดนัด เก็บค่าเช่า แลกแผงกับเพื่อน' },
  { name: 'อย่าเหยียบหางเหมียว', note: 'จั่วไพ่ลุ้นว่าจะเจอแมวโกรธไหม ใช้การ์ดพิเศษเอาตัวรอด' },
];

export function getGame(id) {
  return games.find(g => g.id === id) || null;
}

// ตรวจว่าแต่ละเกมมีของครบ (ดูผลได้ใน Console ของเบราว์เซอร์)
const NEEDED = ['id', 'name', 'minPlayers', 'maxPlayers', 'setup', 'move', 'render'];
for (const g of games) {
  const missing = NEEDED.filter(k => g[k] == null);
  if (missing.length) console.warn(`เกม ${g.id || g.name || '?'} ยังขาด: ${missing.join(', ')}`);
}
