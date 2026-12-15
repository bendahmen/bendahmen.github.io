# Build plan: the new research site

Outcome of the planning map #7. Decided with Ben on 2026-12-15. This is the brief for the build session.

## Goal

Replace the Quarto site with an Astro site in the `bd-` design system. It should be live within a few weeks, before the 2027 economics job market. Switch over all at once and keep every existing URL working.

## Decisions

| Ticket | Decision |
|---|---|
| #8, #9 Stack | **Astro** (latest 7.x), static output, deployed to GitHub Pages through Actions. The reasons are in `docs/research/stack-comparison.md` (branch `claude/project-thread-kfm7w5`). |
| #10 Pages | Research is folded into **Home**. The pages are Home, one page per paper, Teaching and CV. The nav is Teaching, CV and Email. A job market paper goes first in the list once it exists. |
| #11 Look | Prototype **variant A** for Home and for the paper page. See `_prototype/site/` on branch `claude/project-thread-krccsl`. |
| #11 Content | **Keep Ben's original text verbatim.** No rewritten or invented copy: no new summaries, intros, stat-band text or taglines. New wording goes in only if Ben writes or approves it. |
| #12 CV | **One YAML source** feeds the web CV and a **LaTeX template compiled to PDF** in CI. The PDF must look clearly more professional than today's WeasyPrint one. If it doesn't, the fallback is a separate hand-kept LaTeX CV linked from the web CV. |
| #13 Analytics | Drop Google Analytics and the cookie banner. Use a **cookie-free counter** (GoatCounter or similar). |
| #13 Cutover | **All at once from a branch.** Build the whole site with a preview first, then swap the deploy. |

## Pages

- **Home `/`** (prototype A, home):
  - Header: name, then the nav.
  - Hero: name, the intro from today's `index.qmd`, research interests and supervisors from the CV, email and LSE Page buttons, and the portrait.
  - Paper rows from the papers collection, newest first. Each row has the date, title, subtitle, authors, `description` from front matter, link buttons and the lead figure.
  - Teaching band, using the text from today's `teaching/index.qmd`.
  - Footer.
- **Paper `/research/<slug>/`** (prototype A, paper):
  - Back link, status, date, title, subtitle, authors and link buttons.
  - The paper's Markdown body, unchanged. Each `##` heading becomes a side-label `bd-section`. Figures become `bd-figure` with their "Figure N" captions. Results tables use `bd-table`. Math uses KaTeX.
  - Pager to the next paper.
  - No stat band unless Ben supplies its text.
- **Teaching `/teaching/`**: the PP410 course header and one deck card per class, from `classes.yml`. The decks stay in Quarto, are built elsewhere, and are only hosted here.
- **CV `/cv.html`**: the web CV, rendered from YAML with the CV-entries component, and a link to `cv.pdf`.

## Content layout

```
src/content/papers/<slug>.md   # front matter: title, subtitle, date, status, authors[], description, links[], figure; body = summary page
src/content/decks.yml          # from teaching/pp410/classes.yml
src/content/cv.yml             # education, work, teaching, awards, volunteer
src/styles/tokens.css, bundle.css   # copied from the design-system artifact, unmodified
src/components/*.astro         # SiteHeader, SiteFooter, PaperRow, PaperPage, Figure, DeckCard, CvEntries, ...
public/img/...                 # existing figures, same paths
public/papers/*.pdf
public/teaching/pp410/*.html   # decks, copied untouched
```

Each collection gets a Zod schema, so a bad field fails the build. Existing text is moved across as it is: front matter fields map one to one, and bodies are copied unchanged. The raw `<table>` HTML is restyled with `bd-table`, but its numbers and labels are kept.

## Build and deploy

- `build.format: 'preserve'` keeps `/cv.html` and `/research/internships/` exactly as they are. Add `redirects: { '/research/': '/' }` for the old listing page.
- Decks are copied from `public/`. The back link is added after the build by the existing `deck-back-button.py`, pointed at `dist`, or by an `astro:build:done` hook.
- CV PDF: a small script renders `cv.yml` into a LaTeX template (a clean one-page-per-section academic style), and CI compiles it with Tectonic or TeX Live into `dist/cv.pdf`. Make a sample PDF early and show it to Ben.
- Interactive charts later: a `<script>` on that one paper page that imports Observable Plot. Astro bundles it for that page only, and every other page ships no JS.
- Workflow: `withastro/action` then `actions/deploy-pages`. **Manual step for Ben at cutover:** in Settings → Pages, set Source to "GitHub Actions". The old `gh-pages` branch can stay as a rollback.
- Add the GoatCounter script tag in the base layout. Remove `google-analytics` and `cookie-consent`.

## Cutover checklist

1. Build the whole site on a branch and check it in a local preview against the current site, page by page.
2. Check that every old URL resolves: `/`, `/research/`, `/research/internships/`, `/research/student_employment/`, `/teaching/`, every deck URL, `/cv.html`, the `/papers/*.pdf` files and the images.
3. Ben signs off on the preview and the CV PDF.
4. Merge, switch Pages Source, and confirm the live site.
5. Delete the old Quarto files (`_quarto.yml`, `*.qmd`, `html/`, `custom.scss`) in the same PR, and keep `_prototype/` off main.

## Still open (small, decide during the build)

- Which counter service, and whether Ben has an account. Making the account is his step.
- The header tagline and footer line. Today they are the mockup's wording ("Economics, LSE" and the department line), so Ben should confirm or supply them.
- Custom domain: out of scope.
