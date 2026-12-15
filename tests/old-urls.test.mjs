// Seams: siteUrls(oldSiteDir) lists the URLs a built site serves and links to;
// missingUrls(distDir, urls) lists the ones a new build no longer serves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { siteUrls } from '../scripts/old-urls.mjs';
import { missingUrls, urlToFile, readUrlList, brokenRedirects } from '../scripts/check-urls.mjs';

function site(files) {
  const dir = mkdtempSync(join(tmpdir(), 'site-'));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  return dir;
}

test('siteUrls lists every page and every local file a page links to, and nothing else', () => {
  const dir = site({
    'index.html': '<a href="./research/">R</a><img src="img/me.webp" alt=""><a href="https://x.com/a">X</a><a href="mailto:a@b.c">m</a><link href="site_libs/q.css" rel="stylesheet">',
    'research/index.html': '<a href="../research/paper/index.html">P</a>',
    'research/paper/index.html': '<a href="../../papers/p.pdf">PDF</a><img src="../../img/fig.png"><a href="#abstract">#</a><img src="data:image/png;base64,AA">',
    'cv.html': '<a href="cv.pdf">PDF</a>',
    'cv.pdf': '%PDF', 'papers/p.pdf': '%PDF', 'img/me.webp': '', 'img/fig.png': '', 'img/unused.png': '',
    'site_libs/q.css': '', 'search.json': '{}',
  });
  assert.deepEqual(siteUrls(dir), ['/', '/cv.html', '/cv.pdf', '/img/fig.png', '/img/me.webp', '/papers/p.pdf', '/research/', '/research/paper/']);
});

test('urlToFile maps directory URLs to their index.html', () => {
  assert.equal(urlToFile('/'), 'index.html');
  assert.equal(urlToFile('/research/internships/'), 'research/internships/index.html');
  assert.equal(urlToFile('/cv.html'), 'cv.html');
});

test('missingUrls names each URL the build no longer serves', () => {
  const dist = site({ 'index.html': '', 'cv.html': '', 'research/index.html': '' });
  assert.deepEqual(missingUrls(dist, ['/', '/cv.html', '/cv.pdf', '/research/', '/teaching/']), ['/cv.pdf', '/teaching/']);
});

test('check-urls CLI fails with a message naming the missing URL', () => {
  const dist = site({ 'index.html': '' });
  const list = join(dist, 'urls.txt');
  writeFileSync(list, '# comment\n/\n/cv.html\n');
  assert.throws(() => execFileSync('node', ['scripts/check-urls.mjs', dist, list], { stdio: 'pipe' }), (e) => {
    assert.match(e.stderr.toString() + e.stdout.toString(), /\/cv\.html/);
    return true;
  });
  writeFileSync(list, '/\n');
  execFileSync('node', ['scripts/check-urls.mjs', dist, list], { stdio: 'pipe' });
});

test('the committed URL list is resolved by the check and covers the pages from the ticket', () => {
  const urls = readUrlList('tests/old-urls.txt');
  for (const u of ['/', '/research/', '/research/internships/', '/research/student_employment/', '/teaching/', '/cv.html', '/cv.pdf', '/papers/internships.pdf', '/papers/maintenance_grant.pdf', '/img/profile.webp', '/teaching/pp410/class1-externalities.html']) {
    assert.ok(urls.includes(u), `old-urls.txt is missing ${u}`);
  }
});

test('brokenRedirects flags a redirect page that no longer sends visitors to its target', () => {
  const ok = site({ 'research/index.html': '<meta http-equiv="refresh" content="0; url=/#research" />' });
  assert.deepEqual(brokenRedirects(ok, { '/research/': '/' }), []);
  const bad = site({ 'research/index.html': '<h1>Research</h1>' });
  assert.deepEqual(brokenRedirects(bad, { '/research/': '/' }), ['/research/ -> /']);
});
