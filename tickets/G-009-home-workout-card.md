# G-009 · Home workout card to spec

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/02-home.md` lines 20-70, `docs/DESIGN.md` board table (card padding 16)
- **Estimate:** S

## Goal

Make WorkoutCard match the spec anatomy. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/home/WorkoutCard.tsx`, `src/lib/date-caption.ts`, `src/domain/calc.ts` (`formatWeight` tonnes), `src/store/exercise-index` or `useExerciseIndex`, i18n `home.*`.

## Implementation plan

1. Exercise preview: up to 3 lines `bodySm t2` with `t('home.exerciseLine', { count: setCount, name })` (names via `useExerciseIndex()`); the "Voir les N exercices" caption only when `exerciseCount > 3`.
2. Chips: `size="sm"`, labels from `home.chipDuration` / `home.chipVolume` / `home.chipRecords`; the records chip is `selected` (filled `c.primary` / `ink`); volume through `formatWeight(volumeKg, unit, { tonnes: true, locale })` (also in the compact variant).
3. Meta line `t('home.cardMeta', { relative, duration })` with `formatDurationHuman`; in `date-caption.ts` return the short date `d MMM` when older than 7 days.
4. Photo `aspectRatio: 4 / 3`, radius 12.
5. Card padding: remove the `padding: space.md` override on `card` and `compact` (Card default 16).
6. The ⋯ `IconButton` is `size={44}` (icon 20); the card carries `accessibilityActions` [share, edit, delete] with `onAccessibilityAction` wired to the same handlers as the menu.

## Acceptance criteria

- [ ] `grep -n "home.chipDuration\|home.cardMeta\|accessibilityActions" src/components/home/WorkoutCard.tsx` ≥ 3.
- [ ] `grep -n "16 / 9\|padding: space.md" src/components/home/WorkoutCard.tsx` → 0.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
