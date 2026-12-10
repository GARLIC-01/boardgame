// ภาพครึ่งตัวของผู้ดำเนินเกม (เอลดริน) และผู้ส่งสารประจำ 7 เผ่า
// ใช้ตัวละครแบบเดียวกับการ์ด แต่ซูมเข้าที่หัวไหล่ขึ้นไป
import { DEFS, glow, person, emblemG, LOOK } from './art.js';

const OUTFITS = {
  master: { hat: 'hood', hoodColor: '#3b2a6b', coat: '#3b2a6b', trim: '#ffe08a', beard: '#e9e4f2', hair: '#e9e4f2', mood: 'calm', mouth: 'calm', item: 'staffstar', arm: 'hold' },
  sylvan: { hat: 'hood', hoodColor: '#2f5a2a', coat: '#3f6a3a', trim: '#d9c27a', hair: '#7a4a2a', mood: 'calm', mouth: 'smile' },
  dwarven: { hat: 'helm', coat: '#6b4a2a', trim: '#c9a227', beard: '#a0522d', hair: '#a0522d', mood: 'calm', mouth: 'smile', skin: '#d39a72' },
  human: { hat: 'beret', hatColor: '#2f6fb3', coat: '#2f6fb3', trim: '#e9d9ad', hair: '#3b2a20', mood: 'wonder', mouth: 'open' },
  nocturne: { hat: 'hood', hoodColor: '#2b2450', coat: '#3b2f6b', trim: '#b38cff', hair: '#1a1530', mood: 'sly', mouth: 'smirk', skin: '#c9a48c' },
  draconian: { hat: 'horned', coat: '#5a1f1f', trim: '#c9a227', beard: '#7a2a1a', hair: '#7a2a1a', mood: 'calm', mouth: 'smirk', scar: true, skin: '#c98a62' },
  aquarian: { hat: 'hood', hoodColor: '#0f5a5a', coat: '#0f5a5a', trim: '#bff6ff', hair: '#1a3a3a', mood: 'calm', mouth: 'smile', skin: '#b98468' },
  celestian: { hat: 'halo', coat: '#e9d9ad', trim: '#c9a227', hair: '#f3e7b5', mood: 'wonder', mouth: 'calm', skin: '#e7b893' },
};

const BG = {
  master: ['laViolet', '#140f33'],
  sylvan: ['laWarm', '#10241a'],
  dwarven: ['laWarm', '#24160c'],
  human: ['laCool', '#0f1a36'],
  nocturne: ['laViolet', '#0c0a22'],
  draconian: ['laWarm', '#2a0c0c'],
  aquarian: ['laCool', '#082428'],
  celestian: ['laWarm', '#22203a'],
};

// id = 'master' หรือรหัสเผ่า
export function portrait(id, { size = 64 } = {}) {
  const o = OUTFITS[id] || OUTFITS.master;
  const [light, base] = BG[id] || BG.master;
  const uid = 'hp-' + id;
  const ring = id === 'master' ? '#ffe08a' : (LOOK[id] && LOOK[id].color) || '#c9a227';
  const badge = id !== 'master' && LOOK[id]
    ? emblemG(id, 84, 84, 11)
    : `<g transform="translate(80 18)"><circle r="7" fill="#1d1b3a" stroke="#ffe08a" stroke-width="1.4"/><circle r="3" fill="#7fb3ff"/></g>`;
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${DEFS}
<defs><clipPath id="${uid}"><circle cx="50" cy="50" r="46"/></clipPath></defs>
<circle cx="50" cy="50" r="48" fill="${base}" stroke="${ring}" stroke-width="3"/>
<g clip-path="url(#${uid})">${glow(50, 40, 46, light)}${person(50, 190, { s: 2.65, look: 1, ...o })}</g>
<circle cx="50" cy="50" r="46" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="2"/>${badge}</svg>`;
}
