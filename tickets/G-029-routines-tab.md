# G-029 · Routines tab to spec (order, active-workout dialog, app-bar icons, explorer card, single scroll, folder drag, loading, margins)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/04-routines.md` lines 25-70, `docs/DESIGN.md` board table
- **Estimate:** S

## Goal

Make the Routines tab match the spec. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/(tabs)/routines.tsx`, `src/store/routines-query.ts`, `src/components/ui/{DragList,Card,IconButton,Skeleton,EmptyState}.tsx`, `src/db/repo/routines.ts` (`reorderRoutines`), i18n `workout.activeExists.*` (add FR+EN if missing), `workout.resume`.

## Implementation plan

1. `routines-query.ts`: both live selects are ordered by `position` (routines and folders) so reorder survives re-render.
2. Démarrer with an active workout: `ConfirmDialog` `workout.activeExists.title/body`, confirm `workout.resume` → `router.push('/logger')`, cancel `common.cancel`; never call `abandon()`.
3. App bar: two `IconButton size 44` (`folder` → new-folder flow, `plus` → new routine, a11y `routines.new`) in the `Screen` accessory, gap 8; no text "＋ Nouvelle routine" button.
4. Explorer row: `Card` h56, title left, `IconChevronRight 16 c.t3` right, `accessibilityRole="button"`; always visible, also in the empty state (with the app-bar icons).
5. One scroll surface: `Screen fixed` + the existing list ScrollView (no nested ScrollView).
6. Routines inside a folder render in a `DragList` with `reorderRoutines(db, folder.id, ids)`.
7. Loading: 3 skeleton cards while `useRoutines().loading`.
8. Margins: remove `padding: space.lg` / `marginHorizontal: space.lg` from `header`, `explorerRow`, `list`; the list bottom padding is `useBottomInset() + 16`, not 120.

## Acceptance criteria

- [x] `grep -n "orderBy" src/store/routines-query.ts` ≥ 2; `grep -n "abandon" src/app/\(tabs\)/routines.tsx` → 0.
- [x] `grep -n "space.lg\|120" src/app/\(tabs\)/routines.tsx` → 0; `grep -n "DragList" src/app/\(tabs\)/routines.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- All 8 plan items implemented in `routines.tsx` + `routes-query.ts` ordering + new `workout.activeExists.*` FR/EN keys (mirrors `workout.repeat.activeExists` wording). No new pure logic, so no new test needed (i18n sync covered by `bun test src/i18n`).
- Did not touch shared kit files; explorer `Card` relies on kit default padding/radius. Per-folder `DragList` nests inside the folders `DragList` (both View-based, no nested ScrollView).
- // TODO(visual): human eye should check explorer row h56/chevron alignment, app-bar icon gap, skeleton cards, and single-scroll behaviour with tab bar + minimised banner on device.
