# Stack comparison for the new site (issue #8)

**Question.** Which static-site stack best fits this one-person academic site: Astro, Eleventy (11ty), Quarto with Bootstrap off (`theme: none`), or plain hand-written HTML?

**Researched:** 2026-12-14. **Constraint:** only GitHub, raw.githubusercontent.com, registry.npmjs.org and pypi.org were reachable, and the GitHub REST API was blocked for repos outside this project. So every claim below comes from one of these:

- Official docs read from their source repos, shallow-cloned at the commit shown:
  - Astro docs: `withastro/docs@7d55271` (2026-12-14), `src/content/docs/en/...`
  - Eleventy docs: `11ty/11ty-website@1aa9a23` (2026-12-11), `src/docs/...`
  - Quarto docs: `quarto-dev/quarto-web@3fdf44a` (2026-12-14), `docs/...`
- Source code: `quarto-dev/quarto-cli@d039496`, to check what `theme: none` actually does.
- Release data: npm registry metadata for versions, release dates and `engines`, PyPI JSON for WeasyPrint, and `git ls-remote --tags` for Quarto and for the GitHub Actions.
- GitHub's own Pages workflow template, `actions/starter-workflows/pages/static.yml`, and Eleventy's sample workflow, `11ty/eleventy-base-blog/.github/workflows/gh-pages.yml.sample`.

No stack was installed or built. Claims marked **(unverified)** were inferred from docs or source and need a short spike to confirm.

## What the current site needs

Taken from the repo at `master` (`aee14bb`):

- **Pages.** `index.qmd`, `research/index.qmd` (custom EJS listing), and two paper pages (`research/internships/`, `research/student_employment/`). The paper pages have PNG figures, inline TeX such as `$\text{Internship}_i = \alpha + \beta ...$` and raw `<table>` results tables. There is also `teaching/index.qmd`, a listing driven by `teaching/pp410/classes.yml`, and `cv.qmd`.
- **Decks.** Seven or more self-contained reveal.js decks, about 3.5 MB each (`teaching/pp410/*.html`), are copied in as `project.resources`. `_scripts/deck-back-button.py` runs after the build and inserts a back link before the last `</body>`.
- **CV PDF.** `cv.qmd` has `format: pdf` with `pdf-engine: weasyprint`, so the PDF comes from the same source as the web page.
- **Deploy.** `.github/workflows/publish.yml` runs `quarto-dev/quarto-actions/publish@v2` to the `gh-pages` branch, with Quarto pinned to 1.11.9.
- **URLs to keep.** `/research/internships/` (directory style) and `/cv.html` (file style).

## Current versions (as of 2026-12-14)

| Tool | Latest | Notes |
|---|---|---|
| Astro | 7.5.1 (2026-12-11) | Major releases: 5.0 (Dec 2024), 6.0 (Mar 2026), 7.0 (Jun 2026). Requires Node `>=22.23.4` (`engines`, and `install-and-setup.mdx`). 52 direct dependencies. |
| `withastro/action` | v6.1.4 | Docs use `withastro/action@v6` plus `actions/deploy-pages@v5`. |
| Eleventy | 3.1.8 (2026-11-03) | 3.0 shipped Oct 2024. `4.0.0-alpha.13` is on the `canary` tag, so a v4 migration is coming. Node `>=18`. 33 direct dependencies. |
| Quarto | v1.12.3 (latest tag) | The site pins 1.11.9. `quarto-actions` is at v2.2.0. |
| KaTeX | 0.19.1 | Used with `remark-math` 6.0.0 and `rehype-katex` 7.0.1 (Astro with unified), or `@mdit/plugin-katex` 1.2.1 (Eleventy with markdown-it 15). |
| Observable Plot / D3 | 0.6.19 / 7.9.2 | |
| WeasyPrint (PyPI) | 70.0 (2026-09-08) | |
| Pages actions | `upload-pages-artifact` v5, `deploy-pages` v5.0.1 | |

