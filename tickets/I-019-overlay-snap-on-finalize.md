# I-019 · Floating logger: the card could stop halfway (snap on finalize)

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** I-018
- **Spec:** `docs/screens/03-logger.md` §3.2/§3.7
- **Estimate:** XS

## Goal

After I-018 the drag direction is right, but on the simulator the card stopped halfway between mini and full:
when the exercise list underneath takes over the touch the pan gesture is cancelled and `onEnd` never runs, so
no snap happens. The snap now runs in `onFinalize`, which fires on end and on cancel.

## Acceptance criteria

- [x] `grep -c "onFinalize" src/components/logger/WorkoutOverlay.tsx` = 1 and `grep -c "\.onEnd(" src/components/logger/WorkoutOverlay.tsx` = 0.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator after the simulator pass (pan on the grabber, 460 pt, card stuck at ~45 %).
