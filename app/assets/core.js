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

// A head bath on a day without one: up to Saturday, wash days become every other day from today.
// Returns what the changed dates held before, for undo.
function moveWashes(st, today) {
  const washes = st.products.filter(p => p.role === 'wash').map(p => p.id);
  const end = addDays(today, 6 - weekday(today)), before = {};
  st.days = st.days || {};
  for (let n = 1, d = addDays(today, 1); d <= end; n++, d = addDays(d, 1)) {
    const rest = planned(st, d).filter(id => id !== 'wash' && !washes.includes(id));
    before[d] = st.days[d] || null;
    st.days[d] = n % 2 ? rest : ['wash', ...rest];
  }
  return before;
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

if (typeof module !== 'undefined') module.exports = { key, addDays, weekday, nextWash, due, score, stats, used, low, notices, planned, autoDay, freeze, weekAB, mondayOf, moveWashes };
