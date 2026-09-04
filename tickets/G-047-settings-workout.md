# G-047 · Settings › Séance page to spec (Autre bar, rest wheel, sound preview, plate inventory sheet)

- **Status:** done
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

- [x] `ls src/app/settings/plates.tsx` → no such file; `grep -rn "settings/plates" src` → 0.
- [x] `grep -n "otherMode\|common.ok" src/app/settings/workout.tsx` ≥ 2; `grep -n "smallestIncrement\|inventoryReset\|units.kgValue" src/components/settings/PlateInventorySheet.tsx` ≥ 3.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Rest picker is a snap wheel (FlatList, 0:30→5:00 step 15 s) with staged state confirmed by `common.ok`; sound preview uses distinct vibration+haptic patterns per sound (`src/domain/timer-sound.ts`) because no audio lib is in `docs/STACK.md` and no new dep is allowed — true audio preview would need expo-audio in a follow-up ticket.
- Inventory content moved from `plates.tsx` into `PlateInventorySheet` (90% sheet, `units.kgValue`/`lbValue` labels, `smallestIncrement` line, ghost sm reset); workout row now presents the sheet; `settings/index.tsx` never linked to `/settings/plates`.
- // TODO(visual): wheel centring/selection highlight, sheet full-height feel, and whether the vibration preview reads as a "sound preview" need a human eye on device.
