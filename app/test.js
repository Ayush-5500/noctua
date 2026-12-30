// node test.js
const assert = require('assert');
const c = require('./assets/core.js');
const P = (id, role, extra) => ({ id, name: id, cat: 'hair', role, dose: 'x', ...extra });
const st = { start: '2026-12-21', log: {}, notif: true, products: [P('hf', 'wash'), P('ad', 'wash'), P('sp', 'styling', { dryDose: '3' }), P('se', 'night', { amt: 1 })] };
const ids = d => c.due(st, d, '2026-12-21').map(i => i.p.id).join();

assert.strictEqual(c.weekday('2026-12-21'), 1);
assert.strictEqual(ids('2026-12-20'), '');                 // before the start
assert.strictEqual(ids('2026-12-21'), 'hf,sp,se');
assert.strictEqual(ids('2026-12-22'), 'sp,se');
assert.strictEqual(ids('2026-12-23'), 'ad,sp,se');         // projected rotation
assert.strictEqual(ids('2026-12-25'), 'hf,sp,se');
assert.strictEqual(ids('2026-12-27'), 'se');               // Sunday
assert.strictEqual(ids('2026-12-28'), 'ad,sp,se');         // week 2 starts with the other bottle

// Monday done, Wednesday missed: Friday gets the missed bottle
st.log['2026-12-21'] = { hf: 1, sp: 1, se: 0.5 };
st.log['2026-12-23'] = { ad: 0, sp: 1, se: 1 };
assert.strictEqual(c.nextWash(st, '2026-12-25').id, 'ad');
assert.strictEqual(c.score(st, '2026-12-21'), 2.5 / 3);
assert.strictEqual(c.used(st, st.products[3]), 1.5);
assert.strictEqual(c.stats(st, '2026-12-23').washes.hf, 1);
assert.strictEqual(c.stats(st, '2026-12-23').days, 3);

// removing a shampoo leaves the other one in rotation
st.products[1].removed = true;
assert.strictEqual(c.nextWash(st, '2026-12-25').id, 'hf');
st.products[1].removed = false;

const n = c.notices(st, '2026-12-23');
assert.strictEqual(n.morning['2026-12-25'][1], 'ad: x\nsp: x');
assert.strictEqual(n.morning['2026-12-29'][1], 'sp: 3');
assert.strictEqual(n.night['2026-12-28'][1], 'se: x');
st.products[3].ml = 30;
assert.strictEqual(c.low(st).length, 0);
st.products[3].ml = 8;                                     // 1.5 used, 6.5 left
assert.strictEqual(c.low(st)[0].id, 'se');
assert.ok(c.notices(st, '2026-12-23').morning['2026-12-29'][1].includes('Running low: se'));

// own plan: repeats weekly, shampoos keep taking turns, week A/B entries swap
const own = { start: '2026-12-21', log: {}, days: {}, past: {}, mode: 'own', products: st.products.map(p => ({ ...p })),
  week: [[], ['wash', 'sp@0', 'se@1'], [], [], [], [], []] };
const o = (d, s = own) => c.due(s, d, '2026-12-21').map(i => i.p.id).join();
assert.strictEqual(o('2026-12-21'), 'hf,sp');
assert.strictEqual(o('2026-12-22'), '');
assert.strictEqual(o('2026-12-28'), 'ad,se');
assert.strictEqual(o('2027-01-04'), 'hf,sp');
own.days['2026-12-22'] = ['se'];                            // one date only
assert.strictEqual(o('2026-12-22'), 'se');
assert.strictEqual(o('2026-12-29'), '');
assert.strictEqual(c.notices(own, '2026-12-21').night['2026-12-22'][1], 'se: x');
assert.strictEqual(c.notices(own, '2026-12-21').morning['2026-12-21'][0], 'Wash day');

// changing the plan or removing a product leaves finished days alone
c.freeze(own, '2026-12-23');
own.week[1] = ['se']; own.products[2].removed = true;
assert.strictEqual(o('2026-12-21'), 'hf,sp');
assert.strictEqual(o('2026-12-28'), 'se');

