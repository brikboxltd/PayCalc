// Watches the official pages each country's rules come from. It pulls the figures
// (amounts, percentages, dates) out of each page and compares them with the last run.
// Any change is written to watch/report.md for a person to review; nothing in the
// calculator changes automatically.
//   node scripts/watch-sources.js            # compare and update watch/snapshots.json
const fs = require('fs');
const path = require('path');
const P = require('../src/engine');
for (const f of fs.readdirSync(path.join(__dirname, '../src/countries'))) require('../src/countries/' + f);

const SNAP = path.join(__dirname, '../watch/snapshots.json');
const REPORT = path.join(__dirname, '../watch/report.md');
const old = fs.existsSync(SNAP) ? JSON.parse(fs.readFileSync(SNAP, 'utf8')) : {};

function figures(html) {
  const text = html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  const re = /[$£€]\s?\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s?%|\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b/g;
  return [...new Set((text.match(re) || []).map((x) => x.replace(/\s/g, '')))].sort();
}

(async () => {
  const now = {}, changes = [], errors = [];
  for (const c of Object.values(P.countries)) {
    for (const [name, url] of c.sources) {
      try {
        const res = await fetch(url, { headers: { 'user-agent': 'PayCalc source watcher' }, redirect: 'follow' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const type = res.headers.get('content-type') || '';
        if (!type.includes('html')) { now[url] = old[url] || []; continue; } // PDFs: watched by hand
        const figs = figures(await res.text());
        now[url] = figs;
        const before = new Set(old[url] || []), after = new Set(figs);
        const added = figs.filter((f) => !before.has(f)), removed = [...before].filter((f) => !after.has(f));
        if (old[url] && (added.length || removed.length)) changes.push({ country: c.name, name, url, added, removed });
      } catch (e) {
        now[url] = old[url] || [];
        errors.push(`- ${c.name}: [${name}](${url}) could not be read (${e.message})`);
      }
    }
  }
  fs.writeFileSync(SNAP, JSON.stringify(now, null, 1) + '\n');
  const lines = [];
  for (const ch of changes) {
    lines.push(`### ${ch.country}: [${ch.name}](${ch.url})`);
    if (ch.added.length) lines.push('New figures: ' + ch.added.slice(0, 60).join(', '));
    if (ch.removed.length) lines.push('Figures no longer shown: ' + ch.removed.slice(0, 60).join(', '));
    lines.push('');
  }
  // Open an issue only for real changes; unreadable pages (e.g. the ATO blocks GitHub's servers)
  // are listed alongside, and the monthly Claude check reads those pages directly.
  if (lines.length && errors.length) lines.push('### Pages that could not be read', ...errors, '');
  if (!lines.length && errors.length) console.log('Could not read:\n' + errors.join('\n'));
  if (lines.length) {
    fs.writeFileSync(REPORT, `Official tax pages changed since the last check. Review each one, update the country file in src/countries/ if the rules changed, update its \`verified\` date, and re-run the tests.\n\n${lines.join('\n')}`);
    console.log(fs.readFileSync(REPORT, 'utf8'));
  } else {
    if (fs.existsSync(REPORT)) fs.unlinkSync(REPORT);
    console.log('No changes on ' + Object.keys(now).length + ' watched pages.');
  }
})();
