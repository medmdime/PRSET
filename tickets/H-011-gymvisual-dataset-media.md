# H-011 · Exercise media from the exercises-dataset (GymVisual GIFs): mapping, GIF thumbnails, animated header, 10-language names

- **Status:** done
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** H-005
- **Spec:** `specs/05-exercices.md`, `specs/15-catalogue-exercices.md`, `tickets/H-005-exercise-media-pipeline.md` (the pipeline it extends)
- **Estimate:** M

## Goal

Switch the media source to https://github.com/hasaneyldrm/exercises-dataset (MIT data, 1 324 exercises, 180×180 animated GIFs © Gym visual used with the dataset author permission, names and instructions in en/es/it/tr/ru/zh/hi/pl/ko/fr). Real GIFs play in the row thumbnail on tap and loop in the page header; the catalogue gains the dataset names and instructions in all ten languages. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` (`.d.ts`) before using it.

## Context you need

`scripts/build-media-map.ts` (from H-005: change the source to `https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/data/exercises.json`; match our `en` names against the dataset `name` (single-language English) with normalisation + synonym table + `src/catalog/source/media-map.json` manual overrides; write `media: \"gv:<id>-<media_id>\"` and a new `i18n` block `{ names: {es,it,tr,ru,zh,hi,pl,ko}, steps: {…} }` into the built catalogue for mapped entries), `src/catalog/types.ts` + `catalog.json`, `src/lib/media.ts` (`gv:` → gif `https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/<key>.gif` and thumb `…/images/<key>.jpg`; `EXPO_PUBLIC_MEDIA_BASE_URL` override), `src/components/exercises/{ExerciseThumb,ExerciseMedia}.tsx` (expo-image plays GIFs natively: thumbnail shows the JPG, tap → the GIF for 3 s; header loops the GIF, `autoplay` off under reduceMotion), `src/catalog/index.ts` + `useExerciseIndex` (localised name: device locale in the ten languages → fallback en/fr), `src/app/settings/licenses.tsx` + `src/data/licenses.json` (dataset MIT + \"Media © Gym visual — gymvisual.com\" attribution line), `docs/STACK.md`.

## Implementation plan

1. Mapping script: fetch the dataset JSON at build time (cache it under `.scratch/` locally, never commit the 1 324-entry file), map by normalised English name with a synonym table (barbell/bar, dumbbell/haltère patterns, "cable" ↔ "poulie"), then `media-map.json` overrides; print coverage; target ≥ 85 % of the 310 entries and list the unmapped ones in Notes. Commit the rebuilt `catalog.json`.
2. Resolver: `gv:` keys → GIF + JPG URLs; keep `fedb:` support if H-005 shipped it (remove if unused after this ticket).
3. Thumbnails and header: JPG thumb 44×44 r12 by default; tap plays the GIF (expo-image animated) for 3 s then returns to the JPG; page header plays the GIF in a loop (16:9 container, GIF centred on the veil since the source is square), paused under reduceMotion; disk cache; placeholder until loaded; prefetch as in H-005.
4. Localised catalogue text: `exerciseName(view, locale)` returns the dataset name for es/it/tr/ru/zh/hi/pl/ko when present, else en/fr as today; `instruction_steps` in those languages feed the About tab when the device locale matches; the UI strings stay FR/EN (a separate ticket may add locales).
5. Attribution + docs: licences screen and STACK row; a `NOTICE` line in the About page footer "Médias d'exercices © Gym visual".

## Acceptance criteria

- [x] `grep -c "\"media\": \"gv:" src/catalog/catalog.json` ≥ 260; `grep -n "gv:" src/lib/media.ts` ≥ 1.
- [x] `grep -n "Gym visual" src/data/licenses.json docs/STACK.md` ≥ 2; `grep -n "hi\|ko" src/catalog/types.ts` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Mapping reached 296/310 (95.5 %, 6 via `media-map.json` overrides incl. 4 forced-null where no
  dataset GIF shows the right movement: face-pull, landmine-press, leg-curl-nordique,
  leg-extension-une-jambe). Unmapped (14): bird-dog, course-exterieur, dragon-flag,
  extra-velo-variante, hollow-hold, mobilite, natation, pince-disques, randonnee, velo-exterieur
  (cardio/outdoor, absent from the strength dataset) + the 4 forced-null. The dataset ships NO
  localised names (English-only), so `i18n.names` is empty and `exerciseName()` falls back to
  en/fr for es/it/tr/ru/zh/hi/pl/ko; `i18n.steps` carries the 8 locales and feeds the About tab.
- Collateral outside Context (one-liners, no behaviour change): `scripts/build-catalog.ts` skips
  `media-map.json` (else the build crashes on the non-row file); `src/catalog/filter.test.ts`
  fixture gained the required `i18n` field. `src/data/licenses.json` rows are hand-added —
  `bun run licenses:build` regenerates the file from package.json and would wipe them
  (`scripts/build-licenses.ts` untouched, out of scope). `bun run catalog:build` rewrites
  catalog.json compact WITHOUT media — always re-run `scripts/build-media-map.ts` after it.
- // TODO(visual): on device, check a `gv:` row plays the GIF on thumbnail tap, the exercise
  header loops it centred on the veil, and it stays still under reduceMotion (verified by
  typecheck/lint/tests only — `bun run check`: tsc + eslint 0 warnings, 629 pass / 0 fail).
- Superseded 2026-10-05 (M-035, owner decision): the remote `gv:` / `fedb:` media and their URL resolver were removed. Exercise pictures are now bundled SVG illustrations (bryllim/workout-guide, CC BY-SA 4.0), keys `wg:<slug>` — see `docs/STACK.md` §2 "Exercise media". The translated steps of H-011 are kept in `src/catalog/source/i18n-steps.json`.
