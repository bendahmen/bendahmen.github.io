// Builds the CV PDF from src/content/cv.yml (the same file the web CV at /cv.html renders).
// Usage: node scripts/cv-pdf.mjs [out.pdf] [cv.yml]   (defaults dist/cv.pdf, src/content/cv.yml). Needs pdflatex and latexmk.
import { readFileSync, writeFileSync, mkdtempSync, copyFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { parse } from 'yaml';
import { renderCvLatex } from './cv-latex.mjs';

const out = resolve(process.argv[2] ?? 'dist/cv.pdf');
const cv = parse(readFileSync(process.argv[3] ?? 'src/content/cv.yml', 'utf8'));
const work = mkdtempSync(join(tmpdir(), 'cv-tex-'));
writeFileSync(join(work, 'cv.tex'), renderCvLatex(cv));
try {
  execFileSync('latexmk', ['-pdf', '-interaction=nonstopmode', '-halt-on-error', 'cv.tex'], { cwd: work, stdio: 'pipe' });
} catch (e) {
  console.error(readFileSync(join(work, 'cv.log'), 'utf8').split('\n').filter((l) => l.startsWith('!')).join('\n') || e.message);
  process.exit(1);
}
mkdirSync(dirname(out), { recursive: true });
copyFileSync(join(work, 'cv.pdf'), out);
console.log(`cv-pdf: wrote ${out}`);
