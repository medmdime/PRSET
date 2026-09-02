# Accueil & workout detail — screen specs

> Written wireframes in the style of `specs/13-maquettes-logger.md`: viewport 390 × 844, 4-pt grid,
> screen margins 16, sizes in pt from `src/theme/tokens.ts`. Legend: `░` translucent chrome · `▓` solid
> surface / primary button · `◉` primary action · `═` hairline · `[ ]` button · `( )` toggle/segment ·
> `…` truncation. Labels are the FRENCH strings with their i18n key.
>
> Adapted from `specs/02-accueil-feed.md` per `docs/ARCHITECTURE.md` §7: **no social**. Accueil is the
> personal journal: my workouts, my streak, my records. No search, no notifications bell, no likes,
> no comments, no author line on cards.

---

## 1.1 Accueil (journal) · route `/(tabs)` (`(tabs)/index.tsx`) · ticket T-050

**Purpose.** Daily entry point: see the last workouts, the streak, and get back into training. **Entry.** Tab 1, app launch after onboarding (when the active tab is remembered), deep link. **Exit.** Tabs; tap a card → detail.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  app bar 56, translucent, content scrolls under
 PRSET                    🔥 6 ▾     wordmark type.title (display font); streak Chip sm (h 28) right
─────────────────────────────────── (no rule — scroll-edge gradient only when content is under the bar)

┌─────────────────────────────────┐  WorkoutCard — Card level 1, radius 16, padding 16, gap 12 between cards
│ Push A                     ⋯    │  title type.headline (1 line, ellipsis) · ⋯ IconButton 44 (hit area), icon 20
│ il y a 2 h · 1 h 12             │  caption c.t3: relative time · duration
│ ⏱ 1 h 12  🏋️ 12 450 kg  🏆 2    │  chips row: Chip sm ×3 (records chip only if prCount > 0, filled white pill)
│ 4 × Développé couché            │  exercise preview: 3 lines max, type.bodySm c.t2, "{{sets}} × {{name}}"
│ 3 × Dips lestés                 │
│ 3 × Élévations latérales        │
│ Voir les 8 exercices            │  link caption c.t3 (only when > 3 exercises)
│ ┌─────────────────────────────┐ │
│ │        photo 4:3            │ │  first photo, radius 12, only if present
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
┌ WorkoutCard … ┐
┌ WorkoutCard … ┐
┌─────────────────────────────────┐  SupportCard slot after the 3rd card (T-091 conditions)
│ PRSET te plaît ?  [Soutenir]    │
└─────────────────────────────────┘
┌ WorkoutCard … ┐                     paginated 20 by 20 (listWorkouts before=…), footer Skeleton while loading
                                      bottom padding = tab bar 56 + inset + 88 (minimised banner may sit there)
░░░░░░░░░░ TAB BAR ░░░░░░░░░░
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar left | wordmark Text title (display font) | PRSET (app.name) | tap = scroll to top | — |
| App bar right | Chip sm "🔥 {{count}}" | (home.streakChip) a11y (home.streakA11y) | opens the Streak sheet | count 0 → chip in c.t3 tone, label "🔥 0" |
| Card | Pressable Card | — a11y (home.cardA11y: "Séance {{title}}, {{date}}, {{volume}}, {{records}} records") | → `/workout/[id]` | press: scale 0.98 spring('ui') |
| Card header | Text headline | workout.title | — | untitled → default title from hour of `startedAt` (workout.defaultTitle*) |
| Card meta | Text caption | {{relative}} · {{duration}} (home.cardMeta) | date-fns `formatDistanceToNow` fr (« il y a 2 h », « hier », « il y a 3 j ») | > 7 days → short date « 10 août » |
| Card chips | Chip sm ×3 | ⏱ {{duration}} (home.chipDuration) · 🏋️ {{volume}} (home.chipVolume, `formatWeight` tonnes) · 🏆 {{count}} (home.chipRecords) | — | records chip = filled pill (c.primary/ink), hidden when 0 |
| Card preview | Text bodySm ×3 | {{count}} × {{name}} (home.exerciseLine, count = working sets) | — | — |
| Card link | Text caption c.t3 | Voir les {{count}} exercices (home.seeAllExercises) | → detail | only when exercises > 3 |
| Card photo | expo-image 4:3 radius 12 | — | → detail (photo section) | absent when no photo |
| Card ⋯ | IconButton 44 → Menu (`@rn-primitives/dropdown-menu`) | Partager (common.share) · Modifier (common.edit) · Supprimer (common.delete, destructive) | Partager → `/logger/share?workoutId=` (T-023) · Modifier → edit mode (T-024) · Supprimer → ConfirmDialog (see detail screen) | menu anchored to the ⋯ (transform origin) |
| Support slot | SupportCard (T-091) | PRSET te plaît ? (support.cardTitle) · body (support.cardBody) · Soutenir (support.cardCta) · Pas maintenant (support.cardDismiss) | see T-091 | hidden unless ≥ 10 workouts and not a supporter |
| Footer | Skeleton ×2 cards | — | while the next page loads | — |

