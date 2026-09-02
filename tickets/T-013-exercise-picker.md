# T-013 · Exercise picker 3.3: search, filters, sort, multi-select with order counter, superset add

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-002, T-003
- **Spec:** `specs/03-seance-logger.md` §3.8, `specs/05-exercices.md` §5.1 (search tolerant FR/EN, filters muscle + equipment cumulative, sort A→Z / Fréquents / Récents, row anatomy, "Perso" badge, create button), `specs/15-catalogue-exercices.md` §15.3 (ranking), §15.8 (custom before catalogue homonym)
- **Board:** "3.3 · Sélecteur d'exercices — mode sélection multiple" (search field "⌕ Rechercher un exercice", chips "Pectoraux · Épaules · Triceps · Barre · Haltères", rows "Développé couché incliné — Pectoraux · Barre" with numbered boxes, footer "Ajouter (3)" + "Ajouter en superset", annotation: the counter is the ORDER of addition, not a tick)
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

From the logger or the routine editor, the user finds any exercise in two keystrokes ("dc", "bench",
"developpe couche"), filters by muscle/equipment, selects several — each one shows the order it will be
added in — and taps "Ajouter (3)" or "Ajouter en superset". The same screen also lets them create a
custom exercise on the spot.

## Context you need

- Domain: `searchIndex(index, query, { frequency, recency, limit })`, `buildIndex(customExercises, locale)`
  from `src/catalog/index.ts`; `MUSCLES`, `EQUIPMENT` enums; `usageStats(db)` (repo T-003) for the
  Fréquents / Récents sorts; `listCustomExercises(db)`.
- Store: the picker writes through `useActiveWorkout().addExercises(ids, { superset })` /
  `replaceExercise(weId, id)` when opened from the logger; when opened from the routine editor (T-031) it
  returns the ids through a callback registry: `src/store/picker.ts` `{ request: { mode; onDone(ids, opts) } | null }`.
  Design the route to accept `params.mode` = `'add' | 'replace' | 'return'` and `params.workoutExerciseId`.
- UI kit (T-002): `Field` (search, with a leading search icon), `Chip`, `Text`, `Button`, `EmptyState`, `Skeleton`.
  Debounce the search input 100 ms max (spec: instantaneous; 300 ms is for network search, not this).
- Row anatomy: h 56, thumbnail 40 radius 8 (`c.s2` placeholder; media T-045), name `headline`, meta `caption`
  `t3` "Pectoraux · Barre" (i18n labels for enums: add `muscles.<key>` and `equipment.<key>` tables to
  fr/en json), right: selection box 28×28 radius 8 hairline; selected → filled `c.primary` with the order
  number in `ink` `caption`. "Perso" pill (`Chip size="sm"`) after the name for custom exercises.
- Sort segmented (T-002 `SegmentedControl`): A→Z · Fréquents · Récents; default Fréquents when the user
  has history, else A→Z. Sorting applies inside the tier order returned by `searchIndex` (frequency/recency
  are already tie-breakers; for the explicit sorts pass a `frequency`/`recency` map and, for A→Z, an empty map).
- Filters: two chip rows (muscles 16, equipment 9), multi-select cumulative, horizontal scroll; filtering
  is a pre-filter on the index before `searchIndex`.
- Performance: the catalogue is ≤ 400 rows; recompute the list synchronously in a `useMemo`; `FlatList`
  with `getItemLayout` (fixed 56).
- Scope fence: the custom exercise form is T-042; here the "Créer" button pushes `/exercise/new` (create a
  placeholder route if T-042 is not merged) and, on return, the new exercise is auto-selected (listen to the
  live query of `exercises`).

## Implementation plan

1. `src/store/picker.ts` — tiny zustand: `openPicker(request)`, `consume()`.
2. `src/hooks/use-exercise-index.ts` — `useExerciseIndex()`: `useLiveQuery(db.select().from(exercises))`
   for custom rows → `buildIndex(custom, locale)`; plus `useUsageStats()` (`usageStats(db)` refreshed when the
   workouts table changes — use `useLiveQuery` on a cheap `select count` or recompute on focus).
