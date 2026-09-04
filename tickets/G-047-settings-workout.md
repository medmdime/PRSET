# G-047 · Settings › Séance page to spec (Autre bar, rest wheel, sound preview, plate inventory sheet)

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/08-settings.md` lines 165-235
- **Estimate:** S

## Goal

Fix the workout settings page and the plate inventory sheet, and remove the duplicate plates route. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/settings/workout.tsx`, `src/components/settings/PlateInventorySheet.tsx`, `src/app/settings/plates.tsx` (delete after moving its content into the sheet), `src/app/settings/index.tsx` (only if it links to `/settings/plates`), `src/domain/plates.ts` (`smallestIncrementKg`, `DEFAULT_INVENTORY`), `expo-audio` player used by the rest timer, i18n `settings.pages.workout.*`, `units.kgValue`.

## Implementation plan

1. "Autre" bar option: local `otherMode` state so the inline numeric Field appears when chosen (today `barKey` is derived from `barKg` and never re-renders).
2. Rest default: a wheel/picker Sheet 0:30 → 5:00 step 15 s confirmed by `common.ok`, not a radio list.
3. Sound picker plays a preview of the chosen sound before dismissing.
4. `PlateInventorySheet.tsx`: labels through `units.kgValue` (lb variant when `weightUnit === 'lb'`); add the `smallestIncrement` line and the ghost sm `inventoryReset` button (writes `DEFAULT_INVENTORY`); texts `settings.pages.workout.inventory` / `inventoryHint`; open this sheet (full height) from the workout row and delete `src/app/settings/plates.tsx` + its route references.

## Acceptance criteria

- [ ] `ls src/app/settings/plates.tsx` → no such file; `grep -rn "settings/plates" src` → 0.
- [ ] `grep -n "otherMode\|common.ok" src/app/settings/workout.tsx` ≥ 2; `grep -n "smallestIncrement\|inventoryReset\|units.kgValue" src/components/settings/PlateInventorySheet.tsx` ≥ 3.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
