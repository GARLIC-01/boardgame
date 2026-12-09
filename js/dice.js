// ลูกเต๋า 3 มิติ ทำจาก CSS ล้วน ไม่ต้องโหลดไลบรารี
// เกมไหนจะใช้ก็เรียกผ่าน ctx.fx.makeDie() / ctx.fx.rollDie() ได้เลย

// ตำแหน่งจุดบนหน้าเต๋า (ตาราง 3×3 นับ 0–8 จากซ้ายบน)
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// หน้าตรงข้ามบวกกันได้ 7 เหมือนเต๋าจริง
const FACES = [['front', 1], ['back', 6], ['right', 3], ['left', 4], ['top', 2], ['bottom', 5]];
// หมุนลูกเต๋าเท่าไรถึงจะเห็นแต้มนั้นหันมาด้านหน้า [rotateX, rotateY]
const SHOW = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
// ท่ารอทอย: เอียงให้เห็นมุมลูกเต๋า ไม่ได้บอกแต้มไหน
const IDLE = [-30, 222];

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(cls) {
  const d = document.createElement('div');
  d.className = cls;
  return d;
}

function face(name, v) {
  const f = el(`die3d-face die3d-${name}` + (v === 1 ? ' one' : ''));
  for (let i = 0; i < 9; i++) {
    const c = document.createElement('i');
    if (PIPS[v].includes(i)) c.className = 'pip';
    f.append(c);
  }
  return f;
}

export function makeDie({ size = 104, value = null } = {}) {
  const die = el('die3d');
  die.style.setProperty('--s', size + 'px');
  die._size = size;
  die.setAttribute('role', 'img');
  const body = el('die3d-body');
  const cube = el('die3d-cube');
  // แผ่นด้านในช่วยปิดช่องว่างตรงมุมโค้งของลูกเต๋า
  cube.append(el('die3d-core die3d-core-x'), el('die3d-core die3d-core-y'), el('die3d-core die3d-core-z'));
  for (const [n, v] of FACES) cube.append(face(n, v));
  body.append(cube);
  die.append(el('die3d-shadow'), body);
  setDie(die, value);
  return die;
}

// ตั้งแต้มทันที ไม่มีภาพเคลื่อนไหว (value = null คือท่ารอทอย)
export function setDie(die, value) {
  const cube = die.querySelector('.die3d-cube');
  const r = SHOW[value] || IDLE;
  die._rot = r.slice();
  die._value = SHOW[value] ? value : null;
  cube.style.transform = `rotateX(${r[0]}deg) rotateY(${r[1]}deg)`;
  die.classList.toggle('idle', !die._value);
  die.setAttribute('aria-label', die._value ? `ลูกเต๋าออก ${value}` : 'ลูกเต๋ารอทอย');
}

// ทอยให้ตกลงที่แต้ม value: กระโดด หมุน เด้งสองที แล้วหยุด
// คืน Promise ที่จบตอนลูกเต๋าหยุดนิ่ง
export function rollDie(die, value, { duration = 1050 } = {}) {
  const cube = die.querySelector('.die3d-cube');
  const body = die.querySelector('.die3d-body');
  const shadow = die.querySelector('.die3d-shadow');
  const from = die._rot || IDLE;
  const target = SHOW[value] || IDLE;
  const sx = Math.random() < 0.5 ? -1 : 1;
  const sy = Math.random() < 0.5 ? -1 : 1;
  const to = [
    target[0] + 360 * (2 + Math.floor(Math.random() * 2)) * sx,
    target[1] + 360 * (1 + Math.floor(Math.random() * 2)) * sy,
  ];
  setDie(die, value);
  if (reduced() || typeof cube.animate !== 'function') return Promise.resolve();
  if (die._anims) die._anims.forEach(a => a.cancel());
  const lift = (die._size || 104) * 0.95;
  const spin = cube.animate([
    { transform: `rotateX(${from[0]}deg) rotateY(${from[1]}deg)` },
    { transform: `rotateX(${to[0]}deg) rotateY(${to[1]}deg)` },
  ], { duration, easing: 'cubic-bezier(.12,.62,.25,1)' });
  const up = 'cubic-bezier(.2,.65,.4,1)';
  const down = 'cubic-bezier(.6,0,.85,.55)';
  const hop = body.animate([
    { translate: '0 0', scale: '1 1', easing: up },
    { translate: `0 ${-lift}px`, scale: '.96 1.04', offset: 0.34, easing: down },
    { translate: '0 0', scale: '1.12 .86', offset: 0.6, easing: up },
    { translate: `0 ${-lift * 0.26}px`, scale: '1 1', offset: 0.74, easing: down },
    { translate: '0 0', scale: '1.05 .95', offset: 0.86, easing: up },
    { translate: `0 ${-lift * 0.05}px`, scale: '1 1', offset: 0.93, easing: down },
    { translate: '0 0', scale: '1 1' },
  ], { duration });
  const shade = shadow.animate([
    { scale: '1', opacity: 1, easing: up },
    { scale: '.45', opacity: 0.35, offset: 0.34, easing: down },
    { scale: '1.1', opacity: 1, offset: 0.6, easing: up },
    { scale: '.8', opacity: 0.8, offset: 0.74, easing: down },
    { scale: '1', opacity: 1, offset: 0.86 },
    { scale: '1', opacity: 1 },
  ], { duration });
  die._anims = [spin, hop, shade];
  return spin.finished.then(() => {}, () => {});
}
