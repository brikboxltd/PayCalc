/* New Zealand 2026-27. Sources: IRD tax rates; IRD ACC earners' levy 2026-27;
 * KiwiSaver default rates from 1 April 2026; IRD student loan threshold. */
(function (P) {
  const { bracketTax, pos } = P;

  const years = {
    '2026-27': {
      label: '2026–27 (1 Apr 2026 – 31 Mar 2027)',
      brackets: [[0, .105], [15600, .175], [53500, .30], [78100, .33], [180000, .39]],
      acc: { rate: .0175, max: 156641 },
      loan: { threshold: 24128, rate: .12 },
      ietc: { from: 24000, full: 66000, to: 70000, amount: 520, abate: .13 },
      employerKs: .035,
    },
  };

  P.register({
    id: 'nz',
    name: 'New Zealand',
    currency: 'NZD',
    locale: 'en-NZ',
    defaultYear: '2026-27',
    years,
    defaultHours: 40,
    verified: '2026-12-12',
    official: ['Inland Revenue', 'https://www.ird.govt.nz/'],
    sources: [
      ['IRD ACC earners’ levy rates', 'https://www.ird.govt.nz/income-tax/income-tax-for-individuals/acc-clients-and-carers/acc-earners-levy-rates'],
      ['NZ tax rates 2026–27', 'https://nztax.tools/tax-rates/'],
    ],
    options: [
      { id: 'ks', label: 'KiwiSaver', type: 'select', default: '3.5',
        choices: [['0', 'Not a member'], ['3', '3%'], ['3.5', '3.5% (default)'], ['4', '4%'], ['6', '6%'], ['8', '8%'], ['10', '10%']] },
      { id: 'loan', label: 'Student loan', type: 'check', default: false },
      { id: 'ietc', label: 'Independent earner tax credit (ME code)', type: 'check', default: false },
    ],
    calc(G, o, R) {
      const steps = [['Tax from the brackets', bracketTax(G, R.brackets)]];
      let tax = bracketTax(G, R.brackets);
      if (o.ietc) {
        const e = R.ietc;
        const c = G < e.from || G > e.to ? 0 : G <= e.full ? e.amount : pos(e.amount - e.abate * (G - e.full));
        tax = pos(tax - c);
        steps.push(['Independent earner tax credit', -c]);
      }
      const ksRate = (+o.ks || 0) / 100;
      const items = [
        { key: 'tax', label: 'PAYE income tax', amount: tax, kind: 'tax' },
        { key: 'acc', label: 'ACC earners’ levy', amount: R.acc.rate * Math.min(G, R.acc.max), kind: 'levy' },
      ];
      if (ksRate) items.push({ key: 'ks', label: 'KiwiSaver', amount: G * ksRate, kind: 'deduction' });
      if (o.loan) items.push({ key: 'loan', label: 'Student loan', amount: R.loan.rate * pos(G - R.loan.threshold), kind: 'deduction' });
      return {
        base: G,
        taxable: G,
        items,
        employer: ksRate ? [{ key: 'eks', label: 'Employer KiwiSaver (before ESCT)', amount: G * R.employerKs }] : [],
        working: { schedule: R.brackets, income: G, steps: steps.concat([['ACC levy: 1.75% up to $' + R.acc.max.toLocaleString('en-NZ'), R.acc.rate * Math.min(G, R.acc.max)]]) },
        notes: ['Assumes tax code M (main job, no secondary income).'],
      };
    },
  });
})(typeof module !== 'undefined' && module.exports ? require('../engine') : window.PayCalc);
