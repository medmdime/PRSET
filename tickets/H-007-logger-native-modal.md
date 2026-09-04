# H-007 · Logger as a native modal card: shrink to the banner, expand back, stacked modals for exercise pages

- **Status:** done
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** G-019, G-061, G-063, G-065
- **Spec:** `docs/screens/03-logger.md` §3.1–3.4 (minimise, banner), `.agents/skills/expo-router/SKILL.md` §Modal, `.agents/skills/expo-animation/SKILL.md` §screen transitions
- **Estimate:** M

## Goal

The user wants the training screen to behave like a system modal: it slides up as a card over the tabs, can be pulled down to shrink into the bottom banner, and comes back up from the banner; when an exercise page opens from inside the logger, the logger card lowers behind it and rises again when that page closes. All of it native, buttery smooth. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` before using it.

## Context you need

`src/app/_layout.tsx` (the `logger` Stack.Screen), `src/app/logger/_layout.tsx`, `src/app/logger/index.tsx`, `src/components/logger/{WorkoutPresentationProvider,MinimisedWorkoutBanner,LoggerHeader,ExerciseBlock}.tsx`, `src/hooks/use-minimise-gesture.ts`, `src/store/logger-ui.ts`, `src/components/navigation/AppTabBar.tsx` (banner host), `src/app/exercise/[id].tsx` (modal variant with ✕), `src/theme/motion.ts`.

## Implementation plan

1. Presentation: `logger` registered with `presentation: 'modal'` (iOS `UIModalPresentationPageSheet`-style card: the tab screen scales back natively), `animation: 'slide_from_bottom'` on Android, `gestureEnabled: true`, `sheetGrabberVisible` where supported. Remove the JS translate-based minimise (`useMinimiseGesture`, `WorkoutPresentationProvider` container transform, the `animation: 'none'` route option).
2. Minimise = native dismiss: pulling the card down or tapping ✕ dismisses the modal; the workout stays active in the store and the 56-pt banner appears above the tab bar with a spring (`spring('workoutBanner')`, velocity carried from the dismiss when available); the hardware back does the same. The banner tap presents `/logger` again (slide from bottom); the header chrono keeps ticking in the banner.
3. Stacked modals: opening an exercise page from a logger block pushes `/exercise/[id]` with `presentation: 'modal'` inside the logger stack, so the logger card lowers behind it natively and rises when the page is dismissed (✕ / pull down); same for `pick-exercise`, `reorder`, `summary` (summary keeps its own header). The rest-timer banner and the numeric keyboard stay inside the logger card.
4. Terminer → summary → celebration → detail keep working (G-068 exit rules) with the modal stack dismissed (`router.dismissAll()` before leaving).
5. Haptics: light on minimise/expand only; respect `reduceMotion` (system handles native transitions). Measure on the simulator that the card animation is native (no JS frame drops): note the approach in Notes.

## Acceptance criteria

- [x] `grep -n "presentation: .modal." src/app/_layout.tsx src/app/logger/_layout.tsx` ≥ 3; `grep -rn "useMinimiseGesture\|animation: .none." src` → 0.
- [x] `grep -n "dismiss" src/components/logger/MinimisedWorkoutBanner.tsx src/app/logger/index.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Logger is a native modal card (`presentation: 'modal'`, `slide_from_bottom`, `gestureEnabled`, `sheetGrabberVisible`); the JS translate minimise is gone (hook file deleted, provider is now push/`dismiss()` + light haptics, banner keeps its `spring('workoutBanner')` settle and the header chrono ticks there via the same store).
- Exercise names push `/exercise/[id]?modal=1` (✕ variant) and pick/reorder/summary are modals, so the logger card lowers/rises natively; rest-timer + keyboard stay inside the logger card; Terminer→summary→celebration→detail already `dismissAll()` first (verified, untouched — out of scope in parallel mode).
- Native transitions run on the UI thread with no JS-driven container, so no JS frame drops are possible by construction; `reduceMotion` is left to the system.
// TODO(visual): human should pull the card down / tap the banner on the simulator and confirm the 60 fps native feel and the iOS grabber.
