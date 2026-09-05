# J-004 · Frequency step: the preview shows N filled days out of 7 for a goal of N

- **Status:** doing
- **Epic:** E15 Device feedback round 2 (2026-09-05)
- **Depends on:** H-008
- **Spec:** `docs/screens/01-onboarding.md` (frequency step), board §0.8
- **Estimate:** XS

## Goal

The preview currently draws fixed sample weeks (2, 4, 1, 4, 4, 2, 5) and dims the ones under the goal, so choosing 3
lights 4 bars, 4 lights 4, 7 lights 1 — the user reads it as broken. Make the preview literal: 7 day bars (lun → dim),
the first N filled for a goal of N, the rest low and dimmed; no dashed goal line.

## Context you need

`src/components/onboarding/FrequencyPreview.tsx`, `src/components/onboarding/FrequencyStep.tsx`, `src/i18n/fr.json` + `en.json`
(`onboarding.q.frequency.*` caption keys, `weekdays.short.*`).

## Implementation plan

1. `FrequencyPreview({ goal })`: 7 bars keyed by weekday, filled height for `i < goal`, stub (22 % opacity, 8 pt) for the rest,
   day initials under the bars; bars spring on goal change (existing spring).
2. Caption: replace the dotted-line sentence by « {{count}} séances cochées sur 7 jours » (FR) / « {{count}} sessions ticked over 7 days » (EN)
   — add both keys together, remove the old key only if unused elsewhere.
3. Unit test for the pure helper `previewBars(goal)` (array of 7 booleans).

## Acceptance criteria

- [ ] `grep -n "previewBars" src/components/onboarding/FrequencyPreview.tsx src/domain/*.test.ts | wc -l` ≥ 2.
- [ ] `grep -n "MOCK_WEEKS" src/components/onboarding/FrequencyPreview.tsx | wc -l` = 0.
- [ ] `bun test src/i18n` passes.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
