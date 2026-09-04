# G-024 · Exercises tab list: persisted sort, layout maths, result-count announce

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/05-exercises.md` §Library tab
- **Estimate:** S

## Goal

Fix the exercises tab list internals. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/(tabs)/exercises.tsx`, `src/components/exercises/ExerciseListView.tsx`, `src/lib/storage.ts` (MMKV helpers), i18n (`exercises.resultCount` — add FR+EN).

## Implementation plan

1. Persist the sort in MMKV under `exercises.sort` (read at mount, write on change).
2. `getItemLayout`: compute offsets in one running-offset loop (no `slice().reduce()` per item) and include the list `gap` (or remove the gap and fold spacing into `ROW_H`) so sticky letters and offsets stay exact.
3. On query change announce the result count with `AccessibilityInfo.announceForAccessibility(t('exercises.resultCount', { count }))`.

## Acceptance criteria

- [x] `grep -n "exercises.sort" src/app/\(tabs\)/exercises.tsx` ≥ 1; `grep -n "slice().reduce\|slice(0" src/app/\(tabs\)/exercises.tsx` → 0.
- [x] `grep -n "announceForAccessibility" src/components/exercises/ExerciseListView.tsx src/app/\(tabs\)/exercises.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Sort persists via `kv()` under `exercises.sort` (read lazily at mount, validated, written on change); `src/lib/storage.ts` named in Context does not exist, so `src/lib/mmkv.ts` was used instead.
- Layout maths moved to pure `exercise-list-layout.ts` (`buildExerciseListLayout`, one running-offset pass, offsets include the `space.xs` list gap, `index` fixed to `i`); `ROW_H`/`HEADER_H` keep their values (56/24) and re-export from the helper; covered by 4 bun tests.
- Result count announced from `exercises.tsx` on query change only (initial mount skipped), using new `exercises.resultCount` plural keys (FR+EN).
- `bun run check` green: eslint 0 warnings, 541 tests pass. No visual check possible — sticky offsets and the announce timing need a human eye on device.
