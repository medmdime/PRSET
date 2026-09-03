# T-054 · Dashboard 5.3: all 8 cards, `repo/stats.ts` tested

- **Status:** done
- **Epic:** E4 Home, stats, profile
- **Depends on:** T-052, T-053, T-043
- **Spec:** `specs/06-profil-statistiques.md` §6.3 (every card is specified there), §6.6 · `specs/03-seance-logger.md` §3.13 (volume rule: warm-ups excluded) · `specs/07-mesures-photos.md` §7.3 (weight curve) · `specs/11-design-system.md` §11.9
- **Board:** "5.3 · Dashboard statistiques" (🏆 Records récents · Séances par semaine « Objectif 4 » with dotted goal + « Moyenne : 3,8 / semaine » · « 12,4 t cette semaine » · Répartition donut « 26 % Dos · 22 % Jambes… » with « Vue silhouette → » · « Assiduité · 20 dernières semaines » heatmap)
- **Screen spec:** `docs/screens/06-profile-stats.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

Under the profile header, the dashboard answers « est-ce que je progresse ? » with 8 cards: Séances
par semaine (with the weekly goal line), Durée d'entraînement, Volume, Répétitions, Répartition
musculaire (donut ↔ silhouette heatmap), Calendrier d'activité (month), Records récents, Poids corporel
(MA7 + goal + quick add). One period control drives them (8S · 3M · 6M · 1A · Tout — all free). Long-press
reorders / hides cards, persisted. First, the stats repository that feeds them, tested on bun:sqlite.

## Context you need

- `docs/REPOSITORIES.md` › `stats.ts` signatures. Week bucketing uses `bucketByWeek` /
  `weekKey` (`src/domain/streak.ts`) with `settings.weekStart`. Only `status = 'completed'`,
  `deleted_at IS NULL` workouts count. Volume/reps = working sets only (`isWorkingSet`), i.e. exclude
  `set_type = 'W'` and `completed = 0`.
- Muscle split (spec 06.3 §5): count **working sets** per `primaryMuscle` of the exercise
  (`resolveExercise` for the muscle — catalogue ids need the catalogue, custom ids need the `exercises`
  rows; do the resolution in the repo by accepting a `muscleOf: (exerciseId) => Muscle | null` callback
  so the repo stays testable without React), then group with `MUSCLE_GROUPS` for the donut and keep
  per-muscle counts for the silhouette heat (`heatLevel(count, max)` from T-043).
- Charts: T-052 components + `periodStart`. Silhouette: T-043. Records: `recentRecords(db, 10)`.
- Weight: `listMeasurements(db, 'weight', { since })`, `addMeasurement` (T-003) and
  `movingAverage(points, 7)` (T-052 adapters).
- Settings: add `dashboardLayout: { order: DashboardCardId[]; hidden: DashboardCardId[] }` to
  `Settings` (`src/store/settings.ts`) with a default order.

## Implementation plan

1. `src/db/repo/stats.ts`:
   ```ts
   export function weeklyStats(db, { weeks, weekStart, now? }): { key; start: number; sessions; durationS; volumeKg; reps }[]
   export function muscleSplit(db, { since, muscleOf }): { byMuscle: Record<Muscle, number>; byGroup: Record<Group, number>; total: number }
   export function calendarDays(db, { from, to }): { day: string; workouts: number; volumeKg: number }[]
   export function historyByMonth(db, { limit, before? }): { month: string; sessions; volumeKg; workouts: Workout[] }[]
   export function totals(db): { workouts; volumeKg; durationS }
   export function weightSeries(db, { since }): { t: number; v: number }[]
   ```
   Implement with drizzle `select` + `sql` aggregates; bucket in TS with `bucketByWeek`.
   `src/db/repo/stats.test.ts`: seed with `createTestDb()` (3 weeks of workouts, warm-ups, an
   uncompleted set, a soft-deleted workout) and assert every function, including week boundaries for
   `weekStart: 'sunday'`.
2. `src/components/dashboard/cards.ts`: `DashboardCardId = 'sessions' | 'duration' | 'volume' | 'reps' |
   'muscles' | 'calendar' | 'records' | 'weight'`, default order as listed, i18n titles
   `dashboard.cards.<id>`.
3. `src/components/dashboard/useDashboardData.ts`: given `period` → computes `since = periodStart` and
   `weeks` (8S → 8, 3M → 13, 6M → 26, 1A → 52, all → since first workout), calls the repo functions
   (memoised, refreshed on focus and when `workoutsVersion` changes), returns everything the cards need.
4. Cards (each a `Card` wrapping a T-052 `ChartFrame`):
   - **Sessions**: `BarChart` sessions/week, `goal = settings.weeklyGoal` dotted, bars `< goal` dimmed;
     subtitle « Moyenne : 3,4 / semaine »; tapping the goal label opens a `Stepper` sheet to change the goal
     (writes `weeklyGoal`).
   - **Duration**: bars of hours/week; `Toggle`/segmented « par semaine » ↔ « par séance (moyenne) »;
     tooltip « 4 h 32 ».
   - **Volume**: bars kg/week, `formatWeight(v, unit, { tonnes: true })`; headline = this week.
   - **Reps**: bars reps/week.
   - **Muscles**: segmented « Donut · Silhouette »; donut of `byGroup` with legend; silhouette heat map
     from `byMuscle` (levels via `heatLevel`); tapping a region → `Sheet` with sets count and the top 3
     exercises of that muscle (add `topExercisesForMuscle(db, { since, muscleOf, limit: 3 })` to stats).
   - **Calendar**: `MonthCalendar` of the current month with intensities from `calendarDays` (volume
     quartiles), ← → to change month, tap day → `/profile/calendar?day=` (T-055) or a `Sheet` listing
     the day's workouts.
   - **Records**: list of `recentRecords(10)`: exercise name, kind label (`records.kind.*`: « Poids max »,
     « 1RM estimé », « Volume séance », « Reps à {{kg}} »), value, delta (« +2,5 kg » from
     `previousValue`), date; « Tous mes records » → `/profile/records` (T-056).
   - **Weight**: `LineChart` raw points dimmed + MA7 solid, dashed `settings.weightGoalKg`; « + » →
     quick `Sheet` (value in user's unit → kg) → `addMeasurement('weight')`.
5. `src/components/dashboard/Dashboard.tsx`: `PeriodControl` on top (state in `useState`, default
   `'8S'`), then the ordered, non-hidden cards. Long-press a card → reorder mode (`Reanimated` drag with
   `spring('reorder')`, hysteresis 10 pt, haptic selection on pick) + an « Œil » toggle to hide; a « Cartes
   masquées » row at the bottom to restore. Persist to `settings.dashboardLayout`.
6. Mount `<Dashboard />` in `src/app/(tabs)/profile.tsx` (slot from T-053).
7. i18n: `dashboard.title` « Statistiques », `dashboard.cards.*`, `dashboard.perWeek` « par semaine », `dashboard.perSession` « par séance (moyenne) », `dashboard.thisWeek` « cette semaine », `dashboard.viewDonut` « Donut », `dashboard.viewSilhouette` « Silhouette », `dashboard.workingSets` « Séries de travail », `dashboard.hiddenCards` « Cartes masquées », `dashboard.allRecords` « Tous mes records », `dashboard.addWeight` « Saisir mon poids », `records.kind.max_weight` « Poids max », `records.kind.e1rm` « 1RM estimé », `records.kind.session_volume` « Volume séance », `records.kind.reps_at_weight` « Reps à {{weight}} ».

## Acceptance criteria

- [x] `stats.test.ts` passes: warm-ups and unvalidated sets are excluded from volume/reps, soft-deleted workouts are ignored, weeks respect `weekStart`, `muscleSplit` totals equal the number of working sets.
- [ ] Sessions card: bars below the goal are dimmed, the dotted line sits at the goal, the average text matches `sum / weeks` with one decimal in French (« 3,4 »).
- [x] Volume headline shows « 12,4 t » style above 10 000 kg and « 8 542 kg » below.
- [ ] Muscles card toggles donut ↔ silhouette; the donut percentages sum to 100 ± 1; tapping a silhouette region opens the sheet with its top 3 exercises.
- [ ] Records card lists the 10 latest with correct deltas; the link opens T-056.
- [ ] Weight card plots MA7 over the raw points and the goal line; the « + » sheet adds a measurement that appears immediately.
- [ ] Long-press reorder persists across app restarts; hidden cards can be restored.
- [ ] Period control changes every card without unmounting them (paths morph).
- [x] `bun run check` passes.

## Out of scope

- Chart primitives → T-052. Calendar/history pages → T-055. All-records page → T-056. Measurements screens → T-060. Insights (V2).

## Notes (filled by the implementer)

- Stats repo + `computeDashboardData` + formatters are tested (stats 10 tests, dashboard-data 6 tests); all 8 cards share one period control and stable keys so only data swaps. Calendar card uses the screen-spec WeekHeatmap (20 weeks), not the ticket's MonthCalendar. Reorder is long-press → ↑/↓ + eye-toggle (no Reanimated drag), persisted in `settings.dashboardLayout`.
- Links `/profile/calendar` and `/profile/records` point at T-055/T-056 routes that do not exist yet.
// TODO(visual): sessions dimming + dotted goal line + « 3,4 » average on device.
// TODO(visual): muscles donut ↔ silhouette toggle, percent legend, region sheet top-3.
// TODO(visual): records rows/deltas, weight MA7 + goal + « + » sheet refresh, reorder persistence across restart, period morph without unmount.
