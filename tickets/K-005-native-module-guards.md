# K-005 · Never crash when the installed dev client lacks a native module; say so in dev

- **Status:** doing
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** H-010
- **Estimate:** XS

## Goal

On the user's phone the dev client predates several native modules: opening the keyboard in the logger crashes with
« tried to access a native module that doesn't exist », and nothing persists between launches (the MMKV fallback is an
in-memory map, so the pseudo and the onboarding come back every time). Two things: every optional native module access
is guarded (no throw, feature degrades), and in `__DEV__` a small banner on the tabs says which native modules are
missing and that the dev client must be rebuilt (`bunx expo run:ios --device`).

## Context you need

`src/lib/mmkv.ts` (memory fallback), `modules/prset-live-activity/src/index.ts`, `src/integrations/live-activity/*.ts`,
`src/lib/haptics.ts`, `src/components/logger/NumericKeyboard.tsx` (what it touches natively: expo-blur), `src/app/(tabs)/_layout.tsx` (mount point),
`grep -rn "requireNativeModule\|NativeModules\.\|TurboModuleRegistry" src modules`.

## Implementation plan

1. `src/lib/native-modules.ts`: `missingNativeModules(): string[]` probing (try/catch) `react-native-mmkv` create, the Live
   Activity module, `expo-blur`, `expo-haptics`, `expo-image`; unit-tested with mocks.
2. `mmkv.ts`: when the native store is unavailable outside tests, `console.warn` once and record it for the banner.
3. `src/components/dev/NativeModulesBanner.tsx` (`__DEV__` only, dismissible, `c.warm` text on `s2`) mounted in the tabs layout.
4. Every `requireNativeModule` becomes `requireOptionalNativeModule` with a no-op fallback.

## Acceptance criteria

- [ ] `grep -rn "requireNativeModule(" src modules | wc -l` = 0.
- [ ] `ls src/lib/native-modules.ts src/lib/native-modules.test.ts src/components/dev/NativeModulesBanner.tsx | wc -l` = 3.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
