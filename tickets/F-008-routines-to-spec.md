# F-008 · Routines to spec: editor blocks and targets, folders, menus, programs, detail

- **Status:** doing
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** F-003, F-006
- **Spec:** `docs/screens/04-routines.md` (all sections), `tickets/T-030`, `T-031`, `T-032`, `T-033` acceptance criteria
- **Estimate:** L

## Goal

A user can create a routine by hand with targets per set, organise routines in folders with the
menus the spec lists, and browse programs with working filters and translated labels. T-031's
acceptance criteria hold for real.

## Context you need

- Commit `2e41e43` wired the picker (`mode=routine` → `addExercises`). The editor still shows the raw
  exercise slug and "{n} sets" with no target UI, although `src/store/routine-editor.ts` already has
  `updateSet`, `setBlockRest`, `setSuperset`, `reorder`.
- `useNavigation().addListener('beforeRemove', …)` from `expo-router` is the unsaved-changes guard
  (`router.addListener` does not exist).
- Files: `src/app/(tabs)/routines.tsx`, `src/app/routine/{edit,[id],programs}.tsx`,
  `src/app/routine/program/[id].tsx`, `src/components/routines/*`, `src/components/ui/DragList.tsx`,
  `src/store/routine-editor.ts`, `src/catalog/programs.ts`, `src/db/repo/routines.ts`.

## Implementation plan

1. Editor (`routine/edit.tsx` → keep under 150 lines by extracting `RoutineBlock`, `TargetRow`,
   `TargetSheet` into `src/components/routines/editor/`)
   - Block: thumbnail (`ExerciseThumb`), resolved name, ⋯ menu (replace, remove, superset, rest,
     note), rows per set: index pill (type W/N/F/D via the same popover as the logger), target cell
     per measure type (fixed / range / duration / distance, `formatTarget`), weight, RPE optional,
     "+ Ajouter une série" (`routines.editor.addSet`).
   - Target sheet: segmented fixed/range, steppers min/max, duration m:ss, distance km; writes through
     `updateSet`.
   - Rest per exercise (`setBlockRest`) via `RestQuickSetSheet`; supersets via `setSuperset`; reorder
     via `DragList` (real drag from F-006); replace via picker `mode=replace`.
   - Validation inline: empty title → error under the field; 0 exercises → the save button disabled.
   - Unsaved guard: `beforeRemove` listener → `confirm()` with `routines.editor.discardTitle/Body`.
2. Routines tab (`routines.tsx`, `FolderRow.tsx`, `RoutineCard.tsx`)
   - Folder row: name, count via `routines.folders.count` (plural keys), chevron spring rotation,
     long-press → menu Renommer / Supprimer (`routines.folders.rename/delete`, delete confirm uses
     `routines.folders.deleteTitle/Body`, routines move to root).
   - Every card has ⋯ (inside folders too). "Déplacer vers un dossier" opens a chooser sheet listing
     folders + "Nouveau dossier".
   - Delete confirm: `routines.confirmDelete.title` with the routine name + body.
   - Section label "MES ROUTINES" via `workout.myRoutines`; `DragList` resync.
3. Programs (`programs.tsx`, `program/[id].tsx`)
   - Filters: goal, level, equipment chips (`routines.programs.filter*`), pre-selected from
     `useSettings` (goal, level, equipment); "Suggérés" section from `suggestPrograms()` then "Tous".
   - Equipment and muscles rendered through `equipment.*` / `muscles.*` keys, never raw enum values.
   - Program page facts row (`routines.programs.pageMeta`), exercise targets via `formatTarget`,
     save → toast `routines.programs.save` with "Voir" action navigating to the new folder.
4. Routine detail (`routine/[id].tsx`): ⋯ menu (edit, duplicate, share, archive, delete), muscles
   caption under the silhouette, superset colour bar on grouped rows, tapping an exercise opens its
   page, sticky "Démarrer la séance" button, active-workout guard dialog (not a toast), locale via
   `useLocale()`.
5. Tests: `src/store/routine-editor.test.ts` (add/update/remove/reorder/superset on the draft),
   `src/catalog/programs.test.ts` extended for `filterPrograms` with equipment and `suggestPrograms`.

## Acceptance criteria

- [ ] Create a routine by hand: add 2 exercises, set a range target 8–12 and a fixed 5 × 60 kg, save, reopen: targets persisted (human + `routines.test.ts` covering `setRoutineExercises` with targets).
- [ ] Leave the editor with changes → discard dialog appears (human).
- [ ] Folder long-press shows Renommer / Supprimer; move-to-folder shows a chooser (human).
- [ ] `grep -rn "\.equipment\b\|\.muscle\b" src/app/routine src/components/routines | grep -v "t(\`" ` shows no raw enum rendering (every label goes through `t()`).
- [ ] `src/app/routine/edit.tsx` and `routines.tsx` under 150 lines.
- [ ] `bun run check` passes with 0 warnings.

## Out of scope

- Share file / deep link (T-034). Start-from-routine placeholders (T-035, done).

## Notes (filled by the implementer)

-
