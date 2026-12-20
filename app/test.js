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
console.log('all routine rules ok');
