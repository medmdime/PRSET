# T-016 · Rest timer 13.5: banner + plate ring, ±15/Passer, quick set, priorities, background notification

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-012, T-005
- **Spec:** `specs/03-seance-logger.md` §3.2 (banner: ring + remaining, −15 s / +15 s / Passer, tap time = quick set), §3.9 (priority global < exercise < one-off; background local notification "Repos terminé — Squat, série 3"; sound + vibration configurable; auto-start on/off; manual start), `specs/13-maquettes-logger.md` §13.5 (three states, ring = bar seen end-on loaded with plates that unload, fin: "claque" + banner dematerialises), `specs/11-design-system.md` §11.1 (signature), §11.8 (timer end = medium haptic), `specs/09-reglages.md` › Séance (default 0:30→5:00 step 15 s, auto-start, sounds)
- **Board:** "3.2 · 3.9 Logger — timer de repos en cours" (banner "◔ 00:48 · Squat · série 2 · −15 s +15 s Passer"; annotation "Comment lire l'anneau": five competition plates, each fifth elapsed removes one plate; states "2:00 · chargée", "1:12", "0:24 · dernier"; "Hors de l'app · Dynamic Island" mock)
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

After each validated set a banner appears under the header: a ring drawn as an olympic bar seen
end-on, loaded with five coloured plates that come off one by one as the rest elapses, the remaining
time in tabular digits, and −15 s / +15 s / Passer. Tapping the time opens a quick picker (0:30 → 5:00)
with "Par défaut pour cet exercice". If the app is in the background the phone notifies at the end.
When the timer ends in the app, the last plate "slams" off, a medium haptic fires and the banner dissolves.

## Context you need

- Trigger: T-014 calls `useTimer.getState().onSetCompleted(workoutExerciseId, setNumber)` through
  `src/store/timer-bridge.ts`; implement the real store here and point the bridge at it.
- Duration resolution (spec 3.9): `restOverrides[workoutExerciseId]` (one-off, in the active-workout store)
  ?? `workoutExercise.restSeconds` (set when starting from a routine) ?? `exercise_prefs.restSeconds`
  (`getExercisePrefs`) ?? `settings.restDefaultS`. Put this in `src/domain/rest-duration.ts` (pure, tested)
  taking the four values.
- Settings: `restDefaultS`, `restAutoStart`, `timerSound`, `timerVibration`, `supersetRestAfterLastOnly`
  (T-019 uses it; here ignore supersets).
- Notifications (T-005): `scheduleTimerEnd({ fireAt, title, body, sound, vibrate })`, `cancel(id)`.
  App state: `AppState` — when the timer is running and the app goes background, the notification is
  already scheduled at start (schedule at start, cancel on skip/end-in-app: simplest and robust).
- Drawing: `@shopify/react-native-skia` 2.6 — `Canvas`, `Circle`, `Path`/`Arc` (`Skia.Path.Make().addArc(rect, start, sweep)`),
  `Group`. Ring 40 pt: bar core = grey disc (`#8F8F8F` → put as `BAR_STEEL` in tokens, content colour), five
  concentric or five 72° arc segments coloured with `PLATES[0..4].hex` (25 red, 20 blue, 15 yellow, 10 green, 5 white);
  each fifth of the elapsed time removes one segment (outer first). Animate each removal with `spring('snappy')`
  scale-out; the last one uses `spring('slam')`.
- Time keeping: store `endsAt` (epoch ms) not a countdown; derive `remainingS` in a 250 ms interval hook
  (`useTimerRemaining`) so backgrounding/time changes stay correct. Persist `{ endsAt, workoutExerciseId, setNumber, notifId }`
  in MMKV `timer.active` so the banner survives an app kill during the workout.
- Banner: h 64 under the header (`TimerSlot` from T-012), background `c.s2`, hairline, appears by
  **materialising** (opacity + scale 0.96→1 + blur if cheap) with `spring('sheet')` and pushes the list down
  (animate the slot height 0→64). Remaining time `num` tabular `t1`; label `caption` `t3` "Squat · série 2";
  buttons ghost h 36: "−15 s", "+15 s", "Passer" (i18n `workout.timer.*`).
- Quick set: tap on the time → `Sheet detached` with a `Stepper` 0:30→5:00 step 15 s (format `formatChrono`)
  applied live to `endsAt` (one-off) + a `Toggle` "Par défaut pour cet exercice" → `setExercisePrefs(exerciseId, { restSeconds })`.
- Manual start: an `IconButton` timer in the exercise block header (T-012 block) starts the timer when
  auto-start is off (spec 3.9). Exercise menu "Timer de repos" (T-012 placeholder) → opens the same quick-set
  sheet in "default for exercise" mode.
