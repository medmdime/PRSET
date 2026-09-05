# K-012 · Profil charts: labels overlap on « Durée d'entraînement » and « Répétitions »

- **Status:** doing
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** I-012
- **Spec:** `specs/11-design-system.md` §11.9
- **Estimate:** S

## Goal

On a 393-pt phone the x-axis labels and the value/goal pills of the duration and repetitions charts overwrite each
other. Labels must never overlap: show at most one label per 56 pt (first, last, and evenly spaced in between), the
goal/value pill sits above the tallest bar and is clamped inside the canvas, and the y-axis ticks are 3 at most.

## Context you need

`src/components/charts/BarChart.tsx`, `src/components/charts/LineChart.tsx`, the dashboard cards that render duration and repetitions
(`src/components/dashboard/*.tsx`), `src/domain/charts.ts` + test (add `pickLabelIndexes(n, width, minGap)`).

## Acceptance criteria

- [ ] `grep -n "pickLabelIndexes" src/domain/charts.test.ts src/components/charts/BarChart.tsx | wc -l` ≥ 2.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
