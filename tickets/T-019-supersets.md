# T-019 · Supersets 3.7: create/break, colour bars, grouped reorder, timer after last

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-014, T-016
- **Spec:** `specs/03-seance-logger.md` §3.3 (menu « Créer / rompre un superset »), §3.7, §3.8 (« Ajouter en superset » from the picker), `specs/13-maquettes-logger.md` §13.2 (« barre superset bleue (4 pt) reliant les blocs 2 et 3 »), `specs/11-design-system.md` §11.2 (cycle supersets → replaced by `SUPERSET` in tokens)
- **Board:** "3.3 Sélecteur d'exercices — mode sélection multiple" (button « Ajouter en superset ») and the logger screens
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

Two or more exercise blocks of the active workout can be linked as a superset. Linked blocks show a
4-pt vertical colour bar on their left edge (one colour per group, cycled from `SUPERSET`), move
together when the workout is reordered, and — when the setting is on — the rest timer only starts
after the last set of the group is validated. Groups can be created from a block's ⋯ menu or from
the picker's « Ajouter en superset », and broken from the menu.

## Context you need

- Data: `workout_exercises.superset_group` (integer or null). Repository `setSuperset(db,
  workoutExerciseIds, group | null)` in `src/db/repo/workouts.ts` (T-003). Group numbers are
  per-workout, allocate `max(existing) + 1`.
- Store: `src/store/active-workout.ts` (T-010) mirrors the tree in memory and persists each mutation
  through the repo. Add store actions here; the UI never calls the repo directly.
- Block UI: `src/components/logger/ExerciseBlock.tsx` (T-012) renders the header + ⋯ menu (a
  `Sheet` from T-002 anchored to the button). Set validation and the timer trigger live in
  `src/components/logger/SetRow.tsx` (T-014) → `completeSet` → `startRestTimer` (T-016).
- Tokens: `SUPERSET` (6 colours at common lightness) in `src/theme/tokens.ts`. Colour is an
  identifier, not a status: always also show the text "Superset" + letter (A, B, C…) in the block
  header for accessibility (spec 11.10 "jamais la seule couleur").
- Settings: `useSettings().supersetRestAfterLastOnly` (default true).
- Reorder screen is T-020; this ticket only guarantees the data invariant (a group is contiguous
  in `position`) and exposes `groupedOrder()` helper so T-020 moves groups as a unit.

## Implementation plan

1. Domain helper `src/domain/supersets.ts` (pure, tested):
   - `nextGroup(blocks: { supersetGroup: number | null }[]) → number`.
   - `groupColour(group: number) → string` = `SUPERSET[(group - 1) % SUPERSET.length]`.
   - `groupLabel(group) → 'A' | 'B' | …`.
   - `normaliseGroups(blocks)`: renumber groups 1..n in order of first appearance, drop groups with
     a single member (returns the patched list) — call after every remove/replace.
   - `isLastInGroup(blocks, blockId) → boolean` and `groupDone(blocks, group, setsByBlock) →
     boolean` (all working sets of every member validated).
   - `contiguousChunks(blocks) → Block[][]` (each superset = one chunk, singles = chunk of one).
2. Store actions in `src/store/active-workout.ts`: `createSuperset(blockIds)`, `addToSuperset(blockId,
   group)`, `breakSuperset(group)`, each calling `setSuperset` then `normaliseGroups` and
   reordering positions so members are contiguous (`reorderWorkoutExercises`).
3. Picker integration: T-013's picker already returns `{ ids, asSuperset }`. In the logger's
   `addExercises` handler, when `asSuperset` and `ids.length ≥ 2`, add the blocks then
   `createSuperset(newBlockIds)`.
4. Block menu (`ExerciseBlock.tsx`): items « Créer un superset » (opens a selection sheet listing
   the other blocks with checkboxes; confirm → `createSuperset([this, ...picked])`), « Ajouter au
   superset A » when other groups exist, « Rompre le superset » when in a group.
5. Visual: in `src/app/logger/index.tsx` list, wrap each contiguous chunk in a `View` with a
   4-pt absolutely positioned left bar spanning from the top of the first block to the bottom of
   the last (`backgroundColor: groupColour(group)`, radius 2). Header pill "Superset A" (micro caps,
   colour dot + text). Blocks inside a chunk have inter-block gap 8 instead of 12.
6. Timer rule: in the set completion path (T-014/T-016), before `startRestTimer`, check
   `settings.supersetRestAfterLastOnly && block.supersetGroup != null && !isLastInGroup(...)` → skip
   the timer. When the last member's set is validated, start the timer using the **max** rest of
   the group members (exercise override or global default).
7. i18n: `workout.superset.create`, `workout.superset.addTo`, `workout.superset.break`,
   `workout.superset.label` ("Superset {{letter}}"), `workout.superset.pickTitle`
   ("Lier avec…"), `workout.superset.confirm` ("Lier ({{count}})") — FR then EN.

## Acceptance criteria

- [x] From a block's ⋯ menu, « Créer un superset » lets me pick one or more other blocks; after confirming, the blocks are adjacent and share a 4-pt colour bar and a "Superset A" pill.
- [x] A second group gets the next colour (`SUPERSET[1]`) and the letter B; colours cycle after six.
- [x] « Rompre le superset » removes the bar and the pill; removing an exercise that leaves a group with one member dissolves the group automatically.
- [x] Picker → select 2 exercises → « Ajouter en superset » adds them already linked.
- [x] With `supersetRestAfterLastOnly` on, validating a set of the first member starts no timer; validating the last member's set starts one. With the setting off, every validation starts the timer.
- [x] `normaliseGroups`, `contiguousChunks`, `isLastInGroup` are unit-tested in `src/domain/supersets.test.ts`.
- [x] `bun run check` passes.

## Out of scope

- The full-screen reorder gesture (T-020) — it must call `contiguousChunks` to move groups as one.
- Supersets inside routines (T-031 reuses `src/domain/supersets.ts` and the same visual).

## Notes (filled by the implementer)

Implemented `supersets.ts` helpers with tests, store `createSuperset`/`breakSuperset`, `ExerciseMenu` pick sheet, `ExerciseBlock` pill with `SUPERSET` colour, `DragList` chunkOf, timer `supersetRestAfterLastOnly` with `isLastInGroup` and max rest, picker superset already handled, `bun run check` 156 pass.


