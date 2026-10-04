# M-001 · Clean working tree and a recorded baseline

- **Status:** done
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** L-000
- **Spec:** `docs/RELEASE.md`, `tickets/T-113-health.md`, `tickets/T-114-live-activity.md`
- **Estimate:** S

## Goal

Everything after this ticket is measured against a known state. Today `main` carries 26 modified files and two
untracked native modules (`modules/prset-healthkit/`, `modules/prset-timer-notif/`) that are not committed.
Land them (or drop them) so the tree is clean, then record the numbers the later tickets must not regress.

## Implementation plan

1. Review the uncommitted diff file by file; group into commits by scope (`feat(health)`, `feat(live-activity)`,
   `fix(ui)`, `chore(tickets)`). Nothing is committed that `bun run check` does not cover.
2. `bunx expo prebuild --clean` + one iOS simulator build and one Android debug build, to prove both local modules compile.
3. Add `.omo/` to `.gitignore` (agent run state, not source).
4. Write `docs/PERFORMANCE.md` §Baseline: test count, `bun run check` wall time, JS bundle size
   (`bunx expo export --platform ios` → size of the `.hbc`), cold-start time and logger-open time on the simulator
   (release configuration). Numbers only, with the command that produced each.

## Acceptance criteria

- [x] Every change that was pending on `main` before E18 is committed (the tree then only holds the next tickets in progress).
- [x] `bun run check` passes with 0 warnings.
- [x] iOS and Android debug builds succeed from a clean prebuild (command output quoted in Notes).
- [x] `docs/PERFORMANCE.md` exists with a Baseline table; every row names its command.

## Notes (filled by the implementer)

- Pending work landed in three commits: SDK 57 patch releases; the two local native modules (`prset-healthkit`,
  `prset-timer-notif`) with their TypeScript adapters; the removal of the `as never` casts in twelve components.
- `bunx expo prebuild --clean` → exit 0. iOS: `xcodebuild … -configuration Debug -sdk iphonesimulator build` →
  `** BUILD SUCCEEDED **` (≈ 9 min); the app was then installed and launched on an iPhone 17 Pro simulator (iOS 26.5).
- Android had never been built with the pending module. Four defects, all fixed here, then `./gradlew assembleDebug` →
  `BUILD SUCCESSFUL in 7m 22s`: (1) `modules/prset-timer-notif/android/build.gradle` had no `versionCode` / `versionName`;
  (2) its `AndroidManifest.xml` had no `xmlns:android`; (3) the app minSdk (24) was below the one Health Connect needs (26) —
  new local config plugin `plugins/withAndroidMinSdk.ts` sets `android.minSdkVersion=26`, no new dependency;
  (4) `PrsetTimerNotifModule.kt` did not compile (lambda parameters written as destructuring) — functions now return
  their result. The Android build ran on the output of the clean prebuild, after `expo prebuild --platform android`
  re-applied the new plugin.
- A clean prebuild used to wipe the Xcode signing team. `app.config.ts` now reads `APPLE_TEAM_ID` from the environment
  (`.env`, never committed; documented in `.env.example`) and the Live Activity plugin signs the widget with the same team.
- `.gitignore`: `.omo/` (agent run state) and `modules/**/build/` (Gradle output inside the local modules).
- Not measured here: release-build start-up and frame numbers — rows left "not measured yet" in `docs/PERFORMANCE.md` for M-025.
- // TODO(device): the Android timer notification and HealthKit were compiled, not exercised — M-050.
