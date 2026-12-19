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
assert.strictEqual(n.morning[5][1], 'ad: x\nsp: x');
assert.strictEqual(n.morning[2][1], 'sp: 3');
assert.strictEqual(n.night[1][1], 'se: x');
st.products[3].ml = 30;
assert.strictEqual(c.low(st).length, 0);
st.products[3].ml = 8;                                     // 1.5 used, 6.5 left
assert.strictEqual(c.low(st)[0].id, 'se');
assert.ok(c.notices(st, '2026-12-23').morning[2][1].includes('Running low: se'));
console.log('all routine rules ok');