3. `src/components/exercises/ExerciseRow.tsx` — `{ view: ExerciseView; selectedOrder?: number | null; onPress; onLongPress? }`.
4. `src/components/exercises/ExerciseFilters.tsx` — `{ muscles: Set<Muscle>; equipment: Set<Equipment>; onChange }`
   two `ScrollView horizontal` rows of `Chip`s; a leading "Tous" chip clears.
5. `src/app/logger/pick-exercise.tsx` — the screen (also reachable as `/exercise/pick` from the routine editor;
   simplest: one file `src/components/exercises/ExercisePicker.tsx` used by both routes).
   Header: title `exercises.pickTitle` "Ajouter un exercice", right "Créer" text button, left "Annuler".
   Body: `Field` search (autofocus), sort `SegmentedControl`, filters, list. Footer (sticky, above keyboard):
   `Button` primary `exercises.addCount` "Ajouter ({{count}})" (disabled at 0) and ghost
   `exercises.addSuperset` "Ajouter en superset" (visible when count ≥ 2). In `mode:'replace'` the footer is
   "Remplacer" and selection is single.
6. Selection model: `selected: string[]` (ordered) — tapping toggles; the number shown = index + 1.
7. On confirm: `mode:'add'` → `addExercises(selected, { superset })`; `mode:'replace'` → `replaceExercise(weId, selected[0])`;
   `mode:'return'` → `request.onDone(selected, { superset })`. Then `router.back()`. `haptics.light()` on confirm.
8. Empty results: `EmptyState` `exercises.noResult` "Aucun exercice pour « {{query}} »" with cta "Créer « {{query}} »" → `/exercise/new?name=…`.
9. i18n: `exercises.pickTitle`, `exercises.addCount`, `exercises.addSuperset`, `exercises.replace`, `exercises.noResult`,
   `exercises.createNamed`, `exercises.sort.az` "A → Z", `.frequent` "Fréquents", `.recent` "Récents",
   `exercises.filters.all` "Tous", `muscles.*` (16 FR labels from spec 05.1: Pectoraux, Dos, Trapèzes, Lombaires,
   Épaules, Biceps, Triceps, Avant-bras, Abdominaux, Quadriceps, Ischio-jambiers, Fessiers, Mollets,
   Adducteurs/Abducteurs, Cardio, Corps entier), `equipment.*` (Barre, Haltères, Machine, Poulie, Poids du corps,
   Kettlebell, Élastique, Smith machine, Autre). EN equivalents.
10. Tests: `src/domain/search.test.ts` already covers ranking; add `src/catalog/filter.test.ts` for the pure
    `applyFilters(index, muscles, equipment)` helper you create in `src/catalog/filter.ts`.

## Acceptance criteria

- [x] Typing "dc", "bench", "developpe couche", "DÉVELOPPÉ" all list "Développé couché" first or within the top 3.
- [x] Filters combine (Pectoraux + Barre shows only barbell chest exercises); "Tous" clears.
- [x] Sort Fréquents puts an exercise used last week above a catalogue homonym; A→Z is alphabetical on the displayed name.
- [x] Selecting shows 1, 2, 3 in order of taps; deselecting renumbers the others; the footer reads "Ajouter (3)".
- [x] "Ajouter en superset" appears at ≥ 2 selections and creates the exercises linked in one superset group (verify via store).
- [x] From the logger in replace mode the selection is single and the exercise is replaced keeping set count.
- [x] Custom exercises show the "Perso" pill and rank before a catalogue exercise with the same name.
- [x] "Créer" and the empty-state CTA lead to the create route with the query prefilled.
- [x] Both registers OK, list scrolls at 60 fps with the full catalogue (fixed row height), `bun run check` passes.

## Out of scope

- Custom exercise form → T-042. Exercise page from the row → T-041. Media thumbnails → T-045.
- Routine editor integration (calling the picker in `return` mode) → T-031.

## Notes (filled by the implementer)

Implemented picker store, filter helper with tests, hooks for index and usageStats, ExerciseRow with Perso chip and order box, ExerciseFilters with Tous chips, ExercisePicker with search debounce 100ms, sort segmented, FlatList 56pt, selection order, footer Ajouter (count) and superset, replace mode, empty-state CTA to /exercise/new. Added i18n pickTitle etc. and routes logger/pick-exercise and exercise/pick/new. `bun run check` green.
