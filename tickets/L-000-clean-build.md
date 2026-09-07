# L-000 · The app builds from a clean checkout: stale plugin, widget target settings, Live Activity podspec

- **Status:** done
- **Epic:** E17 Finalisation (2026-09-07)
- **Depends on:** H-010, H-012, H-017
- **Estimate:** S

## Goal

`bunx expo prebuild --clean` and `bunx expo run:ios` must succeed on a fresh clone, and the
Live Activity native module must actually be part of the app. Three defects prevented that:

1. `app.config.ts` still listed the `@react-native-community/datetimepicker` config plugin although
   H-012 removed the package → every `expo prebuild`, `expo run:ios` **and `expo start`** died with
   `PluginError: Failed to resolve plugin`.
2. `plugins/withLiveActivity.ts` set the `PRSETWidget` target's build settings through
   `updateBuildProperty(…, 'PRSETWidget')`, which silently does nothing for targets created by
   `addTarget` (the `xcode` lib stores the new name quoted, so its by-name lookup never matches).
   The widget therefore had no `SWIFT_VERSION`, no deployment target, no entitlements →
   `xcodebuild` failed with `SWIFT_VERSION '' is unsupported`. The same lookup made the plugin's
   idempotency check useless.
3. `modules/prset-live-activity/ios/` had no podspec, so Expo autolinking found the module but had
   nothing to link: `PrsetLiveActivityModule.swift` was never compiled and
   `requireOptionalNativeModule('PrsetLiveActivity')` always returned null (rest timer silently on
   the notification fallback — the reason behind the K-005 "missing native module" banner).

## Acceptance criteria

- [x] `grep -c datetimepicker app.config.ts` = 0; `CI=1 bunx expo config --type public` prints the plugin list.
- [x] `bunx expo prebuild --platform ios --clean --no-install` succeeds; `grep -c "SWIFT_VERSION" ios/PRSET.xcodeproj/project.pbxproj` ≥ 4 and the two `PRSETWidget` configurations carry `IPHONEOS_DEPLOYMENT_TARGET = 17.0`, `CODE_SIGN_ENTITLEMENTS`, `MARKETING_VERSION`.
- [x] `grep -c PrsetLiveActivity ios/Podfile.lock` ≥ 1 after `pod install`.
- [x] `bunx expo run:ios --no-bundler` builds and installs on the simulator; the app boots against Metro.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
- Verified on this Mac (Xcode 26.6, iPhone 17 simulator, iOS 26.4): `bunx expo prebuild --platform ios --clean --no-install` + `pod install` + `bunx expo run:ios --no-bundler --no-install` → Build Succeeded, app installed and booted against Metro (onboarding intro rendered). Podfile.lock now lists `PrsetLiveActivity (1.0.0)`; the installed bundle embeds `PlugIns/PRSETWidget.appex` with `MinimumOSVersion 17.0` and `CFBundleShortVersionString 0.1.0` (follows the app's `MARKETING_VERSION` / `CURRENT_PROJECT_VERSION` instead of the former hard-coded `1.0` / `1`, which App Store validation rejects).
- Widget deployment target is 17.0 (not 16.2): `LiveActivityIntent` and `Button(intent:)` used by the +15 s / Passer buttons are iOS 17 APIs and the sources carry no availability guards. iOS 16 devices keep the T-016 notification (the app target stays at 16.4).
- `PrsetLiveActivityModule.swift`: the async `start`/`update`/`end` closures resolve to the Swift-concurrency `AsyncFunction` overload, which has no `.runOnQueue(_:)`; the three modifiers were removed (they made the compiler pick the synchronous overload and fail).
- The plugin now writes the widget build settings straight into the target's two `XCBuildConfiguration`s and finds the target by unquoted name (idempotency works again). `ios/` stays git-ignored.
- // TODO(visual): on a device, start a rest timer and check the Live Activity appears (T-114 criteria); the K-005 dev banner should no longer list `PrsetLiveActivity` as missing.
