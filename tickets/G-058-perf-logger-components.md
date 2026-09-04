# G-058 · Performance: logger components (chrono scope, keyboard commits, timers, gesture memo, selectors, blur commits)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-014, G-016, G-017, G-019, G-020, G-021, G-022, G-057
- **Spec:** Callstack RN best practices (js-atomic-state, js-uncontrolled-components, js-memory-leaks, js-animations-reanimated)
- **Estimate:** S

## Goal

Stop the whole logger tree from re-rendering on ticks, keystrokes and focus changes. Every numbered item is independent; do them all. Only touch the files listed in Context. Follow the review guardrails of the skill: change what the item says, measure nothing speculative, add no memoisation the item does not ask for.

## Context you need

`.agents/skills/react-native-best-practices/SKILL.md` and the references named per item; `src/app/logger/index.tsx`, `src/components/logger/{LoggerHeader,NumericKeyboard,SetTable,SetRow,PlateCalculatorSheet}.tsx`, `src/hooks/use-minimise-gesture.ts`, `src/hooks/use-guarded-workout-start.ts`, `src/app/(tabs)/workout.tsx`, `src/app/logger/summary.tsx` (title/description fields only), `src/store/logger-ui.ts`.

## Implementation plan

1. `useChrono()` is called inside `LoggerHeader` (drop the `chrono` prop from `logger/index.tsx`) so the 1 Hz tick re-renders only the header.
2. `NumericKeyboard.tsx`: `commitDraft` updates `useLoggerUi.draft` only; `updateSet` is called from `handleNext`, blur and pan-dismiss; the long-press `setTimeout`/`setInterval` are cleared in an unmount effect (pattern of `Stepper.tsx`).
3. `use-minimise-gesture.ts`: the `Gesture.Pan()` chain is built once with `useMemo` (deps: progress, minimise, screen height) and uses `useWindowDimensions()`.
4. `SetTable.tsx` / `SetRow.tsx`: drop the `focused` prop; each row reads `useLoggerUi(s => s.focusedField?.setId === set.id ? s.focusedField : null)`.
5. Selectors: `(tabs)/workout.tsx` → `useActiveWorkout(s => s.workout)`; `PlateCalculatorSheet.tsx` → three `useSettings` selectors; `use-guarded-workout-start.ts` → selectors or `getState()` inside handlers.
6. `summary.tsx`: title/description in local state, pushed to `setDraft` on blur and before save.

## Acceptance criteria

- [x] `grep -n "useChrono" src/app/logger/index.tsx` → 0 and `src/components/logger/LoggerHeader.tsx` ≥ 1.
- [x] `grep -n "useActiveWorkout()" src/app/\(tabs\)/workout.tsx src/hooks/use-guarded-workout-start.ts` → 0; `grep -n "useSettings()" src/components/logger/PlateCalculatorSheet.tsx` → 0; `grep -n "useMemo" src/hooks/use-minimise-gesture.ts` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; changed pure logic keeps or extends its tests.

## Notes (filled by the implementer)

- Keystroke buffering: `commitDraft` only sets `logger-ui.draft`; parsing lives in a new `flushDraft()` store action (no-op when the draft still formats to the stored value) called from `setFocus` (field switch), `blur` (BackHandler/validate/pan-dismiss) and awaited in `handleNext` before placeholder fill. Long-press timers cleared on unmount (Stepper pattern).
- PlateCalculatorSheet uses 4 `useSettings` selectors (weightUnit, plateInventory, barKg, previousAsPlaceholder) instead of 3 — barKg and placeholder preference both need reactivity; bare `useSettings()` is gone so the grep criterion holds.
- Summary title/description live in a `SummaryTextInputs` child (local state, `setDraft` on blur, `textRef` mirror committed in `onSave` with `''`→null preserved); keystrokes re-render only the fields.
// TODO(visual): chrono position/size in LoggerHeader and the summary field order/spacing need a human eye (structure unchanged, but verify).
