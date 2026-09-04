# G-017 · Numeric keyboard to the board (key veil, stepper 48, numXl, haptic, sheet radius token)

- **Status:** done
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

- [x] `grep -n "backgroundColor: c.bg\|height: 56, width: 56\|width: 56, height: 56\|Radius: 24" src/components/logger/NumericKeyboard.tsx` → 0.
- [x] `grep -n "numXl\|radius.sheet\|haptics.light" src/components/logger/NumericKeyboard.tsx` ≥ 3.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Keys use `withAlpha(c.t1, 0.07)` veil with no border (radius.md=12, h56, gap 8 via space.sm); stepper is 48×48 buttons in a 48-tall row with `numXl` value; `handleNext` fires `haptics.light()` on the validate path; sheet uses `radius.sheet`.
- No new pure logic: haptic call + style/token swaps only, so no new test added (existing 525 tests still pass).
- All four criteria verified by the grep commands and `bun run check`; no human-eye item needed.
