/* Canada 2026 (outside Quebec). Sources: CRA tax rates and brackets 2026;
 * TaxTips.ca 2026 non-refundable credits; BDO Tax Facts 2026 (CPP/EI);
 * TaxTips Ontario 2026 surtax. */
(function (P) {
  const { bracketTax, pos } = P;

  // brackets, basic personal amount, optional BPA phase-out [from, to, min]
  const prov = {
    AB: { name: 'Alberta', b: [[0, .08], [61200, .10], [154259, .12], [185111, .13], [246813, .14], [370220, .15]], bpa: 22769 },
    BC: { name: 'British Columbia', b: [[0, .056], [50363, .077], [100728, .105], [115648, .1229], [140430, .147], [190405, .168], [265545, .205]], bpa: 13216 },
    MB: { name: 'Manitoba', b: [[0, .108], [47564, .1275], [101200, .174]], bpa: 15780, phase: [200000, 400000, 0] },
    NB: { name: 'New Brunswick', b: [[0, .094], [52333, .14], [104666, .16], [193861, .195]], bpa: 13664 },
    NL: { name: 'Newfoundland and Labrador', b: [[0, .087], [44678, .145], [89354, .158], [159528, .178], [223340, .198], [285319, .208], [570638, .213], [1141275, .218]], bpa: 11188 },
    NS: { name: 'Nova Scotia', b: [[0, .0879], [30995, .1495], [61991, .1667], [97417, .175], [157124, .21]], bpa: 11932 },
    NT: { name: 'Northwest Territories', b: [[0, .059], [53003, .086], [106009, .122], [172346, .1405]], bpa: 18198 },
    NU: { name: 'Nunavut', b: [[0, .04], [55801, .07], [111602, .09], [181439, .115]], bpa: 19659 },
    ON: { name: 'Ontario', b: [[0, .0505], [53891, .0915], [107785, .1116], [150000, .1216], [220000, .1316]], bpa: 12989,
      surtax: [[5818, .20], [7446, .36]], healthPremium: true },
    PE: { name: 'Prince Edward Island', b: [[0, .095], [33928, .1347], [65820, .166], [106890, .1762], [142520, .19], [200000, .20]], bpa: 15000 },
    SK: { name: 'Saskatchewan', b: [[0, .105], [54532, .125], [155805, .145]], bpa: 20381 },
    YT: { name: 'Yukon', b: [[0, .064], [58523, .09], [117045, .109], [181440, .128], [500000, .15]], bpa: 'federal', cea: true },
  };

  const years = {
    '2026': {
      label: '2026 (calendar year)',
      fed: [[0, .14], [58523, .205], [117045, .26], [181440, .29], [258482, .33]],
      bpa: { max: 16452, min: 14829, from: 181440, to: 258482 },
      cea: 1501,
      cpp: { rate: .0595, baseRate: .0495, exempt: 3500, ympe: 74600, yampe: 85000, rate2: .04 },
      ei: { rate: .0163, max: 68900 },
      prov,
    },
  };

  function phase(income, max, min, from, to) {
    if (income <= from) return max;
    if (income >= to) return min;
    return max - (max - min) * (income - from) / (to - from);
  }

  // Ontario Health Premium, fixed schedule
  function ohp(t) {
    if (t <= 20000) return 0;
    if (t <= 36000) return Math.min(300, .06 * (t - 20000));
    if (t <= 48000) return Math.min(450, 300 + .06 * (t - 36000));
    if (t <= 72000) return Math.min(600, 450 + .25 * (t - 48000));
    if (t <= 200000) return Math.min(750, 600 + .25 * (t - 72000));
    return Math.min(900, 750 + .25 * (t - 200000));
  }

  P.register({
    id: 'ca',
    name: 'Canada',
    currency: 'CAD',
    locale: 'en-CA',
    defaultYear: '2026',
    years,
    defaultHours: 37.5,
    verified: '2026-12-12',
    official: ['CRA payroll deductions calculator', 'https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-businesses/payroll-deductions-online-calculator.html'],
    sources: [
      ['CRA tax rates 2026', 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html'],
      ['TaxTips 2026 credits', 'https://www.taxtips.ca/nrcredits/tax-credits-2026.htm'],
      ['BDO Tax Facts 2026 (CPP, EI)', 'https://www.bdo.ca/getmedia/a7f6cef3-e48c-475c-964c-3a5c92af9726/Tax-Facts-2026.pdf'],
    ],
    regions: Object.entries(prov).map(([k, p]) => [k, p.name]),
    defaultRegion: 'ON',
    options: [
      { id: 'rrsp', label: 'RRSP contributions (per year)', type: 'money', default: 0 },
    ],
    calc(G, o, R, region) {
      const p = R.prov[region] || R.prov.ON;
      const c = R.cpp;
      const pensionable = pos(Math.min(G, c.ympe) - c.exempt);
      const cpp = c.rate * pensionable;
      const cppBase = c.baseRate * pensionable; // credit-eligible part
      const cpp2 = c.rate2 * pos(Math.min(G, c.yampe) - c.ympe);
      const ei = R.ei.rate * Math.min(G, R.ei.max);
      const rrsp = Math.min(pos(+o.rrsp || 0), G);
      const taxable = pos(G - rrsp - (cpp - cppBase) - cpp2);

      const fRate = R.fed[0][1];
      const fbpa = phase(taxable, R.bpa.max, R.bpa.min, R.bpa.from, R.bpa.to);
      const fedCredits = fbpa + cppBase + ei + Math.min(R.cea, G);
      const fed = pos(bracketTax(taxable, R.fed) - fRate * fedCredits);

      const pRate = p.b[0][1];
      let pbpa = p.bpa === 'federal' ? fbpa : p.bpa;
      if (p.phase) pbpa = phase(taxable, p.bpa, p.phase[2], p.phase[0], p.phase[1]);
      const provCredits = pbpa + cppBase + ei + (p.cea ? Math.min(R.cea, G) : 0);
      let provTax = pos(bracketTax(taxable, p.b) - pRate * provCredits);
      if (p.surtax) provTax += p.surtax.reduce((s, [from, r]) => s + r * pos(provTax - from), 0);
      const items = [];
      if (rrsp) items.push({ key: 'rrsp', label: 'RRSP', amount: rrsp, kind: 'deduction' });
      items.push({ key: 'tax', label: 'Federal income tax', amount: fed, kind: 'tax' });
      items.push({ key: 'prov', label: p.name + ' income tax', amount: provTax, kind: 'tax' });
      if (p.healthPremium) items.push({ key: 'ohp', label: 'Ontario Health Premium', amount: ohp(taxable), kind: 'levy' });
      items.push({ key: 'cpp', label: 'CPP', amount: cpp + cpp2, kind: 'levy' });
      items.push({ key: 'ei', label: 'EI', amount: ei, kind: 'levy' });
      return {
        base: G,
        taxable,
        items,
        working: {
          schedule: R.fed, income: taxable,
          steps: [
            ['Taxable income (after RRSP and enhanced CPP)', taxable],
            ['Federal tax from the brackets', bracketTax(taxable, R.fed)],
            ['Federal credits at 14% (basic personal amount, CPP, EI, employment amount)', -(bracketTax(taxable, R.fed) - fed)],
            [p.name + ' tax from its brackets, less credits at ' + (pRate * 100).toFixed(2) + '%' + (p.surtax ? ', plus surtax' : ''), provTax],
          ],
        },
        employer: [{ key: 'ecpp', label: 'Employer CPP + EI', amount: cpp + cpp2 + ei * 1.4 }],
        notes: [
          'Quebec is not supported yet. Low-income provincial reductions (e.g. Ontario, BC) are not applied.',
        ],
      };
    },
  });
})(typeof module !== 'undefined' && module.exports ? require('../engine') : window.PayCalc);
