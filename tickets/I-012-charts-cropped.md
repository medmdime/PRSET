# I-012 · Profile charts are cropped on iPhone 15 Pro: charts measure their container

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** H-020
- **Spec:** `docs/screens/06-profile-stats.md`, `specs/11-design-system.md` §11.9 (charts)
- **Estimate:** S

## Goal

On a 393-pt phone the dashboard charts are clipped (bars / labels cut on the right, canvas wider than the card).
Charts must size from their own container (`onLayout`), never from the window width or a constant, and the last
bar / label must stay inside the card padding.

## Context you need

`src/components/charts/BarChart.tsx`, `src/components/charts/LineChart.tsx`, `src/components/charts/Tooltip.tsx`,
`src/components/dashboard/*.tsx` (how width/height are passed), `src/components/exercises/page/ChartsTab.tsx`.

## Implementation plan

1. Each chart wraps its `Canvas` in a `View` with `onLayout` and derives `width` from it (initial 0 → render nothing
   until measured); remove every `useWindowDimensions`/`Dimensions.get` width use in charts and cards.
2. The x-axis labels and the last bar respect a right inset equal to half a label width; the goal label pill stays
   inside the canvas.
3. Unit test for the pure layout helper (`chartLayout(width, n)` → bar step/width) in `src/domain/charts.test.ts`.

## Acceptance criteria

- [x] `grep -rn "useWindowDimensions\|Dimensions.get" src/components/charts src/components/dashboard | wc -l` = 0.
- [x] `grep -n "onLayout" src/components/charts/BarChart.tsx src/components/charts/LineChart.tsx | wc -l` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Bar/LineChart now measure their container (`onLayout`, initial 0 → chart gated until measured) and never read the window; right `domainPadding` reserves half an x-axis label (`chartLayout` in `src/domain/charts.ts`, 4 tests green) so the last bar/label stays inside the card; goal pills are clamped into the canvas.
- No `useWindowDimensions`/`Dimensions` use existed in charts/dashboard (grep = 0 before and after); other screens' uses are out of scope and untouched.
// TODO(visual): confirm on a 393-pt device that the last bar/label and the goal pill sit fully inside the card padding, in dark and light.
