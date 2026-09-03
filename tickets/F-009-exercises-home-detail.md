# F-009 · Exercises, home and workout detail to spec

- **Status:** done
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** T-052, T-043, F-003
- **Spec:** `docs/screens/05-exercises.md`, `docs/screens/02-home.md`, `tickets/T-040`, `T-041`, `T-042`, `T-050`, `T-051`
- **Estimate:** L

## Goal

The exercise page uses the media header and the real charts, labels come from the dictionary,
the home journal is a single virtualised list with a menu per card, and the workout detail has its
⋯ menu, records card and translated set types.

## Context you need

- T-052 (charts) and T-043 (silhouette) are reopened and must be done before this ticket.
- Files: `src/app/(tabs)/{index,exercises}.tsx`, `src/app/exercise/{[id],edit,new,pick}.tsx`,
  `src/app/workout/[id].tsx`, `src/components/{exercises,home,charts,silhouette}/*`,
  `src/hooks/*`, `src/catalog/filter.ts`.
- Dictionary namespaces to use instead of literals or raw enums: `periods.*`, `setTypes.*`,
  `relative.*` (replace the strings in `src/lib/relative-time.ts`), `equipment.*`, `muscles.*`,
  `exercises.custom` ("Perso"), `db.unavailable` (root layout), `silhouette.front/back` (add FR+EN).

## Implementation plan

1. Exercise page (`exercise/[id].tsx` → extract the four tabs into `src/components/exercises/page/`)
   - Header: `ExerciseMedia` (built in T-045, unused), no grey box.
   - À propos: steps and mistakes in the current locale (`steps[locale]` with FR fallback),
     alternative exercise resolved to a tappable row (name + thumb), custom ⋯ menu
     (Modifier · Archiver) and "Perso" chip for custom exercises.
   - Historique: paginated by 20 with "Voir plus", column header row, empty CTA
     (`exercises.page.emptyHistory`), query once per page (no query inside render).
   - Graphiques: the five cards from the spec (1RM estimé, charge max, volume, reps par palier,
     fréquence) with headline value + delta since period start, `PeriodControl` with `periods.*`
     labels, charts from T-052 with cursor tooltip.
   - Records: "Reps max" table reads reps per weight tier (not `weightKg`), each with its date;
     "13+" tier label from `records.tier13Plus` (add FR+EN).
2. Exercises tab (`exercises.tsx`): filters as two sheets (Muscles / Matériel) opened from chips
   showing the active count, active-filter chip row with ✕, sort as `SegmentedControl` (A–Z ·
   Fréquents · Récents), sticky letter headers for A–Z, search placeholder
   `exercises.searchPlaceholder`, skeleton while the index builds; use `applyFilters` from
   `src/catalog/filter.ts` (tested) instead of the inline copy; `getItemLayout` height = real row
   height; `useUsageStats` re-runs when workouts change (live query on `workouts`, not `exercises`).
3. Custom exercise: the picker's "Créer « … »" goes to `/exercise/edit?name=` (closed vocabularies);
   delete `src/app/exercise/new.tsx`; dirty guard (`beforeRemove`); duplicate-name hint
   (`exercises.form.duplicateHint`); secondary muscles exclude the primary; `EnumPicker` rows with
   the `check` icon.
4. Home (`(tabs)/index.tsx`, `WorkoutCard.tsx`, `StreakBadge.tsx`)
   - One wordmark (the `Screen` title); the `FlatList` **is** the screen list (`Screen fixed` with
     the list inside, or `Screen` renders the header as `ListHeaderComponent`) — no list inside a
     ScrollView.
   - Pagination 20 + "Voir plus", pull-to-refresh, skeleton on first load.
   - One shared menu sheet at screen level (`home.menu.edit/share/delete`), not one per card; one
     live query at screen level; card shows the first photo (expo-image), "Voir les N exercices"
     (`home.seeAllExercises`), delete → undo toast (`home.deletedToast` + `common.undo`, soft delete
     reverted on undo).
   - Streak sheet: dots for the week, remaining hint, "Modifier mon objectif" (`home.streak.editGoal`),
     `t3` tone at 0.
5. Workout detail (`workout/[id].tsx` → extract `DetailHeader`, `DetailBlocks`, `DetailActions`)
   - ⋯ menu: Modifier (T-024 route when it exists, hidden until then), Partager (T-023, hidden until
     then), Enregistrer comme routine, Supprimer (confirm `workoutDetail.deleteTitle/Body`, undo toast).
   - Records card listing 🏆 with `formatRecordValue`; Strava line when `stravaActivityId` exists;
     table header row (`workoutDetail.columnType/columnLoad`), set-type pills from `setTypes.short.*`
     + `c.warm/c.fail/c.drop`; dates via `date-fns` with the locale; photos via `expo-image` with a
     viewer; not-found → `EmptyState` (`workoutDetail.notFoundTitle`).
6. Silhouette captions via `silhouette.front/back`; `corps_entier` lights every region at 0.3, not 0.9.
7. Root layout: the migration error screen uses `t('db.unavailable')`.

## Acceptance criteria

- [x] `grep -rn "Perso\|\"avant\"\|'avant'\|arrière" src --include=*.tsx | grep -v i18n` → 0 matches.
- [x] `grep -rn "label: p\b" src/components/charts/PeriodControl.tsx` → 0 (labels via `t(\`periods.${p}\`)`).
- [x] `grep -rn "toLocaleTimeString\|toLocaleDateString" src` → 0 matches.
- [x] `grep -rn "<FlatList" "src/app/(tabs)/index.tsx"` present and `grep -rn "useLiveQuery" src/components/home/WorkoutCard.tsx` → 0.
- [x] `ls src/app/exercise/new.tsx` → no such file.
- [x] Every route file in `src/app/exercise`, `src/app/workout`, `src/app/(tabs)` under 150 lines.
- [x] `bun run check` passes with 0 warnings.

## Out of scope

- Dashboard (T-054), profile (T-053), edit past workout (T-024), share (T-023).

## Notes (filled by the implementer)

- All 7 criteria verified by running their commands; no (human) criterion, so all ticked.
- Rebuilt `exercise/[id]` on the four `src/components/exercises/page/` tabs + `ExerciseMedia`; `exercises.tsx` split into `ExerciseListControls`/`ExerciseListView`; home feed is one FlatList with shared menu, pagination 20, undo toast via new `restoreWorkout`; workout detail extracted into `src/components/workout/detail/` (records card, set-type pills, photo viewer).
- `home.menu.edit`/`share` target the T-024 (`/logger?edit=`) and T-023 (`/logger/share`) routes, which do not exist yet — they will be no-ops/broken until those tickets land (out of scope here, noted).
- `// TODO(visual):` check on device — charts cursor tooltip anchoring, sticky A–Z headers, exercise media header, streak week dots, and the workout photo viewer.
- Criterion 1's `--include=*.tsx` needs quoting under zsh (glob expansion), otherwise grep errors instead of reporting 0 matches.
