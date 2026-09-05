# I-001 · Logger = one modal component: full screen ↔ floating mini card, never two stacked pages

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** H-007, H-015
- **Spec:** `docs/screens/03-logger.md` (minimise/expand), `design/PRSET-Planche.dc.html` §3.2 Logger and §3.1 Hub (banner), `.agents/skills/expo-animation/SKILL.md` (gesture hand-off, springs)
- **Estimate:** L

## Goal

On the phone, starting a training opens the logger page and then a second logger page on top of it (two
stacked pages). The user wants the logger to be **one modal component** with two states: big = a full-screen
modal, small = a floating hovering card above the tab bar (Apple Music mini-player pattern). Dragging or
tapping moves between the two with a spring; the exercise page (`/exercise/[id]`, native modal route) still
opens on top of the full state.

## Context you need

`src/components/logger/WorkoutPresentationProvider.tsx`, `src/components/logger/MinimisedWorkoutBanner.tsx`,
`src/app/logger/_layout.tsx`, `src/app/logger/index.tsx` (extract its body into `src/components/logger/LoggerScreenContent.tsx`),
`src/app/_layout.tsx` (the `logger` Stack.Screen), `src/app/(tabs)/_layout.tsx`, every `router.push('/logger')`:
`grep -rn "push('/logger'\|pathname: '/logger'" src` (hooks `use-guarded-workout-start.ts`, `use-workout-actions.ts`,
`InProgressCard.tsx`, `LogPastWorkoutSheet.tsx`, `routine/[id].tsx`, `(tabs)/(routines)/routines.tsx`, `(tabs)/(home)/index.tsx`).
Do NOT edit `ExerciseBlock.tsx`, `SetRow.tsx`, `LoggerExerciseList.tsx` (I-006 owns them) nor `ExerciseMenu.tsx` /
`WorkoutMenu.tsx` / `LoggerHeader.tsx` (I-002 owns them) — import them as they are.

## Implementation plan

1. `WorkoutPresentationProvider` owns a Reanimated shared value `progress` (0 = mini, 1 = full) and exposes
   `present()`, `minimise()`, `isPresented`. `present()` is idempotent: calling it while already full does nothing
   (this is the double-page bug). Every call site above replaces `router.push('/logger')` with `present()` from
   `useWorkoutPresentation()`; the `/logger` route file stays only for deep links (`prset://logger`, `?pastDate=1`):
   it calls `present()` in an effect and renders nothing / redirects to the hub.
2. New `src/components/logger/WorkoutOverlay.tsx` mounted once in `src/app/(tabs)/_layout.tsx` above the tab
   navigator (after it in the tree so it paints on top). It renders `LoggerScreenContent` inside an
   `Animated.View` whose `top`/`height`/`borderRadius`/`marginHorizontal` interpolate with `progress`:
   full = the whole screen (top inset respected, radius 0 … the board's card radius while moving), mini = a
   floating card 72 pt high, `space.md` from the screen edges, `radius.card`, `elevation.raised`, sitting
   `space.sm` above the tab bar. In the mini state only a compact row renders (thumb/initials, title, chrono,
   rest ring if any, a ▲ affordance); the full content is not mounted in mini (`progress < 0.5` → mini row).
3. Gestures (`react-native-gesture-handler` + `spring('ui')` from `src/theme/motion.ts`, `.get()/.set()`):
   a pan on the full-state header / grabber drags `progress` down (rubber-band past the ends via
   `rubberBandSlider` in `src/domain/photos.ts`); release snaps to 0 or 1 by velocity/position; tap on the mini
   card → 1; the existing ✕ → `minimise()`. `useReducedMotion` → `withTiming(…, 200 ms)`.
4. Remove the `logger` `presentation: 'modal'` route usage for the normal flow (keep the route file for deep
   links as in 1); `MinimisedWorkoutBanner` is deleted or reduced to the mini row used by the overlay. The tab bar
   stays visible under the mini card; in the full state the overlay covers it.
5. Haptics: `haptics.light()` on snap to either end (already in the provider).
6. Tests: a pure helper `snapProgress(position, velocity)` in `src/domain/overlay.ts` with a unit test.

## Acceptance criteria

- [x] `grep -rn "push('/logger'\|pathname: '/logger'" src --include=*.ts --include=*.tsx | grep -v "app/logger/index.tsx" | wc -l` = 0.
- [x] `grep -n "WorkoutOverlay" "src/app/(tabs)/_layout.tsx"` ≥ 1; `grep -c "useSharedValue\|useDerivedValue" src/components/logger/WorkoutOverlay.tsx` ≥ 2.
- [x] `grep -n "snapProgress" src/domain/overlay.test.ts` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- One overlay, no stacked pages: `present()` is idempotent (>0.99 + presented → no-op) and every start/resume/past call site uses it; `/logger` route only presents + redirects to the hub for deep links. `workout/[id].tsx`'s `router.replace('/logger')` (active workout) intentionally left: it now flows through the deep-link route.
- Geometry: full = top inset, radius 0; mini = 72 pt card, `space.md` edges, `radius.card`, `space.sm` above the tab bar; height comes from top+bottom interpolation (equivalent). Tokens carry no `elevation.raised`, so the mini card uses `shadows.tabDisc`. Past-log entry goes through `present({ past: true })` + provider `pastRequest` flag (extra field beyond the ticket's 3-member API, needed to keep the T-055 sheet without a route push).
- `bun run check` green (lint 0 warnings, 650 pass / 0 fail). No human-eye verification possible here.
// TODO(visual): check on device — mini card floating above the tab bar, full overlay covering it, grabber-strip drag with rubber-band, tap-mini spring, snap haptics, and the `/logger/summary` + `/exercise/[id]` modals opening above the full state.
