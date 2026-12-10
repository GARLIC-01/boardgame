// ภาพประกอบของ THE LAST AGE วาดด้วย SVG ทั้งหมด (ฉบับแรกที่เล่นได้ ยังปรับให้สวยขึ้นได้อีก)
// ทุกฟังก์ชันคืนข้อความ SVG ที่เราเขียนเอง ไม่มีข้อความจากผู้เล่นปนอยู่
import { TRIBES, SCORE } from './rules.js';

// สี ตำแหน่งเมืองหลวงบนกระดาน (viewBox 400×320) และชื่อไทยของแต่ละเผ่า
export const LOOK = {
  sylvan: { th: 'ซิลแวน', color: '#4a7d3a', ink: '#fff', x: 200, y: 64 },
  dwarven: { th: 'ดวาร์เวน', color: '#b5651d', ink: '#fff', x: 318, y: 102 },
  human: { th: 'ฮิวแมน', color: '#2f6fb3', ink: '#fff', x: 344, y: 190 },
  nocturne: { th: 'น็อกเทิร์น', color: '#5b3fa0', ink: '#fff', x: 266, y: 258 },
  draconian: { th: 'เดรโคเนียน', color: '#c0392b', ink: '#fff', x: 136, y: 258 },
  aquarian: { th: 'อควาเรียน', color: '#1aa3a3', ink: '#fff', x: 58, y: 190 },
  celestian: { th: 'เซเลสเทียน', color: '#c9a227', ink: '#2b2111', x: 84, y: 102 },
};

const look = id => LOOK[id] || { th: id, color: '#888', ink: '#fff', x: 200, y: 160 };
const STONE = '#ddd0b2';
const LINE = '#3b2f20';

// ---------- ตราประจำเผ่า ----------
const EMBLEM_PATH = {
  sylvan: ink => `<path d="M0 -8.5C7 -6 7.5 3 0 8.5C-7.5 3 -7 -6 0 -8.5Z" fill="${ink}"/><path d="M0 -5.5V7M0 -1l-3 -2.5M0 2.5l3 -2.5" stroke="#2f5224" stroke-width="1.2" fill="none"/>`,
  dwarven: ink => `<rect x="-7" y="-8" width="14" height="6" rx="1.2" fill="${ink}"/><rect x="-1.6" y="-2" width="3.2" height="10.5" rx="1" fill="${ink}"/>`,
  human: ink => `<path d="M-6 -8.5h12L0 0Z M-6 8.5h12L0 0Z" fill="${ink}"/><path d="M-7 -8.5h14M-7 8.5h14" stroke="${ink}" stroke-width="1.4"/>`,
  nocturne: ink => `<circle r="7.6" fill="${ink}"/><circle cx="3.6" cy="-2.4" r="6.6" fill="#5b3fa0"/><circle cx="5.4" cy="4.6" r="1.2" fill="${ink}"/>`,
  draconian: ink => `<path d="M0 -9C3 -5 7 -3 5.5 2.5A6 6 0 0 1 -5.5 2.5C-6.5 -0.5 -4.5 -2.5 -3.5 -3.5C-3.5 -1.5 -2.5 -0.5 -1.5 -0.5C-2.5 -3.5 -1.5 -6.5 0 -9Z" fill="${ink}"/>`,
  aquarian: ink => `<path d="M-8.5 1.5c3 -4 5.5 -4 8.5 0s5.5 4 8.5 0M-8.5 6.5c3 -4 5.5 -4 8.5 0s5.5 4 8.5 0M-5 -3.5c2 -5 7 -6 9.5 -2" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`,
  celestian: ink => `<path d="M0 -9l2.4 5.4 5.9.6-4.5 4 1.3 5.9L0 3.9l-5.1 3 1.3-5.9-4.5-4 5.9-.6z" fill="${ink}"/>`,
};

export function emblemG(id, x, y, r = 11) {
  const L = look(id);
  const k = r / 11.5;
  return `<g transform="translate(${x} ${y}) scale(${k})"><circle r="11.5" fill="${L.color}" stroke="#1a1408" stroke-width="1.2"/>${(EMBLEM_PATH[id] || (() => ''))(L.ink)}</g>`;
}

export function emblem(id, size = 44) {
  return `<svg viewBox="-13 -13 26 26" width="${size}" height="${size}" aria-hidden="true">${emblemG(id, 0, 0, 12)}</svg>`;
}

// ---------- อาคารขนาดเล็ก (จุดฐานอยู่ที่ 0,0) ----------
const BUILD = {
  farm: () => `<rect x="-10" y="-6" width="20" height="9" rx="1.2" fill="#cdb85c" stroke="#5a4632" stroke-width=".6"/>
<path d="M-10 -3h20M-10 0h20" stroke="#87a541" stroke-width="1.3"/>
<rect x="3" y="-11" width="6.5" height="5.5" fill="#b8503a" stroke="#5a2a1a" stroke-width=".5"/><path d="M2.4 -11l3.85 -3.4 3.85 3.4z" fill="#7a2f22"/>`,
  lumber: () => `<g stroke="#4a2e18" stroke-width=".6"><rect x="-9" y="-2" width="14" height="4.4" rx="2.2" fill="#8f6233"/><rect x="-7" y="-6.4" width="14" height="4.4" rx="2.2" fill="#b07c44"/><rect x="-8" y="2.2" width="14" height="4.4" rx="2.2" fill="#a0703c"/></g>
<g fill="#e3b77c" stroke="#4a2e18" stroke-width=".5"><circle cx="5" cy=".2" r="2.2"/><circle cx="7" cy="-4.2" r="2.2"/><circle cx="6" cy="4.4" r="2.2"/></g>`,
  mine: () => `<path d="M-11 4L-7 -7L0 -11L8 -6.5L11 4Z" fill="#8f94a2" stroke="#3e4250" stroke-width=".6"/><path d="M-6 -6L0 -9.5L4 -7" fill="none" stroke="#f3f0e8" stroke-width=".8"/>
<path d="M-4.2 4v-5a4.2 4.2 0 0 1 8.4 0v5z" fill="#1c1a26"/><path d="M-4.6 -1.2h9.2" stroke="#6b4a2a" stroke-width="1.2"/>
<rect x="5" y="0.8" width="5" height="3.2" fill="#c9a227" stroke="#5a4632" stroke-width=".4"/>`,
  treasury: () => `<rect x="-7.5" y="-4" width="15" height="8" fill="${STONE}" stroke="#5a4632" stroke-width=".6"/>
<path d="M-6.5 -4a6.5 6.5 0 0 1 13 0z" fill="#e3b53a" stroke="#7a5a10" stroke-width=".6"/><path d="M-4.5 4v-5.5M0 4v-5.5M4.5 4v-5.5" stroke="#a8956a" stroke-width=".9"/>
<circle cx="0" cy="-11.6" r="1.8" fill="#f2c94c" stroke="#7a5a10" stroke-width=".4"/>`,
  academy: () => `<rect x="-9" y="-2.5" width="6" height="6.5" fill="#d8c79c" stroke="#5a4632" stroke-width=".5"/>
<rect x="-3.6" y="-13" width="7.2" height="17" fill="${STONE}" stroke="#5a4632" stroke-width=".6"/><path d="M-5.2 -13L0 -20.5L5.2 -13Z" fill="#3a6fb3" stroke="#1f3c66" stroke-width=".5"/>
<rect x="-1.5" y="-9.5" width="3" height="4.2" rx="1.5" fill="#9cc6ff"/>`,
  embassy: () => `<rect x="-8.5" y="-4" width="17" height="8" fill="${STONE}" stroke="#5a4632" stroke-width=".6"/>
<path d="M-9.5 -4L0 -9.5L9.5 -4Z" fill="#8e5aa8" stroke="#4a2a5a" stroke-width=".5"/><path d="M-5.5 4v-6M-1.8 4v-6M1.8 4v-6M5.5 4v-6" stroke="#a8956a" stroke-width=".9"/>
<path d="M0 -9.5v-6.5" stroke="#4a2a5a" stroke-width=".7"/><path d="M0 -16l5.5 1.6-5.5 1.6z" fill="#e58bd6"/>`,
};

