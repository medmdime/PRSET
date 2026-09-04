# G-062 · Press feedback on every row and card; haptics opt-in only

- **Status:** todo
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-009, G-023, G-034, G-044, G-050
- **Spec:** `.agents/skills/expo-animation/SKILL.md` §7–§8, `docs/DESIGN.md` §Motion (haptics table)
- **Estimate:** S

## Goal

Give every tappable row/card the pressed state and stop navigation buttons from vibrating. Every numbered item is independent; do them all. Only touch the files listed in Context. Check the real API in `node_modules` before using a function from memory.

## Context you need

new `src/components/ui/PressableScale.tsx` (copy the `onPressIn`/`onPressOut` + `withSpring(PRESS_SCALE, spring("ui"))` block from `Button.tsx`), `src/components/ui/Button.tsx`, `src/components/routines/RoutineCard.tsx`, `src/components/exercises/ExerciseRow.tsx`, `src/components/records/RecordRow.tsx`, `src/components/settings/Row.tsx`, `src/components/home/WorkoutCard.tsx`, `src/components/profile/Shortcuts.tsx`, `src/components/body/PhotoTile.tsx`, `src/components/routines/ProgramCard.tsx`, `src/lib/haptics.ts`.

## Implementation plan

1. `PressableScale`: a `Pressable` wrapper (same props) that scales to 0.97 on press-in with `spring('ui')` and back on release, respects reduce motion, forwards `accessibilityRole="button"` by default.
2. Use it for the row/card Pressables listed in Context (keep their layout and a11y props unchanged).
3. `Button.tsx`: default `haptic = 'none'`; opt in with `haptic="light"` only at commit sites: validate a set, finish workout (Terminer), destructive confirm buttons, save actions that write data. Navigation and cancel buttons never vibrate. Grep every `<Button` to decide and list the opted-in sites in Notes.

## Acceptance criteria

- [ ] `ls src/components/ui/PressableScale.tsx`; `grep -rln "PressableScale" src/components` ≥ 8.
- [ ] `grep -n "haptic = .none." src/components/ui/Button.tsx` = 1.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
