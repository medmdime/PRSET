# G-039 · History and records screens to spec (swipe delete, titles, pagination, margins, copy)

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/06-profile-stats.md` lines 236-270
- **Estimate:** S

## Goal

Fix the history and all-records screens. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/profile/history.tsx`, `src/app/profile/records.tsx`, `src/components/ui/ConfirmDialog.tsx`, `react-native-gesture-handler` Swipeable (see how `src/components/body/HistoryRow.tsx` does it), `src/db/repo/workouts.ts` (`softDeleteWorkout`), i18n `profile.records`, `profile.history` (→ "Historique" FR / "History" EN), `records.empty` copy.

## Implementation plan

1. `history.tsx`: cards swipe left → Supprimer (`ConfirmDialog` `workout.confirmDelete.*` → `softDeleteWorkout`); `paddingHorizontal: screenMargin` on `header`, `list`, `footer`; volume formatted with the locale.
2. `records.tsx`: title `profile.records`; `paddingHorizontal: screenMargin` on `chips` and `list`; list paginated (limit 50, grows on `onEndReached`).
3. i18n: `profile.history` = "Historique" / "History"; `records.empty` = "Pas encore de record — chaque série validée peut en être un." (EN equivalent).

## Acceptance criteria

- [ ] `grep -n "Swipeable\|screenMargin" src/app/profile/history.tsx` ≥ 3; `grep -n "space.lg" src/app/profile/history.tsx src/app/profile/records.tsx` → 0.
- [ ] `grep -n "profile.records\|onEndReached" src/app/profile/records.tsx` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