export function buildingG(type, x, y, s = 1) {
  const body = BUILD[type] ? BUILD[type]() : '';
  return `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
}

export function buildingArt(type, level = 1) {
  const s = 1.25 + 0.15 * level;
  return `<svg viewBox="-20 -26 40 34" aria-hidden="true"><ellipse cx="0" cy="5" rx="16" ry="3.2" fill="rgba(0,0,0,.28)"/>${buildingG(type, 0, 2, s)}</svg>`;
}

// ---------- ป้อมกลางเมือง โตขึ้นตามระดับอาคารรวม ----------
function keep(color, tier) {
  const w = [12, 14, 16][tier - 1];
  const h = [13, 16, 19][tier - 1];
  let s = '';
  if (tier >= 2) {
    for (const dx of [-w / 2 - 4, w / 2 + 4]) {
      s += `<rect x="${dx - 3}" y="${-h + 3}" width="6" height="${h - 3}" fill="${STONE}" stroke="${LINE}" stroke-width=".6"/>`;
      s += `<path d="M${dx - 4} ${-h + 3}L${dx} ${-h - 4}L${dx + 4} ${-h + 3}Z" fill="${color}" stroke="${LINE}" stroke-width=".5"/>`;
    }
  }
  s += `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="${STONE}" stroke="${LINE}" stroke-width=".7"/>`;
  for (let i = 0; i < 3; i++) s += `<rect x="${-w / 2 + i * (w / 2 - 1)}" y="${-h - 2.4}" width="2.6" height="2.6" fill="${STONE}" stroke="${LINE}" stroke-width=".5"/>`;
  s += `<path d="M-2.2 0v-4a2.2 2.2 0 0 1 4.4 0v4z" fill="#3b2f20"/>`;
  s += `<rect x="${-w / 4 - 1}" y="${-h + 4}" width="2" height="2.6" fill="#3b2f20"/><rect x="${w / 4 - 1}" y="${-h + 4}" width="2" height="2.6" fill="#3b2f20"/>`;
  const top = -h - 2.4;
  if (tier === 3) {
    s += `<rect x="-3" y="${top - 8}" width="6" height="8" fill="${STONE}" stroke="${LINE}" stroke-width=".6"/><path d="M-4 ${top - 8}L0 ${top - 16}L4 ${top - 8}Z" fill="${color}" stroke="${LINE}" stroke-width=".5"/>`;
  }
  const poleTop = tier === 3 ? top - 24 : top - 10;
  s += `<path d="M0 ${tier === 3 ? top - 16 : top}V${poleTop}" stroke="${LINE}" stroke-width=".8"/><path d="M0 ${poleTop}l8 2.2-8 2.2z" fill="${color}" stroke="${LINE}" stroke-width=".4"/>`;
  return { svg: s, top: poleTop };
}

const SLOT_SPOT = [[-25, 3], [25, 3], [-15, 15], [15, 15]];

function capitalG(id, p, opts) {
  const L = look(id);
  const { x, y } = L;
  let s = `<g class="la-cap${p ? ' live' : ''}"${p ? ` data-tribe="${id}" tabindex="0" role="button" aria-label="ดูเมือง ${L.th}"` : ''}>`;
  s += `<ellipse cx="${x}" cy="${y + 12}" rx="33" ry="12" fill="rgba(59,47,32,.16)"/>`;
  if (!p) {
    s += `<g transform="translate(${x} ${y + 8})" opacity=".55"><path d="M-8 0v-9l3 2 2 -5 3 4 2 -2 3 3V0Z" fill="#b9ae8f" stroke="#5a5040" stroke-width=".6"/><path d="M-14 0h28" stroke="#5a5040" stroke-width=".8"/></g>`;
    s += `<text x="${x}" y="${y + 32}" text-anchor="middle" class="la-cap-name" fill="#5a5040">${L.th} (ว่าง)</text></g>`;
    return s;
  }
  if (opts.mine) s += `<ellipse cx="${x}" cy="${y + 4}" rx="35" ry="27" fill="none" stroke="#ffc93c" stroke-width="2.2" stroke-dasharray="5 3"/>`;
  const mil = Math.min(1, ((p.points && p.points.military) || 0) / SCORE.military.cap);
  if (mil > 0) s += `<ellipse cx="${x}" cy="${y + 7}" rx="31" ry="17" fill="none" stroke="#6b5a3a" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="${(100 * mil).toFixed(1)} 200"/>`;
  const levels = (p.slots || []).reduce((n, b) => n + (b ? b.level : 0), 0);
  const tier = levels >= 8 ? 3 : levels >= 4 ? 2 : 1;
  (p.slots || []).forEach((b, i) => {
    if (!b) return;
    const [dx, dy] = SLOT_SPOT[i];
    s += buildingG(b.type, x + dx, y + dy, 0.62 + 0.1 * b.level);
  });
  const k = keep(L.color, tier);
  s += `<g transform="translate(${x} ${y + 8})">${k.svg}</g>`;
  for (let i = 0; i < Math.min(5, p.relics || 0); i++) {
    s += `<path d="M${x + 19 + i * 5} ${y - 16}l2 2.6-2 2.6-2-2.6z" fill="#7fe0ff" stroke="#1f5266" stroke-width=".5"/>`;
  }
  if (opts.ready) s += `<g><circle cx="${x - 17}" cy="${y - 28}" r="5.5" fill="#22b07d" stroke="#0d3b2a"/><path d="M${x - 19.6} ${y - 28}l1.8 1.8 3.6-4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  s += emblemG(id, x - 30, y - 19, 7);
  s += `<text x="${x}" y="${y + 33}" text-anchor="middle" class="la-cap-name" fill="${LINE}">${L.th}</text>`;
  return s + '</g>';
}

// ---------- กระดาน ----------
const LAND = 'M42 72C64 32 140 22 200 26C268 22 346 34 370 82C390 122 388 212 366 252C344 292 270 304 200 300C130 304 54 292 32 252C14 212 16 122 42 72Z';
const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-.8 0h1.6v-4h-1.6z" fill="#5a3a18"/><circle cx="0" cy="-6.5" r="4.4" fill="#5f8a3e"/><circle cx="-1.4" cy="-7.6" r="2.2" fill="#7fae55"/></g>`;
const pine = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-.7 0h1.4v-3h-1.4z" fill="#4a2e18"/><path d="M0 -13L4.4 -3H-4.4Z" fill="#3f6e3a"/><path d="M0 -13L4.4 -3H0Z" fill="#2f5527"/></g>`;
const mountain = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-12 0L0 -17L12 0Z" fill="#a89a78" stroke="#5a4632" stroke-width=".6"/><path d="M0 -17L12 0H3Z" fill="#8c7f5f"/><path d="M-4 -11.4L0 -17L4 -11.4L2 -12.6L0 -11L-2 -12.6Z" fill="#f6f2e6"/></g>`;
const ruin = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-11 0h22" stroke="#6b5a3a" stroke-width="1.2"/><rect x="-9" y="-10" width="3.4" height="10" fill="#cfc2a2" stroke="#5a4632" stroke-width=".5"/><rect x="-2" y="-14" width="3.4" height="14" fill="#cfc2a2" stroke="#5a4632" stroke-width=".5"/><path d="M-2.4 -14h12v2.4h-12z" fill="#cfc2a2" stroke="#5a4632" stroke-width=".5"/><rect x="5.2" y="-6" width="3.4" height="6" fill="#cfc2a2" stroke="#5a4632" stroke-width=".5"/><path d="M6 -6l2-3 1 3" fill="#cfc2a2" stroke="#5a4632" stroke-width=".5"/></g>`;
const wave = (x, y) => `<path d="M${x - 6} ${y}q3 -3 6 0t6 0" fill="none" stroke="#bfe3ee" stroke-width="1" stroke-linecap="round" opacity=".7"/>`;
const RUINS = [[146, 146], [258, 180], [228, 230]];

export function boardSvg(v, mk, opts = {}) {
  const byTribe = Object.fromEntries(Object.values(v.players || {}).map(p => [p.tribe, p]));
  const ready = v.ready || {};
  let s = `<svg class="la-board" viewBox="0 0 400 320" role="img" aria-label="กระดาน ELYNDRA เมืองหลวงทั้งเจ็ดล้อม World Core กลางกระดาน">
<defs>
<radialGradient id="laParch" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#f4e7c4"/><stop offset=".75" stop-color="#e7d3a3"/><stop offset="1" stop-color="#d4b97f"/></radialGradient>
<radialGradient id="laCore" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#bfe4ff"/><stop offset=".7" stop-color="#5a8fe0" stop-opacity=".55"/><stop offset="1" stop-color="#5a8fe0" stop-opacity="0"/></radialGradient>
<linearGradient id="laSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f86a0"/><stop offset="1" stop-color="#2f5d78"/></linearGradient>
</defs>
<rect width="400" height="320" rx="14" fill="url(#laSea)"/>`;
  for (const [x, y] of [[22, 124], [16, 164], [382, 112], [390, 168], [118, 14], [296, 12], [110, 312], [290, 312], [384, 230], [22, 222], [70, 40], [338, 30]]) s += wave(x, y);
  s += `<path d="M14 288l6 -6h16l4 6z" fill="#7a5230" stroke="#3b2414" stroke-width=".6"/><path d="M27 282v-14l9 11z" fill="#efe6d0" stroke="#5a4632" stroke-width=".5"/>`;
  s += `<path d="${LAND}" fill="url(#laParch)" stroke="#8c6d3a" stroke-width="2.2"/>`;
  s += `<path d="${LAND}" fill="none" stroke="#b49a63" stroke-width="1" stroke-dasharray="2 3" transform="translate(200 163) scale(.965) translate(-200 -163)"/>`;
  // แม่น้ำไหลเข้าและออกจาก World Core
  s += `<path d="M258 24C250 52 270 82 234 130" fill="none" stroke="#6f9fbf" stroke-width="5" stroke-linecap="round"/><path d="M258 24C250 52 270 82 234 130" fill="none" stroke="#a9d0e6" stroke-width="2.4" stroke-linecap="round"/>`;
  s += `<path d="M180 204C170 240 192 270 176 302" fill="none" stroke="#6f9fbf" stroke-width="5" stroke-linecap="round"/><path d="M180 204C170 240 192 270 176 302" fill="none" stroke="#a9d0e6" stroke-width="2.4" stroke-linecap="round"/>`;
  // ภูมิประเทศรอบเมือง
  for (const [x, y, k] of [[150, 46, 1], [162, 40, .9], [238, 44, 1], [250, 52, .9], [140, 58, .8], [112, 62, .8]]) s += pine(x, y, k);
  for (const [x, y, k] of [[288, 62, .9], [306, 54, 1.1], [336, 66, .9], [374, 144, .7], [372, 218, .6]]) s += mountain(x, y, k);
  for (const [x, y, k] of [[300, 150, .9], [312, 156, .8], [118, 200, .8], [104, 140, .8], [214, 278, .8], [96, 236, .7]]) s += tree(x, y, k);
  s += `<g transform="translate(96 274)"><path d="M-14 0L-4 -16H4L14 0Z" fill="#6e4a3a" stroke="#3b2414" stroke-width=".6"/><path d="M-4 -16q4 4 8 0" fill="#ff7a3c"/><path d="M0 -16q2 -6 -1 -10" fill="none" stroke="#9c8a7a" stroke-width="1.6" stroke-linecap="round"/><path d="M-2 -12l-3 8M2 -12l2 6" stroke="#ff9a3c" stroke-width="1" fill="none"/></g>`;
  s += `<g fill="#6e6a80" stroke="#3e3a50" stroke-width=".5"><path d="M308 282l3 -9 3 9z"/><path d="M318 276l2 -7 2 7z"/></g><circle cx="322" cy="262" r="3" fill="#cfc8ee" opacity=".8"/>`;
  s += `<g fill="#fff" opacity=".75"><ellipse cx="54" cy="74" rx="10" ry="3.6"/><ellipse cx="62" cy="70" rx="7" ry="3"/></g>`;
  // พื้นที่กลาง ซากโบราณ และ World Core
  s += `<circle cx="200" cy="165" r="50" fill="rgba(90,70,40,.06)" stroke="#6b5a3a" stroke-width="1" stroke-dasharray="4 3"/>`;
  for (const [x, y] of RUINS) s += ruin(x, y);
  s += `<circle cx="200" cy="165" r="30" fill="url(#laCore)"/>`;
  s += `<ellipse cx="200" cy="165" rx="21" ry="7" fill="none" stroke="#c9a227" stroke-width="1.2" transform="rotate(-20 200 165)"/><ellipse cx="200" cy="165" rx="21" ry="7" fill="none" stroke="#c9a227" stroke-width="1.2" transform="rotate(40 200 165)"/>`;
  s += `<path d="M200 151l7 14-7 14-7-14z" fill="#d8efff" stroke="#2a4f8a" stroke-width="1"/><path d="M200 151l7 14h-7z" fill="#9cc6ff"/>`;
  TRIBES.forEach((t, i) => {
    const a = (-90 + (i * 360) / 7) * Math.PI / 180;
    const cx = (200 + 38 * Math.cos(a)).toFixed(1);
    const cy = (165 + 38 * Math.sin(a)).toFixed(1);
    s += `<circle cx="${cx}" cy="${cy}" r="3.4" fill="${byTribe[t.id] ? look(t.id).color : '#3b3550'}" stroke="#1a1408" stroke-width=".7"/>`;
  });
  // การสำรวจที่ส่งออกไปในรอบนี้ (เห็นเฉพาะของตัวเอง)
  const meP = v.players && v.players[mk];
  if (meP && !meP.hidden && meP.expeditions > 0) {
    const L = look(meP.tribe);
    const [rx, ry] = RUINS.reduce((best, r) => (Math.hypot(r[0] - L.x, r[1] - L.y) < Math.hypot(best[0] - L.x, best[1] - L.y) ? r : best));
    s += `<path d="M${L.x} ${L.y}L${rx} ${ry - 6}" stroke="#7a2f22" stroke-width="1.6" stroke-dasharray="3 3" fill="none"/>`;
    s += `<g transform="translate(${rx} ${ry - 18})"><path d="M0 0v-10" stroke="${LINE}" stroke-width=".8"/><path d="M0 -10l7 2-7 2z" fill="${L.color}"/><text x="9" y="-1" class="la-cap-name" fill="${LINE}">×${meP.expeditions}</text></g>`;
  }
  for (const t of TRIBES) {
    const p = byTribe[t.id];
    s += capitalG(t.id, p, { mine: p && p.seat === mk, ready: p && v.phase === 'plan' && ready[p.seat] });
  }
  // ป้ายชื่อโลกและเข็มทิศ
  s += `<g transform="translate(10 8)"><path d="M0 0h88l-6 11 6 11H0l6 -11z" fill="#efe3c4" stroke="#8c6d1a" stroke-width="1.2"/><text x="44" y="15" text-anchor="middle" font-size="11" font-weight="900" letter-spacing="2" fill="#3b2a0e">ELYNDRA</text></g>`;
  s += `<g transform="translate(372 286)"><circle r="13" fill="#efe3c4" stroke="#8c6d1a" stroke-width="1"/><path d="M0 -11l3 11-3 11-3-11z" fill="#3b2a0e"/><path d="M0 -11l3 11h-6z" fill="#c0392b"/><text y="-14.5" text-anchor="middle" font-size="6" font-weight="800" fill="#efe3c4">N</text></g>`;
  s += `<rect x="1.5" y="1.5" width="397" height="317" rx="13" fill="none" stroke="#c9a227" stroke-width="3"/>`;
  return s + '</svg>';
}

