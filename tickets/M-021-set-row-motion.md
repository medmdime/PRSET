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

2026-10-05 — implemented in the shared tree, not closed: status and boxes are left as they were because nothing
below has been seen on a device and the re-render count (criterion 2) was not measured.

- Validate / un-validate: one shared value per row (`done`) drives a `successTint` layer that sweeps from the ✓
  across the whole row, and the ✓ fill + pop. Feedback starts at press-down; the store write happens when the
  press completes, so a press that becomes a swipe or a scroll is cancelled and nothing is validated (plan §7).
  The kg / reps cells lose their box on a validated row (`NumberDisplayField flat`), one render after the fill.
- Add: a row not in the table's first draw mounts at height 0 and grows (`maxHeight` + opacity, 250 ms). Delete:
  the row follows the finger, the destructive surface comes in from the right, release past 96 pt (or a flick
  faster than 800 pt/s) sends the row out, closes its height, then the store removes it. Undo grows it back.
  The 4-pt gap between rows moved from the table into each row so it opens and closes with the row.
- Not done: plan §5 (render counter). VoiceOver: the ✓ carries a "Supprimer la série" action.
- Rest: « Repos m:ss » chip in each block header (`ExerciseRestChip`) opens the rest sheet; the sheet now stores
  the value for the block (`setRestOverride`). The running rest floats over the end of the list.
- // TODO(visual): ✓ sweep and pop at 120 Hz; swipe-delete collapse; add-set growth; tint contrast in light;
  hairline under the header; position of the floating rest banner with and without the keyboard.
