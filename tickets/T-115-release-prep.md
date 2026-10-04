# T-115 · Happy-path checklist, EAS profiles, privacy policy page, store metadata

- **Status:** blocked
- **Epic:** E10 Settings/Polish
- **Depends on:** all E1–E10
- **Spec:** `specs/00-vision-navigation.md` §8 (parcours clés — adapted: 1, 2, 4, 5; 3 "Social" removed), `specs/08-social-partage.md` §8.6 (RGPD self-service: export + erase — now local), `specs/16-integration-strava.md` §16.7 (brand compliance screenshots for the quota request), `docs/ARCHITECTURE.md` §1 and §7
- **Board:** all sections (screenshots follow the board's screens)
- **Estimate:** M

## Goal

PRSET can be built and submitted: EAS profiles exist for development / preview / production, a
static site holds the privacy policy and terms (what leaves the phone and to whom), the store
listings are written in FR and EN, the screenshot list is defined, `expo-doctor` is clean, and a
manual happy-path checklist has been run on a real iPhone and a real Android phone with every box
ticked or a linked bug ticket.

## Context you need

- `eas` CLI is installed globally (`/opt/homebrew/bin/eas`). No `eas.json` exists yet.
  `app.config.ts` from T-080 (or `app.json`): bundle id `app.prset.mobile`, package `app.prset.mobile`.
- What leaves the device (for the policy; be exact and honest): nothing by default. With Google
  connected: the backup JSON + photos to the user's own Drive app-data folder. No ads, no tracking. With a purchase:
  RevenueCat receives the store receipt and an anonymous app user id. With Strava connected: the
  OAuth happens between the phone and Strava directly (no intermediary) and activities are posted to the
  user's Strava. No analytics, no crash reporting SDK (state it; if one is added later the page must change).
- Data rights: export (T-072), erase (T-110 danger zone), delete Drive backup (T-082). Age: 16+
  (spec 08.6) — declare in store ratings.
- Screenshots: 6.7" iPhone and 6.5"/5.5" if required, Android phone; dark register first.

## Implementation plan

1. `eas.json`:
   ```json
   { "cli": { "version": ">= 16.0.0", "appVersionSource": "remote" },
     "build": {
       "development": { "developmentClient": true, "distribution": "internal", "env": { "APP_ENV": "development" } },
       "preview": { "distribution": "internal", "channel": "preview", "env": { "APP_ENV": "preview" } },
       "production": { "channel": "production", "autoIncrement": true, "env": { "APP_ENV": "production" } } },
     "submit": { "production": {} } }
   ```
   Verify the schema with `eas build:configure` and `eas.json` docs for the installed CLI version.
   Env ids (Google, RevenueCat, Strava) are EAS secrets, never committed — document `eas env:create`.
2. `site/` (GitHub Pages, no build step): `index.html` (one-screen landing: wordmark, one sentence,
   store badges placeholders, GitHub link, BMC link), `privacy.html`, `terms.html`, `strava.html`
   (universal-link landing "Ouvrir dans PRSET" for T-112's future https links), `.nojekyll`,
   `CNAME` placeholder. Plain HTML + one CSS file using the dark register tokens (copy the hex values —
   this folder is outside the app lint scope). FR with an EN section anchor. Privacy page sections:
   Données stockées sur l'appareil · Sauvegarde Google Drive · Achats (soutien) ·
   Strava · Santé · Vos droits (export / effacement) · Contact · Mises à jour.
3. `docs/RELEASE.md`: how to build (`eas build -p ios --profile production`), submit, bump version,
   the secrets list, the Strava quota request checklist (screenshots of the official button and
   "Powered by Strava", spec 16.7), RevenueCat products.
4. `docs/STORE-LISTING.md`: app name "PRSET — Carnet de musculation", subtitle, 4000-char description
   FR + EN (lead with: gratuit, open source, hors ligne, tes données dans ton Drive, import Hevy/Strong,
   Strava), keywords, category Health & Fitness, age rating answers, privacy "nutrition labels" answers
   consistent with the policy, screenshot list (1 Hub Séance · 2 Logger with timer · 3 Exercise
   charts · 4 Dashboard · 5 Summary/celebration · 6 Backup/Drive) with the caption text for each.
5. `docs/HAPPY-PATH.md`: the manual checklist, one line per step, adapted from spec 00 §8:
   1. Première séance < 60 s (onboarding → Séance → Séance vide → "développé couché" → 3 séries → Terminer → Résumé → Enregistrer → célébration).
   2. Routine: créer « Push » → démarrer → tout valider → proposition de mise à jour des charges.
   4. Progression: Exercices → Squat → Graphiques → 1RM sur 6 mois.
   5. Migration: import CSV Hevy → mapping → historique complet.
   6. Sauvegarde: connecter Google → sauvegarder → réinstaller → restaurer.
   7. Strava: connecter → séance → activité publiée avec description.
   8. Mode avion complet: 1 + 2 sans réseau.
   9. Effacer toutes mes données → onboarding.
   Run it on iOS and Android; record device/OS and the result per line; open bug tickets (`T-1xx`
   in E10 or the owning epic) for failures and link them.
6. `bunx expo-doctor` and `bun run check` clean; `bunx expo prebuild --clean` on both platforms;
   commit the generated `ios/`/`android/`? **No** — they stay ignored (CNG); note it.
7. Version: `0.1.0` → `1.0.0` in `app.config.ts` when the checklist is green.

## Acceptance criteria

- [ ] `eas build -p ios --profile preview` and `-p android --profile preview` succeed (internal distribution) with secrets set.
- [ ] `site/privacy.html` and `terms.html` render correctly on mobile and list exactly the data flows above; the About screen links (T-110) resolve to them.
- [ ] `docs/STORE-LISTING.md`, `docs/RELEASE.md`, `docs/HAPPY-PATH.md` exist and are complete; the happy-path run is recorded with device/OS and every line is ✅ or links a ticket.
- [x] `bunx expo-doctor` reports no issues; `bun run check` passes.
- [x] Tests added: none required (documentation ticket); existing suites green.

## Out of scope

- Actual store submission and review answers. Marketing site beyond the one-screen landing. Universal-link association files (needs the domain; add to `docs/RELEASE.md` as a follow-up).

## Notes (filled by the implementer)

- Shipped: `eas.json` (3 profiles per plan), `site/` (landing, privacy, terms, strava handoff, styles, `.nojekyll`, CNAME `prset.app`, plus `privacy/`+`terms/` index copies so the About links `/privacy` `/terms` resolve), `docs/RELEASE.md` / `STORE-LISTING.md` / `HAPPY-PATH.md` (run table present, all boxes ☐ — no devices attached). Doctor fixed to 21/21 via a fingerprint override + one directory-check exclusion (rationale in RELEASE.md §7); prebuild `--clean` passes on iOS and Android, `ios/`+`android/` stay ignored and were removed after validation.
- Left: version stays `0.1.0` (1.0.0 gated on a green device run, RELEASE.md §4); preview EAS builds need `eas init` + secrets; happy-path table needs a human run on iPhone + Android.
- 2026-09-16 (orchestrator): gates re-verified without devices — `bunx expo-doctor` 21/21 (fixed the SDK-patch drift with `expo install --fix` + a clean `node_modules` reinstall to dedupe nested `expo-constants/file-system/font/keep-awake`; `package.json` + `bun.lock` updated, all within SDK 57), `bun run check` green (typecheck + lint 0 + 672 tests), zero hex literals outside `tokens.ts`. Still device-bound: EAS preview builds, happy-path human run, mobile render sign-off, the 6 dark-register screenshots.
// TODO(visual): render site/privacy.html + terms.html on a real mobile viewport (dark register, FR + EN anchor) before publishing to Pages.
// TODO(visual): screenshot list in STORE-LISTING.md needs the 6 dark-register captures (Board order) plus light variants.
// Blocked on: human device run (happy path), mobile render sign-off, EAS account + secrets for preview builds.
