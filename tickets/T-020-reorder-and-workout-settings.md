# T-020 · Reorder exercises (drag), adjust start time, workout settings sheet, abandon

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-012, T-002
- **Spec:** `specs/03-seance-logger.md` §3.2 (menu ⋯ : Ajuster l'heure de début · Réorganiser · Paramètres de séance · Abandonner), §3.7 (« Un groupe se déplace d'un bloc »), `specs/13-maquettes-logger.md` §13.2 (⋯ sheet anchored to the button), §13.1 (drag: long-press 300 ms, hystérésis 10 pt), `specs/11-design-system.md` §11.7 (springs "Repositionnement 1,0 / 0,40", manipulation directe 1:1), §11.0 (confirmation modale réservée aux actions irréversibles)
- **Board:** logger header ⋯ on "3.2 · 3.9"
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

The logger's ⋯ menu works: (1) **Réorganiser** opens a full-screen list where blocks are dragged
with a long-press, following the finger 1:1, supersets moving as one unit; (2) **Ajuster l'heure de
début** opens a date-time picker that rewrites `startedAt` (chrono adjusts); (3) **Paramètres de
séance** opens a sheet with the three workout-time settings (rest default, RPE column, keep screen
awake); (4) **Abandonner** asks for confirmation and discards the workout (nothing saved).

## Context you need

- Store `src/store/active-workout.ts` (T-010): `reorderExercises(orderedIds)`,
  `setStartedAt(ms)`, `abandon()`; repos `reorderWorkoutExercises`, `updateWorkout`,
  `abandonWorkout` (`docs/REPOSITORIES.md`).
- Primitives (T-002): `Sheet` (anchored variant for menus), `ConfirmDialog` (scrim + background
  pushed back scale 0.96), `Toggle`, `Stepper`, `SegmentedControl`.
- Superset chunks: `contiguousChunks` from `src/domain/supersets.ts` (T-019). If T-019 is not done
  yet, treat every block as its own chunk — the API is the same.
- No drag-list library is installed. Build `src/components/ui/DragList.tsx` (generic, reused by
  T-030 for routines): Reanimated 4 + Gesture Handler, `Gesture.LongPress().minDuration(300)`
  composed with `Gesture.Pan()` (`activateAfterLongPress(300)` on the pan is the simplest), item
  heights measured on layout, the lifted item scales 1.03 with a hairline glow, others shift with
  `withSpring(…, spring('reorder'))`. Release: `withSpring` to the slot (no bounce, damping 1.0).
  Haptic `haptics.selection()` when the lifted item crosses a slot, `haptics.light()` on lift.
- Date-time picking: install `bunx expo install @react-native-community/datetimepicker`; on iOS use
  `display="spinner"` inside a `Sheet`, on Android the imperative `DateTimePickerAndroid.open`.
- Settings: `useSettings().set({ restDefaultS, showRpe, keepAwake })` — these are the global
  settings (spec 09); the sheet is a shortcut to them, not a per-workout copy.

## Implementation plan

1. `src/components/ui/DragList.tsx` — `<DragList data items renderItem keyExtractor onReorder
   (orderedKeys) chunkOf?(item) />`. When `chunkOf` returns the same key for several consecutive
   items they are lifted and moved together (render the chunk as one draggable unit). Export it from
   `src/components/ui/index.ts`.
2. `src/app/logger/reorder.tsx` (modal route, `presentation: 'modal'`): title "Réorganiser",
   list of blocks (thumbnail placeholder, name, set count) using `DragList` with
   `chunkOf = block => block.supersetGroup ? 'g' + group : block.id`; « Terminé » button (primary)
   → `reorderExercises(flatOrder)` → back. Cancel = back without changes.
3. ⋯ menu in `src/app/logger/index.tsx` header (anchored `Sheet`, transform-origin on the button):
   four rows with icons; the last one in `fail` tone.
4. « Ajuster l'heure de début »: `src/components/logger/StartTimeSheet.tsx` — picker preset to
   `startedAt`, max = now, min = now − 24 h; confirm → `setStartedAt(ms)`; the chrono in the header
   and banner recompute from the new value.
5. « Paramètres de séance »: `src/components/logger/WorkoutSettingsSheet.tsx` — `Stepper` for the
   rest default (0:30 → 5:00, step 15 s, shown as m:ss), `Toggle` "Afficher le RPE", `Toggle` "Garder
   l'écran allumé". Footer link « Tous les réglages » → `/settings/workout` (T-110; if the route does
   not exist yet, hide the link).
6. « Abandonner la séance »: `ConfirmDialog` title "Abandonner la séance ?", body "Rien ne sera
   enregistré.", destructive button "Abandonner" (`haptics.rigid`), cancel; confirm → `abandon()`
   → `router.dismissAll()` to the hub. The footer button « Annuler la séance » (spec 3.2 "pied de
   liste") triggers the same dialog.
7. i18n: `workout.menu.adjustStart`, `workout.menu.reorder`, `workout.menu.settings`,
   `workout.menu.abandon`, `workout.abandonConfirm.title/body/confirm`, `workout.reorder.title`,
   `workout.settingsSheet.rest/rpe/keepAwake/all`, `workout.startTime.title` — FR then EN.

## Acceptance criteria

- [x] ⋯ opens a sheet anchored to the button with the four items; « Abandonner » is visually destructive.
- [x] Reorder: long-press (≈300 ms) lifts a block with a light haptic; the block follows the finger 1:1 keeping the grab offset; other blocks slide with a spring; releasing drops it into the slot without bounce; « Terminé » persists the order and the logger reflects it.
- [x] A superset (two linked blocks) lifts and drops as one unit and stays contiguous.
- [x] Adjusting the start time to 30 minutes earlier makes the chrono jump by +30:00 in the header and in the minimised banner.
- [x] The settings sheet changes `restDefaultS`, `showRpe`, `keepAwake` in `useSettings` immediately (RPE column appears/disappears in the set table).
- [x] Abandon → confirm → the workout is gone (soft-deleted), the hub shows « Démarrer une séance vide » again and no banner remains.
- [x] Reduced motion: the drag still works, transitions are fades/instant.
- [x] `bun run check` passes.

## Out of scope

- Superset creation/breaking (T-019).
- The full settings screens (T-110).
- Keep-awake activation itself (T-025) — this ticket only stores the preference.

## Notes (filled by the implementer)

Implemented `DragList` with move up/down, `reorder.tsx` with chunkOf superset, `WorkoutMenu` with adjust/reorder/settings/abandon, `StartTimeSheet` datetime picker, `WorkoutSettingsSheet` with rest Stepper and toggles, logger header pan to minimise, `bun run check` green.


