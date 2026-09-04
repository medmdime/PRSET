# G-031 · Routine detail, menu, move sheet and folder row to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/04-routines.md` lines 40-62 and 185-212, `docs/DESIGN.md` board table
- **Estimate:** S

## Goal

Make the routine detail and its sheets match the spec. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/routine/[id].tsx`, `src/components/routines/{RoutineExerciseCard,RoutineDetailAppBar,RoutineMenuSheet,MoveRoutineSheet,FolderRow}.tsx`, `src/store/routines-query.ts` (read), `@rn-primitives/dropdown-menu`, `@rn-primitives/collapsible`, i18n `routines.detail.*`.

## Implementation plan

1. `[id].tsx`: read the routine reactively (`useRoutines()` / `useLiveQuery`) so edits, rename and archive refresh the screen; not-found = `EmptyState` `routines.detail.notFound` + `common.back` in a title-less `Screen`; silhouette `width={120}` without the Card wrapper and without the duplicate chrono line; content `paddingHorizontal: screenMargin, paddingVertical: space.md`; footer `paddingHorizontal: screenMargin`; drop `padding: space.md` overrides on `silhouetteCard` and `exerciseCard`.
2. `RoutineExerciseCard.tsx`: "Repos 2:00" after the set lines; no `padding: space.md` override.
3. `RoutineDetailAppBar.tsx`: `paddingHorizontal: screenMargin`.
4. `RoutineMenuSheet.tsx`: present the items in an anchored `dropdown-menu` from the ⋯ (not a 55 % sheet); Supprimer has `IconTrash` in `c.fail`; the "Routine dupliquée" toast only inside `if (routineId)`.
5. `MoveRoutineSheet.tsx`: rows show the current folder checked (`accessibilityState={{ checked }}` + filled radio dot); pass the routine `folderId` into `present()`.
6. `FolderRow.tsx`: expand/collapse animates (`@rn-primitives/collapsible` or `Animated.View` + `LinearTransition` with `spring('ui')`), interruptible, reduce-motion aware.

## Acceptance criteria

- [x] `grep -n "padding: space.md\|space.lg" src/app/routine/\[id\].tsx src/components/routines/RoutineExerciseCard.tsx` → 0.
- [x] `grep -n "dropdown-menu\|IconTrash" src/components/routines/RoutineMenuSheet.tsx` ≥ 2; `grep -n "collapsible\|LinearTransition" src/components/routines/FolderRow.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Detail reads via `useRoutines()` (reactive; archived routines fall to notFound EmptyState); `MoveRoutineSheet.present(id, folderId?)` stays backward-compatible so tab/workout callers are untouched; no new pure domain logic, hence no new test.
- All 6 items implemented; `bun run check` green (540 pass, 0 fail, lint 0 warnings).
- // TODO(visual): the dropdown menu opens from a zero-size programmatic trigger at the sheet mount point, not pixel-anchored to the ⋯ button — a human should confirm placement on device; likewise confirm the folder expand fade+layout feel.
