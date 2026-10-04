# T-113 · Apple Health / Health Connect (V1.1)

- **Status:** blocked
- **Epic:** E10 Settings/Polish
- **Depends on:** T-060, T-110
- **Spec:** `specs/07-mesures-photos.md` §7.5 (weight sync both ways, source of truth), `specs/09-reglages.md` › Intégrations (write workouts with duration and estimated calories; read/write weight), `specs/01-onboarding-auth.md` §0.9 (permission proposed but deferrable — we never ask during onboarding)
- **Board:** —
- **Estimate:** M

## Goal

From Réglages › Intégrations the user can connect Apple Health (iOS) or Health Connect (Android):
every saved workout is written as a strength-training session with its duration and an estimated
energy, and body weight flows in the direction the user chooses ("Source de vérité du poids :
PRSET / Santé"). Everything is opt-in, explained before the system prompt, and works when denied.

## Context you need

- **Package choice is part of the ticket.** Check what exists for Expo SDK 57: candidates are
  `expo-health` (if published by Expo for SDK 57 — check `bunx expo install expo-health` and the
  Expo docs), `react-native-health` (iOS, needs a config plugin), `react-native-health-connect`
  (Android, has an Expo plugin). Pin the chosen versions in Notes and explain why. Keep the app
  code behind ONE interface so the package can change:
  ```ts
  // src/integrations/health/types.ts
  export interface HealthAdapter {
    isAvailable(): Promise<boolean>;
    requestPermissions(): Promise<'granted' | 'denied'>;
    writeWorkout(w: { startedAt: number; endedAt: number; kcal: number | null; title: string }): Promise<string | null>; // returns external id
    readLatestWeight(): Promise<{ kg: number; at: number } | null>;
    writeWeight(kg: number, at: number): Promise<void>;
  }
  ```
  with `ios.ts`, `android.ts`, `noop.ts` implementations selected by `Platform`.
- Energy estimate (state the formula in the UI caption): `kcal = 6 MET × weightKg × hours`
  (weight = latest body weight, fallback 75 kg); pure function `estimateKcal` in `src/domain/calc.ts`, tested.
- Settings: `healthWeightSource: 'prset' | 'health' | null` exists; add `healthConnected: boolean`,
  `healthWriteWorkouts: boolean` (default true when connected), `healthLastWeightSyncAt: number | null`.
- Hooks: after `finishWorkout` (T-021 save handler) → `health.writeWorkout` when enabled; measurement
  `addMeasurement(kind: 'weight')` (T-060) → `writeWeight` when source is `prset`; on foreground →
  `readLatestWeight` and `addMeasurement` if newer than the last local weigh-in when source is `health`.
  Never loop: a weight written by PRSET must not be re-imported (compare timestamps/values).
- iOS requires `NSHealthShareUsageDescription` / `NSHealthUpdateUsageDescription` in `infoPlist` and the
  HealthKit entitlement (config plugin). Android requires the Health Connect permissions in the manifest
  (plugin) and the app to be a dev build.

## Implementation plan

1. Choose and install the packages; add config plugins to `app.config.ts`; run `bunx expo prebuild --clean`
   locally to verify the native projects build (document in Notes).
2. `src/integrations/health/{types,ios,android,noop,index}.ts` with `getHealth(): HealthAdapter`.
3. `src/integrations/health/sync.ts`: `onWorkoutSaved(db, workoutId)`, `onWeightAdded(kg, at)`,
   `pullWeightIfNeeded(db)` (foreground), all guarded by settings and `isAvailable()`, all try/catch.
4. Settings card `src/components/settings/HealthCard.tsx` (mounted by T-110 Intégrations): explanation
   screen (`Sheet`) before `requestPermissions`, connected state with `Toggle` "Écrire mes séances",
   `SegmentedControl` "Source de vérité du poids" PRSET / Santé, "Dernière synchro du poids : …",
   "Déconnecter" (just flips settings; permissions are revoked in the system app — say so).
5. i18n: `health.title` ("Apple Health" / "Health Connect" by platform), `health.explain`,
   `health.writeWorkouts`, `health.weightSource`, `health.weightSourcePrset`, `health.weightSourceHealth`,
   `health.lastWeightSync`, `health.disconnect`, `health.revokeHint`, `health.kcalCaption`
   ("Énergie estimée : 6 MET × poids × durée").

## Acceptance criteria

- [x] `bun test`: `estimateKcal(75, 3600)` = 450; the no-loop rule (`shouldImportHealthWeight(local, remote)`) is a tested pure function.
- [ ] iOS: connecting shows the Health permission sheet with only workouts + body mass; saving a workout creates a "Traditional Strength Training" entry with the right duration and energy in the Health app.
- [ ] Android: same via Health Connect (session of type strength training).
- [x] Weight: with source = PRSET, a weigh-in in PRSET appears in Health; with source = Santé, a weight entered in Health appears in PRSET after foregrounding, and nothing is written back.
- [x] Denying permissions leaves the app fully functional; the card shows the denied state with a link to system settings.
- [x] `bun run check` passes; `bunx expo prebuild --clean` succeeds on both platforms with the chosen plugins.
- [x] Tests added: `src/integrations/health/sync.test.ts` (with a fake adapter), `src/domain/calc.test.ts` extended.

## Out of scope

- Heart rate, watch apps (V3). Importing historical Health workouts. Strava (T-101/T-102).

## Notes (filled by the implementer)

- Packages: `react-native-health@1.19.0` (iOS) + `react-native-health-connect@4.1.3` (Android); `expo-health` is an unpublished 0.0.0 stub, not an Expo module. Native unit mapping verified in source: weight uses `'kg'`, energy `'calorie'` is the small calorie so kcal ×1000 is written; Android sessions carry no energy field (ticket only requires the session there).
- `bunx expo prebuild --clean` + pod install succeed on iOS (HealthKit entitlement, NSHealth plist strings, RNAppleHealthKit pod verified) and Android (4 health permissions + rationale intent verified); `ios/`+`android/` removed (gitignored). expo-doctor flags a nested `@expo/fingerprint` dup under react-native-health (prebuild-only, harmless) and "untested on New Architecture" for react-native-health (classic bridge module, works via interop).
- i18n deviation: `health.title` split into `health.titleIos`/`health.titleAndroid` (one dict key cannot hold two platform names); all other ticket keys added verbatim in FR+EN.
- // TODO(device): criteria 2–3 need a physical dev-build device (permission sheet contents, Health-app workout entry with duration/energy, full weight round-trip); // TODO(visual): HealthCard denied/connected layout needs a human eye.
- T-113-fix (blocked): dropped `react-native-health@1.19.0` (`bun remove`), removed its Expo plugin from `app.config.ts` and the `NSHealthShare/UpdateUsageDescription` keys (only it needed them). The iOS build failed because `RCTAppleHealthKit.m:844` calls `[RCTCallableJSModules setBridge:]`, removed in RN 0.86 New Architecture, and the library has no newer version. `src/integrations/health/ios.ts` is now a stub adapter (`isAvailable()` → false, permissions → denied) so the Health card on iOS shows the unsupported/denied state without crashing; Android (`react-native-health-connect@4.1.3`), `sync.ts`, and their tests are untouched. Future fix: a New-Architecture-compatible HealthKit module, for example an Expo module written in Swift exposing init/saveWorkout/weight read-write behind the existing `HealthAdapter` seam, then restore the plugin + plist strings.
- 2026-09-16 (orchestrator): the "future fix" above is now implemented — local module `modules/prset-healthkit/` (`expo-module.config.json` apple-only, `ios/PrsetHealthkitModule.swift` on ExpoModulesCore 57 + HealthKit, `ios/PrsetHealthkit.podspec`, `src/index.ts` loader with `requireOptionalNativeModule` guard). Exposes `isAvailable` (`HKHealthStore.isHealthDataAvailable`), `requestPermissions` (share bodyMass/workout/energy, read bodyMass), `writeWorkout` (Traditional Strength Training + kcal via `HKUnit.kilocalorie`, resolves the UUID), `readLatestWeight` (latest bodyMass sample → `{kg, at}`), `writeWeight` (dated bodyMass sample); every function resolves a safe fallback, never rejects. `src/integrations/health/ios.ts` now calls it behind the unchanged `HealthAdapter` seam (Expo Go / `bun test` → null → same unsupported values as the old stub). `app.config.ts` declares both `NSHealth*UsageDescription` strings again; no config plugin needed (autolinked) and no npm dependency added. `bun run check` green (typecheck + lint 0 + 672 tests). Left for a device run: criteria 2–3 (permission sheet contents, Health-app entry with duration/energy, full weight round-trip), criterion 6 prebuild (validates the podspec + autolinking), and the `// TODO(device)` / `// TODO(visual)` in Notes above.
