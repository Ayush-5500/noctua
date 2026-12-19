// Routine rules only (no screen code), so they can be tested with node.
const DAY = 86400000;
const WASH_DAYS = [1, 3, 5]; // Mon, Wed, Fri
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (s, n) => key(new Date(toDate(s).getTime() + n * DAY));
const weekday = s => toDate(s).getDay();
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY);

const hair = (st, role) => st.products.filter(p => p.cat === 'hair' && p.role === role && !p.removed);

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
  if (assumeFrom) for (let d = assumeFrom; d < date; d = addDays(d, 1))
    if (WASH_DAYS.includes(weekday(d)) && !(st.log[d] && all.some(id => st.log[d][id] > 0))) next = after(next.id);
  return next;
}

// What is due on a date: [{p, amount}]
function due(st, date, assumeFrom) {
  const wd = weekday(date), wash = WASH_DAYS.includes(wd), out = [];
  if (date < st.start) return out;
  if (wash) {
    const done = st.log[date] && hair(st, 'wash').find(p => st.log[date][p.id] > 0);
    const p = done || nextWash(st, date, assumeFrom);
    if (p) out.push({ p, amount: p.dose });
  }
  if (wd !== 0) for (const p of hair(st, 'styling')) out.push({ p, amount: wash ? p.dose : (p.dryDose || p.dose) });
  for (const p of hair(st, 'night')) out.push({ p, amount: p.dose });
  for (const p of st.products) if (p.cat === 'skin' && !p.removed) out.push({ p, amount: p.dose });
  return out;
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

// Notification wording: only what to use and how much.
function notices(st, today) {
  const line = i => `${i.p.name}: ${i.amount}`;
  const morning = {}, night = {};
  const washP = nextWash(st, st.log[today] ? addDays(today, 1) : today);
  for (let wd = 0; wd < 7; wd++) {
    const wash = WASH_DAYS.includes(wd), m = [];
    if (wash && washP) m.push(line({ p: washP, amount: washP.dose }));
    for (const p of st.products.filter(x => x.cat === 'skin' && x.role === 'morning' && !x.removed)) m.push(line({ p, amount: p.dose }));
    if (wd !== 0) for (const p of hair(st, 'styling')) m.push(line({ p, amount: wash ? p.dose : (p.dryDose || p.dose) }));
    const running = low(st).map(p => p.name).join(', ');
    if (running) m.push('Running low: ' + running);
    morning[wd] = [wash ? 'Wash day' : wd === 0 ? 'Rest day' : 'No wash today', m.join('\n') || 'No wash, no spray.'];
    night[wd] = ['Tonight · check in', hair(st, 'night').concat(st.products.filter(x => x.cat === 'skin' && x.role === 'night' && !x.removed)).map(p => line({ p, amount: p.dose })).join('\n') || 'Mark what you did today.'];
  }
  return { start: st.start, on: st.notif, morningAt: st.morning, nightAt: st.night, morning, night };
}

if (typeof module !== 'undefined') module.exports = { key, addDays, weekday, nextWash, due, score, stats, used, low, notices };
