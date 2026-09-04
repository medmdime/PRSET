# G-008 · Onboarding intro pager to spec

- **Status:** todo
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/01-onboarding.md` lines 40-80
- **Estimate:** S

## Goal

Fix the intro slides: paging maths, tap-to-advance, spec visuals, absolute dock, no wordmark. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/onboarding/intro.tsx`, `src/components/charts/LineChart.tsx` (read only, static mock), `src/components/ui/icons.tsx` (G-001 icons `phone`, `cloud`, `file-text`).

## Implementation plan

1. Page stride is the full `width` for both `onMomentumScrollEnd` and `scrollToOffset`; each item is `width` wide with inner `paddingHorizontal: screenMargin`.
2. Tapping the right half of a slide advances to the next slide; dots are tappable; `spring('ui')`.
3. Slide visuals: Card ~360 tall; slide 2 is a static line-curve mock (`LineChart` with fixed data, no interaction); slide 3 is a phone + cloud + file-text icon composition (no 🔒 emoji).
4. The dock is `position: absolute` (left/right/bottom 0, bottom inset + 16, margins 16, gap 8) so it stays pinned at large font scale.
5. Remove the `Wordmark` above the pager (the illustration is the first element).

## Acceptance criteria

- [ ] `grep -n "🔒\|Wordmark" src/app/onboarding/intro.tsx` → 0.
- [ ] `grep -n "position: .absolute." src/app/onboarding/intro.tsx` ≥ 1.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
