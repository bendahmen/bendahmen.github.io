// Renders the CV data (src/content/cv.yml) into a LaTeX document. Pure: no I/O.
// Typesetting: Palatino (mathpazo), A4, letterspaced capital section heads with a hairline, dates flush right.
// Text is passed through unchanged apart from escaping; "--" and "---" become LaTeX en/em dashes.
const SPECIAL = { '\\': '\\textbackslash{}', '&': '\\&', '%': '\\%', $: '\\$', '#': '\\#', _: '\\_', '{': '\\{', '}': '\\}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' };
export const esc = (s = '') => String(s).replace(/[\\&%$#_{}~^]/g, (c) => SPECIAL[c]);

const PREAMBLE = String.raw`\documentclass[11pt,a4paper]{article}
\usepackage[T1]{fontenc}
\usepackage[utf8]{inputenc}
\usepackage[sc]{mathpazo}
\linespread{1.06}
\usepackage[margin=2.2cm,top=2cm]{geometry}
\usepackage[letterspace=80]{microtype}
\usepackage[dvipsnames]{xcolor}
\definecolor{accent}{HTML}{1D5CAA}
\definecolor{muted}{HTML}{5A616A}
\usepackage{titlesec}
\usepackage{enumitem}
\usepackage{tabularx}
\usepackage[hidelinks]{hyperref}
\pagestyle{empty}
\setlength{\parindent}{0pt}
\titleformat{\section}{\normalsize\bfseries\color{accent}}{}{0pt}{\lsstyle\MakeUppercase}[\vspace{-0.6ex}{\color{black!25}\titlerule}]
\titlespacing*{\section}{0pt}{3.2ex}{1.4ex}
\setlist[itemize]{leftmargin=1.2em,topsep=0.2ex,itemsep=0pt,label={\color{muted}\textbullet}}
\newcommand{\cventry}[3]{\textbf{#1}\hfill{\small\color{muted}#3}\par\if\relax\detokenize{#2}\relax\else\textit{#2}\par\fi}
\newcommand{\cvitem}[2]{#1 & {\small\color{muted}#2}\\}
`;

function entry(e) {
  const out = [];
  out.push(`\\cventry{${esc(e.title)}}{${esc(e.place)}}{${esc(e.date)}}`);
  if (e.notes?.length) out.push(`\\begin{itemize}\n${e.notes.map((n) => `  \\item ${esc(n)}`).join('\n')}\n\\end{itemize}`);
  if (e.items?.length) {
    out.push(`\\vspace{0.3ex}\\begin{tabularx}{\\linewidth}{@{}X r@{}}\n${e.items.map((it) => `  \\cvitem{\\textit{${esc(it.text)}}}{${esc(it.date)}}`).join('\n')}\n\\end{tabularx}`);
  }
  return out.join('\n');
}

export function renderCvLatex(cv) {
  const contact = [
    `\\href{https://${esc(cv.contact.website)}}{${esc(cv.contact.website)}}`,
    `\\href{mailto:${esc(cv.contact.email)}}{${esc(cv.contact.email)}}`,
  ].join(' \\quad{\\color{muted}\\textbar}\\quad ');
  const header = [
    `{\\fontsize{26}{30}\\selectfont ${esc(cv.name)}}\\par\\vspace{1.2ex}`,
    `{\\color{muted}${contact}}\\par`,
    cv.research_interests ? `\\vspace{0.6ex}{\\color{muted}Research Interests: ${esc(cv.research_interests)}}\\par` : '',
  ].filter(Boolean).join('\n');
  const sections = cv.sections
    .map((s) => `\\section*{${esc(s.title)}}\n${s.entries.map(entry).join('\n\\vspace{1.1ex}\n')}`)
    .join('\n\n');
  return `${PREAMBLE}\n\\begin{document}\n${header}\n\n${sections}\n\\end{document}\n`;
}
