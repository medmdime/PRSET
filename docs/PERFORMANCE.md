# PRSET — Performance

Numbers, the command that produced each, and the budgets the app must hold. "Smooth" is not an opinion here: a
budget that is missed fails a check or blocks a release.

Rule for every measurement: **release configuration only** for anything the user feels (start-up, frames, gesture
latency). A development build runs unminified JavaScript with the debugger attached and tells you nothing about
the shipped app. Development-build numbers are recorded only where marked.

## Baseline (2026-10-04, commit before epic E18)

Machine: the maintainer's Mac, Xcode 26.6, bun 1.4.2. Simulator: iPhone 17 Pro, iOS 26.5.

| What | Value | Command |
|---|---|---|
| Tests | 681 pass, 0 fail, 99 files | `bun test` |
| Quality gate wall time | 43 s (measured while an Xcode build was running; expect less on an idle machine) | `bun run check` |
| JavaScript bundle, iOS (Hermes bytecode) | 12 681 329 bytes (12.1 MiB) | `bunx expo export --platform ios --output-dir <dir>` then size of `_expo/static/js/ios/entry-*.hbc` |
| … of which exercise catalogue | 1 899 628 bytes of JSON source (`src/catalog/catalog.json`) | `ls -l src/catalog/catalog.json` |
| Metro first bundle, iOS, development | 47.5 s, 4 227 modules | `bunx expo start --dev-client`, first launch of the app |
| iOS simulator build from a clean prebuild | succeeds, ≈ 9 min | `bunx expo prebuild --clean` then `xcodebuild -workspace ios/PRSET.xcworkspace -scheme PRSET -configuration Debug -sdk iphonesimulator -derivedDataPath ios/build build` |
| Android debug build from a clean prebuild | succeeds, 7 min 22 s (four ABIs) | `cd android && ./gradlew assembleDebug` |
| Cold start to interactive, release | not measured yet | ticket M-025 |
| Start a workout → sheet at rest, release | not measured yet | ticket M-025 |
| Dropped frames while dragging the session sheet, release | not measured yet | ticket M-025 |

Observations worth a ticket, not fixed here:

- The bundle is large for an app of this size. The catalogue JSON and the dictionary are compiled into the
  bytecode; M-025 checks whether loading the catalogue lazily (or from an asset) moves start-up time.

## Budgets

Set by ticket M-025 once the session rework (M-020 → M-024) is in; each row will carry its measured value,
the device and the command. Until then this section is intentionally empty rather than aspirational.
