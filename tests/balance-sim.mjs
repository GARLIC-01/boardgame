// จำลองความสมดุลของ THE LAST AGE
// ใช้: node tests/balance-sim.mjs [จำนวนเกม] [--seed 1000] [--trace] [--quick] [--no-cards] [--fixed builder]
// ลองค่าความสามารถเผ่าแบบไม่แก้ไฟล์: PERKS='{"sylvan":{"income":{"food":2}}}' node tests/balance-sim.mjs
import * as E from '../js/games/last-age/engine.js';
import { TRIBES, RESOURCES, BUILDINGS, BUILDING_TYPES, MAX_LEVEL, MARKET, EXPEDITION, SCORE, ACTIONS } from '../js/games/last-age/rules.js';
import { EVENT_BY_ID, mulberry32 } from '../js/games/last-age/cards.js';

Error.stackTraceLimit = 0;

const args = process.argv.slice(2);
const flag = name => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const GAMES = Number(args.find(a => /^\d+$/.test(a)) || 1000);
const SEED = Number(flag('--seed') || 1000);
const TRACE = args.includes('--trace');
const QUICK = args.includes('--quick');
const NO_CARDS = args.includes('--no-cards');

if (process.env.SCORES) {
  const over = JSON.parse(process.env.SCORES);
  for (const [cat, v] of Object.entries(over)) Object.assign(SCORE[cat], v);
}
if (process.env.ACTIONS_COST) {
  const over = JSON.parse(process.env.ACTIONS_COST);
  for (const [k, v] of Object.entries(over)) ACTIONS[k].cost = v;
}
if (process.env.PERKS) {
  const over = JSON.parse(process.env.PERKS);
  for (const t of TRIBES) if (over[t.id]) t.perks = over[t.id];
}

// กลยุทธ์ = น้ำหนักที่บอทให้แต่ละหมวดคะแนน
const PROFILES = {
  balanced: {},
  builder: { city: 1.5, economy: 1.2 },
  scholar: { technology: 1.6 },
  envoy: { diplomacy: 1.6 },
  warlord: { military: 1.6 },
  explorer: { quests: 1.6 },
  merchant: { economy: 1.6 },
};
const PROFILE_NAMES = Object.keys(PROFILES);
const CATS = Object.keys(SCORE);

const BASE_V = 0.35; // มูลค่าทรัพยากร 1 หน่วยเป็นคะแนนโดยประมาณ
const PROD_DISCOUNT = 0.8; // ลดมูลค่าผลผลิตในอนาคต
const TECH_V = 0.2; // มูลค่าเฉลี่ยต่อรอบของผลการ์ดเทคที่ยังไม่รู้ว่าจะได้ใบไหน
const MIN_NET = 0.05;

function context(g, seat, prof) {
  const p = g.players[seat];
  const m = E.modifiers(p);
  const sc = E.score(p);
  const w = cat => PROFILES[prof][cat] ?? 1;
  const room = cat => SCORE[cat].cap - sc.categories[cat];
  const gain = (cat, pts) => w(cat) * Math.max(0, Math.min(pts, room(cat)));
  const left = g.maxRounds - g.round + 1;
  const V = Object.fromEntries(RESOURCES.map(r => [r, BASE_V]));
  if (room('economy') > 0) V.gold = Math.max(BASE_V, w('economy') / SCORE.economy.goldPerPoint);
  if (room('technology') <= 0) V.knowledge = BASE_V / m.tradeRate;
  if (room('diplomacy') <= 0) V.influence = BASE_V / m.tradeRate;
  return { g, seat, p, m, sc, w, room, gain, left, V };
}

const costValue = (cost, V) => Object.entries(cost).reduce((s, [r, n]) => s + n * V[r], 0);

