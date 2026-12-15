// Seam: analyticsProblems(distDir, counterCode) lists what is wrong with the built site's
// tracking (#18): Google Analytics or a cookie banner anywhere, or (once a GoatCounter code
// is set) a site page without the counter tag for that code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { analyticsProblems } from '../scripts/check-analytics.mjs';

function site(files) {
  const dir = mkdtempSync(join(tmpdir(), 'site-'));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  return dir;
}

const tag = (code) => `<script data-goatcounter="https://${code}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>`;

test('a site with no trackers and no counter code has no problems', () => {
  const dist = site({ 'index.html': '<h1>Home</h1>', 'cv.html': '<h1>CV</h1>' });
  assert.deepEqual(analyticsProblems(dist, ''), []);
});

test('Google Analytics and the old cookie banner are flagged on any page, decks included', () => {
  const dist = site({
    'index.html': '<script async src="https://www.googletagmanager.com/gtag/js?id=G-X"></script>',
    'cv.html': '<script>gtag(\'config\', \'G-X\');</script>',
    'research/p/index.html': '<link href="site_libs/cookie-consent/cookie-consent.css" rel="stylesheet">',
    'teaching/pp410/deck.html': '<script src="https://www.google-analytics.com/analytics.js"></script>',
  });
  assert.deepEqual(analyticsProblems(dist, ''), [
    'cv.html: Google Analytics',
    'index.html: Google Analytics',
    'research/p/index.html: cookie banner',
    'teaching/pp410/deck.html: Google Analytics',
  ]);
});

test('words like "cookie" or "google" inside inlined data are not flagged', () => {
  const dist = site({ 'teaching/pp410/deck.html': '<img src="data:image/png;base64,QWcookieZZgoogleXX"><link href="https://fonts.googleapis.com/css2">' });
  assert.deepEqual(analyticsProblems(dist, ''), []);
});

test('with a counter code set, every site page needs the counter tag for that code', () => {
  const dist = site({
    'index.html': tag('bendahmen'),
    'cv.html': '<h1>CV</h1>',
    'research/p/index.html': tag('someoneelse'),
  });
  assert.deepEqual(analyticsProblems(dist, 'bendahmen'), [
    'cv.html: no GoatCounter tag for "bendahmen"',
    'research/p/index.html: no GoatCounter tag for "bendahmen"',
  ]);
});

test('decks and redirect pages do not need the counter tag', () => {
  const dist = site({
    'index.html': tag('bendahmen'),
    'research/index.html': '<meta http-equiv="refresh" content="0; url=/#research" />',
    'teaching/index.html': tag('bendahmen'),
    'teaching/pp410/deck.html': '<section>slides</section>',
  });
  assert.deepEqual(analyticsProblems(dist, 'bendahmen'), []);
});

test('without a counter code, a leftover counter tag is flagged', () => {
  const dist = site({ 'index.html': tag('bendahmen') });
  assert.deepEqual(analyticsProblems(dist, ''), ['index.html: GoatCounter tag but no code in src/site.ts']);
});

test('check-analytics CLI fails naming the page, and passes on a clean site', () => {
  const bad = site({ 'index.html': '<script src="https://www.googletagmanager.com/gtag/js"></script>' });
  assert.throws(() => execFileSync('node', ['scripts/check-analytics.mjs', bad, ''], { stdio: 'pipe' }), (e) => {
    assert.match(e.stderr.toString(), /index\.html: Google Analytics/);
    return true;
  });
  const ok = site({ 'index.html': tag('abc') });
  execFileSync('node', ['scripts/check-analytics.mjs', ok, 'abc'], { stdio: 'pipe' });
});
