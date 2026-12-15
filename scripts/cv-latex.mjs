// Renders the CV data (src/content/cv.yml) into a LaTeX document. Pure: no I/O.
// Typesetting: Palatino (mathpazo), A4, letterspaced capital section heads with a hairline, dates flush right
// in small text. Each entry is set as one unbreakable block, and a heading always stays with its first entry,
// so nothing splits awkwardly when the CV runs to a second page (page numbers appear only then).
// Text is passed through unchanged apart from escaping; "--" and "---" become LaTeX en/em dashes.
// The template holds no CV text: every word in the PDF comes from the YAML.
const SPECIAL = { '\\': '\\textbackslash{}', '&': '\\&', '%': '\\%', $: '\\$', '#': '\\#', _: '\\_', '{': '\\{', '}': '\\}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' };
export const esc = (s = '') => String(s).replace(/[\\&%$#_{}~^]/g, (c) => SPECIAL[c]);

const PREAMBLE = String.raw`\documentclass[11pt,a4paper]{article}
\usepackage[T1]{fontenc}
\usepackage[utf8]{inputenc}
\usepackage[sc]{mathpazo}
\linespread{1.06}
\usepackage[margin=2.2cm,top=2cm,bottom=2.2cm]{geometry}
\usepackage[letterspace=80]{microtype}
\usepackage[dvipsnames]{xcolor}
\definecolor{accent}{HTML}{1D5CAA}
\definecolor{muted}{HTML}{5A616A}
\usepackage{titlesec}
\usepackage{enumitem}
\usepackage{tabularx}
\usepackage{needspace}
\usepackage{refcount}
\usepackage{lastpage}
\usepackage{fancyhdr}
\usepackage{hyperref}
\hypersetup{colorlinks=true,urlcolor=accent,linkcolor=accent,pdfcreator={},pdfproducer={}}
% page numbers only once the CV runs past one page
\fancypagestyle{cv}{\fancyhf{}\renewcommand{\headrulewidth}{0pt}%
  \fancyfoot[C]{\ifnum\getpagerefnumber{LastPage}>1 {\small\color{muted}\thepage\,/\,\pageref*{LastPage}}\fi}}
\pagestyle{cv}
\setlength{\parindent}{0pt}
\raggedright
\titleformat{\section}{\normalsize\bfseries\color{accent}}{}{0pt}{\lsstyle\MakeUppercase}[\vspace{-0.6ex}{\color{black!25}\titlerule}]
\titlespacing*{\section}{0pt}{3.2ex}{1.4ex}
\setlist[itemize]{leftmargin=1.2em,topsep=0.3ex,itemsep=0pt,label={\color{muted}\textbullet}}
% one unbreakable block per entry: title and date on the first line, place in italics below
\newenvironment{cventry}{\par\noindent\begin{minipage}[t]{\linewidth}\raggedright}{\end{minipage}\par}
\newcommand{\cvhead}[3]{\textbf{#1}\hfill{\small\color{muted}#3}\par\if\relax\detokenize{#2}\relax\else\textit{#2}\par\fi}
\newcommand{\cvitem}[2]{#1 & {\small\color{muted}#2}\\}
\newcommand{\cvgap}{\par\vspace{1.3ex}}
`;

/** Rough height of an entry in lines (wrapped lines not counted), so a section heading is only set where its first entry fits below it. */
const entryLines = (e) => 1 + (e.place ? 1 : 0) + (e.notes?.length ?? 0) + (e.items?.length ?? 0);

function entry(e) {
  const out = [`\\cvhead{${esc(e.title)}}{${esc(e.place)}}{${esc(e.date)}}`];
  if (e.notes?.length) out.push(`\\begin{itemize}\n${e.notes.map((n) => `  \\item ${esc(n)}`).join('\n')}\n\\end{itemize}`);
  if (e.items?.length) {
    out.push(`\\vspace{0.3ex}\\begin{tabularx}{\\linewidth}{@{}X r@{}}\n${e.items.map((it) => `  \\cvitem{\\textit{${esc(it.text)}}}{${esc(it.date)}}`).join('\n')}\n\\end{tabularx}`);
  }
  return `\\begin{cventry}\n${out.join('\n')}\n\\end{cventry}`;
}

function section(s) {
  const first = s.entries[0] ? entryLines(s.entries[0]) : 0;
  // + 4 lines: the heading with its rule and spacing, plus slack for a wrapped line
  return `\\needspace{${first + 4}\\baselineskip}\n\\section*{${esc(s.title)}}\n${s.entries.map(entry).join('\n\\cvgap\n')}`;
}

export function renderCvLatex(cv) {
  const website = (cv.contact.website ?? '').replace(/^https?:\/\//, '');
  const contact = [
    website && `\\href{https://${esc(website)}}{${esc(website)}}`,
    `\\href{mailto:${esc(cv.contact.email)}}{${esc(cv.contact.email)}}`,
  ].filter(Boolean).join(' \\quad{\\color{black!30}\\textbar}\\quad ');
  const header = [
    `{\\fontsize{26}{30}\\selectfont ${esc(cv.name)}}\\par\\vspace{1.2ex}`,
    `{\\color{muted}${contact}}\\par`,
    cv.research_interests ? `\\vspace{0.6ex}{\\color{muted}Research Interests: ${esc(cv.research_interests)}}\\par` : '',
  ].filter(Boolean).join('\n');
  const meta = `\\hypersetup{pdftitle={${esc(cv.name)}},pdfauthor={${esc(cv.name)}}}`;
  return `${PREAMBLE}${meta}\n\\begin{document}\n${header}\n\n${cv.sections.map(section).join('\n\n')}\n\\end{document}\n`;
}
