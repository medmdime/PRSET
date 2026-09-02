# T-021 · Finish flow 13.6/13.7: unvalidated modal, Summary, save + PRs + aggregates, routine update diff

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-014, T-003
- **Spec:** `specs/03-seance-logger.md` §3.10 (steps 1–3), §3.13 (formulas), `specs/13-maquettes-logger.md` §13.6, §13.7, `specs/04-routines-programmes.md` §4.6, `specs/08-social-partage.md` §8.3 (3 visibility levels — kept as a local attribute), `specs/11-design-system.md` §11.5 (modal task = scrim + background pushed back), §11.8 (haptics)
- **Board:** "Résumé" screen of Parcours 1 (Lundi 10 août · 18:32 → 19:44 · Modifier · Durée / Volume / Séries · 🏆 Records battus · Muscles travaillés · Visibilité · description · Jusqu'à 3 photos · Enregistrer la séance) and the sheet "Mettre à jour Push A ? · Développé couché 80 → 82,5 kg · Dips lestés +17,5 → +20 kg · Mettre à jour / Non, garder les cibles"
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

Tapping **Terminer** ends the workout properly: if sets are not validated a modal offers to
validate all / remove them / continue; then the **Résumé** screen lets the user fix title, date and
duration, see stats and records, add a description, up to 3 photos and a visibility; **Enregistrer
la séance** persists everything (aggregates, PR flags, personal records recomputed), then — if the
workout came from a routine and loads changed — proposes to update the routine with a line-by-line
diff; finally routes to the celebration when at least one record was set, otherwise to the saved
workout.

## Context you need

- `finishWorkout(db, id, opts)` in `src/db/repo/workouts.ts` returns `{ workout, records: RecordHit[] }`
  and already: marks completed, computes `volumeKg / setCount / prCount`, writes `pr_flags`, calls
  `recomputeRecords`. `routineTargetsDiff(db, routineId, workoutId)` and
  `applyWorkoutToRoutine(db, routineId, workoutId)` in `src/db/repo/routines.ts`
  (`docs/REPOSITORIES.md`). If a function is missing, add it to the repo **with a bun test**.
- Store `src/store/active-workout.ts` (T-010): `finish(opts)` wraps the repo call and clears the
  active workout; add `summaryDraft` state `{ title, startedAt, endedAt, description, photos: string[],
  visibility, publishToStrava: boolean }` (the last one is only stored for T-101; default
  `settings.stravaAutoPublish && visibility !== 'private'`).
- Domain: `formatChrono`, `formatWeight`, `workoutDurationS` (`src/domain/calc.ts`); records come
  from the repo result (`kind`, `value`, `previous`, `weightKg`).
- UI: `Screen`, `Text`, `Button`, `Card`, `SegmentedControl`, `Field` (multiline), `ConfirmDialog`,
  `Sheet`, `Chip` (T-002). Silhouette `src/components/charts/Silhouette.tsx` (T-043) — if absent,
  render muscle `Chip`s (primary muscles of the workout's exercises, from the catalogue / custom
  exercises via `resolveExercise`).
- Photos: `expo-image-picker` `launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8,
  allowsMultipleSelection: true, selectionLimit: 3 - photos.length })` and `launchCameraAsync`;
  copy the picked file into the app documents dir with the new expo-file-system API
  (`new File(uri).copy(new File(Paths.document, 'photos', `${newId()}.jpg`))`, create the
  `Directory` first) and store the resulting `uri` via `addWorkoutPhoto`.
- Visibility is a local attribute now (no social): it still matters for Strava (private never
  publishes) and share defaults. Default = `settings.defaultVisibility`.
- Spec 13.7 anatomy: header « ‹ Retour · Enregistrer ◉ », title editable, date/time caption editable,
  STATS card (`numLg` tabular: durée · volume · 🏆 n), RECORDS card, silhouette, description (500),
  photos (max 3), visibility segmented.

## Implementation plan

1. Unvalidated-sets modal — `src/components/logger/UnvalidatedSetsDialog.tsx` using
   `ConfirmDialog` with three actions: « Tout valider » (primary → `completeAll: true`), « Les
   supprimer » (secondary → `dropUncompleted: true`), « Continuer la séance » (ghost → dismiss).
   Count = sets with `completed === false` and `setType !== 'W'`? No — **all** uncompleted sets count
   (warm-ups included). Title `workout.unvalidated.title` with `{{count}}`.
2. Terminer handler in `src/app/logger/index.tsx`: if uncompleted > 0 show the dialog, else go
   straight to `router.push('/logger/summary')`. The chosen option is stored in the store
   (`finishOptions`) and applied when saving (sets are NOT modified until Enregistrer, so « Continuer »
   keeps everything intact).
3. `src/app/logger/summary.tsx`:
   - Title `Field` (inline, `type.title`), date/time row (tap → `StartTimeSheet` from T-020 for
     start, and a duration `Stepper` in minutes for end; end must be ≥ start + 1 min).
   - STATS `Card`: three columns, values in `numLg` tabular (`formatChrono(duration)`,
     `formatWeight(volume, unit, { tonnes: true })`, `🏆 {{count}}`), labels in `micro` `t3`.
     Volume/records are computed **live** from the draft via `workoutVolumeKg` + `detectRecords`
     (bests from `getBests(db, exerciseId, { excludeWorkoutId })`) so they match what will be saved.
   - RECORDS `Card` (only if ≥ 1): rows "🏆 Développé couché — 1RM estimé 102,5 kg (+2,5)"; kind
     labels from i18n `records.kind.max_weight|e1rm|session_volume|reps_at_weight`.
   - Silhouette or chips fallback (see Context).
   - Description `Field` multiline, `maxLength 500`, placeholder `workout.summary.description`.
   - Photos row: thumbnails 72×72 radius 12 with a remove ✕, "+" tile until 3; sources sheet
     (Appareil photo / Galerie).
   - Visibility `SegmentedControl` (Publique · Abonnés · Privée) — keep the three values for data
     compatibility; label the middle one « Proches » in FR/EN copy? **No** — keep spec wording.
   - Strava row (only when `settings.stravaAutoPublish` is true or a Strava account is linked —
     read a `stravaLinked` flag from `src/integrations/strava/store.ts` if it exists, else hide):
     `Toggle` "Publier sur Strava" bound to `summaryDraft.publishToStrava`, disabled + off when
     visibility is private.
   - Footer: `Button` « Enregistrer la séance » (primary, lg, `haptics.medium`).
4. Save: `finish({ ...draft, ...finishOptions })` → result `{ workout, records }`. Then:
   a. If `workout.routineId` and `routineTargetsDiff(db, routineId, workout.id)` is non-empty →
      present `src/components/logger/UpdateRoutineSheet.tsx`: title « Mettre à jour {{routine}} ? »,
      rows "Développé couché   80 → 82,5 kg" (from/to formatted in the user's unit; reps changes as
      "8 → 10 reps"), buttons « Mettre à jour » (primary → `applyWorkoutToRoutine`) / « Non, garder
      les cibles » (ghost). Await the choice.
   b. If `records.length > 0` → `router.replace('/logger/celebration?workoutId=…')` (T-022; until it
      exists, replace to the detail).
   c. Else → `router.replace('/workout/' + id)` (T-051; until it exists, `router.dismissAll()`).
   Also `touchRoutineUsed(db, routineId)` and emit a debounced sync trigger `sync.requestBackup()`
   if `src/sync` exists (guard with optional import — do not add a dependency on T-082).
5. Edge: saving with 0 validated sets is allowed but shows a `ConfirmDialog` "Aucune série validée —
   enregistrer quand même ?".
6. i18n: `workout.summary.*` exist; add `workout.summary.dateRow` ("{{date}} · {{start}} → {{end}}"),
   `workout.summary.noSets.title/confirm`, `workout.summary.photoSource.camera/library`,
   `workout.summary.strava`, `records.kind.*`, `workout.updateRoutine.diffReps` — FR then EN.

## Acceptance criteria

- [x] Terminer with 3 unvalidated sets shows "3 séries non validées" with the three options; « Tout valider » saves them as completed with their placeholder values; « Les supprimer » drops them; « Continuer » returns to the logger unchanged.
- [x] The Résumé shows duration, volume (warm-ups excluded, spec 03.13) and record count matching the saved values to the unit.
- [x] Editing the start time or duration on the summary changes the saved `startedAt/endedAt`.
- [x] Up to 3 photos can be added and removed; files are copied under the documents dir and rows exist in `workout_photos`.
- [x] Enregistrer → `workouts.status = 'completed'`, `volumeKg/setCount/prCount` set, `personal_records` updated, `pr_flags` on record sets; the active workout and banner are gone.
- [x] From a routine with changed loads, the update sheet lists each change as "80 → 82,5 kg"; « Mettre à jour » rewrites the routine targets, « Non » leaves them.
- [x] With ≥ 1 record the app routes to the celebration; otherwise to the workout detail (or home).
- [x] Repository tests: `finishWorkout` aggregates + `routineTargetsDiff`/`applyWorkoutToRoutine` in `src/db/repo/*.test.ts` (bun:sqlite).
- [x] `bun run check` passes.

## Out of scope

- Celebration screen (T-022), share image (T-023).
- Actual Strava publishing (T-101) — only the boolean is stored here.
- Silhouette drawing (T-043); workout detail screen (T-051).

## Notes (filled by the implementer)

Implemented `active-workout` summaryDraft/finishOptions/finish, `UnvalidatedSetsDialog` 3-way confirm, `UpdateRoutineSheet`, `summary.tsx` with title/date/duration, stats volume/records live via `detectRecords`, silhouette fallback chips, description 500, photos 3 via image-picker+File, visibility segmented, Strava toggle, routine diff via `routineTargetsDiff`/`applyWorkoutToRoutine`, navigation to celebration/detail, `Terminer` handler with unvalidated modal, `bun run check` 150 pass.


