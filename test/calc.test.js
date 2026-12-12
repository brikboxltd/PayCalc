// Run: node test/calc.test.js
const P = require('../src/engine');
for (const c of ['au', 'uk', 'us', 'ca', 'nz']) require('../src/countries/' + c);
let fail = 0;
const item = (r, k) => (r.items.find((i) => i.key === k) || { amount: 0 }).amount;
function eq(name, got, want, tol = 0.51) {
  const ok = Math.abs(got - want) <= tol;
  if (!ok) fail++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + ': ' + got.toFixed(2) + (ok ? '' : ' (want ' + want + ')'));
}
const calc = (country, gross, options = {}, extra = {}) => P.calculate(Object.assign({ country, gross, options }, extra));

// Australia: ATO rates 2026-27 and 2025-26
let r = calc('au', 100000, { privateHealth: true });
eq('AU 26-27 $100k income tax', item(r, 'tax'), 20520);
eq('AU 26-27 $100k medicare', item(r, 'medicare'), 2000);
r = calc('au', 100000, {}, { year: '2025-26' });
eq('AU 25-26 $100k income tax', item(r, 'tax'), 20788);
r = calc('au', 40000);
eq('AU $40k tax after LITO', item(r, 'tax'), 0.15 * 21800 - (700 - 0.05 * 2500));
eq('AU $30k medicare shade-in', item(r = calc('au', 30000), 'medicare'), 0.1 * (30000 - 28011));
eq('AU $100k HELP', item(calc('au', 100000, { help: true }), 'help'), 0.15 * (100000 - 69528));
eq('AU $200k HELP 10% of total', item(calc('au', 200000, { help: true }), 'help'), 20000);
eq('AU MLS $120k no cover', item(calc('au', 120000, { privateHealth: false }), 'mls'), 1200);
r = calc('au', 112000, { superIncluded: true });
eq('AU package incl super base', r.base, 100000);
eq('AU nonresident $50k', item(calc('au', 50000, { residency: 'nonresident' }), 'tax'), 15000);

// UK 2026/27
r = calc('uk', 50000, { pension: 0 });
eq('UK £50k tax', item(r, 'tax'), 7486);
eq('UK £50k NI', item(r, 'ni'), 2994.4);
eq('UK £120k tax (PA taper)', item(calc('uk', 120000, { pension: 0 }), 'tax'), 39432);
eq('UK £60k NI', item(calc('uk', 60000, { pension: 0 }), 'ni'), 3016 + 194.6);
eq('UK Scot £30k tax', item(calc('uk', 30000, { pension: 0 }, { region: 'scotland' }), 'tax'),
  3967 * .19 + (16956 - 3967) * .20 + (30000 - 12570 - 16956) * .21);
eq('UK plan 2 £40k', item(calc('uk', 40000, { pension: 0, loan: 'plan2' }), 'loan'), 0.09 * (40000 - 29385));

// US 2026
r = calc('us', 100000, { k401: 0 }, { region: 'TX' });
eq('US $100k single fed tax', item(r, 'tax'), 13170);
eq('US $100k SS', item(r, 'ss'), 6200);
eq('US $100k medicare', item(r, 'med'), 1450);
eq('US $300k SS capped', item(calc('us', 300000, { k401: 0 }), 'ss'), 0.062 * 184500);
eq('US $300k medicare + addl', item(calc('us', 300000, { k401: 0 }), 'med'), 4350 + 900);
eq('US CA $100k state', item(calc('us', 100000, { k401: 0 }, { region: 'CA' }), 'state'),
  P.bracketTax(100000 - 5540, P.countries.us.years['2026'].states.CA.b) - 153);
eq('US IL $100k state', item(calc('us', 100000, { k401: 0 }, { region: 'IL' }), 'state'), 0.0495 * (100000 - 2925));
eq('US MFJ $100k fed', item(calc('us', 100000, { k401: 0, filing: 'mfj' }), 'tax'), 2480 + 0.12 * (67800 - 24800));

// Canada 2026, Ontario $60,000
r = calc('ca', 60000, {}, { region: 'ON' });
const cpp = 0.0595 * (60000 - 3500), ei = 0.0163 * 60000, base = 0.0495 * (60000 - 3500);
const taxable = 60000 - (cpp - base);
eq('CA $60k CPP', item(r, 'cpp'), cpp);
eq('CA $60k EI', item(r, 'ei'), ei);
eq('CA $60k federal', item(r, 'tax'),
  0.14 * 58523 + 0.205 * (taxable - 58523) - 0.14 * (16452 + base + ei + 1501));
eq('CA $60k ON', item(r, 'prov'), 0.0505 * 53891 + 0.0915 * (taxable - 53891) - 0.0505 * (12989 + base + ei));
eq('CA $60k OHP', item(r, 'ohp'), 600);
eq('CA CPP max', item(calc('ca', 200000), 'cpp'), 4230.45 + 416);

// New Zealand 2026-27
r = calc('nz', 60000, { ks: '3.5' });
eq('NZ $60k tax', item(r, 'tax'), 10220.5);
eq('NZ $60k ACC', item(r, 'acc'), 1050);
eq('NZ $60k KiwiSaver', item(r, 'ks'), 2100);
eq('NZ $50k IETC', item(calc('nz', 50000, { ietc: true, ks: '0' }), 'tax'),
  1638 + 0.175 * (50000 - 15600) - 520);

// Marginal rate sanity
eq('AU marginal $100k', P.marginal({ country: 'au', gross: 100000 }) * 100, 32, 0.6);
console.log(fail ? fail + ' failed' : 'all passed');
process.exit(fail ? 1 : 0);
