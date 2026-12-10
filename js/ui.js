// ชิ้นส่วนหน้าจอที่ใช้ร่วมกันทั้งเว็บ (เพิ่มเกมใหม่ไม่ต้องแก้ไฟล์นี้)
import { sfx } from './sfx.js';

// สีประจำที่นั่ง: ผู้เล่นคนที่ 1 สีแดง คนที่ 2 สีน้ำเงิน ไปเรื่อย ๆ (ห้องหนึ่งมีได้ 10 คน)
export const seatColors = ['#ff5a3c', '#3a86ff', '#ffc93c', '#22b07d', '#9b5de5', '#ff7eb6', '#14b8c4', '#8a8fa8', '#f3eee0', '#a8643b'];

// สร้าง element แบบสั้น ๆ: h('button', { class: 'btn', onclick: fn }, 'ข้อความ')
// ข้อความที่ส่งเป็นลูกจะใส่แบบ text เสมอ (ปลอดภัยกับชื่อที่ผู้เล่นพิมพ์มา)
// ใช้ html: '...' เฉพาะกับ markup ที่เราเขียนเองเท่านั้น
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) {
        if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv;
      }
    } else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function clear(el) { el.replaceChildren(); return el; }

const MEEPLE = 'M12 1.6c2.1 0 3.8 1.7 3.8 3.8 0 1.2-.6 2.3-1.5 3 3.4.5 7.4 1.6 7.4 3.8 0 1.4-2.4 1.9-4.6 1.9l3 6.4c.3.7-.2 1.5-1 1.5h-4.4L12 17.3 9.3 22H4.9c-.8 0-1.3-.8-1-1.5l3-6.4c-2.2 0-4.6-.5-4.6-1.9 0-2.2 4-3.3 7.4-3.8-.9-.7-1.5-1.8-1.5-3 0-2.1 1.7-3.8 3.8-3.8z';

