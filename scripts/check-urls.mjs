// Fails if the built site no longer serves a URL of the old site, so links to it keep working (#19).
// Usage: node scripts/check-urls.mjs [dist] [tests/old-urls.txt]
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** "/" -> "index.html", "/research/x/" -> "research/x/index.html", "/cv.html" -> "cv.html" */
export const urlToFile = (url) => (url.endsWith('/') ? `${url}index.html` : url).slice(1);

/** Reads a URL list: one URL per line, blank lines and # comments ignored. */
export const readUrlList = (path) => readFileSync(path, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

/** Old pages that now only redirect: the built page must send visitors on to the target. */
export const REDIRECTS = { '/research/': '/' };

/** Redirect pages that exist but no longer point at their target. */
export function brokenRedirects(dist, redirects = REDIRECTS) {
  return Object.entries(redirects).filter(([from, to]) => {
    const f = join(dist, urlToFile(from));
    if (!existsSync(f)) return false; // reported by missingUrls
    const m = /<meta[^>]+http-equiv="refresh"[^>]+content="\d+;\s*url=([^"]+)"/i.exec(readFileSync(f, 'utf8'));
    return !m || m[1].split('#')[0] !== to;
  }).map(([from, to]) => `${from} -> ${to}`);
}

export function missingUrls(dist, urls) {
  return urls.filter((u) => {
    const f = join(dist, urlToFile(u));
    return !(existsSync(f) && statSync(f).isFile());
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dist = 'dist', list = 'tests/old-urls.txt'] = process.argv.slice(2);
  const urls = readUrlList(list);
  const missing = missingUrls(dist, urls);
  for (const u of missing) console.error(`::error::old URL no longer served: ${u} (expected ${join(dist, urlToFile(u))})`);
  const broken = brokenRedirects(dist);
  for (const r of broken) console.error(`::error::old URL no longer redirects: ${r}`);
  if (missing.length || broken.length) process.exit(1);
  console.log(`check-urls: all ${urls.length} old URLs are served from ${dist}`);
}
