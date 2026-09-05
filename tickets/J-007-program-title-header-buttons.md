# J-007 · Program detail (« Full Body A ») in the native header; header buttons without the odd border

- **Status:** done
- **Epic:** E15 Device feedback round 2 (2026-09-05)
- **Depends on:** I-009
- **Spec:** `docs/screens/04-routines.md` §programs, `.agents/skills/expo-router/SKILL.md`
- **Estimate:** XS

## Goal

Opening a programme (e.g. « Full Body A ») shows its name in the content instead of the native large title, and the
header's right button draws a bordered circle the user dislikes. Every ⋯ / action trigger inside a native header is a
borderless glyph (`IconButton variant="header"`), on every iOS version.

## Context you need

`src/app/routine/program/[id].tsx` (`Stack.Screen options`, in-content title), `src/app/_layout.tsx` (its `Stack.Screen` entry — large title on),
`src/components/ui/IconButton.tsx` (`variant="header"`: `bordered` must be false for the header variant on every platform),
`src/components/home/WorkoutCard.tsx` (`moreTrigger`), `src/components/routines/editor/RoutineBlock.tsx`, `src/components/exercises/page/ExercisePageContent.tsx`
and `src/app/exercise/[id].tsx` (`styles.more` bordered circles around `MenuView` triggers).

## Implementation plan

1. Program detail: native large title = programme name (already passed via `Stack.Screen options`; make sure the root entry
   does not override it and that no in-content `<Text variant="h…">` repeats it); the « Enregistrer » action becomes
   `headerRight` (borderless text button or the existing CTA — keep one, not both).
2. `IconButton` header variant: no border, no background on any iOS; only the glyph (the native glass bubble appears by itself on iOS ≥ 26).
3. `MenuView` triggers inside headers (`exercise/[id]`, program detail, routine detail): wrap the glyph in the header variant;
   in-card triggers (`WorkoutCard`, `RoutineBlock`, `ExercisePageContent`) keep a subtle veil but drop the hairline border.

## Acceptance criteria

- [x] `grep -n "bordered = " src/components/ui/IconButton.tsx` shows the header variant excluded.
- [x] `grep -rn "borderColor: c.line" src/components/home/WorkoutCard.tsx src/components/routines/editor/RoutineBlock.tsx src/components/exercises/page/ExercisePageContent.tsx "src/app/exercise/[id].tsx" | wc -l` = 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Program page keeps the native large title (root entry has no title override, no in-content duplicate); « Enregistrer » moved to a borderless `headerRight` ghost button and the footer CTA was removed so only one save action exists.
- `IconButton` header variant is now always a borderless transparent 36-pt glyph on every iOS (glass import removed); in-card ⋯ triggers use a `c.s1` veil with no hairline, and `RoutineMenu` gained an `inHeader` prop used by the routine-detail header.
- Program detail has no ⋯ menu and exercise/[id] has no header menu (only the headerLeft close, already a header variant), so their header-menu sub-steps were N/A; workout-detail `DetailMenuButton` still draws its own circle — out of scope (not listed in this ticket).
- // TODO(visual): on a real iPhone (iOS 26 glass and an older iOS), confirm the program « Enregistrer » header text and the routine-detail ⋯ read as borderless glyphs with no double bubble.
