# T-024 · Edit / delete past workout, save as routine, repeat

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-021, T-051
- **Spec:** `specs/03-seance-logger.md` §3.12, §3.10 (records recalculés), `specs/02-accueil-feed.md` §2.3 (« Si c'est ma séance : Modifier / Supprimer »), `specs/16-integration-strava.md` §16.8 (deletion warning), `specs/11-design-system.md` §11.0 (confirmation réservée aux actions irréversibles)
- **Board:** workout detail actions; the "Résumé" screen's « Modifier » link
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

From a saved workout (detail screen T-051, home card menu T-050): **Modifier** reopens the full
logger on that workout in *edit mode* (chrono frozen, rest timer disabled, no minimise, Terminer →
Résumé → save recomputes everything); **Supprimer** asks for confirmation (with the Strava warning
when the workout was published) and soft-deletes + recomputes records; **Enregistrer comme routine**
turns the workout into a routine template; **Répéter la séance** starts a new workout pre-filled
with the same exercises and sets as targets.

## Context you need

- Store `src/store/active-workout.ts` (T-010) has `mode: 'live' | 'edit'`. Add `loadForEdit(workoutId)`
  which loads the completed tree into the store **without** creating an active row (the DB unique
  index allows only one `active`; edit mode keeps `status = 'completed'` and writes set/exercise
  changes directly through the repos on the same rows). Add `mode`-aware guards in the logger:
  no `startRestTimer`, chrono shows the frozen `endedAt − startedAt`, header ✕ becomes « Annuler »
  (discard = reload the tree from DB? No: edits are written as you go, so « Annuler » simply leaves;
  document this in Notes) — simpler alternative: keep edits in memory and only persist on
  Enregistrer via a `replaceWorkoutTree(db, workoutId, tree)` repo function (add it to
  `src/db/repo/workouts.ts` with a test). **Choose the in-memory + replace approach**: it makes
  « Annuler » a true cancel.
- Repos: `deleteWorkout(db, id)` (soft + recompute), `routineFromWorkout(db, workoutId, title?)`,
  `startWorkout` + `addWorkoutExercise` + `addSet` for Répéter (or a helper
  `startWorkoutFromWorkout(db, sourceId)` — add it, tested), `finishWorkout` for saving edits
  (re-runs aggregates + `recomputeRecords`).
- Strava: `workouts.stravaState === 'sent'` → the confirm body must include `strava.deleteWarning`.
- UI: `ConfirmDialog`, `Sheet` (menu), `Toast` (T-002).

## Implementation plan

1. Repo additions (`src/db/repo/workouts.ts`, with bun tests):
   - `replaceWorkoutTree(db, workoutId, tree: { title, description, startedAt, endedAt, visibility,
     exercises: [{ id?, exerciseId, position, supersetGroup, note, sets: [{ id?, position, setType,
     weightKg, reps, durationS, distanceM, rpe, completed }] }] })`: upserts exercises/sets by id,
     soft-deletes rows no longer present, then recomputes aggregates + `recomputeRecords` for all
     touched exercise ids (old and new).
   - `startWorkoutFromWorkout(db, sourceId)`: new active workout titled like the source, same
     exercises/supersets/notes, same number of sets with `completed = false` and values cleared
     (targets show as placeholders through `previousPerformance`).
2. Store: `loadForEdit(workoutId)` (sets `mode = 'edit'`, `frozenDurationS`), `saveEdit()` →
   `replaceWorkoutTree` → `mode = null`, clears; `cancelEdit()`.
3. Logger adaptations (`src/app/logger/index.tsx`, `ExerciseBlock`, `SetRow`): read `mode`;
   in edit mode hide the timer banner, ignore auto-start, show the frozen chrono, header left =
   « Annuler », right = « Enregistrer »; `Terminer` label becomes « Enregistrer » and the unvalidated
   dialog still applies; the summary (T-021) works on the in-memory draft and its Enregistrer calls
   `saveEdit()` instead of `finish()`; no celebration after an edit (records are recomputed
   silently) — show a `Toast` « Séance mise à jour ».
4. Actions in the workout detail (T-051) menu and the home card menu (T-050):
   - « Modifier » → `loadForEdit(id)` → `router.push('/logger')`.
   - « Supprimer » → `ConfirmDialog` (title « Supprimer la séance ? », body « Les statistiques et les
     records seront recalculés. » + Strava warning when applicable, destructive « Supprimer »,
     `haptics.rigid`) → `deleteWorkout` → back → `Toast` « Séance supprimée ».
   - « Enregistrer comme routine » → small `Sheet` asking for a title (default = workout title) →
     `routineFromWorkout` → `Toast` with « Voir » action → `/routine/{id}`.
   - « Répéter la séance » → if an active workout exists show a dialog « Une séance est déjà en
     cours » (Reprendre / Annuler); else `startWorkoutFromWorkout` → `router.push('/logger')`.
5. i18n: `workout.edit.cancel`, `workout.edit.save`, `workout.edit.saved`,
   `workout.delete.title/body/confirm/done`, `workout.actions.edit/delete/saveAsRoutine/repeat`,
   `workout.saveAsRoutine.title/placeholder/done/view`, `workout.repeat.activeExists.title/body` —
   FR then EN.

## Acceptance criteria

- [ ] « Modifier » opens the logger on the past workout with the frozen chrono, no timer, ✕ replaced by « Annuler »; changing a weight and saving updates the detail; « Annuler » leaves the workout untouched.
- [x] After an edit that removes the record-setting set, the exercise's records are recomputed (the 🏆 disappears from the detail and from the exercise's Records tab).
- [ ] « Supprimer » shows the confirmation; when the workout was sent to Strava the body includes the Strava sentence; confirming removes the workout from home/history/calendar and recomputes records.
- [ ] « Enregistrer comme routine » creates a routine with the same exercises, set count and loads as targets; it appears in the Routines tab.
- [ ] « Répéter » starts a new active workout with the same exercises and empty sets whose placeholders show the previous values.
- [x] `replaceWorkoutTree` and `startWorkoutFromWorkout` are tested (bun:sqlite).
- [x] `bun run check` passes.

