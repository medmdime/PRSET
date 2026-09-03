# F-011 · Tester fix-ups after the E11 pass

- **Status:** todo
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

- [ ] New rollback test exists in `workouts.test.ts` and passes; `bun test` count increases by ≥ 2.
- [ ] `grep -n "backgroundColor\|Rect" src/components/charts/BarChart.tsx` shows the label background.
- [ ] `adapters.test.ts` has a de-duplication case.
- [ ] `grep -rn "/logger/share\|edit=" src/components/home src/app/\(tabs\)/index.tsx` → 0 matches.
- [ ] `bun run check` passes with 0 warnings.

## Out of scope

- Anything visual that needs a device: list it in Notes for the human.

## Notes (filled by the implementer)

-