function scoringActions(ctx) {
  const { p, m, gain, left } = ctx;
  const out = [];
  if (p.deck.length) out.push({ order: { type: 'research' }, value: gain('technology', SCORE.technology.perTech) + left * TECH_V });
  out.push({ order: { type: 'envoy' }, value: gain('diplomacy', SCORE.diplomacy.perEnvoy) });
  out.push({ order: { type: 'fortify' }, value: gain('military', SCORE.military.perFort + m.fortifyBonus) });
  out.push({
    order: { type: 'expedition' },
    value: E.expeditionChance(p) * gain('quests', SCORE.quests.perRelic) + EXPEDITION.findChance * EXPEDITION.findAmount * BASE_V,
  });
  return out;
}

function supplyPerRound(p) {
  return E.production(p);
}

// มูลค่าของผลผลิต +1 ต่อรอบ ขึ้นกับว่าทรัพยากรนั้นจำเป็นกับสิ่งที่อยากทำแค่ไหนเทียบกับที่ผลิตได้แล้ว
function productionValues(ctx) {
  const { g, seat, p, V, gain, w, room } = ctx;
  const D = Object.fromEntries(RESOURCES.map(r => [r, 0]));
  const consider = (order, value) => {
    if (value <= 0) return;
    const q = E.quote(g, seat, order);
    if (!q.ok) return;
    const eff = value / (costValue(q.cost, V) || 1);
    for (const [r, n] of Object.entries(q.cost)) D[r] += eff * n;
  };
  for (const a of scoringActions(ctx)) consider(a.order, a.value);
  p.slots.forEach((s, slot) => {
    if (s && s.level < MAX_LEVEL) consider({ type: 'upgrade', slot }, gain('city', SCORE.city.perLevel));
  });
  if (room('economy') > 0) D.gold += w('economy');
  const supply = supplyPerRound(p);
  const need = {};
  let max = 0;
  for (const r of RESOURCES) {
    need[r] = D[r] / (1 + supply[r]);
    max = Math.max(max, need[r]);
  }
  return Object.fromEntries(RESOURCES.map(r => [r, BASE_V * (0.4 + 1.2 * (max ? need[r] / max : 0))]));
}

function candidates(ctx) {
  const { p, m, gain, left } = ctx;
  const VP = productionValues(ctx);
  const list = scoringActions(ctx);
  const empty = p.slots.findIndex(s => !s);
  if (empty >= 0) {
    for (const b of BUILDING_TYPES) {
      const units = 1 + (m.produce[b] || 0);
      list.push({
        order: { type: 'build', building: b, slot: empty },
        value: gain('city', SCORE.city.perLevel) + left * units * VP[BUILDINGS[b].produces] * PROD_DISCOUNT,
      });
    }
  }
  p.slots.forEach((s, slot) => {
    if (s && s.level < MAX_LEVEL) {
      list.push({
        order: { type: 'upgrade', slot },
        value: gain('city', SCORE.city.perLevel) + left * VP[BUILDINGS[s.type].produces] * PROD_DISCOUNT,
      });
    }
  });
  return list;
}

// หาวิธีจ่าย ถ้าขาดของจะแลกตลาดด้วยทรัพยากรที่มีมูลค่าต่ำสุดก่อน
function planOrder(ctx, order) {
  const { g, seat, p, m, V } = ctx;
  const q = E.quote(g, seat, order);
  if (!q.ok || p.ap < q.ap) return null;
  const res = { ...p.res };
  const trades = [];
  const limit = MARKET.tradesPerRound + m.extraTrades - p.trades;
  for (const r of RESOURCES) {
    let deficit = (q.cost[r] || 0) - res[r];
    while (deficit > 0) {
      if (trades.length >= limit) return null;
      let give = null;
      let giveSurplus = 0;
      for (const s of RESOURCES) {
        if (s === r) continue;
        const surplus = res[s] - (q.cost[s] || 0);
        if (surplus < m.tradeRate) continue;
        if (!give || V[s] < V[give] || (V[s] === V[give] && surplus > giveSurplus)) {
          give = s;
          giveSurplus = surplus;
        }
      }
      if (!give) return null;
      res[give] -= m.tradeRate;
      res[r] += 1;
      deficit -= 1;
      trades.push({ give, get: r });
    }
  }
  let cost = costValue(q.cost, V);
  for (const t of trades) cost += m.tradeRate * V[t.give] - V[t.get];
  return { trades, cost };
}

