# T-005 · Notifications lib: explanation-before-prompt, local scheduling helpers

- **Status:** done
- **Epic:** E0 Base
- **Depends on:** —
- **Spec:** `specs/01-onboarding-auth.md` §0.9 (explanation screen BEFORE each system popup; refusal is fine, re-askable from Réglages), `specs/03-seance-logger.md` §3.9 (timer end: "Repos terminé — Squat, série 3", sound + vibration configurable), `specs/07-mesures-photos.md` §7.5 (weigh-in reminder), `specs/09-reglages.md` › Notifications, `specs/02-accueil-feed.md` §2.5 (streak reminder generated locally)
- **Board:** —
- **Screen spec:** `docs/screens/09-support-import-backup.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** S

## Goal

One small module gives every feature a safe way to ask for notification permission (with an
explanation first), schedule local notifications (rest-timer end, workout reminders, weigh-in
reminders, streak nudge) and cancel them. No push, no server: everything is local.

## Context you need

- `expo-notifications` 57: `requestPermissionsAsync`, `getPermissionsAsync`, `scheduleNotificationAsync`,
  `cancelScheduledNotificationAsync`, `cancelAllScheduledNotificationsAsync`, `setNotificationHandler`,
  `setNotificationChannelAsync` (Android), trigger types in `SchedulableTriggerInputTypes`
  (`TIME_INTERVAL`, `DATE`, `WEEKLY`, `DAILY`) — see `node_modules/expo-notifications/build/index.d.ts`.
  The plugin is already in `app.json` (`expo-notifications` with colour).
- Settings: `useSettings` fields `timerSound`, `timerVibration`, `notifWorkoutReminders`, `notifWeighIn`,
  `notifStreak` (`src/store/settings.ts`).
- Scope fence: no screens except the reusable explanation sheet component; the timer (T-016) and
  reminders (T-062) call this module.

## Implementation plan

1. `src/lib/notifications.ts`:
   ```ts
   export type NotifKind = 'timer' | 'workoutReminder' | 'weighIn' | 'streak';
   export async function getPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'>;
   export async function requestPermission(): Promise<boolean>;             // system prompt only
   export async function ensureAndroidChannels(): Promise<void>;            // 'timer' (high, vibration), 'reminders' (default)
   export async function scheduleTimerEnd(opts: { fireAt: number; title: string; body: string; sound: boolean; vibrate: boolean }): Promise<string>;
   export async function cancel(id: string | null | undefined): Promise<void>;
   export async function scheduleWeekly(kind: 'workoutReminder' | 'weighIn', days: number[] /* 1=Mon…7=Sun */, hour: number, minute: number, text: { title: string; body: string }): Promise<string[]>;
   export async function cancelKind(kind: NotifKind): Promise<void>;        // uses stored ids in MMKV key `notif.ids.<kind>`
   export async function scheduleStreakNudge(fireAt: number, text: { title: string; body: string }): Promise<void>; // replaces any existing
   export function configureHandler(): void;                                 // setNotificationHandler: show alert+sound in foreground only for 'timer'
   ```
   Store scheduled ids per kind in MMKV (`kvGetJSON/kvSetJSON`) so `cancelKind` works after a restart.
   Timer notification: `data: { kind: 'timer' }`, Android channel `timer`, `sound: sound ? 'default' : null`.
2. Foreground behaviour: `configureHandler()` (call once in `src/app/_layout.tsx`) returns
   `shouldShowBanner: kind !== 'timer'` — the in-app timer banner already shows the end (T-016), so the
   foreground timer notification is silent; background/killed shows it.
3. `src/components/permissions/PermissionExplainer.tsx` — a `Sheet` (T-002 if merged; else a simple
   modal `View`) with `{ kind: 'notifications' | 'health' | 'photos'; onDone(granted: boolean) }`, copy from
   spec 01 §0.9 (FR: "Pour tes rappels d'entraînement et la fin du timer de repos"), buttons "Activer" →
   `requestPermission()`, "Plus tard". Export `askNotificationsWithExplainer()` = imperative helper via a
   tiny zustand store `src/store/permissions.ts` (`pending: kind | null`, resolver) + `<PermissionHost/>`
   rendered in `_layout.tsx`.
4. i18n: `permissions.notifications.title` "Rappels et fin de timer", `.body` (spec text), `.allow` "Activer",
   `.later` reuse `common.later`; `notifications.timerDone` "Repos terminé — {{exercise}}, série {{set}}",
   `notifications.workoutReminder` "C'est jour de {{routine}} 💪", `notifications.weighIn` "C'est l'heure de la pesée 📏",
   `notifications.streak` "Plus qu'une séance pour garder ton streak 🔥". EN equivalents.
5. Tests: none possible in bun for expo modules; add `src/lib/notifications.test.ts` only for the pure
   `nextWeeklyFireDates(days, hour, minute, now)` helper you write for `scheduleWeekly` (returns the next
   occurrence per weekday, local time).

## Acceptance criteria

- [x] `askNotificationsWithExplainer()` shows the explanation first; the OS prompt appears only after "Activer".
- [x] A denied permission never throws; callers get `false` and the setting stays off; re-asking is possible
       from Réglages later (T-110) via the same helper.
- [x] `scheduleTimerEnd` returns an id; `cancel(id)` prevents it; on Android the `timer` channel exists with vibration.
- [x] `scheduleWeekly` schedules one weekly trigger per selected day and `cancelKind` removes all of them after a restart (ids persisted).
- [x] Foreground: a timer notification does not show a banner (handled by the in-app banner); a reminder does.
- [x] `nextWeeklyFireDates` tested (Monday-start weeks, hour/minute, today already passed → next week).
- [x] `bun run check` passes.

## Out of scope

- Rest timer UI and when to schedule → T-016. Reminder settings UI → T-062 / T-110.
- Live Activity / Dynamic Island → T-114.

## Notes (filled by the implementer)

Implemented local notifications module with permission explainer (Sheet), store for pending, schedule helpers for timer/weekly/streak with MMKV-persisted ids, Android channels, foreground handler silencing timer banners. Moved pure `nextWeeklyFireDates` to separate file for bun-testable logic (5 tests). Added i18n keys for notifications and permissions.allow. Integrated `configureHandler` and `PermissionHost` in `_layout`. `bun run check` green.
