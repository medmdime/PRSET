# T-113 · Apple Health / Health Connect (V1.1)

- **Status:** doing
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

- [ ] `bun test`: `estimateKcal(75, 3600)` = 450; the no-loop rule (`shouldImportHealthWeight(local, remote)`) is a tested pure function.
- [ ] iOS: connecting shows the Health permission sheet with only workouts + body mass; saving a workout creates a "Traditional Strength Training" entry with the right duration and energy in the Health app.
- [ ] Android: same via Health Connect (session of type strength training).
- [ ] Weight: with source = PRSET, a weigh-in in PRSET appears in Health; with source = Santé, a weight entered in Health appears in PRSET after foregrounding, and nothing is written back.
- [ ] Denying permissions leaves the app fully functional; the card shows the denied state with a link to system settings.
- [ ] `bun run check` passes; `bunx expo prebuild --clean` succeeds on both platforms with the chosen plugins.
- [ ] Tests added: `src/integrations/health/sync.test.ts` (with a fake adapter), `src/domain/calc.test.ts` extended.

## Out of scope

- Heart rate, watch apps (V3). Importing historical Health workouts. Strava (T-101/T-102).

## Notes (filled by the implementer)

-