function chooseEvent(g, seat, prof) {
  const ev = g.event && EVENT_BY_ID[g.event];
  if (!ev) return;
  const ctx = context(g, seat, prof);
  let best = ev.choices.length - 1;
  let bestValue = -Infinity;
  ev.choices.forEach((c, i) => {
    if (!E.validate(g, seat, { type: 'event', choice: i }).ok) return;
    let v = 0;
    for (const [r, n] of Object.entries(c.gain || {})) v += n * ctx.V[r];
    for (const [r, n] of Object.entries(c.cost || {})) v -= n * ctx.V[r];
    for (const [r, n] of Object.entries(c.loss || {})) v -= Math.min(n, ctx.p.res[r]) * ctx.V[r];
    for (const [cat, n] of Object.entries(c.points || {})) v += ctx.gain(cat, n);
    if (v > bestValue) {
      bestValue = v;
      best = i;
    }
  });
  if (best !== ev.choices.length - 1) E.applyOrder(g, seat, { type: 'event', choice: best });
}

function chooseFocus(g, seat, prof) {
  const VP = productionValues(context(g, seat, prof));
  let best = 'gold';
  for (const r of RESOURCES) if (VP[r] > VP[best]) best = r;
  if (g.players[seat].focus !== best) E.applyOrder(g, seat, { type: 'focus', resource: best });
}

// รอบสุดท้าย: แลกของที่เหลือเป็นทองเพื่อคะแนนเศรษฐกิจ
function dumpToGold(g, seat) {
  const p = g.players[seat];
  for (let i = 0; i < 10; i++) {
    if (E.score(p).categories.economy >= SCORE.economy.cap) return;
    const m = E.modifiers(p);
    const give = RESOURCES.filter(r => r !== 'gold').sort((a, b) => p.res[b] - p.res[a])[0];
    if (p.res[give] < m.tradeRate) return;
    if (!E.validate(g, seat, { type: 'trade', give, get: 'gold' }).ok) return;
    E.applyOrder(g, seat, { type: 'trade', give, get: 'gold' });
  }
}

// มูลค่าสถานะของเผ่าหลังวางแผนรอบนี้: คะแนนตามน้ำหนักกลยุทธ์ + ของในคลัง + ผลผลิตในรอบที่เหลือ
function stateValue(g, seat, base) {
  const p = g.players[seat];
  const sc = E.score(p);
  let v = 0;
  for (const c of CATS) if (c !== 'economy') v += base.w(c) * sc.categories[c];
  for (const r of RESOURCES) v += p.res[r] * base.V[r];
  const prod = E.production(p);
  for (const r of RESOURCES) v += (base.left - 1) * prod[r] * base.VP[r] * PROD_DISCOUNT;
  v += p.techs.length * (base.left - 1) * TECH_V;
  return v;
}

// ลองเล่นการ์ดในมือทีละใบบนสำเนา แล้วเลือกใบที่ทำให้รอบนี้ดีที่สุด
function chooseAction(g, seat, prof) {
  const p = g.players[seat];
  if (p.playedAction || !p.hand.length) return null;
  const ctx = context(g, seat, prof);
  const base = { w: ctx.w, V: ctx.V, VP: productionValues(ctx), left: ctx.left };
  let best = null;
  for (const card of new Set(p.hand)) {
    // สำเนาเฉพาะเผ่าตัวเอง เผ่าอื่นไม่ถูกแตะ จึงใช้ของเดิมร่วมกันได้
    const copy = { ...g, log: [], ready: { ...g.ready }, players: { ...g.players, [seat]: structuredClone(p) } };
    E.applyOrder(copy, seat, { type: 'action', card });
    greedy(copy, seat, prof);
    const value = stateValue(copy, seat, base);
    if (!best || value > best.value) best = { card, value };
  }
  return best && best.card;
}

