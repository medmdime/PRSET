# M-022 · Exercise blocks: add, remove and reorder in place

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-020, M-021
- **Spec:** `docs/MOTION.md` §3, `docs/screens/03-logger.md` §3.2, spec 03 §3.7
- **Estimate:** L

## Goal

Reordering is a separate screen today (`src/app/logger/reorder.tsx`). In Strong the blocks collapse to their
titles inside the session and are dragged there. Adding and removing an exercise should move the list, not cut.

## Implementation plan

1. Add: returning from the picker, the list scrolls to the first new block, which enters (opacity + small
   translate); blocks below shift with a layout transition.
2. Remove: the block collapses, then the store removes it; undo toast re-enters it.
3. Reorder in place: long-press a block title → every block collapses to a title row (height animation driven by
   one shared value), the pressed one lifts; drag with the kit `DragList` logic; release expands everything back.
   Supersets move as a group (existing rule, T-019).
4. The recording does not show a reorder. If the in-place version cannot be made reliable (grouped supersets, long lists, accessibility), keep the
   screen and only animate its entry — write the decision in Notes.
5. `logger/reorder.tsx` is removed only if (3) fully replaces it, including the accessibility path (move up/down actions).

## Acceptance criteria

- [ ] Workflow tests (M-003) pass unchanged; the chosen reorder interaction is written down for the `exercise-menu` flow of M-031.
- [ ] Reorder is reachable and usable with VoiceOver (accessibility actions), stated in Notes how.
- [ ] No layout property (`height`, `top`) is animated on more than the collapsing blocks; the drag itself is a transform.
- [ ] `docs/MOTION.md` §5 box for exercise add / remove / reorder ticked.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
