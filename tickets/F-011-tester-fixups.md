# F-011 · Tester fix-ups after the E11 pass

- **Status:** done
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** F-010
- **Spec:** the tester log below; `docs/DESIGN.md` §"Board values (2026-09-03)"
- **Estimate:** S

## Goal

Close the small gaps the tester found while verifying F-001 → F-010 on the simulator and in the
code. Each item is independent; do them all.

## Implementation plan

1. `src/db/repo/workouts.test.ts` — add the transaction test F-005 claimed but did not write: call a
   repo function whose inner step throws (for example `replaceWorkoutTree` with a set that references
   a non-existent exercise id after one valid write) and assert the workout row and its sets are
   unchanged afterwards (`db.transaction` rollback).
2. `src/components/charts/BarChart.tsx` — the goal label ("Objectif 4 séances") overlaps the tallest
   bar. Draw the label right-aligned above the dotted line inside a small `c.bg` background rect
   (2-pt padding) so it stays legible over bars.
3. `src/components/charts/LineChart.tsx` / `adapters.ts` — consecutive identical x-axis tick labels
   ("août août sept.") must be de-duplicated: keep the first of a run, blank the repeats. Add a
   case to `adapters.test.ts`.
4. `src/components/exercises/ExerciseMedia.tsx` — with no CDN base URL the header is an empty grey
   box (seen on the simulator). Show the T-045 placeholder instead: initials on `c.s1`, or the
   silhouette when muscles are known. Never an empty rectangle.
5. `src/components/home/*` — the card menu items "Modifier" and "Partager" point at routes that do
   not exist yet (T-024, T-023). Hide both items until those tickets land (no dead navigation, no
   `common.soon`).
6. `src/app/_layout.tsx` — confirm `dev/kit` and `dev/charts` routes are registered only when
   `__DEV__` is true; otherwise guard them.
7. Run every "human" criterion you can reason about from code for F-002 → F-009 and list in Notes
   the ones that still need a device.

## Acceptance criteria

- [x] New rollback test exists in `workouts.test.ts` and passes; `bun test` count increases by ≥ 2.
- [x] `grep -n "backgroundColor\|Rect" src/components/charts/BarChart.tsx` shows the label background.
- [x] `adapters.test.ts` has a de-duplication case.
- [x] `grep -rn "/logger/share\|edit=" src/components/home src/app/\(tabs\)/index.tsx` → 0 matches.
- [x] `bun run check` passes with 0 warnings.

## Out of scope

- Anything visual that needs a device: list it in Notes for the human.

## Notes (filled by the implementer)

- Step 1: the code has no FK on `exercise_id` and `measureTypeOf` falls back for unknown ids, so a literal "non-existent exercise id" would not throw; the rollback test triggers a genuine inner failure (duplicate set/workout-exercise id inside `replaceWorkoutTree` after a valid write) and asserts workout row + sets + records are unchanged — 2 tests added, count 225→229.
- Steps 2–6 done: BarChart goal label drawn right-aligned on a `RoundedRect` `c.bg` (2-pt pad); LineChart de-dups month ticks via pure `dedupeLabels` (first of run kept, repeats blanked, tested); ExerciseMedia falls back to silhouette (or initials on `c.s1`) and `onError` → placeholder, never an empty rectangle; home Modifier/Partager hidden until T-024/T-023; `dev/kit` + `dev/charts` registered only under `__DEV__`.
- Step 7 code-reasoned for F-002→F-009: F-004 RestTimerBanner inside list `ListHeaderComponent`; F-006 `common.soon`→0; F-007 summary 145 lines (<150); F-008 `beforeRemove` discard listener present in `routine/edit.tsx`.
- `// TODO(visual):` still need a device/simulator: F-002 hub screenshot vs board 3.1; F-003 `/dev/kit` light-theme readability; F-004 minimised-banner expand (tap + flick) and notched ⋯ tappable; F-006 keyboard reopen, stepper +1, set-type popover rows; F-007 2-PR summary/celebration + routine update sheet; F-008 discard dialog + folder long-press/move chooser; F-009 cursor tooltip, sticky headers, media header, streak dots, photo viewer.
