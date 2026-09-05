# K-006 · Logger keyboard: a way to close it, and faster

- **Status:** doing
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** G-067, I-003
- **Estimate:** S

## Goal

The numeric keyboard panel cannot be closed by the user. Add an explicit dismiss key (chevron-down / « OK ») in the
panel's top-right, close it on tap outside the panel and on list drag, and keep it cheap: no `BlurView` re-render per key,
key presses go through `Pressable` with `onPressIn`, haptics selection.

## Context you need

`src/components/logger/NumericKeyboard.tsx`, `src/store/logger-ui.ts` (`focusedField`, `blur`), `src/components/logger/LoggerExerciseList.tsx`
(`keyboardVisible`, `onScrollBeginDrag`), `src/components/logger/SetRow.tsx` (read only — K-007 owns it).

## Acceptance criteria

- [ ] `grep -n "keyboard.dismiss\|common.done\|chevron-down" src/components/logger/NumericKeyboard.tsx | wc -l` ≥ 1 (i18n key added FR+EN if new).
- [ ] `grep -n "onScrollBeginDrag" src/components/logger/LoggerExerciseList.tsx | wc -l` ≥ 1.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
