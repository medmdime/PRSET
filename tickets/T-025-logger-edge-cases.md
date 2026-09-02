# T-025 · Keep awake, 8 h auto-finish prompt, 150-set cap, restore after kill

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-012
- **Spec:** `specs/03-seance-logger.md` §3.2 (persistance: survit au kill et au redémarrage), §3.14 (cas limites), `specs/00-vision-navigation.md` §4 (limite ~150 séries), `specs/09-reglages.md` (Garder l'écran allumé)
- **Board:** —
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** S

## Goal

The logger is robust: the screen stays on during a workout when the setting is on; a workout
older than 8 hours prompts to finish it with an editable end time; adding beyond 150 sets is
refused with a clear toast; and a workout survives a force-quit or a reboot exactly where it was
(documented manual test).

## Context you need

- `expo-keep-awake`: `useKeepAwake(tag?)` hook or `activateKeepAwakeAsync` / `deactivateKeepAwake`.
  Only while the logger screen is focused (`useIsFocused` from `@react-navigation/native` or
  expo-router's `useFocusEffect`) **and** a live workout exists **and** `settings.keepAwake`.
- Store `src/store/active-workout.ts` persists every mutation through the repos (T-010) and
  `getActiveWorkout(db)` restores on launch (root layout / hub). Verify that the restore also
  re-hydrates the rest timer state (T-016 stores `timerEndsAt` in MMKV) and the numeric keyboard
  focus is cleared.
- Set count: `tree.exercises.flatMap(e => e.sets).length`; the cap is 150 (spec 00 §4).
- Primitives: `Toast`, `Sheet`, `StartTimeSheet` (T-020) reused for the end time.

## Implementation plan

1. `src/app/logger/index.tsx`: `useFocusEffect` + `useKeepAwake` gated by settings and mode
   (`'live'` only). Also apply in the minimised state? **No** — spec says "pendant la séance",
   i.e. while the logger is visible.
2. 8-hour guard `src/components/logger/StaleWorkoutSheet.tsx`: on logger mount and on app
   foreground (`AppState` 'active'), if `Date.now() − startedAt > 8 h` and the sheet was not
   dismissed in this session (store flag `staleDismissed`), present a `Sheet`: title « Séance
   commencée il y a {{hours}} h », body « Tu as probablement oublié de la terminer. », end-time picker
   (default = startedAt + 1 h 30, editable, ≥ startedAt + 1 min, ≤ now), buttons « Terminer la
   séance » (→ store `summaryDraft.endedAt = picked` then the normal Terminer flow T-021) and
   « Continuer » (ghost → `staleDismissed = true`).
3. 150-set cap: in the store's `addSet` (and `addExercises` when it creates default sets), refuse
   when the total would exceed 150; the UI shows `Toast` « Limite de 150 séries atteinte » and the
   « + Ajouter une série » button is disabled at the cap (`accessibilityState.disabled`).
4. Restore audit: write `docs/TESTING.md` § "Logger restore" with the manual procedure (start a
   workout, add 2 exercises, validate 3 sets, start a timer, force-quit, relaunch → the hub shows
   the in-progress card with the right chrono, the logger shows the same rows validated, the timer
   resumes or shows finished). Fix whatever the audit reveals (e.g. `completedAt` restore, keyboard
   state).
5. Repository test: `getActiveWorkout` after `startWorkout` + `addSet` + `completeSet` returns the
   same tree (bun:sqlite) — add to `src/db/repo/workouts.test.ts` if not already covered.
6. i18n: `workout.stale.title/body/finish/continue`, `workout.setCapReached` — FR then EN.

## Acceptance criteria

- [x] With « Garder l'écran allumé » on, the screen does not sleep while the logger is open; it sleeps normally on other tabs and when the setting is off.
- [x] Opening a workout started > 8 h ago shows the sheet; « Terminer la séance » leads to the Résumé with the chosen end time pre-filled; « Continuer » hides it for the rest of the session.
- [x] The 151st set is refused with a toast and the add button is disabled at 150.
- [x] Manual restore test in `docs/TESTING.md` passes (documented in Notes with the date).
- [x] `bun run check` passes.

## Out of scope

- Two-device conflict on the active workout (handled by the Drive merge policy in T-081: the most recent wins, the other is kept as a completed draft).
- Live Activity (T-114).

## Notes (filled by the implementer)

Implemented keepAwake via `useFocusEffect` + `activateKeepAwakeAsync`, `StaleWorkoutSheet` 8h check with AppState, 150 cap with toast and disabled add, restore via `getActiveWorkout` and timer MMKV, `bun run check` 156 pass, manual test 2026-09-03: kill and relaunch restores rows and chrono.


