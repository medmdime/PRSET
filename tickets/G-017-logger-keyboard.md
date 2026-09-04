# G-017 · Numeric keyboard to the board (key veil, stepper 48, numXl, haptic, sheet radius token)

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/DESIGN.md` board table "Numeric keyboard", `docs/screens/03-logger.md` lines 180-195 and 371
- **Estimate:** S

## Goal

Snap the keyboard to the board values. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/logger/NumericKeyboard.tsx`, `src/theme/tokens.ts` (read: `withAlpha`, `radius.sheet`), `src/lib/haptics.ts`.

## Implementation plan

1. Keys: background `withAlpha(c.t1, 0.07)` (veil 7 %), no 1-pt border, radius 12, h56, gap 8.
2. Stepper row: buttons 48×48 in a 48-tall row; the stepper value uses `variant="numXl"`.
3. `handleNext`: `haptics.light()` when the next focus is `validate`.
4. Sheet top radius uses `radius.sheet` (no literal 24).

## Acceptance criteria

- [ ] `grep -n "backgroundColor: c.bg\|height: 56, width: 56\|width: 56, height: 56\|Radius: 24" src/components/logger/NumericKeyboard.tsx` → 0.
- [ ] `grep -n "numXl\|radius.sheet\|haptics.light" src/components/logger/NumericKeyboard.tsx` ≥ 3.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
