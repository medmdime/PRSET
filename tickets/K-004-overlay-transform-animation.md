# K-004 · Floating logger: smooth, native-feeling presentation (transforms on the UI thread, no layout animation)

- **Status:** done
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** I-019
- **Spec:** `docs/screens/03-logger.md` §3.2/§3.7, `.agents/skills/expo-animation/SKILL.md`
- **Estimate:** M

## Goal

On the phone the overlay's open animation looks broken: it animates `top/bottom/left/right/borderRadius` every frame
(layout on each tick). Rebuild the motion with transforms only, like Apple Music: the full sheet is a full-screen view
that springs up from the bottom (`translateY` from the screen height) when a workout starts; minimising scales it down
and translates it to the mini card's frame (`scale` + `translateY`, `borderRadius` interpolated) while the mini row
cross-fades in; expanding does the reverse. `spring('ui')`, reduce motion → 200 ms timing. The grabber pan drives the same
progress value; snapping stays in `onFinalize`.

## Context you need

`src/components/logger/WorkoutOverlay.tsx`, `src/components/logger/WorkoutPresentationProvider.tsx`, `src/components/logger/MinimisedWorkoutBanner.tsx`
(`MiniWorkoutRow`), `src/domain/overlay.ts`, `src/theme/motion.ts`.

## Implementation plan

1. Two layers in the overlay: (a) the full sheet, absolutely positioned full-screen, `transform: [{ translateY }, { scale }]` +
   `borderRadius` derived from `progress` (1 → identity, 0 → scaled to the mini frame with `transformOrigin` bottom); it is
   mounted only while `progress > 0.02`; (b) the mini card at its fixed frame with `opacity: 1 − progress` and the
   `pointerEvents` of the layer that is visible. No `top/left/right/bottom` in any animated style.
2. Presentation: `present()` from a hidden state animates `progress` 0 → 1 with the sheet translated from `screenHeight`
   (first presentation) — `presentedOnce` flag so subsequent expands come from the mini card instead.
3. Keep `snapProgress` and the pan; keep the mini card opaque (`c.bg` + `s2` veil) and its own `AppBackground` in the full state.

## Acceptance criteria

- [x] `grep -n "top: interpolate\|bottom: interpolate\|left: interpolate\|right: interpolate" src/components/logger/WorkoutOverlay.tsx | wc -l` = 0.
- [x] `grep -c "translateY" src/components/logger/WorkoutOverlay.tsx` ≥ 2 and `grep -c "scale" src/components/logger/WorkoutOverlay.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Two layers share one `progress`: full sheet (absolute full-screen, `translateY`+`scale`+`borderRadius`, mounted while progress > 0.02) and mini card (fixed frame, `opacity: 1 − progress`, `pointerEvents` follows the visible layer). No layout props in animated styles.
- First presentation slides up from `screenHeight`; `presentedOnce` (provider shared value, flipped when progress first reaches 0.99, reset per workout) switches later expands to morph out of the mini card. Spring `ui` + 200 ms reduced-motion timing and pan/`snapProgress`/`onFinalize` unchanged.
// TODO(visual): feel-check on device — flick the grabber, interrupt mid-flight, reverse, cold-start expand; confirm the shrink lands on the mini frame on small screens.
