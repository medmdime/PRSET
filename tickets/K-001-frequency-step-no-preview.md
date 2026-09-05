# K-001 · Frequency step: drop the preview chart, smaller number that never clips

- **Status:** done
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

- [x] `ls src/components/onboarding/FrequencyPreview.tsx 2>/dev/null | wc -l` = 0; `grep -rn "FrequencyPreview\|previewBars" src | wc -l` = 0.
- [x] `grep -n "fontSize: 96" src/components/onboarding/FrequencyStep.tsx | wc -l` = 0.
- [x] `bun test src/i18n` passes; `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Deleted `FrequencyPreview.tsx` + `src/domain/frequency-preview.ts` and its test (both used only by the step); removed `previewTitle`/`previewCaption` from FR+EN (verified unused elsewhere).
- Big number is now 64 pt Cabinet Grotesk (`display` variant) in a 72 pt line box with tabular numerals, so no digit can clip; 7 chips, title, subtitle and unit sentence untouched.
- // TODO(visual): a human should confirm on device that the 64 pt « 4 » renders unclipped and the step still reads well without the preview block.
