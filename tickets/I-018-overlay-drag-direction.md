# I-018 · Floating logger: drag direction inverted and the overlay could stick past full

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** I-001, I-017
- **Spec:** `docs/screens/03-logger.md` §3.2/§3.7
- **Estimate:** XS

## Goal

On the simulator, dragging the grabber down pushed the overlay *up* past the status bar and left it there:
the pan mapped `+translationY` to more progress, and `present()` returned early when progress was already
above 0.99, so the rubber-banded overshoot never sprang back to exactly 1.

## Implementation plan

1. `WorkoutOverlay`: `progress = dragStart − translationY / DRAG_RANGE` (finger down → towards mini).
2. `WorkoutPresentationProvider`: `present()` / `minimise()` stay idempotent on state and haptics but always run
   the spring to their target.

## Acceptance criteria

- [x] `grep -n "dragStart.get() - e.translationY" src/components/logger/WorkoutOverlay.tsx` = 1.
- [x] `grep -c "alreadyFull" src/components/logger/WorkoutPresentationProvider.tsx` ≥ 2.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator after reproducing on the simulator (pan on the grabber strip, 460 pt down).
- // TODO(visual): on the phone, drag the grabber down slowly and release below half — the card must land on the mini state with the snap haptic; fling up from mini must expand.
