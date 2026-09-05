# K-007 · Set row fits a 393-pt phone, red trash on swipe, native set-type menu

- **Status:** doing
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

- [ ] `grep -n "PopoverPrimitive" src/components/logger/SetRow.tsx | wc -l` = 0 and `grep -c "MenuView" src/components/logger/SetRow.tsx` ≥ 1.
- [ ] `grep -n "c.fail" src/components/logger/SetRow.tsx | wc -l` ≥ 1 and `grep -n "trash" src/components/logger/SetRow.tsx | wc -l` ≥ 1.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
