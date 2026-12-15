// Fails if the built site still tracks visitors the old way, or misses the counter (#18):
// no Google Analytics or cookie banner on any page (decks included), and, once a GoatCounter
// code is set in src/site.ts, the counter tag for that code on every site page.
// Usage: node scripts/check-analytics.mjs [dist] [code]   (code defaults to site.goatcounter)
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Specific script and stylesheet signatures, so words inside inlined base64 data don't match.
const TRACKERS = [
  ['Google Analytics', /googletagmanager\.com|google-analytics\.com|\bgtag\(/],
  ['cookie banner', /cookie-consent/],
];
const COUNTER = /data-goatcounter="https:\/\/([\w-]+)\.goatcounter\.com\/count"/g;

const htmlFiles = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile() && d.name.endsWith('.html'))
  .map((d) => relative(dir, join(d.parentPath, d.name)).split(sep).join('/'))
  .sort();

// Decks under teaching/<course>/ are rendered elsewhere; redirect pages show nothing.
const needsCounter = (file, html) => !/^teaching\/[^/]+\//.test(file) && !/http-equiv="refresh"/i.test(html);

/** Problems as "<file>: <what>", one per page and kind; empty when the site is clean. */
export function analyticsProblems(dist, code) {
  const problems = [];
  for (const file of htmlFiles(dist)) {
    const html = readFileSync(join(dist, file), 'utf8');
    for (const [name, re] of TRACKERS) if (re.test(html)) problems.push(`${file}: ${name}`);
    const codes = [...html.matchAll(COUNTER)].map((m) => m[1]);
    if (!code && codes.length) problems.push(`${file}: GoatCounter tag but no code in src/site.ts`);
    if (code && !codes.includes(code) && needsCounter(file, html)) problems.push(`${file}: no GoatCounter tag for "${code}"`);
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = process.argv[2] ?? 'dist';
  // an explicit '' argument means "no code"; only a missing argument falls back to src/site.ts
  const code = process.argv.length > 3 ? process.argv[3] : (await import('../src/site.ts')).site.goatcounter;
  const problems = analyticsProblems(dist, code);
  for (const p of problems) console.error(`::error::${p}`);
  if (problems.length) process.exit(1);
  console.log(`check-analytics: no trackers in ${dist}; counter ${code ? `"${code}" on every site page` : 'not set yet'}`);
}
