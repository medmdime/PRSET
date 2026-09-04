# G-022 · Plate calculator sheet to spec (custom bar, i18n lists, drawing a11y)

- **Status:** todo
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/03-logger.md` lines 205-218
- **Estimate:** S

## Goal

Finish the plate calculator strings and options. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/logger/PlateCalculatorSheet.tsx`, `src/components/logger/BarbellDrawing.tsx`, `src/db/repo/exercise-prefs.ts` (or where `barKg` prefs are written), i18n `plates.*`.

## Implementation plan

1. Bar picker options 20 / 15 / 10 / `plates.barOptions.custom`; custom reveals a numeric `Field` writing `barKg` to `exercise_prefs` through the repo (the 4th option must not duplicate the settings default).
2. Per-side list built with `t('plates.perSideList', { count, kg })` per group; the unreachable line uses `t('plates.unreachable', { kg })`.
3. `BarbellDrawing.tsx`: wrapper `accessible` + `accessibilityLabel={t('plates.drawingA11y', { perSide })}`.

## Acceptance criteria

- [ ] `grep -n "plates.barOptions.custom\|plates.perSideList\|plates.unreachable" src/components/logger/PlateCalculatorSheet.tsx` ≥ 3.
- [ ] `grep -n "drawingA11y" src/components/logger/BarbellDrawing.tsx` ≥ 1.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
