# M-020 · Session sheet: rises 1:1, docks as a bar on the tab bar, hides the tabs

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-011, M-019
- **Spec:** `docs/MOTION.md` §1–2 (measured), `docs/screens/03-logger.md` §3.2 / §3.7
- **Estimate:** L

## Goal

Replace the Apple-Music morph (scale + translate into a floating card, drag only on a 28 pt grabber) with the
measured behaviour: a full-width sheet that follows the finger 1:1 and rests as a 64 pt bar on the tab bar; the tab
bar is gone while the sheet is full.

## Context you need

`src/components/logger/WorkoutOverlay.tsx`, `WorkoutPresentationProvider.tsx`, `MinimisedWorkoutBanner.tsx`,
`LoggerExerciseList.tsx`, `src/domain/overlay.ts`, `src/theme/motion.ts` (`projectToAnchor` exists), `tokens.ts` (`SPRINGS`).

## Implementation plan

1. `progress` (0 = docked, 1 = full) stays the single source. The sheet is **one** view moved with `translateY`
   only: `translateY = (1 − progress) × travel`, `travel = fullHeight − BAR_HEIGHT − tabBarHeight`. No scale, no
   second cross-faded card. Top corners `radius.sheet`.
2. The sheet's own header is the docked bar: grabber; centred title + elapsed (opacity 1 → 0 over progress
   0 → 0.35); timer button and "Terminer" (opacity 0 → 1 over the same range). Tap on the docked bar = `present()`.
3. Backdrop: `c.scrim` with opacity = progress × its alpha, `pointerEvents` none below 0.5.
4. Tab bar (`docs/MOTION.md` §2.1): native tabs → the sheet body is drawn above the bar and fades in over the
   first 8 % of progress, only the bar-height header is drawn at rest; JS tabs → the bar translates down with progress.
5. Gesture: one pan on the whole sheet. On the header it is always active; on the list it runs simultaneously with
   the native scroll and takes over only while `scrollY ≤ 0` and the movement is downward (scroll offset mirrored in
   a shared value from `useAnimatedScrollHandler`; the list does not bounce while the sheet is being dragged).
   Horizontal set swipes keep priority (`failOffsetX`). `onBegin` cancels a running spring: the sheet is grabbed where it is.
6. Release: `projectToAnchor(progress, velocityInProgressUnits, [0, 1])`, then `withSpring(target,
   spring('sessionSheet', { velocity }))`. Add the `sessionSheet` token (`dampingRatio: 1, duration: 380`).
   Rubber-band past both ends (existing helper). Light haptic when the target changes side.
7. First presentation and later expansions are the same movement (the `presentedOnce` morph switch is removed).
8. Keep the list mounted while docked if mounting it on expand drops frames (measure; say which in Notes).
9. Reduce motion: 200 ms timing, no spring. Android back button minimises a full sheet.
10. Pure tests for the snap decision (slow drag past half, fast flick against position, zero velocity at 0.5,
    interrupted reverse) and for `travel`/opacity mappings extracted as pure functions in `src/domain/overlay.ts`.

## Acceptance criteria

- [ ] `grep -c "scale" src/components/logger/WorkoutOverlay.tsx` = 0; animated styles contain `translateY` and `opacity` only.
- [ ] The sheet can be dragged down from the list when scrolled to top, and scrolls normally otherwise.
- [ ] Tab bar not visible and not touchable while the sheet is full; visible and usable while docked.
- [ ] `sessionSheet` token added; pure tests pass.
- [ ] `docs/MOTION.md` §5 first three boxes ticked; `docs/screens/03-logger.md` §3.7 describes the docked bar.
- [ ] Simulator check: open, drag, fling both ways, interrupt — screenshots/notes in Notes, or // TODO(visual).
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
