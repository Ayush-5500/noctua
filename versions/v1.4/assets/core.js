// Routine rules only (no screen code), so they can be tested with node.
const DAY = 86400000;
const WASH_DAYS = [1, 3, 5]; // Mon, Wed, Fri
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (s, n) => key(new Date(toDate(s).getTime() + n * DAY));
const weekday = s => toDate(s).getDay();
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY);

const hair = (st, role) => st.products.filter(p => p.cat === 'hair' && p.role === role && !p.removed);

const washDays = st => st.washDays || WASH_DAYS;
const mondayOf = s => addDays(s, -((weekday(s) + 6) % 7));
// Week A (0) is the week the routine starts, week B (1) the one after, and so on.
const weekAB = (st, date) => Math.abs(Math.round(daysBetween(mondayOf(st.start), mondayOf(date)) / 7)) % 2;

// The automatic plan for a weekday, as product ids. 'wash' means "the shampoo whose turn it is".
function autoDay(st, wd) {
  const out = washDays(st).includes(wd) ? ['wash'] : [];
  if (wd !== 0) out.push(...hair(st, 'styling').map(p => p.id));
  out.push(...hair(st, 'night').map(p => p.id), ...st.products.filter(p => p.cat === 'skin' && !p.removed).map(p => p.id));
  return out;
}

// What the plan says for a date: a frozen past day, then a one-off change, then the weekly plan.
// Entries in the own weekly plan may end in @0 or @1: only in week A or week B.
function planned(st, date) {
  const fixed = (st.past && st.past[date]) || (st.days && st.days[date]);
  if (fixed) return fixed;
  if (st.mode !== 'own') return autoDay(st, weekday(date));
  return ((st.week && st.week[weekday(date)]) || []).map(e => e.split('@'))
    .filter(([, w]) => w === undefined || +w === weekAB(st, date)).map(([id]) => id);
}

// Keep finished days as they were, so changing the plan never rewrites history. Call before any change.
function freeze(st, today) {
  st.past = st.past || {};
  for (let d = st.start; d < today; d = addDays(d, 1)) if (!st.past[d]) st.past[d] = planned(st, d);
}

// Head bath entries in a day's list: the shared turn ('wash') or one named shampoo.
const baths = (st, ids) => ids.filter(id => id === 'wash' || st.products.some(p => p.id === id && p.role === 'wash'));
const noBath = (st, ids) => ids.filter(id => !baths(st, [id]).length);
const washed = (st, date) => st.products.some(p => p.role === 'wash' && (st.log[date] || {})[p.id] > 0);

// Every change to a date goes through here, so undo knows what it held before.
const newUndo = () => ({ days: {}, past: {} });
function setDay(st, date, ids, undo) {
  const box = st.past && st.past[date] ? 'past' : 'days';
  st[box] = st[box] || {};
  if (!(date in undo[box])) undo[box][date] = st[box][date] || null;
  st[box][date] = ids;
}
function undoMove(st, undo) {
  for (const box of ['days', 'past']) for (const d in undo[box] || {}) {
    if (undo[box][d]) st[box][d] = undo[box][d]; else delete st[box][d];
  }
}

// Up to Saturday, every head bath after this date comes one day later.
// carry = the baths taken off the date itself, for a skipped day.
function moveWashes(st, date, undo = newUndo(), carry = []) {
  const end = addDays(date, 6 - weekday(date));
  for (let d = addDays(date, 1); d <= end; d = addDays(d, 1)) {
    const ids = planned(st, d), own = baths(st, ids);
    if (own.length || carry.length) setDay(st, d, [...carry, ...noBath(st, ids)], undo);
    carry = own;
  }
  return undo;
}

// A bath the day before that was never taken has moved here, so it is not a missed one.
function dropBefore(st, date, undo) {
  const d = addDays(date, -1), ids = planned(st, d);
  if (d >= st.start && baths(st, ids).length && !washed(st, d)) setDay(st, d, noBath(st, ids), undo);
}

// Give one date a new list. If that adds or removes its head bath, the rest of the week follows.
// A new week always starts with the usual days, so a change on Sunday moves nothing.
function changeDay(st, date, ids) {
  const undo = newUndo(), had = baths(st, planned(st, date)), now = baths(st, ids);
  setDay(st, date, ids, undo);
  if (!had.length === !now.length) return undo;
  if (now.length) dropBefore(st, date, undo);
  if (weekday(date) !== 0) moveWashes(st, date, undo, now.length ? [] : had);
  return undo;
}

// The head bath dates left until Saturday; when there are none, the first one after that.
function nextBaths(st, date) {
  const end = addDays(date, 6 - weekday(date)), list = [];
  for (let n = 1; n <= 14; n++) {
    const d = addDays(date, n);
    if (d > end && list.length) break;
    if (baths(st, planned(st, d)).length) { list.push(d); if (d > end) break; }
  }
  return list;
}