**States.**
- No workouts at all (spec 02.7): EmptyState centred in the body — illustration (empty bar SVG, 120), title Aucune séance pour l'instant (home.emptyTitle), body (home.emptyBody), primary CTA Commencer ma première séance (home.emptyCta) → `router.push('/(tabs)/workout')`, ghost link Enregistrer une séance passée (home.logPast) → `/logger?pastDate=1` (T-055 semantics).
- Workouts exist: no extra empty block. The streak chip shows 0 in c.t3.
- Offline: nothing changes (local). Sync failure: nothing here (Réglages shows it).
- Deleted workout: the card leaves with a layout animation (height → 0, spring('ui')); toast (home.deletedToast) with Annuler (common.undo) for 5 s → `restoreWorkout` (soft-delete undo, T-024).

**Accessibility.** Each card is one accessible element with the a11y label above and `accessibilityActions` [Partager, Modifier, Supprimer]; the ⋯ has label (common.moreActions). Font scale 1.3: preview lines wrap to 2, chips wrap to a second row.

**Spec refs.** 02 §2.1, §2.2 (minus author/likes/comments), §2.7; ARCHITECTURE §7; T-050.

### Streak sheet (from the 🔥 chip)

```
   ═══ handle 36×4 ═══                 Sheet detached=false, snap ['40%'], scrim
   🔥 6 semaines                       type.h — (home.streak.title_one/_other)
   Semaines d'affilée où tu atteins   type.body c.t2 — (home.streak.explain)
   ton objectif hebdo.

   CETTE SEMAINE                       type.micro
   ●●○○   2 / 4 séances                4 dots 12 pt (done = c.t1, todo = c.s2) + type.num — (home.streakSheet)
   Plus que 2 séances pour garder      type.caption c.t3 — (home.streak.remaining_one/_other), or
   ton streak.                         (home.streak.weekDone) when done ≥ goal

   Modifier mon objectif               ghost sm → /settings/workout (weekly goal row)
```

| Element | Label FR (key) | Behaviour |
|---|---|---|
| Title | 🔥 {{count}} semaine(s) (home.streak.title_one / _other) | `computeStreak` |
| Progress | {{done}}/{{goal}} séances cette semaine (home.streakSheet) | `currentWeekProgress` |
| Hint | (home.streak.remaining_one/_other) / (home.streak.weekDone) | — |
| Link | Modifier mon objectif (home.streak.editGoal) | dismiss sheet → `/settings/workout` |

---

## 1.2 Workout detail · route `/workout/[id]` · ticket T-051 (actions T-024, share T-023)

**Purpose.** Read a past workout in full and act on it. **Entry.** Accueil card, calendar day, history list, exercise page › Historique, deep link `prset://workout/{id}`, after saving a workout without records. **Exit.** ‹ back.

```
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  app bar 56 translucent
 ‹                              ⋯    IconButton 44 · ⋯ IconButton 44 (menu)

   Push A                              type.h 24
   Lundi 10 août · 18:32 → 19:44       type.caption c.t3 (date-fns fr: « lun. 10 août · 18:32 → 19:44 »)
   Publiée sur Strava · Powered by Strava   caption c.t4 + tiny Strava logo — only when stravaState = 'sent'

┌─────────────────────────────────┐  stats Card level 1
│  1:12:08    12 450 kg   24   🏆 2 │  type.numLg tabular ×4
│  Durée      Volume     Séries  Records │  type.micro c.t3
└─────────────────────────────────┘
┌─────────────────────────────────┐  records Card (only if prCount > 0)
│ 🏆 Développé couché · 1RM 102,5 kg  +2,5 │  rows: exercise (headline) · kind + value (num) · delta (caption c.success)
│ 🏆 Squat · Volume 4 200 kg             │
└─────────────────────────────────┘
   MUSCLES TRAVAILLÉS                  type.micro
   [ Silhouette front | back ]         Silhouette 358 × 200 (T-043); primary muscles solid, secondary hatched
   Description libre de la séance…     type.body c.t2 (if any), "voir plus" after 3 lines
   [photo][photo][photo]               horizontal thumbnails 96 × 96 radius 12 → full-screen viewer

   Développé couché                ›   exercise block: header = thumbnail 40 + name headline (tap → /exercise/[id])
   Prise serrée, banc n°3              note caption c.t3 (if any)
   SÉRIE  TYPE  POIDS × REPS  RPE      table header micro c.t3 (columns depend on measure type)
   1      —     80 × 8       8  🏆     rows h 40, num tabular; type letter W/F/D tinted; 🏆 pill when pr_flags non-empty
   2      —     80 × 8       8
   3      F     80 × 7       9
   ═══
   Dips lestés … (next block)

┌─────────────────────────────────┐
│ ◉  Répéter la séance            │  primary lg, docked bottom (above tab bar / banner)
└─────────────────────────────────┘
```

