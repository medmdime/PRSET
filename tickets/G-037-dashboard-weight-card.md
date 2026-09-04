# G-037 · Dashboard weight card uses the shared measurement entry sheet

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/06-profile-stats.md` lines 172-178, `docs/screens/07-body.md` lines 20-22
- **Estimate:** S

## Goal

Remove the bespoke inline weight sheet from the dashboard card. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/dashboard/WeightCard.tsx`, `src/components/body/MeasurementEntrySheet.tsx` (read; mount and call `open({ kind: \"weight\" })`), `src/components/ui/IconButton.tsx`, i18n `dashboard.addWeight`, `charts.movingAverage` (add FR+EN).

## Implementation plan

1. The "+" is `IconButton icon="plus" size 44` (a11y `dashboard.addWeight`) on the title row.
2. It opens the shared `MeasurementEntrySheet` with kind `weight`; delete the local `Sheet` + `Field` + `addMeasurement` copy.
3. The "MA7:" literal becomes `t('charts.movingAverage')` or is removed (the MA7 is the solid line).

## Acceptance criteria

- [x] `grep -n "MA7:\|addMeasurement\|<Field" src/components/dashboard/WeightCard.tsx` → 0.
- [x] `grep -n "MeasurementEntrySheet" src/components/dashboard/WeightCard.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Replaced the bespoke Pressable "＋" + local Sheet/Field/addMeasurement copy with IconButton (plus, 44, dashboard.addWeight) opening the shared MeasurementEntrySheet via open({ kind: "weight" }), mirroring body/WeightCard.
- Chose the removal branch of item 3: the MA7 caption is gone (LineChart already draws MA7 solid); no charts.movingAverage key was needed and dashboard.addWeight already existed.
- No new pure logic (JSX wiring only), so no new test; removals also drop the now-dead movingAverage memo per the no-speculative-memoisation guardrail.
- // TODO(visual): human should confirm the + button alignment on the card top row and that the shared sheet opens with kind weight from the dashboard card.
