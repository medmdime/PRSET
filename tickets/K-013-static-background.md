# K-013 · App background: still image, no drift

- **Status:** done
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** K-003
- **Estimate:** XS

## Goal

The user does not want the background to move any more: `AppBackground` is a plain `Image` (cover) with no
Reanimated drift, no over-scale.

## Acceptance criteria

- [x] `grep -c "react-native-reanimated" src/components/ui/AppBackground.tsx` = 0.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator at the user's request.
