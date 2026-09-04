# H-016 · Gesture crash: `spring()` called inside UI-thread worklets ("Tried to synchronously call a Remote Function")

- **Status:** doing
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** G-061, H-015
- **Spec:** `.agents/skills/expo-animation/SKILL.md` §6 (worklets), https://docs.swmansion.com/react-native-worklets/docs/guides/troubleshooting#tried-to-synchronously-call-a-remote-function
- **Estimate:** XS

## Goal

Swiping a set row in the logger throws "[Worklets] Tried to synchronously call a Remote Function. Called \"spring\" on the UI Runtime" at `SetRow.tsx:95`: G-061 passes `spring('ui', { velocity })` inside gesture `onEnd` worklets, but `spring()` in `src/theme/motion.ts` is a plain JS function. Make every animation helper worklet-safe and sweep all gesture callbacks. Only touch the files listed in Context.

## Context you need

`src/theme/motion.ts`, every file returned by `grep -rn "spring(" src/components src/hooks src/app | grep -v "\.test\."` (SetRow, HistoryRow, DragList, MinimisedWorkoutBanner, NumericKeyboard, CompareSlider, use-minimise-gesture, TabCenterButton, Button, PressableScale, FolderRow…), `react-native-worklets` docs in `node_modules/react-native-worklets/README.md`.

## Implementation plan

1. `motion.ts`: add the `'worklet'` directive to `spring()` (and any helper it calls) so it can run on the UI runtime; keep the JS behaviour identical; `SPRINGS` must be a plain serialisable object captured by the worklet.
2. Alternatively for hot paths, precompute the config on the JS thread (`const cfg = spring('ui')`) and only merge `velocity` inside the worklet — do this where the velocity override is used.
3. Sweep every `Gesture.*` callback, `useAnimatedStyle`, `useDerivedValue`, `withSpring/withTiming` callback and `useAnimatedReaction` for calls to non-worklet JS functions (`spring`, `duration`, `formatChrono`, `t()`…); fix each.
4. Regression test: a bun test that calls `spring('ui', { velocity: 3 })` and asserts the returned object; plus a note in `docs/CONVENTIONS.md`: "helpers used inside worklets carry the 'worklet' directive".

## Acceptance criteria

- [ ] `grep -n "'worklet'" src/theme/motion.ts` ≥ 1.
- [ ] `grep -rn "Remote Function" src` → 0 (no suppression hacks); manual swipe-to-delete on a set row no longer throws (simulator screenshot by the tester).
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
