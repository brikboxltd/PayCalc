/* Australian payslip checker.
 *
 * Given what a payslip shows, works out what it should show and flags the gaps:
 *   1. PAYG tax withheld, using the ATO Schedule 1 formulas (y = a·x − b).
 *   2. Super guarantee: 12% of ordinary time earnings (overtime excluded).
 *   3. Award minimum pay for the hours worked, from src/au/awards.js.
 *   4. The arithmetic: gross − tax − deductions = net.
 * Everything runs locally: nothing on the payslip leaves the browser.
 */
(function (P) {
  const round2 = (x) => Math.round(x * 100 + 1e-9) / 100;
  // ATO: round to the nearest dollar, 50 cents rounds up, no preliminary rounding to cents.
  const dollar = (y) => Math.floor(y + 0.5 + 1e-9);

  // ATO Schedule 1, coefficients for weekly payments, 2026-27 (published 17 June 2026).
  // Rows: [weekly earnings less than, a, b]. A null a means nothing is withheld.
  const SCHEDULE1 = {
    '2026-27': {
      source: 'https://www.ato.gov.au/tax-rates-and-codes/payg-withholding-schedule-1-statement-of-formulas-for-calculating-amounts-to-be-withheld/coefficients-to-use-in-formulas-for-withholding-from-weekly-payments',
      scales: {
        1: [[188, 0.15, 0.15], [371, 0.2084, 11.0185], [515, 0.179, 0.1066], [932, 0.3227, 74.1674],
          [2246, 0.32, 71.6508], [3303, 0.39, 228.8816], [Infinity, 0.47, 493.1893]],
        2: [[362, null, 0], [538, 0.15, 54.3462], [673, 0.25, 108.2135], [721, 0.17, 54.3473], [865, 0.179, 60.8377],
          [1282, 0.3227, 185.1935], [2596, 0.32, 181.7319], [3653, 0.39, 363.4627], [Infinity, 0.47, 655.7704]],
        3: [[2596, 0.30, 0.30], [3653, 0.37, 181.7308], [Infinity, 0.45, 474.0385]],
        5: [[362, null, 0], [721, 0.15, 54.3462], [865, 0.159, 60.8365], [1282, 0.3027, 185.1923],
          [2596, 0.30, 181.7308], [3653, 0.37, 363.4615], [Infinity, 0.45, 655.7692]],
        6: [[362, null, 0], [721, 0.15, 54.3462], [865, 0.159, 60.8365], [908, 0.3027, 185.1923], [1135, 0.3527, 230.6135],
          [1282, 0.3127, 185.1923], [2596, 0.31, 181.7308], [3653, 0.38, 363.4615], [Infinity, 0.46, 655.7692]],
      },
      noTfn: { resident: 0.47, foreign: 0.45 },
    },
  };

  const SG = {
    rate: 0.12,
    maxBase: 270830, // maximum contribution base 2026-27, annual qualifying earnings
    source: 'https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/what-payments-are-qualifying-earnings/maximum-contributions-base',
  };

  const PERIODS = { week: ['week', 52], fortnight: ['fortnight', 26], month: ['month', 12] };

  /** Weekly withholding y for weekly earnings x (already "whole dollars + 99c"). */
  function weekly(x, rows) {
    for (const [lt, a, b] of rows) if (x < lt) return a == null ? 0 : Math.max(0, dollar(a * x - b));
    return 0;
  }

  /** Weekly earnings as Schedule 1 defines them. */
  function weeklyEarnings(amount, period) {
    if (period === 'fortnight') return Math.floor(amount / 2) + 0.99;
    if (period === 'month') {
      const cents = Math.round(amount * 100) % 100;
      const m = cents === 33 ? amount + 0.01 : amount;
      return Math.floor(round2((m * 3) / 13)) + 0.99;
    }
    return Math.floor(amount) + 0.99;
  }

  /**
   * PAYG withholding for one pay, ATO Schedule 1.
   * o = { period, taxFree (claimed tax-free threshold), residency: 'resident'|'foreign', tfn (true), medicare: 'full'|'half'|'none' exemption }
   */
  function withholding(taxable, o, year) {
    const S = SCHEDULE1[year || '2026-27'];
    const period = o.period || 'week';
    if (o.tfn === false) {
      const rate = o.residency === 'foreign' ? S.noTfn.foreign : S.noTfn.resident;
      return { amount: Math.floor(Math.floor(taxable) * rate), scale: 4 };
    }
    let scale = o.residency === 'foreign' ? 3 : o.taxFree === false ? 1 : 2;
    if (scale === 2 && o.medicare === 'full') scale = 5;
    if (scale === 2 && o.medicare === 'half') scale = 6;
    const x = weeklyEarnings(taxable, period);
    const y = weekly(x, S.scales[scale]);
    const amount = period === 'fortnight' ? y * 2 : period === 'month' ? dollar((y * 13) / 3) : y;
    return { amount, scale, weeklyEarnings: x, weeklyWithholding: y };
  }

  /** Hourly minimum for an award, classification, junior age and employment type on one pay line. */
  function lineRate(award, cls, junior, casual, line) {
    const c = award.classes.find((k) => k[0] === cls) || award.classes[0];
    let base = c[2];
    const j = junior && award.juniors.find((k) => k[0] === junior);
    if (j && (!award.juniorClasses || award.juniorClasses.includes(c[0]))) base = round2(base * j[2]);
    const pct = casual ? line.cas : line.ft;
    return round2((base * pct) / 100 + (line.perHour || 0));
  }

  /** Minimum pay for the hours on a payslip. hours = { lineId: hours }. */
  function awardMinimum(awardId, a) {
    const award = P.awards.au[awardId];
    const casual = a.employment === 'casual';
    const rows = [];
    let total = 0, ote = 0;
    for (const line of award.lines) {
      const h = +((a.hours || {})[line.id]) || 0;
      if (!h) continue;
      const rate = lineRate(award, a.classification, a.junior, casual, line);
      const amount = round2(rate * h);
      rows.push({ id: line.id, label: line.label, hours: h, rate, pct: casual ? line.cas : line.ft, amount, ot: !!line.ot });
      total += amount;
      if (!line.ot) ote += amount;
    }
    const ordinary = lineRate(award, a.classification, a.junior, casual, award.lines[0]);
    return { award, rows, total: round2(total), ote: round2(ote), ordinaryRate: ordinary };
  }

  const money = (n) => '$' + (Math.round(n * 100) / 100).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /**
   * Check a payslip.
   * p = {
   *   period: 'week'|'fortnight'|'month',
   *   gross,            // total gross pay before tax and before salary sacrifice
   *   overtimePay,      // part of gross that is overtime (not ordinary time earnings)
   *   otherPay,         // part of gross that is allowances, bonuses or back pay (not for the hours below)
   *   sacrifice,        // pre-tax salary sacrifice to super
   *   tax,              // tax withheld shown
   *   superPaid,        // employer super shown (super guarantee, excluding sacrifice)
   *   deductions,       // post-tax deductions (union fees, etc.)
   *   net,              // net pay shown (optional)
   *   taxFree, residency, tfn, help, medicare,
   *   award: { id, classification, employment, junior, hours: {lineId: hours}, rate (ordinary hourly rate shown) }
   * }
   * Returns { checks: [{id, status:'ok'|'warn'|'fail'|'info', title, detail, expected, actual}], award, withholding }
   */
  function check(p) {
    const checks = [];
    const n = (v) => (v === '' || v == null || isNaN(+v) ? null : +v);
    const gross = n(p.gross) || 0;
    const sac = n(p.sacrifice) || 0;
    const otPay = n(p.overtimePay) || 0;
    const otherPay = n(p.otherPay) || 0;
    const tax = n(p.tax);
    const superPaid = n(p.superPaid);
    const periodWord = PERIODS[p.period] ? PERIODS[p.period][0] : 'week';
    const year = '2026-27';

    // 1. Tax withheld
    const taxable = Math.max(0, gross - sac);
    const w = withholding(taxable, { period: p.period, taxFree: p.taxFree !== false, residency: p.residency, tfn: p.tfn, medicare: p.medicare }, year);
    if (p.residency === 'whm') {
      checks.push({ id: 'tax', status: 'info', title: 'Tax withheld: not checked',
        detail: 'Working holiday makers use a separate ATO schedule (Schedule 15), which this checker does not cover yet.' });
    } else if (tax != null) {
      const diff = tax - w.amount;
      const tol = Math.max(2, w.amount * 0.02);
      let status, detail;
      if (Math.abs(diff) <= tol) {
        status = 'ok';
        detail = `The ATO formula gives ${money(w.amount)} for a ${periodWord}ly taxable pay of ${money(taxable)} (scale ${w.scale}). ` +
          (diff === 0 ? 'Your payslip matches.' : `Your payslip is within ${money(Math.abs(diff))}, which is normal rounding.`);
      } else if (diff > 0) {
        status = p.help ? 'info' : 'warn';
        detail = `Your employer withheld ${money(diff)} more than the ATO formula gives (${money(w.amount)}, scale ${w.scale}).` +
          (p.help ? ' Study loan (HELP) repayments add to withholding, so a higher figure is expected. We do not check the HELP part yet.'
            : ' Extra tax is not lost: it comes back at tax time. It can be right if you asked for more to be withheld, have a study loan, or did not claim the tax-free threshold here. Otherwise ask payroll which tax scale they use.');
      } else {
        status = 'fail';
        detail = `Your employer withheld ${money(-diff)} less than the ATO formula gives (${money(w.amount)}, scale ${w.scale}). You may get a tax bill at the end of the year. Check the tax-free threshold setting on your TFN declaration: claiming it with two employers at once is the most common cause.`;
      }
      checks.push({ id: 'tax', status, title: 'Tax withheld', detail, expected: w.amount, actual: tax });
    }

    // 2. Super guarantee
    const award = p.award && p.award.id && P.awards.au[p.award.id] ? awardMinimum(p.award.id, p.award) : null;
    const ote = Math.max(0, gross - otPay);
    const sgBase = Math.min(ote, SG.maxBase / (PERIODS[p.period] ? PERIODS[p.period][1] : 52));
    const sgDue = round2(SG.rate * sgBase); // qualifying earnings include salary sacrifice: gross is before sacrifice
    if (superPaid != null) {
      const diff = round2(superPaid - sgDue);
      let status, detail;
      if (diff >= -1) {
        status = 'ok';
        detail = `12% of your ordinary time earnings (${money(ote)}) is ${money(sgDue)}. Your payslip shows ${money(superPaid)}.`;
      } else {
        status = 'fail';
        detail = `12% of your ordinary time earnings (${money(ote)}) is ${money(sgDue)}, but your payslip shows ${money(superPaid)}: ${money(-diff)} short.` +
          (sac ? ' Your salary sacrifice should be on top of the 12%, not part of it.' : '') +
          ' From 1 July 2026 employers must pay super with each pay (Payday Super). If it is still short, ask payroll, then use the ATO\'s unpaid super tool.';
      }
      if (ote * (PERIODS[p.period] ? PERIODS[p.period][1] : 52) > SG.maxBase) detail += ' Your pay is above the maximum contribution base, so the 12% stops once your year-to-date earnings reach $270,830.';
      checks.push({ id: 'super', status, title: 'Super guarantee', detail, expected: sgDue, actual: superPaid });
    }

    // 3. Award minimum
    if (award) {
      const paidForHours = round2(gross - otherPay);
      const shown = n(p.award.rate);
      if (shown != null && shown > 0 && shown + 0.005 < award.ordinaryRate) {
        checks.push({ id: 'rate', status: 'fail', title: 'Ordinary hourly rate',
          detail: `Your payslip rate of ${money(shown)} an hour is below the award minimum of ${money(award.ordinaryRate)} for your classification${p.award.employment === 'casual' ? ' (including the 25% casual loading)' : ''}.`,
          expected: award.ordinaryRate, actual: shown });
      } else if (shown != null && shown > 0) {
        checks.push({ id: 'rate', status: 'ok', title: 'Ordinary hourly rate',
          detail: `Your rate of ${money(shown)} an hour meets the award minimum of ${money(award.ordinaryRate)}.`, expected: award.ordinaryRate, actual: shown });
      }
      if (award.rows.length) {
        const gap = round2(paidForHours - award.total);
        if (gap >= -0.5) {
          checks.push({ id: 'award', status: 'ok', title: 'Pay for the hours you worked',
            detail: `At award minimums your hours are worth ${money(award.total)}. You were paid ${money(paidForHours)} for them.`, expected: award.total, actual: paidForHours });
        } else {
          checks.push({ id: 'award', status: 'fail', title: 'Pay for the hours you worked',
            detail: `At award minimums your hours are worth ${money(award.total)}, but you were paid ${money(paidForHours)} for them: ${money(-gap)} short this ${periodWord}. Check the hours and penalty times first. If they are right, ask payroll, and you can contact the Fair Work Ombudsman.`,
            expected: award.total, actual: paidForHours });
        }
        const otMin = round2(award.total - award.ote);
        if (otMin > 0 && otPay === 0) {
          checks.push({ id: 'otpay', status: 'info', title: 'Overtime on the payslip',
            detail: `You entered overtime hours but no overtime pay. Enter the overtime amount from your payslip so super is worked out on ordinary earnings only.` });
        }
      }
    }

    // 4. Arithmetic
    const net = n(p.net);
    if (net != null && tax != null) {
      const expectNet = round2(gross - sac - tax - (n(p.deductions) || 0));
      const diff = round2(net - expectNet);
      checks.push(Math.abs(diff) <= 0.05
        ? { id: 'net', status: 'ok', title: 'Net pay adds up', detail: `Gross ${money(gross)} less salary sacrifice, tax and deductions is ${money(expectNet)}, which matches your net pay.`, expected: expectNet, actual: net }
        : { id: 'net', status: 'warn', title: 'Net pay does not add up', detail: `Gross ${money(gross)} less salary sacrifice, tax and deductions is ${money(expectNet)}, but the payslip shows ${money(net)} (${diff > 0 ? '+' : '−'}${money(Math.abs(diff))}). There may be a deduction or payment that is not listed, or a mistake.`, expected: expectNet, actual: net });
    }

    return { checks, award, withholding: w, sgDue, ote };
  }

  P.payslip = P.payslip || {};
  P.payslip.au = { check, withholding, awardMinimum, lineRate, SCHEDULE1, SG, weeklyEarnings };
})(typeof module !== 'undefined' && module.exports ? require('../engine') : window.PayCalc);