// Yesterday's head bath was not logged and today has none: worth asking about.
function forgotten(st, today) {
  const y = addDays(today, -1);
  return weekday(today) > 1 && y >= st.start && st.asked !== today && !washed(st, y) && !washed(st, today)
    && baths(st, planned(st, y)).length > 0 && !baths(st, planned(st, today)).length;
}

// Shampoos take turns. The next one is the one after the last you actually used,
// so a missed wash day never skips a bottle.
function nextWash(st, date, assumeFrom) {
  const list = hair(st, 'wash');
  if (!list.length) return null;
  const all = st.products.filter(p => p.role === 'wash').map(p => p.id);
  let last = null;
  for (const d of Object.keys(st.log).sort()) {
    if (d >= date) break;
    for (const id of all) if (st.log[d][id] > 0) last = id;
  }
  const after = id => {
    for (let i = 1, at = all.indexOf(id); i <= all.length; i++) {
      const p = list.find(x => x.id === all[(at + i) % all.length]);
      if (p) return p;
    }
    return list[0];
  };
  let next = last ? after(last) : list[0];
  // for days ahead, assume the unlogged wash days in between get done
  if (assumeFrom) for (let d = assumeFrom; d < date; d = addDays(d, 1)) {
    if (st.log[d] && all.some(id => st.log[d][id] > 0)) continue;
    for (const id of planned(st, d)) {
      if (id === 'wash') next = after(next.id);
      else if (all.includes(id)) next = after(id);
    }
  }
  return next;
}

// What is due on a date: [{p, amount}]
function due(st, date, assumeFrom) {
  const list = [], frozen = st.past && st.past[date];
  if (date < st.start) return list;
  for (const id of planned(st, date)) {
    const p = id === 'wash'
      ? (st.log[date] && hair(st, 'wash').find(x => st.log[date][x.id] > 0)) || nextWash(st, date, assumeFrom)
      : st.products.find(x => x.id === id && (frozen || !x.removed));
    if (p && !list.includes(p)) list.push(p);
  }
  const wash = list.some(p => p.role === 'wash');
  return list.map(p => ({ p, amount: p.role === 'styling' && !wash ? (p.dryDose || p.dose) : p.dose }));
}

// share of a day's items that were done (a half dose counts half); null when nothing was due
function score(st, date) {
  const items = due(st, date);
  if (!items.length) return null;
  return items.reduce((n, i) => n + ((st.log[date] || {})[i.p.id] || 0), 0) / items.length;
}

function stats(st, today) {
  const washes = {};
  let total = 0, count = 0;
  for (let d = st.start; d <= today; d = addDays(d, 1)) {
    const s = score(st, d);
    if (s === null || (d === today && !st.log[d])) continue;
    total += s; count++;
  }
  for (const d in st.log) for (const p of st.products) if (p.role === 'wash' && st.log[d][p.id] > 0) washes[p.id] = (washes[p.id] || 0) + 1;
  return { days: Math.max(0, daysBetween(st.start, today) + 1), percent: count ? Math.round(total / count * 100) : 0, washes };
}

// millilitres used from the bottle that is open now
function used(st, p) {
  let n = 0;
  for (const d in st.log) if (!p.openedOn || d >= p.openedOn) n += (st.log[d][p.id] || 0) * (p.amt || 0);
  return Math.round(n * 10) / 10;
}

// bottles with about a week of use left
function low(st) {
  return st.products.filter(p => !p.removed && p.amt > 0 && p.ml > 0 && p.ml - used(st, p) <= p.amt * (p.role === 'wash' ? 3 : 7));
}

// Notification wording: only what to use and how much. One entry per date, so changed days are right.
// shortcut: 120 days ahead; opening the app refills it.
function notices(st, today) {
  const line = i => `${i.p.name}: ${i.amount}`;
  const morning = {}, night = {};
  const running = low(st).map(p => p.name).join(', ');
  for (let n = 0, d = today < st.start ? st.start : today; n < 120; n++, d = addDays(d, 1)) {
    const items = due(st, d), am = items.filter(i => i.p.role !== 'night');
    const m = am.map(line), wash = am.some(i => i.p.role === 'wash');
    if (running) m.push('Running low: ' + running);
    morning[d] = [wash ? 'Wash day' : weekday(d) === 0 ? 'Rest day' : 'No wash today', m.join('\n') || 'No wash, no spray.'];
    night[d] = ['Tonight · check in', items.filter(i => i.p.role === 'night').map(line).join('\n') || 'Mark what you did today.'];
  }
  return { start: st.start, on: st.notif, morningOn: st.morningOn !== false, nightOn: st.nightOn !== false, morningAt: st.morning, nightAt: st.night, morning, night };
}

if (typeof module !== 'undefined') module.exports = { key, addDays, weekday, nextWash, due, score, stats, used, low, notices, planned, autoDay, freeze, weekAB, mondayOf, moveWashes, noBath, changeDay, undoMove, nextBaths, forgotten };
