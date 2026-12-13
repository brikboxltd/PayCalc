// Run: node test/payslip.test.js
const P = require('../src/engine');
require('../src/au/awards');
require('../src/au/payslip');
const S = P.payslip.au;
let fail = 0;
function eq(name, got, want, tol = 0.005) {
  const ok = Math.abs(got - want) <= tol;
  if (!ok) fail++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + ': ' + got + (ok ? '' : ' (want ' + want + ')'));
}
function is(name, got, want) {
  const ok = got === want;
  if (!ok) fail++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + ': ' + got + (ok ? '' : ' (want ' + want + ')'));
}

// Schedule 1 coefficients must join up at each threshold (catches a mistyped a or b).
for (const [scale, rows] of Object.entries(S.SCHEDULE1['2026-27'].scales)) {
  for (let i = 0; i + 1 < rows.length; i++) {
    const [x, a1, b1] = rows[i], [, a2, b2] = rows[i + 1];
    const left = a1 == null ? 0 : a1 * x - b1, right = a2 * x - b2;
    eq(`scale ${scale} joins at $${x}`, right, left, 0.5);
  }
}

// Withholding, hand-worked from the ATO formula y = a*x - b, x = whole dollars + 0.99.
const W = (amt, o) => S.withholding(amt, Object.assign({ period: 'week' }, o)).amount;
eq('weekly $1,000 scale 2', W(1000), 138);                          // 0.3227*1000.99 - 185.1935 = 137.83
eq('weekly $1,000.75 ignores cents', W(1000.75), 138);
eq('weekly $1,000 no tax-free threshold', W(1000, { taxFree: false }), 249); // 0.32*1000.99 - 71.6508 = 248.67
eq('weekly $350 scale 2 nil', W(350), 0);
eq('weekly $500 scale 2', W(500), 21);                              // 0.15*500.99 - 54.3462 = 20.80
eq('weekly $1,000 foreign resident', W(1000, { residency: 'foreign' }), 300); // 0.30*1000.99 - 0.30 = 300.00
eq('weekly $4,000 scale 2 top rate', W(4000), 1225);                // 0.47*4000.99 - 655.7704 = 1224.70
eq('weekly $1,000 no TFN', W(1000.6, { tfn: false }), 470);
eq('fortnightly $2,000', W(2000, { period: 'fortnight' }), 276);    // weekly 138 x 2
eq('fortnightly $2,001 halves then drops cents', W(2001, { period: 'fortnight' }), 276);
// Monthly: 5000*3/13 = 1153.846 -> 1153.99; y = 0.3227*1153.99 - 185.1935 = 187.20 -> 187; 187*13/3 = 810.33 -> 810
eq('monthly $5,000', W(5000, { period: 'month' }), 810);
eq('monthly 33 cents rule', S.weeklyEarnings(4333.33, 'month'), 1000.99); // 4333.34*3/13 = 1000.0015

// Award minimums
const A = (id, a) => S.awardMinimum(id, a);
let m = A('retail', { classification: 'l1', employment: 'ft', hours: { ord: 38 } });
eq('retail L1 38h = weekly rate', m.total, 1056.78); // 27.81 x 38 (award weekly $1,056.80 is the rounded figure)
m = A('retail', { classification: 'l1', employment: 'casual', hours: { sat: 8, sun: 4 } });
eq('retail L1 casual Sat rate', m.rows[0].rate, 41.72);             // 27.81 x 1.5 = 41.715
eq('retail L1 casual Sun rate', m.rows[1].rate, 48.67);             // 27.81 x 1.75 = 48.6675
m = A('retail', { classification: 'l1', employment: 'casual', junior: '17', hours: { ord: 10 } });
eq('retail junior 17 casual', m.ordinaryRate, 20.86);               // 27.81 x 0.6 = 16.69; x 1.25 = 20.86
m = A('retail', { classification: 'l5', employment: 'ft', junior: '17', hours: { ord: 1 } });
eq('retail junior % not applied above level 3', m.ordinaryRate, 30.66);
m = A('hospitality', { classification: 'l2', employment: 'ft', hours: { eve: 4, night: 2 } });
eq('hospo evening loading', m.rows[0].rate, 30.03);                 // 27.08 + 2.95
eq('hospo night loading', m.rows[1].rate, 31.50);                   // 27.08 + 4.42
m = A('clerks', { classification: 'l1y1', employment: 'ft', hours: { ord: 38, ot1: 2 } });
eq('clerks total', m.total, 1024.86 + 80.92);                       // 26.97*38 + 40.46*2
eq('clerks OTE excludes overtime', m.ote, 1024.86);

// Whole-payslip checks
let r = S.check({ period: 'week', gross: 1056.78, tax: 156, superPaid: 126.81, net: 900.78,
  award: { id: 'retail', classification: 'l1', employment: 'ft', hours: { ord: 38 }, rate: 27.81 } });
const st = (id) => (r.checks.find((c) => c.id === id) || {}).status;
is('correct payslip: tax', st('tax'), 'ok');
is('correct payslip: super', st('super'), 'ok');
is('correct payslip: award', st('award'), 'ok');
is('correct payslip: rate', st('rate'), 'ok');
is('correct payslip: net', st('net'), 'ok');
eq('expected tax $1,056.78', r.withholding.amount, 156);           // 0.3227*1056.99 - 185.1935 = 155.89
r = S.check({ period: 'week', gross: 1000, tax: 120, superPaid: 100,
  award: { id: 'retail', classification: 'l1', employment: 'casual', hours: { ord: 20, sun: 8 }, rate: 30 } });
is('underpaid casual: tax low', st('tax'), 'fail');
is('underpaid casual: super short', st('super'), 'fail');
is('underpaid casual: rate below minimum', st('rate'), 'fail');   // casual min 34.76
is('underpaid casual: hours short', st('award'), 'fail');          // 20*34.76 + 8*48.67 = 1084.56
r = S.check({ period: 'week', gross: 1500, overtimePay: 300, tax: 300, superPaid: 144 });
eq('super on OTE only', r.sgDue, 144);
is('super ok excluding overtime', st('super'), 'ok');
r = S.check({ period: 'week', gross: 1500, tax: 400, help: true });
is('higher tax with HELP is info', st('tax'), 'info');
r = S.check({ period: 'week', gross: 1000, sacrifice: 100, superPaid: 108 });
is('sacrifice must not reduce SG', st('super'), 'fail');

console.log(fail ? fail + ' failed' : 'all passed');
process.exit(fail ? 1 : 0);
