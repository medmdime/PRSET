# K-014 · Tab bar fade: content no longer readable under the labels

- **Status:** done
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** K-011
- **Estimate:** XS

## Goal

With the K-011 gradient (0 → 78 %) list text stayed legible under the tab labels. The fade now reaches 70 % at
mid-height and 96 % at the bottom edge, still transparent at the top edge.

## Acceptance criteria

- [x] `grep -c "stopOpacity={0.96}" src/components/navigation/AppTabBar.tsx` = 1.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator after the simulator pass.
