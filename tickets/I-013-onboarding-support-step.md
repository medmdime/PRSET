# I-013 · Onboarding: a « Soutenir PRSET » step with the three amounts, skippable

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** G-063, H-008
- **Spec:** `specs/01` (onboarding), `specs/13-monetisation.md` (5 € · 10 € · 20 €, one-time, never a paywall), `docs/screens/01-onboarding.md`
- **Estimate:** S

## Goal

Before the done screen, one calm step explains that PRSET is free and ad-free and offers the three one-time
amounts as a horizontal 3-position selector (5 € · 10 € · 20 €, Yuka style), with « Soutenir (10 €) » and
« Plus tard ». Nothing is locked, no timer, no dark pattern; the step is skippable in one tap and never shown
again once answered.

## Context you need

`src/app/onboarding/_layout.tsx`, `src/app/onboarding/backup.tsx` (goes to `/onboarding/support` instead of `done`),
`src/app/onboarding/done.tsx` (unchanged), `src/domain/onboarding.ts` (`resolveOnboardingTarget`) + its test, `src/store/settings.ts`
(`OnboardingStep` union), `src/components/onboarding/OnboardingShell.tsx`, `src/components/support/TierPicker.tsx` (reuse),
`src/monetisation/support/purchases.ts` (`purchaseTier`), `src/i18n/fr.json` + `en.json` (add `onboarding.support.*`).

## Implementation plan

1. New route `src/app/onboarding/support.tsx` using `OnboardingShell` (back allowed), title, two lines of body, the
   `TierPicker` as a 3-segment selector defaulting to the middle tier, primary « Soutenir · {amount} » → `purchaseTier`,
   then the thanks state inline and continue; secondary « Plus tard » → `/onboarding/done`. Failures never block:
   toast + continue.
2. Flow: backup → support → done; `OnboardingStep` gains `'support'`; `resolveOnboardingTarget` resumes on it.
3. Copy (FR first): "PRSET est gratuit, sans pub, sans abonnement. Si tu veux aider, c'est une fois, sans rien débloquer."

## Acceptance criteria

- [x] `ls src/app/onboarding/support.tsx` exists; `grep -n "onboarding/support" src/app/onboarding/backup.tsx` ≥ 1.
- [x] `grep -n "'support'" src/domain/onboarding.test.ts` ≥ 1.
- [x] `bun test src/i18n` passes (FR and EN keys added together).
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- New `support` step: backup → support → done; `OnboardingStep` gains `'support'`, splash gate resumes on it, back allowed, « Plus tard » skips in one tap, purchase errors toast + continue (never block).
- Deviations: `resolveOnboardingTarget` lives in `src/lib/onboarding.ts` (no `src/domain/onboarding.ts` exists) — covered there + test; `purchases.ts` exports `support(tier)`, not `purchaseTier` — the screen calls `support`; thanks inline reuses `ThanksState` (with `support.thanks`), so no duplicate thanks key.
- Keys added: `onboarding.support.{title,body,note,cta,continue}` FR+EN at the end of the `onboarding` object; copy is the ticket's FR sentence split in two lines.
- // TODO(visual): human glance at `/onboarding/support` — TierPicker 3-card row, CTA label with price, and the ThanksState slam after purchase (verified by tests/lint only).
