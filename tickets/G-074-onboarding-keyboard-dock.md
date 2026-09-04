# G-074 · Onboarding dock stays reachable above the keyboard

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-006, G-007
- **Spec:** `docs/screens/01-onboarding.md` lines 26 and 364 ("dock stays visible (scroll view above it)"), `.agents/skills/expo-router/SKILL.md` §forms
- **Estimate:** S

## Goal

On the profile step, typing the pseudo raises the iOS keyboard over the "Continuer" dock: the user has to dismiss the keyboard to continue, and the return key does nothing. Fix the shared shell so every onboarding step with a field keeps its dock reachable. Only touch the files listed in Context.

## Context you need

`src/components/onboarding/OnboardingShell.tsx`, `src/app/onboarding/profile.tsx`, `src/app/onboarding/questionnaire.tsx` (steps with fields, e.g. weight), `src/components/ui/Field.tsx`.

## Implementation plan

1. `OnboardingShell`: wrap the scroll view + dock in `KeyboardAvoidingView` (`behavior="padding"` on iOS, `undefined` on Android with `adjustResize`) so the dock rises with the keyboard; the scroll content keeps `keyboardShouldPersistTaps="handled"` and scrolls the focused field into view.
2. Profile step: the pseudo field's return key is "next" (moves to the display-name field), the display-name field's return key is "done" and triggers the same action as Continuer when the form is valid; `blurOnSubmit` accordingly.
3. Any other onboarding step with a numeric field (questionnaire) gets the same behaviour through the shell; verify by reading each step.

## Acceptance criteria

- [x] `grep -n "KeyboardAvoidingView" src/components/onboarding/OnboardingShell.tsx` ≥ 1.
- [x] `grep -n "returnKeyType\|onSubmitEditing" src/app/onboarding/profile.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Item 1 was already in place from G-006/G-007 (KAV padding-iOS/undefined-Android + `keyboardShouldPersistTaps="handled"`); verified by grep, no shell change needed. Android `adjustResize` lives in `app.config.ts`, outside this ticket's file scope — left for the orchestrator.
- Item 2: pseudo → `returnKeyType="next"` focuses display-name via a new `Field inputRef` prop (bridged to gorhom's RNGH input type); display-name → `returnKeyType="done"` calls the same `submit` as Continuer (no-op while invalid).
- Item 3: questionnaire steps have no text/numeric fields (Units = segments, Experience = cards, Goals = chips, Frequency = stepper), so the shell's KAV covers them; `questionnaire.tsx` untouched.
- // TODO(visual): human should check on iOS that the keyboard pushes the Continuer dock up on the profile step and that return "next"/"done" move focus/submit — verified here only by grep + typecheck + tests.
