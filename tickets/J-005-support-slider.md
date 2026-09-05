# J-005 · Soutenir PRSET: a three-stop slider (petit · moyen · grand) instead of the tier picker

- **Status:** done
- **Epic:** E15 Device feedback round 2 (2026-09-05)
- **Depends on:** I-013
- **Spec:** `specs/13-monetisation.md`, `.agents/skills/expo-animation/SKILL.md` (gestures, springs, haptics)
- **Estimate:** S

## Goal

The user wants one simple, pretty control: a horizontal slider with three detents — left = petit soutien (5 €),
middle = moyen (10 €), right = grand (20 €) — used in the onboarding support step and in Réglages › Soutenir PRSET.

## Context you need

`src/components/support/TierPicker.tsx` (keep its `EMOJI` export, `ThanksState` imports it), `src/app/onboarding/support.tsx`,
`src/app/settings/support.tsx`, `src/monetisation/support/purchases.ts` (`SupportTier`), `src/theme/motion.ts` (`spring('ui')`),
`src/lib/haptics.ts`, `src/components/ui/Text.tsx`.

## Implementation plan

1. `src/components/support/TierSlider.tsx`: a track (`c.s2`, 6 pt, `radius.pill`) with three detent dots, a 28-pt knob
   (`c.primary`) driven by a Reanimated shared value; pan (react-native-gesture-handler) with `spring('ui')` snap to the
   nearest detent on release, tap on a detent or its label jumps there, `haptics.selection()` on each detent change;
   under the track: the three labels (« Petit · 5 € », « Moyen · 10 € », « Grand · 20 € » from the existing price strings),
   the selected one in `t1`, others `t3`. `accessibilityRole="adjustable"` with increment/decrement actions.
   `useReducedMotion` → `withTiming` 150 ms. Helper `detentFromX(x, width)` in `src/domain/support.ts` + unit test.
2. Onboarding support step and settings support screen use `TierSlider` (default middle); the CTA reads
   « Soutenir · {price} ». `TierPicker` is deleted if nothing else uses it (move `EMOJI` to `src/monetisation/support/tiers.ts`).

## Acceptance criteria

- [x] `ls src/components/support/TierSlider.tsx` exists; `grep -n "TierSlider" src/app/onboarding/support.tsx src/app/settings/support.tsx | wc -l` ≥ 2.
- [x] `grep -n "detentFromX" src/domain/support.test.ts` ≥ 1.
- [x] `grep -rn "TierPicker" src | wc -l` = 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Slider reuses existing i18n keys only (`support.small/medium/large`, prices, `choose`, `tierA11y`); settings `support.cta` changed from em dash to `·` so both CTAs read « Soutenir · {price} » — no new keys.
- Mid-drag detent ticks fire via `useAnimatedReaction` (change-only, never per-frame); tap uses `Gesture.Race(tap, pan)`; release snap can never cross a quarter-point threshold, so no double haptic.
// TODO(visual): knob glide, detent-dot visibility under the knob, and edge-label alignment need a human eye on device (light + dark, large text).