// automatic plan with other wash days
const tue = { ...st, log: {}, washDays: [2] };
assert.strictEqual(o('2026-12-21', tue), 'sp,se');
assert.strictEqual(o('2026-12-22', tue), 'hf,sp,se');
// head bath on Sunday: next ones Tue, Thu, Sat with the other bottle first, then Monday as usual
const bath = { ...st, log: { '2026-12-20': { hf: 1 } }, days: {}, past: {} };
c.moveWashes(bath, '2026-12-20');
assert.strictEqual(['21', '22', '23', '24', '25', '26', '28'].map(n => { const w = c.due(bath, '2026-12-' + n, '2026-12-20').find(i => i.p.role === 'wash'); return w ? w.p.id : '-'; }).join(), '-,ad,-,hf,-,ad,hf');
assert.strictEqual(c.due(bath, '2026-12-21', '2026-12-20').find(i => i.p.id === 'sp').amount, '3');
// the phone's reminders follow the moved days
const moved = c.notices(bath, '2026-12-20');
assert.ok(moved.morning['2026-12-21'][0] === 'No wash today' && /^ad:/.test(moved.morning['2026-12-22'][1]));

// Mon, Wed, Fri plan: skipping or moving one bath shifts the rest of that week only
const week = (s, t = '2026-12-28') => [28, 29, 30, 31, 32, 33, 34, 35, 36, 37].map(n => c.due(s, c.addDays('2026-12-01', n - 1), t).some(i => i.p.role === 'wash') ? 'x' : '-').join('');
const make = more => ({ ...st, start: '2026-12-21', log: {}, days: {}, past: {}, ...more });
const drop = (s, d) => c.changeDay(s, d, c.noBath(s, c.planned(s, d)));
const put = (s, d) => c.changeDay(s, d, ['wash', ...c.planned(s, d)]);
let s = make(), u = drop(s, '2026-12-28');
assert.strictEqual(week(s), '-x-x-x-x-x');                   // Tue Thu Sat, then Mon Wed
assert.strictEqual(c.score({ ...s, log: { '2026-12-28': { sp: 1, se: 1 } } }, '2026-12-28'), 1);   // not a missed bath
assert.deepStrictEqual(c.nextBaths(s, '2026-12-28'), ['2026-12-29', '2026-12-31', '2027-01-02']);
drop(s, '2026-12-29');
assert.strictEqual(week(s), '--x-x--x-x');                   // skipped again on Tuesday
s = make(); u = drop(s, '2026-12-28'); c.undoMove(s, u);
assert.strictEqual(week(s), 'x-x-x--x-x'); assert.deepStrictEqual(s.days, {});
// Monday forgotten, bath added on Tuesday: Monday's frozen plan gives way too, and comes back on undo
s = make(); c.freeze(s, '2026-12-29');
assert.ok(c.forgotten(s, '2026-12-29') && !c.forgotten(s, '2026-12-30') && !c.forgotten({ ...s, asked: '2026-12-29' }, '2026-12-29'));
u = put(s, '2026-12-29');
assert.strictEqual(week(s, '2026-12-29'), '-x-x-x-x-x');
c.undoMove(s, u); assert.strictEqual(week(s, '2026-12-29'), 'x-x-x--x-x');
// Monday was taken: it stays, the others still move
s = make({ log: { '2026-12-28': { hf: 1 } } }); c.freeze(s, '2026-12-29');
assert.ok(!c.forgotten(s, '2026-12-29'));
put(s, '2026-12-29'); assert.strictEqual(week(s, '2026-12-29'), 'xx-x-x-x-x');
// Friday to Saturday, a skipped Saturday, and Sunday: next week keeps its usual days
s = make(); drop(s, '2027-01-01'); assert.strictEqual(week(s), 'x-x--x-x-x');
drop(s, '2027-01-02'); assert.strictEqual(week(s), 'x-x----x-x');
assert.deepStrictEqual(c.nextBaths(s, '2027-01-02'), ['2027-01-04']);
s = make(); put(s, '2027-01-03'); assert.strictEqual(week(s), 'x-x-x-xx-x');
// other wash days keep their own gap, a named shampoo moves as itself, other edits change no days
s = make({ washDays: [1, 4] }); drop(s, '2026-12-28'); assert.strictEqual(week(s), '-x--x--x--');
s = make({ mode: 'own', week: { 1: ['ad', 'se'] } }); drop(s, '2026-12-28');
assert.deepStrictEqual([c.planned(s, '2026-12-28'), c.planned(s, '2026-12-29')], [['se'], ['ad']]);
s = make(); c.changeDay(s, '2026-12-28', ['ad']); assert.deepStrictEqual(Object.keys(s.days), ['2026-12-28']);
console.log('all routine rules ok');