// หมากรูปคน (meeple) ใช้สีประจำที่นั่ง
export function meeple(color, size = 28) {
  return `<svg class="meeple" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${MEEPLE}" fill="${color}" stroke="#0d0e2a" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
}

export const brandMark = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="3" y="3" width="34" height="34" rx="10" fill="#0d0e2a"/><rect x="1" y="1" width="34" height="34" rx="10" fill="#ff5a3c" stroke="#0d0e2a" stroke-width="2"/><g transform="translate(6 5) scale(1)"><path d="${MEEPLE}" fill="#fff" stroke="#0d0e2a" stroke-width="1.4" stroke-linejoin="round"/></g></svg>`;

// ภาพโต๊ะเกมในหน้าแรก แยกเป็นชั้น (.ta-*) ให้หน้าแรกจัดฉากเปิดตัวได้
export const tableArt = `<svg class="table-art" viewBox="0 0 420 300" role="img" aria-label="โต๊ะเกมกลม มีกระดาน ลูกเต๋า การ์ด และหมากสี่สีรอเพื่อนอยู่">
<defs>
<symbol id="mp" viewBox="0 0 24 24"><path d="${MEEPLE}" stroke="#0d0e2a" stroke-width="1.2" stroke-linejoin="round"/></symbol>
<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaa970"/><stop offset="1" stop-color="#cf8450"/></linearGradient>
</defs>
<g class="ta ta-floor"><ellipse cx="210" cy="276" rx="150" ry="14" fill="#0d0e2a" opacity=".45"/></g>
<g class="ta ta-table">
<path d="M188 214h44l10 58h-64z" fill="#8f522b"/>
<path d="M188 214h12l-6 58h-16z" fill="#a8653a"/>
<ellipse cx="210" cy="178" rx="182" ry="74" fill="#9c5a30"/>
<ellipse cx="210" cy="166" rx="182" ry="74" fill="url(#wood)"/>
<path d="M44 150a170 62 0 0 1 332 0" fill="none" stroke="#f7c79b" stroke-width="3" stroke-linecap="round" opacity=".7"/>
</g>
<g class="ta ta-board"><g transform="translate(210 166)">
<polygon points="-74,-34 74,-34 92,30 -92,30" fill="#0d0e2a" opacity=".3" transform="translate(6 6)"/>
<polygon points="-74,-34 74,-34 92,30 -92,30" fill="#fff8e6" stroke="#1a1b3a" stroke-width="3" stroke-linejoin="round"/>
<path d="M-25 -34 L-31 30 M25 -34 L31 30 M-80 -12.7 L80 -12.7 M-86 8.7 L86 8.7" stroke="#1a1b3a" stroke-width="2.5" stroke-linecap="round"/>
<path class="ta-x1" d="M-60 -29 L-40 -18 M-40 -29 L-60 -18" stroke="#ff5a3c" stroke-width="5" stroke-linecap="round"/>
<ellipse class="ta-o" cx="0" cy="-2" rx="12" ry="7.5" fill="none" stroke="#3a86ff" stroke-width="4.5"/>
<path class="ta-x2" d="M45 13 L68 25 M68 13 L45 25" stroke="#ff5a3c" stroke-width="5" stroke-linecap="round"/>
</g></g>
<g class="ta ta-die ta-d1"><g transform="translate(330 196) rotate(16)">
<rect x="-17" y="-17" width="36" height="36" rx="8" fill="#0d0e2a" opacity=".3" transform="translate(4 4)"/>
<rect x="-18" y="-18" width="36" height="36" rx="8" fill="#fff" stroke="#1a1b3a" stroke-width="2.5"/>
<circle cx="-8" cy="-8" r="3.4" fill="#1a1b3a"/><circle cx="8" cy="8" r="3.4" fill="#1a1b3a"/><circle cx="0" cy="0" r="3.4" fill="#1a1b3a"/>
</g></g>
<g class="ta ta-die ta-d2"><g transform="translate(296 214) rotate(-12)">
<rect x="-14" y="-14" width="28" height="28" rx="7" fill="#fff" stroke="#1a1b3a" stroke-width="2.5"/>
<circle cx="0" cy="0" r="4.5" fill="#ff5a3c"/>
</g></g>
<g class="ta ta-card ta-c1"><g transform="translate(96 206) rotate(-18)">
<rect x="-22" y="-15" width="44" height="30" rx="5" fill="#3a86ff" stroke="#1a1b3a" stroke-width="2.5"/>
<rect x="-16" y="-9" width="32" height="18" rx="3" fill="none" stroke="#fff" stroke-width="2"/>
</g></g>
<g class="ta ta-card ta-c2"><g transform="translate(118 214) rotate(8)">
<rect x="-22" y="-15" width="44" height="30" rx="5" fill="#ffc93c" stroke="#1a1b3a" stroke-width="2.5"/>
<rect x="-16" y="-9" width="32" height="18" rx="3" fill="none" stroke="#fff" stroke-width="2"/>
</g></g>
<g class="ta ta-ms"><ellipse cx="84" cy="160" rx="17" ry="5" fill="#0d0e2a" opacity=".35"/></g>
<g class="ta ta-ms"><ellipse cx="164" cy="128" rx="17" ry="5" fill="#0d0e2a" opacity=".35"/></g>
<g class="ta ta-ms"><ellipse cx="256" cy="128" rx="17" ry="5" fill="#0d0e2a" opacity=".35"/></g>
<g class="ta ta-ms"><ellipse cx="338" cy="160" rx="17" ry="5" fill="#0d0e2a" opacity=".35"/></g>
<g class="ta ta-meeple"><use href="#mp" x="62" y="116" width="44" height="46" fill="#ff5a3c"/></g>
<g class="ta ta-meeple"><use href="#mp" x="142" y="84" width="44" height="46" fill="#3a86ff"/></g>
<g class="ta ta-meeple"><use href="#mp" x="234" y="84" width="44" height="46" fill="#ffc93c"/></g>
<g class="ta ta-meeple"><use href="#mp" x="316" y="116" width="44" height="46" fill="#22b07d"/></g>
</svg>`;

// มงกุฎของผู้ชนะ
export const crown = '<svg class="crown" viewBox="0 0 32 22" aria-hidden="true"><path d="M3 19 1.5 5l8 6L16 1.5 22.5 11l8-6L29 19z" fill="#ffc93c" stroke="#0d0e2a" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="13" r="2.4" fill="#ff5a3c" stroke="#0d0e2a" stroke-width="1.4"/></svg>';

let toastTimer = 0;
export function toast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  sfx.play('toast');
  const again = t.classList.contains('show');
  t.textContent = msg;
  t.classList.add('show');
  if (again && !calm() && typeof t.animate === 'function') {
    t.animate([{ scale: '1.08' }, { scale: '1' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}

let escHandler = null;
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function openModal(content, onCancel) {
  const root = document.getElementById('modal');
  const overlay = h('div', { class: 'overlay' }, content);
  overlay.addEventListener('click', e => { if (e.target === overlay) { if (onCancel) onCancel(); else closeModal(); } });
  root.replaceChildren(overlay);
  if (escHandler) document.removeEventListener('keydown', escHandler);
  escHandler = e => { if (e.key === 'Escape') { if (onCancel) onCancel(); else closeModal(); } };
  document.addEventListener('keydown', escHandler);
}

// ปิดกล่อง: ค่อย ๆ จางลงก่อนแล้วค่อยเอาออก (กล่องใหม่เปิดทับได้ทันที)
export function closeModal() {
  const root = document.getElementById('modal');
  if (escHandler) { document.removeEventListener('keydown', escHandler); escHandler = null; }
  const overlay = root.firstElementChild;
  if (!overlay) return;
  if (calm() || typeof overlay.animate !== 'function') { root.replaceChildren(); return; }
  overlay.classList.add('closing');
  const dialog = overlay.firstElementChild;
  if (dialog) dialog.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(18px) scale(.96)', opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
  overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 190, easing: 'ease-in', fill: 'forwards' })
    .finished.then(() => { if (overlay.parentNode === root) overlay.remove(); }, () => {});
}

// กล่องยืนยัน (ใช้แทน confirm() ของเบราว์เซอร์)
export function confirmBox(title, text, okLabel) {
  return new Promise(resolve => {
    const done = v => { closeModal(); resolve(v); };
    const box = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true' },
      h('h2', {}, title),
      h('p', { class: 'soft' }, text),
      h('div', { class: 'row end' },
        h('button', { class: 'btn', type: 'button', onclick: () => done(false) }, 'ไม่ใช่'),
        h('button', { class: 'btn primary', type: 'button', onclick: () => done(true) }, okLabel || 'ตกลง')));
    openModal(box, () => done(false));
  });
}

// คัดลอกข้อความ ถ้าเบราว์เซอร์ไม่ยอมจะคืนค่า false
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    try {
      const ta = h('textarea', { style: { position: 'absolute', left: '-9999px' } });
      ta.value = text;
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e2) {
      return false;
    }
  }
}
