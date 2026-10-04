# M-003 · Workflow tests: every user journey at store + repository level

- **Status:** done
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-002
- **Spec:** `docs/HAPPY-PATH.md`, `docs/REPOSITORIES.md`, `specs/00` §8
- **Estimate:** L

## Goal

One test file per workflow in `src/workflows/*.test.ts`, driving the real zustand stores and repositories on
`createTestDb()` — the same calls the screens make, without rendering. These are fast (milliseconds), run on every
commit, and are where a regression in "finish a workout" is caught first.

## Workflows (one file each)

1. `first-workout` — empty workout → add exercise → 3 sets → validate → finish → saved workout, PRs, aggregates.
2. `routine-run` — create routine with targets → start → placeholders from targets/previous → finish → update-routine diff, accept and refuse.
3. `superset-and-timer` — create/break superset, rest timer priority (set > exercise > default), ±15, skip, timer after last superset member.
4. `restore-after-kill` — mid-workout state persisted → new store instance hydrates identical state, chrono continues.
5. `edit-past-workout` — edit, delete (soft), undo, save as routine, repeat; records recomputed on every path.
6. `set-edge-cases` — set types, delete + undo, 150-set cap, 8 h stale prompt, unvalidated sets at finish.
7. `import-hevy` / `import-strong` — fixture CSV → mapping → import → history, records, no duplicates on re-import.
8. `export-and-backup` — export JSON → wipe → restore → row-for-row equal; merge of two diverged devices (LWW).
9. `body` — measurement entry, goal, MA7, soft delete.
10. `stats` — seeded history → dashboard numbers, streak, calendar, records list match hand-computed values.
11. `wipe` — danger zone erase → empty DB, onboarding flag reset, no active workout left.

## Implementation plan

1. `src/workflows/harness.ts`: builds a test db, resets stores, injects a fake clock (`now()` seam — add one in
   `src/lib` if a store reads `Date.now()` directly) and fake haptics/notifications.
2. Write the 11 files. Each test reads as the user journey; assertions are on persisted rows and store state.
3. Coverage: `bun test --coverage`; add a threshold in `bunfig.toml` for `src/domain`, `src/db/repo`, `src/store`
   set at the measured value minus 2 points (ratchet, never lowered).

## Acceptance criteria

- [x] 11 workflow files exist and pass; each has at least one failing-path case (cancel, undo, invalid input).
- [x] No test sleeps or reads the real clock.
- [x] Coverage threshold configured and enforced by `bun run check`; the measured numbers are in Notes.
- [x] Any bug found is fixed in this ticket with its test, or filed as a ticket and linked in Notes.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- 11 files, 97 tests in `src/workflows/` on `harness.ts` (real stores + repositories on `createTestDb()`, in-memory
  key-value store, clock driven by bun's `setSystemTime` — no `now()` seam had to be added). Hevy and Strong share one
  file (`import.test.ts`). Suite total: 786 tests, gate ≈ 32 s.
- Bugs found by the journeys and fixed here, each with a test:
  1. **"Tout valider" at finish saved blank sets as completed.** T-021 ticked "saves them with their placeholder values";
     the code completed them with no values. Now each unvalidated set takes its placeholders (target, or previous
     performance when the setting allows) and a set that is still empty is removed (`fillFromPlaceholders`,
     `hasLoggableValues` in `src/domain/placeholders.ts`; `finishWorkout({ fill })`).
  2. **Undo of a workout deletion brought back sets and exercises removed earlier** (dropped at finish, deleted in an
     edit). `restoreWorkout` now revives only the rows stamped by that deletion.
  3. **Typed values disappeared from the screen** when a set, an exercise, a note or a title was added within the
     300 ms write debounce, and a set added in that window copied stale values. The 14 store actions that reload the
     workout now flush pending writes first (`settledDb()`).
  4. **Recomputing records stamped `updatedAt` on every past workout of the exercises involved** — on each finish,
     restore and import. `updatedAt` is the last-write-wins clock of the sync, so an untouched copy could overwrite a
     real edit made on another phone, and a restore never reproduced the source rows. `prCount` is derived (like
     `prFlags`) and no longer moves the clock.
  5. `wipe-hooks.test.ts` assumed an empty global registry; it now counts relative to what other suites registered.
- The eight-hour prompt rule moved from the screen to `src/domain/stale-workout.ts` (tested), used by `LoggerScreenContent`.
- Coverage (lines / functions): whole project 83.6 / 82.9, `src/domain` 95.1 / 95.9, `src/db/repo` 96.3 / 95.0,
  `src/store` 72.1 / 77.2. Floors two points under, in `scripts/check-coverage.ts`, run by `bun run check` and CI.
  bun's own `coverageThreshold` is per file and fails on every native-module wrapper, hence the script.
- Not covered by a journey, left to their unit suites: Strava queue, Drive engine, photo sync.
