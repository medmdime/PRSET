# K-001 · Frequency step: drop the preview chart, smaller number that never clips

- **Status:** doing
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** J-004
- **Estimate:** XS

## Goal

The user finds the preview useless (it always fills the first days, but they may train on Saturday) and the 96-pt
number clips (« 4 » is cut). Remove the preview block and its caption; show the number at 64 pt with a line height
that never clips (Cabinet Grotesk metrics), keep the 7 chips and the sentence.

## Context you need

`src/components/onboarding/FrequencyStep.tsx`, `src/components/onboarding/FrequencyPreview.tsx` (delete + its test/helper if only used there),
`src/i18n/fr.json` + `en.json` (`onboarding.q.frequency.previewTitle` / `previewCaption` — remove only if unused elsewhere).

## Acceptance criteria

- [ ] `ls src/components/onboarding/FrequencyPreview.tsx 2>/dev/null | wc -l` = 0; `grep -rn "FrequencyPreview\|previewBars" src | wc -l` = 0.
- [ ] `grep -n "fontSize: 96" src/components/onboarding/FrequencyStep.tsx | wc -l` = 0.
- [ ] `bun test src/i18n` passes; `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