// ---------- สี แสง และเงาที่ใช้ร่วมกันทุกฉาก ----------
export const DEFS = `<defs>
<linearGradient id="laSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0a26"/><stop offset=".6" stop-color="#261f5c"/><stop offset="1" stop-color="#5b3a6e"/></linearGradient>
<linearGradient id="laHill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b347a"/><stop offset="1" stop-color="#231e52"/></linearGradient>
<linearGradient id="laHill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b4592"/><stop offset="1" stop-color="#2a2662"/></linearGradient>
<linearGradient id="laGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e2b62"/><stop offset="1" stop-color="#14123a"/></linearGradient>
<radialGradient id="laWarm"><stop offset="0" stop-color="#ffe3a0" stop-opacity=".9"/><stop offset=".45" stop-color="#ffb35c" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
<radialGradient id="laViolet"><stop offset="0" stop-color="#e0b8ff" stop-opacity=".9"/><stop offset=".5" stop-color="#9b4dff" stop-opacity=".35"/><stop offset="1" stop-color="#7a2fff" stop-opacity="0"/></radialGradient>
<radialGradient id="laCool"><stop offset="0" stop-color="#e6f4ff" stop-opacity=".85"/><stop offset=".5" stop-color="#8cc0ff" stop-opacity=".3"/><stop offset="1" stop-color="#5a8fe0" stop-opacity="0"/></radialGradient>
<radialGradient id="laSick"><stop offset="0" stop-color="#c8f07a" stop-opacity=".6"/><stop offset="1" stop-color="#6a9a2a" stop-opacity="0"/></radialGradient>
<radialGradient id="laMoonGlow"><stop offset="0" stop-color="#fff6d8" stop-opacity=".5"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
<radialGradient id="laVig" cx="50%" cy="45%" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
<radialGradient id="laTech" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#4a5fb0"/><stop offset="1" stop-color="#121838"/></radialGradient>
<linearGradient id="laGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#b8861b"/></linearGradient>
<linearGradient id="laSteel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef1f6"/><stop offset="1" stop-color="#8a90a2"/></linearGradient>
</defs>`;

export const glow = (x, y, r, id) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;

// ---------- ตัวละคร (สัดส่วนประมาณ 6.5 หัว จุดฐานคือเท้า) ----------
const BROWS = {
  calm: 'M-2.6 -53.6L-.7 -53.4M.7 -53.4L2.6 -53.6',
  sly: 'M-2.6 -53.1L-.7 -53.6M.7 -53.9L2.6 -54.5',
  angry: 'M-2.6 -54.3L-.7 -53.3M.7 -53.3L2.6 -54.3',
  worried: 'M-2.6 -53.2L-.7 -54.1M.7 -54.1L2.6 -53.2',
  wonder: 'M-2.6 -54.4L-.7 -54.7M.7 -54.7L2.6 -54.4',
};
const MOUTHS = {
  calm: '<path d="M-1.2 -48.5h2.4" stroke="#5a2a20" stroke-width=".6" stroke-linecap="round"/>',
  smirk: '<path d="M-1.3 -48.6Q.4 -48 1.6 -49.3" fill="none" stroke="#5a2a20" stroke-width=".6" stroke-linecap="round"/>',
  frown: '<path d="M-1.3 -48.1Q0 -48.9 1.3 -48.1" fill="none" stroke="#5a2a20" stroke-width=".6" stroke-linecap="round"/>',
  open: '<ellipse cx="0" cy="-48.4" rx=".9" ry=".8" fill="#4a1a14"/>',
  smile: '<path d="M-1.4 -48.9Q0 -47.6 1.4 -48.9" fill="none" stroke="#5a2a20" stroke-width=".6" stroke-linecap="round"/>',
};
const ARMS = {
  down: { path: 'M7.4 -43Q11 -36 10 -27L8 -26.5Q8.5 -35 6 -40Z', hand: [9, -26] },
  hold: { path: 'M7 -43Q12 -38 12 -33L5 -31L5 -33L9 -35Q8 -39 6 -40Z', hand: [5, -32] },
  up: { path: 'M7 -43L13 -52L15 -51L9 -41Z', hand: [14.6, -52.6] },
  mouth: { path: 'M7 -43Q11 -40 8 -46L5.5 -47.4L5 -46L6 -44Z', hand: [5.6, -47] },
};

