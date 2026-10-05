# M-028 · Android: date and time fields open their dialog on demand, and "date + time" picks both

- **Status:** done
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-012 (found on the Android emulator while checking M-027, 2026-10-05)
- **Spec:** `docs/STACK.md` (date-time picker drop-in), `docs/screens/03-logger.md` (start time, forgotten workout)
- **Estimate:** M

## Goal

On Android the date-time picker drop-in (`@expo/ui/community/datetime-picker`) is a **dialog that is on screen as long
as the component is rendered**. Ten places render it inline, as on iOS. Result on Android: the dialog opens by itself
when the sheet appears and reopens every time it is cancelled — the "Séance oubliée ?" sheet cannot be answered at
all — and `mode="datetime"` only offers the date, never the time.

## Context you need

`node_modules/@expo/ui/src/community/datetime-picker/DateTimePicker.android.tsx` (read it: `presentation`, `mode`
fallback). Call sites: `StaleWorkoutSheet`, `StartTimeSheet`, `LogPastWorkoutSheet`, `logger/summary.tsx`,
`profile/edit.tsx`, `settings/ReminderRow.tsx` (already gated by a state), `body/ProgressPhotoSheet`,
`body/MeasurementEntrySheet`, `body/PhotoViewer`, `body/WeighInReminderSheet`.

## Implementation plan

1. Kit component `src/components/ui/DateTimeField.tsx`. iOS: the inline native picker, as today. Android: one button
   per part (date, time) showing the current value; a press mounts the dialog for that part, choosing or dismissing
   unmounts it.
2. Merging the picked part into the value and clamping to `minimumDate` / `maximumDate` are pure functions in
   `src/domain/`, with tests.
3. Use it in the three sheets that render the picker in place: `StaleWorkoutSheet`, `StartTimeSheet`,
   `LogPastWorkoutSheet`. (Scope narrowed while implementing: the six other call sites already mount the picker only
   while it is open and close it on Android — they work and are left alone. `logger/summary.tsx` is gated too but asks
   for "date + time", which Android cannot give in one dialog: noted in M-024, which rewrites that screen.)
4. Labels through i18n and the app's date formatting; ids for the two buttons.

## Acceptance criteria

- [x] The three sheets no longer import `@expo/ui/community/datetime-picker`; they use `DateTimeField`.
- [x] Pure tests for merge and clamp.
- [x] Android emulator: the forgotten-workout sheet shows without a dialog; date and time can each be picked and
      cancelled; "Je m'entraîne encore" works.
- [x] iOS simulator: the pickers look and behave as before.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- **Cause.** On Android the drop-in is a dialog shown for as long as the component is rendered
  (`presentation = 'dialog'`), and `mode="datetime"` falls back to the date alone. Three sheets rendered it in place:
  the dialog opened with the sheet and came back on every "Cancel" — on the emulator the forgotten-workout sheet could
  not be answered at all.
- **Fix.** `DateTimeField` (kit): on Android one button per part, the dialog mounted only while that part is being
  picked; on iOS the same native picker as before. `withDayOf`, `withTimeOf`, `clampMoment` in
  `src/domain/date-parts.ts` (9 tests) put the picked part back into the moment and keep it within the bounds, so
  "date + time" now edits both on Android. Two generic labels added, FR and EN together (`common.date`, `common.time`).
- **Checked on the Android emulator** (Pixel 9, API 37): the forgotten-workout sheet appears with two buttons and no
  dialog, and "I'm still training" dismisses it; in the start-time sheet the date button opens the calendar, the time
  button the clock, "Cancel" closes each and it stays closed, "OK" on the date keeps the time of day. Choosing a
  *different* day or time on the device was not done (the bounds left one selectable day); that path is the tested
  pure functions.
- **Checked on the iOS simulator:** the start-time sheet shows the same wheels as before; "Annuler" closes it.
- **Scope changed from the ticket as first written** (ten call sites and a lint rule): see plan step 3. The first
  acceptance criterion was reworded accordingly; no lint rule was added, since six working call sites keep the import.
- **Seen, filed elsewhere.** The kit bottom sheet has no surface on Android and sits at the top of the screen, over the
  content (M-029). The iOS wheels are in English in the French app: the binary declares no French localisation, and
  the picker's `locale` prop did not change it — needs `CFBundleLocalizations`, hence a native build (M-050). The
  Android clock dialog is a 24-hour dial while the button reads "11:07 PM".
