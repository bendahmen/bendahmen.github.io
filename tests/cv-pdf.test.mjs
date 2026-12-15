// Seam: `node scripts/cv-pdf.mjs <out.pdf> [cv.yml]` builds the CV PDF from the CV YAML (needs pdflatex + latexmk).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse, stringify } from 'yaml';

const work = mkdtempSync(join(tmpdir(), 'cv-'));
const build = (yml) => {
  const out = join(work, `cv-${Math.random().toString(36).slice(2)}.pdf`);
  execFileSync('node', ['scripts/cv-pdf.mjs', out, ...(yml ? [yml] : [])], { stdio: 'pipe' });
  return out;
};
const text = (pdf, page) => execFileSync('pdftotext', [...(page ? ['-f', `${page}`, '-l', `${page}`] : []), pdf, '-']).toString();
// as typeset: dashes become en/em dashes, whitespace and line breaks collapse
const norm = (s) => s.replace(/---/g, '—').replace(/--/g, '–').replace(/\s+/g, ' ').trim();

test('every piece of text in cv.yml appears in the PDF, unchanged', () => {
  const pdf = build();
  const got = norm(text(pdf));
  const cv = parse(readFileSync('src/content/cv.yml', 'utf8'));
  const want = [cv.name, cv.contact.website, cv.contact.email, cv.research_interests];
  for (const s of cv.sections) {
    for (const e of s.entries) want.push(e.title, e.place, e.date, ...(e.notes ?? []), ...(e.items ?? []).flatMap((i) => [i.text, i.date]));
  }
  // section titles are set in capitals; everything else must match exactly
  for (const w of want.filter(Boolean)) assert.ok(got.includes(norm(w)), `PDF is missing "${w}"`);
  for (const s of cv.sections) assert.ok(got.includes(norm(s.title).toUpperCase()), `PDF is missing section "${s.title}"`);
});

test('contact details are clickable links', () => {
  const pdf = build();
  const { contact } = parse(readFileSync('src/content/cv.yml', 'utf8'));
  const urls = execFileSync('pdfinfo', ['-url', pdf]).toString();
  assert.ok(urls.includes(`mailto:${contact.email}`), 'email is not a link');
  assert.ok(urls.includes(`https://${contact.website}`), 'website is not a link');
});

test('a long CV never splits an entry, or a heading from its first entry, across pages', () => {
  const entries = (s) => Array.from({ length: 9 }, (_, i) => ({
    title: `Title${s}x${i}`, place: `Place${s}x${i}`, date: '2020 -- 2021', notes: [`Note${s}x${i}`],
    items: [{ text: `ItemA${s}x${i}`, date: '2020' }, { text: `ItemB${s}x${i}`, date: '2021' }],
  }));
  const cv = { name: 'N', contact: { website: 'w.example', email: 'e@x.example' }, sections: [1, 2, 3, 4].map((s) => ({ title: `Head${s}`, entries: entries(s) })) };
  const yml = join(work, 'long.yml');
  writeFileSync(yml, stringify(cv));
  const pdf = build(yml);
  const pages = Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [pdf]).toString())[1]);
  assert.ok(pages >= 3, `expected a multi-page CV, got ${pages}`);
  const pageOf = {};
  for (let p = 1; p <= pages; p++) for (const w of text(pdf, p).match(/\b(Head\d|(Title|Place|Note|ItemA|ItemB)\d+x\d+)\b/gi) ?? []) pageOf[w.toLowerCase()] = p;
  for (const s of [1, 2, 3, 4]) {
    assert.equal(pageOf[`head${s}`], pageOf[`title${s}x0`], `heading ${s} is cut off from its first entry`);
    for (let i = 0; i < 9; i++) {
      const parts = ['title', 'place', 'note', 'itema', 'itemb'].map((k) => pageOf[`${k}${s}x${i}`]);
      assert.ok(parts.every((p) => p && p === parts[0]), `entry ${s}x${i} is split across pages: ${parts}`);
    }
  }
});
