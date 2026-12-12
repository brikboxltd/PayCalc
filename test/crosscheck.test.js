// Cross-check PayCalc against independent reference figures (PolicyEngine, open-source
// tax models) for many salaries. Fails if any figure is off by more than $1, except the
// documented known differences below. Regenerate fixtures with tools/policyengine_refs.py.
const P = require('../src/engine');
for (const c of ['uk', 'us']) require('../src/countries/' + c);
const item = (r, k) => (r.items.find((i) => i.key === k) || { amount: 0 }).amount;
const TOL = 1;

// Known differences, each with a reason. Keep this list short and explained.
const KNOWN = {
  'US CA 20000 state': 'California refundable low-income credits (CalEITC) are not modelled',
  'US NY 20000 state': 'New York household credit for low incomes is not modelled',
  'US MN 20000 state': 'Minnesota refundable working-family credit is not modelled',
  'US NJ 75000 state': 'rounding inside the reference model (about $2)',
  'US NJ 120000 state': 'rounding inside the reference model (about $2)',
  'US NJ 250000 state': 'rounding inside the reference model (about $2)',
  'US OR 20000 state': 'Oregon federal-tax subtraction is approximated',
  'US OR 45000 state': 'Oregon federal-tax subtraction is approximated',
  'US OR 75000 state': 'Oregon federal-tax subtraction is approximated',
  'US OR 120000 state': 'Oregon federal-tax subtraction is approximated',
  'US CA 250000 federal': 'reference itemizes California tax before the $158 exemption credit (about $51)',
  'US MN 250000 state': 'Minnesota high-income adjustment not modelled (about $17)',
};

let checked = 0, failed = 0, known = 0;
function check(id, got, want) {
  checked++;
  const off = got - want;
  if (Math.abs(off) <= TOL) return;
  if (KNOWN[id]) { known++; console.log(`known ${id}: off by ${off.toFixed(2)} (${KNOWN[id]})`); return; }
  failed++;
  console.log(`FAIL  ${id}: PayCalc ${got.toFixed(2)} vs reference ${want.toFixed(2)}`);
}

for (const f of require('./fixtures/uk.json')) {
  const r = P.calculate({ country: 'uk', gross: f.gross, region: f.region, options: { pension: 0 } });
  check(`UK ${f.region} ${f.gross} tax`, item(r, 'tax'), f.income_tax);
  check(`UK ${f.region} ${f.gross} NI`, item(r, 'ni'), f.ni);
}
for (const f of require('./fixtures/us.json')) {
  const r = P.calculate({ country: 'us', gross: f.gross, region: f.state, options: { k401: 0 } });
  const id = `US ${f.state} ${f.gross}`;
  check(id + ' federal', item(r, 'tax'), f.federal);
  check(id + ' state', item(r, 'state'), f.state_tax);
  check(id + ' social security', item(r, 'ss'), f.ss);
  // The reference reports the 0.9% Additional Medicare Tax separately, so add it here.
  check(id + ' medicare', item(r, 'med'), f.medicare + 0.009 * Math.max(0, f.gross - 200000));
}
console.log(`${checked} figures checked, ${known} known differences, ${failed} failed`);
process.exit(failed ? 1 : 0);
