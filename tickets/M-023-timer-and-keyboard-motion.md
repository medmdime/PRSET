# M-023 · Rest timer and keyboard: one animation each, no per-second JS

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-020
- **Spec:** `docs/MOTION.md` §3, `docs/screens/03-logger.md` §3.5, spec 13 §13.4 / §13.5
- **Estimate:** M

## Implementation plan

**Rest timer** (`RestTimerBanner.tsx`, `TimerRing.tsx`, `src/store/timer.ts`)

1. Depletion is a single `withTiming(0, { duration: remaining, easing: linear })` started from `endsAt` — the
   ring/bar never depends on a JS interval. The digits may tick once per second (text only).
2. ±15 s re-targets the running animation from its current value (no jump). Returning from background recomputes
   from `endsAt`.
3. Completion: the end beat of `docs/screens/03-logger.md` §3.5, medium haptic, banner leaves with a layout transition
   so the list does not jump.

**Keyboard** (`NumericKeyboard.tsx`, `LoggerExerciseList.tsx`)

4. The list's bottom inset and the keyboard's `translateY` come from the same shared value, so the focused row
   stays above the keyboard through the whole movement (no scroll-then-slide).
5. Field-to-field (Suivant): the focus ring moves, the list scrolls only if the next row would be covered.
6. Dismiss by dragging the keyboard down or scrolling the list, with velocity hand-off (already partly there).

## Acceptance criteria

- [ ] No `setInterval`/store tick drives a visual timer property (grep + description in Notes).
- [ ] Pure test: re-targeting after ±15 and after a background gap gives the right remaining fraction.
- [ ] Workflow tests (M-003) pass unchanged.
- [ ] `docs/MOTION.md` §5 box for rest timer and keyboard ticked.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
