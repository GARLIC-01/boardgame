// การ์ดทั้งชุดของ THE LAST AGE: กรอบเดียวกันทุกใบ การ์ดโลก 18 ใบ การ์ดเทค 12 ใบ การ์ดปฏิบัติการ 15 ใบ การ์ดเนื้อเรื่อง 12 ใบ และผู้นำ 7 เผ่า
// คืนข้อความ HTML/SVG ที่เราเขียนเองทั้งหมด ไม่มีข้อความจากผู้เล่นปน
import { DEFS, glow, person, emblem, eventArt, storyArt, fire, LOOK } from './art.js';
import { TRIBES, RESOURCE_LABELS, SCORE, describePerks } from './rules.js';
import { TECH_BY_ID, EVENT_BY_ID, ACTION_BY_ID, CHAPTERS, describeStory } from './cards.js';

const f1 = n => n.toFixed(1);

function gear(cx, cy, r, teeth, fill, stroke) {
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) {
    const rr = i % 2 === 0 ? r : r * 0.8;
    for (const k of [i, i + 1]) {
      const a = (k / (teeth * 2)) * Math.PI * 2;
      pts.push(`${f1(cx + rr * Math.cos(a))} ${f1(cy + rr * Math.sin(a))}`);
    }
  }
  return `<path d="M${pts.join('L')}Z" fill="${fill}" stroke="${stroke}" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="${f1(r * 0.34)}" fill="#141a3c" stroke="${stroke}" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="${f1(r * 0.62)}" fill="none" stroke="${stroke}" stroke-width=".6" opacity=".6"/>`;
}

function saw(cx, cy, r) {
  const pts = [];
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const b = ((i + 0.6) / n) * Math.PI * 2;
    pts.push(`${f1(cx + r * Math.cos(a))} ${f1(cy + r * Math.sin(a))}`, `${f1(cx + r * 0.84 * Math.cos(b))} ${f1(cy + r * 0.84 * Math.sin(b))}`);
  }
  return `<path d="M${pts.join('L')}Z" fill="url(#laSteel)" stroke="#4a4f66" stroke-width=".8"/><circle cx="${cx}" cy="${cy}" r="${f1(r * 0.2)}" fill="#4a4f66"/>`;
}

const techBg = '<rect width="160" height="110" fill="url(#laTech)"/>';

