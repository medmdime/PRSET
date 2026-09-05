# K-003 · App background: no gap at the edges during the drift

- **Status:** done
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** J-008
- **Estimate:** XS

## Goal

The user saw a margin on the right and at the top of the background: the drift translates the image by ±10 pt while
its scale starts at 1.0, so one edge is uncovered for half of the loop. The image is now always over-scaled (1.06 →
1.10) so the translation stays inside the covered margin.

## Acceptance criteria

- [x] `grep -n "DRIFT_BASE_SCALE" src/components/ui/AppBackground.tsx | wc -l` ≥ 2.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator.
