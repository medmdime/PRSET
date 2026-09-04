# G-013 · Home streak badge and support card to spec

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/02-home.md` lines 18-22 and 75-92
- **Estimate:** S

## Goal

Fix the streak chip + sheet and the support card title. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/home/StreakBadge.tsx`, `src/components/home/SupportCard.tsx`, `src/components/ui/Chip.tsx` (read), i18n `home.streakChip`, `home.streakSheet`.

## Implementation plan

1. The streak chip is `<Chip size="sm" label={t('home.streakChip', { count })} />` (tone `t3` when count is 0), not a bespoke pill.
2. Sheet: `micro t3` label "CETTE SEMAINE" (use the existing `home.streakSheet.*` label key if present, else add `home.streakSheet.sectionLabel` FR+EN), `weeklyGoal` dots of 12 pt (`c.t1` done / `c.s2` todo), and the `num` line `t('home.streakSheet', { done, goal })`; remove the 7-day bar variant.
3. "Modifier mon objectif" (ghost sm) dismisses the sheet and pushes `/settings/workout`; delete the inline `Stepper` branch.
4. `SupportCard.tsx`: title is `t('support.cardTitle')` with no literal "💛 " prefix.

## Acceptance criteria

- [ ] `grep -n "Stepper\|💛" src/components/home/StreakBadge.tsx src/components/home/SupportCard.tsx` → 0.
- [ ] `grep -n "home.streakChip\|home.streakSheet" src/components/home/StreakBadge.tsx` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
