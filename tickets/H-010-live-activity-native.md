# H-010 · iOS Live Activity for the rest timer (ActivityKit widget through a local Expo module)

- **Status:** done
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** G-057
- **Spec:** `specs/14-architecture.md` §14.7, `tickets/T-114*.md` (analysis and the TS mirror layer), `.agents/skills/expo-module/SKILL.md` + `references/{native-module,config-plugin,module-config}.md`, `docs/STACK.md`
- **Estimate:** L

## Goal

The user will test the rest timer Live Activity on a real iPhone. Build the native side now: a local Expo module that starts, updates and ends an ActivityKit activity, and a WidgetKit extension that renders the rest ring, the countdown (SwiftUI `Text(timerInterval:)`) and the +15 s / Passer intents; wire it to the existing TS mirror layer. This Mac cannot compile iOS today (CodeSign detritus error in ExpoModulesJSI), so the implementer must write it carefully against the documented APIs and leave precise device-test notes. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` before using it.

## Context you need

new `modules/prset-live-activity/` (Expo module: `expo-module.config.json`, `ios/PrsetLiveActivityModule.swift` with `startActivity(attributes)`, `updateActivity(state)`, `endActivity()`, availability guards for iOS 16.2+, `src/index.ts` typed API), new widget extension target added by a config plugin (`plugins/withLiveActivity.ts`: adds the `PRSETWidget` target with `WidgetKit`/`ActivityKit`, the `NSSupportsLiveActivities` Info.plist key, the shared `ActivityAttributes` Swift file, the App Intents for +15 s / Passer writing to an App Group `UserDefaults` that the app polls), `app.config.ts` (plugin), the existing mirror layer from T-114 (`src/lib/live-activity*.ts` or `TimerSurface`) calling the module when available, `docs/STACK.md` (new local module; add `@bacons/apple-targets` ONLY if hand-writing the target in the config plugin proves impossible — justify in Notes).

## Implementation plan

1. Expo module (Swift, Modules API): `Module` with `AsyncFunction`s `start(exerciseName: String, endsAt: Double, totalSeconds: Int)`, `update(endsAt:, totalSeconds:)`, `end()`, `isSupported()`; `ActivityAttributes` with `ContentState { endsAt: Date; totalSeconds: Int; exerciseName: String }`; guard `#available(iOS 16.2, *)` and `ActivityAuthorizationInfo().areActivitiesEnabled`.
2. Widget extension (SwiftUI): lock-screen banner and Dynamic Island (compact: ring + `Text(timerInterval:)`; expanded: exercise name, countdown, two buttons +15 s and Passer via `AppIntent`s that write `{action, at}` to the App Group defaults); the app polls / observes that key and applies the action through `src/store/timer.ts`.
3. Config plugin: adds the target, entitlements (App Group `group.app.prset.mobile` on both app and widget), Info.plist keys, Swift files copied from the module folder at prebuild; idempotent; documented in `docs/STACK.md`.
4. TS wiring: when `isSupported()` the rest timer starts/updates/ends the activity (debounced), otherwise the TS mirror layer stays; unit-test the decision logic.
5. Notes must list exactly what a human must do on the device: enable Live Activities in Settings, start a rest, check the island, tap +15 s, background the app; plus `bunx expo prebuild --clean` and the EAS profile to use.

## Acceptance criteria

- [x] `ls modules/prset-live-activity/expo-module.config.json modules/prset-live-activity/ios/*.swift plugins/withLiveActivity.ts`; `grep -n "withLiveActivity" app.config.ts` ≥ 1; `grep -n "prset-live-activity\|Live Activity" docs/STACK.md` ≥ 1.
- [x] `grep -rn "isSupported\|startActivity\|start(" src/lib/live-activity*.ts src/store/timer.ts 2>/dev/null` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Shipped: local Expo module `modules/prset-live-activity` (Swift `start`/`update`/`end`/`isSupported`/`takeWidgetAction`, shared `PrsetRestAttributes`, widget bundle + island/lock-screen view + +15 s/Passer intents via App Group `group.app.prset.mobile`); `plugins/withLiveActivity.ts` (plist, entitlements, hand-written `PRSETWidget` appex target — no `@bacons/apple-targets`, a new dep for one target unjustified when Expo's `xcode` object covers it); TS wiring (`native.ts` gate + 1.5 s trailing debounce, managed iOS surface with start-replay, `use-widget-actions.ts` polling into `timer.ts`, `src/lib/live-activity.ts` facade); 15 new tests green.
- Left: mount `useWidgetActions()` next to `useLiveActivity()` in `src/app/_layout.tsx` (shared file, out of scope in parallel mode).
- Device test (human, physical iPhone, iOS 17+): 1. `bunx expo prebuild --clean`, then `eas build --profile preview` (internal). 2. Apple Developer portal: enable the App Group `group.app.prset.mobile` on `app.prset.mobile` + `app.prset.mobile.widget`. 3. iPhone Settings › Face ID & Passcode / Live Activities ON. 4. Start a rest, lock the phone → island + banner count down natively; tap +15 s (in-app and island gain 15 s); background the app; Passer ends both; timer end dismisses the island immediately.
- // TODO(visual): compare the island (ring + remaining + +15) and lock-screen expanded layout against the board "Hors de l'app · Dynamic Island" mock; Swift was written against documented APIs only — this Mac cannot compile iOS (ExpoModulesJSI CodeSign detritus).
