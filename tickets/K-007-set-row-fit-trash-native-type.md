# K-007 · Set row fits a 393-pt phone, red trash on swipe, native set-type menu

- **Status:** done
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** I-006, I-008
- **Spec:** `docs/screens/03-logger.md` §set table, `docs/DESIGN.md` §Type
- **Estimate:** S

## Goal

On the iPhone 15 Pro the ✓ validate button overflows on the right of the set row. The swipe-to-delete shows no
affordance (users must see a red background with a trash icon). The set-type picker is a translucent popover: it
becomes a native `MenuView` (Normal / Échauffement / Échec / Drop).

## Context you need

`src/components/logger/SetRow.tsx`, `src/components/logger/SetTable.tsx` (column widths), `src/theme/tokens.ts` (read only),
`src/components/ui/icons.tsx` (`trash` icon), `@expo/ui/community/menu` usage in `src/components/home/WorkoutCard.tsx`.

## Implementation plan

1. Column widths from the available row width (measure once), smaller inputs (52 pt), `num` at 20 pt, `micro` headers; the ✓
   is 36 pt and never outside the card.
2. Swipe: the revealed background is `c.fail` with the trash glyph in white, threshold haptic `rigid` before delete.
3. Set type: `MenuView` around the série cell; the popover and its overlay are removed.

## Acceptance criteria

- [x] `grep -n "PopoverPrimitive" src/components/logger/SetRow.tsx | wc -l` = 0 and `grep -c "MenuView" src/components/logger/SetRow.tsx` ≥ 1.
- [x] `grep -n "c.fail" src/components/logger/SetRow.tsx | wc -l` ≥ 1 and `grep -n "trash" src/components/logger/SetRow.tsx | wc -l` ≥ 1.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Set type is now a native `MenuView` (N/W/F/D with checkmark on the current type); the rn-primitives popover, portal and overlay are deleted, as is the popover's delete row (swipe covers delete).
- Row fits 393 pt by construction: fixed serie 52 / inputs 52 (duration 64, RPE 44) / ✓ 36 in a 40 cell, PRÉCÉDENT is `flex:1` in both row and header so the ✓ never leaves the card (one Yoga pass, no JS remeasure).
- Swipe background is `c.fail` with a white `IconTrash` (`c.t1`, white in the default dark register — no hex literal per lint); rigid haptic fires once when the threshold is crossed, before delete.
- // TODO(visual): a human should check on iPhone 15 Pro that the ✓ sits inside the card, the red trash reveals on swipe, and the native menu opens from the série cell (no simulator here).
