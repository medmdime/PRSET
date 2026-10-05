# M-028 · Android: date and time fields open their dialog on demand, and "date + time" picks both

- **Status:** todo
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
3. Replace the ten call sites. No call site imports the drop-in directly any more; a lint rule says so.
4. Labels through i18n and the app's date formatting; ids for the two buttons.

## Acceptance criteria

- [ ] No file outside `src/components/ui/` imports `@expo/ui/community/datetime-picker` (lint rule).
- [ ] Pure tests for merge and clamp.
- [ ] Android emulator: the forgotten-workout sheet shows without a dialog; date and time can each be picked and
      cancelled; "Je m'entraîne encore" works.
- [ ] iOS simulator: the pickers look and behave as before.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
