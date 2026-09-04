# G-075 · Onboarding shell: progress bar overlaps the back button

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-007
- **Spec:** `docs/screens/01-onboarding.md` lines 10-30 (app bar 56 translucent chrome with ‹ 44; progress bar 2 pt under the app bar, animated)
- **Estimate:** S

## Goal

On every questionnaire step the progress bar is drawn across the top of the screen at the same height as the back chevron, so the bar runs through the button and the app bar has no height. Only touch the files listed in Context.

## Context you need

`src/components/onboarding/OnboardingShell.tsx`, `docs/screens/01-onboarding.md` §shell.

## Implementation plan

1. App bar: a 56-pt row (below the status-bar inset) holding the ‹ IconButton 44 at the left (and the step caption if the spec shows one); the progress bar is a separate 2-pt track directly under that row, full width, with the animated fill; the title starts 16 pt below the bar. Nothing overlaps at any font scale.
2. Keep the `chrome` translucent surface on the app bar and the spring-animated fill from G-007.

## Acceptance criteria

- [x] `grep -n "height: 56\|APP_BAR" src/components/onboarding/OnboardingShell.tsx` ≥ 1 and the progress track is rendered after the app bar row in the JSX.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- App bar is now a 56-pt row (APP_BAR_HEIGHT) below the status-bar inset via minHeight so large font scales grow instead of overlapping; 2-pt full-width progress track renders after the app-bar row; content starts 16 pt below the bar. Chrome translucent surface and spring-animated fill kept.
- // TODO(visual): confirm on device at font scale 1.3 that the step caption never overlaps the back chevron and the bar sits clear under the app bar.
