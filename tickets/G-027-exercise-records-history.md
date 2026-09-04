# G-027 · Exercise Records and History tabs to spec

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/05-exercises.md` §Records, §History
- **Estimate:** S

## Goal

Fix the records cards, the reps table and the history tab keys. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/exercises/page/RecordsTab.tsx`, `src/components/exercises/page/HistoryTab.tsx`, `src/db/repo/records.ts` (`getBests` → add `achievedAt` + `workoutId`), `src/domain/records.ts` (`buildBests`, `repsByWeightTable`), `src/lib/date-caption.ts`, i18n `workout.columns.rpe` (add FR+EN), `common.today`, `common.ago`.

## Implementation plan

1. Record cards carry a third line `caption t3` (`common.today` / `common.ago`) from `achievedAt` and are `Pressable` → `/workout/{workoutId}` (extend `getBests`/`buildBests` to return both fields; update tests).
2. Reps table always renders tiers 1…12 and 13+; absent tiers show "—" in `t5` with no press handler.
3. Section title `exercises.records.tableTitle` is `micro t3`.
4. `HistoryTab.tsx`: RPE header uses `workout.columns.rpe` (add the key); the empty-history CTA pushes the hub `/(tabs)/workout`… **check**: the hub is the Séance tab (`src/app/(tabs)/workout.tsx`) — keep that target and drop the spec ambiguity in Notes.

## Acceptance criteria

- [ ] `grep -n "achievedAt\|workoutId" src/components/exercises/page/RecordsTab.tsx` ≥ 2; `grep -n "13" src/components/exercises/page/RecordsTab.tsx` ≥ 1.
- [ ] `grep -n "workout.columns.rpe" src/components/exercises/page/HistoryTab.tsx src/i18n/fr.json` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
