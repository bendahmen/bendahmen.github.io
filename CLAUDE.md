# bendahmen.github.io

Personal research website, built with Astro and deployed to GitHub Pages by `.github/workflows/site.yml` on every push to `master`.

- Build plan: `docs/plan/new-site.md`. Site settings (tagline, footer, links, GoatCounter code): `src/site.ts`. CV text: `src/content/cv.yml`. Papers: `src/content/papers/`. Teaching decks are Quarto reveal.js files rendered elsewhere and only copied into `public/teaching/`.
- Keep Ben's own wording verbatim; never substitute Claude-written copy.
- `npm test`, `npm run check`, `npm run build` (needs pdflatex + latexmk for the CV PDF), then `npm run check:urls` and `npm run check:analytics` on `dist/`.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues on `bendahmen/bendahmen.github.io`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