function accessory(kind, hand) {
  const [hx, hy] = hand;
  switch (kind) {
    case 'spear': return `<path d="M12.5 -74L11 2" stroke="#8a5a2b" stroke-width="1.5"/><path d="M12.6 -79l1.9 5.6h-3.6z" fill="#d8d4cf" stroke="#5a5a66" stroke-width=".4"/>`;
    case 'lute': return `<g transform="rotate(-35 ${hx} ${hy})"><ellipse cx="${hx}" cy="${hy + 2}" rx="3.6" ry="4.8" fill="#b07c44" stroke="#4a2e18" stroke-width=".5"/><circle cx="${hx}" cy="${hy + 1.5}" r="1" fill="#3b2414"/><rect x="${hx - .6}" y="${hy - 11}" width="1.2" height="9" fill="#6b4a2a"/></g>`;
    case 'lantern': return `<path d="M${hx} ${hy}v3" stroke="#3b2f20" stroke-width=".6"/><rect x="${hx - 1.8}" y="${hy + 3}" width="3.6" height="4.6" rx=".6" fill="#c9a227" stroke="#5a4632" stroke-width=".4"/><rect x="${hx - 1}" y="${hy + 3.8}" width="2" height="3" fill="#fff2b0"/>`;
    case 'book': return `<rect x="${hx - 1}" y="${hy - 3}" width="5.4" height="4.2" rx=".5" fill="#7a2f3a" stroke="#3b1a1a" stroke-width=".4"/><path d="M${hx - .4} ${hy - 2.4}h4.4" stroke="#f3e7b5" stroke-width=".5"/>`;
    case 'pick': return `<path d="M${hx} ${hy}L${hx + 7} ${hy - 18}" stroke="#8a5a2b" stroke-width="1.3"/><path d="M${hx + 1} ${hy - 19}Q${hx + 7} ${hy - 23} ${hx + 13} ${hy - 16}" fill="none" stroke="#8f94a2" stroke-width="1.6"/>`;
    case 'sickle': return `<path d="M${hx} ${hy}v-6" stroke="#8a5a2b" stroke-width="1.2"/><path d="M${hx} ${hy - 6}a5 5 0 1 1 5 5" fill="none" stroke="#b8bcc8" stroke-width="1.3"/>`;
    case 'shield': return `<path d="M${hx - 1} ${hy - 8}h10v6q0 6 -5 9q-5 -3 -5 -9z" fill="#4a5f8a" stroke="#1f2a44" stroke-width=".6"/><path d="M${hx + 4} ${hy - 6}v11M${hx} ${hy - 2}h8" stroke="#c9a227" stroke-width="1"/>`;
    case 'staff': return `<path d="M12 -70L11 2" stroke="#6b4a2a" stroke-width="1.6"/><path d="M12 -70q-5 -4 -2 -9q3 3 2 9q4 -5 7 -3q-2 4 -7 3z" fill="#7fae55"/>`;
    case 'staffstar': return `<path d="M12 -66L11 2" stroke="#c9a227" stroke-width="1.6"/><circle cx="12" cy="-71" r="6" fill="url(#laWarm)"/><path d="M12 -76l1.4 3.4 3.6.4-2.8 2.4.9 3.6-3.1-1.9-3.1 1.9.9-3.6-2.8-2.4 3.6-.4z" fill="#ffe08a" stroke="#8c6d1a" stroke-width=".4"/>`;
    case 'hammer': return `<path d="M${hx} ${hy}L${hx + 6} ${hy - 14}" stroke="#6b4a2a" stroke-width="1.6"/><rect x="${hx + 1.5}" y="${hy - 19}" width="9" height="5" rx="1" fill="url(#laSteel)" stroke="#4a4f66" stroke-width=".5" transform="rotate(23 ${hx + 6} ${hy - 16.5})"/>`;
    case 'trident': return `<path d="M12 -68L11 2" stroke="#1f5266" stroke-width="1.5"/><path d="M8 -72v5q4 3 8 0v-5M12 -76v9" fill="none" stroke="#bff6ff" stroke-width="1.3"/>`;
    case 'trumpet': return `<path d="M${hx - 1.5} ${hy - 1}L${hx + 13} ${hy + 2.5}" stroke="#e3b53a" stroke-width="1.4"/><path d="M${hx + 12} ${hy + 1}l4.6 -3.4v8z" fill="#e3b53a" stroke="#7a5a10" stroke-width=".4"/><path d="M${hx + 4} ${hy + 1}l1 5h5l1 -4" fill="#c0392b"/>`;
    case 'scroll': return `<rect x="${hx - 1}" y="${hy - 2}" width="6" height="3" rx="1.5" fill="#efe3c4" stroke="#8c6d1a" stroke-width=".4"/>`;
    case 'axe': return `<path d="M${hx} ${hy}L${hx + 5} ${hy - 16}" stroke="#6b4a2a" stroke-width="1.5"/><path d="M${hx + 3.6} ${hy - 15}q4.6 -3.6 7.4 .4q-3.6 1.6 -6.2 4.4z" fill="url(#laSteel)" stroke="#4a4f66" stroke-width=".5"/>`;
    case 'spyglass': return `<path d="M${hx - 1} ${hy + 1}L${hx + 9} ${hy - 4}" stroke="#c9a227" stroke-width="2.4" stroke-linecap="round"/><path d="M${hx + 6} ${hy - 2.6}L${hx + 11} ${hy - 5.2}" stroke="#8c6d1a" stroke-width="3.2" stroke-linecap="round"/>`;
    case 'bucket': return `<path d="M${hx - 3} ${hy + 1}h6l-1 6h-4z" fill="#7a5a3a" stroke="#3b2414" stroke-width=".5"/><path d="M${hx - 3} ${hy + 1}q3 -4 6 0" fill="none" stroke="#3b2414" stroke-width=".5"/><ellipse cx="${hx}" cy="${hy + 1.2}" rx="2.8" ry=".7" fill="#7fc4e8"/>`;
    case 'bundle': return `<path d="M${hx} ${hy}L${hx + 2} ${hy - 22}" stroke="#6b4a2a" stroke-width="1.2"/><circle cx="${hx + 3}" cy="${hy - 24}" r="4.4" fill="#a8875a" stroke="#5a4632" stroke-width=".5"/><path d="M${hx + 1} ${hy - 27}l2 2 2 -2" fill="none" stroke="#5a4632" stroke-width=".5"/>`;
    case 'torch': return `<path d="M${hx} ${hy}L${hx + 2} ${hy - 12}" stroke="#6b4a2a" stroke-width="1.5"/><circle cx="${hx + 2.4}" cy="${hy - 16}" r="6" fill="url(#laWarm)"/><path d="M${hx + .4} ${hy - 12}q2 -8 2 -10q2 3 2 10z" fill="#ff9a3c"/>`;
    case 'mallet': return `<path d="M${hx} ${hy}L${hx + 4} ${hy - 13}" stroke="#6b4a2a" stroke-width="1.4"/><ellipse cx="${hx + 4.4}" cy="${hy - 14.4}" rx="3" ry="2" fill="#efe3c4" stroke="#8c6d1a" stroke-width=".5"/>`;
    default: return '';
  }
}

export function person(x, y, o = {}) {
  const s = o.s || 1;
  const skin = o.skin || '#d9a07a';
  const shade = o.shade || '#b97f5c';
  const coat = o.coat || '#5a2d44';
  const trim = o.trim || '#c9a227';
  const arm = ARMS[o.arm || 'down'];
  let g = `<g transform="translate(${x} ${y}) scale(${o.flip ? -s : s} ${s})"><ellipse cx="0" cy="0" rx="10" ry="2.2" fill="rgba(0,0,0,.38)"/>`;
  g += `<path d="M-4.5 0L-3.6 -26L-.6 -26L-1 0ZM1 0L.6 -26L3.6 -26L4.5 0Z" fill="${o.legs || '#2b2a3a'}"/>`;
  g += `<rect x="-5.6" y="-3" width="5" height="3" rx="1" fill="#1e1612"/><rect x=".6" y="-3" width="5" height="3" rx="1" fill="#1e1612"/>`;
  g += `<path d="M-7.4 -43Q-11 -36 -10 -27L-8 -26.5Q-8.5 -35 -6 -40Z" fill="${coat}"/><circle cx="-9" cy="-26" r="1.6" fill="${skin}"/>`;
  g += `<path d="M-8 -12Q-9 -38 -7.5 -44Q0 -48 7.5 -44Q9 -38 8 -12L3 -12L0 -30L-3 -12Z" fill="${coat}"/>`;
  g += `<path d="M-6 -20Q-5 -32 -4.5 -40" stroke="rgba(0,0,0,.25)" stroke-width=".8" fill="none"/><path d="M5.6 -16Q6.4 -30 5 -40" stroke="rgba(0,0,0,.2)" stroke-width=".8" fill="none"/>`;
  g += `<rect x="-7.6" y="-29" width="15.2" height="1.8" fill="${trim}"/><path d="M-7.5 -44Q0 -40.4 7.5 -44" fill="none" stroke="${trim}" stroke-width="1.2"/>`;
  if (o.cloak) g += `<path d="M-7.6 -44Q-12 -24 -10 -6L-7 -10Q-8.4 -30 -6 -42Z" fill="${o.cloak}"/>`;
  g += `<path d="${arm.path}" fill="${coat}"/><circle cx="${arm.hand[0]}" cy="${arm.hand[1]}" r="1.6" fill="${skin}"/>`;
  g += accessory(o.item, arm.hand);
  g += `<rect x="-1.4" y="-48" width="2.8" height="4" fill="${shade}"/>`;
  g += `<ellipse cx="-4.1" cy="-51.5" rx=".8" ry="1.3" fill="${shade}"/><ellipse cx="4.1" cy="-51.5" rx=".8" ry="1.3" fill="${shade}"/>`;
  g += `<ellipse cx="0" cy="-51.5" rx="4.1" ry="4.9" fill="${skin}"/>`;
  g += `<path d="M-4 -51Q-3.5 -47 0 -46.6Q-2.6 -48 -3.2 -51Z" fill="${shade}"/>`;
  if (o.hair !== false) g += `<path d="M-4.3 -52Q-4.6 -57.2 0 -57.2Q4.6 -57.2 4.3 -52Q3 -55 0 -55Q-3 -55 -4.3 -52Z" fill="${o.hair || '#3b2a20'}"/>`;
  if (o.beard) g += `<path d="M-4 -50.5Q-3.6 -45.4 0 -45Q3.6 -45.4 4 -50.5Q2.5 -48 0 -48Q-2.5 -48 -4 -50.5Z" fill="${o.beard}"/>`;
  if (o.scar) g += `<path d="M2 -54.4l1.2 3.2" stroke="#8a3a2a" stroke-width=".5"/>`;
  g += `<ellipse cx="-1.6" cy="-52" rx=".75" ry=".55" fill="#1a1014"/><ellipse cx="1.6" cy="-52" rx=".75" ry=".55" fill="#1a1014"/>`;
  if (o.look) g += `<circle cx="${-1.6 + o.look * .35}" cy="-52.1" r=".22" fill="#fff"/><circle cx="${1.6 + o.look * .35}" cy="-52.1" r=".22" fill="#fff"/>`;
  g += `<path d="${BROWS[o.mood || 'calm']}" stroke="#2b1f1a" stroke-width=".7" stroke-linecap="round"/>`;
  g += `<path d="M.2 -51.6Q-.6 -50 .4 -49.6" fill="none" stroke="${shade}" stroke-width=".6"/>`;
  g += MOUTHS[o.mouth || 'calm'];
  switch (o.hat) {
    case 'brim':
      g += `<path d="M-4 -55.6Q-3.6 -61.4 0 -61.4Q3.6 -61.4 4 -55.6Z" fill="#2b1f3a"/><rect x="-4" y="-57.4" width="8" height="1.2" fill="${trim}"/><ellipse cx="0" cy="-55.6" rx="7.6" ry="1.5" fill="#2b1f3a"/>`;
      break;
    case 'helm':
      g += `<path d="M-4.7 -50.6Q-4.9 -58.2 0 -58.6Q4.9 -58.2 4.7 -50.6L3.7 -50.6L3.7 -53.6L-3.7 -53.6L-3.7 -50.6Z" fill="#8a8fa8" stroke="#4a4f66" stroke-width=".4"/><rect x="-.4" y="-53.6" width=".8" height="3" fill="#8a8fa8"/><path d="M0 -58.4Q5 -63.4 9.4 -60.4Q4.4 -59.4 2 -56.4Z" fill="#c0392b"/>`;
      break;
    case 'hood':
      g += `<path d="M-5.3 -48.6Q-6.2 -58.8 0 -59.3Q6.2 -58.8 5.3 -48.6L4 -46.8Q4.5 -55 0 -55.6Q-4.5 -55 -4 -46.8Z" fill="${o.hoodColor || '#2b2a3a'}"/>`;
      if (o.shadowFace) g += `<ellipse cx="0" cy="-51" rx="4.1" ry="4.7" fill="#05040f" opacity=".55"/>`;
      break;
    case 'beret':
      g += `<ellipse cx=".6" cy="-56" rx="5.2" ry="2" fill="${o.hatColor || '#1a6f6f'}"/><path d="M3 -57Q9 -62.5 12.4 -66.6Q8.4 -60.2 4.2 -56Z" fill="#f3e7b5" stroke="#8c6d1a" stroke-width=".3"/>`;
      break;
    case 'cap':
      g += `<path d="M-4.5 -53Q-4.5 -58.2 0 -58.2Q4.5 -58.2 4.5 -53Z" fill="#8a6a2a"/><circle cx="0" cy="-56.4" r="1.1" fill="#ffe58a" stroke="#5a4632" stroke-width=".3"/>`;
      break;
    case 'crown':
      g += '<path d="M-3.8 -55.4l-.6 -4 2 1.8 2.4 -3.2 2.4 3.2 2 -1.8 -.6 4z" fill="url(#laGold)" stroke="#7a5a10" stroke-width=".4"/><circle cx="0" cy="-57.4" r=".7" fill="#c0392b"/>';
      break;
    case 'horned':
      g += '<path d="M-4.7 -50.6Q-4.9 -58.2 0 -58.6Q4.9 -58.2 4.7 -50.6L3.7 -50.6L3.7 -53.6L-3.7 -53.6L-3.7 -50.6Z" fill="#5a1f1f" stroke="#2a0a0a" stroke-width=".4"/><path d="M-4 -56Q-9 -58 -9 -64Q-6.5 -59 -3 -58Z M4 -56Q9 -58 9 -64Q6.5 -59 3 -58Z" fill="#efe3c4" stroke="#5a4632" stroke-width=".4"/>';
      break;
    case 'halo':
      g += '<circle cx="0" cy="-60" r="7" fill="url(#laWarm)" opacity=".7"/><ellipse cx="0" cy="-60" rx="5" ry="1.4" fill="none" stroke="#ffe08a" stroke-width="1.1"/>';
      break;
    default:
      break;
  }
  if (o.mask) g += `<path d="M-4.3 -53.4Q0 -55.4 4.3 -53.4Q4 -50.6 0 -50.8Q-4 -50.6 -4.3 -53.4Z" fill="#c9a227" stroke="#7a5a10" stroke-width=".3"/><ellipse cx="-1.6" cy="-52.2" rx=".9" ry=".6" fill="#15133a"/><ellipse cx="1.6" cy="-52.2" rx=".9" ry=".6" fill="#15133a"/>`;
  return g + '</g>';
}

