// Fails if the built site no longer serves a URL of the old site, so links to it keep working (#19).
// Usage: node scripts/check-urls.mjs [dist] [tests/old-urls.txt]
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** "/" -> "index.html", "/research/x/" -> "research/x/index.html", "/cv.html" -> "cv.html" */
export const urlToFile = (url) => (url.endsWith('/') ? `${url}index.html` : url).slice(1);

export function missingUrls(dist, urls) {
  return urls.filter((u) => {
    const f = join(dist, urlToFile(u));
    return !(existsSync(f) && statSync(f).isFile());
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dist = 'dist', list = 'tests/old-urls.txt'] = process.argv.slice(2);
  const urls = readFileSync(list, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const missing = missingUrls(dist, urls);
  for (const u of missing) console.error(`::error::old URL no longer served: ${u} (expected ${join(dist, urlToFile(u))})`);
  if (missing.length) process.exit(1);
  console.log(`check-urls: all ${urls.length} old URLs are served from ${dist}`);
}
