# G-016 · Logger set table to the board (gap, radius, tint, ring, header tone, ✓ header key)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/DESIGN.md` board table "Set table", `docs/screens/03-logger.md` lines 60-70
- **Estimate:** S

## Goal

Snap the set rows to the board values. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/logger/SetRow.tsx`, `src/components/logger/SetTable.tsx`, `src/domain/columns.ts`, `src/theme/tokens.ts` (read: `radius.row`, `withAlpha`), i18n `workout.columns.*`.

## Implementation plan

1. `workout.columns.check` is missing in fr/en → add `"check": "✓"` in both so the header never prints the key.
2. `SetRow.tsx`: row `borderRadius: radius.row` (10); grid `gap: space.sm` (8) in both the row and the `SetTable` header; completed row background `withAlpha(c.success, 0.08)` instead of `c.s1`; ✓ ring `borderWidth: 1.5`.
3. `SetTable.tsx`: header labels `tone="t2"`.

## Acceptance criteria

- [x] `grep -n "\"check\"" src/i18n/fr.json src/i18n/en.json` ≥ 2.
- [x] `grep -n "borderWidth: 1.5\|radius.row\|withAlpha(c.success, 0.08)" src/components/logger/SetRow.tsx` ≥ 3.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Added `workout.columns.check` = "✓" at the end of the columns object in fr/en so the ✓ header resolves instead of printing the key.
- SetRow now uses `radius.row`, `gap: space.sm`, completed-row tint `withAlpha(c.success, 0.08)`, and check ring `borderWidth: 1.5`; SetTable header uses `tone="t2"` and `gap: space.sm` (board "Set table" wins).
- No new pure logic, so no new test needed; `bun run check` green (525 pass, 0 fail). Visual snap (radius/tint/ring) needs a human eye.
// TODO(visual): check the set rows on-device — completed-row tint, ✓ ring weight, and header tone vs the board.