// ---------- ฉากการ์ดโลก (viewBox 320×140) ----------
function sky(extra = '', light = '') {
  const tufts = Array.from({ length: 22 }, (_, i) => `<path d="M${8 + i * 14.5} 126l2 -5 1.5 5 2 -4 1 4" fill="none" stroke="#3f3a7a" stroke-width=".9"/>`).join('');
  const stars = [[40, 22, 1.2], [96, 14, 1], [150, 30, 1.3], [210, 16, 1], [246, 48, .9], [18, 56, .9], [66, 44, .7], [122, 8, .8], [182, 50, .7], [306, 64, .8], [230, 6, .7]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  return `<rect width="320" height="140" fill="url(#laSky)"/>
${glow(276, 28, 46, 'laMoonGlow')}<circle cx="276" cy="28" r="15" fill="#f3e7b5"/><circle cx="283" cy="23" r="13" fill="#1a1546"/>
<g fill="#f3e7b5">${stars}</g>
${extra}
<path d="M0 92L42 58L80 86L128 50L170 84L214 56L260 88L320 62V140H0Z" fill="url(#laHill1)"/>
<path d="M0 92L42 58L80 86L128 50L170 84L214 56L260 88L320 62" fill="none" stroke="#8f86d8" stroke-width=".8" opacity=".55"/>
<path d="M0 108L50 84L98 106L148 86L196 108L246 90L320 104V140H0Z" fill="url(#laHill2)"/>
<rect y="120" width="320" height="20" fill="url(#laGround)"/>${tufts}${light}`;
}

const wagon = (x, y) => `<g transform="translate(${x} ${y})"><rect x="0" y="-28" width="74" height="22" rx="2" fill="#7a4e2d"/><path d="M0 -20h74M0 -13h74" stroke="#5a3a20" stroke-width="1.2"/>
<path d="M-4 -28Q37 -58 78 -28Z" fill="#e9d9ad" stroke="#c9a227" stroke-width="1.2"/><path d="M22 -44v16M37 -48v20M52 -44v16" stroke="#c9a227" stroke-width="1"/>
<g fill="#f2c94c" stroke="#7a5a10" stroke-width=".4"><circle cx="16" cy="-30" r="3.4"/><circle cx="25" cy="-31" r="3.4"/><circle cx="34" cy="-30" r="3.4"/><circle cx="43" cy="-31" r="3.4"/><circle cx="52" cy="-30" r="3.4"/></g>
<circle cx="14" cy="-4" r="8" fill="#4a2e18"/><circle cx="14" cy="-4" r="3" fill="#a16b3a"/><circle cx="62" cy="-4" r="8" fill="#4a2e18"/><circle cx="62" cy="-4" r="3" fill="#a16b3a"/></g>`;
export const fire = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="0" rx="12" ry="3" fill="#4a2e18"/><path d="M-8 -1L-3 -16L1 -4L5 -19L9 -1Z" fill="#ff7a3c"/><path d="M-4 -1L-1 -10L2 -3L4 -12L6 -1Z" fill="#ffd27a"/></g>`;
const deadTree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2 0L-1 -26L1 -26L2 0Z" fill="#3b2a20"/><path d="M0 -18L-10 -28M0 -22L9 -32M-5 -23L-8 -34M5 -27L4 -36" stroke="#3b2a20" stroke-width="1.6" stroke-linecap="round"/></g>`;

const SCENES = {
  golden_caravan: () => sky('', glow(138, 100, 42, 'laWarm')) + `<path d="M226 92Q238 92 240 112L243 126L222 126L220 118Z" fill="#0f0d26"/><circle cx="230" cy="88" r="7" fill="#0f0d26"/><circle cx="228" cy="87" r="1.1" fill="#f2c94c"/><circle cx="232.4" cy="87" r="1.1" fill="#f2c94c"/>`
    + wagon(150, 126) + `<path d="M138 70V126" stroke="#a16b3a" stroke-width="2"/><polygon points="134,94 142,94 141,108 135,108" fill="#c9a227"/><polygon points="136,97 140,97 139.5,105 136.5,105" fill="#ffecb3"/>`
    + person(108, 128, { s: 1.7, hat: 'brim', mask: true, mouth: 'smirk', mood: 'sly', beard: '#cfc8c0', coat: '#5a2d44' })
    + person(276, 128, { s: 1.7, flip: true, hat: 'helm', item: 'spear', arm: 'down', mood: 'sly', look: -1, coat: '#4a4f6b', trim: '#c9a227', scar: true }),
  the_blight: () => sky('<rect width="320" height="140" fill="#2e4a1a" opacity=".25"/>', glow(190, 112, 90, 'laSick'))
    + Array.from({ length: 26 }, (_, i) => `<path d="M${14 + i * 11} 126q${i % 2 ? 3 : -3} -9 ${i % 2 ? 1 : -1} -16" stroke="#8a6a3a" stroke-width="1.4" fill="none"/>`).join('')
    + deadTree(250, 124, 1.2) + `<g fill="#8fbf5a" opacity=".32"><ellipse cx="80" cy="112" rx="40" ry="9"/><ellipse cx="200" cy="106" rx="54" ry="10"/><ellipse cx="290" cy="116" rx="30" ry="7"/></g>`
    + person(140, 130, { s: 1.75, mood: 'worried', mouth: 'frown', item: 'sickle', arm: 'hold', coat: '#6b5132', trim: '#8a6a3a', hair: '#5a4a3a', beard: '#5a4a3a' }),
  celestial_fall: () => sky(`<path d="M246 2L196 102" stroke="#fff2b0" stroke-width="2"/><path d="M246 2L196 102" stroke="#ffd27a" stroke-width="6" opacity=".35"/><circle cx="196" cy="104" r="6" fill="#fff6d0"/>`)
    + glow(200, 116, 60, 'laWarm') + `<ellipse cx="200" cy="122" rx="34" ry="6" fill="#ff9a3c" opacity=".55"/><ellipse cx="200" cy="122" rx="16" ry="3" fill="#ffe7a0"/>`
    + `<g fill="#1d3a2a">${[230, 248, 262, 280].map((x, i) => `<path d="M${x} 124L${x + 7} ${102 - i * 3}L${x + 14} 124Z"/>`).join('')}</g>`
    + person(96, 130, { s: 1.75, arm: 'up', mood: 'wonder', mouth: 'open', hat: 'hood', hoodColor: '#3f5a3a', coat: '#3f5a3a', trim: '#b8a36a', look: 1 }),
  abyssal_breach: () => sky('', glow(206, 112, 70, 'laViolet')) + `<path d="M150 126L172 118L186 124L204 112L222 122L246 114L262 126Z" fill="#1a0a2a"/><path d="M168 124L186 118L204 114L226 120L244 118" fill="none" stroke="#b76bff" stroke-width="2.4"/>`
    + `<g fill="none" stroke="#9b4dff" stroke-width="2" stroke-linecap="round" opacity=".8"><path d="M190 116Q182 96 192 80"/><path d="M214 114Q228 92 216 72"/><path d="M234 118Q246 104 240 90"/></g>`
    + person(110, 130, { s: 1.8, hat: 'helm', item: 'shield', arm: 'hold', mood: 'angry', mouth: 'frown', coat: '#4a4f6b', look: 1 }),
  wandering_bard: () => sky('', glow(176, 110, 70, 'laWarm')) + fire(176, 124)
    + person(132, 128, { s: 1.75, hat: 'beret', hatColor: '#1a6f6f', item: 'lute', arm: 'hold', mouth: 'open', mood: 'calm', coat: '#1a6f6f', trim: '#e9d9ad', hair: '#7a4a2a' })
    + person(222, 128, { s: 1.5, flip: true, mouth: 'smile', coat: '#7a4e2d', trim: '#c9a227', hair: '#2b1f1a' })
    + person(254, 128, { s: 1.45, flip: true, hat: 'hood', hoodColor: '#5a2d44', mouth: 'smile', coat: '#5a2d44' }),
  forgotten_library: () => sky('', glow(140, 104, 40, 'laWarm') + glow(240, 100, 60, 'laCool')) + `<g><rect x="190" y="58" width="12" height="68" fill="#8a8070" stroke="#3b3530" stroke-width=".8"/><rect x="276" y="70" width="12" height="56" fill="#8a8070" stroke="#3b3530" stroke-width=".8"/><path d="M190 58Q240 30 288 70" fill="none" stroke="#8a8070" stroke-width="10"/>
<rect x="208" y="78" width="62" height="48" fill="#3b2414" stroke="#1e1208" stroke-width=".8"/><path d="M208 94h62M208 110h62" stroke="#1e1208" stroke-width="1.4"/>
${Array.from({ length: 18 }, (_, i) => `<rect x="${211 + (i % 9) * 6.6}" y="${i < 9 ? 81 : 97}" width="4.6" height="12" fill="${['#7a2f3a', '#2f6fb3', '#c9a227', '#4a7d3a', '#5b3fa0'][i % 5]}"/>`).join('')}</g>`
    + person(124, 130, { s: 1.75, item: 'lantern', arm: 'down', hair: '#cfc8c0', beard: '#cfc8c0', mood: 'wonder', mouth: 'calm', coat: '#2f3f6b', trim: '#c9a227', look: 1 }),
  border_dispute: () => sky() + glow(118, 70, 22, 'laCool') + glow(206, 70, 22, 'laWarm') + `<path d="M118 60V126M206 60V126" stroke="#6b4a2a" stroke-width="2"/><path d="M118 62h28l-6 9 6 9h-28z" fill="#2f6fb3"/><path d="M206 62h-28l6 9-6 9h28z" fill="#c0392b"/>
<path d="M152 126V104Q162 96 172 104V126Z" fill="#9a9480" stroke="#4a4535" stroke-width=".8"/>`
    + person(96, 130, { s: 1.75, arm: 'up', mood: 'angry', mouth: 'open', coat: '#2f6fb3', trim: '#e9d9ad', look: 1 })
    + person(232, 130, { s: 1.75, flip: true, item: 'scroll', arm: 'hold', mood: 'angry', mouth: 'frown', coat: '#a82e22', trim: '#c9a227', hair: '#1a1014', beard: '#1a1014', look: 1 }),
  lost_mine: () => sky('', glow(230, 110, 46, 'laWarm')) + `<path d="M170 126L214 52L262 70L300 126Z" fill="#5a5466" stroke="#2e2a38" stroke-width="1"/><path d="M216 126V100Q230 86 244 100V126Z" fill="#0d0b16"/><path d="M212 100h36M214 100v26M246 100v26" stroke="#7a4e2d" stroke-width="3"/>
<path d="M150 128L230 120M150 132L232 124" stroke="#6b6b78" stroke-width="1.2"/><g transform="translate(176 122)"><rect x="-10" y="-9" width="20" height="9" fill="#5a3a20" stroke="#2e1e10" stroke-width=".6"/><circle cx="-6" cy="0" r="2.4" fill="#2e2a38"/><circle cx="6" cy="0" r="2.4" fill="#2e2a38"/><path d="M-8 -9l3 -4 4 2 3 -3 4 3 2 2z" fill="#9aa3b5"/></g>`
    + person(116, 130, { s: 1.75, hat: 'cap', item: 'pick', arm: 'hold', beard: '#5a3a20', hair: '#5a3a20', mood: 'calm', mouth: 'smile', coat: '#5a4a32', trim: '#8a6a2a', look: 1 }),  merchant_convoy: () => sky('', glow(150, 104, 56, 'laWarm')) + `<path d="M0 124Q160 116 320 124" stroke="#4a3a6a" stroke-width="10" fill="none" opacity=".6"/>`
    + `<g transform="translate(150 126)"><rect x="-6" y="-26" width="64" height="20" rx="2" fill="#5a3a5a"/><path d="M-10 -26Q26 -56 62 -26Z" fill="#7a2f3a" stroke="#c9a227" stroke-width="1.2"/><path d="M8 -38v12M26 -44v18M44 -38v12" stroke="#c9a227" stroke-width="1"/>
<rect x="2" y="-36" width="10" height="9" fill="#c9a227" stroke="#7a5a10" stroke-width=".5"/><rect x="16" y="-38" width="12" height="11" fill="#2f6fb3" stroke="#1f2a44" stroke-width=".5"/><rect x="32" y="-35" width="10" height="8" fill="#4a7d3a" stroke="#1f3a1a" stroke-width=".5"/>
<circle cx="6" cy="-4" r="7" fill="#4a2e18"/><circle cx="6" cy="-4" r="2.6" fill="#a16b3a"/><circle cx="48" cy="-4" r="7" fill="#4a2e18"/><circle cx="48" cy="-4" r="2.6" fill="#a16b3a"/></g>`
    + `<path d="M218 116q6 -16 20 -14q10 -14 22 -4q6 6 0 18z" fill="#3b2a20"/><path d="M262 116l4 -22l6 2l-4 20z" fill="#3b2a20"/><path d="M224 116v10M232 116v10M248 116v10M256 116v10" stroke="#3b2a20" stroke-width="3"/><circle cx="270" cy="92" r="4" fill="#3b2a20"/>`
    + person(96, 130, { s: 1.75, hat: 'brim', item: 'scroll', arm: 'hold', mouth: 'smile', mood: 'sly', coat: '#7a2f3a', trim: '#c9a227', beard: '#3b2a20', look: 1 })
    + person(128, 130, { s: 1.45, hat: 'hood', hoodColor: '#4a3a6a', item: 'lantern', arm: 'down', mood: 'calm', coat: '#4a3a6a', look: 1 }),
  bountiful_harvest: () => sky('', glow(160, 96, 80, 'laWarm'))
    + `<path d="M0 104Q160 92 320 104V140H0Z" fill="#b8902a"/>`
    + Array.from({ length: 40 }, (_, i) => `<path d="M${4 + i * 8} 128q${i % 2 ? 2 : -2} -12 ${i % 3 - 1} -20" stroke="#e3c35a" stroke-width="1.4" fill="none"/><ellipse cx="${4 + i * 8 + (i % 3 - 1)}" cy="108" rx="1.6" ry="3.6" fill="#f2d16b"/>`).join('')
    + `<g transform="translate(232 126)"><path d="M-10 0L-4 -24L4 -24L10 0Z" fill="#d9b44a" stroke="#8a6a1a" stroke-width=".8"/><path d="M-6 -12h12" stroke="#8a6a1a" stroke-width="1.6"/></g><g transform="translate(262 126)"><path d="M-9 0L-4 -21L4 -21L9 0Z" fill="#d9b44a" stroke="#8a6a1a" stroke-width=".8"/><path d="M-5 -10h10" stroke="#8a6a1a" stroke-width="1.6"/></g>`
    + `<path d="M40 40Q160 62 290 36" stroke="#5a4632" stroke-width=".8" fill="none"/>${[70, 110, 150, 190, 230, 266].map((x, i) => `<g transform="translate(${x} ${48 + Math.sin(i) * 4})"><path d="M0 0v3" stroke="#5a4632" stroke-width=".6"/><ellipse cx="0" cy="7" rx="4" ry="5" fill="${['#c0392b', '#e3b53a', '#c0392b', '#e3b53a', '#c0392b', '#e3b53a'][i]}"/>${glow(0, 7, 9, 'laWarm')}</g>`).join('')}`
    + person(128, 132, { s: 1.75, item: 'sickle', arm: 'hold', mouth: 'smile', mood: 'calm', coat: '#7a4e2d', trim: '#e3c35a', hair: '#5a3a20', look: 1 })
    + person(176, 132, { s: 1.55, flip: true, item: 'bundle', arm: 'down', mouth: 'open', mood: 'wonder', coat: '#4a7d3a', trim: '#e9d9ad', hair: '#2b1f1a' }),
  wildfire: () => `<rect width="320" height="140" fill="#2a0f12"/><rect width="320" height="140" fill="url(#laSky)" opacity=".45"/>`
    + glow(220, 96, 120, 'laWarm') + `<g fill="#3a2a2a" opacity=".55"><ellipse cx="200" cy="30" rx="80" ry="18"/><ellipse cx="260" cy="16" rx="60" ry="12"/></g>`
    + `<path d="M0 98L60 76L120 96L180 70L240 90L320 74V140H0Z" fill="#1a0e18"/>`
    + `<g>${[150, 172, 196, 218, 244, 268, 292].map((x, i) => `<path d="M${x} 126L${x + 9} ${86 - (i % 3) * 6}L${x + 18} 126Z" fill="#120a10"/><path d="M${x + 2} 118Q${x + 4} ${96 - (i % 3) * 6} ${x + 9} ${80 - (i % 3) * 6}Q${x + 15} ${98 - (i % 3) * 6} ${x + 16} 118Z" fill="#ff7a3c" opacity=".9"/><path d="M${x + 5} 116Q${x + 7} ${102 - (i % 3) * 6} ${x + 9} ${92 - (i % 3) * 6}Q${x + 12} ${104 - (i % 3) * 6} ${x + 13} 116Z" fill="#ffd27a"/>`).join('')}</g>`
    + `<rect y="122" width="320" height="18" fill="#160c12"/>${Array.from({ length: 16 }, (_, i) => `<circle cx="${150 + (i * 37) % 170}" cy="${30 + (i * 23) % 70}" r="${0.8 + (i % 3) * .5}" fill="#ffb35c"/>`).join('')}`
    + person(82, 130, { s: 1.8, item: 'bucket', arm: 'hold', mouth: 'open', mood: 'worried', coat: '#6b3a2a', trim: '#c9a227', hair: '#2b1f1a', look: 1 })
    + person(116, 130, { s: 1.5, arm: 'up', mouth: 'open', mood: 'worried', coat: '#4a5f8a', trim: '#e9d9ad', hair: '#7a4a2a', look: 1 }),
  ancient_relic: () => sky('', glow(196, 92, 58, 'laViolet')) + `<rect y="98" width="320" height="30" fill="#1a1238" opacity=".6"/>`
    + `<g transform="translate(196 126)"><path d="M-40 0V-30H40V0" fill="#3b2414" stroke="#1e1208" stroke-width="1"/><path d="M-48 -30L0 -46L48 -30Z" fill="#5a2d44" stroke="#2a0f1f" stroke-width="1"/><path d="M-48 -30h96" stroke="#c9a227" stroke-width="1.2"/>
<path d="M-10 -30v-8h20v8" fill="#6b6b78" stroke="#2e2a38" stroke-width=".8"/><circle cx="0" cy="-46" r="9" fill="#b38cff" stroke="#efe3c4" stroke-width="1"/><circle cx="0" cy="-46" r="4" fill="#efe0ff"/><path d="M-7 -46h14M0 -53v14" stroke="#efe3c4" stroke-width=".5" opacity=".7"/>
<rect x="-34" y="-24" width="12" height="10" fill="#c9a227" stroke="#7a5a10" stroke-width=".5"/><path d="M20 -24l6 -6 6 6v10h-12z" fill="#8a8070" stroke="#3b3530" stroke-width=".5"/></g>`
    + person(118, 130, { s: 1.8, hat: 'hood', hoodColor: '#24203f', shadowFace: true, item: 'lantern', arm: 'down', mood: 'sly', mouth: 'smirk', coat: '#24203f', trim: '#7a5a10', look: 1 })
    + person(270, 130, { s: 1.6, flip: true, mood: 'wonder', mouth: 'open', coat: '#2f6fb3', trim: '#e9d9ad', hair: '#3b2a20', look: -1 }),
  rat_swarm: () => sky('', glow(150, 110, 50, 'laSick')) + `<g transform="translate(220 126)"><path d="M-36 0V-40H36V0Z" fill="#7a4e2d" stroke="#3b2414" stroke-width="1"/><path d="M-44 -40L0 -66L44 -40Z" fill="#5a3a20" stroke="#2e1e10" stroke-width="1"/><path d="M-12 0V-24H12V0" fill="#1a0e08"/><path d="M-36 -20h72" stroke="#3b2414" stroke-width="1"/></g>`
    + Array.from({ length: 22 }, (_, i) => {
      const x = 110 + (i * 47) % 200;
      const y = 120 + (i * 13) % 10;
      const d = i % 2 ? 1 : -1;
      return `<g transform="translate(${x} ${y}) scale(${d * 1.5} 1.5)"><path d="M-5 0q-6 3 -9 -1" stroke="#b8a8a0" stroke-width=".8" fill="none"/><ellipse cx="0" cy="0" rx="5" ry="2.8" fill="#7a6f80" stroke="#2a2430" stroke-width=".5"/><circle cx="5" cy="-1" r="2.1" fill="#7a6f80" stroke="#2a2430" stroke-width=".4"/><circle cx="4" cy="-3" r=".9" fill="#c9a0a8"/><circle cx="6" cy="-1.4" r=".55" fill="#ff5a5a"/></g>`;
    }).join('')
    + person(74, 130, { s: 1.8, item: 'sickle', arm: 'up', mouth: 'open', mood: 'angry', coat: '#6b5132', trim: '#8a6a3a', hair: '#5a4a3a', beard: '#5a4a3a', look: 1 }),
  scholars_council: () => sky('', glow(160, 92, 74, 'laCool') + glow(160, 104, 30, 'laWarm'))
    + `<rect x="40" y="40" width="240" height="88" fill="#1a1640" opacity=".55"/>${[60, 120, 200, 260].map(x => `<rect x="${x}" y="44" width="10" height="84" fill="#5a5470" stroke="#2e2a48" stroke-width=".8"/>`).join('')}`
    + `<ellipse cx="160" cy="118" rx="70" ry="10" fill="#3b2414" stroke="#1e1208" stroke-width="1"/><rect x="152" y="118" width="16" height="10" fill="#2e1e10"/>`
    + `${[130, 160, 190].map(x => `<rect x="${x - 1.5}" y="104" width="3" height="8" fill="#efe3c4"/><path d="M${x} 104q-2 -4 0 -7q2 3 0 7z" fill="#ffd27a"/>`).join('')}<rect x="142" y="112" width="12" height="4" fill="#7a2f3a"/><rect x="168" y="112" width="12" height="4" fill="#2f6fb3"/>`
    + person(92, 130, { s: 1.6, item: 'book', arm: 'hold', hair: '#cfc8c0', beard: '#cfc8c0', mood: 'calm', mouth: 'open', coat: '#2f3f6b', trim: '#c9a227', look: 1 })
    + person(160, 102, { s: 1.35, hat: 'halo', item: 'staffstar', arm: 'hold', mood: 'wonder', mouth: 'calm', coat: '#e9d9ad', trim: '#c9a227', hair: '#f3e7b5' })
    + person(228, 130, { s: 1.6, flip: true, hat: 'hood', hoodColor: '#5b3fa0', item: 'scroll', arm: 'hold', mood: 'sly', mouth: 'smirk', coat: '#5b3fa0', trim: '#c9a227', look: -1 }),
  mercenaries: () => sky('', glow(160, 104, 60, 'laWarm')) + fire(160, 126)
    + `<path d="M268 60V126" stroke="#6b4a2a" stroke-width="2"/><path d="M268 62h34l-8 10 8 10h-34z" fill="#3b3540"/><path d="M276 66l8 6-8 6z" fill="#c0392b"/>`
    + person(96, 130, { s: 1.8, hat: 'helm', item: 'spear', arm: 'down', mood: 'sly', mouth: 'smirk', coat: '#4a4f6b', trim: '#8a8fa8', scar: true, beard: '#3b2a20', look: 1 })
    + person(204, 130, { s: 1.75, flip: true, hat: 'horned', item: 'axe', arm: 'hold', mood: 'angry', mouth: 'calm', coat: '#5a1f1f', trim: '#c9a227', beard: '#7a2a1a', look: -1 })
    + person(236, 130, { s: 1.5, flip: true, hat: 'hood', hoodColor: '#2b2a3a', item: 'shield', arm: 'hold', mood: 'calm', coat: '#2b2a3a', trim: '#6b6b78' }),
  storm_at_sea: () => `<rect width="320" height="140" fill="#0a0c22"/><rect width="320" height="140" fill="url(#laSky)" opacity=".5"/>`
    + `<g fill="#1c1e3c"><ellipse cx="80" cy="20" rx="90" ry="22"/><ellipse cx="240" cy="14" rx="100" ry="20"/></g><path d="M196 18L182 50L192 50L176 86" stroke="#fff6d0" stroke-width="2.4" fill="none"/>${glow(186, 52, 40, 'laCool')}`
    + `<path d="M0 92Q20 82 40 92T80 92T120 92T160 92T200 92T240 92T280 92T320 92V140H0Z" fill="#163a5a"/><path d="M0 104Q20 94 40 104T80 104T120 104T160 104T200 104T240 104T280 104T320 104V140H0Z" fill="#0f2a44"/>`
    + `<g transform="translate(220 96) rotate(-14)"><path d="M-30 0H30L22 12H-22Z" fill="#5a3a20" stroke="#2e1e10" stroke-width="1"/><path d="M0 0V-46" stroke="#3b2414" stroke-width="2"/><path d="M2 -44Q24 -30 2 -8Z" fill="#e9d9ad" stroke="#8c6d1a" stroke-width=".6"/></g>`
    + `<path d="M0 118H120V140H0Z" fill="#3b2414"/><path d="M0 118H120" stroke="#6b4a2a" stroke-width="2"/>${[12, 48, 84, 116].map(x => `<rect x="${x}" y="118" width="4" height="22" fill="#2e1e10"/>`).join('')}`
    + person(70, 120, { s: 1.65, hat: 'hood', hoodColor: '#0f5a5a', item: 'trident', arm: 'hold', mood: 'worried', mouth: 'open', coat: '#0f5a5a', trim: '#bff6ff', look: 1 }),
  seals_resonance: () => sky('', glow(160, 66, 70, 'laViolet'))
    + `${['#4a7d3a', '#b5651d', '#2f6fb3', '#5b3fa0', '#c0392b', '#1aa3a3', '#c9a227'].map((c, i) => {
      const a = Math.PI * (0.1 + i * 0.8 / 6);
      const x = 160 - Math.cos(a) * 92;
      const y = 92 - Math.sin(a) * 58;
      return `${glow(x.toFixed(1), y.toFixed(1), 16, 'laWarm')}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8.5" fill="${c}" stroke="#ffe08a" stroke-width="1.4"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="#fff6d0"/>`;
    }).join('')}`
    + `<g fill="none" stroke="#e0b8ff" stroke-width=".8" opacity=".6"><ellipse cx="160" cy="92" rx="104" ry="66"/><ellipse cx="160" cy="92" rx="80" ry="50"/></g>`
    + person(160, 130, { s: 1.85, hat: 'halo', item: 'staffstar', arm: 'hold', mood: 'wonder', mouth: 'open', coat: '#5b3fa0', trim: '#ffe08a', hair: '#efe3c4' }),
  refugees: () => sky('', glow(268, 100, 46, 'laWarm'))
    + `<g transform="translate(272 126)"><path d="M-26 0V-58H26V0Z" fill="#6b6478" stroke="#2e2a38" stroke-width="1"/><path d="M-30 -58h60v-6h-60z" fill="#5a5466"/>${[-26, -14, -2, 10, 22].map(x => `<rect x="${x}" y="-70" width="6" height="6" fill="#5a5466"/>`).join('')}<path d="M-12 0V-24Q0 -36 12 -24V0Z" fill="#2a1a0e"/><path d="M-12 -14Q0 -22 12 -14" stroke="#ffd27a" stroke-width="1" opacity=".6"/></g>`
    + person(52, 130, { s: 1.45, item: 'bundle', arm: 'down', mood: 'worried', mouth: 'frown', coat: '#5a4a3a', trim: '#8a6a3a', hair: '#cfc8c0', beard: '#cfc8c0', look: 1 })
    + person(86, 130, { s: 1.6, hat: 'hood', hoodColor: '#4a3a5a', arm: 'hold', item: 'lantern', mood: 'worried', mouth: 'calm', coat: '#4a3a5a', trim: '#8a6a3a', look: 1 })
    + person(112, 130, { s: 1.05, mood: 'worried', mouth: 'open', coat: '#7a4e2d', trim: '#e9d9ad', hair: '#7a4a2a', look: 1 })
    + person(146, 130, { s: 1.55, item: 'bundle', arm: 'down', mood: 'calm', mouth: 'frown', coat: '#3f5a3a', trim: '#8a6a3a', hair: '#2b1f1a', look: 1 })
    + person(232, 128, { s: 1.6, flip: true, hat: 'helm', item: 'spear', arm: 'down', mood: 'worried', mouth: 'calm', coat: '#4a4f6b', trim: '#c9a227', look: -1 }),
};

export function eventArt(id) {
  const scene = SCENES[id];
  return scene ? `<svg viewBox="0 0 320 140" aria-hidden="true">${DEFS}${scene()}<rect width="320" height="140" fill="url(#laVig)"/></svg>` : '';
}

// ---------- ฉากการ์ดเนื้อเรื่อง (viewBox 320×140) ----------
const core = (x, y, r, open = 0) => `${glow(x, y, r * 3.2, 'laCool')}<circle cx="${x}" cy="${y}" r="${r}" fill="#1d1b3a" stroke="#c9a227" stroke-width="2"/>`
  + (open ? `<path d="M${x} ${y - r}L${x - 3} ${y}L${x} ${y + r}" fill="none" stroke="#fff6d0" stroke-width="${1.4 + open}"/>${glow(x, y, r * 2, 'laWarm')}` : '')
  + `<circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="#7fb3ff"/><circle cx="${x}" cy="${y}" r="${r * 0.18}" fill="#e6f4ff"/>`;

const SEAL_COLORS = ['#4a7d3a', '#b5651d', '#2f6fb3', '#5b3fa0', '#c0392b', '#1aa3a3', '#c9a227'];

const STORY_SCENES = {
  signal: () => sky('', '') + `<path d="M160 116L150 0H170Z" fill="#bfe0ff" opacity=".22"/><path d="M160 116L156 0H164Z" fill="#e6f4ff" opacity=".5"/>`
    + `<g fill="none" stroke="#8cc0ff" stroke-width="1" opacity=".55"><ellipse cx="160" cy="112" rx="30" ry="7"/><ellipse cx="160" cy="112" rx="58" ry="13"/><ellipse cx="160" cy="112" rx="96" ry="20"/></g>` + core(160, 112, 11)
    + person(60, 132, { s: 1.15, arm: 'up', mood: 'wonder', mouth: 'open', coat: '#4a7d3a', trim: '#e9d9ad', look: 1 })
    + person(262, 132, { s: 1.15, flip: true, hat: 'hood', hoodColor: '#5b3fa0', mood: 'wonder', coat: '#5b3fa0', look: -1 }),
  ruins: () => sky('', glow(170, 100, 70, 'laCool'))
    + `<g fill="#8a8070" stroke="#3b3530" stroke-width=".8">${[[70, 60], [100, 74], [220, 54], [252, 80]].map(([x, h]) => `<rect x="${x}" y="${126 - h}" width="13" height="${h}"/><rect x="${x - 3}" y="${122 - h}" width="19" height="5"/>`).join('')}
