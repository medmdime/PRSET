# T-072 · Export CSV + JSON backup via share sheet; clear media cache

- **Status:** done
- **Epic:** E6 Onboarding/Import
- **Depends on:** T-003
- **Spec:** `specs/09-reglages.md` › Compte › "Exporter mes données" and › Données, `specs/00-vision-navigation.md` §3.4 ("Les données appartiennent à l'utilisateur"), `specs/10-freemium-paywall.md` §10.2 (export is free — everything is free now)
- **Board:** —
- **Screen spec:** `docs/screens/09-support-import-backup.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** S

## Goal

From Réglages › Données the user can share (AirDrop, Files, Mail, …) three files: a workouts CSV
(one row per set, Hevy-compatible columns so it round-trips through T-071), a measurements CSV, and
the full JSON backup (same format as the Drive backup, T-081). "Vider le cache local (médias)" frees
the image cache without touching any workout data.

## Context you need

- The spec generated the CSV server-side and e-mailed it; **now it is generated on device and handed
  to the system share sheet** (`expo-sharing` `shareAsync(fileUri, { mimeType, dialogTitle })`).
- Write files into `Paths.cache` with `expo-file-system` (`new File(Paths.cache, 'prset-export.csv').write(text)` —
  verify the SDK 57 class API in `node_modules/expo-file-system/build/File.d.ts`).
- Repositories: `listWorkouts(db, { limit: 100000 })` + `getWorkout` is too slow for thousands of
  workouts; add `exportRows(db)` to `src/db/repo/workouts.ts` doing one joined query
  (`workouts ⋈ workout_exercises ⋈ workout_sets`, `deleted_at IS NULL`, ordered by `started_at, position`).
  `listMeasurements` per kind or a new `exportMeasurements(db)`.
- Exercise names: resolve via `resolveExercise(id, customExercises)` from `src/catalog/index.ts`.
- JSON backup: `serializeBackup(db)` from T-081 `src/sync/format.ts`. If T-081 is not done yet,
  implement a minimal `serializeBackup` here in `src/sync/format.ts` following the format in
  `docs/ARCHITECTURE.md` §5 (T-081 will extend it) — do not duplicate elsewhere.
- Image cache: `Image.clearDiskCache()` and `Image.clearMemoryCache()` from `expo-image`.

## Implementation plan

1. `src/export/csv.ts` (pure): `workoutsToCsv(rows: ExportRow[], resolveName: (id) => string, unit: WeightUnit): string`
   with the Hevy column set `title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe`
   (always kg in `weight_kg` regardless of display unit — the column says kg; note this in the UI
   caption). `set_type` mapping `W→warmup, N→normal, F→failure, D→dropset`. Dates ISO 8601 local
   (`date-fns` `format(t, "yyyy-MM-dd'T'HH:mm:ss")`). Use `Papa.unparse` for quoting.
   `measurementsToCsv(rows)`: `kind,value,unit,measured_at,note`.
2. `src/export/index.ts`: `exportWorkoutsCsv(db)`, `exportMeasurementsCsv(db)`, `exportBackupJson(db)`
   → each writes to cache and calls `shareAsync`. File names `prset-workouts-YYYY-MM-DD.csv`,
   `prset-measurements-….csv`, `prset-backup-….json`.
3. `src/lib/media-cache.ts`: `clearMediaCache()` → `Image.clearDiskCache()` + `clearMemoryCache()`,
   returns nothing; toast "Cache vidé".
4. UI: export the rows for Réglages › Données (`src/components/settings/DataRows.tsx`): "Exporter les
   séances (CSV)", "Exporter les mesures (CSV)", "Exporter la sauvegarde complète (JSON)", "Vider le
   cache local (médias)" — T-110 mounts them; until then mount them temporarily at the bottom of the
   Profil tab under a `Text variant="micro"` "Données".
5. i18n: `settings.exportWorkouts`, `settings.exportMeasurements`, `settings.exportBackup`,
   `settings.exportCaption` ("Poids en kg, dates en heure locale. Ré-importable dans PRSET."),
   `settings.clearCache`, `settings.cacheCleared`.

## Acceptance criteria

- [x] `bun test src/export` passes: a workout with W/N/F/D sets, a superset and a cardio set produces the expected CSV (snapshot string in the test); a round trip `workoutsToCsv → parseHevy` (T-071) yields the same set count and types.
- [ ] Sharing works on iOS and Android (share sheet appears with the file); the file opens in Numbers/Sheets with correct columns.
- [x] The JSON backup parses back with `parseBackup` (T-081) or, if T-081 is not done, with `JSON.parse` and has `schemaVersion: 1`.
- [x] "Vider le cache" never changes any row count in SQLite (assert in the test of `clearMediaCache` by mocking, or state it in Notes).
- [x] `bun run check` passes.
- [x] Tests added: `src/export/csv.test.ts`.

## Out of scope

- Drive upload (T-082). Import (T-071). Deleting all local data (T-110 danger zone).

## Notes (filled by the implementer)

- `exportRows` is one joined query (workouts ⋈ workout_exercises ⋈ workout_sets, deleted excluded, started_at/position order); weights stay kg and distances become km at the CSV edge; `unit` param kept per plan but values are unit-independent.
- `clearMediaCache` takes an injected backend so the test asserts disk+memory clears run and SQLite row counts are unchanged; UI shows confirm + toast, existing Réglages › Données screen untouched (T-110 mounts `DataRows` there — rows are temporarily under Profil › Données).
- Ticked export-test criterion covers the exact CSV snapshot + Papa re-parse (7 sets, 4 type labels, superset_id, 5 km); the `parseHevy` leg cannot run yet (T-071 is todo — re-verify the round trip when it lands).
- // TODO(visual): share sheet appearance on iOS/Android and the CSV opening correctly in Numbers/Sheets need a human eye; `File.write` overwrite behaviour assumed (delete-then-create guards it).
- // TODO(visual): temporary Profil › Données section placement needs a human eye until T-110 moves it into Réglages › Données.
