// Seam: renderCvLatex(cv) -> LaTeX source for the CV PDF.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderCvLatex } from '../scripts/cv-latex.mjs';

const cv = (sections) => ({ name: 'Ben Dahmen', contact: { website: 'bendahmen.github.io', email: 'b.a.dahmen@lse.ac.uk' }, research_interests: 'Labor Economics', sections });

test('escapes LaTeX special characters in entry text', () => {
  const tex = renderCvLatex(cv([{ title: 'EDUCATION', entries: [{ title: 'BSc -- Economics & Business Economics', place: 'Erasmus University Rotterdam' }] }]));
  assert.match(tex, /BSc -- Economics \\& Business Economics/);
});

test('produces a complete document with name, contact, section titles, entries, dates, notes and items', () => {
  const tex = renderCvLatex(cv([
    { title: 'EDUCATION', entries: [{ title: 'PhD -- Economics', place: 'London School of Economics', date: 'Sep 2022 --- Now', notes: ['Supervisors: Steve Pischke'] }] },
    { title: 'TEACHING', entries: [{ title: 'London School of Economics', items: [{ text: 'EC1A3 - Microeconomics I', date: '2023/24' }] }] },
  ]));
  assert.match(tex, /^\\documentclass/);
  assert.match(tex, /\\end\{document\}\s*$/);
  for (const s of ['Ben Dahmen', 'b.a.dahmen@lse.ac.uk', 'bendahmen.github.io', 'Research Interests: Labor Economics', 'EDUCATION', 'PhD -- Economics', 'London School of Economics', 'Sep 2022 --- Now', 'Supervisors: Steve Pischke', 'TEACHING', 'EC1A3 - Microeconomics I', '2023/24']) {
    assert.ok(tex.includes(s), `missing ${s}`);
  }
});