## Criterion by criterion

### 1. Using the `bd-` markup and CSS without fighting the framework

- **Astro: good.** `.astro` is "a superset of HTML" with zero client JS by default (`concepts/why-astro.mdx`). The `bd-` components map one-to-one onto `.astro` components such as `<PaperCard>`, `<SiteHeader>` and `<DeckCard>`. `tokens.css` and `bundle.css` can be imported as global CSS. Scoped styles are optional, so the design system's own classes stay as they are.
- **Eleventy: good.** Layouts and includes in Nunjucks or Liquid produce exactly the HTML you write. It has no CSS opinions and ships no client JS.
- **Quarto with `theme: none`: works, but you fight it.**
  - In `quarto-cli`, `website.ts` only adds navigation (navbar, sidebar, footer) when `formatHasBootstrap(format)`. Otherwise it calls `websiteNoThemeExtras()`, which only resolves links (`website-navigation.ts:209`). So with `theme: none` the site has no header or footer at all, and you must inject `bd-site-header` and `bd-site-footer` through `include-before-body` and `include-after-body` or a custom Pandoc template.
  - `theme: none` only sets `document-css: false` (`format-html.ts:1128`).
  - Listings still pull in `list.min.js` and `quarto-listing.js` (`listing/website-listing.ts:205-219`), so the Research and Teaching pages would still ship JS.
  - `toc-location` stops working with `theme: none` (`html-basics.qmd:65`). `minimal: true` turns off the other built-ins.
  - **(Unverified)** Exactly which Quarto runtime scripts remain under `theme: none` plus `minimal: true`.
- **Hand-written HTML: perfect fit for the markup.** The cost is that the header, footer and `<head>` are copied into about six pages, and every edit to them has to be made everywhere.

### 2. Markdown that an AI agent can edit easily, with schema validation

- **Astro: best.**
  - Content collections use the `glob()` loader for Markdown files and the `file()` loader for a single YAML or JSON file, such as one holding decks or CV entries.
  - Each collection gets a Zod `schema`, which is checked at build time and gives typed access (`guides/content-collections.mdx`).
  - When an agent misspells a field, the build fails with a clear error.
- **Eleventy: good.** Front matter plus `_data/*.yml|json` covers the content. Validation is opt-in through the `eleventyDataSchema` callback with Zod (`data-validate.md`, added in 3.0), and you set it up per directory.
- **Quarto: good for prose.** Content is `.qmd` with YAML front matter, and listings read YAML (as `classes.yml` does now). There is no schema validation of your own fields.
- **Hand-written HTML: poor.** Content is mixed into the markup and nothing is validated.

### 3. LaTeX math

- **Astro: good once configured.**
  - Since v7 the default Markdown processor is Sätteri, which is Rust-based. The docs say to use the unified processor when you need the remark or rehype plugin ecosystem (`guides/markdown-content.mdx`, "Choosing a Markdown processor").
  - For math, that means installing `@astrojs/markdown-remark` and setting `markdown.processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] })`.
  - Equations are rendered at build time, so the page needs only KaTeX's CSS and fonts, no JS.
  - This processor setting is exactly the kind of thing that changed in the last major release.
- **Eleventy: good.** Add a markdown-it plugin with `eleventyConfig.amendLibrary("md", md => md.use(katexPlugin))` (`languages/markdown.md`). It also renders at build time. Neither the plugin nor the setup comes from 11ty itself.
- **Quarto: best out of the box.**
  - Pandoc parses `$...$` natively.
  - The default renderer is MathJax, which is client-side JS. `html-math-method: mathml` turns TeX into MathML with no JS (`html-basics.qmd`, "LaTeX Equations").
  - Using MathML keeps the "no JS" rule but gives slightly plainer typesetting than KaTeX.
- **Hand-written HTML: manual.** You either write MathML by hand or paste in KaTeX CLI output. That is acceptable for one equation and tedious beyond that.

