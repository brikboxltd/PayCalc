/* Australia. Sources: ATO individual income tax rates; ATO study and training
 * loan repayment thresholds; ATO Medicare levy reduction for low-income earners;
 * ATO Medicare levy surcharge thresholds. Super guarantee 12% from 1 July 2025. */
(function (P) {
  const { bracketTax, pos } = P;

  const common = {
    medicare: { rate: 0.02, lower: 28011, upper: 35013 }, // 2025-26 singles; 2026-27 not yet published
    mls: [[0, 0], [105000, 0.01], [123000, 0.0125], [164000, 0.015]], // whole-income rate, singles
    lito: { max: 700, t1: 37500, t2: 45000, mid: 325, t3: 66667 },
    superRate: 0.12,
    nonResident: [[0, 0.30], [135000, 0.37], [190000, 0.45]],
  };

  const years = {
    '2026-27': Object.assign({}, common, {
      label: '2026–27 (1 Jul 2026 – 30 Jun 2027)',
      resident: [[0, 0], [18200, 0.15], [45000, 0.30], [135000, 0.37], [190000, 0.45]],
      whm: [[0, 0.15], [45000, 0.30], [135000, 0.37], [190000, 0.45]],
      help: { t1: 69528, t2: 129717, base2: 9028, t3: 186050 },
    }),
    '2025-26': Object.assign({}, common, {
      label: '2025–26 (1 Jul 2025 – 30 Jun 2026)',
      resident: [[0, 0], [18200, 0.16], [45000, 0.30], [135000, 0.37], [190000, 0.45]],
      whm: [[0, 0.15], [45000, 0.30], [135000, 0.37], [190000, 0.45]],
      help: { t1: 67000, t2: 125000, base2: 8700, t3: 179285 },
    }),
  };

  function lito(t, l) {
    if (t <= l.t1) return l.max;
    if (t <= l.t2) return l.max - 0.05 * (t - l.t1);
    if (t <= l.t3) return pos(l.mid - 0.015 * (t - l.t2));
    return 0;
  }

  function medicare(t, m) {
    if (t <= m.lower) return 0;
    return Math.min(m.rate * t, 0.1 * (t - m.lower));
  }

  function help(ri, h) {
    if (ri <= h.t1) return 0;
    if (ri <= h.t2) return 0.15 * (ri - h.t1);
    if (ri <= h.t3) return h.base2 + 0.17 * (ri - h.t2);
    return 0.10 * ri;
  }

  P.register({
    id: 'au',
    name: 'Australia',
    currency: 'AUD',
    locale: 'en-AU',
    defaultYear: '2026-27',
    years,
    defaultHours: 38,
    verified: '2026-12-12',
    official: ['ATO calculators', 'https://www.ato.gov.au/calculators-and-tools'],
    sources: [
      ['ATO resident tax rates', 'https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents'],
      ['ATO study loan thresholds', 'https://www.ato.gov.au/tax-rates-and-codes/study-and-training-support-loans-rates-and-repayment-thresholds'],
      ['ATO Medicare levy reduction', 'https://www.ato.gov.au/individuals-and-families/medicare-and-private-health-insurance/medicare-levy/medicare-levy-reduction/medicare-levy-reduction-for-low-income-earners'],
      ['ATO Medicare levy surcharge', 'https://www.ato.gov.au/individuals-and-families/medicare-and-private-health-insurance/medicare-levy-surcharge/medicare-levy-surcharge-income,-thresholds-and-rates'],
    ],
    options: [
      { id: 'residency', label: 'Residency', type: 'select', default: 'resident',
        choices: [['resident', 'Australian resident'], ['nonresident', 'Foreign resident'], ['whm', 'Working holiday maker']] },
      { id: 'superIncluded', label: 'Salary includes super', type: 'check', default: false },
      { id: 'superRate', label: 'Super guarantee rate', type: 'percent', default: 12 },
      { id: 'sacrifice', label: 'Salary sacrifice to super (per year)', type: 'money', default: 0 },
      { id: 'help', label: 'HELP / study loan debt', type: 'check', default: false },
      { id: 'privateHealth', label: 'Private hospital cover', type: 'check', default: true,
        help: 'Without it, the Medicare levy surcharge applies above $105,000.' },
    ],
    calc(G, o, R) {
      const sr = (o.superRate ?? 12) / 100;
      const cash = o.superIncluded ? G / (1 + sr) : G;
      const sac = Math.min(pos(+o.sacrifice || 0), cash);
      const taxable = cash - sac;
      const resident = o.residency === 'resident';
      const sched = resident ? R.resident : o.residency === 'whm' ? R.whm : R.nonResident;

      const gross = bracketTax(taxable, sched);
      const offset = resident ? Math.min(gross, lito(taxable, R.lito)) : 0;
      const tax = gross - offset;
      const steps = [];
      if (o.superIncluded) steps.push(['Package includes super, so cash salary is package ÷ ' + (1 + sr).toFixed(2), cash]);
      if (sac) steps.push(['Salary sacrifice lowers taxable income', -sac]);
      steps.push(['Taxable income', taxable], ['Tax from the brackets', gross]);
      if (offset) steps.push(['Low income tax offset', -offset]);
      if (resident) steps.push(['Medicare levy: 2% of taxable income, phased in from $' + R.medicare.lower.toLocaleString('en-AU'), medicare(taxable, R.medicare)]);
      const items = [];
      if (sac) items.push({ key: 'sac', label: 'Salary sacrifice to super', amount: sac, kind: 'deduction' });
      items.push({ key: 'tax', label: 'Income tax', amount: tax, kind: 'tax' });
      if (resident) items.push({ key: 'medicare', label: 'Medicare levy', amount: medicare(taxable, R.medicare), kind: 'levy' });
      const mlsIncome = taxable + sac;
      if (resident && !o.privateHealth) {
        let rate = 0;
        for (const [from, r] of R.mls) if (mlsIncome > from) rate = r;
        if (rate) items.push({ key: 'mls', label: 'Medicare levy surcharge', amount: rate * mlsIncome, kind: 'levy' });
      }
      if (o.help) items.push({ key: 'help', label: 'HELP repayment', amount: help(taxable + sac, R.help), kind: 'deduction' });

      return {
        base: cash,
        taxable,
        items: items.filter((i) => i.amount > 0 || i.key === 'tax'),
        employer: [{ key: 'super', label: 'Super (employer + sacrifice)', amount: cash * sr + sac }],
        working: { schedule: sched, income: taxable, steps },
        notes: [
          'Medicare levy low-income thresholds use the latest published (2025–26) figures.',
          'Pay-as-you-go withholding can differ slightly from your end-of-year tax.',
        ],
      };
    },
  });
})(typeof module !== 'undefined' && module.exports ? require('../engine') : window.PayCalc);
