# M-040 · Code clarity for outside readers

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-033
- **Spec:** `docs/CONVENTIONS.md`, `docs/ARCHITECTURE.md`
- **Estimate:** L

## Goal

A contributor who has never seen the tickets can read any file top to bottom. Done after the tests and the motion
work so the refactor is protected and does not collide with them. Behaviour does not change in this ticket.

## Implementation plan

1. **Comments explain why, not history.** 261 source files reference ticket ids (`// K-004:`, `// I-018: the sign
   was inverted`). Rewrite each as a statement of the constraint that holds today; delete the ones that only
   narrate a past bug. Ticket ids stay in git history and `tickets/`.
2. **Split the large files** along existing seams, no logic change: `src/store/active-workout.ts` (1062 lines) into
   a folder (state, set actions, exercise actions, persistence, finish); `NumericKeyboard.tsx` (484);
   `SetRow.tsx` (341); every route over ~150 lines.
3. **TSDoc on the public surface:** every export of `src/domain`, `src/db/repo`, `src/store`, `src/lib`,
   `src/components/ui` has a one-to-three line doc comment (what, units, invariants). An ESLint rule or a small bun
   test enforces it for those folders.
4. **Folder READMEs** (10–20 lines each): `src/domain`, `src/db`, `src/store`, `src/sync`, `src/components/ui`,
   `src/components/logger`, `modules/*` — what lives here, what must not, where to start reading.
5. Dead code: run `knip` once via `bunx` (not added as a dependency), remove unused exports/files it finds, list in Notes.
6. `docs/ARCHITECTURE.md` and `docs/REPOSITORIES.md` re-read against the code and corrected.

## Acceptance criteria

- [ ] `grep -rEn "\b[FGHIJKLT]-[0-9]{3}\b" src | wc -l` = 0.
- [ ] No file in `src/` over 400 lines except generated data and `tokens.ts`; list of exceptions in Notes.
- [ ] The doc-comment check passes for the five folders.
- [ ] Workflow tests and the `smoke` e2e flows pass unchanged (proof that behaviour did not move).
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
