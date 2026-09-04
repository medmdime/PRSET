# G-022 · Plate calculator sheet to spec (custom bar, i18n lists, drawing a11y)

- **Status:** done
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

- [x] `grep -n "plates.barOptions.custom\|plates.perSideList\|plates.unreachable" src/components/logger/PlateCalculatorSheet.tsx` ≥ 3.
- [x] `grep -n "drawingA11y" src/components/logger/BarbellDrawing.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Bar picker is now 20/15/10 + `plates.barOptions.custom`; custom reveals a numeric `Field` (validated by `isValidBar`) writing `barKg` to `exercise_prefs` via `setExercisePrefs`. New pure `barOptionKey()` in `src/domain/plates.ts` maps a resolved bar to its option (tested).
- Per-side line uses `t('plates.perSideList', {count, kg})` per group; unreachable line keeps `plates.remainder` plus `t('plates.unreachable', {kg})`.
- `BarbellDrawing` wrapper is `accessible` (`role=image`) with `t('plates.drawingA11y', {perSide})` built from the same per-side i18n list.
// TODO(visual): human eye check — custom bar Field layout inside the sheet and the a11y label announcement.
