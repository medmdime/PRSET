# G-026 · Exercise Charts tab to spec (1M period, tooltip link, deltas, previous best, cardio toggle, tonnes)

- **Status:** done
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

- [x] `grep -n "seeWorkout\|pacePoints\|tonnes" src/components/exercises/page/ChartsTab.tsx` ≥ 3.
- [x] `grep -n "onSelect" src/components/charts/BarChart.tsx` ≥ 2; `grep -n "pacePoints" src/components/exercises/page/charts-data.test.ts` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Periods are a local `SegmentedControl ['1M','3M','6M','1A','all']` in `ChartsTab`; shared `PeriodControl`/`period.ts` untouched so dashboard keeps `8S`.
- `onSelect` on both charts now fires only from the pressable `seeWorkout` tooltip link (overlay is `box-none`); tapping the chart just moves the cursor. No i18n keys added (all existed in FR+EN).
- Previous-best caption = first period point value + date (the delta reference); cards reordered maxWeight→e1RM per the spec table; `a11ySummary` labels added to volume + chart cards.
- // TODO(visual): tooltip link placement/tap feel over the chart gradient needs a human eye on device; pace toggle only renders for `cardio` measure types.
