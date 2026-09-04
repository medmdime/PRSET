# G-042 · Measurement entry and goal sheets to spec

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/07-body.md` lines 68-92 and 150-160
- **Estimate:** S

## Goal

Fix the B2 entry sheet and the B4 goal sheet. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/body/MeasurementEntrySheet.tsx`, `src/components/body/GoalSheet.tsx`, `src/components/body/photo-pick.ts` (`pickProgressPhoto`), `src/db/repo/measurements.ts` (add `linkWeightToPhotosOnDay`, tested), `src/domain/units` or `calc.ts` (`displayValue`, `parseInput`), i18n `common.save`, `errors.invalidNumber`, `body.entry.addPhoto`, `body.goal.title/hint/set`.

## Implementation plan

1. Entry sheet: value `Field` h56 with a `numLg`-scale tabular text style and decimal keyboard; placeholder = last value of that kind formatted in the user unit (pass it in); invalid caption `errors.invalidNumber`; Enregistrer = `common.save`, `disabled` while `parseInput()` is null.
2. Photo: one ghost md button `body.entry.addPhoto` opening an ActionSheet (`common.camera` / `common.gallery`) through `pickProgressPhoto` (explainer first); remove the two secondary buttons and the "Photo" caption.
3. Remove the kind `EnumPicker` from the sheet (the kind comes from the caller and is the toolbar title `body.kinds.<kind>`).
4. After saving a weight, call `linkWeightToPhotosOnDay(db, at, kg)` so that day's live progress photos get `weightKg` (repo + test).
5. `GoalSheet.tsx`: title `body.goal.title`, hint `body.goal.hint`, invalid caption `errors.invalidNumber`, field h56 numeric style.

## Acceptance criteria

- [ ] `grep -n "EnumPicker\|78,4\|body.entry.invalid" src/components/body/MeasurementEntrySheet.tsx` → 0.
- [ ] `grep -n "linkWeightToPhotosOnDay" src/db/repo/measurements.ts src/db/repo/measurements.test.ts src/components/body/MeasurementEntrySheet.tsx` ≥ 3.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
