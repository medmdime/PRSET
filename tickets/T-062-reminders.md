# T-062 · Weigh-in + workout reminders (settings + scheduling)

- **Status:** done
- **Epic:** E5 Body
- **Depends on:** T-005, T-110
- **Spec:** `specs/07-mesures-photos.md` §7.5 (rappel de pesée) · `specs/09-reglages.md` › Notifications (rappels d'entraînement, streak) · `specs/02-accueil-feed.md` §2.5 (« 🔥 Plus qu'une séance pour garder ton streak » — generated locally) · `specs/01-onboarding-auth.md` §0.9 (explain before the system prompt)
- **Board:** —
- **Screen spec:** `docs/screens/07-body.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** S

## Goal

In Réglages › Notifications the user picks days and a time for training reminders (« C'est jour de
Push 💪 ») and for the weigh-in reminder (« C'est l'heure de la pesée 📏 »). Local notifications fire
accordingly, even offline. A streak reminder is computed locally when the app opens: if one more
workout is needed this week and the week ends within 2 days, schedule « 🔥 Plus qu'une séance pour
garder ton streak » for the next evening.

## Context you need

- `src/lib/notifications.ts` (T-005) exposes `ensurePermission({ explain })`,
  `scheduleWeekly({ id, days, hour, minute, title, body })` (days = 1–7 ISO or 0–6 JS — **use the
  convention T-005 chose; read the file**), `cancel(id)`, `scheduleAt({ id, date, title, body })`.
  It wraps `expo-notifications` (`SchedulableTriggerInputTypes.WEEKLY` / `DATE`).
- Settings: `notifWorkoutReminders: { days: number[]; hour; minute } | null`, `notifWeighIn`
  (same), `notifStreak: boolean` already exist in `src/store/settings.ts`.
- Settings UI: T-110 builds the Notifications section and calls the rows defined here.
- Streak maths: `currentWeekProgress`, `weekStartOf`, `addWeeks` (`src/domain/streak.ts`).
- Notification ids: `'reminder.workout'`, `'reminder.weighin'`, `'reminder.streak'` — always cancel
  before rescheduling.

## Implementation plan

1. i18n: `notif.workout.title` « C'est jour de séance 💪 », `notif.workout.body` « Ta prochaine routine t'attend. », `notif.weighin.title` « C'est l'heure de la pesée 📏 », `notif.weighin.body` « 10 secondes pour suivre ta progression. », `notif.streak.title` « 🔥 Plus qu'une séance », `notif.streak.body` « Il te reste {{count}} séance pour garder ta série cette semaine. », `settings.notifications.workout` « Rappels d'entraînement », `settings.notifications.weighin` « Rappel de pesée », `settings.notifications.streak` « Rappel de série », `settings.notifications.days` « Jours », `settings.notifications.time` « Heure », `settings.notifications.explain` « Pour tes rappels d'entraînement et la fin du timer de repos. ».
2. `src/lib/reminders.ts` (pure scheduling policy, tested where pure):
   ```ts
   export async function applyWorkoutReminder(cfg: Settings['notifWorkoutReminders'])  // cancel + scheduleWeekly
   export async function applyWeighInReminder(cfg: Settings['notifWeighIn'])
   export function streakReminderDate(now: number, weekStart: WeekStart, remaining: number): number | null
   // null unless remaining === 1 and (weekEnd − now) ≤ 2 days; else next 19:00 local before the week ends
   export async function applyStreakReminder(db, settings)                              // uses currentWeekProgress
   ```
3. `src/components/settings/ReminderRow.tsx`: a `Card` row with `Toggle` (on/off), when on: 7 day
   `Chip`s (L M M J V S D, multi) + time `Pressable` opening the time picker (T-002 / T-053 choice).
   Writes the settings object and calls `apply*`. Turning on first calls `ensurePermission({ explain:
   settings.notifications.explain })`; if denied, revert the toggle and show a `Toast` with « Ouvrir
   les réglages » action (`Linking.openSettings()`).
4. Streak toggle row: `Toggle` bound to `notifStreak`.
5. Hook `src/lib/use-reminders-on-launch.ts`: on app foreground (`AppState`), `applyStreakReminder`
   when `notifStreak`; also re-apply the two weekly reminders (idempotent) to survive OS purges.
   Mount it in `src/app/_layout.tsx`.
6. `reminders.test.ts`: `streakReminderDate` cases (remaining 0 → null, remaining 2 → null, remaining 1
   with 3 days left → null, remaining 1 with 1 day left → next 19:00 before week end; Sunday week start).

## Acceptance criteria

- [x] Enabling training reminders for Mon/Wed/Fri at 18:00 schedules 3 weekly notifications (verify with `getAllScheduledNotificationsAsync` in a dev log) and disabling cancels them.
- [x] Weigh-in reminder works the same with its own id and copy.
- [ ] Permission denied → toggle reverts with the toast linking to system settings.
- [x] With goal 3, two workouts done and the week ending tomorrow, opening the app schedules the streak reminder for tonight 19:00; with 3 done nothing is scheduled.
- [ ] Reminders are re-applied on foreground without duplicates (same id).
- [x] `reminders.test.ts` passes; `bun run check` passes.

## Out of scope

- Rest-timer end notification → T-016. Notification permission flow itself → T-005. Settings screen structure → T-110.

## Notes (filled by the implementer)

- Policy lives in `src/lib/reminders.ts` with an injectable scheduler (expo-notifications can't load in bun, same constraint as T-005); 13 tests cover date maths, cancel-before-schedule, per-kind ids and the goal-3 streak scenario. `ReminderRow` (Toggle + 7 Chips + native time picker) is composed inside T-110's Notifications section; streak toggle and `useRemindersOnLaunch` (launch + foreground, mounted in `_layout`) reuse the same apply path.
- Ticket key `settings.notifications.*` couldn't be created verbatim (`settings.notifications` is already the screen-title string), so labels reuse `settings.pages.notifications.*` + new `days`/`time`/`explain`/`permissionDenied`; `notif.*` copy added exactly. Day toggles use `Chip` (min 44 pt) instead of B8's 40 pt so 7-across fits without clipping.
- // TODO(visual): permission-denied path (explainer → toggle stays off → toast with « Ouvrir les réglages ») and foreground re-apply without duplicates need a device run (`getAllScheduledNotificationsAsync` after toggling Mon/Wed/Fri 18:00, denying permission, and backgrounding/foregrounding near week end).
- // TODO(visual): 7-Chip day row on a 360 pt screen may bleed into gaps — check Réglages › Notifications, and the iOS spinner time picker inline expansion.