### 4. One interactive chart page later, with no JS on other pages

- **Astro: best.** A `<script>` in one page or component is bundled with its npm imports (for example `import * as Plot from "@observablehq/plot"`) and shipped only on that page (`guides/client-side-scripts.mdx`). Other pages stay at zero JS.
- **Eleventy: fine.** Put a `<script type="module">` on one page and either load Plot as an ES module or bundle it with esbuild yourself. There is no built-in bundler, apart from the optional `eleventy-plugin-bundle` 4.1.
- **Quarto: fine.** `{ojs}` cells load the OJS runtime only on pages that use them (`docs/interactive/ojs/`).
- **Hand-written HTML: fine.** Same as Eleventy, with a manual script tag.

### 5. CV PDF from the same source

- **Quarto: built in.** This is the current setup: `format: pdf` with `pdf-engine: weasyprint`.
- **Astro, Eleventy and hand-written HTML.** Build `cv.html`, then run the WeasyPrint CLI on it in CI, after `pip install weasyprint` (70.0 on PyPI). Print rules live in `@media print` in `bundle.css`. This is one extra workflow step and uses the same engine as today. **(Unverified)** The step would be `weasyprint dist/cv.html dist/cv.pdf`, and Google Fonts would need to be reachable from the runner or the fonts vendored.

### 6. GitHub Pages deploy through Actions

- **Astro: officially documented.** `withastro/action@v6` builds and uploads, then `actions/deploy-pages@v5` deploys. You set Pages Source to "GitHub Actions" (`guides/deploy/github.mdx`). For a `<user>.github.io` repo, no `base` is needed.
- **Eleventy: officially documented.** `deployment.md` links the eleventy-base-blog sample workflow: `setup-node`, `npm ci`, a build, then `upload-pages-artifact`, with Source set to "GitHub Actions".
- **Quarto: officially documented, and current today.** It uses `quarto-actions/publish@v2` to push to the `gh-pages` branch (`publishing/github-pages.qmd`). That is the branch-deploy model, not the Pages-artifact model.
- **Hand-written HTML.** GitHub's own `pages/static.yml` starter (checkout, `configure-pages`, `upload-pages-artifact`, `deploy-pages`) works unchanged, plus a step for the back-link script.
- **Note for every option except staying on Quarto.** Switching from the `gh-pages` branch to an artifact deploy means changing Settings, then Pages, then Source to "GitHub Actions". This is a one-time manual step for the owner.

### 7. Hosting the deck HTML untouched, plus the back link

- **Astro: good.** Put the decks in `public/teaching/pp410/`, which is copied unprocessed (`basics/project-structure.mdx`). Inject the back link with an `astro:build:done` integration hook (`reference/integrations-reference.mdx`), or keep `deck-back-button.py` as a post-build CI step. The script only needs `QUARTO_PROJECT_OUTPUT_DIR` pointed at `dist`.
- **Eleventy: good, with one catch.** `.html` is a default template format, and HTML is preprocessed as Liquid (`languages/html.md`, `config.md`). The 3.5 MB decks contain inlined JS, which would be run through Liquid. They must therefore be passthrough-copied (`addPassthroughCopy`) and ignored as templates. The back link goes in an `eleventy.after` event (`events.md`) or the existing script.
- **Quarto: works today.** Decks are listed under `project.resources` and the back link is added by the `post-render` script.
- **Hand-written HTML.** Decks sit in place. Run the script once at copy time or in CI.

### 8. Keeping `/research/internships/` and `/cv.html`

- **Astro: exact match.** With `build.format: 'preserve'`, `src/pages/cv.astro` builds `/cv.html` and `src/pages/research/internships/index.astro` builds `/research/internships/index.html`. The Astro docs give this very example, with `about.astro` building `/about.html` (`configuration-reference.mdx`, `build.format`). Configured `redirects` produce meta-refresh pages on static hosts (`guides/routing.mdx`).
- **Eleventy: exact match.** Set `permalink: /cv.html` in front matter. Directory URLs are the default.
- **Quarto: unchanged.** It also has `aliases` that generate redirect HTML files (`websites/website-navigation.qmd`, "Redirects").
- **Hand-written HTML: unchanged.** File paths are the URLs.