function botTurn(g, seat, prof, trace) {
  chooseEvent(g, seat, prof);
  if (E.modifiers(g.players[seat]).focusIncome > 0) chooseFocus(g, seat, prof);
  const card = NO_CARDS ? null : chooseAction(g, seat, prof);
  if (card) {
    E.applyOrder(g, seat, { type: 'action', card });
    if (trace) trace.push(`R${g.round} ${g.players[seat].tribe}: การ์ด ${card}`);
  }
  greedy(g, seat, prof, trace);
  if (g.round === g.maxRounds) dumpToGold(g, seat);
}

function greedy(g, seat, prof, trace) {
  for (let step = 0; step < 8 && g.players[seat].ap > 0; step++) {
    const ctx = context(g, seat, prof);
    let best = null;
    for (const c of candidates(ctx)) {
      const plan = planOrder(ctx, c.order);
      if (!plan) continue;
      const net = c.value - plan.cost;
      if (!best || net > best.net) best = { ...c, ...plan, net };
    }
    if (!best || best.net <= MIN_NET) break;
    for (const t of best.trades) E.applyOrder(g, seat, { type: 'trade', ...t });
    E.applyOrder(g, seat, best.order);
    if (trace) trace.push(`R${g.round} ${g.players[seat].tribe}: ${best.order.type}${best.order.building ? ' ' + best.order.building : ''}${best.trades.length ? ` (แลก ${best.trades.length})` : ''}`);
  }
}

function playGame(seed, profileOf, trace) {
  const g = E.createGame(TRIBES.map((t, i) => ({ seat: `s${i}`, name: t.name, tribe: t.id })), { seed });
  while (g.phase === 'plan') {
    for (const seat of Object.keys(g.players)) botTurn(g, seat, profileOf(g.players[seat].tribe), trace);
    E.advanceRound(g);
  }
  return E.standings(g);
}

function winnersOf(st) {
  const top = st[0];
  return st.filter(r => r.total === top.total && r.gold === top.gold && r.wealth === top.wealth);
}

function newAcc() {
  return Object.fromEntries(TRIBES.map(t => [t.id, { wins: 0, total: 0, cats: Object.fromEntries(CATS.map(c => [c, 0])) }]));
}

function tally(acc, st) {
  const w = winnersOf(st);
  for (const r of st) {
    const a = acc[r.tribe];
    a.total += r.total;
    for (const c of CATS) a.cats[c] += r.categories[c];
  }
  for (const r of w) acc[r.tribe].wins += 1 / w.length;
}

function print(label, acc, games, extra = {}) {
  const expected = 100 / TRIBES.length;
  console.log(`\n== ${label} (${games} เกม, คาดหวังเผ่าละ ${expected.toFixed(1)}%)`);
  console.log('เผ่า        กลยุทธ์     ชนะ     คะแนน  เมือง เศรษฐ เทค  ทหาร ทูต  ภารกิจ');
  const rates = [];
  for (const t of TRIBES) {
    const a = acc[t.id];
    const rate = (a.wins / games) * 100;
    rates.push(rate);
    const cats = ['city', 'economy', 'technology', 'military', 'diplomacy', 'quests'].map(c => (a.cats[c] / games).toFixed(1).padStart(5)).join(' ');
    console.log(`${t.name.padEnd(11)} ${(extra[t.id] || '-').padEnd(10)} ${rate.toFixed(1).padStart(5)}%  ${(a.total / games).toFixed(1).padStart(5)} ${cats}`);
  }
  const spread = Math.max(...rates) - Math.min(...rates);
  const worst = Math.max(...rates.map(r => Math.abs(r - expected)));
  console.log(`ความต่างสูงสุด-ต่ำสุด ${spread.toFixed(1)} จุด · ห่างจากค่าคาดหวังมากสุด ${worst.toFixed(1)} จุด`);
  return { spread, worst };
}

