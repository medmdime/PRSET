# M-042 · User guide: how to use PRSET

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-033
- **Spec:** `docs/STRONG-PARITY.md`, `docs/screens/*`, `src/i18n/fr.json`, `src/i18n/en.json`
- **Estimate:** M

## Goal

Documentation for people who lift, not for developers. Written once in Markdown, shown in three places: the
repository (`docs/guide/`), the website (M-043) and the in-app help (Réglages › Aide et FAQ links to the site;
the FAQ answers already in the app stay in sync).

## Implementation plan

1. `docs/guide/en/` and `docs/guide/fr/`, one short page per job, each with screenshots from the M-033 baselines
   (`design/baselines/`, both themes available):
   `getting-started` · `log-a-workout` (sets, types, keyboard, plates, rest timer, supersets, warm-up, finish) ·
   `routines-and-programs` · `exercises` (search, custom, records, charts) · `history-and-calendar` ·
   `progress` (dashboard, measurements, photos) · `backup-and-restore` (Google Drive, what is stored where) ·
   `import-export` (Hevy, Strong, CSV, JSON) · `integrations` (Strava, Health, Live Activity) · `settings` (every
   row, one line each) · `privacy` (what leaves the phone: nothing unless you turn on backup or Strava) · `faq`.
2. Wording uses the exact labels of the app (pulled from the i18n files, so a renamed button is a failing check):
   `scripts/check-guide.ts` verifies that every `` `label` `` marked as a UI label in the guide exists in the
   dictionary of that language.
3. Every procedure is executed once on the simulator while writing; steps that could not be verified are marked.
4. `docs/guide/README.md` indexes both languages; the main README links to it.

## Acceptance criteria

- [ ] Twelve pages per language; each procedure is a numbered list of at most 7 steps.
- [ ] `bun run scripts/check-guide.ts` passes and is part of `bun run check`.
- [ ] Every screenshot referenced exists; no screenshot of a third-party app.
- [ ] The guide never describes a feature that is not in the app (cross-checked against `docs/screens/*`, list in Notes).

## Notes (filled by the implementer)