<path d="M136 126V82Q170 52 204 82V126H192V88Q170 70 148 88V126Z"/></g><path d="M100 52l6 -6 8 4" stroke="#3b3530" stroke-width="1" fill="none"/>`
    + `<g fill="#3f6a3a">${[76, 106, 142, 198, 226, 258].map(x => `<path d="M${x} 126q4 -14 0 -26q-3 12 0 26z"/>`).join('')}</g><g fill="#8a8070" opacity=".9"><rect x="114" y="120" width="10" height="6" transform="rotate(-14 119 123)"/><rect x="232" y="121" width="12" height="5" transform="rotate(10 238 123)"/></g>`,
  seals: () => sky('', glow(160, 80, 90, 'laViolet')) + core(160, 82, 13)
    + SEAL_COLORS.map((c, i) => {
      const a = -Math.PI / 2 + i * (Math.PI * 2 / 7);
      const x = (160 + Math.cos(a) * 52).toFixed(1);
      const y = (82 + Math.sin(a) * 34).toFixed(1);
      return `<path d="M160 82L${x} ${y}" stroke="${c}" stroke-width="1.2" opacity=".7"/>${glow(x, y, 14, 'laWarm')}<circle cx="${x}" cy="${y}" r="7.5" fill="${c}" stroke="#ffe08a" stroke-width="1.2"/>`;
    }).join(''),
  silence: () => `<rect width="320" height="140" fill="#07061a"/><rect width="320" height="140" fill="url(#laSky)" opacity=".35"/>`
    + `<g fill="#d8dcf0" opacity=".35">${Array.from({ length: 30 }, (_, i) => `<circle cx="${(i * 53) % 320}" cy="${(i * 29) % 110}" r=".9"/>`).join('')}</g>`
    + `<path d="M0 100L60 84L130 98L200 82L260 96L320 86V140H0Z" fill="#1a1838"/><rect y="118" width="320" height="22" fill="#100e28"/>`
    + deadTree(96, 120, 1.4) + deadTree(244, 118, 1) + `<ellipse cx="170" cy="124" rx="40" ry="4" fill="#2a2850"/>`
    + person(170, 124, { s: 1.4, hat: 'hood', hoodColor: '#24203f', shadowFace: true, mood: 'worried', coat: '#24203f', trim: '#3b3560' }),
  cycle: () => sky('', glow(160, 70, 70, 'laWarm'))
    + `<g fill="none" stroke="#ffe08a" stroke-width="2.4" stroke-linecap="round"><path d="M110 70A50 50 0 0 1 200 40"/><path d="M216 82A50 50 0 0 1 124 104"/></g><path d="M196 32l8 9-11 3z M128 112l-10 -6 10 -5z" fill="#ffe08a"/>`
    + `<circle cx="160" cy="70" r="16" fill="#ffd27a"/>${glow(160, 70, 30, 'laWarm')}`
    + ['🌑', '🌒', '🌓', '🌕'].map((_, i) => {
      const x = 92 + i * 45;
      return `<g transform="translate(${x} 124)"><circle r="6" fill="#f3e7b5"/><circle cx="${6 - i * 4}" r="6" fill="#1a1546" opacity="${i === 3 ? 0 : 1}"/></g>`;
    }).join(''),
  origin: () => `<rect width="320" height="140" fill="#06051a"/>` + glow(160, 70, 110, 'laViolet')
    + `<g stroke="#9b7dff" stroke-width=".8" opacity=".7">${Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      return `<path d="M160 70L${(160 + Math.cos(a) * 140).toFixed(1)} ${(70 + Math.sin(a) * 80).toFixed(1)}"/>`;
    }).join('')}</g>`
    + `<g fill="#e0b8ff">${Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2 + 0.2;
      const r = 50 + (i % 3) * 18;
      return `<circle cx="${(160 + Math.cos(a) * r).toFixed(1)}" cy="${(70 + Math.sin(a) * r * 0.55).toFixed(1)}" r="${1.4 + (i % 2)}"/>`;
    }).join('')}</g>`
    + `<ellipse cx="160" cy="70" rx="34" ry="16" fill="#f3e7b5"/><circle cx="160" cy="70" r="13" fill="#5b3fa0"/><circle cx="160" cy="70" r="6" fill="#0b0a26"/><circle cx="156" cy="66" r="2.4" fill="#fff"/>`
    + `<path d="M126 70Q160 46 194 70" fill="none" stroke="#2b1f1a" stroke-width="2"/>`,
  choice: () => sky('', glow(160, 74, 54, 'laCool'))
    + `<path d="M150 140L158 96H162L170 140Z" fill="#6b5a3a"/><path d="M158 96L80 80L86 78L160 92Z M162 96L240 78L234 76L160 92Z" fill="#6b5a3a" opacity=".85"/>`
    + `<path d="M160 120V70" stroke="#5a3a20" stroke-width="3"/><path d="M160 76h34l6 5-6 5h-34z" fill="#efe3c4" stroke="#8c6d1a"/><path d="M160 90h-32l-6 5 6 5h32z" fill="#efe3c4" stroke="#8c6d1a"/>`
    + glow(70, 74, 30, 'laWarm') + glow(252, 72, 30, 'laViolet') + `<circle cx="70" cy="74" r="7" fill="#ffd27a"/><circle cx="252" cy="72" r="7" fill="#c9a8ff"/>`
    + person(186, 134, { s: 1.4, hat: 'hood', hoodColor: '#2f3f6b', item: 'staff', arm: 'hold', mood: 'worried', coat: '#2f3f6b', trim: '#c9a227', look: -1 }),
  revelation: () => sky('', glow(160, 76, 120, 'laWarm'))
    + `<g fill="#fff2b0" opacity=".35">${Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return `<path d="M160 76L${(160 + Math.cos(a - .06) * 200).toFixed(1)} ${(76 + Math.sin(a - .06) * 200).toFixed(1)}L${(160 + Math.cos(a + .06) * 200).toFixed(1)} ${(76 + Math.sin(a + .06) * 200).toFixed(1)}Z"/>`;
    }).join('')}</g>`
    + `<path d="M136 76A24 24 0 0 1 156 52V100A24 24 0 0 1 136 76Z" fill="#1d1b3a" stroke="#c9a227" stroke-width="2" transform="translate(-6 0)"/><path d="M184 76A24 24 0 0 0 164 52V100A24 24 0 0 0 184 76Z" fill="#1d1b3a" stroke="#c9a227" stroke-width="2" transform="translate(6 0)"/>`
    + `<rect x="152" y="54" width="16" height="44" fill="#fff6d0"/>${glow(160, 76, 26, 'laWarm')}`
    + SEAL_COLORS.map((c, i) => `<circle cx="${70 + i * 30}" cy="126" r="5" fill="${c}" stroke="#ffe08a" stroke-width="1"/>`).join(''),
};

export function storyArt(scene) {
  const draw = STORY_SCENES[scene];
  return draw ? `<svg viewBox="0 0 320 140" aria-hidden="true">${DEFS}${draw()}<rect width="320" height="140" fill="url(#laVig)"/></svg>` : '';
}
