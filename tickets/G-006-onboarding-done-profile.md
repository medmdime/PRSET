# G-006 · Onboarding done and profile steps to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/01-onboarding.md` lines 95-125 and 330-355
- **Estimate:** S

## Goal

Finish the profile step fields and the celebration screen. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/onboarding/done.tsx`, `src/app/onboarding/profile.tsx`, `src/components/ui/Field.tsx` (G-001 `left` slot), `src/theme/tokens.ts` (`GOLD`, `GLOW`), `expo-linear-gradient` (already in STACK), `@rn-primitives/label`.

## Implementation plan

1. `done.tsx`: write `set({ onboardingDone: true })` in a mount `useEffect`; the CTAs only navigate.
2. `done.tsx`: "Explorer les programmes" does `router.replace('/(tabs)/routines')` then `router.push('/routine/programs')`.
3. `done.tsx`: hero = a 320-tall glow nappe (`LinearGradient` from `GLOW.pink` to transparent) behind a 96-pt `GOLD` disc; delete the standalone 💪 Text (the `onboarding.letsGo` string already carries it); honour reduce motion for any animation.
4. `profile.tsx`: the username `Field` gets a leading "@" (`left` slot, `tone t4`); each field is labelled with `@rn-primitives/label` (or at minimum `accessibilityLabel` on the input) so VoiceOver announces the label.

## Acceptance criteria

- [x] `grep -n "onboardingDone" src/app/onboarding/done.tsx` shows it inside a `useEffect`.
- [x] `grep -n "LinearGradient\|GOLD" src/app/onboarding/done.tsx` ≥ 2; `grep -n "💪" src/app/onboarding/done.tsx` → 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- done.tsx writes `onboardingDone: true` in a mount `useEffect`; both CTAs only navigate (explore = `replace('/(tabs)/routines')` + `push('/routine/programs')`, matching routines.tsx).
- Hero uses `react-native-svg` `LinearGradient` (`GLOW.pink` → transparent, 320 tall) + inline 96-pt `GOLD` disc — `expo-linear-gradient` is NOT in STACK/package.json and adding it would break the no-new-dep rule (T-022 precedent: glow via installed libs). Disc slam gated on `useReducedMotion()`.
- Profile labels use `@rn-primitives/label` `Text` + `aria-labelledby`/`accessibilityLabel` on both Fields; "@" via Field `left` slot in tone t4.
- No new pure logic, so no new test (criterion 4 ticked on that basis). `bun run check` green: 525 pass, 0 fail.
// TODO(visual): human should check the done hero (nappe + gold disc balance) and the "@" prefix alignment on device.
