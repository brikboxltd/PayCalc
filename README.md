# PayCalc

A free, fast take-home pay calculator for several countries. No sign-up, no ads, no build step.

Supported now: **Australia** (2026–27 and 2025–26), **United Kingdom** (2026/27, incl. Scotland),
**United States** (2026, federal + all 50 states and DC), **Canada** (2026, all provinces and territories except Quebec)
and **New Zealand** (2026–27).

## Run it

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Test

```sh
node test/calc.test.js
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

## Accuracy

Figures are estimates of annual tax for a single employee with no other income, not tax advice.
Each country file lists its sources and the assumptions are shown on the page.
