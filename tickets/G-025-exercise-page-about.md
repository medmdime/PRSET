# G-025 · Exercise page shell and About tab to spec

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/05-exercises.md` §Exercise page, §About
- **Estimate:** S

## Goal

Fix the exercise page header, sticky tabs, add button and About tab. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/exercise/[id].tsx`, `src/components/exercises/page/AboutTab.tsx`, `src/components/exercises/ExerciseMedia.tsx`, `src/components/ui/Screen.tsx` (G-001 `back`), `src/store/routine-editor` (for the routine variant), i18n `exercises.page.*`, `measureTypes.*`.

## Implementation plan

1. `[id].tsx`: `Screen back` (‹ 44, or ✕ with `common.close` when presented as a modal); no duplicated title — the name is one `Text variant="h"` header; remove the inner ScrollView `padding: space.lg` so the 20-pt margin applies once; the SegmentedControl is sticky (`stickyHeaderIndices`) with `backgroundColor: c.bg`.
2. Subtitle appends ` · ${t('measureTypes.' + view.measureType)}`; the "Perso" badge is the micro-caps pill (`c.s2`, `t2`, h20).
3. Add button: `title={t('common.add')}`, `accessibilityLabel={t('exercises.page.addToWorkout')}`; when the routine editor is open it adds to the routine (toast `exercises.page.addedToRoutine`); adding to the active workout shows the toast and stays on the page (no `router.push('/logger')`).
4. `AboutTab.tsx`: silhouette `width={160}` without the `Card` wrapper; `onPressRegion` shows the `muscles.*` name; section titles (`stepsTitle`, `mistakesTitle`, `alternativeTitle`) are `micro t3`.
5. `ExerciseMedia.tsx`: media and placeholder radius `radius.lg` (16).

## Acceptance criteria

- [ ] `grep -n "back\|stickyHeaderIndices" src/app/exercise/\[id\].tsx` ≥ 2; `grep -n "router.push(./logger" src/app/exercise/\[id\].tsx` → 0.
- [ ] `grep -n "measureTypes\." src/app/exercise/\[id\].tsx` ≥ 1; `grep -n "variant=\"micro\"" src/components/exercises/page/AboutTab.tsx` ≥ 3.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
