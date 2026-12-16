/* Australian modern award minimum rates, as data.
 *
 * Rates apply from the first full pay period starting on or after 1 July 2026
 * (Annual Wage Review 2025-26: +4.75%). Each award lists:
 *   classes:  [id, label, hourly adult minimum]
 *   juniors:  [id, label, share of the adult rate]   (null = adult)
 *   lines:    pay lines a payslip can contain, each with the % of the minimum
 *             hourly rate for full-time/part-time (ft) and casual (cas) employees.
 *             Casual figures already include the 25% casual loading.
 *             perHour adds a flat amount per hour (hospitality evening and night work).
 *             ot: true marks overtime, which is not ordinary time earnings for super.
 * The text of each award is the authority: https://awards.fairwork.gov.au/<code>.html
 * Re-check every July (new rates) and when a junior table steps up.
 */
(function (P) {
  const AWARDS = {
    retail: {
      code: 'MA000004',
      name: 'General Retail Industry Award',
      from: '2026-07-01',
      verified: '2026-12-13',
      url: 'https://awards.fairwork.gov.au/MA000004.html',
      classes: [
        ['l1', 'Retail Employee Level 1', 27.81],
        ['l2', 'Retail Employee Level 2', 28.45],
        ['l3', 'Retail Employee Level 3', 28.89],
        ['l4', 'Retail Employee Level 4', 29.45],
        ['l5', 'Retail Employee Level 5', 30.66],
        ['l6', 'Retail Employee Level 6', 31.11],
        ['l7', 'Retail Employee Level 7', 32.67],
        ['l8', 'Retail Employee Level 8', 33.99],
      ],
      // Clause 17.2 Table 5, 1 December 2026 to 30 June 2027. Levels 1 to 3 only.
      juniorClasses: ['l1', 'l2', 'l3'],
      juniors: [
        ['u16', 'Under 16', 0.45], ['16', '16', 0.50], ['17', '17', 0.60],
        ['18a', '18, employed 6 months or less', 0.70], ['18b', '18, employed more than 6 months', 0.75],
        ['19a', '19, employed 6 months or less', 0.80], ['19b', '19, employed more than 6 months', 0.85],
        ['20a', '20, employed 6 months or less', 0.90], ['20b', '20, employed more than 6 months', 1.00],
      ],
      lines: [
        { id: 'ord', label: 'Ordinary hours, Mon–Fri before 6pm', ft: 100, cas: 125 },
        { id: 'eve', label: 'Ordinary hours, Mon–Fri after 6pm', ft: 125, cas: 150 },
        { id: 'sat', label: 'Saturday', ft: 125, cas: 150 },
        { id: 'sun', label: 'Sunday', ft: 150, cas: 175 },
        { id: 'ph', label: 'Public holiday', ft: 225, cas: 250 },
        { id: 'ot1', label: 'Overtime Mon–Sat, first 3 hours', ft: 150, cas: 175, ot: true },
        { id: 'ot2', label: 'Overtime Mon–Sat, after 3 hours', ft: 200, cas: 225, ot: true },
        { id: 'otsun', label: 'Overtime Sunday', ft: 200, cas: 225, ot: true },
        { id: 'otph', label: 'Overtime public holiday', ft: 250, cas: 275, ot: true },
      ],
      clauses: 'Minimum rates cl. 17, casual loading cl. 11.1, penalty rates cl. 22.1 Table 12, overtime cl. 21.2 Table 11.',
    },

    hospitality: {
      code: 'MA000009',
      name: 'Hospitality Industry (General) Award',
      from: '2026-07-01',
      verified: '2026-12-13',
      url: 'https://awards.fairwork.gov.au/MA000009.html',
      classes: [
        ['intro', 'Introductory level', 25.74],
        ['l1', 'Level 1 (e.g. Food and beverage attendant grade 1, Kitchen attendant grade 1)', 26.44],
        ['l2', 'Level 2 (e.g. Food and beverage attendant grade 2, Cook grade 1)', 27.08],
        ['l3', 'Level 3 (e.g. Food and beverage attendant grade 3, Cook grade 2)', 27.97],
        ['l4', 'Level 4 (e.g. Food and beverage attendant grade 4, Cook grade 3)', 29.45],
        ['l5', 'Level 5 (e.g. Food and beverage supervisor, Cook grade 4)', 31.30],
        ['l6', 'Level 6 (e.g. Cook grade 5)', 32.13],
      ],
      // Clause 18.4, junior employees other than office employees.
      juniors: [
        ['u17', 'Under 17', 0.50], ['17', '17', 0.60], ['18', '18', 0.70], ['19', '19', 0.85], ['20', '20', 1.00],
      ],
      lines: [
        { id: 'ord', label: 'Ordinary hours, Mon–Fri 7am–7pm', ft: 100, cas: 125 },
        { id: 'eve', label: 'Mon–Fri 7pm–midnight', ft: 100, cas: 125, perHour: 2.95 },
        { id: 'night', label: 'Mon–Fri midnight–7am', ft: 100, cas: 125, perHour: 4.42 },
        { id: 'sat', label: 'Saturday', ft: 125, cas: 150 },
        { id: 'sun', label: 'Sunday', ft: 150, cas: 175 },
        { id: 'ph', label: 'Public holiday', ft: 225, cas: 250 },
        // Table 13 rates; casual overtime adds the 25% casual loading (cl. 11.4, 28.2(c)).
        { id: 'ot1', label: 'Overtime Mon–Fri, first 2 hours', ft: 150, cas: 175, ot: true },
        { id: 'ot2', label: 'Overtime Mon–Fri, after 2 hours', ft: 200, cas: 225, ot: true },
        { id: 'otwe', label: 'Overtime Saturday or Sunday', ft: 200, cas: 225, ot: true },
      ],
      clauses: 'Minimum rates cl. 18.1, juniors cl. 18.4, casual loading cl. 11.1, penalty rates cl. 29.2 Table 14, overtime cl. 28.4 Table 13.',
    },

    clerks: {
      code: 'MA000002',
      name: 'Clerks—Private Sector Award',
      from: '2026-07-01',
      verified: '2026-12-13',
      url: 'https://awards.fairwork.gov.au/MA000002.html',
      classes: [
        ['l1y1', 'Level 1, Year 1', 26.97],
        ['l1y2', 'Level 1, Year 2', 28.24],
        ['l1y3', 'Level 1, Year 3', 29.11],
        ['l2y1', 'Level 2, Year 1', 29.45],
        ['l2y2', 'Level 2, Year 2', 30.00],
        ['l3', 'Level 3', 31.11],
        ['ccs', 'Call centre principal customer contact specialist', 31.33],
        ['l4', 'Level 4', 32.67],
        ['l5', 'Level 5', 33.99],
        ['cct', 'Call centre technical associate', 37.24],
      ],
      // Clause 16.4 Table 4.
      juniors: [
        ['u16', 'Under 16', 0.45], ['16', '16', 0.50], ['17', '17', 0.60], ['18', '18', 0.70], ['19', '19', 0.80], ['20', '20', 0.90],
      ],
      lines: [
        { id: 'ord', label: 'Ordinary hours, Mon–Fri 7am–7pm', ft: 100, cas: 125 },
        { id: 'sat', label: 'Saturday ordinary hours (7am–12.30pm)', ft: 125, cas: 150 },
        { id: 'sun', label: 'Sunday (directed ordinary hours)', ft: 200, cas: 225 },
        { id: 'ph', label: 'Public holiday', ft: 250, cas: 275 },
        { id: 'ot1', label: 'Overtime Mon–Sat, first 2 hours', ft: 150, cas: 175, ot: true },
        { id: 'ot2', label: 'Overtime Mon–Sat, after 2 hours', ft: 200, cas: 225, ot: true },
        { id: 'otsun', label: 'Overtime Sunday', ft: 200, cas: 225, ot: true },
        { id: 'otph', label: 'Overtime public holiday', ft: 250, cas: 275, ot: true },
      ],
      clauses: 'Minimum rates cl. 16.1, juniors cl. 16.4, casual loading cl. 11.1, penalty rates cl. 24 (casual adds 25%), overtime cl. 21.4 Table 5.',
    },
  };

  P.awards = P.awards || {};
  P.awards.au = AWARDS;
})(typeof module !== 'undefined' && module.exports ? require('../engine') : window.PayCalc);
