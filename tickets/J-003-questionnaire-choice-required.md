# J-003 · Questionnaire: level and goal need a choice to continue (« Passer » stays)

- **Status:** doing
- **Epic:** E15 Device feedback round 2 (2026-09-05)
- **Depends on:** H-008
- **Spec:** `specs/01` §0.8, `docs/screens/01-onboarding.md`
- **Estimate:** XS

## Goal

On the level (experience) and goal steps « Continuer » is enabled with nothing selected. It must be disabled until
the user picks at least one option; « Passer » remains the explicit skip.

## Context you need

`src/app/onboarding/questionnaire.tsx` (`primaryDisabled`, steps 2 = `ExperienceStep`, 3 = `GoalsStep`), `src/components/onboarding/ExperienceStep.tsx`,
`src/components/onboarding/GoalsStep.tsx`, `src/store/settings.ts` (`experience`, `goals`), `src/domain/onboarding.ts` + test.

## Implementation plan

1. A pure helper `canContinueStep(step, { experience, goals, units })` in `src/domain/onboarding.ts` with a unit test.
2. `questionnaire.tsx`: `primaryDisabled={!canContinueStep(...)}` for steps 2 and 3 (units step keeps its rule, frequency always ok).

## Acceptance criteria

- [ ] `grep -n "canContinueStep" src/domain/onboarding.test.ts src/app/onboarding/questionnaire.tsx | wc -l` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
