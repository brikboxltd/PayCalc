# PayCalc

A free, fast take-home pay calculator for several countries. No sign-up, no ads, no build step.

Supported now: **Australia** (2026–27 and 2025–26), **United Kingdom** (2026/27, incl. Scotland),
**United States** (2026, federal + all 50 states and DC), **Canada** (2026, all provinces and territories except Quebec)
and **New Zealand** (2026–27).

## Payslip checker (Australia)

`payslip.html` checks an Australian payslip, entirely in the browser (nothing is sent or stored):

- **Tax withheld** against the ATO Schedule 1 formulas for 2026–27 (`src/au/payslip.js`).
- **Super guarantee**: 12% of ordinary time earnings, overtime excluded, capped at the maximum contribution base.
- **Award minimums** for the General Retail, Hospitality (General) and Clerks—Private Sector awards: ordinary,
  evening, weekend, public holiday and overtime rates, casual loading and junior rates (`src/au/awards.js`).
- **Net pay arithmetic**.

Award rates are data with the award code, clauses and a "verified" date. They change every 1 July after the
Annual Wage Review: update the `classes` rates and the `from`/`verified` dates, then run `node test/payslip.test.js`.

## Run it

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Test

```sh
node test/calc.test.js
node test/payslip.test.js
```

## How it is built

- `src/engine.js` holds shared helpers (`bracketTax`, period conversion, marginal rate) and the country registry.
- Each country is one file in `src/countries/`. It holds that country's rules as data (per tax year) and a small
  `calc()` that turns an annual gross into deduction lines.
- `index.html` renders the form from each country's `options` list, so adding a country needs no UI changes.

### Adding a country or tax year

1. Copy an existing file in `src/countries/`, change `id`, `currency`, `locale`, `years` and `calc()`.
2. Add a `<script>` tag and an entry in `ORDER`, `SAMPLE` and `SOURCES` in `index.html`.
3. Add test cases with hand-checked figures to `test/calc.test.js`.

A new tax year is usually just a new key in that country's `years` object.

## How we keep the figures right

- **Unit tests** (`test/calc.test.js`) check each rule against hand-worked examples from the official rates.
- **Cross-checks** (`test/crosscheck.test.js`) compare 364 UK and US figures (income tax, NI, federal and
  16 states, Social Security, Medicare) with [PolicyEngine](https://policyengine.org), an independent
  open-source tax model. Anything off by more than $1 fails, unless it is on the short, explained list of
  known differences (mostly refundable low-income credits we don't model yet). Regenerate the reference
  figures with `tools/policyengine_refs.py`.
- **Sources and "last verified" dates** live in each country file and are shown on the page.
- **Watcher**: `.github/workflows/watch-tax-pages.yml` runs monthly, and weekly in budget months.
  It reads every source page, compares the figures on it with the last run and opens a GitHub issue
  listing what changed, for a person to review.
- **Show the working**: the page shows the bracket table and each offset or credit used, plus a
  "Report an issue" link that pre-fills the inputs.

Australia, Canada and New Zealand have no open-source reference model of good quality yet, so they are
checked against the official published rates and formulas only. Adding fixtures captured from the
official calculators (ATO, CRA PDOC, IRD) is on the roadmap.

## Accuracy

Figures are estimates of annual tax for a single employee with no other income. They are not tax,
legal or financial advice. Each country file lists its sources and the assumptions are shown on the page.
