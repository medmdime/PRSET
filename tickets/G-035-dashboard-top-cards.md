# G-035 · Dashboard frame and sessions / volume / reps cards to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/06-profile-stats.md` lines 50-56 and 90-135
- **Estimate:** S

## Goal

Fix the dashboard section label, empty CTA, reorder eye toggle and the three top cards. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/dashboard/{Dashboard,SessionsCard,VolumeCard,RepsCard}.tsx`, `src/components/charts/BarChart.tsx` (add `tooltipLabel?: (d) => string`), `src/components/ui/{Chip,IconButton,EmptyState}.tsx`, i18n `profile.dashboard`, `workout.startEmpty`, `dashboard.hideCard`, `dashboard.sessions.goal`, `dashboard.tooltip.week`, `dashboard.volume.thisWeek`, `dashboard.reps.thisWeek`.

## Implementation plan

1. `Dashboard.tsx`: section label `t('profile.dashboard')` without `.toUpperCase()` (micro already uppercases); new-user `EmptyState` gets `cta` `workout.startEmpty` → `/(tabs)/workout`; in reorder mode each card has an `IconButton` eye / eye-off (44, a11y `dashboard.hideCard`) pinned top-right instead of a "Masquer" chip.
2. `SessionsCard.tsx`: goal control is a `Chip size sm` `t('dashboard.sessions.goal', { n })` on the title row opening the 1–7 popover; bar tooltip `t('dashboard.tooltip.week', { count, date })` via the new `tooltipLabel` prop.
3. `VolumeCard.tsx`: subtitle `t('dashboard.volume.thisWeek', { value })` with tonnes formatting; drop the `dashboard.thisWeek` concatenation.
4. `RepsCard.tsx`: pass a numeric `count` (plural) plus a formatted `value`; update the FR/EN string to `{{value}}`.

## Acceptance criteria

- [x] `grep -n "toUpperCase\|dashboard.thisWeek" src/components/dashboard/*.tsx` → 0.
- [x] `grep -n "tooltipLabel" src/components/charts/BarChart.tsx src/components/dashboard/SessionsCard.tsx` ≥ 2; `grep -n "eye" src/components/dashboard/Dashboard.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Section label now `t('profile.dashboard')` (micro caps handles uppercase); empty state CTA `workout.startEmpty` pushes `/(tabs)/workout`; hide uses 44pt `eye-off` IconButton top-right.
- Sessions goal is a `Chip sm` on the title row; `BarChart tooltipLabel` drives `dashboard.tooltip.week` caption; Volume subtitle is `volume.thisWeek` with tonnes; Reps passes numeric `count` + formatted `value` with strings switched to `{{value}}`.
- No new pure logic (formatting reuses `formatWeight`/`formatNumber`, covered); `bun run check` green 546 pass 0 fail.
// TODO(visual): confirm eye toggle placement top-right and goal Chip alignment on the Sessions title row at 390pt + font scale 1.3.
