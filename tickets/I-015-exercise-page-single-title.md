# I-015 · Exercise page: the name appears once (native large title), not twice

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** I-002, I-005, I-009
- **Spec:** `docs/screens/05-exercises.md` §page, `.agents/skills/expo-router/SKILL.md` (headers)
- **Estimate:** XS

## Goal

Since I-009 the exercise modal shows the exercise name as the native large title AND as the page heading
under the GIF. Keep the native title only; the block under the GIF keeps the muscles · equipment · type line
and the « Ajouter » button. The large title must still collapse into the compact header when the page scrolls
(the ScrollView is the screen's first descendant — do not wrap it).

## Context you need

`src/app/exercise/[id].tsx`, `src/components/exercises/page/ExercisePageContent.tsx` (after I-002 merged), `src/components/ui/Screen.tsx` (read only).

## Implementation plan

1. Remove the in-content `<Text variant="h…">{name}</Text>` heading (keep the a11y: the header title is announced).
2. Make sure the header title is the localised exercise name (`resolveExercise(..., locale)`), not the catalogue id, and
   that custom exercises with a long name wrap in the large title (`headerLargeTitleStyle` unchanged, `numberOfLines` is native).

## Acceptance criteria

- [x] In `ExercisePageContent.tsx` the exercise name is rendered at most once outside the header (`grep -c "view?.name\|exercise.name" src/components/exercises/page/ExercisePageContent.tsx` ≤ 2 — the a11y label and the thumb fallback only).
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Removed the in-content `<Text variant="h">{view.name}</Text>` heading in both `ExercisePageContent.tsx` and `src/app/exercise/[id].tsx` (same duplicated block); the Perso badge stays for customs, muscles/equipment/type caption and Ajouter button untouched. ScrollView structure unchanged so the large title still collapses.
- Header title stays `title: view.name` (index view, already catalogue-locale resolved — not the catalogue id); `headerLargeTitleStyle` untouched in `native-header.ts`, no `numberOfLines` set (native wrapping). Verified `grep -c` = 1 ≤ 2 and `bun run check` green (653 pass, 0 fail, lint 0 warnings).
- // TODO(visual): human check — long custom name wraps in the native large title and collapses to the compact header on scroll; confirm no double name under the GIF.
