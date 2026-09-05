# J-003 · Questionnaire: level and goal need a choice to continue (« Passer » stays)

- **Status:** done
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

- [x] `grep -n "canContinueStep" src/domain/onboarding.test.ts src/app/onboarding/questionnaire.tsx | wc -l` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- `canContinueStep` gates only steps 2 (experience ≠ null) and 3 (goals non-empty); steps 1/4 stay always-continuable, « Passer » untouched on 2–3.
- Domain types defined locally in `src/domain/onboarding.ts` (no store import) to keep the domain→store layering one-way.
- // TODO(visual): human should check the disabled Continuer styling on steps 2–3 with nothing selected.
