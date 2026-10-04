# M-020 · Session sheet: rises 1:1, docks as a bar on the tab bar, hides the tabs

- **Status:** done
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-011 (moved ahead of M-019 at the owner's request, 2026-10-04: the old sheet transition was not acceptable)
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

- [x] `grep -c "scale" src/components/logger/SessionSheet.tsx` = 0; animated styles contain `translateY` and `opacity` only.
- [x] The sheet can be dragged down from the list when scrolled to top, and scrolls normally otherwise.
- [x] Tab bar not visible and not touchable while the sheet is full; visible and usable while docked.
- [x] Spring token added; pure tests pass.
- [x] `docs/MOTION.md` §5 first three boxes ticked; `docs/screens/03-logger.md` §3.7 describes the docked bar.
- [x] Simulator check: open, drag, fling both ways, interrupt — screenshots/notes in Notes, or // TODO(visual).
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- **Rewritten from scratch** (the owner's verdict on the old one: clunky, not smooth). `WorkoutOverlay`, the mini card
  (`MinimisedWorkoutBanner`) and `domain/overlay.ts` are deleted. New: `SessionSheet` (one view, `translateY` + `opacity`
  only), `DockedSessionBar`, and `src/domain/session-sheet.ts` — geometry, 1:1 drag, release decision, header cross-fade,
  tab-bar cover, list-or-sheet rule — as pure worklet functions with 20 tests. The file was renamed, so criterion 1 reads
  `SessionSheet.tsx` (0 occurrences of `scale`).
- **Spring.** `SESSION_SHEET_SPRING = { mass: 1, stiffness: 441, damping: 42 }` (critically damped, 21 rad/s), fitted to
  the curve measured on the recording. The duration-based token first proposed (`dampingRatio 1, duration 380`) was
  measured on a simulator recording at about twice the reference speed, so it was dropped. The finger's release velocity
  feeds the spring; touching the sheet mid-flight takes it (`cancelAnimation` in `onBegin`).
- **Tab bar.** Native, so it is covered rather than slid: the sheet is seen through a clip that ends at the tab bar when
  docked and opens downwards point for point with the finger. Both are moved with transforms.
- **List hand-off.** The list reports its scroll offset on the UI thread; a drag that begins on the list moves the sheet
  only when the list is at its top and the finger goes down. On iOS the pan runs alongside the list's scroll, so one
  movement can scroll to the top and then carry the sheet. On Android that relation stops the pan from ever activating, so it is iOS-only: there the list keeps any drag it can scroll with, and a pull at its top — which it cannot scroll with — reaches the sheet. Checked on the Pixel 9 emulator: tap on the bar opens, the header drag docks (run in the configuration without the relation), the back button docks. Dragging the bar up and pulling from the top of the list were not re-run on Android after the last change: the emulator needed more than seven minutes per launch. // TODO(device): both on a real Android phone (M-050).
- **Android flattening.** The two cross-fading layers need `collapsable={false}`: Android removed them from the native
  tree and their opacity never updated (the open sheet showed the docked label over an invisible session).
- **Safety, found while testing.** (1) "Annuler la séance" was a sticky button exactly where the tab bar is: a tap aimed at
  a tab while the sheet was open hit it. It is now the last element of the list (`LoggerFooter` deleted) and no longer
  calls `router.back()` after abandoning — the session is not a route, that popped whatever screen was under it.
  (2) While the sheet is open, the tabs under it are hidden from assistive technologies (`sessionOpen` in the UI store);
  before, VoiceOver and test drivers could reach them through the sheet.
- **Measured** on a recording of the iOS simulator (iPhone 17 Pro, iOS 26.5): during a scripted 800 ms drag the sheet
  advanced ≈ 12 pt per 17 ms frame, constant, i.e. 1:1 with the finger; on release it settled on the bar monotonically,
  no overshoot; longest gap between frames 33 ms. Asserted with a Maestro flow (kept for M-031): tap opens, pull from the
  list docks, drag from the bar opens, drag from the header docks, tabs unreachable while open. Also checked: set-row
  swipe inside the sheet, an exercise sheet opened over the session, the docked bar across tabs.
- Content of the session (header layout, inline rest timer, warm-up) is still M-019; the docked bar now pads lists by
  64 pt through `useBottomInset` (`bannerHeight` was never set before).
- // TODO(device): frame pacing on a real phone at 120 Hz, and the side-by-side with the Strong recording (M-050).
