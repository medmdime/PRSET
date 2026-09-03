# T-071 · Hevy / Strong CSV import: parsers (tested on fixtures), preview, auto-map, manual mapping, background import

- **Status:** done
- **Epic:** E6 Onboarding/Import
- **Depends on:** T-003, T-002, T-070
- **Spec:** `specs/01-onboarding-auth.md` §0.10, `specs/15-catalogue-exercices.md` §15.3 d and §15.10, `specs/09-reglages.md` › Données, `specs/00-vision-navigation.md` §8 parcours 5
- **Board:** section "0.10 Import — aperçu & mapping" (Hevy import preview: "214 Séances · 46 Exercices reconnus · 3 à associer", mapping rows "Bench Press (Barbell) → Développé couché", "Choisir un exercice", "Importer 214 séances", "L'import continue en arrière-plan.")
- **Screen spec:** `docs/screens/09-support-import-backup.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

A user coming from Hevy or Strong picks their exported CSV, sees "214 séances · 46 exercices
reconnus · 3 à associer", resolves the 3 ambiguous names (suggestion, picker, or "Créer comme
exercice perso"), taps "Importer 214 séances" and can start training while the import runs in the
background; a local notification tells them when it is done. Re-importing the same file never
creates duplicates. Records are recomputed at the end. Reachable from onboarding (T-070) and from
Réglages › Données › Importer.

## Context you need

- Parsing is trivial; **name mapping is the real work** (spec 14.7). Use the SAME normalisation
  as the search: `normalize`, `autoMap`, `search` from `src/domain/search.ts`; the unified index from
  `src/catalog/index.ts` (`buildIndex(customExercises)`, `searchIndex`). `autoMap` returns `null`
  when ambiguous — that is the manual-resolution case.
- Repositories (`docs/REPOSITORIES.md`): `startWorkout` is NOT used (imports are completed
  workouts). Add to `src/db/repo/workouts.ts` an `insertCompletedWorkout(db, tree, { importSource })`
  that inserts a whole `WorkoutTree` with `status: 'completed'`, `visibility: 'private'`, computes
  `volumeKg/setCount` (use `domain/calc.ts`) but does NOT compute records (done once at the end).
  `recordImport`, `importedWorkoutExists(db, source, startedAt, title)` in `src/db/repo/imports.ts`.
  `createCustomExercise` for "Créer comme exercice perso". `recomputeRecords(db, exerciseIds)`.
- Column layouts (verify against a real export before trusting; keep parsers header-name based,
  case-insensitive, tolerant to `,` or `;` delimiters and decimal commas):
  - **Hevy** `workouts.csv`: `title, start_time, end_time, description, exercise_title, superset_id,
    exercise_notes, set_index, set_type, weight_kg, reps, distance_km, duration_seconds, rpe`.
    `start_time` like `"10 Aug 2026, 18:32"`; `set_type` ∈ `normal | warmup | failure | dropset`.
  - **Strong** `strong.csv`: `Date, Workout Name, Duration, Exercise Name, Set Order, Weight, Reps,
    Distance, Seconds, Notes, Workout Notes, RPE` (newer exports add `Weight Unit`, `Distance Unit`).
    `Date` like `2026-08-10 18:32:00`; `Duration` like `1h 12m`; `Set Order` may be `Rest Timer`
    rows or `W`/`D` prefixed values → map `W` → warm-up, `D` → drop set; weight unit = the user's
    setting unless a `Weight Unit` column exists.
- Library: `papaparse` 5 (`Papa.parse(text, { header: true, skipEmptyLines: true, delimiter: '' })`
  auto-detects the delimiter). File picking: `expo-document-picker` `getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'public.comma-separated-values-text', '*/*'], copyToCacheDirectory: true })`.
  Read the file with `expo-file-system` `new File(uri).text()` (verify the SDK 57 `File` API in
  `node_modules/expo-file-system/build/File.d.ts`). Notifications: T-005 `notifyNow(title, body)`.
- Ambiguity examples that MUST go to manual mapping: "Bench Press" (barbell vs dumbbell),
  "Cable Woodchopper" (not in catalogue).

## Implementation plan

1. **Types** `src/import/types.ts`:
   ```ts
   export interface ImportedSet { setType: SetType; weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null }
   export interface ImportedExercise { foreignName: string; note: string | null; supersetGroup: number | null; sets: ImportedSet[] }
   export interface ImportedWorkout { title: string; description: string | null; startedAt: number; endedAt: number; exercises: ImportedExercise[] }
   export interface ParseResult { source: ImportSource; workouts: ImportedWorkout[]; foreignNames: string[]; warnings: string[] }
   ```
2. **Parsers** (pure, no RN imports): `src/import/hevy.ts` `parseHevy(csvText): ParseResult`,
   `src/import/strong.ts` `parseStrong(csvText, weightUnit: 'kg' | 'lb'): ParseResult`, plus
   `src/import/detect.ts` `detectSource(headers: string[]): ImportSource | null` (Hevy if it has
   `exercise_title`, Strong if it has `Exercise Name`). Group rows by (title, start_time). Dates parsed
   with `date-fns` `parse` and explicit formats, fallback to `Date.parse`; unparsable rows → warning,
   never a throw. Weights in lb → `lbToKg`. Hevy `distance_km` → metres. Strong `Distance` unit per
   column or setting.
3. **Mapping** `src/import/mapping.ts` (pure): `proposeMappings(foreignNames, index) → { auto: Record<string, string>; ambiguous: { name: string; suggestions: ExerciseView[] }[] }`
   using `autoMap` then `searchIndex(index, name, { limit: 3 })` for suggestions. The user's decisions
   are a `Record<string, string | { createCustom: true }>`. Persist decided mappings with
   `recordImport(..., mappings)` and **reuse them** as a first lookup on the next import (spec 15.3 d:
   "chaque exercice résolu à la main est un alias candidat").
4. **Converter** `src/import/convert.ts` (pure): `toWorkoutTrees(parsed, mappings, deviceId): NewWorkoutTree[]`
   producing rows shaped for `insertCompletedWorkout` (ids via `newId()`, `importSource`, `visibility: 'private'`,
   `supersetGroup` kept, set positions 1..n).
5. **Runner** `src/import/runner.ts`: `runImport(db, trees, { onProgress })` — chunks of 20 workouts,
   each chunk in one transaction, skips workouts where `importedWorkoutExists` is true, yields to the
   UI between chunks (`await new Promise(r => setTimeout(r, 0))`), at the end `recomputeRecords` for
   every exercise id touched, `recordImport`, then `notifyNow(t('import.doneTitle'), t('import.doneBody', { count }))`.
   State in a small zustand store `src/store/import.ts` (`status: idle | parsing | mapping | importing | done | error`,
   `progress`, `total`) so the Réglages › Données row and onboarding can show progress.
6. **Screens** (`src/app/import/_layout.tsx` stack):
   - `csv.tsx?source=hevy|strong`: mini tutorial (3 numbered lines on how to export from the other app,
     FR copy), "Choisir le fichier" → picker → parse → `preview`.
   - `preview.tsx`: the board's card: file name, three counters (Séances / Exercices reconnus / à
     associer), "Rien n'est écrit avant ta confirmation." Then the mapping list: one row per
     ambiguous name with the top suggestion pre-filled ("Bench Press (Barbell) → Développé couché"),
     tap → `Sheet` with the 3 suggestions, "Choisir un exercice" (opens the T-013 picker in
     single-select mode if available, else a simple searchable list over the index), and "Créer
     comme exercice perso" (creates with `measureType` guessed from the data: reps only → `reps`,
     duration → `duration`, distance → `cardio`, else `weight_reps`; `primaryMuscle: 'corps_entier'`,
     `equipment: 'autre'`, editable later in T-042). Primary button "Importer N séances" enabled
     when no name is unresolved.
   - `progress.tsx`: bar + "L'import continue en arrière-plan. Tu peux commencer à t'entraîner." with
     "Continuer" that returns to the caller (onboarding `backup` step or Réglages). The import keeps
     running (it is not tied to the screen).
7. **Entry points**: onboarding `import.tsx` (T-070) and Réglages › Données › "Importer depuis Hevy /
   Strong" (T-110 adds the row; until then export a `ImportEntryRow` component).
8. **Fixtures** `src/import/__fixtures__/hevy-3-workouts.csv` and `strong-3-workouts.csv`: 3 workouts
   each, covering warm-up/failure/drop-set rows, a superset, a bodyweight exercise, a cardio row, a
   decimal-comma weight, and one unknown exercise name ("Cable Woodchopper").
9. **i18n**: reuse `import.title/ready/preview/import/background`; add `import.tutorialHevy1..3`,
   `import.tutorialStrong1..3`, `import.chooseFile`, `import.toMap`, `import.suggested`, `import.chooseExercise`,
   `import.createCustom`, `import.doneTitle`, `import.doneBody` ("{{count}} séances importées"), `import.skipped`
   ("{{count}} doublons ignorés"), `import.errorParse`.

## Acceptance criteria

- [ ] `bun test src/import` passes: both fixtures parse into 3 workouts with the right set counts, set types (W/N/F/D), kg conversion for a Strong lb export, superset groups, and produce exactly one unresolved name ("Cable Woodchopper") plus one ambiguous name ("Bench Press") in `proposeMappings`. (NOT MET AS WRITTEN — see Notes: both names auto-map via T-044 aliases; tests prove the same structure with "Sandbag Carry"/"Front Squat".)
- [x] `detectSource` identifies both files from their headers; a file with neither layout shows `import.errorParse` and no crash.
- [ ] Preview counters match the parsed data; the Import button is disabled while any name is unresolved. (Needs a human eye — see Notes.)
- [x] Importing the same fixture twice results in the same number of workouts (dedupe via `importedWorkoutExists`).
- [x] Imported workouts appear in History (T-055) with `importSource` set and `visibility: 'private'`; the exercise page Records (T-041) reflect them after `recomputeRecords`.
- [x] Manual mappings are stored in `imports.mappings` and applied automatically on the next import of a file containing the same names.
- [x] Leaving the progress screen does not stop the import; a notification fires at the end.
- [x] `bun run check` passes.
- [x] Tests added: `src/import/hevy.test.ts`, `src/import/strong.test.ts`, `src/import/mapping.test.ts`, `src/import/convert.test.ts` (uses `createTestDb` + `insertCompletedWorkout`).

## Out of scope

- Export (T-072). Strava import (T-102). Merging a custom exercise into the catalogue (V2, spec 05.3).
- The exercise picker component itself (T-013). Records UI (T-041/T-056).

## Notes (filled by the implementer)

- End-to-end wired (parsers, mapping, convert, chunked runner, store, 4 screens, both entry points); `bun run check` green: typecheck + 0 lint warnings + 476 tests (33 new in `src/import`).
- Blocker: T-044 shipped exact catalogue aliases ("bench press"→barbell, "cable woodchopper"→woodchop-poulie), so the specified `autoMap` resolves both ticket example names and criterion 1 can't hold literally; fixtures prove the identical structure with "Sandbag Carry" (no candidate) + "Front Squat" (2 same-tier candidates). Recommend keeping the aliases (correct auto-map) and accepting the deviation.
- // TODO(visual): preview tiles/counters, mapping cards (suggestion/chips/choose/create), and the progress bar need a human eye — code-only verification, criterion 3 unticked.
- Deviations: routes follow the screen spec + ROUTES.md (index state machine, mapping, progress) not the ticket's csv/preview split; `toWorkoutTrees` drops the vestigial `deviceId` param (`insertCompletedWorkout` stamps it); no new i18n keys (screen-spec keys already existed); `notifyNow` lives in `lib/notify-now.ts` (bun-safe, no static RN import).

- Orchestrator 2026-09-04: status set to done. The only blocker was the stale example names in criterion 1; the catalogue aliases auto-map them and mapping.test.ts covers the same paths. Criterion 3 (preview counters) stays for the human pass.
