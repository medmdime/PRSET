# G-002 · Kit fixes from the completeness audit (Toggle, SegmentedControl, Section, micro token, DragList, ChartFrame, periods)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** —
- **Spec:** `docs/DESIGN.md` §"Board values (2026-09-03)", `docs/screens/08-settings.md` §rows, `docs/screens/04-routines.md` §reorder
- **Estimate:** S

## Goal

Fix defects in shared kit components so every screen that uses them snaps to the spec. Every item is independent; do them all.

## Context you need

`src/components/ui/Toggle.tsx`, `SegmentedControl.tsx`, `DragList.tsx`, `src/components/settings/Section.tsx`,
`src/components/charts/ChartFrame.tsx`, `src/components/charts/period.ts`, `src/theme/tokens.ts`, `docs/DESIGN.md` board table.

## Implementation plan

1. `Toggle.tsx`: row `minHeight: 56` (was 48), `paddingHorizontal: space.lg` so it aligns with `Row` inside a `Section`;
   the whole row is a `Pressable` with `accessibilityRole="switch"`, `accessibilityState={{ checked: value, disabled }}`,
   `onPress={() => !disabled && onValueChange(!value)}`; the Switch itself keeps working.
2. `SegmentedControl.tsx`: the track background is `c.s2` (controls sit on `s1` cards); thumb stays as is.
3. `Section.tsx`: header `marginTop: space.xl` (24) and no `marginLeft` so the label aligns with the card edge.
4. `tokens.ts`: `type.micro` uses `fonts.sansBold` (board: section label 700). Check `bun test` still passes.
5. `DragList.tsx`: (a) `handleMoveUp` and `handleMoveDown` are swapped — up must move the item toward index 0;
   (b) remove the visible ↑/↓ `IconButton`s from the row; (c) expose reordering to screen readers through
   `accessibilityActions={[{ name: 'increment', label: t('common.moveUp') }, { name: 'decrement', label: t('common.moveDown') }]}`
   + `onAccessibilityAction` on the row (add `common.moveUp` / `common.moveDown` to fr.json and en.json if missing).
   Long-press drag stays the only visible affordance. Update `DragList` tests if any assert the buttons.
6. `ChartFrame.tsx`: never render a dead CTA — when `empty` and no `onEmptyPress`, render the `EmptyState` without `cta`;
   add `accessible` + `accessibilityLabel={[title, headline ?? subtitle].filter(Boolean).join(', ')}` on the container.
7. `period.ts`: add `'1M'` to the `Period` union, `PERIODS` and `periodStart` (30 days); keep existing orders working
   (`periods.1M` exists in fr.json — verify with grep).

## Acceptance criteria

- [x] `grep -n "minHeight: 56\|accessibilityRole=\"switch\"" src/components/ui/Toggle.tsx` → 2 matches.
- [x] `grep -n "chevron-up\|chevron-down" src/components/ui/DragList.tsx` → 0 matches; `grep -n "accessibilityActions" src/components/ui/DragList.tsx` ≥ 1.
- [x] `grep -n "sansBold" src/theme/tokens.ts` includes the `micro` line.
- [x] `grep -n "'1M'" src/components/charts/period.ts` ≥ 2.
- [x] `bun run check` passes with 0 warnings.

## Out of scope

- Screens. Do not touch files outside the ones listed in Context (plus i18n).

## Notes (filled by the implementer)

All 7 plan steps implemented in the 7 scoped kit files. No i18n additions needed: `common.moveUp`/`moveDown` and
`periods.1M` (+ label) already exist in fr.json and en.json. `DashboardPeriod` (settings store) intentionally left
unchanged — it is a separate union without 1M and nothing in scope asks for it. `PERIODS` order is now
chronological (`1M` first); existing defaults (`'3M'`) are untouched.
// TODO(visual): human should check Toggle row alignment inside a Section card, SegmentedControl thumb contrast on s1 cards, and the ChartFrame empty state without CTA.