| Zone | Element | Label FR (key) | Behaviour | Variants / states |
|---|---|---|---|---|
| App bar | IconButton ‹ | — (common.back) | back | — |
| App bar | IconButton ⋯ → Menu | Modifier (common.edit) · Enregistrer comme routine (workoutDetail.saveAsRoutine) · Partager (common.share) · Supprimer (common.delete, destructive) | Modifier → `/logger?edit={{id}}` (T-024) · Enregistrer comme routine → `routineFromWorkout` then toast (workoutDetail.savedAsRoutineToast) with Voir (common.view) → `/routine/[id]` · Partager → `/logger/share?workoutId=` · Supprimer → ConfirmDialog below | — |
| Header | Text h / caption | title · {{date}} · {{start}} → {{end}} (workoutDetail.dateRange) | — | — |
| Strava line | Text caption + logo | Publiée sur Strava (workoutDetail.stravaPublished) · Powered by Strava (strava.poweredBy) | tap → opens the activity in Strava (`https://www.strava.com/activities/{{id}}`) | 'pending' → (workoutDetail.stravaPending) · 'failed' → (workoutDetail.stravaFailed) + Réessayer (strava.retry) |
| Stats | 4 numLg + micro | Durée (workout.summary.duration) · Volume (workout.summary.volume) · Séries (workout.summary.sets) · Records (workout.summary.records) | — | volume `formatWeight` tonnes |
| Records | list | {{exercise}} · {{kind}} {{value}} (workoutDetail.recordLine) · delta (workoutDetail.recordDelta "+{{delta}}") · kind labels (records.kind.max_weight "Poids max", records.kind.e1rm "1RM estimé", records.kind.session_volume "Volume séance", records.kind.reps_at_weight "Reps à {{weight}}") | tap row → `/exercise/[id]?tab=records` | hidden when none |
| Muscles | Silhouette | MUSCLES TRAVAILLÉS (workout.summary.muscles) | tap region → tooltip with muscle name (muscles.*) | — |
| Description | Text body | — | "voir plus" (common.seeMore) expands | absent when empty |
| Photos | thumbnails | — a11y (workoutDetail.photoA11y "Photo {{n}} sur {{total}}") | tap → full-screen `Modal` with swipe & close | absent when none |
| Exercise block | header Pressable | exercise name | → `/exercise/[id]` (sheet-less push) | custom exercise gets the Perso badge (exercises.custom) |
| Set table | rows | header: Série (workout.columns.set) · Type (workoutDetail.columnType) · Poids × reps (workoutDetail.columnLoad) / Temps (workout.columns.time) / Km · Temps · RPE (workout.rpe) | read-only | type letter: W c.warm, F c.fail, D c.drop, N shows "—" ; uncompleted sets are not shown |
| Dock | primary Button lg | Répéter la séance (workoutDetail.repeat) | `startWorkoutFromWorkout` → `/logger` | disabled + caption (workout.inProgressHint) when a workout is active |

**Delete ConfirmDialog** (`@rn-primitives/alert-dialog`, scrim, background pushed back 0.96):

| Element | Label FR (key) |
|---|---|
| Title | Supprimer cette séance ? (workoutDetail.deleteTitle) |
| Body | Les records et les statistiques seront recalculés. (workoutDetail.deleteBody) — when `stravaState === 'sent'` append a second paragraph (strava.deleteWarning) |
| Destructive Button | Supprimer (common.delete) → `deleteWorkout` → back to the previous screen + toast (home.deletedToast) with Annuler (common.undo) 5 s |
| Ghost Button | Annuler (common.cancel) |

**States.** Workout not found (deleted elsewhere / bad deep link): EmptyState (workoutDetail.notFoundTitle) + Retour (common.back). Active workout being viewed: redirect to `/logger` instead. Loading: Skeleton of the stats card + 2 blocks (local reads are instant; skeleton only guards the first frame).

**Accessibility.** Stats are one group read as "Durée 1 h 12, volume 12 450 kilos, 24 séries, 2 records". Table rows: "Série 3, échec, 80 kilos fois 7, RPE 9, record".

**Spec refs.** 02 §2.3 (adapted), 03 §3.12, 16 §16.8, T-051, T-024.
