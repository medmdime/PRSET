# G-006 · Onboarding done and profile steps to spec

- **Status:** doing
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

- [ ] `grep -n "onboardingDone" src/app/onboarding/done.tsx` shows it inside a `useEffect`.
- [ ] `grep -n "LinearGradient\|GOLD" src/app/onboarding/done.tsx` ≥ 2; `grep -n "💪" src/app/onboarding/done.tsx` → 0.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
