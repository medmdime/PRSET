# G-046 · Weigh-in reminder sheet, notifications page explainer, previews, time picker

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/07-body.md` lines 240-260, `docs/screens/08-settings.md` lines 262-290, `docs/screens/09-support-import-backup.md` lines 275-285
- **Estimate:** S

## Goal

Build the weigh-in reminder as a reusable sheet and fix the notifications page. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/settings/ReminderRow.tsx`, new `src/components/body/WeighInReminderSheet.tsx`, `src/app/settings/notifications.tsx`, `src/store/permissions.ts` (`askNotificationsWithExplainer`), `src/lib/reminders.ts`, i18n `body.reminder.*`, `permissions.weighInPreview`, `permissions.timerPreview`, `permissions.streakPreview`, `weekdays.long.*`.

## Implementation plan

1. Extract the weigh-in reminder UI into `WeighInReminderSheet` (toolbar `common.cancel` / `body.reminder.title` / `common.save`, `body.reminder.enable` toggle, `body.reminder.time`, day chips with `accessibilityLabel` `weekdays.long.*`, `DateTimePicker minuteInterval={5}`, preview `permissions.weighInPreview`); `ReminderRow` opens it (and G-041 opens it from the body hub).
2. `notifications.tsx`: the master toggle goes through `askNotificationsWithExplainer()`; remove the duplicate "Ouvrir les réglages système" button (the denied row already has it); show `permissions.timerPreview` / `permissions.streakPreview` captions under the rest-timer and streak toggles.

## Acceptance criteria

- [x] `ls src/components/body/WeighInReminderSheet.tsx` exists; `grep -n "minuteInterval={5}\|weekdays.long" src/components/body/WeighInReminderSheet.tsx` ≥ 2.
- [x] `grep -n "askNotificationsWithExplainer\|timerPreview\|streakPreview" src/app/settings/notifications.tsx` ≥ 3.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- New `WeighInReminderSheet` (B8 anatomy: cancel/title/save toolbar, enable toggle, short-label day chips with long-name a11y labels, 5-min-step picker, weighInPreview caption); `ReminderRow` kind=weighin is now a row opening it, workout stays inline. G-041 can mount the sheet from the body hub via its `open()` handle.
- `notifications.tsx`: master toggle goes through `askNotificationsWithExplainer()` (PermissionHost shows the explainer, then the OS prompt); removed the duplicate system-settings button; streak/timer rows now show their `permissions.*Preview` captions (timer preview rendered with example values since the key has placeholders).
- No new pure logic (UI-only; `reminders.ts` untouched, covered by `reminders.test.ts`). `bun run check` green (tsc + eslint 0 warnings + 551 tests pass).
- // TODO(visual): human should open the sheet on iOS/Android to check day-chip layout, spinner picker with 5-min steps, and caption spacing.
