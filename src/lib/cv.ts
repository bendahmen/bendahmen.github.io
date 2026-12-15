import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

export interface CvItem { text: string; date?: string }
export interface CvEntry { title: string; place?: string; date?: string; notes?: string[]; items?: CvItem[] }
export interface Cv {
  name: string;
  contact: { website: string; email: string };
  research_interests: string;
  sections: { title: string; entries: CvEntry[] }[];
}

/** Reads and checks src/content/cv.yml. Throws with a clear message on a malformed entry. */
export function loadCv(path = 'src/content/cv.yml'): Cv {
  const cv = parse(readFileSync(path, 'utf8')) as Cv;
  const fail = (m: string) => { throw new Error(`cv.yml: ${m}`); };
  if (!cv?.name || !cv.contact?.email || !Array.isArray(cv.sections)) fail('needs name, contact.email and sections');
  for (const s of cv.sections) {
    if (!s.title || !Array.isArray(s.entries)) fail(`section "${s.title}" needs a title and entries`);
    for (const e of s.entries) if (!e.title) fail(`an entry in "${s.title}" has no title`);
  }
  return cv;
}

/** Markdown-style dashes as typeset characters: "---" em dash, "--" en dash. */
export const dashes = (s = '') => s.replace(/---/g, '—').replace(/--/g, '–');
