/* United Kingdom 2026/27. Sources: GOV.UK income tax rates and allowances;
 * LITRG tax and NIC rates 2026/27 (incl. Scottish bands); HMRC student loan
 * thresholds 2026/27. Thresholds frozen to April 2031. */
(function (P) {
  const { bracketTax, pos } = P;

  const years = {
    '2026-27': {
      label: '2026/27 (6 Apr 2026 – 5 Apr 2027)',
      pa: 12570, taperFrom: 100000,
      // Bands apply to taxable income (after the personal allowance).
      ruk: [[0, 0.20], [37700, 0.40], [125140, 0.45]],
      scotland: [[0, 0.19], [3967, 0.20], [16956, 0.21], [31092, 0.42], [62430, 0.45], [125140, 0.48]],
      ni: { pt: 12570, uel: 50270, main: 0.08, upper: 0.02 },
      loans: {
        plan1: [26900, 0.09], plan2: [29385, 0.09], plan4: [33795, 0.09], plan5: [25000, 0.09],
        postgrad: [21000, 0.06],
      },
    },
  };

  P.register({
    id: 'uk',
    name: 'United Kingdom',
    currency: 'GBP',
    locale: 'en-GB',
    defaultYear: '2026-27',
    years,
    defaultHours: 37.5,
    verified: '2026-12-12',
    official: ['HMRC income tax estimator', 'https://www.gov.uk/estimate-income-tax'],
    sources: [
      ['GOV.UK income tax rates', 'https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past'],
      ['LITRG tax and NIC rates 2026/27', 'https://www.litrg.org.uk/resources/tax-and-national-insurance-contribution-rates'],
      ['HMRC student loan collection 2026/27', 'https://www.gov.uk/government/publications/payroll-technical-specifications-student-loans/collection-of-student-loans-from-6-april-2026'],
    ],
    regions: [['ruk', 'England, Wales & NI'], ['scotland', 'Scotland']],
    defaultRegion: 'ruk',
    options: [
      { id: 'pension', label: 'Pension (salary sacrifice) %', type: 'percent', default: 5 },
      { id: 'loan', label: 'Student loan', type: 'select', default: 'none',
        choices: [['none', 'None'], ['plan1', 'Plan 1'], ['plan2', 'Plan 2'], ['plan4', 'Plan 4 (Scotland)'], ['plan5', 'Plan 5']] },
      { id: 'postgrad', label: 'Postgraduate loan', type: 'check', default: false },
      { id: 'employerPension', label: 'Employer pension %', type: 'percent', default: 3 },
    ],
    calc(G, o, R, region) {
      const pension = G * pos(+o.pension || 0) / 100;
      const pay = G - pension; // salary sacrifice reduces tax, NI and loan earnings
      const pa = pos(R.pa - pos(pay - R.taperFrom) / 2);
      const taxable = pos(pay - pa);
      const tax = bracketTax(taxable, region === 'scotland' ? R.scotland : R.ruk);
      const n = R.ni;
      const ni = n.main * pos(Math.min(pay, n.uel) - n.pt) + n.upper * pos(pay - n.uel);
      const items = [];
      if (pension) items.push({ key: 'pension', label: 'Pension', amount: pension, kind: 'deduction' });
      items.push({ key: 'tax', label: 'Income tax', amount: tax, kind: 'tax' });
      items.push({ key: 'ni', label: 'National Insurance', amount: ni, kind: 'levy' });
      if (o.loan && o.loan !== 'none') {
        const [t, r] = R.loans[o.loan];
        items.push({ key: 'loan', label: 'Student loan', amount: r * pos(pay - t), kind: 'deduction' });
      }
      if (o.postgrad) {
        const [t, r] = R.loans.postgrad;
        items.push({ key: 'pg', label: 'Postgraduate loan', amount: r * pos(pay - t), kind: 'deduction' });
      }
      return {
        base: G,
        taxable,
        items,
        employer: [{ key: 'epen', label: 'Employer pension', amount: G * pos(+o.employerPension || 0) / 100 }],
        working: {
          schedule: region === 'scotland' ? R.scotland : R.ruk, income: taxable,
          steps: [
            ...(pension ? [['Pension by salary sacrifice', -pension]] : []),
            ['Personal allowance' + (pa < R.pa ? ' (reduced by £1 for every £2 over £100,000)' : ''), pa],
            ['Taxable income (bands below start after the allowance)', taxable],
            ['National Insurance: 8% from £12,570 to £50,270, 2% above', ni],
          ],
        },
        notes: ['Assumes tax code 1257L, no other income, and pension by salary sacrifice.'],
      };
    },
  });
})(typeof module !== 'undefined' && module.exports ? require('../engine') : window.PayCalc);
