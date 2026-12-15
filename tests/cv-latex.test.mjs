// Seam: renderCvLatex(cv) -> LaTeX source for the CV PDF.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderCvLatex } from '../scripts/cv-latex.mjs';

const cv = (sections, extra = {}) => ({ name: 'Ben Dahmen', contact: { website: 'bendahmen.github.io', email: 'b.a.dahmen@lse.ac.uk' }, research_interests: 'Labor Economics', sections, ...extra });

test('escapes LaTeX special characters in entry text', () => {
  const tex = renderCvLatex(cv([{ title: 'EDUCATION', entries: [{ title: 'BSc -- Economics & Business Economics', place: 'Erasmus University Rotterdam' }] }]));
  assert.match(tex, /BSc -- Economics \\& Business Economics/);
});

test('escapes every LaTeX special character, wherever the text appears', () => {
  const nasty = String.raw`50% of $1 #2 a_b {c} ~d ^e \f`;
  const tex = renderCvLatex(cv([{ title: nasty, entries: [{ title: nasty, place: nasty, date: nasty, notes: [nasty], items: [{ text: nasty, date: nasty }] }] }], { research_interests: nasty, name: nasty }));
  const escaped = String.raw`50\% of \$1 \#2 a\_b \{c\} \textasciitilde{}d \textasciicircum{}e \textbackslash{}f`;
  assert.equal(tex.split(escaped).length - 1, 11, 'name (body, PDF title, PDF author), interests, section, title, place, date, note, item text, item date');
  assert.ok(!tex.includes(nasty), 'raw text leaked into the LaTeX');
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

test('the template itself holds no CV text: everything comes from the YAML', () => {
  const tex = renderCvLatex({ name: 'N', contact: { website: 'w.example', email: 'e@x' }, sections: [] });
  for (const s of ['Ben', 'Dahmen', 'Economics', 'London', 'LSE', 'EDUCATION', 'Research Interests', 'lse.ac.uk', 'github']) {
    assert.ok(!tex.includes(s), `template contains "${s}"`);
  }
});

test('contact details become links and the PDF gets title and author metadata', () => {
  const tex = renderCvLatex(cv([]));
  assert.ok(tex.includes(String.raw`\href{mailto:b.a.dahmen@lse.ac.uk}`));
  assert.ok(tex.includes(String.raw`\href{https://bendahmen.github.io}`));
  assert.match(tex, /pdfauthor=\{Ben Dahmen\}/);
});
