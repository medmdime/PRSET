# I-017 · Floating logger: drag crash (worklet), opaque mini card; exercise page: one « Ajouter »

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** I-001, I-005, I-015
- **Spec:** `docs/screens/03-logger.md`, `.agents/skills/expo-animation/SKILL.md`
- **Estimate:** XS

## Goal

Tester findings on the merged I-001: (1) dragging the grabber throws `[Worklets] Tried to synchronously call a Remote
Function. Called "rubberBandSlider"` — `src/domain/photos.ts` helpers lack the `'worklet'` directive (H-016 had flagged
it); (2) the mini card is see-through because the dark `s1`/`s2` tokens are translucent veils meant to sit on `bg`;
(3) since I-005 the exercise page shows « Ajouter » twice (inline button + floating pill).

## Implementation plan

1. `src/domain/photos.ts`: `'worklet'` as the first statement of `clampSlider` and `rubberBandSlider` (pure, still unit-tested).
2. `WorkoutOverlay`: the animated background is always `c.bg`; a veil `View` (`c.s2`) fills the card and fades out with
   `progress` (1 → 0) so the mini card is opaque over content and the full state stays the page ground.
3. `ExercisePageContent`: drop the inline « Ajouter » button under the meta line; the floating pill is the one action.

## Acceptance criteria

- [x] `grep -c "'worklet'" src/domain/photos.ts` ≥ 2.
- [x] `grep -n "interpolateColor" src/components/logger/WorkoutOverlay.tsx | wc -l` = 0 (no translucent surface interpolation) and `grep -c "c.s2" src/components/logger/WorkoutOverlay.tsx` ≥ 1.
- [x] `grep -c "onPress={onAdd}" src/components/exercises/page/ExercisePageContent.tsx` = 1.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator after the simulator pass (crash reproduced by dragging the grabber on the simulator).
