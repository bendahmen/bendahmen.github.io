// Seam: `node scripts/cv-pdf.mjs <out.pdf>` builds the CV PDF from src/content/cv.yml (needs pdflatex + latexmk).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('builds a one-source CV PDF that contains the CV text', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'cv-')), 'cv.pdf');
  execFileSync('node', ['scripts/cv-pdf.mjs', out], { stdio: 'pipe' });
  const text = execFileSync('pdftotext', ['-layout', out, '-']).toString();
  for (const s of ['Ben Dahmen', 'b.a.dahmen@lse.ac.uk', 'Erasmus University Rotterdam', 'Excellence in Education Award', 'Project Access']) {
    assert.ok(text.includes(s), `PDF is missing "${s}"`);
  }
});
