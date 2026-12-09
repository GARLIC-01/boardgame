// รายชื่อเกมบนชั้นวาง
// เพิ่มเกมใหม่: 1) ก๊อป _template.js เป็นไฟล์ใหม่ แล้วเขียนกติกา
//               2) import เข้ามาข้างล่าง  3) ใส่ชื่อตัวแปรในรายการ games
import pig from './pig.js';
import xo from './xo.js';

export const games = [pig, xo];

export function getGame(id) {
  return games.find(g => g.id === id) || null;
}

// ตรวจว่าแต่ละเกมมีของครบ (ดูผลได้ใน Console ของเบราว์เซอร์)
const NEEDED = ['id', 'name', 'minPlayers', 'maxPlayers', 'setup', 'move', 'render'];
for (const g of games) {
  const missing = NEEDED.filter(k => g[k] == null);
  if (missing.length) console.warn(`เกม ${g.id || g.name || '?'} ยังขาด: ${missing.join(', ')}`);
}
