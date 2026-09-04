# G-060 · Performance and hygiene: render-time side effects, unstable defaults, blur commits, expo-image, Metro tree shaking

- **Status:** todo
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-013, G-015, G-028, G-030
- **Spec:** Callstack RN best practices (js-react-compiler, js-bottomsheet, js-uncontrolled-components, bundle-tree-shaking, bundle-native-assets), docs/STACK.md §images
- **Estimate:** S

## Goal

Close the remaining best-practice items. Every numbered item is independent; do them all. Only touch the files listed in Context. Follow the review guardrails of the skill: change what the item says, measure nothing speculative, add no memoisation the item does not ask for.

## Context you need

`.agents/skills/react-native-best-practices/SKILL.md` and the references named per item; `src/app/logger/celebration.tsx`, `src/components/home/StreakBadge.tsx`, `src/components/ui/Sheet.tsx`, `src/app/_layout.tsx`, `src/app/routine/edit.tsx`, `src/components/routines/editor/RoutineBlock.tsx`, `metro.config.js`, `src/components/ui/index.ts`, `src/app/exercise/edit.tsx` (image import only), the `expo-image` call sites listed in item 7.

## Implementation plan

1. `celebration.tsx`: `listRecords` inside `useMemo` keyed on `workoutId` (no DB call in an IIFE during render).
2. `StreakBadge.tsx`: `times` built in a `useMemo` on `rows` so the dependent memos and the 60 s interval stop recomputing every render.
3. `Sheet.tsx`: module-level `DEFAULT_SNAP = ['50%']` default; pass `containerHeight` from `useWindowDimensions().height`.
4. `_layout.tsx`: `initI18n(language)` in a `useEffect`, not during render.
5. `routine/edit.tsx` and `RoutineBlock.tsx`: title / note / block-note fields keep a local draft and commit to the store on blur (and before save).
6. Bundle: delete `src/components/ui/index.ts` if nothing imports it (verify with grep) — otherwise keep it and enable `experimentalImportSupport` in `metro.config.js`; document the choice in Notes.
7. Images: `exercise/edit.tsx` uses `expo-image`; add `cachePolicy="disk"` where missing (`body/HistoryRow.tsx`, `body/ProgressPhotoSheet.tsx`, `body/MeasurementEntrySheet.tsx`, `logger/summary/SummaryPhotos.tsx`, `workout/detail/DetailBlocks.tsx`, `onboarding/profile.tsx`).

## Acceptance criteria

- [ ] `grep -n "initI18n" src/app/_layout.tsx` is inside a `useEffect`; `grep -n "from .react-native." src/app/exercise/edit.tsx | grep Image` → 0.
- [ ] `grep -rn "cachePolicy" src/components/body src/components/logger/summary src/components/workout/detail src/app/onboarding/profile.tsx` ≥ 6.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; changed pure logic keeps or extends its tests.

## Notes (filled by the implementer)

-
