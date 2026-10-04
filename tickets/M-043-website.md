# M-043 · Website: landing, guide, privacy — built from the repository

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-041, M-042
- **Spec:** `site/` (existing: `index.html`, `privacy.html`, `terms.html`, `strava.html`, `styles.css`, `CNAME` prset.app), `docs/guide/`, `docs/DESIGN.md`
- **Estimate:** M

## Goal

`prset.app`: what the app is, how to get it, how to use it, what it does with your data. Static, no tracker, no
cookie banner needed because nothing is collected. Publishing it is an owner decision (M-051); this ticket makes
it ready and previewable.

## Implementation plan

1. Keep it dependency-light: a bun script `scripts/build-site.ts` renders `docs/guide/**` Markdown into
   `site/guide/<lang>/…html` with the shared layout. If a Markdown library is needed it is a devDependency listed in
   `docs/STACK.md`; no framework, no client-side JavaScript beyond a theme and language switch.
2. Pages: `/` (pitch, screenshots in both themes, feature list, "free, open source, no ads, no account", store
   badges that stay hidden until the listings exist, source link, support link) · `/guide/` · `/privacy` · `/terms`
   · `/strava` (existing OAuth hand-off, unchanged) · `/changelog` (from `CHANGELOG.md`).
3. Design: PRSET tokens exported to CSS variables by the build script from `src/theme/tokens.ts` (one source of
   colours), dark and light with `prefers-color-scheme`, responsive from 320 pt, system font fallback for the
   display face if its licence does not allow web embedding (check the licence, write the result in Notes).
4. FR and EN, language picked from the URL (`/fr/…`), `hreflang` links, real `<title>`/description/Open Graph image.
5. Accessibility: semantic landmarks, contrast AA from the tokens, focus states, alt text on every screenshot.
6. `bun run site:build` and `bun run site:preview` (static server). CI builds the site and checks internal links.
7. Deployment: a GitHub Pages workflow that is **manual-trigger only** (`workflow_dispatch`) until M-051.

## Acceptance criteria

- [ ] `bun run site:build` produces the pages above in FR and EN with no broken internal link (checked by script).
- [ ] No third-party request on any page (grep of the output for `http` origins other than the site and store links).
- [ ] Lighthouse-style basics verified by hand or script: valid HTML, one `h1` per page, images have dimensions.
- [ ] The privacy page matches what the app does (cross-checked against `docs/ARCHITECTURE.md` §5 and the settings).
- [ ] Nothing is deployed by this ticket.

## Notes (filled by the implementer)
