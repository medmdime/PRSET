# G-043 · Measurement detail screen to spec (back, chart a11y, goal reached, skeleton, history rule + trash, raw points, goal key)

- **Status:** todo
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/07-body.md` lines 95-135
- **Estimate:** S

## Goal

Fix the B3 detail screen and its chart. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/body/[kind].tsx`, `src/components/body/HistoryRow.tsx`, `src/components/charts/LineChart.tsx` (goal colour + raw scatter), `src/components/ui/Skeleton.tsx`, i18n `body.detail.chartA11y`, `body.goal.set`, `body.goal.reached`.

## Implementation plan

1. `Screen back`; skeleton chart (220) while loading.
2. Chart wrapper `accessible` + `accessibilityLabel={t('body.detail.chartA11y', { count, min, max })}`.
3. "Objectif atteint" is directional: compare with the period's first value (losing vs gaining) and treat any value past the goal as reached; "Définir un objectif" uses `body.goal.set` (text and button).
4. History rows: hairline bottom rule; swipe background shows `IconTrash` (`c.ink`) + `common.delete`; delta tone `success` toward the goal.
5. `LineChart.tsx`: goal line `c.t3` dashed; the raw series draws as scatter points `withAlpha(c.t4, 0.4)`, MA7 solid `t1` 2.5 pt.

## Acceptance criteria

- [ ] `grep -n "chartA11y\|body.goal.set" src/app/body/\[kind\].tsx` ≥ 2; `grep -n "body.detail.setGoal" src/app/body/\[kind\].tsx` → 0.
- [ ] `grep -n "IconTrash" src/components/body/HistoryRow.tsx` ≥ 1; `grep -n "Scatter\|Points\|withAlpha(c.t4" src/components/charts/LineChart.tsx` ≥ 1.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
