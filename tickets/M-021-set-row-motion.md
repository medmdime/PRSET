# M-021 · Set rows: validate, add, delete — animated on the UI thread

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-020
- **Spec:** `docs/MOTION.md` §3, `docs/screens/03-logger.md` (SetRow, spec 13 §13.3)
- **Estimate:** M

## Goal

Today the completed tint is a plain style swap on re-render, and rows appear/disappear without a transition.
The ✓ is the most repeated gesture in the app; it must answer at press-down and never wait for React.

## Context you need

`src/components/logger/SetRow.tsx`, `SetTable.tsx`, `ExerciseBlock.tsx`, `src/store/active-workout.ts`.

## Implementation plan

1. Validate: a `completed` shared value per row drives the fill (opacity of a tinted layer) and the check button
   (scale pop + colour), started in the press-down handler; the store write follows. Un-validate reverses it.
   The existing press highlight merges into this one layer.
2. Add set: the new row enters with height + opacity (`LinearTransition` on the siblings so the footer slides, no
   jump). Delete: the row finishes its swipe, collapses its height, then the store removes it; undo re-enters the same way.
3. Full swipe deletes without a second tap, as described in `docs/MOTION.md` §3; the haptic stays at the threshold.
4. Live PR badge: scale-in once, no loop.
5. Lists: confirm the `FlatList` does not re-render sibling rows on a ✓ (render counter in dev; selectors per row).
6. Reduce motion: instant fill, no pop, fades only.
7. Seen in M-020: a horizontal swipe that starts on the ✓ validates the set (the ✓ acts at press-down) and then
   deletes it, starting a rest timer for a set that no longer exists. A press that turns into a swipe must not validate.

## Acceptance criteria

- [ ] No `backgroundColor` in `SetRow` depends on React state for the completed state (it is an animated layer).
- [ ] A ✓ re-renders only its own row (measured, number in Notes).
- [ ] Workflow tests (M-003) pass unchanged; the interactions are listed for the `sets` flow of M-031.
- [ ] `docs/MOTION.md` §5 boxes for validate and add/delete ticked.
- [ ] `bun run check` passes with 0 warnings.
- [ ] // TODO(visual): device check of the ✓ at 120 Hz.

## Notes (filled by the implementer)