### 9. Maintenance burden and dependency churn

- **Astro: highest churn.**
  - Three major releases between Dec 2024 and Jun 2026.
  - v7 changed the default compiler (Rust) and the default Markdown processor, and moved to Vite 8 (`guides/upgrade-to/v7.mdx`). The guide notes most sites upgrade "without any changes", but this site's math setup sits right on the parts that moved.
  - The Node floor is 22.23.4.
  - Mitigation: commit the lockfile and upgrade on purpose. The site can stay on 7.x after the job market.
- **Eleventy: low churn.** v3 has been stable since Oct 2024 and still accepts Node 18. v4 is in alpha, so expect one migration within a year or two.
- **Quarto: one pinned binary, already in use.** Low npm churn. But `theme: none` is a little-used path: the navbar disappears, listings bring their own JS, and every Quarto bump is a risk in that corner.
- **Hand-written HTML: zero dependencies.** The cost moves into duplicated markup and manual consistency, which is where AI edits tend to drift.

## Summary table

| | Astro 7 | Eleventy 3 | Quarto `theme: none` | Hand-written |
|---|---|---|---|---|
| Design system without fighting it | ++ | ++ | − (no chrome, listing JS) | ++ |
| Agent-friendly content and schemas | ++ (Zod built in) | + (opt-in Zod) | + (no schemas) | −− |
| LaTeX math | + (unified, KaTeX) | + (markdown-it, KaTeX) | ++ (Pandoc, MathML) | − |
| One JS chart page | ++ (bundled per page) | + | + (OJS) | + |
| CV PDF | + (WeasyPrint step) | + (WeasyPrint step) | ++ (built in) | + |
| GitHub Pages via Actions | ++ (official action) | + (sample workflow) | ++ (current) | + (GitHub starter) |
| Decks untouched plus back link | + | + (Liquid gotcha) | ++ | + |
| Old URLs | ++ (`preserve`) | ++ | ++ | ++ |
| Churn and maintenance | − | + | + / − | ++ / −− (duplication) |

## Recommendation

**Use Astro 7, pinned through the lockfile.** Main settings and steps:

- `build.format: 'preserve'`.
- One collection each for papers, decks and CV entries, each with a Zod schema.
- The unified processor with `remark-math` and `rehype-katex`.
- Decks in `public/`, with the back-link script kept as a post-build step.
- A WeasyPrint step for `cv.pdf`.
- The documented `withastro/action@v6` plus `deploy-pages@v5` workflow.

Why it wins:

- It matches the brief best. The `bd-` components become `.astro` components with no framework CSS.
- Schemas catch agent mistakes when the site builds.
- The future Observable Plot page is a one-file change that adds no JS to other pages.
- The old URLs stay exactly as they are.

**Trade-offs:**

- **Churn.** Astro moves fastest, with two majors in 2026 and a Node 22.23+ floor, and math depends on a non-default processor that v7 just changed. Freeze versions until after the job market.
- **Lower-maintenance alternative: Eleventy 3.** It gives near-identical output with less churn. The costs are opt-in validation, hand-wired bundling for the chart, and the Liquid-preprocessing trap for the decks.
- **Lowest-effort migration: Quarto with `theme: none`.** It keeps math, the CV PDF and the deploy as they are today. But you must re-supply the header and footer yourself and still ship listing JS. It works against the "plain HTML/CSS, no JS" design rather than with it.
- **Hand-written HTML** has the fewest moving parts. It loses schemas and shared layout, which is the wrong trade when an agent does most of the edits.
- **Either JS-based stack** needs one manual change: switch Pages Source from the `gh-pages` branch to "GitHub Actions".
