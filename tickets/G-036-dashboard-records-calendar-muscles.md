# G-036 · Dashboard records / calendar heatmap / muscles cards to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/06-profile-stats.md` lines 138-170
- **Estimate:** S

## Goal

Fix the records, heatmap and muscles cards. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/dashboard/{RecordsCard,CalendarCard,MusclesCard}.tsx`, `src/components/dashboard/dashboard-data.ts` (+ test), `src/components/charts/DonutChart.tsx`, `src/lib/date-caption.ts`, i18n `dashboard.records.empty`, `common.seeAll`, `dashboard.tooltip.day`, `dashboard.split.legendRow`.

## Implementation plan

1. `RecordsCard.tsx`: empty copy `dashboard.records.empty` (inline `bodySm t3`, not the generic chart empty); "Tout voir" = `common.seeAll` on the title row → `/profile/records`; rows h56: name `headline`, kind `caption`, value `num`, delta in a success `Chip`; dates through `dateCaption()` (relative).
2. `CalendarCard.tsx` + `dashboard-data.ts`: heatmap 7 × 20 in one row (`columns={20}`, frame height adjusted); day label `t('dashboard.tooltip.day', { count, date, volume })` built from real counts/volume passed through `HeatWeek` (tested).
3. `MusclesCard.tsx` + `DonutChart.tsx`: donut `size={200}` with an 18-pt ring; legend rows show a colour swatch and use `dashboard.split.legendRow` ({{percent}}, {{count}}).

## Acceptance criteria

- [x] `grep -n "dashboard.records.empty\|common.seeAll\|dateCaption" src/components/dashboard/RecordsCard.tsx` ≥ 3.
- [x] `grep -n "columns={20}\|dashboard.tooltip.day" src/components/dashboard/CalendarCard.tsx src/components/dashboard/dashboard-data.ts` ≥ 2; `grep -n "size={200}" src/components/dashboard/MusclesCard.tsx` = 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- RecordsCard no longer uses the generic ChartFrame empty state: empty copy is inline `bodySm t3` (`dashboard.records.empty`); title row has `common.seeAll` → `/profile/records`; rows are h56 with `headline` name, `caption` kind+date via `dateCaption()`, `num` value, delta in a `Chip`.
- Deviation: the delta `Chip` uses the default Chip styling — `src/components/ui/Chip.tsx` (shared kit, out of ticket scope) has no success-tone variant, so the pill is not green; noted instead of touching the shared file.
- CalendarCard heatmap is now one row (`columns={20}`, frame height 120 → 32); `HeatWeek` carries real `count`/`volumeKg`/`start` (from `weeklyStats`) and each cell label is `t('dashboard.tooltip.day', …)`; new test covers counts/volume/levels.
- Donut is `size={200}` with a computed 18-pt ring (`innerRadius = (size−36)/size`, 82 % at 200, still 70 % at the 120 default); legend rows have a colour swatch and use `dashboard.split.legendRow` (`charts.legendRow` left unused in the dict).
- // TODO(visual): confirm the one-row 20-cell heatmap fits 390-pt width, the 200-pt donut + legend layout, and record-row density on device.