// ---------- ภาพการ์ดเทค (viewBox 160×110) ----------
const TECH_ART = {
  crop_rotation: () => techBg + glow(126, 30, 40, 'laWarm') + '<circle cx="126" cy="30" r="9" fill="#ffd27a"/>'
    + '<path d="M0 62Q80 52 160 60V110H0Z" fill="#4f7a35"/>'
    + Array.from({ length: 6 }, (_, i) => {
      const y = 66 + i * 7.6;
      return `<path d="M0 ${y}Q80 ${y - 8 + i} 160 ${y - 2}L160 ${y + 4.2}Q80 ${y - 3.6 + i} 0 ${y + 4.2}Z" fill="${['#d4bd5c', '#87a541', '#a8c94f'][i % 3]}"/>`;
    }).join('')
    + '<g transform="translate(118 62)"><rect x="-8" y="-10" width="16" height="10" fill="#b8503a" stroke="#5a2a1a" stroke-width=".6"/><path d="M-10 -10L0 -18L10 -10Z" fill="#7a2f22"/><rect x="-2.4" y="-6" width="4.8" height="6" fill="#3b1a10"/></g>'
    + '<g transform="translate(34 104)">' + [-24, -14, -5, 5, 14, 24].map(a => `<path d="M0 0L${f1(Math.sin(a * Math.PI / 180) * 34)} ${f1(-Math.cos(a * Math.PI / 180) * 34)}" stroke="#b89a3c" stroke-width="1.3"/><ellipse cx="${f1(Math.sin(a * Math.PI / 180) * 34)}" cy="${f1(-Math.cos(a * Math.PI / 180) * 34)}" rx="2.4" ry="5" transform="rotate(${a} ${f1(Math.sin(a * Math.PI / 180) * 34)} ${f1(-Math.cos(a * Math.PI / 180) * 34)})" fill="#e6c860"/>`).join('') + '<path d="M-7 -10h14" stroke="#7a2f22" stroke-width="3"/></g>',
  sawmill_gears: () => techBg + glow(80, 56, 60, 'laCool')
    + gear(58, 50, 26, 12, '#b8bcc8', '#3e4250') + gear(96, 32, 14, 8, 'url(#laGold)', '#7a5a10') + saw(110, 74, 20)
    + '<g stroke="#4a2e18" stroke-width=".8"><rect x="14" y="86" width="70" height="10" rx="5" fill="#8f6233"/><rect x="24" y="96" width="70" height="10" rx="5" fill="#a0703c"/></g><g fill="#e3b77c" stroke="#4a2e18" stroke-width=".6"><circle cx="84" cy="91" r="5"/><circle cx="94" cy="101" r="5"/></g>',
  deep_shafts: () => '<rect width="160" height="110" fill="#4a3628"/>'
    + '<path d="M0 22Q40 16 80 24T160 20V0H0Z" fill="#5a4230"/><path d="M0 52Q40 46 80 54T160 50" fill="none" stroke="#3a2a1e" stroke-width="2"/><path d="M0 82Q40 76 80 84T160 80" fill="none" stroke="#3a2a1e" stroke-width="2"/>'
    + '<rect x="64" y="0" width="32" height="110" fill="#140d08"/>' + glow(80, 66, 34, 'laWarm')
    + '<path d="M71 0V110M89 0V110" stroke="#7a4e2d" stroke-width="2"/>' + Array.from({ length: 11 }, (_, i) => `<path d="M71 ${6 + i * 10}h18" stroke="#7a4e2d" stroke-width="1.6"/>`).join('')
    + '<g transform="translate(80 58)"><path d="M0 -8v3" stroke="#3b2f20"/><rect x="-3.5" y="-5" width="7" height="9" rx="1" fill="#c9a227" stroke="#5a4632" stroke-width=".6"/><rect x="-2" y="-3.5" width="4" height="6" fill="#fff2b0"/></g>'
    + '<g fill="#f2c94c" stroke="#7a5a10" stroke-width=".4"><circle cx="24" cy="36" r="2.4"/><circle cx="34" cy="64" r="2"/><circle cx="130" cy="40" r="2.6"/><circle cx="140" cy="92" r="2"/></g><g fill="#7fe0ff" stroke="#1f5266" stroke-width=".5"><path d="M118 66l4 -8 4 8 -4 4z"/><path d="M30 92l3 -6 3 6 -3 3z"/></g>'
    + '<path d="M40 104L52 70" stroke="#8a5a2b" stroke-width="2.4"/><path d="M42 72Q52 62 64 70" fill="none" stroke="#b8bcc8" stroke-width="3"/>',
  double_ledger: () => techBg + glow(70, 60, 56, 'laWarm')
    + '<rect y="88" width="160" height="22" fill="#5a3a20"/><path d="M0 88h160" stroke="#3b2414" stroke-width="2"/>'
    + '<path d="M26 40Q52 33 78 42V92Q52 84 26 90Z" fill="#f3e7c4" stroke="#8c6d1a" stroke-width=".8"/><path d="M130 40Q104 33 78 42V92Q104 84 130 90Z" fill="#efe0b8" stroke="#8c6d1a" stroke-width=".8"/>'
    + [0, 1, 2, 3, 4, 5].map(i => `<path d="M32 ${50 + i * 6}h40M84 ${50 + i * 6}h40" stroke="#b49a63" stroke-width=".8"/>`).join('') + '<path d="M58 44V86M110 44V86" stroke="#c0392b" stroke-width=".6"/>'
    + '<g fill="url(#laGold)" stroke="#7a5a10" stroke-width=".6">' + [0, 1, 2, 3, 4].map(i => `<ellipse cx="140" cy="${90 - i * 4}" rx="10" ry="3.4"/>`).join('') + '</g>'
    + '<path d="M96 20Q118 34 108 66L104 66Q110 36 96 20Z" fill="#f3f0e8" stroke="#8a8478" stroke-width=".6"/><path d="M104 66l2 8" stroke="#2b1f1a" stroke-width="1.2"/>',
  wandering_scholars: () => techBg + glow(120, 30, 30, 'laCool')
    + '<path d="M0 104Q80 92 160 100V110H0Z" fill="#2a2660"/><path d="M60 110Q80 96 120 92" fill="none" stroke="#5a5490" stroke-width="5"/>'
    + '<g fill="#f3e7c4" opacity=".9"><rect x="112" y="22" width="9" height="6" transform="rotate(-18 116 25)"/><rect x="128" y="40" width="7" height="5" transform="rotate(14 131 42)"/></g>'
    + person(72, 104, { s: 1.45, hat: 'hood', hoodColor: '#3a4a7a', coat: '#3a4a7a', trim: '#c9a227', item: 'staff', hair: '#cfc8c0', beard: '#cfc8c0', mood: 'wonder', look: 1 }),
  heralds: () => techBg + glow(80, 50, 50, 'laWarm')
    + '<path d="M104 14V104" stroke="#6b4a2a" stroke-width="2.4"/><path d="M104 16h40l-8 14 8 14h-40z" fill="#8a1f1f" stroke="#4a0f0f" stroke-width=".8"/><path d="M114 22l6 8 6 -8" fill="none" stroke="#ffe08a" stroke-width="1.6"/>'
    + person(70, 106, { s: 1.45, arm: 'mouth', item: 'trumpet', hat: 'beret', hatColor: '#8a1f1f', coat: '#8a1f1f', trim: '#ffe08a', mouth: 'calm', mood: 'calm', hair: '#3b2a20' }),
  cartography: () => techBg
    + '<g transform="rotate(-6 80 56)"><rect x="22" y="16" width="116" height="80" rx="3" fill="#efe3c4" stroke="#8c6d1a" stroke-width="1"/><path d="M30 70Q48 50 66 62T102 46T132 54" fill="none" stroke="#6f9fbf" stroke-width="2"/><path d="M32 28Q60 40 54 60Q44 78 66 88" fill="none" stroke="#8c6d3a" stroke-width="1.2"/>'
    + '<path d="M40 82Q70 60 96 66T124 30" fill="none" stroke="#c0392b" stroke-width="1.4" stroke-dasharray="3 3"/><path d="M120 26l8 8M128 26l-8 8" stroke="#c0392b" stroke-width="2"/>'
    + '<g transform="translate(46 34)"><circle r="9" fill="none" stroke="#3b2a0e" stroke-width=".8"/><path d="M0 -9l2.4 9-2.4 9-2.4 -9z" fill="#3b2a0e"/><path d="M0 -9l2.4 9h-4.8z" fill="#c0392b"/></g></g>'
    + '<path d="M118 82Q138 92 148 106L144 108Q134 94 116 86Z" fill="#f3f0e8" stroke="#8a8478" stroke-width=".6"/>',
  masonry: () => techBg + glow(80, 70, 60, 'laWarm')
    + Array.from({ length: 4 }, (_, r) => Array.from({ length: 6 }, (_, c) => `<rect x="${(r % 2 ? -12 : 0) + c * 28 + 4}" y="${106 - (r + 1) * 14}" width="26" height="12" rx="1.5" fill="${['#b8ad94', '#cfc2a2', '#a89a7c'][(r + c) % 3]}" stroke="#5a4632" stroke-width=".8"/>`).join('')).join('')
    + '<g transform="translate(78 16)"><path d="M0 -16V6" stroke="#8a6a3a" stroke-width="1.2"/><rect x="-13" y="6" width="26" height="12" rx="1.5" fill="#cfc2a2" stroke="#5a4632" stroke-width=".8"/><path d="M-20 10h-6M20 10h6" stroke="#f3e7b5" stroke-width="1" opacity=".7"/></g>'
    + '<g transform="translate(128 44) rotate(25)"><path d="M0 0L18 8L4 16Z" fill="url(#laSteel)" stroke="#4a4f66" stroke-width=".6"/><path d="M4 4L-10 -6" stroke="#6b4a2a" stroke-width="3"/></g>',
  printing_press: () => techBg + glow(80, 60, 56, 'laCool')
    + '<g fill="#7a4e2d" stroke="#3b2414" stroke-width=".8"><rect x="40" y="14" width="10" height="84"/><rect x="104" y="14" width="10" height="84"/><rect x="34" y="10" width="86" height="10"/><rect x="34" y="70" width="86" height="8"/></g>'
    + '<path d="M77 20v22" stroke="url(#laSteel)" stroke-width="6"/>' + [0, 1, 2, 3].map(i => `<path d="M73 ${23 + i * 5}l8 3" stroke="#4a4f66" stroke-width="1"/>`).join('')
    + '<path d="M60 18h34" stroke="#4a4f66" stroke-width="2.6" stroke-linecap="round"/><rect x="56" y="42" width="42" height="8" fill="#5a5466" stroke="#2e2a38" stroke-width=".8"/><rect x="54" y="62" width="46" height="8" fill="#f3e7c4" stroke="#8c6d1a" stroke-width=".6"/>'
    + '<g transform="translate(126 96)"><rect x="-14" y="-22" width="28" height="22" fill="#f3e7c4" stroke="#8c6d1a" stroke-width=".6"/>' + [0, 1, 2, 3].map(i => `<path d="M-10 ${-17 + i * 4.5}h20" stroke="#3b2a0e" stroke-width=".8"/>`).join('') + '</g>'
    + '<rect x="12" y="92" width="30" height="7" rx="3.5" fill="#2b1f3a"/><path d="M14 92l-4 -10" stroke="#6b4a2a" stroke-width="1.6"/>',
  trade_routes: () => techBg
    + '<path d="M0 70Q40 64 70 76T110 110H0Z" fill="#2f5d78"/>' + [[16, 86], [40, 96], [24, 104]].map(([x, y]) => `<path d="M${x - 6} ${y}q3 -3 6 0t6 0" fill="none" stroke="#bfe3ee" stroke-width="1"/>`).join('')
    + '<path d="M70 76Q100 62 160 58V110H110Q90 90 70 76Z" fill="#6b5a3a"/><path d="M92 110Q110 84 160 74" fill="none" stroke="#c9b48a" stroke-width="6"/>'
    + '<g transform="translate(36 78)"><path d="M-16 0h32l-6 8h-20z" fill="#7a5230" stroke="#3b2414" stroke-width=".8"/><path d="M0 0v-30" stroke="#3b2414" stroke-width="1.2"/><path d="M1 -28l14 22h-14z" fill="#efe6d0" stroke="#8a7a5a" stroke-width=".6"/><path d="M-1 -26l-11 18h11z" fill="#e0d4b8" stroke="#8a7a5a" stroke-width=".6"/><path d="M0 -30l8 3-8 3z" fill="#c0392b"/></g>'
    + '<g transform="translate(130 76)"><rect x="-12" y="-9" width="24" height="9" rx="1" fill="#7a4e2d"/><path d="M-12 -9Q0 -22 12 -9Z" fill="#e9d9ad"/><circle cx="-7" cy="1" r="3.4" fill="#4a2e18"/><circle cx="7" cy="1" r="3.4" fill="#4a2e18"/></g>'
    + '<path d="M44 64Q80 30 124 62" fill="none" stroke="#ffd27a" stroke-width="1.6" stroke-dasharray="4 3"/>' + glow(84, 42, 12, 'laWarm') + '<circle cx="84" cy="42" r="4" fill="url(#laGold)" stroke="#7a5a10" stroke-width=".6"/>',
  architecture: () => '<rect width="160" height="110" fill="#1f4f8a"/>'
    + Array.from({ length: 16 }, (_, i) => `<path d="M${i * 10} 0V110" stroke="#3f74b8" stroke-width=".5"/>`).join('') + Array.from({ length: 11 }, (_, i) => `<path d="M0 ${i * 10}H160" stroke="#3f74b8" stroke-width=".5"/>`).join('')
    + '<g fill="none" stroke="#e6f1ff" stroke-width="1.4"><path d="M36 92H124M42 92V56M60 92V56M100 92V56M118 92V56M36 56H124M40 56L80 34L120 56"/><path d="M66 92V70a14 14 0 0 1 28 0V92"/><circle cx="80" cy="45" r="4"/></g>'
    + '<g fill="none" stroke="#e6f1ff" stroke-width=".7" stroke-dasharray="2 2"><path d="M30 100H130M30 97v6M130 97v6"/></g><text x="80" y="108" text-anchor="middle" font-size="6" fill="#e6f1ff">16 ศอก</text>'
    + '<g transform="translate(132 20)"><circle r="3" fill="url(#laSteel)"/><path d="M0 0L-10 30M0 0L8 30" stroke="url(#laSteel)" stroke-width="2"/></g>',
  diplomatic_seal: () => techBg + glow(80, 56, 56, 'laWarm')
    + '<path d="M30 18h100v74H30z" fill="#f3e7c4" stroke="#8c6d1a" stroke-width=".8"/><rect x="24" y="12" width="112" height="9" rx="4.5" fill="#e2cf9a" stroke="#8c6d1a" stroke-width=".8"/><rect x="24" y="88" width="112" height="9" rx="4.5" fill="#e2cf9a" stroke="#8c6d1a" stroke-width=".8"/>'
    + [0, 1, 2, 3, 4, 5].map(i => `<path d="M40 ${30 + i * 8}h${i === 5 ? 40 : 80}" stroke="#8c7a52" stroke-width="1"/>`).join('')
    + '<path d="M104 78l-6 22 8 -6 4 8 2 -22z" fill="#8a1f1f"/><path d="M116 78l6 22 -8 -6 -4 8 -2 -22z" fill="#a82e22"/>'
    + '<circle cx="110" cy="74" r="12" fill="#b3261c" stroke="#5a0f0a" stroke-width="1"/><circle cx="110" cy="74" r="8" fill="none" stroke="#e57a6a" stroke-width=".8"/><path d="M110 67l1.8 4.2 4.6.4-3.5 3 1 4.5-3.9-2.4-3.9 2.4 1-4.5-3.5-3 4.6-.4z" fill="#e57a6a"/>',
};