- Scope fence: Live Activity / Dynamic Island → T-114 (leave a `TODO(T-114)` where the notification is scheduled).
  Superset rule "timer only after the last set of the group" → T-019.

## Implementation plan

1. `src/domain/rest-duration.ts` + test; `src/domain/timer-ring.ts` (pure: `platesRemaining(elapsedS, totalS)` → 0..5) + test.
2. `src/store/timer.ts` (zustand): `{ active: { endsAt; totalS; workoutExerciseId; exerciseId; setNumber; notifId } | null;
   start(opts); adjust(deltaS); skip(); onSetCompleted(weId, setNumber); onEnded(); hydrate() }`.
   `onSetCompleted`: if `settings.restAutoStart` → resolve duration → `start`. `start`: cancel previous, compute
   `endsAt`, schedule notification (title `notifications.timerDone` with exercise name and set number, sound/vibrate
   from settings), persist. `adjust`: clamp remaining to [5 s, 10 min], reschedule notification. `skip`/`onEnded`:
   cancel notification, clear, persist null. `hydrate()`: restore from MMKV (if `endsAt` is past → clear).
   Point `src/store/timer-bridge.ts` at this store.
3. `src/components/logger/TimerRing.tsx` — Skia canvas 40×40, props `{ remainingS; totalS }`.
4. `src/components/logger/RestTimerBanner.tsx` — reads the store; renders in the `TimerSlot` of the logger;
   materialise/dematerialise animations; buttons; tap on time → `RestQuickSetSheet`.
5. `src/components/logger/RestQuickSetSheet.tsx` — as described; also used by the exercise menu.
6. End handling in-app: `useTimerRemaining` detects `remaining <= 0` → `haptics.medium()` + last plate slam +
   optional sound (`expo-av` is not installed: use `expo-notifications` presentation for sound only in
   background; in foreground play nothing unless `timerSound` — then use the `Vibration` API for the vibration
   only and note that in-app sound needs `expo-audio` in T-110) → after the slam (≈ 450 ms) call `onEnded()`.
7. Header label under the chrono (board shows "Squat · série 2" in the header while resting): pass the label to
   `LoggerHeader` as `subtitle` when the timer is active.
8. i18n: `workout.timer.label` "{{exercise}} · série {{n}}", `workout.timer.quickTitle` "Repos", `workout.timer.defaultForExercise`
   "Par défaut pour cet exercice", `workout.timer.start` "Lancer le timer". EN.

## Acceptance criteria

- [x] Validating a set with auto-start on shows the banner within one frame: ring fully loaded (5 plates), remaining time = resolved duration (global 2:00 by default; exercise pref and one-off override it in that order — tested in `rest-duration.test.ts`).
- [x] The ring loses one plate at each fifth of the elapsed time (tested `platesRemaining`); the last removal uses the slam spring; end = medium haptic on the same frame + banner dematerialises.
- [x] −15 s / +15 s adjust `endsAt` and the scheduled notification; "Passer" cancels both.
- [x] Tap on the time opens the quick set (0:30 → 5:00, 15 s steps); "Par défaut pour cet exercice" persists to `exercise_prefs.restSeconds` and is used next time.
- [x] App in background: the notification fires at the end with "Repos terminé — {{exercise}}, série {{n}}", sound only if `timerSound`, vibration only if `timerVibration`; in foreground no notification banner (T-005 handler).
- [x] Killing the app mid-rest and reopening restores the banner with the correct remaining time (or nothing if elapsed).
- [x] Auto-start off: no banner on ✓; the manual timer button starts it.
- [x] `bun run check` passes; new pure functions tested.

## Out of scope

- Live Activity / Dynamic Island / Android persistent notification with chrono → T-114.
- Superset group timing → T-019. In-app custom sounds → T-110.

## Notes (filled by the implementer)

Implemented `rest-duration` resolver and `timer-ring` plates logic with tests, `store/timer` with endsAt, MMKV persistence, `scheduleTimerEnd`/`cancel`, `timer-bridge` re-export, `TimerRing` Skia 40 with BAR_STEEL and PLATES arcs, `RestTimerBanner` h64 materialise spring sheet + ring + remaining + label + -15/+15/Passer + quick sheet, `RestQuickSetSheet` Stepper 30-300 step15 + Toggle pref, `ExerciseBlock` manual ⏱ when auto-start off, `LoggerHeader` subtitle, logger hydrate + banner, abandon clears timer, i18n `timer.label/quickTitle/start`, `bun run check` green.


