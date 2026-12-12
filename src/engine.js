/* PayCalc engine: shared helpers and the country registry.
 * Works in the browser (window.PayCalc) and in Node (module.exports).
 * Each country lives in src/countries/<id>.js and calls PayCalc.register().
 */
(function (root) {
  const countries = {};

  /** Progressive tax. brackets = [[from, rate], ...] sorted by `from`. */
  function bracketTax(income, brackets) {
    let tax = 0;
    for (let i = 0; i < brackets.length; i++) {
      const [from, rate] = brackets[i];
      const to = i + 1 < brackets.length ? brackets[i + 1][0] : Infinity;
      if (income <= from) break;
      tax += (Math.min(income, to) - from) * rate;
    }
    return tax;
  }

  /** Rate of the bracket that `income` falls in. */
  function bracketRate(income, brackets) {
    let r = 0;
    for (const [from, rate] of brackets) if (income > from) r = rate;
    return r;
  }

  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const pos = (x) => Math.max(0, x);

  function register(c) {
    countries[c.id] = c;
  }

  /** Annual gross from an amount entered for a given period. */
  function toAnnual(amount, period, work) {
    const hours = work.hoursPerWeek || 38;
    const days = work.daysPerWeek || 5;
    switch (period) {
      case 'hour': return amount * hours * 52;
      case 'day': return amount * days * 52;
      case 'week': return amount * 52;
      case 'fortnight': return amount * 26;
      case 'month': return amount * 12;
      default: return amount;
    }
  }

  const PERIODS = [
    ['year', 'Annually', 1],
    ['month', 'Monthly', 12],
    ['fortnight', 'Fortnightly', 26],
    ['week', 'Weekly', 52],
  ];

  /**
   * Run a calculation.
   * input = { country, year, region, gross (annual), options: {...} }
   * Returns { gross, net, items:[{key,label,amount,kind}], employer:[...], taxable, notes:[] }
   * kind: 'tax' (income tax), 'levy' (social/medicare/NI), 'deduction' (loan, pension) ;
   * employer items are not taken from pay.
   */
  function calculate(input) {
    const c = countries[input.country];
    if (!c) throw new Error('Unknown country ' + input.country);
    const year = input.year && c.years[input.year] ? input.year : c.defaultYear;
    const rules = c.years[year];
    const opts = Object.assign({}, defaultsFor(c), input.options || {});
    const r = c.calc(Math.max(0, +input.gross || 0), opts, rules, input.region || c.defaultRegion);
    const taken = r.items.reduce((s, i) => s + i.amount, 0);
    const net = r.base - taken;
    return Object.assign({ country: c.id, year, currency: c.currency, net, deducted: taken }, r);
  }

  /** Marginal rate: share of the next `step` of gross that goes to deductions. */
  function marginal(input, step) {
    step = step || 100;
    const a = calculate(input);
    const b = calculate(Object.assign({}, input, { gross: (+input.gross || 0) + step }));
    return 1 - (b.net - a.net) / step;
  }

  function defaultsFor(c) {
    const d = {};
    for (const o of c.options || []) d[o.id] = o.default;
    return d;
  }

  const api = { register, countries, calculate, marginal, bracketTax, bracketRate, toAnnual, clamp, pos, PERIODS, defaultsFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PayCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
