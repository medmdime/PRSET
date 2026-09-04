# G-071 · Simulator findings, round 6 (sheet portal outside ThemeProvider crash, folder card count, empty preview lines, Stepper value size)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-029, G-031, G-064, G-066
- **Spec:** `docs/ARCHITECTURE.md` §providers, `docs/screens/02-home.md` §card preview, `docs/screens/04-routines.md`
- **Estimate:** S

## Goal

Defects the tester saw on the simulator, one of them a crash. Every numbered item is independent; do them all. Only touch the files listed in Context.

## Context you need

`src/app/_layout.tsx` (provider order), `src/theme/ThemeProvider.tsx`, `src/components/ui/Sheet.tsx`, `src/components/routines/FolderSheet.tsx`, `src/components/routines/{FolderRow,RoutineCard}.tsx`, `src/store/routines-query.ts`, `src/components/home/WorkoutCard.tsx` + `src/db/repo/workouts.ts` (`workoutCardPreviews`), `src/components/ui/Stepper.tsx`, `src/components/onboarding/FrequencyStep.tsx`.

## Implementation plan

1. **Crash "useTheme must be used inside <ThemeProvider>"** when tapping "Nouveau dossier" on the Routines tab: `BottomSheetModalProvider` (and its portal) sits ABOVE `ThemeProvider` in `src/app/_layout.tsx`, so any sheet content that calls `useTheme` (here `Field` inside `FolderSheet`) renders outside the provider. Reorder the providers so `ThemeProvider` wraps `BottomSheetModalProvider` and `PortalHost` (keep `GestureHandlerRootView` outermost, keep `ThemeFade` working), then grep every `Sheet`/`Portal`/`DropdownMenu.Portal` user to confirm none can render outside the theme. Add a render test if the test setup allows mounting `Sheet` content with the theme.
2. **Folder card count.** The expanded folder on the Routines tab announces "Routine [SEED] Push, 0 exercices" while the routine has 5 exercises: the count in `RoutineCard` must come from the routine's live exercise rows (same source as the hub card, which says "5 exercices"); no zero flash on first render (render the count only when loaded).
3. **Empty preview lines.** The home card lists "0 × Développé incliné haltères" for exercises whose sets were all dropped at finish: `workoutCardPreviews` skips exercises with no completed sets (and the detail hides them or shows them collapsed), and the exercise count in "Voir les N exercices" counts only exercises with at least one completed set.
4. **Stepper value size.** `Stepper` renders its value in `type.num`; the onboarding frequency step needs `type.numXl` (spec 01 §frequency): add a `valueVariant` prop (default `num`) and pass `numXl` from `FrequencyStep`.

## Acceptance criteria

- [x] `grep -n "ThemeProvider\|BottomSheetModalProvider\|PortalHost" src/app/_layout.tsx` shows `ThemeProvider` opened before `BottomSheetModalProvider`.
- [x] `grep -n "valueVariant" src/components/ui/Stepper.tsx src/components/onboarding/FrequencyStep.tsx` ≥ 2.
- [x] `grep -n "completed" src/db/repo/workouts.ts` shows the preview filter; a test covers an exercise with zero completed sets.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Provider order is now GestureHandlerRootView > ThemeProvider > SafeAreaProvider > BottomSheetModalProvider > Root + PortalHost; all Sheet/Portal/DropdownMenu.Portal users render inside screens under Root, so none sits outside the theme. ThemeFade stays inside Root under ThemeProvider.
- RoutineCard reads its count/preview from a live routine_exercises query (bypasses the DragList id-keyed snapshot) and announces the count only once loaded; useRoutines loading now covers exercise/set rows so no "0 exercices" first frame. Detail screen already renders only completed sets.
- workoutCardPreviews drops exercises with zero completed working sets from lines and exerciseCount; new test in workouts.test.ts covers it. Stepper gained valueVariant (default num), FrequencyStep passes numXl per spec 01 §frequency.