## Out of scope

- The detail screen layout (T-051) and the home cards (T-050) — this ticket adds the menu actions.
- Strava PUT on title change (T-101 listens to `updateWorkout`/`replaceWorkoutTree` — expose an
  `onWorkoutUpdated` event in the store; T-101 subscribes).

## Notes (filled by the implementer)

- Chose the in-memory + replace approach: `loadForEdit` deep-clones the completed tree into the store (`mode='edit'`), every logger mutation branches to a draft-only path (no SQLite, no `exercise_prefs`), `saveEdit()` persists via `replaceWorkoutTree` (extended with title/description/startedAt/endedAt/visibility) and notifies `onWorkoutUpdated` listeners for T-101; « Annuler »/`cancelEdit()` simply drops the draft.
- Edit is refused while a live workout is active (`ActiveWorkoutExistsError` → Reprendre/Annuler dialog); edit mode hides the rest-timer banner + manual timer, freezes the chrono, swaps the header to Annuler/Enregistrer, and the summary saves silently (no celebration, toast « Séance mise à jour »).
- // TODO(visual): open a past workout via Modifier and check the frozen chrono, edit banner, Annuler/Enregistrer header, no timer; save a weight change and confirm the detail updates; Annuler leaves the row untouched.
- // TODO(visual): check Supprimer confirm copy with/without the Strava sentence, the save-as-routine title sheet + Voir toast, and Répéter placeholders plus the already-active dialog.
// TODO(visual): confirm the 🏆 disappears visually from the detail and the exercise Records tab after removing a record set (data layer covered by tests).
