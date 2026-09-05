# K-010 · Accueil, Routines, Exercices: the list drives the native large title (collapse, blur) like Profil

- **Status:** done
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** H-021, J-006
- **Spec:** `.agents/skills/expo-router/SKILL.md` (headers), RNScreens first-descendant rule
- **Estimate:** M

## Goal

On these three tabs the large title never collapses and the header never blurs, so they do not feel native (Profil
does). RNScreens finds the driving scroll view through the first-descendant chain: the list must be the screen's
first child, at the top edge, with `contentInsetAdjustmentBehavior="automatic"`; the controls (filters, segmented,
chips…) move into `ListHeaderComponent`.

## Context you need

`src/app/(tabs)/(home)/index.tsx`, `src/app/(tabs)/(routines)/routines.tsx`, `src/app/(tabs)/(exercises)/exercises.tsx`,
`src/components/exercises/ExerciseListView.tsx` + `ExerciseListControls.tsx`, `src/components/ui/Screen.tsx` (read only — do not edit;
these screens stop using `fixed` and render their list directly with the same margins/bottom inset via `useBottomInset`).

## Acceptance criteria

- [x] `grep -n "<Screen fixed" "src/app/(tabs)/(home)/index.tsx" "src/app/(tabs)/(routines)/routines.tsx" "src/app/(tabs)/(exercises)/exercises.tsx" | wc -l` = 0.
- [x] `grep -n "contentInsetAdjustmentBehavior=\"automatic\"" "src/app/(tabs)/(home)/index.tsx" "src/app/(tabs)/(routines)/routines.tsx" src/components/exercises/ExerciseListView.tsx | wc -l` ≥ 3.
- [x] `grep -n "ListHeaderComponent" "src/app/(tabs)/(home)/index.tsx" "src/app/(tabs)/(routines)/routines.tsx" src/components/exercises/ExerciseListView.tsx | wc -l` ≥ 3.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Home/Routines/Exercises lists are now the screens' first native child with automatic inset; controls moved into ListHeaderComponent, skeleton/empty via ListEmptyComponent so the list stays mounted.
- ExerciseListControls lost its own horizontal padding (margins now come from the list content); ExerciseListView takes bottom inset via useBottomInset like the other two tabs.
- Verified greps (0 / 8 / 8) and `bun run check` green (667 pass, 0 fail).
- // TODO(visual): confirm on device that the large title collapses and blurs on all three tabs, and that header/empty spacing looks right.
