# T-114 · Live Activity / Dynamic Island timer + Android persistent notification (V1.1)

- **Status:** blocked
- **Epic:** E10 Settings/Polish
- **Depends on:** T-016
- **Spec:** `specs/03-seance-logger.md` §3.9 (Live Activity / Dynamic Island: temps restant + prochaine série; Android: notification persistante avec chrono), `specs/13-maquettes-logger.md` §13.5 B (lock screen / Dynamic Island: remaining time + buttons +15 / Passer; end: medium haptic + optional sound), `specs/12-roadmap-v2.md` V2 (Live Activities), `specs/14-architecture.md` §14.7 point 2 (native Swift module, ~1 week, postponable — the simple local notification of T-016 is the V1 behaviour)
- **Board:** section "3.2 · 3.9 · Logger — timer de repos en cours" → "Hors de l'app · Dynamic Island" mock (ring + `1:12` + `+15`)
- **Estimate:** L

## Goal

While a rest timer runs and the phone is locked or PRSET is in the background, iOS shows a Live
Activity (lock screen + Dynamic Island compact/expanded) with the remaining time counting down
natively, the exercise and the next set, and +15 s / Passer actions; Android shows a persistent
notification with a native chronometer and the same two actions. Ending the timer dismisses it.

## Context you need

- T-016 owns the timer state (`src/store/rest-timer.ts` or similar — read it): `endsAt`, `exerciseName`,
  `nextSetLabel`, `extend(15)`, `skip()`. This ticket only mirrors that state to the OS and routes the
  two actions back.
- **Evaluate before coding** (write the comparison in Notes, pick one):
  1. `expo-live-activity` (community package with a config plugin that adds a widget extension) — check
     SDK 57 compatibility and whether it supports a `Text(timerInterval:)` countdown (required: a JS
     timer cannot update a Live Activity every second).
  2. A custom Expo config plugin + a small Swift `ActivityKit` widget extension in `targets/`
     (Expo "apple targets" via `@bacons/apple-targets`) with a native module exposing
     `start(attributes)`, `update(state)`, `end()`; interactive buttons via App Intents (iOS 17+).
  3. Android: `expo-notifications` alone cannot show a chronometer; use a foreground service /
     `NotificationCompat` with `setUsesChronometer(true)` and `setChronometerCountDown(true)`, via
     `notifee` (`@notifee/react-native`, Expo plugin available) — actions `+15 s` / `Passer` handled by
     a headless task.
- Data shown: remaining time (native countdown to `endsAt`), exercise name, "Série 3 · 80 × 8" next-set
  label, the plate ring is **not** reproduced natively (too costly) — a simple ring or bar is fine.
- Everything must degrade gracefully: on iOS < 16.2, on Android < 8, or if the package fails, T-016's
  local notification remains.

## Implementation plan

1. `src/integrations/live-activity/types.ts`: `interface TimerSurface { start(s: TimerState): Promise<void>; update(s: TimerState): Promise<void>; end(): Promise<void>; onAction(cb: (a: 'extend' | 'skip') => void): () => void }`
   with `ios.ts`, `android.ts`, `noop.ts`.
2. Native iOS (option 2 unless option 1 is verified working): `targets/PRSETTimerWidget/` Swift files
   (`Attributes` with `exerciseName`, `nextSet`; `ContentState` with `endsAt: Date`), lock-screen view
   with `Text(timerInterval: now...endsAt, countsDown: true)` in the tabular `monospacedDigit` font,
   Dynamic Island compact = remaining time, expanded = name + next set + two `Button(intent:)`;
   `AppIntent`s write to a shared `UserDefaults` suite (`group.app.prset.mobile`) that the JS side polls
   on foreground or via a native event.
3. Android: `notifee` foreground service notification with `chronometerDirection: 'down'`, `timestamp: endsAt`,
   two `pressAction`s; background event handler in `index.ts`/`src/lib/notifee-background.ts` calling the
   timer store.
