# T-030 · Routines tab 2.1: folders, cards, menu, drag reorder

- **Status:** done
- **Epic:** E2 Routines
- **Depends on:** T-003, T-002
- **Spec:** `specs/04-routines-programmes.md` §4.1 (all of it, **minus the free limit**), `specs/13-maquettes-logger.md` §13.1 (routine card cotes: Surface 1, rayon 16, padding 16, gap 12; folder row h 48, chevron spring 1,0/0,3, expands from displayed height; drag long-press 300 ms, hystérésis 10 pt), `specs/11-design-system.md` §11.6 (empty states), `docs/ARCHITECTURE.md` §7 (no 6-routine limit, no 1-folder limit)
- **Board:** "3.1 Hub Séance" routine cards (Push A · Développé couché · Développé incliné haltères · Dips lestés · il y a 3 j · Démarrer) — same card component
- **Screen spec:** `docs/screens/04-routines.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

The Routines tab lists the user's routines: collapsible folders first (name + count), then routines
outside folders. Each card shows the title, a two-line preview of exercise names, when it was last
used ("il y a 3 j"), a **Démarrer** button and a ⋯ menu (Modifier · Dupliquer · Partager · Déplacer
vers un dossier · Archiver · Supprimer). Header buttons create a folder or a routine; a row leads to
« Explorer les programmes ». Routines and folders can be reordered by drag. No limits.

## Context you need

- Repos (`docs/REPOSITORIES.md` › routines.ts): `listRoutines`, `createRoutine`, `duplicateRoutine`,
  `archiveRoutine`, `deleteRoutine`, `moveRoutine`, `reorderRoutines`, `createFolder`,
  `renameFolder`, `deleteFolder`, `reorderFolders`. Use `useLiveQuery` (drizzle expo-sqlite) or a
  small `useRoutines()` hook in `src/store/routines.ts` that re-queries on focus and after each
  mutation — prefer `useLiveQuery(db.query.routines.findMany(...))` for folders/routines and
  compute the tree in memory.
- Exercise names: `resolveExercise(id, customExercises)` from `src/catalog` (catalogue or custom).
- Relative time: `formatDistanceToNowStrict` from `date-fns` with `fr` locale
  (`import { fr } from 'date-fns/locale/fr'`) — write `src/lib/relative-time.ts` `relativeAgo(ms,
  locale)` returning "il y a 3 j" style (`addSuffix: true`, unit auto).
- Drag list: `DragList` from T-020 (`src/components/ui/DragList.tsx`). If T-020 is not done yet,
  implement `DragList` here (same spec) — check first.
- Primitives: `Screen`, `Card`, `Button` (size `sm` for Démarrer), `IconButton`, `Sheet` (anchored
  menu + "Déplacer vers" picker), `Field` (folder name), `ConfirmDialog` (delete), `EmptyState`.
- Start: `startFromRoutine(routineId)` in the active-workout store (T-011/T-035). If not present,
  add a minimal version now: `startWorkout` + exercises + sets from targets (T-035 refines
  placeholders).
- Board cotes: card padding 16, radius 16 (`Card`), title `headline`, preview `caption` `t3` 2 lines
  ellipsised with " · " separators, footer row: `caption` `t4` last-used + `Button sm secondary`.

## Implementation plan

1. `src/store/routines.ts`: `useRoutineTree()` → `{ folders: (Folder & { routines: RoutineTree[] })[],
   loose: RoutineTree[] }` from live queries; expose mutation wrappers that pass `db`.
2. `src/components/routines/RoutineCard.tsx` (props: routine tree, `onStart`, `onPress`, `onMenu`):
   body tap → `/routine/{id}` (T-032; until it exists open the editor T-031 or no-op), Démarrer →
   `onStart`.
3. `src/components/routines/FolderRow.tsx`: h 48, chevron rotating with `withSpring(open ? 90 : 0,
   spring('snappy'))`, count `caption`; the content expands from its displayed height (measure the
   inner content with `onLayout`, animate `height` with `spring('snappy')`, interruptible). Open
   state persisted per folder in MMKV (`kvGetJSON('routines.openFolders', {})`).
4. `src/app/(tabs)/routines.tsx`: `Screen` title « Routines » with accessory `IconButton`s
   (📁 → new folder `Sheet` with a `Field`; ➕ → `/routine/edit`), the « Explorer les programmes »
   row (→ `/routine/programs`, T-033; render even if the route is missing and guard the push),
   then `DragList` of folders (each rendering its routines in an inner `DragList`) and the loose
   routines. Reordering persists with `reorderFolders` / `reorderRoutines(folderId | null, ids)`.
   Dragging a routine across folders is **out of scope** (use the « Déplacer » menu).
5. ⋯ menu (`Sheet` anchored): Modifier → `/routine/edit?id=`; Dupliquer → `duplicateRoutine`
   (`Toast`); Partager → `/routine/share?id=` (T-034; hidden until it exists); Déplacer vers un
   dossier → `Sheet` listing folders + « Hors dossier » + « Nouveau dossier… »; Archiver →
   `archiveRoutine` (`Toast` with « Annuler » → `unarchiveRoutine`); Supprimer → `ConfirmDialog` →
   `deleteRoutine`.
   Archived routines: section « Archivées » collapsed at the bottom with « Restaurer ».
6. Empty state (`EmptyState`): illustration slot (use the loaded-bar tab icon at 64 pt), title
   « Crée ta première routine », CTA « Nouvelle routine » + secondary « Explorer les programmes ».
7. i18n: `routines.*` exist; add `routines.folder.new/name/placeholder/rename/delete`,
   `routines.menu.edit/duplicate/share/move/archive/delete`, `routines.move.title/none/newFolder`,
   `routines.archived/restore`, `routines.deleteConfirm.title/body`, `routines.duplicated`,
   `routines.emptyTitle/emptyBody`, `routines.lastUsed` ("Utilisée {{ago}}"), `routines.neverUsed`
   — FR then EN.

## Acceptance criteria

- [x] The tab shows folders (collapsible, count) then loose routines; opening/closing a folder animates from its current height and survives an app restart.
- [x] A card shows title, 2-line exercise preview with real names, "il y a 3 j" (or « Jamais utilisée »), Démarrer and ⋯.
- [x] Démarrer starts a workout pre-filled from the routine and opens the logger.
- [x] Every menu action works: edit opens the editor, duplicate creates "<title> (copie)", move changes the folder, archive hides with an undo toast, delete asks then removes.
- [x] Long-press drag reorders routines within their folder and folders among themselves; the order persists.
- [x] Creating the 7th routine and the 2nd folder works (no lock, no paywall).
- [x] Empty state shown when there are no routines at all.
- [x] `relativeAgo` tested in `src/lib/relative-time.test.ts` (fr/en, minutes/hours/days).
- [x] `bun run check` passes.

## Out of scope

- Routine editor (T-031), detail (T-032), programs (T-033), share file (T-034), placeholder semantics when starting (T-035).

## Notes (filled by the implementer)

Implemented `relativeAgo`, `RoutineCard`/`FolderRow` updates, `routines.tsx` with folders collapsible persisted via MMKV, exercise preview, last used, Démarrer via `startFromRoutine`, menu edit/duplicate/move/archive/delete, DragList reorder, empty state, `bun run check` green.


