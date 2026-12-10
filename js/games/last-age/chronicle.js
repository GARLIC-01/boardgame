// พงศาวดารของ ELYNDRA
// log ถูกตัดเหลือแค่ล่าสุด จึงสรุปเหตุการณ์สาธารณะของแต่ละรอบเก็บไว้ถาวรใน state.chronicle
// ไฟล์นี้ไม่พึ่ง engine เพื่อให้ engine เรียกใช้ได้โดยไม่วนกัน

// ลำดับความสำคัญของเหตุการณ์ในพงศาวดาร (เรื่องใหญ่ขึ้นก่อน)
const ORDER = ['core', 'betray', 'raid', 'capture', 'battle', 'relic', 'pact', 'deal', 'claim'];
export const CHRONICLE_LIMIT = 12;

export const emptyTally = () => ({ battles: 0, raids: 0, claims: 0, captures: 0, relics: 0, deals: 0 });

export function summarizeRound(log, round) {
  const tally = {};
  const t = seat => (tally[seat] ||= emptyTally());
  const hi = [];
  const battles = new Map();
  const claims = {};
  for (const e of log || []) {
    if (!e || e.round !== round) continue;
    switch (e.kind) {
      case 'battle':
        if (e.won) {
          t(e.seat).battles += 1;
          const b = battles.get(e.tile) || { k: 'battle', s: [], foes: e.foes || [], tile: e.tile };
          b.s.push(e.seat);
          battles.set(e.tile, b);
        }
        break;
      case 'raid': t(e.seat).raids += 1; hi.push({ k: 'raid', s: e.seat, t: e.target }); break;
      case 'capture': t(e.seat).captures += 1; hi.push({ k: 'capture', s: e.seat, f: e.from, tile: e.tile }); break;
      case 'claim': t(e.seat).claims += 1; claims[e.seat] = (claims[e.seat] || 0) + 1; break;
      case 'relic': t(e.seat).relics += 1; hi.push({ k: 'relic', s: e.seat }); break;
      case 'core': hi.push({ k: 'core', s: e.seat }); break;
      case 'deal': t(e.seat).deals += 1; t(e.with).deals += 1; hi.push({ k: 'deal', s: e.seat, w: e.with }); break;
      case 'pact': hi.push({ k: 'pact', s: e.seat, m: [...(e.members || [])] }); break;
      case 'betray': hi.push({ k: 'betray', s: e.seat }); break;
      default: break;
    }
  }
  hi.push(...battles.values());
  // ดินแดนที่ยึดใหม่รวมเป็นบรรทัดเดียว ไม่ให้ท่วมพงศาวดาร
  if (Object.keys(claims).length) hi.push({ k: 'claim', c: claims });
  hi.sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k));
  return { tally, hi: hi.slice(0, CHRONICLE_LIMIT) };
}

// รวมสถิติทั้งเกมของแต่ละเผ่า
export function totals(chronicle, seats) {
  const out = Object.fromEntries(seats.map(s => [s, emptyTally()]));
  for (const c of chronicle || []) {
    for (const [s, t] of Object.entries(c.tally || {})) {
      if (!out[s]) continue;
      for (const k of Object.keys(out[s])) out[s][k] += t[k] || 0;
    }
  }
  return out;
}
