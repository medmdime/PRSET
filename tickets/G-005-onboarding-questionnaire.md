# G-005 · Onboarding questionnaire steps to spec (frequency stepper, preview animation, cards radius)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/01-onboarding.md` lines 185-210
- **Estimate:** S

## Goal

Make the questionnaire steps match the spec pixel values and behaviours. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/onboarding/FrequencyStep.tsx`, `FrequencyPreview.tsx`, `ExperienceStep.tsx`, `src/components/ui/Stepper.tsx` (read only; G-001 added `accessibilityLabel`), `src/theme/motion.ts` (`spring`).

## Implementation plan

1. `FrequencyStep.tsx`: the Stepper shows the plain number in `type.numXl` between the − / + buttons (no `format` turning it into a sentence); pass `accessibilityLabel={t('onboarding.q.frequency.a11y', …)}`; delete the duplicated `numXl` Text under it.
2. `FrequencyStep.tsx`: the unit line uses `t('onboarding.q.frequency.unit', { count: weeklyGoal })` (pluralised), not `unit_other`.
3. `FrequencyPreview.tsx`: bars below the goal keep `c.t1` and only get `opacity: 0.4`; bar heights and the goal line animate with Reanimated `withSpring(…, spring('snappy'))` on each tick (respect reduce motion); the chart `accessibilityLabel` is the goal sentence `onboarding.q.frequency.a11y`, the visible legend stays `previewLegend`.
4. `ExperienceStep.tsx`: option cards use `radius.card` (12) and `space.lg` padding, no `borderRadius: 16` literal.

## Acceptance criteria

- [x] `grep -n "borderRadius: 16" src/components/onboarding/*.tsx` → 0 matches.
- [x] `grep -n "withSpring" src/components/onboarding/FrequencyPreview.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- FrequencyStep shows the plain number in the Stepper (no `format`), announces the goal sentence via `accessibilityLabel`, duplicated `numXl` Text deleted; unit line pluralised via `t('...unit', { count })`.
- FrequencyPreview bars all use `c.t1` with `opacity 0.4` below goal; bar height/opacity and goal-line position spring with `withSpring(..., spring('snappy'))` (reduce motion via `ReduceMotion.System`); chart a11y is the goal sentence, visible legend unchanged. Stepper kit still renders its central value in `type.num`, not `type.numXl` — left untouched (`Stepper.tsx` is read-only shared kit); needs a kit change if the spec pixel size is enforced.
- ExperienceStep cards use `radius.card` + `space.lg`; UI-only change so no new test.
// TODO(visual): human eye on the preview spring feel and goal-line position on device (feel can't be judged from code).
