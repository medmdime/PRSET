# T-050 · Accueil = journal: streak header + sheet, own workout cards, empty states, ad slot

- **Status:** done
- **Epic:** E4 Home, stats, profile
- **Depends on:** T-003, T-002, T-021
- **Spec:** `specs/02-accueil-feed.md` §2.1, §2.2, §2.7 — **adapted** (no social: `docs/ARCHITECTURE.md` §7) · `specs/06-profil-statistiques.md` §6.6 (streak definition) · `specs/11-design-system.md` §11.6 (carte séance, empty states)
- **Board:** feed card anatomy is not on the board; use the "Résumé" section chips (Durée · Volume · Records) and `design/ds-components-core.mjs` « Cartes › Séance (feed) »
- **Screen spec:** `docs/screens/02-home.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

The Accueil tab is the user's training journal: the PRSET wordmark, the 🔥 streak with a sheet
explaining it and showing the week's progress (« 2/4 séances cette semaine »), then their own
completed workouts as cards, newest first, infinite scroll by 20. Each card shows title, relative time,
stat chips (⏱ durée · 🏋️ volume · 🏆 records if > 0), up to 3 exercise lines (« 4 × Développé couché »),
the first photo, and a ⋯ menu (Partager / Modifier / Supprimer). Tap → workout detail (T-051). Empty
states invite the first workout. A banner ad slot sits after the 3rd card — never above the fold.

## Context you need

- There is **no feed of other users, no likes, no comments, no notifications bell, no user search**.
  Keep the header to: wordmark left, 🔥 streak right. (Spec 02.1's 🔍 and 🔔 are gone.)
- Repo (T-003): `listWorkouts(db, { limit: 20, before })` (completed only, newest first),
  `getWorkout(db, id)` for the exercise preview (or add a light `listWorkoutsWithPreview` that returns
  the first 3 exercise ids + set counts per workout — prefer this; add it to `workouts.ts` and to
  `docs/REPOSITORIES.md`), `deleteWorkout`.
- Streak: `computeStreak(times, settings.weeklyGoal, now, settings.weekStart)` and
  `currentWeekProgress(...)` from `src/domain/streak.ts`; times = `startedAt` of completed workouts
  (query the last ~2 years only: `since` param).
- Names: `resolveExercise(id, customRows)` from `src/catalog/index.ts`.
- Format: `formatDurationHuman`, `formatWeight(kg, unit)` (`src/domain/calc.ts`); relative time with
  `date-fns/formatDistanceToNowStrict` + `fr` locale (« il y a 2 h »).
- Primitives (T-002): `Sheet`, `IconButton`, `Chip` (static variant), `EmptyState`, `Skeleton`,
  `ConfirmDialog`, `Toast`.
- No ads anywhere. The only "promotional" element is the dismissible Support card from T-091
  (shown after 10 completed workouts); leave a `{/* <SupportCard /> — T-091 */}` marker after the 3rd card.
- The active workout banner (T-018) overlays every tab; add bottom padding so the last card clears it.

## Implementation plan

1. i18n: `home.streakTitle` « Ta série », `home.streakBody` « Semaines consécutives où tu atteins ton objectif de {{goal}} séances. », `home.streakWeeks_one` « {{count}} semaine » / `home.streakWeeks_other` « {{count}} semaines », `home.thisWeek` « Cette semaine », `home.card.exercises_other` « Voir les {{count}} exercices », `home.card.records` « {{count}} 🏆 », `home.menu.share` « Partager », `home.menu.edit` « Modifier », `home.menu.delete` « Supprimer », `home.delete.title` « Supprimer cette séance ? », `home.delete.body` « Les records et statistiques seront recalculés. », `home.deleted` « Séance supprimée », `home.emptyBody` « Ta première séance apparaîtra ici. », `home.logPast` « Enregistrer une séance passée ».
2. `src/components/home/StreakBadge.tsx`: pill « 🔥 6 » (`num`), tap → `Sheet` with title, body, current
   week progress bar (done/goal, `success` fill) and « {{done}}/{{goal}} séances cette semaine ».
   Streak 0 → pill shows « 🔥 0 » at `t3`.
3. `src/components/home/WorkoutCard.tsx` (spec 02.2 anatomy without the author line and footer):
   - row 1: `headline` title + `caption t3` relative time on the right + `IconButton ⋯`;
   - row 2: description (2 lines, « voir plus » toggles) if any;
   - row 3: chips ⏱ `formatDurationHuman` · 🏋️ `formatWeight(volumeKg, unit)` · 🏆 `prCount` (only if > 0,
     filled pill — the record has no colour, spec DESIGN.md);
   - row 4: up to 3 lines « {{sets}} × {{exercise name}} » (`bodySm`), then « Voir les N exercices » if more;
   - row 5: first photo 4:3 radius 12 (expo-image, disk cache) if any;
   - whole card `Pressable` → `router.push(\`/workout/${id}\`)`; `⋯` → `Sheet` menu.
   Props: `{ workout, preview: { exerciseId, setCount }[], photoUri?, onEdit, onDelete, onShare }`.
4. `src/app/(tabs)/index.tsx`:
   - header row: `Text variant="hLg"` « PRSET » (wordmark, `letterSpacing −1.44` already in the token) +
     `StreakBadge`.
   - `FlatList` with `useInfiniteWorkouts()` hook (`src/components/home/use-workouts.ts`: pages of 20 via
     `before = last.startedAt`, refresh on focus and after `finishWorkout` — subscribe to a
     `workoutsVersion` counter in `src/store/active-workout.ts` or use `useLiveQuery` on `workouts`).
   - after index 2 insert the ad slot item (`ListFooterComponent` when < 3 cards).
   - empty state A (no workout at all): illustration = big « PRSET » wordmark on the pink glow surface
     (`GLOW.pink` at 0.25 blurred — a `View` with `backgroundColor` only, no gradient lib), title
     `home.emptyTitle`, CTA `home.emptyCta` → `router.push('/(tabs)/workout')`, secondary ghost
     `home.logPast` → T-055 flow (route `/logger/past` — if not yet available, hide).
   - pull-to-refresh, `Skeleton` cards while loading first page.
5. Actions: Modifier → `router.push({ pathname: '/logger', params: { edit: id } })` (T-024 handles
   `edit`; until then push `/workout/[id]`); Supprimer → `ConfirmDialog` → `deleteWorkout` → `Toast`;
   Partager → `router.push(\`/share/${id}\`)` (T-023; until then hide).
6. Bottom padding: `paddingBottom: insets.bottom + 56 + 84` (banner + tab bar).

## Acceptance criteria

- [x] With 25 completed workouts, the first page shows 20 cards newest first and scrolling loads the remaining 5.
- [x] The streak pill equals `computeStreak` for the user's `weeklyGoal`/`weekStart`; the sheet shows « {{done}}/{{goal}} séances cette semaine » with the correct numbers.
- [x] A card shows the 🏆 chip only when `prCount > 0`; volume and duration use the user's unit and the French formats (« 8 542 kg », « 1 h 12 »).
- [x] Deleting from the ⋯ menu asks for confirmation, removes the card with a layout animation, and the exercise page records (T-041) are recomputed (verify one PR disappears).
- [x] No workouts → empty state with the CTA that switches to the Séance tab.
- [x] The 3rd card is followed by the ad slot marker/component; the first screenful never shows an ad.
- [x] `bun run check` passes.

## Out of scope

- Workout detail → T-051. Edit flow → T-024. Share image → T-023. Support card → T-091.
- Streak notification « Plus qu'une séance… » → T-062.

## Notes (filled by the implementer)

Implemented `StreakBadge` with `useSyncExternalStore` for now, `WorkoutCard` with preview and chips, home `FlatList` 20, empty state, `bun run check` 173 pass.


