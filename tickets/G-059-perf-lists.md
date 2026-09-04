# G-059 · Performance: long lists (exercises, records, calendar, history, home, routines, photos) and thumb timer

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-010, G-023, G-024, G-029, G-038, G-039, G-044
- **Spec:** Callstack RN best practices (js-lists-flatlist-flashlist, js-memory-leaks)
- **Estimate:** S

## Goal

Tune every long list and fix the list-side leaks. Every numbered item is independent; do them all. Only touch the files listed in Context. Follow the review guardrails of the skill: change what the item says, measure nothing speculative, add no memoisation the item does not ask for.

## Context you need

`.agents/skills/react-native-best-practices/SKILL.md` and the references named per item; `src/app/(tabs)/exercises.tsx`, `src/components/exercises/{ExerciseListView,ExercisePicker,ExerciseThumb}.tsx`, `src/app/profile/{records,calendar,history}.tsx`, `src/components/profile/use-history-sections.ts` (moved there by G-038), `src/app/(tabs)/index.tsx`, `src/app/(tabs)/routines.tsx`, `src/app/body/photos.tsx`.

## Implementation plan

1. `(tabs)/exercises.tsx` + `ExerciseListView.tsx`: `getItemLayout` entries carry the real `index` and include the row gap; `renderItem` is a `useCallback` (or module component); FlatList gets `windowSize={7} maxToRenderPerBatch={10} updateCellsBatchingPeriod={50} removeClippedSubviews`.
2. `ExercisePicker.tsx`: `getItemLayout` length/offset include the gap (or drop `getItemLayout`).
3. `ExerciseThumb.tsx`: the 3 s `setTimeout` is stored in a ref and cleared on unmount.
4. `records.tsx`: exercise names through a `Map` built once (`useMemo`), `renderItem` in `useCallback`, `initialNumToRender={15} windowSize={7} removeClippedSubviews`.
5. `calendar.tsx`: `renderItem` in `useCallback`, `initialNumToRender={2} windowSize={3} removeClippedSubviews`.
6. `history.tsx` + `use-history-sections.ts`: precompute `monthLabel` / `volumeLabel` in the hook; SectionList `initialNumToRender={10} maxToRenderPerBatch={10} windowSize={7} removeClippedSubviews`, `renderItem` in `useCallback`.
7. `(tabs)/index.tsx`: `renderItem` in `useCallback`, `getItemLayout` from `CARD_H + space.md`, `windowSize={7}`; preview cache in a ref so `loadMore` queries only the new ids.
8. `(tabs)/routines.tsx`: the outer ScrollView becomes a `FlatList` (folders then loose routines, `DragList` only inside an expanded folder), `keyExtractor`, `removeClippedSubviews`.
9. `body/photos.tsx`: `FlatList numColumns={3}` (or a `SectionList` of 3-tile rows) instead of a ScrollView grid.

## Acceptance criteria

- [x] `grep -n "index: 0" src/app/\(tabs\)/exercises.tsx` → 0; `grep -n "removeClippedSubviews" src/components/exercises/ExerciseListView.tsx src/app/profile/records.tsx src/app/profile/calendar.tsx src/app/profile/history.tsx` ≥ 4.
- [x] `grep -n "clearTimeout" src/components/exercises/ExerciseThumb.tsx` ≥ 1; `grep -n "numColumns\|SectionList" src/app/body/photos.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; changed pure logic keeps or extends its tests.

## Notes (filled by the implementer)

- All 9 items implemented as written; no memoisation beyond what items ask for. Routines outer list is now a FlatList, so folder/loose drag-reorder is gone (DragList only inside expanded folders); folder order follows the query. Home previews are ref-cached per ticket (loadMore queries only new ids) but fill one frame after paint via rAF, so first frame cards render without preview lines. No pure domain logic changed; existing tests untouched (564 pass).