// ---------- ภาพผู้นำเผ่า (viewBox 160×200) ----------
const TRIBE_BG = {
  sylvan: () => '<rect width="160" height="200" fill="#123222"/>' + glow(80, 70, 90, 'laCool')
    + [[18, 160, 1.6], [138, 150, 1.8], [44, 120, 1.1], [118, 112, 1.2]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -40L16 0H-16Z" fill="#1d4a2c"/><path d="M0 -40L16 0H0Z" fill="#163a22"/></g>`).join('')
    + [[30, 60], [126, 70], [56, 96], [112, 40], [20, 100]].map(([x, y]) => glow(x, y, 6, 'laWarm') + `<circle cx="${x}" cy="${y}" r="1.2" fill="#ffe8a0"/>`).join(''),
  dwarven: () => '<rect width="160" height="200" fill="#1e1712"/>' + '<path d="M0 120L40 60L70 100L104 50L160 112V200H0Z" fill="#3a2e26"/>' + glow(130, 170, 70, 'laWarm')
    + '<g transform="translate(130 178)"><path d="M-20 0h40l-6 -10h-28z" fill="#2b2a3a"/><rect x="-24" y="-16" width="48" height="7" rx="2" fill="#4a4f66"/></g>'
    + [[110, 130], [122, 118], [138, 126], [146, 108]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#ffb35c"/>`).join(''),
  human: () => '<rect width="160" height="200" fill="#1f2e5a"/>' + glow(80, 150, 110, 'laWarm')
    + '<g fill="#14203f"><rect x="6" y="96" width="26" height="104"/><path d="M4 96l15 -18 15 18z"/><rect x="128" y="86" width="28" height="114"/><path d="M126 86l16 -20 16 20z"/><rect x="0" y="140" width="160" height="60"/></g>'
    + '<path d="M19 78V60" stroke="#c9a227"/><path d="M19 60l10 3-10 3z" fill="#2f6fb3"/><path d="M142 66V48" stroke="#c9a227"/><path d="M142 48l10 3-10 3z" fill="#2f6fb3"/>',
  nocturne: () => '<rect width="160" height="200" fill="#170f33"/>' + glow(110, 52, 70, 'laMoonGlow') + '<circle cx="110" cy="52" r="26" fill="#efe6ff"/><circle cx="100" cy="48" r="5" fill="#d8ccf5"/><circle cx="118" cy="62" r="3.5" fill="#d8ccf5"/>'
    + '<g fill="#a08ae0" opacity=".25"><ellipse cx="40" cy="170" rx="70" ry="12"/><ellipse cx="130" cy="184" rx="60" ry="10"/></g>'
    + [[30, 40], [48, 30], [140, 100]].map(([x, y]) => `<path d="M${x - 5} ${y}q2.5 -3 5 0q2.5 -3 5 0" fill="none" stroke="#0a0618" stroke-width="1.4"/>`).join(''),
  draconian: () => '<rect width="160" height="200" fill="#2a0a0a"/>' + glow(80, 120, 110, 'laWarm')
    + '<path d="M0 150L50 70L66 76L80 56L94 76L110 70L160 150V200H0Z" fill="#3a1410"/><path d="M76 58q4 -6 8 0l-2 20h-4z" fill="#ff7a3c"/><path d="M80 60q-4 30 -14 52M80 60q6 26 16 50" fill="none" stroke="#ff7a3c" stroke-width="2"/>'
    + [[30, 60], [120, 40], [60, 30], [140, 90], [20, 110]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#ffb35c"/>`).join(''),
  aquarian: () => '<rect width="160" height="200" fill="#0b2a3a"/>' + glow(40, 40, 50, 'laMoonGlow') + '<circle cx="40" cy="40" r="13" fill="#e6f6ff"/>'
    + '<rect y="130" width="160" height="70" fill="#14506a"/>' + [140, 154, 168, 182].map((y, i) => `<path d="M0 ${y}q10 -5 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0" fill="none" stroke="#7fd0e6" stroke-width="1.2" opacity="${0.7 - i * 0.12}"/>`).join('')
    + '<path d="M30 130L50 200" stroke="#e6f6ff" stroke-width="10" opacity=".12"/>',
  celestian: () => '<rect width="160" height="200" fill="#2a2050"/>' + glow(80, 10, 140, 'laWarm')
    + [-50, -25, 0, 25, 50].map(a => `<path d="M80 -10L${f1(80 + Math.sin(a * Math.PI / 180) * 260)} ${f1(-10 + Math.cos(a * Math.PI / 180) * 260)}" stroke="#ffe08a" stroke-width="6" opacity=".08"/>`).join('')
    + '<g fill="#f3e7f5" opacity=".85"><ellipse cx="30" cy="170" rx="40" ry="12"/><ellipse cx="60" cy="178" rx="34" ry="10"/><ellipse cx="128" cy="176" rx="44" ry="12"/></g>'
    + [[24, 40], [136, 30], [120, 70], [40, 90]].map(([x, y]) => `<path d="M${x} ${y - 4}l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#ffe08a"/>`).join(''),
};

const LEADER = {
  sylvan: { hat: 'hood', hoodColor: '#2f5224', coat: '#2f5224', trim: '#8fc46f', cloak: '#1d3a1a', item: 'staff', hair: '#5a3a20', mood: 'calm', mouth: 'smile', look: 1 },
  dwarven: { s: 2.3, hat: 'helm', coat: '#7a4a2a', trim: '#c9a227', item: 'hammer', beard: '#a0522d', hair: '#a0522d', mood: 'angry', mouth: 'calm', skin: '#e0a882' },
  human: { hat: 'crown', coat: '#2f6fb3', trim: '#ffe08a', cloak: '#8a1f1f', item: 'scroll', arm: 'hold', hair: '#3b2a20', mood: 'calm', mouth: 'smile', look: 1 },
  nocturne: { hat: 'hood', hoodColor: '#3a2a6a', coat: '#2a1f4a', trim: '#9b8ae0', cloak: '#1a1238', mask: true, item: 'lantern', mood: 'sly', mouth: 'smirk' },
  draconian: { hat: 'horned', coat: '#7a1f1f', trim: '#c9a227', cloak: '#3a0a0a', item: 'spear', scar: true, mood: 'angry', mouth: 'frown', skin: '#c98a66', shade: '#a06a4a' },
  aquarian: { hat: 'hood', hoodColor: '#0f5a5a', coat: '#1a6f6f', trim: '#bff6ff', cloak: '#0b3a46', item: 'trident', mood: 'calm', mouth: 'smile', hair: '#1a1014', look: -1 },
  celestian: { hat: 'halo', coat: '#efe3c4', trim: '#c9a227', cloak: '#c9a227', item: 'staffstar', hair: '#f3e7b5', mood: 'wonder', mouth: 'calm', legs: '#c9b48a' },
};

const TRIBE_LINE = {
  sylvan: 'เผ่าแห่งป่าและชีวิต เด่นด้านอาหารและไม้',
  dwarven: 'เผ่าแห่งการสร้าง เด่นด้านวัสดุและการพัฒนาอาคาร',
  human: 'เผ่าแห่งการเปลี่ยนแปลง ยืดหยุ่นที่สุด',
  nocturne: 'เผ่าแห่งความทรงจำ เด่นด้านข่าวกรองและการสำรวจ',
  draconian: 'เผ่าแห่งพลัง เด่นด้านกองทัพและการป้องกัน',
  aquarian: 'เผ่าแห่งกระแส เด่นด้านการค้าและการเดินเรือ',
  celestian: 'เผ่าแห่งการยกระดับ เด่นด้านวิจัยและภารกิจโลก',
};

// ---------- ภาพการ์ดปฏิบัติการ (viewBox 160×110) ----------
const ground = (c = '#1e1a48') => `<path d="M0 84Q80 76 160 84V110H0Z" fill="${c}"/>`;
const actBg = (light = '') => `<rect width="160" height="110" fill="url(#laSky)"/><path d="M0 70L30 54L64 68L100 50L134 66L160 56V110H0Z" fill="url(#laHill1)"/>${light}${ground()}`;
const sack = (x, y, c = '#c9a86a') => `<path d="M${x - 6} ${y}q-2 -10 3 -13l-1 -3h8l-1 3q5 3 3 13z" fill="${c}" stroke="#5a4632" stroke-width=".6"/><path d="M${x - 3} ${y - 13}h6" stroke="#5a4632" stroke-width=".8"/>`;
const log = (x, y) => `<rect x="${x}" y="${y - 5}" width="30" height="7" rx="3.5" fill="#8a5a2b" stroke="#4a2e18" stroke-width=".6"/><ellipse cx="${x + 30}" cy="${y - 1.5}" rx="2.4" ry="3.5" fill="#d9a86a" stroke="#4a2e18" stroke-width=".5"/>`;
const coin = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#laGold)" stroke="#7a5a10" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="${r * .55}" fill="none" stroke="#7a5a10" stroke-width=".4"/>`;
const lanterns = (y, colors) => `<path d="M0 ${y}Q80 ${y + 14} 160 ${y}" stroke="#5a4632" stroke-width=".7" fill="none"/>` + colors.map((c, i) => {
  const x = 14 + i * (132 / (colors.length - 1));
  const yy = y + 2 + Math.sin((i / (colors.length - 1)) * Math.PI) * 10;
  return `${glow(x.toFixed(1), (yy + 5).toFixed(1), 8, 'laWarm')}<ellipse cx="${x.toFixed(1)}" cy="${(yy + 5).toFixed(1)}" rx="3.4" ry="4.4" fill="${c}"/>`;
}).join('');

const ACTION_ART = {
  supply_wagon: () => actBg(glow(70, 70, 40, 'laWarm')) + `<g transform="translate(40 92)"><rect x="0" y="-22" width="64" height="18" rx="2" fill="#7a4e2d"/><path d="M0 -15h64" stroke="#5a3a20" stroke-width="1"/>${sack(14, -22)}${sack(28, -22, '#b8945a')}${sack(42, -22)}<path d="M50 -36l6 -6 6 6v14h-12z" fill="#c0392b" stroke="#5a1f1f" stroke-width=".5"/>
<circle cx="12" cy="-3" r="7" fill="#4a2e18"/><circle cx="12" cy="-3" r="2.4" fill="#a16b3a"/><circle cx="52" cy="-3" r="7" fill="#4a2e18"/><circle cx="52" cy="-3" r="2.4" fill="#a16b3a"/></g>`
    + person(124, 98, { s: 1.35, flip: true, hat: 'brim', arm: 'down', mood: 'calm', mouth: 'smile', coat: '#6b5132', trim: '#c9a227', beard: '#5a3a20', look: -1 }),
  timber_rush: () => actBg() + `<g fill="#1d3a2a">${[6, 22, 128, 144].map((x, i) => `<path d="M${x} 86L${x + 8} ${50 - i * 2}L${x + 16} 86Z"/>`).join('')}</g>` + log(36, 98) + log(44, 91) + log(40, 84)
    + `<path d="M86 96V72" stroke="#4a2e18" stroke-width="5"/><ellipse cx="86" cy="72" rx="3" ry="1.4" fill="#d9a86a"/>`
    + person(108, 100, { s: 1.4, item: 'axe', arm: 'up', mood: 'angry', mouth: 'open', coat: '#7a2f3a', trim: '#e9d9ad', beard: '#7a4a2a', hair: '#7a4a2a', look: -1, flip: true }),
  quarry_crew: () => actBg(glow(70, 80, 34, 'laWarm')) + `<path d="M0 88L30 46L70 52L92 88Z" fill="#6b6478" stroke="#2e2a38" stroke-width="1"/><path d="M30 46L44 70L70 52" fill="none" stroke="#2e2a38" stroke-width=".8"/>`
    + `<g fill="#9a94a8" stroke="#3b3548" stroke-width=".7"><rect x="60" y="90" width="16" height="10"/><rect x="78" y="92" width="14" height="8"/><rect x="68" y="81" width="14" height="9"/></g>`
    + person(116, 100, { s: 1.4, flip: true, hat: 'cap', item: 'pick', arm: 'hold', mood: 'calm', mouth: 'calm', coat: '#5a4a32', trim: '#8a6a2a', beard: '#3b2a20', look: -1 }),
  tax_collector: () => actBg(glow(100, 70, 40, 'laWarm')) + `<rect x="74" y="80" width="56" height="20" fill="#5a3a20" stroke="#2e1e10" stroke-width=".8"/><path d="M74 86h56" stroke="#c9a227" stroke-width="1"/>`
    + `<rect x="80" y="70" width="18" height="12" fill="#7a4e2d" stroke="#2e1e10" stroke-width=".6"/>${coin(86, 70, 3.4)}${coin(93, 69, 3.4)}${coin(110, 77, 4)}${coin(118, 76, 4)}${coin(114, 71, 4)}`
    + person(54, 100, { s: 1.45, hat: 'beret', hatColor: '#7a2f3a', item: 'scroll', arm: 'hold', mood: 'sly', mouth: 'smirk', coat: '#7a2f3a', trim: '#c9a227', look: 1 }),
  midnight_study: () => `<rect width="160" height="110" fill="#0b0a26"/>${glow(98, 62, 46, 'laWarm')}<rect x="20" y="10" width="34" height="40" fill="#1a1a46" stroke="#3b3560" stroke-width="2"/><path d="M37 10v40M20 30h34" stroke="#3b3560" stroke-width="1.4"/><circle cx="30" cy="22" r="4" fill="#f3e7b5"/>`
    + `<rect x="58" y="80" width="90" height="6" fill="#5a3a20"/><path d="M64 86v24M142 86v24" stroke="#3b2414" stroke-width="3"/><rect x="74" y="72" width="22" height="8" fill="#7a2f3a"/><path d="M98 76l16 -2v6l-16 2z" fill="#efe3c4" stroke="#8c6d1a" stroke-width=".4"/>`
    + `<rect x="120" y="66" width="4" height="14" fill="#efe3c4"/><path d="M122 66q-3 -5 0 -9q3 4 0 9z" fill="#ffd27a"/>`
    + person(92, 108, { s: 1.35, hat: 'hood', hoodColor: '#2f3f6b', item: 'book', arm: 'hold', mood: 'wonder', mouth: 'calm', coat: '#2f3f6b', trim: '#c9a227', hair: '#cfc8c0', look: 1 }),
  rumor_mill: () => `<rect width="160" height="110" fill="#100e2a"/>${glow(80, 56, 40, 'laViolet')}<path d="M0 100H160V110H0Z" fill="#1a1640"/><rect x="0" y="20" width="20" height="80" fill="#1f1b48"/><rect x="140" y="30" width="20" height="70" fill="#1f1b48"/>`
    + `<g fill="#e0b8ff" opacity=".75"><path d="M70 40q10 -10 20 0q-4 6 -10 4z"/><circle cx="96" cy="34" r="2"/><circle cx="102" cy="28" r="1.4"/></g>`
    + person(62, 104, { s: 1.5, hat: 'hood', hoodColor: '#5a2d44', arm: 'mouth', mood: 'sly', mouth: 'smirk', coat: '#5a2d44', trim: '#c9a227', look: 1 })
    + person(100, 104, { s: 1.45, flip: true, hat: 'brim', mood: 'wonder', mouth: 'open', coat: '#2f3f6b', trim: '#e9d9ad', look: -1 }),
  festival: () => actBg(glow(80, 80, 50, 'laWarm')) + lanterns(14, ['#c0392b', '#e3b53a', '#2f6fb3', '#e3b53a', '#c0392b', '#4a7d3a']) + fire(80, 98)
    + person(46, 100, { s: 1.35, item: 'lute', arm: 'hold', mood: 'calm', mouth: 'open', coat: '#1a6f6f', trim: '#e9d9ad', hat: 'beret', look: 1 })
    + person(116, 100, { s: 1.35, flip: true, arm: 'up', mood: 'wonder', mouth: 'smile', coat: '#c0392b', trim: '#ffe08a', hair: '#2b1f1a' }),
  extra_hands: () => actBg() + `<path d="M20 98L60 60L100 98" fill="none" stroke="#7a4e2d" stroke-width="3"/><path d="M34 84h52M46 72h28" stroke="#7a4e2d" stroke-width="2"/>`
    + person(36, 102, { s: 1.15, item: 'hammer', arm: 'hold', mood: 'calm', mouth: 'smile', coat: '#7a4e2d', trim: '#c9a227', look: 1 })
    + person(80, 102, { s: 1.25, item: 'bundle', arm: 'down', mood: 'calm', mouth: 'open', coat: '#4a7d3a', trim: '#e9d9ad', hair: '#7a4a2a' })
    + person(122, 102, { s: 1.15, flip: true, item: 'pick', arm: 'hold', mood: 'calm', mouth: 'smile', coat: '#2f6fb3', trim: '#e9d9ad', hat: 'cap' }),
  master_builder: () => actBg(glow(100, 60, 40, 'laCool')) + `<g stroke="#8a5a2b" stroke-width="2"><path d="M80 98V36M128 98V36M80 46h48M80 70h48M80 46L128 70M128 46L80 70"/></g><rect x="86" y="74" width="36" height="24" fill="#9a94a8" stroke="#3b3548" stroke-width=".8"/><path d="M86 82h36M86 90h36M98 74v8M110 82v8M98 90v8" stroke="#3b3548" stroke-width=".6"/>`
    + `<rect x="18" y="64" width="34" height="22" fill="#e9e0c8" stroke="#8c6d1a" stroke-width=".6" transform="rotate(-6 35 75)"/><path d="M24 80h20M24 74l8 -6 8 6v6" fill="none" stroke="#2f6fb3" stroke-width=".8" transform="rotate(-6 35 75)"/>`
    + person(60, 104, { s: 1.45, hat: 'helm', item: 'hammer', arm: 'hold', mood: 'calm', mouth: 'smile', coat: '#b5651d', trim: '#ffe08a', beard: '#5a3a20', look: 1 }),
  scout_report: () => `<rect width="160" height="110" fill="url(#laSky)"/><path d="M0 92L40 66L80 80L120 52L160 72V110H0Z" fill="url(#laHill2)"/><path d="M60 110L94 62L130 110Z" fill="#2e2a62"/>`
    + `<g fill="#f3e7b5" opacity=".7"><circle cx="20" cy="40" r="1.6"/><circle cx="34" cy="46" r="1.2"/><circle cx="26" cy="52" r="1.6"/></g><path d="M14 62h20" stroke="#c0392b" stroke-width="1" stroke-dasharray="2 2"/>`
    + person(98, 86, { s: 1.2, flip: true, hat: 'hood', hoodColor: '#3f5a3a', item: 'spyglass', arm: 'hold', mood: 'sly', mouth: 'calm', coat: '#3f5a3a', trim: '#b8a36a', cloak: '#2b3a2a', look: -1 }),
  trade_fair: () => actBg(glow(80, 70, 50, 'laWarm')) + [[18, '#c0392b'], [62, '#2f6fb3'], [106, '#4a7d3a']].map(([x, c]) => `<rect x="${x}" y="72" width="36" height="26" fill="#5a3a20"/><path d="M${x - 3} 72l4 -12h34l4 12z" fill="${c}"/><path d="M${x + 6} 60v12M${x + 18} 60v12M${x + 30} 60v12" stroke="#efe3c4" stroke-width="1"/>`).join('')
    + `${coin(30, 70, 3)}${sack(74, 72)}<rect x="116" y="64" width="8" height="8" fill="#c9a227"/>`
    + `<g transform="translate(80 46)"><path d="M0 -14V8M-16 -10h32" stroke="#c9a227" stroke-width="1.6"/><path d="M-16 -10l-5 10h10zM16 -10l-5 10h10z" fill="#e3b53a" stroke="#7a5a10" stroke-width=".4"/></g>`
    + person(80, 106, { s: 1.15, hat: 'brim', mood: 'sly', mouth: 'smile', coat: '#1a6f6f', trim: '#c9a227', arm: 'up', look: 0 }),
  war_drums: () => `<rect width="160" height="110" fill="#1a0a12"/>${glow(80, 70, 70, 'laWarm')}<path d="M0 70L40 56L80 66L120 50L160 62V110H0Z" fill="#2a1220"/>` + ground('#1a0e14')
    + `<g transform="translate(96 98)"><ellipse cx="0" cy="-30" rx="22" ry="7" fill="#efe3c4" stroke="#5a3a20" stroke-width="1"/><path d="M-22 -30V-4Q0 4 22 -4V-30" fill="#7a2f3a" stroke="#3b1a1a" stroke-width="1"/><path d="M-22 -26L-12 -6M-12 -28L0 -4M0 -28L12 -4M12 -28L22 -6" stroke="#c9a227" stroke-width="1"/></g>`
    + person(52, 102, { s: 1.5, hat: 'horned', item: 'mallet', arm: 'up', mood: 'angry', mouth: 'open', coat: '#5a1f1f', trim: '#c9a227', beard: '#7a2a1a', look: 1 }),
  eloquent_envoy: () => actBg(glow(80, 64, 40, 'laCool')) + `<path d="M30 30V96M130 30V96" stroke="#6b4a2a" stroke-width="2"/><path d="M30 32h22v26l-11 -6 -11 6z" fill="#2f6fb3"/><path d="M130 32h-22v26l11 -6 11 6z" fill="#c9a227"/>`
    + person(66, 102, { s: 1.45, hat: 'beret', hatColor: '#5b3fa0', item: 'trumpet', arm: 'mouth', mood: 'calm', mouth: 'calm', coat: '#5b3fa0', trim: '#ffe08a', look: 1 })
    + person(110, 102, { s: 1.35, flip: true, item: 'scroll', arm: 'hold', mood: 'wonder', mouth: 'smile', coat: '#4a4f6b', trim: '#c9a227', hat: 'crown', look: -1 }),
  eureka: () => techBg + `<g fill="none" stroke="#ffe08a" stroke-width="1.2" opacity=".8">${Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return `<path d="M${(80 + Math.cos(a) * 16).toFixed(1)} ${(30 + Math.sin(a) * 16).toFixed(1)}L${(80 + Math.cos(a) * 24).toFixed(1)} ${(30 + Math.sin(a) * 24).toFixed(1)}"/>`;
  }).join('')}</g>${glow(80, 30, 30, 'laWarm')}<circle cx="80" cy="30" r="9" fill="#fff2b0"/><path d="M76 38h8v5h-8z" fill="#c9a227"/>`
    + `<g fill="none" stroke="#7fb3ff" stroke-width=".6" opacity=".6"><path d="M14 60h30v20H14zM120 54l20 10-20 10z"/><circle cx="30" cy="30" r="8"/></g>` + ground('#141a3c')
    + person(80, 104, { s: 1.45, arm: 'up', mood: 'wonder', mouth: 'open', coat: '#2f3f6b', trim: '#c9a227', hair: '#cfc8c0', beard: '#cfc8c0', look: 0 }),
  smugglers: () => `<rect width="160" height="110" fill="#06061a"/>${glow(124, 22, 26, 'laMoonGlow')}<circle cx="124" cy="22" r="8" fill="#f3e7b5"/>`
    + `<path d="M0 74Q40 68 80 74T160 74V110H0Z" fill="#0f2a44"/><path d="M0 84Q40 78 80 84T160 84" stroke="#3f6a8a" stroke-width=".8" fill="none"/>`
    + `<g transform="translate(110 82)"><path d="M-26 0H26L18 10H-18Z" fill="#3b2414" stroke="#1e1208" stroke-width=".8"/><rect x="-14" y="-8" width="10" height="8" fill="#7a4e2d" stroke="#2e1e10" stroke-width=".5"/><rect x="0" y="-10" width="12" height="10" fill="#5a3a20" stroke="#2e1e10" stroke-width=".5"/></g>`
    + `<path d="M0 96Q30 90 70 98V110H0Z" fill="#2a2440"/>`
    + person(36, 104, { s: 1.4, hat: 'hood', hoodColor: '#1a1838', shadowFace: true, item: 'torch', arm: 'hold', mood: 'sly', mouth: 'smirk', coat: '#1a1838', trim: '#5a4632', look: 1 }),
};

export function actionArt(id) {
  const draw = ACTION_ART[id];
  return draw ? `<svg viewBox="0 0 160 110" aria-hidden="true">${DEFS}${draw()}<rect width="160" height="110" fill="url(#laVig)"/></svg>` : '';
}

export function techArt(id) {
  const draw = TECH_ART[id];
  return draw ? `<svg viewBox="0 0 160 110" aria-hidden="true">${DEFS}${draw()}<rect width="160" height="110" fill="url(#laVig)"/></svg>` : '';
}

export function tribeArt(id) {
  const bg = TRIBE_BG[id];
  if (!bg) return '';
  const o = LEADER[id];
  return `<svg viewBox="0 0 160 200" aria-hidden="true">${DEFS}${bg()}${person(80, 196, { s: 2.5, ...o })}<rect width="160" height="200" fill="url(#laVig)"/></svg>`;
}

// ---------- กรอบการ์ด ----------
const KIND = {
  world: { label: 'การ์ดโลก', color: '#c9a227' },
  tech: { label: 'การ์ดเทค', color: '#7fb3ff' },
  tribe: { label: 'เผ่า', color: '#f3e7b5' },
  action: { label: 'การ์ดปฏิบัติการ', color: '#ff9a5c' },
  story: { label: 'เนื้อเรื่อง', color: '#c9a8ff' },
};

function frame({ kind, color, art, name, th, text, badge, extra = '', attrs = '' }) {
  const k = KIND[kind];
  return `<article class="la-tc la-tc-${kind}${extra}" style="--c:${color || k.color}"${attrs}>
<header class="la-tc-head"><span class="la-tc-kind">${k.label}</span>${badge || ''}</header>
<div class="la-tc-art">${art}</div>
<div class="la-tc-plate"><b>${name}</b>${th ? `<span>${th}</span>` : ''}</div>
<div class="la-tc-text">${text}</div>
</article>`;
}

const amount = obj => Object.entries(obj || {}).map(([r, n]) => `${RESOURCE_LABELS[r]} ${n}`).join(' ');

function choiceText(c) {
  const parts = [];
  if (c.cost && Object.keys(c.cost).length) parts.push(`จ่าย ${amount(c.cost)}`);
  if (c.gain) parts.push(`ได้ ${amount(c.gain)}`);
  if (c.loss) parts.push(`เสีย ${amount(c.loss)}`);
  if (c.points) parts.push(Object.entries(c.points).map(([cat, n]) => `คะแนน${SCORE[cat].label} +${n}`).join(' '));
  return parts.join(' → ') || 'ไม่มีผล';
}

export function worldCard(id) {
  const ev = EVENT_BY_ID[id];
  if (!ev) return '';
  const text = `<p class="la-tc-flavor">${ev.text}</p>` + ev.choices.map(c => `<p><b>${c.label}</b> · ${choiceText(c)}</p>`).join('');
  return frame({ kind: 'world', art: eventArt(id), name: ev.name, th: ev.th, text });
}

export function techCard(id, fresh = false) {
  const c = TECH_BY_ID[id];
  if (!c) return '';
  return frame({ kind: 'tech', art: techArt(id), name: c.name, th: c.th, text: `<p>${describePerks(c.effect)}</p><p class="la-tc-flavor">+${SCORE.technology.perTech} คะแนนเทคโนโลยีเมื่อค้นพบ</p>`, extra: fresh ? ' fresh' : '' });
}

// คำอธิบายผลการ์ดปฏิบัติการ สร้างจากตัวเลขจริง
export function describeAction(effect = {}) {
  const parts = [];
  if (effect.gain) parts.push(`ได้ทันที ${Object.entries(effect.gain).map(([r, n]) => `${RESOURCE_LABELS[r]} +${n}`).join(' ')}`);
  if (effect.ap) parts.push(`แอ็กชัน +${effect.ap} ในรอบนี้`);
  if (effect.temp) parts.push(`เฉพาะรอบนี้: ${describePerks(effect.temp)}`);
  return parts.join(' · ');
}

export function actionCard(id, { fresh = false, played = false, button = '' } = {}) {
  const c = ACTION_BY_ID[id];
  if (!c) return '';
  return frame({
    kind: 'action',
    art: actionArt(id),
    name: c.name,
    th: c.th,
    text: `<p>${describeAction(c.effect)}</p><p class="la-tc-flavor">เล่นได้รอบละ 1 ใบ ไม่ใช้แอ็กชัน</p>${button}`,
    extra: (fresh ? ' fresh' : '') + (played ? ' played' : ''),
    attrs: ` data-card="${id}"`,
  });
}

// หลังการ์ดสำหรับการ์ดในมือเผ่าอื่น
export function cardBack(kind = 'action') {
  return `<div class="la-tc-back la-tc-back-${kind}" aria-hidden="true">${emblemRing()}</div>`;
}

function emblemRing() {
  return `<svg viewBox="0 0 40 56"><rect x="1" y="1" width="38" height="54" rx="5" fill="#1d1b3a" stroke="#c9a227" stroke-width="1.6"/><circle cx="20" cy="28" r="9" fill="none" stroke="#c9a227" stroke-width="1.2"/><circle cx="20" cy="28" r="3.4" fill="#7fb3ff"/></svg>`;
}

export function storyCard(round) {
  const c = CHAPTERS[round - 1];
  if (!c) return '';
  return frame({
    kind: 'story',
    art: storyArt(c.scene),
    name: c.title,
    th: `บทที่ ${round} จาก ${CHAPTERS.length}`,
    text: `<p class="la-tc-flavor">${c.text}</p><p><b>ผลต้นรอบ</b> · ${describeStory(c.effect)}</p>`,
  });
}

export function tribeCard(id) {
  const t = TRIBES.find(x => x.id === id);
  if (!t) return '';
  return frame({
    kind: 'tribe',
    color: LOOK[id].color,
    art: tribeArt(id),
    name: `${t.name} · ${t.theme}`,
    th: LOOK[id].th,
    text: `<p class="la-tc-flavor">${TRIBE_LINE[id] || ''}</p><p>${describePerks(t.perks)}</p>`,
    badge: `<span class="la-tc-badge">${emblem(id, 22)}</span>`,
  });
}

export const CARD_CSS = `
.la-tc{--c:#c9a227;position:relative;display:grid;grid-template-rows:auto auto auto 1fr;gap:6px;padding:9px;border-radius:14px;background:linear-gradient(160deg,#241f55,#0f0d26 72%);border:2px solid #c9a227;box-shadow:inset 0 0 0 2px #0f0d26,inset 0 0 0 3.5px rgba(201,162,39,.55),0 10px 24px rgba(0,0,0,.4);color:#f3e7b5;text-align:left}
.la-tc::before,.la-tc::after{content:"";position:absolute;left:calc(50% - 6px);width:12px;height:12px;border:2px solid #c9a227;background:#0f0d26;transform:rotate(45deg)}
.la-tc::before{top:-7px}.la-tc::after{bottom:-7px}
.la-tc-head{display:flex;justify-content:space-between;align-items:center;gap:6px;min-height:22px}
.la-tc-kind{font-size:11px;font-weight:900;letter-spacing:.06em;padding:1px 9px;border-radius:99px;background:var(--c);color:#1a1408}
.la-tc-badge{display:inline-flex}.la-tc-badge svg{display:block}
.la-tc-art{overflow:hidden;border:1.5px solid rgba(201,162,39,.75);border-radius:9px;background:#0f0d26}
.la-tc-art svg{display:block;width:100%;height:auto}
.la-tc-plate{display:grid;justify-items:center;padding:4px 8px;border:1px solid #8c6d1a;border-radius:8px;background:linear-gradient(#f6ebc9,#e2cf9a);color:#3b2a0e;text-align:center;line-height:1.25}
.la-tc-plate b{font-size:15px;font-weight:900}.la-tc-plate span{font-size:12px;color:#6a5426}
.la-tc-text{display:grid;gap:3px;align-content:start;padding:7px 9px;border-radius:8px;background:rgba(243,231,181,.08);font-size:13px;line-height:1.45;color:#ece4c8}
.la-tc-text p{margin:0}.la-tc-text b{color:#ffe08a}.la-tc-flavor{font-style:italic;color:#c9c3a3}
.la-tc.fresh{box-shadow:inset 0 0 0 2px #0f0d26,inset 0 0 0 3.5px rgba(201,162,39,.55),0 0 0 3px #ffc93c,0 0 30px rgba(255,201,60,.55)}
.la-tcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}
.la-tc-tribe .la-tc-art svg{max-height:260px;width:auto;margin:0 auto}
.la-tc.played{opacity:.55;filter:saturate(.6)}
.la-tc-action .la-tc-text .btn{margin-top:4px;width:100%}
.la-tc-back{display:inline-block;width:30px;height:42px}.la-tc-back svg{display:block;width:100%;height:100%}
`;
