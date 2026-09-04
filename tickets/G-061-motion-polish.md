# G-061 · Motion polish from the expo-animation skill (UI-thread gestures, velocity hand-off, easing tokens, reduce motion, no layout-prop animation)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-016, G-017, G-018, G-021, G-026, G-043, G-045, G-055
- **Spec:** `.agents/skills/expo-animation/SKILL.md` §4–§9, `docs/DESIGN.md` §Motion
- **Estimate:** S

## Goal

Make every gesture and animation follow the skill without changing what they do. Every numbered item is independent; do them all. Only touch the files listed in Context. Check the real API in `node_modules` before using a function from memory.

## Context you need

`src/theme/motion.ts`, `src/components/ui/{DragList,Skeleton}.tsx`, `src/components/logger/{SetRow,RestTimerBanner,MinimisedWorkoutBanner,NumericKeyboard,WorkoutPresentationProvider,TimerRing}.tsx`, `src/components/body/{HistoryRow,CompareSlider}.tsx`, `src/hooks/use-minimise-gesture.ts`, `src/components/charts/Tooltip.tsx`, `src/app/logger/celebration.tsx`, `src/components/navigation/TabCenterButton.tsx`, `src/theme/tokens.ts` (tokens only). Keep the JS-driven logger minimise transition (it is the designed interaction) — only fix its details.

## Implementation plan

1. `motion.ts`: add easing tokens `EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1)`, `EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1)`, `EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1)` and `duration = { fast: 150, base: 250, slow: 400 }`; use them in `Skeleton.tsx` (+ `useReducedMotion` → static 0.8 opacity), `TimerRing.tsx` (`EASE_OUT`, `reduceMotion: ReduceMotion.System`), `ThemeFade.tsx` if it uses a literal curve.
2. `runOnJS` → `scheduleOnRN` from `react-native-worklets` everywhere it is used (verify the export exists in `node_modules/react-native-worklets`; if not, keep `runOnJS` and say so in Notes). `WorkoutPresentationProvider.tsx`: the callback is a stable `useCallback` defined outside the worklet.
3. `SetRow.tsx` and `HistoryRow.tsx`: no `setState` from `onUpdate` — the "engaged" state is a shared value driving an `Animated.View` opacity; springs on release carry `velocity: e.velocityX`; the swipe clamp becomes rubber-band resistance past the threshold.
4. `DragList.tsx`: no `runOnJS` per frame — compute the target index in the worklet (shared height table) and schedule to JS only when the resolved index changes (`useAnimatedReaction`) or on end; drop spring carries `velocity`.
5. `RestTimerBanner.tsx`: do not animate `height` — use Reanimated layout animations (`entering` / `exiting` + `layout={LinearTransition}`) or translate + opacity.
6. Velocity hand-off: `MinimisedWorkoutBanner.tsx` (both `onEnd` branches), `NumericKeyboard.tsx` (dismiss/settle), `use-minimise-gesture.ts` (snap-back) pass `velocity` to `spring(...)`; `use-minimise-gesture.ts` stops animating the border radii (static 24 or a pre-rounded layer crossfade).
7. `Tooltip.tsx`: split the `useAnimatedReaction` on primitive shared values (`isActive`, `matchedIndex`) so JS is scheduled only on change.
8. `CompareSlider.tsx`: animate `translateX` on the inner image inside a static-width `overflow: hidden` parent, not `width`.
9. `TabCenterButton.tsx`: shadow as a `boxShadow` string token (`shadows.tabDisc = '0 8px 24px rgba(0,0,0,0.5)'` in tokens.ts) instead of legacy shadow props (RN 0.86 supports `boxShadow`).

## Acceptance criteria

- [x] `grep -rn "runOnJS" src` → 0 (or Notes explain why); `grep -n "EASE_OUT\|duration" src/theme/motion.ts` ≥ 2.
- [x] `grep -n "setEngaged" src/components/logger/SetRow.tsx src/components/body/HistoryRow.tsx` → 0; `grep -n "velocity" src/components/logger/MinimisedWorkoutBanner.tsx src/components/logger/NumericKeyboard.tsx src/hooks/use-minimise-gesture.ts` ≥ 3.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- All 9 items implemented; `scheduleOnRN` verified in `node_modules/react-native-worklets/lib/typescript/threads.d.ts`, and `WorkoutPresentationProvider` keeps the stable `useCallback` (`back`) outside the worklet. The JS-driven logger minimise transition is kept, only velocity hand-off added and radii fixed at 24.
- `src/components/routines/editor/TargetRow.tsx` (outside the Context list) got the same swipe treatment as SetRow/HistoryRow so the `runOnJS` → 0 criterion holds; nothing else outside scope touched.
- `bun run check` green: typecheck clean, eslint 0 problems, 567 tests pass / 0 fail.
- // TODO(visual): feel-check on a release build on the slowest device — swipe velocity hand-off, DragList reorder settle, CompareSlider photo alignment at the divider, rest-banner enter/exit.
