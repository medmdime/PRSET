# M-003 · Workflow tests: every user journey at store + repository level

- **Status:** todo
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

- [ ] 11 workflow files exist and pass; each has at least one failing-path case (cancel, undo, invalid input).
- [ ] No test sleeps or reads the real clock.
- [ ] Coverage threshold configured and enforced by `bun run check`; the measured numbers are in Notes.
- [ ] Any bug found is fixed in this ticket with its test, or filed as a ticket and linked in Notes.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
