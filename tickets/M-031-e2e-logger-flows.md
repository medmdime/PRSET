# M-031 · End-to-end flows: the session (logger) in full

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-030
- **Spec:** `docs/screens/03-logger.md`
- **Estimate:** L

## Goal

Every element of `docs/screens/03-logger.md` is touched by at least one flow. Written after the structure
and motion work (M-011 → M-025), against the final screens.

## Flows (`.maestro/logger/`)

1. `start-empty`, `start-from-routine`, `repeat-last`.
2. `sets` — type weight/reps on the custom keyboard, steppers, Suivant → next field, ✓, un-✓, add set, swipe-delete + undo, set type menu.
3. `minimise-expand` — ✕, drag down, tap the bar, drag up; navigate tabs while minimised; start a second workout is refused.
4. `rest-timer` — starts on ✓, +15 / −15 / Passer, quick-set sheet, ends.
5. `plates` — open calculator from a weight field, Appliquer.
6. `exercise-menu` — replace, remove, note, superset create/break, reorder.
7. `workout-menu` — rename, start time, settings sheet, abandon + confirm.
8. `finish` — unvalidated-sets dialog (each choice), summary fields, save, celebration when a PR exists, share screen opens.
9. `restore` — `stopApp` mid-workout → `launchApp` → same sets, chrono running.
10. `past-log` — log a past workout from the calendar; edit a saved workout.

Before writing the flows: the ids `ids.setRow(b, s).*`, `ids.block(i).*` and `ids.session.finish` are in the registry but
not applied to the views yet (found in M-026) — wire them first. Keyboard ids exist (`keyboard-key-*`, `keyboard-value`,
`keyboard-next`). Never tap by text + index a cell that may be scrolled under the header: the tap lands on what covers it.

## Acceptance criteria

- [ ] 10 flows pass on iOS; a coverage table in `docs/TESTING.md` maps each section of `03-logger.md` to a flow.
- [ ] Every bug found is fixed with a workflow test (M-003 style) or filed and linked in Notes.
- [ ] No `sleep`-style fixed waits; flows wait on ids.

## Notes (filled by the implementer)
