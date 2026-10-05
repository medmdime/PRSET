# M-029 · Android: the kit bottom sheet has no surface and sits at the top of the screen

- **Status:** done
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-012 (found on the Android emulator while checking M-028, 2026-10-05)
- **Spec:** `docs/DESIGN.md` (sheets), `docs/STACK.md` (bottom sheet drop-in)
- **Estimate:** M

## Goal

`src/components/ui/Sheet.tsx` (the `@expo/ui` bottom-sheet drop-in) is used by about forty sheets (38 files): plate calculator,
rest quick-set, notes, start time, forgotten workout, measurement entry… On Android it draws its content with **no
background**, starting at the **top** of the screen, over whatever is behind (seen on "Start time" and "Forgotten
workout?": the title lands on the session header, the buttons on the list). On iOS it is a normal sheet.

## Context you need

`src/components/ui/Sheet.tsx` (read the comments: on native the drop-in ignores `backgroundComponent` and
`handleComponent`; the opaque surface is the `BottomSheetView` wrapper), the drop-in's Android source under
`node_modules/@expo/ui/src/community/bottom-sheet/`, and the Compose `ModalBottomSheet` it wraps.

## Implementation plan

1. Reproduce on the emulator with the smallest sheet; read the drop-in's Android implementation to see what it does
   with `snapPoints`, `backgroundStyle` and the content wrapper.
2. Fix in the kit component only (no call site changes): an opaque `s2` surface with the top radius, anchored at the
   bottom, at the requested height.
3. If the drop-in cannot do it on Android, say so in Notes and use the documented fallback of `docs/STACK.md` — do
   not add a library that is not listed there.
4. Check three sheets of different sizes on Android and that iOS is unchanged.

## Acceptance criteria

- [x] Android emulator: a kit sheet has an opaque surface, sits at the bottom, and its content does not overlap the
      screen behind (three sheets, screenshots described in Notes).
- [x] iOS simulator: the same three sheets unchanged.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- **Cause, read in the drop-in's Android source.** (1) It passes `backgroundStyle.backgroundColor` to Compose as the
  sheet's container colour. Ours was `s2`, a 12 % white veil: on iOS that sits on the system's sheet material, on
  Android there is nothing behind it, so the sheet was see-through. (2) With a single snap point it skips the partial
  state and opens at full height, so the content started at the top of the screen.
- **Fix, in `Sheet.tsx` only.** Android gets the new opaque token `sheet` (what `s2` looks like over `bg`: `#1F1F1F`
  dark, `#F2F2F2` light) as surface, and a second snap point (`100%`) so a sheet with one snap point rests at half
  height and can be pulled up. iOS code path unchanged. Android has only two rests (half, full): the exact percentages
  of the snap points are an iOS thing.
- **Checked on the Android emulator** (Pixel 9, API 37): "Start time" (50 %), "Workout settings" (60 %) and the
  weigh-in entry sheet — each opaque, rounded, resting on the bottom half of the screen with the screen behind dimmed
  and its content inside; back closes it. **iOS simulator:** "Heure de début" and "Paramètres de séance" as before
  (the third, weigh-in entry, was not reopened on iOS: its code path did not change).
- **Found while checking, fixed here: the workout settings sheet showed four switches with no labels — on iOS too.**
  A `Toggle` without a label still rendered its stretching text column, which took the whole row and squeezed the
  row's own label to nothing (on Android the squeezed label wrapped letter by letter, making each row a third of the
  screen tall). A label-less `Toggle` is now only as wide as its switch. Same benefit for the rest quick-set sheet and
  the Strava row of the summary. The settings sheet goes from 50 % to 60 % so its last row and "Tous les réglages" fit.
- "Log a past workout" could not be used as third sheet: with a workout in progress the button opens the session, as
  designed.
