# G-026 · Exercise Charts tab to spec (1M period, tooltip link, deltas, previous best, cardio toggle, tonnes)

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/05-exercises.md` §Charts
- **Estimate:** S

## Goal

Make the five chart cards match the spec. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/exercises/page/ChartsTab.tsx`, `src/components/exercises/page/charts-data.ts` (+ test), `src/components/charts/BarChart.tsx`, `src/components/charts/LineChart.tsx`, `src/components/charts/Tooltip.tsx`, `src/components/charts/period.ts` (G-002 added `1M`), `src/domain/calc.ts`, i18n `exercises.charts.*`, `periods.*`.

## Implementation plan

1. Period control offers `['1M','3M','6M','1A','all']`.
2. Tooltip: value `num` + date caption + a pressable `exercises.charts.seeWorkout` link → `/workout/[id]`; tapping the chart no longer navigates directly. `BarChart` gets `onSelect?: (d) => void` like `LineChart` so the volume card gets the same link.
3. Headline: delta tone `success` when ≥ 0 (prefixed "+") else `fail`; a `caption t3` "previous best + date" next to it.
4. Cardio card: `SegmentedControl` Distance / Allure (`exercises.charts.distance` / `pace`) with a `pacePoints()` helper (min/km) in `charts-data.ts` (tested).
5. The volume block is a `Card` like the others; volume through `formatWeight(v, unit, { tonnes: true, locale })`.

## Acceptance criteria

- [ ] `grep -n "seeWorkout\|pacePoints\|tonnes" src/components/exercises/page/ChartsTab.tsx` ≥ 3.
- [ ] `grep -n "onSelect" src/components/charts/BarChart.tsx` ≥ 2; `grep -n "pacePoints" src/components/exercises/page/charts-data.test.ts` ≥ 1.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