4. Wire in T-016: on timer start → `surface.start`, on ±15 → `update`, on skip/end → `end`; on the OS
   actions → store `extend`/`skip`. Remove T-016's plain "Repos terminé" notification when the surface is
   active (keep it as fallback).
5. `app.config.ts`: plugins for the chosen packages; iOS `NSSupportsLiveActivities: true`; entitlements
   for the app group.
6. i18n: `timer.nextSet` ("Série {{n}} · {{value}}"), `timer.extend` ("+15 s"), `timer.skip` ("Passer").

## Acceptance criteria

- [ ] iOS 17+ device: start a timer, lock the phone → the Live Activity shows the countdown ticking natively; the Dynamic Island shows the remaining time; "+15 s" adds 15 s in-app and on the island; "Passer" ends both; timer end dismisses the activity within 1 s and plays the medium haptic/sound per settings.
- [ ] Android 13+ device: persistent notification with a live chronometer and both actions working with the app in background.
- [ ] Killing the app ends the surface (no orphan activity).
- [x] On unsupported OS versions the T-016 notification path still works.
- [ ] `bunx expo prebuild --clean` and a device build succeed; `bun run check` passes.
- [x] Tests added: `src/integrations/live-activity/bridge.test.ts` (state mapping to `TimerState`, action routing with a fake surface).

## Out of scope

- Workout chrono in the island when no timer runs (V2). Watch apps (V3). Widgets (V2, spec 12).

## Notes (filled by the implementer)

- Option comparison: (1) `expo-live-activity` is unverified on SDK 57 (no proof of
  `Text(timerInterval:)` countdown support or config-plugin behaviour); (2) a hand-written
  Swift widget via `@bacons/apple-targets` + App Intents + app-group suite is ~1 week of
  native work that spec 14.7 itself marks postponable; (3) Android needs notifee
  (foreground service + chronometer), a new native dep the guardrails forbid adding
  unverified. Picked: none as native V1 — pure-TS mirror layer (`TimerSurface` +
  bridge + hook, `NSSupportsLiveActivities: true` declared) that degrades to the T-016
  notification everywhere, with injection points (`ios.ts`/`android.ts`) for the widget later.
- Shipped: start→`surface.start`, ±15 s→`update`, skip/end→`end`, OS actions→`adjust(+15)`/`skip`,
  `end()` on unmount, `workout.timer.nextSet`/`extend` (FR+EN), 10 bridge tests green.
- Blocked: no native widget bundled, so the iOS/Android/kill-app/prebuild device criteria need
  a human with an EAS device build; `bun run check` itself is fully green (lint 0, 471 pass).
- // TODO(visual): on a real device, verify the Dynamic Island values (ring + `1:12` + `+15`)
  against the board "Hors de l'app · Dynamic Island" and the lock-screen expanded layout once
  the widget extension lands.
- 2026-09-16 (orchestrator): Android surface implemented without notifee — local module `modules/prset-timer-notif/` (`expo-module.config.json` android-only, `android/build.gradle` + manifest, `PrsetTimerNotifModule.kt` on `NotificationCompat` with `setUsesChronometer(true)` + `setChronometerCountDown(true)` to `endsAt`, ongoing + only-alert-once, content intent opening the app, +15 s / Passer actions through `TimerActionReceiver` into private prefs with the same atomic take-and-clear shape as the iOS widget, `takeWidgetAction` returning `{action, at}`). Same 5-function contract as the iOS module, so the shared `native.ts` debounced surface drives it; `android.ts` is now a managed surface (async load + start buffering + 2 s action polling into the existing `onAction` subscription in `use-live-activity.ts`), `select.ts` routes Android 8+ to it, Expo Go / old Android stay on the T-016 notification. `docs/STACK.md` updated; no npm dependency added. `bun run check` green (typecheck + lint 0 + 672 tests). Left for device runs: criteria 1–3 (iOS island/lock-screen countdown + actions, Android chronometer + actions with the app in background, kill-app cleanup), criterion 4 prebuild (validates both podspec/autolinking and the Kotlin module compile).
