/* United States 2026. Sources: IRS 2026 inflation adjustments (incl. One Big
 * Beautiful Bill amendments); SSA 2026 wage base $184,500; IRS Topic 751;
 * Tax Foundation "State Individual Income Tax Rates and Brackets, 2026"
 * (single-filer figures). */
(function (P) {
  const { bracketTax, pos } = P;

  // State: [name, brackets [[from, rate]], standard deduction, personal exemption, credit]
  // Single-filer figures, applied to every filing status (approximation).
  const S = (name, b, sd = 0, ex = 0, cr = 0) => ({ name, b, sd, ex, cr });
  const flat = (r, from = 0) => (from ? [[0, 0], [from, r]] : [[0, r]]);
  const states = {
    AL: S('Alabama', [[0, .02], [500, .04], [3000, .05]], 3000, 1500),
    AK: S('Alaska', []),
    AZ: S('Arizona', flat(.025), 16100), // follows the federal standard deduction
    AR: S('Arkansas', [[0, .02], [4600, .039]], 2470, 0, 29),
    // FTB Tax News Oct 2026 (official 2026 schedule); 13.3% includes the 1% mental health surcharge over $1m
    CA: S('California', [[0, .01], [11456, .02], [27157, .04], [42861, .06], [59498, .08], [75197, .093], [384109, .103], [460927, .113], [768213, .123], [1000000, .133]], 5900, 0, 158),
    CO: S('Colorado', flat(.044), 16100),
    CT: S('Connecticut', [[0, .02], [10000, .045], [50000, .055], [100000, .06], [200000, .065], [250000, .069], [500000, .0699]], 0, 15000),
    DE: S('Delaware', [[0, 0], [2000, .022], [5000, .039], [10000, .048], [20000, .052], [25000, .0555], [60000, .066]], 3250, 0, 110),
    DC: S('District of Columbia', [[0, .04], [10000, .06], [40000, .065], [60000, .085], [250000, .0925], [500000, .0975], [1000000, .1075]], 16100),
    FL: S('Florida', []),
    GA: S('Georgia', flat(.0499), 15000), // HB 463 (May 2026), retroactive to 1 Jan 2026
    HI: S('Hawaii', [[0, .014], [9600, .032], [14400, .055], [19200, .064], [24000, .068], [36000, .072], [48000, .076], [125000, .079], [175000, .0825], [225000, .09], [275000, .10], [325000, .11]], 4400, 1144),
    ID: S('Idaho', flat(.053, 4811), 16100),
    IL: S('Illinois', flat(.0495), 0, 2925),
    IN: S('Indiana', flat(.0295), 0, 1000),
    IA: S('Iowa', flat(.038), 16100, 0, 40),
    KS: S('Kansas', [[0, .052], [23000, .0558]], 3605, 9160),
    KY: S('Kentucky', flat(.035), 3360),
    LA: S('Louisiana', flat(.03), 12875),
    ME: S('Maine', [[0, .058], [27399, .0675], [64849, .0715]], 8350, 5300),
    MD: S('Maryland', [[0, .02], [1000, .03], [2000, .04], [3000, .0475], [100000, .05], [125000, .0525], [150000, .055], [250000, .0575], [500000, .0625], [1000000, .065]], 3350, 3200),
    MA: S('Massachusetts', [[0, .05], [1083150, .09]], 0, 4400),
    MI: S('Michigan', flat(.0425), 0, 5900),
    MN: S('Minnesota', [[0, .0535], [33310, .068], [109430, .0785], [203150, .0985]], 15300),
    MS: S('Mississippi', flat(.04, 10000), 2300, 6000),
    MO: S('Missouri', [[0, 0], [1348, .02], [2696, .025], [4044, .03], [5392, .035], [6740, .04], [8088, .045], [9436, .047]], 16100),
    MT: S('Montana', [[0, .047], [47500, .0565]], 16100),
    NE: S('Nebraska', [[0, .0246], [4130, .0351], [24760, .0455]], 8850, 0, 176),
    NV: S('Nevada', []),
    NH: S('New Hampshire', []),
    NJ: S('New Jersey', [[0, .014], [20000, .0175], [35000, .035], [40000, .0553], [75000, .0637], [500000, .0897], [1000000, .1075]], 0, 1000),
    NM: S('New Mexico', [[0, .015], [5500, .032], [16500, .043], [33500, .047], [66500, .049], [210000, .059]], 16100),
    NY: S('New York', [[0, .039], [8500, .044], [11700, .0515], [13900, .054], [80650, .059], [215400, .0685], [1077550, .0965], [5000000, .103], [25000000, .109]], 8000),
    NC: S('North Carolina', flat(.0399), 12750),
    ND: S('North Dakota', [[0, 0], [48475, .0195], [244825, .025]], 16100),
    OH: S('Ohio', flat(.0275, 26050), 0, 2400), // see special.OH
    OK: S('Oklahoma', [[0, 0], [3750, .025], [4900, .035], [7200, .045]], 6350, 1000),
    OR: S('Oregon', [[0, .0475], [4550, .0675], [11400, .0875], [125000, .099]], 2910, 0, 256),
    PA: S('Pennsylvania', flat(.0307)),
    RI: S('Rhode Island', [[0, .0375], [82050, .0475], [186450, .0599]], 11200, 5250),
    SC: S('South Carolina', [[0, 0], [3640, .03], [18230, .06]], 8350),
    SD: S('South Dakota', []),
    TN: S('Tennessee', []),
    TX: S('Texas', []),
    UT: S('Utah', flat(.045), 0, 0, 966),
    VT: S('Vermont', [[0, .0335], [49400, .066], [119700, .076], [249700, .0875]], 7650, 5300),
    VA: S('Virginia', [[0, .02], [3000, .03], [5000, .05], [17000, .0575]], 8750, 930),
    WA: S('Washington', []),
    WV: S('West Virginia', [[0, .0222], [10000, .0296], [25000, .0333], [40000, .0444], [60000, .0482]], 0, 2000),
    WI: S('Wisconsin', [[0, .035], [15110, .044], [51950, .053], [332720, .0765]], 13960, 700),
    WY: S('Wyoming', []),
  };

  // State rules that brackets alone can't express. Each returns { taxable?, tax? } adjustments.
  const special = {
    // New York: tax benefit recapture once AGI passes $107,650 (single), phased in over $50,000
    NY: ({ agi }) => {
      const b = states.NY.b, t = pos(agi - states.NY.sd);
      const reg = (x) => bracketTax(x, b);
      let k = 0;
      for (let i = 0; i < b.length; i++) if (t > b[i][0]) k = i;
      let tax = reg(t);
      if (k >= 4 && agi > 107650) {
        const full = b[k][1] * t - reg(t);
        const start = k === 4 ? 107650 : b[k][0];
        const prev = k === 4 ? 0 : b[k - 1][1] * b[k][0] - reg(b[k][0]);
        tax += prev + (full - prev) * Math.min(1, pos(agi - start) / 50000);
      }
      return { tax };
    },
    // Ohio: $332.69 base above $26,050; exemption $2,400 / $2,150 / $1,900 by income
    OH: ({ agi }) => {
      const ex = agi <= 40000 ? 2400 : agi <= 80000 ? 2150 : 1900;
      const t = pos(agi - ex);
      return { tax: t > 26050 ? 332.69 + 0.0275 * (t - 26050) : 0 };
    },
    // Massachusetts: deduct Social Security and Medicare paid, up to $2,000
    MA: ({ fica }) => ({ deduct: Math.min(2000, fica) }),
    // Oregon: subtract federal income tax (capped, phased out from $125k AGI); exemption credit only to $100k AGI
    OR: ({ agi, fed }) => {
      const cap = agi <= 125000 ? 8500 : pos(8500 * (1 - (agi - 125000) / 20000));
      return { deduct: Math.min(fed, cap), credit: agi > 100000 ? 0 : undefined };
    },
  };

  const years = {
    '2026': {
      label: '2026 (calendar year)',
      std: { single: 16100, mfj: 32200, hoh: 24150 },
      brackets: {
        single: [[0, .10], [12400, .12], [50400, .22], [105700, .24], [201775, .32], [256225, .35], [640600, .37]],
        mfj: [[0, .10], [24800, .12], [100800, .22], [211400, .24], [403550, .32], [512450, .35], [768700, .37]],
        hoh: [[0, .10], [17700, .12], [67450, .22], [105700, .24], [201750, .32], [256200, .35], [640600, .37]],
      },
      ss: { rate: 0.062, base: 184500 },
      medicare: { rate: 0.0145, addl: 0.009, addlFrom: { single: 200000, hoh: 200000, mfj: 250000 } },
      ctc: { perChild: 2200, phaseFrom: { single: 200000, hoh: 200000, mfj: 400000 } },
      k401Limit: 24500,
      salt: { cap: 40400, phaseFrom: 505000, rate: 0.30, floor: 10000 },
      payroll: { CA: [['sdi', 'CA SDI', 0.013]] }, // EDD 2026, no wage cap
      states,
    },
  };

  P.register({
    id: 'us',
    name: 'United States',
    currency: 'USD',
    locale: 'en-US',
    defaultYear: '2026',
    years,
    defaultHours: 40,
    verified: '2026-12-12',
    official: ['IRS withholding estimator', 'https://www.irs.gov/individuals/tax-withholding-estimator'],
    sources: [
      ['IRS 2026 inflation adjustments', 'https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill'],
      ['IRS Topic 751 (FICA)', 'https://www.irs.gov/taxtopics/tc751'],
      ['Tax Foundation state rates 2026', 'https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/'],
      ['California FTB 2026 rates', 'https://www.ftb.ca.gov/about-ftb/newsroom/tax-news/2026/10.html'],
      ['California EDD SDI', 'https://edd.ca.gov/en/Payroll_Taxes/Rates_and_Withholding/'],
    ],
    regions: Object.entries(states).map(([k, s]) => [k, s.name]).sort((a, b) => a[1].localeCompare(b[1])),
    defaultRegion: 'TX',
    options: [
      { id: 'filing', label: 'Filing status', type: 'select', default: 'single',
        choices: [['single', 'Single'], ['mfj', 'Married filing jointly'], ['hoh', 'Head of household']] },
      { id: 'k401', label: '401(k) / 403(b) pre-tax %', type: 'percent', default: 5 },
      { id: 'pretax', label: 'Pre-tax health & benefits (per year)', type: 'money', default: 0 },
      { id: 'children', label: 'Children under 17', type: 'number', default: 0 },
    ],
    calc(G, o, R, region) {
      const fs = o.filing || 'single';
      const k401 = Math.min(G * pos(+o.k401 || 0) / 100, R.k401Limit);
      const cafe = Math.min(pos(+o.pretax || 0), G - k401);
      const fica = G - cafe; // 401(k) doesn't reduce FICA wages; section 125 does
      const agi = G - k401 - cafe;
      const ss = R.ss.rate * Math.min(fica, R.ss.base);
      const med = R.medicare.rate * fica + R.medicare.addl * pos(fica - R.medicare.addlFrom[fs]);

      const fedTax = (deduction) => {
        const taxable = pos(agi - deduction);
        let t = bracketTax(taxable, R.brackets[fs]);
        const kids = Math.max(0, Math.floor(+o.children || 0));
        if (kids) t = pos(t - pos(kids * R.ctc.perChild - 50 * Math.ceil(pos(agi - R.ctc.phaseFrom[fs]) / 1000)));
        return { taxable, t };
      };
      // State tax first (Oregon needs federal tax, which only depends on the standard deduction there)
      const st = R.states[region] || { b: [] };
      const sp = special[region] ? special[region]({ agi, fica: ss + med, fed: fedTax(R.std[fs]).t }) : {};
      let stateTax = 0;
      if (sp.tax !== undefined) stateTax = sp.tax;
      else if (st.b.length) {
        const credit = sp.credit !== undefined ? sp.credit : st.cr;
        stateTax = pos(bracketTax(pos(agi - st.sd - st.ex - (sp.deduct || 0)), st.b) - credit);
      }
      // Federal: itemize state income tax (SALT, capped) when it beats the standard deduction
      const S2 = R.salt, saltCap = Math.max(S2.floor, S2.cap - S2.rate * pos(agi - S2.phaseFrom));
      const itemized = Math.min(stateTax, saltCap);
      const { taxable, t: fed } = fedTax(Math.max(R.std[fs], itemized));
      const payroll = (R.payroll[region] || []).map(([key, label, rate]) => ({ key, label, amount: rate * fica, kind: 'levy' }));

      const items = [];
      if (k401) items.push({ key: 'k401', label: '401(k)', amount: k401, kind: 'deduction' });
      if (cafe) items.push({ key: 'cafe', label: 'Pre-tax benefits', amount: cafe, kind: 'deduction' });
      items.push({ key: 'tax', label: 'Federal income tax', amount: fed, kind: 'tax' });
      if (st.b.length) items.push({ key: 'state', label: st.name + ' income tax', amount: stateTax, kind: 'tax' });
      items.push({ key: 'ss', label: 'Social Security', amount: ss, kind: 'levy' });
      items.push({ key: 'med', label: 'Medicare', amount: med, kind: 'levy' });
      items.push(...payroll);
      return {
        base: G,
        taxable,
        items,
        employer: [{ key: 'fica', label: 'Employer FICA', amount: ss + R.medicare.rate * fica }],
        working: {
          schedule: R.brackets[fs], income: taxable,
          steps: [
            ...(k401 || cafe ? [['Pre-tax 401(k) and benefits', -(k401 + cafe)]] : []),
            [itemized > R.std[fs] ? 'Itemized deduction (state income tax, SALT cap)' : 'Standard deduction', -Math.max(R.std[fs], itemized)],
            ['Federal taxable income', taxable],
            ['Social Security: 6.2% up to $' + R.ss.base.toLocaleString('en-US'), ss],
            ['Medicare: 1.45%, plus 0.9% above $' + R.medicare.addlFrom[fs].toLocaleString('en-US'), med],
          ],
        },
        notes: [
          'State tax uses single-filer brackets for every filing status and excludes city or county taxes (e.g. NYC).',
          'Child tax credit is applied against federal tax only; the refundable part is not shown.',
        ],
      };
    },
  });
})(typeof module !== 'undefined' && module.exports ? require('../engine') : window.PayCalc);
