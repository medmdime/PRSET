# T-040 · Exercises tab 4.1: unified index, search, filters, sort, Perso badge

- **Status:** done
- **Epic:** E3 Exercises
- **Depends on:** T-003, T-002
- **Spec:** `specs/05-exercices.md` §5.1 · `specs/15-catalogue-exercices.md` §15.3, §15.8 · `specs/11-design-system.md` §11.6 (chips, empty states)
- **Board:** section "3.3 · Sélecteur d'exercices — mode sélection multiple" (same row anatomy, without the selection counter)
- **Screen spec:** `docs/screens/05-exercises.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

The Exercices tab lists every exercise the user can log — the ~300 catalogue exercises plus their own
custom ones — in one list. Typing in the search field filters instantly (no debounce, in memory),
tolerating accents, typos and English gym words ("bench" finds « Développé couché »). Chips filter by
muscle group and equipment (cumulative). A sort control offers A→Z · Fréquents · Récents. Custom
exercises carry a « Perso » badge and rank before a catalogue homonym. A ➕ button opens the custom
exercise form (T-042). Tapping a row opens the exercise page (T-041).

## Context you need

- `src/catalog/index.ts`: `buildIndex(customExercises, locale)` returns `ExerciseView[]` (catalogue ∪
  custom, custom first); `searchIndex(index, query, { frequency, recency, limit })` ranks with
  `src/domain/search.ts` tiers. Do not write another search.
- `src/db/repo/exercises.ts` (T-003): `listCustomExercises(db)` and `usageStats(db)` →
  `{ frequency, recency }` keyed by exercise id.
- `src/domain/enums.ts`: `MUSCLES` (16) and `EQUIPMENT` (9) — the only allowed filter values.
- Primitives from T-002: `Chip`, `Field` (search variant), `SegmentedControl` or a `Sheet` for the sort,
  `EmptyState`, `IconButton`. `Screen`, `Text`, `Card` exist in `src/components/ui`.
- Live data: wrap the custom-exercise query in `useLiveQuery` from `drizzle-orm/expo-sqlite` so a new
  custom exercise appears without a manual refresh.
- Selection mode (multi-select for the logger / routine editor) is **T-013**, not this ticket. Build the
  row component so T-013 can reuse it with a `selected`/`order` prop later.

## Implementation plan

1. `src/i18n/fr.json` + `en.json`: add `muscles.<key>` for the 16 muscles (FR: Pectoraux, Dos, Trapèzes,
   Lombaires, Épaules, Biceps, Triceps, Avant-bras, Abdominaux, Quadriceps, Ischio-jambiers, Fessiers,
   Mollets, Adducteurs/Abducteurs, Cardio, Corps entier) and `equipment.<key>` for the 9 (Barre, Haltères,
   Machine, Poulie, Poids du corps, Kettlebell, Élastique, Smith machine, Autre), plus
   `exercises.sort.az` « A → Z », `exercises.sort.frequent` « Fréquents », `exercises.sort.recent`
   « Récents », `exercises.filters.muscle` « Muscle », `exercises.filters.equipment` « Matériel »,
   `exercises.empty` « Aucun exercice ne correspond. », `exercises.emptyCreate` « Créer « {{query}} » ».
2. `src/store/exercise-index.ts` — hook `useExerciseIndex()`:
   - `useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)))` → custom rows;
   - `useMemo(() => buildIndex(rows, locale), [rows, locale])`;
   - `usageStats(db)` loaded once on mount and refreshed when the screen focuses (`useFocusEffect`).
   - Returns `{ index, frequency, recency, isReady }`.
3. `src/components/exercises/ExerciseRow.tsx` — height 56, `Card`-less row on a hairline separator:
   thumbnail tile 40×40 radius 12 (placeholder: initials of the name on `s2`; real media is T-045),
   `Text variant="headline"` name, `Text variant="caption" tone="t3"` « {{muscle}} · {{equipment}} »,
   `Perso` badge (micro caps on `s2` pill) when `isCustom`. Props: `exercise: ExerciseView`,
   `onPress`, `right?: ReactNode` (T-013 will pass the order counter). `accessibilityLabel` =
   « {{name}}, {{muscle}} ».
4. `src/components/exercises/ExerciseFilters.tsx` — horizontal scroll of `Chip`s: first the muscle chips
   (multi), then equipment chips (multi). Selected chips are filled (`primary` background, `ink` text).
   Props: `muscles: Muscle[]`, `equipment: Equipment[]`, `onChange`.
5. `src/components/exercises/useExerciseFilters.ts` — pure filtering + sorting hook:
   `applyFilters(index, { query, muscles, equipment, sort, frequency, recency })`:
   - query → `searchIndex(index, query, { frequency, recency })` (already ranked);
   - then filter by `primaryMuscle ∈ muscles` (or `secondaryMuscles` overlap) and `equipment ∈ equipment`;
   - sort `az` = `localeCompare` on `name` (fr); `frequent` = `frequency desc, name`; `recent` =
     `recency desc, name`. When `query` is non-empty and sort is `az`, keep the search ranking (do not
     re-sort alphabetically — spec 15.3 c).
   Put `applyFilters` in `src/components/exercises/filters.ts` (pure) and test it.
6. `src/app/(tabs)/exercises.tsx`:
   - `Screen fixed title={t('exercises.title')}` with accessory `IconButton` « + » → `router.push('/exercise/edit')`.
   - `Field` search (placeholder `t('common.search')`, clear button, `autoCorrect={false}`).
   - `ExerciseFilters` + a sort `Chip` that opens a `Sheet` with the 3 sort options (radio rows).
   - `FlatList` (`keyExtractor = id`, `getItemLayout` with 56 pt rows, `initialNumToRender 20`,
     `keyboardShouldPersistTaps="handled"`) of `ExerciseRow`; `onPress` → `router.push(\`/exercise/${id}\`)`.
   - Empty: `EmptyState` with `exercises.empty` and a CTA `exercises.emptyCreate` (prefills the name in
     T-042 via `router.push({ pathname: '/exercise/edit', params: { name: query } })`).
   - Skeleton rows while `!isReady`.
7. Register nothing in `_layout.tsx`: expo-router discovers `src/app/exercise/[id].tsx` and
   `src/app/exercise/edit.tsx` automatically (they are created by T-041 / T-042; until then push to a
   placeholder file `src/app/exercise/[id].tsx` that renders the id — T-041 replaces it).

## Acceptance criteria

- [x] Typing `developpe couche`, `dévelopé couché`, `bench`, `dc` each shows « Développé couché » in the first 3 rows.
- [x] Selecting the chip « Pectoraux » then « Haltères » shows only dumbbell chest exercises; deselecting restores the list.
- [x] Sort « Fréquents » puts the exercise with the highest `usageStats().frequency` first; « Récents » the most recently used first; « A → Z » is alphabetical in French collation.
- [x] A custom exercise appears with the « Perso » badge and, on a homonym search, above the catalogue one.
- [x] Creating a custom exercise (T-042) makes it appear in the list without leaving the tab (live query).
- [x] Empty result shows the CTA « Créer « … » » which opens the form with the name prefilled.
- [x] Every row has an accessibility label; the search field is focusable with VoiceOver.
- [x] `src/components/exercises/filters.test.ts` covers: query ranking preserved, cumulative chips, the 3 sorts.
- [x] `bun run check` passes.

## Out of scope

- Multi-select / order counter / « Ajouter (3) » → T-013.
- Exercise page tabs → T-041. Custom exercise form → T-042. Thumbnails/GIFs → T-045.
- Extending the catalogue data → T-044.

## Notes (filled by the implementer)

Implemented `exercises.tsx` with search via `searchIndex`, muscle/equipment chips, sort A-Z/frequent/recent, live query, `ExerciseRow` with Perso badge, empty CTA, `bun run check` 167 pass.


