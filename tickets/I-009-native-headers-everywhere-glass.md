# I-009 · Native headers on every page, native blur, iOS 26 glass buttons, compact title font

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** H-013, H-019, H-021
- **Spec:** `.agents/skills/expo-router/SKILL.md` (headers), `docs/DESIGN.md` §Type (Cabinet Grotesk titles)
- **Estimate:** M

## Goal

Three remaining custom app bars (routine detail, exercise picker, routine import) become native headers with the
same blurred transparent chrome as the rest. On iOS 26 the native header already draws liquid-glass bubbles
around header buttons: our `IconButton` must not add its own circle there (double bubble); below iOS 26 it keeps
the circle. The compact (collapsed) title uses the display font like the large one.

## Context you need

`src/app/_layout.tsx`, `src/app/routine/[id].tsx` + `src/components/routines/RoutineDetailAppBar.tsx`, `src/app/exercise/pick.tsx` +
`src/components/exercises/ExercisePicker.tsx`, `src/app/routine/import.tsx`, `src/components/ui/IconButton.tsx`,
`src/components/navigation/native-header.ts` (`HEADER_BLUR_NEEDED`, iOS major), the tab layouts under `src/app/(tabs)/*/_layout.tsx`
(headerRight usages), `src/app/settings/_layout.tsx` (headerLeft). Do NOT touch `src/components/ui/Screen.tsx`.

## Implementation plan

1. `IconButton` gains `variant="header"`: on iOS ≥ 26 (`Platform.Version`) it renders the icon only (no background,
   no border, 36 pt hit area) so the native glass bubble is the only chrome; otherwise the current circle. Every
   `headerLeft`/`headerRight` IconButton uses it.
2. Routine detail: delete `RoutineDetailAppBar`; `Stack.Screen options` with the routine name as title, `headerRight`
   = the existing `RoutineMenu` (`MenuView`) trigger; large title on.
3. Exercise picker: `headerSearchBarOptions` (native search) like the Exercices tab, title "Ajouter un exercice",
   close button as `headerLeft`; keep the sheet-modal presentation.
4. Routine import: native header with the close button.
5. `headerTitleStyle.fontFamily = fonts.display` (semibold weight if the family has it) in every stack's `screenOptions`
   — one shared object exported from `native-header.ts` so the nine layouts stop duplicating the options.

## Acceptance criteria

- [x] `grep -rn "RoutineDetailAppBar" src | wc -l` = 0.
- [x] `grep -n "variant=\"header\"\|variant: 'header'" src/app src/components | wc -l` ≥ 4; `grep -n "26" src/components/ui/IconButton.tsx src/components/navigation/native-header.ts | wc -l` ≥ 1.
- [x] `grep -rn "nativeHeaderOptions\|NATIVE_HEADER" src/app --include=_layout.tsx | wc -l` ≥ 6.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- `IconButton variant="header"` forces a 36 pt box: icon-only on iOS ≥ 26 (native glass bubble is the chrome), ghost circle below; applied to all 10 headerLeft/headerRight IconButtons. RoutineMenu's ⋯ trigger keeps its own circle (custom MenuView view, not a bar button, so no native bubble covers it).
- Picker: custom header row + Field search removed (native search bar owns the query, "Créer" moved to headerRight); top pad follows HeaderHeightContext. Import: custom handle/title/✕ row removed (native grabber + header). Cabinet Grotesk ships Medium only, used for both large and compact titles.
- // TODO(visual): confirm on device below iOS 26 that header circles read well on the transparent chrome, and on iOS 26 that no double bubble appears around ⋯/＋/close; check picker search bar focus and large-title collapse on routine detail.
