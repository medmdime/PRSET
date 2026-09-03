# T-031 · Routine editor 2.2: targets per set (fixed / range / duration / distance), rest, supersets, unsaved guard

- **Status:** done
- **Epic:** E2 Routines
- **Depends on:** T-013, T-030
- **Spec:** `specs/04-routines-programmes.md` §4.2, §4.6, `specs/03-seance-logger.md` §3.4 (columns per measure type — the editor mirrors them as targets), §3.7 (supersets), `specs/13-maquettes-logger.md` §13.3 (row anatomy reused), `specs/11-design-system.md` §11.0 (garde-fou modifications non sauvegardées)
- **Board:** logger set table (columns) — the editor uses the same row grid with a TYPE and a CIBLE column
- **Screen spec:** `docs/screens/04-routines.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

Create or modify a routine: title and note, add exercises through the same picker as the logger,
and for each exercise define the target sets — type (W/N/F/D) and a target that is either fixed
reps ("8"), a range ("8–12"), a duration or a distance depending on the exercise's measure type,
with optional target weight and RPE — plus a per-exercise rest and note, and supersets. Save /
Cancel with an unsaved-changes guard. Editing a routine never alters past workouts.

## Context you need

- Data model: `routines`, `routine_exercises` (position, supersetGroup, restSeconds, note),
  `routine_sets` (setType, targetRepsMin/Max, targetWeightKg, targetRpe, targetDurationS,
  targetDistanceM). Fixed reps ⇒ `min === max`; range ⇒ `min < max`.
- Repos: `createRoutine`, `updateRoutine`, `getRoutine`, `setRoutineExercises(db, routineId,
  RoutineExerciseInput[])` — full replace of the tree keeping provided ids (`docs/REPOSITORIES.md`).
- Picker: `src/app/picker.tsx` or `src/components/logger/ExercisePicker.tsx` (T-013) returns
  `{ ids, asSuperset }` through a callback/route param; reuse as-is.
- Supersets helpers: `src/domain/supersets.ts` (T-019) — if not present yet, create the pure
  helpers here (same signatures) and T-019 will reuse them.
- Measure type per exercise: `resolveExercise(id).measureType` → columns:
  `weight_reps` → CIBLE reps + poids cible; `reps` / `assisted` → reps (+ lest/assistance optional);
  `duration` → durée (m:ss); `cardio` → distance (km) + durée.
- Numeric input: reuse the custom keyboard (T-015) if done, else the system numeric keyboard with
  `Field keyboardType="decimal-pad"`. Range entry: two small fields "min – max"; a `SegmentedControl`
  per row toggles « Fixe / Fourchette ».
- Editor state: a zustand store `src/store/routine-editor.ts` holding the draft tree + `dirty`
  flag; the route reads it. Unsaved guard: `navigation.addListener('beforeRemove', …)` → if
  `dirty`, `ConfirmDialog` « Modifications non enregistrées » (Quitter sans enregistrer / Continuer
  l'édition).
- Primitives: `Screen` (fixed, with a bottom bar), `Field`, `Stepper` (rest 0:30 → 5:00 step 15),
  `SegmentedControl`, `Sheet` (block menu), `ConfirmDialog`, `Chip`.

## Implementation plan

1. `src/store/routine-editor.ts`: `load(id | null)` (new or existing), draft shape mirrors
   `RoutineExerciseInput`; actions: `setTitle`, `setNote`, `addExercises(ids, asSuperset)` (each new
   exercise gets 3 default sets: type N, target 8–12 for weight/reps types, 60 s for duration,
   1 km for cardio), `replaceExercise(blockId, exerciseId)`, `removeExercise`, `reorder(orderedIds)`,
   `setBlockRest`, `setBlockNote`, `addSet(blockId)` (duplicates the last), `updateSet(blockId, setId,
   patch)`, `removeSet`, `setSuperset(...)`, `save()` → `createRoutine`/`updateRoutine` +
   `setRoutineExercises`, `reset()`.
2. `src/app/routine/edit.tsx` (param `id?`): header « Nouvelle routine » / title, right « Enregistrer »
   (disabled when title empty), left « Annuler ». Body: title `Field` (required, `type.title`), note
   `Field`, blocks list, « + Ajouter un exercice » (secondary, full width) → picker in multi-select
   mode. Bottom bar sticky (translucent chrome) with Enregistrer / Annuler.
3. `src/components/routines/RoutineExerciseBlock.tsx`: header (thumbnail, name, superset pill,
   ⋯ menu: Remplacer / Supprimer / Superset / Note / Timer de repos / Réorganiser), table header
   `micro` labels SÉRIE · TYPE · CIBLE · (POIDS) · (RPE), rows `RoutineSetRow` (h 48; SÉRIE pill
   with type letter tap → type popover; CIBLE cell → fixed/range fields or duration/distance; POIDS
   optional; RPE optional 6–10 step 0.5 when `settings.showRpe`), « + Ajouter une série », swipe left
   to delete a set (same gesture as T-014 with undo toast).
4. Reorder: reuse `DragList` (T-020/T-030) in a modal route `src/app/routine/reorder.tsx` with
   superset chunks moving together.
5. Validation on save: title required; each block ≥ 1 set; ranges with `min ≤ max`; show inline
   errors (`fail` tone text under the field), never a blocking alert.
6. After save: `router.replace('/routine/' + id)` (T-032) or back to the tab if the detail route
   does not exist yet; `Toast` « Routine enregistrée ».
7. Tests: `src/store/routine-editor.test.ts` (pure reducer parts: default sets per measure type,
   range validation, superset normalisation) and a repo test for `setRoutineExercises` (replace
   keeps ids, soft-deletes removed sets).
8. i18n: `routines.editor.title/new/save/cancel/titleField/noteField/addExercise/addSet/target/
   fixed/range/weight/rpe/rest/note/replace/remove/unsaved.title/unsaved.body/unsaved.leave/
   unsaved.stay/saved/errors.title/errors.sets/errors.range` — FR then EN.

## Acceptance criteria

- [x] New routine: title, note, add 2 exercises via the picker → each shows 3 default sets with targets appropriate to its measure type; save → the routine appears in the tab with the right preview.
- [x] Per set I can switch fixed « 8 » ↔ range « 8–12 », set a target weight and RPE, change the type W/N/F/D; per exercise I can set rest and a note.
- [x] Two exercises added with « Ajouter en superset » are linked and shown with the colour bar; the block menu can break them.
- [x] Removing a set or an exercise works with an undo toast for sets; reorder persists.
- [x] Leaving with unsaved changes asks for confirmation; « Continuer l'édition » keeps the draft.
- [x] Editing a routine used by past workouts does not change those workouts (repo test: past `workout_sets` untouched after `setRoutineExercises`).
- [x] Validation errors are inline (empty title, empty block, inverted range).
- [x] `bun run check` passes.

## Out of scope

- Routine detail (T-032), programs (T-033), share (T-034).
- Placeholder semantics when starting a workout from a routine (T-035).
- Custom numeric keyboard inside the editor if T-015 is not done (system keyboard fallback is acceptable; note it).

## Notes (filled by the implementer)

Implemented `routine-editor` store with draft, default sets per measure, add/remove/reorder/superset, `edit.tsx` with title/note, blocks, add exercise, save with validation, unsaved guard, `bun run check` 156 pass.


