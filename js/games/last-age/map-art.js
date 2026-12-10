// ภาพกระดานหกเหลี่ยมของ THE LAST AGE ในโทนเดียวกับการ์ด (แฟนตาซีมืดกึ่งการ์ตูน)
// ทุกช่องวาดเป็นแผ่นกระดานนูน มีขอบ เงา และภาพประจำภูมิประเทศ ช่องที่ยังไม่เปิดเป็นหมอกม่วง
import { DEFS, glow, person, emblemG, LOOK } from './art.js';
import { MAP_RADIUS, withIndex } from './map.js';

export const HEX = 30;
const SQ3 = Math.sqrt(3);

export const hexXY = (q, r, s = HEX) => [s * SQ3 * (q + r / 2), s * 1.5 * r];
const corners = (s, cx = 0, cy = 0) => Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 180) * (60 * i - 90);
  return `${(cx + s * Math.cos(a)).toFixed(1)},${(cy + s * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const hexPath = (s, cx = 0, cy = 0) => `M${corners(s, cx, cy).split(' ').join('L')}Z`;

const BASE = {
  plains: ['#b7ad4c', '#7c7428'],
  forest: ['#3a6a34', '#1c3d1c'],
  hills: ['#8c7b58', '#5a4a32'],
  oasis: ['#dcc07a', '#a8874a'],
  grove: ['#2a5f50', '#123a30'],
  ruins: ['#8a8474', '#55503f'],
  waste: ['#6e5c48', '#3d3126'],
  lake: ['#2f73b0', '#163f6a'],
  sanctum: ['#57507a', '#2c2848'],
  core: ['#221c58', '#0e0b2a'],
  capital: ['#6a6290', '#2e2a4a'],
  fog: ['#262250', '#110f2a'],
};

export const MAP_DEFS = `<defs>${Object.entries(BASE).map(([k, [a, b]]) => `<linearGradient id="hx-${k}" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}
<radialGradient id="hx-sea" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#1f2a6a"/><stop offset=".7" stop-color="#121a4a"/><stop offset="1" stop-color="#090b26"/></radialGradient>
<pattern id="hx-waves" width="26" height="14" patternUnits="userSpaceOnUse"><path d="M0 10q6.5 -6 13 0t13 0" fill="none" stroke="#3a4a9a" stroke-width=".8" opacity=".45"/></pattern></defs>`;

// ---------- ภาพประจำแต่ละภูมิประเทศ (พิกัดในช่อง ศูนย์กลาง 0,0) ----------
const pine = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -15L-7 0H7Z" fill="#183418"/><path d="M0 -15L0 0H7Z" fill="#2c5a2a"/><path d="M0 -21L-5.5 -9H5.5Z" fill="#1d401d"/><path d="M0 -21L0 -9H5.5Z" fill="#3a723a"/><rect x="-1.2" y="0" width="2.4" height="3" fill="#4a2e18"/></g>`;
const stone = (x, y, w, h, c = '#9a94a8') => `<path d="M${x - w / 2} ${y}L${x - w / 2 + 1} ${y - h}L${x + w / 2 - 1} ${y - h - 1.5}L${x + w / 2} ${y}Z" fill="${c}" stroke="#2e2a38" stroke-width=".6"/>`;

const DECOR = {
  plains: () => `<path d="M-20 6Q0 0 20 6M-18 13Q0 8 18 13" stroke="#5f5a1e" stroke-width=".8" fill="none" opacity=".6"/>`
    + [-12, -6, 0, 6, 12, -9, -3, 3, 9].map((x, i) => {
      const y = i < 5 ? 2 : 11;
      return `<path d="M${x} ${y}q.6 -6 -.4 -10" stroke="#f0d36a" stroke-width="1.2" fill="none"/><ellipse cx="${x - 0.4}" cy="${y - 10}" rx="1" ry="2.2" fill="#f6dc7a"/>`;
    }).join('') + `<path d="M8 -12l3 -4 3 4z" fill="#7a2f3a"/><rect x="8.6" y="-12" width="4.8" height="4" fill="#efe3c4"/>`,
  forest: () => pine(-9, 6, 0.95) + pine(9, 4, 1.05) + pine(0, 14, 1.1) + pine(-1, -4, 0.8),
  hills: () => `<path d="M-20 12Q-10 -10 2 12Z" fill="#a08e66"/><path d="M-20 12Q-10 -10 -9 -0.5L-6 12Z" fill="#b9a67a"/><path d="M-4 12Q8 -14 20 12Z" fill="#94825c"/><path d="M-4 12Q8 -14 8 -1L10 12Z" fill="#ad9a6e"/>`
    + stone(-2, 15, 9, 6) + `<path d="M6 -6l3 -5 3 5" fill="#efe3c4" opacity=".8"/>`,
  oasis: () => `<ellipse cx="-2" cy="8" rx="13" ry="6" fill="#2f86b8" stroke="#1d5a80" stroke-width=".8"/><path d="M-9 7q4 -2 8 0" stroke="#bfe6ff" stroke-width=".8" fill="none"/>`
    + `<path d="M8 10Q10 -2 7 -12" stroke="#7a5230" stroke-width="2" fill="none"/><path d="M7 -12q-8 -2 -12 4M7 -12q8 -3 12 3M7 -12q-3 -6 -9 -6M7 -12q4 -6 10 -5" stroke="#3f8a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="7" cy="-11" r="1.6" fill="#c9a227"/>`,
  grove: () => glow(0, -4, 22, 'laWarm') + `<path d="M-1 14Q-3 4 0 -2" stroke="#5a3a20" stroke-width="3" fill="none"/><circle cx="0" cy="-8" r="11" fill="#3f8a5a"/><circle cx="-5" cy="-11" r="6" fill="#5aa86a"/><circle cx="5" cy="-5" r="5" fill="#2f6f48"/>`
    + [[-14, -14], [12, -16], [15, 4], [-13, 6], [3, -20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#fff2b0"/>`).join(''),
  ruins: t => (t.loot ? glow(0, 0, 20, 'laViolet') : '')
    + `<g fill="#c9c2ae" stroke="#4a4436" stroke-width=".7"><path d="M-13 12V-8l2 -2 2 3 2 -4 1 3V12Z"/><path d="M5 12V-14l2 2 2 -3 2 2 1 -1V12Z"/><rect x="-16" y="-12" width="12" height="3"/></g>`
    + `<rect x="-6" y="11" width="10" height="4" fill="#b2ab96" stroke="#4a4436" stroke-width=".6" transform="rotate(-12 -1 13)"/>`
    + (t.loot ? `<circle cx="-1" cy="-2" r="3.2" fill="#c9a8ff" stroke="#fff" stroke-width=".6"/>` : ''),
  waste: () => `<path d="M-16 4l6 2 3 -3 5 4 4 -2 7 3M-8 12l4 -3 5 2" stroke="#2a1f16" stroke-width="1" fill="none"/>`
    + `<g transform="translate(6 6)"><path d="M-1.4 0L-.8 -16H.8L1.4 0Z" fill="#2a1d14"/><path d="M0 -11L-7 -17M0 -13L6 -20M-3 -14L-5 -21" stroke="#2a1d14" stroke-width="1.2" stroke-linecap="round"/></g>`
    + `<circle cx="-10" cy="-8" r="1.6" fill="#d8d0c0" opacity=".6"/>`,
  lake: () => `<path d="M-16 -4q4 -3 8 0t8 0t8 0M-12 6q4 -3 8 0t8 0t8 0M-8 15q4 -3 8 0t8 0" stroke="#9fd4ff" stroke-width="1" fill="none" opacity=".7"/>`
    + `<path d="M12 14v-8M14 14v-10M10 14v-6" stroke="#4a7d3a" stroke-width="1.2"/>`,
  sanctum: () => glow(0, -4, 20, 'laCool') + stone(-9, 12, 7, 16, '#8a84a8') + stone(9, 12, 7, 14, '#8a84a8')
    + `<path d="M-14 -4h28v4h-28z" fill="#9a94b8" stroke="#2e2a48" stroke-width=".6"/><path d="M-9 4v-4M9 4v-3" stroke="#bfe0ff" stroke-width="1.6"/><circle cx="0" cy="-10" r="2.6" fill="#bfe0ff"/>`,
  core: () => glow(0, 0, 46, 'laCool') + `<circle r="17" fill="#1d1b3a" stroke="#c9a227" stroke-width="2.2"/><circle r="8.5" fill="#7fb3ff"/><circle r="4" fill="#e6f4ff"/>`
    + `<g fill="none" stroke="#8cc0ff" stroke-width=".8" opacity=".7"><circle r="22"/><circle r="26" stroke-dasharray="3 4"/></g>`,
  capital: t => {
    const c = (LOOK[t.ownerTribe] && LOOK[t.ownerTribe].color) || '#888';
    return glow(0, -2, 22, 'laWarm')
      + `<path d="M-15 13V-1h30v14Z" fill="#8a84a0" stroke="#2e2a38" stroke-width=".8"/><path d="M-15 -1h30" stroke="#5a5470" stroke-width="2" stroke-dasharray="3 2"/>`
      + `<rect x="-17" y="-8" width="7" height="21" fill="#9a94b0" stroke="#2e2a38" stroke-width=".8"/><rect x="10" y="-8" width="7" height="21" fill="#9a94b0" stroke="#2e2a38" stroke-width=".8"/>`
      + `<path d="M-18 -8l4.5 -7 4.5 7zM9 -8l4.5 -7 4.5 7z" fill="${c}" stroke="#1a1408" stroke-width=".6"/>`
      + `<rect x="-6" y="-14" width="12" height="27" fill="#a8a2be" stroke="#2e2a38" stroke-width=".8"/><path d="M-7.5 -14L0 -24L7.5 -14Z" fill="${c}" stroke="#1a1408" stroke-width=".6"/>`
      + `<path d="M0 -24v-6" stroke="#3b2414" stroke-width="1"/><path d="M0 -30h7l-2 2 2 2H0z" fill="${c}"/>`
      + `<path d="M-3 13v-6q3 -4 6 0v6z" fill="#2a1a0e"/><rect x="-2" y="-9" width="4" height="4" rx="2" fill="#ffd27a"/>`;
  },
};

const fog = t => `<g opacity=".9">${[[-10, -6, 11, 6], [8, 4, 12, 6], [-4, 10, 10, 5], [10, -12, 8, 4]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#34306a"/>`).join('')}</g>`
  + `<path d="M-4 -3q0 -5 4 -5t4 4q0 3 -4 4v2" stroke="#5b56a0" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="0" cy="7" r="1.3" fill="#5b56a0"/>`;

// ---------- ทหาร (หมากยืนถือหอก สีประจำเผ่า) ----------
export function armyToken(x, y, tribe, count = 1, { ghost = false, tile = null } = {}) {
  const c = (LOOK[tribe] && LOOK[tribe].color) || '#888';
  const fig = person(0, 0, { s: 0.44, hat: 'helm', coat: c, trim: '#ffe08a', item: 'spear', arm: 'hold', mood: 'calm', mouth: 'calm', look: 1 });
  const badge = count > 1 ? `<g transform="translate(7 -6)"><circle r="6" fill="${c}" stroke="#fff6d0" stroke-width="1.2"/><text y="2.6" text-anchor="middle" font-size="8" font-weight="900" fill="#fff">${count}</text></g>` : '';
  return `<g class="la-army${ghost ? ' ghost' : ''}"${tile !== null ? ` data-tile="${tile}"` : ''} transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" opacity="${ghost ? 0.55 : 1}"><ellipse cx="0" cy="0.5" rx="7" ry="2.2" fill="rgba(0,0,0,.45)"/>${fig}${badge}</g>`;
}

// ---------- ช่องหนึ่งช่อง ----------
export function tileSvg(t, view = {}) {
  const [x, y] = hexXY(t.q, t.r);
  const kind = t.open ? t.t : 'fog';
  const owner = t.owner && view.tribeOf ? view.tribeOf(t.owner) : null;
  const oc = owner && LOOK[owner] ? LOOK[owner].color : null;
  const inner = HEX - 1.8;
  const decor = t.open ? (DECOR[t.t] || (() => ''))({ ...t, ownerTribe: owner }) : fog(t);
  let g = `<g class="la-hex${t.open ? '' : ' fog'}${view.sel === t.id ? ' sel' : ''}" data-tile="${t.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">`;
  g += `<path d="${hexPath(HEX)}" fill="#0a081e"/>`;
  g += `<path d="${hexPath(inner)}" fill="url(#hx-${kind})"/>`;
  g += `<path d="${hexPath(inner - 1.5)}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="1.4" stroke-dasharray="${(inner * 3).toFixed(1)} 400" stroke-dashoffset="${(inner * 2.5).toFixed(1)}"/>`;
  g += `<g clip-path="url(#hx-clip)">${decor}</g>`;
  if (oc && t.t !== 'capital') {
    g += `<path d="${hexPath(inner - 2.2)}" fill="${oc}" fill-opacity=".16" stroke="${oc}" stroke-width="2.6"/>`;
    g += `<g transform="translate(12 -17)"><path d="M0 0v10" stroke="#3b2414" stroke-width="1"/><path d="M0 0h8l-2 2.5 2 2.5H0z" fill="${oc}" stroke="#1a1408" stroke-width=".4"/></g>`;
  }
  if (oc && t.t === 'capital') {
    g += `<path d="${hexPath(inner - 1)}" fill="none" stroke="${oc}" stroke-width="3"/>`;
    g += `<g transform="translate(13 12)">${emblemG(owner, 0, 0, 6.5)}</g>`;
  }
  if (view.sel === t.id) g += `<path d="${hexPath(inner - 1)}" fill="none" stroke="#ffe08a" stroke-width="2.4"/>`;
  return g + '</g>';
}

// ---------- กระดานทั้งแผ่น ----------
// view: { tribeOf(seat), armies: [{tile, tribe, count, ghost, slot}], moves: [{from, to, tribe}], sel, hi: [tileId] }
export const boardSize = (radius = MAP_RADIUS) => [HEX * SQ3 * (radius * 2 + 1) + 30, HEX * (radius * 3 + 2) + 30];

export function hexBoardSvg(map, view = {}) {
  withIndex(map);
  const R = map.radius || MAP_RADIUS;
  const w = HEX * SQ3 * (R * 2 + 1) + 30;
  const h = HEX * (R * 3 + 2) + 30;
  const box = `${(-w / 2).toFixed(0)} ${(-h / 2).toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}`;
  const tiles = map.tiles.map(t => tileSvg(t, view)).join('');
  const arrows = (view.moves || []).map(m => {
    const a = map.tiles[m.from];
    const b = map.tiles[m.to];
    if (!a || !b) return '';
    const [x1, y1] = hexXY(a.q, a.r);
    const [x2, y2] = hexXY(b.q, b.r);
    const c = (LOOK[m.tribe] && LOOK[m.tribe].color) || '#fff';
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 - 10;
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${c}" stroke-width="3.2" stroke-dasharray="6 4" stroke-linecap="round" marker-end="url(#hx-arrow)"/>`;
  }).join('');
  const armies = (view.armies || []).map(a => {
    const t = map.tiles[a.tile];
    if (!t) return '';
    const [x, y] = hexXY(t.q, t.r);
    // บนเมืองหลวงยืนข้างประตู ไม่บังปราสาท
    const home = t.t === 'capital';
    const dx = home ? -12 : a.slot ? (a.slot % 2 ? -9 : 9) : 0;
    return armyToken(x + dx, y + (home ? 17 : 12), a.tribe, a.count, { ghost: a.ghost, tile: t.id });
  }).join('');
  // ช่องที่ทหารกองที่เลือกเดินไปได้
  const hi = [...(view.hi || [])].map(id => {
    const t = map.tiles[id];
    if (!t) return '';
    const [x, y] = hexXY(t.q, t.r);
    return `<path class="la-hi" data-tile="${t.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" d="${hexPath(HEX - 3.5)}" fill="rgba(255,224,138,.24)" stroke="#ffe08a" stroke-width="2.4" stroke-dasharray="6 3"/>`;
  }).join('');
  const frame = `<rect x="${(-w / 2).toFixed(0)}" y="${(-h / 2).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="18" fill="url(#hx-sea)"/><rect x="${(-w / 2).toFixed(0)}" y="${(-h / 2).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="18" fill="url(#hx-waves)"/>`
    + `<rect x="${(-w / 2 + 5).toFixed(0)}" y="${(-h / 2 + 5).toFixed(0)}" width="${(w - 10).toFixed(0)}" height="${(h - 10).toFixed(0)}" rx="14" fill="none" stroke="#c9a227" stroke-width="2" opacity=".75"/>`;
  const title = `<g transform="translate(${(-w / 2 + 22).toFixed(0)} ${(-h / 2 + 26).toFixed(0)})"><path d="M-6 -12h92l-6 12 6 12h-92z" fill="#efe3c4" stroke="#8c6d1a"/><text x="40" y="4.5" text-anchor="middle" font-size="12" font-weight="900" letter-spacing="2" fill="#3b2414">ELYNDRA</text></g>`;
  const compass = `<g transform="translate(${(w / 2 - 30).toFixed(0)} ${(h / 2 - 30).toFixed(0)})"><circle r="14" fill="#efe3c4" stroke="#8c6d1a"/><path d="M0 -12L3 0L0 12L-3 0Z" fill="#7a2f3a"/><path d="M-12 0L0 -3L12 0L0 3Z" fill="#3b2414"/><text y="-16" text-anchor="middle" font-size="8" font-weight="900" fill="#efe3c4">N</text></g>`;
  const size = view.px ? ` width="${Math.round(w)}" height="${Math.round(h)}"` : '';
  return `<svg class="la-hexboard" viewBox="${box}"${size} role="img" aria-label="แผนที่ ELYNDRA แบบช่องหกเหลี่ยม">${DEFS}${MAP_DEFS}
<defs><clipPath id="hx-clip"><path d="${hexPath(HEX - 2)}"/></clipPath><marker id="hx-arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff6d0"/></marker></defs>
${frame}${title}${compass}<g>${tiles}</g><g>${hi}</g><g pointer-events="none">${arrows}</g><g>${armies}</g></svg>`;
}
