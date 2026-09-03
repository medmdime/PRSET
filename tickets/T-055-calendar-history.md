# T-055 · Calendar 5.4 + History 5.5 + log a past workout

- **Status:** done
- **Epic:** E4 Home, stats, profile
- **Depends on:** T-052, T-053
- **Spec:** `specs/06-profil-statistiques.md` §6.4, §6.5 · `specs/03-seance-logger.md` §3.10 (2) (editable start date/time), §3.12 · `specs/10-freemium-paywall.md` §10.2 (history is unlimited — and here everything is)
- **Board:** — (list screens; reuse the compact card of T-050 and `MonthCalendar` of T-052)
- **Screen spec:** `docs/screens/06-profile-stats.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

Two pages reachable from the profile shortcuts. **Calendrier**: months stacked vertically, a dot on
each training day sized by volume, swipe/scroll through months, tap a day → the workouts of that day.
**Historique**: every workout grouped by month with a header « Août 2026 — 12 séances · 96 400 kg »,
compact cards, search by title, filter by routine, infinite scroll to the very first workout. Both offer
« Enregistrer une séance passée », which opens the logger with a custom date/time.

## Context you need

- Repo: `calendarDays(db, { from, to })`, `historyByMonth(db, { limit, before })` (T-054 stats),
  `listWorkouts(db, { limit, before, routineId, query })` (T-003), `listRoutines` for the filter.
- `MonthCalendar` (T-052) with `weekStart` from settings; `WorkoutCard` (T-050) — add a `compact`
  variant (title · date · durée · volume · 🏆 n, no exercise lines/photo) in this ticket.
- Logging a past workout: `startWorkout(db, { title, startedAt })` where `startedAt` is chosen by the
  user; the logger (T-012) must treat a workout whose `startedAt` is in the past as **edit-like**: chrono
  frozen at 0 and rest timer disabled (spec 03.12). Add a `mode: 'live' | 'past'` flag to the
  active-workout store (T-010) — if T-024 already introduced `mode: 'edit'`, reuse that mechanism.
- Only one active workout may exist: if one is active, block with a `ConfirmDialog` « Termine ta séance en
  cours d'abord » (Reprendre / Annuler).

## Implementation plan

1. i18n: `calendar.title` « Calendrier », `calendar.dayWorkouts` « {{date}} », `calendar.empty` « Aucune séance ce jour-là. », `history.title` « Historique », `history.monthHeader` « {{month}} — {{count}} séances · {{volume}} », `history.searchPlaceholder` « Rechercher une séance », `history.filterRoutine` « Routine », `history.allRoutines` « Toutes », `history.empty` « Aucune séance ne correspond. », `history.logPast` « Enregistrer une séance passée », `history.pastSheet.title` « Séance passée », `history.pastSheet.date` « Date », `history.pastSheet.time` « Heure de début », `history.pastSheet.start` « Ouvrir le logger », `history.activeBlock` « Termine ta séance en cours d'abord ».
2. `src/app/profile/calendar.tsx`:
   - `FlatList` of months from the current month back to the month of the first workout (from
     `totals`/first `startedAt`), `inverted={false}` with the current month first; each item =
     `MonthCalendar` with `days` from `calendarDays` for that month (fetch per month, cache in a `Map`).
   - Dot intensity: quartiles of that month's `volumeKg` (0–3).
   - Tap day → `Sheet` listing the workouts of the day (compact `WorkoutCard`s) → tap → `/workout/[id]`.
   - Accept `?day=YYYY-MM-DD` to open directly on that day's sheet (from T-054).
   - Footer `Button ghost` « Enregistrer une séance passée » → step 4.
3. `src/app/profile/history.tsx`:
   - Sticky header: `Field` search (debounce 300 ms — this one hits SQLite) + routine filter `Chip` →
     `Sheet` of routines (radio, « Toutes »).
   - `SectionList` with month sections from `historyByMonth` (page 6 months, load more on end),
     header « Août 2026 — 12 séances · 96 400 kg » (`headline` + `caption`), compact cards.
   - When a search query or routine filter is set, switch to `listWorkouts({ query, routineId })` flat
     results (page 20) grouped client-side by month.
   - Empty state + the « Enregistrer une séance passée » footer.
4. `src/components/workout/LogPastWorkoutSheet.tsx`: date picker (default today) + time picker
   (default now − 1 h) + title `Field` (default « Séance passée ») → `startWorkout` with `startedAt`,
   set store `mode = 'past'`, `router.push('/logger')`. Guard against an existing active workout.
5. Wire the shortcuts in `Shortcuts.tsx` (T-053) to `/profile/calendar` and `/profile/history`, and the
   Accueil empty-state secondary CTA (T-050) to the sheet.

## Acceptance criteria

- [ ] Calendar shows a dot on every training day; heavier days have bigger dots; tapping a day lists its workouts and navigates to the detail.
- [ ] Calendar respects `weekStart` (column order) and scrolls back to the month of the first workout.
- [x] History groups by month with correct counts and volume in the user's unit; scrolling loads older months until the first workout.
- [x] Searching « push » filters titles case/accent-insensitively; the routine filter shows only workouts started from that routine.
- [ ] « Enregistrer une séance passée » opens the logger with the chosen start time, chrono frozen and no rest timer; saving it places it at the right date in Accueil, Calendar and History.
- [ ] With an active workout, the past-workout sheet is blocked with the explanatory dialog.
- [x] `bun run check` passes.

## Out of scope

- Year heatmap (spec 06.3 §6 « vue annuelle ») → nice-to-have, use `WeekHeatmap` later. Planning routines on days (V2). Edit past workout internals → T-024.

## Notes (filled by the implementer)

- T-054 is still todo, so `calendarDays`/`historyByMonth` were implemented here with tests; `weeklyStats`/`muscleSplit` still throw for T-054. Past mode reuses the T-024 mechanism (`mode: 'live' | 'edit' | 'past'`, persisted per workout so it survives a kill); timer `start` is now blocked in any non-live mode.
- i18n kept the screen-spec keys (`calendar.monthSummary_*`, `history.monthHeader_*`, `history.filterRoutine: {{title}}`) and added the missing ticket keys; `history.filterRoutine` « Routine » and `history.empty` « Aucune séance ne correspond. » were NOT applied (conflict with the screen spec — ticket wins only on behaviour).
- Search filters client-side with `normalize()` (accent-insensitive) instead of the repo `query` param, whose `toLowerCase().includes()` is not accent-insensitive.
- // TODO(visual): open /profile/calendar — dot sizes per month, day sheet list, tap → /workout/[id], ?day= deep link, weekStart column order, scroll back to first month.
- // TODO(visual): log a past workout end-to-end — chrono frozen at 0, no rest banner, saved session at the right date in Accueil/Calendar/History; and the active-workout blocking dialog (Reprendre/Annuler).
