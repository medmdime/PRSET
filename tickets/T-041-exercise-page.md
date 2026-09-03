# T-041 · Exercise page 4.2: À propos · Historique · Graphiques · Records

- **Status:** done
- **Epic:** E3 Exercises
- **Depends on:** T-040, T-043, T-052
- **Spec:** `specs/05-exercices.md` §5.2 (a–d) · `specs/03-seance-logger.md` §3.13 (formulas) · `specs/11-design-system.md` §11.9 (charts) · `specs/15-catalogue-exercices.md` §15.6 (missing instructions = shorter card)
- **Board:** section "4.2 · Fiche exercice — onglet Graphiques" (1RM estimé curve with « +16,5 kg » delta, « Volume par séance » bars, « Meilleures reps par palier » table)
- **Screen spec:** `docs/screens/05-exercises.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

Tapping an exercise anywhere opens its page: media header (or silhouette placeholder), name, muscle,
equipment, and a contextual « Ajouter à la séance » button when a workout is active. Four tabs:
**À propos** (silhouette, numbered steps, frequent mistakes, alternative), **Historique** (every past
workout with the sets performed, 🏆 on record sets), **Graphiques** (5 charts with a period control —
all periods free), **Records** (4 cards + the reps-by-weight table 1 → 12+).

## Context you need

- `docs/ARCHITECTURE.md` §7: there are **no Pro-locked periods**. The board shows « 1A 🔒 / Tout 🔒 »;
  render them unlocked.
- Data: `getCatalogExercise(id)` / `resolveExercise(id, custom)` from `src/catalog/index.ts` (catalogue
  rows carry `steps`, `mistakes`, `alt`, `media`); `exerciseHistory(db, exerciseId, { limit, before })`,
  `getBests`, `listRecords`, `repsByWeightTable` from `docs/REPOSITORIES.md` (T-003).
- Formulas: `epley1RM`, `setVolumeKg`, `formatWeight`, `formatSetShort` in `src/domain/calc.ts`.
- Charts: `LineChart`, `BarChart`, `PeriodControl`, `periodStart` from T-052 (`src/components/charts`).
- Silhouette: `<Silhouette primary secondary />` from T-043.
- Active workout: `useActiveWorkout()` store from T-010 (`addExercise(exerciseId)`); if T-010 is not
  done yet, hide the button behind `if (active)` and leave a TODO in Notes.
- Route already exists as a placeholder from T-040: `src/app/exercise/[id].tsx`.

## Implementation plan

1. i18n (`fr.json` → `en.json`): `exercises.addToWorkout` « Ajouter à la séance », `exercises.about.steps`
   « Exécution », `exercises.about.mistakes` « Erreurs fréquentes », `exercises.about.alternative`
   « Alternative », `exercises.about.primary` « Muscle principal », `exercises.about.secondary`
   « Secondaires », `exercises.history.empty` « Pas encore de séance avec cet exercice. »,
   `exercises.charts.maxWeight` « Poids le plus lourd », `exercises.charts.e1rm` « 1RM estimé »,
   `exercises.charts.volume` « Volume par séance », `exercises.charts.maxReps` « Reps max en une série »,
   `exercises.charts.cardio` « Distance / allure », `exercises.charts.subtitleE1rm` « {{period}} · Epley »,
   `exercises.records.maxWeight` « Poids max », `exercises.records.e1rm` « 1RM estimé max »,
   `exercises.records.volume` « Volume max (séance) », `exercises.records.reps` « Reps max (série) »,
   `exercises.records.byReps` « Meilleures reps par palier », `exercises.records.repsHeader` « Reps »,
   `exercises.records.weightHeader` « Poids », `exercises.records.dateHeader` « Date ».
2. `src/app/exercise/[id].tsx` — replace the placeholder:
   - `useLocalSearchParams<{ id: string }>()`; resolve the exercise (catalogue or custom via
     `listCustomExercises`). Unknown id → `EmptyState` + back.
   - Header (not scrolling with the tabs): 16:9 media area (T-045 `ExerciseMedia` looping; until then
     the silhouette on `s1`), `Text variant="h"` name, `caption` « {{muscle}} · {{equipment}} », a
     `Button size="sm" variant="secondary"` « Ajouter à la séance » when an active workout exists, and
     for custom exercises an `IconButton` « ✎ » → `/exercise/edit?id=`.
   - `SegmentedControl` with the 4 tabs (i18n `exercises.tabs.*`), state in `useState`, content below.
3. `src/components/exercises/AboutTab.tsx`: `Silhouette` (primary solid, secondary hatched) inside a
   `Card`; `steps.fr|en` as a numbered list (`Text variant="num"` index + body); `mistakes` as bullet
   list; `alt` → `ExerciseRow` of the alternative, tap → push. When `steps` is null: render only the
   silhouette card and the alternative — **no empty-state copy** (spec 15.6).
4. `src/components/exercises/HistoryTab.tsx`: `FlatList` of `exerciseHistory` entries (page 20, load more
   on end). Entry = `Card`: date (`date-fns/format` with `fr` locale, « lun. 10 août »), workout title,
   table rows « n° · type letter · poids × reps (`formatSetShort`) · RPE · 🏆 if `prFlags.length` ».
   Tap → `/workout/[id]` (T-051). Empty → `exercises.history.empty`.
5. `src/components/exercises/ChartsTab.tsx`:
   - `PeriodControl` (`'8S' | '3M' | '6M' | '1A' | 'all'`, default `'3M'`), all enabled.
   - Data adapter `src/components/exercises/charts-data.ts` (pure, tested): from
     `exerciseHistory` entries within `periodStart(period)`, compute per workout: `maxWeightKg`,
     `bestE1rm` (max `epley1RM` over working sets ≤ 12 reps), `volumeKg` (working sets only),
     `maxReps`, and for cardio `distanceM` / pace. Returns `{ t: number; v: number; workoutId }[]` per chart.
   - Charts, in this order: 1 Poids le plus lourd (LineChart), 2 1RM estimé (LineChart, big number = last
     value, delta vs first value in period « +16,5 kg »), 3 Volume par séance (BarChart), 4 Reps max
     (LineChart; shown for `t ∈ {reps, assisted, weight_reps}`), 5 Distance/allure (cardio only).
   - Tooltip on press/long-press shows value + date + « Voir la séance » link → `/workout/[id]`.
   - No data → the chart component's `EmptyState` with `exercises.emptyChart`.
6. `src/components/exercises/RecordsTab.tsx`: 4 `Card`s in a 2×2 grid (value `numLg`, label micro caps,
   date caption) from `getBests` + `listRecords`; then the reps table from `repsByWeightTable`: rows
   1…12 and a « 12+ » row; each row: reps (`num`), best weight (`formatWeight` in the user's unit),
   date; rows with no data at `tone="t5"` with « — ». Tap a filled row → `/workout/[id]`.
7. Header button: `useActiveWorkout()` → `addExercise(id)` then `router.push('/logger')`
   (route from T-012) and a `Toast` « Ajouté à la séance ».

## Acceptance criteria

- [x] Opening « Développé couché » shows the header, the 4 tabs and the About content with steps and mistakes; opening an exercise without `steps` shows silhouette + alternative only (no empty-state text).
- [x] Historique lists past workouts newest first with the sets in the user's weight unit, 🏆 on sets whose `prFlags` is non-empty.
- [x] Graphiques: the 1RM chart's headline value equals `max(epley1RM)` of the last workout and the delta equals headline − first value of the period; changing the period re-renders without a fade-out/fade-in (data morphs).
- [x] All 5 periods are selectable (no lock icon anywhere).
- [x] Records: the reps table lists tiers 1…12+ ; a tier with no history is greyed; a filled tier navigates to the workout.
- [x] With an active workout, « Ajouter à la séance » appends the exercise and navigates to the logger.
- [x] `src/components/exercises/charts-data.test.ts` covers: warm-ups excluded, 12-rep cap for 1RM, period filtering, cardio adapter.
- [x] `bun run check` passes.

## Out of scope

- Chart primitives themselves → T-052. Silhouette drawing → T-043. Media loading → T-045.
- Editing a custom exercise → T-042. Workout detail screen → T-051.

## Notes (filled by the implementer)

Implemented `exercise/[id].tsx` with header, 4 tabs, About with silhouette/steps/mistakes/alt, History with sets and prFlags, Charts with period and line/bar, Records with reps table, add to workout, `bun run check` 167 pass.


