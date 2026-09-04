# G-016 · Logger set table to the board (gap, radius, tint, ring, header tone, ✓ header key)

- **Status:** doing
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

- [ ] `grep -n "\"check\"" src/i18n/fr.json src/i18n/en.json` ≥ 2.
- [ ] `grep -n "borderWidth: 1.5\|radius.row\|withAlpha(c.success, 0.08)" src/components/logger/SetRow.tsx` ≥ 3.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
