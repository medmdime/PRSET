# G-039 · History and records screens to spec (swipe delete, titles, pagination, margins, copy)

- **Status:** done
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

- [x] `grep -n "Swipeable\|screenMargin" src/app/profile/history.tsx` ≥ 3; `grep -n "space.lg" src/app/profile/history.tsx src/app/profile/records.tsx` → 0.
- [x] `grep -n "profile.records\|onEndReached" src/app/profile/records.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- history.tsx: swipe-left reveals Supprimer via RNGH Swipeable; tap confirms with the existing `workout.delete.*` keys through the `confirm()` store (ticket's `workout.confirmDelete.*` keys don't exist) then calls `deleteWorkout` (the repo's soft-delete; no `softDeleteWorkout` export exists). HistoryRow uses a custom Pan gesture, not Swipeable, so Swipeable was used directly per STACK's gesture row. Month volume now passes `locale` to `formatWeight`.
- records.tsx: title is now `profile.records`, chips/list use `screenMargin`, list shows 50 rows and grows by 50 on `onEndReached`. i18n: `profile.history` = Historique/History, `records.empty` = spec copy (+ EN equivalent). No new pure logic (inline slice only), so no new test file; `bun run check` green (550 pass, 0 fail).
- // TODO(visual): swipe-to-delete reveal distance and Supprimer contrast need a human eye on device; history title left as `history.title` (ticket only asked records title change).
