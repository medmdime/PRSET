# H-010 · iOS Live Activity for the rest timer (ActivityKit widget through a local Expo module)

- **Status:** doing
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

- [ ] `ls modules/prset-live-activity/expo-module.config.json modules/prset-live-activity/ios/*.swift plugins/withLiveActivity.ts`; `grep -n "withLiveActivity" app.config.ts` ≥ 1; `grep -n "prset-live-activity\|Live Activity" docs/STACK.md` ≥ 1.
- [ ] `grep -rn "isSupported\|startActivity\|start(" src/lib/live-activity*.ts src/store/timer.ts 2>/dev/null` ≥ 1.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