function scenario(label, games, seed, profileOf, extra) {
  const acc = newAcc();
  for (let i = 0; i < games; i++) tally(acc, playGame(seed + i, profileOf));
  return print(label, acc, games, extra);
}

// สุ่มกลยุทธ์ให้แต่ละเผ่าทุกเกม แล้วดูว่าเผ่าไหนเข้ากับกลยุทธ์ไหนที่สุด
function findBestProfiles(games, seed) {
  const cells = Object.fromEntries(TRIBES.map(t => [t.id, Object.fromEntries(PROFILE_NAMES.map(n => [n, { games: 0, wins: 0 }]))]));
  const acc = newAcc();
  for (let i = 0; i < games; i++) {
    const rng = mulberry32(Math.imul(seed + i, 2654435761));
    const pick = Object.fromEntries(TRIBES.map(t => [t.id, PROFILE_NAMES[Math.floor(rng() * PROFILE_NAMES.length)]]));
    const st = playGame(seed + i, tribe => pick[tribe]);
    tally(acc, st);
    const w = winnersOf(st);
    for (const r of st) cells[r.tribe][pick[r.tribe]].games += 1;
    for (const r of w) cells[r.tribe][pick[r.tribe]].wins += 1 / w.length;
  }
  print('สุ่มกลยุทธ์ทุกเกม', acc, games);
  const best = {};
  for (const t of TRIBES) {
    let top = 'balanced';
    let topRate = -1;
    for (const n of PROFILE_NAMES) {
      const c = cells[t.id][n];
      const rate = c.games ? c.wins / c.games : 0;
      if (c.games >= 20 && rate > topRate) {
        top = n;
        topRate = rate;
      }
    }
    best[t.id] = top;
  }
  return best;
}

if (args.includes('--dist')) {
  // การกระจายคะแนนรวมของแต่ละเผ่า (โปรไฟล์ builder ทุกเผ่า) ใช้ดูว่าใครแพ้เพราะเพดานคะแนนหรือเพราะดวง
  const rows = Object.fromEntries(TRIBES.map(t => [t.id, []]));
  const ties = { games: 0, tied: 0 };
  for (let i = 0; i < GAMES; i++) {
    const st = playGame(SEED + i, () => flag('--fixed') || 'builder');
    for (const r of st) rows[r.tribe].push(r.total);
    ties.games += 1;
    if (st[1].total === st[0].total) ties.tied += 1;
  }
  for (const t of TRIBES) {
    const xs = rows[t.id];
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
    console.log(t.name.padEnd(10), 'เฉลี่ย', mean.toFixed(1), 'SD', sd.toFixed(1), 'ต่ำ', Math.min(...xs), 'สูง', Math.max(...xs));
  }
  console.log('เกมที่คะแนนอันดับ 1 เท่ากัน', ties.tied, '/', ties.games);
} else if (TRACE) {
  const log = [];
  const st = playGame(SEED, () => 'balanced', log);
  console.log(log.join('\n'));
  for (const r of st) console.log(r.tribe.padEnd(10), r.total, JSON.stringify(r.categories), 'ทอง', r.gold);
} else {
  const t0 = Date.now();
  const fixed = flag('--fixed');
  const best = fixed ? Object.fromEntries(TRIBES.map(t => [t.id, fixed])) : findBestProfiles(GAMES * 3, SEED);
  scenario('ทุกเผ่าเล่นกลยุทธ์ที่ดีที่สุดของตัวเอง', GAMES, SEED + 500000, tribe => best[tribe], best);
  if (!QUICK) scenario('ทุกเผ่าเล่นแบบสมดุล', GAMES, SEED + 900000, () => 'balanced');
  console.log(`\nใช้เวลา ${((Date.now() - t0) / 1000).toFixed(1)} วินาที`);
}
